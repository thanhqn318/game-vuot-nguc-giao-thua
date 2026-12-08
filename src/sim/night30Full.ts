import { CHARACTERS, MOVE_NOISE } from '../data/characters';
import { ENEMY_STATS } from '../data/enemies';
import { FULL_DOCK_SPOTS, FULL_SEARCHLIGHTS } from '../data/levelsFull';
import { NIGHT30_FULL } from '../data/night30';
import { tileCenterPx } from './level';
import { increaseCanhGiac, LogFn, prepareNight30File } from './interact';
import { MetricSink } from './metrics';
import { controllerOf, makeEnemyFromSpawn } from './state';
import { startInvestigate } from './stealth';
import { ActorId, EndingId, GameState, PlayerSlot } from './types';
import { hasLineOfSight } from './vision';

export function getFullNight30MaskLevel(state: GameState): 0 | 1 | 3 {
  if (state.night30Phase === 'alarm') return 0;
  const elapsedSec = state.phaseElapsedMs / 1000;
  for (const fc of NIGHT30_FULL.firecrackers) {
    if (elapsedSec >= fc.startSec && elapsedSec < fc.endSec) return fc.maskLevel;
  }
  return 0;
}

export function getFullNight30MatchWarning(state: GameState): boolean {
  if (state.night30Phase === 'alarm') return false;
  const elapsedSec = state.phaseElapsedMs / 1000;
  for (const fc of NIGHT30_FULL.firecrackers) {
    if (elapsedSec >= fc.startSec - fc.warnLeadSec && elapsedSec < fc.startSec) return true;
  }
  return false;
}

export function enterDay30Montage(state: GameState, log?: LogFn): void {
  state.day = 30;
  state.phase = 'day30_montage';
  state.phaseElapsedMs = 0;
  state.clockMinutes = 7 * 60;
  state.pendingReinforcements = [];
  state.suspectReport = null;
  state.activePairTalk = null;
  state.confrontation.active = false;
  state.herbPotsActive = [];
  for (const a of Object.values(state.actors)) {
    a.busyActionId = null;
    a.crawl = null;
    a.escort = null;
    a.noiseLevel = 0;
  }
  log?.(state, 'ngay30', 'Ngày 30 Tết: Nghỉ lao động. Trạm chuẩn bị đón Giao thừa.');
}

export function enterNight30Full(state: GameState, log?: LogFn): void {
  state.day = 30;
  state.phase = 'night30';
  state.night30Phase = 'firecrackers_odd';
  state.phaseElapsedMs = 0;
  state.clockMinutes = NIGHT30_FULL.startMinutes;

  prepareNight30File(state, log);
  state.canhGiac = Math.min(state.canhGiac, 1) as 0 | 1 | 2;
  state.night30BarsCut = 0;
  state.night30BarsLifted = 0;
  state.night30UncoveredFileMs = 0;
  state.night30UncoveredCooldownMs = 0;
  state.night30FileUncoveredFlashMs = 0;
  state.night30ConfessorReleased = false;
  state.night30NuBarsUnlocked = false;
  state.night30WorkshopUnlocked = false;
  state.night30GrappleAttached = false;
  state.night30SideGateOpenMs = 0;
  state.night30AlarmCountdownMs = 0;
  state.night30H5Resolved = false;
  state.night30EscapedActors = [];
  state.night30Outcome = 'none';
  state.endingId = 'none';
  state.night30Finished = false;
  state.night30AlertBannerMs = state.canhGiac >= 1 ? 4000 : 0;

  state.pendingReinforcements = [];
  state.unlockedScheduleTiles = {};
  state.suspectReport = null;
  state.activePairTalk = null;
  state.herbPotsActive = [];
  state.h3Active = false;
  state.h3State.active = false;
  state.h1State.active = false;
  state.h5State.active = false;
  state.confrontation.active = false;
  state.haiLoPrivate.modalOpen = false;
  state.tileOverrides = {
    '9,21': 'i',
    '9,24': 'i',
    '45,13': 'i',
    '30,8': 'i',
    '15,17': '=',
  };

  // Vị trí đầu đêm 30 bản đầy đủ: Tí, Hai Lò, Khải ở buồng nam; Út ở buồng nữ
  const spawns: Record<ActorId, { x: number; y: number }> = {
    ti_sao: { x: 10, y: 17 },
    hai_lo: { x: 12, y: 17 },
    thay_khai: { x: 10, y: 19 },
    ut_ren: { x: 9, y: 28 },
  };
  for (const id of Object.keys(state.actors) as ActorId[]) {
    const a = state.actors[id];
    const p = tileCenterPx(spawns[id]);
    a.x = p.x;
    a.y = p.y;
    a.dir = id === 'ut_ren' ? 'up' : 'right';
    a.crawl = null;
    a.escort = null;
    a.busyActionId = null;
    a.busyProgressMs = 0;
    a.busyTargetMs = 0;
    a.busyMeta = null;
    a.searchLampActive = false;
    a.inCellar = false;
    a.cellarPhasesLeft = 0;
    a.caughtNight30 = false;
    a.noiseLevel = 0;
    a.trail = [];
    if (controllerOf(state, id) === null) {
      a.aiMode = 'wait';
      a.followLeader = null;
    }
  }

  state.enemies = [
    makeEnemyFromSpawn({ uid: 'g_dem30_hl', kind: 'guard_post', area: 'K1', at: { x: 9, y: 23 }, angleDeg: 0, patrolId: 'POST_DEM30_hl' }, false),
    makeEnemyFromSpawn({ uid: 'g_dem30_san', kind: 'guard_patrol', area: 'K1', at: { x: 21, y: 17 }, angleDeg: 0, patrolId: 'R_dem30_k1_san' }, false),
    makeEnemyFromSpawn({ uid: 'g_dem30_k2', kind: 'guard_patrol', area: 'K2', at: { x: 42, y: 17 }, angleDeg: 0, patrolId: 'R_dem30_k2_ngoai' }, false),
    makeEnemyFromSpawn({ uid: 'g_dem30_tuong', kind: 'guard_patrol', area: 'K4', at: { x: 18, y: 10 }, angleDeg: 0, patrolId: 'R_dem30_k4_tuongbien' }, false),
    makeEnemyFromSpawn({ uid: 'g_dem30_bailach', kind: 'guard_patrol', area: 'K4', at: { x: 10, y: 3 }, angleDeg: 0, patrolId: 'R_dem30_k4_bailach' }, false),
    makeEnemyFromSpawn({ uid: 'bay_than_k4', kind: 'bay_than', area: 'K4', at: { x: 31, y: 8 }, angleDeg: 90, patrolId: 'POST_DEM30_bay_than' }, false),
  ];

  if (state.canhGiac >= 1) {
    state.enemies.push(
      makeEnemyFromSpawn({ uid: 'g_dem30_t1', kind: 'guard_patrol', area: 'K1', at: { x: 35, y: 28 }, angleDeg: 180, patrolId: 'R_dem30_k1_san' }, false)
    );
  }

  log?.(state, 'dem30', '21:00 Đêm 30 Tết: 17 chùm pháo lẻ bắt đầu nổ rải tới 23:50.');
}

function stepSearchlights(state: GameState, dtMs: number, log?: LogFn): void {
  const sec = dtMs / 1000;
  const speedMul = state.canhGiac >= 2 ? 40 : 30;
  const cfg = ENEMY_STATS.searchlight;

  for (const sl of state.searchlights) {
    if (sl.alertCooldownMs > 0) sl.alertCooldownMs = Math.max(0, sl.alertCooldownMs - dtMs);
    sl.angleDeg += sl.sweepDir * speedMul * sec;
    if (sl.angleDeg >= sl.maxAngleDeg) {
      sl.angleDeg = sl.maxAngleDeg;
      sl.sweepDir = -1;
    } else if (sl.angleDeg <= sl.minAngleDeg) {
      sl.angleDeg = sl.minAngleDeg;
      sl.sweepDir = 1;
    }

    const slDef = FULL_SEARCHLIGHTS.find((d) => d.uid === sl.uid);
    const halfCone = cfg.visionAngleDeg / 2;
    const rangePx = cfg.visionRangePx;

    for (const a of Object.values(state.actors)) {
      if (a.caughtNight30 || a.inCellar || state.night30EscapedActors.includes(a.id)) {
        sl.exposureByActor[a.id] = 0;
        continue;
      }
      const dx = a.x - sl.x;
      const dy = a.y - sl.y;
      const dist = Math.hypot(dx, dy);
      if (dist > rangePx || !hasLineOfSight(state, sl.x, sl.y, a.x, a.y)) {
        sl.exposureByActor[a.id] = 0;
        continue;
      }
      const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
      let diff = ((ang - sl.angleDeg + 540) % 360) - 180;
      diff = Math.abs(diff);
      if (diff <= halfCone) {
        sl.exposureByActor[a.id] = (sl.exposureByActor[a.id] ?? 0) + dtMs;
        if (sl.exposureByActor[a.id] >= (slDef?.exposureTriggerMs ?? 300) && sl.alertCooldownMs <= 0) {
          sl.alertCooldownMs = slDef?.alertCooldownMs ?? 10000;
          increaseCanhGiac(state, 1, a.id, 'Dính đèn pha K4', log);
          const beachGuard = state.enemies.find((e) => e.uid.includes('bailach'));
          if (beachGuard) {
            startInvestigate(state, beachGuard, { x: a.x, y: a.y }, 'noise_n2');
          }
        }
      } else {
        sl.exposureByActor[a.id] = Math.max(0, (sl.exposureByActor[a.id] ?? 0) - dtMs);
      }
    }
  }
}

export function triggerNight30AlarmFull(state: GameState, reason: string, log?: LogFn): void {
  if (state.night30Phase === 'alarm' || state.night30Finished) return;
  state.night30Phase = 'alarm';
  state.canhGiac = 2;
  state.clockMinutes = NIGHT30_FULL.alarmJumpClockMinutes;
  state.night30AlarmCountdownMs = NIGHT30_FULL.alarmRemainingSec * 1000;
  state.night30AlertBannerMs = 4000;
  if (!state.enemies.some((e) => e.uid === 'g_dem30_t2_bai')) {
    state.enemies.push(
      makeEnemyFromSpawn({ uid: 'g_dem30_t2_bai', kind: 'guard_patrol', area: 'K4', at: { x: 25, y: 4 }, angleDeg: 180, patrolId: 'R_dem30_k4_bailach' }, false)
    );
  }
  log?.(state, 'bao_dong', `Báo động Đêm 30 (${reason}): đồng hồ nhảy tới 0:14 — còn 60 s!`);
}

export function finishFullGame(state: GameState, forcedOutcome?: EndingId, log?: LogFn): void {
  if (state.night30Finished) return;
  state.night30Finished = true;
  if (forcedOutcome && forcedOutcome !== 'none') {
    state.endingId = forcedOutcome;
  } else {
    state.endingId = evaluateFullEnding(state);
  }
  if (state.endingId === 'KT1' || state.endingId === 'KT2') {
    state.night30Outcome = 'success';
  } else if (state.endingId === 'KT5' || state.night30Phase === 'alarm') {
    state.night30Outcome = 'alarm';
  } else {
    state.night30Outcome = 'timeout';
  }
  log?.(state, 'ket_cuc', `Kết thúc ván: ${state.endingId} (${state.night30EscapedActors.length}/4 người lên thúng).`);
}

export function evaluateFullEnding(state: GameState): EndingId {
  if (state.flags.bep_khai && !state.flags.bep_thu_nhan && state.flags.duong_ra === 'mai') {
    const anyAtBeachOrEscaped =
      state.night30EscapedActors.length > 0 ||
      Object.values(state.actors).some((a) => a.y < 8 * 16);
    if (anyAtBeachOrEscaped) return 'KT5';
  }
  const escapedCount = state.night30EscapedActors.length;
  if (escapedCount === 0) return 'KT4';
  const ledgersOut = countEscapedLedgers(state);
  if (
    escapedCount === 4 &&
    ledgersOut === 3 &&
    state.flags.chi_diem_lo &&
    !state.flags.co_nguoi_bi_thuong
  ) {
    return 'KT1';
  }
  return 'KT2';
}

export function countEscapedLedgers(state: GameState): number {
  const escapedSet = new Set(state.night30EscapedActors);
  const found = new Set<string>();
  for (const id of escapedSet) {
    const a = state.actors[id];
    for (const s of a.storyItems) {
      if (s === 'ledger_1' || s === 'ledger_2' || s === 'ledger_3') found.add(s);
    }
  }
  return found.size;
}

export function stepNight30Full(state: GameState, dtMs: number, log?: LogFn, metrics?: MetricSink): void {
  if (state.night30Finished) return;

  if (state.night30AlertBannerMs > 0) state.night30AlertBannerMs = Math.max(0, state.night30AlertBannerMs - dtMs);
  if (state.night30FileUncoveredFlashMs > 0) state.night30FileUncoveredFlashMs = Math.max(0, state.night30FileUncoveredFlashMs - dtMs);
  if (state.night30UncoveredCooldownMs > 0) state.night30UncoveredCooldownMs = Math.max(0, state.night30UncoveredCooldownMs - dtMs);

  if (state.night30SideGateOpenMs > 0) {
    state.night30SideGateOpenMs = Math.max(0, state.night30SideGateOpenMs - dtMs);
    if (state.night30SideGateOpenMs === 0) {
      state.tileOverrides['30,8'] = 'i';
    }
  }

  if (!state.h5State.active) {
    state.phaseElapsedMs += dtMs;
  }
  const elapsedSec = state.phaseElapsedMs / 1000;

  if (state.night30Phase === 'alarm') {
    state.night30AlarmCountdownMs = Math.max(0, state.night30AlarmCountdownMs - dtMs);
    const secInMin = 60 - state.night30AlarmCountdownMs / 1000;
    state.clockMinutes = NIGHT30_FULL.alarmJumpClockMinutes + secInMin / 60;
    if (state.night30AlarmCountdownMs <= 0) {
      finishFullGame(state, undefined, log);
      return;
    }
  } else {
    if (elapsedSec < NIGHT30_FULL.oddEndSec) {
      state.night30Phase = 'firecrackers_odd';
      state.clockMinutes = NIGHT30_FULL.startMinutes + elapsedSec / 2;
    } else if (elapsedSec < NIGHT30_FULL.quietEndSec) {
      state.night30Phase = 'quiet_newyear';
      state.clockMinutes = 23 * 60 + 50 + (elapsedSec - 340) / 2;
    } else if (elapsedSec < NIGHT30_FULL.waitEndSec) {
      state.night30Phase = 'h5_wait';
      state.clockMinutes = 23 * 60 + 55 + (elapsedSec - 350) / 2;
    } else if (elapsedSec < NIGHT30_FULL.continuousEndSec) {
      state.night30Phase = 'continuous';
      state.clockMinutes = 24 * 60 + (elapsedSec - 360) / 15;
    } else if (elapsedSec < NIGHT30_FULL.sparseEndSec) {
      state.night30Phase = 'sparse';
      state.clockMinutes = 24 * 60 + 10 + (elapsedSec - 510) / 15;
    } else {
      finishFullGame(state, undefined, log);
      return;
    }
  }

  if (!state.night30H5Resolved && elapsedSec >= NIGHT30_FULL.quietEndSec) {
    state.night30H5Resolved = true;
    const winPx = tileCenterPx({ x: 15, y: 17 });
    const hasLate = Object.values(state.actors).some(
      (a) =>
        !a.caughtNight30 &&
        !state.night30EscapedActors.includes(a.id) &&
        Math.hypot(a.x - winPx.x, a.y - winPx.y) > NIGHT30_FULL.h5RingTiles * 16
    );
    if (hasLate && !state.h5State.triggered) {
      state.h5State.triggered = true;
      state.h5State.active = true;
      state.h5State.phase = 'deliberate';
      state.h5State.phaseTimerMs = 15000;
      log?.(state, 'hoi_y', 'H5 (23:55): Có người chưa tới điểm hẹn cửa sổ!');
    }
  }

  if (elapsedSec >= NIGHT30_FULL.caiHuaPatrolStartSec && !state.enemies.some((e) => e.uid === 'cai_hua_dem30')) {
    state.enemies.push(
      makeEnemyFromSpawn({ uid: 'cai_hua_dem30', kind: 'cai_hua', area: 'K4', at: { x: 22, y: 16 }, angleDeg: 0, patrolId: 'R_dem30_caihua' }, false)
    );
    log?.(state, 'dem30', '23:00: Cai Hứa xách đèn bão đi tuần.');
  }

  if (elapsedSec >= NIGHT30_FULL.waitEndSec && state.flags.bep_khai && !state.flags.bep_thu_nhan) {
    const ch = state.enemies.find((e) => e.uid === 'cai_hua_dem30');
    if (ch && ch.y > 8 * 16) {
      const ambush = tileCenterPx({ x: 45, y: 6 });
      ch.x = ambush.x;
      ch.y = ambush.y;
      ch.angleDeg = 90;
      ch.patrolId = '';
    }
  }

  if (
    !state.flags.chi_diem_lo &&
    ((state.flags.lo_ke_hoach && elapsedSec >= NIGHT30_FULL.loReportEarlySec) ||
      (!state.flags.lo_ke_hoach && elapsedSec >= NIGHT30_FULL.loReportLateSec)) &&
    !state.enemies.some((e) => e.uid === 'g_dem30_chỉdiem_bai')
  ) {
    state.enemies.push(
      makeEnemyFromSpawn({ uid: 'g_dem30_chỉdiem_bai', kind: 'guard_patrol', area: 'K4', at: { x: 35, y: 5 }, angleDeg: 180, patrolId: 'R_dem30_k4_bailach' }, false)
    );
    log?.(state, 'chi_diem', 'Kẻ chỉ điểm báo động ngầm — bãi lạch thêm lính tuần!');
  }

  stepSearchlights(state, dtMs, log);

  if (state.flags.bep_khai && !state.flags.bep_thu_nhan && state.flags.duong_ra === 'mai') {
    if (Object.values(state.actors).some((a) => !a.caughtNight30 && a.y < 8 * 16 && a.x >= 38 * 16)) {
      finishFullGame(state, 'KT5', log);
      return;
    }
  }

  const n3Mask = getFullNight30MaskLevel(state);
  const spotWin = tileCenterPx({ x: 15, y: 17 });
  const anySawing = Object.values(state.actors).find((a) => a.busyActionId === 'file_bars' && !a.caughtNight30);
  if (anySawing) {
    const slot = Object.values(state.players).find((p) => p.actorId === anySawing.id);
    if (n3Mask === 0) {
      state.night30FileUncoveredFlashMs = 200;
      state.night30UncoveredFileMs += dtMs;
      if (state.night30UncoveredFileMs > NIGHT30_FULL.uncoveredGraceMs && state.night30UncoveredCooldownMs <= 0) {
        state.night30UncoveredCooldownMs = NIGHT30_FULL.uncoveredAlertCooldownMs;
        state.night30UncoveredFileMs = 0;
        const cgBefore = state.canhGiac;
        increaseCanhGiac(state, 1, anySawing.id, 'Dũa song sắt ngoài nhịp pháo', log);
        const patrol = state.enemies.find((e) => e.uid === 'g_dem30_san');
        metrics?.(state, {
          kind: 'forbidden_action_start',
          guardId: patrol?.uid ?? null,
          speakerPlayerId: slot?.id ?? null,
          speakerActorId: anySawing.id,
          voiceLevel: null,
          distTiles: patrol ? Math.hypot(anySawing.x - patrol.x, anySawing.y - patrol.y) / 16 : null,
          inMask: false,
        });
        if (patrol) {
          startInvestigate(
            state,
            patrol,
            { x: spotWin.x, y: spotWin.y },
            'noise_n2',
            undefined,
            metrics
          );
        }
        if (cgBefore >= 1 && state.canhGiac >= 2) {
          triggerNight30AlarmFull(state, 'Cảnh giác chạm 2 khi dũa song', log);
          return;
        }
      }
    } else {
      state.night30UncoveredFileMs = 0;
    }
  } else {
    state.night30UncoveredFileMs = 0;
  }

  const remainingFree = Object.values(state.actors).filter(
    (a) => !a.caughtNight30 && !a.inCellar && !state.night30EscapedActors.includes(a.id)
  );
  if (remainingFree.length === 0) {
    finishFullGame(state, undefined, log);
  }
}

export function handleNight30FullAction(
  state: GameState,
  slot: PlayerSlot,
  dtMs: number,
  log?: LogFn
): boolean {
  const actor = slot.actorId ? state.actors[slot.actorId] : null;
  if (!actor || state.phase !== 'night30' || state.night30Phase === 'quiet_newyear') return false;

  const heldInteract = slot.input.interact;
  if (!heldInteract) {
    if (actor.busyActionId && actor.busyActionId !== 'file_bars') {
      actor.busyActionId = null;
      actor.busyProgressMs = 0;
      actor.busyTargetMs = 0;
      actor.busyMeta = null;
    }
    return false;
  }

  const nuDoor = tileCenterPx({ x: 9, y: 24 });
  if (actor.id === 'ut_ren' && !state.night30NuBarsUnlocked && Math.hypot(actor.x - nuDoor.x, actor.y - nuDoor.y) <= 28) {
    return stepHoldAction(actor, 'unlock_nu', NIGHT30_FULL.unlockNuDurationMs, dtMs, MOVE_NOISE.walk, () => {
      state.night30NuBarsUnlocked = true;
      state.tileOverrides['9,24'] = 'I';
      log?.(state, 'dem30', 'Út Rèn đã mở khóa buồng nữ!');
    });
  }

  const winPx = tileCenterPx({ x: 15, y: 17 });
  if (Math.hypot(actor.x - winPx.x, actor.y - winPx.y) <= 28) {
    if (state.night30BarsCut < NIGHT30_FULL.targetBars) {
      if (state.flags.cho_nhau && state.phaseElapsedMs < (NIGHT30_FULL.quietEndSec + NIGHT30_FULL.h5WaitMaxSec) * 1000) {
        const allNear = Object.values(state.actors).every(
          (a) => a.caughtNight30 || Math.hypot(a.x - winPx.x, a.y - winPx.y) <= NIGHT30_FULL.h5RingTiles * 16
        );
        if (!allNear) return false;
      }
      const hasFile = actor.bag.includes('file') || actor.bag.includes('file_dull');
      if (hasFile) {
        const isDull = !actor.bag.includes('file');
        const dur = isDull ? NIGHT30_FULL.dullFileDurationMs : NIGHT30_FULL.fileDurationMs;
        actor.busyActionId = 'file_bars';
        actor.busyTargetMs = dur;
        actor.noiseLevel = 3;
        const nextProg = (state.puzzleProgressMs[`file_bar_${state.night30BarsCut}`] ?? 0) + dtMs;
        state.puzzleProgressMs[`file_bar_${state.night30BarsCut}`] = nextProg;
        actor.busyProgressMs = Math.min(dur, nextProg);
        if (nextProg >= dur) {
          state.night30BarsCut++;
          actor.busyActionId = null;
          actor.busyProgressMs = 0;
          actor.noiseLevel = 0;
          log?.(state, 'dem30', `Đã dũa xong thanh song ${state.night30BarsCut}/${NIGHT30_FULL.targetBars}.`);
        }
        return true;
      }
    } else if (state.night30BarsLifted < state.night30BarsCut && (actor.id === 'hai_lo' || actor.bag.includes('file'))) {
      return stepHoldAction(actor, 'lift_bars', NIGHT30_FULL.liftBarDurationMs, dtMs, MOVE_NOISE.walk, () => {
        state.night30BarsLifted++;
        if (state.night30BarsLifted >= NIGHT30_FULL.targetBars) {
          state.tileOverrides['15,17'] = '.';
          log?.(state, 'dem30', 'Đã nhấc cả 2 thanh song sắt — cửa sổ buồng nam thông!');
        }
      });
    }
  }

  const ladderPx = tileCenterPx({ x: 45, y: 14 });
  if (!state.night30WorkshopUnlocked && Math.hypot(actor.x - ladderPx.x, actor.y - ladderPx.y) <= 28 && actor.bag.includes('workshop_key')) {
    return stepHoldAction(actor, 'unlock_workshop', NIGHT30_FULL.unlockWorkshopDurationMs, dtMs, MOVE_NOISE.walk, () => {
      state.night30WorkshopUnlocked = true;
      state.tileOverrides['45,13'] = 'I';
      log?.(state, 'dem30', 'Đã mở khóa thang mái xưởng!');
    });
  }

  const grapplePx = tileCenterPx({ x: 45, y: 8 });
  if (Math.hypot(actor.x - grapplePx.x, actor.y - grapplePx.y) <= 28) {
    if (!state.night30GrappleAttached && actor.bag.includes('grapple')) {
      return stepHoldAction(actor, 'attach_grapple', NIGHT30_FULL.attachGrappleDurationMs, dtMs, MOVE_NOISE.walk, () => {
        state.night30GrappleAttached = true;
        if (state.flags.duong_ra === 'none') state.flags.duong_ra = 'mai';
        log?.(state, 'dem30', `${CHARACTERS[actor.id].name} đã gắn dây móc lên tường biển!`);
      });
    }
    if (state.night30GrappleAttached) {
      return stepHoldAction(actor, 'descend_wall', NIGHT30_FULL.descendWallDurationMs, dtMs, MOVE_NOISE.walk, () => {
        const dest = tileCenterPx({ x: 45, y: 6 });
        actor.x = dest.x;
        actor.y = dest.y;
        if (state.flags.duong_ra === 'none') state.flags.duong_ra = 'mai';
        log?.(state, 'dem30', `${CHARACTERS[actor.id].name} tụt dây xuống bãi lạch.`);
      });
    }
  }

  const gatePx = tileCenterPx({ x: 30, y: 8 });
  if (
    state.night30SideGateOpenMs <= 0 &&
    Math.hypot(actor.x - gatePx.x, actor.y - gatePx.y) <= 32 &&
    state.flags.giup_bay_than &&
    actor.bag.includes('fake_pass')
  ) {
    return stepHoldAction(actor, 'show_pass', NIGHT30_FULL.showPassDurationMs, dtMs, 0, () => {
      state.night30SideGateOpenMs = NIGHT30_FULL.bayThanTurnAwayMs;
      state.tileOverrides['30,8'] = 'I';
      if (state.flags.duong_ra === 'none') state.flags.duong_ra = 'cong_phu';
      log?.(state, 'dem30', 'Bảy Thận xem giấy thông hành giả và ngoảnh mặt 8 s — qua cổng phụ!');
    });
  }

  for (const spot of FULL_DOCK_SPOTS) {
    const spPx = tileCenterPx(spot.at);
    if (Math.hypot(actor.x - spPx.x, actor.y - spPx.y) <= 28) {
      if (spot.index === state.coracleSpotIndex) {
        return stepHoldAction(actor, 'board_coracle', NIGHT30_FULL.boardCoracleDurationMs, dtMs, MOVE_NOISE.walk, () => {
          if (!state.night30EscapedActors.includes(actor.id)) {
            state.night30EscapedActors.push(actor.id);
            log?.(state, 'dem30', `${CHARACTERS[actor.id].name} đã lên thúng thoát!`);
          }
        });
      }
      if (!state.w4CheckedSpots.includes(spot.index)) {
        return stepHoldAction(actor, `check_tree_${spot.index}`, NIGHT30_FULL.searchTreeDurationMs, dtMs, 0, () => {
          state.w4CheckedSpots.push(spot.index);
          actor.bubble = { text: 'Chỉ có cát và vỏ ốc.', remainingMs: 2500 };
        });
      }
    }
  }

  return false;
}

function stepHoldAction(
  actor: GameState['actors'][ActorId],
  actionId: string,
  targetMs: number,
  dtMs: number,
  noiseLevel: 0 | 1 | 2 | 3,
  onComplete: () => void
): boolean {
  if (actor.busyActionId !== actionId) {
    actor.busyActionId = actionId;
    actor.busyProgressMs = 0;
    actor.busyTargetMs = targetMs;
  }
  actor.noiseLevel = noiseLevel;
  actor.busyProgressMs += dtMs;
  if (actor.busyProgressMs >= targetMs) {
    actor.busyActionId = null;
    actor.busyProgressMs = 0;
    actor.busyTargetMs = 0;
    actor.noiseLevel = 0;
    onComplete();
  }
  return true;
}
