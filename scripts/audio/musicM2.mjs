// M2 BGM (T-055): day 27, day 29, night 30 late (23:00–23:50), ending (KT1 + KT2 bốn người).
// Same tracker as music.mjs (8 steps per bar, text patterns). M1 songs stay in music.mjs untouched.
//
// One shared cell ties the days together (the "Sổ Chạp" cell, written in the 3-3-2 knock feel):
//   day 28  A4 C5 ^D5 – C5 A4 G4 – A4     (D, Nam colour)
//   day 29  D5 F5 ^G5 – F5 D5 C5 – D5     (same cell a fourth up, G minor pentatonic: tighter)
//   night   A4 C5 D5 – C5 A4 G4 – ~Eb4    (the cell lands on the Eb rub)
//   ending  A4 B4 ^D5 – B4 A4 G4 – A4     (C → B: the cell opens into D E G A B, warm, at rest)
// Day 27 has no full cell yet: đàn bầu fragments and a 3-3-2 "drip" ostinato (the knock rhythm).
import { SR, TAU, randIn, secToN, mix, noiseBurst } from './lib/dsp.mjs';
import { renderSong, drone, STEPS_PER_BAR } from './music.mjs';

const smooth = (u) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

/**
 * Đàn bầu (monochord) voice: near-pure harmonic tone, plucked, long sustain, bends from the cần đàn.
 *   "~" = nhấn: bend up a whole tone into the note (slow, 0.32 s)
 *   "^" = láy/rơi: start a whole tone above, fall into the note
 * Consecutive notes are re-plucked but slide from the previous pitch (luyến).
 */
export function danbau(e, r, { decay = 2.2, bendSec = 0.32 } = {}) {
  const rel = 0.25;
  const n = secToN(e.dur + rel);
  const out = new Float64Array(n);
  const slide = e.prevF > 0;
  let ph = r() * TAU;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let f = e.f;
    if (e.orn === '~') {
      if (t < bendSec) f = e.f * Math.pow(2, (-2 / 12) * (1 - smooth(t / bendSec)));
    } else if (e.orn === '^') {
      if (t < 0.1) f = e.f * Math.pow(2, 2 / 12);
      else if (t < 0.1 + bendSec) f = e.f * Math.pow(2, (2 / 12) * (1 - smooth((t - 0.1) / bendSec)));
    } else if (slide && t < 0.09) {
      f = e.prevF * Math.pow(e.f / e.prevF, smooth(t / 0.09));
    }
    const vib = t > 0.4 ? 0.011 * Math.min(1, (t - 0.4) / 0.5) * Math.sin(TAU * 5.2 * t) : 0;
    ph += (TAU * f * (1 + vib)) / SR;
    let env = Math.min(1, t / 0.003) * (0.35 + 0.65 * Math.exp(-t / 0.25)) * Math.exp(-t / decay);
    if (t > e.dur) env *= Math.exp(-(t - e.dur) / 0.07);
    out[i] = env * (Math.sin(ph) + 0.18 * Math.sin(2 * ph) + 0.08 * Math.sin(3 * ph) + 0.03 * Math.sin(4 * ph));
  }
  mix(out, noiseBurst(0.015, r, { tau: 0.002, type: 'bandpass', freq: 2200, q: 1 }), 0, 0.12 * randIn(r, 0.8, 1));
  return out;
}

const rest = (k) => Array.from({ length: k }, () => '. . . . . . . .');

// Ngày 27 "Tai mắt" (xám đá): sparse, cautious, under the tutorial. 66 bpm, 10 bars (36,4 s).
// A C D E G. Bass + a quiet 3-3-2 "drip" (steps 0, 3, 6 = the knock rhythm) + đàn bầu fragments.
const DAY27 = {
  name: 'day27',
  bpm: 66,
  bars: 10,
  seed: 903,
  reverb: { wet: 0.26, room: 0.82, damp: 0.5, size: 1.3 },
  tracks: [
    {
      name: 'danbau', inst: danbau, gain: 0.42,
      bars: [
        ...rest(2),
        '~E5 - - - - - D5 -',
        'C5 - - - A4 - - -',
        '. . . . ^G5 - E5 -',
        'D5 - - - - - . .',
        '. . . . . . C5 D5',
        '~E5 - - - G5 - E5 -',
        'D5 - C5 - A4 - - -',
        '- - - - . . . .',
      ],
    },
    {
      name: 'drip', inst: 'pluck', gain: 0.16, opts: { decay: 0.7, bright: 1.1 },
      bars: [
        'E4 . . A4 . . D4 .', 'E4 . . A4 . . G4 .', 'E4 . . A4 . . D4 .', 'E4 . . G4 . . C4 .', 'D4 . . A4 . . E4 .',
        'E4 . . A4 . . G4 .', 'E4 . . A4 . . D4 .', 'E4 . . G4 . . C4 .', 'D4 . . A4 . . E4 .', 'E4 . . A4 . . . .',
      ],
    },
    {
      name: 'bass', inst: 'pluck', gain: 0.42, opts: { decay: 1.4, bright: 0.5 },
      bars: [
        'A2 . . . . . E2 .', 'A2 . . . . . . .', 'A2 . . . . . E2 .', 'C3 . . . . . G2 .', 'D3 . . . . . A2 .',
        'A2 . . . . . . .', 'A2 . . . . . E2 .', 'C3 . . . . . G2 .', 'D3 . . . . . E2 .', 'A2 . . . . . . .',
      ],
    },
    {
      name: 'mo', inst: 'perc', gain: 0.16,
      bars: [
        'K . . . . . . .', '. . . k . . k .', 'K . . . . . . .', '. . . k . . k .', 'K . . . . . . .',
        '. . . k . . k .', 'K . . . . . . .', '. . . k . . k .', 'K . . . . . . .', 'K . . k . . k .',
      ],
    },
  ],
};

// Ngày 29 "Đối chất": more colour but tighter. 80 bpm, 12 bars (36 s). G Bb C D F.
// The day-28 cell a fourth up, bass in 3-3-2, đàn rung swells, phách gets busier towards the end.
const DAY29 = {
  name: 'day29',
  bpm: 80,
  bars: 12,
  seed: 904,
  reverb: { wet: 0.22, room: 0.8, damp: 0.45, size: 1.2 },
  tracks: [
    {
      name: 'sao', inst: 'sao', gain: 0.46, opts: { breath: 0.24 },
      bars: [
        '. . . . . . D5 F5',
        '^G5 - - - F5 D5 C5 -',
        'D5 - - - . . C5 D5',
        'F5 - D5 C5 Bb4 - G4 -',
        '~Bb4 - - - G4 - - -',
        '- - - - . . . .',
        '. . . . . . G4 Bb4',
        'C5 - - - D5 - C5 Bb4',
        '^D5 - - - . . F5 D5',
        'C5 - Bb4 - G4 - F4 -',
        '~G4 - - - Bb4 - C5 -',
        'G4 - - - - - . .',
      ],
    },
    {
      name: 'bass', inst: 'pluck', gain: 0.48, opts: { decay: 1.2, bright: 0.6 },
      bars: [
        'G2 . . G2 . . D3 .', 'G2 . . G2 . . D3 .', 'C3 . . C3 . . G2 .', 'Bb2 . . Bb2 . . F2 .',
        'G2 . . G2 . . D3 .', 'G2 . . . . . . .', 'C3 . . C3 . . G2 .', 'D3 . . D3 . . C3 .',
        'G2 . . G2 . . D3 .', 'C3 . . C3 . . F2 .', 'Bb2 . . Bb2 . . F2 .', 'G2 . . G2 . . D3 .',
      ],
    },
    {
      name: 'trem', inst: 'trem', gain: 0.16,
      bars: [...rest(4), 'D4 - - - - - - -', 'C4 - - - Bb3 - - -', ...rest(4), 'G3 - - - - - - -', '. . . . . . . .'],
    },
    {
      name: 'dan', inst: 'pluck', gain: 0.24, opts: { decay: 0.9, bright: 1 },
      bars: [...rest(5), '. . . . D4 . G4 .', ...rest(5), '. . . . . . D4 .'],
    },
    {
      name: 'phach', inst: 'perc', gain: 0.22,
      bars: [
        'K . . k . . k .', 'K . . k . . k .', 'K . . k . . k .', 'K . . k . . k .',
        'K . t k . t k .', 'K . t k . t k .', 'K . t k . t k .', 'K . t k . t k .',
        'K . t k t . k t', 'K . t k t . k t', 'K . t k t . k t', 'K . t k . k k .',
      ],
    },
    {
      name: 'pulse', inst: 'perc', gain: 0.18,
      bars: [...rest(8), 'b . . . b . . .', 'b . . . b . . .', 'b . . . b . . .', 'b . . . b . . .'],
    },
  ],
};

// Đêm 30, 23:00–23:50 (Cai Hứa đi tuần): same world as bgm-night30 but the heart beats twice a bar
// from the start, the cell comes back and lands on Eb. 96 bpm, 12 bars (30 s). Stays low (1–4 kHz
// left open for diêm, pháo, dũa, tiếng gõ).
const NIGHT30_LATE = {
  name: 'night30_late',
  bpm: 96,
  bars: 12,
  seed: 905,
  reverb: { wet: 0.3, room: 0.84, damp: 0.5, size: 1.4 },
  tracks: [
    {
      name: 'sao', inst: 'sao', gain: 0.38, opts: { breath: 0.45 },
      bars: [
        '. . . . . . . .',
        '. . . . . . A4 C5',
        'D5 - - - C5 A4 G4 -',
        '~Eb4 - - - - - . .',
        '. . . . . . . .',
        '. . . . . . A4 C5',
        'D5 - - - Eb5 - D5 -',
        'C5 - A4 - - - . .',
        '. . . . . . . .',
        '. . . . G4 - F4 -',
        'Eb4 - - - D4 - - -',
        '- - - - . . . .',
      ],
    },
    {
      name: 'trem', inst: 'trem', gain: 0.18,
      bars: [
        '. . . . . . . .', '. . . . . . . .', 'A3 - - - - - - -', 'Bb3 - - - - - - -',
        '. . . . . . . .', '. . . . . . . .', 'A3 - - - - - - -', 'Bb3 - - - A3 - - -',
        '. . . . . . . .', '. . . . . . . .', 'D4 - - - - - - -', 'Eb4 - - - D4 - - -',
      ],
    },
    {
      name: 'bass', inst: 'pluck', gain: 0.45, opts: { decay: 1.4, bright: 0.4 },
      bars: [
        'D2 . . . . . D2 .', 'D2 . . . . . . .', 'D2 . . . . . D2 .', 'Eb2 . . . . . . .',
        'D2 . . . . . D2 .', 'D2 . . . . . . .', 'D2 . . . . . D2 .', 'Eb2 . . . . . . .',
        'D2 . . . D2 . . .', 'C2 . . . . . . .', 'D2 . . . D2 . . .', 'Eb2 . . . D2 . . .',
      ],
    },
    { name: 'heart', inst: 'perc', gain: 0.42, bars: Array.from({ length: 12 }, () => 'B . b . B . b .') },
    { name: 'tick', inst: 'perc', gain: 0.26, bars: Array.from({ length: 12 }, () => 't . t . t . t .') },
  ],
  extra(out, L) {
    const swell = (t) => 0.75 + 0.25 * Math.sin((TAU * 3 * t) / L);
    drone(out, L, 73.42, 0.16, swell);
    drone(out, L, 110.0, 0.07, swell);
    const bar = L / 12;
    const rub = (t) => {
      for (const b0 of [3, 7, 11]) {
        if (t > b0 * bar && t < (b0 + 1) * bar) return Math.pow(Math.sin((Math.PI * (t - b0 * bar)) / bar), 2);
      }
      return 0;
    };
    drone(out, L, 77.78, 0.1, rub);
  },
};

// Kết: "Pháo hoa ngoài cửa biển" (KT1) and "Ai lên thuyền" bốn người (KT2). 64 bpm, 8 bars (30 s).
// D E G A B: the cell finally opens (C → B). No heartbeat; the 3-3-2 phách returns softly, at rest.
const ENDING = {
  name: 'ending',
  bpm: 64,
  bars: 8,
  seed: 906,
  reverb: { wet: 0.3, room: 0.85, damp: 0.45, size: 1.5 },
  tracks: [
    {
      name: 'sao', inst: 'sao', gain: 0.5, opts: { breath: 0.2 },
      bars: [
        '. . . . . . A4 B4',
        '^D5 - - - B4 A4 G4 -',
        'A4 - - - - - . .',
        '. . . . . . E5 D5',
        'B4 - - - A4 - G4 E4',
        '~G4 - - - A4 - B4 -',
        'A4 - - - G4 - E4 -',
        'D4 - - - - - . .',
      ],
    },
    {
      name: 'danbau', inst: danbau, gain: 0.3,
      bars: ['A4 - - - . . . .', '. . . . . . . .', '. . . . . . ~E5 -', 'D5 - B4 - . . . .', ...rest(3), '. . . . . . ~B4 -'],
    },
    {
      name: 'dan', inst: 'pluck', gain: 0.22, opts: { decay: 1.0, bright: 0.9 },
      bars: [
        'D4 . A4 . B4 . . .', 'G3 . D4 . E4 . . .', 'D4 . A4 . B4 . . .', 'E4 . G4 . B4 . . .',
        'G3 . D4 . G4 . . .', 'E4 . G4 . B4 . . .', 'A3 . E4 . A4 . . .', 'D4 . A4 . D5 . . .',
      ],
    },
    {
      name: 'bass', inst: 'pluck', gain: 0.45, opts: { decay: 1.6, bright: 0.5 },
      bars: [
        'D2 . . . A2 . . .', 'G2 . . . D3 . . .', 'D2 . . . A2 . . .', 'E2 . . . B2 . . .',
        'G2 . . . D3 . . .', 'E2 . . . B2 . . .', 'A2 . . . E3 . . .', 'D2 . . . A2 . . .',
      ],
    },
    { name: 'phach', inst: 'perc', gain: 0.1, bars: [...rest(4), 'K . . k . . k .', 'K . . k . . k .', 'K . . k . . k .', 'K . . k . . k .'] },
  ],
};

export const bgmDay27 = () => renderSong(DAY27);
export const bgmDay29 = () => renderSong(DAY29);
export const bgmNight30Late = () => renderSong(NIGHT30_LATE);
export const bgmEnding = () => renderSong(ENDING);
export const SONG_LENGTHS_M2 = Object.fromEntries(
  [DAY27, DAY29, NIGHT30_LATE, ENDING].map((s) => [s.name, (s.bars * STEPS_PER_BAR * 60) / s.bpm / 2]),
);
