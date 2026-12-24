// M1 songs (day28, night30) live here and must stay byte-identical: do not change the instruments,
// renderSong or the DAY28 / NIGHT30 tables. M2 songs are in musicM2.mjs and reuse these exports.
// Tiny tracker for the BGM loops. Patterns are written as text, 8 steps (eighth notes) per bar:
//   note  = [ornament]<A-G>[#|b]<octave>[+/-cents]   e.g. "A4", "~Eb5", "^D5", "F4+20"
//   "-"   = hold previous note        "."   = rest
//   ornaments: "^" = láy (grace from a whole tone above), "~" = nhấn (bend up from a semitone below)
//   percussion tokens: K mõ (woodblock), k phách (bamboo clapper), t tick, B / b low thump (strong / soft)
// Everything is rendered circularly, so the last bar's tails fall into bar 1 => seamless loop.
import {
  SR, TAU, rng, randIn, secToN, buf, mix, scale, filter, loopProcess, whiteNoise, modal,
  noiseBurst, thump, reverb, midiToHz,
} from './lib/dsp.mjs';

export const STEPS_PER_BAR = 8;
const PCS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function parseNote(tok) {
  const m = /^([\^~]?)([A-G])([#b]?)(\d)([+-]\d+)?$/.exec(tok);
  if (!m) return null;
  const midi = 12 * (Number(m[4]) + 1) + PCS[m[2]] + (m[3] === '#' ? 1 : m[3] === 'b' ? -1 : 0);
  const cents = m[5] ? Number(m[5]) : 0;
  return { orn: m[1], f: midiToHz(midi) * Math.pow(2, cents / 1200) };
}

function parseTrack(bars, nBars, stepSec, name) {
  if (bars.length !== nBars) throw new Error(`${name}: expected ${nBars} bars, got ${bars.length}`);
  const tokens = [];
  bars.forEach((b, i) => {
    const tk = b.trim().split(/\s+/);
    if (tk.length !== STEPS_PER_BAR) throw new Error(`${name} bar ${i + 1}: ${tk.length} steps`);
    tokens.push(...tk);
  });
  const evs = [];
  let cur = null;
  tokens.forEach((tok, i) => {
    if (tok === '-') {
      if (cur) cur.steps++;
      return;
    }
    if (cur) evs.push(cur);
    cur = tok === '.' ? null : { tok, step: i, steps: 1 };
  });
  if (cur) evs.push(cur);
  let prevEnd = -1;
  let prevF = 0;
  for (const e of evs) {
    e.start = e.step * stepSec;
    e.dur = e.steps * stepSec;
    Object.assign(e, parseNote(e.tok) ?? {});
    e.prevF = e.step === prevEnd ? prevF : 0; // legato from the previous note
    prevEnd = e.step + e.steps;
    prevF = e.f ?? 0;
  }
  return evs;
}

// ---------------------------------------------------------------- instruments

/** Sáo trúc: sine-ish body + breath noise, delayed vibrato, glides and Vietnamese ornaments. */
export function sao(e, r, { breath = 0.25 } = {}) {
  const rel = 0.16;
  const n = secToN(e.dur + rel);
  const out = new Float64Array(n);
  const air = filter(whiteNoise(n, r), 'bandpass', Math.min(e.f * 2, 5000), 1.4);
  const legato = e.prevF > 0;
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let f = e.f;
    if (legato && t < 0.06) f = e.prevF * Math.pow(e.f / e.prevF, t / 0.06);
    if (e.orn === '^') {
      const g = e.f * Math.pow(2, 2 / 12);
      if (t < 0.07) f = g;
      else if (t < 0.1) f = g * Math.pow(e.f / g, (t - 0.07) / 0.03);
    } else if (e.orn === '~' && t < 0.16) {
      f = e.f * Math.pow(2, (-1 / 12) * (1 - t / 0.16));
    }
    const vib = t > 0.28 ? 0.006 * Math.min(1, (t - 0.28) / 0.35) * Math.sin(TAU * 5.1 * t) : 0;
    ph += (TAU * f * (1 + vib)) / SR;
    const att = legato ? 0.02 : 0.07;
    let env = Math.min(1, t / att) * (0.88 + 0.12 * Math.min(1, t / 0.5));
    if (t > e.dur) env *= Math.exp(-(t - e.dur) / 0.045);
    const chiff = !legato && t < 0.05 ? 1 - t / 0.05 : 0;
    const body = Math.sin(ph) + 0.22 * Math.sin(2 * ph) + 0.07 * Math.sin(3 * ph) + 0.03 * Math.sin(4 * ph);
    out[i] = env * (body * 0.8 + air[i] * (breath + 1.6 * chiff));
  }
  return out;
}

/** Plucked string (đàn nguyệt-like): additive partials with frequency-dependent decay. */
export function pluck(e, r, { decay = 1.1, bright = 1, pos = 0.18, maxSec = 3 } = {}) {
  const len = Math.min(maxSec, e.dur + 0.2);
  const n = secToN(len);
  const out = new Float64Array(n);
  const K = Math.min(14, Math.floor((SR * 0.45) / e.f));
  for (let k = 1; k <= K; k++) {
    const a = Math.abs(Math.sin(k * Math.PI * pos)) / Math.pow(k, 1.25 - 0.3 * bright);
    const fk = e.f * k * (1 + 0.0003 * k * k);
    const d = Math.exp(-1 / ((decay / (1 + 0.45 * (k - 1))) * SR));
    let env = a;
    let ph = r() * 0.3;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let bend = 1;
      if (e.orn === '~' && t < 0.14) bend = Math.pow(2, (-1 / 12) * (1 - t / 0.14));
      ph += (TAU * fk * bend) / SR;
      out[i] += Math.sin(ph) * env;
      env *= d;
    }
  }
  const nStop = secToN(e.dur);
  for (let i = 0; i < n; i++) {
    if (i < 30) out[i] *= i / 30;
    if (i > nStop) out[i] *= Math.exp(-(i - nStop) / (0.06 * SR));
  }
  mix(out, noiseBurst(0.02, r, { tau: 0.003, type: 'highpass', freq: 2000 }), 0, 0.12 * bright);
  return out;
}

/** Tremolo on one string (đàn rung): fast re-plucks that swell. */
export function trem(e, r) {
  const out = new Float64Array(secToN(e.dur + 0.3));
  const step = 1 / 11;
  let k = 0;
  for (let t = 0; t < e.dur; t += step, k++) {
    const swell = 0.45 + 0.55 * Math.sin((Math.PI * t) / e.dur);
    const p = pluck({ ...e, orn: '', dur: step * 1.6 }, r, { decay: 0.3, bright: 0.7, maxSec: 0.4 });
    mix(out, p, Math.round(t * SR), (k % 2 ? 0.7 : 1) * swell);
  }
  return out;
}

export function perc(e, r) {
  switch (e.tok) {
    case 'K': {
      const x = modal(0.15, [{ f: 820, tau: 0.05, amp: 1 }, { f: 1960, tau: 0.025, amp: 0.5 }]);
      return mix(x, noiseBurst(0.01, r, { tau: 0.0015, type: 'bandpass', freq: 2500 }), 0, 0.6);
    }
    case 'k': {
      const x = modal(0.08, [{ f: 2300, tau: 0.018, amp: 1 }, { f: 3700, tau: 0.01, amp: 0.5 }]);
      return scale(mix(x, noiseBurst(0.01, r, { tau: 0.0012, type: 'bandpass', freq: 4000 }), 0, 0.8), 0.55);
    }
    case 't': {
      const x = modal(0.03, [{ f: 4800, tau: 0.004, amp: 1 }]);
      return scale(mix(x, noiseBurst(0.01, r, { tau: 0.0008, type: 'highpass', freq: 5000 }), 0, 0.6), 0.35);
    }
    case 'B':
    case 'b': {
      const x = thump(0.4, 105, 52, { tau: 0.13, drop: 0.025 });
      mix(x, noiseBurst(0.06, r, { tau: 0.015, type: 'lowpass', freq: 300 }), 0, 0.4);
      return scale(x, e.tok === 'B' ? 1 : 0.6);
    }
    default:
      throw new Error(`unknown percussion token ${e.tok}`);
  }
}

const INSTR = { sao, pluck, trem, perc };

// ---------------------------------------------------------------- song renderer

export function renderSong(song) {
  const stepSec = 60 / song.bpm / 2;
  const L = song.bars * STEPS_PER_BAR * stepSec;
  const out = buf(L);
  const r = rng(song.seed);
  for (const tr of song.tracks) {
    const evs = parseTrack(tr.bars, song.bars, stepSec, `${song.name}/${tr.name}`);
    // tr.inst: name in INSTR, or (M2) an instrument function from another module (musicM2.mjs).
    const inst = typeof tr.inst === 'function' ? tr.inst : INSTR[tr.inst];
    for (const e of evs) {
      const x = inst(e, r, tr.opts ?? {});
      mix(out, x, Math.round(e.start * SR), tr.gain * randIn(r, 0.92, 1), true);
    }
  }
  if (song.extra) song.extra(out, L, r);
  return loopProcess(out, (x) => reverb(x, song.reverb));
}

/** Continuous drone whose frequency is snapped so it completes whole cycles in the loop. */
export function drone(out, L, hz, gain, ampAt) {
  const f = Math.round(hz * L) / L;
  const x = new Float64Array(out.length);
  for (let k = 1; k <= 8; k++) {
    if (f * k > SR * 0.45) break;
    const a = (k % 2 ? 1 : 0.55) / Math.pow(k, 1.3);
    for (let i = 0; i < x.length; i++) x[i] += a * Math.sin((TAU * f * k * i) / SR + k);
  }
  const y = loopProcess(x, (z) => filter(z, 'lowpass', 520, 0.7));
  for (let i = 0; i < y.length; i++) out[i] += y[i] * gain * ampAt(i / SR);
}

// ---------------------------------------------------------------- songs

// Day 28: restrained, airy. D "Nam"-coloured pentatonic (D F G A C) with sáo ornaments over sparse
// đàn plucks; phách in a 3-3-2 feel that sits with the wall-knock rhythm. No quoted folk tunes.
const DAY28 = {
  name: 'day28',
  bpm: 72,
  bars: 12,
  seed: 901,
  reverb: { wet: 0.22, room: 0.8, damp: 0.45, size: 1.2 },
  tracks: [
    {
      name: 'sao', inst: 'sao', gain: 0.5, opts: { breath: 0.22 },
      bars: [
        '. . . . . . . .',
        '. . . . . . A4 C5',
        '^D5 - - - C5 A4 G4 -',
        'A4 - - - . . G4 A4',
        'C5 - ^D5 C5 A4 - G4 F4+20',
        '~G4 - - - - - . .',
        '. . . . . . D5 F5+20',
        'G5 - - F5+20 D5 - C5 -',
        '^D5 - - - . . A4 C5',
        'A4 - G4 F4+20 D4 - F4+20 -',
        '~G4 - A4 - C5 - A4 G4',
        'D4 - - - - - . .',
      ],
    },
    {
      name: 'bass', inst: 'pluck', gain: 0.5, opts: { decay: 1.3, bright: 0.6 },
      bars: [
        'D2 . . . A2 . . .',
        'D2 . . . A2 . C3 .',
        'D2 . . . A2 . . .',
        'F2 . . . C3 . . .',
        'C2 . . . G2 . . .',
        'G2 . . . D3 . . .',
        'D2 . . . A2 . . .',
        'F2 . . . C3 . A2 .',
        'D2 . . . A2 . . .',
        'G2 . . . D2 . . .',
        'C2 . . . G2 . . .',
        'D2 . . . A2 . . .',
      ],
    },
    {
      name: 'dan', inst: 'pluck', gain: 0.28, opts: { decay: 0.9, bright: 1 },
      bars: [
        '. . D4 . . A3 . .',
        '. . F4 . . . . .',
        '. . . . . . . .',
        '. . . . . . . .',
        '. . . . . . . .',
        '. . D4 . ~G4 . . .',
        '. . A4 . . G4 . .',
        '. . . . . . . .',
        '. . . . . . . .',
        '. . . . . . . .',
        '. . . . . . . .',
        '. . . . A3 . D4 .',
      ],
    },
    {
      name: 'phach', inst: 'perc', gain: 0.22,
      bars: [
        'K . . k . . k .', 'K . . k . . k .', 'K . . k . . k .', 'K . . k . . k .',
        'K . . k . . k .', 'K . . k . . k .', 'K . . k . . k .', 'K . . k . k k .',
        'K . . k . . k .', 'K . . k . . k .', 'K . . k . . k .', 'K . . k . k k .',
      ],
    },
  ],
};

// Night 30 (tension): low D drone, heartbeat thumps, ticking, đàn tremolo and a breathy sáo that
// leans on Eb (minor 2nd) — leaves the 1–4 kHz band fairly open so firecrackers/knocks stay readable.
const NIGHT30 = {
  name: 'night30',
  bpm: 90,
  bars: 12,
  seed: 902,
  reverb: { wet: 0.3, room: 0.84, damp: 0.5, size: 1.4 },
  tracks: [
    {
      name: 'sao', inst: 'sao', gain: 0.42, opts: { breath: 0.4 },
      bars: [
        '. . . . . . . .',
        '. . . . . . . .',
        '. . . . ~A4 - - -',
        'G4 - F4 - - - . .',
        '. . . . . . . .',
        '. . . . ^D5 - C5 -',
        'A4 - - - - - . .',
        '. . . . ~Eb5 - D5 -',
        '- - - - . . . .',
        '. . A4 - G4 - F4 -',
        'Eb4 - - - D4 - - -',
        '- - - - . . . .',
      ],
    },
    {
      name: 'trem', inst: 'trem', gain: 0.2,
      bars: [
        '. . . . . . . .', '. . . . . . . .', '. . . . . . . .', '. . . . . . . .',
        'A3 - - - - - - -', 'A3 - - - G3 - - -', '. . . . . . . .', '. . . . . . . .',
        'D4 - - - - - - -', '. . . . . . . .', 'A3 - - - - - - -', '. . . . . . . .',
      ],
    },
    {
      name: 'bass', inst: 'pluck', gain: 0.45, opts: { decay: 1.6, bright: 0.4 },
      bars: [
        'D2 . . . . . . .', '. . . . . . . .', 'D2 . . . . . . .', '. . . . . . . .',
        'D2 . . . . . . .', '. . . . . . . .', 'Eb2 . . . . . . .', '. . . . . . . .',
        'D2 . . . . . . .', '. . . . . . . .', 'D2 . . . . . . .', '. . . . . . . .',
      ],
    },
    {
      name: 'heart', inst: 'perc', gain: 0.4,
      bars: [
        'B . b . . . . .', 'B . b . . . . .', 'B . b . . . . .', 'B . b . . . . .',
        'B . b . . . . .', 'B . b . . . . .', 'B . b . . . . .', 'B . b . . . . .',
        'B . b . B . b .', 'B . b . B . b .', 'B . b . B . b .', 'B . b . B . b .',
      ],
    },
    {
      name: 'tick', inst: 'perc', gain: 0.3,
      bars: [
        '. . t . . . t .', '. . t . . . t .', '. . t . . . t .', '. . t . . . t .',
        't . t . t . t .', 't . t . t . t .', 't . t . t . t .', 't . t . t . t .',
        't . t . t . t .', 't . t . t . t .', 't . t . t . t .', 't . t . t . t .',
      ],
    },
  ],
  extra(out, L) {
    // D2 + A2 drone breathing twice per loop; Eb2 rub swells in bars 7–8 only.
    const swell = (t) => 0.75 + 0.25 * Math.sin((TAU * 2 * t) / L);
    drone(out, L, 73.42, 0.16, swell);
    drone(out, L, 110.0, 0.08, swell);
    const bar = L / 12;
    drone(out, L, 77.78, 0.11, (t) => (t > 6 * bar && t < 8 * bar ? Math.pow(Math.sin((Math.PI * (t - 6 * bar)) / (2 * bar)), 2) : 0));
  },
};

export const bgmDay28 = () => renderSong(DAY28);
export const bgmNight30 = () => renderSong(NIGHT30);
export const SONG_LENGTHS = {
  day28: (DAY28.bars * STEPS_PER_BAR * 60) / DAY28.bpm / 2,
  night30: (NIGHT30.bars * STEPS_PER_BAR * 60) / NIGHT30.bpm / 2,
};
