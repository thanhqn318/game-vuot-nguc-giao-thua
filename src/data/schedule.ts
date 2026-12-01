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

export type LaborZoneId = 'san_trong' | 'xuong' | 'bep' | 'hanh_lang_vp' | 'nha_an' | 'buong_nam' | 'buong_nu';

export const DAY28_LABOR_ZONES: Record<ActorId, { morning: LaborZoneId; afternoon: LaborZoneId }> = {
  ti_sao: { morning: 'san_trong', afternoon: 'xuong' },
  hai_lo: { morning: 'bep', afternoon: 'bep' },
  thay_khai: { morning: 'hanh_lang_vp', afternoon: 'hanh_lang_vp' },
  ut_ren: { morning: 'xuong', afternoon: 'xuong' },
};

export function formatClock(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${hh}:${mm.toString().padStart(2, '0')}`;
}
