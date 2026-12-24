import { ITEM_RECIPES_MAP } from './zoneHelpers';
import {
  DAY_LABOR_ZONES,
  DAY_SCHEDULE,
  DAY27_ROLLCALL_MORNING_SEC,
  DAY28_LABOR_ZONES,
  FULL_WAIT_STOPS_BY_DAY,
  HAI_LO_TEA_WINDOW,
  LABOR_PRIORITY,
  LaborZoneId,
  NIGHT_PHASE_RULES,
  safeSpotForLevel,
  VISIT_ROOM,
} from '../data/schedule';
import { SUSPICION, FORBIDDEN_ACTIONS } from '../data/suspicion';
import { FULL_MASK_CLOCK_WINDOWS } from '../data/levelsFull';
import { M1_MASK_CLOCK_WINDOWS } from '../data/levelsM1';
import { NIGHT30_FULL, NIGHT30_M1 } from '../data/night30';
import { INTERACT_RULES } from '../data/items';
import { findZoneAtPx, getLevel, SoundMaskDef, TILE, tileCenterPx } from './level';
import { controllerOf } from './state';
import { ActorId, ActorState, GameState, PhaseId, Vec2, ZoneKind } from './types';

void ITEM_RECIPES_MAP;

export function isHammerHour(state: GameState): boolean {
  return state.clockMinutes >= INTERACT_RULES.hammerFromMinutes && state.clockMinutes < INTERACT_RULES.hammerToMinutes;
}

export function isActorForging(actor: ActorState | undefined): boolean {
  return Boolean(actor && (actor.busyActionId === 'craft_R3' || actor.busyActionId === 'forge'));
}

export function isDoingForbiddenAction(state: GameState, actor: ActorState): boolean {
  if (actor.crawl !== null) return true;
  if (!actor.busyActionId) return false;
  if ((actor.busyActionId === 'craft_R1' || actor.busyActionId === 'craft_R4') && isHammerHour(state)) {
    return false;
  }
  return FORBIDDEN_ACTIONS.has(actor.busyActionId);
}

/** Danh sách khu lao động hợp lệ (hỗ trợ luật online 2 người dùng khu chung + giữ khu gốc). */
export function getEffectiveLaborZones(
  state: GameState,
  actorId: ActorId,
  period: 'morning' | 'afternoon'
): LaborZoneId[] {
  const table = state.isM1 ? DAY28_LABOR_ZONES : DAY_LABOR_ZONES[state.day === 27 || state.day === 29 ? state.day : 28];
  const base = period === 'morning' ? table[actorId].morning : table[actorId].afternoon;
  const players = Object.values(state.players);
  if (state.mode !== 'online' || players.length !== 2) {
    return [base];
  }

  const starterIds = (Object.keys(state.originalOwner) as ActorId[]).filter(
    (id) => state.originalOwner[id] !== null
  );
  if (!starterIds.includes(actorId)) {
    return [base];
  }

  const pool = new Set<LaborZoneId>();
  for (const sid of starterIds) {
    pool.add(table[sid].morning);
    pool.add(table[sid].afternoon);
  }
  const shared = LABOR_PRIORITY.find((z) => pool.has(z));
  if (!shared || shared === base) return [base];
  return [shared, base];
}

export function getActorZone(
  state: GameState,
  x: number,
  y: number,
  actorId: ActorId,
  phase: PhaseId = state.phase
): { zoneName: string; kind: ZoneKind } {
  const z = getActorZoneBase(state, x, y, actorId, phase);
  // T-039 #1 (GDD 4.2): Khải đang Ăn nói không bị tính là ở nơi khả nghi (nơi cấm vẫn là cấm).
  if (z.kind === 'suspicious' && actorId === 'thay_khai' && state.actors.thay_khai?.talkingTo !== undefined) {
    return { zoneName: z.zoneName, kind: 'valid' };
  }
  return z;
}

function getActorZoneBase(
  state: GameState,
  x: number,
  y: number,
  actorId: ActorId,
  phase: PhaseId
): { zoneName: string; kind: ZoneKind } {
  const level = getLevel(state.levelId);
  const matched = findZoneAtPx(level, x, y);
  if (!matched) {
    return { zoneName: level.defaultZone.name, kind: 'valid' };
  }
  const actor = state.actors[actorId];
  if (actor?.inCellar && matched.id === 'ham') {
    return { zoneName: matched.name, kind: 'valid' };
  }
  if (matched.alwaysForbidden) {
    return { zoneName: matched.name, kind: 'forbidden' };
  }

  if (phase === 'night' || phase === 'night30_m1' || phase === 'night30') {
    const ownDorm = actorId === 'ut_ren' ? 'buong_nu' : 'buong_nam';
    return {
      zoneName: matched.name,
      kind: matched.id === ownDorm ? 'valid' : 'forbidden',
    };
  }
  if (phase === 'day30_montage') {
    return { zoneName: matched.name, kind: 'valid' };
  }

  if (phase === 'rollcall_morning' || phase === 'rollcall_afternoon') {
    return {
      zoneName: matched.name,
      kind: matched.id === 'san_trong' ? 'valid' : 'suspicious',
    };
  }

  if (phase === 'evening') {
    if (state.h3Active && matched.id === 'san_trong') {
      return { zoneName: matched.name, kind: 'valid' };
    }
    const ownDorm = actorId === 'ut_ren' ? 'buong_nu' : 'buong_nam';
    const otherDorm = actorId === 'ut_ren' ? 'buong_nam' : 'buong_nu';
    if (matched.id === ownDorm) return { zoneName: matched.name, kind: 'valid' };
    if (matched.id === otherDorm) return { zoneName: matched.name, kind: 'forbidden' };
    return { zoneName: matched.name, kind: 'suspicious' };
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

  if (phase === 'work_morning') {
    const validZones = getEffectiveLaborZones(state, actorId, 'morning');
    if (validZones.includes(matched.id as LaborZoneId)) {
      return { zoneName: matched.name, kind: 'valid' };
    }
    // Hai Lò chỉ hợp lệ ở hành lang VP trong khung 10:00–11:00 (m1-k1-k3.md §11.7), CHỈ ngày 28–29 (E4, T-038 #1).
    if (
      actorId === 'hai_lo' &&
      matched.id === 'hanh_lang_vp' &&
      HAI_LO_TEA_WINDOW.days.includes(state.day) &&
      state.clockMinutes >= HAI_LO_TEA_WINDOW.fromMinutes &&
      state.clockMinutes < HAI_LO_TEA_WINDOW.toMinutes
    ) {
      return { zoneName: matched.name, kind: 'valid' };
    }
    // Phòng thăm 9:00–10:00: mỗi nhân vật tối đa 1 lần <= 15 s
    if (matched.id === 'phong_tham' && state.clockMinutes >= VISIT_ROOM.fromMinutes && state.clockMinutes < VISIT_ROOM.toMinutes) {
      const v = state.visitRoom[actorId];
      if (v && v.active && v.elapsedMs <= VISIT_ROOM.maxDurationMs) {
        return { zoneName: matched.name, kind: 'valid' };
      }
      return { zoneName: matched.name, kind: 'suspicious' };
    }
    return { zoneName: matched.name, kind: 'suspicious' };
  }

  if (phase === 'work_afternoon') {
    if (
      !state.isM1 &&
      matched.id === 'tram_xa' &&
      state.day >= 28 &&
      state.clockMinutes >= 14 * 60 &&
      state.clockMinutes < 15 * 60 &&
      state.clinicPassActorToday === actorId
    ) {
      return { zoneName: matched.name, kind: 'valid' };
    }
    const validZones = getEffectiveLaborZones(state, actorId, 'afternoon');
    if (validZones.includes(matched.id as LaborZoneId)) {
      return { zoneName: matched.name, kind: 'valid' };
    }
    return { zoneName: matched.name, kind: 'suspicious' };
  }

  return { zoneName: matched.name, kind: 'valid' };
}

/** Cập nhật bộ đếm 15 s Phòng thăm (9:00–10:00) mỗi tick. */
export function updateVisitRooms(state: GameState, dtMs: number): void {
  const level = getLevel(state.levelId);
  const inWindow =
    state.phase === 'work_morning' &&
    state.clockMinutes >= VISIT_ROOM.fromMinutes &&
    state.clockMinutes < VISIT_ROOM.toMinutes;
  for (const actor of Object.values(state.actors)) {
    const v = state.visitRoom[actor.id];
    if (!v) continue;
    const zoneId = findZoneAtPx(level, actor.x, actor.y)?.id;
    if (inWindow && zoneId === 'phong_tham') {
      if (!v.used && !v.active) {
        v.active = true;
        v.elapsedMs = 0;
      }
      if (v.active) {
        v.elapsedMs += dtMs;
        if (v.elapsedMs >= VISIT_ROOM.maxDurationMs) {
          v.active = false;
          v.used = true;
        }
      }
    } else if (v.active) {
      v.active = false;
      v.used = true;
    }
  }
}

export function isSoundMaskActive(state: GameState, mask: SoundMaskDef): boolean {
  const winsMap = state.isM1 ? M1_MASK_CLOCK_WINDOWS : FULL_MASK_CLOCK_WINDOWS;
  if (mask.id === 'mask_forge') {
    if (isActorForging(state.actors.ut_ren)) return true;
    const wins = winsMap.mask_forge ?? [];
    return wins.some((w) => state.clockMinutes >= w.fromMinutes && state.clockMinutes < w.toMinutes);
  }
  if (winsMap[mask.id]) {
    return winsMap[mask.id].some((w) => state.clockMinutes >= w.fromMinutes && state.clockMinutes < w.toMinutes);
  }
  return mask.activePhases.includes(state.phase);
}

export function getMaskReductionAt(state: GameState, x: number, y: number): 0 | 1 | 2 | 3 {
  if (state.phase === 'night30_m1') {
    const elapsedSec = state.phaseElapsedMs / 1000;
    for (const fc of NIGHT30_M1.firecrackers) {
      if (elapsedSec >= fc.startSec && elapsedSec < fc.endSec) return fc.maskLevel;
    }
    return 0;
  }
  if (state.phase === 'night30') {
    if (state.night30Phase === 'alarm') return 0;
    const elapsedSec = state.phaseElapsedMs / 1000;
    for (const fc of NIGHT30_FULL.firecrackers) {
      if (elapsedSec >= fc.startSec && elapsedSec < fc.endSec) return fc.maskLevel;
    }
    if (elapsedSec >= NIGHT30_FULL.sparseStartSec && elapsedSec < NIGHT30_FULL.sparseEndSec) {
      return NIGHT30_FULL.sparseVoiceMaskLevel;
    }
    return 0;
  }
  const level = getLevel(state.levelId);
  let maxRed: 0 | 1 | 2 | 3 = 0;
  for (const m of level.soundMasks) {
    if (!isSoundMaskActive(state, m)) continue;
    if (m.id === 'mask_dining') {
      if (findZoneAtPx(level, x, y)?.id !== 'nha_an') continue;
    }
    const c = tileCenterPx(m.at);
    const d = Math.hypot(x - c.x, y - c.y);
    if (d <= m.radiusTiles * TILE && m.reduction > maxRed) {
      maxRed = m.reduction;
    }
  }
  return maxRed;
}

/** Vị trí an toàn mặc định thuộc khu hợp lệ của nhân vật ở giai đoạn hiện tại (dẫn về / thả hầm). */
export function safePointForActor(state: GameState, actorId: ActorId, phase: PhaseId = state.phase): Vec2 {
  if (phase === 'rollcall_morning' || phase === 'rollcall_afternoon' || phase === 'bath') {
    return tileCenterPx(safeSpotForLevel(state.levelId, 'san_trong'));
  }
  if (phase === 'meal') return tileCenterPx(safeSpotForLevel(state.levelId, 'nha_an'));
  if (phase === 'evening' || phase === 'night' || phase === 'night30_m1' || phase === 'night30') {
    const dorm = actorId === 'ut_ren' ? 'buong_nu' : 'buong_nam';
    return tileCenterPx(safeSpotForLevel(state.levelId, dorm));
  }
  const period = phase === 'work_afternoon' ? 'afternoon' : 'morning';
  const z = getEffectiveLaborZones(state, actorId, period)[0] ?? DAY28_LABOR_ZONES[actorId][period];
  return tileCenterPx(safeSpotForLevel(state.levelId, z));
}

export function isActorEligibleForDetection(
  state: GameState,
  actorId: ActorId,
  seenLeaders?: Set<ActorId>
): boolean {
  const actor = state.actors[actorId];
  if (!actor || actor.inCellar || actor.caughtNight30 || actor.escort !== null) return false;
  if (controllerOf(state, actorId) !== null) return true;
  if (actor.aiMode === 'wait') return true;
  if (actor.aiMode === 'follow' && actor.followLeader && seenLeaders?.has(actor.followLeader)) return true;
  return false;
}

export function getPhaseRemainingSec(state: GameState): number {
  if (state.phase === 'night') {
    return Math.max(0, NIGHT_PHASE_RULES.maxDurationSec - state.phaseElapsedMs / 1000);
  }
  if (!state.isM1 && state.day === 27 && state.phase === 'rollcall_morning') {
    return Math.max(0, DAY27_ROLLCALL_MORNING_SEC - state.phaseElapsedMs / 1000);
  }
  const def = DAY_SCHEDULE.find((p) => p.id === state.phase);
  if (!def) return Infinity;
  return Math.max(0, def.durationRealSec - state.phaseElapsedMs / 1000);
}

export function getWaitStopsForState(state: GameState): readonly number[] {
  if (state.isM1) return FULL_WAIT_STOPS_BY_DAY[28];
  const d = state.day === 27 || state.day === 29 ? state.day : 28;
  return FULL_WAIT_STOPS_BY_DAY[d];
}

export function clampSuspicion(val: number): number {
  return Math.max(0, Math.min(SUSPICION.max, val));
}
