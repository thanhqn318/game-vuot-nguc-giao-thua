import { SimSession } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { LOCAL_PLAYER, fullParams, soloParams, stateHash, cloneState } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
function diff(x: any, y: any, path = '', out: string[] = []): string[] {
  if (out.length > 12) return out;
  if (typeof x !== 'object' || x === null || typeof y !== 'object' || y === null) { if (JSON.stringify(x) !== JSON.stringify(y)) out.push(`${path}: ${JSON.stringify(x)?.slice(0,80)} vs ${JSON.stringify(y)?.slice(0,80)}`); return out; }
  const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
  for (const k of keys) diff(x[k], y[k], `${path}.${k}`, out);
  return out;
}
for (const [label, params, pre] of [['full', fullParams('hai_lo', 555), 3300], ['m1', soloParams('ut_ren', 555, 'm1'), 3000], ['full-noinput', fullParams('hai_lo', 555), 3300]] as const) {
  const a = new SimSession(params);
  const inp = (s: SimSession, i: any) => s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false, ...i } });
  for (let i = 0; i < pre; i++) { if (label !== 'full-noinput' && i % 50 === 0) inp(a, { moveX: (i / 50) % 3 - 1, moveY: ((i / 50) >> 1) % 3 - 1 }); a.stepOnce(); }
  const b = new SimSession(params, JSON.parse(JSON.stringify(a.state)));
  let first = -1; let d: string[] = [];
  for (let i = 0; i < 4000; i++) { a.stepOnce(); b.stepOnce(); if (stateHash(a.state) !== stateHash(b.state)) { first = a.state.tick; d = diff(a.state, b.state); break; } }
  console.log(label, 'firstDiverge', first, d);
}
