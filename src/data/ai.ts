/**
 * Hằng số AI Theo / Chờ (GDD §5.9.3, §5.9.7, §9, T-004 §7.3 & §8).
 */
export const AI_RULES = {
  /** Tầm gọi AI (phím R) tính từ tâm hitbox người ra lệnh (ô). */
  orderRangeTiles: 5,
  /** Khoảng cách giữ dọc vệt bước giữa các người theo liên tiếp (px). */
  followGapPx: 20,
  /** Ghi điểm vệt bước mới khi người dẫn rời điểm cuối >= trailStepPx (px). */
  trailStepPx: 4,
  /** Số điểm vệt bước tối đa lưu trên người dẫn. */
  trailMax: 64,
  /** Thời gian kẹt tối đa trước khi AI Theo/Chờ dừng tại chỗ (ms). */
  stuckMs: 1000,
  /** Bán kính tìm ô bóng tối gần nhất khi AI chuyển Chờ (ô). */
  waitShadowRangeTiles: 3,
  /** Thời lượng bong bóng thông báo AI (ms). */
  bubbleMs: 1500,
  labels: {
    self: 'Bạn',
    follow: 'Theo',
    wait: 'Chờ',
    schedule: 'Lịch',
    aiOnly: 'Chỉ AI',
  },
  bubbles: {
    follow: 'Theo.',
    wait: 'Chờ đây.',
    cutStop: '…',
    noTarget: 'Không có ai gần để gọi.',
    khaiLocked: 'Thầy Khải chưa điều khiển được ở bản này.',
  },
} as const;
