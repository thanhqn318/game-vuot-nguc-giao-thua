import type { EnemySpawnDef, LevelDef, TilePoint, TileRect } from '../sim/level';
import type { ActorId, PhaseId } from '../sim/types';

/**
 * Bản đồ M1 "Ngày 28 Tết": K1 + K2 + K3 trừ trạm xá. Chủ sở hữu: level-designer (T-002).
 * Thiết kế, phép tính khả thi, lịch hợp lệ từng khu: docs/levels/m1-k1-k3.md (GDD v1.3).
 * Định dạng: docs/TECH.md §7. Mọi tọa độ tính bằng Ô (16 px), gốc góc trên-trái của `grid`.
 * Kích thước: 67 × 31 ô (1072 × 496 px).
 *
 * Chú giải ô (src/data/tiles.ts): # tường đá · = song sắt · _ rào thấp/mép mái · D/d cửa gỗ mở/đóng · I/i cửa sắt mở/khóa ·
 * V ô thoáng 12 px · . sàn đá · , sân đất · ' ' ngoài bản đồ.
 */

// cột:    0         1         2         3         4         5         6
//         0123456789012345678901234567890123456789012345678901234567890123456
const GRID: string[] = [
  '#########################################                          ', // 0  tường biển
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                          ', // 1  sân sau
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                          ', // 2
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                          ', // 3
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                          ', // 4
  '#########V#################===i==##################################', // 5  ô thoáng buồng nam · cổng song
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#.........#....#.......#..#', // 6  hầm A | buồng nam | mái | sân | xưởng | kho xưởng | VP | hành lang
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#.........V....#.......#..#', // 7  ô thoáng kho xưởng
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#.........#....#.......#..#', // 8
  '##i##..........=.___,,,,,,,,,,,,,,,,,,,,#.........##i###.......V..#', // 9  cửa sắt hầm A↔B · song cửa sổ · ô thoáng VP
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,D..............#.......d..#', // 10 hầm B · cửa sân↔xưởng · cửa VP
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#..............#.......#..#', // 11
  '#...#..........#.___,,,,,,,,,,,,,,,,,,,,#..............#########..#', // 12
  '##i######I##########,,,,,,,,,,,,,,,,,,,,#..............D..........i', // 13 cửa hầm · cửa buồng nam · cửa xưởng↔HL VP · cửa trạm xá
  '#..................D,,,,,,,,,,,,,,,,,,,,#..............#..........#', // 14 hành lang buồng
  '#..................D,,,,,,,,,,,,,,,,,,,,####DDDD##########D########', // 15 cửa rộng xưởng↔nhà ăn · cửa bếp
  '#########I##########,,,,,,,,,,,,,,,,,,,,#..............#.....#....#', // 16 cửa buồng nữ
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#.....#....#', // 17 buồng nữ | sân | nhà ăn | bếp | kho bếp
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............=.....#....#', // 18 ô phát cơm
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............=.....#....#', // 19 ô phát cơm
  '#####..........#####,,,,,,,,,,,,,,,,,,,,D..............#.....##D###', // 20 cửa sân↔nhà ăn · cửa kho bếp
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#..........#', // 21
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#..........#', // 22
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#..........#', // 23
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#..........#', // 24
  '#############################d#####################################', // 25 cửa phòng thăm (đóng, mở 9–10)
  '                       #...........#                               ', // 26 phòng thăm (phía tù)
  '                       #...........#                               ', // 27
  '                       #===========#                               ', // 28 song phòng thăm
  '                       #...........#                               ', // 29 phía người nhà
  '                       ######i######                               ', // 30 cổng chính
];

export const LEVEL_M1: LevelDef = {
  id: 'm1',
  grid: GRID,

  // Thứ tự quan trọng: zone đầu tiên chứa ô được chọn. Một id có thể có nhiều hình chữ nhật (bep, hanh_lang_vp).
  // Mọi ô đi được đều nằm trong một zone → defaultZone chỉ còn cho ô tường.
  zones: [
    { id: 'van_phong', name: 'Văn phòng', area: 'K3', rect: { x: 56, y: 6, w: 8, h: 6 }, alwaysForbidden: true },
    { id: 'kho_xuong', name: 'Kho xưởng', area: 'K2', rect: { x: 51, y: 6, w: 4, h: 4 }, alwaysForbidden: true },
    { id: 'mai_thap', name: 'Mái thấp', area: 'K1', rect: { x: 16, y: 6, w: 4, h: 7 }, alwaysForbidden: true },
    { id: 'bep', name: 'Kho bếp', area: 'K3', rect: { x: 62, y: 16, w: 4, h: 4 } },
    { id: 'bep', name: 'Bếp', area: 'K3', rect: { x: 56, y: 15, w: 10, h: 10 } },
    { id: 'hanh_lang_vp', name: 'Hành lang VP', area: 'K3', rect: { x: 64, y: 6, w: 2, h: 7 } },
    { id: 'hanh_lang_vp', name: 'Hành lang VP', area: 'K3', rect: { x: 55, y: 13, w: 12, h: 2 } },
    { id: 'buong_nam', name: 'Buồng nam', area: 'K1', rect: { x: 5, y: 6, w: 10, h: 8 } },
    { id: 'buong_nu', name: 'Buồng nữ', area: 'K2', rect: { x: 5, y: 16, w: 10, h: 9 } },
    { id: 'ham', name: 'Hầm biệt giam', area: 'K1', rect: { x: 1, y: 6, w: 3, h: 8 } },
    { id: 'hanh_lang_buong', name: 'Hành lang buồng', area: 'K1', rect: { x: 1, y: 14, w: 19, h: 2 } },
    { id: 'san_sau', name: 'Sân sau', area: 'K1', rect: { x: 1, y: 1, w: 39, h: 5 } },
    { id: 'san_trong', name: 'Sân trong', area: 'K1', rect: { x: 20, y: 6, w: 21, h: 19 } },
    { id: 'phong_tham', name: 'Phòng thăm', area: 'K1', rect: { x: 24, y: 25, w: 11, h: 5 } },
    { id: 'xuong', name: 'Xưởng rèn', area: 'K2', rect: { x: 41, y: 6, w: 14, h: 10 } },
    { id: 'nha_an', name: 'Nhà ăn', area: 'K2', rect: { x: 41, y: 16, w: 14, h: 9 } },
  ],
  defaultZone: { name: 'Lối đi' },

  soundMasks: [
    // Lò rèn: chỉ 12:00–14:00 (giờ búa) và khi Út đang rèn — xem M1_MASK_CLOCK_WINDOWS.
    { id: 'mask_forge', label: 'Lò rèn (giờ búa)', at: { x: 45, y: 10 }, radiusTiles: 5, reduction: 2, activePhases: ['work_afternoon'] },
    // Nhà ăn: "cả phòng" — vòng tròn 8,1 ô phủ hết nhà ăn; gameplay nên kẹp vào zone nha_an (lấn 1 cột sân, 3 hàng xưởng).
    { id: 'mask_dining', label: 'Nhà ăn (giờ cơm)', at: { x: 47, y: 20 }, radiusTiles: 8.1, reduction: 1, activePhases: ['meal'] },
  ],

  interactables: [
    // K1
    { id: 'stash_nam', label: 'Gạch lỏng (chỗ giấu buồng nam)', at: { x: 6, y: 7 }, kind: 'stash' },
    { id: 'knock_nam', label: 'Góc gõ tường (chung tường hầm)', at: { x: 5, y: 9 }, kind: 'knock' },
    { id: 'knock_ham', label: 'Tường hầm (gõ sang buồng nam)', at: { x: 3, y: 11 }, kind: 'knock' },
    { id: 'bars_nam', label: 'Song cửa sổ buồng nam', at: { x: 15, y: 9 }, kind: 'bars' },
    { id: 'vent_nam', label: 'Ô thoáng buồng nam (ra sân sau)', at: { x: 9, y: 5 }, kind: 'vent' },
    { id: 'stash_nu', label: 'Gầm phản (chỗ giấu buồng nữ)', at: { x: 7, y: 23 }, kind: 'stash' },
    { id: 'bars_tham', label: 'Song phòng thăm (đưa đồ cho người nhà)', at: { x: 29, y: 28 }, kind: 'bars' },
    // K2
    { id: 'forge_main', label: 'Lò rèn', at: { x: 43, y: 7 }, kind: 'forge' },
    { id: 'forge_table', label: 'Bàn rèn (đá mài)', at: { x: 45, y: 9 }, kind: 'forge' },
    { id: 'scrap_pile', label: 'Đống sắt vụn', at: { x: 42, y: 13 }, kind: 'scrap' },
    { id: 'vent_kho', label: 'Ô thoáng kho xưởng', at: { x: 50, y: 7 }, kind: 'vent' },
    { id: 'o_phat_com', label: 'Ô phát cơm (song bếp ↔ nhà ăn)', at: { x: 55, y: 18 }, kind: 'bars' },
    // K3
    { id: 'kitchen_stove', label: 'Bếp nấu', at: { x: 57, y: 22 }, kind: 'kitchen' },
    { id: 'kho_bep_ke', label: 'Kệ kho bếp (sáp nến)', at: { x: 64, y: 17 }, kind: 'kitchen' },
    { id: 'vent_vp', label: 'Ô thoáng trên cửa văn phòng', at: { x: 63, y: 9 }, kind: 'vent' },
    { id: 'vp_key_hook', label: 'Móc chìa văn phòng (R2)', at: { x: 61, y: 9 }, kind: 'vp_cabinet' },
    { id: 'vp_cabinet', label: 'Tủ ba ngăn (P8, M2)', at: { x: 57, y: 7 }, kind: 'vp_cabinet' },
    // Bổ sung điểm M1 (T-005 §4.6)
    { id: 'bat_manh_moi', label: 'Bát cơm có mảnh giấy', at: { x: 46, y: 18 }, kind: 'clue' },
    { id: 'bi_mat_san_sau', label: 'Bó sắt vụn dưới rêu', at: { x: 2, y: 1 }, kind: 'secret_scrap' },
    { id: 'nong_nuoc_la_goi_y', label: 'Chỗ đặt nồi nước lá (P3)', at: { x: 64, y: 12 }, kind: 'hint_spot' },
    { id: 'ca_khac_w1', label: 'Hình cá khắc trên tường', at: { x: 11, y: 12 }, kind: 'lore' },
    { id: 'cua_tram_xa', label: 'Cửa trạm xá (đóng)', at: { x: 66, y: 13 }, kind: 'clinic_door' },
  ],

  // 5:30 điểm danh: hàng ở sân trong, hàng 11 (Tí–Út cách 6 ô → online nghe nhau ≥ −12 dB ngay từ đầu).
  actorSpawns: {
    ti_sao: { x: 24, y: 11 },
    hai_lo: { x: 26, y: 11 },
    thay_khai: { x: 28, y: 11 },
    ut_ren: { x: 30, y: 11 },
  },

  // Đối thủ có mặt cả ngày 28 (Cảnh giác 0). Gác phòng thăm: M1_TIMED_GUARDS. Tăng cường: M1_REINFORCEMENTS.
  // Đêm 30 rút gọn thay toàn bộ danh sách này bằng M1_NIGHT30.enemies.
  enemySpawns: [
    { uid: 'g_k1_san', kind: 'guard_patrol', area: 'K1', at: { x: 21, y: 7 }, angleDeg: 0, patrolId: 'R_K1_san' },
    { uid: 'g_k1_hl', kind: 'guard_post', area: 'K1', at: { x: 9, y: 15 }, angleDeg: 0, patrolId: 'POST_K1_hl', postAngles: [0, 270, 180, 270] },
    { uid: 'g_k2_kho', kind: 'guard_post', area: 'K2', at: { x: 47, y: 7 }, angleDeg: 0, patrolId: 'POST_K2_kho', postAngles: [0, 90] },
    { uid: 'g_k2_banren', kind: 'guard_post', area: 'K2', at: { x: 45, y: 11 }, angleDeg: 270, patrolId: 'POST_K2_banren', postAngles: [270, 0] },
    { uid: 'g_k2_tuan', kind: 'guard_patrol', area: 'K2', at: { x: 42, y: 12 }, angleDeg: 0, patrolId: 'R_K2_tuan' },
    { uid: 'g_k3_vp', kind: 'guard_post', area: 'K3', at: { x: 65, y: 14 }, angleDeg: 180, patrolId: 'POST_K3_vp', postAngles: [180, 270] },
    { uid: 'suspect_tu_keo', kind: 'suspect', suspectId: 'tu_keo', area: 'K1', at: { x: 24, y: 20 }, angleDeg: 0, patrolId: 'R_SUSPECT_M1' },
  ],

  patrolRoutes: {
    // --- Ngày 28, Cảnh giác 0 ---
    R_K1_san: [
      { x: 21, y: 7 },
      { x: 38, y: 7 },
      { x: 38, y: 23 },
      { x: 21, y: 23 },
    ],
    R_K2_tuan: [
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
    ],
    R_SUSPECT_M1: [
      { x: 24, y: 20 },
      { x: 52, y: 20 },
      { x: 52, y: 22 },
      { x: 44, y: 22 },
      { x: 44, y: 20 },
    ],
    POST_K1_hl: [{ x: 9, y: 15 }],
    POST_K2_kho: [{ x: 47, y: 7 }],
    POST_K2_banren: [{ x: 45, y: 11 }],
    POST_K3_vp: [{ x: 65, y: 14 }],
    POST_K1_tham: [{ x: 34, y: 26 }],

    // --- Tăng cường Cảnh giác 1 (T1) / 2 (T2), GDD 5.3 ---
    R_T1_xuong: [
      { x: 42, y: 10 },
      { x: 53, y: 10 },
      { x: 53, y: 13 },
      { x: 42, y: 13 },
    ],
    R_T2_k3: [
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
    ],
    R_T1_nhaan: [
      { x: 42, y: 17 },
      { x: 53, y: 17 },
      { x: 53, y: 23 },
      { x: 42, y: 23 },
    ],
    R_T2_san: [
      { x: 24, y: 8 },
      { x: 35, y: 8 },
      { x: 35, y: 18 },
      { x: 24, y: 18 },
    ],
    R_T1_san: [
      { x: 22, y: 12 },
      { x: 37, y: 12 },
      { x: 37, y: 22 },
      { x: 22, y: 22 },
    ],
    R_T2_hlbuong: [
      { x: 2, y: 14 },
      { x: 18, y: 14 },
    ],
    R_T1_hlbuong: [
      { x: 18, y: 15 },
      { x: 2, y: 15 },
    ],
    R_T2_sansau: [
      { x: 3, y: 2 },
      { x: 37, y: 2 },
      { x: 37, y: 3 },
      { x: 3, y: 3 },
    ],

    // --- Đêm 30 rút gọn (chỉ K1) ---
    // g_m1_san: 94 ô / 2,5 ô/s = 37,6 s mỗi vòng. Điểm gần cửa sổ (15,9) nhất = (21,9), 6 ô, không tường đá giữa
    // (sau khi đổi 3 cột rào thấp sang '_').
    R_dem30_m1_san: [
      { x: 21, y: 9 },
      { x: 39, y: 9 },
      { x: 39, y: 24 },
      { x: 21, y: 24 },
      { x: 21, y: 20 },
      { x: 35, y: 20 },
      { x: 35, y: 13 },
      { x: 21, y: 13 },
    ],
    // g_m1_t1: cùng vòng, ngược chiều, bắt đầu ở điểm giữa vòng (47 ô sau (21,9)) = (25,24).
    R_T1_dem30: [
      { x: 25, y: 24 },
      { x: 39, y: 24 },
      { x: 39, y: 9 },
      { x: 21, y: 9 },
      { x: 21, y: 13 },
      { x: 35, y: 13 },
      { x: 35, y: 20 },
      { x: 21, y: 20 },
      { x: 21, y: 24 },
    ],
    POST_M1_hl_dem: [{ x: 9, y: 15 }],
    POST_M1_hl_sat_cua: [{ x: 9, y: 14 }],

    // --- Cảnh truyện ---
    R_CAIHUA_H3: [
      { x: 23, y: 18 },
      { x: 37, y: 18 },
    ],
  },

  crates: {
    crate_xuong_1: { x: 49, y: 9 },
  },
};

/* ========================================================================================== */
/* Dữ liệu bổ sung cho gameplay (LevelDef chưa có trường). Gameplay-programmer đọc ở T-004…T-007. */
/* ========================================================================================== */

/** Đã áp dụng sang ký tự '_' trực tiếp trong GRID (trước đây là M1_PENDING_LOW_FENCE). */
export const M1_PENDING_LOW_FENCE: TilePoint[] = [];

/** Gác đứng: điểm canh (khóe mắt 2 ô, GDD 5.8.3 ý 5) + chu kỳ hướng nhìn (mỗi hướng giữ dwellMs). */
export interface M1PostDef {
  guardPoint: TilePoint;
  guardPointLabel: string;
  /** Góc độ: 0 = đông, 90 = nam, 180 = tây, 270 = bắc. Lặp vòng. */
  facings: number[];
  dwellMs: number;
}

export const M1_GUARD_POSTS: Record<string, M1PostDef> = {
  g_k1_hl: { guardPoint: { x: 9, y: 13 }, guardPointLabel: 'Cửa sắt buồng nam', facings: [0, 270, 180, 270], dwellMs: 4000 },
  g_k2_kho: { guardPoint: { x: 50, y: 7 }, guardPointLabel: 'Ô thoáng kho xưởng', facings: [0, 90], dwellMs: 4000 },
  g_k2_banren: { guardPoint: { x: 45, y: 9 }, guardPointLabel: 'Bàn rèn', facings: [270, 0], dwellMs: 4000 },
  // Chỉ 2 hướng: tây (nhánh vào) ↔ bắc (nhánh ô thoáng). Không có lúc nào cả hai nhánh cùng trống.
  g_k3_vp: { guardPoint: { x: 63, y: 9 }, guardPointLabel: 'Ô thoáng văn phòng', facings: [180, 270], dwellMs: 4000 },
  g_k1_tham: { guardPoint: { x: 29, y: 28 }, guardPointLabel: 'Song phòng thăm', facings: [180, 90], dwellMs: 4000 },
  g_m1_hl: { guardPoint: { x: 9, y: 13 }, guardPointLabel: 'Cửa sắt buồng nam', facings: [0, 270, 180, 270], dwellMs: 4000 },
};

/** Đối thủ chỉ có mặt trong một khung giờ truyện (phút từ 0:00). */
export const M1_TIMED_GUARDS: { spawn: EnemySpawnDef; fromMinutes: number; toMinutes: number }[] = [
  {
    spawn: { uid: 'g_k1_tham', kind: 'guard_post', area: 'K1', at: { x: 34, y: 26 }, angleDeg: 180, patrolId: 'POST_K1_tham' },
    fromMinutes: 9 * 60,
    toMinutes: 10 * 60,
  },
];

/** Lính tăng cường theo Cảnh giác (GDD 5.3). Vào từ `entry` 5 s sau khi Cảnh giác tăng; đổi lộ trình đầu mỗi giai đoạn. */
export const M1_REINFORCEMENTS: { tier: 'T1' | 'T2'; phases: PhaseId[]; routeId: string; entry: TilePoint }[] = [
  { tier: 'T1', phases: ['work_morning', 'work_afternoon'], routeId: 'R_T1_xuong', entry: { x: 41, y: 10 } },
  { tier: 'T2', phases: ['work_morning', 'work_afternoon'], routeId: 'R_T2_k3', entry: { x: 56, y: 13 } },
  { tier: 'T1', phases: ['meal'], routeId: 'R_T1_nhaan', entry: { x: 41, y: 20 } },
  { tier: 'T2', phases: ['meal'], routeId: 'R_T2_san', entry: { x: 29, y: 24 } },
  { tier: 'T1', phases: ['bath'], routeId: 'R_T1_san', entry: { x: 29, y: 24 } },
  { tier: 'T2', phases: ['bath'], routeId: 'R_T2_hlbuong', entry: { x: 19, y: 14 } },
  { tier: 'T1', phases: ['evening'], routeId: 'R_T1_hlbuong', entry: { x: 19, y: 15 } },
  { tier: 'T2', phases: ['evening'], routeId: 'R_T2_sansau', entry: { x: 30, y: 4 } },
];

/** Khung giờ truyện mà vùng che bật (ngoài activePhases). Lò rèn còn bật khi Út đang rèn (mọi giờ lao động). */
export const M1_MASK_CLOCK_WINDOWS: Record<string, { fromMinutes: number; toMinutes: number }[]> = {
  mask_forge: [{ fromMinutes: 12 * 60, toMinutes: 14 * 60 }],
  mask_dining: [{ fromMinutes: 11 * 60, toMinutes: 12 * 60 }],
};

/** Ô đổi trạng thái theo giờ (ghi vào GameState.tileOverrides). */
export const M1_TILE_SCHEDULE: { at: TilePoint; tile: string; fromMinutes: number; toMinutes: number; note: string }[] = [
  { at: { x: 29, y: 25 }, tile: 'D', fromMinutes: 9 * 60, toMinutes: 10 * 60, note: 'Cửa phòng thăm mở trong buổi thăm' },
  { at: { x: 9, y: 13 }, tile: 'i', fromMinutes: 18 * 60 + 30, toMinutes: 24 * 60, note: 'Khóa buồng nam (mở lại cho H3 19:00)' },
  { at: { x: 9, y: 16 }, tile: 'i', fromMinutes: 18 * 60 + 30, toMinutes: 24 * 60, note: 'Khóa buồng nữ (mở lại cho H3 19:00)' },
];

/** Chỗ trao đồ qua song / cửa sắt (GDD 4.2): hai ô đứng hai bên. */
export const M1_BAR_HANDOFFS: { id: string; bars: TilePoint; sideA: TilePoint; sideB: TilePoint; note: string }[] = [
  { id: 'hand_cua_so_nam', bars: { x: 15, y: 9 }, sideA: { x: 14, y: 9 }, sideB: { x: 16, y: 9 }, note: 'Buồng nam ↔ mái thấp (đêm M1)' },
  { id: 'hand_cua_nam', bars: { x: 9, y: 13 }, sideA: { x: 9, y: 12 }, sideB: { x: 9, y: 14 }, note: 'Cửa sắt buồng nam khi khóa' },
  { id: 'hand_cua_nu', bars: { x: 9, y: 16 }, sideA: { x: 9, y: 15 }, sideB: { x: 9, y: 17 }, note: 'Cửa sắt buồng nữ khi khóa' },
  { id: 'hand_o_phat_com_1', bars: { x: 55, y: 18 }, sideA: { x: 54, y: 18 }, sideB: { x: 56, y: 18 }, note: 'Nhà ăn ↔ bếp' },
  { id: 'hand_o_phat_com_2', bars: { x: 55, y: 19 }, sideA: { x: 54, y: 19 }, sideB: { x: 56, y: 19 }, note: 'Nhà ăn ↔ bếp' },
  { id: 'hand_ham', bars: { x: 2, y: 9 }, sideA: { x: 2, y: 8 }, sideB: { x: 2, y: 10 }, note: 'Hầm A (Ông Cả) ↔ hầm B' },
  { id: 'hand_cong_song', bars: { x: 30, y: 5 }, sideA: { x: 30, y: 4 }, sideB: { x: 30, y: 6 }, note: 'Sân sau ↔ sân trong (cổng song)' },
];

/** Điểm có nghĩa chưa có `InteractableKind` phù hợp (gameplay thêm kind khi làm tính năng). */
export const M1_POINTS: { id: string; label: string; at: TilePoint; use: string; milestone: 'M1' | 'M2' }[] = [
  { id: 'fake_chum_nuoc', label: 'Chum nước (chỗ giấu giả)', at: { x: 53, y: 23 }, use: 'Bẫy tin giả — Tư Kéo', milestone: 'M2' },
  { id: 'fake_bao_trau', label: 'Bao trấu (chỗ giấu giả)', at: { x: 65, y: 18 }, use: 'Bẫy tin giả — Ông Đồ Lương', milestone: 'M2' },
  { id: 'fake_xa_nha', label: 'Xà nhà xưởng (chỗ giấu giả)', at: { x: 46, y: 12 }, use: 'Bẫy tin giả — Năm Cười', milestone: 'M2' },
  { id: 'bang_tin', label: 'Bảng tin (yết thị có dấu)', at: { x: 24, y: 6 }, use: 'seen_stamp (P10)', milestone: 'M2' },
  { id: 'bat_manh_moi', label: 'Bát cơm có mảnh giấy', at: { x: 46, y: 18 }, use: 'Manh mối 1, giờ cơm 11:00', milestone: 'M1' },
  { id: 'ban_goc_nha_an', label: 'Bàn góc nhà ăn', at: { x: 42, y: 23 }, use: 'H1 (ngày 27)', milestone: 'M2' },
  { id: 'day_phoi', label: 'Dây phơi', at: { x: 36, y: 22 }, use: 'clothesline (P6)', milestone: 'M2' },
  { id: 'ban_viet_nam', label: 'Bàn viết buồng nam', at: { x: 12, y: 7 }, use: 'Khải viết (M2)', milestone: 'M2' },
  { id: 'ca_khac_w1', label: 'Hình cá khắc (W1, đã giải)', at: { x: 11, y: 12 }, use: 'Trang trí, ledger_1 đã lấy', milestone: 'M1' },
  { id: 'thang_xuong', label: 'Thang lên mái xưởng (khóa)', at: { x: 41, y: 6 }, use: 'Đêm 30 bản đầy đủ (K4)', milestone: 'M2' },
  { id: 'cua_tram_xa', label: 'Cửa trạm xá (đóng)', at: { x: 66, y: 13 }, use: 'Trạm xá ngoài M1', milestone: 'M2' },
  { id: 'diem_dau_hieu_2', label: 'Chỗ lính dừng chân tường biển', at: { x: 30, y: 1 }, use: 'Dấu hiệu 2, nhìn/ping từ sân qua cổng song', milestone: 'M2' },
  { id: 'nong_nuoc_la_goi_y', label: 'Chỗ đặt nồi nước lá (P3)', at: { x: 64, y: 12 }, use: 'Hơi nước che cả hai hướng nhìn của g_k3_vp', milestone: 'M1' },
  { id: 'bi_mat_san_sau', label: 'Bó sắt vụn giấu dưới rêu', at: { x: 2, y: 1 }, use: 'Bí mật: +1 scrap_iron dự phòng (chỉ Tí tới được qua ô thoáng buồng nam)', milestone: 'M1' },
];

/** Hàng 13 người H3 (19:00) — ô liên tiếp ở sân, Cai Hứa đi R_CAIHUA_H3 ngay phía nam hàng. */
export const M1_H3_LINE: TilePoint[] = Array.from({ length: 13 }, (_, i) => ({ x: 24 + i, y: 17 }));

/** Hàng điểm danh (5:30, 17:00): 17 ô ở hàng 11; nhân vật chính đứng ở actorSpawns. */
export const M1_ROLLCALL_LINE: TilePoint[] = Array.from({ length: 17 }, (_, i) => ({ x: 22 + i, y: 11 }));

/** Đêm 30 rút gọn (GDD v1.3 §13): chỉ K1. */
export const M1_NIGHT30: {
  bounds: TileRect;
  actorSpawns: Record<ActorId, TilePoint>;
  enemies: EnemySpawnDef[];
  enemiesIfCanhGiac1: EnemySpawnDef[];
  /** H3 = a: 35 s đầu g_m1_hl đứng sát cửa (0 ô); người nhận tội ở hầm B tới giây 35. */
  h3a: { guardUid: string; patrolIdFirst35s: string; cellarSpawn: TilePoint };
  tileOverrides: Record<string, string>;
  /** Ô song nhấc ra xong → đổi thành '.' (qua cửa sổ 1000 ms). */
  windowTile: TilePoint;
} = {
  bounds: { x: 0, y: 0, w: 41, h: 31 },
  actorSpawns: {
    ut_ren: { x: 16, y: 9 }, // trên mái thấp, ngay ngoài song
    hai_lo: { x: 14, y: 8 },
    ti_sao: { x: 14, y: 10 },
    thay_khai: { x: 11, y: 8 }, // AI, Chờ
  },
  enemies: [
    { uid: 'g_m1_san', kind: 'guard_patrol', area: 'K1', at: { x: 21, y: 9 }, angleDeg: 0, patrolId: 'R_dem30_m1_san' },
    { uid: 'g_m1_hl', kind: 'guard_post', area: 'K1', at: { x: 9, y: 15 }, angleDeg: 270, patrolId: 'POST_M1_hl_dem' },
  ],
  // Có mặt từ giây 0, tốc +10%.
  enemiesIfCanhGiac1: [
    { uid: 'g_m1_t1', kind: 'guard_patrol', area: 'K1', at: { x: 25, y: 24 }, angleDeg: 0, patrolId: 'R_T1_dem30' },
  ],
  h3a: { guardUid: 'g_m1_hl', patrolIdFirst35s: 'POST_M1_hl_sat_cua', cellarSpawn: { x: 2, y: 11 } },
  tileOverrides: {
    '9,13': 'i', // buồng nam khóa
    '9,16': 'i', // buồng nữ khóa
    '40,10': 'd', // sân ↔ xưởng đóng (K2 không tải)
    '40,20': 'd', // sân ↔ nhà ăn đóng
  },
  windowTile: { x: 15, y: 9 },
};
