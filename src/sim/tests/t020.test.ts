import { PATROL } from '../../data/enemies';
import { inspectSaveSlot, writeSaveSlot } from '../../systems/storage';
import { SimSession } from '../session';
import { fullParams, NewGameParams, soloParams, stateHash } from '../state';
import { check, sendInput, step } from './harness';

/**
 * T-020 / L5 — lưu (qua bộ lưu thật) → tải → chơi tiếp = hash giống ván không ngắt; bản lưu cũ có `stuckCheckDist: null`
 * được chuẩn hóa khi tải. Chuyển NGUYÊN VĂN từ `runSimTests.ts` §12 (T-062) để chạy thành một phần song song riêng
 * trong `npm test` (~13 s, mỗi tick so `stateHash`). Tên ca không đổi. Vẫn là ca nhanh (`run()`), không phải ca dài.
 */
export const title = 'T-020 L5 lưu → tải → chơi tiếp (từ runSimTests §12)';

export function run(): void {
  // T-020 / L5: lưu (qua bộ lưu thật) -> tải -> chơi tiếp = hash giống ván không ngắt (kịch bản audit7)
  const store = new Map<string, string>();
  const g = globalThis as unknown as { localStorage?: Storage };
  const prevLs = g.localStorage;
  g.localStorage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    key(i: number) { return [...store.keys()][i] ?? null; },
    getItem(k: string) { return store.has(k) ? store.get(k)! : null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) { store.set(k, v); },
  };
  try {
    const cases: Array<[string, NewGameParams, number]> = [
      ['full', fullParams('hai_lo', 555), 3300],
      ['m1', soloParams('ut_ren', 555, 'm1'), 3000],
    ];
    for (const [label, params, pre] of cases) {
      const a = new SimSession(params);
      for (let i = 0; i < pre; i++) {
        if (i % 50 === 0) {
          const k = i / 50;
          sendInput(a, { moveX: ((k % 3) - 1) as -1 | 0 | 1, moveY: (((k >> 1) % 3) - 1) as -1 | 0 | 1 });
        }
        a.stepOnce();
      }
      const finiteSentinel = a.state.enemies.every((e) => Number.isFinite(e.stuckCheckDist));
      const w = writeSaveSlot(1, a.state);
      const slot = inspectSaveSlot(1);
      const loaded = slot.status === 'ok' ? slot.record.payload : null;
      const b = loaded ? new SimSession(params, loaded) : null;
      let firstDiverge = -1;
      if (b) {
        for (let i = 0; i < 4000; i++) {
          a.stepOnce();
          b.stepOnce();
          if (stateHash(a.state) !== stateHash(b.state)) {
            firstDiverge = a.state.tick;
            break;
          }
        }
      }
      check(
        `T020-L5-save-load-continue-${label}`,
        w.ok && b !== null && finiteSentinel && firstDiverge === -1 && stateHash(a.state) === stateHash(b.state),
        `ok=${w.ok} finite=${finiteSentinel} diverge=${firstDiverge}`
      );
    }
    // Bản lưu cũ (Infinity đã thành null) được chuẩn hóa khi tải
    const old = new SimSession(fullParams('hai_lo', 556));
    step(old, 5);
    const raw = JSON.parse(JSON.stringify(old.state).replace(/"stuckCheckDist":\d+/g, '"stuckCheckDist":null'));
    const fixed = new SimSession(fullParams('hai_lo', 556), raw);
    check(
      'T020-L5-old-save-null-normalized',
      fixed.state.enemies.length > 0 && fixed.state.enemies.every((e) => e.stuckCheckDist === PATROL.stuckDistUnset)
    );
  } finally {
    g.localStorage = prevLs;
  }
}
