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

/** Luật Leo của Út qua mép mái có chỗ bám `^` (GDD §4.2, spec M2 D26 ý 4, T-047a #20). Ai leo được: `CharacterConfig.canClimb`. */
export const CLIMB_RULES = {
  durationMs: 1500,
  /** "Đứng sát": tâm nhân vật cách mép ô `climb` không quá mức này (px). */
  entryReachPx: 8,
  /** Tiếng suốt lúc leo (N1, kể cả khi đang rón rén). */
  noiseLevel: 1 as NoiseActionLevel,
  promptLabel: '[E] Leo mép mái (1,5 s)',
  /** Ô đáp đặc hoặc có người. */
  blockedBubble: CRAWL_RULES.blockedBubble,
  blockedBubbleMs: CRAWL_RULES.blockedBubbleMs,
  /** Bong bóng khi người không leo được bấm E (chữ ở `NIGHT_PATH_B_LINES.climbOnlyUt`). */
  onlyUtBubbleMs: 1500,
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

/**
 * T-039 — Kỹ năng Thầy Khải ở bản đầy đủ (GDD §3.1, §4.2, §5.5; spec M2 D10, T-039 #1–#4).
 * Hồi Ăn nói = `CHARACTERS.thay_khai.skillCooldownMs` (10 000 ms), tính từ lúc cuộc nói KẾT THÚC.
 */
export const KHAI_SKILL = {
  /** Ăn nói: tầm bắt chuyện, tâm hitbox chân Khải ↔ tâm mục tiêu (px). 25–28 px không kích hoạt. */
  talkRangePx: 24,
  /** Ăn nói kết thúc khi Khải rời mục tiêu xa hơn mức này (px). */
  talkBreakPx: 32,
  talkHoldMs: 12000,
  /** Cai Hứa chỉ đứng nghe tối đa chừng này (GDD 6.1). */
  talkHoldCaiHuaMs: 6000,
  /** D10: nhả Q trước mốc này = chạm = Ăn nói. Cũng là lúc thanh tiến độ Giải thích giúp bắt đầu hiện. */
  tapMaxMs: 300,
  /** D10: giữ Q đủ mốc này = Giải thích giúp. Nhả trong [tapMaxMs, explainHoldMs) = hủy, không tốn lượt. */
  explainHoldMs: 800,
  /** Giải thích giúp: đồng đội trong tầm này (px). */
  explainRangePx: 48,
  /** Che chở (GDD 5.7): người giúp +10 gắn bó khi người được giúp đang có Nghi ngờ > 0. */
  shelterGanBo: 10,
  /**
   * Đọc & viết (GDD 4.2): giữ E ở bàn viết buồng nam hoặc bàn góc nhà ăn; thả là hủy, không cộng dồn.
   * Giấy thông hành giả = công thức R5 (`RECIPES` ở items.ts: `paper` + `potato_stamp`, 8000 ms, việc cấm).
   */
  writeLetterMs: 5000,
  writeP5Ms: 5000,
  /** Bong bóng câu nói của người bị giữ chân (bắt đầu / kết thúc) hiện bao lâu. */
  talkBubbleMs: 2500,
  /** Viết thư cho mạ: người đang giữ `letter_blank` phải đứng trong tầm này của Khải suốt lúc viết (px). */
  letterHolderRangePx: 48,
  /** Bàn góc nhà ăn: Khải đứng trong tầm này của một chỗ ngồi (`FULL_DINING_TABLES`) là "ở bàn" (px). */
  diningSeatReachPx: 22,
  /** Gợi ý: Khải đứng trong tầm này của chỗ đố chữ → bậc 1 mở ngay (px). */
  hintRangePx: 48,
  /** Không có Khải: bậc 1, 2, 3 mở sau mỗi khoảng này kể từ lần đầu mở câu đố (GDD 5.5: 60/120/180 s). */
  hintStepMs: 60000,
  hintMaxLevel: 3,
} as const;

/**
 * T-039 — chữ hệ thống của kỹ năng Khải chưa có trong story.md (narrative-writer soát ở T-056).
 * Bong bóng D10 chính thức nằm ở `KHAI_BUBBLES` (storyFull.ts).
 */
export const KHAI_SKILL_TEXT = {
  explainUsedToday: 'Hôm nay đã giải thích một lần rồi.',
  /** Lính tuần / gác đứng bị Khải giữ chân (story §3 bảng lời lính: bắt đầu · kết thúc). */
  guardStalled: ['Thầy nói chi mà dài rứa…', 'Thôi, tui đi tuần.'] as const,
  writeLabels: {
    letter: '[E] Viết thư cho mạ Tí (5 s)',
    p5_note: '[E] Soạn thư mật P5 (5 s)',
    fake_pass: '[E] Làm giấy thông hành (8 s, cấm)',
  },
  writeDeskIdleLabel: '[E] Bàn viết (chưa có gì để viết)',
  writeDeskIdleBubble: 'Chưa có gì để viết.',
  letterHolderLeft: 'Người giữ giấy đứng xa quá.',
} as const;

/** T-039 — Vật ngã của Hai Lò (GDD §4.2; spec M2 T-039 #5; D14: không có thời gian hồi). Chỉ đêm 30 bản đầy đủ. */
export const VAT_NGA = {
  /** Lính tuần / gác đứng trong tầm này (px, tâm–tâm). */
  rangePx: 16,
  /** "Sau lưng": góc giữa hướng nhìn của lính và vector lính → Hai Lò LỚN HƠN mức này (độ). */
  behindMinDeg: 90,
  /** Lính nằm (không nhìn, không nghe, không đuổi). */
  downMs: 30000,
  /** Tiếng tại chỗ (GDD 4.2 cột Tiếng = N2). */
  noiseLevel: 2 as NoiseActionLevel,
  /** Bong bóng nhắc lần đầu (`M2_HINTS.vatNga`) hiện bao lâu. */
  hintBubbleMs: 4000,
  /** Bong bóng "Xin lỗi chú em…" / "Không vật được Cai Hứa." */
  bubbleMs: 2500,
} as const;

/** T-039 — chữ hệ thống của Vật ngã chưa có trong story.md (T-056 soát). Câu chính thức: `NIGHT30_FULL_LINES.vatNga*`, `M2_HINTS.vatNga`. */
export const VAT_NGA_TEXT = {
  onlyNight30: 'Vật ngã chỉ dùng được ở Đêm 30.',
  /** Bấm Q ở đêm 30 mà không có lính nào sát sau lưng (không nói tên kết thúc bị mất). */
  noTarget: 'Phải lẻn sát sau lưng lính.',
} as const;
