import { SimSession } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { fullParams, soloParams } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
for (const [label, p] of [['full', fullParams('ti_sao', 4242)], ['m1', soloParams('ut_ren', 4242, 'm1')]] as const) {
  const s = new SimSession(p);
  const cnt: Record<string, number> = {};
  let seen = 0;
  for (let i = 0; i < 45000 && !s.state.night30Finished; i++) {
    s.stepOnce();
    const logs = s.state.logs;
    const lastTick = logs.length ? logs[logs.length - 1] : null;
    for (const l of logs as any[]) {
      if (l.tick === s.state.tick && /patrol_stuck/.test(l.message)) { const k = `${s.state.day}/${s.state.phase}:${l.message.replace('patrol_stuck ', '')}`; cnt[k] = (cnt[k] ?? 0) + 1; }
    }
    void lastTick; void seen;
  }
  console.log(label, JSON.stringify(cnt));
}
