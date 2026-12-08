// AUDIT-2026-12-08 — kiểm trình duyệt độc lập (Claude qa-tester). Chạy: node browser-audit.cjs (dev server :5176)
const path = require('path');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const URL = 'http://localhost:5176/';
(async () => {
  const errs = [], http = [], gum = [];
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await ctx.addInitScript(() => {
    window.__gumCalls = [];
    const md = navigator.mediaDevices;
    if (md && md.getUserMedia) {
      const orig = md.getUserMedia.bind(md);
      md.getUserMedia = (c) => { window.__gumCalls.push(Date.now()); return orig(c); };
    }
  });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e));
  page.on('response', (r) => { if (r.status() >= 400) http.push(`${r.status()} ${r.url()}`); });
  const R = {};
  const shot = (n) => page.screenshot({ path: path.join(OUT, n) });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot('01-title-fresh.png');
  // New solo game (default mode) with Út
  await page.keyboard.press('Digit4'); await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 10000 });
  await page.waitForTimeout(1200);
  R.start = await page.evaluate(() => { const s = window.__VNGT_DEBUG__.getState(); return { levelId: s.levelId, day: s.day, phase: s.phase, main: s.mainActor, gum: window.__gumCalls.length, voice: window.__VNGT_DEBUG__.voiceTelemetry() && { active: window.__VNGT_DEBUG__.voiceTelemetry().active, error: window.__VNGT_DEBUG__.voiceTelemetry().error, noMic: window.__VNGT_DEBUG__.voiceTelemetry().prefs && window.__VNGT_DEBUG__.voiceTelemetry().prefs.noMicMode } }; });
  await shot('02-world-start-solo.png');
  R.saveKeysAfterStart = await page.evaluate(() => Object.keys(localStorage));
  // drive sim deterministically: advance to work_morning then save
  await page.evaluate(() => { const d = window.__VNGT_DEBUG__; d.pause(); d.jumpPhase('work_morning'); d.step(3); d.resume(); });
  await page.waitForTimeout(600);
  R.slot1AfterPhase = await page.evaluate(() => { const raw = localStorage.getItem('vngt.save.1'); if (!raw) return null; const r = JSON.parse(raw); return { v: r.schemaVersion, phase: r.payload.phase, day: r.payload.day, finished: r.summary.finished }; });
  // whisper + ping through stone wall in no-mic
  R.whisper = await page.evaluate(() => { const d = window.__VNGT_DEBUG__; d.pause(); d.whisperText('đi thôi'); d.step(2); const s = d.getState(); d.resume(); return { bubble: s.actors[s.mainActor].bubble }; });
  // Reload -> Title -> Continue label
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await shot('03-title-after-reload-continue.png');
  const box = await page.locator('canvas').first().boundingBox();
  R.canvas = box;
  // click Continue (game coords 480,108)
  const sx = box.width / 960, sy = box.height / 540;
  await page.mouse.click(box.x + 480 * sx, box.y + 112 * sy);
  await page.waitForTimeout(1500);
  R.afterContinue = await page.evaluate(() => { try { const s = window.__VNGT_DEBUG__.getState(); return { phase: s.phase, day: s.day, tick: s.tick, main: s.mainActor }; } catch (e) { return String(e); } });
  await shot('04-after-continue.png');
  // Hai Lò private scene (player owns hai_lo) at 17:30 on m1
  await page.evaluate(() => window.__VNGT_DEBUG__.newGame(2026, 'hai_lo', 'm1'));
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__VNGT_DEBUG__; d.pause(); d.setClock(17, 30); d.step(3); });
  await page.waitForTimeout(500);
  R.haiLo = await page.evaluate(() => { const s = window.__VNGT_DEBUG__.getState(); return { phase: s.phase, modal: s.haiLoPrivate.modalOpen, clock: s.clockMinutes }; });
  await shot('05-hailo-private-modal.png');
  await page.evaluate(() => { const d = window.__VNGT_DEBUG__; d.haiLoChoice('im'); d.step(2); d.setClock(19, 0); d.step(3); });
  await page.waitForTimeout(500);
  R.h3 = await page.evaluate(() => { const s = window.__VNGT_DEBUG__.getState(); return { active: s.h3State.active, h3Active: s.h3Active }; });
  await shot('06-h3.png');
  // Full night 30 window strip
  await page.evaluate(() => window.__VNGT_DEBUG__.newGame(99, 'hai_lo', 'full'));
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const d = window.__VNGT_DEBUG__; d.pause(); d.jumpPhase('night30'); d.step(2); d.set('tileOverrides.15,17', '.'); d.teleport('hai_lo', 16, 17); d.step(2); });
  await page.waitForTimeout(600);
  await shot('07-full-night30-window-strip.png');
  R.gumCalls = await page.evaluate(() => window.__gumCalls.length);
  R.errors = errs; R.http = http;
  require('fs').writeFileSync(path.join(OUT, 'browser-audit-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
