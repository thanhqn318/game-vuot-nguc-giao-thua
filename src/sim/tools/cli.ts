/**
 * T-035 — Tiện ích dòng lệnh cho công cụ chạy trong Node (bundle `vite build --ssr`, xem scripts/ssr-test.mjs).
 * Dự án không cài @types/node nên đọc `process` qua globalThis với kiểu tối thiểu.
 */
interface MinimalProcess {
  argv: string[];
  exitCode?: number;
  env: Record<string, string | undefined>;
}

const proc = (globalThis as { process?: MinimalProcess }).process;

/** Tham số sau tên file bundle (`npm run sim:paths -- --json` → ['--json']). */
export function cliArgs(): string[] {
  return proc ? proc.argv.slice(2) : [];
}

export function hasFlag(name: string): boolean {
  return cliArgs().includes(name);
}

/** `--seeds 1,2,3` hoặc `--seeds=1,2,3`. */
export function flagValue(name: string): string | undefined {
  const args = cliArgs();
  for (let i = 0; i < args.length; i++) {
    if (args[i] === name) return args[i + 1];
    if (args[i].startsWith(`${name}=`)) return args[i].slice(name.length + 1);
  }
  return undefined;
}

export function setExitCode(code: number): void {
  if (proc) proc.exitCode = code;
}

/** Đồng hồ thật để đo thời gian chạy công cụ/bộ test (KHÔNG dùng trong mô phỏng). */
export function wallClockMs(): number {
  return Date.now();
}

/**
 * T-062: thời gian CPU (user + system, ms) của tiến trình này từ lúc khởi động — dùng cho ngân sách `T035-budget-60s`.
 * Khác đồng hồ thật, số này gần như không đổi khi máy đang bận việc khác (nhiều agent chạy test cùng lúc, chạy song song).
 * KHÔNG dùng trong mô phỏng. Không có `process.cpuUsage` (không phải Node) → trả đồng hồ thật kể từ lúc nạp module.
 */
const moduleLoadedAt = Date.now();
export function cpuTimeMs(): number {
  const p = (globalThis as { process?: { cpuUsage?: () => { user: number; system: number } } }).process;
  const u = p?.cpuUsage?.();
  return u ? (u.user + u.system) / 1000 : Date.now() - moduleLoadedAt;
}

interface MinimalFs {
  writeFileSync: (p: string, d: string) => void;
  readFileSync: (p: string, enc: 'utf8') => string;
}

/** `node:fs` lấy lúc chạy (Node ≥ 20.16: process.getBuiltinModule) — bundle không kéo module Node, không cần @types/node. */
function nodeFs(): MinimalFs {
  const p = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const fs = p?.getBuiltinModule?.('node:fs') as MinimalFs | undefined;
  if (!fs) throw new Error('Cần chạy trong Node ≥ 20.16 (process.getBuiltinModule) để đọc/ghi file.');
  return fs;
}

/** Ghi file văn bản (chỉ trong Node; đường dẫn tương đối tính từ thư mục game khi chạy qua npm / ssr-test). */
export function writeTextFile(path: string, text: string): void {
  nodeFs().writeFileSync(path, text);
}

export function readTextFile(path: string): string {
  return nodeFs().readFileSync(path, 'utf8');
}

export function pad(s: string | number, n: number, right = false): string {
  const t = String(s);
  if (t.length >= n) return t;
  return right ? ' '.repeat(n - t.length) + t : t + ' '.repeat(n - t.length);
}

export function fmtSec(ms: number, digits = 1): string {
  return (ms / 1000).toFixed(digits).replace('.', ',');
}
