// AUDIT-2026-12-08 — mic bậc B bị từ chối/không có thiết bị + modal đồng thuận trước getUserMedia
const path = require('path');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname; const URL = 'http://localhost:5176/';
(async () => {
  const errs = []; const R = {};
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await ctx.addInitScript(() => {
    window.__gumCalls = [];
    const md = navigator.mediaDevices;
    if (md && md.getUserMedia) {
      md.getUserMedia = (c) => { window.__gumCalls.push(Date.now()); return Promise.reject(new DOMException('Permission denied', 'NotAllowedError')); };
    }
  });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e));
  await page.goto(URL, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  // 1) Online with fresh settings -> consent modal must show before any getUserMedia
  await page.keyboard.press('KeyO'); await page.waitForTimeout(800);
  R.afterO = await page.evaluate(() => ({ gum: window.__gumCalls.length }));
  await page.screenshot({ path: path.join(OUT, '08-consent-modal-online.png') });
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  // 2) Accept consent via settings storage, then start solo -> mic start rejected -> fallback?
  await page.evaluate(() => { const k = 'vngt.settings'; const raw = localStorage.getItem(k); const s = raw ? JSON.parse(raw) : {}; s.micConsentAccepted = true; localStorage.setItem(k, JSON.stringify(s)); });
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 10000 });
  await page.waitForTimeout(1500);
  R.solo = await page.evaluate(() => { const t = window.__VNGT_DEBUG__.voiceTelemetry(); return { gum: window.__gumCalls.length, active: t && t.active, error: t && t.error, noMic: t && t.prefs && t.prefs.noMicMode }; });
  await page.screenshot({ path: path.join(OUT, '09-solo-mic-denied-hud.png') });
  R.whisper = await page.evaluate(() => { const d = window.__VNGT_DEBUG__; d.pause(); d.whisperText('nhỏ thôi'); d.step(2); const s = d.getState(); d.resume(); return s.actors[s.mainActor].bubble; });
  R.errors = errs;
  require('fs').writeFileSync(path.join(OUT, 'browser-audit-mic-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
