// QA T-038 #11 / T-036a #9 — lính tăng cường có kẹt không, theo Cảnh giác (0,1,2) và từng giai đoạn, ngày 27–29 + đêm 28–29.
import { SimSession } from '../../../../src/sim/session';
import { fullParams } from '../../../../src/sim/state';
import { pxToTile } from '../../../../src/sim/level';
import { jumpPhase, setPath, step } from '../../../../src/sim/tests/harness';
import { PhaseId } from '../../../../src/sim/types';
const phases: PhaseId[] = ['work_morning', 'meal', 'work_afternoon', 'bath', 'evening', 'night'];
let total = 0;
for (const cg of [0, 1, 2]) for (const day of [27, 28, 29]) for (const ph of phases) {
  if (day === 27 && ph === 'night') continue;
  for (const seed of [1, 2]) {
    const s = new SimSession(fullParams('ti_sao', seed));
    setPath(s, 'day', day); setPath(s, 'h3State.triggered', true); setPath(s, 'h1State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true); setPath(s, 'canhGiac', cg);
    jumpPhase(s, ph); step(s, 2); setPath(s, 'storyPause', { w2: true }); // giữ đồng hồ đứng để lính đi nhiều vòng trong cùng giai đoạn
    const hits: Record<string, string> = {}; const seen = new Set<string>();
    for (let i = 0; i < 3000; i++) { const n0 = s.state.tick; s.stepOnce(); for (const l of s.state.logs) if (l.tag === 'patrol_stuck' && l.tick === s.state.tick) { const uid = l.message.split(' ')[1]; const e = s.state.enemies.find((x) => x.uid === uid); const t = e ? pxToTile(e.x, e.y) : { x: -1, y: -1 }; const k = `${uid}(${e?.patrolId})@${t.x},${t.y}`; hits[k] = String(Number(hits[k] ?? 0) + 1); total++; } for (const e of s.state.enemies) seen.add(e.uid); void n0; }
    if (Object.keys(hits).length) console.log(`cg${cg} ngày ${day} ${ph} seed${seed}: ${JSON.stringify(hits)}`);
  }
}
console.log('Tổng patrol_stuck:', total);
