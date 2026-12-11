import { EnemyId, NoiseActionLevel, VoiceLevel } from '../sim/types';

export interface EnemyConfig {
  id: EnemyId;
  name: string;
  patrolSpeed: number;
  chaseSpeed: number;
  visionRangePx: number;
  visionNightPx: number;
  visionAngleDeg: number;
}

export const ENEMY_STATS: Record<EnemyId, EnemyConfig> = {
  guard_patrol: {
    id: 'guard_patrol',
    name: 'Lính khố xanh tuần',
    patrolSpeed: 40,
    chaseSpeed: 85,
    visionRangePx: 72,
    visionNightPx: 48,
    visionAngleDeg: 70,
  },
  guard_post: {
    id: 'guard_post',
    name: 'Gác đứng',
    patrolSpeed: 0,
    chaseSpeed: 60,
    visionRangePx: 96,
    visionNightPx: 48,
    visionAngleDeg: 50,
  },
  clerk: {
    id: 'clerk',
    name: 'Thư ký văn phòng',
    patrolSpeed: 0,
    chaseSpeed: 0,
    visionRangePx: 64,
    visionNightPx: 48,
    visionAngleDeg: 90,
  },
  searchlight: {
    id: 'searchlight',
    name: 'Đèn pha tháp canh',
    patrolSpeed: 0,
    chaseSpeed: 0,
    visionRangePx: 160,
    visionNightPx: 160,
    visionAngleDeg: 18,
  },
  cai_hua: {
    id: 'cai_hua',
    name: 'Cai Hứa',
    patrolSpeed: 45,
    chaseSpeed: 90,
    visionRangePx: 96,
    visionNightPx: 96,
    visionAngleDeg: 70,
  },
  suspect: {
    id: 'suspect',
    name: 'Nghi phạm',
    patrolSpeed: 40,
    chaseSpeed: 0,
    visionRangePx: 72,
    visionNightPx: 48,
    visionAngleDeg: 70,
  },
  bay_than: {
    id: 'bay_than',
    name: 'Bảy Thận',
    patrolSpeed: 40,
    chaseSpeed: 85,
    visionRangePx: 72,
    visionNightPx: 48,
    visionAngleDeg: 70,
  },
  scarecrow: {
    id: 'scarecrow',
    name: 'Lính rơm',
    patrolSpeed: 0,
    chaseSpeed: 0,
    visionRangePx: 0,
    visionNightPx: 0,
    visionAngleDeg: 0,
  },
};

export interface ListenerRanges {
  actionN: Record<NoiseActionLevel, number>;
  voiceV: Record<VoiceLevel, number>;
}

export type EarsProfile = 'guard_patrol' | 'guard_post' | 'cai_hua' | 'suspect' | 'deaf';

/**
 * BẢNG NGƯỜI NGHE DUY NHẤT (GDD v1.2 §5.1) — tầm tính bằng Ô, chỗ trống, ban ngày; 0 = không nghe.
 * Hệ số nhân (giờ ngủ, song, cửa gỗ, tường) ở VOICE_PARAMS.earsMul (voice.ts).
 * v1.2: lính tuần nghe N1 trong 2 ô (trước là "—").
 */
export const EARS: Record<Exclude<EarsProfile, 'deaf'>, ListenerRanges> = {
  guard_patrol: {
    actionN: { 0: 0, 1: 2, 2: 4, 3: 10 },
    voiceV: { 0: 0, 1: 1, 2: 3, 3: 8 },
  },
  // Gác đứng, thư ký, lính rơm
  guard_post: {
    actionN: { 0: 0, 1: 2, 2: 6, 3: 10 },
    voiceV: { 0: 0, 1: 1, 2: 3, 3: 8 },
  },
  // Cai Hứa — cột giọng [M2]; M1 dùng giọng của lính tuần (earsProfileM1 bên dưới)
  cai_hua: {
    actionN: { 0: 0, 1: 2, 2: 5, 3: 10 },
    voiceV: { 0: 0, 1: 1.5, 2: 4, 3: 10 },
  },
  // Nghi phạm: không nghe tiếng động; giọng [M2]
  suspect: {
    actionN: { 0: 0, 1: 0, 2: 0, 3: 0 },
    voiceV: { 0: 0, 1: 2, 2: 4, 3: 8 },
  },
};

/** Mỗi loại đối thủ nghe theo hồ sơ nào. */
export const EARS_BY_ENEMY: Record<EnemyId, EarsProfile> = {
  guard_patrol: 'guard_patrol',
  bay_than: 'guard_patrol',
  guard_post: 'guard_post',
  clerk: 'guard_post',
  scarecrow: 'guard_post',
  cai_hua: 'cai_hua',
  suspect: 'suspect',
  searchlight: 'deaf',
};

/** M1: Cai Hứa và nghi phạm nghe GIỌNG theo cột lính tuần (GDD 5.1 cột Mốc). */
export const VOICE_EARS_M1_OVERRIDE: Partial<Record<EnemyId, EarsProfile>> = {
  cai_hua: 'guard_patrol',
  suspect: 'guard_patrol',
};

/** Tra bảng: tầm nghe (ô) của một loại đối thủ với tiếng động Nn hoặc giọng Vn. */
export function earsRangeTiles(kind: EnemyId, source: 'N' | 'V', level: 0 | 1 | 2 | 3, isM1: boolean): number {
  let profile = EARS_BY_ENEMY[kind];
  if (source === 'V' && isM1) profile = VOICE_EARS_M1_OVERRIDE[kind] ?? profile;
  if (profile === 'deaf') return 0;
  const t = EARS[profile];
  return source === 'N' ? t.actionN[level] : t.voiceV[level];
}

/** Nhịp xoay gác đứng (T-004 §5.4). */
export const GUARD_POST = {
  turnIntervalMs: 4000,
  turnStepDeg: 90,
} as const;

/** Tham số tuần tra của lính (T-004 §3.3). */
export const PATROL = {
  arrivePx: 3,
  stuckMs: 1000,
  /**
   * T-020 / L5: mốc "chưa đo khoảng cách kẹt". Phải là số HỮU HẠN — `Infinity` thành `null` qua JSON
   * (lưu game, snapshot, cloneState) làm ván tải lại lệch ván gốc. Lớn hơn mọi khoảng cách trên bản đồ.
   */
  stuckDistUnset: 1_000_000_000,
  alertSpeedMul: [1, 1.1, 1.2] as readonly [number, number, number],
} as const;

/** Tham số phản ứng tiếng bước chân N1/N2 (T-004 §6). */
export const NOISE_REACT = {
  turnMs: 1500,
  investigateSpeed: 60,
  lookAroundMs: 3000,
  sweepDeg: 90,
  postMaxLeaveTiles: 6,
  patrolMaxLeaveTiles: 10,
  returnTrailStepPx: 8,
  returnTrailMax: 64,
} as const;
