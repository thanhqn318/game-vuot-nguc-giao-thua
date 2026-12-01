import { ACTOR_ORDER, RUN_RULES } from '../data/characters';
import { M1_START } from '../data/m1Start';
import { getLevel, tileCenterPx } from './level';
import { ActorId, ActorState, EnemyState, GameState, PlayerId, PlayerSlot } from './types';

export const SCHEMA_VERSION = 3;

/** Người chơi duy nhất ở chế độ đơn. */
export const LOCAL_PLAYER: PlayerId = 'local';

export interface NewGameParams {
  seed: number;
  mainActor: ActorId;
  mode: 'solo' | 'online';
  /** Người chơi và nhân vật họ cầm lúc vào ván. Chơi đơn: [{ id: 'local', actorId: mainActor }]. */
  players: Array<{ id: PlayerId; name: string; actorId: ActorId }>;
}

export function soloParams(mainActor: ActorId = M1_START.mainActor, seed = 2026): NewGameParams {
  return {
    seed,
    mainActor,
    mode: 'solo',
    players: [{ id: LOCAL_PLAYER, name: 'Bạn', actorId: mainActor }],
  };
}

function makeActor(id: ActorId, x: number, y: number): ActorState {
  return {
    id,
    x,
    y,
    dir: 'down',
    sneaking: false,
    running: false,
    runStaminaMs: RUN_RULES.maxStaminaMs,
    runCooldownMs: 0,
    suspicion: M1_START.suspicion[id],
    ganBo: M1_START.ganBo[id],
    bag: [],
    storyItems: id === 'ti_sao' ? ['letter_blank'] : [],
    inCellar: false,
    cellarPhasesLeft: 0,
    caughtNight30: false,
    aiMode: 'schedule',
    busyActionId: null,
    busyProgressMs: 0,
    busyTargetMs: 0,
    maskReduction: 0,
    safeCeiling: 1,
  };
}

function makePlayer(id: PlayerId, name: string, actorId: ActorId): PlayerSlot {
  return {
    id,
    name,
    actorId,
    input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false },
    ready: false,
    voiceLevel: 0,
    lastSeq: 0,
  };
}

/** Trạng thái đầu M1 ("Ngày 28 Tết", GDD §13 m1_start). Số liệu: src/data/m1Start.ts + levelsM1.ts. */
export function createM1InitialState(params: NewGameParams): GameState {
  const level = getLevel(M1_START.levelId);

  const actors = {} as Record<ActorId, ActorState>;
  for (const id of ACTOR_ORDER) {
    const p = tileCenterPx(level.actorSpawns[id]);
    actors[id] = makeActor(id, p.x, p.y);
  }

  const enemies: EnemyState[] = level.enemySpawns.map((s) => {
    const p = tileCenterPx(s.at);
    return {
      uid: s.uid,
      kind: s.kind,
      suspectId: s.suspectId,
      area: s.area,
      x: p.x,
      y: p.y,
      angleDeg: s.angleDeg,
      patrolId: s.patrolId,
      waypointIndex: 0,
      alertState: 'idle',
      stateTimerMs: 0,
      investigateTarget: null,
      spokenVoiceAccumMs: 0,
      spokenVoiceWindowMs: 0,
      firstV3UsedThisPhase: false,
      voiceInvestigateCooldownMs: 0,
      watchActor: null,
    };
  });

  const players: Record<PlayerId, PlayerSlot> = {};
  const originalOwner: Record<ActorId, PlayerId | null> = {
    ti_sao: null,
    hai_lo: null,
    thay_khai: null,
    ut_ren: null,
  };
  for (const p of params.players) {
    players[p.id] = makePlayer(p.id, p.name, p.actorId);
    originalOwner[p.actorId] = p.id;
  }
  // Chơi đơn: thẻ bí mật của nhân vật chính thuộc người chơi; 3 nhân vật kia không có chủ.

  const cratePositions: GameState['cratePositions'] = {};
  for (const [id, at] of Object.entries(level.crates)) {
    cratePositions[id] = tileCenterPx(at);
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    seed: params.seed,
    rngState: params.seed | 0,
    mode: params.mode,
    levelId: level.id,
    isM1: true,
    earsOn: true,
    tick: 0,
    day: M1_START.day,
    phase: 'rollcall_morning',
    phaseElapsedMs: 0,
    clockMinutes: M1_START.startMinutes,
    mainActor: params.mainActor,
    players,
    originalOwner,
    canhGiac: M1_START.canhGiac,
    eavesdropMeter: 0,
    chiDiemId: M1_START.fixedSuspect,
    actors,
    enemies,
    tileOverrides: {},
    stashes: {
      buong_nam: [...M1_START.stashBuongNam],
      buong_nu: [],
    },
    wordsLearned: [...M1_START.wordsLearned],
    cluesRead: [],
    puzzlesSolved: { ...M1_START.puzzlesSolved },
    puzzleProgressMs: {},
    cratePositions,
    herbPotsActive: [],
    flags: {
      thu_tin_gia: false,
      tin_bac_si: false,
      chi_diem_lo: false,
      giup_bay_than: false,
      bep_khai: false,
      bep_thu_nhan: false,
      nho_gui_tin: false,
      day_chu: false,
      lo_ke_hoach: false,
      cho_nhau: false,
      co_nguoi_bi_thuong: false,
      duong_ra: 'none',
    },
    privateDialogHaiLo: 'none',
    h3Choice: 'none',
    night30BarsCut: 0,
    night30BarsLifted: 0,
    night30Finished: false,
    logs: [
      {
        tick: 0,
        clockText: '5:30',
        tag: 'init',
        message: 'M1 bắt đầu: 28 tháng Chạp.',
      },
    ],
  };
}

/** Người chơi đang cầm nhân vật này (null = AI). */
export function controllerOf(state: GameState, actorId: ActorId): PlayerId | null {
  for (const p of Object.values(state.players)) {
    if (p.actorId === actorId) return p.id;
  }
  return null;
}

/** Bản sao sâu (snapshot/lưu game). GameState là dữ liệu thuần nên JSON là đủ. */
export function cloneState(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

/** Băm FNV-1a của trạng thái — QA so sánh hai lần replay có giống hệt không. */
export function stateHash(state: GameState): string {
  const s = JSON.stringify(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
