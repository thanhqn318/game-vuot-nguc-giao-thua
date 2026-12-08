// Audit 1: replays, collision invariant stress, basic flows
import fs from 'node:fs';
import { FOOT_HITBOX } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/data/characters';
import { getLevel, rectHitsSolid } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/level';
import { replayRecording, SimSession } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
import { LOCAL_PLAYER, soloParams, fullParams } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/state';
import type { ActorId, HeldInput } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/types';

const ROOT = 'D:/Code/pixel-art/games/vuot-nguc-giao-thua';
const out: Record<string, unknown> = {};

// ---- A. replays
for (const f of fs.readdirSync(`${ROOT}/docs/qa/replays`)) {
  const rec = JSON.parse(fs.readFileSync(`${ROOT}/docs/qa/replays/${f}`, 'utf8'));
  try {
    const r = replayRecording(rec);
    const s = r.state;
    out[`replay:${f}`] = {
      matches: r.matches, ticks: rec.ticks, phase: s.phase, n30: s.night30Outcome, fin: s.night30Finished,
      puzzles: s.puzzlesSolved, escaped: s.night30EscapedActors, canhGiac: s.canhGiac, endingId: s.endingId,
      utBag: s.actors.ut_ren.bag,
    };
  } catch (e) {
    out[`replay:${f}`] = { error: String(e) };
  }
}

// ---- B. collision invariant stress
function rng(seed: number) { let x = seed >>> 0; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; }
function stress(levelId: string | undefined, isFull: boolean, actor: ActorId, seed: number, ticks: number) {
  const s = new SimSession(isFull ? fullParams(actor, seed) : soloParams(actor, seed, levelId));
  const lv = getLevel(s.state.levelId);
  const r = rng(seed);
  const viol: string[] = [];
  const enemyViol: string[] = [];
  let mx = 0, my = 0, run = false;
  for (let t = 0; t < ticks; t++) {
    if (t % 15 === 0) { mx = Math.floor(r() * 3) - 1; my = Math.floor(r() * 3) - 1; run = r() < 0.4; }
    s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: { moveX: mx, moveY: my, sneak: false, run, interact: false } as HeldInput });
    s.stepOnce();
    const st = s.state;
    for (const a of Object.values(st.actors)) {
      if (a.crawl || a.inCellar) continue;
      if (rectHitsSolid(lv, st, a.x - FOOT_HITBOX.w / 2, a.y - FOOT_HITBOX.h / 2, FOOT_HITBOX.w, FOOT_HITBOX.h)) {
        if (viol.length < 8) viol.push(`t${st.tick} ${a.id}@${a.x.toFixed(1)},${a.y.toFixed(1)} phase=${st.phase}`);
      }
    }
    for (const e of st.enemies) {
      if (rectHitsSolid(lv, st, e.x - FOOT_HITBOX.w / 2, e.y - FOOT_HITBOX.h / 2, FOOT_HITBOX.w, FOOT_HITBOX.h)) {
        if (enemyViol.length < 8) enemyViol.push(`t${st.tick} ${e.uid}@${e.x.toFixed(1)},${e.y.toFixed(1)} phase=${st.phase}`);
      }
    }
  }
  return { levelId: s.state.levelId, actor, ticks, actorViol: viol, enemyViol, endPhase: s.state.phase, clock: s.state.clockMinutes };
}
out['stress'] = [
  stress('m1', false, 'ti_sao', 11, 6000),
  stress('m1', false, 'ut_ren', 12, 6000),
  stress('m1', false, 'hai_lo', 13, 6000),
  stress(undefined, true, 'ti_sao', 14, 6000),
  stress(undefined, true, 'thay_khai', 15, 6000),
];

fs.writeFileSync(process.argv[2] ?? 'audit1.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1).slice(0, 6000));
