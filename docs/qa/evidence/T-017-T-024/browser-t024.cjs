// QA T-024 — trình duyệt: (1) H3 ghi đúng 1 sự kiện h3_decision trong log metrics khi bỏ phiếu bằng nút UI;
// (2) bảng gõ W3 xoay đủ 4 câu part1Frames (tự sang + bấm chữ); (3) lịch phát tiếng gõ sau câu xác nhận
// (đếm AudioBufferSourceNode.start thật, so khoảng cách với footstepTapDurationsMs / entryGapMs).
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const BASE = 'http://localhost:5176/';
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name) });

(async () => {
  const R = { errors: [] };
  const browser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await ctx.addInitScript(() => {
    window.__srcStarts = [];
    const orig = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.__srcStarts.push({ t: performance.now(), dur: this.buffer ? Math.round(this.buffer.duration * 1000) : -1 });
      return orig.apply(this, a);
    };
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => R.errors.push('pageerror: ' + e));
  page.on('console', (m) => { if (m.type() === 'error') R.errors.push('console: ' + m.text()); });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await page.keyboard.press('Digit2'); // Hai Lò
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.mouse.click(756, 436); // "Để sau" lời nhắc mic
  await page.waitForTimeout(300);

  // ---------- H3 ----------
  await page.evaluate(() => window.__VNGT_DEBUG__.setClock(19, 0));
  await page.waitForTimeout(1500);
  R.h3Active = await page.evaluate(() => window.__VNGT_DEBUG__.getState().h3State.active);
  await shot(page, 't024-01-h3-panel.png');
  await page.mouse.click(540, 200); // a) Nhận tội
  await page.waitForTimeout(500);
  await shot(page, 't024-02-h3-voted-a.png');
  // chờ H3 chốt (đồng hồ dừng tối đa ~21 s)
  await page.waitForFunction(() => window.__VNGT_DEBUG__.getState().h3State.winningChoice !== 'none', null, { timeout: 60000 });
  await page.waitForTimeout(4000);
  R.h3 = await page.evaluate(() => {
    const s = window.__VNGT_DEBUG__.getState();
    const ev = window.__VNGT_DEBUG__.getMetrics().filter((e) => e.kind === 'h3_decision');
    return { winning: s.h3State.winningChoice, confessor: s.h3Confessor, events: ev };
  });
  await shot(page, 't024-03-h3-done.png');

  // ---------- W3 ----------
  await page.evaluate(() => { window.__VNGT_DEBUG__.setClock(20, 0); });
  await page.waitForTimeout(1200);
  // Nhảy giờ bằng debug nên cảnh riêng Hai Lò 17:30 còn treo -> chọn "Im lặng" để đóng
  R.privateBefore = await page.evaluate(() => JSON.stringify(window.__VNGT_DEBUG__.getState().haiLoPrivate ?? null).slice(0, 200));
  await page.mouse.click(590, 343);
  await page.waitForTimeout(3000);
  await page.evaluate(() => { window.__VNGT_DEBUG__.setClock(20, 0); window.__VNGT_DEBUG__.teleport('hai_lo', 5, 9); });
  await page.waitForTimeout(1000);
  await shot(page, 't024-03b-at-knock-spot.png');
  await page.keyboard.down('KeyK'); await page.waitForTimeout(120); await page.keyboard.up('KeyK'); // mở bàn gõ
  await page.waitForTimeout(400);
  await page.mouse.click(902, 362); // W3 20h
  await page.waitForTimeout(400);
  R.w3Stage = await page.evaluate(() => window.__VNGT_DEBUG__.getState().knockState.w3Stage);
  // Dừng sim để giai đoạn "Tối trong buồng" không hết trong lúc chụp phụ đề (phụ đề chạy theo giờ thật của scene)
  await page.evaluate(() => window.__VNGT_DEBUG__.pause());
  for (let i = 0; i < 4; i++) {
    await shot(page, `t024-04-w3-auto-frame${i + 1}.png`);
    await page.waitForTimeout(5100);
  }
  await shot(page, 't024-05-w3-auto-wrap.png');
  for (let i = 0; i < 4; i++) {
    await page.mouse.click(700, 150); // bấm vào chữ phụ đề -> câu sau
    await page.waitForTimeout(250);
    await shot(page, `t024-06-w3-click${i + 1}.png`);
  }
  // xác nhận Lính · Không · Mái bằng nút từ
  await page.evaluate(() => { window.__srcStarts = []; });
  const stepN = (n) => page.evaluate((k) => window.__VNGT_DEBUG__.step(k), n);
  await page.mouse.click(668, 284); await page.waitForTimeout(150); await stepN(2); await page.waitForTimeout(1500); // Lính
  await page.mouse.click(778, 228); await page.waitForTimeout(150); await stepN(2); await page.waitForTimeout(1500); // Không
  await shot(page, 't024-06b-w3-before-mai.png');
  const tConfirm = await page.evaluate(() => performance.now());
  await page.mouse.click(778, 284); await page.waitForTimeout(150); await stepN(2); // Mái
  await page.waitForTimeout(6000);
  R.afterConfirm = await page.evaluate((t0) => {
    const s = window.__VNGT_DEBUG__.getState();
    const starts = window.__srcStarts.filter((x) => x.t >= t0).map((x) => ({ dt: Math.round(x.t - t0), dur: x.dur }));
    return { W3: s.puzzlesSolved.W3, w3Stage: s.knockState.w3Stage, recent: s.knockState.recentWords.slice(-4).map((e) => ({ sender: e.sender, words: e.words, label: e.label, raw: e.rawPattern, gaps: e.tapGapsMs, tick: e.tick })), starts };
  }, tConfirm);
  await shot(page, 't024-07-w3-solved.png');
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'browser-t024-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
