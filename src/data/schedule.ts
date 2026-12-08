import { ActorId, PhaseId } from '../sim/types';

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

/** Cổng cờ 3 mục [Đề xuất cắt — chờ chủ dự án] theo GDD §12 / §14.4. */
export const FEATURE_FLAGS = {
  enableNightPathB: false,
  enableMarketFenceHole: false,
  enableMobileOnlineClient: false,
} as const;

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
export const NIGHT_PHASE_RULES = {
  startMinutes: 21 * 60, // 1260
  maxDurationSec: 60,
  secPerHour: 8, // 7.5 phút truyện / giây thực -> 60 s = 7.5 giờ (21:00 -> 4:30)
} as const;
export const DAY30_MONTAGE_SEC = 40;

/** Mốc dừng phím Đợi (T) cho M2 ngày 27, 28, 29. */
export const FULL_WAIT_STOPS_BY_DAY: Record<27 | 28 | 29, readonly number[]> = {
  27: [360, 420, 600, 660, 720, 840, 1020, 1050, 1110, 1260],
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
