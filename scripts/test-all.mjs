// T-062 — Bộ chạy test SONG SONG (không thư viện): đóng gói mỗi bộ một lần vào thư mục riêng của lần chạy này,
// rồi chạy các phần độc lập thành nhiều tiến trình `node` cùng lúc, gom báo cáo, exit 1 nếu có phần nào hỏng.
//
//   npm test                 ca nhanh: sim (mỗi phần --shard một tiến trình: legacy, replays, từng tests/*.test.ts) + net + ws
//   npm run sim:test:long    ca dài: runLong() của từng file test + net:test --shard long (T-045) + sim:stuck --strict (mỗi seed một tiến trình)
//   npm run test:all         cả hai + sim:paths (kiểm bản đồ đêm). Không bỏ ca nào.
//
// Tùy chọn: --jobs N (hoặc biến VNGT_TEST_JOBS=N; mặc định min(4, số lõi − 1), ít nhất 1) · --verbose (in cả đầu ra
// của phần ĐẠT) · --keep (giữ thư mục bundle dist-ssr/test-<pid>-<…>/ để gỡ rối). Tham số khác (vd. `--t059`: mọi ca
// "CHƯA NỐI" thành hỏng) được chuyển nguyên cho MỌI tiến trình sim:  npm test -- --t059 · npm run test:all -- --t059
//
// Ngân sách T035-budget-60s (spec T-035 #8, cách tính T-062): thời gian thực ƯỚC TÍNH của phần sim khi chạy 4 luồng =
// max(phần lâu nhất, tổng các phần / 4) ≤ 60 s, mỗi phần tính bằng CPU của chính tiến trình đó (process.cpuUsage) — không
// đổi khi máy đang bận (nhiều agent cùng chạy test). Hằng số đọc từ bundle (`--list`) nên trùng với `npm run sim:test`.
// Thời gian thực đo được chỉ in ra để tham khảo.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildSsrAsync, cleanStaleOutDirs, removeOutDir, uniqueOutDir } from './ssr-test.mjs';

const root = process.cwd();
const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const flagVal = (f) => {
  const i = argv.indexOf(f);
  return i >= 0 ? argv[i + 1] : undefined;
};
const mode = has('--all') ? 'all' : has('--long') ? 'long' : 'fast';
const title = { fast: 'npm test', long: 'npm run sim:test:long', all: 'npm run test:all' }[mode];
const verbose = has('--verbose');
const OWN_FLAGS = new Set(['--all', '--long', '--verbose', '--keep']);
/** Tham số chuyển cho tiến trình sim (bỏ tham số của chính bộ chạy). */
const passThrough = argv.filter((a, i) => !OWN_FLAGS.has(a) && a !== '--jobs' && argv[i - 1] !== '--jobs');
const keep = has('--keep');
const cores = os.cpus().length || 1;
const jobsWanted = Number(flagVal('--jobs') ?? process.env.VNGT_TEST_JOBS ?? NaN);
const jobs = Number.isInteger(jobsWanted) && jobsWanted > 0 ? jobsWanted : Math.max(1, Math.min(4, cores - 1));
const SHARD_WARN_CPU_MS = 25_000;
const timingsFile = path.join(root, 'dist-ssr', '.test-timings.json');

const fmt = (ms) => (ms / 1000).toFixed(1).replace('.', ',');
const pad = (s, n, right = false) => {
  const t = String(s);
  return t.length >= n ? t : right ? ' '.repeat(n - t.length) + t : t + ' '.repeat(n - t.length);
};

const runDir = uniqueOutDir('test');
const t0 = Date.now();
const children = new Set();
let cleaned = false;
function cleanup() {
  if (cleaned) return;
  cleaned = true;
  for (const c of children) c.kill();
  if (!keep) removeOutDir(runDir, root);
}
process.on('SIGINT', () => {
  cleanup();
  process.exit(130);
});

/** Chạy một tiến trình, gom đầu ra. */
function runProcess(args) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(process.execPath, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    children.add(child);
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('close', (code) => {
      children.delete(child);
      resolve({ code: code ?? 1, out, wallMs: Date.now() - started });
    });
  });
}

/** Chạy `tasks` (hàm trả Promise) với tối đa `limit` cái cùng lúc, giữ thứ tự kết quả. */
async function pool(tasks, limit) {
  const results = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const i = next++;
      results[i] = await tasks[i]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}

function readTimings() {
  try {
    return JSON.parse(fs.readFileSync(timingsFile, 'utf8'));
  } catch {
    return {};
  }
}

function writeTimings(map) {
  try {
    fs.mkdirSync(path.dirname(timingsFile), { recursive: true });
    const tmp = `${timingsFile}.${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(map, null, 1));
    fs.renameSync(tmp, timingsFile);
  } catch {
    /* chỉ để xếp thứ tự lần sau — bỏ qua */
  }
}

/** Đọc số ca từ đầu ra: dòng `##SHARD {json}` (sim) hoặc "ĐẠT x/y" (net, ws). */
function parseResult(job, res) {
  const shardLine = res.out.split(/\r?\n/).find((l) => l.startsWith('##SHARD '));
  if (shardLine) {
    const j = JSON.parse(shardLine.slice(8));
    return { passed: j.passed, total: j.passed + j.failed, failedNames: j.failedNames, cpuMs: j.cpuMs };
  }
  const m = [...res.out.matchAll(/ĐẠT (\d+)\/(\d+)/g)].pop();
  if (m) return { passed: Number(m[1]), total: Number(m[2]), failedNames: [] };
  return job.needsSummary ? null : { passed: null, total: null, failedNames: [] };
}

async function main() {
  cleanStaleOutDirs(root);
  console.log(
    `${title}: ${mode === 'fast' ? 'ca nhanh' : mode === 'long' ? 'ca dài' : 'mọi ca'}, tối đa ${jobs} tiến trình song song (máy ${cores} lõi)` +
      (passThrough.length ? `, chuyển cho sim: ${passThrough.join(' ')}` : '')
  );

  // 1. Đóng gói (song song, mỗi bộ một thư mục con của thư mục riêng lần chạy này).
  const bundles = { sim: 'src/sim/runSimTests.ts', net: 'src/net/runNetTests.ts' };
  if (mode !== 'fast') bundles.stuck = 'src/sim/tools/runSimStuck.ts';
  if (mode === 'all') bundles.paths = 'src/sim/tools/runSimPaths.ts';
  const tb = Date.now();
  const names = Object.keys(bundles);
  const built = await pool(
    names.map((n) => () => buildSsrAsync(bundles[n], path.join(runDir, n), root)),
    jobs
  );
  const buildMs = Date.now() - tb;
  const bundle = {};
  let buildFailed = false;
  names.forEach((n, i) => {
    if (built[i].ok) bundle[n] = built[i].bundle;
    else {
      buildFailed = true;
      console.error(`\nĐÓNG GÓI ${n} (${bundles[n]}) THẤT BẠI:\n${built[i].output ?? ''}${built[i].message ?? ''}`);
    }
  });
  console.log(`Đóng gói ${names.join(', ')}: ${fmt(buildMs)} s`);
  if (buildFailed) {
    cleanup();
    console.log(`\n${title}: THẤT BẠI (đóng gói lỗi — xem trên; nhớ chạy \`npm run build\` để thấy lỗi kiểu).`);
    process.exit(1);
  }

  // 2. Danh sách phần sim từ chính bundle (import.meta.glob của tests/*.test.ts).
  const list = await runProcess([bundle.sim, '--list']);
  const listLine = list.out.split(/\r?\n/).find((l) => l.startsWith('##SHARDS '));
  if (list.code !== 0 || !listLine) {
    console.error(list.out);
    cleanup();
    console.log(`\n${title}: THẤT BẠI (không đọc được danh sách phần của sim:test).`);
    process.exit(1);
  }
  const shards = JSON.parse(listLine.slice(9));

  // 3. Các việc.
  const jobsList = [];
  if (mode !== 'long') {
    for (const s of shards.fast) jobsList.push({ name: `sim ${s}`, group: 'sim-fast', args: [bundle.sim, '--shard', s, ...passThrough], needsSummary: true });
    jobsList.push({ name: 'net:test', group: 'net', args: [bundle.net], needsSummary: true });
    jobsList.push({ name: 'ws:test', group: 'ws', args: ['server/signaling/local-ws.test.mjs'], needsSummary: true });
  }
  if (mode !== 'fast') {
    for (const s of shards.long) jobsList.push({ name: `sim ${s}`, group: 'sim-long', args: [bundle.sim, '--shard', s, ...passThrough], needsSummary: true });
    jobsList.push({ name: 'net:test long', group: 'net-long', args: [bundle.net, '--shard', 'long'], needsSummary: true });
    for (const seed of [1, 2, 3]) {
      jobsList.push({ name: `sim:stuck seed ${seed}`, group: 'stuck', args: [bundle.stuck, '--seeds', String(seed), '--strict'], needsSummary: false });
    }
  }
  if (mode === 'all') jobsList.push({ name: 'sim:paths', group: 'paths', args: [bundle.paths], needsSummary: false });

  // Việc lâu chạy trước (theo thời gian lần trước) để tổng thời gian thực ngắn nhất.
  const timings = readTimings();
  const order = jobsList.map((j, i) => i).sort((a, b) => (timings[jobsList[b].name] ?? 0) - (timings[jobsList[a].name] ?? 0));

  // 4. Chạy song song; in từng phần ngay khi xong (không xen dòng).
  const tr = Date.now();
  const results = new Array(jobsList.length);
  await pool(
    order.map((i) => async () => {
      const job = jobsList[i];
      const res = await runProcess(job.args);
      const parsed = parseResult(job, res);
      const ok = res.code === 0 && parsed !== null && (parsed.total === null || parsed.passed === parsed.total);
      results[i] = { job, res, parsed, ok };
      const counts = parsed && parsed.total !== null ? ` ${parsed.passed}/${parsed.total}` : '';
      const cpu = parsed && parsed.cpuMs !== undefined ? `, CPU ${fmt(parsed.cpuMs)} s` : '';
      console.log(`  ${ok ? 'ĐẠT ' : 'HỎNG'}  ${pad(job.name, 34)}${pad(counts, 10)} ${fmt(res.wallMs)} s${cpu}`);
      if (!ok || verbose) {
        const body = res.out
          .split(/\r?\n/)
          .filter((l) => !l.startsWith('##SHARD'))
          .join('\n')
          .trimEnd();
        console.log(`  ┌── đầu ra ${job.name} (exit ${res.code}${parsed === null ? ', không có dòng tổng kết' : ''})\n${body}\n  └──`);
      }
    }),
    jobs
  );
  const runMs = Date.now() - tr;
  for (const r of results) timings[r.job.name] = r.res.wallMs;
  writeTimings(timings);

  // 5. Ngân sách CPU.
  const budgetRows = [];
  const cpuOf = (group) => results.filter((r) => r.job.group === group && r.parsed?.cpuMs !== undefined).reduce((s, r) => s + r.parsed.cpuMs, 0);
  if (mode !== 'long') {
    const fast = results.filter((r) => r.job.group === 'sim-fast' && r.parsed?.cpuMs !== undefined);
    const sum = cpuOf('sim-fast');
    const longest = fast.reduce((m, r) => (r.parsed.cpuMs > (m?.parsed.cpuMs ?? -1) ? r : m), null);
    const ref = shards.budgetRefJobs ?? 4;
    const est = Math.max(longest?.parsed.cpuMs ?? 0, sum / ref);
    budgetRows.push({
      id: 'T035-budget-60s',
      ok: est <= shards.budgetSec * 1000,
      text: `ước tính ${fmt(est)} s / ${shards.budgetSec} s = max(phần lâu nhất ${longest ? `${longest.job.name} ${fmt(longest.parsed.cpuMs)} s` : '—'}, tổng ${fmt(sum)} s / ${ref} luồng) — tính bằng CPU`,
    });
  }
  if (mode !== 'fast') {
    const cpu = cpuOf('sim-long') + cpuOf('net-long');
    budgetRows.push({ id: 'T062-long-budget', ok: cpu <= shards.longBudgetSec * 1000, text: `CPU cộng dồn các phần dài (sim + net) ${fmt(cpu)} s / ${shards.longBudgetSec} s` });
  }
  const heavy = results.filter((r) => r.job.group === 'sim-fast' && r.parsed?.cpuMs > SHARD_WARN_CPU_MS);

  // 6. Tổng kết.
  console.log(`\n========== TỔNG KẾT ${title} ==========`);
  console.log(`${pad('Phần', 36)}${pad('Kết quả', 10)}${pad('Ca', 10, true)}${pad('Thật (s)', 10, true)}${pad('CPU (s)', 9, true)}`);
  let passed = 0;
  let total = 0;
  for (const r of results) {
    if (r.parsed?.total) {
      passed += r.parsed.passed;
      total += r.parsed.total;
    }
    const ca = r.parsed && r.parsed.total !== null ? `${r.parsed.passed}/${r.parsed.total}` : '—';
    console.log(
      `${pad(r.job.name, 36)}${pad(r.ok ? 'ĐẠT' : 'THẤT BẠI', 10)}${pad(ca, 10, true)}${pad(fmt(r.res.wallMs), 10, true)}${pad(r.parsed?.cpuMs !== undefined ? fmt(r.parsed.cpuMs) : '—', 9, true)}`
    );
  }
  for (const b of budgetRows) console.log(`${b.ok ? 'ĐẠT     ' : 'THẤT BẠI'}  ${b.id}: ${b.text}`);
  for (const h of heavy) console.log(`CẢNH BÁO  ${h.job.name} tốn ${fmt(h.parsed.cpuMs)} s CPU (> ${SHARD_WARN_CPU_MS / 1000} s) — nên tách nhỏ hoặc chuyển ca dài sang runLong().`);
  const failed = results.filter((r) => !r.ok);
  for (const f of failed) {
    if (f.parsed?.failedNames?.length) console.log(`  ${f.job.name} — ca hỏng: ${f.parsed.failedNames.join(', ')}`);
  }
  const budgetFailed = budgetRows.filter((b) => !b.ok);
  console.log(
    `Ca kiểm: ĐẠT ${passed}/${total}. Thời gian thực cả lệnh ${fmt(Date.now() - t0)} s (đóng gói ${fmt(buildMs)} s, chạy ${fmt(runMs)} s, ${jobs} luồng).`
  );
  if (mode === 'fast') console.log('Ca dài (runLong, sim:stuck) không chạy ở đây: `npm run sim:test:long` hoặc `npm run test:all`.');
  const bad = failed.length + budgetFailed.length;
  console.log(bad === 0 ? `${title}: tất cả ĐẠT.` : `${title}: THẤT BẠI (${failed.length} phần hỏng, ${budgetFailed.length} ngân sách vượt).`);
  cleanup();
  process.exit(bad === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  cleanup();
  process.exit(1);
});
