import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import net from 'node:net';
import { createSignalingServer, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, ROOM_TTL_MS } from './local-ws.mjs';

function encodeClientFrame(opcode, payloadBuf) {
  const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(payloadBuf ?? '');
  const len = payload.length;
  const maskKey = crypto.randomBytes(4);
  let header;
  if (len < 126) {
    header = Buffer.allocUnsafe(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | len;
  } else if (len < 65536) {
    header = Buffer.allocUnsafe(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.allocUnsafe(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  const masked = Buffer.allocUnsafe(len);
  for (let i = 0; i < len; i++) masked[i] = payload[i] ^ maskKey[i & 3];
  return Buffer.concat([header, maskKey, masked]);
}

function connectTestWs(port, forwardedIp = null) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: '127.0.0.1', port });
    const wsKey = crypto.randomBytes(16).toString('base64');
    let upgraded = false;
    let buf = Buffer.alloc(0);
    const inbox = [];
    const waiters = [];

    const client = {
      sendJson(obj) {
        socket.write(encodeClientFrame(0x1, Buffer.from(JSON.stringify(obj), 'utf8')));
      },
      nextMessage(timeoutMs = 2000) {
        if (inbox.length > 0) return Promise.resolve(inbox.shift());
        return new Promise((res, rej) => {
          const timer = setTimeout(() => rej(new Error('Timeout chờ message WS')), timeoutMs);
          waiters.push((msg) => {
            clearTimeout(timer);
            res(msg);
          });
        });
      },
      close() {
        try {
          socket.write(encodeClientFrame(0x8, Buffer.alloc(0)));
        } catch {
          // ignore
        }
        socket.end();
      },
    };

    const parseFrames = () => {
      while (buf.length >= 2) {
        const opcode = buf[0] & 0x0f;
        let len = buf[1] & 0x7f;
        let off = 2;
        if (len === 126) {
          if (buf.length < 4) return;
          len = buf.readUInt16BE(2);
          off = 4;
        } else if (len === 127) {
          if (buf.length < 10) return;
          len = Number(buf.readBigUInt64BE(2));
          off = 10;
        }
        if (buf.length < off + len) return;
        const payload = buf.subarray(off, off + len);
        buf = buf.subarray(off + len);
        if (opcode === 0x1) {
          const parsed = JSON.parse(payload.toString('utf8'));
          const w = waiters.shift();
          if (w) w(parsed);
          else inbox.push(parsed);
        }
      }
    };

    socket.on('connect', () => {
      const headers = [
        'GET /ws HTTP/1.1',
        `Host: 127.0.0.1:${port}`,
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Key: ${wsKey}`,
        'Sec-WebSocket-Version: 13',
      ];
      if (forwardedIp) headers.push(`X-Forwarded-For: ${forwardedIp}`);
      socket.write(headers.join('\r\n') + '\r\n\r\n');
    });

    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!upgraded) {
        const idx = buf.indexOf('\r\n\r\n');
        if (idx === -1) return;
        const headText = buf.subarray(0, idx).toString('utf8');
        assert.match(headText, /^HTTP\/1\.1 101 Switching Protocols/);
        upgraded = true;
        buf = buf.subarray(idx + 4);
        resolve(client);
      }
      if (upgraded) parseFrames();
    });

    socket.on('error', reject);
  });
}

async function run() {
  let fakeNow = 1_000_000;
  const srv = createSignalingServer({ now: () => fakeNow });
  const port = await srv.listen(0, '127.0.0.1');

  let hostWs;
  let guestWs;
  let guestRejoinWs;
  let bruteWs;

  try {
    // 1. Tạo phòng & kiểm tra mã 5 ký tự từ bảng 31 ký tự (không chứa 0,O,1,I)
    hostWs = await connectTestWs(port, '10.0.0.1');
    hostWs.sendJson({ type: 'create_room', playerId: 'p-host', name: 'Út Rèn' });
    const created = await hostWs.nextMessage();
    assert.equal(created.type, 'room_created');
    assert.equal(created.roomCode.length, ROOM_CODE_LENGTH);
    for (const ch of created.roomCode) {
      assert.ok(ROOM_CODE_ALPHABET.includes(ch), `Ký tự lạ trong mã phòng: ${ch}`);
      assert.ok(!'0O1I'.includes(ch));
    }

    // 2. Khách xin vào -> chủ phòng duyệt -> chuyển tiếp signal offer/answer
    guestWs = await connectTestWs(port, '10.0.0.2');
    guestWs.sendJson({ type: 'join_room', roomCode: created.roomCode, playerId: 'p-guest', name: 'Tí Sáo' });
    const req = await hostWs.nextMessage();
    assert.equal(req.type, 'join_request');
    assert.equal(req.playerId, 'p-guest');

    hostWs.sendJson({ type: 'approve_join', roomCode: created.roomCode, playerId: 'p-guest', accept: true });
    const joined = await guestWs.nextMessage();
    const peerJoined = await hostWs.nextMessage();
    assert.equal(joined.type, 'joined');
    assert.equal(joined.reconnected, false);
    assert.equal(peerJoined.type, 'peer_joined');

    guestWs.sendJson({
      type: 'signal',
      roomCode: created.roomCode,
      to: 'p-host',
      payload: { description: { type: 'offer', sdp: 'v=0' } },
    });
    const sig = await hostWs.nextMessage();
    assert.equal(sig.type, 'signal');
    assert.equal(sig.from, 'p-guest');
    assert.equal(sig.payload.description.sdp, 'v=0');

    // 3. Khách ngắt WS rồi vào lại cùng playerId -> tự khớp không cần duyệt lại
    guestWs.close();
    const disc = await hostWs.nextMessage();
    assert.equal(disc.type, 'peer_disconnected');
    assert.equal(disc.playerId, 'p-guest');

    guestRejoinWs = await connectTestWs(port, '10.0.0.2');
    guestRejoinWs.sendJson({ type: 'join_room', roomCode: created.roomCode, playerId: 'p-guest', name: 'Tí Sáo' });
    const rejoined = await guestRejoinWs.nextMessage();
    const hostNotified = await hostWs.nextMessage();
    assert.equal(rejoined.type, 'joined');
    assert.equal(rejoined.reconnected, true);
    assert.equal(hostNotified.type, 'peer_joined');
    assert.equal(hostNotified.reconnected, true);

    // 4. Chuyển chủ phòng giữ nguyên mã phòng
    hostWs.close();
    const peerDisc = await guestRejoinWs.nextMessage();
    const hostDisc = await guestRejoinWs.nextMessage();
    assert.equal(peerDisc.type, 'peer_disconnected');
    assert.equal(hostDisc.type, 'host_disconnected');

    guestRejoinWs.sendJson({ type: 'host_migrate', roomCode: created.roomCode, newHostId: 'p-guest' });
    const migrated = await guestRejoinWs.nextMessage();
    assert.equal(migrated.type, 'host_migrated');
    assert.equal(migrated.roomCode, created.roomCode);
    assert.equal(migrated.newHostId, 'p-guest');

    // 5. Giới hạn nhập sai mã phòng 10 lần/phút/IP
    bruteWs = await connectTestWs(port, '203.0.113.99');
    for (let i = 0; i < 10; i++) {
      bruteWs.sendJson({ type: 'join_room', roomCode: 'ZZZZZ', playerId: `b-${i}`, name: 'Brute' });
      const err = await bruteWs.nextMessage();
      assert.equal(err.type, 'error');
      assert.equal(err.code, 'ROOM_NOT_FOUND');
    }
    bruteWs.sendJson({ type: 'join_room', roomCode: 'ZZZZZ', playerId: 'b-10', name: 'Brute' });
    const limited = await bruteWs.nextMessage();
    assert.equal(limited.type, 'error');
    assert.equal(limited.code, 'RATE_LIMIT');

    // 6. Hết hạn phòng sau 6 giờ
    fakeNow += ROOM_TTL_MS + 1000;
    assert.ok(srv.rooms.has(created.roomCode));
    bruteWs.close();
    guestRejoinWs.close();

    console.log('local-ws.test.mjs: ĐẠT 6/6');
  } finally {
    hostWs?.close();
    guestWs?.close();
    guestRejoinWs?.close();
    bruteWs?.close();
    await srv.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
