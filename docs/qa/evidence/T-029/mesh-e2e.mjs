// T-029 — kiểm thật lưới âm thanh: 3 tab Chromium headless, mic giả (tiếng bíp), máy chủ báo hiệu thật (local-ws.mjs),
// PeerSession thật của game. Chạy trong games/vuot-nguc-giao-thua (Node ≥ 20):
//   node docs/qa/evidence/T-029/mesh-e2e.mjs
// Cần playwright-core + Chromium đã có trên máy (dùng bản QA đã dùng ở AUDIT-2026-12-08; KHÔNG phải phụ thuộc của dự án).
// Đặt PLAYWRIGHT_CORE=<đường dẫn playwright-core> nếu khác. Ghi kết quả: docs/qa/evidence/T-029/mesh-e2e-result.json.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameDir = path.resolve(here, '../../../..');
const require = createRequire(import.meta.url);
const pwPath =
  process.env.PLAYWRIGHT_CORE ??
  'C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core';
const { chromium } = require(pwPath);
const { createServer } = await import(pathToFileURL(path.join(gameDir, 'node_modules/vite/dist/node/index.js')).href);
const { createSignalingServer } = await import(pathToFileURL(path.join(gameDir, 'server/signaling/local-ws.mjs')).href);

const RMS_MIN = 0.005; // tiếng bíp của mic giả ≫ 0,005; im lặng ≈ 0
const results = { startedAt: new Date().toISOString(), steps: [], ok: true };
const step = (name, ok, detail) => {
  results.steps.push({ name, ok, detail });
  if (!ok) results.ok = false;
  console.log(`${ok ? 'ĐẠT ' : 'HỎNG'}  ${name} — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sig = createSignalingServer({ iceServers: [] }); // không STUN ngoài Internet: cùng máy chỉ cần ứng viên host
const sigPort = await sig.listen(0, '127.0.0.1');
const vite = await createServer({ root: gameDir, logLevel: 'error', server: { host: '127.0.0.1', port: 5199, strictPort: false, hmr: false, watch: null } });
// hmr/watch tắt: agent khác sửa src/ trong lúc chạy không được làm các tab tải lại giữa chừng.
await vite.listen();
const vitePort = vite.httpServer.address().port;
const browser = await chromium.launch({
  headless: true,
  args: [
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-features=WebRtcHideLocalIpsWithMdns',
  ],
});

const pages = {};
async function openPlayer(id) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on('pageerror', (e) => results.steps.push({ name: `pageerror ${id}`, ok: false, detail: String(e) }));
  await page.goto(`http://127.0.0.1:${vitePort}/docs/qa/evidence/T-029/mesh.html?id=${id}&ws=ws://127.0.0.1:${sigPort}`);
  await page.waitForFunction(() => Boolean(window.__api), null, { timeout: 30_000 });
  pages[id] = page;
  return page;
}
const mesh = (id) => pages[id].evaluate(() => JSON.parse(JSON.stringify(window.__mesh)));

/** Chờ tới khi mọi cặp trong `ids` nghe được nhau (luồng đang chạy, RMS > ngưỡng kể từ mốc). */
async function waitAllHear(ids, timeoutMs, sinceMark = false) {
  const t = Date.now();
  let last = {};
  while (Date.now() - t < timeoutMs) {
    let all = true;
    last = {};
    for (const a of ids) {
      const m = await mesh(a);
      last[a] = {};
      for (const b of ids) {
        if (a === b) continue;
        const s = m.streams[b];
        const level = s ? (sinceMark ? s.rmsSinceMark : s.rmsMax) : 0;
        last[a][b] = s && s.active ? Number(level.toFixed(4)) : null;
        if (!s || !s.active || level < RMS_MIN) all = false;
      }
    }
    if (all) return { ok: true, ms: Date.now() - t, levels: last };
    await sleep(250);
  }
  return { ok: false, ms: Date.now() - t, levels: last };
}

try {
  // 1. Ba người: chủ phòng p-a, khách p-b, p-c. Vào phòng trước, mở mic sau (sau "đồng thuận").
  const A = await openPlayer('p-a');
  await A.evaluate(() => window.__api.start());
  await A.waitForFunction(() => window.__mesh.roomCode !== '', null, { timeout: 10_000 });
  const code = await A.evaluate(() => window.__mesh.roomCode);
  const B = await openPlayer('p-b');
  await B.evaluate((c) => window.__api.start(c), code);
  const C = await openPlayer('p-c');
  await C.evaluate((c) => window.__api.start(c), code);
  await sleep(1500);
  const beforeMic = await mesh('p-b');
  step('Chưa mở mic: không có luồng nào (mic chỉ mở sau đồng thuận)', Object.keys(beforeMic.streams).length === 0, { streams: Object.keys(beforeMic.streams) });
  for (const p of [A, B, C]) await p.evaluate(() => window.__api.mic());
  const r3 = await waitAllHear(['p-a', 'p-b', 'p-c'], 20_000);
  step('3 người: mọi cặp nghe nhau (gồm khách p-b ↔ khách p-c)', r3.ok, r3);

  // 2. Chỉ SDP/ICE qua máy chủ báo hiệu
  const sent = await Promise.all(['p-a', 'p-b', 'p-c'].map((id) => mesh(id)));
  const allSent = sent.flatMap((m) => m.wsSent);
  const bad = allSent.filter((x) => x.type === 'BINARY' || x.type === 'NOT_JSON' || x.type === 'json?');
  const maxBytes = Math.max(...allSent.map((x) => x.bytes));
  const total = sent.reduce((s, m) => s + m.wsBytesTotal, 0);
  step('Máy chủ báo hiệu chỉ nhận JSON điều khiển/SDP/ICE (không có âm thanh)', bad.length === 0 && maxBytes < 20_000, {
    tins: allSent.length,
    audioSignals: allSent.filter((x) => x.channel === 'audio').length,
    lớnNhấtByte: maxBytes,
    tổngByte: total,
    loại: [...new Set(allSent.map((x) => x.type))],
  });
  const infoB = (await mesh('p-b')).info;
  step('Khách p-b có 2 kết nối âm thanh (tới chủ phòng và tới khách kia), đều đã nối', infoB.length === 2 && infoB.every((i) => i.iceConnected && i.sending && i.receiving), infoB);

  // 3. Rời phòng: p-c thoát
  await C.evaluate(() => window.__api.leave());
  await sleep(2000);
  const mA = await mesh('p-a');
  const mB = await mesh('p-b');
  step(
    'p-c rời phòng: chủ phòng và p-b đóng kết nối với p-c, vẫn nghe nhau',
    mA.ended.includes('p-c') && mB.ended.includes('p-c') && mA.info.length === 1 && mB.info.length === 1 && mB.streams['p-a']?.active,
    { aEnded: mA.ended, bEnded: mB.ended, aInfo: mA.info.length, bInfo: mB.info.length }
  );

  // 4. Vào lại: p-c mở lại trang (cùng playerId) → nối lại với mọi người
  await C.reload();
  await C.waitForFunction(() => Boolean(window.__api), null, { timeout: 30_000 });
  await C.evaluate((c) => window.__api.start(c), code);
  await C.evaluate(() => window.__api.mic());
  for (const id of ['p-a', 'p-b']) await pages[id].evaluate(() => window.__api.mark());
  const rBack = await waitAllHear(['p-a', 'p-b', 'p-c'], 20_000, true);
  step('p-c vào lại: mọi cặp nghe nhau lại', rBack.ok, rBack);

  // 5. Đổi chủ phòng: chủ phòng p-a rời, p-b gửi host_migrate (như claimHost) — giọng p-b ↔ p-c không đứt
  const preB = (await mesh('p-b')).streams['p-c']?.streamId;
  const preC = (await mesh('p-c')).streams['p-b']?.streamId;
  await A.evaluate(() => window.__api.leave());
  await sleep(1500);
  await B.evaluate((c) => window.__api.migrate(c, 'p-b'), code);
  await sleep(1000);
  for (const id of ['p-b', 'p-c']) await pages[id].evaluate(() => window.__api.mark());
  await sleep(2500);
  const mB2 = await mesh('p-b');
  const mC2 = await mesh('p-c');
  const room = sig.rooms.get(code);
  step(
    'Đổi chủ phòng (p-a rời, p-b làm chủ): p-b ↔ p-c vẫn nghe nhau, không tạo lại kết nối',
    room?.hostId === 'p-b' &&
      (mB2.streams['p-c']?.rmsSinceMark ?? 0) > RMS_MIN &&
      (mC2.streams['p-b']?.rmsSinceMark ?? 0) > RMS_MIN &&
      mB2.streams['p-c']?.streamId === preB &&
      mC2.streams['p-b']?.streamId === preC &&
      JSON.stringify(mC2.info.map((i) => i.peerId)) === JSON.stringify(['p-b']),
    { hostId: room?.hostId, cùngLuồngB: mB2.streams['p-c']?.streamId === preB, cùngLuồngC: mC2.streams['p-b']?.streamId === preC, bNghePc: mB2.streams['p-c'], cNghePb: mC2.streams['p-b'], cInfo: mC2.info }
  );

  // 6. Người thứ 4 vào sau (p-d) khi p-b đang làm chủ phòng
  const D = await openPlayer('p-d');
  await D.evaluate((c) => window.__api.start(c), code);
  // p-d chưa được duyệt trong phòng mới của p-b? Duyệt do chủ phòng hiện tại (p-b) xử lý trong onJoinRequest.
  await D.evaluate(() => window.__api.mic());
  for (const id of ['p-b', 'p-c']) await pages[id].evaluate(() => window.__api.mark());
  const r4 = await waitAllHear(['p-b', 'p-c', 'p-d'], 20_000, true);
  step('Người vào sau (p-d) sau khi đổi chủ phòng: mọi cặp nghe nhau', r4.ok, r4);

  // 7. Khóa mic: p-c tắt track mic (như phím M / Hầm) → p-b và p-d thôi nghe p-c, vẫn nghe nhau
  await C.evaluate(() => window.__api.muteSelf(true));
  await sleep(800);
  for (const id of ['p-b', 'p-d']) await pages[id].evaluate(() => window.__api.mark());
  await sleep(2000);
  const mBm = await mesh('p-b');
  const mDm = await mesh('p-d');
  step(
    'p-c khóa mic: không ai nghe p-c nữa, p-b ↔ p-d vẫn nghe nhau',
    (mBm.streams['p-c']?.rmsSinceMark ?? 1) < RMS_MIN &&
      (mDm.streams['p-c']?.rmsSinceMark ?? 1) < RMS_MIN &&
      (mBm.streams['p-d']?.rmsSinceMark ?? 0) > RMS_MIN &&
      (mDm.streams['p-b']?.rmsSinceMark ?? 0) > RMS_MIN,
    {
      bNghePc: mBm.streams['p-c']?.rmsSinceMark,
      dNghePc: mDm.streams['p-c']?.rmsSinceMark,
      bNghePd: mBm.streams['p-d']?.rmsSinceMark,
      dNghePb: mDm.streams['p-b']?.rmsSinceMark,
    }
  );
  await C.evaluate(() => window.__api.muteSelf(false));
  for (const id of ['p-b', 'p-d']) await pages[id].evaluate(() => window.__api.mark());
  const rUnmute = await waitAllHear(['p-b', 'p-c', 'p-d'], 10_000, true);
  step('p-c mở lại mic: mọi cặp nghe nhau', rUnmute.ok, rUnmute);
} catch (err) {
  step('Lỗi chạy kịch bản', false, String(err?.stack ?? err));
} finally {
  results.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(here, 'mesh-e2e-result.json'), JSON.stringify(results, null, 2));
  await browser.close().catch(() => undefined);
  await vite.close().catch(() => undefined);
  await sig.close().catch(() => undefined);
  console.log(results.ok ? 'mesh-e2e: TẤT CẢ ĐẠT' : 'mesh-e2e: CÓ BƯỚC HỎNG');
  process.exit(results.ok ? 0 : 1);
}
