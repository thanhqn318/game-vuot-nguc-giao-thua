// QA T-039 #2/#8: thanh giữ Q — dừng mô phỏng (debug pause) giữa lúc giữ để chụp đúng thời điểm; đo các mức giữ thật bằng phím.
const path = require('path'); const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname; const PORT = process.argv[2] || '5188';
(async () => {
  const R = []; const log = (m) => { R.push(m); console.log(m); };
  const browser = await chromium.launch({ headless: true, channel: 'chromium' }); const zp = await (await browser.newContext({ viewport: { width: 1200, height: 675 } })).newPage();
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); page.on('pageerror', (e) => log('LỖI ' + e));
  await page.goto(`http://localhost:${PORT}/?m2=1`, { waitUntil: 'networkidle' }); await page.waitForTimeout(2500);
  await page.keyboard.press('KeyM', { delay: 80 }); await page.keyboard.press('Digit3', { delay: 80 }); await page.keyboard.press('Enter', { delay: 80 });
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 }); await page.waitForTimeout(1000); await page.mouse.click(756, 436);
  const D = (f, a) => page.evaluate(f, a); const st = () => D(() => window.__VNGT_DEBUG__.getState()); const set = (p, v) => D(([p, v]) => window.__VNGT_DEBUG__.set(p, v), [p, v]);
  const shot = async (name) => { const cam = await D(() => window.__VNGT_DEBUG__.camera()); const e = (await st()).actors.thay_khai; const buf = await page.screenshot(); const x = Math.max(0, Math.min(560, Math.round((e.x - cam.scrollX) * 2 - 200))), y = Math.max(0, Math.min(315, Math.round((e.y - cam.scrollY) * 2 - 150))); await zp.setContent(`<body style="margin:0;background:#000;overflow:hidden"><img src="data:image/png;base64,${buf.toString('base64')}" style="image-rendering:pixelated;position:absolute;width:2880px;left:${-x * 3}px;top:${-y * 3}px"></body>`); await zp.waitForTimeout(80); await zp.screenshot({ path: path.join(OUT, name + '-zoom.png') }); };
  await D(() => window.__VNGT_DEBUG__.setClock(8, 0)); await set('storyPause', { w2: true }); await set('enemies', []); await D(() => { window.__VNGT_DEBUG__.teleport('thay_khai', 48, 28); window.__VNGT_DEBUG__.teleport('ti_sao', 50, 28); }); await set('actors.ti_sao.suspicion', 55); await page.waitForTimeout(700);
  for (const ms of [150, 280, 340, 500, 700, 780, 860, 1000]) {
    await set('khaiExplainUsedToday', false); await set('actors.ti_sao.suspicion', 55); await set('actors.thay_khai.bubble', null); await page.waitForTimeout(120);
    const real = await D(async (ms) => { const ev = (t) => window.dispatchEvent(new KeyboardEvent(t, { key: 'q', code: 'KeyQ', keyCode: 81, which: 81, bubbles: true })); const t0 = performance.now(); ev('keydown'); await new Promise((r) => { const f = () => (performance.now() - t0 >= ms ? r() : requestAnimationFrame(f)); f(); }); ev('keyup'); return performance.now() - t0; }, ms);
    await page.waitForTimeout(180); const s = await st(); log(`giữ ${real.toFixed(0)} ms → lượt=${s.khaiExplainUsedToday} Tí=${s.actors.ti_sao.suspicion} "${s.actors.thay_khai.bubble?.text ?? ''}"`);
  }
  await set('khaiExplainUsedToday', false); await set('actors.ti_sao.suspicion', 55); await set('actors.thay_khai.bubble', null); await page.waitForTimeout(150);
  for (const [nm, want] of [['t039-04a-giu-q-250ms', 250], ['t039-04b-giu-q-300ms', 300], ['t039-04c-giu-q-600ms', 600], ['t039-04d-giu-q-750ms', 750]]) {
    await D(() => window.__VNGT_DEBUG__.pause()); await page.keyboard.down('KeyQ'); await page.waitForTimeout(80); await D((n) => { window.__VNGT_DEBUG__.step(n); }, want / 50); await page.waitForTimeout(120); log(`${nm}: qHoldMs=${(await st()).actors.thay_khai.qHoldMs}`); await shot(nm); await D(() => window.__VNGT_DEBUG__.resume()); await page.keyboard.up('KeyQ'); await page.waitForTimeout(200); const s = await st(); log(`   nhả → lượt=${s.khaiExplainUsedToday} "${s.actors.thay_khai.bubble?.text ?? ''}"`); await set('actors.thay_khai.bubble', null); await set('khaiExplainUsedToday', false); await set('actors.ti_sao.suspicion', 55); await page.waitForTimeout(150);
  }
  await browser.close(); fs.writeFileSync(path.join(OUT, 'qa-t039-hold-result.json'), JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
