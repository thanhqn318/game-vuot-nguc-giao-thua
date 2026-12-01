export interface KnockWord {
  word: string;
  pattern: string; // '.' short (<200ms), '-' long (>=350ms)
  unlockedAt: 'W2' | 'W3' | 'hai_lo_27' | 'ut_28';
}

export const KNOCK_WORDS: KnockWord[] = [
  { word: 'Có', pattern: '..', unlockedAt: 'W2' },
  { word: 'Không', pattern: '--', unlockedAt: 'W2' },
  { word: 'Đi', pattern: '.-', unlockedAt: 'W2' },
  { word: 'Đợi', pattern: '-.', unlockedAt: 'W2' },
  { word: 'Giờ', pattern: '-.-', unlockedAt: 'W3' },
  { word: 'Đêm', pattern: '---', unlockedAt: 'W3' },
  { word: 'Lính', pattern: '-..', unlockedAt: 'W3' },
  { word: 'Mái', pattern: '--.', unlockedAt: 'W3' },
  { word: 'Ai', pattern: '...', unlockedAt: 'ut_28' },
  { word: 'Đâu', pattern: '..-', unlockedAt: 'ut_28' },
  { word: 'Đồ', pattern: '.-.', unlockedAt: 'hai_lo_27' },
  { word: 'Bếp', pattern: '.--', unlockedAt: 'hai_lo_27' },
];

export const KNOCK_TIMING = {
  shortMaxMs: 200,
  longMinMs: 350,
  wordBreakMs: 700,
  sentenceBreakMs: 1500,
};

export const W3_CONFIRM_SEQUENCE = ['Lính', 'Không', 'Mái'];
