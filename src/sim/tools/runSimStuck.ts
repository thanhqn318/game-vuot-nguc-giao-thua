import { SimSession } from '../session';
import { fullParams } from '../state';
import { ActorId } from '../types';
import { flagValue, hasFlag, pad, setExitCode, wallClockMs } from './cli';
import { StuckCount, StuckDetector } from './stuckDetector';

/**
 * T-035 #5 — `npm run sim:stuck`: chạy YÊN (không lệnh nào) trọn ván `full` từ 27 Tết tới hết đêm 30,
 * với seed 1–3, rồi in số lần kẹt của từng lính (cách đếm: stuckDetector.ts).
 *
 *   npm run sim:stuck                         # seed 1,2,3, nhân vật chính Tí
 *   npm run sim:stuck -- --seeds 1,2,3,4,5    # seed khác
 *   npm run sim:stuck -- --actor ut_ren       # nhân vật chính khác
 *   npm run sim:stuck -- --strict             # thoát mã 1 nếu có lần kẹt nào hoặc ván không chạy hết (T-036 #9)
 *   npm run sim:stuck -- --json
 */

const MAX_TICKS = 80_000;

interface SeedResult {
  seed: number;
  ticks: number;
  finished: boolean;
  endingId: string;
  counts: StuckCount[];
  total: number;
  wallMs: number;
}

function runSeed(seed: number, actor: ActorId): SeedResult {
  const t0 = wallClockMs();
  const s = new SimSession(fullParams(actor, seed));
  const det = new StuckDetector();
  while (s.state.tick < MAX_TICKS && !s.state.night30Finished) {
    s.stepOnce();
    det.observe(s.state);
  }
  return {
    seed,
    ticks: s.state.tick,
    finished: s.state.night30Finished,
    endingId: s.state.endingId,
    counts: det.counts(),
    total: det.total(),
    wallMs: wallClockMs() - t0,
  };
}

function main(): void {
  const seeds = (flagValue('--seeds') ?? '1,2,3')
    .split(',')
    .map((x) => Number(x.trim()))
    .filter((x) => Number.isInteger(x));
  const actor = (flagValue('--actor') ?? 'ti_sao') as ActorId;
  const json = hasFlag('--json');
  const results = seeds.map((seed) => runSeed(seed, actor));
  const total = results.reduce((a, r) => a + r.total, 0);
  const unfinished = results.some((r) => !r.finished);

  if (json) {
    console.log(JSON.stringify({ actor, total, results }, null, 2));
  } else {
    console.log(`sim:stuck — chạy yên trọn ván full (nhân vật chính ${actor}), không lệnh nào.`);
    console.log('Cột (mỗi lần engine gỡ kẹt sau 1 s không tiến): tuan = trên lộ trình (log patrol_stuck) · dixem = lúc Đi xem · quave = lúc quay về.');
    for (const r of results) {
      console.log(
        `\n=== seed ${r.seed}: ${r.finished ? `hết ván ${r.endingId}` : 'CHƯA HẾT VÁN'} sau ${r.ticks} tick ` +
          `(${(r.ticks / 20 / 60).toFixed(1)} phút chơi, ${(r.wallMs / 1000).toFixed(1)} s máy) ===`
      );
      console.log(`${pad('Lính', 24)} ${pad('Loại', 12)} ${pad('Lộ trình', 22)} ${pad('tuan', 5, true)} ${pad('dixem', 6, true)} ${pad('quave', 6, true)}  Lần đầu`);
      for (const c of r.counts) {
        const n = c.tuan + c.dixem + c.quave;
        console.log(
          `${pad(c.uid, 24)} ${pad(c.kind, 12)} ${pad(c.patrolId || '—', 22)} ${pad(c.tuan, 5, true)} ${pad(c.dixem, 6, true)} ${pad(c.quave, 6, true)}  ${n > 0 ? c.first : ''}`
        );
      }
      console.log(`Tổng lần kẹt seed ${r.seed}: ${r.total}`);
    }
    console.log(`\nTỔNG mọi seed: ${total} lần kẹt.${unfinished ? ' CÓ VÁN KHÔNG CHẠY HẾT (treo?).' : ''}`);
  }
  if (hasFlag('--strict') && (total > 0 || unfinished)) setExitCode(1);
}

main();
