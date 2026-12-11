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

/**
 * T-031 (L1): lời nhắc gõ tường theo trạng thái, khớp hành vi E / tay cầm A (GDD §3.1, §5.5).
 * - Bàn gõ ĐÓNG, đứng ở góc gõ: E mở bàn; từ 20:00 khi W3 chưa bắt đầu thì đồng thời bắt đầu W3.
 * - Bàn gõ MỞ, đứng ở góc gõ: giữ E là gõ (ngắn/dài); bắt đầu W3 bằng nút "W3 20h" trên bàn.
 */
export const KNOCK_HINTS = {
  /** Nhãn nổi ở góc gõ: bàn đóng, mở bàn thôi. */
  labelOpenBoard: '[E] Bàn gõ tường',
  /** Nhãn nổi ở góc gõ: bàn đóng, từ 20:00 và W3 chưa bắt đầu — E mở bàn và nghe Ông Cả. */
  labelOpenBoardW3: '[E] Mở bàn gõ, nghe Ông Cả (W3)',
  /** Nhãn nổi ở góc gõ khi bàn đang mở: E là gõ. */
  labelKnock: '[Giữ E] Gõ tường (. / —)',
  /** Dòng nhắc trên bàn gõ (bàn đang mở): từ 20:00, W3 chưa bắt đầu. */
  boardW3Ready: 'Bấm nút W3 20h để nghe Ông Cả. Ở góc gõ, giữ E / A / nút để gõ (. / —).',
  /** Dòng nhắc trên bàn gõ (bàn đang mở): mặc định. */
  boardDefault: 'Nhấn từ đã học, hoặc ở góc gõ giữ E / A / nút để gõ (. / —).',
};
