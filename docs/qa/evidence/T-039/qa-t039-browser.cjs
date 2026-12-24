// QA T-039 #8 + #1–#5 nhìn tận mắt: bản full (?m2=1), phím Q/E thật; debug chỉ dựng vị trí/giờ.
// Chạy: dev server của game ở cổng <port>, rồi `node qa-t039-browser.cjs [port]`.
const path = require('path'); const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname; const PORT = process.argv[2] || '5188';
(async () => {
  const R = { errors: [], steps: [] }; const log = (m) => { R.steps.push(m); console.log(m); };
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  const zoomPage = await (await browser.newContext({ viewport: { width: 1200, height: 675 } })).newPage();
  const start = async (actorKey) => {
    const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
    page.on('pageerror', (e) => R.errors.push('' + e)); page.on('console', (m) => { if (m.type() === 'error') R.errors.push('console: ' + m.text()); });
    await page.goto(`http://localhost:${PORT}/?m2=1`, { waitUntil: 'networkidle' }); await page.waitForTimeout(2500);
    await page.keyboard.press('KeyM', { delay: 80 }); await page.waitForTimeout(200); await page.keyboard.press(actorKey, { delay: 80 }); await page.waitForTimeout(200);
    if (actorKey === 'Digit3') await page.screenshot({ path: path.join(OUT, 't039-00-title-khai.png') });
    await page.keyboard.press('Enter', { delay: 80 }); await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 }); await page.waitForTimeout(1200);
    await page.mouse.click(756, 436); await page.waitForTimeout(300);
    const D = (f, a) => page.evaluate(f, a); const st = () => D(() => window.__VNGT_DEBUG__.getState());
    const set = (p, v) => D(([p, v]) => window.__VNGT_DEBUG__.set(p, v), [p, v]); const tp = (a, x, y) => D(([a, x, y]) => window.__VNGT_DEBUG__.teleport(a, x, y), [a, x, y]); const tpx = (a, x, y) => D(([a, x, y]) => window.__VNGT_DEBUG__.teleportPx(a, x, y), [a, x, y]);
    const shot = async (name, who, dy = 0) => { // cắt 400×225 quanh nhân vật rồi phóng 3 lần
      const cam = await D(() => window.__VNGT_DEBUG__.camera()); const s = await st(); const e = typeof who === 'string' ? s.actors[who] ?? s.enemies.find((x) => x.uid === who) : who; const cx = (e.x - cam.scrollX) * 2, cy = (e.y - cam.scrollY) * 2 + dy;
      const buf = await page.screenshot(); const x = Math.max(0, Math.min(560, Math.round(cx - 200))), y = Math.max(0, Math.min(315, Math.round(cy - 150)));
      await zoomPage.setContent(`<body style="margin:0;background:#000;overflow:hidden"><img src="data:image/png;base64,${buf.toString('base64')}" style="image-rendering:pixelated;position:absolute;width:2880px;left:${-x * 3}px;top:${-y * 3}px"></body>`); await zoomPage.waitForTimeout(80);
      await zoomPage.screenshot({ path: path.join(OUT, name + '-zoom.png') }); fs.writeFileSync(path.join(OUT, name + '.png'), buf);
    };
    return { page, D, st, set, tp, tpx, shot };
  };
  const only = process.argv[3];
  if (!only || only === 'khai') {
    const g = await start('Digit3'); let s = await g.st(); log(`vào ván: cầm ${s.players.local.actorId}, level ${s.levelId}, ngày ${s.day}`);
    await g.D(() => window.__VNGT_DEBUG__.setClock(8, 0)); await g.set('h1State.triggered', true); await g.page.waitForTimeout(150);
    // giữ đồng hồ đứng để không đổi giai đoạn khi chụp
    await g.set('storyPause', { w2: true }); await g.page.waitForTimeout(100); s = await g.st();
    const e = s.enemies.find((x) => x.uid === 'g_k2_banren'); await g.tpx('thay_khai', e.x, e.y + 20); await g.tpx('ti_sao', e.x + 30, e.y + 30); await g.set('actors.ti_sao.suspicion', 55); await g.page.waitForTimeout(400);
    await g.shot('t039-01-truoc-khi-noi', 'thay_khai');
    // chạm Q
    await g.page.keyboard.press('KeyQ', { delay: 90 }); await g.page.waitForTimeout(350); s = await g.st(); log(`chạm Q 90 ms: lính=${s.enemies.find((x) => x.uid === 'g_k2_banren').alertState}, bong bóng lính="${s.enemies.find((x) => x.uid === 'g_k2_banren').bubble?.text}", lượt giải thích=${s.khaiExplainUsedToday}`); await g.shot('t039-02-an-noi', 'thay_khai');
    // chạm lần nữa khi đang nói → còn n giây
    await g.page.waitForTimeout(2600); await g.page.keyboard.press('KeyQ', { delay: 90 }); await g.page.waitForTimeout(300); s = await g.st(); log(`chạm Q khi đang nói: "${s.actors.thay_khai.bubble?.text}"`); await g.shot('t039-03-dang-hoi', 'thay_khai');
    // giữ 500 ms rồi nhả = hủy
    await g.page.waitForTimeout(2600); await g.page.keyboard.down('KeyQ'); await g.page.waitForTimeout(520); await g.shot('t039-04-giu-q-500ms', 'thay_khai'); const held = (await g.st()).actors.thay_khai.qHoldMs; await g.page.keyboard.up('KeyQ'); await g.page.waitForTimeout(200); s = await g.st(); log(`giữ Q (lúc chụp qHoldMs=${held}) rồi nhả: lượt=${s.khaiExplainUsedToday}, Tí ng=${s.actors.ti_sao.suspicion}`);
    const holdTo = async (ms) => { const t0 = Date.now(); await g.page.keyboard.down('KeyQ'); while (Date.now() - t0 < ms) await g.page.waitForTimeout(10); await g.page.keyboard.up('KeyQ'); await g.page.waitForTimeout(150); return Date.now() - t0; };
    for (const ms of [120, 420, 650]) { await holdTo(ms); s = await g.st(); log(`giữ thật ${ms} ms: lượt=${s.khaiExplainUsedToday}, Khải nói với=${s.actors.thay_khai.talkingTo ?? '-'} "${s.actors.thay_khai.bubble?.text ?? ''}"`); }
    await holdTo(1000); s = await g.st(); log(`giữ thật 1000 ms: lượt=${s.khaiExplainUsedToday}, Tí ng=${s.actors.ti_sao.suspicion}, gắn bó Khải=${s.actors.thay_khai.ganBo}`); await g.shot('t039-05-giai-thich-xong', 'thay_khai');
    await holdTo(1000); await g.shot('t039-06-hom-nay-da-giai-thich', 'thay_khai'); log(`giữ lần 2: "${(await g.st()).actors.thay_khai.bubble?.text}"`);
    // không ai
    await g.tp('thay_khai', 45, 28); await g.page.waitForTimeout(600); await g.page.keyboard.press('KeyQ', { delay: 90 }); await g.page.waitForTimeout(250); log(`không có ai: "${(await g.st()).actors.thay_khai.bubble?.text}"`); await g.shot('t039-07-khong-co-ai', 'thay_khai');
    await g.set('khaiExplainUsedToday', false); await g.page.waitForTimeout(100); await holdTo(1000); log(`không ai cần giải thích: "${(await g.st()).actors.thay_khai.bubble?.text}"`); await g.shot('t039-08-khong-ai-can', 'thay_khai');
    // mở chat khi đang giữ Q
    await g.page.keyboard.down('KeyQ'); await g.page.waitForTimeout(250); await g.page.keyboard.press('KeyC', { delay: 60 }); await g.page.waitForTimeout(900); s = await g.st(); await g.page.keyboard.up('KeyQ'); log(`mở ô chat khi giữ Q: qHoldMs=${s.actors.thay_khai.qHoldMs}, lượt=${s.khaiExplainUsedToday}`); await g.page.keyboard.press('Escape', { delay: 60 }); await g.page.waitForTimeout(300);
    // ---- viết ----
    await g.set('enemies', []); await g.tp('thay_khai', 12, 15); await g.tp('ti_sao', 13, 16); await g.tp('hai_lo', 30, 26); await g.set('actors.hai_lo.storyItems', []); await g.page.waitForTimeout(700); await g.shot('t039-10-nhan-viet-thu', 'thay_khai');
    const write = async (nm, ms) => { await g.page.keyboard.down('KeyE'); await g.page.waitForTimeout(ms * 0.55); await g.shot(nm, 'thay_khai'); s = await g.st(); const a = s.actors.thay_khai; log(`${nm}: busy=${a.busyActionId} ${a.busyProgressMs}/${a.busyTargetMs}`); };
    await write('t039-11-dang-viet-thu', 5000); await g.page.keyboard.up('KeyE'); await g.page.waitForTimeout(200); s = await g.st(); log(`nhả E giữa chừng: busy=${s.actors.thay_khai.busyActionId}, Tí giữ ${s.actors.ti_sao.storyItems}`);
    await g.page.keyboard.down('KeyE'); await g.page.waitForTimeout(5400); await g.page.keyboard.up('KeyE'); s = await g.st(); log(`giữ E 5,4 s: Tí giữ ${s.actors.ti_sao.storyItems}`); await g.shot('t039-12-viet-xong-nhan-p5', 'thay_khai');
    await write('t039-13-dang-soan-p5', 5000); await g.page.waitForTimeout(3000); await g.page.keyboard.up('KeyE'); s = await g.st(); log(`P5: Khải giữ ${s.actors.thay_khai.storyItems}`); await g.page.waitForTimeout(200); await g.shot('t039-14-het-viec-viet', 'thay_khai');
    await g.page.keyboard.press('KeyE', { delay: 90 }); await g.page.waitForTimeout(200); await g.shot('t039-15-chua-co-gi-de-viet', 'thay_khai');
    await g.set('actors.thay_khai.bag', ['paper', 'potato_stamp']); await g.set('actors.thay_khai.bagPayloads', [null, null]); await g.page.waitForTimeout(2600); await g.shot('t039-16-nhan-r5', 'thay_khai'); await write('t039-17-dang-lam-r5', 8000); await g.page.waitForTimeout(4300); await g.page.keyboard.up('KeyE'); s = await g.st(); log(`R5: túi Khải ${s.actors.thay_khai.bag}`);
    // W1 gợi ý: Khải ở xa → mở bảng chọn gạch bằng Tí
    R.w1 = {}; await g.page.close();
  }
  if (!only || only === 'w1') {
    const g = await start('Digit1'); await g.D(() => window.__VNGT_DEBUG__.setClock(8, 0)); await g.page.waitForTimeout(150); await g.set('storyPause', { w2: true }); await g.set('enemies', []); await g.tp('thay_khai', 30, 25); await g.tp('ti_sao', 11, 20); await g.page.waitForTimeout(900);
    await g.page.screenshot({ path: path.join(OUT, 't039-20-w1-nut.png') }); await g.page.mouse.click(340, 434); await g.page.waitForTimeout(400); await g.page.screenshot({ path: path.join(OUT, 't039-21-w1-bang-chua-goi-y.png') });
    await g.D(() => { window.__VNGT_DEBUG__.step(1300); }); await g.page.waitForTimeout(300); let s = await g.st(); log(`W1: mở bảng bằng nút rồi chờ 65 s: puzzleFirstOpenTick=${JSON.stringify(s.puzzleFirstOpenTick)}`); await g.page.screenshot({ path: path.join(OUT, 't039-22-w1-cho-65s.png') });
    await g.tp('thay_khai', 13, 19); await g.page.waitForTimeout(400); await g.page.screenshot({ path: path.join(OUT, 't039-23-w1-khai-gan.png') }); s = await g.st(); log(`Khải lại gần: khaiHintLevels=${JSON.stringify(s.khaiHintLevels)}`); await g.page.close();
  }
  if (!only || only === 'vatnga') {
    const g = await start('Digit2'); await g.D(() => window.__VNGT_DEBUG__.jumpPhase('night30')); await g.page.waitForTimeout(400); let s = await g.st(); const e = JSON.parse(JSON.stringify(s.enemies.find((x) => x.uid === 'g_dem30_san'))); Object.assign(e, { x: 30 * 16 + 8, y: 24 * 16 + 8, angleDeg: 0, savedAngleDeg: 0, patrolId: 'NONE' }); const ch = JSON.parse(JSON.stringify(e)); Object.assign(ch, { uid: 'cai_hua_dem30', kind: 'cai_hua', x: 34 * 16 + 8, patrolId: 'NONE' });
    await g.set('enemies', [e]); await g.tpx('hai_lo', e.x - 13, e.y); await g.page.waitForTimeout(500); await g.shot('t039-30-vat-nga-nhac-lan-dau', 'hai_lo'); await g.page.screenshot({ path: path.join(OUT, 't039-30-full.png') });
    await g.page.keyboard.press('KeyQ', { delay: 90 }); await g.page.waitForTimeout(400); s = await g.st(); log(`Vật ngã: ${s.enemies[0].alertState}, cờ=${s.flags.co_nguoi_bi_thuong}, "${s.actors.hai_lo.bubble?.text}"`); await g.shot('t039-31-linh-nam', 'hai_lo');
    await g.set('enemies', [ch]); await g.tpx('hai_lo', ch.x - 13, ch.y); await g.page.waitForTimeout(400); await g.page.keyboard.press('KeyQ', { delay: 90 }); await g.page.waitForTimeout(300); s = await g.st(); log(`Cai Hứa: ${s.enemies[0]?.alertState} "${s.actors.hai_lo.bubble?.text}" bắt=${s.actors.hai_lo.caughtNight30}`); await g.shot('t039-32-cai-hua', 'hai_lo'); await g.page.close();
  }
  await browser.close(); fs.writeFileSync(path.join(OUT, `qa-t039-browser-result${only ? '-' + only : ''}.json`), JSON.stringify(R, null, 1)); console.log('lỗi trang:', R.errors.length, R.errors.slice(0, 5));
})().catch((e) => { console.error(e); process.exit(1); });
