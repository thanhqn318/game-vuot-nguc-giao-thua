import { FULL_RESERVED_TILES } from '../../data/levelsFull';
import { isFeatureEnabled } from '../featureFlags';
import { GameState } from '../types';

/**
 * T-047a #20 — Hàm DUY NHẤT đặt các ô dành sẵn (`FULL_RESERVED_TILES`, spec M2 D26, D27) vào `tileOverrides`.
 * Tọa độ, cờ, ký tự và thời điểm đều đọc từ dữ liệu; thêm một ô dành sẵn mới chỉ là thêm một dòng ở `levelsFull.ts`.
 *
 * Nơi gọi: lúc tạo ván `full` (`state.ts`), sau khi tải điểm lưu (`session.ts`), và `enterNight30Full` (T-047b #20d).
 */

/** `'day'`: ngày 27–29, đêm 28–29, hoạt cảnh ngày 30. `'night30'`: đêm 30 — thêm các dòng `when: 'night30'`. */
export type ReservedTileMoment = 'day' | 'night30';

/**
 * Đặt `onTile` cho dòng đang tới lượt và có cờ bật. Dòng không tới lượt hoặc cờ tắt trở về ký tự của lưới (tường) — kể cả khi
 * điểm lưu được tạo lúc cờ còn bật (công tắc khẩn, §1.3). Gọi lại nhiều lần không đổi gì thêm. Bản M1 không có ô dành sẵn.
 */
export function applyReservedTiles(state: GameState, moment: ReservedTileMoment): void {
  if (state.levelId !== 'full') return;
  for (const row of FULL_RESERVED_TILES) {
    if (row.onTile === null) continue; // chỉ là điểm đánh dấu
    const key = `${row.at.x},${row.at.y}`;
    const due = row.when === 'always' || moment === 'night30';
    if (due && isFeatureEnabled(state, row.flag, 'reserved_tiles')) {
      state.tileOverrides[key] = row.onTile;
    } else if (state.tileOverrides[key] === row.onTile) {
      delete state.tileOverrides[key];
    }
  }
}

/**
 * Sau khi tải điểm lưu. Điểm lưu đêm 30 để nguyên: `enterNight30Full` hiện chưa đặt ô dành sẵn, nếu chỉ đặt lúc tải thì ván
 * tải lại lệch ván đang chạy. T-047b #20d nối đêm 30 thì đổi hàm này thành `applyReservedTiles(state, 'night30')` ở pha đó.
 */
export function restoreReservedTiles(state: GameState): void {
  if (state.phase === 'night30') return;
  applyReservedTiles(state, 'day');
}
