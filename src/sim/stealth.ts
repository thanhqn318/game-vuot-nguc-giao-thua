import { earsRangeTiles, ENEMY_STATS } from '../data/enemies';
import { DAY_SCHEDULE, DAY28_LABOR_ZONES } from '../data/schedule';
import { VOICE_PARAMS } from '../data/voice';
import { findZoneAtPx, getLevel, LevelDef, TILE, tileCenterPx } from './level';
import { MetricSink } from './metrics';
import { controllerOf } from './state';
import { ActorId, EnemyState, GameState, PhaseId, ZoneKind } from './types';

// LƯU Ý (T-004): các hằng số phạt/tốc độ trong file này (+10/s, +25/s, xoay 4000 ms…) phải chuyển
// sang src/data/ (vd. data/suspicion.ts, enemies.ts) khi gameplay-programmer làm lại luật phát hiện.

export function getActorZone(
  state: GameState,
  x: number,
  y: number,
  actorId: ActorId,
  phase: PhaseId = state.phase
): { zoneName: string; kind: ZoneKind } {
  const level = getLevel(state.levelId);
  const matched = findZoneAtPx(level, x, y);
  if (!matched) {
    return { zoneName: level.defaultZone.name, kind: 'valid' };
  }
  if (matched.alwaysForbidden) {
    return { zoneName: matched.name, kind: 'forbidden' };
  }
  if (phase === 'night' || phase === 'night30_m1') {
    const ownDorm = actorId === 'ut_ren' ? 'buong_nu' : 'buong_nam';
    return {
      zoneName: matched.name,
      kind: matched.id === ownDorm ? 'valid' : 'forbidden',
    };
  }
  if (phase === 'evening') {
    if (matched.id === 'buong_nam' && actorId !== 'ut_ren') return { zoneName: matched.name, kind: 'valid' };
    if (matched.id === 'buong_nu' && actorId === 'ut_ren') return { zoneName: matched.name, kind: 'valid' };
    return { zoneName: matched.name, kind: matched.id === 'buong_nam' || matched.id === 'buong_nu' ? 'forbidden' : 'suspicious' };
  }
  if (phase === 'meal') {
    return {
      zoneName: matched.name,
      kind: matched.id === 'nha_an' || matched.id === 'san_trong' ? 'valid' : 'suspicious',
    };
  }
  if (phase === 'bath') {
    return {
      zoneName: matched.name,
      kind: matched.id === 'san_trong' ? 'valid' : 'suspicious',
    };
  }
  if (phase === 'work_morning' || phase === 'work_afternoon') {
    const assigned =
      phase === 'work_morning'
        ? DAY28_LABOR_ZONES[actorId].morning
        : DAY28_LABOR_ZONES[actorId].afternoon;
    if (matched.id === assigned) return { zoneName: matched.name, kind: 'valid' };
    if (actorId === 'hai_lo' && matched.id === 'hanh_lang_vp' && phase === 'work_morning') {
      return { zoneName: matched.name, kind: 'valid' };
    }
    return { zoneName: matched.name, kind: 'suspicious' };
  }
  return { zoneName: matched.name, kind: 'valid' };
}

export function getMaskReductionAt(state: GameState, x: number, y: number): 0 | 1 | 2 | 3 {
  const level = getLevel(state.levelId);
  let maxRed: 0 | 1 | 2 | 3 = 0;
  for (const m of level.soundMasks) {
    if (!m.activePhases.includes(state.phase)) continue;
    const c = tileCenterPx(m.at);
    const d = Math.hypot(x - c.x, y - c.y);
    if (d <= m.radiusTiles * TILE && m.reduction > maxRed) {
      maxRed = m.reduction;
    }
  }
  return maxRed;
}

/**
 * TẠM (bản v1.1): CHƯA theo công thức Leff + ceiling.marginTiles + đếm tường của GDD v1.2 §5.8.3 —
 * T-010 viết lại (dùng countObstaclesOnRay, earsRangeTiles, VOICE_PARAMS.ceiling.*).
 * B4: Safe ceiling formula (docs/GDD.md v1.1 §5.8.3).
 * Returns 0 (V0), 1 (V1), or 2 (V2 capped).
 */
export function computeSafeCeiling(state: GameState, actorId: ActorId): 0 | 1 | 2 {
  const actor = state.actors[actorId];
  const zone = getActorZone(state, actor.x, actor.y, actor.id);
  const phaseDef = DAY_SCHEDULE.find((p) => p.id === state.phase);
  const mustBeSilent = Boolean(phaseDef?.mustBeSilent);
  const sleepMul = phaseDef?.isSleepHours ? VOICE_PARAMS.earsMul.sleep : 1;
  const mask = getMaskReductionAt(state, actor.x, actor.y);

  // During rollcall/inspection/quiet, V2+ is unsafe when any guard hears
  let maxSafe: 0 | 1 | 2 = 2;

  for (const enemy of state.enemies) {
    const distTiles = Math.hypot(actor.x - enemy.x, actor.y - enemy.y) / 16;
    const vRange = (lv: 0 | 1 | 2) => earsRangeTiles(enemy.kind, 'V', lv, state.isM1);

    // Effective V2 level after sound mask
    const effV2 = Math.max(0, 2 - mask) as 0 | 1 | 2;
    const v2Range = vRange(effV2) * sleepMul;

    if (zone.kind !== 'valid' || mustBeSilent) {
      const effV1 = Math.max(0, 1 - mask) as 0 | 1;
      const v1Range = vRange(effV1) * sleepMul;
      if (effV1 > 0 && distTiles <= v1Range) {
        return 0;
      }
      if (effV2 > 0 && distTiles <= v2Range && maxSafe > 1) {
        maxSafe = 1;
      }
    } else {
      // Valid zone: V1 never drops safeCeiling below 1
      if (effV2 > 1 && distTiles <= v2Range && maxSafe > 1) {
        maxSafe = 1;
      }
    }
  }

  return maxSafe;
}

export function stepEnemies(state: GameState, dtMs: number, metrics?: MetricSink): void {
  void metrics; // T-004/T-010: phát voice_investigate_start/end, disperse_shout… qua metrics?.(state, {...})
  const dtSec = dtMs / 1000;
  const phaseDef = DAY_SCHEDULE.find((p) => p.id === state.phase);
  const isNight = Boolean(phaseDef?.isSleepHours) || state.phase === 'night30_m1';
  const level = getLevel(state.levelId);

  for (const enemy of state.enemies) {
    if (enemy.voiceInvestigateCooldownMs > 0) {
      // T-004: chỉ bắt đầu đếm khi lính đã về lộ trình (GDD 5.8.3); hiện trừ mỗi tick.
      enemy.voiceInvestigateCooldownMs = Math.max(0, enemy.voiceInvestigateCooldownMs - dtMs);
    }
    updatePatrol(level, enemy, dtMs, dtSec);
    // GDD 5.9.7: AI theo lịch không bao giờ bị tăng Nghi ngờ → chỉ xét nhân vật có người cầm.
    for (const actorId of Object.keys(state.actors) as ActorId[]) {
      if (controllerOf(state, actorId) === null) continue;
      checkVisionOnActor(state, enemy, actorId, dtSec, isNight);
    }
  }
}

function updatePatrol(level: LevelDef, enemy: EnemyState, dtMs: number, dtSec: number): void {
  const cfg = ENEMY_STATS[enemy.kind];
  if (enemy.kind === 'guard_post') {
    enemy.stateTimerMs += dtMs;
    if (enemy.stateTimerMs >= 4000) {
      enemy.stateTimerMs = 0;
      enemy.angleDeg = (enemy.angleDeg + 90) % 360;
    }
    return;
  }

  const route = level.patrolRoutes[enemy.patrolId];
  if (!route || route.length === 0) return;
  const target = tileCenterPx(route[enemy.waypointIndex % route.length]);
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 3) {
    enemy.waypointIndex = (enemy.waypointIndex + 1) % route.length;
    return;
  }
  const speed = cfg.patrolSpeed;
  enemy.x += (dx / dist) * speed * dtSec;
  enemy.y += (dy / dist) * speed * dtSec;
  enemy.angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
}

function checkVisionOnActor(
  state: GameState,
  enemy: EnemyState,
  actorId: ActorId,
  dtSec: number,
  isNight: boolean
): void {
  const cfg = ENEMY_STATS[enemy.kind];
  const range = isNight ? cfg.visionNightPx : cfg.visionRangePx;
  if (range <= 0) return;

  const actor = state.actors[actorId];
  const dx = actor.x - enemy.x;
  const dy = actor.y - enemy.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range) return;

  const angleToActor = (Math.atan2(dy, dx) * 180) / Math.PI;
  let diff = ((angleToActor - enemy.angleDeg + 540) % 360) - 180;
  diff = Math.abs(diff);
  if (diff > cfg.visionAngleDeg / 2) return;

  // TODO(T-004): chưa kiểm đường nhìn (tường/thùng/hơi nước chặn) — dùng tileDefAt().blocksSight.
  const zone = getActorZone(state, actor.x, actor.y, actor.id);
  if (zone.kind === 'suspicious') {
    actor.suspicion = Math.min(100, actor.suspicion + 10 * dtSec);
    enemy.alertState = 'suspicious';
  } else if (zone.kind === 'forbidden') {
    actor.suspicion = Math.min(100, actor.suspicion + 25 * dtSec);
    enemy.alertState = 'chase';
  }
}
