const puppeteer = require('C:/Users/DuowngTora/AppData/Local/npm-cache/_npx/7b0dd3f84959b546/node_modules/puppeteer-core');
const OUT = 'C:/Users/DUOWNG~1/AppData/Local/Temp/claude/3225370d3f43a8e9/26ee2a10-8b43-4663-bf66-a7cb970de38a/scratchpad/';
const URL = 'http://localhost:5175/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    defaultViewport: { width: 1280, height: 720, deviceScaleFactor: 1 },
  });
  const page = await browser.newPage();
  const logs = [];
  page.on('console', (m) => logs.push(`[console.${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) logs.push(`[http ${r.status()}] ${r.url()}`); });

  const R = {};
  const canvasSize = () => page.evaluate(() => {
    const c = document.querySelector('canvas');
    return { w: c.width, h: c.height, cssW: c.style.width, cssH: c.style.height, rectW: c.getBoundingClientRect().width, rectH: c.getBoundingClientRect().height };
  });
  const press = async (k, hold = 60) => { await page.keyboard.down(k); await sleep(hold); await page.keyboard.up(k); await sleep(120); };
  const dbg = (fn, ...a) => page.evaluate(fn, ...a);

  await page.goto(URL, { waitUntil: 'networkidle0' });
  await sleep(1500);
  R.canvas1280 = await canvasSize();
  await page.screenshot({ path: OUT + '01-title.png' });
  R.hookOnTitle = await dbg(() => typeof window.__VNGT_DEBUG__);

  await press('KeyF');
  await sleep(300);
  await page.screenshot({ path: OUT + '02-fonttest.png' });
  await press('KeyF');
  await press('Digit2');
  await press('Enter');
  await sleep(1200);
  await page.screenshot({ path: OUT + '03-world.png' });
  R.hookOnWorld = await dbg(() => typeof window.__VNGT_DEBUG__);
  R.mainActor = await dbg(() => { const s = window.__VNGT_DEBUG__.getState(); return { main: s.mainActor, ctl: s.players.local.actorId, tick: s.tick }; });

  // scaling
  for (const [w, h] of [[1920, 1080], [1000, 600], [800, 450], [1919, 1080], [1280, 720]]) {
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await sleep(500);
    R[`canvas${w}x${h}`] = await canvasSize();
  }

  // live play with real keyboard (real-time, not paused)
  await page.keyboard.down('KeyD'); await sleep(700); await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyS'); await page.keyboard.down('Space'); await sleep(600); await page.keyboard.up('Space'); await page.keyboard.up('KeyS');
  await press('Digit1');
  await page.keyboard.down('KeyA'); await page.keyboard.down('ShiftLeft'); await sleep(500); await page.keyboard.up('ShiftLeft'); await page.keyboard.up('KeyA');
  await press('KeyT');
  await sleep(300);

  // debug-driven stepping
  R.debugOps = await dbg(() => {
    const d = window.__VNGT_DEBUG__;
    d.pause();
    const t0 = d.getState().tick;
    d.step(3);
    const t1 = d.getState().tick;
    d.input({ moveX: 1, moveY: 1, run: true });
    d.step(20);
    d.switchActor('ut_ren');
    d.teleport('ut_ren', 5, 5);
    d.set('actors.ut_ren.suspicion', 60);
    d.setClock(10, 40);
    d.step(2);
    const s = d.getState();
    d.jumpPhase();
    d.step(1);
    const s2 = d.getState();
    d.input({ moveY: -1 });
    d.step(50);
    // pause must actually stop ticks
    return { t0, t1, stepWorks: t1 - t0 === 3, utren: { x: s.actors.ut_ren.x, y: s.actors.ut_ren.y, sus: s.actors.ut_ren.suspicion }, clock: s.clockMinutes, phase: s.phase, phaseAfterJump: s2.phase, ctl: s.players.local.actorId };
  });
  const tp1 = await dbg(() => window.__VNGT_DEBUG__.getState().tick);
  await sleep(800);
  const tp2 = await dbg(() => window.__VNGT_DEBUG__.getState().tick);
  R.pauseHolds = { tp1, tp2 };
  await dbg(() => window.__VNGT_DEBUG__.resume());
  await page.keyboard.down('KeyW'); await sleep(500); await page.keyboard.up('KeyW');
  await sleep(400);

  R.replay = await dbg(() => {
    const d = window.__VNGT_DEBUG__;
    d.pause();
    const rec = d.getRecording();
    const live = d.hash();
    const r1 = d.replay(rec);
    const r2 = d.replay(rec);
    const rec2 = JSON.parse(JSON.stringify(rec));
    const r3 = d.replay(rec2);
    const half = d.replay(rec, Math.floor(rec.ticks / 2));
    // tamper check: changing a command must change the hash
    const bad = JSON.parse(JSON.stringify(rec));
    const ic = bad.commands.find((c) => c.type === 'input');
    if (ic) ic.input.moveX = ic.input.moveX === 1 ? -1 : 1;
    const r4 = d.replay(bad);
    window.__QA_REC__ = rec2;
    return { ticks: rec.ticks, nCmd: rec.commands.length, cmdTypes: [...new Set(rec.commands.map((c) => c.type + (c.op ? ':' + c.op.kind : '')))], finalHash: rec.finalHash, live, r1: [r1.hash, r1.matches], r2: [r2.hash, r2.matches], r3json: [r3.hash, r3.matches], half: [half.hash, half.matches, half.tick], tampered: [r4.hash, r4.matches] };
  });

  // watch (visual replay) and compare hash at the same tick
  await dbg(() => window.__VNGT_DEBUG__.watch(window.__QA_REC__));
  let w = null;
  for (let i = 0; i < 100; i++) {
    await sleep(10);
    w = await dbg(() => { const d = window.__VNGT_DEBUG__; const t = d.getState().tick; if (t < window.__QA_REC__.ticks) { d.pause(); } return t; });
    if (w !== null) break;
  }
  R.watch = await dbg(() => {
    const d = window.__VNGT_DEBUG__;
    d.pause();
    const t = d.getState().tick;
    const rec = window.__QA_REC__;
    if (t > rec.ticks) return { error: 'passed target tick', t };
    d.step(rec.ticks - t);
    return { startTick: t, tick: d.getState().tick, hash: d.hash(), expected: rec.finalHash, match: d.hash() === rec.finalHash };
  });
  await dbg(() => window.__VNGT_DEBUG__.resume());
  await sleep(500);
  await page.screenshot({ path: OUT + '04-after-watch.png' });

  // newGame twice and determinism of initial state
  R.newGame = await dbg(() => new Promise((res) => {
    const d = window.__VNGT_DEBUG__;
    d.newGame(7, 'ti_sao');
    setTimeout(() => { d.pause(); const s = d.getState(); res({ seed: s.seed, main: s.mainActor, tick: s.tick }); }, 300);
  }));

  // F2 -> Ending -> Enter -> Title -> Enter -> World (second entry): check HUD bars
  await dbg(() => window.__VNGT_DEBUG__.resume());
  await press('F2');
  await sleep(600);
  await page.screenshot({ path: OUT + '05-ending.png' });
  R.staleHookOnEnding = await dbg(() => { const d = window.__VNGT_DEBUG__; const a = d.getState().tick; return a; });
  await sleep(500);
  R.staleHookOnEnding2 = await dbg(() => window.__VNGT_DEBUG__.getState().tick);
  await press('Enter');
  await sleep(600);
  await page.screenshot({ path: OUT + '06-title-again.png' });
  await press('Enter');
  await sleep(1000);
  R.secondWorld = await dbg(() => { const s = window.__VNGT_DEBUG__.getState(); const a = s.actors[s.players.local.actorId]; return { tick: s.tick, actor: a.id, safeCeiling: a.safeCeiling }; });
  await page.screenshot({ path: OUT + '07-world-second.png' });

  // Night 30 -> auto Ending
  R.night30 = await dbg(() => { const d = window.__VNGT_DEBUG__; d.pause(); d.jumpPhase('night30_m1'); d.step(1801); const s = d.getState(); d.resume(); return { phase: s.phase, finished: s.night30Finished, tick: s.tick }; });
  await sleep(800);
  await page.screenshot({ path: OUT + '08-auto-ending.png' });
  await press('Enter');
  await sleep(600);

  // stale hook on Title: newGame while Title is active
  R.staleNewGame = await dbg(() => { try { window.__VNGT_DEBUG__.newGame(1, 'hai_lo'); return 'called'; } catch (e) { return 'threw ' + e.message; } });
  await sleep(800);
  await page.screenshot({ path: OUT + '09-stale-newgame-from-title.png' });

  // bad debug input
  R.badTeleport = await dbg(() => { const d = window.__VNGT_DEBUG__; d.pause(); d.teleport('bogus', 1, 1); try { d.step(1); return 'ok tick ' + d.getState().tick; } catch (e) { return 'threw: ' + e.message; } });

  R.logs = logs;
  console.log(JSON.stringify(R, null, 1));
  await browser.close();
})().catch((e) => { console.error('SCRIPT ERROR', e); process.exit(1); });
