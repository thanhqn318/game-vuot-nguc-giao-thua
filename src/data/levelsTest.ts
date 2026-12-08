import type { LevelDef } from '../sim/level';

/**
 * Bản đồ thử T-004 (`t004_fixture`, 24×12 ô). Chỉ dùng cho kiểm thử tự động & QA;
 * KHÔNG đưa vào danh sách màn chơi chính thức.
 */
const GRID: string[] = [
  '########################', // 0
  '#..........#...........#', // 1
  '#..........#...........#', // 2
  '#...##.....V.....=.....#', // 3
  '#...##.....#.....=.....#', // 4
  '#..........#.....=.....#', // 5
  '######.#####...........#', // 6
  '#..........#..#........#', // 7
  '#..........#...#.......#', // 8
  '#..........VV..........#', // 9
  '#..........#...........#', // 10
  '########################', // 11
];

export const LEVEL_T004_FIXTURE: LevelDef = {
  id: 't004_fixture',
  grid: GRID,
  zones: [
    { id: 'test_cam', name: 'Phòng thử C', area: 'K1', rect: { x: 1, y: 7, w: 10, h: 4 }, alwaysForbidden: true },
    { id: 'test_khac', name: 'Phòng phải', area: 'K2', rect: { x: 12, y: 1, w: 11, h: 10 } },
  ],
  defaultZone: { name: 'Phòng thử A' },
  soundMasks: [],
  interactables: [],
  shadowSpots: [{ x: 9, y: 1 }],
  actorSpawns: {
    ti_sao: { x: 2, y: 2 },
    hai_lo: { x: 3, y: 2 },
    thay_khai: { x: 1, y: 5 },
    ut_ren: { x: 8, y: 2 },
  },
  crates: {
    crate_t1: { x: 8, y: 8 },
  },
  enemySpawns: [
    { uid: 'g_post', kind: 'guard_post', area: 'K2', at: { x: 20, y: 4 }, angleDeg: 180, patrolId: 'POST_t004', postAngles: [180] },
    { uid: 'g_rot', kind: 'guard_post', area: 'K2', at: { x: 16, y: 1 }, angleDeg: 90, patrolId: 'POST_rot_t004' },
    { uid: 'g_patrol', kind: 'guard_patrol', area: 'K2', at: { x: 13, y: 10 }, angleDeg: 0, patrolId: 'R_test' },
    { uid: 'g_wall', kind: 'guard_patrol', area: 'K1', at: { x: 3, y: 9 }, angleDeg: 270, patrolId: 'R_wall' },
  ],
  patrolRoutes: {
    POST_t004: [{ x: 20, y: 4 }],
    POST_rot_t004: [{ x: 16, y: 1 }],
    R_test: [
      { x: 13, y: 10 },
      { x: 21, y: 10 },
    ],
    R_wall: [
      { x: 3, y: 9 },
      { x: 3, y: 2 },
    ],
  },
};
