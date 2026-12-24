import { CHARACTERS, RUN_RULES } from '../../data/characters';
import { TICK_MS } from '../engine';
import { ActorId } from '../types';

/**
 * T-035 — Thời gian đi ở "tốc độ nhanh nhất hợp lệ" (GDD §3.1, spec M2 D5): giữ Chạy liên tục.
 * Mô phỏng ĐÚNG luật thể lực của engine theo từng tick 50 ms (movePlayerActor / decayStaminaWhileBusy):
 * chạy tới khi thể lực 2000 ms cạn → khóa 3000 ms đi thường → đầy lại → chạy tiếp. Thao tác (giữ E) và chờ
 * cũng hồi thể lực như engine. Với một đoạn đi liền, kết quả trùng mô hình D5 "chạy 2000, đi 3000, lặp lại".
 */
export interface StaminaState {
  staminaMs: number;
  cooldownMs: number;
}

export function freshStamina(): StaminaState {
  return { staminaMs: RUN_RULES.maxStaminaMs, cooldownMs: 0 };
}

/** Đi quãng `distPx` (đã là độ dài thật trên đường 8 hướng). Trả ms. Cập nhật `st`. */
export function travelMs(actorId: ActorId, distPx: number, st: StaminaState): number {
  const cfg = CHARACTERS[actorId];
  let left = distPx;
  let ms = 0;
  while (left > 1e-9) {
    let speed: number;
    if (st.cooldownMs <= 0) {
      speed = cfg.runSpeed;
      st.staminaMs = Math.max(0, st.staminaMs - TICK_MS);
      if (st.staminaMs === 0) st.cooldownMs = RUN_RULES.cooldownMs;
    } else {
      speed = cfg.walkSpeed;
      st.cooldownMs = Math.max(0, st.cooldownMs - TICK_MS);
      if (st.cooldownMs === 0) st.staminaMs = RUN_RULES.maxStaminaMs;
    }
    const step = (speed * TICK_MS) / 1000;
    if (step >= left) {
      ms += (TICK_MS * left) / step;
      left = 0;
    } else {
      ms += TICK_MS;
      left -= step;
    }
  }
  return ms;
}

/** Đứng yên / làm thao tác `ms`: thể lực hồi như engine. */
export function restMs(ms: number, st: StaminaState): void {
  let left = ms;
  while (left > 1e-9) {
    const dt = Math.min(TICK_MS, left);
    if (st.cooldownMs > 0) {
      st.cooldownMs = Math.max(0, st.cooldownMs - dt);
      if (st.cooldownMs === 0) st.staminaMs = RUN_RULES.maxStaminaMs;
    } else if (st.staminaMs < RUN_RULES.maxStaminaMs) {
      st.staminaMs = Math.min(RUN_RULES.maxStaminaMs, st.staminaMs + dt * RUN_RULES.regenPerMs);
    }
    left -= dt;
  }
}

/** Tốc trung bình D5 (px/ms) — chỉ dùng làm thước đo chọn đường. */
export function sustainedSpeedPxPerMs(actorId: ActorId): number {
  const cfg = CHARACTERS[actorId];
  const run = RUN_RULES.maxStaminaMs;
  const walk = RUN_RULES.cooldownMs;
  return (cfg.runSpeed * run + cfg.walkSpeed * walk) / (run + walk) / 1000;
}
