import { SimSession } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { LOCAL_PLAYER, fullParams } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
import { tileCenterPx } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/level';
const R: any = {};
const mk = (a: any) => new SimSession(fullParams(a, 99));
const dbg = (s: SimSession, op: any) => s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op });
const inp = (s: SimSession, i: any) => s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false, ...i } });
const step = (s: SimSession, n: number) => { for (let k = 0; k < n; k++) s.stepOnce(); };
const tp = (s: SimSession, a: any, x: number, y: number) => { const p = tileCenterPx({ x, y }); dbg(s, { kind: 'teleport_px', actorId: a, x: p.x, y: p.y }); };
// KT5: bep_khai, grapple route
{ const s = mk('ut_ren'); dbg(s, { kind: 'set', path: 'flags.bep_khai', value: true }); dbg(s, { kind: 'set', path: 'actors.ut_ren.bag', value: ['grapple'] }); dbg(s, { kind: 'set', path: 'actors.ut_ren.bagPayloads', value: [null] });
  dbg(s, { kind: 'jump_phase', phase: 'night30' }); step(s, 2); tp(s, 'ut_ren', 45, 9); step(s, 1);
  inp(s, { interact: true }); step(s, 45); inp(s, {}); step(s, 1); const att = s.state.night30GrappleAttached;
  inp(s, { interact: true }); step(s, 65); inp(s, {}); step(s, 1);
  R.KT5 = { att, duong: s.state.flags.duong_ra, fin: s.state.night30Finished, ending: s.state.endingId }; }
// KT5 bypass: bep_khai but walk through (45,8) 'D' -> beach -> coracle
{ const s = mk('ut_ren'); dbg(s, { kind: 'set', path: 'flags.bep_khai', value: true });
  dbg(s, { kind: 'jump_phase', phase: 'night30' }); step(s, 2); tp(s, 'ut_ren', 45, 10); step(s, 1);
  inp(s, { moveY: -1 }); step(s, 30); inp(s, {}); step(s, 1);
  const a = s.state.actors.ut_ren;
  R.KT5bypass = { tile: [a.x / 16, a.y / 16], duong: s.state.flags.duong_ra, fin: s.state.night30Finished, ending: s.state.endingId };
  tp(s, 'ut_ren', 17, 5); step(s, 1); inp(s, { interact: true }); step(s, 45); inp(s, {}); step(s, 1);
  dbg(s, { kind: 'set', path: 'phaseElapsedMs', value: 584900 }); step(s, 5);
  R.KT5bypass.end = { escaped: s.state.night30EscapedActors, fin: s.state.night30Finished, ending: s.state.endingId }; }
console.log(JSON.stringify(R, null, 1));
