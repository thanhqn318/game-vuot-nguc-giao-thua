import { ActorId, FeatureFlagKey, PhaseId } from '../sim/types';

export interface PhaseDefinition {
  id: PhaseId;
  label: string;
  startMinutes: number;
  endMinutes: number;
  durationRealSec: number;
  secPerHour: number;
  mustBeSilent: boolean;
  isSleepHours: boolean;
}

/**
 * Day 28 phase timeline (GDD v1.1 §5.2).
 * secPerHour varies by phase so total day ≈ 485 s.
 */
export const DAY_SCHEDULE: PhaseDefinition[] = [
  {
    id: 'rollcall_morning',
    label: 'Điểm danh sáng',
    startMinutes: 330, // 5:30
    endMinutes: 360, // 6:00
    durationRealSec: 4,
    secPerHour: 8,
    mustBeSilent: true,
    isSleepHours: false,
  },
  {
    id: 'work_morning',
    label: 'Lao động sáng',
    startMinutes: 360, // 6:00
    endMinutes: 660, // 11:00
    durationRealSec: 140,
    secPerHour: 28,
    mustBeSilent: false,
    isSleepHours: false,
  },
  {
    id: 'meal',
    label: 'Giờ cơm',
    startMinutes: 660, // 11:00
    endMinutes: 720, // 12:00
    durationRealSec: 45,
    secPerHour: 45,
    mustBeSilent: false,
    isSleepHours: false,
  },
  {
    id: 'work_afternoon',
    label: 'Lao động chiều',
    startMinutes: 720, // 12:00
    endMinutes: 1020, // 17:00
    durationRealSec: 140,
    secPerHour: 28,
    mustBeSilent: false,
    isSleepHours: false,
  },
  {
    id: 'rollcall_afternoon',
    label: 'Điểm danh & khám',
    startMinutes: 1020, // 17:00
    endMinutes: 1050, // 17:30
    durationRealSec: 6,
    secPerHour: 12,
    mustBeSilent: true,
    isSleepHours: false,
  },
  {
    id: 'bath',
    label: 'Tắm giặt ở sân',
    startMinutes: 1050, // 17:30
    endMinutes: 1110, // 18:30
    durationRealSec: 26,
    secPerHour: 26,
    mustBeSilent: false,
    isSleepHours: false,
  },
  {
    id: 'evening',
    label: 'Tối trong buồng',
    startMinutes: 1110, // 18:30
    endMinutes: 1260, // 21:00
    durationRealSec: 64,
    secPerHour: 25.6,
    mustBeSilent: false,
    isSleepHours: false,
  },
];

export type LaborZoneId =
  | 'san_trong'
  | 'xuong'
  | 'bep'
  | 'hanh_lang_vp'
  | 'nha_an'
  | 'buong_nam'
  | 'buong_nu'
  | 'tram_xa'
  | 'bailach_k4';

/**
 * T-037 — Hai cờ tính năng chủ dự án giữ (2026-12-24, spec M2 §1.3, D2, D26, D27). **Bật mặc định**; chỉ là
 * CÔNG TẮC KHẨN: nếu tới T-059 một tính năng còn lỗi chặn, Producer đổi giá trị ở đây thành `false` và đóng M2 với ghi chú
 * "chưa xong", không sửa code.
 * - `enableNightPathB` (D26): đêm 28–29 Út mở cửa buồng nữ (9,24), mép mái `^` (16..18,21), đối chất mở tới hết đêm 29.
 * - `enableMarketFenceHole` (D27): đêm 30 ô lỗ rào thành ô thoáng, ngõ chợ cụt, gặp mạ.
 *
 * Code KHÔNG đọc hằng số này trực tiếp: đọc qua `isFeatureEnabled(state, cờ, móc)` (`src/sim/featureFlags.ts`), để ca thử
 * ghi đè được lúc tạo ván (`NewGameParams.featureFlags`) và ca T-037 #2/#5 biết móc nào đã nối.
 * (Cờ điện thoại online đã bỏ, D28: `LobbyScene` chặn thiết bị chỉ cảm ứng không điều kiện.)
 */
export const FEATURE_FLAGS: Readonly<Record<FeatureFlagKey, boolean>> = {
  enableNightPathB: true,
  enableMarketFenceHole: true,
};

export type FeatureFlagId = keyof typeof FEATURE_FLAGS;

export const DAY28_LABOR_ZONES: Record<ActorId, { morning: LaborZoneId; afternoon: LaborZoneId }> = {
  ti_sao: { morning: 'san_trong', afternoon: 'xuong' },
  hai_lo: { morning: 'bep', afternoon: 'bep' },
  thay_khai: { morning: 'hanh_lang_vp', afternoon: 'hanh_lang_vp' },
  ut_ren: { morning: 'xuong', afternoon: 'xuong' },
};

/** Phân khu lao động đầy đủ 3 ngày 27–29 (GDD §5.2.1). */
export const DAY_LABOR_ZONES: Record<27 | 28 | 29, Record<ActorId, { morning: LaborZoneId; afternoon: LaborZoneId }>> = {
  27: {
    ti_sao: { morning: 'xuong', afternoon: 'san_trong' },
    hai_lo: { morning: 'xuong', afternoon: 'bep' },
    thay_khai: { morning: 'xuong', afternoon: 'san_trong' },
    ut_ren: { morning: 'xuong', afternoon: 'xuong' },
  },
  28: DAY28_LABOR_ZONES,
  29: {
    ti_sao: { morning: 'xuong', afternoon: 'san_trong' },
    hai_lo: { morning: 'bep', afternoon: 'bep' },
    thay_khai: { morning: 'hanh_lang_vp', afternoon: 'xuong' },
    ut_ren: { morning: 'xuong', afternoon: 'xuong' },
  },
};

export const DAY27_ROLLCALL_MORNING_SEC = 20;
export const DAY27_ROLLCALL_SEC_PER_HOUR = 40;

export type DormId = 'buong_nam' | 'buong_nu';

/** Buồng ngủ của mỗi nhân vật (GDD 5.2: Tí, Hai Lò, Khải → buồng nam; Út → buồng nữ). */
export const ACTOR_DORM: Record<ActorId, DormId> = {
  ti_sao: 'buong_nam',
  hai_lo: 'buong_nam',
  thay_khai: 'buong_nam',
  ut_ren: 'buong_nu',
};

/**
 * Chỗ nằm trong buồng (ô, bản đồ `full`) — AI Theo lịch về đây lúc 18:30 (T-038 #2: "đầu đêm mọi nhân vật ở buồng").
 * Trùng vị trí đầu Đêm 30 trong `sim/night30Full.ts`; Tí (10,17) = `FULL_NIGHT_PATH_A.bedStart`.
 */
export const FULL_BED_SPOTS: Record<ActorId, { x: number; y: number }> = {
  ti_sao: { x: 10, y: 17 },
  hai_lo: { x: 12, y: 17 },
  thay_khai: { x: 10, y: 19 },
  ut_ren: { x: 9, y: 28 },
};

export const NIGHT_PHASE_RULES = {
  startMinutes: 21 * 60, // 1260
  maxDurationSec: 60,
  secPerHour: 8, // 7.5 phút truyện / giây thực -> 60 s = 7.5 giờ (21:00 -> 4:30)
  /** Phút truyện của cả đêm 28–29 (21:00 → 4:30) — đồng hồ đêm chạy 1260 → 1710. */
  storyMinutes: 450,
  /**
   * Rọi đèn buồng đêm 28–29 (GDD 5.8.3, spec M2 D15, T-038 #6). `atSec` = giây thực tính từ đầu đêm (21:00).
   * Trong `durationMs` lính thấy mọi ô của buồng: việc cấm / chỗ giấu đang mở / chui ô thoáng của buồng đó →
   * bắt quả tang (`SUSPICION.caughtAction`). Hết `durationMs`: người thuộc buồng không ở buồng, không ở hầm →
   * giường trống (`SUSPICION.seenForbidden`), tối đa `emptyBedMaxPerNight` lần mỗi người mỗi đêm, không tăng Cảnh giác.
   * Đòn bẩy cân bằng (D15): chỉ đổi `sweeps` (cửa sổ đường A = 7 → 52 s).
   */
  nightLampSweep: {
    days: [28, 29] as readonly number[],
    guardUid: 'g_k1_hl',
    durationMs: 3000,
    sweeps: [
      { dorm: 'buong_nam', atSec: 4 },
      { dorm: 'buong_nu', atSec: 8 },
      { dorm: 'buong_nam', atSec: 52 },
      { dorm: 'buong_nu', atSec: 56 },
    ] as ReadonlyArray<{ dorm: DormId; atSec: number }>,
    /** Hướng gác hành lang buồng (9,23) quay về cửa buồng trong lúc rọi: Bắc → cửa (9,21), Nam → cửa (9,24). */
    guardFaceDeg: { buong_nam: 270, buong_nu: 90 } as Record<DormId, number>,
    emptyBedMaxPerNight: 1,
    /** Việc bị bắt quả tang lúc rọi ngoài FORBIDDEN_ACTIONS (suspicion.ts): chỗ giấu đang mở. */
    extraCaughtBusyActions: ['stash_op'] as readonly string[],
    bubbleMs: 2500,
  },
} as const;
export const DAY30_MONTAGE_SEC = 40;

/** E4 (GDD 5.2.2, 4.2): Hai Lò đưa trà — hợp lệ ở hành lang VP 10:00–11:00, CHỈ ngày 28–29 (M1 là ngày 28). */
export const HAI_LO_TEA_WINDOW = {
  days: [28, 29] as readonly number[],
  fromMinutes: 10 * 60,
  toMinutes: 11 * 60,
} as const;

/** Giờ 2 dấu hiệu ngày 29 khi `bep_khai` (GDD 5.2.2: 11:00 nhà ăn, 12:00 lính dừng chân tường biển). */
export const DAY29_SIGN_MINUTES = {
  fish: 11 * 60,
  wall: 12 * 60,
} as const;

/** Mốc dừng phím Đợi (T) cho M2 ngày 27, 28, 29 (spec M2 T-038 #8). Ngày 27 không có 10:00 (không có sự kiện VP trống). */
export const FULL_WAIT_STOPS_BY_DAY: Record<27 | 28 | 29, readonly number[]> = {
  27: [360, 420, 660, 720, 840, 1020, 1050, 1110, 1260],
  28: [360, 540, 600, 660, 720, 840, 1020, 1050, 1110, 1140, 1200, 1260],
  29: [360, 600, 660, 720, 840, 1020, 1050, 1110, 1140, 1260],
};

/** Mốc thời gian dừng khi bấm nút Đợi (T) trong ngày 28 M1 (phút từ 0:00). */
export const M1_WAIT_STOPS: readonly number[] = [
  360, // 6:00 lao động sáng
  540, // 9:00 buổi thăm
  600, // 10:00 VP trống (Hai Lò hành lang VP)
  660, // 11:00 giờ cơm
  720, // 12:00 giờ búa / lao động chiều
  840, // 14:00 hết giờ búa
  1020, // 17:00 điểm danh + khám
  1050, // 17:30 tắm giặt
  1110, // 18:30 tối trong buồng
  1140, // 19:00 H3
  1200, // 20:00 W3
  1260, // 21:00 hết ngày 28 → đêm 30
];

export const ROLLCALL_RULES = {
  warnLeadSec: 15,
} as const;

export const VISIT_ROOM = {
  fromMinutes: 540, // 9:00
  toMinutes: 600, // 10:00
  maxDurationMs: 15000,
} as const;

/** Thứ tự ưu tiên chọn khu chung khi chơi online 2 người (GDD 5.2.1). */
export const LABOR_PRIORITY: readonly LaborZoneId[] = ['xuong', 'bep', 'san_trong', 'hanh_lang_vp'];

/** Ô an toàn đặt nhân vật khi được dẫn về hoặc hết hạn biệt giam hầm (tọa độ ô). */
export const SAFE_ZONE_SPOTS: Record<LaborZoneId | 'ham', { x: number; y: number }> = {
  san_trong: { x: 29, y: 15 },
  xuong: { x: 46, y: 11 },
  bep: { x: 58, y: 20 },
  hanh_lang_vp: { x: 64, y: 13 },
  nha_an: { x: 47, y: 20 },
  buong_nam: { x: 9, y: 10 },
  buong_nu: { x: 9, y: 20 },
  tram_xa: { x: 70, y: 18 },
  bailach_k4: { x: 22, y: 6 },
  ham: { x: 2, y: 11 },
};

export function safeSpotForLevel(levelId: string, zone: LaborZoneId | 'ham'): { x: number; y: number } {
  const base = SAFE_ZONE_SPOTS[zone];
  if (levelId !== 'full' || zone === 'tram_xa' || zone === 'bailach_k4') return base;
  return { x: base.x, y: base.y + 8 };
}

export function formatClock(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${hh}:${mm.toString().padStart(2, '0')}`;
}
