import { ACTOR_ORDER, CHARACTERS, MOVE_NOISE } from '../../data/characters';
import { FULL_REINFORCEMENTS } from '../../data/levelsFull';
import { ACTOR_DORM, DormId, FULL_BED_SPOTS, NIGHT_PHASE_RULES } from '../../data/schedule';
import { LAMP_SWEEP_LINES } from '../../data/storyFull';
import { SUSPICION } from '../../data/suspicion';
import { findZoneAtPx, getLevel, tileCenterPx } from '../level';
import { LogFn, sendToCellar } from '../interact';
import { nextRandom } from '../rng';
import { controllerOf } from '../state';
import { clampSuspicion, isDoingForbiddenAction } from '../zones';
import { ActorId, ActorState, GameState, NightLampState, PhaseId, StoryPauseKey } from '../types';
import { stepCouncilTimers, stepDay29Signs } from './council';
import { onInformerTransferMorning, stepFakeRumorTrap, syncSuspectsForPhase } from './informer';
import { stepW4Backup } from './puzzles';

/**
 * Bản đầy đủ — nhịp NGÀY (T-038): sang ngày mới 5:30, vào tối/đêm (AI về buồng, R1), lính tăng cường đổi lộ trình theo
 * giai đoạn, rọi đèn buồng đêm 28–29 (D15), móc dừng đồng hồ truyện (#13), và bước M2 mỗi tick (điều phối hệ thống khác).
 * Mọi số liệu ở `data/schedule.ts` (`NIGHT_PHASE_RULES.nightLampSweep`, `FULL_BED_SPOTS`, `ACTOR_DORM`) và `data/suspicion.ts`.
 */

const LAMP = NIGHT_PHASE_RULES.nightLampSweep;

function zoneIdAt(state: GameState, x: number, y: number): string | undefined {
  return findZoneAtPx(getLevel(state.levelId), x, y)?.id;
}

function isInOwnDorm(state: GameState, a: ActorState): boolean {
  return zoneIdAt(state, a.x, a.y) === ACTOR_DORM[a.id];
}

function clearBusy(a: ActorState): void {
  a.busyActionId = null;
  a.busyProgressMs = 0;
  a.busyTargetMs = 0;
  a.busyMeta = null;
}

/* ------------------------------------------------------------------ */
/* 5:30 — sang ngày mới (28, 29)                                        */
/* ------------------------------------------------------------------ */

/**
 * Chuyển sang ngày mới trong bản đầy đủ (gọi lúc hết tối 27 hoặc hết đêm 28). Thứ tự (T-038 #3, #4, D6):
 * 1. Cảnh giác −1 chỉ khi hôm trước không có lần tăng nào (tính cả vắng lúc hết đêm — đã xét trước hàm này).
 * 2. Nghi ngờ −25 (Khải −15), Nghe lỏm −10.
 * 3. Sáng 29, Hai Lò đã chọn Im lặng lúc 17:30 ngày 28 → +30 SAU khi trừ (D6).
 * 4. Lính lùa ra sân điểm danh: mọi người không ở hầm về chỗ điểm danh; AI về "Theo lịch" (ban ngày, R1).
 *    Ai ở ngoài buồng lúc hết đêm đã bị tính vắng ở `finishNightPhaseFull` — điểm danh 5:30 không phạt lần hai.
 */
export function onNewDayStartFull(state: GameState, newDay: 28 | 29 | 30, log?: LogFn): void {
  state.day = newDay;
  state.dailyPickups = {};
  state.dailyCrafted = { herb_pot: 0, banh_tet: 0 };
  state.talkedPairsToday = [];
  state.talkedActorsToday = [];
  state.khaiExplainUsedToday = false;
  state.clinicPassActorToday = null;

  for (const v of Object.values(state.visitRoom)) {
    v.used = false;
    v.active = false;
    v.elapsedMs = 0;
  }

  // 1. Cảnh giác −1 nếu hôm trước không tăng lần nào (GDD 5.3).
  if (!state.canhGiacRaisedToday && state.canhGiac > 0) {
    state.canhGiac = (state.canhGiac - 1) as 0 | 1 | 2;
    log?.(state, 'alert', `Sáng ${newDay}: hôm qua yên ổn, Cảnh giác giảm còn ${state.canhGiac}.`);
  }
  state.canhGiacRaisedToday = false;

  // 2. 5:30: trừ nghi ngờ mỗi người (-25, Khải -15) & Nghe lỏm -10
  for (const id of Object.keys(state.actors) as ActorId[]) {
    const a = state.actors[id];
    const drop = id === 'thay_khai' ? 15 : 25;
    a.suspicion = Math.max(0, a.suspicion - drop);
    a.flaggedForSearchToday = false;
    a.searchLampActive = false;
    a.forbiddenPenaltyGiven = false;
  }
  state.eavesdropMeter = Math.max(0, state.eavesdropMeter - 10);

  // 3. D6: Im lặng ở cảnh riêng 17:30 ngày 28 → sáng 29 +30, áp SAU phần trừ buổi sáng.
  if (newDay === 29 && state.privateDialogHaiLo === 'im') {
    const hl = state.actors.hai_lo;
    hl.suspicion = clampSuspicion(hl.suspicion + SUSPICION.haiLoSilence);
    log?.(state, 'story', `Sáng 29: Chú Hai Lò im lặng hôm qua (+${SUSPICION.haiLoSilence} Nghi ngờ).`);
    if (hl.suspicion >= SUSPICION.cellarAt && !hl.inCellar) sendToCellar(state, hl, log);
  }

  // Nếu kẻ chỉ điểm đã lộ → chuyển trại sáng hôm sau, Ông Cả gõ báo (T-045 #9, D17)
  onInformerTransferMorning(state, log);

  // 4. Ra sân điểm danh (bản đồ full).
  if (state.levelId === 'full') {
    const level = getLevel(state.levelId);
    for (const id of ACTOR_ORDER) {
      const a = state.actors[id];
      if (a.inCellar || a.caughtNight30) continue;
      if (a.crawl) a.crawl = null;
      a.escort = null;
      clearBusy(a);
      const p = tileCenterPx(level.actorSpawns[id]);
      a.x = p.x;
      a.y = p.y;
      a.dir = 'down';
      a.trail = [];
      a.noiseLevel = MOVE_NOISE.idle;
      if (controllerOf(state, id) === null) {
        a.aiMode = 'schedule';
        a.followLeader = null;
        a.followSeq = 0;
        a.aiStuckMs = 0;
      }
    }
  }

  log?.(state, 'day', `Sáng ${newDay} tháng Chạp (5:30).`);
}

/* ------------------------------------------------------------------ */
/* Đầu mỗi giai đoạn (gọi từ interact.onEnterPhase, chỉ bản full)        */
/* ------------------------------------------------------------------ */

/**
 * T-038: việc của bản full ở đầu mỗi giai đoạn (sau khi thả người khỏi hầm, trước điểm danh/khám):
 * - #11: lính tăng cường đổi sang lộ trình của giai đoạn mới (`FULL_REINFORCEMENTS`, cả `night`); Cảnh giác đã giảm
 *   dưới mức của tầng đó → rời đi ngay đầu giai đoạn này (GDD 5.3).
 * - 18:30: AI "Theo lịch" về chỗ nằm trong buồng (đường ray lịch kết thúc ở buồng, GDD 5.9.7).
 * - 21:00 đêm 28–29 (#2, R1): mọi nhân vật không có người cầm về Chờ tại chỗ (kể cả đang Theo); đặt lại rọi đèn.
 * - T-042 #7 (m) (làm ở T-045): đêm 28–29 ba nghi phạm rời bản đồ; 5:30 hiện lại ở đầu lộ trình (trừ kẻ đã lộ).
 */
export function onEnterPhaseFull(state: GameState, newPhase: PhaseId, log?: LogFn): void {
  rerouteReinforcementsFull(state, newPhase, log);
  syncSuspectsForPhase(state, newPhase, log);
  if (newPhase === 'evening') {
    placeScheduledAiInDorms(state);
  } else if (newPhase === 'night') {
    placeScheduledAiInDorms(state);
    for (const id of ACTOR_ORDER) {
      const a = state.actors[id];
      if (controllerOf(state, id) !== null || a.inCellar || a.caughtNight30) continue;
      a.aiMode = 'wait';
      a.followLeader = null;
      a.followSeq = 0;
      a.aiStuckMs = 0;
    }
    state.nightLamp = freshNightLamp(state.day);
  }
}

function rerouteReinforcementsFull(state: GameState, newPhase: PhaseId, log?: LogFn): void {
  for (const tier of ['T1', 'T2'] as const) {
    const uid = tier === 'T1' ? 'reinforce_t1' : 'reinforce_t2';
    const minCanhGiac = tier === 'T1' ? 1 : 2;
    const eIdx = state.enemies.findIndex((e) => e.uid === uid);
    if (state.canhGiac < minCanhGiac) {
      if (eIdx !== -1) {
        state.enemies.splice(eIdx, 1);
        log?.(state, 'reinforce', `Lính tăng cường ${tier} rời đi (Cảnh giác ${state.canhGiac}).`);
      }
      state.pendingReinforcements = state.pendingReinforcements.filter((p) => p.tier !== tier);
      continue;
    }
    if (eIdx === -1) continue;
    const def = FULL_REINFORCEMENTS.find((r) => r.tier === tier && r.phases.includes(newPhase));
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
      // Giai đoạn không có lộ trình (điểm danh): rời bản đồ, vào lại ở cửa khu đầu giai đoạn sau.
      state.enemies.splice(eIdx, 1);
      state.pendingReinforcements.push({ tier, remainingMs: 0 });
    }
  }
}

/** AI "Theo lịch" (không ai cầm) đang ở ngoài buồng → về chỗ nằm của mình. Người chơi cầm / AI Chờ / Theo giữ nguyên chỗ. */
function placeScheduledAiInDorms(state: GameState): void {
  if (state.levelId !== 'full') return;
  for (const id of ACTOR_ORDER) {
    const a = state.actors[id];
    if (controllerOf(state, id) !== null || a.aiMode !== 'schedule') continue;
    if (a.inCellar || a.caughtNight30 || a.escort || a.crawl) continue;
    if (isInOwnDorm(state, a)) continue;
    const p = tileCenterPx(FULL_BED_SPOTS[id]);
    a.x = p.x;
    a.y = p.y;
    a.dir = id === 'ut_ren' ? 'up' : 'right';
    a.trail = [];
    clearBusy(a);
  }
}

/* ------------------------------------------------------------------ */
/* Móc dừng đồng hồ truyện (#13)                                       */
/* ------------------------------------------------------------------ */

/** Đồng hồ truyện đang bị cờ `storyPause` giữ (W2, Dạy gõ…). engine.ts đọc hàm này; M1 không bao giờ có cờ. */
export function isStoryClockPaused(state: GameState): boolean {
  const p = state.storyPause;
  if (!p) return false;
  for (const v of Object.values(p)) if (v) return true;
  return false;
}

/** Bật/tắt một cờ dừng đồng hồ (T-040 gọi từ storyEvents.ts). Tắt hết cờ → xóa hẳn trường (trạng thái như chưa từng dừng). */
export function setStoryPause(state: GameState, key: StoryPauseKey, on: boolean): void {
  if (on) {
    state.storyPause = { ...(state.storyPause ?? {}), [key]: true };
    return;
  }
  if (!state.storyPause) return;
  delete state.storyPause[key];
  if (!isStoryClockPaused(state)) delete state.storyPause;
}

/* ------------------------------------------------------------------ */
/* Bước M2 mỗi tick                                                      */
/* ------------------------------------------------------------------ */

/** Bước logic đặc trưng M2 mỗi tick (H1, H5, bẫy tin giả, Dấu hiệu 1/2, W4 dự phòng, rọi đèn đêm). Thứ tự 1→6 như bản gốc. */
export function stepM2Features(state: GameState, dtMs: number, log?: LogFn): void {
  if (state.isM1) return;
  stepCouncilTimers(state, dtMs, log); // 1–2
  stepFakeRumorTrap(state, log); // 3
  stepDay29Signs(state, log); // 4
  stepW4Backup(state, log); // 5
  stepNightLampSweep(state, log); // 6
}

/* ------------------------------------------------------------------ */
/* Rọi đèn buồng đêm 28–29 (#6, GDD 5.8.3, D15)                         */
/* ------------------------------------------------------------------ */

function freshNightLamp(day: number): NightLampState {
  return { day, active: -1, finished: [], caughtThisSweep: [], emptyBed: [] };
}

function dormLabel(dorm: DormId): string {
  return dorm === 'buong_nu' ? 'buồng nữ' : 'buồng nam';
}

function lampGuard(state: GameState) {
  return state.enemies.find((e) => e.uid === LAMP.guardUid) ?? null;
}

/** Gác hành lang buồng quay về cửa buồng đang rọi (`dorm`), hoặc trả về nhịp xoay của mình (`null`). Không đè Đi xem/đuổi. */
function faceLampGuard(state: GameState, dorm: DormId | null): void {
  const g = lampGuard(state);
  if (!g || g.returning || g.alertState === 'investigate' || g.alertState === 'chase' || g.alertState === 'guarding') return;
  const ang = dorm ? LAMP.guardFaceDeg[dorm] : g.postAngles?.[g.postAngleIndex] ?? g.savedAngleDeg;
  g.savedAngleDeg = ang;
  if (g.alertState !== 'pause') g.angleDeg = ang;
  g.postTurnTimerMs = 0;
}

function lampGuardSay(state: GameState, text: string): void {
  const g = lampGuard(state);
  if (g) g.bubble = { text, remainingMs: LAMP.bubbleMs };
}

function stepNightLampSweep(state: GameState, log?: LogFn): void {
  if (state.phase !== 'night' || state.levelId !== 'full' || !LAMP.days.includes(state.day)) return;
  if (!state.nightLamp || state.nightLamp.day !== state.day) state.nightLamp = freshNightLamp(state.day);
  const lamp = state.nightLamp;
  const t = state.phaseElapsedMs;

  // 1. Hết 3000 ms của lần rọi đang chạy → xét giường trống.
  if (lamp.active >= 0) {
    const sw = LAMP.sweeps[lamp.active];
    if (!sw || t >= sw.atSec * 1000 + LAMP.durationMs) finishSweep(state, lamp, log);
  }
  // 2. Bắt đầu lần rọi kế tiếp (đêm kết thúc sớm thì lần chưa tới không xảy ra).
  if (lamp.active < 0) {
    for (let i = 0; i < LAMP.sweeps.length; i++) {
      if (lamp.finished.includes(i)) continue;
      const start = LAMP.sweeps[i].atSec * 1000;
      if (t >= start && t < start + LAMP.durationMs) {
        lamp.active = i;
        lamp.caughtThisSweep = [];
        break;
      }
    }
  }
  if (lamp.active < 0) return;

  // 3. Trong lúc rọi: lính thấy mọi ô của buồng — chui ô thoáng của buồng (ra hoặc vào), việc cấm, chỗ giấu đang mở.
  const sw = LAMP.sweeps[lamp.active];
  faceLampGuard(state, sw.dorm);
  for (const id of ACTOR_ORDER) {
    const a = state.actors[id];
    if (a.inCellar || a.caughtNight30 || a.escort) continue;
    let kind: 'crawl' | 'stash' | 'forbidden' | null = null;
    if (a.crawl) {
      const viaDorm =
        zoneIdAt(state, a.crawl.origX, a.crawl.origY) === sw.dorm || zoneIdAt(state, a.crawl.toX, a.crawl.toY) === sw.dorm;
      if (viaDorm) kind = 'crawl';
    } else if (a.busyActionId && zoneIdAt(state, a.x, a.y) === sw.dorm) {
      if (LAMP.extraCaughtBusyActions.includes(a.busyActionId)) kind = 'stash';
      else if (isDoingForbiddenAction(state, a)) kind = 'forbidden';
    }
    if (kind) catchInSweep(state, lamp, a, kind, sw.dorm, log);
  }
}

/** Bắt quả tang trong lúc rọi: +30, việc bị ngắt (chui thì về chỗ bắt đầu chui), không tính giường trống ở chính lần rọi này. */
function catchInSweep(
  state: GameState,
  lamp: NightLampState,
  a: ActorState,
  kind: 'crawl' | 'stash' | 'forbidden',
  dorm: DormId,
  log?: LogFn
): void {
  if (a.crawl) {
    a.x = a.crawl.origX;
    a.y = a.crawl.origY;
    a.crawl = null;
    a.noiseLevel = MOVE_NOISE.idle;
  }
  clearBusy(a);
  a.suspicion = clampSuspicion(a.suspicion + SUSPICION.caughtAction);
  a.bubble = { text: 'Bị bắt gặp!', remainingMs: LAMP.bubbleMs };
  if (!lamp.caughtThisSweep.includes(a.id)) lamp.caughtThisSweep.push(a.id);
  // Chưa có câu riêng cho "thấy chui ô thoáng" trong story §3.8.b → lính chỉ "!".
  lampGuardSay(
    state,
    kind === 'stash'
      ? dorm === 'buong_nu'
        ? LAMP_SWEEP_LINES.stashOpenWomen
        : LAMP_SWEEP_LINES.stashOpen
      : kind === 'forbidden'
        ? LAMP_SWEEP_LINES.crafting
        : '!'
  );
  log?.(
    state,
    'lamp',
    `Rọi đèn ${dormLabel(dorm)}: ${CHARACTERS[a.id].name} bị bắt quả tang ${kind === 'crawl' ? 'đang chui ô thoáng' : kind === 'stash' ? 'mở chỗ giấu' : 'làm việc cấm'} (+${SUSPICION.caughtAction} Nghi ngờ).`
  );
  if (a.suspicion >= SUSPICION.cellarAt) sendToCellar(state, a, log);
}

function finishSweep(state: GameState, lamp: NightLampState, log?: LogFn): void {
  const sw = LAMP.sweeps[lamp.active];
  const absent: ActorId[] = [];
  if (sw) {
    for (const id of ACTOR_ORDER) {
      if (ACTOR_DORM[id] !== sw.dorm) continue;
      const a = state.actors[id];
      if (a.inCellar || a.caughtNight30 || a.escort) continue;
      if (isInOwnDorm(state, a) || lamp.caughtThisSweep.includes(id)) continue;
      if (lamp.emptyBed.filter((x) => x === id).length >= LAMP.emptyBedMaxPerNight) continue;
      a.suspicion = clampSuspicion(a.suspicion + SUSPICION.seenForbidden);
      lamp.emptyBed.push(id);
      absent.push(id);
      log?.(state, 'lamp', `Rọi đèn ${dormLabel(sw.dorm)}: giường của ${CHARACTERS[id].name} trống (+${SUSPICION.seenForbidden} Nghi ngờ).`);
      if (a.suspicion >= SUSPICION.cellarAt) sendToCellar(state, a, log);
    }
    if (absent.length > 0) {
      lampGuardSay(state, LAMP_SWEEP_LINES.emptyBed);
    } else if (lamp.caughtThisSweep.length === 0) {
      const lines = LAMP_SWEEP_LINES.nothing;
      lampGuardSay(
        state,
        sw.dorm === 'buong_nu' ? LAMP_SWEEP_LINES.nothingWomen : lines[Math.floor(nextRandom(state) * lines.length) % lines.length]
      );
    }
    log?.(
      state,
      'lamp',
      `Rọi đèn ${dormLabel(sw.dorm)} giây ${sw.atSec} xong${absent.length > 0 ? `: thiếu ${absent.length} người` : ''}.`
    );
  }
  lamp.finished.push(lamp.active);
  lamp.active = -1;
  lamp.caughtThisSweep = [];
  faceLampGuard(state, null);
}
