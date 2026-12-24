import { ACTOR_ORDER, CHARACTERS, MOVE_NOISE, WHISTLE_RULES } from '../data/characters';
import { earsRangeTiles, ENEMY_STATS, GUARD_POST, NOISE_REACT, PATROL } from '../data/enemies';
import { ITEMS } from '../data/items';
import { M1_NIGHT30 } from '../data/levelsM1';
import { NIGHT30_M1 } from '../data/night30';
import { DAY_SCHEDULE } from '../data/schedule';
import { SUSPICION } from '../data/suspicion';
import { VOICE_PARAMS } from '../data/voice';
import { LogFn, sendToCellar, triggerCaughtAction, triggerForbiddenSeen } from './interact';
import { stepSuspectOffRoute } from './full/informer';
import { startSuspectReport } from './storyEvents';
import {
  countObstaclesOnRay,
  findZoneAtPx,
  getLevel,
  LevelDef,
  pxToTile,
  RayObstacles,
  TILE,
  tileCenterPx,
  tileDefAt,
} from './level';
import { MetricSink } from './metrics';
import { moveWithCollision } from './movement';
import { isNight30Quiet } from './night30';
import { nextRandom } from './rng';
import { controllerOf } from './state';
import { ActorId, ActorState, EnemyState, GameState, PlayerId, PlayerSlot, Vec2, VoiceLevel } from './types';
import { canSee, enemyVisionRangePx, hasLineOfSight, isEnemyDisabled } from './vision';
import {
  clampSuspicion,
  getActorZone,
  getMaskReductionAt,
  isActorEligibleForDetection,
  isDoingForbiddenAction,
} from './zones';

export { getActorZone, getMaskReductionAt };

export function voiceObstacleMultiplier(leff: VoiceLevel, obs: RayObstacles, sleepMul: number): number {
  if (leff <= 0) return 0;
  if (obs.stone >= VOICE_PARAMS.obstacle.muteStoneWalls) return 0;
  const stoneMul = obs.stone === 1 ? (leff >= 3 ? VOICE_PARAMS.earsMul.stoneV3 : 0) : 1;
  if (stoneMul <= 0) return 0;
  return (
    stoneMul *
    sleepMul *
    Math.pow(VOICE_PARAMS.earsMul.wood, obs.wood) *
    Math.pow(VOICE_PARAMS.earsMul.bars, obs.bars)
  );
}

function isVoiceLevelSafe(state: GameState, level: LevelDef, actor: ActorState, voiceLv: VoiceLevel, che: number, sleepMul: number): boolean {
  const leff = Math.max(0, voiceLv - che) as VoiceLevel;
  if (leff <= 0) return true;
  for (const enemy of state.enemies) {
    if (isEnemyDisabled(enemy)) continue; // T-039: đang bị Ăn nói / Vật ngã → không nghe
    const baseTiles = earsRangeTiles(enemy.kind, 'V', leff, state.isM1);
    if (baseTiles <= 0) continue;
    const obs = countObstaclesOnRay(level, state, actor.x, actor.y, enemy.x, enemy.y);
    const effRange = baseTiles * voiceObstacleMultiplier(leff, obs, sleepMul);
    if (effRange <= 0) continue;
    const distTiles = Math.hypot(actor.x - enemy.x, actor.y - enemy.y) / TILE;
    if (distTiles <= effRange + VOICE_PARAMS.ceiling.marginTiles) {
      return false;
    }
  }
  return true;
}

function isNearCaiHuaH3(
  state: GameState,
  level: LevelDef,
  actor: ActorState,
  voiceLv: VoiceLevel,
  sleepMul: number,
  marginTiles: number
): boolean {
  if (!state.h3State.active || voiceLv <= 0) return false;
  const caiHua = state.enemies.find((e) => e.uid === 'cai_hua_h3' || e.kind === 'cai_hua');
  if (!caiHua) return false;
  const baseTiles = earsRangeTiles(caiHua.kind, 'V', voiceLv, state.isM1);
  if (baseTiles <= 0) return false;
  const obs = countObstaclesOnRay(level, state, actor.x, actor.y, caiHua.x, caiHua.y);
  const effRange = baseTiles * voiceObstacleMultiplier(voiceLv, obs, sleepMul);
  if (effRange <= 0) return false;
  const distTiles = Math.hypot(actor.x - caiHua.x, actor.y - caiHua.y) / TILE;
  return distTiles <= effRange + marginTiles;
}

/**
 * Trần an toàn v1.4 (GDD §5.8.3 C4): tính cả `safeRaw` (trần thật 0..3) và `safeCeiling` (`safeShown`).
 */
export function computeSafeCeilingState(
  state: GameState,
  actorId: ActorId
): { raw: VoiceLevel; shown: VoiceLevel } {
  const actor = state.actors[actorId];
  const level = getLevel(state.levelId);
  const zone = getActorZone(state, actor.x, actor.y, actor.id);
  const zoneAt = findZoneAtPx(level, actor.x, actor.y);
  const phaseDef = DAY_SCHEDULE.find((p) => p.id === state.phase);
  // T-038 #5: đêm 28–29 (`night`) là giờ ngủ — tầm nghe ×1,5 như stepEnemies, và V1 không mặc nhiên an toàn.
  const isSleepPhase = Boolean(phaseDef?.isSleepHours) || state.phase === 'night';
  const sleepMul = isSleepPhase ? VOICE_PARAMS.earsMul.sleep : 1;
  const che = getMaskReductionAt(state, actor.x, actor.y);
  const fireworksOn = state.phase === 'night30_m1' && che >= VOICE_PARAMS.ceiling.maxShownFireworks;

  const isH3aQuiet =
    state.isM1 &&
    state.phase === 'night30_m1' &&
    state.h3Choice === 'a' &&
    !state.night30ConfessorReleased &&
    zoneAt?.id === 'buong_nam';
  const nearCaiHuaH3 = isNearCaiHuaH3(
    state,
    level,
    actor,
    Math.max(0, 2 - che) as VoiceLevel,
    sleepMul,
    VOICE_PARAMS.ceiling.marginTiles
  );
  const mustBeSilent = Boolean(phaseDef?.mustBeSilent) || nearCaiHuaH3 || (isH3aQuiet && !fireworksOn);

  let raw: VoiceLevel = 0;
  if (mustBeSilent) {
    raw = 1;
  } else {
    for (const candidate of [3, 2, 1, 0] as const) {
      if (isVoiceLevelSafe(state, level, actor, candidate, che, sleepMul)) {
        raw = candidate;
        break;
      }
    }
    const isDaytime = !isSleepPhase && state.phase !== 'night30_m1';
    if (isDaytime && zone.kind === 'valid' && raw < 1) {
      raw = 1;
    }
  }

  const capShown: VoiceLevel = fireworksOn
    ? VOICE_PARAMS.ceiling.maxShownFireworks
    : che >= 2
      ? VOICE_PARAMS.ceiling.maxShownStrongMask
      : VOICE_PARAMS.ceiling.maxShown;

  const shown = Math.min(raw, capShown) as VoiceLevel;
  return { raw, shown };
}

export function computeSafeCeiling(state: GameState, actorId: ActorId): VoiceLevel {
  return computeSafeCeilingState(state, actorId).shown;
}

export interface VoiceInvestigateMeta {
  speakerPlayerId: PlayerId | null;
  speakerActorId: ActorId | null;
  voiceLevel: VoiceLevel | null;
  distTiles: number | null;
  inMask: boolean;
}

function clampNight30EnemyTarget(state: GameState, point: Vec2): Vec2 {
  const targetPt = { x: point.x, y: point.y };
  if (state.isM1 && state.phase === 'night30_m1') {
    const z = findZoneAtPx(getLevel(state.levelId), targetPt.x, targetPt.y);
    if (z?.id === 'mai_thap' || (z?.id === 'buong_nam' && !state.night30ConfessorReleased)) {
      const sanClosest = tileCenterPx(M1_NIGHT30.enemies[0].at);
      return { x: sanClosest.x, y: Math.max(sanClosest.y, targetPt.y) };
    }
  }
  return targetPt;
}

/** Bắt đầu Đi xem tới `point` (dùng chung cho N2, Huýt sáo T-005, giọng T-010 — T-004 §6). */
export function startInvestigate(
  state: GameState,
  enemy: EnemyState,
  point: Vec2,
  reason: 'noise_n2' | 'whistle' | 'voice',
  voiceMeta?: VoiceInvestigateMeta,
  metrics?: MetricSink
): void {
  if (isEnemyDisabled(enemy)) return; // T-039: lính đang bị Ăn nói / Vật ngã không đi xem
  if (enemy.alertState !== 'investigate' && !enemy.returning) {
    enemy.leaveOrigin = { x: enemy.x, y: enemy.y };
    if (enemy.kind !== 'guard_post') enemy.savedAngleDeg = enemy.angleDeg;
    enemy.returnTrail = [{ x: enemy.x, y: enemy.y }];
  }

  // Đêm 30 K1: lính đuổi/đi xem tới ô đi được gần nhất, không đi vào mái thấp hay buồng nam khóa
  const targetPt = enemy.kind === 'guard_post' ? { x: point.x, y: point.y } : clampNight30EnemyTarget(state, point);

  const origin = enemy.kind === 'guard_post' ? enemy.postOrigin : enemy.leaveOrigin ?? { x: enemy.x, y: enemy.y };
  const maxPx =
    (enemy.kind === 'guard_post' ? NOISE_REACT.postMaxLeaveTiles : NOISE_REACT.patrolMaxLeaveTiles) * TILE;
  const dx = targetPt.x - origin.x;
  const dy = targetPt.y - origin.y;
  const dist = Math.hypot(dx, dy);
  const clamped =
    dist > maxPx && dist > 1e-6
      ? { x: origin.x + (dx / dist) * maxPx, y: origin.y + (dy / dist) * maxPx }
      : { x: targetPt.x, y: targetPt.y };

  enemy.alertState = 'investigate';
  enemy.returning = false;
  enemy.investigateTarget = clamped;
  enemy.investigateReason = reason;
  enemy.investigateSpeakerActorId = voiceMeta?.speakerActorId ?? null;
  enemy.investigateSpeakerPlayerId = voiceMeta?.speakerPlayerId ?? null;
  enemy.investigateInMask = Boolean(voiceMeta?.inMask);
  enemy.stateTimerMs = 0;
  enemy.stuckMs = 0;
  enemy.stuckCheckDist = PATROL.stuckDistUnset;

  if (reason === 'voice') {
    metrics?.(state, {
      kind: 'voice_investigate_start',
      guardId: enemy.uid,
      speakerPlayerId: voiceMeta?.speakerPlayerId ?? null,
      speakerActorId: voiceMeta?.speakerActorId ?? null,
      voiceLevel: voiceMeta?.voiceLevel ?? null,
      distTiles: voiceMeta?.distTiles ?? null,
      inMask: Boolean(voiceMeta?.inMask),
    });
  }
}

/** Kỹ năng Q của Tí Sáo: Huýt sáo dụ lính (T-005 §7.5). */
export function performWhistle(state: GameState, actor: ActorState): boolean {
  if (
    actor.skillCooldownMs > 0 ||
    actor.crawl !== null ||
    actor.busyActionId !== null ||
    actor.escort !== null ||
    actor.inCellar
  ) {
    return false;
  }

  const level = getLevel(state.levelId);
  const phaseDef = DAY_SCHEDULE.find((p) => p.id === state.phase);
  const isSleep = Boolean(phaseDef?.isSleepHours) || state.phase === 'night30_m1';
  const sleepMul = isSleep ? VOICE_PARAMS.earsMul.sleep : 1;

  actor.skillCooldownMs = CHARACTERS.ti_sao.skillCooldownMs;
  actor.noiseLevel = MOVE_NOISE.run;
  actor.bubble = { text: 'Huýt!', remainingMs: NOISE_REACT.turnMs };

  let nearest: EnemyState | null = null;
  let nearestDist = Infinity;

  for (const enemy of state.enemies) {
    if (enemy.kind === 'scarecrow' || enemy.kind === 'searchlight' || isEnemyDisabled(enemy)) continue;
    const obs = countObstaclesOnRay(level, state, actor.x, actor.y, enemy.x, enemy.y);
    if (obs.stone >= 1) continue;
    const effRange =
      WHISTLE_RULES.rangeTiles * sleepMul * Math.pow(VOICE_PARAMS.earsMul.bars, obs.bars);
    const distPx = Math.hypot(actor.x - enemy.x, actor.y - enemy.y);
    if (distPx / TILE > effRange + 1e-6) continue;

    if (enemy.alertState !== 'investigate' && !enemy.returning) {
      if (enemy.alertState !== 'pause' && enemy.kind !== 'guard_post') {
        enemy.savedAngleDeg = enemy.angleDeg;
      }
      enemy.alertState = 'pause';
      enemy.stateTimerMs = WHISTLE_RULES.allTurnMs;
      enemy.angleDeg = (Math.atan2(actor.y - enemy.y, actor.x - enemy.x) * 180) / Math.PI;
    }

    if (distPx < nearestDist) {
      nearestDist = distPx;
      nearest = enemy;
    }
  }

  if (nearest) {
    startInvestigate(state, nearest, { x: actor.x, y: actor.y }, 'whistle');
  }
  return true;
}

/**
 * T-039: một tiếng động tại điểm (x, y), mức N1–N3 (vd. Vật ngã = N2), cùng phép nghe với tiếng bước
 * (`processFootstepNoise`): bảng tai N, tường đá chặn, song ×0,5, giờ ngủ ×1,5, trừ vùng che tại điểm phát.
 * N2+ → lính nghe được đi xem; N1 → quay mặt. Lính đang bị Ăn nói / Vật ngã không nghe.
 */
export function emitNoiseAt(state: GameState, x: number, y: number, noise: 1 | 2 | 3): void {
  const eff = Math.max(0, noise - getMaskReductionAt(state, x, y));
  if (eff < 1) return;
  const lv = (eff >= 3 ? 3 : eff >= 2 ? 2 : 1) as 1 | 2 | 3;
  const phaseDef = DAY_SCHEDULE.find((p) => p.id === state.phase);
  const sleepMul =
    phaseDef?.isSleepHours || state.phase === 'night' || state.phase === 'night30' ? VOICE_PARAMS.earsMul.sleep : 1;
  const level = getLevel(state.levelId);
  for (const enemy of state.enemies) {
    if (isEnemyDisabled(enemy) || enemy.kind === 'searchlight' || enemy.kind === 'scarecrow') continue;
    const baseTiles = earsRangeTiles(enemy.kind, 'N', lv, state.isM1);
    if (baseTiles <= 0) continue;
    const obs = countObstaclesOnRay(level, state, x, y, enemy.x, enemy.y);
    if (obs.stone >= 1) continue;
    const rangeTiles = baseTiles * sleepMul * Math.pow(VOICE_PARAMS.earsMul.bars, obs.bars);
    const distTiles = Math.hypot(x - enemy.x, y - enemy.y) / TILE;
    if (distTiles > rangeTiles + 1e-6) continue;
    if (lv >= 2) {
      startInvestigate(state, enemy, { x, y }, 'noise_n2');
    } else if (enemy.alertState !== 'investigate' && !enemy.returning) {
      if (enemy.alertState !== 'pause' && enemy.kind !== 'guard_post') enemy.savedAngleDeg = enemy.angleDeg;
      enemy.alertState = 'pause';
      enemy.stateTimerMs = NOISE_REACT.turnMs;
      enemy.angleDeg = (Math.atan2(y - enemy.y, x - enemy.x) * 180) / Math.PI;
    }
  }
}

export function stepEnemies(
  state: GameState,
  dtMs: number,
  metrics?: MetricSink,
  log?: LogFn
): void {
  const dtSec = dtMs / 1000;
  const phaseDef = DAY_SCHEDULE.find((p) => p.id === state.phase);
  const isNight =
    Boolean(phaseDef?.isSleepHours) ||
    state.phase === 'night' ||
    state.phase === 'night30_m1' ||
    state.phase === 'night30';
  const sleepMul =
    phaseDef?.isSleepHours || state.phase === 'night' || state.phase === 'night30'
      ? VOICE_PARAMS.earsMul.sleep
      : 1;
  const level = getLevel(state.levelId);

  for (const actor of Object.values(state.actors)) {
    const z = getActorZone(state, actor.x, actor.y, actor.id).kind;
    if (z !== 'forbidden') actor.forbiddenPenaltyGiven = false;
  }

  for (const enemy of state.enemies) {
    if (enemy.voiceInvestigateCooldownMs > 0) {
      enemy.voiceInvestigateCooldownMs = Math.max(0, enemy.voiceInvestigateCooldownMs - dtMs);
    }
    if (enemy.voiceTurnCooldownMs > 0) {
      enemy.voiceTurnCooldownMs = Math.max(0, enemy.voiceTurnCooldownMs - dtMs);
    }
    if (enemy.bubble) {
      enemy.bubble.remainingMs = Math.max(0, enemy.bubble.remainingMs - dtMs);
      if (enemy.bubble.remainingMs === 0) enemy.bubble = null;
    }
    updateEnemyMotion(state, level, enemy, dtMs, dtSec, metrics, log);
  }

  // Hai lượt xét nhìn: (1) có người cầm hoặc Chờ; (2) Theo nếu người dẫn bị seen
  const seenLeaders = new Set<ActorId>();
  const seenByGuard = new Set<ActorId>();
  const seenBySuspect = new Set<ActorId>();
  const actorIds = Object.keys(state.actors) as ActorId[];

  const evalActorAgainstAllEnemies = (actorId: ActorId, leadersArg?: Set<ActorId>) => {
    const eligible = isActorEligibleForDetection(state, actorId, leadersArg);
    const actor = state.actors[actorId];
    for (const enemy of state.enemies) {
      if (isEnemyDisabled(enemy)) {
        // T-039: nón nhìn và khóe mắt tắt NGAY (không giữ "đã thấy" thêm 1000 ms).
        clearSight(enemy, actorId);
        continue;
      }
      if (!eligible) {
        if (controllerOf(state, actorId) === null && actor.aiMode !== 'follow') {
          clearSight(enemy, actorId);
        } else if (actor.aiMode === 'follow') {
          clearSight(enemy, actorId);
        }
        continue;
      }

      const coneSeen = evaluateSight(state, enemy, actorId, dtMs);
      const periphSeen = evaluatePeripheral(state, enemy, actorId, dtMs);
      if (coneSeen || periphSeen) {
        seenLeaders.add(actorId);
        if (enemy.kind === 'suspect') {
          if (enemy.suspectId === state.chiDiemId && (enemy.alertState === 'idle' || enemy.alertState === 'suspicious')) {
            seenBySuspect.add(actorId);
          }
        } else {
          seenByGuard.add(actorId);
        }
      }
    }
  };

  // Lượt 1: người chơi cầm hoặc AI Chờ
  for (const actorId of actorIds) {
    const a = state.actors[actorId];
    if (controllerOf(state, actorId) !== null || a.aiMode === 'wait') {
      evalActorAgainstAllEnemies(actorId);
    } else if (a.aiMode !== 'follow') {
      for (const enemy of state.enemies) clearSight(enemy, actorId);
    }
  }

  // Lượt 2: AI Theo (chỉ bị xét khi người dẫn đang bị thấy)
  for (const actorId of actorIds) {
    const a = state.actors[actorId];
    if (controllerOf(state, actorId) === null && a.aiMode === 'follow') {
      evalActorAgainstAllEnemies(actorId, seenLeaders);
    }
  }

  // Nghi phạm thấy đồ cấm / việc cấm → ghi nhận flaggedForSearchToday cho Khám 17:00 + đi báo 20 s
  for (const actorId of seenBySuspect) {
    const actor = state.actors[actorId];
    const hasVisibleContraband = actor.bag.some((it) => ITEMS[it].contraband);
    if (hasVisibleContraband || isDoingForbiddenAction(state, actor)) {
      // T-045 #7: bản full chỉ đánh dấu khám 17:00 khi báo cáo XONG (đánh dấu lúc vừa thấy là lộ ngay ai là kẻ thật).
      if (state.isM1) actor.flaggedForSearchToday = true;
      startSuspectReport(
        state,
        state.chiDiemId,
        actor.id,
        hasVisibleContraband ? 'mang đồ cấm' : 'làm việc cấm',
        log
      );
    }
  }

  // Bắt quả tang (+30 + ngắt) và Nơi cấm (+40 + dẫn về 3 s)
  for (const actorId of seenByGuard) {
    const actor = state.actors[actorId];
    if (actor.inCellar || actor.escort) continue;
    if (isDoingForbiddenAction(state, actor)) {
      triggerCaughtAction(state, actor, log);
    }
    if (!actor.inCellar && !actor.escort) {
      const zk = getActorZone(state, actor.x, actor.y, actor.id).kind;
      if (zk === 'forbidden') {
        triggerForbiddenSeen(state, actor, log);
      }
    }
  }

  processFootstepNoise(state, level, isNight, sleepMul, seenLeaders);
  stepVoiceDetection(state, level, sleepMul, dtMs, metrics, log);

  if (state.herbPotsActive.length > 0) {
    for (const pot of state.herbPotsActive) {
      pot.remainingMs = Math.max(0, pot.remainingMs - dtMs);
    }
    state.herbPotsActive = state.herbPotsActive.filter((pot) => pot.remainingMs > 0);
  }
}

function clearSight(enemy: EnemyState, actorId: ActorId): void {
  const s = enemy.sight[actorId];
  s.exposureMs = 0;
  s.seen = false;
  s.lostMs = 0;
  enemy.peripheralExposure[actorId] = 0;
}

function evaluatePeripheral(state: GameState, enemy: EnemyState, actorId: ActorId, dtMs: number): boolean {
  if (enemy.kind !== 'guard_post' || enemy.alertState === 'investigate' || enemy.returning) {
    enemy.peripheralExposure[actorId] = 0;
    return false;
  }
  const actor = state.actors[actorId];
  if (!isDoingForbiddenAction(state, actor)) {
    enemy.peripheralExposure[actorId] = 0;
    return false;
  }
  const level = getLevel(state.levelId);
  const actorTile = pxToTile(actor.x, actor.y);
  const inCrawlTile = actor.crawl !== null && tileDefAt(level, state, actorTile.x, actorTile.y).crawl === true;
  const distToPoint = Math.hypot(actor.x - enemy.guardPoint.x, actor.y - enemy.guardPoint.y);
  const losOk =
    hasLineOfSight(state, enemy.x, enemy.y, actor.x, actor.y) ||
    (inCrawlTile &&
      actor.crawl !== null &&
      hasLineOfSight(state, enemy.x, enemy.y, actor.crawl.origX, actor.crawl.origY));
  if (distToPoint <= SUSPICION.peripheralTiles * TILE + 1e-6 && losOk) {
    enemy.peripheralExposure[actorId] += dtMs;
    if (enemy.peripheralExposure[actorId] >= SUSPICION.vision.nearMs) {
      enemy.sight[actorId].seen = true;
      return true;
    }
  } else {
    enemy.peripheralExposure[actorId] = 0;
  }
  return false;
}

function evaluateSight(state: GameState, enemy: EnemyState, actorId: ActorId, dtMs: number): boolean {
  const s = enemy.sight[actorId];
  const actor = state.actors[actorId];
  const visible = canSee(state, enemy, actorId);
  const range = enemyVisionRangePx(state, enemy);
  const dist = Math.hypot(actor.x - enemy.x, actor.y - enemy.y);
  const thresholdMs =
    dist <= range * SUSPICION.vision.nearFraction ? SUSPICION.vision.nearMs : SUSPICION.vision.farMs;

  if (visible) {
    s.lostMs = 0;
    let newlySeen = false;
    if (!s.seen) {
      s.exposureMs += dtMs;
      if (s.exposureMs >= thresholdMs) {
        s.seen = true;
        newlySeen = true;
      }
    }
    if (s.seen && enemy.kind !== 'suspect') {
      const zone = getActorZone(state, actor.x, actor.y, actor.id).kind;
      if (zone === 'suspicious') {
        const delta = newlySeen
          ? SUSPICION.seenSuspiciousInstant
          : SUSPICION.seenSuspiciousPerSec * (dtMs / 1000);
        actor.suspicion = Math.min(SUSPICION.max, actor.suspicion + delta);
        if (enemy.alertState === 'idle') enemy.alertState = 'suspicious';
      } else if (zone === 'forbidden') {
        if (enemy.alertState === 'idle' || enemy.alertState === 'suspicious') enemy.alertState = 'chase';
      }
    }
  } else {
    s.exposureMs = 0;
    if (s.seen) {
      s.lostMs += dtMs;
      if (s.lostMs >= SUSPICION.vision.lostResetMs) {
        s.seen = false;
        s.lostMs = 0;
      }
    }
  }

  return s.seen;
}

function processFootstepNoise(
  state: GameState,
  level: LevelDef,
  isNight: boolean,
  sleepMul: number,
  seenLeaders: Set<ActorId>
): void {
  const candidates: Array<{ actorId: ActorId; level: 1 | 2 | 3; x: number; y: number }> = [];
  for (const actor of Object.values(state.actors)) {
    if (!isActorEligibleForDetection(state, actor.id, seenLeaders)) continue;
    const mask = getMaskReductionAt(state, actor.x, actor.y);
    const effNoise = Math.max(0, actor.noiseLevel - mask);
    if (effNoise < 1) continue;

    const doingForbidden = actor.crawl !== null || actor.busyActionId === 'unlock' || actor.busyActionId === 'file_bars';
    const nonValidZone = getActorZone(state, actor.x, actor.y, actor.id).kind !== 'valid';
    if (!doingForbidden && !nonValidZone && !isNight) continue;

    candidates.push({
      actorId: actor.id,
      level: effNoise >= 3 ? 3 : effNoise >= 2 ? 2 : 1,
      x: actor.x,
      y: actor.y,
    });
  }
  if (candidates.length === 0) return;

  for (const enemy of state.enemies) {
    if (isEnemyDisabled(enemy)) continue; // T-039: không nghe
    let best: { level: 1 | 2 | 3; dist: number; x: number; y: number } | null = null;
    for (const c of candidates) {
      const baseTiles = earsRangeTiles(enemy.kind, 'N', c.level, state.isM1);
      if (baseTiles <= 0) continue;
      const obs = countObstaclesOnRay(level, state, c.x, c.y, enemy.x, enemy.y);
      if (obs.stone >= 1) continue;
      let rangeTiles = baseTiles * sleepMul;
      for (let i = 0; i < obs.bars; i++) rangeTiles *= VOICE_PARAMS.earsMul.bars;
      const distTiles = Math.hypot(c.x - enemy.x, c.y - enemy.y) / TILE;
      if (distTiles <= rangeTiles + 1e-6) {
        if (!best || c.level > best.level || (c.level === best.level && distTiles < best.dist)) {
          best = { level: c.level, dist: distTiles, x: c.x, y: c.y };
        }
      }
    }
    if (!best) continue;

    if (best.level >= 2) {
      startInvestigate(state, enemy, { x: best.x, y: best.y }, 'noise_n2');
    } else if (enemy.alertState !== 'investigate' && !enemy.returning) {
      if (enemy.alertState !== 'pause' && enemy.kind !== 'guard_post') {
        enemy.savedAngleDeg = enemy.angleDeg;
      }
      enemy.alertState = 'pause';
      enemy.stateTimerMs = NOISE_REACT.turnMs;
      enemy.angleDeg = (Math.atan2(best.y - enemy.y, best.x - enemy.x) * 180) / Math.PI;
    }
  }
}

function advanceGuardPostTimer(enemy: EnemyState, dtMs: number): void {
  if (enemy.kind !== 'guard_post') return;
  const interval = enemy.postDwellMs ?? GUARD_POST.turnIntervalMs;
  enemy.postTurnTimerMs += dtMs;
  if (enemy.postTurnTimerMs < interval) return;
  enemy.postTurnTimerMs -= interval;

  if (enemy.postAngles && enemy.postAngles.length > 0) {
    enemy.postAngleIndex = (enemy.postAngleIndex + 1) % enemy.postAngles.length;
    enemy.savedAngleDeg = enemy.postAngles[enemy.postAngleIndex];
  } else {
    enemy.savedAngleDeg = (enemy.savedAngleDeg + GUARD_POST.turnStepDeg) % 360;
  }
  if (enemy.alertState !== 'pause') {
    enemy.angleDeg = enemy.savedAngleDeg;
  }
}

function moveEnemyToward(
  state: GameState,
  enemy: EnemyState,
  target: Vec2,
  speedPxPerSec: number,
  dtSec: number,
  faceTarget: boolean
): { distBefore: number; distAfter: number } {
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  const distBefore = Math.hypot(dx, dy);
  if (distBefore <= 1e-6) return { distBefore: 0, distAfter: 0 };

  const step = Math.min(distBefore, speedPxPerSec * dtSec);
  const mx = (dx / distBefore) * step;
  const my = (dy / distBefore) * step;
  if (faceTarget) {
    enemy.angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  }
  moveWithCollision(state, enemy, mx, my, false);
  const distAfter = Math.hypot(target.x - enemy.x, target.y - enemy.y);
  return { distBefore, distAfter };
}

export function effectivePlayerVoiceLevel(player: PlayerSlot): VoiceLevel {
  if (player.muteTailMs > 0) return player.muteTailLevel;
  if (player.mutedUntilPhaseEnd) return 0;
  return player.voiceLevel;
}

function enemyCanLeaveForVoice(enemy: EnemyState): boolean {
  if (enemy.voiceInvestigateCooldownMs > 0) return false;
  if (enemy.kind === 'guard_patrol' || enemy.kind === 'cai_hua' || enemy.kind === 'bay_than') {
    return true;
  }
  return VOICE_PARAMS.react.postInvestigatesVoice;
}

function faceSpeakerOrBubble(enemy: EnemyState, speaker: Vec2, durationMs: number, text: string): void {
  enemy.bubble = { text, remainingMs: durationMs };
  if (
    enemy.voiceTurnCooldownMs > 0 ||
    enemy.alertState === 'pause' ||
    enemy.alertState === 'investigate' ||
    enemy.alertState === 'chase' ||
    enemy.alertState === 'guarding' ||
    enemy.returning
  ) {
    return;
  }
  if (enemy.kind !== 'guard_post') {
    enemy.savedAngleDeg = enemy.angleDeg;
  }
  enemy.alertState = 'pause';
  enemy.stateTimerMs = durationMs;
  enemy.angleDeg = (Math.atan2(speaker.y - enemy.y, speaker.x - enemy.x) * 180) / Math.PI;
}

function stepVoiceDetection(
  state: GameState,
  level: LevelDef,
  sleepMul: number,
  dtMs: number,
  metrics?: MetricSink,
  log?: LogFn
): void {
  for (const p of Object.values(state.players)) {
    if (p.muteTailMs > 0) {
      p.muteTailMs = Math.max(0, p.muteTailMs - dtMs);
      if (p.muteTailMs === 0) p.muteTailLevel = 0;
    }
    if (p.textWhisperCooldownMs > 0) p.textWhisperCooldownMs = Math.max(0, p.textWhisperCooldownMs - dtMs);
    if (p.pingCooldownMs > 0) p.pingCooldownMs = Math.max(0, p.pingCooldownMs - dtMs);
  }

  for (const actor of Object.values(state.actors)) {
    if (actor.voiceRollcallCooldownMs > 0) actor.voiceRollcallCooldownMs = Math.max(0, actor.voiceRollcallCooldownMs - dtMs);
    if (actor.textWhisperMs > 0) actor.textWhisperMs = Math.max(0, actor.textWhisperMs - dtMs);
    if (actor.disperseOrderRemainingMs > 0) {
      actor.disperseOrderRemainingMs = Math.max(0, actor.disperseOrderRemainingMs - dtMs);
      if (actor.disperseOrderRemainingMs === 0) {
        if (VOICE_PARAMS.rules.disperseIsOrder && actor.disperseOrderPos && !actor.inCellar) {
          const moved = Math.hypot(actor.x - actor.disperseOrderPos.x, actor.y - actor.disperseOrderPos.y);
          if (moved <= VOICE_PARAMS.disperse.orderMinTiles * TILE) {
            actor.suspicion = clampSuspicion(actor.suspicion + VOICE_PARAMS.disperse.orderPenalty);
            actor.bubble = { text: 'Bị phạt chưa tản ra!', remainingMs: VOICE_PARAMS.react.turnMs };
            log?.(state, 'voice', `${CHARACTERS[actor.id].name} chưa tản ra đúng hạn (+${VOICE_PARAMS.disperse.orderPenalty} Nghi ngờ).`);
            if (actor.suspicion >= SUSPICION.cellarAt && state.phase !== 'night30_m1') {
              sendToCellar(state, actor, log);
            }
          }
        }
        actor.disperseOrderPos = null;
        actor.disperseOrderGuardUid = null;
      }
    }
  }

  if (state.pings.length > 0) {
    for (const ping of state.pings) ping.remainingMs = Math.max(0, ping.remainingMs - dtMs);
    state.pings = state.pings.filter((ping) => ping.remainingMs > 0);
  }

  if (!state.earsOn) return;

  const phaseDef = DAY_SCHEDULE.find((p) => p.id === state.phase);
  const cheFireworks = state.phase === 'night30_m1' ? getMaskReductionAt(state, 0, 0) : 0;
  const fireworksOn = state.phase === 'night30_m1' && cheFireworks >= VOICE_PARAMS.ceiling.maxShownFireworks;

  interface ActiveSpeaker {
    playerId: PlayerId;
    actor: ActorState;
    leff: VoiceLevel;
    inMask: boolean;
    mustBeSilentHere: boolean;
  }

  const speakers: ActiveSpeaker[] = [];
  for (const p of Object.values(state.players)) {
    if (!p.actorId) continue;
    const actor = state.actors[p.actorId];
    if (!actor || actor.inCellar || actor.escort || actor.caughtNight30) continue;
    const rawLevel = Math.max(effectivePlayerVoiceLevel(p), actor.textWhisperMs > 0 ? 1 : 0) as VoiceLevel;
    if (rawLevel <= 0) continue;
    const che = getMaskReductionAt(state, actor.x, actor.y);
    const leff = Math.max(0, rawLevel - che) as VoiceLevel;
    if (leff <= 0) continue;
    const zoneAt = findZoneAtPx(level, actor.x, actor.y);
    const isH3aQuiet =
      state.isM1 &&
      state.phase === 'night30_m1' &&
      state.h3Choice === 'a' &&
      !state.night30ConfessorReleased &&
      zoneAt?.id === 'buong_nam';
    const nearCaiHuaH3 = isNearCaiHuaH3(state, level, actor, leff, sleepMul, 0);
    const mustBeSilentHere = Boolean(phaseDef?.mustBeSilent) || nearCaiHuaH3 || (isH3aQuiet && !fireworksOn);
    speakers.push({ playerId: p.id, actor, leff, inMask: che > 0, mustBeSilentHere });
  }

  // Lúc phải im (Điểm danh / H3=a 0-35 s trong buồng nam): nói V2/V3 phạt điểm nghi ngờ
  for (const sp of speakers) {
    if (!sp.mustBeSilentHere || sp.leff < 2 || sp.actor.voiceRollcallCooldownMs > 0) continue;
    const penalty = sp.leff >= 3 ? VOICE_PARAMS.rollcall.v3Penalty : VOICE_PARAMS.rollcall.v2Penalty;
    sp.actor.suspicion = clampSuspicion(sp.actor.suspicion + penalty);
    sp.actor.voiceRollcallCooldownMs = VOICE_PARAMS.rollcall.cooldownMs;
    log?.(state, 'rollcall', `${CHARACTERS[sp.actor.id].name} nói lúc phải im (+${penalty} Nghi ngờ).`);

    let nearestEnemy: EnemyState | null = null;
    let minDist = Infinity;
    for (const enemy of state.enemies) {
      if (enemy.kind === 'searchlight' || isEnemyDisabled(enemy)) continue;
      const d = Math.hypot(enemy.x - sp.actor.x, enemy.y - sp.actor.y);
      if (d < minDist) {
        minDist = d;
        nearestEnemy = enemy;
      }
    }
    if (nearestEnemy) {
      faceSpeakerOrBubble(nearestEnemy, sp.actor, VOICE_PARAMS.react.turnMs, 'Im!');
    }
    if (sp.actor.suspicion >= SUSPICION.cellarAt && state.phase !== 'night30_m1' && state.phase !== 'night30') {
      sendToCellar(state, sp.actor, log);
    }
  }

  if (isNight30Quiet(state) || (state.phase === 'night30' && state.night30Phase === 'quiet_newyear')) return;

  for (const enemy of state.enemies) {
    if (enemy.kind === 'searchlight') continue;
    if (enemy.spokenVoiceWindowMs > 0) {
      enemy.spokenVoiceWindowMs = Math.max(0, enemy.spokenVoiceWindowMs - dtMs);
      if (enemy.spokenVoiceWindowMs === 0) enemy.spokenVoiceAccumMs = 0;
    }
    if (isEnemyDisabled(enemy)) continue; // T-039: đang bị Ăn nói / Vật ngã → không nghe giọng

    let best: { sp: ActiveSpeaker; distTiles: number } | null = null;
    for (const sp of speakers) {
      if (sp.mustBeSilentHere) continue;
      const baseTiles = earsRangeTiles(enemy.kind, 'V', sp.leff, state.isM1);
      if (baseTiles <= 0) continue;
      const obs = countObstaclesOnRay(level, state, sp.actor.x, sp.actor.y, enemy.x, enemy.y);
      const effRange = baseTiles * voiceObstacleMultiplier(sp.leff, obs, sleepMul);
      if (effRange <= 0) continue;
      const distTiles = Math.hypot(sp.actor.x - enemy.x, sp.actor.y - enemy.y) / TILE;
      if (distTiles <= effRange + 1e-6) {
        if (!best || sp.leff > best.sp.leff || (sp.leff === best.sp.leff && distTiles < best.distTiles)) {
          best = { sp, distTiles };
        }
      }
    }
    if (!best) {
      enemy.v3BurstOpen = false;
      continue;
    }

    const { sp, distTiles } = best;
    if (sp.leff < 3) {
      enemy.v3BurstOpen = false;
    }

    // Đêm 30: lính tuần / Cai Hứa nghe V2+ là chạy đuổi trackMs
    if ((state.phase === 'night30_m1' || state.phase === 'night30') && sp.leff >= 2) {
      if (
        enemy.kind === 'guard_patrol' ||
        enemy.kind === 'cai_hua' ||
        (enemy.kind === 'bay_than' && !state.flags.giup_bay_than)
      ) {
        if (enemy.alertState !== 'chase' && !enemy.returning) {
          enemy.leaveOrigin = enemy.leaveOrigin ?? { x: enemy.x, y: enemy.y };
          enemy.savedAngleDeg = enemy.angleDeg;
        }
        enemy.alertState = 'chase';
        enemy.returning = false;
        enemy.investigateTarget = null;
        enemy.chaseTargetActorId = sp.actor.id;
        enemy.chaseRemainingMs = VOICE_PARAMS.night30.trackMs;
        enemy.bubble = { text: '!', remainingMs: VOICE_PARAMS.react.turnMs };
        continue;
      }
    }

    if (enemy.alertState === 'chase') continue;

    if (sp.leff === 2) {
      enemy.spokenVoiceAccumMs += dtMs;
      enemy.spokenVoiceWindowMs = VOICE_PARAMS.react.v2WindowMs;
    }

    const meta: VoiceInvestigateMeta = {
      speakerPlayerId: sp.playerId,
      speakerActorId: sp.actor.id,
      voiceLevel: sp.leff,
      distTiles,
      inMask: sp.inMask,
    };

    if (sp.leff >= 3) {
      if (!enemy.firstV3UsedThisPhase && VOICE_PARAMS.react.firstV3AlertOnly) {
        enemy.firstV3UsedThisPhase = true;
        enemy.v3BurstOpen = true;
        faceSpeakerOrBubble(enemy, sp.actor, VOICE_PARAMS.react.turnMs, '!');
      } else if (enemy.v3BurstOpen) {
        faceSpeakerOrBubble(
          enemy,
          sp.actor,
          VOICE_PARAMS.react.turnMs,
          enemy.bubble?.text === 'Im!' ? 'Im!' : '!'
        );
      } else if (enemyCanLeaveForVoice(enemy)) {
        enemy.v3BurstOpen = true;
        if (enemy.alertState !== 'investigate') {
          startInvestigate(state, enemy, { x: sp.actor.x, y: sp.actor.y }, 'voice', meta, metrics);
        }
        enemy.bubble = { text: '!', remainingMs: VOICE_PARAMS.react.turnMs };
      } else {
        enemy.v3BurstOpen = true;
        const mobileGuard =
          enemy.kind === 'guard_patrol' ||
          enemy.kind === 'cai_hua' ||
          enemy.kind === 'bay_than' ||
          VOICE_PARAMS.react.postInvestigatesVoice;
        faceSpeakerOrBubble(enemy, sp.actor, VOICE_PARAMS.react.turnMs, mobileGuard ? '!' : 'Im!');
      }
      continue;
    }

    if (sp.leff === 2) {
      if (enemy.spokenVoiceAccumMs >= VOICE_PARAMS.react.v2AccumMs) {
        enemy.spokenVoiceAccumMs = 0;
        enemy.spokenVoiceWindowMs = 0;
        if (enemyCanLeaveForVoice(enemy)) {
          if (enemy.alertState !== 'investigate') {
            startInvestigate(state, enemy, { x: sp.actor.x, y: sp.actor.y }, 'voice', meta, metrics);
          }
          enemy.bubble = { text: '?', remainingMs: VOICE_PARAMS.react.turnMs };
        } else {
          faceSpeakerOrBubble(enemy, sp.actor, VOICE_PARAMS.react.turnMs, 'Im!');
        }
      } else {
        faceSpeakerOrBubble(enemy, sp.actor, VOICE_PARAMS.react.v2GraceMs, '?');
      }
      continue;
    }

    faceSpeakerOrBubble(enemy, sp.actor, VOICE_PARAMS.react.turnMs, '…');
  }
}

function tryTriggerDisperse(
  state: GameState,
  enemy: EnemyState,
  metrics?: MetricSink,
  log?: LogFn
): boolean {
  const phaseDef = DAY_SCHEDULE.find((p) => p.id === state.phase);
  if (
    state.phase === 'meal' ||
    state.phase === 'night30_m1' ||
    Boolean(phaseDef?.mustBeSilent)
  ) {
    return false;
  }

  const candidates = ACTOR_ORDER.map((id) => state.actors[id]).filter(
    (a) => !a.inCellar && !a.escort && !a.caughtNight30 && a.maskReduction === 0
  );
  const groupRadiusPx = VOICE_PARAMS.disperse.tiles * TILE;
  const nearTargetPx = VOICE_PARAMS.disperse.nearInvestigateTiles * TILE;

  let cluster: ActorState[] | null = null;
  for (const anchor of candidates) {
    const group = candidates.filter((o) => Math.hypot(o.x - anchor.x, o.y - anchor.y) <= groupRadiusPx + 1e-6);
    if (group.length < VOICE_PARAMS.disperse.minMain) continue;
    const nearOrSeen = group.some(
      (o) => Math.hypot(o.x - enemy.x, o.y - enemy.y) <= nearTargetPx + 1e-6 || canSee(state, enemy, o.id)
    );
    if (nearOrSeen) {
      cluster = group;
      break;
    }
  }

  if (!cluster) return false;

  const cx = cluster.reduce((s, a) => s + a.x, 0) / cluster.length;
  const cy = cluster.reduce((s, a) => s + a.y, 0) / cluster.length;
  enemy.alertState = 'guarding';
  enemy.stateTimerMs = VOICE_PARAMS.react.disperseHoldMs;
  enemy.watchActor = null;
  enemy.angleDeg = (Math.atan2(cy - enemy.y, cx - enemy.x) * 180) / Math.PI;
  enemy.bubble = { text: 'Tản ra!', remainingMs: VOICE_PARAMS.react.turnMs };

  if (VOICE_PARAMS.rules.disperseIsOrder) {
    for (const a of cluster) {
      a.disperseOrderRemainingMs = VOICE_PARAMS.disperse.orderWindowMs;
      a.disperseOrderPos = { x: a.x, y: a.y };
      a.disperseOrderGuardUid = enemy.uid;
    }
  }

  metrics?.(state, {
    kind: 'disperse_shout',
    guardId: enemy.uid,
    speakerPlayerId: enemy.investigateSpeakerPlayerId,
    speakerActorId: enemy.investigateSpeakerActorId,
    voiceLevel: null,
    distTiles: Math.hypot(cx - enemy.x, cy - enemy.y) / TILE,
    inMask: enemy.investigateInMask,
  });
  log?.(state, 'voice', 'Lính tuần quát "Tản ra!" và giữ vị trí.');
  return true;
}

function updateEnemyMotion(
  state: GameState,
  level: LevelDef,
  enemy: EnemyState,
  dtMs: number,
  dtSec: number,
  metrics?: MetricSink,
  log?: LogFn
): void {
  // T-039: đứng yên khi bị Ăn nói / Vật ngã; bộ đếm của hai trạng thái này chạy ở full/khai.ts (stepFullSkills).
  if (isEnemyDisabled(enemy)) return;
  if (enemy.alertState !== 'investigate' && enemy.alertState !== 'chase' && enemy.alertState !== 'guarding' && !enemy.returning) {
    advanceGuardPostTimer(enemy, dtMs);
  }

  if (enemy.alertState === 'pause') {
    enemy.stateTimerMs -= dtMs;
    if (enemy.stateTimerMs <= 0) {
      enemy.stateTimerMs = 0;
      enemy.alertState = 'idle';
      enemy.angleDeg = enemy.savedAngleDeg;
      enemy.voiceTurnCooldownMs = Math.max(enemy.voiceTurnCooldownMs, VOICE_PARAMS.react.postTurnCooldownMs);
    }
    return;
  }

  if (enemy.alertState === 'chase') {
    enemy.chaseRemainingMs = Math.max(0, enemy.chaseRemainingMs - dtMs);
    const targetActor = enemy.chaseTargetActorId ? state.actors[enemy.chaseTargetActorId] : null;
    if (enemy.chaseRemainingMs <= 0 || !targetActor || targetActor.inCellar || targetActor.caughtNight30) {
      enemy.alertState = 'idle';
      enemy.chaseTargetActorId = null;
      enemy.returning = true;
      enemy.stuckMs = 0;
      enemy.stuckCheckDist = PATROL.stuckDistUnset;
      return;
    }
    const clampedPt = clampNight30EnemyTarget(state, { x: targetActor.x, y: targetActor.y });
    moveEnemyToward(state, enemy, clampedPt, VOICE_PARAMS.night30.chaseSpeed, dtSec, true);
    const lastTrail = enemy.returnTrail[enemy.returnTrail.length - 1];
    if (!lastTrail || Math.hypot(enemy.x - lastTrail.x, enemy.y - lastTrail.y) >= NOISE_REACT.returnTrailStepPx) {
      enemy.returnTrail.push({ x: enemy.x, y: enemy.y });
      if (enemy.returnTrail.length > NOISE_REACT.returnTrailMax) enemy.returnTrail.shift();
    }
    return;
  }

  if (enemy.alertState === 'guarding') {
    enemy.stateTimerMs = Math.max(0, enemy.stateTimerMs - dtMs);
    if (enemy.watchActor) {
      const wa = state.actors[enemy.watchActor];
      if (wa && !wa.inCellar) {
        enemy.angleDeg = (Math.atan2(wa.y - enemy.y, wa.x - enemy.x) * 180) / Math.PI;
      }
    }
    if (enemy.stateTimerMs <= 0) {
      if (!enemy.watchActor) {
        metrics?.(state, {
          kind: 'disperse_hold_end',
          guardId: enemy.uid,
          speakerPlayerId: enemy.investigateSpeakerPlayerId,
          speakerActorId: enemy.investigateSpeakerActorId,
          voiceLevel: null,
          distTiles: null,
          inMask: enemy.investigateInMask,
        });
      }
      enemy.watchActor = null;
      enemy.alertState = 'idle';
      enemy.returning = true;
      enemy.stuckMs = 0;
      enemy.stuckCheckDist = PATROL.stuckDistUnset;
    }
    return;
  }

  if (enemy.alertState === 'investigate' && !enemy.returning) {
    if (enemy.investigateTarget) {
      const target = enemy.investigateTarget;
      const distBefore = Math.hypot(target.x - enemy.x, target.y - enemy.y);
      if (distBefore <= PATROL.arrivePx) {
        enemy.investigateTarget = null;
        enemy.stateTimerMs = NOISE_REACT.lookAroundMs;
        enemy.lookBaseDeg = enemy.angleDeg;
        enemy.stuckMs = 0;
        enemy.stuckCheckDist = PATROL.stuckDistUnset;
        return;
      }

      const { distAfter } = moveEnemyToward(state, enemy, target, NOISE_REACT.investigateSpeed, dtSec, true);

      const lastTrail = enemy.returnTrail[enemy.returnTrail.length - 1];
      if (!lastTrail || Math.hypot(enemy.x - lastTrail.x, enemy.y - lastTrail.y) >= NOISE_REACT.returnTrailStepPx) {
        enemy.returnTrail.push({ x: enemy.x, y: enemy.y });
        if (enemy.returnTrail.length > NOISE_REACT.returnTrailMax) enemy.returnTrail.shift();
      }

      if (distAfter <= PATROL.arrivePx) {
        enemy.investigateTarget = null;
        enemy.stateTimerMs = NOISE_REACT.lookAroundMs;
        enemy.lookBaseDeg = enemy.angleDeg;
        enemy.stuckMs = 0;
        enemy.stuckCheckDist = PATROL.stuckDistUnset;
        return;
      }

      if (distAfter <= enemy.stuckCheckDist - 1) {
        enemy.stuckCheckDist = distAfter;
        enemy.stuckMs = 0;
      } else {
        enemy.stuckMs += dtMs;
        if (enemy.stuckMs >= PATROL.stuckMs) {
          enemy.investigateTarget = null;
          enemy.stateTimerMs = NOISE_REACT.lookAroundMs;
          enemy.lookBaseDeg = enemy.angleDeg;
          enemy.stuckMs = 0;
          enemy.stuckCheckDist = PATROL.stuckDistUnset;
        }
      }
      return;
    }

    enemy.stateTimerMs = Math.max(0, enemy.stateTimerMs - dtMs);
    const p = 1 - enemy.stateTimerMs / NOISE_REACT.lookAroundMs;
    const sweep = NOISE_REACT.sweepDeg;
    const offset =
      p <= 0.25
        ? (p / 0.25) * sweep
        : p <= 0.75
          ? sweep - ((p - 0.25) / 0.5) * 2 * sweep
          : -sweep + ((p - 0.75) / 0.25) * sweep;
    enemy.angleDeg = enemy.lookBaseDeg + offset;

    if (enemy.stateTimerMs <= 0) {
      if (enemy.investigateReason === 'voice') {
        metrics?.(state, {
          kind: 'voice_investigate_end',
          guardId: enemy.uid,
          speakerPlayerId: enemy.investigateSpeakerPlayerId,
          speakerActorId: enemy.investigateSpeakerActorId,
          voiceLevel: null,
          distTiles: null,
          inMask: enemy.investigateInMask,
        });
        if (tryTriggerDisperse(state, enemy, metrics, log)) {
          return;
        }
        if (VOICE_PARAMS.rules.watchSpeaker && enemy.investigateSpeakerActorId) {
          enemy.alertState = 'guarding';
          enemy.stateTimerMs = VOICE_PARAMS.watch.holdMs;
          enemy.watchActor = enemy.investigateSpeakerActorId;
          return;
        }
      }
      enemy.returning = true;
      enemy.stuckMs = 0;
      enemy.stuckCheckDist = PATROL.stuckDistUnset;
    }
    return;
  }

  if (enemy.returning) {
    const fallback = enemy.kind === 'guard_post' ? enemy.postOrigin : enemy.leaveOrigin ?? enemy.postOrigin;
    const target = enemy.returnTrail[enemy.returnTrail.length - 1] ?? fallback;
    const distBefore = Math.hypot(target.x - enemy.x, target.y - enemy.y);
    if (distBefore <= PATROL.arrivePx) {
      if (enemy.returnTrail.length > 0) {
        enemy.returnTrail.pop();
        enemy.stuckCheckDist = PATROL.stuckDistUnset;
        enemy.stuckMs = 0;
        if (enemy.returnTrail.length > 0) return;
      }
      finishReturn(enemy);
      return;
    }

    const { distAfter } = moveEnemyToward(state, enemy, target, NOISE_REACT.investigateSpeed, dtSec, true);
    if (distAfter <= PATROL.arrivePx) {
      if (enemy.returnTrail.length > 0) {
        enemy.returnTrail.pop();
        enemy.stuckCheckDist = PATROL.stuckDistUnset;
        enemy.stuckMs = 0;
        if (enemy.returnTrail.length > 0) return;
      }
      finishReturn(enemy);
      return;
    }

    if (distAfter <= enemy.stuckCheckDist - 1) {
      enemy.stuckCheckDist = distAfter;
      enemy.stuckMs = 0;
    } else {
      enemy.stuckMs += dtMs;
      if (enemy.stuckMs >= PATROL.stuckMs) {
        if (enemy.returnTrail.length > 0) enemy.returnTrail.pop();
        else finishReturn(enemy);
        enemy.stuckMs = 0;
        enemy.stuckCheckDist = PATROL.stuckDistUnset;
      }
    }
    return;
  }

  if (enemy.kind === 'guard_post' || enemy.kind === 'clerk' || enemy.kind === 'searchlight') return;
  // T-045: nghi phạm nghiêng tai / kẻ thật đang đi báo, đi về, bị dẫn đi — không đi tuần tick này.
  if (enemy.kind === 'suspect' && stepSuspectOffRoute(state, enemy, dtMs)) return;

  const route = level.patrolRoutes[enemy.patrolId];
  if (!route || route.length === 0) return;
  const wp = tileCenterPx(route[enemy.waypointIndex % route.length]);
  const distBefore = Math.hypot(wp.x - enemy.x, wp.y - enemy.y);
  if (distBefore <= PATROL.arrivePx) {
    enemy.waypointIndex = (enemy.waypointIndex + 1) % route.length;
    enemy.stuckMs = 0;
    enemy.stuckCheckDist = PATROL.stuckDistUnset;
    if (!state.isM1 && (state.phase === 'night' || state.phase === 'night30') && nextRandom(state) < 0.15) {
      enemy.angleDeg += nextRandom(state) < 0.5 ? -25 : 25;
    }
    return;
  }

  const t1Mul =
    enemy.uid === 'g_m1_t1' || enemy.uid === 'g_dem30_t1'
      ? NIGHT30_M1.t1SpeedMul
      : PATROL.alertSpeedMul[state.canhGiac];
  const speed = ENEMY_STATS[enemy.kind].patrolSpeed * t1Mul;
  const { distAfter } = moveEnemyToward(state, enemy, wp, speed, dtSec, true);
  if (distAfter <= PATROL.arrivePx) {
    enemy.waypointIndex = (enemy.waypointIndex + 1) % route.length;
    enemy.stuckMs = 0;
    enemy.stuckCheckDist = PATROL.stuckDistUnset;
    return;
  }

  if (distAfter <= enemy.stuckCheckDist - 1) {
    enemy.stuckCheckDist = distAfter;
    enemy.stuckMs = 0;
  } else {
    enemy.stuckMs += dtMs;
    if (enemy.stuckMs >= PATROL.stuckMs) {
      log?.(state, 'patrol_stuck', `patrol_stuck ${enemy.uid}`);
      enemy.waypointIndex = (enemy.waypointIndex + 1) % route.length;
      enemy.stuckMs = 0;
      enemy.stuckCheckDist = PATROL.stuckDistUnset;
    }
  }
}

function finishReturn(enemy: EnemyState): void {
  if (enemy.investigateReason === 'voice') {
    enemy.voiceInvestigateCooldownMs = VOICE_PARAMS.react.voiceInvestigateCooldownMs;
  }
  enemy.investigateReason = null;
  enemy.investigateSpeakerActorId = null;
  enemy.investigateSpeakerPlayerId = null;
  enemy.investigateInMask = false;
  enemy.returning = false;
  enemy.alertState = 'idle';
  enemy.returnTrail = [];
  enemy.leaveOrigin = null;
  enemy.stuckMs = 0;
  enemy.stuckCheckDist = PATROL.stuckDistUnset;
  if (enemy.kind === 'guard_post') {
    enemy.x = enemy.postOrigin.x;
    enemy.y = enemy.postOrigin.y;
    enemy.angleDeg = enemy.savedAngleDeg;
    enemy.postTurnTimerMs = 0;
  } else {
    enemy.angleDeg = enemy.savedAngleDeg;
  }
}
