import type { EnemySpawnDef, LevelDef, TilePoint, TileRect } from '../sim/level';
import type { PhaseId, SuspectId } from '../sim/types';
import type { M1PostDef } from './levelsM1';
import { W4_STORY } from './puzzles';
import type { FEATURE_FLAGS } from './schedule';

/**
 * Bản đồ Đầy đủ M2 (`levelId = 'full'`): K1 + K2 + K3 (kèm Trạm xá) + K4 (Mái xưởng, Tường biển, Cổng phụ, Đèn pha, Bãi lạch).
 * K1–K3 = `levelsM1.ts` dịch xuống đúng `dy = +8` hàng (T-033 sửa hàng 26–29 cho khớp: ô phát cơm (55,26–27),
 * cửa nhà ăn (40,28), cửa kho bếp (63,28)). Hàng `0..8` là Biển & K4 Bãi lạch; Trạm xá ở `x = 67..76, y = 14..22`.
 * Kích thước chuẩn: `80 × 39` ô (`1280 × 624 px`, `sim:test` M2-01 kiểm).
 * Thiết kế, sơ đồ ASCII, đường thoát từng nhân vật, phép tính khoảng cách & kiểm lộ trình lính: `docs/levels/k1-k4.md` (T-033).
 * Mode `m1` giữ nguyên `levelsM1.ts` để không làm gãy bất kỳ replay M1a–M1b nào.
 *
 * Ký tự mới (T-033, `tiles.ts`): `Y` gốc cây bãi lạch (đặc, chặn nhìn, không chặn tiếng) · `C` chòi gác cổng phụ (đi được, chặn nhìn).
 * Mốc tọa độ do code đọc cứng (đổi lưới phải giữ): cửa sổ (15,17) · cửa buồng nữ (9,24) · thang xưởng (45,13)/(45,14) ·
 * điểm móc (45,8) → đáp (45,6) · cổng phụ (30,8) · Bảy Thận (31,8) · vị trí đầu Đêm 30 + chỗ sinh lính trong `sim/night30Full.ts`.
 *
 * T-036a (2026-12-23): thêm dữ liệu cho luật ban ngày và đêm 28–29 — W1 (cá + 8 viên gạch), W4 (loài cây, cụt ngọn, miếu),
 * 3 chỗ giấu giả có tọa độ, hầm 2 ô, cặp ô xưởng ↔ nhà ăn, điểm dừng dấu hiệu 2, bàn góc nhà ăn, vùng che bếp đỏ lửa,
 * tăng cường đủ giai đoạn (+ R_T1_dem30), lịch ô có `days`, ô dành sẵn cho 2 cờ chờ chủ dự án, mốc Đường A.
 * Không đổi lưới. Kiểm bằng docs/qa/evidence/T-036a/mapcheck-t036a.ts; thiết kế ở docs/levels/k1-k4.md §11.
 */
export const FULL_DY = 8;

/** Đêm 28–29 chạy đồng hồ 21:00 → 4:30 = phút 1260 → 1710 (không quay về 0) — khóa buồng, gác trạm xá phải phủ hết đêm. */
const NIGHT_LOCK_END_MINUTES = 29 * 60;

const GRID_FULL: string[] = [
  '                                                                                ', // 0  biển
  '                                                                                ', // 1  biển
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                                 ', // 2  bãi lạch K4 — lối tuần mép nước (y=2)
  '#,,,,,,Y,,,,,##,Y,,Y,,,,,,,,,,,,,,Y,,,,,,,,,,,#                                 ', // 3  cây W4 #3 thật (7,3) · miếu (13–14,3–4) · #1 (16,3) · #2 (19,3) · phi lao cao (34,3)
  '#,,Y,,,,,,,Y,##,,,,,,,,,,,,#,,,,,,,,,,,,,,,,,,#                                 ', // 4  bàng bến ghe (3,4) · dứa dại (11,4) · miếu · mô đá (27,4)
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                                 ', // 5  bãi lạch K4
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#                                 ', // 6  lối tuần chân tường (y=6) · chỗ đáp dây / phục kích (45,6)
  '#,,,,,,,,,,,,,,,,,,,,,_,,,,,,,,#,,,,,,,,,,,,,,#                                 ', // 7  bệ đèn pha (22,7) · trụ cổng (31,7)
  '##############################iC###############                                 ', // 8  tường biển: cổng phụ (30,8) · chòi Bảy Thận (31,8) · (45,8) là TƯỜNG, chỉ qua bằng dây móc
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#,,,,,,,,#.....#                                 ', // 9  sân sau (lưng chòi 31,9) | mái xưởng K4
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#.....#                                 ', // 10 sân sau | mái xưởng K4
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,#.....#,,,,,,,,,,,,,,,,,,,,,,,,,,,,#    ', // 11 sân sau | mái xưởng | hành lang đêm sau VP
  '#,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,V.....D,,,,,,,,,,,,,,,,,,,,,,,,,,,,#    ', // 12 khe đêm 40,12 | mái | nối sang vent trạm xá
  '###########################===i==############i#########################V#####   ', // 13 (9,13) gốc = tường: ô thoáng buồng nam mở bằng FULL_TILE_SCHEDULE (ngày 27–29), Đêm 30 bị bít · cổng song (30,13) · cửa thang mái (45,13) · ô thoáng trạm xá (71,13)
  '#...#..........#..._,,,,,,,,,,,,,,,,,,,,#.........#....#.......#..#..........#  ', // 14 hầm | buồng nam | mái thấp (16–18) + mép mái (19) | sân | xưởng | kho | VP | HL | trạm xá
  '#...#..........#..._,,,,,,,,,,,,,,,,,,,,#.........V....#.......#..#..........#  ', // 15
  '#...#..........#..._,,,,,,,,,,,,,,,,,,,,#.........#....#.......#..#..........#  ', // 16
  '##i##..........=..._,,,,,,,,,,,,,,,,,,,,#.........##i###.......V..#..........#  ', // 17 cửa sổ song buồng nam (15,17) → mái thấp
  '#...#..........#..._,,,,,,,,,,,,,,,,,,,,D..............#.......d..#..........#  ', // 18 cửa sân → xưởng (40,18)
  '#...#..........#..._,,,,,,,,,,,,,,,,,,,,#..............#.......#..#..........#  ', // 19
  '#...#..........#....,,,,,,,,,,,,,,,,,,,,#..............#########..#..........#  ', // 20 chỗ tụt mái thấp → sân trong (19,20)
  '##i######I##########,,,,,,,,,,,,,,,,,,,,#..............D..........i..........#  ', // 21 cửa trạm xá 66,21
  '#..................D,,,,,,,,,,,,,,,,,,,,#..............#..........#..........#  ', // 22 hành lang buồng / VP / trạm xá
  '#..................D,,,,,,,,,,,,,,,,,,,,####DDDD##########D###################  ', // 23
  '#########I##########,,,,,,,,,,,,,,,,,,,,#..............#.....#....#             ', // 24
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#.....#....#             ', // 25
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............=.....#....#             ', // 26 ô phát cơm (55,26)
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............=.....#....#             ', // 27 ô phát cơm (55,27)
  '#####..........#####,,,,,,,,,,,,,,,,,,,,D..............#.....##D###             ', // 28 cửa sân → nhà ăn (40,28) · cửa kho bếp (63,28)
  '#####..........#####,,,,,,,,,,,,,,,,,,,,#..............#..........#             ', // 29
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
    // T-033: gồm cả cột cửa sổ x=15 (ô cửa sổ sau khi nhấc song không còn là "ngoài mọi khu" = hợp lệ).
    { id: 'mai_thap', name: 'Mái thấp', area: 'K1', rect: { x: 15, y: 14, w: 5, h: 7 }, alwaysForbidden: true },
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
    // T-033: ô cổng phụ (khi mở) + chòi Bảy Thận — trước đây ngoài mọi khu (= hợp lệ cả Đêm 30).
    { id: 'cong_phu_k4', name: 'Cổng phụ K4', area: 'K4', rect: { x: 30, y: 8, w: 2, h: 1 }, alwaysForbidden: true },
    // T-033: h = 5 để gồm ô cửa thang (45,13) khi đã mở.
    { id: 'mai_xuong', name: 'Mái xưởng K4', area: 'K4', rect: { x: 41, y: 9, w: 5, h: 5 }, alwaysForbidden: true },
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
    // T-036a #8 (GDD 5.8.5): bếp đỏ lửa −1, bán kính 4 ô, tâm = bếp nấu (59,30). Khung giờ ở FULL_MASK_CLOCK_WINDOWS.
    // Tâm đặt giữa gian bếp rộng để đĩa 4 ô không lọt qua tường x=55 sang nhà ăn (ô nhà ăn gần nhất (54,30) cách 5 ô).
    // Phần "khi Hai Lò nấu" do T-051 nối (cùng vùng này).
    { id: 'mask_kitchen', label: 'Bếp đỏ lửa', at: { x: 59, y: 30 }, radiusTiles: 4, reduction: 1, activePhases: ['work_morning', 'meal', 'work_afternoon'] },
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
    // T-036a #14: vè khắc trên tường nam buồng nam (12,21); hình cá (14,21) và 8 viên gạch ở FULL_W1. Đứng (12,20) để đọc.
    { id: 'ca_khac_w1', label: 'Vè khắc trên tường, cạnh hình con cá (W1)', at: { x: 12, y: 21 }, kind: 'lore' },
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
    // T-036a #8: dời (57,30) → (59,30) cho trùng tâm vùng che bếp đỏ lửa (mask_kitchen).
    { id: 'kitchen_stove', label: 'Bếp nấu', at: { x: 59, y: 30 }, kind: 'kitchen' },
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
    // T-036a #6: điểm dừng dấu hiệu 2 = góc sân sau dưới mái xưởng (39,9) — ngay dưới chỗ đường mái xuống dây.
    // Nhìn/ping được từ sân trong qua song cổng (27..32,13). Lộ trình + lính ở FULL_SIGN2_GUARD.
    { id: 'diem_dau_hieu_2', label: 'Chỗ lính dừng chân tường biển', at: { x: 39, y: 9 }, kind: 'hint_spot' },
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

  // Mọi lộ trình: điểm nằm trên ô đi được, mỗi đoạn thẳng (kể cả đoạn khép vòng) không chạm ô đặc với hitbox 10×6 —
  // kiểm bằng docs/qa/evidence/T-033/pathcheck.ts; bảng chiều dài/thời gian vòng ở docs/levels/k1-k4.md §7.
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
    // Tư Kéo: sân trong → cửa nhà ăn (40,28) → nhà ăn. Lỗi L4 cũ do lưới lệch 1 hàng ở cửa nhà ăn — đã sửa lưới (T-033).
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
    // T-033 (L4): chỉ tuần hành lang VP (x 56..65, y 21..22) — cửa trạm xá (66,21) khóa ngoài giờ khám, không đi xuyên.
    R_K3_PATROL: [
      { x: 56, y: 21 },
      { x: 65, y: 21 },
      { x: 65, y: 22 },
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
    // T-036a #9 (GDD 5.3 dòng "Đêm 30"): T1 vòng TRONG sân trong, ngược chiều g_dem30_san (vòng ngoài 21..39 × 17..32).
    // Cạnh bắc hàng 19 cắt ngang lối chỗ tụt (19,20) → cửa xưởng (40,18). 38 ô = 15,2 s (40 px/s). Vào từ (29,32) cạnh cổng phòng thăm.
    R_T1_dem30: [
      { x: 35, y: 19 },
      { x: 24, y: 19 },
      { x: 24, y: 27 },
      { x: 35, y: 27 },
    ],
    // T-036a #6: lính sân sau ngày 29 từ 12:00 khi `bep_khai` (FULL_SIGN2_GUARD). Chỉ tuần nửa đông sân sau (x 18..39):
    // đi ngang song cổng (27..32,13) 2 lần mỗi vòng, dừng chân tường biển (39,9) nhìn Bắc. Nửa tây (bó sắt vụn (2,9)) để trống.
    // 46 ô = 18,4 s mỗi vòng (chưa tính thời gian dừng do T-043 cài; đề xuất 8 s → ≈ 30 % thời gian đứng ở điểm dừng).
    R_DH2_sansau: [
      { x: 18, y: 10 },
      { x: 39, y: 10 },
      { x: 39, y: 9 },
      { x: 39, y: 11 },
      { x: 18, y: 11 },
    ],

    // Đêm 30 đầy đủ (K1–K4). Chỗ sinh lính đọc cứng ở sim/night30Full.ts; đoạn sinh → điểm 0 cũng đã kiểm.
    // g_dem30_san (+ g_dem30_t1 nếu Cảnh giác 1): sân trong, 66 ô / 2,5 ô/s = 26,4 s mỗi vòng.
    R_dem30_k1_san: [
      { x: 21, y: 17 },
      { x: 39, y: 17 },
      { x: 39, y: 32 },
      { x: 21, y: 32 },
    ],
    // T-033 (L4): g_dem30_k2 sinh (42,17) — vòng trong xưởng, đi ngang chân thang (45,14) ở hàng 15; 34 ô = 13,6 s.
    // Né cột x=48..49 hàng 14..17 (thùng P1 có thể đã bị đẩy tới đó).
    R_dem30_k2_ngoai: [
      { x: 42, y: 15 },
      { x: 47, y: 15 },
      { x: 47, y: 18 },
      { x: 53, y: 18 },
      { x: 53, y: 21 },
      { x: 42, y: 21 },
    ],
    // g_dem30_tuong sinh (18,10): dọc sân sau chân tường biển, 70 ô = 28 s.
    R_dem30_k4_tuongbien: [
      { x: 4, y: 10 },
      { x: 38, y: 10 },
      { x: 38, y: 11 },
      { x: 4, y: 11 },
    ],
    // T-033 (L4): bãi lạch — lối mép nước (y=2) + lối chân tường (y=6), cây/miếu nằm ở dải y=3..4 giữa hai lối.
    // Dùng chung cho g_dem30_bailach (sinh 10,3), g_dem30_t2_bai (25,4, báo động), lính kẻ chỉ điểm báo (35,5):
    // cả ba đoạn sinh → (10,6) đều không chạm vật cản. 92 ô = 36,8 s mỗi vòng.
    R_dem30_k4_bailach: [
      { x: 10, y: 6 },
      { x: 2, y: 6 },
      { x: 2, y: 2 },
      { x: 44, y: 2 },
      { x: 44, y: 6 },
    ],
    // T-033 (L4): Cai Hứa từ 23:00, sinh (22,16): sân trong → cửa xưởng (40,18) → vòng quanh chân thang → ra sân → về.
    // 88 ô / 45 px/s ≈ 31 s mỗi vòng (GDD ghi 90 s: không đủ chỗ trong 80×39 — xem docs/levels/k1-k4.md §7).
    // Tường biển chỉ tới được qua cửa khóa nên Cai Hứa không tuần ở đó; phục kích KT5 do code đặt hắn ở (45,6) lúc 0:00.
    R_dem30_caihua: [
      { x: 22, y: 16 },
      { x: 38, y: 16 },
      { x: 38, y: 18 },
      { x: 44, y: 18 },
      { x: 44, y: 15 },
      { x: 46, y: 15 },
      { x: 46, y: 21 },
      { x: 41, y: 21 },
      { x: 41, y: 18 },
      { x: 38, y: 18 },
      { x: 38, y: 30 },
      { x: 22, y: 30 },
    ],
    // T-033 (L4): (31,8) giờ là ô chòi gác 'C' (đi được, chặn nhìn) thay vì nằm trong tường.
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
    // T-036a: gác trạm xá phải có mặt suốt đêm 28–29 (đường A, GDD 5.5 P7). Trước đây hết lúc 24:00 → biến mất ~24 s sau
    // khi vào đêm (đồng hồ đêm chạy 21:00 → 28:30, không quay về 0) — cùng loại lỗi khóa buồng T-033 đã sửa.
    spawn: { uid: 'g_k3_tramxa', kind: 'guard_post', area: 'K3', at: { x: 74, y: 21 }, angleDeg: 180, patrolId: 'POST_K3_tramxa' },
    days: [28, 29],
    fromMinutes: 5 * 60 + 30,
    toMinutes: NIGHT_LOCK_END_MINUTES,
  },
  {
    spawn: { uid: 'g_k3_patrol', kind: 'guard_patrol', area: 'K3', at: { x: 56, y: 21 }, angleDeg: 0, patrolId: 'R_K3_PATROL' },
    days: [29],
    fromMinutes: 5 * 60 + 30,
    toMinutes: 21 * 60,
  },
];

/**
 * Lính tăng cường (GDD 5.3 bảng "Lộ trình tăng cường"). T-036a #9: đủ mọi dòng của bảng —
 * lao động sáng/chiều · giờ cơm · tắm giặt · tối **và đêm 28–29** (cùng lộ trình) · đêm 30 (chỉ T1; T2 chỉ khi báo động).
 * `entry` = ô ngay trong cửa khu gần nhất (kề một ô cửa D/d/I/i, kiểm ở mapcheck-t036a.ts).
 * Đổi lộ trình ở đầu mỗi giai đoạn của bản full là việc code của T-038 #11. Dòng `night30` chỉ là dữ liệu: đêm 30 không chạy
 * lịch này (sim/night30Full.ts tự sinh g_dem30_t1) — T-047 chuyển g_dem30_t1 sang R_T1_dem30 nếu muốn.
 */
export const FULL_REINFORCEMENTS: { tier: 'T1' | 'T2'; phases: PhaseId[]; routeId: string; entry: TilePoint }[] = [
  { tier: 'T1', phases: ['work_morning', 'work_afternoon'], routeId: 'R_T1_xuong', entry: { x: 41, y: 18 } },
  { tier: 'T2', phases: ['work_morning', 'work_afternoon'], routeId: 'R_T2_k3', entry: { x: 56, y: 21 } },
  { tier: 'T1', phases: ['meal'], routeId: 'R_T1_nhaan', entry: { x: 41, y: 28 } },
  { tier: 'T2', phases: ['meal'], routeId: 'R_T2_san', entry: { x: 29, y: 32 } },
  { tier: 'T1', phases: ['bath'], routeId: 'R_T1_san', entry: { x: 29, y: 32 } },
  { tier: 'T2', phases: ['bath'], routeId: 'R_T2_hlbuong', entry: { x: 19, y: 22 } },
  { tier: 'T1', phases: ['evening', 'night'], routeId: 'R_T1_hlbuong', entry: { x: 19, y: 23 } },
  { tier: 'T2', phases: ['evening', 'night'], routeId: 'R_T2_sansau', entry: { x: 30, y: 12 } },
  { tier: 'T1', phases: ['night30'], routeId: 'R_T1_dem30', entry: { x: 29, y: 32 } },
];

export const FULL_MASK_CLOCK_WINDOWS: Record<string, { fromMinutes: number; toMinutes: number }[]> = {
  mask_forge: [{ fromMinutes: 12 * 60, toMinutes: 14 * 60 }],
  mask_dining: [{ fromMinutes: 11 * 60, toMinutes: 12 * 60 }],
  // T-036a #8 (GDD 5.8.5): bếp đỏ lửa 10:00–11:30 và 15:30–17:00, mọi ngày 27–29.
  mask_kitchen: [
    { fromMinutes: 10 * 60, toMinutes: 11 * 60 + 30 },
    { fromMinutes: 15 * 60 + 30, toMinutes: 17 * 60 },
  ],
};

/**
 * Ô đổi trạng thái theo giờ truyện. T-036a #11: mỗi dòng có `days` (ngày 27–29 áp dụng).
 * Code hiện còn xét ngày cứng cho cửa phòng thăm (`interact.ts` syncScheduledWorld) — T-038 thay bằng đọc `days`.
 */
export const FULL_TILE_SCHEDULE: { at: TilePoint; tile: string; fromMinutes: number; toMinutes: number; days: number[]; note: string }[] = [
  { at: { x: 29, y: 33 }, tile: 'D', fromMinutes: 9 * 60, toMinutes: 10 * 60, days: [28], note: 'Cửa phòng thăm mở 9:00–10:00, CHỈ ngày 28 (buổi thăm)' },
  // T-033: trước đây hết hạn lúc 24:00 → đêm 28–29 cửa buồng tự mở sau ~24 s thực (đồng hồ đêm chạy tới 28:30).
  { at: { x: 9, y: 21 }, tile: 'i', fromMinutes: 18 * 60 + 30, toMinutes: NIGHT_LOCK_END_MINUTES, days: [27, 28, 29], note: 'Khóa buồng nam tối + đêm 28–29' },
  { at: { x: 9, y: 24 }, tile: 'i', fromMinutes: 18 * 60 + 30, toMinutes: NIGHT_LOCK_END_MINUTES, days: [27, 28, 29], note: 'Khóa buồng nữ tối + đêm 28–29' },
  { at: { x: 66, y: 21 }, tile: 'I', fromMinutes: 14 * 60, toMinutes: 15 * 60, days: [28, 29], note: 'Cửa trạm xá mở giờ khám (ngày 28–29)' },
  // T-033: lưới gốc (9,13) là tường; lịch mở ô thoáng ở MỌI giờ ngày 27–29 và đêm 28–29 (Đường A).
  // Lịch không chạy trong Đêm 30 và Đêm 30 thay toàn bộ tileOverrides → ô thoáng bị bít (Tí "trong song" như GDD §6.3).
  { at: { x: 9, y: 13 }, tile: 'V', fromMinutes: 0, toMinutes: 48 * 60, days: [27, 28, 29], note: 'Ô thoáng buồng nam (Đường A) — Đêm 30 bị bít' },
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

/**
 * T-033: tháp đèn đặt trên bệ '_' (22,7) nhô ra bãi — ô không chặn nhìn. Bản cũ đặt ở (34,8) là ô tường '#':
 * `hasLineOfSight` bị chặn ngay ô đầu nên đèn pha KHÔNG BAO GIỜ thấy ai.
 * Quét 190°..350° (tây-tây bắc → bắc → đông-đông bắc), tầm 160 px = 10 ô (ENEMY_STATS.searchlight): phủ bãi x≈12..33,
 * gồm ô ngay trên lối ra cổng phụ (29–30,6) và cây #1, #2; cây #3 (7,3) ngoài tầm và khuất sau miếu.
 * 30°/s → 5,33 s mỗi lượt (Cảnh giác 2: 40°/s → 4 s).
 */
export const FULL_SEARCHLIGHTS = [
  {
    uid: 'searchlight_k4',
    at: { x: 22, y: 7 },
    minAngleDeg: 190,
    maxAngleDeg: 350,
    startAngleDeg: 270,
    sweepDir: 1 as const,
    speedDegPerSec: 30,
    speedCg2DegPerSec: 40,
    exposureTriggerMs: 300,
    alertCooldownMs: 10000,
  },
] as const;

/** Miếu nhỏ trên bãi lạch (W4): khối 2×2 ô '#'. Khoảng cách "từ miếu" đo từ TÂM khối (px 224, 64). */
export const FULL_W4_SHRINE: { label: string; rect: TileRect } = {
  label: 'Miếu nhỏ bãi lạch',
  rect: { x: 13, y: 3, w: 2, h: 2 },
};

export type W4TreeSpecies = 'phi_lao' | 'dua_dai' | 'bang';

/**
 * 6 điểm W4 (thứ tự = W4_STORY.spotLabels, story §10.6). Mỗi điểm là một ô cây 'Y' (đặc): người chơi đứng ô kề (≤ 28 px) để lục/lên thúng.
 * T-036a #2: mỗi điểm có loài cây + cờ cụt ngọn (pixel-artist vẽ theo 2 trường này, phân biệt được ở 16 px).
 * 4 phi lao (3 cụt ngọn + 1 cao), 1 dứa dại, 1 bàng. Đếm phi lao cụt ngọn từ tâm miếu: #1 (16,3) 2,55 ô · #2 (19,3) 5,52 ô,
 * cả hai trong tầm đèn pha · #3 (7,3) 6,52 ô, ngoài tầm đèn (≥ 219 px > 160 px ở mọi góc quét) = thúng thật.
 */
export const FULL_DOCK_SPOTS: Array<{
  index: number;
  label: string;
  at: TilePoint;
  isCoracle: boolean;
  species: W4TreeSpecies;
  cutTop: boolean;
}> = [
  { index: 0, label: W4_STORY.spotLabels[0], at: { x: 16, y: 3 }, isCoracle: false, species: 'phi_lao', cutTop: true },
  { index: 1, label: W4_STORY.spotLabels[1], at: { x: 19, y: 3 }, isCoracle: false, species: 'phi_lao', cutTop: true },
  { index: 2, label: W4_STORY.spotLabels[2], at: { x: 7, y: 3 }, isCoracle: true, species: 'phi_lao', cutTop: true },
  { index: 3, label: W4_STORY.spotLabels[3], at: { x: 34, y: 3 }, isCoracle: false, species: 'phi_lao', cutTop: false },
  { index: 4, label: W4_STORY.spotLabels[4], at: { x: 11, y: 4 }, isCoracle: false, species: 'dua_dai', cutTop: false },
  { index: 5, label: W4_STORY.spotLabels[5], at: { x: 3, y: 4 }, isCoracle: false, species: 'bang', cutTop: false },
];

/**
 * 3 chỗ giấu giả của bẫy tin giả (GDD 7.1, story §7.2.b). T-036a #3: có tọa độ.
 * - `at`: ô đạo cụ (pixel-artist vẽ chum / bao / bó đồ trên xà). Đều là ô SÀN đi được — đạo cụ là trang trí, không đổi lưới.
 * - `searchFrom`: ô lính đứng lục (hoạt cảnh T-041 #6). Mọi ô tới được từ sân trong lúc 19:00 ngày 28.
 * Không trùng chỗ giấu thật (stash_nam (6,15), stash_nu (7,31)).
 */
export const FULL_FAKE_HIDING_SPOTS: Record<
  SuspectId,
  { placeLabel: string; logText: string; at: TilePoint; searchFrom: TilePoint; zoneId: string }
> = {
  tu_keo: {
    placeLabel: 'Chum nước nhà ăn',
    logText: 'Lục chum nước! Chỗ giấu giả tại nhà ăn.',
    at: { x: 54, y: 24 }, // góc đông-bắc nhà ăn, cạnh ô phát cơm
    searchFrom: { x: 53, y: 24 },
    zoneId: 'nha_an',
  },
  do_luong: {
    placeLabel: 'Bao trấu kho bếp',
    logText: 'Lục bao trấu! Chỗ giấu giả tại kho bếp.',
    at: { x: 62, y: 24 }, // góc tây-bắc kho bếp, đối diện kệ sáp (64,25)
    searchFrom: { x: 62, y: 25 },
    zoneId: 'bep',
  },
  nam_cuoi: {
    placeLabel: 'Xà nhà xưởng',
    logText: 'Trèo lên xà coi! Chỗ giấu giả tại xưởng rèn.',
    at: { x: 51, y: 19 }, // ô sàn ngay dưới xà, phía đông xưởng (xa lò rèn)
    searchFrom: { x: 51, y: 20 },
    zoneId: 'xuong',
  },
};

/* ========================================================================================== */
/* T-036a — dữ liệu chỗ luật ban ngày / đêm 28–29 cần. Code đọc ở việc ghi bên cạnh từng mục.   */
/* ========================================================================================== */

export type W1BrickCourse = 'sat_nen' | 'hang_tren';

/**
 * W1 (GDD 7.1, story §10.1) — T-036a #14, code đọc ở T-040 #4.
 * Vè khắc ở tường nam buồng nam (12,21); hình cá (14,21) miệng quay TÂY. 8 viên gạch chọn được = 4 cột (13..10, 21) × 2 hàng.
 * Đáp án: theo miệng cá đếm 3 viên, hàng sát nền → (11,21) sát nền = index 2.
 * Bẫy sai (không phạt): đếm 2 hoặc 4 (index 1, 3), đúng cột nhưng hàng trên (index 6).
 * `panelStand`: ô đứng mở bảng chọn gạch; mọi viên ≤ 48 px tới ô này (như tầm của applyW1GuessBrick hiện tại).
 */
export const FULL_W1: {
  verseAt: TilePoint;
  fish: { at: TilePoint; mouthDx: -1 | 1 };
  panelStand: TilePoint;
  bricks: Array<{ index: number; at: TilePoint; course: W1BrickCourse }>;
  correctBrickIndex: number;
} = {
  verseAt: { x: 12, y: 21 },
  fish: { at: { x: 14, y: 21 }, mouthDx: -1 },
  panelStand: { x: 12, y: 20 },
  bricks: [
    { index: 0, at: { x: 13, y: 21 }, course: 'sat_nen' },
    { index: 1, at: { x: 12, y: 21 }, course: 'sat_nen' },
    { index: 2, at: { x: 11, y: 21 }, course: 'sat_nen' },
    { index: 3, at: { x: 10, y: 21 }, course: 'sat_nen' },
    { index: 4, at: { x: 13, y: 21 }, course: 'hang_tren' },
    { index: 5, at: { x: 12, y: 21 }, course: 'hang_tren' },
    { index: 6, at: { x: 11, y: 21 }, course: 'hang_tren' },
    { index: 7, at: { x: 10, y: 21 }, course: 'hang_tren' },
  ],
  correctBrickIndex: 2,
};

/**
 * Hầm biệt giam (GDD 5.3, 7.1) — T-036a #4. Hai ô hầm cạnh nhau, ngăn bởi cửa sắt (2,17) (trao qua song `hand_ham`).
 * Hầm A: Ông Cả từ chiều 27. Hầm B: người bị biệt giam (= safeSpotForLevel('full','ham') (2,19)).
 * Mỗi ô hầm chung đúng 1 bức tường đá (cột x=4, dày 1 ô) với góc gõ buồng nam (5,17).
 */
export const FULL_CELLAR: {
  cells: Array<{ id: 'ham_a' | 'ham_b'; label: string; rect: TileRect; use: 'ong_ca' | 'biet_giam' }>;
  divider: TilePoint;
  knockCornerNam: TilePoint;
  knockSpotHam: TilePoint;
  solitarySpawn: TilePoint;
  ongCaSpot: TilePoint;
} = {
  cells: [
    { id: 'ham_a', label: 'Hầm A (Ông Cả)', rect: { x: 1, y: 14, w: 3, h: 3 }, use: 'ong_ca' },
    { id: 'ham_b', label: 'Hầm B (biệt giam)', rect: { x: 1, y: 18, w: 3, h: 3 }, use: 'biet_giam' },
  ],
  divider: { x: 2, y: 17 },
  knockCornerNam: { x: 5, y: 17 },
  knockSpotHam: { x: 3, y: 19 },
  solitarySpawn: { x: 2, y: 19 },
  ongCaSpot: { x: 3, y: 15 },
};

/**
 * Xưởng ↔ nhà ăn qua cửa rộng (44..47,23) — T-036a #5 (GDD 7.1: ≤ 12 ô qua cửa, ván 2 người nghe được nhau).
 * Cặp mẫu: chỗ Út làm ở lò rèn (45,18) ↔ giữa nhà ăn (45,28): 10 ô, tia chỉ qua cửa gỗ mở (45,23).
 */
export const FULL_XUONG_NHA_AN: { doorTiles: TilePoint[]; xuongSpot: TilePoint; nhaAnSpot: TilePoint } = {
  doorTiles: [
    { x: 44, y: 23 },
    { x: 45, y: 23 },
    { x: 46, y: 23 },
    { x: 47, y: 23 },
  ],
  xuongSpot: { x: 45, y: 18 },
  nhaAnSpot: { x: 45, y: 28 },
};

/**
 * Bàn ăn (GDD 5.8.3 "Nhà ăn & nghi phạm") — T-036a #7. Bàn góc tây-bắc nhà ăn (chõng tre thấp, ngồi lên được — trang trí,
 * không đổi lưới). Mọi chỗ ngồi cách mọi đoạn lộ trình nghi phạm (R_SUSPECT_1..3, cả giờ cơm) > 2,5 ô → trần giọng V2 khi
 * nhà ăn che −1. Đây cũng là "bàn góc nhà ăn" của H1 (11:00 ngày 27; tâm vòng 3 ô do T-046 chọn, gợi ý `seats[0]`).
 */
export const FULL_DINING_TABLES: Array<{ id: string; label: string; seats: TilePoint[]; quietFromSuspects: boolean }> = [
  {
    id: 'ban_goc',
    label: 'Bàn góc nhà ăn',
    seats: [
      { x: 41, y: 24 },
      { x: 42, y: 24 },
      { x: 41, y: 25 },
    ],
    quietFromSuspects: true,
  },
];

/**
 * Dấu hiệu 2 (GDD 5.2.2 ngày 29 12:00, 7.1; T-043 #5) — T-036a #6. Lính sân sau xuất hiện ngày 29 từ 12:00 CHỈ khi `bep_khai`
 * (code T-043 xét cờ; vì vậy KHÔNG nằm trong FULL_TIMED_GUARDS). Điểm dừng (39,9): góc sân sau ngay dưới mái xưởng,
 * nhìn Bắc vào tường biển — đúng chỗ đường mái sẽ xuống dây. Từ sân trong (khu hợp lệ: Tí chiều 29, mọi người lúc tắm giặt)
 * thấy và ping được qua song cổng (27..32,13): ví dụ từ (30,14) cách 10,3 ô, tia qua 1 đoạn song, 0 tường đá.
 * `stop.dwellMs` là đề xuất cho T-043 (lộ trình hiện chưa có thời gian dừng).
 */
export const FULL_SIGN2_GUARD: {
  spawn: EnemySpawnDef;
  days: number[];
  fromMinutes: number;
  toMinutes: number;
  requiresFlag: 'bep_khai';
  stop: { at: TilePoint; faceDeg: number; dwellMs: number };
  pingFrom: TilePoint;
} = {
  spawn: { uid: 'g_dh2_sansau', kind: 'guard_patrol', area: 'K1', at: { x: 30, y: 12 }, angleDeg: 180, patrolId: 'R_DH2_sansau' },
  days: [29],
  fromMinutes: 12 * 60,
  toMinutes: 21 * 60,
  requiresFlag: 'bep_khai',
  stop: { at: { x: 39, y: 9 }, faceDeg: 270, dwellMs: 8000 },
  pingFrom: { x: 30, y: 14 },
};

/**
 * Ô dành sẵn cho 2 cờ chờ chủ dự án (spec M2 §1.3) — T-036a #13. Cờ TẮT: các ô giữ nguyên ký tự `tile` trong lưới.
 * - `lo_rao_cho`: lỗ rào phía chợ ở góc tây sân sau — hiện là tường. Bật cờ: đổi thành 'V' + vẽ vùng ngoài rào (≈ 60 s).
 * - `mai_noi_1..3`: dải mái nối (mép mái trên hành lang buồng, nối lối từ buồng nữ sang mái thấp ngoài cửa sổ buồng nam).
 *   `bam_leo_mai_noi`: điểm bám Út leo 1500 ms. Bật cờ: cần loại ô "chỉ Út leo qua" (chưa có trong tiles.ts).
 */
export const FULL_RESERVED_TILES: Array<{
  id: string;
  flag: keyof typeof FEATURE_FLAGS;
  at: TilePoint;
  tile: string;
  note: string;
}> = [
  { id: 'lo_rao_cho', flag: 'enableMarketFenceHole', at: { x: 0, y: 10 }, tile: '#', note: 'Lỗ rào phía chợ (Tí chui), góc tây sân sau' },
  { id: 'mai_noi_1', flag: 'enableNightPathB', at: { x: 16, y: 21 }, tile: '#', note: 'Mái nối buồng nữ ↔ buồng nam (ô 1)' },
  { id: 'mai_noi_2', flag: 'enableNightPathB', at: { x: 17, y: 21 }, tile: '#', note: 'Mái nối buồng nữ ↔ buồng nam (ô 2)' },
  { id: 'mai_noi_3', flag: 'enableNightPathB', at: { x: 18, y: 21 }, tile: '#', note: 'Mái nối buồng nữ ↔ buồng nam (ô 3)' },
  { id: 'bam_leo_mai_noi', flag: 'enableNightPathB', at: { x: 18, y: 22 }, tile: '.', note: 'Điểm bám Út leo lên mái nối (hành lang buồng)' },
];

/**
 * Đường A (GDD 5.5, spec M2 D15) — T-036a #16, dùng cho `sim:paths` (b) của T-035.
 * Tí trong buồng nam → chui `vent_nam` (9,13) → sân sau → chui khe (40,12) → mái xưởng → cửa (46,12) → lối đêm sau VP →
 * chui ô thoáng trạm xá (71,13) → gầm giường (ledger_2) + tủ thuốc (medicine) → về lại đúng đường đó.
 * Ngân sách khứ hồi 38 000 ms (cửa sổ 45 s giữa hai lần rọi buồng nam, dư ≥ 7 s). Đo: ≈ 30,7 s (docs/levels/k1-k4.md §11.9).
 */
export const FULL_NIGHT_PATH_A: {
  startInside: TilePoint;
  bedStart: TilePoint;
  crawlTiles: TilePoint[];
  pickupIds: string[];
  roundTripBudgetMs: number;
} = {
  startInside: { x: 9, y: 14 },
  bedStart: { x: 10, y: 17 },
  crawlTiles: [
    { x: 9, y: 13 },
    { x: 40, y: 12 },
    { x: 71, y: 13 },
  ],
  pickupIds: ['tram_xa_ledger2', 'tram_xa_meds'],
  roundTripBudgetMs: 38_000,
};
