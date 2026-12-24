import { AI_RULES } from '../data/ai';
import { CHARACTERS, CLIMB_RULES, FOOT_HITBOX, MOVE_NOISE } from '../data/characters';
import { DAILY_LIMITS, INTERACT_RULES, ITEMS, RECIPES, STASH_CAPACITIES } from '../data/items';
import { FULL_REINFORCEMENTS, FULL_TILE_SCHEDULE, FULL_TIMED_GUARDS } from '../data/levelsFull';
import { M1_REINFORCEMENTS, M1_TILE_SCHEDULE, M1_TIMED_GUARDS } from '../data/levelsM1';
import { KNOCK_HINTS } from '../data/knockInput';
import { W3_STORY } from '../data/puzzles';
import { safeSpotForLevel, VISIT_ROOM } from '../data/schedule';
import { NIGHT_PATH_B_LINES } from '../data/storyFull';
import { SEARCH_RULES, SUSPICION } from '../data/suspicion';
import {
  ClimbSpot,
  findClimbSpot,
  getLevel,
  InteractableDef,
  pxToTile,
  rectHitsSolid,
  TILE,
  tileCenterPx,
  tileCharAt,
} from './level';
import { MetricSink } from './metrics';
import { appendTrailPoint } from './movement';
import { controllerOf, makeEnemyFromSpawn } from './state';
import {
  canTeachKnock,
  completeBarHandoff,
  completeTeachKnock,
  findBarHandoffTarget,
  isBarHandoffValid,
  maybeTriggerEavesdropRaid,
  startBarHandoff,
  startW3Event,
} from './storyEvents';
import {
  completeNight30BarAction,
  enterNight30M1,
  getNight30WindowAction,
  startNight30WindowAction,
  updateNight30FileBusy,
} from './night30';
import {
  checkKhaiWriteBusy,
  finishKhaiWrite,
  getKhaiWritePrompt,
  isKhaiWriteAction,
  markPuzzleOpened,
  tryStartKhaiWrite,
} from './full/khai';
import { onEnterPhaseFull } from './full/day';
import { completeBowlClue } from './full/informer';
import {
  ActorId,
  ActorState,
  BusyMeta,
  Command,
  GameState,
  HeldInput,
  ItemId,
  PayloadItem,
  PhaseId,
  PlayerSlot,
} from './types';
import {
  clampSuspicion,
  getActorZone,
  getPhaseRemainingSec,
  isDoingForbiddenAction,
  isHammerHour,
  safePointForActor,
} from './zones';

export type LogFn = (state: GameState, tag: string, message: string) => void;

export interface InteractPrompt {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/* ---------------- Hỗ trợ túi đồ & payload ---------------- */

export function pushBagItem(actor: ActorState, item: ItemId, payload: PayloadItem = null): boolean {
  const cap = CHARACTERS[actor.id].bagCapacity;
  if (actor.bag.length >= cap) return false;
  actor.bag.push(item);
  actor.bagPayloads.push(item === 'banh_tet' ? payload : null);
  return true;
}

export function removeBagItemAt(actor: ActorState, idx: number): { item: ItemId; payload: PayloadItem } | null {
  if (idx < 0 || idx >= actor.bag.length) return null;
  const [item] = actor.bag.splice(idx, 1);
  const [payload = null] = actor.bagPayloads.splice(idx, 1);
  return { item, payload };
}

export function addToStash(
  state: GameState,
  stashId: 'buong_nam' | 'buong_nu',
  item: ItemId,
  payload: PayloadItem
): boolean {
  if (state.stashes[stashId].length >= STASH_CAPACITIES[stashId]) return false;
  state.stashes[stashId].push(item);
  state.stashPayloads[stashId].push(item === 'banh_tet' ? payload : null);
  return true;
}

export function removeFromStash(
  state: GameState,
  stashId: 'buong_nam' | 'buong_nu',
  idx: number
): { item: ItemId; payload: PayloadItem } | null {
  const arr = state.stashes[stashId];
  if (idx < 0 || idx >= arr.length) return null;
  const [item] = arr.splice(idx, 1);
  const [payload = null] = state.stashPayloads[stashId].splice(idx, 1);
  return { item, payload };
}

function cancelBusy(actor: ActorState, preserveUnlock = true): void {
  if (actor.busyActionId !== 'unlock' || !preserveUnlock) {
    // Khóa cộng dồn lưu trong puzzleProgressMs nên dù reset busyProgressMs vẫn giữ tiến độ
  }
  actor.busyActionId = null;
  actor.busyProgressMs = 0;
  actor.busyTargetMs = 0;
  actor.busyMeta = null;
}

/* ---------------- Cảnh giác, Tăng cường & Lịch bản đồ ---------------- */

export function increaseCanhGiac(
  state: GameState,
  delta: number,
  causeActorId: ActorId | null,
  reason: string,
  log?: LogFn
): void {
  // T-038 #3: có sự kiện tăng Cảnh giác hôm nay (kể cả khi đã ở mức 2) → sáng mai không giảm. Chỉ bản full (giữ hash M1).
  if (!state.isM1 && delta > 0) state.canhGiacRaisedToday = true;
  const next = Math.min(2, state.canhGiac + delta) as 0 | 1 | 2;
  if (next === state.canhGiac) return;
  state.canhGiac = next;
  if (causeActorId) {
    log?.(state, 'alert', `Bạn vừa làm Cảnh giác +1: ${reason} (Cảnh giác ${next}).`);
  } else {
    log?.(state, 'alert', `Cảnh giác lên ${next}: ${reason}.`);
  }
}

export function syncScheduledWorld(state: GameState, dtMs: number, log?: LogFn): void {
  const level = getLevel(state.levelId);
  const runSchedule = (state.isM1 || state.levelId === 'full') && state.phase !== 'night30_m1' && state.phase !== 'night30' && state.phase !== 'day30_montage';
  if (runSchedule) {
    const tileSched = state.isM1 ? M1_TILE_SCHEDULE : FULL_TILE_SCHEDULE;
    const h3NamKey = state.isM1 ? '9,13' : '9,21';
    const h3NuKey = state.isM1 ? '9,16' : '9,24';
    for (const s of tileSched) {
      const k = `${s.at.x},${s.at.y}`;
      // T-038 (T-036a #11): bản full đọc trường `days` của lịch ô; M1 giữ nguyên luật cũ (giữ hash).
      const days = (s as { days?: readonly number[] }).days;
      const dayOk = state.isM1 ? (k !== '29,33' && k !== '29,25' ? true : state.day === 28) : !days || days.includes(state.day);
      const active = state.clockMinutes >= s.fromMinutes && state.clockMinutes < s.toMinutes && dayOk;
      if (active) {
        if (state.h3Active && (k === h3NamKey || k === h3NuKey)) {
          state.tileOverrides[k] = 'I';
        } else if (!state.unlockedScheduleTiles[k]) {
          state.tileOverrides[k] = s.tile;
        }
      } else {
        if (state.tileOverrides[k] === s.tile || (state.unlockedScheduleTiles[k] && state.tileOverrides[k] === 'I')) {
          delete state.tileOverrides[k];
        }
        delete state.unlockedScheduleTiles[k];
      }
    }

    // 2. TIMED_GUARDS
    if (state.isM1) {
      for (const tg of M1_TIMED_GUARDS) {
        const active = state.clockMinutes >= tg.fromMinutes && state.clockMinutes < tg.toMinutes;
        const idx = state.enemies.findIndex((e) => e.uid === tg.spawn.uid);
        if (active && idx === -1) {
          state.enemies.push(makeEnemyFromSpawn(tg.spawn, state.isM1));
        } else if (!active && idx !== -1) {
          state.enemies.splice(idx, 1);
        }
      }
    } else {
      // T-038 #7: một lính có thể có nhiều khung giờ (thư ký 6–10 và 11–18). Có mặt khi BẤT KỲ khung nào đang mở —
      // trước đây khung sau xóa luôn lính khung trước vừa sinh, nên sáng 28–29 không bao giờ có thư ký.
      const wanted: Record<string, (typeof FULL_TIMED_GUARDS)[number]['spawn'] | null> = {};
      for (const tg of FULL_TIMED_GUARDS) {
        const active =
          tg.days.includes(state.day) &&
          state.clockMinutes >= tg.fromMinutes &&
          state.clockMinutes < tg.toMinutes;
        if (active) wanted[tg.spawn.uid] = wanted[tg.spawn.uid] ?? tg.spawn;
        else if (!(tg.spawn.uid in wanted)) wanted[tg.spawn.uid] = null;
      }
      for (const [uid, spawn] of Object.entries(wanted)) {
        const idx = state.enemies.findIndex((e) => e.uid === uid);
        if (spawn && idx === -1) {
          state.enemies.push(makeEnemyFromSpawn(spawn, false));
        } else if (!spawn && idx !== -1) {
          state.enemies.splice(idx, 1);
        }
      }
    }

    // 3. REINFORCEMENTS: tự xếp hàng khi canhGiac >= 1 / 2
    const reinforcements = state.isM1 ? M1_REINFORCEMENTS : FULL_REINFORCEMENTS;
    const ensureTierQueued = (tier: 'T1' | 'T2', req: 1 | 2) => {
      if (state.canhGiac < req) return;
      const uid = tier === 'T1' ? 'reinforce_t1' : 'reinforce_t2';
      if (state.enemies.some((e) => e.uid === uid)) return;
      if (state.pendingReinforcements.some((p) => p.tier === tier)) return;
      state.pendingReinforcements.push({ tier, remainingMs: SUSPICION.reinforceDelayMs });
    };
    ensureTierQueued('T1', 1);
    ensureTierQueued('T2', 2);

    const stillPending: GameState['pendingReinforcements'] = [];
    for (const p of state.pendingReinforcements) {
      p.remainingMs = Math.max(0, p.remainingMs - dtMs);
      if (p.remainingMs > 0) {
        stillPending.push(p);
        continue;
      }
      const def = reinforcements.find((r) => r.tier === p.tier && r.phases.includes(state.phase));
      if (!def) {
        stillPending.push(p);
        continue;
      }
      const uid = p.tier === 'T1' ? 'reinforce_t1' : 'reinforce_t2';
      state.enemies.push(
        makeEnemyFromSpawn(
          {
            uid,
            kind: 'guard_patrol',
            area: 'K1',
            at: def.entry,
            angleDeg: 0,
            patrolId: def.routeId,
          },
          state.isM1
        )
      );
      log?.(state, 'reinforce', `Lính tăng cường ${p.tier} đã vào khu vực.`);
    }
    state.pendingReinforcements = stillPending;
  }

  // 4. Đèn khám 60 s trước 17:00
  const showLamp =
    (state.phase === 'work_afternoon' && getPhaseRemainingSec(state) <= SEARCH_RULES.warnBeforeSec + 1e-6) ||
    state.phase === 'rollcall_afternoon';
  const targets = showLamp ? getSearchTargets(state) : new Set<ActorId>();
  for (const a of Object.values(state.actors)) {
    a.searchLampActive = showLamp && targets.has(a.id);
  }
  void level;
}

/* ---------------- Biệt giam, Bắt quả tang, Dẫn về 3 s ---------------- */

export function sendToCellar(state: GameState, actor: ActorState, log?: LogFn): void {
  actor.inCellar = true;
  actor.cellarPhasesLeft = SUSPICION.cellarPhases;
  actor.crawl = null;
  actor.escort = null;
  cancelBusy(actor, true);
  actor.forbiddenPenaltyGiven = false;
  actor.noiseLevel = MOVE_NOISE.idle;
  actor.aiMode = 'wait';
  actor.followLeader = null;
  actor.followSeq = 0;

  for (const other of Object.values(state.actors)) {
    if (other.aiMode === 'follow' && other.followLeader === actor.id) {
      other.aiMode = 'wait';
      other.followLeader = null;
      other.followSeq = 0;
      other.bubble = { text: AI_RULES.bubbles.cutStop, remainingMs: AI_RULES.bubbleMs };
    }
  }

  const kept: ItemId[] = [];
  const keptPayloads: PayloadItem[] = [];
  const lostNames: string[] = [];
  for (let i = 0; i < actor.bag.length; i++) {
    const item = actor.bag[i];
    const payload = actor.bagPayloads[i] ?? null;
    if (ITEMS[item].contraband) {
      lostNames.push(ITEMS[item].name);
    } else {
      kept.push(item);
      keptPayloads.push(payload);
    }
  }
  actor.confiscatedBag.push(...kept);
  actor.confiscatedPayloads.push(...keptPayloads);
  actor.bag = [];
  actor.bagPayloads = [];

  const cellSpot = tileCenterPx(safeSpotForLevel(state.levelId, 'ham'));
  actor.x = cellSpot.x;
  actor.y = cellSpot.y;
  actor.trail = [];
  actor.bubble = { text: 'Vào hầm biệt giam!', remainingMs: AI_RULES.bubbleMs };

  const lostStr = lostNames.length > 0 ? ` (tịch thu ${lostNames.join(', ')})` : '';
  log?.(state, 'cellar', `${CHARACTERS[actor.id].name} bị đưa vào hầm biệt giam${lostStr}.`);

  const holderId = controllerOf(state, actor.id);
  if (holderId) {
    if (state.mode === 'solo') {
      const next = state.playableActors.find(
        (id) => id !== actor.id && !state.actors[id].inCellar && !state.actors[id].caughtNight30
      );
      if (next) state.players[holderId].actorId = next;
    } else {
      state.players[holderId].actorId = null;
    }
  }
}

export function triggerCaughtAction(state: GameState, actor: ActorState, log?: LogFn): void {
  if (!isDoingForbiddenAction(state, actor) || actor.inCellar) return;
  actor.suspicion = clampSuspicion(actor.suspicion + SUSPICION.caughtAction);

  if (actor.crawl) {
    actor.x = actor.crawl.origX;
    actor.y = actor.crawl.origY;
    actor.crawl = null;
    actor.noiseLevel = MOVE_NOISE.idle;
  }
  cancelBusy(actor, true);
  actor.bubble = { text: 'Bị bắt gặp!', remainingMs: AI_RULES.bubbleMs };
  log?.(state, 'caught', `${CHARACTERS[actor.id].name} bị bắt quả tang làm việc cấm (+${SUSPICION.caughtAction} Nghi ngờ).`);

  if (actor.suspicion >= SUSPICION.cellarAt) {
    sendToCellar(state, actor, log);
  }
}

export function triggerForbiddenSeen(state: GameState, actor: ActorState, log?: LogFn): void {
  if (actor.inCellar || actor.escort || actor.caughtNight30) return;
  if (state.phase === 'night30') {
    // T-039 #6 (GDD 7.3): bị bắt KHÔNG bật `co_nguoi_bi_thuong` — chỉ Vật ngã bật cờ này (full/khai.ts).
    actor.caughtNight30 = true;
    sendToCellar(state, actor, log);
    log?.(state, 'night30', `${CHARACTERS[actor.id].name} bị bắt trong Đêm 30!`);
    return;
  }
  if (!actor.forbiddenPenaltyGiven) {
    actor.suspicion = clampSuspicion(actor.suspicion + SUSPICION.seenForbidden);
    actor.forbiddenPenaltyGiven = true;
    log?.(state, 'forbidden', `${CHARACTERS[actor.id].name} bị thấy ở nơi cấm (+${SUSPICION.seenForbidden} Nghi ngờ).`);
  }
  if (actor.suspicion >= SUSPICION.cellarAt) {
    sendToCellar(state, actor, log);
    return;
  }
  if (actor.crawl) {
    actor.x = actor.crawl.origX;
    actor.y = actor.crawl.origY;
    actor.crawl = null;
  }
  cancelBusy(actor, true);
  const safe = safePointForActor(state, actor.id);
  actor.escort = { toX: safe.x, toY: safe.y, remainingMs: SUSPICION.escortMs };
  actor.bubble = { text: 'Đang bị dẫn ra…', remainingMs: SUSPICION.escortMs };
}

export function updateEscorts(state: GameState, dtMs: number): void {
  for (const actor of Object.values(state.actors)) {
    if (!actor.escort) continue;
    actor.noiseLevel = MOVE_NOISE.idle;
    actor.escort.remainingMs = Math.max(0, actor.escort.remainingMs - dtMs);
    if (actor.escort.remainingMs <= 0) {
      actor.x = actor.escort.toX;
      actor.y = actor.escort.toY;
      actor.escort = null;
      actor.forbiddenPenaltyGiven = false;
      actor.trail = [];
      if (actor.aiMode === 'follow') {
        actor.aiMode = 'wait';
        actor.followLeader = null;
        actor.followSeq = 0;
      }
    }
  }
}

/* ---------------- Điểm danh & Khám 17:00 ---------------- */

export function getSearchTargets(state: GameState): Set<ActorId> {
  const candidates = Object.values(state.actors).filter((a) => !a.inCellar && !a.caughtNight30);
  let maxSus = 0;
  for (const a of candidates) {
    if (a.suspicion > maxSus) maxSus = a.suspicion;
  }
  const out = new Set<ActorId>();
  for (const a of candidates) {
    const condA = maxSus >= SEARCH_RULES.minSuspicionToSearch && a.suspicion === maxSus;
    const condB = a.flaggedForSearchToday;
    if (condA || condB) out.add(a.id);
  }
  return out;
}

export function onEnterPhase(state: GameState, newPhase: PhaseId, log?: LogFn): void {
  for (const e of state.enemies) e.firstV3UsedThisPhase = false;
  for (const p of Object.values(state.players)) {
    p.mutedUntilPhaseEnd = false;
    p.muteTailMs = 0;
  }

  if (newPhase === 'night30_m1') {
    enterNight30M1(state, log);
    return;
  }

  // 1. Thả tù khỏi hầm biệt giam sau 2 giai đoạn
  for (const actor of Object.values(state.actors)) {
    if (!actor.inCellar) continue;
    actor.cellarPhasesLeft -= 1;
    if (actor.cellarPhasesLeft <= 0) {
      actor.inCellar = false;
      actor.cellarPhasesLeft = 0;
      actor.suspicion = SUSPICION.cellarReleaseAt;
      while (actor.confiscatedBag.length > 0 && actor.bag.length < CHARACTERS[actor.id].bagCapacity) {
        const it = actor.confiscatedBag.shift()!;
        const pl = actor.confiscatedPayloads.shift() ?? null;
        pushBagItem(actor, it, pl);
      }
      actor.confiscatedBag = [];
      actor.confiscatedPayloads = [];
      const spot = safePointForActor(state, actor.id, newPhase);
      actor.x = spot.x;
      actor.y = spot.y;
      log?.(state, 'cellar', `${CHARACTERS[actor.id].name} ra khỏi hầm biệt giam (Nghi ngờ ${SUSPICION.cellarReleaseAt}).`);
    }
  }

  // 2. Chuyển tuyến lính tăng cường theo giai đoạn mới
  const level = getLevel(state.levelId);
  if (state.isM1) {
    for (const tier of ['T1', 'T2'] as const) {
      const uid = tier === 'T1' ? 'reinforce_t1' : 'reinforce_t2';
      const eIdx = state.enemies.findIndex((e) => e.uid === uid);
      const def = M1_REINFORCEMENTS.find((r) => r.tier === tier && r.phases.includes(newPhase));
      if (eIdx !== -1) {
        if (def) {
          const e = state.enemies[eIdx];
          const pos = tileCenterPx(def.entry);
          e.patrolId = def.routeId;
          e.waypointIndex = 0;
          e.x = pos.x;
          e.y = pos.y;
          e.alertState = 'idle';
          e.investigateTarget = null;
          e.returning = false;
          e.returnTrail = [];
        } else {
          state.enemies.splice(eIdx, 1);
          state.pendingReinforcements.push({ tier, remainingMs: 0 });
        }
      }
    }
  } else if (state.levelId === 'full') {
    // T-038 #11, #2: tăng cường đổi lộ trình theo giai đoạn, AI về buồng 18:30, R1 lúc 21:00, đặt lại rọi đèn (full/day.ts).
    onEnterPhaseFull(state, newPhase, log);
  }

  // 3. Điểm danh (5:30, 17:00) & Khám người 17:00
  if (newPhase === 'rollcall_morning' || newPhase === 'rollcall_afternoon') {
    for (const actor of Object.values(state.actors)) {
      if (actor.inCellar) continue;
      if (controllerOf(state, actor.id) === null && actor.aiMode === 'schedule') {
        const sp = tileCenterPx(level.actorSpawns[actor.id]);
        actor.x = sp.x;
        actor.y = sp.y;
        continue;
      }
      const z = getActorZone(state, actor.x, actor.y, actor.id, newPhase);
      if (z.kind !== 'valid') {
        actor.suspicion = clampSuspicion(actor.suspicion + SUSPICION.absentRollcall);
        log?.(state, 'rollcall', `${CHARACTERS[actor.id].name} vắng điểm danh (+${SUSPICION.absentRollcall} Nghi ngờ, Cảnh giác +1).`);
        increaseCanhGiac(state, 1, actor.id, 'Vắng điểm danh', log);
        if (actor.suspicion >= SUSPICION.cellarAt) {
          sendToCellar(state, actor, log);
        } else {
          const sp = tileCenterPx(level.actorSpawns[actor.id]);
          actor.x = sp.x;
          actor.y = sp.y;
        }
      }
    }

    if (newPhase === 'rollcall_afternoon') {
      execute1700Search(state, log);
    }
  }
  if (newPhase === 'evening') {
    maybeTriggerEavesdropRaid(state, log);
  }

  syncScheduledWorld(state, 0, log);
}

function execute1700Search(state: GameState, log?: LogFn): void {
  const targets = getSearchTargets(state);
  for (const id of targets) {
    const actor = state.actors[id];
    if (!actor || actor.inCellar) continue;
    const lost: string[] = [];
    const kept: ItemId[] = [];
    const keptPayloads: PayloadItem[] = [];

    for (let i = 0; i < actor.bag.length; i++) {
      const item = actor.bag[i];
      const payload = actor.bagPayloads[i] ?? null;
      if (ITEMS[item].contraband) {
        lost.push(ITEMS[item].name);
      } else {
        kept.push(item);
        keptPayloads.push(payload);
      }
    }
    actor.bag = kept;
    actor.bagPayloads = keptPayloads;

    if (lost.length > 0) {
      actor.suspicion = clampSuspicion(actor.suspicion + SUSPICION.searchFound);
      log?.(
        state,
        'search',
        `Khám người 17:00: tịch thu ${lost.join(', ')} của ${CHARACTERS[id].name} (+${SUSPICION.searchFound} Nghi ngờ).`
      );
      if (actor.suspicion >= SUSPICION.cellarAt) {
        sendToCellar(state, actor, log);
      }
    } else {
      log?.(state, 'search', `Khám người 17:00: ${CHARACTERS[id].name} sạch sẽ.`);
    }
  }
}

/* ---------------- Đẩy thùng Hai Lò ---------------- */

export function tryPushCrate(
  state: GameState,
  actor: ActorState,
  input: HeldInput,
  dtMs: number,
  interactRising: boolean
): boolean {
  if (!input.interact) return false;
  const singleAxis = (input.moveX !== 0) !== (input.moveY !== 0);
  if (!singleAxis) return false;

  const pushX = input.moveX;
  const pushY = input.moveY;
  const cfg = CHARACTERS[actor.id];

  for (const [crateId, cratePos] of Object.entries(state.cratePositions)) {
    const halfCrate = TILE / 2;
    const hw = FOOT_HITBOX.w / 2;
    const hh = FOOT_HITBOX.h / 2;
    const aligned =
      pushX !== 0
        ? Math.abs(actor.y - cratePos.y) < halfCrate + hh - 1
        : Math.abs(actor.x - cratePos.x) < halfCrate + hw - 1;
    if (!aligned) continue;

    let gap = Infinity;
    if (pushX > 0) gap = cratePos.x - halfCrate - (actor.x + hw);
    else if (pushX < 0) gap = actor.x - hw - (cratePos.x + halfCrate);
    else if (pushY > 0) gap = cratePos.y - halfCrate - (actor.y + hh);
    else gap = actor.y - hh - (cratePos.y + halfCrate);

    if (gap < -2 || gap > INTERACT_RULES.pushCrateReachPx) continue;

    if (!cfg.canPushCrate) {
      if (interactRising) {
        actor.bubble = { text: 'Chỉ chú Hai Lò đẩy nổi.', remainingMs: 1500 };
      }
      return false;
    }

    actor.dir = pushX < 0 ? 'left' : pushX > 0 ? 'right' : pushY < 0 ? 'up' : 'down';
    const step = INTERACT_RULES.pushCrateSpeedPx * (dtMs / 1000);
    const dx = pushX * step;
    const dy = pushY * step;

    const level = getLevel(state.levelId);
    const crateBlocked = (nx: number, ny: number): boolean => {
      // Tạo bản sao cratePositions bỏ chính thùng đang đẩy để kiểm tra vật cản
      const saved = state.cratePositions[crateId];
      delete state.cratePositions[crateId];
      const hitWorld = rectHitsSolid(level, state, nx - halfCrate, ny - halfCrate, TILE, TILE, false);
      state.cratePositions[crateId] = saved;
      if (hitWorld) return true;

      for (const a of Object.values(state.actors)) {
        if (a.id === actor.id || a.inCellar || a.crawl) continue;
        if (
          nx - halfCrate < a.x + hw - 0.001 &&
          nx + halfCrate > a.x - hw + 0.001 &&
          ny - halfCrate < a.y + hh - 0.001 &&
          ny + halfCrate > a.y - hh + 0.001
        ) {
          return true;
        }
      }
      for (const e of state.enemies) {
        if (
          nx - halfCrate < e.x + hw - 0.001 &&
          nx + halfCrate > e.x - hw + 0.001 &&
          ny - halfCrate < e.y + hh - 0.001 &&
          ny + halfCrate > e.y - hh + 0.001
        ) {
          return true;
        }
      }
      return false;
    };

    let lo = 0;
    let hi = 1;
    if (!crateBlocked(cratePos.x + dx, cratePos.y + dy)) {
      lo = 1;
    } else {
      for (let i = 0; i < 10; i++) {
        const mid = (lo + hi) * 0.5;
        if (!crateBlocked(cratePos.x + dx * mid, cratePos.y + dy * mid)) lo = mid;
        else hi = mid;
      }
    }
    const mx = dx * lo;
    const my = dy * lo;
    if (Math.hypot(mx, my) > 1e-4) {
      cratePos.x += mx;
      cratePos.y += my;
      actor.x += mx;
      actor.y += my;
      actor.noiseLevel = MOVE_NOISE.walk;
    } else {
      actor.noiseLevel = MOVE_NOISE.idle;
    }
    return true;
  }

  return false;
}

/* ---------------- Leo mép mái có chỗ bám `^` (T-047a #20, D26 ý 4) ---------------- */

function climbSpotFor(state: GameState, actor: ActorState): ClimbSpot | null {
  return findClimbSpot(getLevel(state.levelId), state, actor, CLIMB_RULES.entryReachPx, FOOT_HITBOX.w, FOOT_HITBOX.h);
}

/** Ô đáp đứng được và không có ai (nhân vật hay lính) trong ô. */
function isClimbLandingFree(state: GameState, actor: ActorState, spot: ClimbSpot): boolean {
  if (!spot.landOpen) return false;
  const inLandTile = (p: { x: number; y: number }): boolean => {
    const t = pxToTile(p.x, p.y);
    return t.x === spot.land.x && t.y === spot.land.y;
  };
  return !Object.values(state.actors).some((a) => a.id !== actor.id && inLandTile(a)) && !state.enemies.some(inLandTile);
}

function sayClimbBlocked(actor: ActorState): void {
  actor.bubble = { text: CLIMB_RULES.blockedBubble, remainingMs: CLIMB_RULES.blockedBubbleMs };
}

/** Bấm E khi đang quay mặt vào ô `^`. Trả true khi Út bắt đầu leo. */
function startClimb(state: GameState, actor: ActorState, spot: ClimbSpot): boolean {
  if (!CHARACTERS[actor.id].canClimb) {
    actor.bubble = { text: NIGHT_PATH_B_LINES.climbOnlyUt, remainingMs: CLIMB_RULES.onlyUtBubbleMs };
    return false;
  }
  if (!isClimbLandingFree(state, actor, spot)) {
    sayClimbBlocked(actor);
    return false;
  }
  actor.busyActionId = 'climb';
  actor.busyProgressMs = 0;
  actor.busyTargetMs = CLIMB_RULES.durationMs;
  actor.busyMeta = { action: 'climb', tx: spot.wall.x, ty: spot.wall.y };
  return true;
}

/**
 * Leo xong: sang tâm ô đáp. Suốt lúc leo Út vẫn ở ô đứng (lính thấy, nghe ở đó) nên hủy giữa chừng không phải trả về đâu.
 * Vệt bước ghi `cut` ở ô đứng: người đang Theo không qua được.
 */
function finishClimb(state: GameState, actor: ActorState, log?: LogFn): void {
  const spot = climbSpotFor(state, actor);
  if (!spot || !isClimbLandingFree(state, actor, spot)) {
    sayClimbBlocked(actor);
    return;
  }
  appendTrailPoint(actor, actor.x, actor.y, true);
  const p = tileCenterPx(spot.land);
  actor.x = p.x;
  actor.y = p.y;
  log?.(state, 'climb', `${CHARACTERS[actor.id].name} leo qua mép mái (${spot.wall.x},${spot.wall.y}).`);
}

/** Đang leo mà không còn ai cầm (đổi nhân vật, rớt mạng) = thả E: hủy, đứng nguyên chỗ. Chui thì khác: tự chạy hết. */
export function cancelUnheldClimbs(state: GameState): void {
  for (const actor of Object.values(state.actors)) {
    if (actor.busyActionId === 'climb' && controllerOf(state, actor.id) === null) cancelBusy(actor, false);
  }
}

/* ---------------- Gợi ý nút E & Hành động giữ E ---------------- */

function findLockedIronDoorNear(state: GameState, actor: ActorState): { tx: number; ty: number } | null {
  const level = getLevel(state.levelId);
  const t = pxToTile(actor.x, actor.y);
  let best: { tx: number; ty: number; d: number } | null = null;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = t.x + dx;
      const ty = t.y + dy;
      if (tileCharAt(level, state, tx, ty) !== 'i') continue;
      if (state.isM1 && tx === 66 && ty === 13) continue; // cửa trạm xá ngoài M1
      if (!state.isM1 && ((tx === 66 && ty === 21) || (tx === 45 && ty === 13) || (tx === 30 && ty === 8))) continue;
      const c = tileCenterPx({ x: tx, y: ty });
      const d = Math.hypot(actor.x - c.x, actor.y - c.y);
      if (d <= INTERACT_RULES.interactRadiusPx && (!best || d < best.d)) {
        best = { tx, ty, d };
      }
    }
  }
  return best ? { tx: best.tx, ty: best.ty } : null;
}

export function findNearestInteractable(state: GameState, actor: ActorState): InteractableDef | null {
  const level = getLevel(state.levelId);
  let best: InteractableDef | null = null;
  let bestDist = Infinity;
  for (const item of level.interactables) {
    const p = tileCenterPx(item.at);
    const d = Math.hypot(actor.x - p.x, actor.y - p.y);
    if (d <= INTERACT_RULES.interactRadiusPx && d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

/**
 * Tạo nhãn gợi ý [E] cho WorldScene vẽ ở ô gần nhất. `opts.knockBoardOpen`: bàn gõ đang mở trên máy này (trạng thái UI, sim không biết) —
 * khi đó E ở góc gõ là gõ tường (T-030), nhãn phải nói đúng vậy (T-031).
 */
export function getInteractPrompt(
  state: GameState,
  actor: ActorState,
  opts: { knockBoardOpen?: boolean } = {}
): InteractPrompt | null {
  if (actor.crawl || actor.escort || actor.inCellar) return null;

  const n30Action = getNight30WindowAction(state, actor);
  if (n30Action) {
    const label =
      n30Action === 'file_bars'
        ? '[E] Dũa song (giữ trong pháo)'
        : n30Action === 'lift_bars'
          ? '[E] Nhấc song (3 s)'
          : '[E] Qua cửa sổ lên mái (1 s)';
    return { label, x: actor.x, y: actor.y, w: 20, h: 20 };
  }

  const climb = climbSpotFor(state, actor);
  if (climb && CHARACTERS[actor.id].canClimb && isClimbLandingFree(state, actor, climb)) {
    const p = tileCenterPx(climb.wall);
    return { label: CLIMB_RULES.promptLabel, x: p.x, y: p.y, w: 20, h: 20 };
  }

  if (canTeachKnock(state, actor)) {
    return { label: '[E] Học gõ Ai/Đâu', x: actor.x, y: actor.y, w: 20, h: 20 };
  }

  const barTarget = findBarHandoffTarget(state, actor);
  if (barTarget && (actor.bag.length > 0 || actor.storyItems.length > 0)) {
    return {
      label: `[E] Chuyền qua song: ${CHARACTERS[barTarget.id].name}`,
      x: (actor.x + barTarget.x) * 0.5,
      y: (actor.y + barTarget.y) * 0.5,
      w: 20,
      h: 20,
    };
  }

  if (actor.id === 'ut_ren') {
    const door = findLockedIronDoorNear(state, actor);
    if (door) {
      const p = tileCenterPx({ x: door.tx, y: door.ty });
      return { label: '[E] Mở khóa', x: p.x, y: p.y, w: 20, h: 20 };
    }
  }

  // T-039 #3: Khải ở bàn viết buồng nam / bàn góc nhà ăn — nhãn nói đúng việc sẽ viết khi giữ E.
  if (!state.isM1 && actor.id === 'thay_khai') {
    const wp = getKhaiWritePrompt(state, actor);
    if (wp) return wp;
  }

  const near = findNearestInteractable(state, actor);
  if (!near) return null;
  const p = tileCenterPx(near.at);
  let label = `[E] ${near.label}`;
  if (near.kind === 'vent' && actor.id === 'ti_sao') label = '[E] Chui';
  else if (near.kind === 'scrap' || near.kind === 'secret_scrap') label = '[E] Nhặt Sắt vụn';
  else if (near.kind === 'kitchen' && near.id === 'kho_bep_ke') label = '[E] Lấy Sáp nến';
  else if (near.kind === 'stash') label = '[E] Chỗ giấu';
  else if (near.kind === 'forge' && near.id === 'forge_main') label = '[E] Rèn chìa (R3)';
  else if (near.kind === 'vp_cabinet' && near.id === 'vp_key_hook') label = '[E] Ấn khuôn (R2)';
  else if (near.kind === 'bars' && near.id === 'bars_tham') label = '[E] Đưa bánh thăm';
  else if (near.kind === 'clue') label = '[E] Đọc manh mối';
  else if (near.kind === 'knock') {
    // T-031 (L1): nhãn khớp hành vi E — bàn mở thì E là gõ; bàn đóng thì E mở bàn (+ bắt đầu W3 từ 20:00).
    label = opts.knockBoardOpen
      ? KNOCK_HINTS.labelKnock
      : state.clockMinutes >= W3_STORY.unlockMinutes && state.knockState.w3Stage === 'not_started' && !state.puzzlesSolved.W3
        ? KNOCK_HINTS.labelOpenBoardW3
        : KNOCK_HINTS.labelOpenBoard;
  }
  return { label, x: p.x, y: p.y, w: 20, h: 20 };
}

export function startHoldInteract(
  state: GameState,
  actor: ActorState,
  player: PlayerSlot,
  metrics?: MetricSink,
  log?: LogFn
): boolean {
  if (actor.busyActionId) return false;

  if (startNight30WindowAction(state, actor, player, metrics)) {
    return true;
  }

  // 0. Quay mặt vào mép mái `^`: Út Leo, người khác chỉ có bong bóng.
  const climb = climbSpotFor(state, actor);
  if (climb) return startClimb(state, actor, climb);

  // 0a. Học gõ "Ai", "Đâu" từ Út (12:00–14:00 tại xưởng, N0)
  if (canTeachKnock(state, actor)) {
    actor.busyActionId = 'teach_knock';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = INTERACT_RULES.teachKnockMs;
    actor.busyMeta = { action: 'teach_knock', targetActorId: 'ut_ren' };
    return true;
  }

  // 0b. Trao đồ qua song sắt (nếu có đồng đội đứng phía bên kia song và đang cầm đồ)
  const nearPre = findNearestInteractable(state, actor);
  const isP5VisitWindow =
    nearPre?.id === 'bars_tham' &&
    state.clockMinutes >= VISIT_ROOM.fromMinutes &&
    state.clockMinutes < VISIT_ROOM.toMinutes &&
    actor.bag.some((it, i) => it === 'banh_tet' && actor.bagPayloads[i] === 'p5_note');
  if (!isP5VisitWindow) {
    const barTarget = findBarHandoffTarget(state, actor);
    if (barTarget && (actor.bag.length > 0 || actor.storyItems.length > 0)) {
      const ok = startBarHandoff(
        state,
        actor,
        player,
        barTarget.id,
        actor.bag.length > 0 ? 0 : undefined,
        actor.bag.length === 0 ? actor.storyItems[0] : undefined,
        true,
        metrics
      );
      if (ok) return true;
    }
  }

  // 1. Út mở khóa cửa 'i'
  if (actor.id === 'ut_ren') {
    const door = findLockedIronDoorNear(state, actor);
    if (door) {
      const key = `unlock_${door.tx}_${door.ty}`;
      actor.busyActionId = 'unlock';
      actor.busyProgressMs = state.puzzleProgressMs[key] ?? 0;
      actor.busyTargetMs = INTERACT_RULES.unlockIronMs;
      actor.busyMeta = { action: 'unlock', tx: door.tx, ty: door.ty };
      metrics?.(state, {
        kind: 'forbidden_action_start',
        guardId: null,
        speakerPlayerId: player.id,
        speakerActorId: actor.id,
        voiceLevel: null,
        distTiles: null,
        inMask: actor.maskReduction > 0,
      });
      return true;
    }
  }

  // T-039 #3: Khải Đọc & viết (giữ E ở bàn viết buồng nam / bàn góc nhà ăn; thả là hủy, không cộng dồn).
  if (!state.isM1 && actor.id === 'thay_khai' && tryStartKhaiWrite(state, actor, player, undefined, metrics)) {
    return true;
  }

  const near = findNearestInteractable(state, actor);
  if (!near) return false;

  if (near.kind === 'clinic_door') {
    actor.bubble = { text: 'Trạm xá đóng ở bản thử này.', remainingMs: 1500 };
    return false;
  }

  if (near.kind === 'lore') {
    // T-039 #4: đọc vè W1 = lần đầu mở câu đố (mốc 60/120/180 s của gợi ý).
    if (!state.isM1 && near.id === 'ca_khac_w1') markPuzzleOpened(state, 'W1');
    actor.bubble = { text: 'Hình cá khắc — đã mở sổ cá W1.', remainingMs: 1800 };
    return false;
  }

  if (near.kind === 'hint_spot') {
    actor.bubble = { text: 'Chỗ đặt nồi lá che mắt gác VP.', remainingMs: 1800 };
    return false;
  }

  if (near.kind === 'knock') {
    if (state.clockMinutes >= W3_STORY.unlockMinutes && !state.puzzlesSolved.W3) {
      return startW3Event(state, actor, log);
    }
    actor.bubble = { text: 'Nhấn K để mở bàn gõ tường 12 từ.', remainingMs: 1800 };
    return false;
  }

  // Bát manh mối (11:00–12:00)
  if (near.kind === 'clue' && near.id === 'bat_manh_moi') {
    if (state.phase !== 'meal') {
      actor.bubble = { text: 'Chỉ xem được vào giờ cơm (11:00–12:00).', remainingMs: 1500 };
      return false;
    }
    actor.busyActionId = 'clue';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = INTERACT_RULES.clueReadMs;
    actor.busyMeta = { action: 'clue', interactId: near.id };
    return true;
  }

  // Nhặt đồ cơ bản (sáp, sắt vụn, sắt vụn sân sau, dây phơi, giấy trắng VP)
  if (
    near.id === 'kho_bep_ke' ||
    near.id === 'scrap_pile' ||
    near.id === 'bi_mat_san_sau' ||
    (!state.isM1 && (near.id === 'day_phoi' || near.id === 'vp_paper'))
  ) {
    if (near.id === 'bi_mat_san_sau' && state.pickedUpOnce.bi_mat_san_sau) {
      actor.bubble = { text: 'Đã lấy hết sắt vụn ở đây.', remainingMs: 1500 };
      return false;
    }
    if ((near.id === 'kho_bep_ke' || near.id === 'scrap_pile' || near.id === 'day_phoi' || near.id === 'vp_paper') && state.dailyPickups[near.id]) {
      actor.bubble = { text: 'Hôm nay đã lấy rồi.', remainingMs: 1500 };
      return false;
    }
    if (actor.bag.length >= CHARACTERS[actor.id].bagCapacity) {
      actor.bubble = { text: 'Túi đầy.', remainingMs: 1500 };
      return false;
    }
    actor.busyActionId = 'pickup';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = INTERACT_RULES.pickupMs;
    actor.busyMeta = { action: 'pickup', interactId: near.id };
    return true;
  }

  // M2: Bảng tin sân trong (seen_stamp) / Tủ 3 ngăn VP (ledger_3 P8) / Trạm xá (ledger_2, medicine) / Bát khoai (potato_stamp)
  if (!state.isM1 && near.id === 'bang_tin') {
    if (actor.id !== 'ut_ren') {
      actor.bubble = { text: 'Cần Út Rèn coi dấu.', remainingMs: 1500 };
      return false;
    }
    state.pickedUpOnce.seen_stamp = true;
    actor.bubble = { text: 'Út: Nhớ kỹ mẫu dấu bảng tin!', remainingMs: 2000 };
    log?.(state, 'puzzle', 'P10: Út Rèn xem xong mẫu dấu ở bảng tin.');
    return false;
  }
  if (!state.isM1 && near.id === 'khoai_nha_an') {
    if (actor.id !== 'ut_ren' || !state.pickedUpOnce.seen_stamp || state.dailyPickups.khoai_nha_an) {
      actor.bubble = { text: 'Cần Út Rèn đã xem mẫu dấu.', remainingMs: 1500 };
      return false;
    }
    actor.busyActionId = 'pickup';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = 4000;
    actor.busyMeta = { action: 'pickup', interactId: 'khoai_nha_an' };
    return true;
  }
  if (!state.isM1 && near.id === 'vp_cabinet') {
    if (actor.id !== 'ut_ren') {
      actor.bubble = { text: 'Cần Út mở khóa tủ sắt VP.', remainingMs: 1500 };
      return false;
    }
    if (state.puzzlesSolved.P8) return false;
    const key = 'unlock_vp_cabinet';
    actor.busyActionId = 'unlock';
    actor.busyProgressMs = state.puzzleProgressMs[key] ?? 0;
    actor.busyTargetMs = 8000;
    actor.busyMeta = { action: 'unlock', interactId: 'vp_cabinet' };
    return true;
  }
  if (!state.isM1 && (near.id === 'tram_xa_ledger2' || near.id === 'tram_xa_meds' || near.id === 'kho_xuong_wire')) {
    if (state.pickedUpOnce[near.id] || state.dailyPickups[near.id]) return false;
    actor.busyActionId = 'pickup';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = near.id === 'kho_xuong_wire' ? 500 : 1500;
    actor.busyMeta = { action: 'pickup', interactId: near.id };
    return true;
  }
  if (!state.isM1 && near.id === 'forge_table') {
    if (actor.id !== 'ut_ren') return false;
    if (actor.bag.includes('wire') && actor.bag.includes('whetstone')) {
      actor.busyActionId = 'craft_R1';
      actor.busyProgressMs = 0;
      actor.busyTargetMs = 8000;
      actor.busyMeta = { action: 'craft_R1', interactId: 'forge_table' };
      return true;
    }
    if (!state.dailyPickups.forge_table && actor.bag.length < CHARACTERS[actor.id].bagCapacity) {
      actor.busyActionId = 'pickup';
      actor.busyProgressMs = 0;
      actor.busyTargetMs = INTERACT_RULES.pickupMs;
      actor.busyMeta = { action: 'pickup', interactId: 'forge_table' };
      return true;
    }
  }

  // P3 R2: Tí ấn khuôn sáp tại vp_key_hook
  if (near.id === 'vp_key_hook') {
    if (!actor.bag.includes('wax')) {
      actor.bubble = { text: 'Cần có Sáp nến để ấn khuôn.', remainingMs: 1500 };
      return false;
    }
    const r2 = RECIPES.find((r) => r.id === 'R2')!;
    actor.busyActionId = 'craft_R2';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = r2.craftMs;
    actor.busyMeta = { action: 'craft_R2', interactId: near.id };
    metrics?.(state, {
      kind: 'forbidden_action_start',
      guardId: null,
      speakerPlayerId: player.id,
      speakerActorId: actor.id,
      voiceLevel: null,
      distTiles: null,
      inMask: actor.maskReduction > 0,
    });
    return true;
  }

  // P4 R3 hoặc P6 R4: Út rèn tại forge_main
  if (near.id === 'forge_main') {
    if (actor.id !== 'ut_ren') {
      actor.bubble = { text: 'Chỉ Út mới rèn được.', remainingMs: 1500 };
      return false;
    }
    if (actor.bag.includes('wax_mold') && actor.bag.includes('scrap_iron')) {
      if (!isHammerHour(state)) {
        const msg = 'Chỉ rèn chìa xưởng trong giờ búa (12:00–14:00).';
        actor.bubble = { text: msg, remainingMs: 2000 };
        log?.(state, 'craft', msg);
        return false;
      }
      const r3 = RECIPES.find((r) => r.id === 'R3')!;
      actor.busyActionId = 'craft_R3';
      actor.busyProgressMs = 0;
      actor.busyTargetMs = r3.craftMs;
      actor.busyMeta = { action: 'craft_R3', interactId: near.id };
      return true;
    }
    if (!state.isM1 && actor.bag.includes('clothesline') && actor.bag.includes('scrap_iron')) {
      actor.busyActionId = 'craft_R4';
      actor.busyProgressMs = 0;
      actor.busyTargetMs = 8000;
      actor.busyMeta = { action: 'craft_R4', interactId: near.id };
      return true;
    }
    actor.bubble = { text: 'Cần Khuôn sáp / Dây phơi + Sắt vụn.', remainingMs: 1500 };
    return false;
  }

  // P5 & Thư cho mạ: đưa qua bars_tham (9:00–10:00)
  if (near.id === 'bars_tham') {
    if (state.clockMinutes < VISIT_ROOM.fromMinutes || state.clockMinutes >= VISIT_ROOM.toMinutes) {
      actor.bubble = { text: 'Buổi thăm chỉ mở lúc 9:00–10:00.', remainingMs: 1500 };
      return false;
    }
    const banhIdx = actor.bag.findIndex((it, i) => it === 'banh_tet' && actor.bagPayloads[i] === 'p5_note');
    if (banhIdx !== -1) {
      actor.busyActionId = 'visit_give';
      actor.busyProgressMs = 0;
      actor.busyTargetMs = INTERACT_RULES.visitGiveMs;
      actor.busyMeta = { action: 'visit_give', interactId: near.id, bagIndex: banhIdx };
      return true;
    }
    if (!state.isM1 && actor.storyItems.includes('letter_written')) {
      actor.busyActionId = 'visit_give';
      actor.busyProgressMs = 0;
      actor.busyTargetMs = INTERACT_RULES.visitGiveMs;
      actor.busyMeta = { action: 'visit_give', interactId: 'letter_written' };
      return true;
    }
    actor.bubble = { text: 'Cần Bánh tét giấu thư (P5) hoặc Thư cho mạ.', remainingMs: 1800 };
    return false;
  }

  // Chỗ giấu: dùng E nhanh (lấy món đầu nếu túi chưa đầy, ngược lại cất món đầu)
  if (near.kind === 'stash') {
    const stashId = near.id === 'stash_nu' ? 'buong_nu' : 'buong_nam';
    if (actor.bag.length > 0 && state.stashes[stashId].length < STASH_CAPACITIES[stashId]) {
      return startStashOp(state, actor, stashId, 'put', 0, undefined);
    }
    if (state.stashes[stashId].length > 0 && actor.bag.length < CHARACTERS[actor.id].bagCapacity) {
      return startStashOp(state, actor, stashId, 'take', undefined, 0);
    }
  }

  return false;
}

function isHoldRequiredAction(action: string, meta?: BusyMeta): boolean {
  if (action === 'handoff_bars' || action === 'handoff_contraband') {
    return Boolean(meta?.handoffBars);
  }
  return (
    action === 'unlock' ||
    action === 'pickup' ||
    action === 'craft_R1' ||
    action === 'craft_R2' ||
    action === 'craft_R3' ||
    action === 'craft_R4' ||
    action === 'visit_give' ||
    action === 'clue' ||
    action === 'teach_knock' ||
    action === 'file_bars' ||
    action === 'lift_bars' ||
    action === 'climb_window' ||
    action === 'climb' ||
    isKhaiWriteAction(action)
  );
}

export function updateBusyAction(
  state: GameState,
  actor: ActorState,
  holder: PlayerSlot | null,
  dtMs: number,
  log?: LogFn
): void {
  if (updateNight30FileBusy(state, actor, holder, dtMs, log)) {
    return;
  }

  const action = actor.busyActionId;
  const meta = actor.busyMeta;
  if (!action || !meta) return;

  // Giữ E cho hành động tương tác thế giới: thả E là dừng
  if (isHoldRequiredAction(action, meta)) {
    if (!holder || !holder.input.interact) {
      cancelBusy(actor, true);
      return;
    }
  }

  // Kiểm tra giữ khoảng cách cho trao đồ / qua song / dạy gõ
  if (action === 'give_item' || action === 'give_contraband') {
    const target = meta.targetActorId ? state.actors[meta.targetActorId] : null;
    if (!target || target.inCellar || Math.hypot(target.x - actor.x, target.y - actor.y) > INTERACT_RULES.giveCancelRangePx) {
      cancelBusy(actor, false);
      actor.bubble = { text: 'Đứng quá xa để trao.', remainingMs: 1500 };
      return;
    }
  }
  if (action === 'handoff_bars' || action === 'handoff_contraband') {
    const target = meta.targetActorId ? state.actors[meta.targetActorId] : null;
    if (!target || !isBarHandoffValid(state, actor, target)) {
      cancelBusy(actor, false);
      actor.bubble = { text: 'Rời khỏi song sắt.', remainingMs: 1500 };
      return;
    }
  }
  if (action === 'teach_knock' && !canTeachKnock(state, actor)) {
    cancelBusy(actor, false);
    actor.bubble = { text: 'Đứng gần Út ở xưởng để học gõ.', remainingMs: 1500 };
    return;
  }
  // T-039 #3: viết thư cần người giữ giấy trong tầm suốt lúc viết; đồ của R5 phải còn trong túi.
  if (isKhaiWriteAction(action) && !checkKhaiWriteBusy(state, actor)) {
    cancelBusy(actor, false);
    return;
  }
  // Út bị đưa đi chỗ khác giữa lúc leo (điểm danh 17:00…) → hủy, không nhảy lên mái từ chỗ mới.
  if (action === 'climb') {
    const spot = climbSpotFor(state, actor);
    if (!spot || spot.wall.x !== meta.tx || spot.wall.y !== meta.ty) {
      cancelBusy(actor, false);
      return;
    }
  }
  if (meta.interactId) {
    const level = getLevel(state.levelId);
    const def = level.interactables.find((i) => i.id === meta.interactId);
    if (def) {
      const p = tileCenterPx(def.at);
      if (Math.hypot(actor.x - p.x, actor.y - p.y) > INTERACT_RULES.interactRadiusPx + 6) {
        cancelBusy(actor, true);
        return;
      }
    }
  }

  if (action === 'unlock' || action === 'craft_R3' || action === 'handoff_bars' || action === 'handoff_contraband' || action === 'lift_bars' || action === 'climb_window') {
    actor.noiseLevel = action === 'craft_R3' ? MOVE_NOISE.run : MOVE_NOISE.walk;
  } else if (action === 'kitchen_cook') {
    actor.noiseLevel = MOVE_NOISE.walk;
  } else if (action === 'teach_knock') {
    actor.noiseLevel = MOVE_NOISE.idle;
  } else if (action === 'climb') {
    actor.noiseLevel = CLIMB_RULES.noiseLevel;
  }

  actor.busyProgressMs = Math.min(actor.busyTargetMs, actor.busyProgressMs + dtMs);
  if (action === 'unlock' && meta.tx !== undefined && meta.ty !== undefined) {
    state.puzzleProgressMs[`unlock_${meta.tx}_${meta.ty}`] = actor.busyProgressMs;
  } else if (action === 'unlock' && meta.interactId === 'vp_cabinet') {
    state.puzzleProgressMs.unlock_vp_cabinet = actor.busyProgressMs;
  }

  if (actor.busyProgressMs < actor.busyTargetMs) return;

  // --- Hoàn thành hành động ---
  finishBusyAction(state, actor, action, meta, log);
  actor.busyActionId = null;
  actor.busyProgressMs = 0;
  actor.busyTargetMs = 0;
  actor.busyMeta = null;
}

function finishBusyAction(
  state: GameState,
  actor: ActorState,
  action: string,
  meta: BusyMeta,
  log?: LogFn
): void {
  if (completeNight30BarAction(state, actor, action, log)) {
    return;
  }

  if (isKhaiWriteAction(action)) {
    finishKhaiWrite(state, actor, meta, log);
    return;
  }

  if (action === 'climb') {
    finishClimb(state, actor, log);
    return;
  }

  if (action === 'unlock' && meta.interactId === 'vp_cabinet') {
    if (!actor.storyItems.includes('ledger_3')) actor.storyItems.push('ledger_3');
    state.puzzlesSolved.P8 = true;
    state.puzzlesDone.P8 = 'done';
    if (controllerOf(state, 'thay_khai') !== null) state.khaiP3Shared = true;
    delete state.puzzleProgressMs.unlock_vp_cabinet;
    log?.(state, 'puzzle', 'P8 hoàn thành: Lấy Sổ Chạp 3 từ tủ văn phòng!');
    return;
  }

  if (action === 'unlock' && meta.tx !== undefined && meta.ty !== undefined) {
    const k = `${meta.tx},${meta.ty}`;
    state.tileOverrides[k] = 'I';
    state.unlockedScheduleTiles[k] = true;
    delete state.puzzleProgressMs[`unlock_${meta.tx}_${meta.ty}`];
    log?.(state, 'unlock', `${CHARACTERS[actor.id].name} đã mở khóa cửa (${meta.tx},${meta.ty}).`);
    return;
  }

  if (action === 'pickup') {
    if (meta.interactId === 'kho_bep_ke' && !state.dailyPickups.kho_bep_ke) {
      if (pushBagItem(actor, 'wax')) {
        state.dailyPickups.kho_bep_ke = true;
        log?.(state, 'item', `${CHARACTERS[actor.id].name} lấy Sáp nến.`);
      }
    } else if (meta.interactId === 'scrap_pile' && !state.dailyPickups.scrap_pile) {
      if (pushBagItem(actor, 'scrap_iron')) {
        state.dailyPickups.scrap_pile = true;
        log?.(state, 'item', `${CHARACTERS[actor.id].name} lấy Sắt vụn.`);
      }
    } else if (meta.interactId === 'bi_mat_san_sau' && !state.pickedUpOnce.bi_mat_san_sau) {
      if (pushBagItem(actor, 'scrap_iron')) {
        state.pickedUpOnce.bi_mat_san_sau = true;
        log?.(state, 'item', `${CHARACTERS[actor.id].name} tìm thấy bó Sắt vụn giấu dưới rêu!`);
      }
    } else if (meta.interactId === 'day_phoi' && !state.dailyPickups.day_phoi) {
      if (pushBagItem(actor, 'clothesline')) {
        state.dailyPickups.day_phoi = true;
        log?.(state, 'item', `${CHARACTERS[actor.id].name} lấy Dây phơi.`);
      }
    } else if (meta.interactId === 'vp_paper' && !state.dailyPickups.vp_paper) {
      if (pushBagItem(actor, 'paper')) {
        state.dailyPickups.vp_paper = true;
        log?.(state, 'item', `${CHARACTERS[actor.id].name} lấy Giấy trắng văn phòng.`);
      }
    } else if (meta.interactId === 'khoai_nha_an' && !state.dailyPickups.khoai_nha_an) {
      if (pushBagItem(actor, 'potato_stamp')) {
        state.dailyPickups.khoai_nha_an = true;
        log?.(state, 'item', 'P10: Khắc xong Con dấu củ khoai.');
      }
    } else if (meta.interactId === 'forge_table' && !state.dailyPickups.forge_table) {
      if (pushBagItem(actor, 'whetstone')) {
        state.dailyPickups.forge_table = true;
        log?.(state, 'item', `${CHARACTERS[actor.id].name} lấy Đá mài.`);
      }
    } else if (meta.interactId === 'tram_xa_ledger2' && !state.pickedUpOnce.tram_xa_ledger2) {
      state.pickedUpOnce.tram_xa_ledger2 = true;
      if (!actor.storyItems.includes('ledger_2')) actor.storyItems.push('ledger_2');
      state.puzzlesSolved.P7 = true;
      state.puzzlesDone.P7 = 'done';
      log?.(state, 'puzzle', 'P7 hoàn thành: Lấy Sổ Chạp 2 dưới giường trạm xá!');
    } else if (meta.interactId === 'tram_xa_meds' && !state.pickedUpOnce.tram_xa_meds) {
      state.pickedUpOnce.tram_xa_meds = true;
      if (!actor.storyItems.includes('medicine')) actor.storyItems.push('medicine');
      log?.(state, 'item', 'Lấy được Thuốc ở tủ trạm xá.');
    } else if (meta.interactId === 'kho_xuong_wire' && !state.dailyPickups.kho_xuong_wire) {
      if (pushBagItem(actor, 'wire')) {
        state.dailyPickups.kho_xuong_wire = true;
        state.puzzlesSolved.P1 = true;
        state.puzzlesDone.P1 = 'done';
        log?.(state, 'puzzle', `P1 hoàn thành: ${CHARACTERS[actor.id].name} lấy Cuộn kẽm ở kho xưởng!`);
      }
    }
    return;
  }

  if (action === 'craft_R1') {
    const wireIdx = actor.bag.indexOf('wire');
    const stIdx = actor.bag.indexOf('whetstone');
    if (wireIdx !== -1 && stIdx !== -1) {
      removeBagItemAt(actor, Math.max(wireIdx, stIdx));
      removeBagItemAt(actor, Math.min(wireIdx, stIdx));
      pushBagItem(actor, 'file');
      state.puzzlesSolved.P2 = true;
      state.puzzlesDone.P2 = 'done';
      log?.(state, 'puzzle', 'P2 hoàn thành: Út Rèn đã rèn xong Dũa sắt!');
    }
    return;
  }

  if (action === 'craft_R4') {
    const clIdx = actor.bag.indexOf('clothesline');
    const irIdx = actor.bag.indexOf('scrap_iron');
    if (clIdx !== -1 && irIdx !== -1) {
      removeBagItemAt(actor, Math.max(clIdx, irIdx));
      removeBagItemAt(actor, Math.min(clIdx, irIdx));
      pushBagItem(actor, 'grapple');
      state.puzzlesSolved.P6 = true;
      state.puzzlesDone.P6 = 'done';
      log?.(state, 'puzzle', 'P6 hoàn thành: Út Rèn làm xong Dây móc tường biển!');
    }
    return;
  }

  if (action === 'clue') {
    if (!state.isM1) return completeBowlClue(state, actor, log); // T-045 #4: chữ của kẻ thật, chỉ tới máy người đọc
    if (!state.cluesRead.includes('clue_1')) state.cluesRead.push('clue_1');
    actor.bubble = { text: 'Đọc mảnh giấy dưới bát.', remainingMs: 2000 };
    log?.(state, 'clue', `${CHARACTERS[actor.id].name} đọc manh mối dưới bát cơm.`);
    return;
  }

  if (action === 'craft_R2') {
    const waxIdx = actor.bag.indexOf('wax');
    if (waxIdx !== -1) {
      removeBagItemAt(actor, waxIdx);
      pushBagItem(actor, 'wax_mold');
      state.puzzlesSolved.P3 = true;
      log?.(state, 'puzzle', 'P3 hoàn thành: Đã ấn Khuôn sáp chìa văn phòng!');
    }
    return;
  }

  if (action === 'craft_R3') {
    const moldIdx = actor.bag.indexOf('wax_mold');
    const ironIdx = actor.bag.indexOf('scrap_iron');
    if (moldIdx !== -1 && ironIdx !== -1) {
      const hi = Math.max(moldIdx, ironIdx);
      const lo = Math.min(moldIdx, ironIdx);
      removeBagItemAt(actor, hi);
      removeBagItemAt(actor, lo);
      pushBagItem(actor, 'workshop_key');
      state.puzzlesSolved.P4 = true;
      log?.(state, 'puzzle', 'P4 hoàn thành: Út Rèn đã rèn Chìa xưởng!');
    }
    return;
  }

  if (action === 'visit_give') {
    if (meta.interactId === 'letter_written') {
      const idx = actor.storyItems.indexOf('letter_written');
      if (idx !== -1) {
        actor.storyItems.splice(idx, 1);
        state.flags.nho_gui_tin = true;
        // T-045 F2: mục tiêu bí mật của Tí — tag `rieng` không gửi tới máy khách (net/snapshot.ts).
        log?.(state, 'rieng', 'Đã gửi thư về cho mạ trong buổi thăm!');
      }
      return;
    }
    if (meta.bagIndex !== undefined) {
      const removed = removeBagItemAt(actor, meta.bagIndex);
      if (removed && removed.item === 'banh_tet' && removed.payload === 'p5_note') {
        state.puzzlesSolved.P5 = true;
        state.puzzlesDone.P5 = 'done';
        log?.(state, 'puzzle', 'P5 hoàn thành: Đã gửi thư mật qua bánh tét!');
      }
    }
    return;
  }

  if (action === 'give_item' || action === 'give_contraband') {
    const target = meta.targetActorId ? state.actors[meta.targetActorId] : null;
    if (!target) return;
    if (meta.bagIndex !== undefined) {
      const removed = removeBagItemAt(actor, meta.bagIndex);
      if (!removed) return;
      if (!pushBagItem(target, removed.item, removed.payload)) {
        pushBagItem(actor, removed.item, removed.payload);
        actor.bubble = { text: 'Túi đầy.', remainingMs: 1500 };
        return;
      }
      log?.(state, 'item', `${CHARACTERS[actor.id].name} trao ${ITEMS[removed.item].name} cho ${CHARACTERS[target.id].name}.`);
    } else if (meta.hideStoryItemId) {
      const sIdx = actor.storyItems.indexOf(meta.hideStoryItemId);
      if (sIdx !== -1) {
        actor.storyItems.splice(sIdx, 1);
        target.storyItems.push(meta.hideStoryItemId);
      }
    }
    return;
  }

  if (action === 'handoff_bars' || action === 'handoff_contraband') {
    if (meta.targetActorId) {
      completeBarHandoff(state, actor, meta.targetActorId, meta.bagIndex, meta.hideStoryItemId, log);
    }
    return;
  }

  if (action === 'teach_knock') {
    completeTeachKnock(state, actor, log);
    return;
  }

  if (action === 'stash_op' && meta.stashId) {
    if (meta.stashOp === 'put' && meta.bagIndex !== undefined) {
      if (state.stashes[meta.stashId].length >= STASH_CAPACITIES[meta.stashId]) {
        actor.bubble = { text: 'Chỗ giấu đầy.', remainingMs: 1500 };
        return;
      }
      const removed = removeBagItemAt(actor, meta.bagIndex);
      if (removed) {
        addToStash(state, meta.stashId, removed.item, removed.payload);
        log?.(state, 'stash', `${CHARACTERS[actor.id].name} cất ${ITEMS[removed.item].name} vào chỗ giấu.`);
      }
    } else if (meta.stashOp === 'take' && meta.stashIndex !== undefined) {
      const preview = state.stashes[meta.stashId][meta.stashIndex];
      if (!preview) return;
      if (ITEMS[preview].heavy && !CHARACTERS[actor.id].canCarryHeavy) {
        actor.bubble = { text: 'Nặng quá, không mang nổi.', remainingMs: 2000 };
        return;
      }
      if (actor.bag.length >= CHARACTERS[actor.id].bagCapacity) {
        actor.bubble = { text: 'Túi đầy.', remainingMs: 1500 };
        return;
      }
      const removed = removeFromStash(state, meta.stashId, meta.stashIndex);
      if (removed) {
        pushBagItem(actor, removed.item, removed.payload);
        log?.(state, 'stash', `${CHARACTERS[actor.id].name} lấy ${ITEMS[removed.item].name} từ chỗ giấu.`);
      }
    }
    return;
  }

  if (action === 'kitchen_cook' && meta.product) {
    if (meta.product === 'herb_pot') {
      if (state.dailyCrafted.herb_pot >= DAILY_LIMITS.herb_pot) return;
      if (pushBagItem(actor, 'herb_pot')) {
        state.dailyCrafted.herb_pot += 1;
        log?.(state, 'craft', 'Hai Lò đã nấu Nồi nước lá.');
      }
    } else if (meta.product === 'banh_tet') {
      if (state.dailyCrafted.banh_tet >= DAILY_LIMITS.banh_tet) return;
      let payload: PayloadItem = null;
      if (meta.hideBagIndex !== undefined) {
        const rem = removeBagItemAt(actor, meta.hideBagIndex);
        if (rem) payload = rem.item;
      } else if (meta.hideStoryItemId) {
        const si = actor.storyItems.indexOf(meta.hideStoryItemId);
        if (si !== -1) {
          actor.storyItems.splice(si, 1);
          payload = meta.hideStoryItemId === 'p5_note' ? 'p5_note' : null;
        }
      }
      if (pushBagItem(actor, 'banh_tet', payload)) {
        state.dailyCrafted.banh_tet += 1;
        log?.(state, 'craft', 'Hai Lò đã gói Bánh tét.');
      }
    }
    return;
  }

  if (action === 'unwrap_banh_tet' && meta.bagIndex !== undefined) {
    const rem = removeBagItemAt(actor, meta.bagIndex);
    if (!rem || rem.item !== 'banh_tet') return;
    if (rem.payload === 'p5_note') {
      actor.storyItems.push('p5_note');
    } else if (rem.payload) {
      pushBagItem(actor, rem.payload, null);
    }
    log?.(state, 'item', `${CHARACTERS[actor.id].name} đã bóc Bánh tét.`);
    return;
  }

  if (action === 'place_herb_pot' && meta.bagIndex !== undefined) {
    const rem = removeBagItemAt(actor, meta.bagIndex);
    if (rem && rem.item === 'herb_pot') {
      state.herbPotsActive.push({ x: actor.x, y: actor.y, remainingMs: INTERACT_RULES.herbPotDurationMs });
      log?.(state, 'craft', 'Đặt Nồi nước lá: hơi nước che mắt gác 8 s!');
    }
  }
}

/* ---------------- Lệnh vật phẩm rõ ràng (HUD / Debug) ---------------- */

export function applyItemCommand(
  state: GameState,
  player: PlayerSlot,
  cmd: Extract<Command, { type: 'give_item' | 'handoff_bars' | 'stash_op' | 'kitchen_cook' | 'unwrap_banh_tet' | 'place_herb_pot' }>,
  metrics?: MetricSink
): void {
  if (!player.actorId) return;
  const actor = state.actors[player.actorId];
  if (!actor || actor.inCellar || actor.caughtNight30 || actor.crawl || actor.escort || actor.busyActionId) return;

  if (cmd.type === 'handoff_bars') {
    startBarHandoff(state, actor, player, cmd.targetActorId, cmd.bagIndex, cmd.storyItemId, false, metrics);
    return;
  }

  if (cmd.type === 'give_item') {
    const target = state.actors[cmd.targetActorId];
    if (!target || target.inCellar || target.caughtNight30) return;
    if (Math.hypot(target.x - actor.x, target.y - actor.y) > INTERACT_RULES.giveDirectRangePx) {
      actor.bubble = { text: 'Đứng gần hơn để trao.', remainingMs: 1500 };
      return;
    }
    if (cmd.storyItemId) {
      if (!actor.storyItems.includes(cmd.storyItemId)) return;
      actor.busyActionId = 'give_item';
      actor.busyProgressMs = 0;
      actor.busyTargetMs = INTERACT_RULES.giveDirectMs;
      actor.busyMeta = { action: 'give_item', targetActorId: target.id, hideStoryItemId: cmd.storyItemId };
      return;
    }
    const idx = cmd.bagIndex ?? 0;
    const item = actor.bag[idx];
    if (!item) return;
    if (ITEMS[item].heavy && !CHARACTERS[target.id].canCarryHeavy) {
      actor.bubble = { text: 'Nặng quá, không mang nổi.', remainingMs: 2000 };
      return;
    }
    if (target.bag.length >= CHARACTERS[target.id].bagCapacity) {
      actor.bubble = { text: 'Túi đầy.', remainingMs: 1500 };
      return;
    }
    const isContra = ITEMS[item].contraband;
    actor.busyActionId = isContra ? 'give_contraband' : 'give_item';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = INTERACT_RULES.giveDirectMs;
    actor.busyMeta = {
      action: actor.busyActionId,
      targetActorId: target.id,
      bagIndex: idx,
    };
    if (isContra) {
      metrics?.(state, {
        kind: 'forbidden_action_start',
        guardId: null,
        speakerPlayerId: player.id,
        speakerActorId: actor.id,
        voiceLevel: null,
        distTiles: null,
        inMask: actor.maskReduction > 0,
      });
    }
    return;
  }

  if (cmd.type === 'stash_op') {
    startStashOp(state, actor, cmd.stashId, cmd.op, cmd.bagIndex, cmd.stashIndex);
    return;
  }

  if (cmd.type === 'kitchen_cook') {
    if (actor.id !== 'hai_lo') {
      actor.bubble = { text: 'Chỉ chú Hai Lò biết nấu ở bếp.', remainingMs: 1500 };
      return;
    }
    const stove = getLevel(state.levelId).interactables.find((i) => i.id === 'kitchen_stove');
    if (stove) {
      const p = tileCenterPx(stove.at);
      if (Math.hypot(actor.x - p.x, actor.y - p.y) > INTERACT_RULES.interactRadiusPx) return;
    }
    if (cmd.product === 'herb_pot') {
      if (state.dailyCrafted.herb_pot >= DAILY_LIMITS.herb_pot) {
        actor.bubble = { text: 'Hôm nay đã nấu nồi lá rồi.', remainingMs: 1500 };
        return;
      }
      if (actor.bag.length >= CHARACTERS[actor.id].bagCapacity) {
        actor.bubble = { text: 'Túi đầy.', remainingMs: 1500 };
        return;
      }
    } else {
      if (state.dailyCrafted.banh_tet >= DAILY_LIMITS.banh_tet) {
        actor.bubble = { text: 'Hôm nay đã gói đủ bánh.', remainingMs: 1500 };
        return;
      }
      const needsFreeSlot = cmd.hideBagIndex === undefined;
      if (needsFreeSlot && actor.bag.length >= CHARACTERS[actor.id].bagCapacity) {
        actor.bubble = { text: 'Túi đầy.', remainingMs: 1500 };
        return;
      }
      if (cmd.hideBagIndex !== undefined) {
        const it = actor.bag[cmd.hideBagIndex];
        if (!it || ITEMS[it].heavy || it === 'banh_tet') return;
      }
      if (cmd.hideStoryItemId && !actor.storyItems.includes(cmd.hideStoryItemId)) return;
    }
    actor.busyActionId = 'kitchen_cook';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = INTERACT_RULES.cookMs;
    actor.busyMeta = {
      action: 'kitchen_cook',
      interactId: 'kitchen_stove',
      product: cmd.product,
      hideBagIndex: cmd.hideBagIndex,
      hideStoryItemId: cmd.hideStoryItemId,
    };
    return;
  }

  if (cmd.type === 'unwrap_banh_tet') {
    const it = actor.bag[cmd.bagIndex];
    if (it !== 'banh_tet') return;
    actor.busyActionId = 'unwrap_banh_tet';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = INTERACT_RULES.unwrapBanhTetMs;
    actor.busyMeta = { action: 'unwrap_banh_tet', bagIndex: cmd.bagIndex };
    metrics?.(state, {
      kind: 'forbidden_action_start',
      guardId: null,
      speakerPlayerId: player.id,
      speakerActorId: actor.id,
      voiceLevel: null,
      distTiles: null,
      inMask: actor.maskReduction > 0,
    });
    return;
  }

  if (cmd.type === 'place_herb_pot') {
    const idx = cmd.bagIndex ?? actor.bag.indexOf('herb_pot');
    if (idx === -1 || actor.bag[idx] !== 'herb_pot') return;
    actor.busyActionId = 'place_herb_pot';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = INTERACT_RULES.placeHerbPotMs;
    actor.busyMeta = { action: 'place_herb_pot', bagIndex: idx };
  }
}

function startStashOp(
  state: GameState,
  actor: ActorState,
  stashId: 'buong_nam' | 'buong_nu',
  op: 'put' | 'take',
  bagIndex?: number,
  stashIndex?: number
): boolean {
  const interactId = stashId === 'buong_nu' ? 'stash_nu' : 'stash_nam';
  const def = getLevel(state.levelId).interactables.find((i) => i.id === interactId);
  if (def) {
    const p = tileCenterPx(def.at);
    if (Math.hypot(actor.x - p.x, actor.y - p.y) > INTERACT_RULES.interactRadiusPx) return false;
  }
  if (op === 'put') {
    const bi = bagIndex ?? 0;
    if (!actor.bag[bi]) return false;
    if (state.stashes[stashId].length >= STASH_CAPACITIES[stashId]) {
      actor.bubble = { text: 'Chỗ giấu đầy.', remainingMs: 1500 };
      return false;
    }
    actor.busyActionId = 'stash_op';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = INTERACT_RULES.stashMs;
    actor.busyMeta = { action: 'stash_op', interactId, stashId, stashOp: 'put', bagIndex: bi };
    return true;
  }
  const si = stashIndex ?? 0;
  const item = state.stashes[stashId][si];
  if (!item) return false;
  if (ITEMS[item].heavy && !CHARACTERS[actor.id].canCarryHeavy) {
    actor.bubble = { text: 'Nặng quá, không mang nổi.', remainingMs: 2000 };
    return false;
  }
  if (actor.bag.length >= CHARACTERS[actor.id].bagCapacity) {
    actor.bubble = { text: 'Túi đầy.', remainingMs: 1500 };
    return false;
  }
  actor.busyActionId = 'stash_op';
  actor.busyProgressMs = 0;
  actor.busyTargetMs = INTERACT_RULES.stashMs;
  actor.busyMeta = { action: 'stash_op', interactId, stashId, stashOp: 'take', stashIndex: si };
  return true;
}

/* ---------------- Luật Dũa cùn Đêm 30 (GDD §13 C1) ---------------- */

function findAndExtractFileFromActor(actor: ActorState): 'mates' | 'ut_bag' | null {
  const direct = actor.bag.indexOf('file');
  if (direct !== -1) {
    if (actor.id === 'ut_ren') return 'ut_bag';
    removeBagItemAt(actor, direct);
    return 'mates';
  }
  const inBanh = actor.bag.findIndex((it, i) => it === 'banh_tet' && actor.bagPayloads[i] === 'file');
  if (inBanh !== -1) {
    actor.bagPayloads[inBanh] = null;
    return 'mates';
  }
  return null;
}

function findAndExtractFileFromStash(state: GameState, stashId: 'buong_nam' | 'buong_nu'): boolean {
  const arr = state.stashes[stashId];
  const direct = arr.indexOf('file');
  if (direct !== -1) {
    removeFromStash(state, stashId, direct);
    return true;
  }
  const inBanh = arr.findIndex((it, i) => it === 'banh_tet' && state.stashPayloads[stashId][i] === 'file');
  if (inBanh !== -1) {
    state.stashPayloads[stashId][inBanh] = null;
    return true;
  }
  return false;
}

function giveFileToUt(state: GameState, fileId: 'file' | 'file_dull'): void {
  const ut = state.actors.ut_ren;
  const cap = CHARACTERS.ut_ren.bagCapacity;
  if (ut.bag.length >= cap) {
    const displaced = removeBagItemAt(ut, cap - 1);
    if (displaced) {
      if (!addToStash(state, 'buong_nu', displaced.item, displaced.payload)) {
        addToStash(state, 'buong_nam', displaced.item, displaced.payload);
      }
    }
  }
  pushBagItem(ut, fileId, null);
}

/** Chuẩn bị dũa cho Út lúc vào Đêm 30 (chuyển dũa tới tay Út hoặc cấp dũa cùn nếu mất). */
export function prepareNight30File(
  state: GameState,
  log?: LogFn
): 'ut_bag' | 'mates' | 'stash_nam' | 'stash_nu' | 'dull' {
  for (const id of ['ut_ren', 'hai_lo', 'ti_sao', 'thay_khai'] as ActorId[]) {
    const res = findAndExtractFileFromActor(state.actors[id]);
    if (res === 'ut_bag') return 'ut_bag';
    if (res === 'mates') {
      giveFileToUt(state, 'file');
      log?.(state, 'night30', 'Chú Hai Lò đã chuyền cái dũa qua song từ chập tối.');
      return 'mates';
    }
  }
  if (findAndExtractFileFromStash(state, 'buong_nam')) {
    giveFileToUt(state, 'file');
    log?.(state, 'night30', 'Cái dũa đã được chuyền sang cho Út trước giờ khóa buồng.');
    return 'stash_nam';
  }
  if (findAndExtractFileFromStash(state, 'buong_nu')) {
    giveFileToUt(state, 'file');
    log?.(state, 'night30', 'Cái dũa đã được đưa ra từ chỗ giấu.');
    return 'stash_nu';
  }
  giveFileToUt(state, 'file_dull');
  log?.(state, 'night30', 'Không còn dũa. Đêm 30 sẽ dùng dũa cùn (chậm hơn).');
  return 'dull';
}
