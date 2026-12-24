export interface FirecrackerEvent {
  startSec: number;
  endSec: number;
  warnLeadSec: number;
  maskLevel: 1 | 3;
}

/**
 * B1: Dedicated 90 s Night 30 timeline for M1 Vertical Slice (night30_m1).
 */
export const NIGHT30_M1 = {
  /** Giờ truyện lúc vào đêm 30 rút gọn: 23:40. */
  startMinutes: 23 * 60 + 40,
  totalDurationSec: 90,
  quietStartSec: 30,
  quietEndSec: 35,
  continuousStartSec: 35,
  continuousEndSec: 85,
  fileDurationMs: 30000,
  dullFileDurationMs: 45000,
  /** GDD v1.4 §13: M1 dùng dũa cùn mất 40 000 ms (thay vì 45 000 ms bản đầy đủ). */
  m1FileDullMs: 40000,
  liftBarDurationMs: 3000,
  climbWindowMs: 1000,
  uncoveredGraceMs: 300,
  uncoveredAlertCooldownMs: 20000,
  h3aHoldSec: 35,
  alertBannerMs: 4000,
  quietBannerText: 'Lặng.',
  alarmSpeedMsg: 'Cảnh giác 1 — dũa lệch nhịp pháo một lần là lộ.',
  fileNoiseRadiusTiles: 10,
  t1SpeedMul: 1.1,
  rates: {
    phase1EndSec: 30,
    quietEndSec: 35,
    continuousEndSec: 85,
  },
  firecrackers: [
    { startSec: 6, endSec: 10, warnLeadSec: 2, maskLevel: 1 },
    { startSec: 18, endSec: 22, warnLeadSec: 2, maskLevel: 1 },
    { startSec: 35, endSec: 85, warnLeadSec: 2, maskLevel: 3 },
  ] as FirecrackerEvent[],
};

/**
 * M2 Đêm 30 đầy đủ (21:00 -> 0:15, tổng 585 s, đủ 17 chùm pháo lẻ tại 12 + 20*n s).
 */
export const NIGHT30_FULL = {
  startMinutes: 21 * 60, // 21:00 (1260)
  totalDurationSec: 585,
  oddEndSec: 340, // 23:50
  quietStartSec: 340, // 23:50
  quietEndSec: 350, // 23:55
  waitEndSec: 360, // 0:00
  continuousStartSec: 360, // 0:00
  continuousEndSec: 510, // 0:10
  sparseStartSec: 510, // 0:10
  sparseEndSec: 585, // 0:15
  alarmRemainingSec: 60,
  alarmJumpClockMinutes: 24 * 60 + 14, // 0:14
  targetBars: 2,
  fileDurationMs: 30000,
  dullFileDurationMs: 45000,
  unlockNuDurationMs: 8000,
  liftBarDurationMs: 3000,
  climbWindowMs: 1000,
  unlockWorkshopDurationMs: 1000,
  climbLadderDurationMs: 1500,
  attachGrappleDurationMs: 2000,
  descendWallDurationMs: 3000,
  showPassDurationMs: 3000,
  bayThanTurnAwayMs: 8000,
  boardCoracleDurationMs: 2000,
  searchTreeDurationMs: 1000,
  uncoveredGraceMs: 300,
  uncoveredAlertCooldownMs: 20000,
  h5WaitMaxSec: 60,
  h5RingTiles: 3,
  // Gặp mạ ở ngõ chợ (D27, GDD v2.1 §6.3 sửa đợt 12; spec M2 D27 ý 4). Thêm ở T-035 #4b cho `sim:paths` (f); T-047 #17 dùng.
  // Cảnh ghép 3–4 khung từ FENCE_HOLE_STORY.scene (storyFull.ts); thời lượng theo chữ, không cố định (thay fenceMeetSceneMs = 6000).
  fenceMeetHoldMs: 2000, // giữ E ở meetStand trước khi vào cảnh (N0, thả là hủy)
  fenceMeetFrameMinMs: 1500, // mỗi khung tự sang sau max(fenceMeetFrameMinMs, số ký tự × fenceMeetMsPerChar)
  fenceMeetMsPerChar: 60, // ≈ 17 ký tự/s
  fenceMeetAdvanceMinMs: 800, // người cầm Tí bấm E sang khung sớm, tối thiểu chừng này mỗi khung
  caiHuaPatrolStartSec: 240, // 23:00
  loReportEarlySec: 320, // 23:40
  loReportLateSec: 435, // 0:05
  sparseVoiceMaskLevel: 1 as const,
  firecrackers: [
    ...Array.from({ length: 17 }, (_, n): FirecrackerEvent => ({
      startSec: 12 + 20 * n,
      endSec: 16 + 20 * n,
      warnLeadSec: 2,
      maskLevel: 1,
    })),
    { startSec: 360, endSec: 510, warnLeadSec: 2, maskLevel: 3 },
  ] as FirecrackerEvent[],
} as const;
