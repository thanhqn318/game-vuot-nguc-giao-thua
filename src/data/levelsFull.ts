import type { EnemySpawnDef, LevelDef, TilePoint } from '../sim/level';
import type { PhaseId, SuspectId } from '../sim/types';
import type { M1PostDef } from './levelsM1';

/**
 * Bản đồ Đầy đủ M2 (`levelId = 'full'`): K1 + K2 + K3 (kèm Trạm xá) + K4 (Mái xưởng, Tường biển, Cổng phụ, Đèn pha, Bãi lạch).
 * Dịch toàn bộ K1–K3 của `levelsM1.ts` xuống `dy = +8` ô để nhường hàng `0..8` cho K4 Bãi lạch & Biển phía Bắc,
 * và mở rộng Trạm xá ở phía Đông (`x = 67..76, y = 14..22`). Kích thước chuẩn: `80 × 39` ô (`1280 × 624 px`).
 * Mode `m1` giữ nguyên `levelsM1.ts` để không làm gãy bất kỳ replay M1a–M1b nào.
 */
export const FULL_DY = 8;

const GRID_FULL: string[] = [
  '                                                                                ', // 0  biển
  '                                                                                ', // 1  biển
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                                 ', // 2  bãi lạch K4
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                                 ', // 3  bãi lạch K4 (cây #3)
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                                 ', // 4  bãi lạch K4
  '#,,,,,,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,,#                                 ', // 5  miếu nhỏ chắn đèn pha
  '#,,,,,,,,,,,,,,,,,,,,##,,,,,,,,,,,,,,,,,,,,,,,#                                 ', // 6  bãi lạch K4
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                                 ', // 7  chân tường biển K4
  '##############################i##############D#                                 ', // 8  tường biển (cổng phụ 30,8 · thang/móc 45,8)
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#.....#                                 ', // 9  sân sau | mái xưởng K4
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#.....#                                 ', // 10 sân sau | mái xưởng K4
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#.....#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#    ', // 11 sân sau | mái xưởng | hành lang đêm sau VP
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,V.....D,,,,,,,,,,,,,,,,,,,,,,,,,,,,#    ', // 12 khe đêm 40,12 | mái | nối sang vent trạm xá
  '#########V#################===i==############i#########################V#####   ', // 13 ô thoáng buồng nam | cổng song | cửa thang mái 45,13 | ô thoáng trạm xá 71,13
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#.........#....#.......#..#..........#  ', // 14 hầm | buồng nam | mái | sân | xưởng | kho | VP | HL | trạm xá
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#.........V....#.......#..#..........#  ', // 15
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#.........#....#.......#..#..........#  ', // 16
  '##i##..........=.___,,,,,,,,,,,,,,,,,,,,#.........##i###.......V..#..........#  ', // 17
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,D..............#.......d..#..........#  ', // 18
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#..............#.......#..#..........#  ', // 19
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#..............#########..#..........#  ', // 20
  '##i######I##########,,,,,,,,,,,,,,,,,,,,#..............D..........i..........#  ', // 21 cửa trạm xá 66,21
  '#..................D,,,,,,,,,,,,,,,,,,,,#..............#..........#..........#  ', // 22 hành lang buồng / VP / trạm xá
  '#..................D,,,,,,,,,,,,,,,,,,,,####DDDD##########D###################  ', // 23
  '#########I##########,,,,,,,,,,,,,,,,,,,,#..............#.....#....#             ', // 24
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#.....#....#             ', // 25
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#.....#....#             ', // 26
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............=.....#....#             ', // 27
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............=.....#....#             ', // 28
  '#####..........#####,,,,,,,,,,,,,,,,,,,,D..............#.....##D###             ', // 29
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#..........#             ', // 30
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#..........#             ', // 31
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#..........#             ', // 32
  '#############################d#####################################             ', // 33
  '                       #...........#                                            ', // 34 phòng thăm (phía tù)
  '                       #...........#                                            ', // 35
  '                       #===========#                                            ', // 36 song phòng thăm
  '                       #...........#                                            ', // 37 phía người nhà
  '                       ######i######                                            ', // 38 cổng chính
];

function shiftY(pt: TilePoint, dy = FULL_DY): TilePoint {
  return { x: pt.x, y: pt.y + dy };
}

function shiftRoute(pts: TilePoint[]): TilePoint[] {
  return pts.map((p) => shiftY(p));
}

export const LEVEL_FULL: LevelDef = {
  id: 'full',
  grid: GRID_FULL,

  zones: [
    { id: 'van_phong', name: 'Văn phòng', area: 'K3', rect: { x: 56, y: 14, w: 8, h: 6 }, alwaysForbidden: true },
    { id: 'kho_xuong', name: 'Kho xưởng', area: 'K2', rect: { x: 51, y: 14, w: 4, h: 4 }, alwaysForbidden: true },
    { id: 'mai_thap', name: 'Mái thấp', area: 'K1', rect: { x: 16, y: 14, w: 4, h: 7 }, alwaysForbidden: true },
    { id: 'tram_xa', name: 'Trạm xá', area: 'K3', rect: { x: 67, y: 14, w: 10, h: 9 } },
    { id: 'bep', name: 'Kho bếp', area: 'K3', rect: { x: 62, y: 24, w: 4, h: 4 } },
    { id: 'bep', name: 'Bếp', area: 'K3', rect: { x: 56, y: 23, w: 10, h: 10 } },
    { id: 'hanh_lang_vp', name: 'Hành lang VP', area: 'K3', rect: { x: 64, y: 14, w: 2, h: 7 } },
    { id: 'hanh_lang_vp', name: 'Hành lang VP', area: 'K3', rect: { x: 55, y: 21, w: 12, h: 2 } },
    { id: 'buong_nam', name: 'Buồng nam', area: 'K1', rect: { x: 5, y: 14, w: 10, h: 8 } },
    { id: 'buong_nu', name: 'Buồng nữ', area: 'K2', rect: { x: 5, y: 24, w: 10, h: 9 } },
    { id: 'ham', name: 'Hầm biệt giam', area: 'K1', rect: { x: 1, y: 14, w: 3, h: 8 } },
    { id: 'hanh_lang_buong', name: 'Hành lang buồng', area: 'K1', rect: { x: 1, y: 22, w: 19, h: 2 } },
    { id: 'bailach_k4', name: 'Bãi lạch K4', area: 'K4', rect: { x: 1, y: 2, w: 45, h: 6 }, alwaysForbidden: true },
    { id: 'mai_xuong', name: 'Mái xưởng K4', area: 'K4', rect: { x: 41, y: 9, w: 5, h: 4 }, alwaysForbidden: true },
    { id: 'san_sau', name: 'Lối đêm sau VP', area: 'K3', rect: { x: 46, y: 11, w: 29, h: 2 }, alwaysForbidden: true },
    { id: 'san_sau', name: 'Sân sau', area: 'K1', rect: { x: 1, y: 9, w: 39, h: 5 } },
    { id: 'san_trong', name: 'Sân trong', area: 'K1', rect: { x: 20, y: 14, w: 21, h: 19 } },
    { id: 'phong_tham', name: 'Phòng thăm', area: 'K1', rect: { x: 24, y: 33, w: 11, h: 5 } },
    { id: 'xuong', name: 'Xưởng rèn', area: 'K2', rect: { x: 41, y: 14, w: 14, h: 10 } },
    { id: 'nha_an', name: 'Nhà ăn', area: 'K2', rect: { x: 41, y: 24, w: 14, h: 9 } },
  ],
  defaultZone: { name: 'Lối đi' },

  soundMasks: [
    { id: 'mask_forge', label: 'Lò rèn (giờ búa)', at: { x: 45, y: 18 }, radiusTiles: 5, reduction: 2, activePhases: ['work_afternoon'] },
    { id: 'mask_dining', label: 'Nhà ăn (giờ cơm)', at: { x: 47, y: 28 }, radiusTiles: 8.1, reduction: 1, activePhases: ['meal'] },
  ],

  interactables: [
    // K1
    { id: 'stash_nam', label: 'Gạch lỏng (chỗ giấu buồng nam)', at: { x: 6, y: 15 }, kind: 'stash' },
    { id: 'knock_nam', label: 'Góc gõ tường (chung tường hầm)', at: { x: 5, y: 17 }, kind: 'knock' },
    { id: 'knock_ham', label: 'Tường hầm (gõ sang buồng nam)', at: { x: 3, y: 19 }, kind: 'knock' },
    { id: 'bars_nam', label: 'Song cửa sổ buồng nam', at: { x: 15, y: 17 }, kind: 'bars' },
    { id: 'vent_nam', label: 'Ô thoáng buồng nam (ra sân sau)', at: { x: 9, y: 13 }, kind: 'vent' },
    { id: 'stash_nu', label: 'Gầm phản (chỗ giấu buồng nữ)', at: { x: 7, y: 31 }, kind: 'stash' },
    { id: 'bars_tham', label: 'Song phòng thăm (đưa đồ cho người nhà)', at: { x: 29, y: 36 }, kind: 'bars' },
    { id: 'ca_khac_w1', label: 'Hình cá khắc trên tường (W1)', at: { x: 11, y: 20 }, kind: 'lore' },
    { id: 'ban_viet_nam', label: 'Bàn viết buồng nam (Khải)', at: { x: 12, y: 15 }, kind: 'lore' },
    { id: 'bang_tin', label: 'Bảng tin (mẫu dấu P10)', at: { x: 24, y: 14 }, kind: 'lore' },
    { id: 'day_phoi', label: 'Dây phơi sân trong (P6)', at: { x: 36, y: 30 }, kind: 'lore' },
    // K2
    { id: 'forge_main', label: 'Lò rèn', at: { x: 43, y: 15 }, kind: 'forge' },
    { id: 'forge_table', label: 'Bàn rèn (đá mài)', at: { x: 45, y: 17 }, kind: 'forge' },
    { id: 'scrap_pile', label: 'Đống sắt vụn', at: { x: 42, y: 21 }, kind: 'scrap' },
    { id: 'vent_kho', label: 'Ô thoáng kho xưởng', at: { x: 50, y: 15 }, kind: 'vent' },
    { id: 'kho_xuong_wire', label: 'Cuộn kẽm trong kho xưởng (P1)', at: { x: 52, y: 15 }, kind: 'clue' },
    { id: 'o_phat_com', label: 'Ô phát cơm (song bếp - nhà ăn)', at: { x: 55, y: 26 }, kind: 'bars' },
    { id: 'bat_manh_moi', label: 'Bát cơm có mảnh giấy', at: { x: 46, y: 26 }, kind: 'clue' },
    { id: 'khoai_nha_an', label: 'Bát khoai nhà ăn (khắc dấu P10)', at: { x: 48, y: 29 }, kind: 'clue' },
    // K3
    { id: 'kitchen_stove', label: 'Bếp nấu', at: { x: 57, y: 30 }, kind: 'kitchen' },
    { id: 'kho_bep_ke', label: 'Kệ kho bếp (sáp nến)', at: { x: 64, y: 25 }, kind: 'kitchen' },
    { id: 'vent_vp', label: 'Ô thoáng trên cửa văn phòng', at: { x: 63, y: 17 }, kind: 'vent' },
    { id: 'vp_key_hook', label: 'Móc chìa văn phòng (R2)', at: { x: 61, y: 17 }, kind: 'vp_cabinet' },
    { id: 'vp_cabinet', label: 'Tủ ba ngăn (P8, M2)', at: { x: 57, y: 15 }, kind: 'vp_cabinet' },
    { id: 'vp_paper', label: 'Chồng giấy trắng văn phòng (P10)', at: { x: 59, y: 18 }, kind: 'vp_cabinet' },
    { id: 'nong_nuoc_la_goi_y', label: 'Chỗ đặt nồi nước lá (P3)', at: { x: 64, y: 20 }, kind: 'hint_spot' },
    { id: 'cua_tram_xa', label: 'Cửa trạm xá', at: { x: 66, y: 21 }, kind: 'clinic_door' },
    { id: 'vent_tramxa', label: 'Ô thoáng trạm xá (Đường đêm A)', at: { x: 71, y: 13 }, kind: 'vent' },
    { id: 'tram_xa_ledger2', label: 'Gầm giường trạm xá (Sổ Chạp 2)', at: { x: 75, y: 16 }, kind: 'clue' },
    { id: 'tram_xa_meds', label: 'Tủ thuốc trạm xá (Thuốc P9)', at: { x: 70, y: 20 }, kind: 'clue' },
    // K4
    { id: 'bi_mat_san_sau', label: 'Bó sắt vụn dưới rêu', at: { x: 2, y: 9 }, kind: 'secret_scrap' },
    { id: 'thang_xuong', label: 'Thang lên mái xưởng (mở bằng Chìa xưởng)', at: { x: 45, y: 14 }, kind: 'bars' },
    { id: 'grapple_anchor', label: 'Mép tường biển gắn dây móc', at: { x: 45, y: 8 }, kind: 'bars' },
    { id: 'cong_phu_k4', label: 'Cổng phụ K4 (Bảy Thận)', at: { x: 30, y: 8 }, kind: 'bars' },
    { id: 'diem_dau_hieu_2', label: 'Chỗ lính dừng chân tường biển', at: { x: 30, y: 9 }, kind: 'hint_spot' },
  ],

  actorSpawns: {
    ti_sao: { x: 24, y: 19 },
    hai_lo: { x: 26, y: 19 },
    thay_khai: { x: 28, y: 19 },
    ut_ren: { x: 30, y: 19 },
  },

  enemySpawns: [
    { uid: 'g_k1_san', kind: 'guard_patrol', area: 'K1', at: { x: 21, y: 15 }, angleDeg: 0, patrolId: 'R_K1_san' },
    { uid: 'g_k1_hl', kind: 'guard_post', area: 'K1', at: { x: 9, y: 23 }, angleDeg: 0, patrolId: 'POST_K1_hl', postAngles: [0, 270, 180, 270] },
    { uid: 'g_k2_kho', kind: 'guard_post', area: 'K2', at: { x: 47, y: 15 }, angleDeg: 0, patrolId: 'POST_K2_kho', postAngles: [0, 90] },
    { uid: 'g_k2_banren', kind: 'guard_post', area: 'K2', at: { x: 45, y: 19 }, angleDeg: 270, patrolId: 'POST_K2_banren', postAngles: [270, 0] },
    { uid: 'g_k2_tuan', kind: 'guard_patrol', area: 'K2', at: { x: 42, y: 20 }, angleDeg: 0, patrolId: 'R_K2_tuan' },
    { uid: 'g_k3_vp', kind: 'guard_post', area: 'K3', at: { x: 65, y: 22 }, angleDeg: 180, patrolId: 'POST_K3_vp', postAngles: [180, 270] },
    // 3 nghi phạm xoay vòng đều tuần bản đồ K1–K3
    { uid: 'suspect_tu_keo', kind: 'suspect', suspectId: 'tu_keo', area: 'K1', at: { x: 24, y: 28 }, angleDeg: 0, patrolId: 'R_SUSPECT_1' },
    { uid: 'suspect_do_luong', kind: 'suspect', suspectId: 'do_luong', area: 'K1', at: { x: 36, y: 17 }, angleDeg: 180, patrolId: 'R_SUSPECT_2' },
    { uid: 'suspect_nam_cuoi', kind: 'suspect', suspectId: 'nam_cuoi', area: 'K2', at: { x: 48, y: 26 }, angleDeg: 90, patrolId: 'R_SUSPECT_3' },
  ],

  patrolRoutes: {
    R_K1_san: shiftRoute([
      { x: 21, y: 7 },
      { x: 38, y: 7 },
      { x: 38, y: 23 },
      { x: 21, y: 23 },
    ]),
    R_K2_tuan: shiftRoute([
      { x: 42, y: 12 },
      { x: 53, y: 12 },
      { x: 53, y: 13 },
      { x: 46, y: 13 },
      { x: 46, y: 17 },
      { x: 53, y: 17 },
      { x: 53, y: 23 },
      { x: 42, y: 23 },
      { x: 42, y: 17 },
      { x: 46, y: 17 },
      { x: 46, y: 13 },
      { x: 42, y: 13 },
    ]),
    R_SUSPECT_1: shiftRoute([
      { x: 24, y: 20 },
      { x: 52, y: 20 },
      { x: 52, y: 22 },
      { x: 44, y: 22 },
      { x: 44, y: 20 },
    ]),
    R_SUSPECT_2: [
      { x: 36, y: 17 },
      { x: 36, y: 28 },
      { x: 25, y: 28 },
      { x: 25, y: 17 },
    ],
    R_SUSPECT_3: [
      { x: 48, y: 26 },
      { x: 53, y: 26 },
      { x: 53, y: 31 },
      { x: 44, y: 31 },
      { x: 44, y: 26 },
    ],
    POST_K1_hl: [{ x: 9, y: 23 }],
    POST_K2_kho: [{ x: 47, y: 15 }],
    POST_K2_banren: [{ x: 45, y: 19 }],
    POST_K3_vp: [{ x: 65, y: 22 }],
    POST_K1_tham: [{ x: 34, y: 34 }],
    POST_K3_clerk: [{ x: 60, y: 15 }],
    POST_K3_tramxa: [{ x: 74, y: 21 }],

    // Ngày 28–29
    R_BAY_THAN_SAN: [
      { x: 22, y: 27 },
      { x: 37, y: 27 },
      { x: 37, y: 31 },
      { x: 22, y: 31 },
    ],
    R_K3_PATROL: [
      { x: 56, y: 21 },
      { x: 74, y: 21 },
      { x: 74, y: 22 },
      { x: 56, y: 22 },
    ],

    // Tăng cường Cảnh giác 1/2
    R_T1_xuong: shiftRoute([
      { x: 42, y: 10 },
      { x: 53, y: 10 },
      { x: 53, y: 13 },
      { x: 42, y: 13 },
    ]),
    R_T2_k3: shiftRoute([
      { x: 57, y: 13 },
      { x: 62, y: 13 },
      { x: 62, y: 14 },
      { x: 58, y: 14 },
      { x: 58, y: 23 },
      { x: 60, y: 23 },
      { x: 60, y: 16 },
      { x: 58, y: 16 },
      { x: 58, y: 14 },
      { x: 57, y: 14 },
    ]),
    R_T1_nhaan: shiftRoute([
      { x: 42, y: 17 },
      { x: 53, y: 17 },
      { x: 53, y: 23 },
      { x: 42, y: 23 },
    ]),
    R_T2_san: shiftRoute([
      { x: 24, y: 8 },
      { x: 35, y: 8 },
      { x: 35, y: 18 },
      { x: 24, y: 18 },
    ]),
    R_T1_san: shiftRoute([
      { x: 22, y: 12 },
      { x: 37, y: 12 },
      { x: 37, y: 22 },
      { x: 22, y: 22 },
    ]),
    R_T2_hlbuong: [
      { x: 2, y: 22 },
      { x: 18, y: 22 },
    ],
    R_T1_hlbuong: [
      { x: 18, y: 23 },
      { x: 2, y: 23 },
    ],
    R_T2_sansau: [
      { x: 3, y: 10 },
      { x: 37, y: 10 },
      { x: 37, y: 11 },
      { x: 3, y: 11 },
    ],

    // Đêm 30 đầy đủ (K1–K4)
    R_dem30_k1_san: [
      { x: 21, y: 17 },
      { x: 39, y: 17 },
      { x: 39, y: 32 },
      { x: 21, y: 32 },
    ],
    R_dem30_k2_ngoai: [
      { x: 42, y: 17 },
      { x: 52, y: 17 },
      { x: 52, y: 29 },
      { x: 42, y: 29 },
    ],
    R_dem30_k4_tuongbien: [
      { x: 4, y: 10 },
      { x: 38, y: 10 },
      { x: 38, y: 11 },
      { x: 4, y: 11 },
    ],
    R_dem30_k4_bailach: [
      { x: 4, y: 3 },
      { x: 15, y: 3 },
      { x: 15, y: 6 },
      { x: 26, y: 6 },
      { x: 26, y: 3 },
      { x: 42, y: 3 },
      { x: 42, y: 7 },
      { x: 4, y: 7 },
    ],
    R_dem30_caihua: [
      { x: 22, y: 16 },
      { x: 38, y: 16 },
      { x: 38, y: 24 },
      { x: 45, y: 24 },
      { x: 45, y: 15 },
      { x: 38, y: 15 },
    ],
    POST_DEM30_bay_than: [{ x: 31, y: 8 }],
    POST_DEM30_hl: [{ x: 9, y: 23 }],

    R_CAIHUA_H3: [
      { x: 23, y: 26 },
      { x: 37, y: 26 },
    ],
  },

  crates: {
    crate_xuong_1: { x: 49, y: 17 },
  },
};

export const FULL_GUARD_POSTS: Record<string, M1PostDef> = {
  g_k1_hl: { guardPoint: { x: 9, y: 21 }, guardPointLabel: 'Cửa sắt buồng nam', facings: [0, 270, 180, 270], dwellMs: 4000 },
  g_k2_kho: { guardPoint: { x: 50, y: 15 }, guardPointLabel: 'Ô thoáng kho xưởng', facings: [0, 90], dwellMs: 4000 },
  g_k2_banren: { guardPoint: { x: 45, y: 17 }, guardPointLabel: 'Bàn rèn', facings: [270, 0], dwellMs: 4000 },
  g_k3_vp: { guardPoint: { x: 63, y: 17 }, guardPointLabel: 'Ô thoáng văn phòng', facings: [180, 270], dwellMs: 4000 },
  g_k1_tham: { guardPoint: { x: 29, y: 36 }, guardPointLabel: 'Song phòng thăm', facings: [180, 90], dwellMs: 4000 },
  clerk_vp: { guardPoint: { x: 60, y: 15 }, guardPointLabel: 'Bàn văn phòng', facings: [180], dwellMs: 4000 },
  g_k3_tramxa: { guardPoint: { x: 74, y: 21 }, guardPointLabel: 'Cửa trạm xá', facings: [180, 270], dwellMs: 4000 },
  g_dem30_hl: { guardPoint: { x: 9, y: 21 }, guardPointLabel: 'Cửa sắt buồng nam', facings: [0, 270, 180, 270], dwellMs: 4000 },
  bay_than_k4: { guardPoint: { x: 30, y: 8 }, guardPointLabel: 'Cổng phụ K4', facings: [90, 270], dwellMs: 4000 },
};

export const FULL_TIMED_GUARDS: { spawn: EnemySpawnDef; days: number[]; fromMinutes: number; toMinutes: number }[] = [
  {
    spawn: { uid: 'g_k1_tham', kind: 'guard_post', area: 'K1', at: { x: 34, y: 34 }, angleDeg: 180, patrolId: 'POST_K1_tham' },
    days: [28],
    fromMinutes: 9 * 60,
    toMinutes: 10 * 60,
  },
  {
    spawn: { uid: 'bay_than', kind: 'bay_than', area: 'K1', at: { x: 22, y: 27 }, angleDeg: 0, patrolId: 'R_BAY_THAN_SAN' },
    days: [28, 29],
    fromMinutes: 5 * 60 + 30,
    toMinutes: 21 * 60,
  },
  {
    spawn: { uid: 'clerk_vp', kind: 'clerk', area: 'K3', at: { x: 60, y: 15 }, angleDeg: 180, patrolId: 'POST_K3_clerk' },
    days: [28, 29],
    fromMinutes: 6 * 60,
    toMinutes: 10 * 60,
  },
  {
    spawn: { uid: 'clerk_vp', kind: 'clerk', area: 'K3', at: { x: 60, y: 15 }, angleDeg: 180, patrolId: 'POST_K3_clerk' },
    days: [28, 29],
    fromMinutes: 11 * 60,
    toMinutes: 18 * 60,
  },
  {
    spawn: { uid: 'g_k3_tramxa', kind: 'guard_post', area: 'K3', at: { x: 74, y: 21 }, angleDeg: 180, patrolId: 'POST_K3_tramxa' },
    days: [28, 29],
    fromMinutes: 5 * 60 + 30,
    toMinutes: 24 * 60,
  },
  {
    spawn: { uid: 'g_k3_patrol', kind: 'guard_patrol', area: 'K3', at: { x: 56, y: 21 }, angleDeg: 0, patrolId: 'R_K3_PATROL' },
    days: [29],
    fromMinutes: 5 * 60 + 30,
    toMinutes: 21 * 60,
  },
];

export const FULL_REINFORCEMENTS: { tier: 'T1' | 'T2'; phases: PhaseId[]; routeId: string; entry: TilePoint }[] = [
  { tier: 'T1', phases: ['work_morning', 'work_afternoon'], routeId: 'R_T1_xuong', entry: { x: 41, y: 18 } },
  { tier: 'T2', phases: ['work_morning', 'work_afternoon'], routeId: 'R_T2_k3', entry: { x: 56, y: 21 } },
  { tier: 'T1', phases: ['meal'], routeId: 'R_T1_nhaan', entry: { x: 41, y: 28 } },
  { tier: 'T2', phases: ['meal'], routeId: 'R_T2_san', entry: { x: 29, y: 32 } },
  { tier: 'T1', phases: ['bath'], routeId: 'R_T1_san', entry: { x: 29, y: 32 } },
  { tier: 'T2', phases: ['bath'], routeId: 'R_T2_hlbuong', entry: { x: 19, y: 22 } },
  { tier: 'T1', phases: ['evening'], routeId: 'R_T1_hlbuong', entry: { x: 19, y: 23 } },
  { tier: 'T2', phases: ['evening'], routeId: 'R_T2_sansau', entry: { x: 30, y: 12 } },
];

export const FULL_MASK_CLOCK_WINDOWS: Record<string, { fromMinutes: number; toMinutes: number }[]> = {
  mask_forge: [{ fromMinutes: 12 * 60, toMinutes: 14 * 60 }],
  mask_dining: [{ fromMinutes: 11 * 60, toMinutes: 12 * 60 }],
};

export const FULL_TILE_SCHEDULE: { at: TilePoint; tile: string; fromMinutes: number; toMinutes: number; note: string }[] = [
  { at: { x: 29, y: 33 }, tile: 'D', fromMinutes: 9 * 60, toMinutes: 10 * 60, note: 'Cửa phòng thăm mở ngày 28' },
  { at: { x: 9, y: 21 }, tile: 'i', fromMinutes: 18 * 60 + 30, toMinutes: 24 * 60, note: 'Khóa buồng nam tối' },
  { at: { x: 9, y: 24 }, tile: 'i', fromMinutes: 18 * 60 + 30, toMinutes: 24 * 60, note: 'Khóa buồng nữ tối' },
  { at: { x: 66, y: 21 }, tile: 'I', fromMinutes: 14 * 60, toMinutes: 15 * 60, note: 'Cửa trạm xá mở giờ khám' },
];

export const FULL_BAR_HANDOFFS: { id: string; bars: TilePoint; sideA: TilePoint; sideB: TilePoint; note: string }[] = [
  { id: 'hand_cua_so_nam', bars: { x: 15, y: 17 }, sideA: { x: 14, y: 17 }, sideB: { x: 16, y: 17 }, note: 'Buồng nam - mái thấp' },
  { id: 'hand_cua_nam', bars: { x: 9, y: 21 }, sideA: { x: 9, y: 20 }, sideB: { x: 9, y: 22 }, note: 'Cửa sắt buồng nam' },
  { id: 'hand_cua_nu', bars: { x: 9, y: 24 }, sideA: { x: 9, y: 23 }, sideB: { x: 9, y: 25 }, note: 'Cửa sắt buồng nữ' },
  { id: 'hand_o_phat_com_1', bars: { x: 55, y: 26 }, sideA: { x: 54, y: 26 }, sideB: { x: 56, y: 26 }, note: 'Nhà ăn - bếp' },
  { id: 'hand_o_phat_com_2', bars: { x: 55, y: 27 }, sideA: { x: 54, y: 27 }, sideB: { x: 56, y: 27 }, note: 'Nhà ăn - bếp' },
  { id: 'hand_ham', bars: { x: 2, y: 17 }, sideA: { x: 2, y: 16 }, sideB: { x: 2, y: 18 }, note: 'Hầm A - hầm B' },
  { id: 'hand_cong_song', bars: { x: 30, y: 13 }, sideA: { x: 30, y: 12 }, sideB: { x: 30, y: 14 }, note: 'Sân sau - sân trong' },
];

export const FULL_H3_LINE: TilePoint[] = Array.from({ length: 13 }, (_, i) => ({ x: 24 + i, y: 25 }));

export const FULL_SEARCHLIGHTS = [
  {
    uid: 'searchlight_k4',
    at: { x: 34, y: 8 },
    minAngleDeg: 150,
    maxAngleDeg: 235,
    startAngleDeg: 190,
    sweepDir: 1 as const,
    speedDegPerSec: 30,
    speedCg2DegPerSec: 40,
    exposureTriggerMs: 300,
    alertCooldownMs: 10000,
  },
] as const;

export const FULL_DOCK_SPOTS: Array<{ index: number; label: string; at: TilePoint; isCoracle: boolean }> = [
  { index: 0, label: 'Gốc dừa cạn phía Tây', at: { x: 6, y: 4 }, isCoracle: false },
  { index: 1, label: 'Mô đá rêu gần miếu', at: { x: 12, y: 6 }, isCoracle: false },
  { index: 2, label: 'Phi lao cụt ngọn thứ 3 (sau mô đá)', at: { x: 17, y: 4 }, isCoracle: true },
  { index: 3, label: 'Lùm dứa dại phía Bắc', at: { x: 26, y: 3 }, isCoracle: false },
  { index: 4, label: 'Bụi sú vẹt giữa bãi', at: { x: 36, y: 6 }, isCoracle: false },
  { index: 5, label: 'Gốc bàng cuối tường biển', at: { x: 42, y: 4 }, isCoracle: false },
];

export const FULL_FAKE_HIDING_SPOTS: Record<SuspectId, { placeLabel: string; logText: string }> = {
  tu_keo: { placeLabel: 'Chum nước nhà ăn', logText: 'Lục chum nước! Chỗ giấu giả tại nhà ăn.' },
  do_luong: { placeLabel: 'Bao trấu kho bếp', logText: 'Lục bao trấu! Chỗ giấu giả tại kho bếp.' },
  nam_cuoi: { placeLabel: 'Xà nhà xưởng', logText: 'Trèo lên xà coi! Chỗ giấu giả tại xưởng rèn.' },
};
