import { SUSPECT_INFO } from '../data/storyFull';
import { getInformerView } from '../sim/full/informer';
import { SimSession } from '../sim/session';
import { createInitialState } from '../sim/state';
import { ActorId, CommandDraft, DebugOp, GameState, HeldInput, PlayerId, SuspectId } from '../sim/types';
import { ChunkReassembler, isChunkPacket } from './chunking';
import { PeerSession } from './peerSession';
import { PrivatePlayerInfo, RelHostToGuest } from './protocol';
import { applySnapshotToLocalState, decodeSnapshot, encodeSnapshot, PublicSnapshot, registerPrivateField } from './snapshot';

/**
 * T-045 #2, #12 — PHÉP THỬ KHÔNG PHỤ THUỘC (chạy trong `npm run net:test`).
 *
 * Ý chính: cùng seed, cùng chuỗi lệnh, chỉ đổi điều bí mật (kẻ chỉ điểm là ai / phiếu của B / Tí có gặp mạ không). Nếu MỌI gói
 * gửi tới một máy khách giống nhau từng byte thì máy đó không thể suy ra điều bí mật, dù đọc gói bằng devtools. Không dò chuỗi
 * chữ, nên bắt được cả rò rỉ gián tiếp (thời điểm, số dòng log, trần an toàn, rng lệch…).
 *
 * Gói lấy ở ĐÚNG chỗ `PeerSession` của chủ phòng đẩy xuống hai DataChannel (kênh giả): snapshot nhị phân, gói riêng, byte trần
 * an toàn, `start_match`, phòng chờ. Bỏ duy nhất một loại: `stage_save` — GIỚI HẠN ĐÃ BIẾT, bản lưu vẫn chứa mọi bí mật tới mọi
 * máy (GDD 5.9.2, T-027). Phép thử này KHÔNG chứng minh gì về người đọc `stage_save`.
 *
 * Hai bộ (quy ước `runLong` của T-062, docs/TECH.md §8.3.1):
 * - `run()` trong `npm test`: đủ 4 tình huống (a)–(d) × cả 3 kẻ chỉ điểm × mọi ngoại lệ, đoạn ngắn (đi nhanh qua ngày bằng phím Đợi).
 * - `runLong()` trong `npm run sim:test:long` / `test:all`: (a) trọn ngày 27 và 28 tới 19:00 ở tốc độ thật, (b) chạy tiếp qua
 *   khám, H3, đêm 28 tới sáng 29, (c) Hội ý đủ giờ. Bộ so gói là MỘT, giống hệt ở hai bộ.
 */

type Check = (name: string, cond: boolean, detail?: string) => void;

const H = 'p-host';
const SUSPECTS: readonly SuspectId[] = ['tu_keo', 'do_luong', 'nam_cuoi'];
const TICK = 50;
const SEED = 7;
const IDLE: HeldInput = { moveX: 0, moveY: 0, sneak: false, run: false, interact: false };

type Packet =
  | { ch: 'state' | 'byte'; bytes: Uint8Array }
  | { ch: 'rel'; msg: RelHostToGuest; json: string };
type Draft = Record<string, unknown> & { type: string };

/** Một phòng: chủ phòng thật (`PeerSession`, `SimSession`) và các máy khách giả chỉ ghi lại mọi gói nhận được. */
class Room {
  readonly host: PeerSession;
  readonly sim: SimSession;
  private readonly seq = new Map<PlayerId, number>();
  private readonly inbox = new Map<PlayerId, Packet[]>();
  private clockMs = 1_000_000;

  constructor(seed: number, actors: Array<[PlayerId, ActorId]>) {
    const now = (): number => this.clockMs;
    this.host = new PeerSession({ signalingUrl: 'ws://127.0.0.1:1', playerId: H, playerName: H, now });
    const h = this.host as unknown as {
      role: string;
      hostId: string;
      peers: Map<PlayerId, unknown>;
      lobbyPeers: Map<PlayerId, unknown>;
    };
    h.role = 'host';
    h.hostId = H;
    for (const [id] of actors) {
      h.lobbyPeers.set(id, { playerId: id, name: id, connected: true, leftExternalCall: true, ready: true });
      if (id !== H) h.peers.set(id, this.fakeGuest(id, now));
    }
    const sim = this.host.startMatch({
      seed,
      mainActor: actors[0][1],
      levelId: 'full',
      earsOn: true,
      players: actors.map(([id, actorId]) => ({ id, name: id, actorId })),
    });
    if (!sim) throw new Error('secrecy: không mở được ván');
    this.sim = sim;
  }

  private fakeGuest(id: PlayerId, now: () => number): Record<string, unknown> {
    this.inbox.set(id, []);
    const chunks = new ChunkReassembler({ now });
    const push = (p: Packet): void => void this.inbox.get(id)?.push(p);
    const raw = (d: ArrayBuffer | Uint8Array): Uint8Array => (d instanceof Uint8Array ? d.slice() : new Uint8Array(d));
    return {
      peerId: id,
      name: id,
      connected: true,
      disconnectedAtMs: null,
      aiTakenOver: false,
      lastVoicePacketAtMs: 0,
      lastSentSafeByte: -1,
      stateDc: {
        readyState: 'open',
        send: (d: string | ArrayBuffer) => push({ ch: 'state', bytes: typeof d === 'string' ? new TextEncoder().encode(d) : raw(d) }),
      },
      relDc: {
        readyState: 'open',
        send: (d: string | ArrayBuffer | Uint8Array) => {
          if (typeof d !== 'string') return push({ ch: 'byte', bytes: raw(d) });
          let json = d;
          if (isChunkPacket(d)) {
            const r = chunks.feed(d);
            if (r.kind !== 'complete') return;
            json = r.json;
          }
          const msg = JSON.parse(json) as RelHostToGuest;
          if (msg.type !== 'stage_save') push({ ch: 'rel', msg, json });
        },
      },
    };
  }

  get state(): GameState {
    return this.sim.state;
  }

  /** Dựng tiền điều kiện (chỉ chủ phòng gửi được `debug`). */
  debug(op: DebugOp): void {
    this.sim.enqueue({ type: 'debug', playerId: H, op });
  }
  set(path: string, value: unknown): void {
    this.debug({ kind: 'set', path, value });
  }
  put(actorId: ActorId, tx: number, ty: number): void {
    this.debug({ kind: 'teleport', actorId, tx, ty });
  }

  /** Lệnh người chơi: chủ phòng đi thẳng, khách đi qua đúng cửa kiểm duyệt `handleValidatedGuestCommand`. */
  send(playerId: PlayerId, draft: Draft): void {
    if (playerId === H) {
      this.sim.enqueue({ ...draft, playerId } as unknown as CommandDraft);
      return;
    }
    const seq = (this.seq.get(playerId) ?? 0) + 1;
    this.seq.set(playerId, seq);
    const ok = this.host.handleValidatedGuestCommand({ peerId: playerId }, { ...draft, playerId, seq, tick: this.state.tick + 1 });
    if (!ok) throw new Error(`secrecy: lệnh ${draft.type} của ${playerId} bị từ chối`);
  }

  /** Một tick 50 ms như vòng lặp chủ phòng thật; `snapshot` = tick này có gửi ảnh chụp (15 Hz ≈ 2 trong 3 tick). */
  tick(snapshot = true, beforeSend?: () => void): void {
    this.clockMs += TICK;
    this.host.stepHostFrame(TICK);
    beforeSend?.();
    if (snapshot) this.broadcast();
  }
  ticks(n: number): void {
    for (let i = 0; i < n; i++) this.tick();
  }
  broadcast(): void {
    (this.host as unknown as { broadcastPublicSnapshots: () => void }).broadcastPublicSnapshots();
  }

  drain(playerId: PlayerId): Packet[] {
    const out = this.inbox.get(playerId) ?? [];
    this.inbox.set(playerId, []);
    return out;
  }
  drainAll(): void {
    for (const id of this.inbox.keys()) this.inbox.set(id, []);
  }
  close(): void {
    this.host.destroy();
  }
}

/* ---------------- So gói ---------------- */

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** Đường dẫn khác nhau đầu tiên giữa hai giá trị JSON (để báo lỗi đọc được). */
function firstDiff(a: unknown, b: unknown, path = ''): string | null {
  if (Object.is(a, b)) return null;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return `${path}: ${JSON.stringify(a)?.slice(0, 90)} / ${JSON.stringify(b)?.slice(0, 90)}`;
  }
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = firstDiff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], path ? `${path}.${k}` : k);
    if (d) return d;
  }
  return null;
}

/** (b): bỏ ĐÚNG các trường được phép khác — vị trí, hướng của 3 nghi phạm (khung hoạt ảnh máy khách tự suy từ vị trí). */
function stripSuspectPose(s: PublicSnapshot): PublicSnapshot {
  return { ...s, enemies: s.enemies.map((e) => (e.kind === 'suspect' ? { ...e, x: 0, y: 0, angleDeg: 0 } : e)) };
}

function losslessDecode(bytes: Uint8Array, snap: PublicSnapshot): boolean {
  const again = encodeSnapshot(snap, { forceBinary: true });
  return typeof again !== 'string' && sameBytes(new Uint8Array(again), bytes);
}

/** `loose`: chỉ dùng cho (b), so snapshot sau khi bỏ trường được phép khác; mọi gói khác vẫn từng byte. */
function diffPackets(a: Packet[], b: Packet[], loose = false): string | null {
  if (a.length !== b.length) return `số gói ${a.length} / ${b.length}`;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (x.ch !== y.ch) return `gói ${i}: kênh ${x.ch} / ${y.ch}`;
    if (x.ch === 'rel' || y.ch === 'rel') {
      if (x.ch === 'rel' && y.ch === 'rel' && x.json !== y.json) return `gói ${x.msg.type}: ${firstDiff(x.msg, y.msg)}`;
      continue;
    }
    if (sameBytes(x.bytes, y.bytes)) continue;
    if (x.ch === 'byte') return `byte trần an toàn ${x.bytes[0]} / ${y.bytes[0]}`;
    const sx = decodeSnapshot(x.bytes);
    const sy = decodeSnapshot(y.bytes);
    // `loose` so bản đã giải mã, nên phải chắc giải mã không bỏ sót byte nào (trường mới ghi vào gói mà bên đọc chưa biết).
    if (loose && !(losslessDecode(x.bytes, sx) && losslessDecode(y.bytes, sy))) return `snapshot tick ${sx.tick}: có byte không giải mã được`;
    const d = loose ? firstDiff(stripSuspectPose(sx), stripSuspectPose(sy)) : (firstDiff(sx, sy) ?? 'byte khác nhau');
    if (d) return `snapshot tick ${sx.tick}: ${d}`;
  }
  return null;
}

/** Chạy song song nhiều phòng chỉ khác điều bí mật, so gói tới `watch` mỗi tick. Giữ khác biệt đầu tiên (kèm giờ trong ván). */
class Lockstep {
  firstLeak: string | null = null;
  /** Số gói đã so / số gói TỐI THIỂU phải có (mỗi ảnh chụp kèm một gói riêng) — chống phép thử rỗng. */
  compared = 0;
  expected = 0;
  constructor(
    readonly rooms: Room[],
    readonly watch: PlayerId,
    readonly loose = false
  ) {
    for (const r of rooms) r.drainAll();
  }
  compare(): void {
    const packs = this.rooms.map((r) => r.drain(this.watch));
    for (const r of this.rooms) r.drainAll();
    this.compared += packs[0].length;
    if (this.firstLeak) return;
    for (let i = 1; i < packs.length; i++) {
      const d = diffPackets(packs[0], packs[i], this.loose);
      if (!d) continue;
      const s = this.rooms[0].state;
      const hh = Math.floor(s.clockMinutes / 60);
      const mm = String(Math.floor(s.clockMinutes % 60)).padStart(2, '0');
      this.firstLeak = `phòng 0 và ${i}, ngày ${s.day} ${hh}:${mm} — ${d}`;
      return;
    }
  }
  /** Chạy tới khi hết `ticks` hoặc `until` đúng ở phòng bất kỳ (tick đó KHÔNG được so). */
  run(ticks: number, opts: { act?: (r: Room, t: number) => void; until?: (s: GameState) => boolean } = {}): number {
    let t = 0;
    for (; t < ticks; t++) {
      const snap = this.rooms[0].state.tick % 3 !== 2;
      for (const r of this.rooms) {
        opts.act?.(r, t);
        r.tick(snap);
      }
      if (opts.until && this.rooms.some((r) => opts.until?.(r.state))) {
        for (const r of this.rooms) r.drainAll();
        break;
      }
      if (snap) this.expected += 2;
      this.compare();
    }
    return t;
  }
  /** Không gói nào khác VÀ đã thật sự so đủ gói. */
  get identical(): boolean {
    return this.firstLeak === null && this.expected > 0 && this.compared >= this.expected;
  }
  get summary(): string {
    return `${this.firstLeak ?? 'không khác'} (${this.compared} gói, cần ≥ ${this.expected})`;
  }
  close(): void {
    for (const r of this.rooms) r.close();
  }
}

function informerRooms(actors: Array<[PlayerId, ActorId]>): Room[] {
  return SUSPECTS.map((id) => {
    const r = new Room(SEED, actors);
    r.set('chiDiemId', id);
    r.tick(false);
    return r;
  });
}

/** Phím giữ "ngẫu nhiên" nhưng tất định theo tick (cùng chuỗi ở mọi phòng) — không đọc trạng thái ván. */
function scriptedInput(t: number, salt: number): HeldInput | null {
  if (t % 23 !== salt % 23) return null;
  const k = Math.imul(t + salt * 7919, 2654435761) >>> 0;
  const axis = (v: number): -1 | 0 | 1 => ((v % 3) - 1) as -1 | 0 | 1;
  return { ...IDLE, moveX: axis(k >>> 5), moveY: axis(k >>> 9), run: (k >>> 13) % 5 === 0, sneak: (k >>> 17) % 4 === 0 };
}

function lastPrivate(packets: Packet[]): PrivatePlayerInfo | null {
  for (let i = packets.length - 1; i >= 0; i--) {
    const p = packets[i];
    if (p.ch === 'rel' && p.msg.type === 'private_info') return p.msg.data;
  }
  return null;
}
function lastSnapshot(packets: Packet[]): PublicSnapshot | null {
  for (let i = packets.length - 1; i >= 0; i--) {
    const p = packets[i];
    if (p.ch === 'state') return decodeSnapshot(p.bytes);
  }
  return null;
}
/** Mọi chữ trong loạt gói (chỉ để kiểm "dòng này không tới máy kia"). */
function allText(packets: Packet[]): string {
  return packets.map((p) => (p.ch === 'rel' ? p.json : p.ch === 'state' ? JSON.stringify(decodeSnapshot(p.bytes)) : '')).join('\n');
}
function guestLocalState(id: PlayerId, actorId: ActorId): GameState {
  return createInitialState({ seed: 0, mainActor: actorId, levelId: 'full', mode: 'online', players: [{ id, name: id, actorId }] });
}

export const title = 'T-045 bí mật trên mạng: phép thử không phụ thuộc';

/** Bộ nhanh (`npm test`). */
export function run(check: Check): void {
  caseNoReport(check, false);
  caseReport(check, false);
  caseSeenByOne(check);
  caseCouncils(check, false);
  caseEavesdrop(check);
  caseExceptions(check);
  caseCurrentHolder(check);
  caseTiMeeting(check);
  caseTiCard(check);
  caseSeedAndReveal(check);
  caseCanary(check);
}

/** Bộ dài (`npm run sim:test:long`, `npm run test:all`). */
export function runLong(check: Check): void {
  caseNoReport(check, true);
  caseReport(check, true);
  caseCouncils(check, true);
}

/** Hai người cùng bấm Đợi (T) + Hai Lò trả lời cảnh riêng 17:30 (cảnh này giữ đồng hồ truyện tới khi chọn). */
function pressWait(r: Room, t: number, every: number): void {
  if (t % 50 === 25) r.send(H, { type: 'hai_lo_choice', choice: 'im' });
  if (t % every !== every - 1) return;
  r.send(H, { type: 'skip_phase' });
  r.send('p-b', { type: 'skip_phase' });
}

/* ---------------- (a) không có báo cáo: ngày 27 và ngày 28 tới 19:00 ---------------- */

/** `long`: từng phút ở tốc độ thật. Không thì đi qua mọi mốc của cả hai ngày bằng phím Đợi, mỗi mốc chạy 2 s. */
function caseNoReport(check: Check, long: boolean): void {
  const tag = long ? 'long-' : '';
  const utAt = long ? [1600, 2000, 2400] : [10, 40, 70];
  // Chủ phòng cầm Hai Lò, B cầm Tí; Khải và Út do AI (AI Út đứng gần kẻ thật ở lúc khác nhau mỗi phòng — phải không lộ gì).
  const ls = new Lockstep(informerRooms([[H, 'hai_lo'], ['p-b', 'ti_sao']]), 'p-b');
  const act = (r: Room, t: number): void => {
    const a = scriptedInput(t, 3);
    if (a) r.send(H, { type: 'input', input: a });
    const b = scriptedInput(t, 11);
    if (b) r.send('p-b', { type: 'input', input: b });
    pressWait(r, t, long ? Infinity : 40);
    // Tiền điều kiện: ngày 27, AI Út bị đưa tới sát từng nghi phạm lần lượt → mỗi phòng Út nhận ra kẻ thật ở một lúc khác nhau.
    const e = r.state.enemies.find((x) => x.suspectId === SUSPECTS[utAt.indexOf(t)]);
    if (e) r.debug({ kind: 'teleport_px', actorId: 'ut_ren', x: e.x, y: e.y + 12 });
  };
  const n = ls.run(20_000, { act, until: (s) => s.day === 28 && s.clockMinutes >= 19 * 60 });
  const s0 = ls.rooms[0].state;
  check(
    `T045-2a-${tag}no-report-byte-identical`,
    ls.identical && s0.day === 28 && s0.clockMinutes >= 19 * 60 && (!long || n > 15_000),
    `${ls.summary} · ${n} tick, tới ngày ${s0.day} phút ${s0.clockMinutes.toFixed(0)}`
  );
  const utTicks = ls.rooms.map((r) => r.state.utRecognizedDay);
  check(
    `T045-2a-${tag}setup-not-empty`,
    new Set(ls.rooms.map((r) => r.state.chiDiemId)).size === 3 &&
      utTicks.every((d) => d !== null) &&
      ls.rooms.every((r) => !r.state.informer?.walkSeenBy && !r.state.informer?.utShownTo),
    ls.rooms.map((r) => `${r.state.chiDiemId} cg=${r.state.canhGiac} út=${r.state.utRecognizedDay} báo=${Boolean(r.state.informer?.walkSeenBy)}`).join(' | ')
  );
  ls.close();
}

/* ---------------- (b) có báo cáo, rồi chạy tiếp qua H3, đêm 28 tới sáng 29 ---------------- */

/** Cả 3 nghi phạm cùng chỗ, cùng lộ trình, cùng thấy A mang đồ cấm trong một tick. B ở buồng nam, khung camera không có họ. */
function reportRooms(): Room[] {
  const rooms = informerRooms([[H, 'hai_lo'], ['p-b', 'ti_sao']]);
  for (const r of rooms) {
    r.set('day', 28);
    r.debug({ kind: 'set_clock', minutes: 7 * 60 });
    r.put('hai_lo', 36, 21);
    r.put('ti_sao', 7, 17);
    r.state.enemies.forEach((e, i) => {
      if (e.kind !== 'suspect') return;
      const pose = { x: 36 * 16 + 8, y: 18 * 16 + 8, angleDeg: 90, savedAngleDeg: 90, patrolId: 'R_SUSPECT_2', waypointIndex: 1 };
      for (const [k, v] of Object.entries(pose)) r.set(`enemies.${i}.${k}`, v);
    });
    r.set('actors.hai_lo.bag', ['wire']);
    r.set('actors.hai_lo.bagPayloads', [null]);
    r.tick(false);
  }
  return rooms;
}

function caseReport(check: Check, long: boolean): void {
  const tag = long ? 'long-' : '';
  const ls = new Lockstep(reportRooms(), 'p-b', true);
  for (let i = 0; i < 100 && ls.rooms.some((r) => !r.state.suspectReport); i++) ls.run(1);
  const started = ls.rooms.map((r) => r.state.suspectReport?.remainingMs ?? -1);
  check(`T045-2b-${tag}setup-all-report-same-tick`, started.every((x) => x > 0 && x === started[0]), started.join(','));
  ls.run(200);
  // Tiền điều kiện: hắn thật sự rời lộ trình (vị trí khác nhau giữa các phòng), nếu không phép thử là rỗng.
  const pose = ls.rooms.map((r) =>
    r.state.enemies.filter((e) => e.kind === 'suspect').map((e) => `${e.x.toFixed(0)},${e.y.toFixed(0)}`).join(';')
  );
  check(`T045-2b-${tag}setup-informer-really-walks`, new Set(pose).size === 3, pose.join(' | '));
  ls.run(215);
  const after = ls.rooms.map((r) => r.state);
  check(
    `T045-2b-${tag}public-consequence`,
    after.every((s) => s.canhGiac === 1 && s.actors.hai_lo.suspicion >= 30 && s.actors.hai_lo.flaggedForSearchToday),
    after.map((s) => `cg=${s.canhGiac} sus=${s.actors.hai_lo.suspicion} khám=${s.actors.hai_lo.flaggedForSearchToday}`).join(' | ')
  );
  check(`T045-2b-${tag}report-byte-identical`, ls.identical, ls.summary);
  // Hắn lệch pha lộ trình so với hai người kia không được làm lệch gì khác về sau: khám 17:00, H3, đêm 28 (lính và đèn rọi rút
  // rng; 21:00 nghi phạm biến mất), 5:30 sáng 29 (hiện lại).
  if (long) {
    ls.run(6000, { act: (r, t) => pressWait(r, t, 160), until: (s) => s.phase === 'night' });
    ls.run(1300, { until: (s) => s.day === 29 });
  } else {
    for (const r of ls.rooms) {
      r.set('h3State.triggered', true);
      r.set('h3State.phase', 'done');
      r.set('haiLoPrivate.triggered', true);
      r.debug({ kind: 'set_clock', minutes: 20 * 60 + 58 });
      r.put('hai_lo', 7, 18);
    }
    ls.run(200, { until: (s) => s.phase === 'night' });
    ls.run(150);
    ls.run(60, { act: (r, t) => pressWait(r, t, 20), until: (s) => s.day === 29 });
  }
  ls.run(100);
  const end = ls.rooms[0].state;
  check(
    `T045-2b-${tag}tail-to-day29-byte-identical`,
    ls.identical && end.day === 29 && end.h3State.phase === 'done' && end.enemies.filter((e) => e.kind === 'suspect').length === 3,
    `${ls.summary}, tới ngày ${end.day} ${end.phase}`
  );
  ls.close();
}

/**
 * (b), nửa bất đối xứng: chỉ MỘT nghi phạm thấy AI Khải mang đồ cấm, không người chơi nào ở gần. Chỉ ở phòng mà người đó là kẻ
 * thật mới có báo cáo đang đếm. Trước khi 20 s hết, máy khách không được thấy gì khác ngoài vị trí của hắn — nếu không thì cứ
 * giơ đồ cấm trước từng người là biết ngay ai (vd. đánh dấu khám lúc vừa thấy, trần an toàn của Khải đổi khi hắn rời đi).
 */
function caseSeenByOne(check: Check): void {
  for (const witness of SUSPECTS) {
    const rooms = informerRooms([[H, 'hai_lo'], ['p-b', 'ti_sao']]);
    for (const r of rooms) {
      r.set('day', 28);
      r.debug({ kind: 'set_clock', minutes: 7 * 60 });
      r.put('hai_lo', 8, 18);
      r.put('ti_sao', 7, 17);
      r.put('thay_khai', 33, 21);
      r.set('actors.thay_khai.aiMode', 'wait');
      r.state.enemies.forEach((e, i) => {
        if (!e.suspectId) return;
        // Người chứng kiến đứng yên cạnh Khải (không lộ trình), nhìn thẳng vào ông; hai người kia ở nhà ăn.
        const at = e.suspectId === witness ? { x: 35 * 16 + 8, y: 21 * 16 + 8, angleDeg: 180, savedAngleDeg: 180, patrolId: '' } : { x: 48 * 16 + 8, y: 30 * 16 + 8, patrolId: '' };
        for (const [k, v] of Object.entries(at)) r.set(`enemies.${i}.${k}`, v);
      });
      r.set('actors.thay_khai.bag', ['wire']);
      r.set('actors.thay_khai.bagPayloads', [null]);
      r.tick(false);
    }
    const ls = new Lockstep(rooms, 'p-b', true);
    ls.run(380, { act: (r, t) => t === 40 && r.set('actors.thay_khai.bag', []) });
    const reporting = rooms.map((r) => r.state.suspectReport !== null);
    check(
      `T045-2b-seen-by-one-identical-until-report-${witness}`,
      ls.identical && reporting.filter(Boolean).length === 1 && reporting[SUSPECTS.indexOf(witness)],
      `${ls.summary} · đang đi báo: ${reporting.join(',')}`
    );
    ls.close();
  }
}

/* ---------------- (c) Hội ý: phiếu của B không tới A trước khi lật ---------------- */

type CouncilId = 'h1' | 'h3' | 'h5';
interface CouncilView {
  active: boolean;
  phase: string;
  votes: Partial<Record<ActorId, string>>;
  votedActors?: ActorId[];
}
const hostCouncil = (s: GameState, id: CouncilId): CouncilView => (id === 'h3' ? s.h3State : id === 'h1' ? s.h1State : s.h5State);
const sentCouncil = (s: PublicSnapshot | null, id: CouncilId): CouncilView | undefined =>
  id === 'h3' ? s?.h3State : id === 'h1' ? s?.m2Public?.h1State : s?.m2Public?.h5State;

const COUNCILS: Array<{ id: CouncilId; votes: Draft[]; setup: (r: Room) => void }> = [
  {
    id: 'h1',
    votes: (['a', 'b', 'c'] as const).map((choice) => ({ type: 'h1_vote', choice })),
    setup: (r) => r.debug({ kind: 'jump_phase', phase: 'meal' }),
  },
  {
    id: 'h3',
    votes: [
      { type: 'h3_vote', choice: 'a' },
      { type: 'h3_vote', choice: 'c' },
      ...SUSPECTS.map((suspectId) => ({ type: 'h3_vote', choice: 'b', suspectId })),
    ],
    setup: (r) => {
      r.set('day', 28);
      r.set('cluesRead', ['clue_1']); // nhóm có manh mối → phương án b mở
      r.debug({ kind: 'set_clock', minutes: 19 * 60 });
    },
  },
  {
    id: 'h5',
    votes: (['a', 'b'] as const).map((choice) => ({ type: 'h5_vote', choice })),
    setup: (r) => {
      r.debug({ kind: 'jump_phase', phase: 'night30' });
      for (const [k, v] of Object.entries({ triggered: true, active: true, phase: 'deliberate', phaseTimerMs: 15000 })) r.set(`h5State.${k}`, v);
    },
  },
];

/** `long`: đủ giờ bàn thật. Không thì sau khi B chọn, rút đồng hồ bàn còn 1 s ở mọi phòng (cùng một lệnh) rồi so tới lúc lật. */
function caseCouncils(check: Check, long: boolean): void {
  const tag = long ? 'long-' : '';
  for (const { id, votes, setup } of COUNCILS) {
    // Chủ phòng cầm Hai Lò, B cầm Khải (người bỏ phiếu), A cầm Tí (máy bị soi). Mỗi phòng B chọn một kiểu.
    const rooms = votes.map(() => {
      const r = new Room(SEED, [[H, 'hai_lo'], ['p-b', 'thay_khai'], ['p-a', 'ti_sao']]);
      setup(r);
      for (let i = 0; i < 3; i++) r.tick(false);
      return r;
    });
    const ls = new Lockstep(rooms, 'p-a');
    ls.run(10);
    const open = rooms.every((r) => hostCouncil(r.state, id).active);
    rooms.forEach((r, i) => r.send('p-b', votes[i]));
    ls.run(30);
    const recorded = rooms.map((r) => hostCouncil(r.state, id).votes.thay_khai);
    const mid = rooms.map((r) => {
      r.broadcast();
      const c = sentCouncil(lastSnapshot(r.drain('p-a')), id);
      return { votes: Object.keys(c?.votes ?? { thieu: 1 }), voted: c?.votedActors ?? [] };
    });
    if (!long) for (const r of rooms) r.set(`${id}State.phaseTimerMs`, 1000);
    if (!long && id === 'h3') ls.run(25); // hết phần mở đầu (3 s) trước, rồi mới tới phần bàn
    if (!long && id === 'h3') for (const r of rooms) r.set('h3State.phaseTimerMs', 1000);
    ls.run(1500, { until: (s) => !['intro', 'gather', 'deliberate'].includes(hostCouncil(s, id).phase) });
    check(
      `T045-2c-${tag}${id}-sealed-byte-identical`,
      open && ls.identical && recorded.every((v, i) => v === votes[i].choice),
      `mở=${open} phiếu B=${recorded.join(',')} · ${ls.summary}`
    );
    check(
      `T045-2c-${tag}${id}-only-has-voted`,
      mid.every((x) => x.votes.length === 0 && x.voted.length === 1 && x.voted[0] === 'thay_khai'),
      JSON.stringify(mid)
    );
    const revealed = rooms.map((r) => {
      for (let i = 0; i < 60 && !['reveal', 'done'].includes(hostCouncil(r.state, id).phase); i++) r.tick(false);
      r.drainAll();
      r.broadcast();
      return sentCouncil(lastSnapshot(r.drain('p-a')), id)?.votes.thay_khai;
    });
    check(`T045-2c-${tag}${id}-shown-at-reveal`, revealed.every((v, i) => v === recorded[i]), `${revealed.join(',')} / ${recorded.join(',')}`);
    ls.close();
  }
}

/* ---------------- (d) thanh Nghe lỏm ---------------- */

function caseEavesdrop(check: Check): void {
  // Thanh khác nhau (0 / 25 / 49) nhưng chưa quá 50 → máy khách không thấy gì khác.
  const meters = [0, 25, 49].map((v) => {
    const r = new Room(SEED, [[H, 'hai_lo'], ['p-b', 'ti_sao']]);
    r.set('eavesdropMeter', v);
    r.tick(false);
    return r;
  });
  const ls = new Lockstep(meters, 'p-b');
  ls.run(120);
  meters[2].broadcast();
  const snap = lastSnapshot(meters[2].drain('p-b'));
  check(
    'T045-2d-meter-not-sent',
    ls.identical && meters[2].state.eavesdropMeter === 49 && snap !== null && !JSON.stringify(snap).includes('eavesdropMeter'),
    ls.summary
  );
  ls.close();

  /** Hai Lò và Khải (B) đứng cạnh nhau ở nhà ăn giờ cơm 27; `near(id)` = nghi phạm nào đứng cách họ 2–3 ô. */
  const talkRooms = (meter: number, near: (id: SuspectId) => boolean): Room[] => {
    const rooms = informerRooms([[H, 'hai_lo'], ['p-b', 'thay_khai']]);
    for (const r of rooms) {
      r.debug({ kind: 'jump_phase', phase: 'meal' });
      r.set('h1State.triggered', true);
      r.set('eavesdropMeter', meter);
      r.put('hai_lo', 44, 30);
      r.put('thay_khai', 45, 30);
      r.state.enemies.forEach((e, i) => {
        if (!e.suspectId) return;
        r.set(`enemies.${i}.x`, (near(e.suspectId) ? 47 : 24) * 16 + 8);
        r.set(`enemies.${i}.y`, 30 * 16 + 8);
      });
      r.tick(false);
    }
    return rooms;
  };

  // Chỉ Tư Kéo đứng gần: B thấy "Có người đứng gần" như nhau ở cả 3 phòng, dù chỉ một phòng thanh ẩn tăng.
  const oneNear = talkRooms(10, (id) => id === 'tu_keo');
  const lsNear = new Lockstep(oneNear, 'p-b');
  oneNear.forEach((r) => r.send('p-b', { type: 'pair_talk', targetActorId: 'hai_lo' }));
  lsNear.run(60);
  check(
    'T045-2d-near-warning-does-not-tell-who',
    lsNear.identical &&
      oneNear.every((r) => r.state.activePairTalk?.eavesdropped === true) &&
      oneNear.map((r) => r.state.eavesdropMeter).join(',') === '30,10,10',
    `${lsNear.summary} thanh=${oneNear.map((r) => r.state.eavesdropMeter).join(',')}`
  );
  lsNear.close();

  // Quá 50: tiếng "xột xoạt" tới bằng sự kiện (tick) + cả 3 nghi phạm trong 8 ô cùng nghiêng tai; giống nhau dù ai là kẻ thật.
  const loud = talkRooms(45, () => true);
  const lsLoud = new Lockstep(loud, 'p-b');
  loud.forEach((r) => r.send('p-b', { type: 'pair_talk', targetActorId: 'hai_lo' }));
  lsLoud.run(3);
  const got = loud.map((r) => {
    r.broadcast();
    const s = lastSnapshot(r.drain('p-b'));
    return { rustle: s?.rustleTick ?? null, listen: s?.enemies.filter((e) => e.kind === 'suspect' && e.listening).length };
  });
  check(
    'T045-2d-rustle-is-an-event',
    lsLoud.identical && got.every((g) => g.rustle !== null && g.listen === 3),
    `${lsLoud.summary} ${JSON.stringify(got)}`
  );
  lsLoud.close();
}

/* ---------------- Ngoại lệ có chủ ý: chỉ tới đúng máy ---------------- */

function caseExceptions(check: Check): void {
  for (const id of SUSPECTS) {
    const info = SUSPECT_INFO[id];
    // 1. Dòng của Út: chỉ máy cầm BAN ĐẦU Út — kể cả khi người khác đang mượn Út.
    {
      const r = new Room(SEED, [[H, 'hai_lo'], ['p-ut', 'ut_ren'], ['p-b', 'ti_sao']]);
      r.set('chiDiemId', id);
      r.tick();
      r.send('p-ut', { type: 'switch_actor', actorId: 'thay_khai' });
      r.tick();
      r.send('p-b', { type: 'switch_actor', actorId: 'ut_ren' });
      r.tick();
      const e = r.state.enemies.find((x) => x.suspectId === id)!;
      r.debug({ kind: 'teleport_px', actorId: 'ut_ren', x: e.x + 24, y: e.y });
      r.ticks(4);
      const ut = lastPrivate(r.drain('p-ut'))?.informer;
      const bPack = r.drain('p-b');
      check(
        `T045-2-exc-ut-line-${id}`,
        r.state.utRecognizedSuspect && ut?.utText === info.utWalkText && ut.notice === info.utWalkText && !allText(bPack).includes(info.utWalkText),
        `nhận ra=${r.state.utRecognizedSuspect} út=${ut?.utText}`
      );
      check(`T045-2-exc-ut-line-counts-for-group-${id}`, lastSnapshot(bPack)?.groupHasClue === true, '');
      r.close();
    }
    // 2. "[Tên] đi về phía văn phòng.": chỉ máy có hắn trong khung camera lúc hắn bắt đầu đi.
    {
      const rooms = reportRooms();
      const r = rooms[SUSPECTS.indexOf(id)];
      for (let i = 0; i < 100 && !r.state.suspectReport; i++) r.tick();
      r.ticks(40);
      const hostSees = getInformerView(r.state, H).walkText;
      const far = r.drain('p-b');
      check(
        `T045-2-exc-walk-line-${id}`,
        r.state.suspectReport !== null &&
          hostSees === info.reportWalkText &&
          !allText(far).includes(info.reportWalkText) &&
          lastSnapshot(far)?.groupHasClue === true,
        `chủ=${hostSees} nhóm có manh mối=${lastSnapshot(far)?.groupHasClue}`
      );
      for (const x of rooms) x.close();
    }
    // 3. Manh mối 1: chỉ người đọc. 4. Manh mối 2: chỉ người nghe được tiếng gõ.
    {
      const r = new Room(SEED, [[H, 'hai_lo'], ['p-a', 'ti_sao'], ['p-b', 'thay_khai']]);
      r.set('chiDiemId', id);
      r.set('day', 28);
      r.set('h1State.triggered', true);
      r.debug({ kind: 'jump_phase', phase: 'meal' });
      r.put('ti_sao', 46, 27);
      r.tick();
      r.send('p-a', { type: 'input', input: { ...IDLE, interact: true } });
      r.ticks(26);
      r.send('p-a', { type: 'input', input: IDLE });
      r.tick();
      const a1 = lastPrivate(r.drain('p-a'))?.informer;
      const b1 = r.drain('p-b');
      check(
        `T045-2-exc-clue1-${id}`,
        a1?.clue1Text === info.clue1Text && !allText(b1).includes(info.clue1Text) && lastSnapshot(b1)?.cluesRead.includes('clue_1') === true,
        `đã đọc=${r.state.cluesRead.join(',')} a=${a1?.clue1Text}`
      );

      r.set('h3State.triggered', true);
      r.set('haiLoPrivate.triggered', true);
      r.debug({ kind: 'set_clock', minutes: 20 * 60 + 5 });
      r.put('ti_sao', 5, 17);
      r.put('thay_khai', 30, 19); // sân trong: cách hầm 2 tường đá
      r.tick();
      r.drainAll();
      r.send('p-a', { type: 'w3_start' });
      r.tick();
      for (const w of ['Lính', 'Không', 'Mái']) {
        r.send('p-a', { type: 'knock_tap', quickWord: w });
        r.tick();
      }
      r.ticks(4);
      const aPack = r.drain('p-a');
      const bPack = r.drain('p-b');
      const a2 = lastPrivate(aPack)?.informer;
      const gait = lastSnapshot(aPack)?.knockState.recentWords.find((w) => w.label);
      const bText = allText(bPack);
      check(
        `T045-2-exc-clue2-${id}`,
        r.state.puzzlesSolved.W3 === true &&
          a2?.clue2Text === info.clue2Text &&
          gait?.label === info.footstepLabel &&
          gait.privateTo === undefined &&
          ![info.footstepLabel, info.clue2Text, ...info.ongCaGaitFrames, info.ongCaNotAWordFrame].some((x) => bText.includes(x)) &&
          lastSnapshot(bPack)?.cluesRead.includes('clue_2') === true,
        `W3=${r.state.puzzlesSolved.W3} a=${a2?.clue2Text} nhịp=${gait?.label}`
      );
      // Máy A áp gói vào trạng thái cục bộ: giao diện đọc đúng chữ của kẻ thật dù máy A không biết `chiDiemId`.
      const local = guestLocalState('p-a', 'ti_sao');
      const snapA = lastSnapshot(aPack);
      if (snapA) applySnapshotToLocalState(local, snapA, lastPrivate(aPack));
      const v = getInformerView(local, 'p-a');
      check(
        `T045-2-guest-ui-view-${id}`,
        v.clue1Text === info.clue1Text && v.clue2Text === info.clue2Text && v.w3Frames?.[3] === info.footstepLabel && local.eavesdropMeter === 0 && local.suspectReport === null,
        JSON.stringify(v).slice(0, 200)
      );
      r.close();
    }
  }
  // W3 với B ở xa: mọi gói tới B giống từng byte dù ai là kẻ thật.
  const rooms = informerRooms([[H, 'hai_lo'], ['p-b', 'ti_sao']]);
  for (const r of rooms) {
    r.set('day', 28);
    r.set('h3State.triggered', true);
    r.set('haiLoPrivate.triggered', true);
    r.debug({ kind: 'set_clock', minutes: 20 * 60 + 5 });
    r.put('hai_lo', 5, 17);
    r.put('ti_sao', 30, 19);
    r.tick(false);
  }
  const ls = new Lockstep(rooms, 'p-b');
  ls.run(120, {
    act: (r, t) => {
      if (t === 5) r.send(H, { type: 'w3_start' });
      const w = ({ 20: 'Lính', 25: 'Không', 30: 'Mái' } as Record<number, string>)[t];
      if (w) r.send(H, { type: 'knock_tap', quickWord: w });
    },
  });
  check(
    'T045-2-w3-far-byte-identical',
    ls.identical && rooms.every((r) => r.state.puzzlesSolved.W3 && r.state.cluesRead.includes('clue_2')),
    ls.summary
  );
  ls.close();
}

/* ---------------- Người nhận thứ ba: máy ĐANG CẦM nhân vật X (D27-a) ---------------- */

function caseCurrentHolder(check: Check): void {
  const applied: unknown[] = [];
  const unregister = registerPrivateField({
    key: 'thu_nghiem',
    audience: { by: 'current_holder', actorId: 'ti_sao' },
    read: (s) => (s as unknown as { thuNghiem?: unknown }).thuNghiem,
    apply: (_local, v) => void applied.push(v),
  });
  const r = new Room(SEED, [[H, 'hai_lo'], ['p-a', 'ti_sao'], ['p-b', 'thay_khai']]);
  try {
    const got = (x: PrivatePlayerInfo | null): boolean => JSON.stringify(x?.fields) === '{"thu_nghiem":{"frame":2}}';
    const none = (x: PrivatePlayerInfo | null): boolean => x !== null && !('fields' in x);
    r.set('thuNghiem', { frame: 2 });
    r.drainAll();
    r.tick();
    let a = lastPrivate(r.drain('p-a'));
    let b = lastPrivate(r.drain('p-b'));
    check('T045-2-holder-only', got(a) && none(b), `a=${JSON.stringify(a?.fields)} b=${JSON.stringify(b?.fields)}`);
    // A trả Tí (đổi sang Út) → từ đúng tick đó không máy nào nhận (Tí là AI).
    r.send('p-a', { type: 'switch_actor', actorId: 'ut_ren' });
    r.tick();
    a = lastPrivate(r.drain('p-a'));
    b = lastPrivate(r.drain('p-b'));
    check('T045-2-holder-released', none(a) && none(b), `a=${JSON.stringify(a?.fields)} b=${JSON.stringify(b?.fields)}`);
    // B mượn Tí → từ đúng tick đó B nhận, A thì không (A vẫn là người cầm BAN ĐẦU).
    r.send('p-b', { type: 'switch_actor', actorId: 'ti_sao' });
    r.tick();
    const packA = r.drain('p-a');
    const packB = r.drain('p-b');
    a = lastPrivate(packA);
    b = lastPrivate(packB);
    check('T045-2-holder-moves-with-control', got(b) && none(a) && r.state.originalOwner.ti_sao === 'p-a', `b=${JSON.stringify(b?.fields)} a=${JSON.stringify(a?.fields)}`);
    // Máy khách: đang nhận → có giá trị; thôi nhận → `undefined` để xóa phần đang vẽ.
    const local = guestLocalState('p-b', 'thay_khai');
    applySnapshotToLocalState(local, lastSnapshot(packB)!, b);
    applySnapshotToLocalState(local, lastSnapshot(packA)!, a);
    check('T045-2-holder-client-apply', JSON.stringify(applied[0]) === '{"frame":2}' && applied.length === 2 && applied[1] === undefined, JSON.stringify(applied));
    // Rớt mạng: Tí về AI → không máy nào nhận.
    (r.host as unknown as { releaseDisconnectedPlayerToAi: (id: PlayerId) => void }).releaseDisconnectedPlayerToAi('p-b');
    r.broadcast();
    a = lastPrivate(r.drain('p-a'));
    b = lastPrivate(r.drain('p-b'));
    check('T045-2-holder-disconnect', none(a) && none(b), `a=${JSON.stringify(a?.fields)} b=${JSON.stringify(b?.fields)}`);
  } finally {
    unregister();
    r.close();
  }
}

/* ---------------- Tí gặp mạ — trường giả thay `fenceMeet` (D27 ý 8, F2; T-047c cắm trường thật) ---------------- */

/** Đúng các phần spec D27 ý 8 đòi: đã gặp, nguồn, cảnh đang chạy, biến thể, khung đang chiếu, số ms đã chiếu. */
interface FakeMeet {
  met: boolean;
  source: 'none' | 'lo_rao';
  running: boolean;
  variant: string;
  frameIdx: number;
  frameMs: number;
}
type MeetState = GameState & { giaMeet?: FakeMeet };

function caseTiMeeting(check: Check): void {
  const unregister = registerPrivateField({
    key: 'gia_fence_meet',
    audience: { by: 'current_holder', actorId: 'ti_sao' },
    secretActions: ['gia_fence_meet'],
    read: (s) => (s as MeetState).giaMeet,
  });
  // Phòng 0: không gặp. Phòng 1: giữ E 2 s → cảnh 3 khung → hậu quả (cờ, thư biến mất). Cùng lệnh, cùng seed, ca CÓ THƯ.
  const rooms = [0, 1].map(() => {
    const r = new Room(SEED, [[H, 'hai_lo'], ['p-a', 'ti_sao'], ['p-b', 'thay_khai']]);
    r.debug({ kind: 'jump_phase', phase: 'night30' });
    r.set('actors.ti_sao.storyItems', ['letter_written', 'ledger_1']);
    r.put('ti_sao', 37, 31);
    r.put('thay_khai', 36, 30); // sân trong hàng ≥ 30: ngõ chợ nằm trong khung camera của B
    r.tick(false);
    r.drainAll();
    return r;
  });
  try {
    const HOLD = 40;
    const FRAME = 30;
    /** Phần T-047c sẽ làm trong mô phỏng; ở đây gán thẳng sau tick, trước lúc gửi. */
    const meet = (r: Room, t: number): void => {
      const s = r.state as MeetState;
      const ti = s.actors.ti_sao;
      const holding = t < HOLD;
      ti.busyActionId = holding ? 'gia_fence_meet' : null;
      ti.busyProgressMs = holding ? (t + 1) * TICK : 0;
      ti.busyTargetMs = holding ? HOLD * TICK : 0;
      ti.busyMeta = holding ? { action: 'gia_fence_meet' } : null;
      if (holding) return;
      const f = Math.floor((t - HOLD) / FRAME);
      const met = f >= 3;
      s.giaMeet = { met, source: met ? 'lo_rao' : 'none', running: !met, variant: 'letter', frameIdx: Math.min(2, f), frameMs: ((t - HOLD) % FRAME) * TICK };
      if (met && !s.flags.nho_gui_tin) {
        s.flags.nho_gui_tin = true;
        ti.storyItems = ti.storyItems.filter((x) => x !== 'letter_written');
        s.logs.push({ tick: s.tick, clockText: '', tag: 'rieng', message: 'Tí gặp mạ.' });
      }
    };
    let leak: string | null = null;
    const frames = new Set<number>();
    const seen = { action: false, flag: false, letterGone: false, frameMs: false };
    for (let t = 0; t < 180; t++) {
      rooms.forEach((r, i) => r.tick(true, i === 1 ? () => meet(r, t) : undefined));
      const d = diffPackets(rooms[0].drain('p-b'), rooms[1].drain('p-b'));
      if (d && !leak) leak = `tick ${t}: ${d}`;
      const pa = rooms[1].drain('p-a');
      const f = lastPrivate(pa)?.fields?.gia_fence_meet as FakeMeet | undefined;
      const sa = lastSnapshot(pa)!;
      if (f) frames.add(f.frameIdx);
      seen.frameMs ||= (f?.frameMs ?? 0) > 0;
      seen.action ||= sa.actors.ti_sao.busyActionId === 'gia_fence_meet' && sa.actors.ti_sao.busyProgressMs > 0;
      seen.flag ||= sa.flags.nho_gui_tin;
      seen.letterGone ||= !sa.actors.ti_sao.storyItems.includes('letter_written');
      rooms[0].drain('p-a');
    }
    const s1 = rooms[1].state;
    check(
      'T045-F2-setup-not-empty',
      s1.flags.nho_gui_tin && !s1.actors.ti_sao.storyItems.includes('letter_written') && rooms[0].state.actors.ti_sao.storyItems.includes('letter_written'),
      ''
    );
    check('T045-F2-meeting-byte-identical-for-others', leak === null, leak ?? '');
    check('T045-F2-holder-gets-everything', frames.size === 3 && Object.values(seen).every(Boolean), `khung=${[...frames].join(',')} ${JSON.stringify(seen)}`);

    // B mượn Tí → B nhận cảnh và cờ; A (cầm ban đầu) còn cờ của thẻ mình, không còn cảnh.
    const r = rooms[1];
    r.send('p-a', { type: 'switch_actor', actorId: 'ut_ren' });
    r.tick();
    r.send('p-b', { type: 'switch_actor', actorId: 'ti_sao' });
    r.tick();
    const a = r.drain('p-a');
    const b = r.drain('p-b');
    check(
      'T045-F2-moves-with-control',
      lastPrivate(b)?.fields?.gia_fence_meet !== undefined &&
        lastSnapshot(b)?.flags.nho_gui_tin === true &&
        lastPrivate(a)?.fields === undefined &&
        lastSnapshot(a)?.flags.nho_gui_tin === true,
      `b=${JSON.stringify(lastPrivate(b)?.fields)} a=${JSON.stringify(lastPrivate(a)?.fields)}`
    );
  } finally {
    unregister();
    for (const r of rooms) r.close();
  }
}

/* ---------------- #12: bí mật của thẻ Tí — cờ nho_gui_tin và lá thư, cả đường buổi thăm ---------------- */

function caseTiCard(check: Check): void {
  const r = new Room(SEED, [[H, 'hai_lo'], ['p-a', 'ti_sao'], ['p-b', 'thay_khai']]);
  const letters = (s: PublicSnapshot | null, id: ActorId): string => (s?.actors[id].storyItems ?? ['?']).filter((x) => x.startsWith('letter')).join(',');
  r.set('day', 28);
  r.debug({ kind: 'set_clock', minutes: 9 * 60 + 5 });
  r.tick();
  let a = r.drain('p-a');
  let b = r.drain('p-b');
  check(
    'T045-12-blank-letter-hidden',
    letters(lastSnapshot(a), 'ti_sao') === 'letter_blank' && letters(lastSnapshot(b), 'ti_sao') === '',
    `a=${letters(lastSnapshot(a), 'ti_sao')} b=${letters(lastSnapshot(b), 'ti_sao')}`
  );
  // Buổi thăm: Tí đưa thư đã viết qua song phòng thăm bằng giữ E thật. (Gác phòng thăm dời đi: tiền điều kiện, không phải việc đang kiểm.)
  r.set('actors.ti_sao.storyItems', ['letter_written']);
  r.put('ti_sao', 29, 35);
  r.tick();
  r.state.enemies.forEach((e, i) => {
    if (e.uid === 'g_k1_tham') r.set(`enemies.${i}.x`, 2 * 16);
  });
  r.tick();
  r.drainAll();
  r.send('p-a', { type: 'input', input: { ...IDLE, interact: true } });
  r.ticks(120);
  a = r.drain('p-a');
  b = r.drain('p-b');
  const bText = allText(b);
  check(
    'T045-12-visit-given',
    r.state.flags.nho_gui_tin && lastSnapshot(a)?.flags.nho_gui_tin === true,
    `cờ=${r.state.flags.nho_gui_tin} đồ=${r.state.actors.ti_sao.storyItems.join(',')} bận=${r.state.actors.ti_sao.busyActionId} bong bóng=${r.state.actors.ti_sao.bubble?.text}`
  );
  check(
    'T045-12-visit-hidden-from-others',
    b.every((p) => p.ch !== 'state' || !decodeSnapshot(p.bytes).flags.nho_gui_tin) && !bText.includes('letter_written') && !bText.includes('gửi thư'),
    ''
  );
  // Thư ở túi người khác vẫn công khai như mọi đồ.
  r.set('actors.hai_lo.storyItems', ['letter_written']);
  r.tick();
  b = r.drain('p-b');
  check('T045-12-letter-elsewhere-is-public', letters(lastSnapshot(b), 'hai_lo') === 'letter_written', letters(lastSnapshot(b), 'hai_lo'));
  // Màn "Sự thật": mọi máy nhận cờ thật.
  r.host.broadcastEndingTruth();
  const truth = r.drain('p-b').find((p) => p.ch === 'rel' && p.msg.type === 'ending_truth');
  check('T045-12-truth-screen-reveals', truth?.ch === 'rel' && truth.msg.type === 'ending_truth' && truth.msg.truth.flags.nho_gui_tin, '');
  r.close();
}

/* ---------------- Seed & start_match; lộ rồi thì công khai ---------------- */

function caseSeedAndReveal(check: Check): void {
  const r = new Room(987654, [[H, 'hai_lo'], ['p-b', 'ti_sao']]);
  r.tick();
  const pack = r.drain('p-b');
  const start = pack.find((p) => p.ch === 'rel' && p.msg.type === 'start_match');
  const params = start?.ch === 'rel' && start.msg.type === 'start_match' ? start.msg.params : null;
  const snap = lastSnapshot(pack);
  check(
    'T045-2-seed-never-sent',
    params?.seed === 0 && params.levelId === 'full' && params.players.length === 2 && snap !== null && !('seed' in snap) && !allText(pack).includes('987654'),
    `seed=${params?.seed}`
  );
  r.set('flags.chi_diem_lo', true);
  r.tick();
  const after = lastSnapshot(r.drain('p-b'));
  check('T045-2-name-public-only-once-exposed', snap?.revealedInformer === null && after?.revealedInformer === r.state.chiDiemId, `${snap?.revealedInformer} / ${after?.revealedInformer}`);
  r.close();
}

/* ---------------- Phép thử có nhạy không: cài lại từng rò rỉ cũ thì PHẢI thấy khác ---------------- */

function caseCanary(check: Check): void {
  /** Snapshot tới `watch` lúc này, thêm vào đúng trường mà bản code cũ từng gửi, rồi so như (b). */
  const leaky = (r: Room, watch: PlayerId, patch: (s: PublicSnapshot, st: GameState) => void): string => {
    r.drainAll();
    r.broadcast();
    const s = lastSnapshot(r.drain(watch))!;
    patch(s, r.state);
    return JSON.stringify(stripSuspectPose(s));
  };
  const differs = (rooms: Room[], watch: PlayerId, patch: (s: PublicSnapshot, st: GameState) => void): boolean =>
    new Set(rooms.map((r) => leaky(r, watch, patch))).size > 1;

  const rep = reportRooms();
  for (const r of rep) for (let i = 0; i < 330; i++) r.tick(false);
  check('T045-2-canary-clean', rep.every((r) => r.state.suspectReport !== null) && !differs(rep, 'p-b', () => undefined), '');
  check('T045-2-canary-suspectReport', differs(rep, 'p-b', (s, st) => void Object.assign(s, { suspectReport: st.suspectReport })), '');
  check(
    'T045-2-canary-waypointIndex',
    differs(rep, 'p-b', (s, st) => s.enemies.forEach((e, i) => (e.waypointIndex = st.enemies[i].waypointIndex))),
    ''
  );
  for (const r of rep) r.close();

  const votes = (['a', 'b'] as const).map((choice) => {
    const r = new Room(SEED, [[H, 'hai_lo'], ['p-b', 'thay_khai'], ['p-a', 'ti_sao']]);
    r.debug({ kind: 'jump_phase', phase: 'meal' });
    r.tick();
    r.send('p-b', { type: 'h1_vote', choice });
    r.tick();
    r.set('eavesdropMeter', choice === 'a' ? 5 : 40);
    r.tick();
    return r;
  });
  check('T045-2-canary-votes-clean', !differs(votes, 'p-a', () => undefined), '');
  check('T045-2-canary-h1-votes', differs(votes, 'p-a', (s, st) => void (s.m2Public!.h1State = st.h1State)), '');
  check('T045-2-canary-eavesdropMeter', differs(votes, 'p-a', (s, st) => void Object.assign(s, { eavesdropMeter: st.eavesdropMeter })), '');
  for (const r of votes) r.close();
}
