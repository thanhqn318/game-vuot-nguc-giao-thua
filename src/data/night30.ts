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
  liftBarDurationMs: 3000,
  firecrackers: [
    { startSec: 6, endSec: 10, warnLeadSec: 2, maskLevel: 1 },
    { startSec: 18, endSec: 22, warnLeadSec: 2, maskLevel: 1 },
    { startSec: 35, endSec: 85, warnLeadSec: 2, maskLevel: 3 },
  ] as FirecrackerEvent[],
};
