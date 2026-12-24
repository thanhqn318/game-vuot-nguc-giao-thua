import { ACTOR_ORDER } from '../data/characters';
import { PATROL } from '../data/enemies';
import { M1_START } from '../data/m1Start';
import {
  getRustleTick,
  groupHasInformerClue,
  informerViewFor,
  isSuspectListening,
} from '../sim/full/informer';
import { utRecognizeLogText } from '../sim/storyEvents';
import {
  ActivePairTalk,
  ActorId,
  ActorState,
  AiMode,
  AreaId,
  BusyMeta,
  CrawlState,
  Dir,
  EnemyId,
  EnemyState,
  EscortState,
  GameFlags,
  GameState,
  H3State,
  ItemId,
  KnockState,
  NoiseActionLevel,
  PayloadItem,
  PhaseId,
  PingKind,
  PingMarker,
  PlayerId,
  SimLogEntry,
  StoryItemId,
  SuspectId,
  Vec2,
  VoiceLevel,
} from '../sim/types';
import { NET_CONFIG, PrivatePlayerInfo } from './protocol';

export interface PublicPlayerSlot {
  id: PlayerId;
  name: string;
  actorId: ActorId | null;
  ready: boolean;
  voiceLevel: VoiceLevel;
  mutedUntilPhaseEnd: boolean;
  lastSeq: number;
}

export interface PublicActorState {
  id: ActorId;
  x: number;
  y: number;
  dir: Dir;
  sneaking: boolean;
  running: boolean;
  runStaminaMs: number;
  runCooldownMs: number;
  noiseLevel: NoiseActionLevel;
  crawl: CrawlState | null;
  forbiddenPenaltyGiven: boolean;
  suspicion: number;
  ganBo: number;
  bag: ItemId[];
  bagPayloads: PayloadItem[];
  confiscatedBag: ItemId[];
  confiscatedPayloads: PayloadItem[];
  storyItems: StoryItemId[];
  inCellar: boolean;
  cellarPhasesLeft: number;
  caughtNight30: boolean;
  aiMode: AiMode;
  followLeader: ActorId | null;
  followSeq: number;
  bubble: { text: string; remainingMs: number } | null;
  skillCooldownMs: number;
  flaggedForSearchToday: boolean;
  searchLampActive: boolean;
  escort: EscortState | null;
  busyActionId: string | null;
  busyProgressMs: number;
  busyTargetMs: number;
  busyMeta: BusyMeta | null;
  maskReduction: 0 | 1 | 2 | 3;
  safeRaw: VoiceLevel;
  safeCeiling: VoiceLevel;
  textWhisperMs: number;
  disperseOrderRemainingMs: number;
  disperseOrderPos: Vec2 | null;
  disperseOrderGuardUid: string | null;
}

export interface PublicEnemyState {
  uid: string;
  kind: EnemyId;
  suspectId?: SuspectId;
  area: AreaId;
  x: number;
  y: number;
  angleDeg: number;
  patrolId: string;
  waypointIndex: number;
  alertState: EnemyState['alertState'];
  stateTimerMs: number;
  investigateTarget: Vec2 | null;
  watchActor: ActorId | null;
  bubble: { text: string; remainingMs: number } | null;
  returning: boolean;
  chaseTargetActorId: ActorId | null;
  chaseRemainingMs: number;
  /** T-045 #8: nghi phạm đang nghiêng tai (hoạt cảnh; cả 3 như nhau). */
  listening: boolean;
}

/**
 * KHÔNG có trong snapshot (T-045 #2, #12): `seed` thật (từ seed tính ngay ra kẻ chỉ điểm), `chiDiemId`, `suspectReport`,
 * `eavesdropMeter`, phiếu của người khác lúc còn kín, `state.informer`.
 */
export interface PublicSnapshot {
  schemaVersion: number;
  tick: number;
  levelId: string;
  isM1: boolean;
  mode: 'solo' | 'online';
  earsOn: boolean;
  day: 27 | 28 | 29 | 30;
  phase: PhaseId;
  phaseElapsedMs: number;
  clockMinutes: number;
  mainActor: ActorId;
  playableActors: ActorId[];
  originalOwner: Record<ActorId, PlayerId | null>;
  canhGiac: 0 | 1 | 2;
  /** T-045 #8: sự kiện tiếng "xột xoạt" — tick lần gần nhất (thay cho thanh ẩn). */
  rustleTick: number | null;
  /** T-045 (D4): nhóm có ≥ 1 manh mối về kẻ chỉ điểm (công khai; chữ manh mối thì không). */
  groupHasClue: boolean;
  /** Kẻ chỉ điểm, CHỈ khi đã lộ (`flags.chi_diem_lo`); không thì null. */
  revealedInformer: SuspectId | null;
  /** seq lệnh cuối cùng của CHÍNH người nhận snapshot này. */
  lastSeq: number;
  players: Record<PlayerId, PublicPlayerSlot>;
  actors: Record<ActorId, PublicActorState>;
  enemies: PublicEnemyState[];
  tileOverrides: Record<string, string>;
  stashes: GameState['stashes'];
  cratePositions: Record<string, Vec2>;
  herbPotsActive: Array<{ x: number; y: number; remainingMs: number }>;
  pings: PingMarker[];
  nextPingId: number;
  h3Active: boolean;
  h3State: H3State;
  h3Confessor: ActorId | null;
  haiLoPublic: {
    triggered: boolean;
    bannerRemainingMs: number;
  };
  activePairTalk: ActivePairTalk | null;
  knockState: KnockState;
  visitRoom: GameState['visitRoom'];
  pendingReinforcements: GameState['pendingReinforcements'];
  dailyPickups: Record<string, boolean>;
  dailyCrafted: GameState['dailyCrafted'];
  pickedUpOnce: Record<string, boolean>;
  unlockedScheduleTiles: Record<string, boolean>;
  talkedPairsToday: string[];
  talkedActorsToday: ActorId[];
  dayChuProgress: number;
  taughtKnockActors: ActorId[];
  wordsLearned: string[];
  cluesRead: string[];
  puzzlesSolved: Record<string, boolean>;
  puzzleProgressMs: Record<string, number>;
  flags: GameFlags;
  night30BarsCut: number;
  night30BarsLifted: number;
  night30UncoveredFileMs: number;
  night30UncoveredCooldownMs: number;
  night30AlertBannerMs: number;
  night30ConfessorReleased: boolean;
  night30EscapedActors: ActorId[];
  night30Outcome: GameState['night30Outcome'];
  night30FileUncoveredFlashMs: number;
  night30Finished: boolean;
  m2Public?: {
    endingId: GameState['endingId'];
    night30Phase: GameState['night30Phase'];
    night30NuBarsUnlocked: boolean;
    night30WorkshopUnlocked: boolean;
    night30GrappleAttached: boolean;
    night30SideGateOpenMs: number;
    night30AlarmCountdownMs: number;
    h1State: GameState['h1State'];
    h5State: GameState['h5State'];
    confrontation: GameState['confrontation'];
    signFishSeen: boolean;
    signWallSeen: boolean;
    w1Solved: boolean;
    w2Solved: boolean;
    w4Solved: boolean;
    w4UnlockedAtNight29: boolean;
    w4CheckedSpots: number[];
    searchlights: GameState['searchlights'];
    puzzlesDone: GameState['puzzlesDone'];
  };
  logs: SimLogEntry[];
}

function maskBusyMeta(meta: BusyMeta | null, canSeePrivate: boolean): BusyMeta | null {
  if (!meta) return null;
  if (canSeePrivate) return { ...meta };
  const copy: BusyMeta = { ...meta };
  // F2: đưa thư ở buổi thăm — máy khác thấy có người đưa đồ, không biết là thư.
  if (copy.interactId === 'letter_written') delete copy.interactId;
  if (copy.product === 'banh_tet') {
    delete copy.hideBagIndex;
    delete copy.hideStoryItemId;
  }
  return copy;
}

/* ------------------------------------------------------------------ */
/* Gói riêng theo máy: ai được nhận gì (T-045 #2, D27-a, critic §17 F2)  */
/* ------------------------------------------------------------------ */

/**
 * Hai loại người nhận gói riêng (ngoài "chủ phòng" giữ mọi thứ và "mọi khách" nhận snapshot công khai):
 * - `original_owner`: máy cầm BAN ĐẦU nhân vật X (thẻ bí mật, dòng của Út, cảnh riêng Hai Lò) — không đổi khi cho mượn.
 * - `current_holder`: máy ĐANG CẦM nhân vật X — chuyển theo ngay từ tick đổi người cầm; nhân vật do AI cầm → không máy nào.
 */
export type PrivateAudience =
  | { by: 'original_owner'; actorId: ActorId }
  | { by: 'current_holder'; actorId: ActorId };

export function canReceivePrivate(state: GameState, audience: PrivateAudience, playerId: PlayerId): boolean {
  return audience.by === 'original_owner'
    ? state.originalOwner[audience.actorId] === playerId
    : state.players[playerId]?.actorId === audience.actorId;
}

/**
 * Một trường chỉ đi trong gói riêng. T-047c đăng ký `fenceMeet` (Tí gặp mạ) như sau, không phải sửa gì khác ở `src/net/`:
 *
 *   registerPrivateField({
 *     key: 'fenceMeet',
 *     audience: { by: 'current_holder', actorId: 'ti_sao' },
 *     secretActions: ['fence_meet'],                 // busyActionId lúc giữ E
 *     read: (s) => s.fenceMeet, // đã gặp, nguồn, cảnh đang chạy, biến thể, khung đang chiếu, ms đã chiếu — ĐỦ để vẽ
 *     apply: (local, v) => { local.fenceMeet = v; }, // v = undefined khi máy này thôi được nhận
 *   });
 */
export interface PrivateFieldDef {
  key: string;
  audience: PrivateAudience;
  /** Giá trị gửi (JSON thuần). `undefined` = không gửi gì. Phải kèm mọi thứ máy nhận cần để vẽ (vd. khung đang chiếu). */
  read(state: GameState): unknown;
  /** Ghi vào trạng thái máy khách. Gọi mỗi lần nhận gói, `undefined` khi máy này không (còn) được nhận. */
  apply?(localState: GameState, value: unknown): void;
  /** `busyActionId` của `audience.actorId` cũng là bí mật: máy không được nhận trường này thấy nhân vật đứng yên. */
  secretActions?: readonly string[];
}

const privateFields = new Map<string, PrivateFieldDef>();

/** Đăng ký một trường riêng (gọi một lần lúc nạp module). Trả hàm gỡ — ca thử dùng để dọn. */
export function registerPrivateField(def: PrivateFieldDef): () => void {
  if (privateFields.has(def.key)) throw new Error(`Trường riêng "${def.key}" đã đăng ký.`);
  privateFields.set(def.key, def);
  return () => {
    privateFields.delete(def.key);
  };
}

function isSecretActionFor(state: GameState, actor: ActorState, playerId: PlayerId): boolean {
  if (!actor.busyActionId) return false;
  for (const def of privateFields.values()) {
    if (def.audience.actorId !== actor.id || !def.secretActions?.includes(actor.busyActionId)) continue;
    if (!canReceivePrivate(state, def.audience, playerId)) return true;
  }
  return false;
}

/** Log chỉ để gỡ rối hoặc chứa điều riêng — không bao giờ gửi tới máy khách. Thêm log bí mật: dùng tag `rieng`. */
const HOST_ONLY_LOG_TAGS: ReadonlySet<string> = new Set(['rieng', 'debug', 'stuck', 'patrol_stuck', 'eavesdrop']);

function filterLogsForPublic(state: GameState, recipientPlayerId: PlayerId): SimLogEntry[] {
  const ownsUt = canReceivePrivate(state, { by: 'original_owner', actorId: 'ut_ren' }, recipientPlayerId);
  // M1 còn ghi dòng Út nhận ra vào log chung (giữ hash); bản full không ghi. So đúng cả dòng, không dò tên.
  const utLine = utRecognizeLogText(state.chiDiemId);
  // Lọc TRƯỚC rồi mới lấy 20 dòng cuối: lọc sau thì số dòng bị giấu làm xê dịch cửa sổ, tức là vẫn lộ.
  return state.logs
    .filter((entry) => {
      if (HOST_ONLY_LOG_TAGS.has(entry.tag)) return false;
      if (entry.tag === 'clue' && entry.message === utLine && !ownsUt) return false;
      if (entry.tag === 'story' && (entry.message.includes('Hai Lò') || entry.message.includes('Cảnh riêng'))) {
        return false;
      }
      return true;
    })
    .slice(-20);
}

/** Lượt gõ có `privateTo` (nhịp bước của kẻ chỉ điểm) chỉ tới máy nghe được lúc gõ. */
function knockStateFor(state: GameState, recipientPlayerId: PlayerId): KnockState {
  const copy = JSON.parse(JSON.stringify(state.knockState)) as KnockState;
  copy.recentWords = copy.recentWords.filter((e) => !e.privateTo || e.privateTo.includes(recipientPlayerId));
  for (const e of copy.recentWords) delete e.privateTo;
  return copy;
}

/**
 * Phiếu Hội ý (H1, H3, H5) là phiếu KÍN tới lúc bắt đầu lật (`reveal`; H1/H5 hiện chốt thẳng sang `done`). Trước đó máy
 * khách chỉ nhận phiếu của nhân vật mình đang cầm và danh sách AI ĐÃ chọn (`votedActors`), không nhận chọn gì.
 */
function sealCouncil<T extends GameState['h1State'] | GameState['h3State'] | GameState['h5State']>(
  council: T,
  heldActorId: ActorId | null
): T {
  const copy = JSON.parse(JSON.stringify(council)) as T;
  if (council.phase === 'reveal' || council.phase === 'done') return copy;
  copy.votedActors = ACTOR_ORDER.filter((id) => council.votes[id] !== undefined);
  const own = heldActorId ? council.votes[heldActorId] : undefined;
  copy.votes = (heldActorId && own !== undefined ? { [heldActorId]: own } : {}) as T['votes'];
  copy.aiVotes = {};
  copy.winningChoice = 'none';
  if ('accusedSuspect' in copy) {
    const accused = heldActorId ? copy.accusedSuspect[heldActorId] : undefined;
    copy.accusedSuspect = heldActorId && accused ? { [heldActorId]: accused } : {};
    delete copy.winningSuspect;
  }
  return copy;
}

/**
 * Cắt `PublicSnapshot` từ `GameState` của host cho riêng `recipientPlayerId` (§2.2, GDD 5.9.2):
 * - Kẻ chỉ điểm (T-045 #2, #12): không gửi `chiDiemId`, `seed`, `suspectReport`, `eavesdropMeter`, `state.informer`; điểm
 *   lộ trình của nghi phạm đặt về 0; trần an toàn chỉ gửi của nhân vật mình cầm; phiếu Hội ý kín tới lúc lật.
 * - Bí mật của thẻ Tí (#12, F2): `flags.nho_gui_tin` và lá thư (chưa viết / đã viết) khi ở túi Tí chỉ tới máy người cầm BAN
 *   ĐẦU Tí và máy ĐANG cầm Tí, cho tới màn "Sự thật" (`ending_truth`). Thư ở túi người khác vẫn công khai.
 * - Thao tác bí mật đã đăng ký (`PrivateFieldDef.secretActions`, vd. gặp mạ): máy khác thấy nhân vật đứng yên.
 * - Ẩn `banh_tet` payload của người khác.
 * - Tách `haiLoPrivate` (chỉ trả `{ triggered, bannerRemainingMs }`, ẩn `modalOpen` & `choice`).
 * - Ẩn dòng `"Cái dáng đi này…"` khỏi người không phải `originalOwner.ut_ren`.
 */
export function buildPublicSnapshot(state: GameState, recipientPlayerId: PlayerId): PublicSnapshot {
  const recipientSlot = state.players[recipientPlayerId];
  const heldActorId = recipientSlot?.actorId ?? null;

  const players: Record<PlayerId, PublicPlayerSlot> = {};
  for (const [pid, p] of Object.entries(state.players)) {
    players[pid] = {
      id: p.id,
      name: p.name,
      actorId: p.actorId,
      ready: p.ready,
      voiceLevel: p.voiceLevel,
      mutedUntilPhaseEnd: p.mutedUntilPhaseEnd,
      lastSeq: p.lastSeq,
    };
  }

  const isUtOwner = canReceivePrivate(state, { by: 'original_owner', actorId: 'ut_ren' }, recipientPlayerId);
  const knowsTiCard =
    canReceivePrivate(state, { by: 'original_owner', actorId: 'ti_sao' }, recipientPlayerId) ||
    canReceivePrivate(state, { by: 'current_holder', actorId: 'ti_sao' }, recipientPlayerId);

  const actors = {} as Record<ActorId, PublicActorState>;
  for (const id of ACTOR_ORDER) {
    const a: ActorState = state.actors[id];
    const isHeldByRecipient = heldActorId === id;
    const hideAction = isSecretActionFor(state, a, recipientPlayerId);
    let bubble = a.bubble ? { ...a.bubble } : null;
    if (id === 'ut_ren' && !isUtOwner && bubble && bubble.text.startsWith('Cái dáng đi này')) {
      bubble = null;
    }

    actors[id] = {
      id: a.id,
      x: a.x,
      y: a.y,
      dir: a.dir,
      sneaking: a.sneaking,
      running: a.running,
      runStaminaMs: a.runStaminaMs,
      runCooldownMs: a.runCooldownMs,
      noiseLevel: a.noiseLevel,
      crawl: a.crawl ? { ...a.crawl } : null,
      forbiddenPenaltyGiven: a.forbiddenPenaltyGiven,
      suspicion: a.suspicion,
      ganBo: a.ganBo,
      bag: [...a.bag],
      bagPayloads: isHeldByRecipient ? [...a.bagPayloads] : a.bagPayloads.map(() => null),
      confiscatedBag: [...a.confiscatedBag],
      confiscatedPayloads: isHeldByRecipient
        ? [...a.confiscatedPayloads]
        : a.confiscatedPayloads.map(() => null),
      storyItems:
        id === 'ti_sao' && !knowsTiCard
          ? a.storyItems.filter((s) => s !== 'letter_blank' && s !== 'letter_written')
          : [...a.storyItems],
      inCellar: a.inCellar,
      cellarPhasesLeft: a.cellarPhasesLeft,
      caughtNight30: a.caughtNight30,
      aiMode: a.aiMode,
      followLeader: a.followLeader,
      followSeq: a.followSeq,
      bubble,
      skillCooldownMs: a.skillCooldownMs,
      flaggedForSearchToday: a.flaggedForSearchToday,
      searchLampActive: a.searchLampActive,
      escort: a.escort ? { ...a.escort } : null,
      busyActionId: hideAction ? null : a.busyActionId,
      busyProgressMs: hideAction ? 0 : a.busyProgressMs,
      busyTargetMs: hideAction ? 0 : a.busyTargetMs,
      busyMeta: hideAction ? null : maskBusyMeta(a.busyMeta, isHeldByRecipient),
      maskReduction: a.maskReduction,
      // T-045: trần an toàn của người KHÁC đổi theo việc nghi phạm nào vừa rời chỗ họ → chỉ gửi trần của chính mình.
      safeRaw: isHeldByRecipient ? a.safeRaw : 1,
      safeCeiling: isHeldByRecipient ? a.safeCeiling : 1,
      textWhisperMs: a.textWhisperMs,
      disperseOrderRemainingMs: a.disperseOrderRemainingMs,
      disperseOrderPos: a.disperseOrderPos ? { ...a.disperseOrderPos } : null,
      disperseOrderGuardUid: a.disperseOrderGuardUid,
    };
  }

  // Mọi nghi phạm gửi đồng nhất, không kèm trường liên kết chỉ điểm
  const enemies: PublicEnemyState[] = state.enemies.map((e) => ({
    uid: e.uid,
    kind: e.kind,
    ...(e.suspectId ? { suspectId: e.suspectId } : {}),
    area: e.area,
    x: e.x,
    y: e.y,
    angleDeg: e.angleDeg,
    patrolId: e.patrolId,
    // T-045: kẻ thật đi báo thì điểm lộ trình đứng lại, hai người kia thì không → không gửi cho nghi phạm nào.
    waypointIndex: e.kind === 'suspect' ? 0 : e.waypointIndex,
    alertState: e.alertState,
    stateTimerMs: e.stateTimerMs,
    investigateTarget: e.investigateTarget ? { ...e.investigateTarget } : null,
    watchActor: e.watchActor,
    bubble: e.bubble ? { ...e.bubble } : null,
    returning: e.returning,
    chaseTargetActorId: e.chaseTargetActorId,
    chaseRemainingMs: e.chaseRemainingMs,
    listening: isSuspectListening(state, e),
  }));

  const cratePositions: Record<string, Vec2> = {};
  for (const [k, v] of Object.entries(state.cratePositions)) {
    cratePositions[k] = { x: v.x, y: v.y };
  }

  const visitRoom = {} as GameState['visitRoom'];
  for (const id of ACTOR_ORDER) {
    visitRoom[id] = { ...state.visitRoom[id] };
  }

  const flags: GameFlags = {
    ...state.flags,
    // Giấu lựa chọn cảnh riêng Hai Lò khỏi snapshot công khai tới màn "Sự thật"
    bep_khai: false,
    // #12 (F2): mục tiêu bí mật của Tí, kể cả khi thư đi bằng buổi thăm — tới màn "Sự thật".
    nho_gui_tin: knowsTiCard && state.flags.nho_gui_tin,
    // Thanh Nghe lỏm là thanh ẩn: đầy hay chưa chỉ lộ ra khi lính đã khám buồng (hoặc đêm 30 hắn báo sớm).
    lo_ke_hoach: state.flags.lo_ke_hoach && (state.eavesdropRaidDone || state.day === 30),
  };
  const h3Sealed = state.h3State.phase !== 'reveal' && state.h3State.phase !== 'done';

  return {
    schemaVersion: state.schemaVersion,
    tick: state.tick,
    levelId: state.levelId,
    isM1: state.isM1,
    mode: state.mode,
    earsOn: state.earsOn,
    day: state.day,
    phase: state.phase,
    phaseElapsedMs: state.phaseElapsedMs,
    clockMinutes: state.clockMinutes,
    mainActor: state.mainActor,
    playableActors: [...state.playableActors],
    originalOwner: { ...state.originalOwner },
    canhGiac: state.canhGiac,
    rustleTick: getRustleTick(state),
    groupHasClue: groupHasInformerClue(state),
    revealedInformer: state.flags.chi_diem_lo ? state.chiDiemId : null,
    lastSeq: recipientSlot?.lastSeq ?? 0,
    players,
    actors,
    enemies,
    tileOverrides: { ...state.tileOverrides },
    stashes: {
      buong_nam: [...state.stashes.buong_nam],
      buong_nu: [...state.stashes.buong_nu],
    },
    cratePositions,
    herbPotsActive: state.herbPotsActive.map((p) => ({ ...p })),
    pings: state.pings.map((p) => ({ ...p })),
    nextPingId: state.nextPingId,
    h3Active: state.h3Active,
    h3State: sealCouncil(state.h3State, heldActorId),
    h3Confessor: h3Sealed ? null : state.h3Confessor,
    haiLoPublic: {
      triggered: state.haiLoPrivate.triggered,
      bannerRemainingMs: state.haiLoPrivate.bannerRemainingMs,
    },
    activePairTalk: state.activePairTalk
      ? (JSON.parse(JSON.stringify(state.activePairTalk)) as ActivePairTalk)
      : null,
    knockState: knockStateFor(state, recipientPlayerId),
    visitRoom,
    pendingReinforcements: state.pendingReinforcements.map((r) => ({ ...r })),
    dailyPickups: { ...state.dailyPickups },
    dailyCrafted: { ...state.dailyCrafted },
    pickedUpOnce: { ...state.pickedUpOnce },
    unlockedScheduleTiles: { ...state.unlockedScheduleTiles },
    talkedPairsToday: [...state.talkedPairsToday],
    talkedActorsToday: [...state.talkedActorsToday],
    dayChuProgress: state.dayChuProgress,
    taughtKnockActors: [...state.taughtKnockActors],
    wordsLearned: [...state.wordsLearned],
    cluesRead: state.cluesRead.filter((c) => !c.startsWith('ut_walk_')),
    puzzlesSolved: { ...state.puzzlesSolved },
    puzzleProgressMs: { ...state.puzzleProgressMs },
    flags,
    night30BarsCut: state.night30BarsCut,
    night30BarsLifted: state.night30BarsLifted,
    night30UncoveredFileMs: state.night30UncoveredFileMs,
    night30UncoveredCooldownMs: state.night30UncoveredCooldownMs,
    night30AlertBannerMs: state.night30AlertBannerMs,
    night30ConfessorReleased: state.night30ConfessorReleased,
    night30EscapedActors: [...state.night30EscapedActors],
    night30Outcome: state.night30Outcome,
    night30FileUncoveredFlashMs: state.night30FileUncoveredFlashMs,
    night30Finished: state.night30Finished,
    ...(state.isM1
      ? {}
      : {
          m2Public: {
            endingId: state.endingId,
            night30Phase: state.night30Phase,
            night30NuBarsUnlocked: state.night30NuBarsUnlocked,
            night30WorkshopUnlocked: state.night30WorkshopUnlocked,
            night30GrappleAttached: state.night30GrappleAttached,
            night30SideGateOpenMs: state.night30SideGateOpenMs,
            night30AlarmCountdownMs: state.night30AlarmCountdownMs,
            h1State: sealCouncil(state.h1State, heldActorId),
            h5State: sealCouncil(state.h5State, heldActorId),
            confrontation: { ...state.confrontation },
            signFishSeen: state.signFishSeen,
            signWallSeen: state.signWallSeen,
            w1Solved: state.w1Solved,
            w2Solved: state.w2Solved,
            w4Solved: state.w4Solved,
            w4UnlockedAtNight29: state.w4UnlockedAtNight29,
            w4CheckedSpots: [...state.w4CheckedSpots],
            searchlights: state.searchlights.map((sl) => ({ ...sl, exposureByActor: { ...sl.exposureByActor } })),
            puzzlesDone: { ...state.puzzlesDone },
          },
        }),
    logs: filterLogsForPublic(state, recipientPlayerId),
  };
}

/**
 * Tạo gói thông tin riêng gửi qua kênh `rel` CHỈ cho đúng chủ sở hữu `recipientPlayerId`.
 */
export function buildPrivatePlayerInfo(state: GameState, recipientPlayerId: PlayerId): PrivatePlayerInfo {
  let originalActorId: ActorId | null = null;
  for (const id of ACTOR_ORDER) {
    if (state.originalOwner[id] === recipientPlayerId) {
      originalActorId = id;
      break;
    }
  }
  const heldActorId = state.players[recipientPlayerId]?.actorId ?? null;
  const info: PrivatePlayerInfo = {
    playerId: recipientPlayerId,
    originalActorId,
    secretCardActorId: originalActorId,
  };

  const owns = (actorId: ActorId): boolean =>
    canReceivePrivate(state, { by: 'original_owner', actorId }, recipientPlayerId);

  if (owns('hai_lo')) {
    info.haiLoPrivate = { ...state.haiLoPrivate };
    info.privateDialogHaiLo = state.privateDialogHaiLo;
    info.bepKhai = state.flags.bep_khai;
  }

  if (owns('ut_ren')) {
    info.utRecognizedSuspect = state.utRecognizedSuspect;
    info.utWalkClueUnlocked = state.cluesRead.includes(`ut_walk_${state.chiDiemId}`);
  }

  if (owns('thay_khai')) {
    const hasLedger3 = state.actors.thay_khai.storyItems.includes('ledger_3');
    info.thayKhaiLedgerSlot = hasLedger3 ? 'ledger_3' : null;
  }

  if (heldActorId && state.actors[heldActorId]) {
    info.ownBagPayloads = [...state.actors[heldActorId].bagPayloads];
    info.ownConfiscatedPayloads = [...state.actors[heldActorId].confiscatedPayloads];
  }

  const informer = informerViewFor(state, recipientPlayerId);
  if (informer) info.informer = informer;

  for (const def of privateFields.values()) {
    if (!canReceivePrivate(state, def.audience, recipientPlayerId)) continue;
    const value = def.read(state);
    if (value !== undefined) (info.fields ??= {})[def.key] = JSON.parse(JSON.stringify(value));
  }

  return info;
}

/* ------------------------------------------------------------------ */
/* Bộ mã / giải nhị phân DataView khi gói > 1024 B (§2.2)            */
/* ------------------------------------------------------------------ */

const MAGIC = [0x56, 0x4e, 0x47, 0x54] as const; // 'VNGT'
/** v2 (T-045): bỏ `seed`, thanh Nghe lỏm; thêm `rustleTick`, `groupHasClue`, `revealedInformer`, cờ nghiêng tai của nghi phạm. */
const BINARY_VERSION = 2;

const PHASE_LIST: PhaseId[] = [
  'rollcall_morning',
  'work_morning',
  'meal',
  'work_afternoon',
  'rollcall_afternoon',
  'bath',
  'evening',
  'night',
  'day30_montage',
  'night30',
  'night30_m1',
];

const DIR_LIST: Dir[] = ['down', 'up', 'left', 'right'];
const AI_MODE_LIST: AiMode[] = ['schedule', 'follow', 'wait'];
const ENEMY_ID_LIST: EnemyId[] = [
  'guard_patrol',
  'guard_post',
  'clerk',
  'searchlight',
  'cai_hua',
  'suspect',
  'bay_than',
  'scarecrow',
];
const SUSPECT_LIST: SuspectId[] = ['tu_keo', 'do_luong', 'nam_cuoi'];
const AREA_LIST: AreaId[] = ['K1', 'K2', 'K3', 'K4'];
const ALERT_LIST: EnemyState['alertState'][] = [
  'idle',
  'pause',
  'suspicious',
  'investigate',
  'chase',
  'chatted',
  'guarding',
  'downed', // T-039: Vật ngã (thêm cuối để mã nhị phân cũ giữ nguyên chỉ số)
];
const ITEM_LIST: ItemId[] = [
  'wire',
  'whetstone',
  'file',
  'file_dull',
  'wax',
  'wax_mold',
  'scrap_iron',
  'workshop_key',
  'clothesline',
  'grapple',
  'paper',
  'potato_stamp',
  'fake_pass',
  'banh_tet',
  'herb_pot',
];
const PAYLOAD_LIST: Exclude<PayloadItem, null>[] = [...ITEM_LIST, 'p5_note'];
const STORY_ITEM_LIST: StoryItemId[] = [
  'ledger_1',
  'ledger_2',
  'ledger_3',
  'letter_blank',
  'letter_written',
  'medicine',
  'p5_note',
];
const PING_KIND_LIST: PingKind[] = ['attention', 'guard', 'gather', 'act_now'];
const OUTCOME_LIST: GameState['night30Outcome'][] = ['none', 'success', 'alarm', 'timeout'];

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

class BinaryWriter {
  private buf: ArrayBuffer;
  private view: DataView;
  private u8: Uint8Array;
  private offset = 0;

  constructor(initialSize = 2048) {
    this.buf = new ArrayBuffer(initialSize);
    this.view = new DataView(this.buf);
    this.u8 = new Uint8Array(this.buf);
  }

  private ensure(extra: number): void {
    if (this.offset + extra <= this.buf.byteLength) return;
    let nextLen = this.buf.byteLength * 2;
    while (nextLen < this.offset + extra) nextLen *= 2;
    const nextBuf = new ArrayBuffer(nextLen);
    new Uint8Array(nextBuf).set(this.u8.subarray(0, this.offset));
    this.buf = nextBuf;
    this.view = new DataView(this.buf);
    this.u8 = new Uint8Array(this.buf);
  }

  u8Write(v: number): void {
    this.ensure(1);
    this.view.setUint8(this.offset++, v & 0xff);
  }

  u16Write(v: number): void {
    this.ensure(2);
    this.view.setUint16(this.offset, v, true);
    this.offset += 2;
  }

  u32Write(v: number): void {
    this.ensure(4);
    this.view.setUint32(this.offset, v >>> 0, true);
    this.offset += 4;
  }

  i32Write(v: number): void {
    this.ensure(4);
    this.view.setInt32(this.offset, v | 0, true);
    this.offset += 4;
  }

  f32Write(v: number): void {
    this.ensure(4);
    this.view.setFloat32(this.offset, v, true);
    this.offset += 4;
  }

  strWrite(s: string): void {
    const bytes = textEncoder.encode(s);
    this.u16Write(bytes.length);
    this.ensure(bytes.length);
    this.u8.set(bytes, this.offset);
    this.offset += bytes.length;
  }

  nullableStrWrite(s: string | null | undefined): void {
    if (s === null || s === undefined) {
      this.u8Write(0);
    } else {
      this.u8Write(1);
      this.strWrite(s);
    }
  }

  finish(): ArrayBuffer {
    return this.buf.slice(0, this.offset);
  }
}

class BinaryReader {
  private view: DataView;
  private u8: Uint8Array;
  private offset = 0;

  constructor(buf: ArrayBuffer | ArrayBufferView) {
    if (ArrayBuffer.isView(buf)) {
      this.view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
      this.u8 = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    } else {
      this.view = new DataView(buf);
      this.u8 = new Uint8Array(buf);
    }
  }

  u8Read(): number {
    return this.view.getUint8(this.offset++);
  }

  u16Read(): number {
    const v = this.view.getUint16(this.offset, true);
    this.offset += 2;
    return v;
  }

  u32Read(): number {
    const v = this.view.getUint32(this.offset, true);
    this.offset += 4;
    return v;
  }

  i32Read(): number {
    const v = this.view.getInt32(this.offset, true);
    this.offset += 4;
    return v;
  }

  f32Read(): number {
    const v = this.view.getFloat32(this.offset, true);
    this.offset += 4;
    return v;
  }

  strRead(): string {
    const len = this.u16Read();
    const slice = this.u8.subarray(this.offset, this.offset + len);
    this.offset += len;
    return textDecoder.decode(slice);
  }

  nullableStrRead(): string | null {
    return this.u8Read() === 0 ? null : this.strRead();
  }
}

function indexOrThrow<T>(arr: readonly T[], val: T): number {
  const idx = arr.indexOf(val);
  return idx === -1 ? 0 : idx;
}

function writeBinarySnapshot(snap: PublicSnapshot): ArrayBuffer {
  const w = new BinaryWriter(2048);
  for (const m of MAGIC) w.u8Write(m);
  w.u8Write(BINARY_VERSION);

  w.u16Write(snap.schemaVersion);
  w.u32Write(snap.tick);
  w.strWrite(snap.levelId);
  const headerFlags =
    (snap.isM1 ? 1 : 0) |
    (snap.mode === 'online' ? 2 : 0) |
    (snap.earsOn ? 4 : 0) |
    (snap.h3Active ? 8 : 0) |
    (snap.haiLoPublic.triggered ? 16 : 0) |
    (snap.night30ConfessorReleased ? 32 : 0) |
    (snap.night30Finished ? 64 : 0);
  w.u8Write(headerFlags);
  w.u8Write(snap.day);
  w.u8Write(indexOrThrow(PHASE_LIST, snap.phase));
  w.f32Write(snap.phaseElapsedMs);
  w.f32Write(snap.clockMinutes);
  w.u8Write(indexOrThrow(ACTOR_ORDER, snap.mainActor));
  w.u8Write(snap.canhGiac);
  w.i32Write(snap.rustleTick ?? -1);
  w.u8Write(
    (snap.groupHasClue ? 1 : 0) |
      ((snap.revealedInformer ? indexOrThrow(SUSPECT_LIST, snap.revealedInformer) + 1 : 0) << 1)
  );
  w.u32Write(snap.lastSeq);
  w.f32Write(snap.haiLoPublic.bannerRemainingMs);

  // Night30 header
  w.u8Write(snap.night30BarsCut);
  w.u8Write(snap.night30BarsLifted);
  w.f32Write(snap.night30UncoveredFileMs);
  w.f32Write(snap.night30UncoveredCooldownMs);
  w.f32Write(snap.night30AlertBannerMs);
  w.u8Write(indexOrThrow(OUTCOME_LIST, snap.night30Outcome));
  w.f32Write(snap.night30FileUncoveredFlashMs);
  w.u8Write(snap.night30EscapedActors.length);
  for (const aid of snap.night30EscapedActors) {
    w.u8Write(indexOrThrow(ACTOR_ORDER, aid));
  }

  // Playable & originalOwner
  w.u8Write(snap.playableActors.length);
  for (const aid of snap.playableActors) {
    w.u8Write(indexOrThrow(ACTOR_ORDER, aid));
  }
  for (const aid of ACTOR_ORDER) {
    w.nullableStrWrite(snap.originalOwner[aid]);
  }

  // Players
  const playerEntries = Object.values(snap.players);
  w.u8Write(playerEntries.length);
  for (const p of playerEntries) {
    w.strWrite(p.id);
    w.strWrite(p.name);
    w.u8Write(p.actorId ? indexOrThrow(ACTOR_ORDER, p.actorId) + 1 : 0);
    w.u8Write((p.ready ? 1 : 0) | (p.mutedUntilPhaseEnd ? 2 : 0) | ((p.voiceLevel & 0x03) << 2));
    w.u32Write(p.lastSeq);
  }

  // Actors (4 cố định theo ACTOR_ORDER)
  for (const aid of ACTOR_ORDER) {
    const a = snap.actors[aid];
    w.f32Write(a.x);
    w.f32Write(a.y);
    w.u8Write(indexOrThrow(DIR_LIST, a.dir));
    const actorFlags =
      (a.sneaking ? 1 : 0) |
      (a.running ? 2 : 0) |
      (a.forbiddenPenaltyGiven ? 4 : 0) |
      (a.inCellar ? 8 : 0) |
      (a.caughtNight30 ? 16 : 0) |
      (a.flaggedForSearchToday ? 32 : 0) |
      (a.searchLampActive ? 64 : 0);
    w.u8Write(actorFlags);
    w.f32Write(a.runStaminaMs);
    w.f32Write(a.runCooldownMs);
    w.u8Write(
      (a.noiseLevel & 0x03) |
        ((a.maskReduction & 0x03) << 2) |
        ((a.safeRaw & 0x03) << 4) |
        ((a.safeCeiling & 0x03) << 6)
    );
    w.f32Write(a.suspicion);
    w.f32Write(a.ganBo);
    w.u8Write(a.cellarPhasesLeft);
    w.u8Write(indexOrThrow(AI_MODE_LIST, a.aiMode));
    w.u8Write(a.followLeader ? indexOrThrow(ACTOR_ORDER, a.followLeader) + 1 : 0);
    w.u32Write(a.followSeq);
    w.f32Write(a.skillCooldownMs);
    w.f32Write(a.textWhisperMs);
    w.f32Write(a.disperseOrderRemainingMs);
    if (a.disperseOrderPos) {
      w.u8Write(1);
      w.f32Write(a.disperseOrderPos.x);
      w.f32Write(a.disperseOrderPos.y);
    } else {
      w.u8Write(0);
    }
    w.nullableStrWrite(a.disperseOrderGuardUid);

    // Bag + payloads
    w.u8Write(a.bag.length);
    for (let i = 0; i < a.bag.length; i++) {
      w.u8Write(indexOrThrow(ITEM_LIST, a.bag[i]));
      const pay = a.bagPayloads[i] ?? null;
      w.u8Write(pay ? indexOrThrow(PAYLOAD_LIST, pay) + 1 : 0);
    }
    w.u8Write(a.confiscatedBag.length);
    for (let i = 0; i < a.confiscatedBag.length; i++) {
      w.u8Write(indexOrThrow(ITEM_LIST, a.confiscatedBag[i]));
      const pay = a.confiscatedPayloads[i] ?? null;
      w.u8Write(pay ? indexOrThrow(PAYLOAD_LIST, pay) + 1 : 0);
    }
    w.u8Write(a.storyItems.length);
    for (const si of a.storyItems) {
      w.u8Write(indexOrThrow(STORY_ITEM_LIST, si));
    }

    // Crawl
    if (a.crawl) {
      w.u8Write(1);
      w.f32Write(a.crawl.fromX);
      w.f32Write(a.crawl.fromY);
      w.f32Write(a.crawl.origX);
      w.f32Write(a.crawl.origY);
      w.f32Write(a.crawl.toX);
      w.f32Write(a.crawl.toY);
      w.f32Write(a.crawl.elapsedMs);
    } else {
      w.u8Write(0);
    }

    // Escort
    if (a.escort) {
      w.u8Write(1);
      w.f32Write(a.escort.toX);
      w.f32Write(a.escort.toY);
      w.f32Write(a.escort.remainingMs);
    } else {
      w.u8Write(0);
    }

    // Bubble
    if (a.bubble) {
      w.u8Write(1);
      w.strWrite(a.bubble.text);
      w.f32Write(a.bubble.remainingMs);
    } else {
      w.u8Write(0);
    }

    // Busy
    if (a.busyActionId) {
      w.u8Write(1);
      w.strWrite(a.busyActionId);
      w.f32Write(a.busyProgressMs);
      w.f32Write(a.busyTargetMs);
      w.nullableStrWrite(a.busyMeta ? JSON.stringify(a.busyMeta) : null);
    } else {
      w.u8Write(0);
    }
  }

  // Enemies
  w.u16Write(snap.enemies.length);
  for (const e of snap.enemies) {
    w.strWrite(e.uid);
    w.u8Write(indexOrThrow(ENEMY_ID_LIST, e.kind));
    w.u8Write(e.suspectId ? indexOrThrow(SUSPECT_LIST, e.suspectId) + 1 : 0);
    w.u8Write(indexOrThrow(AREA_LIST, e.area));
    w.f32Write(e.x);
    w.f32Write(e.y);
    w.f32Write(e.angleDeg);
    w.strWrite(e.patrolId);
    w.u16Write(e.waypointIndex);
    w.u8Write(indexOrThrow(ALERT_LIST, e.alertState));
    w.f32Write(e.stateTimerMs);
    w.u8Write((e.returning ? 1 : 0) | (e.listening ? 2 : 0));
    w.u8Write(e.watchActor ? indexOrThrow(ACTOR_ORDER, e.watchActor) + 1 : 0);
    w.u8Write(e.chaseTargetActorId ? indexOrThrow(ACTOR_ORDER, e.chaseTargetActorId) + 1 : 0);
    w.f32Write(e.chaseRemainingMs);
    if (e.investigateTarget) {
      w.u8Write(1);
      w.f32Write(e.investigateTarget.x);
      w.f32Write(e.investigateTarget.y);
    } else {
      w.u8Write(0);
    }
    if (e.bubble) {
      w.u8Write(1);
      w.strWrite(e.bubble.text);
      w.f32Write(e.bubble.remainingMs);
    } else {
      w.u8Write(0);
    }
  }

  // Tile overrides
  const tileEntries = Object.entries(snap.tileOverrides);
  w.u16Write(tileEntries.length);
  for (const [k, v] of tileEntries) {
    w.strWrite(k);
    w.strWrite(v);
  }

  // Crate positions
  const crateEntries = Object.entries(snap.cratePositions);
  w.u16Write(crateEntries.length);
  for (const [k, v] of crateEntries) {
    w.strWrite(k);
    w.f32Write(v.x);
    w.f32Write(v.y);
  }

  // Herb pots
  w.u16Write(snap.herbPotsActive.length);
  for (const hp of snap.herbPotsActive) {
    w.f32Write(hp.x);
    w.f32Write(hp.y);
    w.f32Write(hp.remainingMs);
  }

  // Pings
  w.u32Write(snap.nextPingId);
  w.u16Write(snap.pings.length);
  for (const p of snap.pings) {
    w.u32Write(p.id);
    w.u8Write(indexOrThrow(PING_KIND_LIST, p.kind));
    w.u8Write(p.senderActorId ? indexOrThrow(ACTOR_ORDER, p.senderActorId) + 1 : 0);
    w.strWrite(p.senderPlayerId);
    w.f32Write(p.x);
    w.f32Write(p.y);
    w.f32Write(p.remainingMs);
  }

  // Stashes
  w.u8Write(snap.stashes.buong_nam.length);
  for (const it of snap.stashes.buong_nam) w.u8Write(indexOrThrow(ITEM_LIST, it));
  w.u8Write(snap.stashes.buong_nu.length);
  for (const it of snap.stashes.buong_nu) w.u8Write(indexOrThrow(ITEM_LIST, it));

  // Phần dữ liệu phụ (cờ/câu đố/sự kiện) đóng gói gọn cuối gói DataView
  const tail = {
    h3State: snap.h3State,
    h3Confessor: snap.h3Confessor,
    activePairTalk: snap.activePairTalk,
    knockState: snap.knockState,
    visitRoom: snap.visitRoom,
    pendingReinforcements: snap.pendingReinforcements,
    dailyPickups: snap.dailyPickups,
    dailyCrafted: snap.dailyCrafted,
    pickedUpOnce: snap.pickedUpOnce,
    unlockedScheduleTiles: snap.unlockedScheduleTiles,
    talkedPairsToday: snap.talkedPairsToday,
    talkedActorsToday: snap.talkedActorsToday,
    dayChuProgress: snap.dayChuProgress,
    taughtKnockActors: snap.taughtKnockActors,
    wordsLearned: snap.wordsLearned,
    cluesRead: snap.cluesRead,
    puzzlesSolved: snap.puzzlesSolved,
    puzzleProgressMs: snap.puzzleProgressMs,
    flags: snap.flags,
    m2Public: snap.m2Public,
    logs: snap.logs,
  };
  w.strWrite(JSON.stringify(tail));

  return w.finish();
}

function readBinarySnapshot(buf: ArrayBuffer | ArrayBufferView): PublicSnapshot {
  const r = new BinaryReader(buf);
  for (const m of MAGIC) {
    if (r.u8Read() !== m) throw new Error('Gói snapshot nhị phân không đúng chữ ký VNGT.');
  }
  const ver = r.u8Read();
  if (ver !== BINARY_VERSION) {
    throw new Error(`Phiên bản snapshot nhị phân không hỗ trợ: ${ver}`);
  }

  const schemaVersion = r.u16Read();
  const tick = r.u32Read();
  const levelId = r.strRead();
  const headerFlags = r.u8Read();
  const isM1 = (headerFlags & 1) !== 0;
  const mode: 'solo' | 'online' = (headerFlags & 2) !== 0 ? 'online' : 'solo';
  const earsOn = (headerFlags & 4) !== 0;
  const h3Active = (headerFlags & 8) !== 0;
  const haiLoTriggered = (headerFlags & 16) !== 0;
  const night30ConfessorReleased = (headerFlags & 32) !== 0;
  const night30Finished = (headerFlags & 64) !== 0;

  const day = r.u8Read() as 27 | 28 | 29 | 30;
  const phase = PHASE_LIST[r.u8Read()] ?? 'rollcall_morning';
  const phaseElapsedMs = r.f32Read();
  const clockMinutes = r.f32Read();
  const mainActor = ACTOR_ORDER[r.u8Read()] ?? 'ut_ren';
  const canhGiac = r.u8Read() as 0 | 1 | 2;
  const rustleRaw = r.i32Read();
  const clueByte = r.u8Read();
  const lastSeq = r.u32Read();
  const haiLoBannerRemainingMs = r.f32Read();

  const night30BarsCut = r.u8Read();
  const night30BarsLifted = r.u8Read();
  const night30UncoveredFileMs = r.f32Read();
  const night30UncoveredCooldownMs = r.f32Read();
  const night30AlertBannerMs = r.f32Read();
  const night30Outcome = OUTCOME_LIST[r.u8Read()] ?? 'none';
  const night30FileUncoveredFlashMs = r.f32Read();
  const escLen = r.u8Read();
  const night30EscapedActors: ActorId[] = [];
  for (let i = 0; i < escLen; i++) {
    night30EscapedActors.push(ACTOR_ORDER[r.u8Read()]);
  }

  const playableLen = r.u8Read();
  const playableActors: ActorId[] = [];
  for (let i = 0; i < playableLen; i++) {
    playableActors.push(ACTOR_ORDER[r.u8Read()]);
  }
  const originalOwner = {} as Record<ActorId, PlayerId | null>;
  for (const aid of ACTOR_ORDER) {
    originalOwner[aid] = r.nullableStrRead();
  }

  const playersCount = r.u8Read();
  const players: Record<PlayerId, PublicPlayerSlot> = {};
  for (let i = 0; i < playersCount; i++) {
    const id = r.strRead();
    const name = r.strRead();
    const actorIdx = r.u8Read();
    const pFlags = r.u8Read();
    const pLastSeq = r.u32Read();
    players[id] = {
      id,
      name,
      actorId: actorIdx > 0 ? ACTOR_ORDER[actorIdx - 1] : null,
      ready: (pFlags & 1) !== 0,
      mutedUntilPhaseEnd: (pFlags & 2) !== 0,
      voiceLevel: ((pFlags >> 2) & 0x03) as VoiceLevel,
      lastSeq: pLastSeq,
    };
  }

  const actors = {} as Record<ActorId, PublicActorState>;
  for (const aid of ACTOR_ORDER) {
    const x = r.f32Read();
    const y = r.f32Read();
    const dir = DIR_LIST[r.u8Read()] ?? 'down';
    const af = r.u8Read();
    const runStaminaMs = r.f32Read();
    const runCooldownMs = r.f32Read();
    const levelsByte = r.u8Read();
    const suspicion = r.f32Read();
    const ganBo = r.f32Read();
    const cellarPhasesLeft = r.u8Read();
    const aiMode = AI_MODE_LIST[r.u8Read()] ?? 'schedule';
    const followIdx = r.u8Read();
    const followSeq = r.u32Read();
    const skillCooldownMs = r.f32Read();
    const textWhisperMs = r.f32Read();
    const disperseOrderRemainingMs = r.f32Read();
    const hasDispersePos = r.u8Read() !== 0;
    const disperseOrderPos = hasDispersePos ? { x: r.f32Read(), y: r.f32Read() } : null;
    const disperseOrderGuardUid = r.nullableStrRead();

    const bagLen = r.u8Read();
    const bag: ItemId[] = [];
    const bagPayloads: PayloadItem[] = [];
    for (let i = 0; i < bagLen; i++) {
      bag.push(ITEM_LIST[r.u8Read()]);
      const pIdx = r.u8Read();
      bagPayloads.push(pIdx > 0 ? PAYLOAD_LIST[pIdx - 1] : null);
    }

    const confLen = r.u8Read();
    const confiscatedBag: ItemId[] = [];
    const confiscatedPayloads: PayloadItem[] = [];
    for (let i = 0; i < confLen; i++) {
      confiscatedBag.push(ITEM_LIST[r.u8Read()]);
      const pIdx = r.u8Read();
      confiscatedPayloads.push(pIdx > 0 ? PAYLOAD_LIST[pIdx - 1] : null);
    }

    const storyLen = r.u8Read();
    const storyItems: StoryItemId[] = [];
    for (let i = 0; i < storyLen; i++) {
      storyItems.push(STORY_ITEM_LIST[r.u8Read()]);
    }

    const crawl: CrawlState | null =
      r.u8Read() !== 0
        ? {
            fromX: r.f32Read(),
            fromY: r.f32Read(),
            origX: r.f32Read(),
            origY: r.f32Read(),
            toX: r.f32Read(),
            toY: r.f32Read(),
            elapsedMs: r.f32Read(),
          }
        : null;

    const escort: EscortState | null =
      r.u8Read() !== 0
        ? {
            toX: r.f32Read(),
            toY: r.f32Read(),
            remainingMs: r.f32Read(),
          }
        : null;

    const bubble = r.u8Read() !== 0 ? { text: r.strRead(), remainingMs: r.f32Read() } : null;

    let busyActionId: string | null = null;
    let busyProgressMs = 0;
    let busyTargetMs = 0;
    let busyMeta: BusyMeta | null = null;
    if (r.u8Read() !== 0) {
      busyActionId = r.strRead();
      busyProgressMs = r.f32Read();
      busyTargetMs = r.f32Read();
      const metaJson = r.nullableStrRead();
      busyMeta = metaJson ? (JSON.parse(metaJson) as BusyMeta) : null;
    }

    actors[aid] = {
      id: aid,
      x,
      y,
      dir,
      sneaking: (af & 1) !== 0,
      running: (af & 2) !== 0,
      runStaminaMs,
      runCooldownMs,
      noiseLevel: (levelsByte & 0x03) as NoiseActionLevel,
      crawl,
      forbiddenPenaltyGiven: (af & 4) !== 0,
      suspicion,
      ganBo,
      bag,
      bagPayloads,
      confiscatedBag,
      confiscatedPayloads,
      storyItems,
      inCellar: (af & 8) !== 0,
      cellarPhasesLeft,
      caughtNight30: (af & 16) !== 0,
      aiMode,
      followLeader: followIdx > 0 ? ACTOR_ORDER[followIdx - 1] : null,
      followSeq,
      bubble,
      skillCooldownMs,
      flaggedForSearchToday: (af & 32) !== 0,
      searchLampActive: (af & 64) !== 0,
      escort,
      busyActionId,
      busyProgressMs,
      busyTargetMs,
      busyMeta,
      maskReduction: ((levelsByte >> 2) & 0x03) as 0 | 1 | 2 | 3,
      safeRaw: ((levelsByte >> 4) & 0x03) as VoiceLevel,
      safeCeiling: ((levelsByte >> 6) & 0x03) as VoiceLevel,
      textWhisperMs,
      disperseOrderRemainingMs,
      disperseOrderPos,
      disperseOrderGuardUid,
    };
  }

  const enemiesLen = r.u16Read();
  const enemies: PublicEnemyState[] = [];
  for (let i = 0; i < enemiesLen; i++) {
    const uid = r.strRead();
    const kind = ENEMY_ID_LIST[r.u8Read()] ?? 'guard_patrol';
    const suspIdx = r.u8Read();
    const suspectId = suspIdx > 0 ? SUSPECT_LIST[suspIdx - 1] : undefined;
    const area = AREA_LIST[r.u8Read()] ?? 'K1';
    const x = r.f32Read();
    const y = r.f32Read();
    const angleDeg = r.f32Read();
    const patrolId = r.strRead();
    const waypointIndex = r.u16Read();
    const alertState = ALERT_LIST[r.u8Read()] ?? 'idle';
    const stateTimerMs = r.f32Read();
    const motionFlags = r.u8Read();
    const watchIdx = r.u8Read();
    const chaseIdx = r.u8Read();
    const chaseRemainingMs = r.f32Read();
    const investigateTarget = r.u8Read() !== 0 ? { x: r.f32Read(), y: r.f32Read() } : null;
    const bubble = r.u8Read() !== 0 ? { text: r.strRead(), remainingMs: r.f32Read() } : null;

    enemies.push({
      uid,
      kind,
      ...(suspectId ? { suspectId } : {}),
      area,
      x,
      y,
      angleDeg,
      patrolId,
      waypointIndex,
      alertState,
      stateTimerMs,
      investigateTarget,
      watchActor: watchIdx > 0 ? ACTOR_ORDER[watchIdx - 1] : null,
      bubble,
      returning: (motionFlags & 1) !== 0,
      chaseTargetActorId: chaseIdx > 0 ? ACTOR_ORDER[chaseIdx - 1] : null,
      chaseRemainingMs,
      listening: (motionFlags & 2) !== 0,
    });
  }

  const tileLen = r.u16Read();
  const tileOverrides: Record<string, string> = {};
  for (let i = 0; i < tileLen; i++) {
    tileOverrides[r.strRead()] = r.strRead();
  }

  const crateLen = r.u16Read();
  const cratePositions: Record<string, Vec2> = {};
  for (let i = 0; i < crateLen; i++) {
    cratePositions[r.strRead()] = { x: r.f32Read(), y: r.f32Read() };
  }

  const herbLen = r.u16Read();
  const herbPotsActive: Array<{ x: number; y: number; remainingMs: number }> = [];
  for (let i = 0; i < herbLen; i++) {
    herbPotsActive.push({ x: r.f32Read(), y: r.f32Read(), remainingMs: r.f32Read() });
  }

  const nextPingId = r.u32Read();
  const pingsLen = r.u16Read();
  const pings: PingMarker[] = [];
  for (let i = 0; i < pingsLen; i++) {
    const id = r.u32Read();
    const kind = PING_KIND_LIST[r.u8Read()] ?? 'attention';
    const senderActorIdx = r.u8Read();
    const senderPlayerId = r.strRead();
    const x = r.f32Read();
    const y = r.f32Read();
    const remainingMs = r.f32Read();
    pings.push({
      id,
      kind,
      senderActorId: senderActorIdx > 0 ? ACTOR_ORDER[senderActorIdx - 1] : null,
      senderPlayerId,
      x,
      y,
      remainingMs,
    });
  }

  const namLen = r.u8Read();
  const buong_nam: ItemId[] = [];
  for (let i = 0; i < namLen; i++) buong_nam.push(ITEM_LIST[r.u8Read()]);
  const nuLen = r.u8Read();
  const buong_nu: ItemId[] = [];
  for (let i = 0; i < nuLen; i++) buong_nu.push(ITEM_LIST[r.u8Read()]);

  const tail = JSON.parse(r.strRead()) as {
    h3State: H3State;
    h3Confessor: ActorId | null;
    activePairTalk: ActivePairTalk | null;
    knockState: KnockState;
    visitRoom: GameState['visitRoom'];
    pendingReinforcements: GameState['pendingReinforcements'];
    dailyPickups: Record<string, boolean>;
    dailyCrafted: GameState['dailyCrafted'];
    pickedUpOnce: Record<string, boolean>;
    unlockedScheduleTiles: Record<string, boolean>;
    talkedPairsToday: string[];
    talkedActorsToday: ActorId[];
    dayChuProgress: number;
    taughtKnockActors: ActorId[];
    wordsLearned: string[];
    cluesRead: string[];
    puzzlesSolved: Record<string, boolean>;
    puzzleProgressMs: Record<string, number>;
    flags: GameFlags;
    m2Public?: PublicSnapshot['m2Public'];
    logs: SimLogEntry[];
  };

  return {
    schemaVersion,
    tick,
    levelId,
    isM1,
    mode,
    earsOn,
    day,
    phase,
    phaseElapsedMs,
    clockMinutes,
    mainActor,
    playableActors,
    originalOwner,
    canhGiac,
    rustleTick: rustleRaw >= 0 ? rustleRaw : null,
    groupHasClue: (clueByte & 1) !== 0,
    revealedInformer: clueByte >> 1 > 0 ? SUSPECT_LIST[(clueByte >> 1) - 1] : null,
    lastSeq,
    players,
    actors,
    enemies,
    tileOverrides,
    stashes: { buong_nam, buong_nu },
    cratePositions,
    herbPotsActive,
    pings,
    nextPingId,
    h3Active,
    h3State: tail.h3State,
    h3Confessor: tail.h3Confessor,
    haiLoPublic: { triggered: haiLoTriggered, bannerRemainingMs: haiLoBannerRemainingMs },
    activePairTalk: tail.activePairTalk,
    knockState: tail.knockState,
    visitRoom: tail.visitRoom,
    pendingReinforcements: tail.pendingReinforcements,
    dailyPickups: tail.dailyPickups,
    dailyCrafted: tail.dailyCrafted,
    pickedUpOnce: tail.pickedUpOnce,
    unlockedScheduleTiles: tail.unlockedScheduleTiles,
    talkedPairsToday: tail.talkedPairsToday,
    talkedActorsToday: tail.talkedActorsToday,
    dayChuProgress: tail.dayChuProgress,
    taughtKnockActors: tail.taughtKnockActors,
    wordsLearned: tail.wordsLearned,
    cluesRead: tail.cluesRead,
    puzzlesSolved: tail.puzzlesSolved,
    puzzleProgressMs: tail.puzzleProgressMs,
    flags: tail.flags,
    night30BarsCut,
    night30BarsLifted,
    night30UncoveredFileMs,
    night30UncoveredCooldownMs,
    night30AlertBannerMs,
    night30ConfessorReleased,
    night30EscapedActors,
    night30Outcome,
    night30FileUncoveredFlashMs,
    night30Finished,
    m2Public: tail.m2Public,
    logs: tail.logs,
  };
}

/**
 * Mã hóa `PublicSnapshot` gửi qua DataChannel `state`.
 * Nếu JSON <= 1024 B trả chuỗi JSON; nếu > 1024 B (hoặc `forceBinary`) tự chuyển `DataView` nhị phân.
 */
export function encodeSnapshot(
  snapshot: PublicSnapshot,
  opts?: { forceBinary?: boolean }
): string | ArrayBuffer {
  // JSON luôn dài hơn bản nhị phân của cùng snapshot (thêm tên trường), nên bản nhị phân đã quá ngưỡng thì khỏi phải tạo JSON
  // chỉ để đo — snapshot thật luôn rơi vào nhánh này (15 lần/s mỗi khách).
  const binary = writeBinarySnapshot(snapshot);
  if (opts?.forceBinary || binary.byteLength > NET_CONFIG.BINARY_THRESHOLD_BYTES) return binary;
  const json = JSON.stringify(snapshot);
  return textEncoder.encode(json).byteLength <= NET_CONFIG.BINARY_THRESHOLD_BYTES ? json : binary;
}

/** Giải mã gói từ DataChannel `state` (JSON hoặc `DataView` nhị phân). */
export function decodeSnapshot(data: string | ArrayBuffer | ArrayBufferView): PublicSnapshot {
  if (typeof data === 'string') {
    return JSON.parse(data) as PublicSnapshot;
  }
  return readBinarySnapshot(data);
}

/**
 * Áp `PublicSnapshot` (và `PrivatePlayerInfo` nếu có) vào `GameState` cục bộ trên máy khách
 * để WorldScene / UiScene đọc hiển thị như bình thường.
 */
export function applySnapshotToLocalState(
  localState: GameState,
  snap: PublicSnapshot,
  privateInfo?: PrivatePlayerInfo | null
): void {
  localState.schemaVersion = snap.schemaVersion;
  localState.tick = snap.tick;
  localState.levelId = snap.levelId;
  localState.isM1 = snap.isM1;
  localState.mode = snap.mode;
  localState.earsOn = snap.earsOn;
  localState.day = snap.day;
  localState.phase = snap.phase;
  localState.phaseElapsedMs = snap.phaseElapsedMs;
  localState.clockMinutes = snap.clockMinutes;
  localState.mainActor = snap.mainActor;
  localState.playableActors = [...snap.playableActors];
  localState.originalOwner = { ...snap.originalOwner };
  localState.canhGiac = snap.canhGiac;
  // T-045: máy khách không biết thanh ẩn, báo cáo đang đếm, hay kẻ chỉ điểm (tới khi hắn lộ). `chiDiemId` cục bộ trước lúc đó
  // chỉ là giá trị giữ chỗ — giao diện phải đọc `getInformerView`, không đọc nó.
  localState.eavesdropMeter = 0;
  localState.suspectReport = null;
  if (snap.revealedInformer) localState.chiDiemId = snap.revealedInformer;
  localState.guestView = {
    informer: privateInfo?.informer ?? {},
    groupHasClue: snap.groupHasClue,
    rustleTick: snap.rustleTick,
  };
  localState.tileOverrides = { ...snap.tileOverrides };
  localState.stashes = {
    buong_nam: [...snap.stashes.buong_nam],
    buong_nu: [...snap.stashes.buong_nu],
  };
  localState.stashPayloads = {
    buong_nam: snap.stashes.buong_nam.map(() => null),
    buong_nu: snap.stashes.buong_nu.map(() => null),
  };
  localState.cratePositions = { ...snap.cratePositions };
  localState.herbPotsActive = snap.herbPotsActive.map((p) => ({ ...p }));
  localState.pings = snap.pings.map((p) => ({ ...p }));
  localState.nextPingId = snap.nextPingId;
  localState.h3Active = snap.h3Active;
  localState.h3State = snap.h3State;
  localState.h3Confessor = snap.h3Confessor;
  localState.activePairTalk = snap.activePairTalk;
  localState.knockState = snap.knockState;
  localState.visitRoom = snap.visitRoom;
  localState.pendingReinforcements = snap.pendingReinforcements;
  localState.dailyPickups = snap.dailyPickups;
  localState.dailyCrafted = snap.dailyCrafted;
  localState.pickedUpOnce = snap.pickedUpOnce;
  localState.unlockedScheduleTiles = snap.unlockedScheduleTiles;
  localState.talkedPairsToday = snap.talkedPairsToday;
  localState.talkedActorsToday = snap.talkedActorsToday;
  localState.dayChuProgress = snap.dayChuProgress;
  localState.taughtKnockActors = snap.taughtKnockActors;
  localState.wordsLearned = snap.wordsLearned;
  localState.cluesRead = [...snap.cluesRead];
  localState.puzzlesSolved = snap.puzzlesSolved;
  localState.puzzleProgressMs = snap.puzzleProgressMs;
  localState.flags = { ...snap.flags };
  localState.night30BarsCut = snap.night30BarsCut;
  localState.night30BarsLifted = snap.night30BarsLifted;
  localState.night30UncoveredFileMs = snap.night30UncoveredFileMs;
  localState.night30UncoveredCooldownMs = snap.night30UncoveredCooldownMs;
  localState.night30AlertBannerMs = snap.night30AlertBannerMs;
  localState.night30ConfessorReleased = snap.night30ConfessorReleased;
  localState.night30EscapedActors = [...snap.night30EscapedActors];
  localState.night30Outcome = snap.night30Outcome;
  localState.night30FileUncoveredFlashMs = snap.night30FileUncoveredFlashMs;
  localState.night30Finished = snap.night30Finished;
  if (snap.m2Public) {
    localState.endingId = snap.m2Public.endingId;
    localState.night30Phase = snap.m2Public.night30Phase;
    localState.night30NuBarsUnlocked = snap.m2Public.night30NuBarsUnlocked;
    localState.night30WorkshopUnlocked = snap.m2Public.night30WorkshopUnlocked;
    localState.night30GrappleAttached = snap.m2Public.night30GrappleAttached;
    localState.night30SideGateOpenMs = snap.m2Public.night30SideGateOpenMs;
    localState.night30AlarmCountdownMs = snap.m2Public.night30AlarmCountdownMs;
    localState.h1State = snap.m2Public.h1State;
    localState.h5State = snap.m2Public.h5State;
    localState.confrontation = snap.m2Public.confrontation;
    localState.signFishSeen = snap.m2Public.signFishSeen;
    localState.signWallSeen = snap.m2Public.signWallSeen;
    localState.w1Solved = snap.m2Public.w1Solved;
    localState.w2Solved = snap.m2Public.w2Solved;
    localState.w4Solved = snap.m2Public.w4Solved;
    localState.w4UnlockedAtNight29 = snap.m2Public.w4UnlockedAtNight29;
    localState.w4CheckedSpots = snap.m2Public.w4CheckedSpots;
    localState.searchlights = snap.m2Public.searchlights;
    localState.puzzlesDone = snap.m2Public.puzzlesDone;
  }
  localState.logs = snap.logs;

  // Cập nhật players (giữ cấu trúc PlayerSlot)
  const nextPlayers: GameState['players'] = {};
  for (const [pid, ps] of Object.entries(snap.players)) {
    const prev = localState.players[pid];
    nextPlayers[pid] = {
      id: ps.id,
      name: ps.name,
      actorId: ps.actorId,
      input: prev?.input ?? { moveX: 0, moveY: 0, sneak: false, run: false, interact: false },
      prevInteract: prev?.prevInteract ?? false,
      ready: ps.ready,
      voiceLevel: ps.voiceLevel,
      mutedUntilPhaseEnd: ps.mutedUntilPhaseEnd,
      muteTailMs: prev?.muteTailMs ?? 0,
      muteTailLevel: prev?.muteTailLevel ?? 0,
      textWhisperCooldownMs: prev?.textWhisperCooldownMs ?? 0,
      pingCooldownMs: prev?.pingCooldownMs ?? 0,
      lastSeq: ps.lastSeq,
      totalVoiceActiveTicks: prev?.totalVoiceActiveTicks ?? 0,
    };
  }
  localState.players = nextPlayers;

  // Cập nhật actors
  for (const aid of ACTOR_ORDER) {
    const pa = snap.actors[aid];
    const target = localState.actors[aid];
    if (!pa || !target) continue;
    Object.assign(target, pa);
  }

  // Cập nhật enemies
  const prevByUid = new Map(localState.enemies.map((e) => [e.uid, e]));
  localState.enemies = snap.enemies.map((snapEnemy) => {
    const { listening, ...pe } = snapEnemy;
    const listenMs = listening ? 1 : 0;
    const base = prevByUid.get(pe.uid);
    if (base) {
      return {
        ...base,
        ...pe,
        listenMs,
      };
    }
    return {
      listenMs,
      uid: pe.uid,
      kind: pe.kind,
      ...(pe.suspectId ? { suspectId: pe.suspectId } : {}),
      area: pe.area,
      x: pe.x,
      y: pe.y,
      angleDeg: pe.angleDeg,
      patrolId: pe.patrolId,
      waypointIndex: pe.waypointIndex,
      alertState: pe.alertState,
      stateTimerMs: pe.stateTimerMs,
      investigateTarget: pe.investigateTarget,
      postOrigin: { x: pe.x, y: pe.y },
      guardPoint: { x: pe.x, y: pe.y },
      leaveOrigin: null,
      savedAngleDeg: pe.angleDeg,
      lookBaseDeg: pe.angleDeg,
      postAngleIndex: 0,
      postTurnTimerMs: 0,
      returnTrail: [],
      returning: pe.returning,
      stuckMs: 0,
      stuckCheckDist: PATROL.stuckDistUnset,
      sight: {
        ti_sao: { exposureMs: 0, seen: false, lostMs: 0 },
        hai_lo: { exposureMs: 0, seen: false, lostMs: 0 },
        thay_khai: { exposureMs: 0, seen: false, lostMs: 0 },
        ut_ren: { exposureMs: 0, seen: false, lostMs: 0 },
      },
      peripheralExposure: { ti_sao: 0, hai_lo: 0, thay_khai: 0, ut_ren: 0 },
      spokenVoiceAccumMs: 0,
      spokenVoiceWindowMs: 0,
      firstV3UsedThisPhase: false,
      v3BurstOpen: false,
      voiceInvestigateCooldownMs: 0,
      watchActor: pe.watchActor,
      bubble: pe.bubble,
      voiceTurnCooldownMs: 0,
      investigateReason: null,
      investigateSpeakerActorId: null,
      investigateSpeakerPlayerId: null,
      investigateInMask: false,
      chaseTargetActorId: pe.chaseTargetActorId,
      chaseRemainingMs: pe.chaseRemainingMs,
    };
  });

  // Cập nhật thông tin công khai mặc định của Hai Lò
  localState.haiLoPrivate = {
    triggered: snap.haiLoPublic.triggered,
    modalOpen: false,
    ownerPlayerId: null,
    bannerRemainingMs: snap.haiLoPublic.bannerRemainingMs,
    choice: 'none',
  };
  localState.privateDialogHaiLo = 'none';
  localState.utRecognizedSuspect = false;

  // Áp thông tin riêng CHỈ khi nhận được cho đúng chủ sở hữu
  if (privateInfo) {
    if (privateInfo.haiLoPrivate) {
      localState.haiLoPrivate = { ...privateInfo.haiLoPrivate };
    }
    if (privateInfo.privateDialogHaiLo !== undefined) {
      localState.privateDialogHaiLo = privateInfo.privateDialogHaiLo;
    }
    if (privateInfo.bepKhai !== undefined) {
      localState.flags.bep_khai = privateInfo.bepKhai;
    }
    if (privateInfo.utRecognizedSuspect !== undefined) {
      localState.utRecognizedSuspect = privateInfo.utRecognizedSuspect;
    }
    // M1 (kẻ cố định): sổ manh mối cũ đọc mục `ut_walk_*`. Bản full: `privateInfo.informer.utText`.
    const utKey = `ut_walk_${M1_START.fixedSuspect}`;
    if (snap.isM1 && privateInfo.utWalkClueUnlocked && !localState.cluesRead.includes(utKey)) {
      localState.cluesRead.push(utKey);
    }
  }

  // Trường riêng đã đăng ký: máy này không (còn) được nhận → `undefined`, để nơi đăng ký xóa phần đang vẽ.
  for (const def of privateFields.values()) def.apply?.(localState, privateInfo?.fields?.[def.key]);
}
