import { CHARACTERS, MOVE_NOISE } from '../data/characters';
import { INTERACT_RULES } from '../data/items';
import { M1_NIGHT30 } from '../data/levelsM1';
import { NIGHT30_M1 } from '../data/night30';
import { getLevel, tileCenterPx } from './level';
import { MetricSink } from './metrics';
import { controllerOf, makeEnemyFromSpawn } from './state';
import { increaseCanhGiac, LogFn, prepareNight30File } from './interact';
import { startInvestigate } from './stealth';
import { ActorId, ActorState, GameState, PlayerSlot } from './types';

export function getNight30MaskLevel(elapsedSec: number): 0 | 1 | 3 {
  for (const fc of NIGHT30_M1.firecrackers) {
    if (elapsedSec >= fc.startSec && elapsedSec < fc.endSec) {
      return fc.maskLevel;
    }
  }
  return 0;
}

export function getNight30MatchWarning(elapsedSec: number): boolean {
  for (const fc of NIGHT30_M1.firecrackers) {
    if (elapsedSec >= fc.startSec - fc.warnLeadSec && elapsedSec < fc.startSec) {
      return true;
    }
  }
  return false;
}

export function isNight30Quiet(state: GameState): boolean {
  if (state.phase !== 'night30_m1') return false;
  const elapsedSec = state.phaseElapsedMs / 1000;
  return elapsedSec >= NIGHT30_M1.quietStartSec && elapsedSec < NIGHT30_M1.quietEndSec;
}

export function enterNight30M1(state: GameState, log?: LogFn): void {
  state.day = 30;
  state.phase = 'night30_m1';
  state.phaseElapsedMs = 0;
  state.clockMinutes = NIGHT30_M1.startMinutes;

  // Dũa tới tay Út (ưu tiên túi Út → anh em → chỗ giấu → file_dull)
  prepareNight30File(state, log);

  // Kẹp Cảnh giác tối đa 1 khi bước vào đêm 30 (GDD §13)
  state.canhGiac = Math.min(state.canhGiac, 1) as 0 | 1 | 2;
  state.night30BarsCut = 0;
  state.night30BarsLifted = 0;
  state.night30UncoveredFileMs = 0;
  state.night30UncoveredCooldownMs = 0;
  state.night30FileUncoveredFlashMs = 0;
  state.night30ConfessorReleased = false;
  state.night30EscapedActors = [];
  state.night30Outcome = 'none';
  state.night30Finished = false;
  state.night30AlertBannerMs = state.canhGiac >= 1 ? NIGHT30_M1.alertBannerMs : 0;

  // Hủy trạng thái ban ngày còn sót
  state.pendingReinforcements = [];
  state.unlockedScheduleTiles = {};
  state.suspectReport = null;
  state.activePairTalk = null;
  state.herbPotsActive = [];
  state.h3Active = false;
  state.h3State.active = false;
  state.haiLoPrivate.modalOpen = false;
  state.tileOverrides = { ...M1_NIGHT30.tileOverrides };

  // Đặt vị trí đầu đêm M1
  for (const id of Object.keys(state.actors) as ActorId[]) {
    const a = state.actors[id];
    const sp = tileCenterPx(M1_NIGHT30.actorSpawns[id]);
    a.x = sp.x;
    a.y = sp.y;
    a.dir = id === 'ut_ren' ? 'left' : 'right';
    a.crawl = null;
    a.escort = null;
    a.busyActionId = null;
    a.busyProgressMs = 0;
    a.busyTargetMs = 0;
    a.busyMeta = null;
    a.searchLampActive = false;
    a.inCellar = false;
    a.cellarPhasesLeft = 0;
    a.noiseLevel = 0;
    a.trail = [];
    if (controllerOf(state, id) === null) {
      a.aiMode = 'wait';
      a.followLeader = null;
    }
  }

  // Chỉ tải K1: thay toàn bộ danh sách đối thủ bằng M1_NIGHT30
  state.enemies = M1_NIGHT30.enemies.map((s) => makeEnemyFromSpawn(s, state.isM1));
  if (state.canhGiac >= 1) {
    for (const s of M1_NIGHT30.enemiesIfCanhGiac1) {
      state.enemies.push(makeEnemyFromSpawn(s, state.isM1));
    }
    log?.(state, 'night30', NIGHT30_M1.alarmSpeedMsg);
  }

  // Biến thể H3 = a: người nhận tội ở hầm tới giây 35, g_m1_hl đứng sát cửa (9,14)
  if (state.h3Choice === 'a' && state.h3Confessor) {
    const conf = state.actors[state.h3Confessor];
    if (conf) {
      conf.inCellar = true;
      const cellPx = tileCenterPx(M1_NIGHT30.h3a.cellarSpawn);
      conf.x = cellPx.x;
      conf.y = cellPx.y;
      const holder = controllerOf(state, conf.id);
      if (holder && state.mode === 'solo') {
        const next = state.playableActors.find((pid) => pid !== conf.id && !state.actors[pid].inCellar);
        if (next) state.players[holder].actorId = next;
      }
      log?.(state, 'night30', `${CHARACTERS[conf.id].name} đang bị giữ ở hầm tới 23:55 (H3 = a).`);
    }
    const hl = state.enemies.find((e) => e.uid === M1_NIGHT30.h3a.guardUid);
    const satCua = getLevel(state.levelId).patrolRoutes[M1_NIGHT30.h3a.patrolIdFirst35s]?.[0];
    if (hl && satCua) {
      const sp = tileCenterPx(satCua);
      hl.patrolId = M1_NIGHT30.h3a.patrolIdFirst35s;
      hl.postOrigin = { x: sp.x, y: sp.y };
      hl.x = sp.x;
      hl.y = sp.y;
    }
  }

  log?.(state, 'night30', 'Bước vào Đêm 30 rút gọn (23:40, 90 s).');
}

export function stepNight30(state: GameState, dtMs: number, log?: LogFn): void {
  if (state.phase !== 'night30_m1' || state.night30Finished) return;

  if (state.night30AlertBannerMs > 0) {
    state.night30AlertBannerMs = Math.max(0, state.night30AlertBannerMs - dtMs);
  }
  if (state.night30UncoveredCooldownMs > 0) {
    state.night30UncoveredCooldownMs = Math.max(0, state.night30UncoveredCooldownMs - dtMs);
  }
  if (state.night30FileUncoveredFlashMs > 0) {
    state.night30FileUncoveredFlashMs = Math.max(0, state.night30FileUncoveredFlashMs - dtMs);
  }

  const elapsedSec = state.phaseElapsedMs / 1000;

  // Thả người nhận tội H3 = a và lùi gác g_m1_hl lúc giây 35
  if (elapsedSec >= NIGHT30_M1.h3aHoldSec && !state.night30ConfessorReleased) {
    state.night30ConfessorReleased = true;
    if (state.h3Choice === 'a' && state.h3Confessor) {
      const conf = state.actors[state.h3Confessor];
      if (conf && conf.inCellar) {
        conf.inCellar = false;
        const back = tileCenterPx(M1_NIGHT30.actorSpawns[conf.id]);
        conf.x = back.x;
        conf.y = back.y;
        conf.bubble = { text: 'Vừa từ hầm về!', remainingMs: 2000 };
        log?.(state, 'night30', `${CHARACTERS[conf.id].name} được thả về đầu Giao thừa.`);
      }
      const hl = state.enemies.find((e) => e.uid === M1_NIGHT30.h3a.guardUid);
      const orig = M1_NIGHT30.enemies.find((s) => s.uid === M1_NIGHT30.h3a.guardUid);
      if (hl && orig) {
        const sp = tileCenterPx(orig.at);
        hl.patrolId = orig.patrolId;
        hl.postOrigin = { x: sp.x, y: sp.y };
        hl.x = sp.x;
        hl.y = sp.y;
      }
    }
  }

  // Đồng hồ Đêm 30 theo đúng 4 đoạn thực -> truyện
  if (elapsedSec < NIGHT30_M1.rates.phase1EndSec) {
    state.clockMinutes = NIGHT30_M1.startMinutes + (elapsedSec / 30) * 10;
  } else if (elapsedSec < NIGHT30_M1.rates.quietEndSec) {
    state.clockMinutes = 23 * 60 + 50 + ((elapsedSec - 30) / 5) * 5;
  } else if (elapsedSec < NIGHT30_M1.rates.continuousEndSec) {
    state.clockMinutes = ((elapsedSec - 35) / 50) * 10;
  } else {
    state.clockMinutes = 10 + ((elapsedSec - 85) / 5) * 5;
  }

  // Kết thúc sớm nếu đã nhấc song và cả Tí lẫn Hai Lò đã thoát ra mái
  const innerEscapedDone =
    state.night30BarsLifted >= 1 &&
    (['ti_sao', 'hai_lo'] as ActorId[]).every(
      (id) => state.actors[id].inCellar || state.night30EscapedActors.includes(id)
    );
  if (innerEscapedDone) {
    state.night30Outcome = 'success';
    state.night30Finished = true;
    log?.(state, 'night30', 'Thoát qua cửa sổ Đêm 30 thành công!');
    return;
  }

  if (elapsedSec >= NIGHT30_M1.totalDurationSec) {
    const anyInnerOut =
      state.night30BarsLifted >= 1 &&
      state.night30EscapedActors.some((id) => id === 'ti_sao' || id === 'hai_lo');
    state.night30Outcome = anyInnerOut ? 'success' : 'timeout';
    state.night30Finished = true;
    log?.(
      state,
      'night30',
      anyInnerOut ? 'Kết thúc Đêm 30: Thoát thành công!' : 'Hết giờ pháo Đêm 30.'
    );
  }
}

export function getNight30WindowAction(
  state: GameState,
  actor: ActorState
): 'file_bars' | 'lift_bars' | 'climb_window' | null {
  if (state.phase !== 'night30_m1' || actor.inCellar) return null;
  const winPx = tileCenterPx(M1_NIGHT30.windowTile);
  if (Math.hypot(actor.x - winPx.x, actor.y - winPx.y) > INTERACT_RULES.interactRadiusPx) return null;

  if (
    actor.id === 'ut_ren' &&
    state.night30BarsCut < 1 &&
    (actor.bag.includes('file') || actor.bag.includes('file_dull'))
  ) {
    return 'file_bars';
  }
  if (actor.id === 'hai_lo' && state.night30BarsCut >= 1 && state.night30BarsLifted < 1 && actor.x < winPx.x) {
    return 'lift_bars';
  }
  if (state.night30BarsLifted >= 1 && actor.x < winPx.x && !state.night30EscapedActors.includes(actor.id)) {
    return 'climb_window';
  }
  return null;
}

export function startNight30WindowAction(
  state: GameState,
  actor: ActorState,
  player: PlayerSlot,
  metrics?: MetricSink
): boolean {
  const kind = getNight30WindowAction(state, actor);
  if (!kind) return false;

  if (kind === 'file_bars') {
    const isDull = !actor.bag.includes('file') && actor.bag.includes('file_dull');
    const targetMs = isDull ? NIGHT30_M1.m1FileDullMs : NIGHT30_M1.fileDurationMs;
    actor.busyActionId = 'file_bars';
    actor.busyProgressMs = state.puzzleProgressMs.night30_file ?? 0;
    actor.busyTargetMs = targetMs;
    actor.busyMeta = { action: 'file_bars', interactId: 'bars_nam' };
    metrics?.(state, {
      kind: 'forbidden_action_start',
      guardId: null,
      speakerPlayerId: player.id,
      speakerActorId: actor.id,
      voiceLevel: null,
      distTiles: null,
      inMask: false,
    });
    return true;
  }

  if (kind === 'lift_bars') {
    actor.busyActionId = 'lift_bars';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = NIGHT30_M1.liftBarDurationMs;
    actor.busyMeta = { action: 'lift_bars', interactId: 'bars_nam' };
    return true;
  }

  actor.busyActionId = 'climb_window';
  actor.busyProgressMs = 0;
  actor.busyTargetMs = NIGHT30_M1.climbWindowMs;
  actor.busyMeta = { action: 'climb_window', interactId: 'bars_nam' };
  return true;
}

export function updateNight30FileBusy(
  state: GameState,
  actor: ActorState,
  holder: PlayerSlot | null,
  dtMs: number,
  log?: LogFn
): boolean {
  if (actor.busyActionId !== 'file_bars') return false;

  const winPx = tileCenterPx(M1_NIGHT30.windowTile);
  if (
    !holder?.input.interact ||
    Math.hypot(actor.x - winPx.x, actor.y - winPx.y) > INTERACT_RULES.interactRadiusPx + 6
  ) {
    actor.busyActionId = null;
    actor.busyProgressMs = 0;
    actor.busyTargetMs = 0;
    actor.busyMeta = null;
    state.night30UncoveredFileMs = 0;
    return true;
  }

  const mask = getNight30MaskLevel(state.phaseElapsedMs / 1000);
  actor.noiseLevel = MOVE_NOISE.file;

  if (mask > 0) {
    state.night30UncoveredFileMs = 0;
    actor.busyProgressMs = Math.min(actor.busyTargetMs, actor.busyProgressMs + dtMs);
    state.puzzleProgressMs.night30_file = actor.busyProgressMs;
    if (actor.busyProgressMs >= actor.busyTargetMs) {
      state.night30BarsCut = 1;
      delete state.puzzleProgressMs.night30_file;
      actor.busyActionId = null;
      actor.busyProgressMs = 0;
      actor.busyTargetMs = 0;
      actor.busyMeta = null;
      actor.bubble = { text: 'Đứt song rồi! Nhấc lên!', remainingMs: 2000 };
      log?.(state, 'night30', 'Út Rèn đã dũa đứt thanh song cửa sổ!');
    }
    return true;
  }

  // Dũa ngoài tiếng pháo: khựng tiến độ + đếm ân hạn 300 ms
  state.night30FileUncoveredFlashMs = 200;
  state.night30UncoveredFileMs += dtMs;
  if (state.night30UncoveredFileMs > NIGHT30_M1.uncoveredGraceMs) {
    state.night30UncoveredFileMs = 0;
    if (state.night30UncoveredCooldownMs <= 0) {
      state.night30UncoveredCooldownMs = NIGHT30_M1.uncoveredAlertCooldownMs;
      actor.bubble = { text: 'Khoan! Chưa có pháo!', remainingMs: 1800 };

      // Kéo lính tuần gần nhất đi xem hướng cửa sổ
      const patrols = state.enemies.filter((e) => e.kind === 'guard_patrol');
      let nearest = patrols[0] ?? null;
      let bestD = Infinity;
      for (const p of patrols) {
        const d = Math.hypot(p.x - winPx.x, p.y - winPx.y);
        if (d < bestD) {
          bestD = d;
          nearest = p;
        }
      }
      if (nearest) startInvestigate(state, nearest, winPx, 'noise_n2');

      increaseCanhGiac(state, 1, actor.id, 'Dũa song ngoài tiếng pháo', log);
      if (state.canhGiac >= 2) {
        state.night30Outcome = 'alarm';
        state.night30Finished = true;
        log?.(state, 'alarm', 'BÁO ĐỘNG! Tiếng dũa lộ vị trí trong Đêm 30!');
      }
    }
  }
  return true;
}

export function completeNight30BarAction(
  state: GameState,
  actor: ActorState,
  action: string,
  log?: LogFn
): boolean {
  if (action === 'lift_bars') {
    state.night30BarsLifted = 1;
    const k = `${M1_NIGHT30.windowTile.x},${M1_NIGHT30.windowTile.y}`;
    state.tileOverrides[k] = '.';
    actor.bubble = { text: 'Nhấc song xong! Ra mái!', remainingMs: 1800 };
    log?.(state, 'night30', 'Chú Hai Lò đã nhấc thanh song cửa sổ!');
    return true;
  }
  if (action === 'climb_window') {
    const roofPx = tileCenterPx(M1_NIGHT30.actorSpawns.ut_ren);
    actor.x = roofPx.x;
    actor.y = roofPx.y;
    actor.trail = [];
    if (!state.night30EscapedActors.includes(actor.id)) {
      state.night30EscapedActors.push(actor.id);
    }
    actor.bubble = { text: 'Ra mái rồi!', remainingMs: 1800 };
    log?.(state, 'night30', `${CHARACTERS[actor.id].name} đã leo qua cửa sổ lên mái!`);
    return true;
  }
  return false;
}
