import { KNOCK_WORDS } from '../data/puzzles';
import { VOICE_PARAMS } from '../data/voice';
import { getLevel, TILE } from '../sim/level';
import {
  ActorId,
  Command,
  GameState,
  HeldInput,
  PingKind,
  PlayerId,
  StoryItemId,
  SuspectId,
  VoiceLevel,
} from '../sim/types';
import { NET_CONFIG } from './protocol';

/**
 * T-018 — Kiểm duyệt lệnh khách trên máy chủ phòng (audit 2026-12-08 §4.1).
 *
 * Nguyên tắc:
 * - Hàm THUẦN, KHÔNG BAO GIỜ ném lỗi: mọi đầu vào (kể cả `null`, mảng, chuỗi, đối tượng lạ) đều trả về
 *   `{ ok: false }` hoặc `{ ok: true, command }`.
 * - Lệnh hợp lệ được DỰNG LẠI từ đầu chỉ với các trường đã biết (bỏ trường thừa, không giữ tham chiếu
 *   tới đối tượng của khách) → bản ghi replay chỉ chứa dữ liệu sạch.
 * - Kiểm 3 lớp: (1) khung chung seq/tick/playerId, (2) kiểu + miền từng trường theo loại lệnh,
 *   (3) quyền: lệnh chỉ chủ phòng được gửi, lệnh thuộc về một nhân vật cụ thể.
 * - Không kiểm điều kiện cốt truyện (đúng giai đoạn, đứng gần…) — sim tự bỏ qua lệnh vô hiệu như chơi đơn.
 */

export type GuestRejectCode =
  | 'malformed' // không phải đối tượng / thiếu trường khung
  | 'unknown_kind' // `type` không thuộc union Command
  | 'host_only' // lệnh chỉ chủ phòng được gửi (debug, set_ears_on)
  | 'spoofed_player' // playerId khác người gửi
  | 'no_slot' // người gửi không có ô người chơi trong ván
  | 'stale' // seq <= lastSeq (trùng/cũ) — bỏ im lặng, không phải tấn công
  | 'bad_tick' // tick không phải số nguyên hoặc hẹn quá xa tương lai
  | 'bad_field' // sai kiểu / ngoài miền giá trị
  | 'not_your_actor'; // chọn/hành động thay nhân vật mình không cầm

export type GuestCommandVerdict =
  | { ok: true; command: Command }
  | { ok: false; code: GuestRejectCode; reason: string };

export interface GuestCommandContext {
  /** Người gửi thật (chủ kênh DataChannel), KHÔNG lấy từ nội dung lệnh. */
  peerId: PlayerId;
  /** Trạng thái host hiện tại (chỉ đọc). */
  state: Readonly<GameState>;
}

/* ------------------------------------------------------------------ */
/* Tập giá trị hợp lệ. Dùng Record<Union, true> để thêm giá trị mới vào  */
/* union mà quên ở đây thì `tsc` báo lỗi.                               */
/* ------------------------------------------------------------------ */

const ACTOR_IDS = keysOf<ActorId>({ ti_sao: true, hai_lo: true, thay_khai: true, ut_ren: true });
const SUSPECT_IDS = keysOf<SuspectId>({ tu_keo: true, do_luong: true, nam_cuoi: true });
const STORY_ITEM_IDS = keysOf<StoryItemId>({
  ledger_1: true,
  ledger_2: true,
  ledger_3: true,
  letter_blank: true,
  letter_written: true,
  medicine: true,
  p5_note: true,
});
const PING_KINDS = keysOf<PingKind>({ attention: true, guard: true, gather: true, act_now: true });
const VOICE_LEVELS: readonly VoiceLevel[] = [0, 1, 2, 3];
const MOVE_AXIS: readonly HeldInput['moveX'][] = [-1, 0, 1];
const STASH_IDS = ['buong_nam', 'buong_nu'] as const;
const STASH_OPS = ['put', 'take'] as const;
const COOK_PRODUCTS = ['herb_pot', 'banh_tet'] as const;
const HAI_LO_CHOICES = ['khai', 'im'] as const;
const VOTE_ABC = ['a', 'b', 'c'] as const;
const VOTE_AB = ['a', 'b'] as const;
const SWAP_DIRS = [-1, 1] as const;
const KHAI_DOCS = ['letter', 'p5_note', 'fake_pass'] as const;
const CONFRONT_CHOICES = ['confess', 'deny'] as const;
const BAY_THAN_OPS = ['give_medicine', 'give_p5_backup', 'show_pass'] as const;
const KNOCK_WORD_SET: readonly string[] = KNOCK_WORDS.map((w) => w.word);

function keysOf<K extends string>(rec: Record<K, true>): readonly K[] {
  return Object.keys(rec) as K[];
}

/* ---------------- Bộ kiểm nguyên tố (không ném lỗi) ---------------- */

type Raw = Record<string, unknown>;

function isPlainObject(v: unknown): v is Raw {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function oneOf<T>(v: unknown, allowed: readonly T[]): v is T {
  // includes() dùng SameValueZero → không khớp nhầm khóa prototype như '__proto__'.
  return (allowed as readonly unknown[]).includes(v);
}

function isIntIn(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
}

function isFiniteIn(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}

function isIndex(v: unknown): v is number {
  return isIntIn(v, 0, NET_CONFIG.GUEST_CMD_MAX_INDEX);
}

function hasControlChars(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 || c === 0x7f) return true;
  }
  return false;
}

function reject(code: GuestRejectCode, reason: string): GuestCommandVerdict {
  return { ok: false, code, reason };
}

function badField(type: string, field: string): GuestCommandVerdict {
  return reject('bad_field', `${type}.${field} sai kiểu hoặc ngoài miền.`);
}

function notYourActor(type: string, actor: ActorId): GuestCommandVerdict {
  return reject('not_your_actor', `${type} chỉ dành cho người đang cầm ${actor}.`);
}

function levelBoundsPx(state: Readonly<GameState>): { w: number; h: number } {
  try {
    const lv = getLevel(state.levelId);
    return { w: (lv.grid[0]?.length ?? 0) * TILE, h: lv.grid.length * TILE };
  } catch {
    return { w: 0, h: 0 };
  }
}

/**
 * Kiểm duyệt một lệnh khách gửi lên. Trả về lệnh đã làm sạch hoặc lý do từ chối. Không bao giờ ném lỗi.
 */
export function validateGuestCommand(raw: unknown, ctx: GuestCommandContext): GuestCommandVerdict {
  try {
    return validateInner(raw, ctx);
  } catch (err) {
    // Phòng thủ chiều sâu: lỗi bất ngờ trong bộ kiểm = từ chối, không làm sập host.
    return reject('malformed', `Lỗi kiểm duyệt: ${String(err).slice(0, 80)}`);
  }
}

function validateInner(raw: unknown, ctx: GuestCommandContext): GuestCommandVerdict {
  if (!isPlainObject(raw)) return reject('malformed', 'Lệnh không phải đối tượng.');
  const { state, peerId } = ctx;

  const type = raw.type;
  if (typeof type !== 'string') return reject('malformed', 'Thiếu type.');

  // Quyền chủ phòng — kiểm trước cả khung để lệnh debug bị chặn dù khung sai.
  if (type === 'debug') return reject('host_only', 'Host từ chối cứng lệnh debug từ máy khách.');
  if (type === 'set_ears_on') return reject('host_only', 'Chỉ chủ phòng đổi chế độ Lính nghe được.');

  // ---- Khung chung ----
  if (typeof raw.playerId !== 'string' || raw.playerId !== peerId) {
    return reject('spoofed_player', 'playerId không khớp chủ kênh.');
  }
  if (!isIntIn(raw.seq, 1, Number.MAX_SAFE_INTEGER)) return reject('malformed', 'seq phải là số nguyên dương.');
  if (!isIntIn(raw.tick, 0, state.tick + NET_CONFIG.GUEST_CMD_MAX_TICK_LEAD)) {
    return reject('bad_tick', `tick phải là số nguyên trong [0, ${state.tick + NET_CONFIG.GUEST_CMD_MAX_TICK_LEAD}].`);
  }
  if (!Object.prototype.hasOwnProperty.call(state.players, peerId)) {
    return reject('no_slot', 'Người gửi không có ô người chơi.');
  }
  const slot = state.players[peerId];
  if (raw.seq <= slot.lastSeq) return reject('stale', 'seq trùng/cũ.');

  const base = { seq: raw.seq, tick: raw.tick, playerId: peerId };
  const myActor = slot.actorId;

  const t = type as Command['type'];
  switch (t) {
    case 'input': {
      const inp = raw.input;
      if (!isPlainObject(inp)) return badField(t, 'input');
      if (!oneOf(inp.moveX, MOVE_AXIS)) return badField(t, 'input.moveX');
      if (!oneOf(inp.moveY, MOVE_AXIS)) return badField(t, 'input.moveY');
      if (typeof inp.sneak !== 'boolean') return badField(t, 'input.sneak');
      if (typeof inp.run !== 'boolean') return badField(t, 'input.run');
      if (typeof inp.interact !== 'boolean') return badField(t, 'input.interact');
      return ok({
        ...base,
        type: t,
        input: { moveX: inp.moveX, moveY: inp.moveY, sneak: inp.sneak, run: inp.run, interact: inp.interact },
      });
    }
    case 'switch_actor':
      // Ai đang cầm / nhân vật có chơi được không: sim (handleSwitchActor) tự kiểm.
      if (!oneOf(raw.actorId, ACTOR_IDS)) return badField(t, 'actorId');
      return ok({ ...base, type: t, actorId: raw.actorId });

    case 'ai_order':
    case 'skill':
    case 'knock_flush':
    case 'knock_press':
    case 'knock_cancel':
    case 'w3_start':
    case 'confront_start':
    case 'request_clinic_visit':
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      return ok({ ...base, type: t });

    case 'skill_release':
      // T-039 (D10): nhả Q. `cancel` tùy chọn, chỉ nhận boolean.
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (raw.cancel !== undefined && typeof raw.cancel !== 'boolean') return badField(t, 'cancel');
      return ok(raw.cancel === true ? { ...base, type: t, cancel: true } : { ...base, type: t });

    case 'skip_phase':
      // "Đợi đến sự kiện sau" là quyền của từng người chơi, không cần cầm nhân vật.
      return ok({ ...base, type: t });

    case 'give_item':
    case 'handoff_bars': {
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!oneOf(raw.targetActorId, ACTOR_IDS)) return badField(t, 'targetActorId');
      if (raw.bagIndex !== undefined && !isIndex(raw.bagIndex)) return badField(t, 'bagIndex');
      if (raw.storyItemId !== undefined && !oneOf(raw.storyItemId, STORY_ITEM_IDS)) return badField(t, 'storyItemId');
      const cmd: Extract<Command, { type: 'give_item' | 'handoff_bars' }> = { ...base, type: t, targetActorId: raw.targetActorId };
      if (raw.bagIndex !== undefined) cmd.bagIndex = raw.bagIndex;
      if (raw.storyItemId !== undefined) cmd.storyItemId = raw.storyItemId;
      return ok(cmd);
    }
    case 'stash_op': {
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!oneOf(raw.stashId, STASH_IDS)) return badField(t, 'stashId');
      if (!oneOf(raw.op, STASH_OPS)) return badField(t, 'op');
      if (raw.bagIndex !== undefined && !isIndex(raw.bagIndex)) return badField(t, 'bagIndex');
      if (raw.stashIndex !== undefined && !isIndex(raw.stashIndex)) return badField(t, 'stashIndex');
      const cmd: Command = { ...base, type: t, stashId: raw.stashId, op: raw.op };
      if (raw.bagIndex !== undefined) cmd.bagIndex = raw.bagIndex;
      if (raw.stashIndex !== undefined) cmd.stashIndex = raw.stashIndex;
      return ok(cmd);
    }
    case 'kitchen_cook': {
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!oneOf(raw.product, COOK_PRODUCTS)) return badField(t, 'product');
      if (raw.hideBagIndex !== undefined && !isIndex(raw.hideBagIndex)) return badField(t, 'hideBagIndex');
      if (raw.hideStoryItemId !== undefined && !oneOf(raw.hideStoryItemId, STORY_ITEM_IDS)) {
        return badField(t, 'hideStoryItemId');
      }
      const cmd: Command = { ...base, type: t, product: raw.product };
      if (raw.hideBagIndex !== undefined) cmd.hideBagIndex = raw.hideBagIndex;
      if (raw.hideStoryItemId !== undefined) cmd.hideStoryItemId = raw.hideStoryItemId;
      return ok(cmd);
    }
    case 'unwrap_banh_tet':
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!isIndex(raw.bagIndex)) return badField(t, 'bagIndex');
      return ok({ ...base, type: t, bagIndex: raw.bagIndex });

    case 'place_herb_pot': {
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (raw.bagIndex !== undefined && !isIndex(raw.bagIndex)) return badField(t, 'bagIndex');
      const cmd: Command = { ...base, type: t };
      if (raw.bagIndex !== undefined) cmd.bagIndex = raw.bagIndex;
      return ok(cmd);
    }
    case 'knock_tap': {
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (raw.durationMs !== undefined && !isFiniteIn(raw.durationMs, 0, NET_CONFIG.GUEST_CMD_MAX_KNOCK_MS)) {
        return badField(t, 'durationMs');
      }
      if (raw.quickWord !== undefined) {
        if (typeof raw.quickWord !== 'string' || raw.quickWord.length > NET_CONFIG.GUEST_CMD_MAX_WORD_LEN) {
          return badField(t, 'quickWord');
        }
        if (!oneOf(raw.quickWord, KNOCK_WORD_SET)) return badField(t, 'quickWord');
      }
      const cmd: Command = { ...base, type: t };
      if (raw.durationMs !== undefined) cmd.durationMs = raw.durationMs;
      if (raw.quickWord !== undefined) cmd.quickWord = raw.quickWord;
      return ok(cmd);
    }
    case 'pair_talk':
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!oneOf(raw.targetActorId, ACTOR_IDS)) return badField(t, 'targetActorId');
      return ok({ ...base, type: t, targetActorId: raw.targetActorId });

    case 'hai_lo_choice':
      // Cảnh riêng Hai Lò: chỉ người được giao modal (chủ sở hữu gốc Hai Lò) mới chọn.
      if (!oneOf(raw.choice, HAI_LO_CHOICES)) return badField(t, 'choice');
      if (state.haiLoPrivate.ownerPlayerId !== peerId) return notYourActor(t, 'hai_lo');
      return ok({ ...base, type: t, choice: raw.choice });

    case 'h3_swap':
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!oneOf(raw.dir, SWAP_DIRS)) return badField(t, 'dir');
      return ok({ ...base, type: t, dir: raw.dir });

    case 'h3_vote': {
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!oneOf(raw.choice, VOTE_ABC)) return badField(t, 'choice');
      if (raw.suspectId !== undefined && !oneOf(raw.suspectId, SUSPECT_IDS)) return badField(t, 'suspectId');
      const cmd: Command = { ...base, type: t, choice: raw.choice };
      if (raw.suspectId !== undefined) cmd.suspectId = raw.suspectId;
      return ok(cmd);
    }
    case 'h1_vote':
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!oneOf(raw.choice, VOTE_ABC)) return badField(t, 'choice');
      return ok({ ...base, type: t, choice: raw.choice });

    case 'h5_vote':
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!oneOf(raw.choice, VOTE_AB)) return badField(t, 'choice');
      return ok({ ...base, type: t, choice: raw.choice });

    case 'khai_explain':
      if (!oneOf(raw.targetActorId, ACTOR_IDS)) return badField(t, 'targetActorId');
      if (myActor !== 'thay_khai') return notYourActor(t, 'thay_khai');
      return ok({ ...base, type: t, targetActorId: raw.targetActorId });

    case 'khai_write':
      if (!oneOf(raw.doc, KHAI_DOCS)) return badField(t, 'doc');
      if (myActor !== 'thay_khai') return notYourActor(t, 'thay_khai');
      return ok({ ...base, type: t, doc: raw.doc });

    case 'plant_fake_rumor':
      if (!oneOf(raw.suspectId, SUSPECT_IDS)) return badField(t, 'suspectId');
      if (myActor !== 'thay_khai') return notYourActor(t, 'thay_khai');
      return ok({ ...base, type: t, suspectId: raw.suspectId });

    case 'w1_guess_brick':
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!isIndex(raw.brickIndex)) return badField(t, 'brickIndex');
      return ok({ ...base, type: t, brickIndex: raw.brickIndex });

    case 'w4_guess_spot':
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!isIndex(raw.spotIndex)) return badField(t, 'spotIndex');
      return ok({ ...base, type: t, spotIndex: raw.spotIndex });

    case 'confront_choice':
      // GDD (cờ bep_thu_nhan): "Hai Lò chọn Thú nhận" → chỉ người đang cầm Hai Lò.
      if (!oneOf(raw.choice, CONFRONT_CHOICES)) return badField(t, 'choice');
      if (myActor !== 'hai_lo') return notYourActor(t, 'hai_lo');
      return ok({ ...base, type: t, choice: raw.choice });

    case 'bay_than_action':
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      if (!oneOf(raw.op, BAY_THAN_OPS)) return badField(t, 'op');
      return ok({ ...base, type: t, op: raw.op });

    case 'voice_level':
      if (!oneOf(raw.level, VOICE_LEVELS)) return badField(t, 'level');
      return ok({ ...base, type: t, level: raw.level });

    case 'whisper_text': {
      if (!myActor) return reject('not_your_actor', `${t} cần đang cầm một nhân vật.`);
      const text = raw.text;
      if (typeof text !== 'string') return badField(t, 'text');
      if (text.length > VOICE_PARAMS.text.maxChars || hasControlChars(text)) return badField(t, 'text');
      return ok({ ...base, type: t, text });
    }
    case 'send_ping': {
      if (!oneOf(raw.kind, PING_KINDS)) return badField(t, 'kind');
      const { w, h } = levelBoundsPx(state);
      const m = NET_CONFIG.GUEST_CMD_PING_MARGIN_PX;
      if (!isFiniteIn(raw.x, -m, w + m)) return badField(t, 'x');
      if (!isFiniteIn(raw.y, -m, h + m)) return badField(t, 'y');
      return ok({ ...base, type: t, kind: raw.kind, x: raw.x, y: raw.y });
    }
    case 'toggle_mute':
      if (typeof raw.muted !== 'boolean') return badField(t, 'muted');
      return ok({ ...base, type: t, muted: raw.muted });

    case 'set_ears_on':
    case 'debug':
      // Đã chặn ở trên; giữ nhánh để switch phủ đủ union.
      return reject('host_only', `${t} chỉ chủ phòng được gửi.`);

    default: {
      const exhaustive: never = t;
      return reject('unknown_kind', `Loại lệnh lạ: ${String(exhaustive).slice(0, 40)}`);
    }
  }
}

function ok(command: Command): GuestCommandVerdict {
  return { ok: true, command };
}

/* ------------------------------------------------------------------ */
/* Giới hạn tốc độ lệnh & giới hạn log từ chối (theo từng khách)          */
/* ------------------------------------------------------------------ */

/** Thùng token: mỗi khách nạp `ratePerSec` lệnh/giây, chứa tối đa `burst`. */
export class GuestCommandRateLimiter {
  private buckets = new Map<PlayerId, { tokens: number; atMs: number }>();

  constructor(
    private readonly ratePerSec: number = NET_CONFIG.GUEST_CMD_RATE_PER_SEC,
    private readonly burst: number = NET_CONFIG.GUEST_CMD_RATE_BURST
  ) {}

  allow(peerId: PlayerId, nowMs: number): boolean {
    let b = this.buckets.get(peerId);
    if (!b) {
      b = { tokens: this.burst, atMs: nowMs };
      this.buckets.set(peerId, b);
    }
    const elapsed = Math.max(0, nowMs - b.atMs);
    b.tokens = Math.min(this.burst, b.tokens + (elapsed * this.ratePerSec) / 1000);
    b.atMs = nowMs;
    if (b.tokens < 1) return false;
    b.tokens -= 1;
    return true;
  }

  forget(peerId: PlayerId): void {
    this.buckets.delete(peerId);
  }

  clear(): void {
    this.buckets.clear();
  }
}

/**
 * Gộp log từ chối: lần đầu trong mỗi cửa sổ `intervalMs` được phát (kèm số lần bị nuốt trước đó),
 * các lần sau trong cửa sổ chỉ đếm. Chống khách độc spam làm ngập console / UI / kênh rel.
 */
export class RejectLogLimiter {
  private perPeer = new Map<PlayerId, { lastEmitMs: number; suppressed: number }>();

  constructor(private readonly intervalMs: number = NET_CONFIG.GUEST_REJECT_LOG_INTERVAL_MS) {}

  /** Trả về số lần bị nuốt kể từ lần phát trước nếu nên phát bây giờ, hoặc -1 nếu nên im. */
  shouldEmit(peerId: PlayerId, nowMs: number): number {
    const e = this.perPeer.get(peerId);
    if (!e || nowMs - e.lastEmitMs >= this.intervalMs) {
      const suppressed = e?.suppressed ?? 0;
      this.perPeer.set(peerId, { lastEmitMs: nowMs, suppressed: 0 });
      return suppressed;
    }
    e.suppressed++;
    return -1;
  }

  forget(peerId: PlayerId): void {
    this.perPeer.delete(peerId);
  }

  clear(): void {
    this.perPeer.clear();
  }
}
