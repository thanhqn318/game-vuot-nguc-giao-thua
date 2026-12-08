import type { LevelDef } from '../sim/level';
import { LEVEL_FULL } from './levelsFull';
import { LEVEL_M1 } from './levelsM1';
import { LEVEL_T004_FIXTURE } from './levelsTest';

/** Danh sách bản đồ theo id. Thêm khu mới (M2: K4, phòng chờ…) bằng cách thêm vào đây. */
export const LEVELS: Record<string, LevelDef> = {
  [LEVEL_M1.id]: LEVEL_M1,
  [LEVEL_FULL.id]: LEVEL_FULL,
  [LEVEL_T004_FIXTURE.id]: LEVEL_T004_FIXTURE,
};
