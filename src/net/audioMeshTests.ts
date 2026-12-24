import { SimSession } from '../sim/session';
import { NewGameParams } from '../sim/state';
import { PlayerId } from '../sim/types';
import { computeProximityAudioParams } from '../voice/proximity';
import { PeerSession, toGuestMatchParams } from './peerSession';
import { RtcSignalPayload, WsClientToServer, WsServerToClient } from './protocol';
import { applySnapshotToLocalState, buildPublicSnapshot } from './snapshot';

/**
 * T-029 — Ca kiểm lưới âm thanh đầy đủ (giọng giữa khách ↔ khách), chạy trong `npm run net:test`
 * (`runNetTests.ts` nạp bằng một dòng). Không có trình duyệt: dùng
 *   - `FakeHub`: máy chủ báo hiệu giả cùng luật với `server/signaling/local-ws.mjs` (create/join/approve, `signal` chuyển nguyên,
 *     `peer_joined`/`peer_disconnected`/`host_migrated`, leave), gói tin đi bất đồng bộ như mạng;
 *   - `FakePC`: RTCPeerConnection giả có offer/answer, glare + rollback ngầm (perfect negotiation), `negotiationneeded`,
 *     DataChannel `negotiated`, track/`ontrack`, `replaceTrack`, đóng → bên kia thấy ICE `disconnected`.
 * Kiểm: 3 và 4 người mọi cặp có kết nối âm thanh + nhận được luồng của nhau; dữ liệu vẫn hình sao; người vào sau; bật mic sau
 * đồng thuận; rời phòng; vào lại; đổi chủ phòng; một track mic dùng cho mọi cặp (tắt mic là tắt hết); máy chủ báo hiệu chỉ
 * nhận SDP/ICE; máy khách tính âm lượng/tường cho giọng của khách khác giống hệt chủ phòng tính.
 * Phần cần máy thật (âm thanh thật qua NAT, mic phần cứng) — xem TECH.md §9.
 */

type CheckFn = (name: string, cond: boolean, detail?: string) => void;

/* ------------------------------------------------------------------ */
/* Mạng giả                                                            */
/* ------------------------------------------------------------------ */

const tasks: Array<() => void> = [];
function later(fn: () => void): void {
  tasks.push(fn);
}
async function settle(rounds = 400): Promise<void> {
  for (let i = 0; i < rounds; i++) {
    while (tasks.length) (tasks.shift() as () => void)();
    await new Promise<void>((r) => setTimeout(r, 0));
    if (tasks.length === 0) {
      await new Promise<void>((r) => setTimeout(r, 0));
      if (tasks.length === 0) return;
    }
  }
}

class FakeTrack {
  readonly kind = 'audio';
  enabled = true;
  readyState: 'live' | 'ended' = 'live';
  constructor(readonly id: string) {}
}

class FakeStream {
  constructor(readonly id: string, private readonly tracks: FakeTrack[]) {}
  getAudioTracks(): FakeTrack[] {
    return this.tracks;
  }
  getTracks(): FakeTrack[] {
    return this.tracks;
  }
}

class FakeSender {
  constructor(public track: FakeTrack | null, readonly stream: FakeStream) {}
  replaceTrack(t: FakeTrack | null): Promise<void> {
    this.track = t;
    return Promise.resolve();
  }
}

class FakeDC {
  readyState: 'connecting' | 'open' | 'closed' = 'connecting';
  binaryType = 'blob';
  onopen: (() => void) | null = null;
  onmessage: ((ev: { data: unknown }) => void) | null = null;
  constructor(readonly owner: FakePC, readonly label: string, readonly id: number) {}
  send(d: unknown): void {
    if (this.readyState !== 'open') throw new Error('dc not open');
    const peer = this.owner.partner();
    const other = peer?.dcs.find((x) => x.id === this.id);
    if (other) later(() => other.readyState === 'open' && other.onmessage?.({ data: d }));
  }
  close(): void {
    this.readyState = 'closed';
  }
}

interface FakeSdp {
  pc: string;
  tracks: Array<{ track: string; stream: string }>;
}

const pcRegistry = new Map<string, FakePC>();
let pcSeq = 0;
const stats = { pcCreated: 0 };

class FakePC {
  readonly id = `pc${++pcSeq}`;
  signalingState: string = 'stable';
  iceConnectionState: string = 'new';
  connectionState: string = 'new';
  localDescription: { type: RTCSdpType; sdp: string } | null = null;
  remoteDescription: { type: RTCSdpType; sdp: string } | null = null;
  readonly senders: FakeSender[] = [];
  readonly dcs: FakeDC[] = [];
  remoteId: string | null = null;
  private negPending = false;
  private remoteTracks: FakeSdp['tracks'] = [];
  private delivered = new Map<string, FakeStream>();
  closed = false;

  onnegotiationneeded: (() => void) | null = null;
  onicecandidate: ((ev: { candidate: { toJSON: () => RTCIceCandidateInit } | null }) => void) | null = null;
  ontrack: ((ev: { track: FakeTrack; streams: FakeStream[] }) => void) | null = null;
  oniceconnectionstatechange: (() => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  ondatachannel: (() => void) | null = null;

  constructor() {
    pcRegistry.set(this.id, this);
    stats.pcCreated++;
  }

  partner(): FakePC | null {
    return this.remoteId ? pcRegistry.get(this.remoteId) ?? null : null;
  }

  createDataChannel(label: string, opts: { id?: number }): FakeDC {
    const dc = new FakeDC(this, label, opts.id ?? this.dcs.length);
    this.dcs.push(dc);
    this.wantNegotiation();
    return dc;
  }

  addTrack(track: FakeTrack, stream: FakeStream): FakeSender {
    const s = new FakeSender(track, stream);
    this.senders.push(s);
    this.wantNegotiation();
    return s;
  }

  getSenders(): FakeSender[] {
    return this.senders;
  }

  private wantNegotiation(): void {
    this.negPending = true;
    later(() => this.checkNegotiation());
  }

  private checkNegotiation(): void {
    if (this.closed || !this.negPending || this.signalingState !== 'stable') return;
    this.negPending = false;
    this.onnegotiationneeded?.();
  }

  private sdp(): string {
    const body: FakeSdp = {
      pc: this.id,
      tracks: this.senders.filter((s) => s.track).map((s) => ({ track: (s.track as FakeTrack).id, stream: s.stream.id })),
    };
    return JSON.stringify(body);
  }

  async setLocalDescription(): Promise<void> {
    if (this.closed) throw new Error('closed');
    const type: RTCSdpType = this.signalingState === 'have-remote-offer' ? 'answer' : 'offer';
    this.localDescription = { type, sdp: this.sdp() };
    if (type === 'offer') this.signalingState = 'have-local-offer';
    else this.becomeStable();
    later(() => {
      if (this.closed) return;
      this.onicecandidate?.({ candidate: { toJSON: () => ({ candidate: `fake ${this.id}`, sdpMid: '0' }) } });
      this.onicecandidate?.({ candidate: null });
    });
  }

  async setRemoteDescription(desc: RTCSessionDescriptionInit): Promise<void> {
    if (this.closed) throw new Error('closed');
    if (desc.type === 'offer' && this.signalingState === 'have-local-offer') {
      // rollback ngầm (bên polite trong perfect negotiation)
      this.localDescription = null;
      this.signalingState = 'stable';
    }
    const parsed = JSON.parse(desc.sdp ?? '{}') as FakeSdp;
    this.remoteId = parsed.pc;
    this.remoteTracks = parsed.tracks ?? [];
    this.remoteDescription = { type: desc.type as RTCSdpType, sdp: desc.sdp ?? '' };
    if (desc.type === 'offer') this.signalingState = 'have-remote-offer';
    else this.becomeStable();
  }

  private becomeStable(): void {
    this.signalingState = 'stable';
    later(() => this.connectIfReady());
    later(() => this.checkNegotiation());
  }

  private connectIfReady(): void {
    if (this.closed || !this.localDescription || !this.remoteDescription || this.signalingState !== 'stable') return;
    if (this.iceConnectionState !== 'connected') {
      this.iceConnectionState = 'connected';
      this.connectionState = 'connected';
      this.oniceconnectionstatechange?.();
      this.onconnectionstatechange?.();
      for (const dc of this.dcs) {
        if (dc.readyState === 'connecting') {
          dc.readyState = 'open';
          dc.onopen?.();
        }
      }
    }
    for (const t of this.remoteTracks) {
      const key = `${t.stream}|${t.track}`;
      if (this.delivered.has(key)) continue;
      const stream = [...this.delivered.values()].find((s) => s.id === t.stream) ?? new FakeStream(t.stream, [new FakeTrack(t.track)]);
      this.delivered.set(key, stream);
      this.ontrack?.({ track: stream.getAudioTracks()[0], streams: [stream] });
    }
  }

  addIceCandidate(): Promise<void> {
    return Promise.resolve();
  }

  restartIce(): void {
    // không làm gì: mạng giả không đứt giữa chừng
  }

  getStats(): Promise<Map<string, unknown>> {
    return Promise.resolve(new Map());
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.signalingState = 'closed';
    this.iceConnectionState = 'closed';
    for (const dc of this.dcs) dc.close();
    const p = this.partner();
    if (p && !p.closed && p.remoteId === this.id) {
      later(() => {
        if (p.closed) return;
        p.iceConnectionState = 'disconnected';
        p.oniceconnectionstatechange?.();
      });
    }
  }
}

/** Máy chủ báo hiệu giả: cùng luật với server/signaling/local-ws.mjs cho phần T-029 dùng. */
class FakeHub {
  readonly rooms = new Map<
    string,
    { hostId: PlayerId; approved: Set<PlayerId>; peers: Map<PlayerId, { name: string; ws: FakeWs | null }>; pending: Map<PlayerId, { name: string; ws: FakeWs }> }
  >();
  readonly meta = new Map<FakeWs, { playerId?: PlayerId; roomCode?: string }>();
  readonly signals: Array<{ from: PlayerId; to: PlayerId; payload: RtcSignalPayload }> = [];

  attach(ws: FakeWs): void {
    this.meta.set(ws, {});
  }

  private summaries(room: { hostId: PlayerId; peers: Map<PlayerId, { name: string; ws: FakeWs | null }> }): Array<{
    playerId: PlayerId;
    name: string;
    connected: boolean;
    isHost: boolean;
    leftExternalCall: boolean;
    ready: boolean;
  }> {
    return [...room.peers.entries()].map(([pid, p]) => ({
      playerId: pid,
      name: p.name,
      connected: Boolean(p.ws),
      isHost: pid === room.hostId,
      leftExternalCall: false,
      ready: false,
    }));
  }

  receive(ws: FakeWs, msg: WsClientToServer): void {
    const meta = this.meta.get(ws);
    if (!meta) return;
    if (msg.type === 'create_room') {
      const code = 'MESH' + String(this.rooms.size + 1);
      this.rooms.set(code, {
        hostId: msg.playerId,
        approved: new Set([msg.playerId]),
        peers: new Map([[msg.playerId, { name: msg.name, ws }]]),
        pending: new Map(),
      });
      meta.playerId = msg.playerId;
      meta.roomCode = code;
      ws.deliver({ type: 'room_created', roomCode: code, hostId: msg.playerId, iceServers: [] });
      return;
    }
    if (msg.type === 'join_room') {
      const room = this.rooms.get(msg.roomCode);
      if (!room) return;
      meta.playerId = msg.playerId;
      meta.roomCode = msg.roomCode;
      if (room.approved.has(msg.playerId)) {
        const ex = room.peers.get(msg.playerId);
        if (ex) ex.ws = ws;
        else room.peers.set(msg.playerId, { name: msg.name, ws });
        ws.deliver({ type: 'joined', roomCode: msg.roomCode, hostId: room.hostId, iceServers: [], peers: this.summaries(room), reconnected: true });
        for (const [pid, o] of room.peers) {
          if (pid !== msg.playerId && o.ws) o.ws.deliver({ type: 'peer_joined', playerId: msg.playerId, name: msg.name, reconnected: true });
        }
        return;
      }
      room.pending.set(msg.playerId, { name: msg.name, ws });
      room.peers.get(room.hostId)?.ws?.deliver({ type: 'join_request', roomCode: msg.roomCode, playerId: msg.playerId, name: msg.name });
      return;
    }
    if (msg.type === 'approve_join') {
      const room = this.rooms.get(msg.roomCode);
      if (!room || meta.playerId !== room.hostId) return;
      const p = room.pending.get(msg.playerId);
      if (!p || !msg.accept) return;
      room.pending.delete(msg.playerId);
      room.approved.add(msg.playerId);
      room.peers.set(msg.playerId, { name: p.name, ws: p.ws });
      p.ws.deliver({ type: 'joined', roomCode: msg.roomCode, hostId: room.hostId, iceServers: [], peers: this.summaries(room), reconnected: false });
      for (const [pid, o] of room.peers) {
        if (pid !== msg.playerId && o.ws) o.ws.deliver({ type: 'peer_joined', playerId: msg.playerId, name: p.name, reconnected: false });
      }
      return;
    }
    if (msg.type === 'signal') {
      const room = meta.roomCode ? this.rooms.get(meta.roomCode) : undefined;
      if (!room || !meta.playerId || !room.approved.has(meta.playerId)) return;
      const target = room.peers.get(msg.to);
      if (!target?.ws) return;
      this.signals.push({ from: meta.playerId, to: msg.to, payload: msg.payload });
      target.ws.deliver({ type: 'signal', roomCode: msg.roomCode, from: meta.playerId, payload: msg.payload });
      return;
    }
    if (msg.type === 'host_migrate') {
      const room = this.rooms.get(msg.roomCode);
      if (!room || !room.approved.has(msg.newHostId)) return;
      room.hostId = msg.newHostId;
      const peers = this.summaries(room);
      for (const p of room.peers.values()) p.ws?.deliver({ type: 'host_migrated', roomCode: msg.roomCode, newHostId: msg.newHostId, peers });
      return;
    }
    if (msg.type === 'leave_room') {
      this.disconnect(ws);
    }
  }

  disconnect(ws: FakeWs): void {
    const meta = this.meta.get(ws);
    this.meta.delete(ws);
    if (!meta?.roomCode || !meta.playerId) return;
    const room = this.rooms.get(meta.roomCode);
    const peer = room?.peers.get(meta.playerId);
    if (!room || !peer || peer.ws !== ws) return;
    peer.ws = null;
    for (const [pid, o] of room.peers) {
      if (pid === meta.playerId || !o.ws) continue;
      o.ws.deliver({ type: 'peer_disconnected', playerId: meta.playerId });
      if (meta.playerId === room.hostId) o.ws.deliver({ type: 'host_disconnected', hostId: room.hostId });
    }
  }
}

class FakeWs {
  readyState = 0;
  private listeners = new Map<string, Array<{ fn: (ev: { data?: string }) => void; once: boolean }>>();
  constructor(private readonly hub: FakeHub) {
    hub.attach(this);
    later(() => {
      this.readyState = 1;
      this.emit('open', {});
    });
  }
  addEventListener(type: string, fn: (ev: { data?: string }) => void, opts?: { once?: boolean }): void {
    const arr = this.listeners.get(type) ?? [];
    arr.push({ fn, once: Boolean(opts?.once) });
    this.listeners.set(type, arr);
  }
  removeEventListener(type: string, fn: (ev: { data?: string }) => void): void {
    this.listeners.set(type, (this.listeners.get(type) ?? []).filter((l) => l.fn !== fn));
  }
  private emit(type: string, ev: { data?: string }): void {
    const arr = this.listeners.get(type) ?? [];
    this.listeners.set(type, arr.filter((l) => !l.once));
    for (const l of arr) l.fn(ev);
  }
  send(data: string): void {
    if (this.readyState !== 1) return;
    const msg = JSON.parse(data) as WsClientToServer;
    later(() => this.hub.receive(this, msg));
  }
  deliver(msg: WsServerToClient): void {
    const data = JSON.stringify(msg);
    later(() => this.readyState === 1 && this.emit('message', { data }));
  }
  /** Mất mạng đột ngột (không gửi leave_room). */
  drop(): void {
    if (this.readyState !== 1) return;
    this.readyState = 3;
    later(() => this.hub.disconnect(this));
  }
  close(): void {
    if (this.readyState === 3) return;
    this.readyState = 3;
    later(() => this.hub.disconnect(this));
  }
}

/* ------------------------------------------------------------------ */
/* Người chơi giả                                                      */
/* ------------------------------------------------------------------ */

interface Player {
  id: PlayerId;
  session: PeerSession;
  ws: FakeWs | null;
  mic: FakeStream | null;
  got: Map<PlayerId, unknown>;
  ended: PlayerId[];
}

function makePlayer(hub: FakeHub, id: PlayerId, name: string): Player {
  const pl: Player = { id, session: null as unknown as PeerSession, ws: null, mic: null, got: new Map(), ended: [] };
  pl.session = new PeerSession({
    signalingUrl: 'ws://fake',
    playerId: id,
    playerName: name,
    wsFactory: () => {
      pl.ws = new FakeWs(hub);
      return pl.ws as unknown as WebSocket;
    },
    rtcFactory: () => new FakePC() as unknown as RTCPeerConnection,
    events: {
      onRemoteAudioStream: ({ peerId, stream }) => pl.got.set(peerId, stream),
      onRemoteAudioStreamEnded: ({ peerId }) => {
        pl.got.delete(peerId);
        pl.ended.push(peerId);
      },
    },
  });
  return pl;
}

function giveMic(pl: Player): void {
  pl.mic = new FakeStream(`mic-${pl.id}`, [new FakeTrack(`track-${pl.id}`)]);
  pl.session.attachLocalAudioStream(pl.mic as unknown as MediaStream);
}

async function hostRoom(hub: FakeHub, host: Player): Promise<string> {
  let code = '';
  host.session.updateEvents({
    onRoomCreated: ({ roomCode }) => (code = roomCode),
    onJoinRequest: ({ playerId }) => host.session.approveJoin(playerId, true),
  });
  const p = host.session.createRoom();
  await settle();
  await p;
  void hub;
  return code;
}

async function join(pl: Player, code: string): Promise<void> {
  const p = pl.session.joinRoom(code);
  await settle();
  await p;
  await settle();
}

/** Mọi cặp trong `players` có kết nối âm thanh ICE đã nối và nhận được luồng của nhau (nếu bên kia có mic). */
function meshReport(players: Player[]): { ok: boolean; detail: string } {
  const problems: string[] = [];
  for (const a of players) {
    const info = a.session.getAudioMeshInfo();
    for (const b of players) {
      if (a === b) continue;
      const pi = info.find((x) => x.peerId === b.id);
      if (!pi) problems.push(`${a.id}: thiếu kết nối tới ${b.id}`);
      else if (!pi.iceConnected) problems.push(`${a.id}→${b.id} chưa nối`);
      if (b.mic && !a.got.has(b.id)) problems.push(`${a.id} chưa nhận giọng ${b.id}`);
      if (!b.mic && a.got.has(b.id)) problems.push(`${a.id} nhận giọng ${b.id} dù ${b.id} chưa mở mic`);
    }
    if (info.length !== players.length - 1) problems.push(`${a.id}: ${info.length} kết nối âm thanh (cần ${players.length - 1})`);
  }
  return { ok: problems.length === 0, detail: problems.slice(0, 8).join('; ') || 'ok' };
}

function dataPeers(pl: Player): string[] {
  return [...(pl.session as unknown as { peers: Map<string, unknown> }).peers.keys()].sort();
}

function dataPcHasAudio(pl: Player): boolean {
  const peers = (pl.session as unknown as { peers: Map<string, { pc: FakePC }> }).peers;
  return [...peers.values()].some((c) => c.pc.senders.length > 0);
}

/* ------------------------------------------------------------------ */
/* Ca kiểm                                                             */
/* ------------------------------------------------------------------ */

export async function runAudioMeshTests(checkIn: CheckFn): Promise<void> {
  let n = 0;
  let bad = 0;
  const t0 = Date.now();
  const check: CheckFn = (name, cond, detail) => {
    n++;
    if (!cond) bad++;
    checkIn(name, cond, detail);
  };
  try {
    await runAll(check);
  } finally {
    console.log(`  [audioMeshTests.ts] T-029 lưới âm thanh (khách ↔ khách) — ${n} ca, hỏng ${bad}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
}

async function runAll(check: CheckFn): Promise<void> {
  const g = globalThis as { WebSocket?: unknown };
  const hadWs = g.WebSocket !== undefined;
  if (!hadWs) g.WebSocket = { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 };
  const all: Player[] = [];
  try {
    // ---- 3 người: chủ phòng + 2 khách, ai cũng mở mic ----
    {
      const hub = new FakeHub();
      const host = makePlayer(hub, 'p-a-host', 'Út');
      const g1 = makePlayer(hub, 'p-b-guest', 'Tí');
      const g2 = makePlayer(hub, 'p-c-guest', 'Hai');
      all.push(host, g1, g2);
      const code = await hostRoom(hub, host);
      await join(g1, code);
      await join(g2, code);
      for (const p of [host, g1, g2]) giveMic(p);
      await settle();
      const r = meshReport([host, g1, g2]);
      check('T029-mesh-3-every-pair', r.ok, r.detail);
      check(
        'T029-mesh-3-guest-hears-guest',
        g1.got.has(g2.id) && g2.got.has(g1.id),
        `g1 nghe: ${[...g1.got.keys()].join(',')} · g2 nghe: ${[...g2.got.keys()].join(',')}`
      );
      check(
        'T029-data-still-star',
        JSON.stringify(dataPeers(host)) === JSON.stringify([g1.id, g2.id]) &&
          JSON.stringify(dataPeers(g1)) === JSON.stringify([host.id]) &&
          JSON.stringify(dataPeers(g2)) === JSON.stringify([host.id]) &&
          !dataPcHasAudio(host) &&
          !dataPcHasAudio(g1),
        `host→${dataPeers(host)} g1→${dataPeers(g1)} g2→${dataPeers(g2)} audioTrênDữLiệu=${dataPcHasAudio(host) || dataPcHasAudio(g1)}`
      );
      const audioSignals = hub.signals.filter((s) => s.payload.channel === 'audio');
      const onlySdpIce = hub.signals.every((s) => Object.keys(s.payload).every((k) => ['description', 'candidate', 'channel', 'iceRestart'].includes(k)));
      check(
        'T029-signaling-carries-only-sdp-ice',
        audioSignals.length > 0 && onlySdpIce && audioSignals.some((s) => s.from === g1.id && s.to === g2.id),
        `audio=${audioSignals.length} chỉ SDP/ICE=${onlySdpIce}`
      );
      // Một track mic cho mọi cặp: tắt track (khóa mic khi Hầm / cảnh riêng / Nghỉ / M) là tắt với mọi người.
      const pcs = [...pcRegistry.values()].filter((pc) => !pc.closed && pc.senders.length > 0);
      const g1Track = g1.mic?.getAudioTracks()[0];
      const g1Senders = pcs.flatMap((pc) => pc.senders).filter((s) => s.stream === g1.mic);
      check('T029-one-mic-track-all-pairs', g1Senders.length === 2 && g1Senders.every((s) => s.track === g1Track), `${g1Senders.length} sender`);

      // ---- Rời phòng: khách 2 thoát (leave_room) ----
      g2.session.destroy();
      await settle();
      const left = meshReport([host, g1]);
      check(
        'T029-leave-closes-pair',
        left.ok && !host.got.has(g2.id) && !g1.got.has(g2.id) && g1.ended.includes(g2.id) && host.ended.includes(g2.id) && g1.got.has(host.id),
        `${left.detail} host.ended=${host.ended} g1.ended=${g1.ended}`
      );
      for (const p of [host, g1]) p.session.destroy();
    }

    // ---- 4 người, vào sau, bật mic sau đồng thuận, vào lại, đổi chủ phòng ----
    {
      const hub = new FakeHub();
      const host = makePlayer(hub, 'p-1-host', 'Út');
      const a = makePlayer(hub, 'p-2', 'Tí');
      const b = makePlayer(hub, 'p-3', 'Hai');
      all.push(host, a, b);
      const code = await hostRoom(hub, host);
      await join(a, code);
      await join(b, code);
      giveMic(host);
      giveMic(a);
      // b chưa đồng thuận mic: vẫn nghe được, không gửi gì
      await settle();
      const noMic = meshReport([host, a, b]);
      check('T029-no-mic-still-hears', noMic.ok && b.got.has(host.id) && b.got.has(a.id) && !a.got.has(b.id), noMic.detail);
      giveMic(b);
      await settle();
      const afterConsent = meshReport([host, a, b]);
      check('T029-mic-after-consent-renegotiates', afterConsent.ok && a.got.has(b.id) && host.got.has(b.id), afterConsent.detail);

      // Người thứ 4 vào sau, có mic ngay
      const c = makePlayer(hub, 'p-4', 'Khải');
      all.push(c);
      await join(c, code);
      giveMic(c);
      await settle();
      const four = meshReport([host, a, b, c]);
      check('T029-mesh-4-every-pair-late-joiner', four.ok, four.detail);

      // Vào lại: a mất mạng đột ngột (không leave_room), rồi mở lại phiên mới cùng playerId
      const pcsBefore = stats.pcCreated;
      a.ws?.drop();
      await settle();
      const dropped = meshReport([host, b, c]);
      check('T029-drop-closes-pairs', dropped.ok && !b.got.has(a.id) && !c.got.has(a.id), dropped.detail);
      a.session.destroy();
      const a2 = makePlayer(hub, 'p-2', 'Tí');
      all.push(a2);
      await join(a2, code);
      giveMic(a2);
      await settle();
      const back = meshReport([host, a2, b, c]);
      check(
        'T029-reconnect-restores-all-pairs',
        back.ok && b.got.has(a2.id) && c.got.has(a2.id) && host.got.has(a2.id) && a2.got.size === 3 && stats.pcCreated > pcsBefore,
        back.detail
      );

      // Đổi chủ phòng: chủ phòng rời, b nhận làm chủ (tin host_migrate như claimHost gửi)
      const bInfoBefore = b.session.getAudioMeshInfo();
      const bHearsCBefore = b.got.get(c.id);
      host.session.destroy();
      await settle();
      (b.session as unknown as { sendWs: (m: WsClientToServer) => void }).sendWs({ type: 'host_migrate', roomCode: code, newHostId: b.id });
      await settle();
      const migrated = meshReport([a2, b, c]);
      const bInfoAfter = b.session.getAudioMeshInfo();
      check(
        'T029-host-change-keeps-audio',
        migrated.ok &&
          b.got.get(c.id) === bHearsCBefore &&
          bInfoAfter.length === 2 &&
          bInfoBefore.some((x) => x.peerId === c.id) &&
          a2.session.currentHostId === b.id &&
          JSON.stringify(dataPeers(c)) === JSON.stringify([b.id]),
        `${migrated.detail} c→data ${dataPeers(c)} host=${a2.session.currentHostId}`
      );
      for (const p of [a2, b, c]) p.session.destroy();
    }

    // ---- Âm lượng/tường theo người nói: máy khách A tính giọng khách B giống hệt chủ phòng tính ----
    {
      const params: NewGameParams = {
        seed: 2029,
        mainActor: 'ut_ren',
        levelId: 'm1',
        mode: 'online',
        earsOn: true,
        players: [
          { id: 'p-host', name: 'Út Rèn', actorId: 'ut_ren' },
          { id: 'p-ga', name: 'Tí Sáo', actorId: 'ti_sao' },
          { id: 'p-gb', name: 'Chú Hai Lò', actorId: 'hai_lo' },
        ],
      };
      const hostSim = new SimSession(params);
      const hs = hostSim.state;
      // A trong buồng nam (13,10), B ngoài mái thấp (17,10): giữa là tường đá x = 15 (bản đồ m1). B nói bậc 2.
      hs.actors.ti_sao.x = 13 * 16 + 8;
      hs.actors.ti_sao.y = 10 * 16 + 8;
      hs.actors.hai_lo.x = 17 * 16 + 8;
      hs.actors.hai_lo.y = 10 * 16 + 8;
      hs.players['p-gb'].voiceLevel = 2;
      const guestA = new SimSession(toGuestMatchParams(params)).state;
      applySnapshotToLocalState(guestA, buildPublicSnapshot(hs, 'p-ga'), null);
      const onHost = computeProximityAudioParams(hs, 'p-gb', 'p-ga');
      const onGuest = computeProximityAudioParams(guestA, 'p-gb', 'p-ga');
      const same =
        onHost.muted === onGuest.muted &&
        Math.abs(onHost.proxGain - onGuest.proxGain) < 1e-9 &&
        Math.abs(onHost.lowpassHz - onGuest.lowpassHz) < 1e-9 &&
        Math.abs(onHost.pan - onGuest.pan) < 1e-9 &&
        onHost.obstacles.stone === onGuest.obstacles.stone;
      check(
        'T029-guest-to-guest-per-speaker-params',
        same && !onGuest.muted && onGuest.dTiles > 3 && onGuest.obstacles.stone >= 1 && onGuest.lowpassHz < 20000,
        `host: gain=${onHost.proxGain.toFixed(3)} lp=${onHost.lowpassHz} đá=${onHost.obstacles.stone} · khách: gain=${onGuest.proxGain.toFixed(3)} lp=${onGuest.lowpassHz} đá=${onGuest.obstacles.stone} muted=${onGuest.muted}/${onGuest.muteReason}`
      );
    }
  } finally {
    for (const p of all) {
      try {
        p.session.destroy();
      } catch {
        // đã hủy
      }
    }
    await settle(5);
    if (!hadWs) delete g.WebSocket;
  }
}
