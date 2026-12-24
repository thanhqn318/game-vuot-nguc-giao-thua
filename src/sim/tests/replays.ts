import { Recording, replayRecording } from '../session';
import { GameState } from '../types';

/**
 * T-035 #1–#2 — Replay vàng có `expect` (docs/qa/replays/*.json).
 *
 * Định dạng file = `Recording` (session.ts) + 2 trường tùy chọn:
 * ```json
 * {
 *   "version": 1, "params": {...}, "commands": [...], "ticks": 41737, "finalHash": "ab12cd34",
 *   "note": "KT1 bằng input thật, Tí chính",
 *   "expect": {
 *     "params": { "levelId": "full", "mode": "solo" },
 *     "final":  { "endingId": "KT1", "flags": { "chi_diem_lo": true }, "night30EscapedActors": { "$sameSet": ["ti_sao","hai_lo","thay_khai","ut_ren"] } },
 *     "at": [ { "tick": 9200, "match": { "day": 28, "phase": "work_morning" }, "note": "sang ngày 28" } ]
 *   }
 * }
 * ```
 * Luật so (`matchPartial`): object = khớp MỘT PHẦN (chỉ các khóa ghi ra; khóa có dấu chấm "flags.bep_khai" đọc
 * theo đường dẫn); mảng = khớp đủ độ dài và từng phần tử; giá trị đơn = so `===`.
 * Toán tử (object có đúng 1 khóa bắt đầu bằng `$`): `$sameSet` (cùng tập, không kể thứ tự), `$includes`,
 * `$excludes`, `$gte`, `$lte`, `$in` (bằng một trong các giá trị), `$truthy` (true/false).
 *
 * Replay vàng chỉ được chứa LỆNH NGƯỜI CHƠI: có lệnh `debug` → hỏng, báo file + tick.
 */

export interface ReplayCheckpoint {
  tick: number;
  match: Record<string, unknown>;
  note?: string;
}

export interface ReplayExpect {
  /** Khớp một phần với `params` của bản ghi. */
  params?: Record<string, unknown>;
  /** Khớp một phần với GameState cuối (sau tick `ticks`). */
  final?: Record<string, unknown>;
  /** Khớp một phần với GameState ngay sau tick `tick`. */
  at?: ReplayCheckpoint[];
}

export interface ReplayFile extends Recording {
  note?: string;
  expect?: ReplayExpect;
}

export interface ReplayCheckResult {
  file: string;
  hash: string;
  hashOk: boolean;
  /** Lệnh debug tìm thấy (replay vàng phải rỗng). */
  debugCommands: Array<{ tick: number; seq: number; op: string }>;
  /** Mọi chỗ sai (rỗng = đạt). Mỗi dòng đã có tên file. */
  failures: string[];
  state: GameState;
}

const OPS = new Set(['$sameSet', '$includes', '$excludes', '$gte', '$lte', '$in', '$truthy']);

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function show(v: unknown): string {
  const s = JSON.stringify(v);
  if (s === undefined) return String(v);
  return s.length > 120 ? `${s.slice(0, 117)}...` : s;
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function getPath(obj: unknown, dotted: string): unknown {
  let cur: unknown = obj;
  for (const k of dotted.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    cur = (cur as Record<string, unknown>)[k];
  }
  return cur;
}

function applyOperator(actual: unknown, op: string, arg: unknown, path: string): string[] {
  const where = path || '(gốc)';
  switch (op) {
    case '$sameSet': {
      if (!Array.isArray(actual) || !Array.isArray(arg)) return [`${where}: $sameSet cần mảng, thực tế ${show(actual)}`];
      const a = actual.map((x) => JSON.stringify(x)).sort();
      const e = arg.map((x) => JSON.stringify(x)).sort();
      return deepEqual(a, e) ? [] : [`${where}: cần cùng tập ${show(arg)}, thực tế ${show(actual)}`];
    }
    case '$includes':
    case '$excludes': {
      if (!Array.isArray(actual) || !Array.isArray(arg)) return [`${where}: ${op} cần mảng, thực tế ${show(actual)}`];
      const has = (x: unknown) => actual.some((y) => deepEqual(x, y));
      const bad = arg.filter((x) => (op === '$includes' ? !has(x) : has(x)));
      return bad.length === 0 ? [] : [`${where}: ${op === '$includes' ? 'thiếu' : 'không được có'} ${show(bad)}, thực tế ${show(actual)}`];
    }
    case '$gte':
    case '$lte': {
      if (typeof actual !== 'number' || typeof arg !== 'number') return [`${where}: ${op} cần số, thực tế ${show(actual)}`];
      const ok = op === '$gte' ? actual >= arg : actual <= arg;
      return ok ? [] : [`${where}: cần ${op === '$gte' ? '≥' : '≤'} ${arg}, thực tế ${actual}`];
    }
    case '$in': {
      if (!Array.isArray(arg)) return [`${where}: $in cần mảng giá trị`];
      return arg.some((x) => deepEqual(x, actual)) ? [] : [`${where}: cần một trong ${show(arg)}, thực tế ${show(actual)}`];
    }
    case '$truthy':
      return Boolean(actual) === Boolean(arg) ? [] : [`${where}: cần ${arg ? 'đúng (truthy)' : 'sai (falsy)'}, thực tế ${show(actual)}`];
    default:
      return [`${where}: toán tử lạ ${op}`];
  }
}

/** So một phần. Trả danh sách chỗ sai (rỗng = khớp). */
export function matchPartial(actual: unknown, expected: unknown, path = ''): string[] {
  if (isPlainObject(expected)) {
    const keys = Object.keys(expected);
    if (keys.length === 1 && keys[0].startsWith('$')) {
      if (!OPS.has(keys[0])) return [`${path || '(gốc)'}: toán tử lạ ${keys[0]}`];
      return applyOperator(actual, keys[0], expected[keys[0]], path);
    }
    if (!isPlainObject(actual)) return [`${path || '(gốc)'}: cần object, thực tế ${show(actual)}`];
    const out: string[] = [];
    for (const k of keys) {
      const sub = k.includes('.') ? getPath(actual, k) : actual[k];
      out.push(...matchPartial(sub, expected[k], path ? `${path}.${k}` : k));
    }
    return out;
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual)) return [`${path}: cần mảng ${show(expected)}, thực tế ${show(actual)}`];
    if (actual.length !== expected.length) return [`${path}: cần ${show(expected)}, thực tế ${show(actual)}`];
    const out: string[] = [];
    expected.forEach((e, i) => out.push(...matchPartial(actual[i], e, `${path}[${i}]`)));
    return out;
  }
  return actual === expected ? [] : [`${path || '(gốc)'}: cần ${show(expected)}, thực tế ${show(actual)}`];
}

export function findDebugCommands(rec: Recording): Array<{ tick: number; seq: number; op: string }> {
  return rec.commands
    .filter((c) => c.type === 'debug')
    .map((c) => ({ tick: c.tick, seq: c.seq, op: c.type === 'debug' ? c.op.kind : '' }));
}

/**
 * Phát lại một replay vàng: kiểm không có `debug`, hash cuối khớp `finalHash`, và mọi `expect`.
 * `expectOverride`: dùng thay cho `rec.expect` (bảng chốt sẵn cho 4 replay M1 cũ chưa có trường `expect`).
 */
export function checkReplay(file: string, rec: ReplayFile, expectOverride?: ReplayExpect): ReplayCheckResult {
  const failures: string[] = [];
  const expect = expectOverride ?? rec.expect;
  const debugCommands = findDebugCommands(rec);
  if (debugCommands.length > 0) {
    const list = debugCommands
      .slice(0, 5)
      .map((d) => `tick ${d.tick} (${d.op})`)
      .join(', ');
    failures.push(
      `${file}: có ${debugCommands.length} lệnh debug — ${list}${debugCommands.length > 5 ? ', …' : ''}. Replay vàng chỉ được chứa lệnh người chơi.`
    );
  }
  if (!expect) failures.push(`${file}: thiếu trường "expect" (mỗi replay vàng phải nói nó chứng minh điều gì).`);
  if (expect?.params) for (const f of matchPartial(rec.params, expect.params, 'params')) failures.push(`${file}: ${f}`);

  const checkpoints = [...(expect?.at ?? [])].sort((a, b) => a.tick - b.tick);
  for (const cp of checkpoints) {
    if (!Number.isInteger(cp.tick) || cp.tick < 1 || cp.tick > rec.ticks) {
      failures.push(`${file}: expect.at tick ${cp.tick} ngoài khoảng 1..${rec.ticks}`);
    }
  }
  let ci = 0;
  const checkAt = (state: GameState): void => {
    while (ci < checkpoints.length && checkpoints[ci].tick <= state.tick) {
      const cp = checkpoints[ci++];
      if (cp.tick !== state.tick) continue;
      for (const f of matchPartial(state, cp.match)) {
        failures.push(`${file}: tick ${cp.tick}${cp.note ? ` (${cp.note})` : ''}: ${f}`);
      }
    }
  };
  const r = replayRecording(rec, rec.ticks, checkAt);
  const hashOk = r.hash === rec.finalHash && r.matches;
  if (!hashOk) failures.push(`${file}: hash phát lại ${r.hash} ≠ finalHash ${rec.finalHash} trong file (sim đổi hành vi hoặc file hỏng)`);
  if (expect?.final) for (const f of matchPartial(r.state, expect.final)) failures.push(`${file}: cuối ván: ${f}`);
  return { file, hash: r.hash, hashOk, debugCommands, failures, state: r.state };
}
