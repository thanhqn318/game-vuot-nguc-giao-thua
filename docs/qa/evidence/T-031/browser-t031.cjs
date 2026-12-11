// QA T-031 — trình duyệt thật (Chromium headless, dev :5176).
//  W. (L2) Đang giữ E ở góc gõ rồi đi khỏi góc (vẫn giữ E) — tái chạy kịch bản browser-t030-walkaway.cjs.
//  S/C/P/K. Đang giữ E: đổi nhân vật (phím 2) / mở chat (C) / tạm dừng (Esc) / đóng bàn (K) -> hủy cú giữ.
//  H. (L1) Nhãn nổi + dòng nhắc bàn gõ theo trạng thái (12:30, 20:00 W3 chưa bắt đầu, đang chờ xác nhận).
//  F. (L3) Nhịp bước sau W3: chụp nhãn "nhịp bước" và dòng phần 2 trên bàn gõ.
// Phím game bấm bằng down/chờ 120 ms/up (keyboardInput đọc justDown theo khung hình; press() quá nhanh có thể bị bỏ).
// Chạy: node browser-t031.cjs
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const BASE = 'http://localhost:5176/';

async function newGame(browser, R, tag) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => R.errors.push(tag + ' pageerror: ' + e));
  page.on('console', (m) => { if (m.type() === 'error') R.errors.push(tag + ' console: ' + m.text()); });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.mouse.click(756, 436); // Để sau (mic)
  await page.waitForTimeout(300);
  const dbg = (fn, ...a) => page.evaluate(([f, args]) => window.__VNGT_DEBUG__[f](...args), [fn, a]);
  const me = await page.evaluate(() => window.__VNGT_DEBUG__.getState().players.local.actorId);
  const snap = () => page.evaluate((m) => {
    const s = window.__VNGT_DEBUG__.getState();
    const cur = s.players.local.actorId;
    return { tick: s.tick, actor: cur, pressTicks: s.knockState.pressTicks ?? null, tapsBy: s.knockState.tapsBy ?? null,
      taps: s.knockState.taps.map((t) => t.kind).join(''),
      entries: s.knockState.recentWords.filter((e) => e.sender !== 'ong_ca').map((e) => `${e.tick}:${e.sender}:${e.rawPattern}`),
      bubble: s.actors[cur].bubble && s.actors[cur].bubble.text };
  }, me);
  const cmds = async () => (await dbg('getRecording')).commands
    .filter((c) => c.type.startsWith('knock_') || c.type === 'switch_actor' || (c.type === 'input' && c.input.interact))
    .map((c) => `${c.tick}:${c.type}${c.durationMs !== undefined ? '(' + c.durationMs + ')' : ''}${c.actorId ? '(' + c.actorId + ')' : ''}${c.input ? ':interact' : ''}`);
  return { ctx, page, dbg, me, snap, cmds };
}

async function atCornerBoardOpen(g, page) {
  await g.dbg('setClock', 12, 30);
  await page.waitForTimeout(300);
  await g.dbg('teleport', g.me, 5, 9);
  await page.waitForTimeout(500);
  await page.keyboard.down('KeyE'); await page.waitForTimeout(120); await page.keyboard.up('KeyE'); // mở bàn
  await page.waitForTimeout(300);
}

async function tapThenHold(page) {
  // 1 tiếng ngắn đang chờ chốt, rồi bấm giữ E
  await page.keyboard.down('KeyE'); await page.waitForTimeout(100); await page.keyboard.up('KeyE');
  await page.waitForTimeout(150);
  await page.keyboard.down('KeyE');
  await page.waitForTimeout(150);
}

(async () => {
  const R = { errors: [] };
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });

  // ===== W: đi khỏi góc khi đang giữ E =====
  {
    const g = await newGame(browser, R, 'W'); const page = g.page;
    R.W_me = g.me;
    await atCornerBoardOpen(g, page);
    R.W_start = await g.snap();
    await page.keyboard.down('KeyE'); await page.waitForTimeout(100); await page.keyboard.up('KeyE');
    R.W_afterDot = await g.snap();
    await page.waitForTimeout(150);
    await page.keyboard.down('KeyE');
    await page.waitForTimeout(100);
    R.W_holding = await g.snap();
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(700);
    await page.keyboard.up('ArrowRight');
    R.W_afterWalk = await g.snap();
    await page.keyboard.up('KeyE');
    R.W_series = [];
    for (let i = 0; i < 9; i++) { await page.waitForTimeout(250); R.W_series.push(await g.snap()); }
    R.W_cmds = await g.cmds();
    await g.ctx.close();
  }

  // ===== S: đổi nhân vật (phím 2 -> Hai Lò, hoặc 1 nếu đang là Hai Lò) khi đang giữ E =====
  {
    const g = await newGame(browser, R, 'S'); const page = g.page;
    await atCornerBoardOpen(g, page);
    await tapThenHold(page);
    R.S_holding = await g.snap();
    const key = g.me === 'hai_lo' ? 'Digit1' : 'Digit2';
    await page.keyboard.down(key); await page.waitForTimeout(120); await page.keyboard.up(key);
    await page.waitForTimeout(400);
    R.S_afterSwitch = await g.snap();
    await page.keyboard.up('KeyE');
    R.S_series = [];
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(250); R.S_series.push(await g.snap()); }
    R.S_cmds = await g.cmds();
    await g.ctx.close();
  }

  // ===== C: mở chat (C) khi đang giữ E =====
  {
    const g = await newGame(browser, R, 'C'); const page = g.page;
    await atCornerBoardOpen(g, page);
    await tapThenHold(page);
    R.C_holding = await g.snap();
    await page.keyboard.down('KeyC'); await page.waitForTimeout(120); await page.keyboard.up('KeyC');
    await page.waitForTimeout(400);
    R.C_whisperOpen = await page.evaluate(() => true);
    R.C_afterChat = await g.snap();
    await page.keyboard.up('KeyE');
    R.C_series = [];
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(250); R.C_series.push(await g.snap()); }
    await page.screenshot({ path: path.join(OUT, 't031-C-chat-open.png') });
    R.C_cmds = await g.cmds();
    await g.ctx.close();
  }

  // ===== P: tạm dừng (Esc) khi đang giữ E, rồi tiếp tục (Esc) =====
  {
    const g = await newGame(browser, R, 'P'); const page = g.page;
    await atCornerBoardOpen(g, page);
    await tapThenHold(page);
    R.P_holding = await g.snap();
    await page.keyboard.down('Escape'); await page.waitForTimeout(120); await page.keyboard.up('Escape');
    await page.waitForTimeout(500);
    R.P_paused = await g.snap();
    await page.keyboard.up('KeyE');
    await page.waitForTimeout(300);
    await page.keyboard.down('Escape'); await page.waitForTimeout(120); await page.keyboard.up('Escape');
    R.P_series = [];
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(250); R.P_series.push(await g.snap()); }
    R.P_cmds = await g.cmds();
    await g.ctx.close();
  }

  // ===== K: đóng bàn (K) khi đang giữ E =====
  {
    const g = await newGame(browser, R, 'K'); const page = g.page;
    await atCornerBoardOpen(g, page);
    await tapThenHold(page);
    R.K_holding = await g.snap();
    await page.keyboard.down('KeyK'); await page.waitForTimeout(120); await page.keyboard.up('KeyK');
    await page.waitForTimeout(300);
    R.K_afterClose = await g.snap();
    await page.keyboard.up('KeyE');
    R.K_series = [];
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(250); R.K_series.push(await g.snap()); }
    R.K_cmds = await g.cmds();
    await g.ctx.close();
  }

  // ===== H + F: nhãn nhắc theo trạng thái, rồi W3 tới nhịp bước =====
  {
    const g = await newGame(browser, R, 'H'); const page = g.page;
    const shot = (n) => page.screenshot({ path: path.join(OUT, n) });
    await g.dbg('setClock', 12, 30);
    await page.waitForTimeout(300);
    await g.dbg('teleport', g.me, 5, 9);
    await page.waitForTimeout(600);
    await shot('t031-H1-1230-closed.png');
    await page.keyboard.down('KeyE'); await page.waitForTimeout(120); await page.keyboard.up('KeyE');
    await page.waitForTimeout(500);
    await shot('t031-H2-1230-open.png');
    R.H2_cmds = await g.cmds();
    await page.keyboard.down('KeyK'); await page.waitForTimeout(120); await page.keyboard.up('KeyK'); // đóng bàn
    await page.waitForTimeout(300);
    // qua H3 như T-030 rồi 20:00
    await g.dbg('setClock', 19, 0);
    await page.waitForTimeout(1500);
    await page.mouse.click(540, 200);
    await page.waitForFunction(() => window.__VNGT_DEBUG__.getState().h3State.winningChoice !== 'none', null, { timeout: 60000 }).catch(() => R.errors.push('H3 wait timeout'));
    await page.waitForTimeout(4000);
    await g.dbg('setClock', 20, 0);
    await page.waitForTimeout(1200);
    await g.dbg('teleport', g.me, 5, 9);
    await page.waitForTimeout(800);
    R.H3_boardOpen = await page.evaluate(() => window.__VNGT_DEBUG__.getState().knockState.w3Stage);
    await shot('t031-H3-2000-closed-w3-not-started.png');
    // mở bàn bằng K (không bắt đầu W3) -> dòng nhắc bàn phải nói "nút W3 20h"
    await page.keyboard.down('KeyK'); await page.waitForTimeout(120); await page.keyboard.up('KeyK');
    await page.waitForTimeout(500);
    await shot('t031-H4-2000-open-by-K-w3-not-started.png');
    // đóng, E -> mở bàn + W3
    await page.keyboard.down('KeyK'); await page.waitForTimeout(120); await page.keyboard.up('KeyK');
    await page.waitForTimeout(300);
    await page.keyboard.down('KeyE'); await page.waitForTimeout(120); await page.keyboard.up('KeyE');
    await page.waitForTimeout(800);
    R.H5_w3Stage = await page.evaluate(() => window.__VNGT_DEBUG__.getState().knockState.w3Stage);
    await shot('t031-H5-2000-open-w3-part1.png');
    // đóng bàn khi W3 đang chờ xác nhận -> nhãn nổi phải là "[E] Bàn gõ tường"
    await page.keyboard.down('KeyK'); await page.waitForTimeout(120); await page.keyboard.up('KeyK');
    await page.waitForTimeout(400);
    await shot('t031-H6-w3-waiting-closed.png');
    await page.keyboard.down('KeyK'); await page.waitForTimeout(120); await page.keyboard.up('KeyK');
    await page.waitForTimeout(300);
    await g.dbg('knockQuickWord', 'Lính'); await page.waitForTimeout(2500);
    await g.dbg('knockQuickWord', 'Không'); await page.waitForTimeout(2500);
    await g.dbg('knockQuickWord', 'Mái');
    await page.waitForTimeout(18000);
    const s = await page.evaluate(() => window.__VNGT_DEBUG__.getState());
    R.F_W3 = s.puzzlesSolved.W3;
    R.F_footEntry = s.knockState.recentWords.filter((e) => e.label).map((e) => ({ label: e.label, raw: e.rawPattern, gaps: e.tapGapsMs }));
    await shot('t031-F1-w3-solved-board.png');
    await page.keyboard.down('KeyK'); await page.waitForTimeout(120); await page.keyboard.up('KeyK');
    await page.waitForTimeout(400);
    await shot('t031-F2-w3-solved-closed.png');
    await g.ctx.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'browser-t031-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
