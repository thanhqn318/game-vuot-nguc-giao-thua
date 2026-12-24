import { PlayerId } from '../sim/types';
import { RtcSignalPayload } from './protocol';

/**
 * T-029 — Lưới âm thanh đầy đủ giữa MỌI cặp người chơi (docs/TECH.md §9, §10.1; studio/tech/voice-netcode-feasibility.md).
 *
 * - Dữ liệu game vẫn hình sao qua chủ phòng (kết nối `PeerSession.peers`, chỉ có DataChannel).
 * - Âm thanh: mỗi cặp người chơi một `RTCPeerConnection` RIÊNG, chỉ có audio (không DataChannel), nối thẳng P2P.
 *   Vì không phụ thuộc vai, đổi chủ phòng không đụng tới lưới âm thanh; khách ↔ khách nghe nhau như khách ↔ chủ phòng.
 * - Báo hiệu qua máy chủ báo hiệu sẵn có (tin `signal`, `payload.channel = 'audio'`). Máy chủ chỉ chuyển SDP/ICE,
 *   **không** nhận âm thanh. Không ghi âm.
 * - Perfect negotiation như kết nối dữ liệu: bên polite = `playerId` nhỏ hơn. Bên nào có mic thì bên đó mời; chưa ai có mic
 *   thì chưa thương lượng (không có gì để gửi). Bật mic sau (sau đồng thuận) → `addTrack` → thương lượng lại.
 *   Đổi mic (luồng mới) → `replaceTrack`, không thương lượng lại.
 * - Thành viên lấy từ máy chủ báo hiệu (`joined`, `peer_joined`, `peer_disconnected`, `host_migrated`):
 *   vào sau → mọi người tạo kết nối tới người mới; vào lại → đóng kết nối cũ, tạo mới; rời / mất kết nối → đóng.
 * - Xử lý theo người nói (khoảng cách, tường, nén, trần −3 dBFS) KHÔNG nằm ở đây: luồng nhận được giao cho
 *   `ProximityVoice.attachRemoteStream(peerId, stream)` như trước (qua `PeerSession` sự kiện `onRemoteAudioStream`).
 */

export interface AudioMeshDeps {
  selfId: PlayerId;
  rtcFactory: (config: RTCConfiguration) => RTCPeerConnection;
  /** Cấu hình ICE hiện tại (máy chủ STUN/TURN từ máy chủ báo hiệu, `?relay=1`). */
  rtcConfig: () => RTCConfiguration;
  /** Gửi tin báo hiệu tới một người (PeerSession → WebSocket `signal`). */
  sendSignal: (to: PlayerId, payload: RtcSignalPayload) => void;
  onRemoteStream: (peerId: PlayerId, stream: MediaStream) => void;
  onRemoteStreamEnded: (peerId: PlayerId) => void;
  now: () => number;
  /** Sửa SDP Opus (DTX, 32 kbps, mono, 20 ms) — dùng chung với kết nối dữ liệu. */
  mungeSdp?: (desc: RTCSessionDescription | null) => RTCSessionDescriptionInit | undefined;
}

export interface AudioMeshMember {
  playerId: PlayerId;
  connected: boolean;
}

interface AudioPeer {
  peerId: PlayerId;
  pc: RTCPeerConnection;
  polite: boolean;
  makingOffer: boolean;
  ignoreOffer: boolean;
  isSettingRemoteAnswerPending: boolean;
  iceConnected: boolean;
  sender: RTCRtpSender | null;
  remoteStream: MediaStream | null;
  lastIceRestartAtMs: number;
  closed: boolean;
}

/** Thông tin chẩn đoán cho test / HUD gỡ rối (không chứa dữ liệu âm thanh). */
export interface AudioMeshPeerInfo {
  peerId: PlayerId;
  polite: boolean;
  iceConnected: boolean;
  sending: boolean;
  receiving: boolean;
  signalingState: string;
}

const ICE_RESTART_MIN_GAP_MS = 3000;

export class AudioMesh {
  private readonly peers = new Map<PlayerId, AudioPeer>();
  private localStream: MediaStream | null = null;
  private closedAll = false;

  constructor(private readonly deps: AudioMeshDeps) {}

  /** Luồng mic cục bộ (chỉ có sau khi người chơi đồng thuận và mở mic). `null` = thôi gửi. */
  setLocalStream(stream: MediaStream | null): void {
    if (stream === this.localStream) return;
    this.localStream = stream;
    for (const p of this.peers.values()) this.applyLocalTrack(p);
  }

  /** Đồng bộ thành viên theo danh sách của máy chủ báo hiệu: thiếu thì tạo, không còn kết nối thì đóng. */
  syncMembers(members: AudioMeshMember[]): void {
    if (this.closedAll) return;
    const wanted = new Set<PlayerId>();
    for (const m of members) {
      if (m.playerId === this.deps.selfId || !m.connected) continue;
      wanted.add(m.playerId);
      this.ensurePeer(m.playerId);
    }
    for (const id of [...this.peers.keys()]) {
      if (!wanted.has(id)) this.peerLeft(id);
    }
  }

  /** Có người vào phòng (hoặc vào lại): kết nối cũ với người đó (nếu có) đã chết theo tab cũ → đóng rồi tạo mới. */
  peerJoined(peerId: PlayerId): void {
    if (this.closedAll || peerId === this.deps.selfId) return;
    this.peerLeft(peerId);
    this.ensurePeer(peerId);
  }

  /** Người rời phòng / mất kết nối báo hiệu: đóng kết nối âm thanh, báo luồng đã dừng. */
  peerLeft(peerId: PlayerId): void {
    const p = this.peers.get(peerId);
    if (!p) return;
    this.peers.delete(peerId);
    p.closed = true;
    try {
      p.pc.close();
    } catch {
      // đã đóng
    }
    if (p.remoteStream) {
      p.remoteStream = null;
      this.deps.onRemoteStreamEnded(peerId);
    }
  }

  /** Tin báo hiệu `channel: 'audio'` từ người khác. */
  async handleSignal(fromId: PlayerId, payload: RtcSignalPayload): Promise<void> {
    if (this.closedAll || fromId === this.deps.selfId) return;
    const p = this.ensurePeer(fromId);
    const pc = p.pc;
    try {
      if (payload.description) {
        const readyForOffer = !p.makingOffer && (pc.signalingState === 'stable' || p.isSettingRemoteAnswerPending);
        const offerCollision = payload.description.type === 'offer' && !readyForOffer;
        p.ignoreOffer = !p.polite && offerCollision;
        if (p.ignoreOffer) return;
        p.isSettingRemoteAnswerPending = payload.description.type === 'answer';
        await pc.setRemoteDescription(payload.description);
        p.isSettingRemoteAnswerPending = false;
        if (payload.description.type === 'offer') {
          await pc.setLocalDescription();
          this.send(p, { description: this.munge(pc.localDescription) });
        }
      } else if (payload.candidate !== undefined) {
        try {
          await pc.addIceCandidate(payload.candidate ?? null);
        } catch (err) {
          if (!p.ignoreOffer) throw err;
        }
      }
    } catch {
      // Lỗi thoáng qua (đóng giữa chừng, ứng viên tới trước mô tả) — ICE restart sẽ tự phục hồi.
    }
  }

  close(): void {
    this.closedAll = true;
    for (const id of [...this.peers.keys()]) this.peerLeft(id);
    this.localStream = null;
  }

  /** Người đang có kết nối âm thanh (đã tạo), kèm trạng thái — cho test và chẩn đoán. */
  info(): AudioMeshPeerInfo[] {
    return [...this.peers.values()].map((p) => ({
      peerId: p.peerId,
      polite: p.polite,
      iceConnected: p.iceConnected,
      sending: Boolean(p.sender?.track),
      receiving: p.remoteStream !== null,
      signalingState: p.pc.signalingState,
    }));
  }

  getRemoteStream(peerId: PlayerId): MediaStream | null {
    return this.peers.get(peerId)?.remoteStream ?? null;
  }

  /* ---------------------------------------------------------------- */

  private ensurePeer(peerId: PlayerId): AudioPeer {
    const existing = this.peers.get(peerId);
    if (existing) return existing;
    const pc = this.deps.rtcFactory(this.deps.rtcConfig());
    const p: AudioPeer = {
      peerId,
      pc,
      polite: this.deps.selfId < peerId,
      makingOffer: false,
      ignoreOffer: false,
      isSettingRemoteAnswerPending: false,
      iceConnected: false,
      sender: null,
      remoteStream: null,
      lastIceRestartAtMs: 0,
      closed: false,
    };
    this.peers.set(peerId, p);

    pc.onnegotiationneeded = async () => {
      try {
        p.makingOffer = true;
        await pc.setLocalDescription();
        if (p.closed) return;
        this.send(p, { description: this.munge(pc.localDescription) });
      } catch {
        // xung đột lúc đóng
      } finally {
        p.makingOffer = false;
      }
    };
    pc.onicecandidate = (ev) => {
      if (p.closed) return;
      this.send(p, { candidate: ev.candidate ? ev.candidate.toJSON() : null });
    };
    pc.ontrack = (ev) => {
      if (p.closed) return;
      const stream = ev.streams?.[0] ?? (typeof MediaStream !== 'undefined' ? new MediaStream([ev.track]) : null);
      if (!stream || stream === p.remoteStream) return;
      p.remoteStream = stream;
      this.deps.onRemoteStream(peerId, stream);
    };
    pc.oniceconnectionstatechange = () => {
      const st = pc.iceConnectionState;
      if (st === 'connected' || st === 'completed') {
        p.iceConnected = true;
      } else if (st === 'disconnected' || st === 'failed') {
        p.iceConnected = false;
        this.tryIceRestart(p);
      }
    };
    this.applyLocalTrack(p);
    return p;
  }

  private applyLocalTrack(p: AudioPeer): void {
    if (p.closed) return;
    const track = this.localStream?.getAudioTracks()[0] ?? null;
    try {
      if (track && this.localStream) {
        if (p.sender) {
          if (p.sender.track !== track) void p.sender.replaceTrack(track);
        } else {
          p.sender = p.pc.addTrack(track, this.localStream);
        }
      } else if (p.sender?.track) {
        void p.sender.replaceTrack(null);
      }
    } catch {
      // PC đã đóng
    }
  }

  private tryIceRestart(p: AudioPeer): void {
    const now = this.deps.now();
    if (now - p.lastIceRestartAtMs < ICE_RESTART_MIN_GAP_MS) return;
    p.lastIceRestartAtMs = now;
    try {
      p.pc.restartIce?.();
    } catch {
      // đã đóng
    }
  }

  private send(p: AudioPeer, payload: Omit<RtcSignalPayload, 'channel'>): void {
    this.deps.sendSignal(p.peerId, { ...payload, channel: 'audio' });
  }

  private munge(desc: RTCSessionDescription | null): RTCSessionDescriptionInit | undefined {
    if (this.deps.mungeSdp) return this.deps.mungeSdp(desc);
    return desc ? { type: desc.type, sdp: desc.sdp } : undefined;
  }
}
