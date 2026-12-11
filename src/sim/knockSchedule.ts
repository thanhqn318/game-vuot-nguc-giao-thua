import { KNOCK_PLAYBACK } from '../data/puzzles';
import { KnockWordEntry } from './types';

/**
 * T-024: lịch phát tiếng gõ thuần (không Phaser) — audioDirector dùng, `sim:test` kiểm.
 * Phát LẦN LƯỢT mọi lượt gõ mới (kể cả nhiều lượt cùng tick), không chỉ lượt cuối.
 *
 * T-030 Q1: giữ khoảng nghỉ theo mã gõ GDD §5.5 để giải mã được bằng tai:
 * - trong một từ: `shortGapMs` / `longGapMs` (hoặc `tapGapsMs` riêng của lượt gõ);
 * - giữa hai từ (dấu cách trong `rawPattern`): `wordGapMs` (≥ 700 ms ngắt từ);
 * - giữa hai câu (dấu `/` trong `rawPattern`, hoặc giữa hai lượt gõ): `sentenceGapMs` (≥ 1500 ms hết câu).
 * Mọi khoảng đều tính từ lúc khởi phát tiếng trước tới lúc khởi phát tiếng sau.
 */
export interface KnockPlaybackTap {
  offsetMs: number;
  long: boolean;
  entry: KnockWordEntry;
}

type Sym = '.' | '-';
type Sep = 'none' | 'word' | 'sentence';

/** Tách `rawPattern` thành các tiếng gõ, kèm loại ngắt đứng TRƯỚC mỗi tiếng. */
function parsePattern(raw: string): { sym: Sym; sepBefore: Sep }[] {
  const out: { sym: Sym; sepBefore: Sep }[] = [];
  let pending: Sep = 'none';
  for (const ch of raw) {
    if (ch === '.' || ch === '-') {
      out.push({ sym: ch, sepBefore: out.length === 0 ? 'none' : pending });
      pending = 'none';
    } else if (ch === '/' || ch === '|') {
      pending = 'sentence';
    } else if (/\s/.test(ch) && pending === 'none') {
      pending = 'word';
    }
  }
  return out;
}

export function buildKnockPlayback(entries: readonly KnockWordEntry[]): KnockPlaybackTap[] {
  const out: KnockPlaybackTap[] = [];
  let offsetMs = 0;
  entries.forEach((entry, idx) => {
    if (idx > 0) offsetMs += KNOCK_PLAYBACK.sentenceGapMs;
    const parsed = parsePattern(entry.rawPattern);
    const taps = parsed.length > 0 ? parsed : [{ sym: (entry.rawPattern.includes('-') ? '-' : '.') as Sym, sepBefore: 'none' as Sep }];
    let prevLong = false;
    taps.forEach((tap, i) => {
      if (i > 0) {
        const custom = entry.tapGapsMs?.[i - 1];
        if (tap.sepBefore === 'sentence') offsetMs += Math.max(custom ?? 0, KNOCK_PLAYBACK.sentenceGapMs);
        else if (tap.sepBefore === 'word') offsetMs += Math.max(custom ?? 0, KNOCK_PLAYBACK.wordGapMs);
        else offsetMs += custom ?? (prevLong ? KNOCK_PLAYBACK.longGapMs : KNOCK_PLAYBACK.shortGapMs);
      }
      const long = tap.sym === '-';
      out.push({ offsetMs, long, entry });
      prevLong = long;
    });
    // Khoảng riêng sau tiếng cuối (nếu dữ liệu có) cộng thêm trước câu sau — giữ hành vi T-024.
    offsetMs += entry.tapGapsMs?.[taps.length - 1] ?? 0;
  });
  return out;
}

/**
 * T-024: câu phụ đề W3 đang hiện (0..count-1). Tự sang câu sau mỗi `frameMs`, `manualSteps` = số lần người chơi
 * bấm "câu sau". Sau câu cuối thì quay vòng để đọc lại được.
 */
export function w3SubtitleIndex(elapsedMs: number, manualSteps: number, count: number, frameMs: number): number {
  if (count <= 0) return 0;
  const auto = Math.floor(Math.max(0, elapsedMs) / Math.max(1, frameMs));
  const raw = auto + Math.max(0, manualSteps);
  return raw % count;
}
