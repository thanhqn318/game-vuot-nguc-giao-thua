import { ActorId, NoiseActionLevel } from '../sim/types';

export interface CharacterConfig {
  id: ActorId;
  name: string;
  age: number;
  walkSpeed: number; // px/s
  sneakSpeed: number;
  runSpeed: number;
  bagCapacity: number;
  initialSuspicion: number;
  morningSuspicionDrop: number;
  canClimb: boolean;
  canCarryHeavy: boolean;
  canCrawl: boolean;
  canPushCrate: boolean;
  keyColorHex: number;
  keyColorCss: string;
  dorm: 'nam' | 'nu';
  skillName: string;
  skillCooldownMs: number;
  knockAudioKey: 'wood' | 'bowl' | 'stone' | 'iron';
}

export const CHARACTERS: Record<ActorId, CharacterConfig> = {
  ti_sao: {
    id: 'ti_sao',
    name: 'Tí Sáo',
    age: 15,
    walkSpeed: 72,
    sneakSpeed: 36,
    runSpeed: 110,
    bagCapacity: 1,
    initialSuspicion: 0,
    morningSuspicionDrop: 25,
    canClimb: false,
    canCarryHeavy: false,
    canCrawl: true,
    canPushCrate: false,
    keyColorHex: 0xf0b838,
    keyColorCss: '#f0b838',
    dorm: 'nam',
    skillName: 'Huýt sáo',
    skillCooldownMs: 8000,
    knockAudioKey: 'wood',
  },
  hai_lo: {
    id: 'hai_lo',
    name: 'Chú Hai Lò',
    age: 48,
    walkSpeed: 58,
    sneakSpeed: 29,
    runSpeed: 90,
    bagCapacity: 2,
    initialSuspicion: 0,
    morningSuspicionDrop: 25,
    canClimb: false,
    canCarryHeavy: true,
    canCrawl: false,
    canPushCrate: true,
    keyColorHex: 0xf2e8d0,
    keyColorCss: '#f2e8d0',
    dorm: 'nam',
    skillName: 'Vật ngã (Đêm 30)',
    skillCooldownMs: 0,
    knockAudioKey: 'bowl',
  },
  thay_khai: {
    id: 'thay_khai',
    name: 'Thầy Khải',
    age: 34,
    walkSpeed: 64,
    sneakSpeed: 32,
    runSpeed: 100,
    bagCapacity: 2,
    initialSuspicion: 20,
    morningSuspicionDrop: 15,
    canClimb: false,
    canCarryHeavy: true,
    canCrawl: false,
    canPushCrate: false,
    keyColorHex: 0x2e2836,
    keyColorCss: '#2e2836',
    dorm: 'nam',
    skillName: 'Ăn nói',
    skillCooldownMs: 10000,
    knockAudioKey: 'stone',
  },
  ut_ren: {
    id: 'ut_ren',
    name: 'Út Rèn',
    age: 22,
    walkSpeed: 64,
    sneakSpeed: 32,
    runSpeed: 100,
    bagCapacity: 2,
    initialSuspicion: 0,
    morningSuspicionDrop: 25,
    canClimb: true,
    canCarryHeavy: true,
    canCrawl: false,
    canPushCrate: false,
    keyColorHex: 0xb6472c,
    keyColorCss: '#b6472c',
    dorm: 'nu',
    skillName: 'Rèn & Dũa',
    skillCooldownMs: 0,
    knockAudioKey: 'iron',
  },
};

export const ACTOR_ORDER: ActorId[] = ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'];

/** Luật chạy chung (GDD 3.1: tối đa 2000 ms, hồi 3000 ms). */
export const RUN_RULES = {
  maxStaminaMs: 2000,
  cooldownMs: 3000,
  /** Hồi thể lực khi không chạy và chưa cạn (ms hồi mỗi ms → đầy từ 0 trong đúng 3000 ms). */
  regenPerMs: 2 / 3,
};

/** Hitbox chân (GDD 0): 10×6 px, tâm tại (actor.x, actor.y). */
export const FOOT_HITBOX = { w: 10, h: 6 };

/** Thuật toán va chạm bước con & chống vướng góc (T-004 §3.2). */
export const COLLISION = {
  substepPx: 4,
  cornerAssistPx: 4,
  stuckSearchPx: 16,
} as const;

/** Luật Chui qua ô thoáng 'V' của Tí (T-004 §4). */
export const CRAWL_RULES = {
  durationMs: 1000,
  maxTiles: 2,
  entryReachPx: 8,
  blockedBubble: 'Lối ra bị chặn.',
  blockedBubbleMs: 2000,
} as const;

/** Mức tiếng bước chân (T-004 §2.4). */
export const MOVE_NOISE = {
  idle: 0 as NoiseActionLevel,
  sneak: 0 as NoiseActionLevel,
  walk: 1 as NoiseActionLevel,
  run: 2 as NoiseActionLevel,
  crawl: 1 as NoiseActionLevel,
  file: 3 as NoiseActionLevel,
};

/** Kỹ năng Huýt sáo của Tí Sáo (GDD §4.2, T-005 §7.5). */
export const WHISTLE_RULES = {
  rangeTiles: 6,
  allTurnMs: 4000,
  cooldownMs: 8000,
} as const;
