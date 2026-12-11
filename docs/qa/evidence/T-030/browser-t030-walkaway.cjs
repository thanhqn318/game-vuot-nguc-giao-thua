// QA T-030 — ca biên: đang giữ E để gõ ở góc gõ rồi đi ra khỏi góc (vẫn giữ E).
// Kỳ vọng: sim coi như nhả; tiếng gõ đang chờ được chốt từ sau ~700 ms im lặng.
// Đo: knockState.pressTick và lúc tiếng gõ chờ (".") được chốt thành lượt gõ.
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const BASE = 'http://localhost:5176/';

(async () => {
  const R = { errors: [] };
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => R.errors.push('pageerror: ' + e));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.mouse.click(756, 436); // Để sau
  await page.waitForTimeout(300);
  const dbg = (fn, ...a) => page.evaluate(([f, args]) => window.__VNGT_DEBUG__[f](...args), [fn, a]);
  const me = await page.evaluate(() => window.__VNGT_DEBUG__.getState().players.local.actorId);
  await dbg('setClock', 12, 30);
  await page.waitForTimeout(300);
  await dbg('teleport', me, 5, 9);
  await page.waitForTimeout(500);
  await page.keyboard.down('KeyE'); await page.waitForTimeout(120); await page.keyboard.up('KeyE'); // mở bàn
  await page.waitForTimeout(300);
  const snap = () => page.evaluate((m) => {
    const s = window.__VNGT_DEBUG__.getState();
    return { tick: s.tick, pressTick: s.knockState.pressTick ?? null, taps: s.knockState.taps.map((t) => t.kind).join(''),
      mine: s.knockState.recentWords.filter((e) => e.sender === m).length, bubble: s.actors[m].bubble && s.actors[m].bubble.text, x: Math.round(s.actors[m].x), y: Math.round(s.actors[m].y) };
  }, me);
  R.start = await snap();
  // 1 tiếng ngắn đang chờ chốt
  await page.keyboard.down('KeyE'); await page.waitForTimeout(100); await page.keyboard.up('KeyE');
  await page.waitForTimeout(150);
  // bấm giữ E rồi đi sang phải (vẫn giữ E)
  await page.keyboard.down('KeyE');
  await page.waitForTimeout(100);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowRight');
  R.afterWalk = await snap();
  await page.keyboard.up('KeyE');
  R.series = [];
  for (let i = 0; i < 9; i++) { await page.waitForTimeout(500); R.series.push(await snap()); }
  const cmds = (await dbg('getRecording')).commands.filter((c) => c.type === 'knock_press' || c.type === 'knock_tap').map((c) => `${c.tick}:${c.type}${c.durationMs !== undefined ? '(' + c.durationMs + ')' : ''}`);
  R.knockCmds = cmds;
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'browser-t030-walkaway-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
