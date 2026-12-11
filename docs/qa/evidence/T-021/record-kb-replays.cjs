// T-021 (phần QA): ghi replay vàng bằng BÀN PHÍM THẬT trong trình duyệt, bắt đầu từ màn tiêu đề (Enter),
// chạy hết ngày 28 + Đêm 30 rút gọn tới màn "Sự thật" mini. Không gọi teleport/set/setClock/jumpPhase.
// Móc __VNGT_DEBUG__ chỉ được dùng để ĐỌC trạng thái (getState) và lấy bản ghi (getRecording) / kiểm replay().
//   node record-kb-replays.cjs wait     -> chỉ bấm T qua ngày, đêm 30 để yên -> hết giờ (ca chống kẹt B, lỡ P3)
//   node record-kb-replays.cjs escape   -> bấm T qua ngày (H3 bỏ phiếu bằng chuột), đêm 30: Út giữ E dũa,
//                                          Hai Lò nhấc song + qua cửa sổ, Tí qua cửa sổ -> thoát
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const MODE = process.argv[2] || 'wait';
const OUT = __dirname;
const REPLAYS = path.resolve(__dirname, '../../replays');
const BASE = 'http://localhost:5176/';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const R = { mode: MODE, errors: [], phases: [] };
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  // Lấy bản ghi ở ĐẦU mỗi khung hình (trước khi Phaser xử lý hàng đợi scene) -> giữ được tick kết thúc đêm 30
  // ngay trước khi WorldScene chuyển sang EndingScene.
  await ctx.addInitScript(() => {
    const orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => orig((t) => {
      try { const d = window.__VNGT_DEBUG__; if (d && d.isActive()) window.__lastRec = d.getRecording(); } catch (e) { /* bỏ qua */ }
      cb(t);
    });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => R.errors.push('pageerror: ' + e));
  page.on('console', (m) => { if (m.type() === 'error') R.errors.push('console: ' + m.text()); });
  const tap = async (key, hold = 120) => { await page.keyboard.down(key); await sleep(hold); await page.keyboard.up(key); };
  // Mỗi lần đọc trạng thái cũng lấy luôn bản ghi (để có bản ghi tới tick cuối trước khi sang EndingScene)
  const st = async () => {
    const res = await page.evaluate(() => {
    const d = window.__VNGT_DEBUG__;
    if (!d || !d.isActive()) return null;
    const s = d.getState();
    const rec = d.getRecording();
    const a = (id) => ({ x: Math.round(s.actors[id].x), y: Math.round(s.actors[id].y), busy: s.actors[id].busyActionId, cellar: s.actors[id].inCellar });
    return { tick: s.tick, phase: s.phase, clock: s.clockMinutes, el: s.phaseElapsedMs, h3: s.h3State.active, cut: s.night30BarsCut, lifted: s.night30BarsLifted,
      esc: s.night30EscapedActors, fin: s.night30Finished, out: s.night30Outcome, cur: s.players.local.actorId,
      ut: a('ut_ren'), hl: a('hai_lo'), ti: a('ti_sao'), utBag: s.actors.ut_ren.bag, privModal: s.haiLoPrivate && s.haiLoPrivate.modalOpen, rec };
    });
    if (!res) return null;
    lastRec = res.rec;
    delete res.rec;
    return res;
  };
  let lastRec = null;
  const grabRec = async () => {
    const rec = await page.evaluate(() => { const d = window.__VNGT_DEBUG__; return d && d.isActive() ? d.getRecording() : null; });
    if (rec) lastRec = rec;
  };

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await sleep(3000);
  await page.screenshot({ path: path.join(OUT, `kb-${MODE}-00-title.png`) });
  await tap('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await sleep(1000);

  // ---- Ngày 28: bấm T (Đợi) để sang giai đoạn kế; H3 thì bỏ phiếu bằng chuột
  let lastPhase = '';
  let votedH3 = false;
  for (let guard = 0; guard < 400; guard++) {
    const s = await st();
    if (!s) break;
    if (s.phase !== lastPhase) { R.phases.push({ phase: s.phase, tick: s.tick, clock: s.clock }); lastPhase = s.phase; }
    if (s.phase === 'night30_m1') break;
    if (s.h3 && !votedH3 && MODE === 'escape') {
      await sleep(800);
      await page.screenshot({ path: path.join(OUT, `kb-${MODE}-01-h3.png`) });
      await page.mouse.click(690, 200); // c) Im lặng
      votedH3 = true;
    }
    await tap('KeyT');
    await grabRec();
    await sleep(1500);
  }

  // ---- Đêm 30
  const n0 = await st();
  R.night0 = n0;
  await page.screenshot({ path: path.join(OUT, `kb-${MODE}-02-night-start.png`) });
  if (MODE === 'escape') {
    // Giữ E từ 34,5 s (đang "Lặng", sau báo trước 2 s) cho tới khi đứt song — đúng kịch bản L3
    for (;;) { const s = await st(); if (!s || s.el >= 34500) break; await sleep(100); }
    await page.keyboard.down('KeyE');
    for (let i = 0; i < 600; i++) { const s = await st(); if (!s || s.cut >= 1) break; await sleep(100); }
    await page.keyboard.up('KeyE');
    R.afterFile = await st();
    await page.screenshot({ path: path.join(OUT, `kb-${MODE}-03-bars-cut.png`) });
    // Hai Lò: phím 2, đi xuống tới gần song, giữ E nhấc song, rồi bấm E qua cửa sổ
    const goNear = async (who, key) => {
      await page.keyboard.down(key);
      for (let i = 0; i < 40; i++) { const s = await st(); const p = s[who]; if (Math.hypot(p.x - 248, p.y - 152) <= 20) break; await sleep(50); }
      await page.keyboard.up(key);
    };
    await tap('Digit2');
    await sleep(300);
    await goNear('hl', 'ArrowDown');
    await page.keyboard.down('KeyE');
    for (let i = 0; i < 80; i++) { const s = await st(); if (!s || s.lifted >= 1) break; await sleep(100); }
    await page.keyboard.up('KeyE');
    await sleep(200);
    await page.keyboard.down('KeyE');
    for (let i = 0; i < 40; i++) { const s = await st(); if (!s || s.esc.includes('hai_lo')) break; await sleep(100); }
    await page.keyboard.up('KeyE');
    R.afterHaiLo = await st();
    await page.screenshot({ path: path.join(OUT, `kb-${MODE}-04-hailo-out.png`) });
    // Tí: phím 1, đi lên tới gần song, bấm E qua cửa sổ
    await tap('Digit1');
    await sleep(300);
    await goNear('ti', 'ArrowUp');
    await page.keyboard.down('KeyE');
    for (let i = 0; i < 40; i++) { const s = await st(); if (!s || s.fin || s.esc.includes('ti_sao')) break; await sleep(100); }
    await page.keyboard.up('KeyE');
  }
  // chờ hết đêm / vào EndingScene, lấy bản ghi đến tick cuối còn trong WorldScene
  for (let i = 0; i < 1200; i++) {
    const s = await st();
    if (!s) break;
    R.last = s;
    await grabRec();
    if (s.fin) { await sleep(50); await grabRec(); }
    await sleep(200);
  }
  await sleep(2500);
  await page.screenshot({ path: path.join(OUT, `kb-${MODE}-05-su-that.png`) });
  R.endingActive = await page.evaluate(() => !window.__VNGT_DEBUG__.isActive());

  // Bản ghi dừng ở tick cuối cùng lấy được; kiểm lại trong trình duyệt bằng replay()
  lastRec = await page.evaluate(() => window.__lastRec);
  R.recTicks = lastRec.ticks;
  R.recHash = lastRec.finalHash;
  R.recCmdTypes = lastRec.commands.reduce((m, c) => { const k = c.type + (c.op ? ':' + c.op.kind : ''); m[k] = (m[k] || 0) + 1; return m; }, {});
  // vào lại World để có móc replay() (newGame), rồi phát lại bản ghi không vẽ
  await page.evaluate(() => window.__VNGT_DEBUG__.newGame(2026));
  await page.waitForFunction(() => window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  R.browserReplay = await page.evaluate((rec) => { const r = window.__VNGT_DEBUG__.replay(rec); return { hash: r.hash, matches: r.matches }; }, lastRec);
  fs.writeFileSync(path.join(REPLAYS, `m1a-kb-title-${MODE}.json`), JSON.stringify(lastRec));
  await browser.close();
  fs.writeFileSync(path.join(OUT, `record-kb-${MODE}-result.json`), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
