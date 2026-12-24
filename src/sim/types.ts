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
  | 'day30_montage'
  | 'night30'
  | 'night30_m1';

export type EndingId = 'none' | 'KT1' | 'KT2' | 'KT4' | 'KT5';

export type Night30Phase =
  | 'firecrackers_odd'
  | 'quiet_newyear'
  | 'h5_wait'
  | 'continuous'
  | 'sparse'
  | 'alarm';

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
  | 'medicine'
  | 'p5_note';

export type PayloadItem = ItemId | 'p5_note' | null;

export type NoiseActionLevel = 0 | 1 | 2 | 3; // N0..N3
export type VoiceLevel = 0 | 1 | 2 | 3; // V0..V3
export type PingKind = 'attention' | 'guard' | 'gather' | 'act_now';

export interface PingMarker {
  id: number;
  kind: PingKind;
  senderActorId: ActorId | null;
  senderPlayerId: PlayerId;
  x: number;
  y: number;
  remainingMs: number;
}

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

export interface CrawlState {
  fromX: number;
  fromY: number;
  origX: number;
  origY: number;
  toX: number;
  toY: number;
  elapsedMs: number;
}

export interface TrailPoint {
  x: number;
  y: number;
  cut?: boolean;
}

export interface EnemySight {
  exposureMs: number;
  seen: boolean;
  lostMs: number;
}

export interface EscortState {
  toX: number;
  toY: number;
  remainingMs: number;
}

export interface BusyMeta {
  action: string;
  interactId?: string;
  tx?: number;
  ty?: number;
  targetActorId?: ActorId;
  targetEnemyUid?: string;
  suspectId?: SuspectId;
  doc?: 'letter' | 'p5_note' | 'fake_pass';
  spotIndex?: number;
  product?: 'herb_pot' | 'banh_tet';
  stashId?: 'buong_nam' | 'buong_nu';
  stashOp?: 'put' | 'take';
  bagIndex?: number;
  stashIndex?: number;
  hideBagIndex?: number;
  hideStoryItemId?: StoryItemId;
  handoffBars?: boolean;
}

export interface SuspectReportState {
  suspectId: SuspectId;
  targetActorId: ActorId;
  remainingMs: number;
  reason: string;
}

export interface KnockTap {
  kind: '.' | '-' | '?';
  /** Tick NHẢ phím của tiếng này. */
  atTick: number;
  /**
   * T-032: nhân vật đã gõ tiếng này. Bộ đệm chờ chốt từ là RIÊNG từng nhân vật (lọc `taps` theo `by`).
   * Vắng chỉ ở bản lưu trước T-032 — coi là một người gõ "không rõ" (chốt theo đồng hồ, ghi cho người ở góc gõ).
   */
  by?: ActorId;
}

export interface KnockWordEntry {
  sender: ActorId | 'ong_ca';
  audioKey: 'wood' | 'bowl' | 'stone' | 'iron' | 'cellar';
  words: string[];
  rawPattern: string;
  tick: number;
  fromTx: number;
  fromTy: number;
  /** T-024: khoảng cách (ms) sau mỗi tiếng gõ — dùng cho nhịp bước manh mối 2. */
  tapGapsMs?: number[];
  /** T-024: nhãn hiển thị thay cho `words` (lượt gõ không phải từ, vd nhịp bước). */
  label?: string;
  /** T-030: từ cuối của một câu gõ tay (sau nó im ≥ sentenceBreakMs) — UI hiện dấu "/". */
  sentenceEnd?: boolean;
  /**
   * T-045 (D4, chỉ bản full): lượt gõ nói lên kẻ chỉ điểm là ai (nhịp bước, manh mối 2) — chỉ gửi tới máy của những
   * người NGHE ĐƯỢC lúc gõ. Vắng = mọi máy. Snapshot lọc theo trường này rồi bỏ nó đi (`net/snapshot.ts`).
   */
  privateTo?: PlayerId[];
}

export interface KnockState {
  /**
   * Tiếng gõ tay đang chờ chốt thành từ, của MỌI nhân vật (T-032: mỗi tiếng ghi `by`). Từ của mỗi người chốt
   * theo đồng hồ ngắt từ của chính người đó (im ≥ wordBreakMs tính từ `atTick` tiếng cuối của họ, hoặc đủ 3 tiếng),
   * nên hai người gõ xen kẽ ở hai góc không cắt, không trộn từ của nhau (GDD §5.5).
   */
  taps: KnockTap[];
  /** Tick NHẢ phím của tiếng gõ tay gần nhất của BẤT KỲ ai (mốc đo im lặng hết câu). */
  lastTapTick: number;
  /**
   * T-030/T-031: tick mỗi NHÂN VẬT bấm xuống (lệnh `knock_press`) mà chưa nhả — riêng từng nhân vật để hai
   * người gõ ở hai góc không xóa/treo phím của nhau. Nhân vật đang giữ → không ngắt từ của chính nó / không
   * hết câu. Tùy chọn (vắng mặt khi không ai giữ) để hash các ván cũ không đổi.
   */
  pressTicks?: Partial<Record<ActorId, number>>;
  /** T-030: đang trong một câu gõ tay (đã chốt ≥ 1 từ, chưa im ≥ sentenceBreakMs). Vắng mặt = không. */
  sentenceOpen?: boolean;
  recentWords: KnockWordEntry[];
  w3Stage: 'not_started' | 'part1_waiting_confirm' | 'part2_done';
  confirmBuffer: string[];
}

export interface ActivePairTalk {
  actors: [ActorId, ActorId];
  lines: Array<{ speaker: string; text: string }>;
  remainingMs: number;
  eavesdropped: boolean;
}

export interface HaiLoPrivateState {
  triggered: boolean;
  modalOpen: boolean;
  ownerPlayerId: PlayerId | null;
  bannerRemainingMs: number;
  choice: 'none' | 'khai' | 'im';
}

export interface H3State {
  triggered: boolean;
  active: boolean;
  phase: 'intro' | 'deliberate' | 'tiebreak' | 'reveal' | 'done';
  elapsedMs: number;
  phaseTimerMs: number;
  lineSlots: Record<ActorId, number>;
  swapUsed: Record<ActorId, boolean>;
  votes: Partial<Record<ActorId, 'a' | 'b' | 'c'>>;
  accusedSuspect: Partial<Record<ActorId, SuspectId>>;
  aiVotes: Partial<Record<ActorId, { choice: 'a' | 'b' | 'c'; persuaded: boolean; suspectId?: SuspectId }>>;
  tieBrokenByMatch: boolean;
  winningChoice: 'none' | 'a' | 'b' | 'c';
  winningSuspect?: SuspectId;
  /** T-045 #2 (c): chỉ có trên máy khách khi phiếu còn kín — ai đã chọn (không nói chọn gì). Sim không ghi. */
  votedActors?: ActorId[];
}

export interface SearchlightState {
  uid: string;
  x: number;
  y: number;
  angleDeg: number;
  sweepDir: 1 | -1;
  minAngleDeg: number;
  maxAngleDeg: number;
  alertCooldownMs: number;
  exposureByActor: Record<ActorId, number>;
}

export interface VoteCouncilState<TChoice extends string> {
  triggered: boolean;
  active: boolean;
  phase: 'gather' | 'deliberate' | 'tiebreak' | 'reveal' | 'done';
  gatherMs: number;
  elapsedMs: number;
  phaseTimerMs: number;
  votes: Partial<Record<ActorId, TChoice>>;
  aiVotes: Partial<Record<ActorId, { choice: TChoice; persuaded: boolean }>>;
  tieBrokenByMatch: boolean;
  winningChoice: TChoice | 'none';
  /** T-045 #2 (c): như `H3State.votedActors`. */
  votedActors?: ActorId[];
}

/* ---------------- T-045: kẻ chỉ điểm bản full ---------------- */

/**
 * Trạng thái riêng của hệ kẻ chỉ điểm (chỉ bản full). CHỈ nằm trên máy chủ phòng: không trường nào ở đây được đưa vào
 * snapshot công khai. Phần mỗi máy được biết đi qua `InformerView` trong gói riêng.
 */
export interface InformerState {
  /** Quãng hắn đang đi ngoài lộ trình tuần: `out` đi báo, `back` về lại lộ trình, `led` bị lính dẫn đi (D17). */
  walk?: { phase: 'out' | 'back' | 'led'; path: Vec2[]; planned: boolean; stuckMs: number };
  /** D3: những máy đã hiện dòng "[Tên] đi về phía văn phòng." (≥ 1 → nhóm có manh mối). */
  walkSeenBy?: PlayerId[];
  /** D4 (online): máy được đọc chữ của manh mối 1 (người đọc) / manh mối 2 (người nghe được tiếng gõ). */
  clueReaders?: { clue_1?: PlayerId[]; clue_2?: PlayerId[] };
  /** D4: máy đã hiện dòng "Cái dáng đi này…" (người cầm ban đầu Út). */
  utShownTo?: PlayerId;
  /** Hàng đợi dòng HUD của từng máy; phần tử đầu là dòng đang hiện. */
  notices?: Record<PlayerId, Array<{ text: string; remainingMs: number }>>;
  /** #8: tick của lần "xột xoạt" gần nhất (sự kiện âm thanh). */
  rustleTick?: number;
  /** #8: ngày thanh Nghe lỏm đầy (nơi ở `eavesdropSpotLabel`) — cho màn "Sự thật". */
  eavesdropDay?: number;
  /** D17: hoạt cảnh lính dẫn đi đã bắt đầu / Ông Cả đã báo chuyển trại. */
  ledAway?: boolean;
  transferred?: boolean;
  /** T-042 #7 (m): đang là đêm 28–29, 3 nghi phạm ngủ trong buồng (không có trên bản đồ). */
  suspectsLockedUp?: boolean;
}

/** T-045: phần về kẻ chỉ điểm mà MỘT máy được biết (D3, D4). Giao diện chỉ đọc cái này, không đọc `chiDiemId`. */
export interface InformerView {
  clue1Text?: string;
  clue2Text?: string;
  /** Khung lời W3 phần 2 theo thứ tự hiện (chỉ người nghe được, hoặc nhánh `chi_diem_lo`). */
  w3Frames?: string[];
  utText?: string;
  walkText?: string;
  /** Dòng HUD đang hiện. */
  notice?: string;
}

/** T-045: chỉ có trên bản sao trạng thái của MÁY KHÁCH (`applySnapshotToLocalState` ghi). Sim không bao giờ ghi hay đọc. */
export interface GuestView {
  informer: InformerView;
  /** Công khai (D4): nhóm có ≥ 1 manh mối. */
  groupHasClue: boolean;
  /** Tick của tiếng "xột xoạt" gần nhất; null = chưa có. */
  rustleTick: number | null;
}

/** T-038 #13: các cờ dừng đồng hồ truyện (W2 dạy gõ của Ông Cả, cảnh Dạy gõ Hai Lò — D22). */
export type StoryPauseKey = 'w2' | 'teach';

/** T-038 #6: rọi đèn buồng một đêm 28–29 (chỉ số lần rọi = chỉ số trong `NIGHT_PHASE_RULES.nightLampSweep.sweeps`). */
export interface NightLampState {
  /** Ngày của đêm (28 | 29). */
  day: number;
  /** Lần rọi đang chạy (-1 = không có). */
  active: number;
  /** Các lần rọi đã xong (đã xét giường trống). */
  finished: number[];
  /** Người bị bắt quả tang trong lần rọi đang chạy → không tính giường trống ở chính lần đó (D15, review 15.5 #6). */
  caughtThisSweep: ActorId[];
  /** Người đã bị tính giường trống trong đêm này (tối đa 1 lần mỗi người). */
  emptyBed: ActorId[];
}

export interface ConfrontationState {
  triggered: boolean;
  active: boolean;
  pausedByGuard: boolean;
  branch: 'none' | 'A' | 'B';
  choice: 'none' | 'confess' | 'deny';
}

export interface PlayerSlot {
  id: PlayerId;
  name: string;
  /** Nhân vật đang cầm (null = đang xem/không cầm ai). */
  actorId: ActorId | null;
  input: HeldInput;
  /** Giá trị interact của tick trước (để phát hiện sườn lên mở Chui). */
  prevInteract: boolean;
  ready: boolean; // "Đợi đến sự kiện sau" (online)
  /** Bậc giọng 0–3 do máy người chơi đo (bậc A/B). Chơi đơn / bậc C luôn 0. */
  voiceLevel: VoiceLevel;
  /** Đã tắt mic (M) khóa tới hết giai đoạn hiện tại. */
  mutedUntilPhaseEnd: boolean;
  /** Đuôi 1000 ms giữ bậc giọng trước khi im hẳn sau khi bấm Mute. */
  muteTailMs: number;
  muteTailLevel: VoiceLevel;
  /** Hồi gửi thì thầm chữ / ping. */
  textWhisperCooldownMs: number;
  pingCooldownMs: number;
  /** seq lệnh cuối host đã xử lý (máy khách dùng để đối chiếu dự đoán). */
  lastSeq: number;
  /** Số tick có giọng V1..V3 thực tế (hiện ở dòng thống kê Sự thật M3). */
  totalVoiceActiveTicks: number;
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
  /** Mức tiếng bước chân trong tick hiện tại (N0..N3). */
  noiseLevel: NoiseActionLevel;
  /** Đang Chui qua ô thoáng 'V' (null nếu không). */
  crawl: CrawlState | null;
  /** Đã phạt +40 cho lần ở liên tục hiện tại trong nơi cấm chưa. */
  forbiddenPenaltyGiven: boolean;
  suspicion: number; // 0..100
  ganBo: number; // 0..100
  bag: ItemId[];
  /** Mảng song song với `bag`: đồ hoặc `'p5_note'` giấu bên trong `banh_tet` (hoặc `null`). */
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
  trail: TrailPoint[];
  aiStuckMs: number;
  bubble: { text: string; remainingMs: number } | null;
  skillCooldownMs: number;
  flaggedForSearchToday: boolean;
  searchLampActive: boolean;
  escort: EscortState | null;
  busyActionId: string | null;
  busyProgressMs: number;
  busyTargetMs: number;
  busyMeta: BusyMeta | null;
  /** Suy ra mỗi tick (để HUD đọc, không cần tính lại ở scene). */
  maskReduction: 0 | 1 | 2 | 3;
  safeRaw: VoiceLevel;
  safeCeiling: VoiceLevel;
  voiceRollcallCooldownMs: number;
  textWhisperMs: number;
  disperseOrderRemainingMs: number;
  disperseOrderPos: Vec2 | null;
  disperseOrderGuardUid: string | null;
  /** T-039 (chỉ bản full, Khải): ms đã giữ Q (D10). Không có = không giữ. */
  qHoldMs?: number;
  /** T-039 (chỉ bản full, Khải): uid lính đang được Ăn nói. Không có = không nói. */
  talkingTo?: string;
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
  /** T-039: `chatted` = đang bị Khải Ăn nói, `downed` = bị Hai Lò Vật ngã — cả hai: không nhìn, không nghe, đứng yên. */
  alertState: 'idle' | 'pause' | 'suspicious' | 'investigate' | 'chase' | 'chatted' | 'guarding' | 'downed';
  /** T-039 #1: nhân vật đang Ăn nói với lính này (chỉ có khi `alertState === 'chatted'`; T-045 đọc để hủy báo cáo). */
  talkedBy?: ActorId;
  stateTimerMs: number;
  investigateTarget: Vec2 | null;
  /** Chỗ đứng gốc của lính canh (quay về đây sau Đi xem, kẹp rời <= 6 ô). */
  postOrigin: Vec2;
  /** Điểm canh của gác đứng (tâm vòng khóe mắt 2 ô, GDD 5.8.3 ý 5). */
  guardPoint: Vec2;
  leaveOrigin: Vec2 | null;
  savedAngleDeg: number;
  lookBaseDeg: number;
  postAngles?: number[];
  postDwellMs?: number;
  postAngleIndex: number;
  postTurnTimerMs: number;
  returnTrail: Vec2[];
  returning: boolean;
  stuckMs: number;
  stuckCheckDist: number;
  sight: Record<ActorId, EnemySight>;
  peripheralExposure: Record<ActorId, number>;
  spokenVoiceAccumMs: number;
  spokenVoiceWindowMs: number;
  firstV3UsedThisPhase: boolean;
  v3BurstOpen: boolean;
  /** Hồi "Đi xem do giọng" của RIÊNG lính này (ms còn lại; GDD 5.8.3, VOICE_PARAMS.react.voiceInvestigateCooldownMs). */
  voiceInvestigateCooldownMs: number;
  /** Luật tùy chọn rules.watchSpeaker: nhân vật lính đang đứng canh (nón bám theo). null = không. */
  watchActor: ActorId | null;
  /** Bong bóng trên đầu lính ("…", "?", "!", "Im!", "Tản ra!"). */
  bubble: { text: string; remainingMs: number } | null;
  /** Hồi quay mặt tại chỗ 8000 ms (C3). */
  voiceTurnCooldownMs: number;
  /** Lý do đang Đi xem hiện tại & thông tin người nói cho metrics T1–T5. */
  investigateReason: 'noise_n2' | 'whistle' | 'voice' | null;
  investigateSpeakerActorId: ActorId | null;
  investigateSpeakerPlayerId: PlayerId | null;
  investigateInMask: boolean;
  /** Đuổi theo giọng ở Đêm 30 (chaseSpeed 85 px/s trong trackMs 5000 ms). */
  chaseTargetActorId: ActorId | null;
  chaseRemainingMs: number;
  /** T-045 #8 (nghi phạm, bản full): ms còn lại của tư thế khựng lại, nghiêng tai. Vắng = không. */
  listenMs?: number;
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
  | (CommandBase & { type: 'ai_order' })
  | (CommandBase & { type: 'skill' })
  /** T-039 (D10): nhả phím Q. `cancel` = hủy cú giữ (mở chat, tạm dừng) — không tính là chạm. */
  | (CommandBase & { type: 'skill_release'; cancel?: boolean })
  | (CommandBase & { type: 'skip_phase' })
  | (CommandBase & { type: 'give_item'; targetActorId: ActorId; bagIndex?: number; storyItemId?: StoryItemId })
  | (CommandBase & { type: 'handoff_bars'; targetActorId: ActorId; bagIndex?: number; storyItemId?: StoryItemId })
  | (CommandBase & { type: 'stash_op'; stashId: 'buong_nam' | 'buong_nu'; op: 'put' | 'take'; bagIndex?: number; stashIndex?: number })
  | (CommandBase & { type: 'kitchen_cook'; product: 'herb_pot' | 'banh_tet'; hideBagIndex?: number; hideStoryItemId?: StoryItemId })
  | (CommandBase & { type: 'unwrap_banh_tet'; bagIndex: number })
  | (CommandBase & { type: 'place_herb_pot'; bagIndex?: number })
  | (CommandBase & { type: 'knock_tap'; durationMs?: number; quickWord?: string })
  | (CommandBase & { type: 'knock_flush' })
  /** T-030: bấm xuống nút gõ (bắt đầu giữ). `knock_tap` với `durationMs` là lúc nhả. */
  | (CommandBase & { type: 'knock_press' })
  /** T-031: hủy cú giữ đang dở (rời góc gõ, đóng bàn, mở chat, tạm dừng, đổi nhân vật) — không ghi tiếng gõ. */
  | (CommandBase & { type: 'knock_cancel' })
  | (CommandBase & { type: 'w3_start' })
  | (CommandBase & { type: 'pair_talk'; targetActorId: ActorId })
  | (CommandBase & { type: 'hai_lo_choice'; choice: 'khai' | 'im' })
  | (CommandBase & { type: 'h3_swap'; dir: -1 | 1 })
  | (CommandBase & { type: 'h3_vote'; choice: 'a' | 'b' | 'c'; suspectId?: SuspectId })
  | (CommandBase & { type: 'h1_vote'; choice: 'a' | 'b' | 'c' })
  | (CommandBase & { type: 'h5_vote'; choice: 'a' | 'b' })
  | (CommandBase & { type: 'khai_explain'; targetActorId: ActorId })
  | (CommandBase & { type: 'khai_write'; doc: 'letter' | 'p5_note' | 'fake_pass' })
  | (CommandBase & { type: 'plant_fake_rumor'; suspectId: SuspectId })
  | (CommandBase & { type: 'w1_guess_brick'; brickIndex: number })
  | (CommandBase & { type: 'w4_guess_spot'; spotIndex: number })
  | (CommandBase & { type: 'confront_start' })
  | (CommandBase & { type: 'confront_choice'; choice: 'confess' | 'deny' })
  | (CommandBase & { type: 'bay_than_action'; op: 'give_medicine' | 'give_p5_backup' | 'show_pass' })
  | (CommandBase & { type: 'request_clinic_visit' })
  | (CommandBase & { type: 'voice_level'; level: VoiceLevel })
  | (CommandBase & { type: 'whisper_text'; text: string })
  | (CommandBase & { type: 'send_ping'; kind: PingKind; x: number; y: number })
  | (CommandBase & { type: 'toggle_mute'; muted: boolean })
  | (CommandBase & { type: 'set_ears_on'; earsOn: boolean })
  | (CommandBase & { type: 'debug'; op: DebugOp });

/**
 * Thao tác gỡ rối (chỉ bản dev / VITE_DEBUG). Đi qua hàng đợi như lệnh thường
 * để bản ghi replay vẫn tái hiện đúng. Host online phải từ chối lệnh này từ máy khách.
 */
export type DebugOp =
  | { kind: 'teleport'; actorId: ActorId; tx: number; ty: number }
  | { kind: 'teleport_px'; actorId: ActorId; x: number; y: number }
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
  stashPayloads: {
    buong_nam: PayloadItem[];
    buong_nu: PayloadItem[];
  };
  visitRoom: Record<ActorId, { used: boolean; active: boolean; elapsedMs: number }>;
  pendingReinforcements: Array<{ tier: 'T1' | 'T2'; remainingMs: number }>;
  dailyPickups: Record<string, boolean>;
  dailyCrafted: { herb_pot: number; banh_tet: number };
  pickedUpOnce: Record<string, boolean>;
  unlockedScheduleTiles: Record<string, boolean>;
  h3Active: boolean;
  talkedPairsToday: string[];
  talkedActorsToday: ActorId[];
  dayChuProgress: number;
  taughtKnockActors: ActorId[];
  utRecognizedSuspect: boolean;
  eavesdropRaidDone: boolean;
  lastVoiceSpeakers: Array<{ actorId: ActorId; lastTick: number; level: VoiceLevel }>;
  pings: PingMarker[];
  nextPingId: number;
  suspectReport: SuspectReportState | null;
  knockState: KnockState;
  activePairTalk: ActivePairTalk | null;
  haiLoPrivate: HaiLoPrivateState;
  h3State: H3State;
  h3Confessor: ActorId | null;
  meetingLogs: string[];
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
  night30UncoveredFileMs: number;
  night30UncoveredCooldownMs: number;
  night30AlertBannerMs: number;
  night30ConfessorReleased: boolean;
  night30EscapedActors: ActorId[];
  night30Outcome: 'none' | 'success' | 'alarm' | 'timeout';
  night30FileUncoveredFlashMs: number;
  night30Finished: boolean;
  // --- M2 Full Fields ---
  endingId: EndingId;
  night30Phase: Night30Phase;
  night30NuBarsUnlocked: boolean;
  night30WorkshopUnlocked: boolean;
  night30GrappleAttached: boolean;
  night30SideGateOpenMs: number;
  night30AlarmCountdownMs: number;
  night30H5Resolved: boolean;
  h1State: VoteCouncilState<'a' | 'b' | 'c'>;
  h5State: VoteCouncilState<'a' | 'b'>;
  confrontation: ConfrontationState;
  signFishSeen: boolean;
  signWallSeen: boolean;
  fakeCluePlantedTo: Partial<Record<SuspectId, boolean>>;
  fakeClueTriggeredBy: SuspectId | null;
  khaiExplainUsedToday: boolean;
  khaiP3Shared: boolean;
  utRecognizedDay: 27 | 28 | 29 | null;
  eavesdropSpotLabel: string | null;
  cellarRiddlesSolved: number;
  w1Solved: boolean;
  w2Solved: boolean;
  w4Solved: boolean;
  w4UnlockedAtNight29: boolean;
  w4CheckedSpots: number[];
  coracleSpotIndex: number;
  puzzleFirstOpenTick: Record<string, number>;
  clinicPassActorToday: ActorId | null;
  searchlights: SearchlightState[];
  /**
   * T-038 #13: móc dừng đồng hồ truyện theo cờ (chỉ bản full; T-040 bật/tắt từ storyEvents.ts qua `setStoryPause`).
   * Có ít nhất một cờ `true` → đồng hồ truyện đứng, lính vẫn đi tuần, phím Đợi không tua. Vắng = không dừng (M1 không bao giờ có).
   */
  storyPause?: Partial<Record<StoryPauseKey, boolean>>;
  /** T-038 #6: trạng thái rọi đèn của đêm 28–29 đang chạy (đặt lại mỗi lần vào đêm). Vắng = chưa có đêm nào. */
  nightLamp?: NightLampState;
  /** T-038 #3: hôm nay (từ 5:30) đã có lần tăng Cảnh giác chưa — sáng mai −1 chỉ khi `false`. Vắng = chưa. */
  canhGiacRaisedToday?: boolean;
  puzzlesDone: Record<string, 'none' | 'done' | 'backup'>;
  playableActors: ActorId[];
  nextFollowSeq: number;
  /** T-039 #5 (chỉ bản full): số lần Vật ngã trong ván (D14, log số đo). Không có = 0. */
  vatNgaCount?: number;
  /** T-039 #5: đã hiện bong bóng nhắc Vật ngã lần đầu của ván. */
  vatNgaHintShown?: boolean;
  /** T-039 #4: bậc gợi ý đã mở nhờ Khải đứng gần (giữ luôn), theo id câu đố. */
  khaiHintLevels?: Record<string, number>;
  /**
   * T-037 #5: ghi đè cờ tính năng lúc tạo ván (`NewGameParams.featureFlags`, chỉ ca thử công tắc khẩn dùng). Vắng = theo
   * `FEATURE_FLAGS` (`data/schedule.ts`). Đọc qua `isFeatureEnabled` (`sim/featureFlags.ts`), không đọc thẳng trường này.
   */
  featureFlagOverrides?: Partial<Record<FeatureFlagKey, boolean>>;
  /** T-045 (chỉ bản full, chỉ máy chủ phòng / chơi đơn). Vắng = chưa có gì; bản M1 không bao giờ tạo. */
  informer?: InformerState;
  /** T-045: chỉ trên máy khách (xem `GuestView`). */
  guestView?: GuestView;
  logs: SimLogEntry[];
}

/** Khóa cờ tính năng (`FEATURE_FLAGS`, `data/schedule.ts`) — viết lại ở đây để `types.ts` không nhập từ `data/`. */
export type FeatureFlagKey = 'enableNightPathB' | 'enableMarketFenceHole';
