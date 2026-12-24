import { ActorId, Command, EndingId, GameState, InformerView, PhaseId, PlayerId, SuspectId, VoiceLevel } from '../sim/types';
import { NewGameParams } from '../sim/state';

/**
 * Hằng số & hợp đồng giao thức mạng T-009 (docs/design/T-009-T011-online-va-giong-bac-a.md §2, docs/TECH.md §10).
 */
export const NET_CONFIG = {
  /** Bảng 31 ký tự sinh mã phòng 5 ký tự (bỏ 0, O, 1, I). */
  ROOM_CODE_ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  ROOM_CODE_LENGTH: 5,
  /** Phòng hết hạn sau 6 giờ không hoạt động. */
  ROOM_TTL_MS: 6 * 60 * 60 * 1000,
  /** Giới hạn nhập sai mã phòng mỗi phút / IP. */
  JOIN_RATE_LIMIT_PER_MIN: 10,

  /** Tần suất snapshot kênh `state` (~66.7 ms/lần). */
  STATE_HZ: 15,
  STATE_INTERVAL_MS: 1000 / 15,
  /** Tần suất gửi voice_level (khách -> chủ) và safeCeiling (chủ -> khách) trên kênh `rel`. */
  VOICE_REL_HZ: 5,
  VOICE_REL_INTERVAL_MS: 200,
  /** Ngưỡng tự động chuyển snapshot JSON sang nhị phân DataView. */
  BINARY_THRESHOLD_BYTES: 1024,
  /** Giới hạn cứng kích thước 1 gói DataChannel. */
  MAX_DC_BYTES: 16 * 1024,

  /* ---- T-028: chia mảnh tin JSON lớn trên kênh `rel` (net/chunking.ts) ---- */
  /** Tin JSON > MAX_DC_BYTES byte UTF-8 thì chia mảnh. Đầu mảnh `\u0001C|id|index|count|` tối đa 19 byte; để dư 32. */
  CHUNK_HEADER_MAX_BYTES: 32,
  /** Phần thân tối đa mỗi mảnh (byte UTF-8) → cả gói ≤ MAX_DC_BYTES. */
  CHUNK_PAYLOAD_BYTES: 16 * 1024 - 32,
  /** Số mảnh tối đa của 1 tin. */
  CHUNK_MAX_COUNT: 64,
  /** Tổng ký tự tối đa của 1 tin ghép (chủ phòng -> khách, vd. stage_save ~18 KB). */
  CHUNK_MAX_TOTAL_CHARS: 256 * 1024,
  /** Tổng ký tự tối đa của 1 tin ghép mà chủ phòng chấp nhận từ khách (lệnh khách vốn rất nhỏ). */
  CHUNK_MAX_TOTAL_CHARS_FROM_GUEST: 32 * 1024,
  /** Số tin ghép dở cùng lúc tối đa mỗi kết nối. */
  CHUNK_MAX_PENDING: 4,
  /** Tin ghép dở quá thời gian này thì bỏ. */
  CHUNK_REASSEMBLY_TIMEOUT_MS: 15_000,

  /** Nội suy thực thể khác trễ 100 ms. */
  INTERP_DELAY_MS: 100,
  /** Ngưỡng reconcile dự đoán di chuyển cục bộ. */
  PREDICTION_KEEP_ERR_PX: 2,
  PREDICTION_SMOOTH_MAX_PX: 16,
  PREDICTION_SMOOTH_MS: 100,
  /** Lệnh input trễ > 250 ms trên host: giữ nút tương tác, bỏ vector di chuyển cũ. */
  HOST_LATE_INPUT_MS: 250,

  /** Watchdog giọng trên host: quá 400 ms không nhận voice_level -> ép 0. */
  VOICE_WATCHDOG_MS: 400,
  /** Mất kết nối quá 10 s -> trả nhân vật về AI. */
  DISCONNECT_AI_TAKEOVER_MS: 10_000,
  /** Chủ phòng mất kết nối -> đếm ngược 60 s trước khi mở nút "Làm chủ phòng". */
  HOST_MIGRATE_WAIT_MS: 60_000,
  /** Xin tạm nghỉ (Esc) -> dừng đồng bộ sau 2 s; Tiếp tục -> đếm ngược 3 s. */
  ESC_PAUSE_DELAY_MS: 2_000,
  RESUME_COUNTDOWN_MS: 3_000,

  /* ---- T-018: kiểm duyệt lệnh khách trên máy chủ phòng (validateGuestCommand.ts) ---- */
  /** Lệnh khách được hẹn tối đa bao nhiêu tick tới trước tick hiện tại của host (100 tick = 5 s). */
  GUEST_CMD_MAX_TICK_LEAD: 100,
  /** Chỉ số túi/kho/gạch/điểm tối đa chấp nhận (túi & kho thật nhỏ hơn nhiều; sim tự bỏ chỉ số trống). */
  GUEST_CMD_MAX_INDEX: 63,
  /** Thời lượng một lần gõ tường tối đa (ms). */
  GUEST_CMD_MAX_KNOCK_MS: 10_000,
  /** Chuỗi `quickWord` tối đa (ký tự UTF-16). */
  GUEST_CMD_MAX_WORD_LEN: 16,
  /** Ping được đặt lệch ra ngoài mép bản đồ tối đa bao nhiêu px (chuột kéo sát viền). */
  GUEST_CMD_PING_MARGIN_PX: 64,
  /** Giới hạn tốc độ lệnh mỗi khách (thùng token): nạp N lệnh/giây, chứa tối đa BURST. */
  GUEST_CMD_RATE_PER_SEC: 90,
  GUEST_CMD_RATE_BURST: 120,
  /** Ghi log / báo onSecurityReject / gửi cmd_rejected tối đa 1 lần mỗi khoảng này cho mỗi khách. */
  GUEST_REJECT_LOG_INTERVAL_MS: 2_000,

  /** Nhịp giữ kết nối WebSocket signaling. */
  WS_HEARTBEAT_MS: 15_000,
  /** Khóa lưu UUID người chơi để vào lại & giữ nguyên chủ sở hữu. */
  LOCAL_STORAGE_PLAYER_ID: 'vngt.playerId',
} as const;

export function normalizeRoomCode(code: string): string {
  return code.trim().toUpperCase();
}

export function isValidRoomCode(code: string): boolean {
  const norm = normalizeRoomCode(code);
  if (norm.length !== NET_CONFIG.ROOM_CODE_LENGTH) return false;
  for (let i = 0; i < norm.length; i++) {
    if (!NET_CONFIG.ROOM_CODE_ALPHABET.includes(norm[i])) return false;
  }
  return true;
}

export function generateRoomCode(rng: () => number = Math.random): string {
  const alpha = NET_CONFIG.ROOM_CODE_ALPHABET;
  let out = '';
  for (let i = 0; i < NET_CONFIG.ROOM_CODE_LENGTH; i++) {
    const idx = Math.floor(rng() * alpha.length) % alpha.length;
    out += alpha[idx];
  }
  return out;
}

/** Mã hóa 1 byte `voice_level` (0..3) gửi Khách -> Chủ trên kênh `rel`. */
export function encodeVoiceLevelByte(level: VoiceLevel): Uint8Array<ArrayBuffer> {
  const buf = new ArrayBuffer(1);
  const out = new Uint8Array(buf);
  out[0] = level & 0x03;
  return out;
}

export function decodeVoiceLevelByte(byte: number): VoiceLevel {
  const v = byte & 0x03;
  return (v === 1 || v === 2 || v === 3 ? v : 0) as VoiceLevel;
}

/** Mã hóa 1 byte `safeCeiling` (2 bit thấp = safeRaw, 2 bit cao = safeShown) gửi Chủ -> Khách trên kênh `rel`. */
export function encodeSafeCeilingByte(safeRaw: VoiceLevel, safeShown: VoiceLevel): Uint8Array<ArrayBuffer> {
  const buf = new ArrayBuffer(1);
  const out = new Uint8Array(buf);
  out[0] = ((safeShown & 0x03) << 2) | (safeRaw & 0x03);
  return out;
}

export function decodeSafeCeilingByte(byte: number): { safeRaw: VoiceLevel; safeShown: VoiceLevel } {
  const raw = byte & 0x03;
  const shown = (byte >> 2) & 0x03;
  return {
    safeRaw: (raw === 1 || raw === 2 || raw === 3 ? raw : 0) as VoiceLevel,
    safeShown: (shown === 1 || shown === 2 || shown === 3 ? shown : 0) as VoiceLevel,
  };
}

export interface PeerSummary {
  playerId: PlayerId;
  name: string;
  connected: boolean;
  isHost: boolean;
  leftExternalCall: boolean;
  ready: boolean;
}

export interface RtcSignalPayload {
  description?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit | null;
  iceRestart?: boolean;
  /**
   * T-029: kết nối nào. `'data'` (hoặc vắng — bản cũ) = kết nối dữ liệu hình sao khách ↔ chủ phòng (DataChannel `state`/`rel`);
   * `'audio'` = kết nối âm thanh của lưới đầy đủ giữa mọi cặp (`net/audioMesh.ts`). Máy chủ báo hiệu chuyển nguyên, không đọc.
   */
  channel?: 'data' | 'audio';
}

/* ------------------------------------------------------------------ */
/* Thông điệp WebSocket báo hiệu (dùng chung local-ws.mjs & cf-worker) */
/* ------------------------------------------------------------------ */

export type WsClientToServer =
  | { type: 'create_room'; playerId: PlayerId; name: string; roomCode?: string }
  | { type: 'join_room'; roomCode: string; playerId: PlayerId; name: string }
  | { type: 'approve_join'; roomCode: string; playerId: PlayerId; accept: boolean; reason?: string }
  | { type: 'signal'; roomCode: string; to: PlayerId; payload: RtcSignalPayload }
  | { type: 'host_migrate'; roomCode: string; newHostId: PlayerId }
  | { type: 'leave_room'; roomCode: string; playerId: PlayerId }
  | { type: 'ping'; t: number };

export type WsServerToClient =
  | { type: 'room_created'; roomCode: string; hostId: PlayerId; iceServers: RTCIceServer[] }
  | { type: 'join_request'; roomCode: string; playerId: PlayerId; name: string }
  | {
      type: 'joined';
      roomCode: string;
      hostId: PlayerId;
      iceServers: RTCIceServer[];
      peers: PeerSummary[];
      reconnected: boolean;
    }
  | { type: 'join_rejected'; roomCode: string; reason?: string }
  | { type: 'peer_joined'; playerId: PlayerId; name: string; reconnected?: boolean }
  | { type: 'peer_disconnected'; playerId: PlayerId }
  | { type: 'host_disconnected'; hostId: PlayerId }
  | { type: 'host_migrated'; roomCode: string; newHostId: PlayerId; peers: PeerSummary[] }
  | { type: 'signal'; roomCode: string; from: PlayerId; payload: RtcSignalPayload }
  | { type: 'pong'; t: number }
  | { type: 'error'; code: string; message: string };

/* ------------------------------------------------------------------ */
/* Thông điệp trên DataChannel `rel` (tin cậy, có thứ tự)              */
/* ------------------------------------------------------------------ */

export interface PauseState {
  status: 'running' | 'host_away' | 'pause_pending' | 'paused' | 'resuming' | 'host_lost';
  byPlayerId?: PlayerId;
  byName?: string;
  reason?: string;
  countdownMs: number;
}

export interface LobbySyncState {
  roomCode: string;
  hostId: PlayerId;
  earsOn: boolean;
  peers: PeerSummary[];
  canStartMatch: boolean;
  started: boolean;
}

/** Thông tin riêng gửi CHỈ tới chủ sở hữu (GDD 5.9.2). */
export interface PrivatePlayerInfo {
  playerId: PlayerId;
  originalActorId: ActorId | null;
  /** Thẻ bí mật của nhân vật gốc. */
  secretCardActorId: ActorId | null;
  /** Chỉ gửi tới originalOwner.hai_lo. */
  haiLoPrivate?: GameState['haiLoPrivate'];
  privateDialogHaiLo?: GameState['privateDialogHaiLo'];
  bepKhai?: boolean;
  /** Chỉ gửi tới originalOwner.ut_ren ("Cái dáng đi này…"). */
  utRecognizedSuspect?: boolean;
  utWalkClueUnlocked?: boolean;
  /** Chỉ gửi tới originalOwner.thay_khai (vị trí ngăn Sổ Chạp phần 3). */
  thayKhaiLedgerSlot?: string | null;
  /** Payload bánh tét của nhân vật người nhận đang giữ. */
  ownBagPayloads?: GameState['actors'][ActorId]['bagPayloads'];
  ownConfiscatedPayloads?: GameState['actors'][ActorId]['confiscatedPayloads'];
  /** T-045 (D3, D4; bản full): phần về kẻ chỉ điểm mà RIÊNG máy này được biết (chữ manh mối, dòng của Út, dòng HUD…). */
  informer?: InformerView;
  /**
   * T-045 #2 (D27-a): các trường đăng ký qua `registerPrivateField` (`net/snapshot.ts`) mà máy này được nhận lúc này.
   * Vắng hẳn khi không có trường nào — máy khác không biết là có trường đó.
   */
  fields?: Record<string, unknown>;
}

export interface EndingTruthPayload {
  chiDiemId: SuspectId;
  privateDialogHaiLo: GameState['privateDialogHaiLo'];
  flags: GameState['flags'];
  h3Confessor: ActorId | null;
  night30Outcome: GameState['night30Outcome'];
  night30EscapedActors: ActorId[];
  endingId?: EndingId;
  /** T-045: thanh ẩn chỉ mở ở màn "Sự thật" (snapshot không bao giờ gửi). */
  eavesdropMeter?: number;
}

export type RelGuestToHost =
  | { type: 'cmd'; command: Command }
  | { type: 'ready'; ready: boolean }
  | { type: 'lobby_left_external_call'; left: boolean }
  | { type: 'pause_action'; action: 'request_pause' | 'resume'; actorName?: string }
  | { type: 'ping_rtt'; t: number };

export type RelHostToGuest =
  | { type: 'lobby_state'; state: LobbySyncState }
  | { type: 'start_match'; params: NewGameParams; snapshotBytes?: unknown }
  | { type: 'private_info'; data: PrivatePlayerInfo }
  | { type: 'stage_save'; phase: PhaseId; day: 27 | 28 | 29 | 30; state: GameState }
  | { type: 'pause_state'; pause: PauseState }
  | { type: 'ready_state'; readyByPlayer: Record<PlayerId, boolean>; pendingNames: string[] }
  | { type: 'ending_truth'; truth: EndingTruthPayload }
  | { type: 'cmd_rejected'; seq: number; reason: string }
  | { type: 'pong_rtt'; t: number };

export interface PeerNatStats {
  peerId: PlayerId;
  localCandidateType: string;
  remoteCandidateType: string;
  rttMs: number | null;
  relayForced: boolean;
  measuredAtMs: number;
}
