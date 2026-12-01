/**
 * Kiểu dữ liệu lõi mô phỏng. Quy tắc (docs/TECH.md §3):
 * - GameState là dữ liệu thuần: chỉ number/string/boolean/array/object thường.
 *   Không Map/Set/class/hàm/tham chiếu Phaser → JSON.stringify/parse được (lưu game, chuyển chủ phòng, snapshot).
 * - Mọi thay đổi trạng thái đi qua Command → stepSimulation(). Scene chỉ đọc state để vẽ.
 */

export type ActorId = 'ti_sao' | 'hai_lo' | 'thay_khai' | 'ut_ren';

/** Mã người chơi (online: UUID trong localStorage; chơi đơn: 'local'). */
export type PlayerId = string;

export type SuspectId = 'tu_keo' | 'do_luong' | 'nam_cuoi';

export type EnemyId =
  | 'guard_patrol'
  | 'guard_post'
  | 'clerk'
  | 'searchlight'
  | 'cai_hua'
  | 'suspect'
  | 'bay_than'
  | 'scarecrow';

export type ZoneKind = 'valid' | 'suspicious' | 'forbidden';

export type AreaId = 'K1' | 'K2' | 'K3' | 'K4';

export type PhaseId =
  | 'rollcall_morning'
  | 'work_morning'
  | 'meal'
  | 'work_afternoon'
  | 'rollcall_afternoon'
  | 'bath'
  | 'evening'
  | 'night'
  | 'night30_m1';

export type ItemId =
  | 'wire'
  | 'whetstone'
  | 'file'
  | 'file_dull'
  | 'wax'
  | 'wax_mold'
  | 'scrap_iron'
  | 'workshop_key'
  | 'clothesline'
  | 'grapple'
  | 'paper'
  | 'potato_stamp'
  | 'fake_pass'
  | 'banh_tet'
  | 'herb_pot';

export type StoryItemId =
  | 'ledger_1'
  | 'ledger_2'
  | 'ledger_3'
  | 'letter_blank'
  | 'letter_written'
  | 'medicine';

export type NoiseActionLevel = 0 | 1 | 2 | 3; // N0..N3
export type VoiceLevel = 0 | 1 | 2 | 3; // V0..V3

export type AiMode = 'schedule' | 'follow' | 'wait';

export type Dir = 'down' | 'up' | 'left' | 'right';

export interface Vec2 {
  x: number;
  y: number;
}

/** Trạng thái phím đang giữ của một người chơi. Host giữ bản mới nhất, áp mỗi tick. */
export interface HeldInput {
  moveX: -1 | 0 | 1;
  moveY: -1 | 0 | 1;
  sneak: boolean;
  run: boolean;
  interact: boolean; // giữ E
}

export interface PlayerSlot {
  id: PlayerId;
  name: string;
  /** Nhân vật đang cầm (null = đang xem/không cầm ai). */
  actorId: ActorId | null;
  input: HeldInput;
  ready: boolean; // "Đợi đến sự kiện sau" (online)
  /** Bậc giọng 0–3 do máy người chơi đo (bậc A/B). Chơi đơn / bậc C luôn 0. */
  voiceLevel: VoiceLevel;
  /** seq lệnh cuối host đã xử lý (máy khách dùng để đối chiếu dự đoán). */
  lastSeq: number;
}

export interface ActorState {
  id: ActorId;
  /** Tâm hitbox chân (px thế giới). Sprite neo origin(0.5, 1) tại (x, y + FOOT_HALF_H). */
  x: number;
  y: number;
  dir: Dir;
  sneaking: boolean;
  running: boolean;
  runStaminaMs: number;
  runCooldownMs: number;
  suspicion: number; // 0..100
  ganBo: number; // 0..100
  bag: ItemId[];
  storyItems: StoryItemId[];
  inCellar: boolean;
  cellarPhasesLeft: number;
  caughtNight30: boolean;
  aiMode: AiMode;
  busyActionId: string | null;
  busyProgressMs: number;
  busyTargetMs: number;
  /** Suy ra mỗi tick (để HUD đọc, không cần tính lại ở scene). */
  maskReduction: 0 | 1 | 2 | 3;
  safeCeiling: 0 | 1 | 2;
}

export interface EnemyState {
  uid: string;
  kind: EnemyId;
  suspectId?: SuspectId;
  area: AreaId;
  x: number;
  y: number;
  angleDeg: number;
  patrolId: string;
  waypointIndex: number;
  alertState: 'idle' | 'pause' | 'suspicious' | 'investigate' | 'chase' | 'chatted' | 'guarding';
  stateTimerMs: number;
  investigateTarget: Vec2 | null;
  spokenVoiceAccumMs: number;
  spokenVoiceWindowMs: number;
  firstV3UsedThisPhase: boolean;
  /** Hồi "Đi xem do giọng" của RIÊNG lính này (ms còn lại; GDD 5.8.3, VOICE_PARAMS.react.voiceInvestigateCooldownMs). */
  voiceInvestigateCooldownMs: number;
  /** Luật tùy chọn rules.watchSpeaker: nhân vật lính đang đứng canh (nón bám theo). null = không. */
  watchActor: ActorId | null;
}

export interface GameFlags {
  thu_tin_gia: boolean;
  tin_bac_si: boolean;
  chi_diem_lo: boolean;
  giup_bay_than: boolean;
  bep_khai: boolean;
  bep_thu_nhan: boolean;
  nho_gui_tin: boolean;
  day_chu: boolean;
  lo_ke_hoach: boolean;
  cho_nhau: boolean;
  co_nguoi_bi_thuong: boolean;
  duong_ra: 'none' | 'mai' | 'cong_phu';
}

export interface SimLogEntry {
  tick: number;
  clockText: string;
  tag: string;
  message: string;
}

/* ------------------------------------------------------------------ */
/* Lệnh (Command) — đường duy nhất để thay đổi GameState.               */
/* Chơi đơn: scene → SimSession.enqueue(). Online: máy khách → kênh rel/  */
/* state → host → cùng hàng đợi. Thêm loại lệnh mới: thêm vào union dưới  */
/* và xử lý trong engine.applyCommand().                                */
/* ------------------------------------------------------------------ */

interface CommandBase {
  /** Số thứ tự tăng dần theo từng người chơi (host bỏ lệnh trùng/cũ). */
  seq: number;
  /** Tick mô phỏng mà lệnh được áp (host gán khi nhận). */
  tick: number;
  playerId: PlayerId;
}

export type Command =
  | (CommandBase & { type: 'input'; input: HeldInput })
  | (CommandBase & { type: 'switch_actor'; actorId: ActorId })
  | (CommandBase & { type: 'skill' })
  | (CommandBase & { type: 'skip_phase' })
  | (CommandBase & { type: 'voice_level'; level: VoiceLevel })
  | (CommandBase & { type: 'debug'; op: DebugOp });

/**
 * Thao tác gỡ rối (chỉ bản dev / VITE_DEBUG). Đi qua hàng đợi như lệnh thường
 * để bản ghi replay vẫn tái hiện đúng. Host online phải từ chối lệnh này từ máy khách.
 */
export type DebugOp =
  | { kind: 'teleport'; actorId: ActorId; tx: number; ty: number }
  | { kind: 'set_clock'; minutes: number }
  | { kind: 'jump_phase'; phase: PhaseId }
  | { kind: 'skip_phase' }
  /** Gán giá trị theo đường dẫn chấm, vd. "actors.ut_ren.suspicion" hoặc "flags.bep_khai". */
  | { kind: 'set'; path: string; value: unknown };

/** Lệnh trước khi được SimSession gán seq/tick. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type CommandDraft = DistributiveOmit<Command, 'seq' | 'tick'>;

export interface GameState {
  /** Tăng khi đổi cấu trúc GameState (để từ chối bản lưu/snapshot cũ). */
  schemaVersion: number;
  seed: number;
  /** Trạng thái RNG mulberry32 (sim/rng.ts). Không dùng Math.random trong sim. */
  rngState: number;
  mode: 'solo' | 'online';
  levelId: string;
  isM1: boolean;
  earsOn: boolean;
  tick: number;
  day: 27 | 28 | 29 | 30;
  phase: PhaseId;
  phaseElapsedMs: number;
  clockMinutes: number; // phút kể từ 00:00 (5:30 = 330)
  /** Nhân vật chính của chơi đơn (thẻ bí mật thuộc người chơi). */
  mainActor: ActorId;
  players: Record<PlayerId, PlayerSlot>;
  /** Người cầm ban đầu của mỗi nhân vật (thẻ bí mật, cảnh riêng — GDD 4.3, 5.9.3). */
  originalOwner: Record<ActorId, PlayerId | null>;
  canhGiac: 0 | 1 | 2;
  eavesdropMeter: number; // 0..100
  chiDiemId: SuspectId;
  actors: Record<ActorId, ActorState>;
  enemies: EnemyState[];
  /** Ô bản đồ bị đổi lúc chơi (cửa mở/khóa, song đã dũa…): khóa "tx,ty" → ký tự ô (data/tiles.ts). */
  tileOverrides: Record<string, string>;
  stashes: {
    buong_nam: ItemId[];
    buong_nu: ItemId[];
  };
  wordsLearned: string[];
  cluesRead: string[];
  puzzlesSolved: Record<string, boolean>;
  puzzleProgressMs: Record<string, number>;
  cratePositions: Record<string, Vec2>;
  herbPotsActive: Array<{ x: number; y: number; remainingMs: number }>;
  flags: GameFlags;
  privateDialogHaiLo: 'none' | 'khai' | 'im';
  h3Choice: 'none' | 'a' | 'c';
  night30BarsCut: number;
  night30BarsLifted: number;
  night30Finished: boolean;
  logs: SimLogEntry[];
}
