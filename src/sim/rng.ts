import { GameState } from './types';

/**
 * RNG tất định (mulberry32), trạng thái nằm trong GameState.rngState
 * → lưu game / replay / chuyển chủ phòng cho cùng kết quả.
 * Trong src/sim/ KHÔNG dùng Math.random, Date.now, performance.now.
 */
export function nextRandom(state: GameState): number {
  let t = (state.rngState = (state.rngState + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Số nguyên trong [min, max]. */
export function randomInt(state: GameState, min: number, max: number): number {
  return min + Math.floor(nextRandom(state) * (max - min + 1));
}
