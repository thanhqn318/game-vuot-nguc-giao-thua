import { SimSession } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { LOCAL_PLAYER, soloParams, cloneState } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
import { canSee } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/vision';
const mk = (a: any) => new SimSession(soloParams(a, 101, 't004_fixture'));
const dbg = (s: SimSession, op: any) => s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op });
const inp = (s: SimSession, i: any) => s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false, ...i } });
const step = (s: SimSession, n: number) => { for (let k = 0; k < n; k++) s.stepOnce(); };
const R: any = {};
{ const s = mk('ut_ren'); dbg(s, { kind: 'teleport_px', actorId: 'ut_ren', x: 152, y: 40 }); step(s, 1); inp(s, { moveX: 1 }); step(s, 20); R.B1 = [s.state.actors.ut_ren.x, s.state.actors.ut_ren.y]; }
{ const s = mk('ti_sao'); dbg(s, { kind: 'teleport_px', actorId: 'ti_sao', x: 24, y: 24 }); step(s, 1); inp(s, { moveX: 1, run: true }); step(s, 40); R.B6 = [s.state.actors.ti_sao.x, s.state.actors.ti_sao.y]; }
{ const s = mk('ti_sao'); dbg(s, { kind: 'teleport_px', actorId: 'ti_sao', x: 168, y: 56 }); step(s, 1); inp(s, { moveX: 1 }); step(s, 1); inp(s, { interact: true }); step(s, 20); R.C1 = [s.state.actors.ti_sao.x, s.state.actors.ti_sao.y]; }
{ const s = mk('hai_lo'); dbg(s, { kind: 'teleport_px', actorId: 'hai_lo', x: 168, y: 56 }); step(s, 1); inp(s, { moveX: 1 }); step(s, 1); inp(s, { interact: true }); step(s, 20); R.C3_hailo = [s.state.actors.hai_lo.x, s.state.actors.hai_lo.y]; }
{ const s = mk('ut_ren'); dbg(s, { kind: 'set_clock', minutes: 420 }); step(s, 1);
  const g = s.state.enemies.findIndex((e) => e.uid === 'g_post');
  dbg(s, { kind: 'set', path: `enemies.${g}.x`, value: 136 }); dbg(s, { kind: 'set', path: `enemies.${g}.y`, value: 56 }); dbg(s, { kind: 'set', path: `enemies.${g}.angleDeg`, value: 180 });
  dbg(s, { kind: 'teleport_px', actorId: 'ut_ren', x: 56, y: 56 }); step(s, 1);
  const behind = canSee(s.state, s.state.enemies[g], 'ut_ren');
  dbg(s, { kind: 'set', path: `enemies.${g}.y`, value: 40 }); dbg(s, { kind: 'teleport_px', actorId: 'ut_ren', x: 56, y: 40 }); step(s, 1);
  const open = canSee(s.state, s.state.enemies[g], 'ut_ren');
  R.D5 = { behindPillar: behind, open, gpos: [s.state.enemies[g].x, s.state.enemies[g].y, s.state.enemies[g].angleDeg] }; }
{ const s = mk('ut_ren'); step(s, 5); const a = JSON.stringify(s.state); const b = JSON.stringify(cloneState(s.state)); R.H2_cloneEq = a === b; R.H2_hasInfinity = /Infinity/.test(String(s.state.enemies.map((e) => e.stuckCheckDist))); }
console.log(JSON.stringify(R));
