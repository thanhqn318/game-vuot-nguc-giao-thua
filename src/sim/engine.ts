import { CHARACTERS, FOOT_HITBOX, RUN_RULES } from '../data/characters';
import { NIGHT30_M1 } from '../data/night30';
import { DAY_SCHEDULE, formatClock } from '../data/schedule';
import { getLevel, levelSizePx, tileCenterPx } from './level';
import { MetricSink } from './metrics';
import { controllerOf } from './state';
import { computeSafeCeiling, getMaskReductionAt, stepEnemies } from './stealth';
import { ActorState, Command, DebugOp, GameState, HeldInput, PhaseId } from './types';

/** Tick cố định 20 Hz (GDD 0, 5.9.1). */
export const TICK_MS = 50;

/**
 * Một bước mô phỏng. HÀM THUẦN theo nghĩa: kết quả chỉ phụ thuộc (state, commands).
 * Không đọc đồng hồ thật, không Math.random (dùng sim/rng.ts), không chạm Phaser/DOM.
 * `metrics` (tùy chọn) = nơi nhận sự kiện số đo T1–T5 (sim/metrics.ts); không ảnh hưởng kết quả.
 * `commands` = các lệnh có `tick === state.tick + 1`, theo thứ tự đến (SimSession lo việc này).
 */
export function stepSimulation(state: GameState, commands: Command[], metrics?: MetricSink): void {
  state.tick += 1;

  for (const cmd of commands) {
    applyCommand(state, cmd);
  }

  // Nhân vật do người chơi cầm: đi theo phím đang giữ. Nhân vật AI: T-004 (Theo / Chờ / Theo lịch).
  for (const p of Object.values(state.players)) {
    if (!p.actorId) continue;
    const actor = state.actors[p.actorId];
    if (actor.caughtNight30 || actor.inCellar) continue;
    moveActor(state, actor, p.input, TICK_MS);
  }

  stepEnemies(state, TICK_MS, metrics);

  // Giá trị suy ra cho HUD (đèn dầu, nhãn che −n) — tính cho cả 4 nhân vật.
  for (const actor of Object.values(state.actors)) {
    actor.maskReduction = getMaskReductionAt(state, actor.x, actor.y);
    actor.safeCeiling = computeSafeCeiling(state, actor.id);
  }

  advanceClock(state, TICK_MS);
}

function applyCommand(state: GameState, cmd: Command): void {
  if (cmd.type === 'debug') {
    applyDebug(state, cmd.op);
    return;
  }
  const player = state.players[cmd.playerId];
  if (!player) return;
  if (cmd.seq <= player.lastSeq) return; // trùng / cũ
  player.lastSeq = cmd.seq;

  switch (cmd.type) {
    case 'input':
      player.input = { ...cmd.input };
      break;
    case 'switch_actor': {
      // GDD 5.9.3: chỉ đổi sang nhân vật đang do AI giữ (chơi đơn: luôn được).
      const holder = controllerOf(state, cmd.actorId);
      if (holder !== null && holder !== player.id) {
        pushLog(state, 'switch', `${cmd.actorId} đang có người cầm.`);
        break;
      }
      player.actorId = cmd.actorId;
      player.input = { moveX: 0, moveY: 0, sneak: false, run: false, interact: false };
      break;
    }
    case 'skip_phase':
      // M1 chơi đơn: tua ngay. Online (cần mọi người Sẵn sàng — GDD 5.2): T-005.
      if (state.mode === 'solo') skipToNextPhase(state);
      else player.ready = true;
      break;
    case 'skill':
      // T-004/T-005: kỹ năng Q theo nhân vật đang cầm.
      break;
    case 'voice_level':
      player.voiceLevel = cmd.level;
      break;
  }
}

function applyDebug(state: GameState, op: DebugOp): void {
  switch (op.kind) {
    case 'teleport': {
      const a = state.actors[op.actorId];
      const p = tileCenterPx({ x: op.tx, y: op.ty });
      a.x = p.x;
      a.y = p.y;
      break;
    }
    case 'skip_phase':
      skipToNextPhase(state);
      break;
    case 'jump_phase':
      jumpToPhase(state, op.phase);
      break;
    case 'set_clock': {
      const def = DAY_SCHEDULE.find((p) => op.minutes >= p.startMinutes && op.minutes < p.endMinutes);
      if (!def) break;
      jumpToPhase(state, def.id);
      const frac = (op.minutes - def.startMinutes) / (def.endMinutes - def.startMinutes);
      state.phaseElapsedMs = Math.floor((frac * def.durationRealSec * 1000) / TICK_MS) * TICK_MS;
      state.clockMinutes = op.minutes;
      break;
    }
    case 'set': {
      const keys = op.path.split('.');
      let obj = state as unknown as Record<string, unknown>;
      for (let i = 0; i < keys.length - 1; i++) {
        const next = obj[keys[i]];
        if (typeof next !== 'object' || next === null) return;
        obj = next as Record<string, unknown>;
      }
      obj[keys[keys.length - 1]] = JSON.parse(JSON.stringify(op.value ?? null));
      break;
    }
  }
  pushLog(state, 'debug', `${op.kind}`);
}

function jumpToPhase(state: GameState, phase: PhaseId): void {
  state.phaseElapsedMs = 0;
  if (phase === 'night30_m1') {
    state.day = 30;
    state.phase = phase;
    state.clockMinutes = NIGHT30_M1.startMinutes;
    return;
  }
  const def = DAY_SCHEDULE.find((p) => p.id === phase);
  if (!def) return;
  state.phase = phase;
  state.clockMinutes = def.startMinutes;
}

function moveActor(state: GameState, actor: ActorState, input: HeldInput, dtMs: number): void {
  const dtSec = dtMs / 1000;
  const moving = input.moveX !== 0 || input.moveY !== 0;
  actor.sneaking = input.sneak;

  // Chạy: tối đa 2000 ms, hồi 3000 ms (số liệu: RUN_RULES trong data/characters.ts).
  if (input.run && !input.sneak && moving && actor.runCooldownMs <= 0) {
    actor.running = true;
    actor.runStaminaMs = Math.max(0, actor.runStaminaMs - dtMs);
    if (actor.runStaminaMs === 0) {
      actor.running = false;
      actor.runCooldownMs = RUN_RULES.cooldownMs;
    }
  } else {
    actor.running = false;
    if (actor.runCooldownMs > 0) {
      actor.runCooldownMs = Math.max(0, actor.runCooldownMs - dtMs);
      if (actor.runCooldownMs === 0) actor.runStaminaMs = RUN_RULES.maxStaminaMs;
    } else if (actor.runStaminaMs < RUN_RULES.maxStaminaMs) {
      actor.runStaminaMs = Math.min(RUN_RULES.maxStaminaMs, actor.runStaminaMs + dtMs * RUN_RULES.regenPerMs);
    }
  }

  if (!moving) return;

  const cfg = CHARACTERS[actor.id];
  const speed = actor.sneaking ? cfg.sneakSpeed : actor.running ? cfg.runSpeed : cfg.walkSpeed;
  let dx: number = input.moveX;
  let dy: number = input.moveY;
  if (dx !== 0 && dy !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }
  if (Math.abs(input.moveX) >= Math.abs(input.moveY)) {
    actor.dir = input.moveX < 0 ? 'left' : 'right';
  } else {
    actor.dir = input.moveY < 0 ? 'up' : 'down';
  }

  // TODO(T-004, gameplay-programmer): VA CHẠM TƯỜNG. Hiện chỉ kẹp trong biên bản đồ nên
  // nhân vật đi xuyên tường. Cài bằng sim/level.ts → rectHitsSolid(level, state, left, top,
  // FOOT_HITBOX.w, FOOT_HITBOX.h, canCrawl): dịch trục X, nếu chạm thì bỏ dịch X; rồi trục Y như vậy.
  // Tí qua ô `crawl` (ô thoáng) chỉ khi đang dùng kỹ năng Chui (1000 ms) — xem GDD 4.2.
  const level = getLevel(state.levelId);
  const size = levelSizePx(level);
  const halfW = FOOT_HITBOX.w / 2;
  const halfH = FOOT_HITBOX.h / 2;
  actor.x = clamp(actor.x + dx * speed * dtSec, halfW, size.w - halfW);
  actor.y = clamp(actor.y + dy * speed * dtSec, halfH, size.h - halfH);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function advanceClock(state: GameState, dtMs: number): void {
  state.phaseElapsedMs += dtMs;

  if (state.phase === 'night30_m1') {
    const elapsedSec = state.phaseElapsedMs / 1000;
    if (elapsedSec >= NIGHT30_M1.totalDurationSec && !state.night30Finished) {
      state.night30Finished = true;
      pushLog(state, 'night30', 'Kết thúc Đêm 30 rút gọn (90 s).');
    }
    return;
  }

  const idx = DAY_SCHEDULE.findIndex((p) => p.id === state.phase);
  if (idx === -1) return;
  const phaseDef = DAY_SCHEDULE[idx];
  const durationMs = phaseDef.durationRealSec * 1000;

  const progress = Math.min(1, state.phaseElapsedMs / durationMs);
  state.clockMinutes = phaseDef.startMinutes + (phaseDef.endMinutes - phaseDef.startMinutes) * progress;

  if (state.phaseElapsedMs >= durationMs) {
    state.phaseElapsedMs = 0;
    for (const p of Object.values(state.players)) p.ready = false;
    if (idx + 1 < DAY_SCHEDULE.length) {
      const next = DAY_SCHEDULE[idx + 1];
      state.phase = next.id;
      state.clockMinutes = next.startMinutes;
      for (const e of state.enemies) e.firstV3UsedThisPhase = false;
      pushLog(state, 'phase', `Chuyển sang ${next.label} (${formatClock(state.clockMinutes)}).`);
    } else {
      state.day = 30;
      state.phase = 'night30_m1';
      state.clockMinutes = NIGHT30_M1.startMinutes;
      pushLog(state, 'phase', 'Bước vào Đêm 30 rút gọn (90 s).');
    }
  }
}

/** Tua tới giai đoạn sau (nút Đợi / móc debug). Chỉ gọi từ trong sim hoặc debug. */
export function skipToNextPhase(state: GameState): void {
  if (state.phase === 'night30_m1') return;
  const idx = DAY_SCHEDULE.findIndex((p) => p.id === state.phase);
  if (idx === -1) return;
  state.phaseElapsedMs = DAY_SCHEDULE[idx].durationRealSec * 1000;
  advanceClock(state, 0);
}

export function pushLog(state: GameState, tag: string, message: string): void {
  state.logs.push({
    tick: state.tick,
    clockText: formatClock(state.clockMinutes),
    tag,
    message,
  });
  if (state.logs.length > 120) state.logs.shift();
}
