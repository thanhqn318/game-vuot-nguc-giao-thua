import { NET_CONFIG } from './protocol';

/**
 * T-028: chia mảnh / ghép lại tin JSON lớn trên kênh `rel` (tin cậy, có thứ tự).
 *
 * Vì sao: `stage_save` (~18 KB) vượt `NET_CONFIG.MAX_DC_BYTES` (16 KB). Chrome/Firefox thường vẫn gửi được,
 * nhưng giới hạn an toàn liên trình duyệt của SCTP là 16 KB → tin lớn có thể đứt kênh hoặc mất.
 *
 * Định dạng mảnh (chuỗi văn bản, KHÔNG phải JSON để khỏi phải escape lại phần thân):
 *   `\u0001C|<id>|<index>|<count>|<phần chuỗi JSON gốc>`
 * - Tin JSON thường luôn bắt đầu bằng `{` nên không thể nhầm với mảnh.
 * - Mọi phép so kích thước đều theo **byte UTF-8** (tiếng Việt có dấu = 2–3 byte/ký tự):
 *   tin ≤ `MAX_DC_BYTES` byte gửi nguyên như cũ (tương thích ngược); lớn hơn thì chia mảnh,
 *   phần thân mỗi mảnh ≤ `CHUNK_PAYLOAD_BYTES` byte → cả gói (kèm đầu mảnh ≤ `CHUNK_HEADER_MAX_BYTES`) < `MAX_DC_BYTES`.
 * - Kênh `rel` có thứ tự → mảnh phải tới đúng thứ tự 0..count-1; lệch là hủy cả tin (không ném lỗi).
 *
 * Chống lạm dụng bộ nhớ (bên nhận): giới hạn số mảnh/tin, tổng ký tự/tin, số tin đang ghép dở,
 * và hết hạn tin ghép dở sau `CHUNK_REASSEMBLY_TIMEOUT_MS`.
 */

export const CHUNK_PREFIX = '\u0001C|';

const encoder = new TextEncoder();

/** Số byte UTF-8 của một chuỗi (đúng như DataChannel gửi chuỗi đi). */
export function utf8ByteLength(s: string): number {
  return encoder.encode(s).byteLength;
}

/** Số byte UTF-8 của đơn vị UTF-16 tại `i` (cặp surrogate tính 4 byte cho cả cặp, nửa sau tính 0). */
function utf8UnitBytes(s: string, i: number): number {
  const c = s.charCodeAt(i);
  if (c < 0x80) return 1;
  if (c < 0x800) return 2;
  if (c >= 0xd800 && c <= 0xdbff) {
    const n = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
    return n >= 0xdc00 && n <= 0xdfff ? 4 : 3;
  }
  if (c >= 0xdc00 && c <= 0xdfff) {
    const p = i > 0 ? s.charCodeAt(i - 1) : 0;
    return p >= 0xd800 && p <= 0xdbff ? 0 : 3;
  }
  return 3;
}

/**
 * Tách `json` thành các gói gửi được. Trả về `[json]` nếu ≤ `MAX_DC_BYTES` byte UTF-8.
 * Mỗi mảnh có phần thân ≤ `CHUNK_PAYLOAD_BYTES` byte UTF-8; không cắt đôi cặp surrogate.
 * Trả về `[]` nếu tin vượt `maxTotalChars` hoặc cần quá `CHUNK_MAX_COUNT` mảnh (không gửi được).
 */
export function splitRelMessage(
  json: string,
  id: number,
  maxTotalChars: number = NET_CONFIG.CHUNK_MAX_TOTAL_CHARS
): string[] {
  if (utf8ByteLength(json) <= NET_CONFIG.MAX_DC_BYTES) return [json];
  if (json.length > maxTotalChars) return [];
  const budget = NET_CONFIG.CHUNK_PAYLOAD_BYTES;
  const parts: string[] = [];
  let start = 0;
  let bytes = 0;
  for (let i = 0; i < json.length; i++) {
    const b = utf8UnitBytes(json, i);
    // Nửa sau cặp surrogate (b = 0) luôn đi cùng nửa đầu → không bao giờ cắt ở đây.
    if (b > 0 && bytes + b > budget) {
      parts.push(json.slice(start, i));
      if (parts.length >= NET_CONFIG.CHUNK_MAX_COUNT) return [];
      start = i;
      bytes = 0;
    }
    bytes += b;
  }
  parts.push(json.slice(start));
  const count = parts.length;
  return parts.map((p, i) => `${CHUNK_PREFIX}${id}|${i}|${count}|${p}`);
}

export function isChunkPacket(data: string): boolean {
  return data.startsWith(CHUNK_PREFIX);
}

interface PendingMessage {
  count: number;
  next: number;
  chars: number;
  parts: string[];
  startedAtMs: number;
}

export interface ChunkReassemblerOptions {
  now: () => number;
  /** Tổng ký tự tối đa của 1 tin ghép (mặc định `CHUNK_MAX_TOTAL_CHARS`). */
  maxTotalChars?: number;
  /** Số tin ghép dở cùng lúc tối đa (mặc định `CHUNK_MAX_PENDING`). */
  maxPending?: number;
  timeoutMs?: number;
}

/** Kết quả nhận một gói: `complete` = chuỗi JSON đã ghép xong; `pending` = đang chờ thêm; `rejected` = mảnh hỏng bị bỏ. */
export type ChunkFeedResult =
  | { kind: 'complete'; json: string }
  | { kind: 'pending' }
  | { kind: 'rejected'; reason: string };

const PARSE_INT_RE = /^\d{1,9}$/;

/** Ghép mảnh cho MỘT bên gửi (mỗi kết nối một thể hiện). Không bao giờ ném lỗi. */
export class ChunkReassembler {
  private readonly pending = new Map<number, PendingMessage>();
  private readonly now: () => number;
  private readonly maxTotalChars: number;
  private readonly maxPending: number;
  private readonly timeoutMs: number;

  constructor(opts: ChunkReassemblerOptions) {
    this.now = opts.now;
    this.maxTotalChars = opts.maxTotalChars ?? NET_CONFIG.CHUNK_MAX_TOTAL_CHARS;
    this.maxPending = opts.maxPending ?? NET_CONFIG.CHUNK_MAX_PENDING;
    this.timeoutMs = opts.timeoutMs ?? NET_CONFIG.CHUNK_REASSEMBLY_TIMEOUT_MS;
  }

  get pendingCount(): number {
    return this.pending.size;
  }

  /** Bỏ mọi tin ghép dở (gọi khi đóng kết nối). */
  clear(): void {
    this.pending.clear();
  }

  /** Nhận một chuỗi từ kênh `rel`. Chuỗi không phải mảnh → trả nguyên `complete`. */
  feed(data: string): ChunkFeedResult {
    if (!isChunkPacket(data)) return { kind: 'complete', json: data };
    this.expire();

    // Tách đầu mảnh: id|index|count|payload
    const body = data.slice(CHUNK_PREFIX.length);
    const p1 = body.indexOf('|');
    const p2 = p1 < 0 ? -1 : body.indexOf('|', p1 + 1);
    const p3 = p2 < 0 ? -1 : body.indexOf('|', p2 + 1);
    if (p1 < 0 || p2 < 0 || p3 < 0) return { kind: 'rejected', reason: 'bad_header' };
    const idS = body.slice(0, p1);
    const idxS = body.slice(p1 + 1, p2);
    const cntS = body.slice(p2 + 1, p3);
    if (!PARSE_INT_RE.test(idS) || !PARSE_INT_RE.test(idxS) || !PARSE_INT_RE.test(cntS)) {
      return { kind: 'rejected', reason: 'bad_header' };
    }
    const id = Number(idS);
    const index = Number(idxS);
    const count = Number(cntS);
    const payload = body.slice(p3 + 1);

    if (count < 2 || count > NET_CONFIG.CHUNK_MAX_COUNT || index >= count) {
      this.pending.delete(id);
      return { kind: 'rejected', reason: 'bad_count' };
    }
    // Rẻ trước (ký tự ≤ byte), rồi mới đếm byte thật.
    if (payload.length > NET_CONFIG.CHUNK_PAYLOAD_BYTES || utf8ByteLength(payload) > NET_CONFIG.CHUNK_PAYLOAD_BYTES) {
      this.pending.delete(id);
      return { kind: 'rejected', reason: 'chunk_too_big' };
    }

    let msg = this.pending.get(id);
    if (index === 0) {
      // Mảnh đầu: bắt đầu tin mới (ghi đè tin dở cùng id nếu có).
      if (!msg && this.pending.size >= this.maxPending) {
        return { kind: 'rejected', reason: 'too_many_pending' };
      }
      msg = { count, next: 0, chars: 0, parts: [], startedAtMs: this.now() };
      this.pending.set(id, msg);
    } else if (!msg) {
      return { kind: 'rejected', reason: 'unknown_id' };
    }

    if (msg.count !== count || msg.next !== index) {
      this.pending.delete(id);
      return { kind: 'rejected', reason: 'out_of_order' };
    }
    msg.chars += payload.length;
    if (msg.chars > this.maxTotalChars) {
      this.pending.delete(id);
      return { kind: 'rejected', reason: 'total_too_big' };
    }
    msg.parts.push(payload);
    msg.next++;
    if (msg.next < msg.count) return { kind: 'pending' };

    this.pending.delete(id);
    return { kind: 'complete', json: msg.parts.join('') };
  }

  private expire(): void {
    if (this.pending.size === 0) return;
    const t = this.now();
    for (const [id, msg] of this.pending) {
      if (t - msg.startedAtMs > this.timeoutMs) this.pending.delete(id);
    }
  }
}
