/**
 * Cờ cấu hình bản build (đọc từ biến môi trường Vite lúc build/dev — docs/TECH.md §9).
 *
 *   VITE_VOICE_TIER = A | B | C   (mặc định B — GDD 5.8.12)
 *     A: giọng trong game theo khoảng cách (WebRTC) + lính nghe mức mic       [M1b]
 *     B: giọng qua Discord/Zalo; mic chỉ đo mức 0–3 cho lính nghe             [M1a]
 *     C: giọng qua Discord/Zalo; không mở mic, lính không nghe giọng
 *   VITE_DEBUG = 1                 bật window.__VNGT_DEBUG__ cả ở bản build (mặc định chỉ bật khi `npm run dev`)
 *
 * Ví dụ:  npm run dev -- (dùng .env.local: VITE_VOICE_TIER=C)   hoặc   VITE_VOICE_TIER=A npm run build
 */
export type VoiceTier = 'A' | 'B' | 'C';

function readVoiceTier(): VoiceTier {
  const v = String(import.meta.env.VITE_VOICE_TIER ?? '').toUpperCase();
  return v === 'A' || v === 'C' ? v : 'B';
}

export const BUILD_CONFIG = {
  voiceTier: readVoiceTier(),
  debug: import.meta.env.DEV || import.meta.env.VITE_DEBUG === '1',
} as const;
