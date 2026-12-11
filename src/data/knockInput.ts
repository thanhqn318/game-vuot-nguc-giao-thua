/**
 * T-030: số liệu nhập gõ tường (sim) và phát tiếng gõ (âm thanh). Ngưỡng ngắn/dài/ngắt từ/hết câu vẫn ở
 * `KNOCK_TIMING` (puzzles.ts, GDD §5.5); file này chỉ chứa phần phụ trợ.
 */
export const KNOCK_INPUT = {
  /**
   * Giữ nút gõ quá lâu mà không thấy lệnh nhả (mất sự kiện nhả, rớt mạng…) thì sim coi như đã buông,
   * để đồng hồ ngắt từ chạy lại. Phải lớn hơn hẳn mọi cú gõ dài thật (≥ 350 ms).
   */
  maxHoldMs: 4000,
};

export const KNOCK_AUDIO = {
  /** Tiếng gõ mới bắt đầu khi tiếng gõ trước còn ngân → tắt dần tiếng trước trong ngần này ms (không chồng tiếng). */
  prevVoiceFadeMs: 25,
};
