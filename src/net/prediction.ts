import { ACTOR_ORDER, CHARACTERS, MOVE_NOISE, RUN_RULES } from '../data/characters';
import { TICK_MS } from '../sim/engine';
import { getLevel } from '../sim/level';
import { ensureUnstuck, moveWithCollision } from '../sim/movement';
import { ActorId, ActorState, Dir, GameState, HeldInput, Vec2 } from '../sim/types';
import { NET_CONFIG } from './protocol';
import { PublicActorState, PublicEnemyState, PublicSnapshot } from './snapshot';

export interface PendingInputEntry {
  seq: number;
  actorId: ActorId;
  input: HeldInput;
}

export type ReconcileAction = 'none' | 'keep' | 'smooth' | 'snap';

export interface ReconcileReport {
  action: ReconcileAction;
  errPx: number;
  confirmedSeq: number;
  replayedCount: number;
  displayPos: Vec2;
  reconciledPos: Vec2;
}

export interface InterpolatedActorPose {
  id: ActorId;
  x: number;
  y: number;
  dir: Dir;
}

export interface InterpolatedEnemyPose {
  uid: string;
  x: number;
  y: number;
  angleDeg: number;
}

export interface InterpolatedFrame {
  sampleTimeMs: number;
  actors: Partial<Record<ActorId, InterpolatedActorPose>>;
  enemies: Record<string, InterpolatedEnemyPose>;
}

/**
 * Dự đoán một bước di chuyển cục bộ (20 Hz, `dtMs = 50`) bằng chính hàm va chạm thuần
 * `ensureUnstuck` + `moveWithCollision` và tham số từ `CHARACTERS` / `RUN_RULES`.
 * Khớp 1:1 logic `movePlayerActor` trong `src/sim/engine.ts`.
 */
export function predictPlayerActorStep(
  collisionState: GameState,
  actor: Pick<
    ActorState,
    | 'id'
    | 'x'
    | 'y'
    | 'dir'
    | 'sneaking'
    | 'running'
    | 'runStaminaMs'
    | 'runCooldownMs'
    | 'noiseLevel'
    | 'crawl'
    | 'busyActionId'
    | 'inCellar'
    | 'caughtNight30'
    | 'escort'
  >,
  input: HeldInput,
  dtMs = TICK_MS
): void {
  if (actor.caughtNight30 || actor.inCellar || actor.escort || actor.crawl || actor.busyActionId) {
    return;
  }

  const level = getLevel(collisionState.levelId);
  ensureUnstuck(level, collisionState, actor);

  const dtSec = dtMs / 1000;
  const moving = input.moveX !== 0 || input.moveY !== 0;
  actor.sneaking = input.sneak;

  if (input.run && !input.sneak && moving && actor.runCooldownMs <= 0) {
    actor.running = true;
    actor.runStaminaMs = Math.max(0, actor.runStaminaMs - dtMs);
    if (actor.runStaminaMs === 0) {
      actor.runCooldownMs = RUN_RULES.cooldownMs;
    }
  } else {
    actor.running = false;
    if (actor.runCooldownMs > 0) {
      actor.runCooldownMs = Math.max(0, actor.runCooldownMs - dtMs);
      if (actor.runCooldownMs === 0) actor.runStaminaMs = RUN_RULES.maxStaminaMs;
    } else if (actor.runStaminaMs < RUN_RULES.maxStaminaMs) {
      actor.runStaminaMs = Math.min(RUN_RULES.maxStaminaMs, actor.runStaminaMs + dtMs * RUN_RULES.regenPerMs);
      if (RUN_RULES.maxStaminaMs - actor.runStaminaMs < 1e-6) {
        actor.runStaminaMs = RUN_RULES.maxStaminaMs;
      }
    }
  }

  if (!moving) {
    actor.noiseLevel = MOVE_NOISE.idle;
    return;
  }

  const cfg = CHARACTERS[actor.id];
  const speed = actor.sneaking ? cfg.sneakSpeed : actor.running ? cfg.runSpeed : cfg.walkSpeed;
  let dx = input.moveX * speed * dtSec;
  let dy = input.moveY * speed * dtSec;
  if (input.moveX !== 0 && input.moveY !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }

  if (Math.abs(input.moveX) >= Math.abs(input.moveY)) {
    actor.dir = input.moveX < 0 ? 'left' : 'right';
  } else {
    actor.dir = input.moveY < 0 ? 'up' : 'down';
  }

  const singleAxis = input.moveX === 0 || input.moveY === 0;
  const res = moveWithCollision(collisionState, actor, dx, dy, singleAxis);
  if (res.movedDist <= 1e-4) actor.noiseLevel = MOVE_NOISE.idle;
  else if (actor.sneaking) actor.noiseLevel = MOVE_NOISE.sneak;
  else if (actor.running) actor.noiseLevel = MOVE_NOISE.run;
  else actor.noiseLevel = MOVE_NOISE.walk;
}

/**
 * Bộ dự đoán di chuyển cục bộ & đối chiếu (`reconcile`) cho nhân vật máy khách đang cầm (§2.3):
 * - Lưu `pendingInputs` (`seq > lastConfirmedSeq`) khi gửi `input`.
 * - Khi nhận snapshot: bỏ lệnh `<= lastSeq`, đặt lại về `(snapshot.actor.x, y)` rồi replay phần còn lại.
 * - Sai số `<= 2 px`: giữ nguyên; `2..16 px`: kéo mượt 100 ms; `> 16 px`: snap ngay.
 */
export class ClientPredictor {
  private pendingInputs: PendingInputEntry[] = [];
  private lastConfirmedSeq = 0;
  private initialized = false;
  private predictedActorId: ActorId | null = null;
  private predictedState: PublicActorState | null = null;

  private displayX = 0;
  private displayY = 0;
  private offsetX = 0;
  private offsetY = 0;
  private smoothDurationMs = NET_CONFIG.PREDICTION_SMOOTH_MS;
  private smoothElapsedMs = 0;
  private smoothing = false;

  reset(actorState?: PublicActorState | null): void {
    this.pendingInputs = [];
    this.lastConfirmedSeq = 0;
    this.smoothing = false;
    this.smoothElapsedMs = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    if (actorState) {
      this.initialized = true;
      this.predictedActorId = actorState.id;
      this.predictedState = { ...actorState };
      this.displayX = actorState.x;
      this.displayY = actorState.y;
    } else {
      this.initialized = false;
      this.predictedActorId = null;
      this.predictedState = null;
      this.displayX = 0;
      this.displayY = 0;
    }
  }

  get pendingCount(): number {
    return this.pendingInputs.length;
  }

  get confirmedSeq(): number {
    return this.lastConfirmedSeq;
  }

  get currentDisplayPos(): Vec2 {
    return { x: this.displayX, y: this.displayY };
  }

  get currentPredictedPos(): Vec2 | null {
    return this.predictedState ? { x: this.predictedState.x, y: this.predictedState.y } : null;
  }

  /**
   * Ghi nhận 1 tick input cục bộ (`dt = 50 ms`) và dự đoán vị trí mới ngay lập tức.
   * Không dự đoán các lệnh rời rạc (`unlock`, `craft`, `handoff_bars`, `h3_vote`...).
   */
  recordLocalInput(
    seq: number,
    actorId: ActorId | null,
    input: HeldInput,
    collisionState: GameState
  ): Vec2 | null {
    if (!actorId) return null;
    if (this.predictedActorId !== actorId || !this.predictedState) {
      const base = collisionState.actors[actorId];
      if (!base) return null;
      this.predictedActorId = actorId;
      this.predictedState = { ...base };
      this.displayX = base.x;
      this.displayY = base.y;
      this.offsetX = 0;
      this.offsetY = 0;
      this.smoothing = false;
      this.initialized = true;
    }

    if (seq > this.lastConfirmedSeq) {
      this.pendingInputs.push({
        seq,
        actorId,
        input: { ...input },
      });
    }

    predictPlayerActorStep(collisionState, this.predictedState, input, TICK_MS);
    this.updateDisplayFromPredicted();
    return { x: this.displayX, y: this.displayY };
  }

  /**
   * Đối chiếu trạng thái dự đoán với snapshot từ chủ phòng.
   */
  reconcile(
    snapshot: PublicSnapshot,
    myActorId: ActorId | null,
    collisionState: GameState
  ): ReconcileReport {
    this.lastConfirmedSeq = Math.max(this.lastConfirmedSeq, snapshot.lastSeq);
    this.pendingInputs = this.pendingInputs.filter((p) => p.seq > this.lastConfirmedSeq);

    if (!myActorId || !snapshot.actors[myActorId]) {
      this.reset(null);
      return {
        action: 'none',
        errPx: 0,
        confirmedSeq: this.lastConfirmedSeq,
        replayedCount: 0,
        displayPos: { x: 0, y: 0 },
        reconciledPos: { x: 0, y: 0 },
      };
    }

    const authActor = snapshot.actors[myActorId];
    if (!this.initialized || this.predictedActorId !== myActorId) {
      this.reset(authActor);
      return {
        action: 'snap',
        errPx: 0,
        confirmedSeq: this.lastConfirmedSeq,
        replayedCount: 0,
        displayPos: { x: this.displayX, y: this.displayY },
        reconciledPos: { x: authActor.x, y: authActor.y },
      };
    }

    const prevDisplayX = this.displayX;
    const prevDisplayY = this.displayY;

    // Đặt về vị trí chuẩn của host rồi replay các lệnh chưa xác nhận
    const simActor: PublicActorState = {
      ...authActor,
      crawl: authActor.crawl ? { ...authActor.crawl } : null,
      escort: authActor.escort ? { ...authActor.escort } : null,
    };

    // Đồng bộ vật cản từ snapshot để replay va chạm chính xác
    collisionState.levelId = snapshot.levelId;
    collisionState.tileOverrides = { ...snapshot.tileOverrides };
    collisionState.cratePositions = { ...snapshot.cratePositions };

    let replayedCount = 0;
    if (!snapshot.h3Active && !snapshot.night30Finished) {
      for (const entry of this.pendingInputs) {
        if (entry.actorId !== myActorId) continue;
        predictPlayerActorStep(collisionState, simActor, entry.input, TICK_MS);
        replayedCount++;
      }
    }

    this.predictedState = simActor;
    const errPx = Math.hypot(simActor.x - prevDisplayX, simActor.y - prevDisplayY);

    let action: ReconcileAction;
    if (errPx <= NET_CONFIG.PREDICTION_KEEP_ERR_PX) {
      // <= 2 px: giữ nguyên vị trí hiển thị (không giật)
      action = 'keep';
      this.offsetX = prevDisplayX - simActor.x;
      this.offsetY = prevDisplayY - simActor.y;
      this.smoothing = false;
      this.smoothElapsedMs = 0;
      this.displayX = prevDisplayX;
      this.displayY = prevDisplayY;
    } else if (errPx <= NET_CONFIG.PREDICTION_SMOOTH_MAX_PX) {
      // 2..16 px: kéo mượt về vị trí đúng trong 100 ms
      action = 'smooth';
      this.offsetX = prevDisplayX - simActor.x;
      this.offsetY = prevDisplayY - simActor.y;
      this.smoothing = true;
      this.smoothDurationMs = NET_CONFIG.PREDICTION_SMOOTH_MS;
      this.smoothElapsedMs = 0;
      this.displayX = prevDisplayX;
      this.displayY = prevDisplayY;
    } else {
      // > 16 px: snap ngay (bị dẫn về khu hợp lệ, chui ô thoáng, teleport pha)
      action = 'snap';
      this.offsetX = 0;
      this.offsetY = 0;
      this.smoothing = false;
      this.smoothElapsedMs = 0;
      this.displayX = simActor.x;
      this.displayY = simActor.y;
    }

    return {
      action,
      errPx,
      confirmedSeq: this.lastConfirmedSeq,
      replayedCount,
      displayPos: { x: this.displayX, y: this.displayY },
      reconciledPos: { x: simActor.x, y: simActor.y },
    };
  }

  /** Cập nhật vị trí hiển thị mượt theo `dtMs` khung hình render. */
  stepVisual(dtMs: number): Vec2 {
    if (!this.predictedState) return { x: this.displayX, y: this.displayY };
    if (this.smoothing) {
      this.smoothElapsedMs = Math.min(this.smoothDurationMs, this.smoothElapsedMs + Math.max(0, dtMs));
      const t = this.smoothDurationMs > 0 ? this.smoothElapsedMs / this.smoothDurationMs : 1;
      const remain = 1 - t;
      this.displayX = this.predictedState.x + this.offsetX * remain;
      this.displayY = this.predictedState.y + this.offsetY * remain;
      if (t >= 1) {
        this.smoothing = false;
        this.offsetX = 0;
        this.offsetY = 0;
      }
    } else {
      this.updateDisplayFromPredicted();
    }
    return { x: this.displayX, y: this.displayY };
  }

  private updateDisplayFromPredicted(): void {
    if (!this.predictedState) return;
    this.displayX = this.predictedState.x + this.offsetX;
    this.displayY = this.predictedState.y + this.offsetY;
  }
}

interface BufferedSnapshot {
  timeMs: number;
  actors: Record<ActorId, { x: number; y: number; dir: Dir }>;
  enemies: Record<string, { x: number; y: number; angleDeg: number }>;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngleDeg(a: number, b: number, t: number): number {
  let diff = ((b - a + 540) % 360) - 180;
  return (a + diff * t + 360) % 360;
}

/**
 * Buffer nội suy tuyến tính (`interpDelayMs = 100 ms`) cho các nhân vật khác và đối thủ (§2.3).
 */
export class EntityInterpolator {
  private buffer: BufferedSnapshot[] = [];
  private readonly maxSnapshots: number;
  private readonly interpDelayMs: number;

  constructor(opts?: { maxSnapshots?: number; interpDelayMs?: number }) {
    this.maxSnapshots = opts?.maxSnapshots ?? 8;
    this.interpDelayMs = opts?.interpDelayMs ?? NET_CONFIG.INTERP_DELAY_MS;
  }

  clear(): void {
    this.buffer = [];
  }

  get size(): number {
    return this.buffer.length;
  }

  pushSnapshot(snapshot: PublicSnapshot, receivedAtMs: number): void {
    const actors = {} as Record<ActorId, { x: number; y: number; dir: Dir }>;
    for (const aid of ACTOR_ORDER) {
      const a = snapshot.actors[aid];
      if (a) actors[aid] = { x: a.x, y: a.y, dir: a.dir };
    }
    const enemies: Record<string, { x: number; y: number; angleDeg: number }> = {};
    for (const e of snapshot.enemies) {
      enemies[e.uid] = { x: e.x, y: e.y, angleDeg: e.angleDeg };
    }

    const entry: BufferedSnapshot = { timeMs: receivedAtMs, actors, enemies };
    if (this.buffer.length > 0 && receivedAtMs <= this.buffer[this.buffer.length - 1].timeMs) {
      // Giữ thứ tự thời gian tăng dần
      entry.timeMs = this.buffer[this.buffer.length - 1].timeMs + 1;
    }
    this.buffer.push(entry);
    while (this.buffer.length > this.maxSnapshots) {
      this.buffer.shift();
    }
  }

  /** Lấy khung nội suy tại `renderTimeMs - interpDelayMs`. */
  sample(renderTimeMs: number, excludeActorId: ActorId | null = null): InterpolatedFrame | null {
    if (this.buffer.length === 0) return null;
    const targetTime = renderTimeMs - this.interpDelayMs;

    if (this.buffer.length === 1 || targetTime <= this.buffer[0].timeMs) {
      return this.fromSingle(this.buffer[0], targetTime, excludeActorId);
    }

    const last = this.buffer[this.buffer.length - 1];
    if (targetTime >= last.timeMs) {
      return this.fromSingle(last, targetTime, excludeActorId);
    }

    let prev = this.buffer[0];
    let next = last;
    for (let i = 0; i < this.buffer.length - 1; i++) {
      if (this.buffer[i].timeMs <= targetTime && targetTime <= this.buffer[i + 1].timeMs) {
        prev = this.buffer[i];
        next = this.buffer[i + 1];
        break;
      }
    }

    const span = Math.max(1e-6, next.timeMs - prev.timeMs);
    const alpha = Math.max(0, Math.min(1, (targetTime - prev.timeMs) / span));

    const actors: Partial<Record<ActorId, InterpolatedActorPose>> = {};
    for (const aid of ACTOR_ORDER) {
      if (aid === excludeActorId) continue;
      const a0 = prev.actors[aid];
      const a1 = next.actors[aid];
      if (!a0 && !a1) continue;
      if (!a0) {
        actors[aid] = { id: aid, ...a1 };
      } else if (!a1) {
        actors[aid] = { id: aid, ...a0 };
      } else {
        actors[aid] = {
          id: aid,
          x: lerp(a0.x, a1.x, alpha),
          y: lerp(a0.y, a1.y, alpha),
          dir: alpha >= 0.5 ? a1.dir : a0.dir,
        };
      }
    }

    const enemies: Record<string, InterpolatedEnemyPose> = {};
    const uids = new Set([...Object.keys(prev.enemies), ...Object.keys(next.enemies)]);
    for (const uid of uids) {
      const e0 = prev.enemies[uid];
      const e1 = next.enemies[uid];
      if (!e0 && e1) {
        enemies[uid] = { uid, ...e1 };
      } else if (e0 && !e1) {
        enemies[uid] = { uid, ...e0 };
      } else if (e0 && e1) {
        enemies[uid] = {
          uid,
          x: lerp(e0.x, e1.x, alpha),
          y: lerp(e0.y, e1.y, alpha),
          angleDeg: lerpAngleDeg(e0.angleDeg, e1.angleDeg, alpha),
        };
      }
    }

    return { sampleTimeMs: targetTime, actors, enemies };
  }

  private fromSingle(
    snap: BufferedSnapshot,
    sampleTimeMs: number,
    excludeActorId: ActorId | null
  ): InterpolatedFrame {
    const actors: Partial<Record<ActorId, InterpolatedActorPose>> = {};
    for (const aid of ACTOR_ORDER) {
      if (aid === excludeActorId) continue;
      const a = snap.actors[aid];
      if (a) actors[aid] = { id: aid, ...a };
    }
    const enemies: Record<string, InterpolatedEnemyPose> = {};
    for (const [uid, e] of Object.entries(snap.enemies)) {
      enemies[uid] = { uid, ...e };
    }
    return { sampleTimeMs, actors, enemies };
  }
}

export function copyPublicEnemyToState(target: GameState['enemies'][number], pe: PublicEnemyState): void {
  target.x = pe.x;
  target.y = pe.y;
  target.angleDeg = pe.angleDeg;
  target.alertState = pe.alertState;
  target.stateTimerMs = pe.stateTimerMs;
  target.investigateTarget = pe.investigateTarget;
  target.watchActor = pe.watchActor;
  target.bubble = pe.bubble;
  target.returning = pe.returning;
  target.chaseTargetActorId = pe.chaseTargetActorId;
  target.chaseRemainingMs = pe.chaseRemainingMs;
}
