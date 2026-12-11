/**
 * Cờ cấu hình bản build (đọc từ biến môi trường Vite lúc build/dev — docs/TECH.md §9).
 *
 *   VITE_VOICE_TIER = A | B | C   (mặc định B — GDD 5.8.12)
 *     A: giọng trong game theo khoảng cách (WebRTC) + lính nghe mức mic       [M1b]
 *     B: giọng qua Discord/Zalo; mic chỉ đo mức 0–3 cho lính nghe             [M1a]
 *     C: giọng qua Discord/Zalo; không mở mic, lính không nghe giọng
 *   VITE_DEBUG = 1                 bật window.__VNGT_DEBUG__ cả ở bản build (mặc định chỉ bật khi `npm run dev`)
 *   VITE_ENABLE_M2 = 1             (T-017) mở bản nháp M2 "Đầy đủ" + "Ghi chú lịch sử" ở mọi bản build.
 *                                  Khi chạy `npm run dev` còn có thể mở bằng tham số URL `?m2=1`.
 *                                  Mặc định TẮT: màn tiêu đề và phòng chờ chỉ có lát cắt `m1` (M2 đang đóng băng,
 *                                  ghi chú lịch sử chưa được kiểm chứng).
 *
 * Ví dụ:  npm run dev -- (dùng .env.local: VITE_VOICE_TIER=C)   hoặc   VITE_VOICE_TIER=A npm run build
 */
export type VoiceTier = 'A' | 'B' | 'C';

function readVoiceTier(): VoiceTier {
  const v = String(import.meta.env.VITE_VOICE_TIER ?? '').toUpperCase();
  return v === 'A' || v === 'C' ? v : 'B';
}

function readM2DevFlag(): boolean {
  if (import.meta.env.VITE_ENABLE_M2 === '1') return true;
  if (!import.meta.env.DEV) return false;
  try {
    return typeof location !== 'undefined' && new URLSearchParams(location.search).get('m2') === '1';
  } catch {
    return false;
  }
}

export const BUILD_CONFIG = {
  voiceTier: readVoiceTier(),
  debug: import.meta.env.DEV || import.meta.env.VITE_DEBUG === '1',
  /** T-017: bản nháp M2 (levelId `full`) + Ghi chú lịch sử chỉ mở bằng cờ dev. */
  m2Unlocked: readM2DevFlag(),
} as const;
