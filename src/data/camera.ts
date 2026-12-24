/**
 * Hằng số camera thế giới (WorldScene — không thuộc sim; GDD §5.1, T-004 §7.2).
 */
export const CAMERA_RULES = {
  /** Khung nhìn thế giới (px). WorldScene vẽ theo số này; T-045 (D3) dùng để xét "có hắn trong khung camera". */
  viewW: 480,
  viewH: 270,
  /** Vùng chết ở giữa khung 480×270 px thế giới. */
  deadzoneW: 32,
  deadzoneH: 24,
  /** Thời gian trượt camera khi đổi nhân vật (ms). */
  switchMs: 150,
  switchEase: 'Sine.easeInOut',
} as const;
