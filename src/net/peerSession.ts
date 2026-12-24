import { ACTOR_ORDER } from '../data/characters';
import { DAY28_LABOR_ZONES, LABOR_PRIORITY, LaborZoneId } from '../data/schedule';
import { TICK_MS } from '../sim/engine';
import { cloneState, NewGameParams } from '../sim/state';
import { SimSession } from '../sim/session';
import { ActorId, Command, CommandDraft, GameState, HeldInput, PhaseId, PlayerId, VoiceLevel } from '../sim/types';
import { AudioMesh } from './audioMesh';
import { ChunkReassembler, isChunkPacket, splitRelMessage } from './chunking';
import { ClientPredictor, EntityInterpolator, ReconcileReport } from './prediction';
import {
  decodeSafeCeilingByte,
  decodeVoiceLevelByte,
  encodeSafeCeilingByte,
  encodeVoiceLevelByte,
  EndingTruthPayload,
  LobbySyncState,
  NET_CONFIG,
  normalizeRoomCode,
  PauseState,
  PeerNatStats,
  PeerSummary,
  PrivatePlayerInfo,
  RelGuestToHost,
  RelHostToGuest,
  RtcSignalPayload,
  WsClientToServer,
  WsServerToClient,
} from './protocol';
import {
  applySnapshotToLocalState,
  buildPrivatePlayerInfo,
  buildPublicSnapshot,
  decodeSnapshot,
  encodeSnapshot,
  PublicSnapshot,
} from './snapshot';
import { GuestCommandRateLimiter, RejectLogLimiter, validateGuestCommand } from './validateGuestCommand';

export type NetRole = 'idle' | 'host' | 'guest';

export interface PeerSessionEvents {
  onRoomCreated?: (info: { roomCode: string; hostId: PlayerId }) => void;
  onJoinRequest?: (req: { roomCode: string; playerId: PlayerId; name: string }) => void;
  onJoined?: (info: { roomCode: string; hostId: PlayerId; reconnected: boolean }) => void;
  onJoinRejected?: (reason: string) => void;
  onLobbyChanged?: (lobby: LobbySyncState) => void;
  onMatchStarted?: (params: NewGameParams, localState: GameState) => void;
  onSnapshot?: (snapshot: PublicSnapshot, reconcile: ReconcileReport | null) => void;
  onPrivateInfo?: (info: PrivatePlayerInfo) => void;
  onSafeCeiling?: (ceiling: { safeRaw: VoiceLevel; safeShown: VoiceLevel }) => void;
  onPauseChanged?: (pause: PauseState) => void;
  onReadyChanged?: (info: { readyByPlayer: Record<PlayerId, boolean>; pendingNames: string[] }) => void;
  onHostMigrationReady?: (canClaim: boolean, remainingMs: number) => void;
  onHostMigrated?: (newHostId: PlayerId) => void;
  onEndingTruth?: (truth: EndingTruthPayload) => void;
  onNatStats?: (stats: PeerNatStats) => void;
  onSecurityReject?: (info: { peerId: PlayerId; reason: string }) => void;
  onPeerPresence?: (info: { peerId: PlayerId; status: 'connected' | 'disconnected' | 'ai_takeover' | 'rejoined' }) => void;
  /** T-029: luồng giọng của một người (qua lưới âm thanh, mọi cặp). Có thể bắn lại cùng luồng sau khi kết nối dữ liệu hồi lại. */
  onRemoteAudioStream?: (info: { peerId: PlayerId; stream: MediaStream }) => void;
  /** T-029: luồng giọng của người đó đã dừng (rời phòng, mất báo hiệu, vào lại bằng kết nối mới). */
  onRemoteAudioStreamEnded?: (info: { peerId: PlayerId }) => void;
  onError?: (code: string, message: string) => void;
}

export interface PeerSessionOptions {
  signalingUrl: string;
  playerId?: PlayerId;
  playerName: string;
  forceRelay?: boolean;
  urlSearch?: string;
  events?: PeerSessionEvents;
  now?: () => number;
  wsFactory?: (url: string) => WebSocket;
  rtcFactory?: (config: RTCConfiguration) => RTCPeerConnection;
}

interface RemotePeerConn {
  peerId: PlayerId;
  name: string;
  pc: RTCPeerConnection;
  stateDc: RTCDataChannel | null;
  relDc: RTCDataChannel | null;
  polite: boolean;
  makingOffer: boolean;
  ignoreOffer: boolean;
  isSettingRemoteAnswerPending: boolean;
  connected: boolean;
  disconnectedAtMs: number | null;
  aiTakenOver: boolean;
  lastVoicePacketAtMs: number;
  lastSentSafeByte: number;
  lastIceRestartAtMs: number;
  /** T-028: ghép mảnh tin `rel` lớn từ bên kia (tạo lười khi gặp mảnh đầu tiên). */
  relChunks?: ChunkReassembler;
}

/**
 * T-045 #2: tham số ván gửi cho máy khách KHÔNG có seed thật. Kẻ chỉ điểm chọn thẳng từ seed (`createInitialState`), nên có
 * seed là tính ra hắn. Máy khách không mô phỏng, chỉ cần dựng khung trạng thái; lúc "Làm chủ phòng" seed lấy từ `stage_save`.
 */
export function toGuestMatchParams(params: NewGameParams): NewGameParams {
  return { ...params, seed: 0 };
}

interface LobbyPeerMeta {
  playerId: PlayerId;
  name: string;
  connected: boolean;
  leftExternalCall: boolean;
  ready: boolean;
}

/** Opus: DTX, 32 kbps, mono, 20 ms (T-011) — dùng cho kết nối âm thanh của lưới (T-029). */
export function mungeOpusSdp(desc: RTCSessionDescription | null): RTCSessionDescriptionInit | undefined {
  if (!desc) return undefined;
  let sdp = desc.sdp;
  if (sdp && /a=fmtp:111 /i.test(sdp)) {
    sdp = sdp.replace(/a=fmtp:111 ([^\r\n]+)/i, (_m, params: string) => {
      const extras = ['usedtx=1', 'maxaveragebitrate=32000', 'stereo=0', 'ptime=20'];
      let next = params;
      for (const kv of extras) {
        const k = kv.split('=')[0];
        if (!next.includes(k)) next += `;${kv}`;
      }
      return `a=fmtp:111 ${next}`;
    });
  }
  return { type: desc.type, sdp };
}

/** Đọc hoặc sinh `playerId` bền vững trong `localStorage['vngt.playerId']` (§2.1). */
export function getOrCreatePlayerId(): PlayerId {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const existing = window.localStorage.getItem(NET_CONFIG.LOCAL_STORAGE_PLAYER_ID);
      if (existing && existing.trim()) return existing.trim();
      const created =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `p-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
      window.localStorage.setItem(NET_CONFIG.LOCAL_STORAGE_PLAYER_ID, created);
      return created;
    }
  } catch {
    // môi trường Node hoặc chặn storage
  }
  return `p-${Math.random().toString(36).slice(2, 10)}`;
}

/** Kiểm tra `?relay=1` hoặc cài đặt ép qua TURN (§2.1). */
export function shouldForceRelay(urlSearch?: string, settingForceRelay = false): boolean {
  if (settingForceRelay) return true;
  const search = urlSearch ?? (typeof window !== 'undefined' ? window.location.search : '');
  if (!search) return false;
  try {
    const params = new URLSearchParams(search);
    return params.get('relay') === '1';
  } catch {
    return false;
  }
}

/** Tính khu lao động chung cho ván online 2 người theo `LABOR_PRIORITY` (§2.4, GDD 5.2.1). */
export function computeOnlineSharedLaborZone(actors: ActorId[]): LaborZoneId {
  const pool = new Set<LaborZoneId>();
  for (const aid of actors) {
    const cfg = DAY28_LABOR_ZONES[aid];
    if (cfg) {
      pool.add(cfg.morning);
      pool.add(cfg.afternoon);
    }
  }
  return LABOR_PRIORITY.find((z) => pool.has(z)) ?? 'xuong';
}

/**
 * Đọc `RTCPeerConnection.getStats()` lấy `candidateType` của cặp đang `nominated`/`succeeded` (§2.1).
 */
export async function readConnectionNatStats(
  pc: RTCPeerConnection,
  peerId: PlayerId,
  relayForced: boolean,
  nowMs: number
): Promise<PeerNatStats | null> {
  try {
    const stats = await pc.getStats();
    let selectedPairId: string | null = null;
    const candidates = new Map<string, { candidateType?: string }>();
    let activePair: Record<string, unknown> | null = null;

    stats.forEach((report) => {
      const rec = report as unknown as Record<string, unknown>;
      if (rec.type === 'transport' && typeof rec.selectedCandidatePairId === 'string') {
        selectedPairId = rec.selectedCandidatePairId;
      } else if (rec.type === 'local-candidate' || rec.type === 'remote-candidate') {
        candidates.set(report.id, {
          candidateType: typeof rec.candidateType === 'string' ? rec.candidateType : 'unknown',
        });
      } else if (rec.type === 'candidate-pair') {
        if (rec.id === selectedPairId || rec.nominated === true || (rec.state === 'succeeded' && !activePair)) {
          activePair = rec;
        }
      }
    });

    if (!activePair && selectedPairId) {
      const found = stats.get(selectedPairId) as unknown as Record<string, unknown> | undefined;
      if (found) activePair = found;
    }
    if (!activePair) return null;

    const pair = activePair as Record<string, unknown>;
    const localId = typeof pair.localCandidateId === 'string' ? pair.localCandidateId : '';
    const remoteId = typeof pair.remoteCandidateId === 'string' ? pair.remoteCandidateId : '';
    const localCandidateType = candidates.get(localId)?.candidateType ?? 'unknown';
    const remoteCandidateType = candidates.get(remoteId)?.candidateType ?? 'unknown';
    const rttMs =
      typeof pair.currentRoundTripTime === 'number'
        ? Math.round(pair.currentRoundTripTime * 1000)
        : null;

    return {
      peerId,
      localCandidateType,
      remoteCandidateType,
      rttMs,
      relayForced,
      measuredAtMs: nowMs,
    };
  } catch {
    return null;
  }
}

/**
 * Phiên mạng WebRTC hình sao + báo hiệu WebSocket cho T-009:
 * - Chủ phòng giữ `SimSession` 20 Hz, phát snapshot 15 Hz (`state`), nhận lệnh & gửi riêng (`rel`).
 * - Máy khách dự đoán cục bộ + reconcile (`ClientPredictor`) và nội suy đồng đội/lính (`EntityInterpolator`).
 * - Đầy đủ: perfect negotiation (`polite = playerId nhỏ hơn`), `?relay=1`, `400 ms` watchdog voiceLevel=0,
 *   rớt mạng `10 000 ms` AI thế chỗ & vào lại theo `playerId`, `stage_save` & chuyển chủ phòng `60 000 ms`,
 *   Đợi `[T]` Ready, chủ phòng tab ẩn & tạm nghỉ `2000 ms`.
 */
export class PeerSession {
  readonly playerId: PlayerId;
  readonly playerName: string;
  readonly relayForced: boolean;

  private readonly signalingUrl: string;
  private readonly events: PeerSessionEvents;
  private readonly now: () => number;
  private readonly wsFactory: (url: string) => WebSocket;
  private readonly rtcFactory: (config: RTCConfiguration) => RTCPeerConnection;

  private ws: WebSocket | null = null;
  private role: NetRole = 'idle';
  private roomCode = '';
  private hostId: PlayerId = '';
  private iceServers: RTCIceServer[] = [];

  private peers = new Map<PlayerId, RemotePeerConn>();
  private lobbyPeers = new Map<PlayerId, LobbyPeerMeta>();
  private natStats = new Map<PlayerId, PeerNatStats>();

  private hostSession: SimSession | null = null;
  private matchParams: NewGameParams | null = null;
  private localState: GameState | null = null;
  private localPrivateInfo: PrivatePlayerInfo | null = null;
  private lastStageSave: { phase: PhaseId; day: 27 | 28 | 29 | 30; state: GameState } | null = null;

  /** Theo dõi nhân vật cũ nếu người chơi mượn tạm nhân vật của bạn bị rớt mạng (§2.4). */
  private borrowedBackupByPlayer = new Map<PlayerId, ActorId | null>();
  /** T-018: giới hạn tốc độ lệnh & log từ chối theo từng khách (chỉ dùng trên host). */
  private guestCmdRate = new GuestCommandRateLimiter();
  private guestRejectLog = new RejectLogLimiter();
  private lastPhaseSaved: PhaseId | null = null;
  private matchStarted = false;
  private earsOn = true;
  private myLeftExternalCall = false;

  private clientSeq = 0;
  private localVoiceLevel: VoiceLevel = 0;
  private lastSentVoiceLevel: VoiceLevel = 0;
  private lastSentVoiceAtMs = 0;
  private latestSafeCeiling: { safeRaw: VoiceLevel; safeShown: VoiceLevel } = { safeRaw: 1, safeShown: 1 };

  private pauseState: PauseState = { status: 'running', countdownMs: 0 };
  private pauseTimerHandle: ReturnType<typeof setTimeout> | null = null;
  private resumeIntervalHandle: ReturnType<typeof setInterval> | null = null;
  private hostMigrateIntervalHandle: ReturnType<typeof setInterval> | null = null;
  private hostLostAtMs: number | null = null;
  private canClaimHost = false;

  private stateTimerHandle: ReturnType<typeof setInterval> | null = null;
  private rel5HzTimerHandle: ReturnType<typeof setInterval> | null = null;
  private watchdogTimerHandle: ReturnType<typeof setInterval> | null = null;
  private wsHeartbeatHandle: ReturnType<typeof setInterval> | null = null;
  private visibilityListener: (() => void) | null = null;
  private remoteAudioStreams = new Map<PlayerId, MediaStream>();
  /** T-029: lưới âm thanh đầy đủ (mỗi cặp một RTCPeerConnection chỉ có audio), độc lập với hình sao dữ liệu. */
  private readonly audioMesh: AudioMesh;
  private destroyed = false;
  /** T-028: id tăng dần cho tin `rel` bị chia mảnh. */
  private relChunkSeq = 0;

  readonly predictor = new ClientPredictor();
  readonly interpolator = new EntityInterpolator();

  constructor(opts: PeerSessionOptions) {
    this.signalingUrl = opts.signalingUrl;
    this.playerId = opts.playerId ?? getOrCreatePlayerId();
    this.playerName = opts.playerName.trim() || 'Người chơi';
    this.relayForced = shouldForceRelay(opts.urlSearch, opts.forceRelay);
    this.events = { ...(opts.events ?? {}) };
    this.now = opts.now ?? (() => Date.now());
    this.wsFactory = opts.wsFactory ?? ((url) => new WebSocket(url));
    this.rtcFactory = opts.rtcFactory ?? ((cfg) => new RTCPeerConnection(cfg));
    this.audioMesh = new AudioMesh({
      selfId: this.playerId,
      rtcFactory: (cfg) => this.rtcFactory(cfg),
      rtcConfig: () => this.rtcConfig(),
      sendSignal: (to, payload) => this.sendWs({ type: 'signal', roomCode: this.roomCode, to, payload }),
      onRemoteStream: (peerId, stream) => {
        this.remoteAudioStreams.set(peerId, stream);
        this.events.onRemoteAudioStream?.({ peerId, stream });
      },
      onRemoteStreamEnded: (peerId) => {
        this.remoteAudioStreams.delete(peerId);
        this.events.onRemoteAudioStreamEnded?.({ peerId });
      },
      now: () => this.now(),
      mungeSdp: mungeOpusSdp,
    });

    this.installVisibilityListener();
  }

  updateEvents(patch: Partial<PeerSessionEvents>): void {
    Object.assign(this.events, patch);
  }

  getRemoteAudioStreams(): ReadonlyMap<PlayerId, MediaStream> {
    return this.remoteAudioStreams;
  }

  get currentRole(): NetRole {
    return this.role;
  }

  get myPlayerId(): PlayerId {
    return this.playerId;
  }

  /**
   * T-029: luồng mic cục bộ (chỉ gọi sau đồng thuận mic — `WorldScene` mở mic khi `micConsentAccepted`). Gắn vào MỌI kết nối
   * âm thanh của lưới (khách ↔ khách và khách ↔ chủ phòng); kết nối dữ liệu không mang âm thanh. `null` = thôi gửi.
   */
  attachLocalAudioStream(stream: MediaStream | null): void {
    this.audioMesh.setLocalStream(stream);
  }

  /** T-029: chẩn đoán lưới âm thanh (ai đã nối, gửi/nhận) — cho test, HUD gỡ rối. Không chứa dữ liệu âm thanh. */
  getAudioMeshInfo(): ReturnType<AudioMesh['info']> {
    return this.audioMesh.info();
  }

  private rtcConfig(): RTCConfiguration {
    return {
      iceServers: this.iceServers,
      ...(this.relayForced ? { iceTransportPolicy: 'relay' as RTCIceTransportPolicy } : {}),
    };
  }

  get currentRoomCode(): string {
    return this.roomCode;
  }

  get currentHostId(): PlayerId {
    return this.hostId;
  }

  get currentPauseState(): PauseState {
    return { ...this.pauseState };
  }

  get isHostMigrationClaimable(): boolean {
    return this.canClaimHost;
  }

  getLocalState(): GameState | null {
    return this.role === 'host' ? this.hostSession?.state ?? null : this.localState;
  }

  getHostSimSession(): SimSession | null {
    return this.hostSession;
  }

  getNatStats(): PeerNatStats[] {
    return [...this.natStats.values()];
  }

  getLobbyState(): LobbySyncState {
    const peers: PeerSummary[] = [...this.lobbyPeers.values()].map((p) => ({
      playerId: p.playerId,
      name: p.name,
      connected: p.connected,
      isHost: p.playerId === this.hostId,
      leftExternalCall: p.leftExternalCall,
      ready: p.ready,
    }));
    const connectedPeers = peers.filter((p) => p.connected);
    const canStartMatch =
      connectedPeers.length > 0 && connectedPeers.every((p) => p.leftExternalCall);

    return {
      roomCode: this.roomCode,
      hostId: this.hostId,
      earsOn: this.earsOn,
      peers,
      canStartMatch,
      started: this.matchStarted,
    };
  }

  /* ------------------------------------------------------------------ */
  /* Kết nối WebSocket báo hiệu & Tạo / Vào phòng                       */
  /* ------------------------------------------------------------------ */

  private async ensureWsConnected(): Promise<void> {
    if (this.destroyed) throw new Error('PeerSession đã bị hủy.');
    if (this.ws && this.ws.readyState === WebSocket.OPEN) return;

    await new Promise<void>((resolve, reject) => {
      const ws = this.wsFactory(this.signalingUrl);
      this.ws = ws;

      const onOpen = () => {
        ws.removeEventListener('error', onErr);
        this.startWsHeartbeat();
        resolve();
      };
      const onErr = () => {
        ws.removeEventListener('open', onOpen);
        reject(new Error('Không thể kết nối máy chủ báo hiệu.'));
      };

      ws.addEventListener('open', onOpen, { once: true });
      ws.addEventListener('error', onErr, { once: true });
      ws.addEventListener('message', (ev) => {
        if (typeof ev.data === 'string') {
          this.handleWsMessage(ev.data);
        }
      });
      ws.addEventListener('close', () => {
        if (this.ws === ws) this.ws = null;
      });
    });
  }

  private sendWs(msg: WsClientToServer): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(msg));
  }

  async createRoom(earsOn = true): Promise<void> {
    this.role = 'host';
    this.hostId = this.playerId;
    this.earsOn = earsOn;
    this.myLeftExternalCall = false;
    this.lobbyPeers.clear();
    this.lobbyPeers.set(this.playerId, {
      playerId: this.playerId,
      name: this.playerName,
      connected: true,
      leftExternalCall: false,
      ready: false,
    });
    await this.ensureWsConnected();
    this.sendWs({
      type: 'create_room',
      playerId: this.playerId,
      name: this.playerName,
    });
  }

  async joinRoom(roomCode: string): Promise<void> {
    this.role = 'guest';
    this.myLeftExternalCall = false;
    this.roomCode = normalizeRoomCode(roomCode);
    await this.ensureWsConnected();
    this.sendWs({
      type: 'join_room',
      roomCode: this.roomCode,
      playerId: this.playerId,
      name: this.playerName,
    });
  }

  /** Chủ phòng duyệt / từ chối người xin vào phòng (§2.1). */
  approveJoin(targetPlayerId: PlayerId, accept: boolean, reason?: string): void {
    if (this.role !== 'host') return;
    this.sendWs({
      type: 'approve_join',
      roomCode: this.roomCode,
      playerId: targetPlayerId,
      accept,
      reason,
    });
  }

  /* ------------------------------------------------------------------ */
  /* Phòng chờ: Đã rời gọi ngoài & Bắt đầu trận                          */
  /* ------------------------------------------------------------------ */

  setLeftExternalCall(left: boolean): void {
    this.myLeftExternalCall = left;
    if (this.role === 'host') {
      const me = this.lobbyPeers.get(this.playerId);
      if (me) me.leftExternalCall = left;
      this.broadcastLobbyState();
    } else if (this.role === 'guest') {
      this.sendRelToHost({ type: 'lobby_left_external_call', left });
    }
  }

  setEarsOn(earsOn: boolean): void {
    this.earsOn = earsOn;
    if (this.role === 'host') {
      this.broadcastLobbyState();
    }
  }

  /**
   * Chủ phòng bắt đầu trận M1 online (GDD §13 & 5.2.1):
   * - Chỉ mở khi 100% người chơi đã bấm `"Đã rời gọi ngoài"`.
   * - Mặc định 2 người: chủ phòng `ut_ren`, khách `ti_sao`.
   */
  startMatch(customParams?: Partial<NewGameParams>): SimSession | null {
    if (this.role !== 'host') return null;
    const lobby = this.getLobbyState();
    if (!lobby.canStartMatch) return null;

    const connectedPeers = lobby.peers.filter((p) => p.connected);
    const defaultActors: ActorId[] = ['ut_ren', 'ti_sao', 'hai_lo', 'thay_khai'];
    const players = connectedPeers.map((p, idx) => ({
      id: p.playerId,
      name: p.name,
      actorId: customParams?.players?.[idx]?.actorId ?? defaultActors[idx] ?? 'ti_sao',
    }));

    const params: NewGameParams = {
      seed: customParams?.seed ?? (this.now() & 0x7fffffff),
      mainActor: customParams?.mainActor ?? 'ut_ren',
      levelId: customParams?.levelId ?? 'm1',
      mode: 'online',
      earsOn: customParams?.earsOn ?? this.earsOn,
      players,
    };

    this.matchParams = params;
    this.hostSession = new SimSession(params);
    this.matchStarted = true;
    this.lastPhaseSaved = null;
    this.startHostLoops();
    this.captureAndBroadcastStageSave();
    this.broadcastLobbyState();

    for (const conn of this.peers.values()) {
      this.sendRelToGuest(conn, { type: 'start_match', params: toGuestMatchParams(params) });
      this.sendRelToGuest(conn, {
        type: 'private_info',
        data: buildPrivatePlayerInfo(this.hostSession.state, conn.peerId),
      });
    }
    this.broadcastPublicSnapshots();
    this.events.onMatchStarted?.(params, this.hostSession.state);
    return this.hostSession;
  }

  /* ------------------------------------------------------------------ */
  /* Gửi lệnh, dự đoán cục bộ & Voice/SafeCeiling                       */
  /* ------------------------------------------------------------------ */

  /**
   * Gửi lệnh từ người chơi cục bộ (cả Host lẫn Guest đi qua API thống nhất này).
   * - Trên Host: đưa thẳng vào `SimSession.enqueue()`.
   * - Trên Guest: nếu là `input`, chạy dự đoán di chuyển cục bộ 50 ms + gửi qua kênh `rel`.
   */
  sendCommand(draft: CommandDraft): Command | null {
    if (this.role === 'host') {
      if (!this.hostSession) return null;
      if (draft.type === 'switch_actor') {
        this.borrowedBackupByPlayer.delete(draft.playerId);
      }
      return this.hostSession.enqueue(draft);
    }

    if (this.role === 'guest') {
      // Máy khách không bao giờ gửi lệnh debug
      if (draft.type === 'debug') return null;

      const seq = ++this.clientSeq;
      const hostTickGuess = (this.localState?.tick ?? 0) + 1;
      const cmd = { ...draft, seq, tick: hostTickGuess } as Command;

      if (cmd.type === 'input' && this.localState) {
        const myActorId = this.localState.players[this.playerId]?.actorId ?? null;
        this.predictor.recordLocalInput(seq, myActorId, cmd.input, this.localState);
      }

      this.sendRelToHost({ type: 'cmd', command: cmd });
      return cmd;
    }

    return null;
  }

  /** Cập nhật bậc mic cục bộ (0..3). Gửi ngay khi đổi + duy trì 5 Hz trên kênh `rel`. */
  setLocalVoiceLevel(level: VoiceLevel): void {
    const changed = level !== this.localVoiceLevel;
    this.localVoiceLevel = level;
    if (this.role === 'host' && this.hostSession) {
      if (changed) {
        this.hostSession.enqueue({ type: 'voice_level', playerId: this.playerId, level });
      }
      return;
    }
    if (this.role === 'guest' && changed) {
      this.sendVoiceByteToHost(level);
    }
  }

  /** Đợi đến sự kiện sau (`T`): bấm/hủy Sẵn sàng. */
  toggleWaitReady(ready?: boolean): void {
    if (this.role === 'host' && this.hostSession) {
      const slot = this.hostSession.state.players[this.playerId];
      if (!slot) return;
      const nextReady = ready ?? !slot.ready;
      if (nextReady !== slot.ready) {
        this.hostSession.enqueue({ type: 'skip_phase', playerId: this.playerId });
      }
      this.syncReadyBroadcast();
      return;
    }
    if (this.role === 'guest') {
      const cur = this.localState?.players[this.playerId]?.ready ?? false;
      const next = ready ?? !cur;
      this.sendRelToHost({ type: 'ready', ready: next });
    }
  }

  /** Xin tạm nghỉ (Esc -> dừng đồng bộ sau 2000 ms). */
  requestPause(): void {
    if (this.role === 'host') {
      this.schedulePause(this.playerId, this.playerName);
    } else if (this.role === 'guest') {
      this.sendRelToHost({
        type: 'pause_action',
        action: 'request_pause',
        actorName: this.playerName,
      });
    }
  }

  /** Bấm Tiếp tục -> đếm ngược 3000 ms cho mọi máy. */
  requestResume(): void {
    if (this.role === 'host') {
      this.startResumeCountdown();
    } else if (this.role === 'guest') {
      this.sendRelToHost({ type: 'pause_action', action: 'resume' });
    }
  }

  /**
   * Hết 60 000 ms chủ phòng mất kết nối -> máy khách bấm `"Làm chủ phòng"` (§2.4):
   * nạp `stage_save` gần nhất và gửi `host_migrate` giữ nguyên mã phòng.
   */
  claimHost(): SimSession | null {
    if (this.role !== 'guest' || !this.canClaimHost) return null;
    const baseState = this.lastStageSave?.state ?? this.localState;
    if (!baseState) return null;

    const restored = cloneState(baseState);
    // Đảm bảo chỉ còn các người chơi đang sống/kết nối làm chủ; chủ cũ chuyển sang AI
    const oldHostId = this.hostId;
    if (oldHostId && restored.players[oldHostId]) {
      const oldActorId = restored.players[oldHostId].actorId;
      delete restored.players[oldHostId];
      if (oldActorId && restored.actors[oldActorId]) {
        const isNight = restored.phase === 'night' || restored.phase === 'night30_m1' || restored.phase === 'night30';
        restored.actors[oldActorId].aiMode = isNight ? 'wait' : 'schedule';
      }
    }

    // T-045: `start_match` không gửi seed thật → lấy lại từ điểm lưu.
    const params: NewGameParams = this.matchParams ? { ...this.matchParams, seed: restored.seed } : {
      seed: restored.seed,
      mainActor: restored.mainActor,
      levelId: restored.levelId,
      mode: 'online',
      earsOn: restored.earsOn,
      players: Object.values(restored.players).map((p) => ({
        id: p.id,
        name: p.name,
        actorId: p.actorId ?? 'ti_sao',
      })),
    };

    this.closeAllPeerConnections();
    this.stopHostMigrationTimer();

    this.role = 'host';
    this.hostId = this.playerId;
    this.canClaimHost = false;
    this.hostLostAtMs = null;
    this.pauseState = { status: 'running', countdownMs: 0 };

    this.hostSession = new SimSession(params, restored);
    this.matchParams = params;
    this.matchStarted = true;
    this.lastPhaseSaved = restored.phase;

    this.sendWs({
      type: 'host_migrate',
      roomCode: this.roomCode,
      newHostId: this.playerId,
    });

    this.startHostLoops();
    this.events.onPauseChanged?.(this.pauseState);
    this.events.onHostMigrated?.(this.playerId);
    return this.hostSession;
  }

  /** Gửi gói kết thúc ván "Sự thật" cho mọi máy khách (lúc này mới mở toàn bộ sự thật). */
  broadcastEndingTruth(): EndingTruthPayload | null {
    if (this.role !== 'host' || !this.hostSession) return null;
    const st = this.hostSession.state;
    const truth: EndingTruthPayload = {
      chiDiemId: st.chiDiemId,
      privateDialogHaiLo: st.privateDialogHaiLo,
      flags: { ...st.flags },
      h3Confessor: st.h3Confessor,
      night30Outcome: st.night30Outcome,
      night30EscapedActors: [...st.night30EscapedActors],
      endingId: st.endingId,
      eavesdropMeter: st.eavesdropMeter,
    };
    for (const conn of this.peers.values()) {
      this.sendRelToGuest(conn, { type: 'ending_truth', truth });
    }
    return truth;
  }

  /* ------------------------------------------------------------------ */
  /* Vòng lặp Host (20 Hz sim bước từ scene, 15 Hz state, 5 Hz rel, wd) */
  /* ------------------------------------------------------------------ */

  /** Scene gọi ở mỗi frame trên host (hoặc tự động nếu dùng stepHost). */
  stepHostFrame(deltaMs: number): void {
    if (this.role !== 'host' || !this.hostSession) return;
    this.hostSession.update(deltaMs);
    if (this.hostSession.state.phase !== this.lastPhaseSaved) {
      this.captureAndBroadcastStageSave();
    }
    this.broadcastSafeCeilings(false, true);
  }

  private startHostLoops(): void {
    this.stopLoops();

    // 15 Hz snapshot trên kênh `state`
    this.stateTimerHandle = setInterval(() => {
      if (this.role !== 'host' || !this.hostSession) return;
      this.broadcastPublicSnapshots();
    }, NET_CONFIG.STATE_INTERVAL_MS);

    // 5 Hz `safeCeiling` 1 byte trên kênh `rel` + đồng bộ thông tin riêng khi cần
    this.rel5HzTimerHandle = setInterval(() => {
      if (this.role !== 'host' || !this.hostSession) return;
      this.broadcastSafeCeilings(false);
    }, NET_CONFIG.VOICE_REL_INTERVAL_MS);

    // Watchdog 100 ms kiểm tra: (a) voice 400 ms, (b) rớt mạng 10 000 ms -> AI thế chỗ
    this.watchdogTimerHandle = setInterval(() => {
      if (this.role !== 'host' || !this.hostSession) return;
      this.runHostWatchdog();
    }, 100);
  }

  private captureAndBroadcastStageSave(): void {
    if (!this.hostSession) return;
    const st = this.hostSession.state;
    this.lastPhaseSaved = st.phase;
    const cloned = cloneState(st);
    this.lastStageSave = { phase: st.phase, day: st.day, state: cloned };
    for (const conn of this.peers.values()) {
      this.sendRelToGuest(conn, {
        type: 'stage_save',
        phase: st.phase,
        day: st.day,
        state: cloned,
      });
    }
  }

  private broadcastPublicSnapshots(): void {
    if (!this.hostSession) return;
    const st = this.hostSession.state;
    for (const conn of this.peers.values()) {
      if (!conn.stateDc || conn.stateDc.readyState !== 'open') continue;
      const snap = buildPublicSnapshot(st, conn.peerId);
      const encoded = encodeSnapshot(snap);
      try {
        if (typeof encoded === 'string') {
          conn.stateDc.send(encoded);
        } else {
          conn.stateDc.send(encoded);
        }
      } catch {
        // Bỏ qua frame nếu buffer kênh state đầy
      }
      // Gửi thêm private_info nếu có sự kiện riêng mới kích hoạt
      this.sendRelToGuest(conn, {
        type: 'private_info',
        data: buildPrivatePlayerInfo(st, conn.peerId),
      });
    }
  }

  private broadcastSafeCeilings(force: boolean, onlyOnChange = false): void {
    if (!this.hostSession) return;
    const st = this.hostSession.state;
    for (const conn of this.peers.values()) {
      if (!conn.relDc || conn.relDc.readyState !== 'open') continue;
      const slot = st.players[conn.peerId];
      const actor = slot?.actorId ? st.actors[slot.actorId] : null;
      const raw: VoiceLevel = actor?.safeRaw ?? 1;
      const shown: VoiceLevel = actor?.safeCeiling ?? 1;
      const byte = encodeSafeCeilingByte(raw, shown)[0];
      if (onlyOnChange && !force && byte === conn.lastSentSafeByte) {
        continue;
      }
      conn.lastSentSafeByte = byte;
      try {
        conn.relDc.send(encodeSafeCeilingByte(raw, shown));
      } catch {
        // Kênh đang đóng
      }
    }
  }

  private runHostWatchdog(): void {
    if (!this.hostSession) return;
    const st = this.hostSession.state;
    const now = this.now();

    for (const conn of this.peers.values()) {
      const slot = st.players[conn.peerId];
      if (!slot) continue;

      // 1. Watchdog 400 ms voiceLevel -> ép 0 (§3.3, T-009)
      if (conn.connected && conn.lastVoicePacketAtMs > 0) {
        if (now - conn.lastVoicePacketAtMs > NET_CONFIG.VOICE_WATCHDOG_MS && slot.voiceLevel !== 0) {
          this.hostSession.enqueue({
            type: 'voice_level',
            playerId: conn.peerId,
            level: 0,
          });
        }
      }

      // 2. Rớt mạng quá 10 000 ms -> giải phóng slot tạm thời & trả nhân vật về AI (§2.4)
      if (!conn.connected && conn.disconnectedAtMs !== null && !conn.aiTakenOver) {
        if (now - conn.disconnectedAtMs >= NET_CONFIG.DISCONNECT_AI_TAKEOVER_MS) {
          conn.aiTakenOver = true;
          this.releaseDisconnectedPlayerToAi(conn.peerId);
          this.events.onPeerPresence?.({ peerId: conn.peerId, status: 'ai_takeover' });
        }
      }
    }
  }

  private releaseDisconnectedPlayerToAi(peerId: PlayerId): void {
    if (!this.hostSession) return;
    const st = this.hostSession.state;
    const slot = st.players[peerId];
    if (!slot) return;

    const heldId = slot.actorId;
    slot.actorId = null;
    slot.ready = true; // AI luôn sẵn sàng cho Đợi [T]
    slot.voiceLevel = 0;
    slot.input = { moveX: 0, moveY: 0, sneak: false, run: false, interact: false };

    if (heldId && st.actors[heldId]) {
      const isNight = st.phase === 'night' || st.phase === 'night30_m1' || st.phase === 'night30';
      st.actors[heldId].aiMode = isNight ? 'wait' : 'schedule';
      st.actors[heldId].followLeader = null;
    }

    this.syncReadyBroadcast();
  }

  private restoreRejoinedPlayer(peerId: PlayerId): void {
    if (!this.hostSession) return;
    const st = this.hostSession.state;
    const slot = st.players[peerId];
    if (!slot) return;

    // Tìm nhân vật gốc của người chơi này
    let originalActorId: ActorId | null = null;
    for (const aid of ACTOR_ORDER) {
      if (st.originalOwner[aid] === peerId) {
        originalActorId = aid;
        break;
      }
    }

    if (originalActorId) {
      // Nếu đồng đội khác đang mượn tạm nhân vật gốc -> trả đồng đội đó về nhân vật cũ hoặc chế độ xem
      for (const other of Object.values(st.players)) {
        if (other.id === peerId || other.actorId !== originalActorId) continue;
        const backup = this.borrowedBackupByPlayer.get(other.id) ?? null;
        this.borrowedBackupByPlayer.delete(other.id);
        const backupTaken =
          backup !== null &&
          Object.values(st.players).some((p) => p.id !== other.id && p.actorId === backup);
        other.actorId = backup && !backupTaken ? backup : null;
      }
      slot.actorId = originalActorId;
      slot.ready = false;
      st.actors[originalActorId].aiMode = 'schedule';
      st.actors[originalActorId].followLeader = null;
    }

    const conn = this.peers.get(peerId);
    if (conn) {
      conn.aiTakenOver = false;
      conn.disconnectedAtMs = null;
      if (this.matchParams) {
        this.sendRelToGuest(conn, { type: 'start_match', params: toGuestMatchParams(this.matchParams) });
      }
      if (this.lastStageSave) {
        this.sendRelToGuest(conn, {
          type: 'stage_save',
          phase: this.lastStageSave.phase,
          day: this.lastStageSave.day,
          state: this.lastStageSave.state,
        });
      }
      this.sendRelToGuest(conn, {
        type: 'private_info',
        data: buildPrivatePlayerInfo(st, peerId),
      });
      this.sendRelToGuest(conn, { type: 'pause_state', pause: this.pauseState });
      this.broadcastPublicSnapshots();
    }
    this.events.onPeerPresence?.({ peerId, status: 'rejoined' });
  }

  /* ------------------------------------------------------------------ */
  /* Xử lý thông điệp từ WebSocket & WebRTC Perfect Negotiation          */
  /* ------------------------------------------------------------------ */

  private handleWsMessage(raw: string): void {
    let msg: WsServerToClient;
    try {
      msg = JSON.parse(raw) as WsServerToClient;
    } catch {
      return;
    }

    switch (msg.type) {
      case 'room_created': {
        this.roomCode = msg.roomCode;
        this.hostId = msg.hostId;
        this.iceServers = msg.iceServers;
        this.events.onRoomCreated?.({ roomCode: msg.roomCode, hostId: msg.hostId });
        this.events.onLobbyChanged?.(this.getLobbyState());
        break;
      }
      case 'join_request': {
        this.events.onJoinRequest?.({
          roomCode: msg.roomCode,
          playerId: msg.playerId,
          name: msg.name,
        });
        break;
      }
      case 'joined': {
        this.roomCode = msg.roomCode;
        this.hostId = msg.hostId;
        this.iceServers = msg.iceServers;
        this.lobbyPeers.clear();
        for (const p of msg.peers) {
          this.lobbyPeers.set(p.playerId, {
            playerId: p.playerId,
            name: p.name,
            connected: p.connected,
            leftExternalCall: p.leftExternalCall,
            ready: p.ready,
          });
        }
        this.stopHostMigrationTimer();
        this.ensurePeerConnection(msg.hostId, msg.hostId);
        this.startGuestLoops();
        // T-029: nối âm thanh tới mọi người đang ở phòng (kể cả chủ phòng). Vào lại = kết nối cũ đã chết → tạo mới.
        for (const p of msg.peers) {
          if (p.connected && p.playerId !== this.playerId) this.audioMesh.peerJoined(p.playerId);
        }
        this.events.onJoined?.({
          roomCode: msg.roomCode,
          hostId: msg.hostId,
          reconnected: msg.reconnected,
        });
        this.events.onLobbyChanged?.(this.getLobbyState());
        break;
      }
      case 'join_rejected': {
        this.events.onJoinRejected?.(msg.reason ?? 'Yêu cầu vào phòng bị từ chối.');
        break;
      }
      case 'peer_joined': {
        const existingLobby = this.lobbyPeers.get(msg.playerId);
        this.lobbyPeers.set(msg.playerId, {
          playerId: msg.playerId,
          name: msg.name,
          connected: true,
          leftExternalCall: existingLobby?.leftExternalCall ?? false,
          ready: existingLobby?.ready ?? false,
        });
        // T-029: mọi máy (chủ phòng lẫn khách) nối âm thanh tới người mới / người vào lại.
        this.audioMesh.peerJoined(msg.playerId);

        if (this.role === 'host') {
          this.ensurePeerConnection(msg.playerId, msg.name);
          this.broadcastLobbyState();
          if (msg.reconnected && this.matchStarted) {
            this.restoreRejoinedPlayer(msg.playerId);
          }
        }
        this.events.onLobbyChanged?.(this.getLobbyState());
        break;
      }
      case 'peer_disconnected': {
        const lp = this.lobbyPeers.get(msg.playerId);
        if (lp) lp.connected = false;
        // T-029: không còn báo hiệu thì không thương lượng / ICE restart được → đóng kết nối âm thanh; vào lại sẽ nối mới.
        this.audioMesh.peerLeft(msg.playerId);
        const conn = this.peers.get(msg.playerId);
        if (conn) {
          conn.connected = false;
          conn.disconnectedAtMs = conn.disconnectedAtMs ?? this.now();
        }
        this.events.onPeerPresence?.({ peerId: msg.playerId, status: 'disconnected' });
        if (this.role === 'host') {
          this.broadcastLobbyState();
        }
        this.events.onLobbyChanged?.(this.getLobbyState());
        break;
      }
      case 'host_disconnected': {
        if (this.role === 'guest') {
          this.startHostMigrationCountdown();
        }
        break;
      }
      case 'host_migrated': {
        this.hostId = msg.newHostId;
        this.lobbyPeers.clear();
        for (const p of msg.peers) {
          this.lobbyPeers.set(p.playerId, {
            playerId: p.playerId,
            name: p.name,
            connected: p.connected,
            leftExternalCall: p.leftExternalCall,
            ready: p.ready,
          });
        }
        if (msg.newHostId !== this.playerId) {
          this.closeAllPeerConnections();
          this.stopHostMigrationTimer();
          this.role = 'guest';
          this.canClaimHost = false;
          this.pauseState = { status: 'running', countdownMs: 0 };
          this.ensurePeerConnection(msg.newHostId, msg.newHostId);
          this.startGuestLoops();
        } else {
          for (const p of msg.peers) {
            if (p.playerId !== this.playerId && p.connected) {
              this.ensurePeerConnection(p.playerId, p.name);
            }
          }
        }
        // T-029: lưới âm thanh không phụ thuộc vai — chỉ đồng bộ thành viên (không đóng kết nối đang chạy).
        this.audioMesh.syncMembers(msg.peers);
        this.events.onHostMigrated?.(msg.newHostId);
        this.events.onLobbyChanged?.(this.getLobbyState());
        break;
      }
      case 'signal': {
        if (msg.payload && msg.payload.channel === 'audio') {
          void this.audioMesh.handleSignal(msg.from, msg.payload);
        } else {
          void this.handleIncomingSignal(msg.from, msg.payload);
        }
        break;
      }
      case 'error': {
        this.events.onError?.(msg.code, msg.message);
        break;
      }
      case 'pong':
        break;
    }
  }

  private ensurePeerConnection(peerId: PlayerId, name: string): RemotePeerConn {
    const existing = this.peers.get(peerId);
    if (existing) {
      existing.name = name;
      return existing;
    }

    const pc = this.rtcFactory(this.rtcConfig());
    // Perfect negotiation: bên polite = playerId nhỏ hơn theo thứ tự từ điển (§2.1)
    const polite = this.playerId < peerId;

    const stateDc = pc.createDataChannel('state', {
      ordered: false,
      maxRetransmits: 0,
      negotiated: true,
      id: 0,
    });
    const relDc = pc.createDataChannel('rel', {
      ordered: true,
      negotiated: true,
      id: 1,
    });

    const conn: RemotePeerConn = {
      peerId,
      name,
      pc,
      stateDc,
      relDc,
      polite,
      makingOffer: false,
      ignoreOffer: false,
      isSettingRemoteAnswerPending: false,
      connected: false,
      disconnectedAtMs: null,
      aiTakenOver: false,
      lastVoicePacketAtMs: 0,
      lastSentSafeByte: -1,
      lastIceRestartAtMs: 0,
    };
    this.peers.set(peerId, conn);

    this.wireDataChannel(conn, stateDc, 'state');
    this.wireDataChannel(conn, relDc, 'rel');
    // T-029: kết nối dữ liệu KHÔNG mang âm thanh — giọng đi lưới riêng (`audioMesh`), kể cả giữa khách và chủ phòng.
    pc.ondatachannel = (ev) => {
      if (ev.channel.label === 'state') {
        conn.stateDc = ev.channel;
        this.wireDataChannel(conn, ev.channel, 'state');
      } else if (ev.channel.label === 'rel') {
        conn.relDc = ev.channel;
        this.wireDataChannel(conn, ev.channel, 'rel');
      }
    };

    pc.onnegotiationneeded = async () => {
      try {
        conn.makingOffer = true;
        await pc.setLocalDescription();
        this.sendWs({
          type: 'signal',
          roomCode: this.roomCode,
          to: peerId,
          payload: { description: pc.localDescription ?? undefined, channel: 'data' },
        });
      } catch {
        // Bỏ qua xung đột khi đang đóng
      } finally {
        conn.makingOffer = false;
      }
    };

    pc.onicecandidate = (ev) => {
      this.sendWs({
        type: 'signal',
        roomCode: this.roomCode,
        to: peerId,
        payload: { candidate: ev.candidate ? ev.candidate.toJSON() : null, channel: 'data' },
      });
    };

    pc.oniceconnectionstatechange = () => {
      const st = pc.iceConnectionState;
      if (st === 'connected' || st === 'completed') {
        conn.connected = true;
        conn.disconnectedAtMs = null;
        if (this.role === 'host' && conn.aiTakenOver && this.matchStarted) {
          this.restoreRejoinedPlayer(peerId);
        }
        // T-029: lúc kết nối dữ liệu chập chờn, scene có thể đã gỡ luồng giọng (onPeerPresence 'disconnected') dù lưới âm thanh
        // vẫn chạy → bắn lại luồng đang có để scene gắn lại.
        const audio = this.remoteAudioStreams.get(peerId);
        if (audio) this.events.onRemoteAudioStream?.({ peerId, stream: audio });
        void this.measureStatsFor(conn);
      } else if (st === 'disconnected') {
        conn.connected = false;
        conn.disconnectedAtMs = conn.disconnectedAtMs ?? this.now();
        this.events.onPeerPresence?.({ peerId, status: 'disconnected' });
        this.tryIceRestart(conn);
      } else if (st === 'failed') {
        conn.connected = false;
        conn.disconnectedAtMs = conn.disconnectedAtMs ?? this.now();
        this.tryIceRestart(conn);
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        conn.connected = true;
        conn.disconnectedAtMs = null;
        void this.measureStatsFor(conn);
      }
    };

    return conn;
  }

  private async handleIncomingSignal(fromId: PlayerId, payload: RtcSignalPayload): Promise<void> {
    const conn = this.ensurePeerConnection(fromId, this.lobbyPeers.get(fromId)?.name ?? fromId);
    const pc = conn.pc;

    try {
      if (payload.description) {
        const readyForOffer =
          !conn.makingOffer &&
          (pc.signalingState === 'stable' || conn.isSettingRemoteAnswerPending);
        const offerCollision = payload.description.type === 'offer' && !readyForOffer;
        conn.ignoreOffer = !conn.polite && offerCollision;
        if (conn.ignoreOffer) return;

        conn.isSettingRemoteAnswerPending = payload.description.type === 'answer';
        await pc.setRemoteDescription(payload.description);
        conn.isSettingRemoteAnswerPending = false;

        if (payload.description.type === 'offer') {
          await pc.setLocalDescription();
          this.sendWs({
            type: 'signal',
            roomCode: this.roomCode,
            to: fromId,
            payload: { description: pc.localDescription ?? undefined, channel: 'data' },
          });
        }
      } else if (payload.candidate !== undefined) {
        try {
          await pc.addIceCandidate(payload.candidate ?? null);
        } catch (err) {
          if (!conn.ignoreOffer) throw err;
        }
      }
    } catch {
      // Lỗi signaling thoáng qua sẽ tự phục hồi qua ICE restart
    }
  }

  private tryIceRestart(conn: RemotePeerConn): void {
    const now = this.now();
    if (now - conn.lastIceRestartAtMs < 3000) return;
    conn.lastIceRestartAtMs = now;
    try {
      if (typeof conn.pc.restartIce === 'function') {
        conn.pc.restartIce();
      }
    } catch {
      // Bỏ qua nếu PC đã đóng
    }
  }

  private async measureStatsFor(conn: RemotePeerConn): Promise<void> {
    const measured = await readConnectionNatStats(conn.pc, conn.peerId, this.relayForced, this.now());
    if (!measured) return;
    this.natStats.set(conn.peerId, measured);
    this.events.onNatStats?.(measured);
  }

  private wireDataChannel(conn: RemotePeerConn, dc: RTCDataChannel, kind: 'state' | 'rel'): void {
    dc.binaryType = 'arraybuffer';
    dc.onopen = () => {
      conn.connected = true;
      conn.disconnectedAtMs = null;
      if (this.role === 'host' && kind === 'rel') {
        this.sendRelToGuest(conn, { type: 'lobby_state', state: this.getLobbyState() });
        if (this.matchStarted && this.hostSession) {
          if (conn.aiTakenOver) {
            this.restoreRejoinedPlayer(conn.peerId);
          } else if (this.matchParams) {
            this.sendRelToGuest(conn, { type: 'start_match', params: toGuestMatchParams(this.matchParams) });
            this.sendRelToGuest(conn, {
              type: 'private_info',
              data: buildPrivatePlayerInfo(this.hostSession.state, conn.peerId),
            });
          }
        }
      } else if (this.role === 'guest' && kind === 'rel' && !this.matchStarted) {
        this.sendRelToHost({ type: 'lobby_left_external_call', left: this.myLeftExternalCall });
      }
    };

    dc.onmessage = (ev) => {
      if (kind === 'state') {
        if (this.role === 'guest') {
          this.handleIncomingStateSnapshot(ev.data as string | ArrayBuffer | ArrayBufferView);
        }
        return;
      }
      this.handleIncomingRelMessage(conn, ev.data);
    };
  }

  /* ------------------------------------------------------------------ */
  /* Xử lý gói đến trên kênh `state` & `rel`                            */
  /* ------------------------------------------------------------------ */

  private handleIncomingStateSnapshot(raw: string | ArrayBuffer | ArrayBufferView): void {
    let snap: PublicSnapshot;
    try {
      snap = decodeSnapshot(raw);
    } catch {
      return;
    }

    if (!this.localState) {
      // Khởi tạo khung GameState nếu snapshot đến trước `start_match`
      return;
    }

    applySnapshotToLocalState(this.localState, snap, this.localPrivateInfo);
    const myActorId = this.localState.players[this.playerId]?.actorId ?? null;
    const report = this.predictor.reconcile(snap, myActorId, this.localState);
    this.interpolator.pushSnapshot(snap, this.now());
    this.events.onSnapshot?.(snap, report);
  }

  private handleIncomingRelMessage(conn: RemotePeerConn, data: unknown): void {
    // 1 byte nhị phân: voice_level (Khách -> Chủ) hoặc safeCeiling (Chủ -> Khách)
    if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
      const u8 =
        data instanceof ArrayBuffer
          ? new Uint8Array(data)
          : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
      if (u8.byteLength === 1) {
        if (this.role === 'host') {
          this.handleGuestVoiceByte(conn, u8[0]);
        } else if (this.role === 'guest') {
          const decoded = decodeSafeCeilingByte(u8[0]);
          this.latestSafeCeiling = decoded;
          this.events.onSafeCeiling?.(decoded);
        }
      }
      return;
    }

    if (typeof data !== 'string') return;
    // T-028: tin lớn (vd. stage_save) đến thành nhiều mảnh — ghép lại trước khi parse.
    let json = data;
    if (isChunkPacket(data)) {
      if (!conn.relChunks) {
        conn.relChunks = new ChunkReassembler({
          now: this.now,
          maxTotalChars:
            this.role === 'host' ? NET_CONFIG.CHUNK_MAX_TOTAL_CHARS_FROM_GUEST : NET_CONFIG.CHUNK_MAX_TOTAL_CHARS,
        });
      }
      const fed = conn.relChunks.feed(data);
      if (fed.kind !== 'complete') return;
      json = fed.json;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      return;
    }

    if (this.role === 'host') {
      this.handleGuestRelJson(conn, parsed as RelGuestToHost);
    } else if (this.role === 'guest') {
      this.handleHostRelJson(parsed as RelHostToGuest);
    }
  }

  private handleGuestVoiceByte(conn: RemotePeerConn, byte: number): void {
    if (!this.hostSession) return;
    conn.lastVoicePacketAtMs = this.now();
    const level = decodeVoiceLevelByte(byte);
    const slot = this.hostSession.state.players[conn.peerId];
    if (slot && slot.voiceLevel !== level) {
      this.hostSession.enqueue({
        type: 'voice_level',
        playerId: conn.peerId,
        level,
      });
    }
  }

  private handleGuestRelJson(conn: RemotePeerConn, msg: RelGuestToHost): void {
    // T-018: JSON của khách là dữ liệu không tin cậy — `null`/số/mảng không được làm host ném lỗi.
    if (typeof msg !== 'object' || msg === null || Array.isArray(msg)) return;
    switch (msg.type) {
      case 'lobby_left_external_call': {
        const lp = this.lobbyPeers.get(conn.peerId);
        if (lp) lp.leftExternalCall = Boolean(msg.left);
        this.broadcastLobbyState();
        break;
      }
      case 'ready': {
        if (!this.hostSession) return;
        const slot = this.hostSession.state.players[conn.peerId];
        if (!slot) return;
        const want = Boolean(msg.ready);
        if (slot.ready !== want) {
          this.hostSession.enqueue({ type: 'skip_phase', playerId: conn.peerId });
        }
        this.syncReadyBroadcast();
        break;
      }
      case 'pause_action': {
        if (msg.action === 'request_pause') {
          const name = typeof msg.actorName === 'string' ? msg.actorName.slice(0, 32) : conn.name;
          this.schedulePause(conn.peerId, name);
        } else if (msg.action === 'resume') {
          this.startResumeCountdown();
        }
        break;
      }
      case 'cmd': {
        this.handleValidatedGuestCommand(conn, msg.command);
        break;
      }
      case 'ping_rtt': {
        if (typeof msg.t === 'number' && Number.isFinite(msg.t)) {
          this.sendRelToGuest(conn, { type: 'pong_rtt', t: msg.t });
        }
        break;
      }
    }
  }

  /**
   * Kiểm duyệt lệnh từ khách trên Host (§2.2, §2.3, T-018):
   * - Giới hạn tốc độ lệnh theo từng khách (thùng token NET_CONFIG.GUEST_CMD_RATE_*).
   * - `validateGuestCommand`: kiểm kiểu + miền mọi trường, chặn lệnh chỉ-chủ-phòng (debug, set_ears_on),
   *   chặn giả mạo playerId, chặn chọn thay nhân vật người khác, bỏ lệnh trùng/cũ. Lệnh được dựng lại sạch.
   * - Từ chối = bỏ lệnh + log (gộp theo NET_CONFIG.GUEST_REJECT_LOG_INTERVAL_MS), không bao giờ ném lỗi.
   * - Nếu `input` đến muộn > 250 ms -> giữ nút tương tác/rời rạc, bỏ vector di chuyển cũ.
   */
  handleValidatedGuestCommand(conn: RemotePeerConn | { peerId: PlayerId; relDc?: RTCDataChannel | null }, rawCmd: unknown): boolean {
    if (!this.hostSession) return false;
    const peerId = conn.peerId;
    const rawSeq = (rawCmd as { seq?: unknown } | null)?.seq;
    const seqForReply = typeof rawSeq === 'number' && Number.isFinite(rawSeq) ? rawSeq : -1;

    if (!this.guestCmdRate.allow(peerId, this.now())) {
      this.reportGuestReject(conn, seqForReply, 'Gửi lệnh quá nhanh — bỏ bớt.');
      return false;
    }

    const verdict = validateGuestCommand(rawCmd, { peerId, state: this.hostSession.state });
    if (!verdict.ok) {
      // Lệnh trùng/cũ là chuyện mạng bình thường, bỏ im lặng.
      if (verdict.code !== 'stale') this.reportGuestReject(conn, seqForReply, verdict.reason);
      return false;
    }

    const slot = this.hostSession.state.players[peerId];
    let cmd = verdict.command;
    if (cmd.type === 'input') {
      const delayMs = (this.hostSession.state.tick - cmd.tick) * TICK_MS;
      if (delayMs > NET_CONFIG.HOST_LATE_INPUT_MS) {
        // Quá 250 ms: giữ thay đổi nút tương tác/rời rạc, bỏ phần vector di chuyển cũ (§2.3)
        const trimmedInput: HeldInput = {
          moveX: 0,
          moveY: 0,
          sneak: cmd.input.sneak,
          run: cmd.input.run,
          interact: cmd.input.interact,
        };
        cmd = { ...cmd, input: trimmedInput };
      }
    } else if (cmd.type === 'switch_actor') {
      // Nếu khách mượn nhân vật gốc của một người đang rớt mạng -> nhớ lại để trả khi họ vào lại
      const targetOriginalOwner = this.hostSession.state.originalOwner[cmd.actorId];
      if (targetOriginalOwner && targetOriginalOwner !== peerId) {
        this.borrowedBackupByPlayer.set(peerId, slot.actorId);
      } else {
        this.borrowedBackupByPlayer.delete(peerId);
      }
    }

    this.hostSession.receive(cmd);
    return true;
  }

  /** T-018: báo từ chối lệnh khách (console + onSecurityReject + cmd_rejected), gộp theo cửa sổ thời gian. */
  private reportGuestReject(
    conn: RemotePeerConn | { peerId: PlayerId; relDc?: RTCDataChannel | null },
    seq: number,
    reason: string
  ): void {
    const peerId = conn.peerId;
    const suppressed = this.guestRejectLog.shouldEmit(peerId, this.now());
    if (suppressed < 0) return;
    const fullReason = suppressed > 0 ? `${reason} (+${suppressed} lệnh bị từ chối trước đó)` : reason;
    console.warn(`[net] Từ chối lệnh của ${peerId}: ${fullReason}`);
    if ('relDc' in conn && conn.relDc?.readyState === 'open') {
      this.sendRelToGuest(conn as RemotePeerConn, { type: 'cmd_rejected', seq, reason: fullReason });
    }
    this.events.onSecurityReject?.({ peerId, reason: fullReason });
  }

  private handleHostRelJson(msg: RelHostToGuest): void {
    switch (msg.type) {
      case 'lobby_state': {
        this.earsOn = msg.state.earsOn;
        this.lobbyPeers.clear();
        for (const p of msg.state.peers) {
          this.lobbyPeers.set(p.playerId, {
            playerId: p.playerId,
            name: p.name,
            connected: p.connected,
            leftExternalCall: p.leftExternalCall,
            ready: p.ready,
          });
        }
        this.events.onLobbyChanged?.(msg.state);
        break;
      }
      case 'start_match': {
        this.matchParams = msg.params;
        this.matchStarted = true;
        const tempSession = new SimSession(msg.params);
        this.localState = tempSession.state;
        this.predictor.reset(this.localState.players[this.playerId]?.actorId
          ? (this.localState.actors[this.localState.players[this.playerId].actorId!] as unknown as PublicSnapshot['actors'][ActorId])
          : null);
        this.interpolator.clear();
        this.events.onMatchStarted?.(msg.params, this.localState);
        break;
      }
      case 'private_info': {
        if (msg.data.playerId === this.playerId) {
          this.localPrivateInfo = msg.data;
          if (this.localState) {
            if (msg.data.haiLoPrivate) this.localState.haiLoPrivate = { ...msg.data.haiLoPrivate };
            if (msg.data.privateDialogHaiLo !== undefined) {
              this.localState.privateDialogHaiLo = msg.data.privateDialogHaiLo;
            }
            if (msg.data.bepKhai !== undefined) {
              this.localState.flags.bep_khai = msg.data.bepKhai;
            }
            if (msg.data.utRecognizedSuspect !== undefined) {
              this.localState.utRecognizedSuspect = msg.data.utRecognizedSuspect;
            }
          }
          this.events.onPrivateInfo?.(msg.data);
        }
        break;
      }
      case 'stage_save': {
        this.lastStageSave = { phase: msg.phase, day: msg.day, state: msg.state };
        break;
      }
      case 'pause_state': {
        this.pauseState = { ...msg.pause };
        this.events.onPauseChanged?.(this.pauseState);
        break;
      }
      case 'ready_state': {
        this.events.onReadyChanged?.({
          readyByPlayer: msg.readyByPlayer,
          pendingNames: msg.pendingNames,
        });
        break;
      }
      case 'ending_truth': {
        this.events.onEndingTruth?.(msg.truth);
        break;
      }
      case 'cmd_rejected': {
        this.events.onSecurityReject?.({ peerId: this.hostId, reason: msg.reason });
        break;
      }
      case 'pong_rtt':
        break;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Tạm vắng tab ẩn, Tạm nghỉ 2000 ms, Đợi [T], Chuyển chủ phòng 60 s  */
  /* ------------------------------------------------------------------ */

  private installVisibilityListener(): void {
    if (typeof document === 'undefined') return;
    this.visibilityListener = () => {
      if (this.role !== 'host' || !this.hostSession) return;
      if (document.visibilityState === 'hidden') {
        this.clearPauseTimers();
        this.hostSession.paused = true;
        this.pauseState = {
          status: 'host_away',
          byPlayerId: this.playerId,
          byName: this.playerName,
          reason: 'Chủ phòng tạm vắng',
          countdownMs: 0,
        };
        this.broadcastPauseState();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityListener);
  }

  private schedulePause(byPlayerId: PlayerId, byName: string): void {
    if (!this.hostSession) return;
    this.clearPauseTimers();
    this.pauseState = {
      status: 'pause_pending',
      byPlayerId,
      byName,
      reason: `${byName} xin tạm nghỉ`,
      countdownMs: NET_CONFIG.ESC_PAUSE_DELAY_MS,
    };
    this.broadcastPauseState();

    this.pauseTimerHandle = setTimeout(() => {
      if (!this.hostSession || this.destroyed) return;
      this.hostSession.paused = true;
      this.pauseState = {
        status: 'paused',
        byPlayerId,
        byName,
        reason: `${byName} xin tạm nghỉ`,
        countdownMs: 0,
      };
      this.broadcastPauseState();
    }, NET_CONFIG.ESC_PAUSE_DELAY_MS);
  }

  private startResumeCountdown(): void {
    if (!this.hostSession) return;
    this.clearPauseTimers();
    let remaining: number = NET_CONFIG.RESUME_COUNTDOWN_MS;
    this.pauseState = {
      status: 'resuming',
      reason: 'Chuẩn bị tiếp tục',
      countdownMs: remaining,
    };
    this.broadcastPauseState();

    this.resumeIntervalHandle = setInterval(() => {
      if (!this.hostSession || this.destroyed) {
        this.clearPauseTimers();
        return;
      }
      remaining = Math.max(0, remaining - 1000);
      if (remaining === 0) {
        this.clearPauseTimers();
        this.hostSession.paused = false;
        this.pauseState = { status: 'running', countdownMs: 0 };
        this.broadcastPauseState();
      } else {
        this.pauseState = {
          status: 'resuming',
          reason: 'Chuẩn bị tiếp tục',
          countdownMs: remaining,
        };
        this.broadcastPauseState();
      }
    }, 1000);
  }

  private startHostMigrationCountdown(): void {
    if (this.hostMigrateIntervalHandle) return;
    this.hostLostAtMs = this.now();
    this.canClaimHost = false;
    this.pauseState = {
      status: 'host_lost',
      reason: 'Chủ phòng mất kết nối',
      countdownMs: NET_CONFIG.HOST_MIGRATE_WAIT_MS,
    };
    this.events.onPauseChanged?.(this.pauseState);
    this.events.onHostMigrationReady?.(false, NET_CONFIG.HOST_MIGRATE_WAIT_MS);

    this.hostMigrateIntervalHandle = setInterval(() => {
      if (this.destroyed || this.hostLostAtMs === null) {
        this.stopHostMigrationTimer();
        return;
      }
      const elapsed = this.now() - this.hostLostAtMs;
      const remain = Math.max(0, NET_CONFIG.HOST_MIGRATE_WAIT_MS - elapsed);
      this.pauseState = {
        status: 'host_lost',
        reason: 'Chủ phòng mất kết nối',
        countdownMs: remain,
      };
      this.events.onPauseChanged?.(this.pauseState);
      if (remain <= 0) {
        this.canClaimHost = true;
        this.stopHostMigrationTimer();
        this.events.onHostMigrationReady?.(true, 0);
      } else {
        this.events.onHostMigrationReady?.(false, remain);
      }
    }, 500);
  }

  private syncReadyBroadcast(): void {
    if (!this.hostSession) return;
    const readyByPlayer: Record<PlayerId, boolean> = {};
    const pendingNames: string[] = [];
    for (const p of Object.values(this.hostSession.state.players)) {
      const conn = this.peers.get(p.id);
      const isConnectedHuman = p.id === this.playerId || (conn ? conn.connected : false);
      // AI hoặc slot mất kết nối luôn Sẵn sàng (§2.4)
      const effectiveReady = !isConnectedHuman || p.ready;
      readyByPlayer[p.id] = effectiveReady;
      if (!effectiveReady) pendingNames.push(p.name);
    }
    for (const conn of this.peers.values()) {
      this.sendRelToGuest(conn, {
        type: 'ready_state',
        readyByPlayer,
        pendingNames,
      });
    }
    this.events.onReadyChanged?.({ readyByPlayer, pendingNames });
  }

  private broadcastPauseState(): void {
    for (const conn of this.peers.values()) {
      this.sendRelToGuest(conn, { type: 'pause_state', pause: this.pauseState });
    }
    this.events.onPauseChanged?.(this.pauseState);
  }

  private broadcastLobbyState(): void {
    const lobby = this.getLobbyState();
    for (const conn of this.peers.values()) {
      this.sendRelToGuest(conn, { type: 'lobby_state', state: lobby });
    }
    this.events.onLobbyChanged?.(lobby);
  }

  private sendRelToGuest(conn: RemotePeerConn, msg: RelHostToGuest): void {
    if (!conn.relDc || conn.relDc.readyState !== 'open') return;
    this.sendRelJson(conn.relDc, JSON.stringify(msg));
  }

  private sendRelToHost(msg: RelGuestToHost): void {
    const hostConn = this.peers.get(this.hostId);
    if (!hostConn?.relDc || hostConn.relDc.readyState !== 'open') return;
    this.sendRelJson(hostConn.relDc, JSON.stringify(msg));
  }

  /**
   * T-028: gửi 1 tin JSON trên kênh `rel`; tin > `MAX_DC_BYTES` byte UTF-8 được chia mảnh (mỗi mảnh < `MAX_DC_BYTES`).
   * Kênh tin cậy & có thứ tự nên các mảnh tới đúng thứ tự; bên nhận ghép bằng `ChunkReassembler`.
   */
  private sendRelJson(dc: RTCDataChannel, json: string): void {
    this.relChunkSeq = (this.relChunkSeq + 1) % 1_000_000_000;
    const packets = splitRelMessage(json, this.relChunkSeq);
    if (packets.length === 0) {
      console.warn(`[net] Bỏ tin rel quá lớn (${json.length} ký tự).`);
      return;
    }
    try {
      for (const p of packets) dc.send(p);
    } catch {
      // Kênh rel đang đóng
    }
  }

  private sendVoiceByteToHost(level: VoiceLevel): void {
    const hostConn = this.peers.get(this.hostId);
    if (!hostConn?.relDc || hostConn.relDc.readyState !== 'open') return;
    try {
      hostConn.relDc.send(encodeVoiceLevelByte(level));
      this.lastSentVoiceLevel = level;
      this.lastSentVoiceAtMs = this.now();
    } catch {
      // Kênh rel đang đóng
    }
  }

  private startGuestLoops(): void {
    this.stopLoops();
    // Gửi voice_level 1 byte 5 Hz + ngay khi đổi
    this.rel5HzTimerHandle = setInterval(() => {
      if (this.role !== 'guest') return;
      const now = this.now();
      if (
        this.localVoiceLevel !== this.lastSentVoiceLevel ||
        now - this.lastSentVoiceAtMs >= NET_CONFIG.VOICE_REL_INTERVAL_MS
      ) {
        this.sendVoiceByteToHost(this.localVoiceLevel);
      }
    }, NET_CONFIG.VOICE_REL_INTERVAL_MS);
  }

  private startWsHeartbeat(): void {
    if (this.wsHeartbeatHandle) clearInterval(this.wsHeartbeatHandle);
    this.wsHeartbeatHandle = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.sendWs({ type: 'ping', t: this.now() });
      }
    }, NET_CONFIG.WS_HEARTBEAT_MS);
  }

  getLatestSafeCeiling(): { safeRaw: VoiceLevel; safeShown: VoiceLevel } {
    return this.latestSafeCeiling;
  }

  /* ------------------------------------------------------------------ */
  /* Dọn dẹp toàn bộ timer/listener/socket khi đổi scene                 */
  /* ------------------------------------------------------------------ */

  private clearPauseTimers(): void {
    if (this.pauseTimerHandle) {
      clearTimeout(this.pauseTimerHandle);
      this.pauseTimerHandle = null;
    }
    if (this.resumeIntervalHandle) {
      clearInterval(this.resumeIntervalHandle);
      this.resumeIntervalHandle = null;
    }
  }

  private stopHostMigrationTimer(): void {
    if (this.hostMigrateIntervalHandle) {
      clearInterval(this.hostMigrateIntervalHandle);
      this.hostMigrateIntervalHandle = null;
    }
  }

  private stopLoops(): void {
    if (this.stateTimerHandle) {
      clearInterval(this.stateTimerHandle);
      this.stateTimerHandle = null;
    }
    if (this.rel5HzTimerHandle) {
      clearInterval(this.rel5HzTimerHandle);
      this.rel5HzTimerHandle = null;
    }
    if (this.watchdogTimerHandle) {
      clearInterval(this.watchdogTimerHandle);
      this.watchdogTimerHandle = null;
    }
  }

  private closeAllPeerConnections(): void {
    for (const conn of this.peers.values()) {
      try {
        conn.stateDc?.close();
      } catch {
        // ignore
      }
      try {
        conn.relDc?.close();
      } catch {
        // ignore
      }
      try {
        conn.pc.close();
      } catch {
        // ignore
      }
    }
    this.peers.clear();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopLoops();
    this.clearPauseTimers();
    this.stopHostMigrationTimer();

    if (this.wsHeartbeatHandle) {
      clearInterval(this.wsHeartbeatHandle);
      this.wsHeartbeatHandle = null;
    }

    if (this.visibilityListener && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityListener);
      this.visibilityListener = null;
    }

    if (this.roomCode && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendWs({ type: 'leave_room', roomCode: this.roomCode, playerId: this.playerId });
    }
    this.closeAllPeerConnections();
    this.audioMesh.close();
    this.remoteAudioStreams.clear();

    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}
