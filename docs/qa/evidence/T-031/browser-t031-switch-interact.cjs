// QA T-031 — nghi lỗi: đang giữ E gõ ở góc gõ, bấm 2 đổi sang Hai Lò (vẫn giữ E) -> Hai Lò nhận cạnh lên của E.
// Đặt Hai Lò cạnh chỗ giấu gạch lỏng (6,7) để xem E có kích hoạt tương tác của Hai Lò không.
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
(async () => {
  const R = { errors: [] };
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  page.on('pageerror', (e) => R.errors.push('' + e));
  await page.goto('http://localhost:5176/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.mouse.click(756, 436);
  await page.waitForTimeout(300);
  const dbg = (fn, ...a) => page.evaluate(([f, args]) => window.__VNGT_DEBUG__[f](...args), [fn, a]);
  const key = async (k, ms = 120) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
  const me = await page.evaluate(() => window.__VNGT_DEBUG__.getState().players.local.actorId);
  await dbg('setClock', 12, 30); await page.waitForTimeout(300);
  await dbg('teleport', me, 5, 9);
  await dbg('teleport', 'hai_lo', 6, 8);
  await page.waitForTimeout(500);
  await key('KeyE'); await page.waitForTimeout(300); // mở bàn
  await key('KeyE', 100); await page.waitForTimeout(150);
  await page.keyboard.down('KeyE'); await page.waitForTimeout(150);
  await key('Digit2');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, 't031-S2-switch-while-holding-E.png') });
  await page.keyboard.up('KeyE');
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => window.__VNGT_DEBUG__.getState());
  R.actor = s.players.local.actorId;
  R.haiLo = { hold: s.actors.hai_lo.holdInteract ?? s.actors.hai_lo.hold ?? null, bubble: s.actors.hai_lo.bubble, uiPanel: null };
  R.logs = (await dbg('getLogs')).slice(-8).map((l) => `${l.tag}:${l.message}`);
  R.cmds = (await dbg('getRecording')).commands.filter((c) => c.type !== 'input' || c.input.interact).map((c) => `${c.tick}:${c.type}${c.input ? ':interact' : ''}`).slice(-10);
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'browser-t031-switch-interact-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
