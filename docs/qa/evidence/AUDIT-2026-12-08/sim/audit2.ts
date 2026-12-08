import fs from 'node:fs';
const P = 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src';
import { getLevel, tileCenterPx, tileCharAt } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/level';
import { SimSession, replayRecording } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { LOCAL_PLAYER, soloParams, fullParams, cloneState, stateHash } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
import { getNight30MaskLevel } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/night30';
import { getFullNight30MaskLevel } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/night30Full';
import { computeSafeCeilingState } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/stealth';
import type { ActorId, HeldInput, PhaseId } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/types';

void P;
const R: Record<string, unknown> = {};
const inp = (s: SimSession, i: Partial<HeldInput>) =>
  s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false, ...i } as HeldInput });
const dbg = (s: SimSession, op: any) => s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op });
const step = (s: SimSession, n: number) => { for (let i = 0; i < n; i++) s.stepOnce(); };
const tp = (s: SimSession, a: ActorId, tx: number, ty: number) => { const p = tileCenterPx({ x: tx, y: ty }); dbg(s, { kind: 'teleport_px', actorId: a, x: p.x, y: p.y }); };
const sw = (s: SimSession, a: ActorId) => s.enqueue({ type: 'switch_actor', playerId: LOCAL_PLAYER, actorId: a });

// ---------- 1. Idle soft-lock run, M1 and FULL: phase timeline with no input
function idleRun(full: boolean, maxTicks: number) {
  const s = new SimSession(full ? fullParams('ti_sao', 4242) : soloParams('ut_ren', 4242, 'm1'));
  const tl: string[] = [];
  let last = `${s.state.day}/${s.state.phase}`;
  tl.push(`t0 ${last}`);
  for (let i = 0; i < maxTicks; i++) {
    s.stepOnce();
    const cur = `${s.state.day}/${s.state.phase}`;
    if (cur !== last) { tl.push(`t${s.state.tick} ${cur} clock=${s.state.clockMinutes.toFixed(1)}`); last = cur; }
    if (s.state.night30Finished) break;
  }
  return { tl, finished: s.state.night30Finished, ending: s.state.endingId, outcome: s.state.night30Outcome, tick: s.state.tick, n30Phase: s.state.night30Phase };
}
R.idleM1 = idleRun(false, 12000);
R.idleFull = idleRun(true, 60000);

// ---------- 2. Night30 M1 short: natural strategy, file only when masked, start positions from spawn
{
  const s = new SimSession(soloParams('ut_ren', 2031, 'm1'));
  dbg(s, { kind: 'jump_phase', phase: 'night30_m1' });
  step(s, 2);
  const st0 = s.state;
  const pos0 = Object.fromEntries(Object.values(st0.actors).map((a) => [a.id, [a.x, a.y]]));
  const bag0 = st0.actors.ut_ren.bag.slice();
  const enemies0 = st0.enemies.map((e) => e.uid);
  let fileTicks = 0;
  let maskLog: string[] = [];
  for (let i = 0; i < 1900 && !s.state.night30Finished; i++) {
    const sec = s.state.phaseElapsedMs / 1000;
    const m = getNight30MaskLevel(sec + 0.05);
    const want = s.state.night30BarsCut < 1 && m >= 1;
    inp(s, { interact: want });
    if (want) fileTicks++;
    s.stepOnce();
    if (s.state.night30BarsCut >= 1) break;
  }
  const cutAt = s.state.phaseElapsedMs / 1000;
  inp(s, {}); step(s, 1);
  sw(s, 'hai_lo'); step(s, 1);
  // Hai Lò spawns (14,8): move down a bit to be adjacent to window (15,9)
  const hl = s.state.actors.hai_lo;
  const distHl = Math.hypot(hl.x - tileCenterPx({ x: 15, y: 9 }).x, hl.y - tileCenterPx({ x: 15, y: 9 }).y);
  inp(s, { moveY: 1 }); step(s, 6); inp(s, {}); step(s, 1);
  inp(s, { interact: true }); step(s, 62); inp(s, {}); step(s, 2);
  const lifted = s.state.night30BarsLifted;
  inp(s, { interact: true }); step(s, 22); inp(s, {}); step(s, 2);
  sw(s, 'ti_sao'); step(s, 1);
  inp(s, { moveY: -1 }); step(s, 4); inp(s, {}); step(s, 1);
  inp(s, { interact: true }); step(s, 22); inp(s, {}); step(s, 2);
  R.night30m1Natural = {
    pos0, bag0, enemies0, fileTicks, cutAt, canhGiac: s.state.canhGiac, distHl, lifted,
    escaped: s.state.night30EscapedActors, outcome: s.state.night30Outcome, finished: s.state.night30Finished,
    hlPos: [s.state.actors.hai_lo.x, s.state.actors.hai_lo.y], tiPos: [s.state.actors.ti_sao.x, s.state.actors.ti_sao.y],
    logsTail: s.state.logs.slice(-8).map((l: any) => l.message),
    replay: replayRecording(s.getRecording()).matches,
  };
}

// ---------- 3. Mask timeline M1 + full
{
  const winsM1: string[] = []; let prev = 0, start = 0;
  for (let t = 0; t <= 9000; t += 50) { const m = getNight30MaskLevel(t / 1000); if (m !== prev) { if (prev) winsM1.push(`${start / 1000}-${t / 1000}s:m${prev}`); start = t; prev = m; } }
  R.maskM1 = winsM1;
  const s = new SimSession(fullParams('ut_ren', 77));
  dbg(s, { kind: 'jump_phase', phase: 'night30' }); step(s, 1);
  const wins: string[] = []; prev = 0; start = 0;
  for (let t = 0; t <= 585000; t += 250) {
    (s.state as any).phaseElapsedMs = t;
    const m = getFullNight30MaskLevel(s.state);
    if (m !== prev) { if (prev) wins.push(`${start / 1000}-${t / 1000}:m${prev}`); start = t; prev = m; }
  }
  R.maskFull = { count: wins.length, wins };
}

// ---------- 4. Hai Lò private AI with ganBo 50 => 'im' (spec T006-E1)
{
  const res: Record<string, unknown> = {};
  for (const gb of [45, 50]) {
    const s = new SimSession(soloParams('ut_ren', 2026, 'm1'));
    dbg(s, { kind: 'set', path: 'actors.hai_lo.ganBo', value: gb }); step(s, 1);
    dbg(s, { kind: 'set_clock', minutes: 17 * 60 + 30 }); step(s, 3);
    res[`gb${gb}`] = { choice: s.state.haiLoPrivate.choice, bep_khai: s.state.flags.bep_khai, modal: s.state.haiLoPrivate.modalOpen };
  }
  R.haiLoAI = res;
}

// ---------- 5. P3 peripheral robustness: with pot vs without, for different rotation offsets of g_k3_vp
{
  const out: string[] = [];
  for (const withPot of [false, true]) {
    for (const wait of [0, 20, 40, 60, 80, 100, 120, 140]) {
      const s = new SimSession(soloParams('ti_sao', 2026, 'm1'));
      dbg(s, { kind: 'set_clock', minutes: 10 * 60 + 15 }); step(s, 1);
      if (withPot) {
        const pot = tileCenterPx({ x: 64, y: 12 });
        dbg(s, { kind: 'set', path: 'herbPotsActive', value: [{ x: pot.x, y: pot.y, remainingMs: 8000 }] });
      }
      step(s, wait);
      tp(s, 'ti_sao', 64, 9); step(s, 1);
      inp(s, { moveX: -1 }); step(s, 1);
      inp(s, { interact: true }); step(s, 22); inp(s, {}); step(s, 1);
      const t = s.state.actors.ti_sao;
      const g = s.state.enemies.find((e) => e.uid === 'g_k3_vp')!;
      out.push(`pot=${withPot} wait=${wait} sus=${t.suspicion} x=${(t.x / 16).toFixed(2)} ang=${g.angleDeg} g=(${(g.x / 16).toFixed(1)},${(g.y / 16).toFixed(1)})`);
    }
  }
  R.p3Periph = out;
}

// ---------- 6. Safe ceiling contexts
{
  const s = new SimSession(soloParams('ut_ren', 2026, 'm1'));
  step(s, 2);
  const rc = computeSafeCeilingState(s.state, 'ut_ren');
  const phase0 = s.state.phase;
  dbg(s, { kind: 'jump_phase', phase: 'night30_m1' }); step(s, 1);
  dbg(s, { kind: 'set', path: 'phaseElapsedMs', value: 50000 }); step(s, 1);
  const n30 = computeSafeCeilingState(s.state, 'ut_ren');
  const s2 = new SimSession(soloParams('ut_ren', 2026, 'm1'));
  dbg(s2, { kind: 'set_clock', minutes: 12 * 60 + 30 }); step(s2, 1);
  tp(s2, 'ut_ren', 43, 7); step(s2, 2);
  const forge = computeSafeCeilingState(s2.state, 'ut_ren');
  R.safeCeiling = { phase0, rollcall: rc, n30Continuous: n30, n30Mask: getNight30MaskLevel(50), forgeHammer: forge, forgeMask: s2.state.actors.ut_ren.maskReduction, phase2: s2.state.phase };
}

// ---------- 7. FULL night route reachability via real movement
{
  const s = new SimSession(fullParams('ut_ren', 99));
  dbg(s, { kind: 'jump_phase', phase: 'night30' }); step(s, 2);
  const res: Record<string, unknown> = {};
  res.tiles = { win: tileCharAt(getLevel('full'), s.state, 15, 17), strip16_17: tileCharAt(getLevel('full'), s.state, 16, 17), fence17: tileCharAt(getLevel('full'), s.state, 17, 17), sea45_8: tileCharAt(getLevel('full'), s.state, 45, 8), door9_21: tileCharAt(getLevel('full'), s.state, 9, 21) };
  // (a) after window is opened, a character standing outside at (16,17) tries to go east / north / south
  dbg(s, { kind: 'set', path: 'tileOverrides.15,17', value: '.' }); step(s, 1);
  sw(s, 'hai_lo'); step(s, 1);
  tp(s, 'hai_lo', 16, 17); step(s, 1);
  const outs: string[] = [];
  for (const [mx, my] of [[1, 0], [0, -1], [0, 1]]) {
    tp(s, 'hai_lo', 16, 17); step(s, 1);
    inp(s, { moveX: mx, moveY: my }); step(s, 80); inp(s, {}); step(s, 1);
    const a = s.state.actors.hai_lo; outs.push(`dir(${mx},${my}) -> tile(${(a.x / 16).toFixed(2)},${(a.y / 16).toFixed(2)})`);
  }
  res.windowStrip = outs;
  // (b) walk north from roof of workshop (45,10) through (45,8) without grapple
  sw(s, 'thay_khai'); step(s, 1);
  tp(s, 'thay_khai', 45, 10); step(s, 1);
  inp(s, { moveY: -1 }); step(s, 40); inp(s, {}); step(s, 1);
  const k = s.state.actors.thay_khai;
  res.seaWallWalk = { tile: [(k.x / 16).toFixed(2), (k.y / 16).toFixed(2)], duong_ra: s.state.flags.duong_ra, grapple: s.state.night30GrappleAttached, phaseFinished: s.state.night30Finished, ending: s.state.endingId };
  R.fullRoute = res;
}

// ---------- 8. Tí alone, no items, full night: crawl out of buồng nam, reach coracle?
{
  const s = new SimSession(fullParams('ti_sao', 99));
  dbg(s, { kind: 'jump_phase', phase: 'night30' }); step(s, 2);
  const log: string[] = [];
  // Tí at (10,17). Go to (9,14) under vent (9,13)
  tp(s, 'ti_sao', 9, 14); step(s, 1);
  inp(s, { moveY: -1 }); step(s, 2);
  inp(s, { interact: true }); step(s, 30); inp(s, {}); step(s, 1);
  let a = s.state.actors.ti_sao; log.push(`after vent9_13 tile(${(a.x / 16).toFixed(2)},${(a.y / 16).toFixed(2)})`);
  // walk along sân sau to (39,12)
  tp(s, 'ti_sao', 39, 12); step(s, 1);
  inp(s, { moveX: 1 }); step(s, 2);
  inp(s, { interact: true }); step(s, 30); inp(s, {}); step(s, 1);
  a = s.state.actors.ti_sao; log.push(`after vent40_12 tile(${(a.x / 16).toFixed(2)},${(a.y / 16).toFixed(2)})`);
  // walk north from current (should be in mái xưởng) toward (45,8)
  tp(s, 'ti_sao', 45, 10); step(s, 1);
  inp(s, { moveY: -1 }); step(s, 40); inp(s, {}); step(s, 1);
  a = s.state.actors.ti_sao; log.push(`walk north through 45,8 -> tile(${(a.x / 16).toFixed(2)},${(a.y / 16).toFixed(2)})`);
  // go to coracle spot index coracleSpotIndex
  const spots = [[6, 4], [12, 6], [17, 4], [26, 3], [36, 6], [42, 4]];
  const ci = s.state.coracleSpotIndex; const sp = spots[ci];
  tp(s, 'ti_sao', sp[0], sp[1] + 1); step(s, 1);
  inp(s, { interact: true }); step(s, 45); inp(s, {}); step(s, 1);
  log.push(`coracle idx=${ci} escaped=${JSON.stringify(s.state.night30EscapedActors)}`);
  R.tiAlone = { log, flags: { duong_ra: s.state.flags.duong_ra }, note: 'teleports only between path segments; vents and wall door crossed by real movement' };
}

fs.writeFileSync(process.argv[2] ?? 'audit2.json', JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
