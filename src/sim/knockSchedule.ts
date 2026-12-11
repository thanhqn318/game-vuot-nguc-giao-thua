import { KNOCK_PLAYBACK } from '../data/puzzles';
import { KnockWordEntry } from './types';

/**
 * T-024: lịch phát tiếng gõ thuần (không Phaser) — audioDirector dùng, `sim:test` kiểm.
 * Phát LẦN LƯỢT mọi lượt gõ mới (kể cả nhiều lượt cùng tick), không chỉ lượt cuối.
 */
export interface KnockPlaybackTap {
  offsetMs: number;
  long: boolean;
  entry: KnockWordEntry;
}

export function buildKnockPlayback(entries: readonly KnockWordEntry[]): KnockPlaybackTap[] {
  const out: KnockPlaybackTap[] = [];
  let offsetMs = 0;
  entries.forEach((entry, idx) => {
    if (idx > 0) offsetMs += KNOCK_PLAYBACK.entryGapMs;
    const symbols = entry.rawPattern.split('').filter((ch) => ch === '.' || ch === '-');
    const taps = symbols.length > 0 ? symbols : [entry.rawPattern.includes('-') ? '-' : '.'];
    taps.forEach((sym, i) => {
      const long = sym === '-';
      out.push({ offsetMs, long, entry });
      const gap = entry.tapGapsMs?.[i];
      const isLast = i === taps.length - 1;
      if (!isLast) offsetMs += gap ?? (long ? KNOCK_PLAYBACK.longGapMs : KNOCK_PLAYBACK.shortGapMs);
      else offsetMs += gap ?? 0;
    });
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
