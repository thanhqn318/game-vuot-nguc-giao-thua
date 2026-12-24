// QA T-038 — bổ sung: vị trí kẹt của tăng cường khi chạy đồng hồ thật; Đợi (T) khi đang Trò chuyện; khám buồng 18:30 cg2; cảnh báo.
import { SimSession } from '../../../../src/sim/session';
import { fullParams, LOCAL_PLAYER } from '../../../../src/sim/state';
import { pxToTile } from '../../../../src/sim/level';
import { sendPlayerCommand } from '../../../../src/sim/tools/scenario';
import { setClock, setPath, step, teleport } from '../../../../src/sim/tests/harness';
const P = LOCAL_PLAYER;
for (const day of [27, 28, 29]) for (const cg of [1, 2]) for (const seed of [111, 112, 113]) {
  const s = new SimSession(fullParams('ti_sao', seed)); setPath(s, 'day', day); setPath(s, 'h1State.triggered', true); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true); setPath(s, 'canhGiac', cg); setClock(s, 6, 1); step(s, 1);
  for (let i = 0; i < 9600 && s.state.phase !== 'day30_montage' && s.state.day === day; i++) {
    if (i % 200 === 0) setPath(s, 'canhGiac', cg);
    const before = s.state.enemies.map((e) => ({ uid: e.uid, a: e.alertState }));
    s.stepOnce(); for (const l of s.state.logs) if (l.tag === 'patrol_stuck' && l.tick === s.state.tick) { const uid = l.message.split(' ')[1]; const e = s.state.enemies.find((x) => x.uid === uid)!; console.log(`ngày ${day} cg${cg} seed${seed} ${l.clockText} ${s.state.phase}: ${uid} lộ trình ${e.patrolId} kẹt ở ô (${pxToTile(e.x, e.y).x},${pxToTile(e.x, e.y).y}) wp#${e.waypointIndex} ${e.alertState}`); }
    void before;
  }
}
{
  for (const [h, m] of [[11, 10], [17, 35], [18, 40]] as const) {
    const q = new SimSession(fullParams('ti_sao', 82)); setPath(q, 'day', 28); setPath(q, 'h3State.triggered', true); setPath(q, 'haiLoPrivate.triggered', true); setClock(q, h, m); setPath(q, 'enemies', []); const x = h === 18 ? 11 : 30, y = h === 18 ? 17 : 20; teleport(q, 'ti_sao', x, y); teleport(q, 'hai_lo', x + 1, y); step(q, 1);
    sendPlayerCommand(q, { type: 'pair_talk', playerId: P, targetActorId: 'hai_lo' }); step(q, 2); const on = !!q.state.activePairTalk; const c0 = q.state.clockMinutes; sendPlayerCommand(q, { type: 'skip_phase', playerId: P }); step(q, 1);
    console.log(`Trò chuyện ${h}:${m}: cảnh đang chạy=${on} bong bóng=${q.state.actors.ti_sao.bubble?.text ?? ''}; bấm T: ${c0.toFixed(1)}→${q.state.clockMinutes.toFixed(1)} (${q.state.phase}); cảnh còn=${!!q.state.activePairTalk}`);
  }
}
