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

  // --- T-045: chỉ bản full ---
  /**
   * D3: ô kẻ thật đi tới khi đi báo — hành lang ngay trước cửa văn phòng (63,18) của bản đồ `full` (cửa gỗ đóng, hắn đứng
   * đợi ở ngoài). Từ sân trong tới đây ≈ 45–50 ô = 18–20 s ở tốc 40 px/s, vừa bằng `reportDelayMs`.
   */
  reportWalkTile: { x: 64, y: 18 },
  /** Mỗi dòng HUD của hệ kẻ chỉ điểm hiện chừng này (ms); nhiều dòng thì nối đuôi nhau (spec M2 §1.6: 4–6 s). */
  noticeMs: 5000,
  noticeQueueMax: 6,
  /** #8: nghi phạm khựng lại, nghiêng tai chừng này sau mỗi lần kẻ thật nghe thêm lúc thanh > `eavesdropWarnAbove` (ms). */
  listenPoseMs: 1500,
  /** #8: tiếng "xột xoạt" phát lại sớm nhất sau chừng này (ms). */
  rustleCooldownMs: 1500,
  /** #8: nghi phạm trong tầm này quanh người nói đều nghiêng tai (ô). */
  rustleRangeTiles: 8,
  /** D17: hoạt cảnh lính dẫn kẻ thật đi (ms) và tốc bị dẫn (px/s). */
  ledAwayMs: 3000,
  ledAwaySpeed: 60,
} as const;

/** T-045: chữ giao diện nhỏ của hệ kẻ chỉ điểm (writer rà; lời thoại và dòng có tên ở `SUSPECT_INFO`, `INFORMER_PUBLIC_LINES`). */
export const INFORMER_UI_TEXT = {
  /** Sổ kế hoạch: nhóm có manh mối này nhưng máy mình không được đọc chữ (D4). Đứng sau tiêu đề manh mối. */
  clueKnownByOther: 'đồng đội đã biết. Hỏi họ.',
  walkClueTitle: 'Thấy tận mắt',
  utClueTitle: 'Quan sát của Út Rèn',
  noClue: 'Chưa có manh mối nào.',
  /** Bát cơm khi không phải giờ cơm 28. */
  emptyBowl: 'Bát không. Không có chi dưới đáy.',
  /** Log trung tính khi có người đọc manh mối 1 / nghe nhịp bước. */
  gaitLog: 'nhịp bước.',
} as const;
