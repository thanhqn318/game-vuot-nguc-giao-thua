import http from 'node:http';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 5;
export const ROOM_TTL_MS = 6 * 60 * 60 * 1000; // 6 giờ
export const RATE_LIMIT_WINDOW_MS = 60 * 1000;
export const RATE_LIMIT_MAX_FAILS = 10;

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function generateUniqueRoomCode(rooms) {
  for (let attempt = 0; attempt < 64; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(ROOM_CODE_LENGTH);
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
      code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  throw new Error('Không thể sinh mã phòng duy nhất.');
}

function encodeWsFrame(opcode, payloadBuf) {
  const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(payloadBuf ?? '');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.allocUnsafe(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.allocUnsafe(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.allocUnsafe(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

/**
 * Bọc TCP socket sau HTTP 101 thành WebSocket RFC6455 tối giản (Node 20 thuần).
 */
function attachWebSocket(socket, head, handlers) {
  let buffer = head && head.length > 0 ? Buffer.from(head) : Buffer.alloc(0);
  let fragments = [];
  let fragOpcode = 0;
  let closed = false;

  const sendRaw = (opcode, data) => {
    if (closed || socket.destroyed) return;
    try {
      socket.write(encodeWsFrame(opcode, data));
    } catch {
      // socket đóng bất ngờ
    }
  };

  const ws = {
    sendText(text) {
      sendRaw(0x1, Buffer.from(text, 'utf8'));
    },
    sendJson(obj) {
      sendRaw(0x1, Buffer.from(JSON.stringify(obj), 'utf8'));
    },
    close(code = 1000, reason = '') {
      if (closed) return;
      closed = true;
      const reasonBuf = Buffer.from(reason, 'utf8');
      const body = Buffer.allocUnsafe(2 + reasonBuf.length);
      body.writeUInt16BE(code, 0);
      reasonBuf.copy(body, 2);
      sendRaw(0x8, body);
      socket.end();
    },
  };

  const processFrames = () => {
    while (buffer.length >= 2) {
      const b0 = buffer[0];
      const b1 = buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (buffer.length < 4) return;
        payloadLen = buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (buffer.length < 10) return;
        const bigLen = buffer.readBigUInt64BE(2);
        if (bigLen > 1024n * 1024n) {
          ws.close(1009, 'Frame quá lớn');
          return;
        }
        payloadLen = Number(bigLen);
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (buffer.length < offset + maskLen + payloadLen) return;

      let payload = buffer.subarray(offset + maskLen, offset + maskLen + payloadLen);
      if (masked) {
        const maskKey = buffer.subarray(offset, offset + 4);
        const unmasked = Buffer.allocUnsafe(payloadLen);
        for (let i = 0; i < payloadLen; i++) {
          unmasked[i] = payload[i] ^ maskKey[i & 3];
        }
        payload = unmasked;
      } else {
        payload = Buffer.from(payload);
      }

      buffer = buffer.subarray(offset + maskLen + payloadLen);

      if (opcode === 0x8) {
        if (!closed) {
          closed = true;
          sendRaw(0x8, Buffer.alloc(0));
          socket.end();
        }
        handlers.onClose?.(ws);
        return;
      }
      if (opcode === 0x9) {
        sendRaw(0xA, payload);
        continue;
      }
      if (opcode === 0xA) {
        continue;
      }

      if (opcode === 0x0) {
        fragments.push(payload);
        if (fin) {
          const full = Buffer.concat(fragments);
          const op = fragOpcode;
          fragments = [];
          fragOpcode = 0;
          if (op === 0x1) handlers.onMessage?.(ws, full.toString('utf8'));
        }
      } else if (opcode === 0x1 || opcode === 0x2) {
        if (fin) {
          if (opcode === 0x1) handlers.onMessage?.(ws, payload.toString('utf8'));
        } else {
          fragOpcode = opcode;
          fragments = [payload];
        }
      }
    }
  };

  socket.on('data', (chunk) => {
    buffer = buffer.length === 0 ? chunk : Buffer.concat([buffer, chunk]);
    processFrames();
  });

  socket.on('close', () => {
    if (!closed) {
      closed = true;
      handlers.onClose?.(ws);
    }
  });

  socket.on('error', () => {
    if (!closed) {
      closed = true;
      handlers.onClose?.(ws);
    }
  });

  if (buffer.length > 0) processFrames();
  return ws;
}

export function createSignalingServer(options = {}) {
  const rooms = new Map();
  const ipFailures = new Map(); // ip -> number[] timestamps
  const wsMeta = new Map(); // ws -> { ip, playerId, roomCode, name }
  const nowFn = options.now ?? (() => Date.now());
  const defaultIceServers = options.iceServers ?? [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  const isRateLimited = (ip) => {
    const now = nowFn();
    const arr = (ipFailures.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    ipFailures.set(ip, arr);
    return arr.length >= RATE_LIMIT_MAX_FAILS;
  };

  const recordFailure = (ip) => {
    const now = nowFn();
    const arr = (ipFailures.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    arr.push(now);
    ipFailures.set(ip, arr);
  };

  const buildPeerSummaries = (room) => {
    const list = [];
    for (const [pid, p] of room.peers.entries()) {
      list.push({
        playerId: pid,
        name: p.name,
        connected: Boolean(p.ws),
        isHost: pid === room.hostId,
        leftExternalCall: Boolean(p.leftExternalCall),
        ready: Boolean(p.ready),
      });
    }
    return list;
  };

  const cleanupExpiredRooms = () => {
    const now = nowFn();
    for (const [code, room] of rooms.entries()) {
      if (now - room.lastActiveAt >= ROOM_TTL_MS) {
        for (const p of room.peers.values()) {
          p.ws?.close(1000, 'Phòng hết hạn sau 6 giờ không hoạt động');
        }
        rooms.delete(code);
      }
    }
  };

  const cleanupTimer = setInterval(cleanupExpiredRooms, 60_000);
  cleanupTimer.unref?.();

  const handleDisconnect = (ws) => {
    const meta = wsMeta.get(ws);
    wsMeta.delete(ws);
    if (!meta || !meta.roomCode || !meta.playerId) return;

    const room = rooms.get(meta.roomCode);
    if (!room) return;

    const pending = room.pending.get(meta.playerId);
    if (pending && pending.ws === ws) {
      room.pending.delete(meta.playerId);
    }

    const peer = room.peers.get(meta.playerId);
    if (peer && peer.ws === ws) {
      peer.ws = null;
      room.lastActiveAt = nowFn();
      for (const [pid, other] of room.peers.entries()) {
        if (pid === meta.playerId || !other.ws) continue;
        other.ws.sendJson({ type: 'peer_disconnected', playerId: meta.playerId });
        if (meta.playerId === room.hostId) {
          other.ws.sendJson({ type: 'host_disconnected', hostId: room.hostId });
        }
      }
    }
  };

  const handleMessage = (ws, rawText) => {
    let msg;
    try {
      msg = JSON.parse(rawText);
    } catch {
      ws.sendJson({ type: 'error', code: 'BAD_JSON', message: 'Thông điệp JSON không hợp lệ.' });
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    const meta = wsMeta.get(ws);
    if (!meta) return;

    if (msg.type === 'ping') {
      ws.sendJson({ type: 'pong', t: msg.t ?? nowFn() });
      return;
    }

    if (msg.type === 'create_room') {
      const playerId = String(msg.playerId || '').trim();
      const name = String(msg.name || 'Chủ phòng').trim() || 'Chủ phòng';
      if (!playerId) {
        ws.sendJson({ type: 'error', code: 'INVALID_PLAYER', message: 'Thiếu playerId.' });
        return;
      }
      const requestedCode = msg.roomCode ? String(msg.roomCode).trim().toUpperCase() : '';
      const roomCode =
        requestedCode && requestedCode.length === ROOM_CODE_LENGTH && !rooms.has(requestedCode)
          ? requestedCode
          : generateUniqueRoomCode(rooms);

      const room = {
        code: roomCode,
        hostId: playerId,
        createdAt: nowFn(),
        lastActiveAt: nowFn(),
        approvedPlayers: new Set([playerId]),
        peers: new Map([[playerId, { playerId, name, ws, leftExternalCall: false, ready: false }]]),
        pending: new Map(),
      };
      rooms.set(roomCode, room);
      meta.playerId = playerId;
      meta.roomCode = roomCode;
      meta.name = name;

      ws.sendJson({
        type: 'room_created',
        roomCode,
        hostId: playerId,
        iceServers: defaultIceServers,
      });
      return;
    }

    if (msg.type === 'join_room') {
      const roomCode = String(msg.roomCode || '').trim().toUpperCase();
      const playerId = String(msg.playerId || '').trim();
      const name = String(msg.name || 'Người chơi').trim() || 'Người chơi';

      if (isRateLimited(meta.ip)) {
        ws.sendJson({
          type: 'error',
          code: 'RATE_LIMIT',
          message: 'Nhập sai mã phòng quá 10 lần/phút. Vui lòng thử lại sau.',
        });
        return;
      }

      const room = rooms.get(roomCode);
      if (!room) {
        recordFailure(meta.ip);
        ws.sendJson({
          type: 'error',
          code: 'ROOM_NOT_FOUND',
          message: `Không tìm thấy phòng ${roomCode}.`,
        });
        return;
      }

      room.lastActiveAt = nowFn();
      meta.playerId = playerId;
      meta.roomCode = roomCode;
      meta.name = name;

      // Đã từng được duyệt trước đó -> tự khớp playerId vào lại không cần hỏi duyệt lại (§2.4)
      if (room.approvedPlayers.has(playerId)) {
        const existing = room.peers.get(playerId);
        if (existing) {
          existing.ws = ws;
          existing.name = name;
        } else {
          room.peers.set(playerId, { playerId, name, ws, leftExternalCall: false, ready: false });
        }
        ws.sendJson({
          type: 'joined',
          roomCode,
          hostId: room.hostId,
          iceServers: defaultIceServers,
          peers: buildPeerSummaries(room),
          reconnected: true,
        });
        for (const [pid, other] of room.peers.entries()) {
          if (pid === playerId || !other.ws) continue;
          other.ws.sendJson({ type: 'peer_joined', playerId, name, reconnected: true });
        }
        return;
      }

      const hostPeer = room.peers.get(room.hostId);
      if (!hostPeer || !hostPeer.ws) {
        ws.sendJson({
          type: 'error',
          code: 'HOST_OFFLINE',
          message: 'Chủ phòng hiện đang mất kết nối.',
        });
        return;
      }

      room.pending.set(playerId, { playerId, name, ws });
      hostPeer.ws.sendJson({
        type: 'join_request',
        roomCode,
        playerId,
        name,
      });
      return;
    }

    if (msg.type === 'approve_join') {
      const roomCode = String(msg.roomCode || meta.roomCode || '').trim().toUpperCase();
      const room = rooms.get(roomCode);
      if (!room || meta.playerId !== room.hostId) return;

      const targetId = String(msg.playerId || '').trim();
      const pending = room.pending.get(targetId);
      if (!pending) return;
      room.pending.delete(targetId);
      room.lastActiveAt = nowFn();

      if (!msg.accept) {
        pending.ws.sendJson({
          type: 'join_rejected',
          roomCode,
          reason: msg.reason ?? 'Chủ phòng từ chối yêu cầu vào phòng.',
        });
        return;
      }

      room.approvedPlayers.add(targetId);
      room.peers.set(targetId, {
        playerId: targetId,
        name: pending.name,
        ws: pending.ws,
        leftExternalCall: false,
        ready: false,
      });

      pending.ws.sendJson({
        type: 'joined',
        roomCode,
        hostId: room.hostId,
        iceServers: defaultIceServers,
        peers: buildPeerSummaries(room),
        reconnected: false,
      });

      for (const [pid, other] of room.peers.entries()) {
        if (pid === targetId || !other.ws) continue;
        other.ws.sendJson({
          type: 'peer_joined',
          playerId: targetId,
          name: pending.name,
          reconnected: false,
        });
      }
      return;
    }

    if (msg.type === 'signal') {
      const roomCode = String(msg.roomCode || meta.roomCode || '').trim().toUpperCase();
      const room = rooms.get(roomCode);
      if (!room || !meta.playerId) return;
      if (!room.approvedPlayers.has(meta.playerId)) return;

      const target = room.peers.get(String(msg.to || ''));
      if (!target || !target.ws) return;
      room.lastActiveAt = nowFn();

      target.ws.sendJson({
        type: 'signal',
        roomCode,
        from: meta.playerId,
        payload: msg.payload ?? {},
      });
      return;
    }

    if (msg.type === 'host_migrate') {
      const roomCode = String(msg.roomCode || meta.roomCode || '').trim().toUpperCase();
      const room = rooms.get(roomCode);
      const newHostId = String(msg.newHostId || meta.playerId || '').trim();
      if (!room || !room.approvedPlayers.has(newHostId)) return;

      room.hostId = newHostId;
      room.lastActiveAt = nowFn();
      const peers = buildPeerSummaries(room);
      for (const p of room.peers.values()) {
        p.ws?.sendJson({
          type: 'host_migrated',
          roomCode,
          newHostId,
          peers,
        });
      }
      return;
    }

    if (msg.type === 'leave_room') {
      handleDisconnect(ws);
    }
  };

  const server = http.createServer((req, res) => {
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('VNGT Signaling Server');
  });

  server.on('upgrade', (req, socket, head) => {
    const upgradeHeader = String(req.headers.upgrade || '').toLowerCase();
    const key = req.headers['sec-websocket-key'];
    if (upgradeHeader !== 'websocket' || typeof key !== 'string') {
      socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
      socket.destroy();
      return;
    }

    const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        '',
      ].join('\r\n')
    );

    const fwd = req.headers['x-forwarded-for'];
    const ip =
      (typeof fwd === 'string' ? fwd.split(',')[0].trim() : null) ||
      req.socket.remoteAddress ||
      'unknown';

    const ws = attachWebSocket(socket, head, {
      onMessage: handleMessage,
      onClose: handleDisconnect,
    });
    wsMeta.set(ws, { ip, playerId: null, roomCode: null, name: null });
  });

  return {
    server,
    rooms,
    listen(port = Number(process.env.PORT ?? 8787), host = '127.0.0.1') {
      return new Promise((resolve) => {
        server.listen(port, host, () => {
          const addr = server.address();
          resolve(typeof addr === 'object' && addr ? addr.port : port);
        });
      });
    },
    close() {
      clearInterval(cleanupTimer);
      for (const ws of wsMeta.keys()) {
        ws.close(1001, 'Server đóng');
      }
      return new Promise((resolve) => {
        server.close(() => resolve());
      });
    },
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const port = Number(process.env.PORT ?? 8787);
  const host = process.env.HOST ?? '0.0.0.0';
  const srv = createSignalingServer();
  srv.listen(port, host).then((actualPort) => {
    console.log(`[VNGT signaling] Đang lắng nghe tại ws://${host}:${actualPort}`);
  });
}
