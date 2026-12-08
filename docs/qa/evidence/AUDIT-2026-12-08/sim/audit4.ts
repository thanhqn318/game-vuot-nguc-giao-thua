import { SimSession } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { LOCAL_PLAYER, fullParams } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
import { tileCenterPx } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/level';
const s = new SimSession(fullParams('ti_sao', 99));
const dbg = (op: any) => s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op });
const inp = (i: any) => s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false, ...i } });
const step = (n: number) => { for (let k = 0; k < n; k++) s.stepOnce(); };
dbg({ kind: 'jump_phase', phase: 'night30' }); step(2);
const p = tileCenterPx({ x: 17, y: 5 });
dbg({ kind: 'teleport_px', actorId: 'ti_sao', x: p.x, y: p.y }); step(1);
inp({ interact: true });
for (let i = 0; i < 50; i++) { step(1); const a = s.state.actors.ti_sao; if (i % 5 === 0) console.log(i, a.busyActionId, a.busyProgressMs, a.caughtNight30, a.inCellar, a.escort, s.state.night30Phase, s.state.h5State.active, a.x, a.y); }
console.log('escaped', s.state.night30EscapedActors, 'cor', s.state.coracleSpotIndex, s.state.logs.slice(-6).map((l: any) => l.message));
