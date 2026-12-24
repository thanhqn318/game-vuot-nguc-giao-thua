// QA T-036a/T-038/T-039 (chép từ T-032/qa-t032-m1a-kb-run.cjs) — hồi quy M1a chơi bằng bàn phím/chuột thật (không lệnh debug sửa trạng thái; móc debug chỉ ĐỌC).
// Theo tuyến của replay vàng `m1a-kb-title-escape.json`: Tiêu đề → Enter → T qua các pha → H3 bấm "c) Im lặng" →
// Đêm 30: Út giữ E dũa song (giữ từ lúc "Lặng") → phím 2, ↓, giữ E nhấc song, giữ E qua cửa sổ → phím 1, ↑, giữ E qua cửa sổ.
// Phần đêm 30 dùng E/A + đổi nhân vật — đúng chỗ T-032 sửa (knockKeys.ts).
// Chạy: dev server :5176, rồi `node qa-t032-m1a-kb-run.cjs [port]`.
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const PORT = process.argv[2] || '5188';

(async () => {
  const R = { errors: [], steps: [] };
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  page.on('pageerror', (e) => R.errors.push('' + e));
  const log = (m) => { R.steps.push(m); console.log(m); };
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(OUT, 'reg-m1a-kb-00-title.png') });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.mouse.click(756, 436); // đóng lời mời mic
  await page.waitForTimeout(300);
  const st = () => page.evaluate(() => window.__VNGT_DEBUG__.isActive() ? window.__VNGT_DEBUG__.getState() : null);
  const key = async (k, ms = 120) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
  // Giữ trạng thái + bản ghi gần nhất (WorldScene đóng ngay khi đêm 30 kết thúc → sau đó không đọc được nữa).
  let lastState = null, lastRec = null;
  const snap = async () => {
    const r = await page.evaluate(() => (window.__VNGT_DEBUG__.isActive() ? { s: window.__VNGT_DEBUG__.getState(), rec: window.__VNGT_DEBUG__.getRecording() } : null));
    if (r) { lastState = r.s; lastRec = r.rec; }
    return r ? r.s : null;
  };
  const holdUntil = async (k, cond, maxMs) => {
    await page.keyboard.down(k);
    const t0 = Date.now();
    let s = await snap();
    while (s && !cond(s) && Date.now() - t0 < maxMs) { await page.waitForTimeout(100); s = await snap(); }
    await page.keyboard.up(k);
    return { s: s || lastState, ms: Date.now() - t0 };
  };
  const who = (x, id) => { const a = x.actors[id]; return `${id}@(${Math.round(a.x)},${Math.round(a.y)}) inCellar=${!!a.inCellar} caught=${!!a.caughtNight30} escort=${!!a.escort} busy=${a.busyActionId || '-'}`; };

  // 1. Bỏ qua các pha bằng T tới đêm 30
  let s = await st();
  let h3Clicked = false;
  for (let i = 0; i < 80 && s && s.phase !== 'night30_m1'; i++) {
    if (s.h3State && s.h3State.active && !h3Clicked) {
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(OUT, 'reg-m1a-kb-01-h3.png') });
      await page.mouse.click(690, 200); // "c) Im lặng"
      h3Clicked = true;
      log(`H3 lúc ${s.clockMinutes} phút: bấm c) Im lặng`);
      await page.waitForTimeout(600);
    }
    await key('KeyT');
    await page.waitForTimeout(1600);
    s = await st();
  }
  if (!s || s.phase !== 'night30_m1') throw new Error('Không tới được đêm 30: phase=' + (s && s.phase));
  log(`Tới đêm 30 (tick ${s.tick}); H3 = ${s.h3State.winningChoice}; Út túi ${JSON.stringify(s.actors.ut_ren.bag)}`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'reg-m1a-kb-02-night30.png') });

  // 2. Chờ tới lúc "Lặng" (30–35 s, ngay trước pháo liên tục 35–85 s) rồi Út giữ E tới khi đứt song
  //    (dũa ngoài tiếng pháo với Cảnh giác 1 là lộ ngay — đúng thiết kế; replay vàng cũng giữ E từ 34,5 s).
  //    M1: Đêm 30 rút gọn 90 s, pháo 6–10 s, 18–22 s, LIÊN TỤC 35–85 s; "Lặng" 30–35 s (khóa điều khiển).
  for (let i = 0; i < 1200 && s && s.phaseElapsedMs < 33500; i++) { await page.waitForTimeout(50); s = await st(); }
  log(`Bắt đầu giữ E ở giây ${s && Math.round(s.phaseElapsedMs / 100) / 10} của đêm 30 (tick ${s && s.tick})`);
  let r = await holdUntil('KeyE', (x) => x.night30BarsCut >= 1, 90000);
  log(`Út giữ E ${Math.round(r.ms / 100) / 10} s → night30BarsCut=${r.s && r.s.night30BarsCut}`);
  await page.screenshot({ path: path.join(OUT, 'reg-m1a-kb-03-bars-cut.png') });
  await page.waitForTimeout(200);
  // 3. Hai Lò: phím 2, ↓, giữ E nhấc song, nhả, giữ E qua cửa sổ
  await key('Digit2'); await page.waitForTimeout(600);
  await key('ArrowDown', 100); await page.waitForTimeout(150);
  r = await holdUntil('KeyE', (x) => x.night30BarsLifted >= 1, 8000);
  log(`Hai Lò giữ E ${Math.round(r.ms / 100) / 10} s → night30BarsLifted=${r.s && r.s.night30BarsLifted}`);
  await page.waitForTimeout(250);
  r = await holdUntil('KeyE', (x) => x.night30EscapedActors.includes('hai_lo'), 6000);
  log(`Hai Lò qua cửa sổ: ${r.s && JSON.stringify(r.s.night30EscapedActors)}`);
  await page.screenshot({ path: path.join(OUT, 'reg-m1a-kb-04-hailo-out.png') });
  // 4. Tí: phím 1, ↑, giữ E qua cửa sổ
  s = await snap();
  if (s) log('Trước khi đổi sang Tí: ' + who(s, 'ti_sao') + ' · ' + who(s, 'hai_lo') + ` · night30Phase=${s.night30Phase}`);
  await key('Digit1'); await page.waitForTimeout(600);
  s = await snap();
  if (s) log('Sau phím 1: cầm ' + s.players.local.actorId + ' · ' + who(s, 'ti_sao'));
  await key('ArrowUp', 60); await page.waitForTimeout(150);
  r = await holdUntil('KeyE', (x) => x.night30EscapedActors.includes('ti_sao') || x.night30Outcome !== 'none', 6000);
  log(`Tí qua cửa sổ: ${r.s && JSON.stringify(r.s.night30EscapedActors)} outcome=${r.s && r.s.night30Outcome}`);
  // 5. Chờ kết đêm 30
  const t0 = Date.now();
  s = await st();
  while (s && s.night30Outcome === 'none' && Date.now() - t0 < 60000) { await page.waitForTimeout(100); s = await snap(); }
  const fs_ = lastState;
  const rec = lastRec;
  R.final = fs_ ? { lastSeenTick: fs_.tick, outcome: fs_.night30Outcome, escaped: fs_.night30EscapedActors, canhGiac: fs_.canhGiac, phase: fs_.phase, ti: who(fs_, 'ti_sao') } : null;
  if (rec) {
    R.debugCmds = rec.commands.filter((c) => c.type === 'debug').length;
    R.cmdTypes = [...new Set(rec.commands.map((c) => c.type))];
    R.lastCmds = rec.commands.filter((c) => c.type !== 'input' || c.input.interact || c.input.moveX || c.input.moveY)
      .slice(-14).map((c) => `${c.tick}:${c.type}${c.type === 'input' ? `(${c.input.moveX},${c.input.moveY},${c.input.interact ? 'E' : '-'})` : c.type === 'switch_actor' ? `(${c.actorId})` : ''}`);
  }
  await page.waitForTimeout(4000);
  await page.screenshot({ path: path.join(OUT, 'reg-m1a-kb-05-ending.png') });
  log('Kết: ' + JSON.stringify(R.final));
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'reg-m1a-kb-run-result.json'), JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
