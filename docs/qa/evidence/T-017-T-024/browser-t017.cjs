// QA T-017 — Màn tiêu đề mặc định m1, ẩn chế độ & Ghi chú lịch sử; ?m2=1 (dev) mở lại.
// Chạy: node browser-t017.cjs   (dev server ở :5176)
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const BASE = 'http://localhost:5176/';
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name) });

(async () => {
  const R = { errors: [] };
  const browser = await chromium.launch({ headless: true });

  // ---------- A. Mặc định (không cờ) ----------
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') R.errors.push(m.text()); });
  page.on('pageerror', (e) => R.errors.push('pageerror: ' + e));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot(page, 't017-01-title-default.png');
  // bấm vào nút chế độ (390,144) và phím M -> không được đổi
  await page.mouse.click(390, 144); await page.waitForTimeout(200);
  await page.keyboard.press('KeyM'); await page.waitForTimeout(300);
  await shot(page, 't017-02-title-default-after-M-click.png');
  // bấm vào chỗ nút "Ghi chú lịch sử" (576,410) -> không có gì mở
  await page.mouse.click(576, 410); await page.waitForTimeout(400);
  await shot(page, 't017-03-title-default-click-history-slot.png');
  // vào game -> levelId phải là m1
  await page.keyboard.press('Escape');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 15000 });
  await page.waitForTimeout(800);
  R.defaultStart = await page.evaluate(() => { const s = window.__VNGT_DEBUG__.getState(); return { levelId: s.levelId, isM1: s.isM1, phase: s.phase, day: s.day, mainActor: s.mainActor }; });
  await shot(page, 't017-04-default-world.png');
  await ctx.close();

  // ---------- B. ?m2=1 trong dev ----------
  const ctx2 = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => R.errors.push('pageerror(m2): ' + e));
  await p2.goto(BASE + '?m2=1', { waitUntil: 'networkidle' });
  await p2.waitForTimeout(1500);
  await shot(p2, 't017-05-title-m2flag.png');
  await p2.mouse.click(390, 144); await p2.waitForTimeout(300);
  await shot(p2, 't017-06-title-m2flag-mode-full.png');
  await p2.mouse.click(576, 410); await p2.waitForTimeout(500);
  await shot(p2, 't017-07-history-modal.png');
  await p2.keyboard.press('Escape'); await p2.waitForTimeout(200);
  // tạo bản lưu 'full' để kiểm khóa ở bản không cờ
  await p2.keyboard.press('Enter');
  await p2.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 15000 });
  await p2.waitForTimeout(800);
  R.m2Start = await p2.evaluate(() => { const s = window.__VNGT_DEBUG__.getState(); return { levelId: s.levelId, phase: s.phase, day: s.day }; });
  // ép sang giai đoạn kế để kích hoạt tự lưu đầu giai đoạn
  await p2.evaluate(() => window.__VNGT_DEBUG__.jumpPhase());
  await p2.waitForTimeout(1500);
  R.lsKeys = await p2.evaluate(() => Object.keys(localStorage));
  const storage = await p2.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
  await ctx2.close();

  // ---------- C. Không cờ nhưng có bản lưu M2 ----------
  const ctx3 = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await ctx3.addInitScript((data) => { if (!sessionStorage.getItem('seeded')) { const o = JSON.parse(data); for (const k of Object.keys(o)) localStorage.setItem(k, o[k]); sessionStorage.setItem('seeded', '1'); } }, storage);
  const p3 = await ctx3.newPage();
  p3.on('pageerror', (e) => R.errors.push('pageerror(c): ' + e));
  await p3.goto(BASE, { waitUntil: 'networkidle' });
  await p3.waitForTimeout(1500);
  await shot(p3, 't017-08-title-default-with-m2-save.png');
  await p3.mouse.click(480, 108); await p3.waitForTimeout(800);
  R.afterContinueClick = await p3.evaluate(() => (window.__VNGT_DEBUG__ ? window.__VNGT_DEBUG__.isActive() : 'no-debug'));
  await shot(p3, 't017-09-continue-click-locked.png');
  // Tải ván lưu (3 ô) -> ô 1
  await p3.mouse.click(196, 410); await p3.waitForTimeout(600);
  await shot(p3, 't017-10-load-modal.png');
  await p3.mouse.click(533, 133); await p3.waitForTimeout(1500); // "Tải ván" ô 1 (bản lưu M2)
  R.afterLoadM2Slot = await p3.evaluate(() => (window.__VNGT_DEBUG__ ? window.__VNGT_DEBUG__.isActive() : 'no-debug(chưa vào World)'));
  await shot(p3, 't017-11-load-m2-slot-blocked.png');
  await ctx3.close();

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'browser-t017-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
