import { SimSession } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { LOCAL_PLAYER, soloParams } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
import { getNight30MaskLevel } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/night30';
const s = new SimSession(soloParams('ut_ren', 2031, 'm1'));
s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase: 'night30_m1' } });
s.stepOnce(); s.stepOnce();
const mode = process.argv[2] ?? 'masked';
for (let i = 0; i < 1800 && !s.state.night30Finished; i++) {
  const sec = s.state.phaseElapsedMs / 1000;
  const m = getNight30MaskLevel(sec + 0.05);
  const want = mode === 'hold' ? true : mode === 'from36' ? sec >= 36 : m >= 1;
  s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: want } as any });
  s.stepOnce();
  const u = s.state.actors.ut_ren;
  if (i % 40 === 0) console.log(`sec=${sec.toFixed(2)} mask=${m} want=${want} busy=${u.busyActionId} prog=${u.busyProgressMs} pp=${s.state.puzzleProgressMs.night30_file} cut=${s.state.night30BarsCut} cg=${s.state.canhGiac} quiet=${s.state.phase} dir=${u.dir} pos=${u.x},${u.y}`);
}
console.log('END', s.state.night30Outcome, s.state.night30BarsCut, s.state.canhGiac);
