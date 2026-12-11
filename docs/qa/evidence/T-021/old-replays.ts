// T-021: phát lại 3 replay cũ (Gemini) trên code hiện tại — xem còn đạt mốc nào.
import fs from 'node:fs';
import { replayRecording } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
const DIR = 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/docs/qa/replays';
for (const f of fs.readdirSync(DIR)) {
  const rec = JSON.parse(fs.readFileSync(`${DIR}/${f}`, 'utf8'));
  const r = replayRecording(rec);
  const s = r.state;
  console.log(f, JSON.stringify({ matches: r.matches, hash: r.hash, recorded: rec.finalHash, phase: s.phase, fin: s.night30Finished, out: s.night30Outcome, cut: s.night30BarsCut, esc: s.night30EscapedActors, puzzles: s.puzzlesSolved, cg: s.canhGiac, utBag: s.actors.ut_ren.bag, flags: s.flags }));
}
