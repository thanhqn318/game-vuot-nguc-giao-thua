import { ACTOR_ORDER, RUN_RULES } from '../data/characters';
import { PATROL } from '../data/enemies';
import { FULL_GUARD_POSTS, FULL_SEARCHLIGHTS } from '../data/levelsFull';
import { M1_GUARD_POSTS } from '../data/levelsM1';
import { M1_START } from '../data/m1Start';
import { FEATURE_FLAG_KEYS } from './featureFlags';
import { applyReservedTiles } from './full/reservedTiles';
import { EnemySpawnDef, getLevel, tileCenterPx } from './level';
import { randomInt } from './rng';
import {
  ActorId,
  ActorState,
  EnemySight,
  EnemyState,
  FeatureFlagKey,
  GameState,
  PayloadItem,
  PlayerId,
  PlayerSlot,
  SuspectId,
} from './types';

export const SCHEMA_VERSION = 9;

/** Người chơi duy nhất ở chế độ đơn. */
export const LOCAL_PLAYER: PlayerId = 'local';

export interface NewGameParams {
  seed: number;
  mainActor: ActorId;
  levelId?: string;
  mode: 'solo' | 'online';
  earsOn?: boolean;
  /** Người chơi và nhân vật họ cầm lúc vào ván. Chơi đơn: [{ id: 'local', actorId: mainActor }]. */
  players: Array<{ id: PlayerId; name: string; actorId: ActorId }>;
  /**
   * T-037 #5: ghi đè cờ tính năng cho RIÊNG ván này (công tắc khẩn trong ca thử; không sửa `FEATURE_FLAGS`).
   * Vắng hoặc rỗng = theo `FEATURE_FLAGS` và trạng thái không có trường `featureFlagOverrides` (giữ hash replay cũ).
   */
  featureFlags?: Partial<Record<FeatureFlagKey, boolean>>;
}

export function soloParams(
  mainActor: ActorId = M1_START.mainActor,
  seed = 2026,
  levelId?: string,
  earsOn = true
): NewGameParams {
  return {
    seed,
    mainActor,
    levelId,
    mode: 'solo',
    earsOn,
    players: [{ id: LOCAL_PLAYER, name: 'Bạn', actorId: mainActor }],
  };
}

export function fullParams(mainActor: ActorId = 'ti_sao', seed = 2026, earsOn = true): NewGameParams {
  return soloParams(mainActor, seed, 'full', earsOn);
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
    noiseLevel: 0,
    crawl: null,
    forbiddenPenaltyGiven: false,
    suspicion: M1_START.suspicion[id],
    ganBo: M1_START.ganBo[id],
    bag: [],
    bagPayloads: [],
    confiscatedBag: [],
    confiscatedPayloads: [],
    storyItems: id === 'ti_sao' ? ['letter_blank'] : id === 'hai_lo' ? ['p5_note'] : [],
    inCellar: false,
    cellarPhasesLeft: 0,
    caughtNight30: false,
    aiMode: 'schedule',
    followLeader: null,
    followSeq: 0,
    trail: [],
    aiStuckMs: 0,
    bubble: null,
    skillCooldownMs: 0,
    flaggedForSearchToday: false,
    searchLampActive: false,
    escort: null,
    busyActionId: null,
    busyProgressMs: 0,
    busyTargetMs: 0,
    busyMeta: null,
    maskReduction: 0,
    safeRaw: 1,
    safeCeiling: 1,
    voiceRollcallCooldownMs: 0,
    textWhisperMs: 0,
    disperseOrderRemainingMs: 0,
    disperseOrderPos: null,
    disperseOrderGuardUid: null,
  };
}

function makePlayer(id: PlayerId, name: string, actorId: ActorId): PlayerSlot {
  return {
    id,
    name,
    actorId,
    input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false },
    prevInteract: false,
    ready: false,
    voiceLevel: 0,
    mutedUntilPhaseEnd: false,
    muteTailMs: 0,
    muteTailLevel: 0,
    textWhisperCooldownMs: 0,
    pingCooldownMs: 0,
    lastSeq: 0,
    totalVoiceActiveTicks: 0,
  };
}

function makeSightMap(): Record<ActorId, EnemySight> {
  const out = {} as Record<ActorId, EnemySight>;
  for (const id of ACTOR_ORDER) {
    out[id] = { exposureMs: 0, seen: false, lostMs: 0 };
  }
  return out;
}

function makeExposureMap(): Record<ActorId, number> {
  const out = {} as Record<ActorId, number>;
  for (const id of ACTOR_ORDER) out[id] = 0;
  return out;
}

/** Tạo một `EnemyState` từ spawn định nghĩa (dùng chung lúc khởi tạo, Timed Guards và Reinforcements). */
export function makeEnemyFromSpawn(s: EnemySpawnDef, isM1: boolean): EnemyState {
  const p = tileCenterPx(s.at);
  const postCfg = isM1 ? M1_GUARD_POSTS[s.uid] : FULL_GUARD_POSTS[s.uid];
  const gp = postCfg ? tileCenterPx(postCfg.guardPoint) : { x: p.x, y: p.y };
  const postAngles = postCfg ? [...postCfg.facings] : s.postAngles ? [...s.postAngles] : undefined;
  const initAngle = postAngles && postAngles.length > 0 ? postAngles[0] : s.angleDeg;
  return {
    uid: s.uid,
    kind: s.kind,
    suspectId: s.suspectId,
    area: s.area,
    x: p.x,
    y: p.y,
    angleDeg: initAngle,
    patrolId: s.patrolId,
    waypointIndex: 0,
    alertState: 'idle',
    stateTimerMs: 0,
    investigateTarget: null,
    postOrigin: { x: p.x, y: p.y },
    guardPoint: gp,
    leaveOrigin: null,
    savedAngleDeg: initAngle,
    lookBaseDeg: initAngle,
    postAngles,
    postDwellMs: postCfg?.dwellMs,
    postAngleIndex: 0,
    postTurnTimerMs: 0,
    returnTrail: [],
    returning: false,
    stuckMs: 0,
    stuckCheckDist: PATROL.stuckDistUnset,
    sight: makeSightMap(),
    peripheralExposure: makeExposureMap(),
    spokenVoiceAccumMs: 0,
    spokenVoiceWindowMs: 0,
    firstV3UsedThisPhase: false,
    v3BurstOpen: false,
    voiceInvestigateCooldownMs: 0,
    watchActor: null,
    bubble: null,
    voiceTurnCooldownMs: 0,
    investigateReason: null,
    investigateSpeakerActorId: null,
    investigateSpeakerPlayerId: null,
    investigateInMask: false,
    chaseTargetActorId: null,
    chaseRemainingMs: 0,
  };
}

/** Trạng thái đầu M1 ("Ngày 28 Tết", GDD §13 m1_start). */
export function createM1InitialState(params: NewGameParams): GameState {
  const levelId = params.levelId ?? M1_START.levelId;
  const level = getLevel(levelId);
  const isM1 = levelId === M1_START.levelId;

  const actors = {} as Record<ActorId, ActorState>;
  for (const id of ACTOR_ORDER) {
    const p = tileCenterPx(level.actorSpawns[id]);
    actors[id] = makeActor(id, p.x, p.y);
  }

  const enemies: EnemyState[] = level.enemySpawns.map((s) => makeEnemyFromSpawn(s, isM1));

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

  const cratePositions: GameState['cratePositions'] = {};
  for (const [id, at] of Object.entries(level.crates)) {
    cratePositions[id] = tileCenterPx(at);
  }

  const visitRoom = {} as GameState['visitRoom'];
  for (const id of ACTOR_ORDER) {
    visitRoom[id] = { used: false, active: false, elapsedMs: 0 };
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    seed: params.seed,
    rngState: params.seed | 0,
    mode: params.mode,
    levelId: level.id,
    isM1,
    earsOn: params.earsOn ?? true,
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
    stashPayloads: {
      buong_nam: M1_START.stashBuongNam.map((): PayloadItem => null),
      buong_nu: [],
    },
    visitRoom,
    pendingReinforcements: [],
    dailyPickups: {},
    dailyCrafted: { herb_pot: 0, banh_tet: 0 },
    pickedUpOnce: {},
    unlockedScheduleTiles: {},
    h3Active: false,
    talkedPairsToday: [],
    talkedActorsToday: [],
    dayChuProgress: 0,
    taughtKnockActors: [],
    utRecognizedSuspect: false,
    eavesdropRaidDone: false,
    lastVoiceSpeakers: [],
    pings: [],
    nextPingId: 1,
    suspectReport: null,
    knockState: {
      taps: [],
      lastTapTick: -100,
      recentWords: [],
      w3Stage: 'not_started',
      confirmBuffer: [],
    },
    activePairTalk: null,
    haiLoPrivate: {
      triggered: false,
      modalOpen: false,
      ownerPlayerId: null,
      bannerRemainingMs: 0,
      choice: 'none',
    },
    h3State: {
      triggered: false,
      active: false,
      phase: 'intro',
      elapsedMs: 0,
      phaseTimerMs: 0,
      lineSlots: { ti_sao: 1, hai_lo: 5, thay_khai: 9, ut_ren: 12 },
      swapUsed: { ti_sao: false, hai_lo: false, thay_khai: false, ut_ren: false },
      votes: {},
      accusedSuspect: {},
      aiVotes: {},
      tieBrokenByMatch: false,
      winningChoice: 'none',
    },
    h3Confessor: null,
    meetingLogs: [],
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
    night30UncoveredFileMs: 0,
    night30UncoveredCooldownMs: 0,
    night30AlertBannerMs: 0,
    night30ConfessorReleased: false,
    night30EscapedActors: [],
    night30Outcome: 'none',
    night30FileUncoveredFlashMs: 0,
    night30Finished: false,
    endingId: 'none',
    night30Phase: 'firecrackers_odd',
    night30NuBarsUnlocked: false,
    night30WorkshopUnlocked: false,
    night30GrappleAttached: false,
    night30SideGateOpenMs: 0,
    night30AlarmCountdownMs: 0,
    night30H5Resolved: false,
    h1State: {
      triggered: false,
      active: false,
      phase: 'gather',
      gatherMs: 0,
      elapsedMs: 0,
      phaseTimerMs: 0,
      votes: {},
      aiVotes: {},
      tieBrokenByMatch: false,
      winningChoice: 'none',
    },
    h5State: {
      triggered: false,
      active: false,
      phase: 'gather',
      gatherMs: 0,
      elapsedMs: 0,
      phaseTimerMs: 0,
      votes: {},
      aiVotes: {},
      tieBrokenByMatch: false,
      winningChoice: 'none',
    },
    confrontation: { triggered: false, active: false, pausedByGuard: false, branch: 'none', choice: 'none' },
    signFishSeen: false,
    signWallSeen: false,
    fakeCluePlantedTo: {},
    fakeClueTriggeredBy: null,
    khaiExplainUsedToday: false,
    khaiP3Shared: false,
    utRecognizedDay: null,
    eavesdropSpotLabel: null,
    cellarRiddlesSolved: 0,
    w1Solved: false,
    w2Solved: false,
    w4Solved: false,
    w4UnlockedAtNight29: false,
    w4CheckedSpots: [],
    coracleSpotIndex: 2,
    puzzleFirstOpenTick: {},
    clinicPassActorToday: null,
    searchlights: [],
    puzzlesDone: {},
    playableActors: [...M1_START.playableActors],
    nextFollowSeq: 0,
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

/** Khởi tạo chuẩn theo levelId (`m1` giữ nguyên lát cắt M1, `full` là M2 đầy đủ 4 ngày K1–K4). */
export function createInitialState(params: NewGameParams): GameState {
  const st = createM1InitialState(params);
  applyFeatureFlagOverrides(st, params);
  if (st.levelId !== 'full') return st;

  applyReservedTiles(st, 'day');
  st.isM1 = false;
  st.day = 27;
  st.phase = 'rollcall_morning';
  st.clockMinutes = 5 * 60 + 30;
  st.playableActors = ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'];
  st.stashes = { buong_nam: [], buong_nu: [] };
  st.stashPayloads = { buong_nam: [], buong_nu: [] };
  st.wordsLearned = [];
  st.puzzlesSolved = {};
  st.actors.ti_sao.storyItems = ['letter_blank'];
  const suspects: SuspectId[] = ['tu_keo', 'do_luong', 'nam_cuoi'];
  st.chiDiemId = suspects[randomInt(st, 0, suspects.length - 1)];
  st.searchlights = FULL_SEARCHLIGHTS.map((sl) => {
    const px = tileCenterPx(sl.at);
    return {
      uid: sl.uid,
      x: px.x,
      y: px.y,
      angleDeg: sl.startAngleDeg,
      sweepDir: sl.sweepDir,
      minAngleDeg: sl.minAngleDeg,
      maxAngleDeg: sl.maxAngleDeg,
      alertCooldownMs: 0,
      exposureByActor: { ti_sao: 0, hai_lo: 0, thay_khai: 0, ut_ren: 0 },
    };
  });
  st.logs = [
    {
      tick: 0,
      clockText: '5:30',
      tag: 'init',
      message: 'Ngày 27 tháng Chạp: Bốn anh em bị giải vào lao.',
    },
  ];
  return st;
}

/**
 * T-037 #5: chép ghi đè cờ từ tham số ván vào trạng thái (chỉ khóa cờ đã biết, chỉ giá trị boolean). Không có ghi đè nào
 * → không thêm trường (JSON trạng thái, hash, replay vàng giữ nguyên).
 */
function applyFeatureFlagOverrides(st: GameState, params: NewGameParams): void {
  const src = params.featureFlags;
  if (!src) return;
  const out: Partial<Record<FeatureFlagKey, boolean>> = {};
  let any = false;
  for (const key of FEATURE_FLAG_KEYS) {
    const v = src[key];
    if (typeof v === 'boolean') {
      out[key] = v;
      any = true;
    }
  }
  if (any) st.featureFlagOverrides = out;
}

/** Người chơi đang cầm nhân vật này (null = AI). */
export function controllerOf(state: GameState, actorId: ActorId): PlayerId | null {
  for (const p of Object.values(state.players)) {
    if (p.actorId === actorId) return p.id;
  }
  return null;
}

/** Bản sao sâu (snapshot/lưu game). */
export function cloneState(state: GameState): GameState {
  return normalizeLoadedState(JSON.parse(JSON.stringify(state)) as GameState);
}

/**
 * T-020 / L5: sửa trường số bị JSON làm hỏng ở bản lưu/snapshot cũ (`Infinity` → `null`).
 * Trạng thái mới không còn `Infinity` nên hàm này không đổi gì với ván đang chạy (replay giữ nguyên hash).
 */
export function normalizeLoadedState(state: GameState): GameState {
  for (const e of state.enemies ?? []) {
    if (typeof e.stuckCheckDist !== 'number' || !Number.isFinite(e.stuckCheckDist)) {
      e.stuckCheckDist = PATROL.stuckDistUnset;
    }
  }
  return state;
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
