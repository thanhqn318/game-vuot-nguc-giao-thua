/**
 * Máy chủ báo hiệu tham chiếu Cloudflare Workers + Durable Objects (docs/design/T-009-T011 §2.1, TECH.md §10).
 *
 * Đặc điểm:
 * - 1 Durable Object = 1 phòng (sử dụng WebSocket Hibernation API).
 * - Mã phòng 5 ký tự từ bảng 31 ký tự `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (bỏ 0, O, 1, I).
 * - Kiểm tra trùng mã phòng, hết hạn sau 6 giờ không hoạt động qua `alarm()`, giới hạn nhập sai 10 lần/phút/IP.
 * - Gọi API Cloudflare Realtime TURN bằng secret trên Worker để cấp TURN credentials ngắn hạn (`turns:` 443).
 * - Giữ WebSocket mở sau khi WebRTC thông để phục vụ ICE restart, vào lại và chuyển chủ phòng giữ nguyên mã phòng.
 *
 * Biến môi trường Cloudflare Worker (wrangler.toml / dashboard):
 * - ROOM_DO: DurableObjectNamespace (trỏ tới RoomDurableObject)
 * - CF_TURN_TOKEN_ID?: string
 * - CF_TURN_API_TOKEN?: string
 */

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 5;
export const ROOM_TTL_MS = 6 * 60 * 60 * 1000;
export const RATE_LIMIT_WINDOW_MS = 60 * 1000;
export const RATE_LIMIT_MAX_FAILS = 10;

interface CfDurableObjectId {
  toString(): string;
}

interface CfDurableObjectStub {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

interface CfDurableObjectNamespace {
  idFromName(name: string): CfDurableObjectId;
  get(id: CfDurableObjectId): CfDurableObjectStub;
}

interface CfDurableObjectStorage {
  get<T = unknown>(key: string): Promise<T | undefined>;
  put<T = unknown>(key: string, value: T): Promise<void>;
  deleteAll(): Promise<void>;
  setAlarm(scheduledTime: number | Date): Promise<void>;
  deleteAlarm(): Promise<void>;
}

interface CfWebSocket extends WebSocket {
  serializeAttachment?(attachment: unknown): void;
  deserializeAttachment?(): unknown;
}

interface CfDurableObjectState {
  storage: CfDurableObjectStorage;
  acceptWebSocket(ws: WebSocket, tags?: string[]): void;
  getWebSockets(tag?: string): CfWebSocket[];
}

export interface Env {
  ROOM_DO: CfDurableObjectNamespace;
  RATE_LIMIT_DO?: CfDurableObjectNamespace;
  CF_TURN_TOKEN_ID?: string;
  CF_TURN_API_TOKEN?: string;
}

interface RoomStoredState {
  roomCode: string;
  hostId: string;
  approvedPlayers: string[];
  peerNames: Record<string, string>;
  createdAt: number;
  lastActiveAt: number;
}

interface WsAttachment {
  playerId: string | null;
  name: string | null;
  pending: boolean;
}

interface IceServer {
  urls: string | string[];
  username?: string;
  credential?: string;
}

function generateRoomCode(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

function isValidRoomCode(code: string): boolean {
  if (code.length !== ROOM_CODE_LENGTH) return false;
  for (let i = 0; i < code.length; i++) {
    if (!ROOM_CODE_ALPHABET.includes(code[i])) return false;
  }
  return true;
}

async function fetchShortLivedIceServers(env: Env): Promise<IceServer[]> {
  const fallback: IceServer[] = [{ urls: 'stun:stun.cloudflare.com:3478' }];
  if (!env.CF_TURN_TOKEN_ID || !env.CF_TURN_API_TOKEN) {
    return fallback;
  }

  try {
    const res = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.CF_TURN_TOKEN_ID)}/credentials/generate-ice-servers`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.CF_TURN_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ttl: 21600 }),
      }
    );
    if (!res.ok) return fallback;
    const json = (await res.json()) as { iceServers?: IceServer[] };
    return Array.isArray(json.iceServers) && json.iceServers.length > 0 ? json.iceServers : fallback;
  } catch {
    return fallback;
  }
}

/** Bộ đếm giới hạn nhập sai 10 lần/phút/IP (dự phòng trên Worker isolate, có thể gắn DO riêng nếu muốn chặt toàn cục). */
const ipFailures = new Map<string, number[]>();

function isIpRateLimited(ip: string, now: number): boolean {
  const arr = (ipFailures.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  ipFailures.set(ip, arr);
  return arr.length >= RATE_LIMIT_MAX_FAILS;
}

function recordIpFailure(ip: string, now: number): void {
  const arr = (ipFailures.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  arr.push(now);
  ipFailures.set(ip, arr);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return Response.json({ ok: true, mode: 'cloudflare-workers-do' });
    }

    // POST /rooms: cấp mã phòng 5 ký tự duy nhất chưa tồn tại
    if (url.pathname === '/rooms' && request.method === 'POST') {
      for (let attempt = 0; attempt < 16; attempt++) {
        const code = generateRoomCode();
        const id = env.ROOM_DO.idFromName(code);
        const stub = env.ROOM_DO.get(id);
        const check = await stub.fetch('https://do.internal/status');
        const info = (await check.json()) as { exists: boolean };
        if (!info.exists) {
          return Response.json({ roomCode: code });
        }
      }
      return Response.json({ error: 'Không thể cấp mã phòng trống.' }, { status: 503 });
    }

    // WebSocket upgrade: /ws?room=XXXXX (hoặc ?action=create)
    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
      const roomParam = (url.searchParams.get('room') ?? '').trim().toUpperCase();
      const action = url.searchParams.get('action') ?? '';

      if (action === 'create' && !roomParam) {
        // Cấp mã phòng mới rồi chuyển thẳng tới DO của mã đó
        for (let attempt = 0; attempt < 16; attempt++) {
          const code = generateRoomCode();
          const stub = env.ROOM_DO.get(env.ROOM_DO.idFromName(code));
          const check = await stub.fetch('https://do.internal/status');
          const info = (await check.json()) as { exists: boolean };
          if (!info.exists) {
            const forwardUrl = new URL(request.url);
            forwardUrl.searchParams.set('room', code);
            return stub.fetch(new Request(forwardUrl.toString(), request));
          }
        }
        return new Response('Busy', { status: 503 });
      }

      if (!isValidRoomCode(roomParam)) {
        const now = Date.now();
        recordIpFailure(ip, now);
        return new Response('Mã phòng không hợp lệ', { status: 400 });
      }

      if (isIpRateLimited(ip, Date.now())) {
        return new Response('Quá nhiều lần nhập sai mã phòng (tối đa 10 lần/phút)', { status: 429 });
      }

      const stub = env.ROOM_DO.get(env.ROOM_DO.idFromName(roomParam));
      if (action !== 'create') {
        const check = await stub.fetch('https://do.internal/status');
        const info = (await check.json()) as { exists: boolean };
        if (!info.exists) {
          recordIpFailure(ip, Date.now());
        }
      }
      return stub.fetch(request);
    }

    return new Response('VNGT Cloudflare Signaling Worker', { status: 200 });
  },
};

declare class WebSocketPair {
  0: WebSocket;
  1: WebSocket;
}

export class RoomDurableObject {
  private ctx: CfDurableObjectState;
  private env: Env;

  constructor(ctx: CfDurableObjectState, env: Env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/status') {
      const state = await this.ctx.storage.get<RoomStoredState>('room');
      return Response.json({ exists: Boolean(state) });
    }

    if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const pair = new WebSocketPair();
      const client = pair[0];
      const server = pair[1] as CfWebSocket;

      const roomParam = (url.searchParams.get('room') ?? '').trim().toUpperCase();
      this.ctx.acceptWebSocket(server, roomParam ? [`room:${roomParam}`] : []);
      server.serializeAttachment?.({ playerId: null, name: null, pending: false } satisfies WsAttachment);

      return new Response(null, {
        status: 101,
        webSocket: client,
      } as ResponseInit & { webSocket: WebSocket });
    }

    return new Response('Not found', { status: 404 });
  }

  async webSocketMessage(ws: CfWebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string') return;
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(message) as Record<string, unknown>;
    } catch {
      ws.send(JSON.stringify({ type: 'error', code: 'BAD_JSON', message: 'JSON không hợp lệ.' }));
      return;
    }

    const type = String(msg.type ?? '');
    if (type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong', t: msg.t ?? Date.now() }));
      return;
    }

    const now = Date.now();
    const att = (ws.deserializeAttachment?.() as WsAttachment | undefined) ?? {
      playerId: null,
      name: null,
      pending: false,
    };

    if (type === 'create_room') {
      const playerId = String(msg.playerId ?? '').trim();
      const name = String(msg.name ?? 'Chủ phòng').trim() || 'Chủ phòng';
      const roomCode = String(msg.roomCode ?? generateRoomCode()).trim().toUpperCase();
      if (!playerId) {
        ws.send(JSON.stringify({ type: 'error', code: 'INVALID_PLAYER', message: 'Thiếu playerId.' }));
        return;
      }

      const room: RoomStoredState = {
        roomCode,
        hostId: playerId,
        approvedPlayers: [playerId],
        peerNames: { [playerId]: name },
        createdAt: now,
        lastActiveAt: now,
      };
      await this.ctx.storage.put('room', room);
      await this.ctx.storage.setAlarm(now + ROOM_TTL_MS);

      ws.serializeAttachment?.({ playerId, name, pending: false } satisfies WsAttachment);
      const iceServers = await fetchShortLivedIceServers(this.env);
      ws.send(JSON.stringify({ type: 'room_created', roomCode, hostId: playerId, iceServers }));
      return;
    }

    const room = await this.ctx.storage.get<RoomStoredState>('room');
    if (!room) {
      ws.send(JSON.stringify({ type: 'error', code: 'ROOM_NOT_FOUND', message: 'Phòng không tồn tại hoặc đã hết hạn.' }));
      return;
    }

    room.lastActiveAt = now;
    await this.ctx.storage.setAlarm(now + ROOM_TTL_MS);

    if (type === 'join_room') {
      const playerId = String(msg.playerId ?? '').trim();
      const name = String(msg.name ?? 'Người chơi').trim() || 'Người chơi';
      if (!playerId) return;

      if (room.approvedPlayers.includes(playerId)) {
        room.peerNames[playerId] = name;
        await this.ctx.storage.put('room', room);
        ws.serializeAttachment?.({ playerId, name, pending: false } satisfies WsAttachment);

        const iceServers = await fetchShortLivedIceServers(this.env);
        ws.send(
          JSON.stringify({
            type: 'joined',
            roomCode: room.roomCode,
            hostId: room.hostId,
            iceServers,
            peers: this.buildPeerList(room),
            reconnected: true,
          })
        );
        this.broadcastExcept(
          playerId,
          JSON.stringify({ type: 'peer_joined', playerId, name, reconnected: true })
        );
        return;
      }

      ws.serializeAttachment?.({ playerId, name, pending: true } satisfies WsAttachment);
      const hostWs = this.findSocketByPlayerId(room.hostId, false);
      if (!hostWs) {
        ws.send(JSON.stringify({ type: 'error', code: 'HOST_OFFLINE', message: 'Chủ phòng hiện không trực tuyến.' }));
        return;
      }
      hostWs.send(JSON.stringify({ type: 'join_request', roomCode: room.roomCode, playerId, name }));
      return;
    }

    if (type === 'approve_join') {
      if (att.playerId !== room.hostId) return;
      const targetId = String(msg.playerId ?? '').trim();
      const targetWs = this.findSocketByPlayerId(targetId, true);
      if (!targetWs) return;
      const targetAtt = targetWs.deserializeAttachment?.() as WsAttachment | undefined;
      const targetName = targetAtt?.name ?? 'Người chơi';

      if (!msg.accept) {
        targetWs.send(
          JSON.stringify({
            type: 'join_rejected',
            roomCode: room.roomCode,
            reason: msg.reason ?? 'Chủ phòng từ chối yêu cầu vào phòng.',
          })
        );
        return;
      }

      if (!room.approvedPlayers.includes(targetId)) {
        room.approvedPlayers.push(targetId);
      }
      room.peerNames[targetId] = targetName;
      await this.ctx.storage.put('room', room);
      targetWs.serializeAttachment?.({ playerId: targetId, name: targetName, pending: false } satisfies WsAttachment);

      const iceServers = await fetchShortLivedIceServers(this.env);
      targetWs.send(
        JSON.stringify({
          type: 'joined',
          roomCode: room.roomCode,
          hostId: room.hostId,
          iceServers,
          peers: this.buildPeerList(room),
          reconnected: false,
        })
      );
      this.broadcastExcept(
        targetId,
        JSON.stringify({ type: 'peer_joined', playerId: targetId, name: targetName, reconnected: false })
      );
      return;
    }

    if (type === 'signal') {
      if (!att.playerId || att.pending || !room.approvedPlayers.includes(att.playerId)) return;
      const to = String(msg.to ?? '');
      const targetWs = this.findSocketByPlayerId(to, false);
      if (!targetWs) return;
      targetWs.send(
        JSON.stringify({
          type: 'signal',
          roomCode: room.roomCode,
          from: att.playerId,
          payload: msg.payload ?? {},
        })
      );
      return;
    }

    if (type === 'host_migrate') {
      const newHostId = String(msg.newHostId ?? att.playerId ?? '').trim();
      if (!room.approvedPlayers.includes(newHostId)) return;
      room.hostId = newHostId;
      await this.ctx.storage.put('room', room);
      const peers = this.buildPeerList(room);
      this.broadcastAll(
        JSON.stringify({
          type: 'host_migrated',
          roomCode: room.roomCode,
          newHostId,
          peers,
        })
      );
    }
  }

  async webSocketClose(ws: CfWebSocket): Promise<void> {
    const att = ws.deserializeAttachment?.() as WsAttachment | undefined;
    const room = await this.ctx.storage.get<RoomStoredState>('room');
    if (!room || !att?.playerId || att.pending) return;

    this.broadcastExcept(att.playerId, JSON.stringify({ type: 'peer_disconnected', playerId: att.playerId }));
    if (att.playerId === room.hostId) {
      this.broadcastExcept(att.playerId, JSON.stringify({ type: 'host_disconnected', hostId: room.hostId }));
    }
  }

  async alarm(): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(1000, 'Phòng hết hạn sau 6 giờ không hoạt động');
      } catch {
        // bỏ qua lỗi đóng socket cũ
      }
    }
    await this.ctx.storage.deleteAll();
  }

  private findSocketByPlayerId(playerId: string, pendingOnly: boolean): CfWebSocket | null {
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment?.() as WsAttachment | undefined;
      if (!att || att.playerId !== playerId) continue;
      if (pendingOnly && !att.pending) continue;
      if (!pendingOnly && att.pending) continue;
      return ws;
    }
    return null;
  }

  private buildPeerList(room: RoomStoredState) {
    const connectedIds = new Set<string>();
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment?.() as WsAttachment | undefined;
      if (att?.playerId && !att.pending) connectedIds.add(att.playerId);
    }
    return room.approvedPlayers.map((pid) => ({
      playerId: pid,
      name: room.peerNames[pid] ?? pid,
      connected: connectedIds.has(pid),
      isHost: pid === room.hostId,
      leftExternalCall: false,
      ready: false,
    }));
  }

  private broadcastAll(payload: string): void {
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment?.() as WsAttachment | undefined;
      if (att?.pending) continue;
      try {
        ws.send(payload);
      } catch {
        // bỏ qua socket đã đóng
      }
    }
  }

  private broadcastExcept(excludePlayerId: string, payload: string): void {
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment?.() as WsAttachment | undefined;
      if (!att || att.pending || att.playerId === excludePlayerId) continue;
      try {
        ws.send(payload);
      } catch {
        // bỏ qua socket đã đóng
      }
    }
  }
}
