// T-020 / L3: các biến thể giữ E quanh "Lặng" 30–35 s đêm 30 rút gọn (Út ở chỗ bắt đầu, không teleport).
import { SimSession } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { LOCAL_PLAYER, soloParams } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
import { getNight30MaskLevel } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/night30';
const variants: Record<string, (sec: number) => boolean> = {
  'masked (audit3)': (sec) => getNight30MaskLevel(sec + 0.05) >= 1,
  'from36 (audit3)': (sec) => sec >= 36,
  'hold-from-31-in-quiet': (sec) => sec >= 31,
  'hold-from-33-warning': (sec) => sec >= 33,
  'hold-from-34.95': (sec) => sec >= 34.95,
  'hold-from-29-before-quiet': (sec) => sec >= 29,
  'tap-in-quiet-then-hold': (sec) => (sec >= 32 && sec < 32.2) || sec >= 34,
  'release-in-quiet-then-hold': (sec) => (sec >= 31 && sec < 33) || sec >= 34.5,
};
for (const [name, want] of Object.entries(variants)) {
  const s = new SimSession(soloParams('ut_ren', 2031, 'm1'));
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase: 'night30_m1' } });
  s.stepOnce(); s.stepOnce();
  let firstBusy = -1; let cg35 = -1;
  for (let i = 0; i < 1800 && !s.state.night30Finished; i++) {
    const sec = s.state.phaseElapsedMs / 1000;
    s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: want(sec) } as any });
    s.stepOnce();
    const u = s.state.actors.ut_ren;
    if (firstBusy < 0 && u.busyActionId === 'file_bars' && sec >= 30) firstBusy = sec;
    if (cg35 < 0 && sec >= 35) cg35 = s.state.canhGiac;
  }
  console.log(`${name.padEnd(28)} out=${s.state.night30Outcome} cut=${s.state.night30BarsCut} canhGiac=${s.state.canhGiac} cgAt35=${cg35} firstFileAfter30s=${firstBusy.toFixed(2)} sec=${(s.state.phaseElapsedMs/1000).toFixed(1)}`);
}
