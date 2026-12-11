/**
 * Tham số giọng nói (GDD v1.2 §5.8.13 — giá trị khởi điểm, designer chỉnh theo dữ liệu thử).
 * Chủ sở hữu số liệu: game-designer. Khóa và cấu trúc: tech-lead (đổi tên khóa phải sửa code).
 *
 * TẦM NGHE (ô) KHÔNG nằm ở đây: bảng người nghe duy nhất là `EARS` trong src/data/enemies.ts (GDD 5.1).
 * File này chỉ giữ các hệ số nhân tầm (`earsMul`) và tham số đo mic / phản ứng / nghe nhau.
 * Mỗi lần đổi giá trị sau vòng thử: ghi một dòng vào VOICE_CHANGELOG cuối file (GDD 5.8.17).
 */
export const VOICE_PARAMS = {
  calib: {
    silenceMs: 3000,
    speakMs: 3000,
    echoMs: 2000,
    defaultsDbfs: { F: -55, W: -38, N: -26 },
    noisyRoomF: -40,
    echoDeltaDb: 10,
    wFromNDb: -12,
  },
  meter: { frameMs: 25, bandHz: [300, 3400] as const, attackMs: 40, releaseMs: 400 },
  vad: { bandRatio: 0.6, minMs: 200, minAboveFloorDb: 8, belowWDb: 4 },
  floor: { windowMs: 5000, /** M1: null; M3: +6 */ capDb: 6 as number | null },
  level: { upMs: 200, upMsV3: 400, downMs: 600, v3AboveNDb: 8 },
  duck: { thresholdDb: -12, raiseDb: 6, releaseMs: 300 },
  net: { levelHz: 5, safeCeilingMs: 200 },

  /** Nghe nhau (5.8.4). */
  prox: {
    fullTiles: 2,
    dropPerDoublingDb: 6,
    fadeStart: 12,
    muteTiles: 14,
    fireworksTiles: 20,
    panMax: 0.6,
    smoothMs: 100,
    updateHz: 15,
    v1BoostDb: 6,
    normTargetDbfs: -26,
    normClampDb: 12,
  },
  limiter: { thresholdDb: -18, ratio: 12, attackMs: 3, releaseMs: 250, ceilingDbfs: -3 },

  /** Vật cản trên tia (đếm theo ĐOẠN liên tiếp — sim/level.ts countObstaclesOnRay). */
  obstacle: {
    bars: { db: -10, lowpassHz: 1500 },
    stone: { db: -30, lowpassHz: 400 },
    wood: { db: -6, lowpassHz: 3000 }, // [M2]
    muteDb: 36,
    /** ≥ số bức tường đá này thì câm. */
    muteStoneWalls: 2,
  },

  /** Hệ số nhân tầm nghe (nhân dồn) áp lên bảng EARS (enemies.ts). */
  earsMul: { sleep: 1.5, wood: 0.75, bars: 0.5, stoneV3: 0.25 },

  /** Phản ứng của lính với giọng (5.8.3). */
  react: {
    v1PauseMs: 1000,
    turnMs: 1500,
    v2GraceMs: 1000,
    v2AccumMs: 3000,
    v2WindowMs: 10000,
    investigateSpeed: 60,
    lookMs: 3000,
    disperseHoldMs: 10000,
    firstV3AlertOnly: true,
    /** false: gác đứng, thư ký, nghi phạm KHÔNG rời chỗ vì giọng (chỉ quát "Im!" + quay mặt). */
    postInvestigatesVoice: false,
    /** Hồi "Đi xem do giọng" theo TỪNG lính, tính từ lúc lính về lộ trình (EnemyState.voiceInvestigateCooldownMs). */
    voiceInvestigateCooldownMs: 20000,
    /** Hồi quay mặt tại chỗ khi nghe giọng nói (GDD 5.8.3 C3). */
    postTurnCooldownMs: 8000,
  },

  /** Trần an toàn hiển thị trên đèn dầu (5.8.3). */
  ceiling: {
    marginTiles: 0.5,
    maxShown: 2 as 0 | 1 | 2 | 3,
    /** Trần hiển thị tối đa khi đứng trong vùng che −2. Đổi thành 3 nếu người chơi không tin đèn (5.8.3 ý 5). */
    maxShownStrongMask: 2 as 0 | 1 | 2 | 3,
    /** Ngoại lệ duy nhất cho trần V3: pháo liền. */
    maxShownFireworks: 3 as 0 | 1 | 2 | 3,
  },

  /** "Tản ra!" (5.8.3). */
  disperse: {
    tiles: 2,
    minMain: 2,
    mainOnly: true,
    nearInvestigateTiles: 3,
    // Luật tùy chọn rules.disperseIsOrder:
    orderWindowMs: 3000,
    orderMinTiles: 2, // phải cách > 2 ô
    orderPenalty: 15,
  },
  watch: { holdMs: 10000 },

  /** Hai luật tùy chọn (5.8.17) — MẶC ĐỊNH TẮT, chỉ bật theo quy tắc quyết định T1–T5. */
  rules: {
    disperseIsOrder: false,
    watchSpeaker: false,
  },

  /** Ngưỡng tính số đo T1–T5 từ log chủ phòng (5.8.17). */
  metrics: {
    nearGuardTiles: 3,
    ninDropMs: 1500,
    ninHoldMs: 1000,
    lureWindowMs: 10000,
    lureAloneTiles: 2,
    /** Chu kỳ ghi mức V của mỗi người vào log (ms). */
    levelSampleMs: 200,
  },

  night30: { chaseSpeed: 85, trackMs: 5000 },
  rollcall: { v2Penalty: 15, v3Penalty: 25, cooldownMs: 5000 },
  fireworks: { nearTiles: 3, v1Db: -24, v2Db: -12 },
  eaves: {
    windowMs: 5000,
    rangeTiles: 8,
    ratePerSec: [4, 10, 20] as const,
    scripted: 20,
    scriptedRange: 3,
    morning: -10,
    hintAt: 50,
  },
  text: { whisperTiles: 2, maxChars: 60, baseMs: 1000, perCharMs: 50, cooldownMs: 1500, bubbleMs: 4000 },
  ping: { tiles: 16, cooldownMs: 2000, durationMs: 4000 },
  mute: { tailMs: 1000, lockUntil: 'phase_end' as const },
  duo: { targetShare: 0.6, fallbackTiles: 20 },
};

/** Nhật ký đổi tham số sau mỗi vòng thử (ngày · khóa · cũ → mới · lý do / số đo). */
export const VOICE_CHANGELOG: string[] = [];

/** T-019: chữ trên HUD cho luồng bật mic (đồng thuận → xin quyền → báo lỗi). */
export const MIC_HUD_TEXT = {
  labelOff: 'Bấm bật Mic',
  labelBlocked: 'Mic bị chặn',
  labelNoMic: 'Không mic',
  promptLine: 'Bật mic để lính nghe được giọng bạn? (không ghi âm, không gửi đi đâu)',
  promptAccept: 'Bật mic',
  promptLater: 'Để sau',
  /** Lời nhắc tự ẩn sau (ms). */
  promptAutoHideMs: 20000,
  noticeMs: 6000,
  enabled: 'Mic đã bật. Nói nhỏ thôi, lính đang nghe.',
  declined: 'Đang chơi Không mic: [C] thì thầm bằng chữ, [Z] ping.',
  /** T-030 G2: bấm "Để sau" ở lời nhắc — KHÔNG chuyển sang Không mic, nhãn HUD vẫn "Bấm bật Mic". */
  later: 'Bật mic lúc nào cũng được: bấm thanh Mic ở dưới. Chưa bật thì vẫn chơi được: [C] thì thầm bằng chữ, [Z] ping.',
  /** T-030 Q2: khung thông báo mic có nền, đáy ở y=410 — trên dải HUD (466), nút hành động (416) và dòng gợi ý âm thanh (444). */
  noticeMaxWidth: 520,
  noticeBottomY: 410,
  noticePad: 6,
  deniedPrefix: 'Không mở được mic',
  deniedSuffix: 'Vẫn chơi được: [C] thì thầm bằng chữ, [Z] ping.',
  tierNoMic: 'Bản này không dùng mic (bậc C).',
} as const;
