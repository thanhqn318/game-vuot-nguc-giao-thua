import { FEATURE_FLAGS } from '../data/schedule';
import { FeatureFlagKey, GameState } from './types';

/**
 * T-037 — Cổng đọc DUY NHẤT của hai cờ tính năng (spec M2 §1.3, D2, D26, D27).
 *
 * Quy ước cho mọi việc nối cờ (T-042 #7, T-043 #6, T-047 #17/#20, T-056 #8):
 * - KHÔNG đọc `FEATURE_FLAGS` trực tiếp trong `src/sim/` hay `src/ui/`. Gọi `isFeatureEnabled(state, cờ, móc)`:
 *   giá trị = ghi đè của ván (`state.featureFlagOverrides`, đặt qua `NewGameParams.featureFlags` lúc tạo ván) nếu có,
 *   không thì `FEATURE_FLAGS` (`data/schedule.ts`, mặc định `true`).
 * - `móc` là mã chỗ đọc trong `FEATURE_FLAG_HOOKS`. Ca `t037.test.ts` (#2, #5) dựa vào mã này để biết móc nào đã nối:
 *   móc chưa từng được đọc → in "CHƯA NỐI" (không đỏ trước T-059); đã đọc → hành vi "khi tắt" ở bảng §1.3 thành kiểm bắt buộc.
 * - Gọi đúng ở nhánh quyết định (ngay trước chỗ hành vi rẽ theo cờ), kể cả khi cờ đang bật.
 *
 * Nhật ký đọc chỉ để chẩn đoán trong ca thử: KHÔNG thuộc GameState, không ảnh hưởng mô phỏng, hash hay replay.
 */

/** Thứ tự cố định của các cờ (dùng khi chép ghi đè, in bảng). */
export const FEATURE_FLAG_KEYS: readonly FeatureFlagKey[] = ['enableNightPathB', 'enableMarketFenceHole'];

export interface FeatureFlagHookDef {
  /** Cờ mà móc này được phép đọc. */
  flags: readonly FeatureFlagKey[];
  /** Việc sở hữu đoạn code của móc. */
  owner: string;
  /** Móc bắt buộc phải nối trước T-059 (ca T-037 #2). */
  required: boolean;
  what: string;
}

export const FEATURE_FLAG_HOOKS = {
  reserved_tiles: {
    flags: ['enableNightPathB', 'enableMarketFenceHole'],
    owner: 'T-047 #17, #20',
    required: true,
    what: 'dựng ô dành sẵn theo FULL_RESERVED_TILES: mép mái ^ (16..18,21) mọi lúc; lỗ rào thành ô thoáng ở enterNight30Full',
  },
  night_unlock: {
    flags: ['enableNightPathB'],
    owner: 'T-042 #7',
    required: true,
    what: 'hành động Mở khóa cửa buồng nữ (9,24) ở đêm 28–29',
  },
  confront_close: {
    flags: ['enableNightPathB'],
    owner: 'T-043 #6',
    required: true,
    what: 'giờ đóng nút đối chất ngày 29 (tắt: 21:00; bật: hết đêm 29)',
  },
  story_line: {
    flags: ['enableNightPathB', 'enableMarketFenceHole'],
    owner: 'T-056 #8',
    required: false,
    what: 'dòng chữ chỉ có khi cờ bật (hoạt cảnh ngày 30, dòng nhắc HUD, bong bóng)',
  },
} as const satisfies Record<string, FeatureFlagHookDef>;

export type FeatureFlagHookId = keyof typeof FEATURE_FLAG_HOOKS;

type ReadLog = Record<FeatureFlagHookId, Record<FeatureFlagKey, boolean>>;

function emptyReadLog(): ReadLog {
  const log = {} as ReadLog;
  for (const hook of Object.keys(FEATURE_FLAG_HOOKS) as FeatureFlagHookId[]) {
    log[hook] = { enableNightPathB: false, enableMarketFenceHole: false };
  }
  return log;
}

let readLog: ReadLog = emptyReadLog();

/** Giá trị cờ cho ván này. `hook`: chỗ đọc (bắt buộc, xem `FEATURE_FLAG_HOOKS`). */
export function isFeatureEnabled(state: GameState, flag: FeatureFlagKey, hook: FeatureFlagHookId): boolean {
  readLog[hook][flag] = true;
  const override = state.featureFlagOverrides?.[flag];
  return typeof override === 'boolean' ? override : FEATURE_FLAGS[flag];
}

/** Ca thử: xóa nhật ký đọc trước khi chạy một kịch bản. */
export function resetFeatureFlagReads(): void {
  readLog = emptyReadLog();
}

/** Ca thử: móc `hook` đã đọc cờ `flag` kể từ lần xóa gần nhất chưa. */
export function wasFeatureFlagRead(flag: FeatureFlagKey, hook: FeatureFlagHookId): boolean {
  return readLog[hook][flag];
}
