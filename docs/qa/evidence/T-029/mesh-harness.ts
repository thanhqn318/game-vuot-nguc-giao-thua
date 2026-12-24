/**
 * T-029 — trang thử lưới âm thanh trong Chromium thật (mesh-e2e.mjs điều khiển). Dùng ĐÚNG `PeerSession` của game
 * (src/net/peerSession.ts) + máy chủ báo hiệu thật (server/signaling/local-ws.mjs); mic giả của Chromium
 * (`--use-fake-device-for-media-stream`, tiếng bíp). Không ghi âm: chỉ đo mức RMS của luồng nhận được.
 * Mic chỉ mở khi trình điều khiển gọi `__mic()` (đóng vai "người chơi đã đồng thuận").
 */
import { PeerSession } from '../../../../src/net/peerSession';

interface StreamStat {
  rmsMax: number;
  rmsSinceMark: number;
  firstAtMs: number;
  active: boolean;
  /** Số lần nhận sự kiện luồng (PeerSession bắn lại cùng luồng khi kết nối dữ liệu hồi lại — không phải kết nối mới). */
  count: number;
  /** id của MediaStream: đổi = kết nối âm thanh mới. */
  streamId: string;
}

const q = new URLSearchParams(location.search);
const id = q.get('id') ?? 'p-x';
const wsUrl = q.get('ws') ?? 'ws://127.0.0.1:8787';
const t0 = performance.now();

const out = {
  id,
  roomCode: '',
  streams: {} as Record<string, StreamStat>,
  ended: [] as string[],
  wsSent: [] as Array<{ type: string; bytes: number; channel?: string }>,
  wsBytesTotal: 0,
  info: [] as unknown[],
  errors: [] as string[],
};
(window as unknown as { __mesh: typeof out }).__mesh = out;

// Đếm mọi tin gửi lên máy chủ báo hiệu: chỉ được là JSON điều khiển / SDP / ICE, không có âm thanh.
const origSend = WebSocket.prototype.send;
WebSocket.prototype.send = function (this: WebSocket, data: string | ArrayBufferLike | Blob | ArrayBufferView) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data).length : (data as ArrayBuffer).byteLength ?? -1;
  let type = typeof data === 'string' ? 'json?' : 'BINARY';
  let channel: string | undefined;
  if (typeof data === 'string') {
    try {
      const m = JSON.parse(data) as { type?: string; payload?: { channel?: string } };
      type = m.type ?? 'json?';
      channel = m.payload?.channel;
    } catch {
      type = 'NOT_JSON';
    }
  }
  out.wsSent.push({ type, bytes, channel });
  out.wsBytesTotal += bytes;
  return origSend.call(this, data as string);
};

const ac = new AudioContext();
let localStream: MediaStream | null = null;
const analysers = new Map<string, { an: AnalyserNode; el: HTMLAudioElement; src: MediaStreamAudioSourceNode }>();
const buf = new Float32Array(2048);

const session = new PeerSession({
  signalingUrl: wsUrl,
  playerId: id,
  playerName: id,
  events: {
    onRoomCreated: ({ roomCode }) => (out.roomCode = roomCode),
    onJoined: ({ roomCode }) => (out.roomCode = roomCode),
    onJoinRequest: ({ playerId }) => session.approveJoin(playerId, true),
    onRemoteAudioStream: ({ peerId, stream }) => {
      const cur = out.streams[peerId];
      if (cur && cur.active && cur.streamId === stream.id) {
        cur.count++;
        return;
      }
      const old = analysers.get(peerId);
      if (old) {
        old.src.disconnect();
        old.el.srcObject = null;
      }
      // Chromium chỉ giải mã luồng WebRTC từ xa khi có phần tử media gắn vào (giống ProximityVoice).
      const el = document.createElement('audio');
      el.muted = true;
      el.autoplay = true;
      el.srcObject = stream;
      document.body.appendChild(el);
      void el.play().catch(() => undefined);
      const src = ac.createMediaStreamSource(stream);
      const an = ac.createAnalyser();
      an.fftSize = 2048;
      src.connect(an);
      analysers.set(peerId, { an, el, src });
      const prev = out.streams[peerId];
      out.streams[peerId] = { rmsMax: 0, rmsSinceMark: 0, firstAtMs: Math.round(performance.now() - t0), active: true, count: (prev?.count ?? 0) + 1, streamId: stream.id };
    },
    onRemoteAudioStreamEnded: ({ peerId }) => {
      out.ended.push(peerId);
      const a = analysers.get(peerId);
      if (a) {
        a.src.disconnect();
        a.el.srcObject = null;
        analysers.delete(peerId);
      }
      if (out.streams[peerId]) out.streams[peerId].active = false;
    },
    onError: (code, message) => out.errors.push(`${code}: ${message}`),
  },
});

setInterval(() => {
  for (const [peerId, a] of analysers) {
    a.an.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const v of buf) sum += v * v;
    const rms = Math.sqrt(sum / buf.length);
    const st = out.streams[peerId];
    if (st) {
      st.rmsMax = Math.max(st.rmsMax, rms);
      st.rmsSinceMark = Math.max(st.rmsSinceMark, rms);
    }
  }
  out.info = session.getAudioMeshInfo();
}, 50);

const api = {
  async start(code?: string): Promise<void> {
    await ac.resume();
    if (code) await session.joinRoom(code);
    else await session.createRoom();
  },
  async mic(): Promise<void> {
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, channelCount: 1 } });
    localStream = st;
    session.attachLocalAudioStream(st);
  },
  /** Như ProximityVoice khóa mic (phím M, Hầm, cảnh riêng, Nghỉ): `track.enabled = false` trên track mic dùng chung mọi cặp. */
  muteSelf(muted: boolean): void {
    for (const t of localStream?.getAudioTracks() ?? []) t.enabled = !muted;
  },
  /** Đặt lại mốc đo: `rmsSinceMark` = mức lớn nhất kể từ lúc này. */
  mark(): void {
    for (const s of Object.values(out.streams)) s.rmsSinceMark = 0;
  },
  leave(): void {
    session.destroy();
  },
  /** Như `claimHost()` (bỏ phần nạp stage_save vì trang thử không có ván): nhận vai chủ phòng rồi gửi `host_migrate`. */
  migrate(code: string, newHostId: string): void {
    const s = session as unknown as { role: string; hostId: string; sendWs: (m: unknown) => void };
    s.role = 'host';
    s.hostId = newHostId;
    s.sendWs({ type: 'host_migrate', roomCode: code, newHostId });
  },
};
(window as unknown as { __api: typeof api }).__api = api;
