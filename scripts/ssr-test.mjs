// Chạy một file TypeScript của game trong Node, không cần trình duyệt, không thư viện mới:
//   1) `vite build --ssr <entry>` -> dist-ssr/<tên>-<pid>-<thời điểm>/<tên>.js  (MỖI LẦN CHẠY một thư mục riêng — T-062:
//      nhiều agent / nhiều lệnh test chạy cùng lúc không ghi đè bundle của nhau)
//   2) `node` chạy bundle đó, rồi xóa thư mục (giữ lại: đặt VNGT_KEEP_SSR=1). Exit code != 0 khi build lỗi hoặc có ca hỏng.
// Dùng:  node scripts/ssr-test.mjs src/sim/runSimTests.ts [tham số cho bundle...]
//   (T-035) tham số sau tên file được chuyển nguyên cho bundle: npm run sim:paths -- --json
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Thư mục ra riêng cho một lần chạy (tương đối với thư mục game). */
export function uniqueOutDir(name, tag = '') {
  return path.join('dist-ssr', `${name}${tag ? `-${tag}` : ''}-${process.pid}-${Date.now().toString(36)}`);
}

/** Xóa thư mục bundle cũ do lần chạy bị ngắt để lại (tên kiểu `<tên>-<pid>-<base36>`, cũ hơn 6 giờ). */
export function cleanStaleOutDirs(root = process.cwd()) {
  const base = path.join(root, 'dist-ssr');
  if (!fs.existsSync(base)) return;
  const cutoff = Date.now() - 6 * 3600 * 1000;
  for (const d of fs.readdirSync(base)) {
    if (!/-\d+-[0-9a-z]{6,}$/.test(d)) continue;
    const p = path.join(base, d);
    try {
      if (fs.statSync(p).mtimeMs < cutoff) fs.rmSync(p, { recursive: true, force: true });
    } catch {
      /* thư mục đang bị lệnh khác xóa — bỏ qua */
    }
  }
}

function viteArgs(root, entry, outDirRel) {
  const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) return null;
  // Bundle test chạy trong Node 20 (không phải trình duyệt): đích node20 cho phép top-level await (T-029, net:test).
  return [viteBin, 'build', '--ssr', entry, '--outDir', outDirRel, '--emptyOutDir', '--logLevel', 'warn', '--target', 'node20'];
}

function bundlePath(root, entry, outDirRel) {
  const name = path.basename(entry).replace(/\.[cm]?tsx?$/, '');
  return path.join(root, outDirRel, `${name}.js`);
}

/** Đóng gói đồng bộ. Trả { ok, bundle, code, message }. */
export function buildSsr(entry, outDirRel, root = process.cwd()) {
  const args = viteArgs(root, entry, outDirRel);
  if (!args) return { ok: false, code: 1, message: 'Chưa cài thư viện. Chạy `npm install` trước.' };
  const build = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  return finishBuild(root, entry, outDirRel, build.status);
}

/** Đóng gói bất đồng bộ (cho chạy song song). Đầu ra của vite được gom lại, trả trong `output`. */
export function buildSsrAsync(entry, outDirRel, root = process.cwd()) {
  const args = viteArgs(root, entry, outDirRel);
  if (!args) return Promise.resolve({ ok: false, code: 1, output: '', message: 'Chưa cài thư viện. Chạy `npm install` trước.' });
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', (d) => (output += d));
    child.stderr.on('data', (d) => (output += d));
    child.on('close', (code) => resolve({ ...finishBuild(root, entry, outDirRel, code), output }));
  });
}

function finishBuild(root, entry, outDirRel, status) {
  if (status !== 0) return { ok: false, code: status || 1, message: `[ssr-test] Đóng gói ${entry} thất bại (exit ${status}).` };
  const bundle = bundlePath(root, entry, outDirRel);
  if (!fs.existsSync(bundle)) {
    return { ok: false, code: 1, message: `[ssr-test] Không thấy bundle ${bundle} — Vite có thể đã hỏng âm thầm (kiểm tra \`node -v\` >= 20).` };
  }
  return { ok: true, code: 0, bundle };
}

export function removeOutDir(outDirRel, root = process.cwd()) {
  if (process.env.VNGT_KEEP_SSR === '1') return;
  try {
    fs.rmSync(path.join(root, outDirRel), { recursive: true, force: true });
  } catch {
    /* bỏ qua */
  }
}

export function runSsrTest(entry, root = process.cwd(), args = []) {
  const name = path.basename(entry).replace(/\.[cm]?tsx?$/, '');
  const outDirRel = uniqueOutDir(name);
  cleanStaleOutDirs(root);
  const b = buildSsr(entry, outDirRel, root);
  if (!b.ok) {
    console.error(b.message);
    removeOutDir(outDirRel, root);
    return b.code;
  }
  const run = spawnSync(process.execPath, [b.bundle, ...args], { cwd: root, stdio: 'inherit' });
  removeOutDir(outDirRel, root);
  if (run.status !== 0) {
    console.error(`[ssr-test] ${entry} THẤT BẠI (exit ${run.status}).`);
    return run.status || 1;
  }
  return 0;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const entry = process.argv[2];
  if (!entry) {
    console.error('Dùng: node scripts/ssr-test.mjs <đường-dẫn-file-test.ts>');
    process.exit(2);
  }
  process.exit(runSsrTest(entry, process.cwd(), process.argv.slice(3)));
}
