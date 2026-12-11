// T-021: (1) dựng lại 2 bản ghi kịch bản từ luồng lệnh NGƯỜI CHƠI của replay cũ (không có lệnh debug),
//        chạy lại trên code hiện tại, ghi ticks/finalHash mới; (2) in mốc của mọi replay vàng.
import fs from 'node:fs';
import { replayRecording, Recording } from 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/src/sim/session';
const DIR = 'D:/Code/pixel-art/games/vuot-nguc-giao-thua/docs/qa/replays';
const ARCH = `${DIR}/archive-2026-12-02`;
const mode = process.argv[2] ?? 'verify';
if (mode === 'rebaseline') {
  const map: Array<[string, string]> = [
    ['m1a-main-success.json', 'm1a-script-main-p3p4w3-success.json'],
    ['m1a-stuck-guard-file-dull.json', 'm1a-script-file-dull-success.json'],
  ];
  for (const [src, dst] of map) {
    const old = JSON.parse(fs.readFileSync(`${ARCH}/${src}`, 'utf8')) as Recording;
    const debugCmds = old.commands.filter((c) => c.type === 'debug').length;
    if (debugCmds) throw new Error(`${src} có ${debugCmds} lệnh debug`);
    // chạy tới khi đêm 30 kết thúc (hoặc hết số tick cũ)
    let ticks = old.ticks;
    const full = replayRecording(old);
    if (!full.state.night30Finished) throw new Error(`${src}: chưa tới kết thúc đêm 30`);
    // lùi về tick đầu tiên đêm 30 kết thúc (khớp thời điểm WorldScene sang EndingScene)
    let lo = 1, hi = old.ticks;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (replayRecording(old, mid).state.night30Finished) hi = mid; else lo = mid + 1; }
    ticks = lo;
    const commands = old.commands.filter((c) => c.tick <= ticks);
    const rec: Recording = { version: 1, params: old.params, commands, ticks, finalHash: '' };
    rec.finalHash = replayRecording(rec).hash;
    fs.writeFileSync(`${DIR}/${dst}`, JSON.stringify(rec));
    console.log(`rebaseline ${src} -> ${dst}: ticks ${old.ticks} -> ${ticks}, hash ${old.finalHash} -> ${rec.finalHash}`);
  }
}
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json'))) {
  const rec = JSON.parse(fs.readFileSync(`${DIR}/${f}`, 'utf8')) as Recording;
  const r = replayRecording(rec);
  const s = r.state;
  const types: Record<string, number> = {};
  for (const c of rec.commands) types[c.type] = (types[c.type] ?? 0) + 1;
  console.log(f, JSON.stringify({
    matches: r.matches, hash: r.hash, ticks: rec.ticks, params: { seed: rec.params.seed, main: rec.params.mainActor, level: rec.params.levelId, earsOn: rec.params.earsOn },
    phase: s.phase, fin: s.night30Finished, out: s.night30Outcome, esc: s.night30EscapedActors, cut: s.night30BarsCut,
    P3: !!s.puzzlesSolved.P3, P4: !!s.puzzlesSolved.P4, P5: !!s.puzzlesSolved.P5, W3: !!s.puzzlesSolved.W3,
    utBag: s.actors.ut_ren.bag, h3: s.h3State.winningChoice, conf: s.h3Confessor, cg: s.canhGiac, lo_ke_hoach: s.flags.lo_ke_hoach, bep_khai: s.flags.bep_khai, types,
  }));
}
