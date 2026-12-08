/**
 * Hằng số Nghi ngờ & ngưỡng nhìn thấy (GDD §5.1, §5.3, T-004 §5.3).
 * Mọi con số gameplay tập trung tại đây để designer chỉnh mà không chạm src/sim/.
 */
export const SUSPICION = {
  vision: {
    /** Nửa gần của nón nhìn (<= nearFraction * tầm): thời gian phát hiện ngắn hơn. */
    nearFraction: 0.5,
    nearMs: 300,
    farMs: 600,
    /** Mất dấu liên tục >= lostResetMs thì quên trạng thái `seen`. */
    lostResetMs: 1000,
  },
  /** Bán kính hơi nồi nước lá che đường nhìn (px). */
  herbPotRadiusPx: 40,
  /** Khóe mắt gác đứng quanh guardPoint (ô — GDD 5.8.3 ý 5). */
  peripheralTiles: 2,
  /** Thời gian lính tăng cường vào bản đồ sau khi Cảnh giác tăng (ms). */
  reinforceDelayMs: 5000,
  /** Thời gian dẫn về nơi hợp lệ khi bị thấy ở nơi cấm (ms). */
  escortMs: 3000,
  /** Số giai đoạn bị biệt giam (hiện tại + kế tiếp). */
  cellarPhases: 2,

  // --- Cộng / trừ Nghi ngờ (GDD 5.3) ---
  seenSuspiciousInstant: 15,
  seenSuspiciousPerSec: 10,
  seenForbidden: 40,
  caughtAction: 30,
  absentRollcall: 50,
  searchFound: 30,
  informerReport: 30,
  khaiExplain: -30,
  haiLoSilence: 30,

  max: 100,
  cellarAt: 100,
  cellarReleaseAt: 50,
  caiHuaSeenMul: 1.5,
} as const;

/** Khám người 17:00 (GDD 5.3, T-005 §2.4). */
export const SEARCH_RULES = {
  warnBeforeSec: 60,
  minSuspicionToSearch: 30,
} as const;

/** Hành động tính là việc cấm (bắt quả tang +30 khi lính thấy). */
export const FORBIDDEN_ACTIONS = new Set([
  'unlock',
  'file_bars',
  'craft_R2',
  'craft_R1',
  'craft_R4',
  'craft_R5',
  'unwrap_banh_tet',
  'give_contraband',
  'handoff_contraband',
]);

/** Luật kẻ chỉ điểm & Nghe lỏm (GDD §5.6, §5.8.6, T-006 §2.2). */
export const INFORMER_RULES = {
  reportDelayMs: 20000,
  eavesdropNearPairTiles: 3,
  eavesdropConvEavesdropTiles: 8,
  eavesdropConvWindowMs: 5000,
  eavesdropPerSec: { 0: 0, 1: 4, 2: 10, 3: 20 } as const,
  eavesdropScriptedBonus: 20,
  eavesdropWarnAbove: 50,
  eavesdropMax: 100,
  utRecognizeTiles: 2,
  toolRaidPriority: [
    'workshop_key',
    'file',
    'wax_mold',
    'grapple',
    'wire',
    'potato_stamp',
    'fake_pass',
  ] as const,
} as const;
