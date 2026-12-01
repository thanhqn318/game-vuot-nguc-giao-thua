import type { LevelDef } from '../sim/level';
import { LEVEL_M1 } from './levelsM1';

/** Danh sách bản đồ theo id. Thêm khu mới (M2: K4, phòng chờ…) bằng cách thêm vào đây. */
export const LEVELS: Record<string, LevelDef> = {
  [LEVEL_M1.id]: LEVEL_M1,
};
