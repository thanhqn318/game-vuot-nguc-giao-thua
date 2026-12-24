// SFX recipes for "Vượt Ngục Giao Thừa". Each recipe returns a raw Float64Array;
// fades, normalisation and checks are applied by generate-audio.mjs from the manifest.
import {
  SR, TAU, rng, randIn, secToN, buf, mix, scale, filter, Biquad, loopProcess,
  whiteNoise, brownNoise, modal, noiseBurst, thump, reverb, pad, poissonTimes, softClip, trimTail,
} from './lib/dsp.mjs';

const at = (sec) => Math.round(sec * SR);

// ---------------------------------------------------------------- shared building blocks

/** Bandlimited additive tone with a frequency function f(t) and amplitude function a(t). */
export function tone(durSec, freqAt, ampAt, harmonics) {
  const n = secToN(durSec);
  const out = new Float64Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = freqAt(t);
    ph += (TAU * f) / SR;
    let s = 0;
    for (const [k, a] of harmonics) if (f * k < SR * 0.45) s += a * Math.sin(k * ph);
    out[i] = s * ampAt(t);
  }
  return out;
}

/** Grainy drag/scrape (knuckle rubbed on wall, file teeth, chopstick on rim). */
export function scrape(r, { dur, freq, q = 1, grainRate = 70, amp = 1, rise = 0.03, fall = 0.06 }) {
  const n = secToN(dur);
  const x = filter(whiteNoise(n, r), 'bandpass', freq, q);
  let g = 0;
  let target = 1;
  const grainN = Math.max(1, Math.round(SR / grainRate));
  for (let i = 0; i < n; i++) {
    if (i % grainN === 0) target = randIn(r, 0.25, 1);
    g += (target - g) * 0.02;
    const t = i / SR;
    const env = Math.min(1, t / rise) * Math.min(1, (dur - t) / fall);
    x[i] *= g * env * amp;
  }
  return x;
}

// ---------------------------------------------------------------- kẻng (prison gong: hung iron/bronze plate)

export function kengStrike(r, strength = 1, durSec = 1.6) {
  const f0 = 247;
  const ratios = [1, 1.48, 2.03, 2.61, 3.24, 4.13, 5.27, 6.4];
  const taus = [0.55, 0.45, 0.38, 0.3, 0.24, 0.17, 0.12, 0.08];
  const amps = [1, 0.8, 0.62, 0.48, 0.36, 0.26, 0.17, 0.11];
  const modes = ratios.map((q, i) => ({
    f: f0 * q * (1 + randIn(r, -0.002, 0.002)),
    tau: taus[i] * (0.85 + 0.15 * strength),
    amp: amps[i] * (i > 2 ? Math.pow(strength, 0.8) : 1),
    detune: randIn(r, 0.5, 1.8),
    phase: randIn(r, 0, TAU),
  }));
  const x = modal(durSec, modes, { attack: 0.001 });
  mix(x, noiseBurst(0.04, r, { tau: 0.004, type: 'bandpass', freq: 2800, q: 0.8 }), 0, 1.2 * strength);
  mix(x, thump(0.15, 150, 95, { tau: 0.04 }), 0, 0.5 * strength);
  return scale(x, strength);
}

function kengPattern(seed, times, strengths, durSec, { wrap = false } = {}) {
  const r = rng(seed);
  const out = buf(durSec);
  times.forEach((t, i) => {
    const s = strengths[i % strengths.length];
    mix(out, kengStrike(r, s, wrap ? durSec : Math.max(0.3, durSec - t)), at(t), 1, wrap);
  });
  return out;
}

export const gong = () => kengStrike(rng(11), 1, 1.4);
export const gongRollcall = () => kengPattern(12, [0, 1.0, 2.0], [1], 3.4);
export const gongMeal = () => kengPattern(13, [0, 0.3, 0.95, 1.25], [1, 0.72], 2.4);
export const gongTest = () => kengPattern(14, [0, 1.0], [1], 2.0);
export function gongAlarm() {
  const L = 1.6;
  const r = rng(15);
  const times = [];
  for (let i = 0; i < 8; i++) times.push(i * 0.2 + randIn(r, -0.008, 0.008) + 0.01);
  return loopProcess(kengPattern(16, times, [1, 0.78, 0.9, 0.74], L, { wrap: true }), (x) => x);
}

// ---------------------------------------------------------------- wall knocks (4 timbres + Ông Cả through stone)

const KNOCK = {
  wood: {
    modes: [[330, 0.045, 1], [780, 0.028, 0.6], [1420, 0.016, 0.4], [2350, 0.009, 0.25]],
    click: { freq: 2600, amp: 0.5 },
    thud: 0.25,
    drag: { freq: 1100, q: 1.2, grainRate: 55, amp: 0.75 },
  },
  stone: {
    modes: [[175, 0.03, 1], [390, 0.018, 0.5], [760, 0.01, 0.3]],
    click: { freq: 1100, amp: 0.7, type: 'lowpass' },
    thud: 0.7,
    drag: { freq: 620, q: 0.9, grainRate: 95, amp: 1.1 },
  },
  iron: {
    modes: [[560, 0.09, 1], [1543, 0.06, 0.6], [3026, 0.035, 0.35], [5002, 0.02, 0.2]],
    click: { freq: 4000, amp: 0.35 },
    thud: 0.15,
    longTau: 4.5,
    drag: { freq: 2400, q: 2.2, grainRate: 120, amp: 0.22 },
  },
  bowl: {
    modes: [[1180, 0.07, 1], [2726, 0.05, 0.5], [4932, 0.03, 0.3], [7670, 0.02, 0.15]],
    click: { freq: 3200, amp: 0.45 },
    thud: 0.05,
    longTau: 4.0,
    drag: { freq: 1800, q: 3, grainRate: 40, amp: 0.18 },
  },
};

function knock(material, long, seed) {
  const r = rng(seed);
  const m = KNOCK[material];
  const dur = long ? 0.48 : 0.16;
  const fMul = long ? 0.93 : 1;
  const tauMul = long ? (m.longTau ?? 1.35) : 1;
  const x = modal(dur, m.modes.map(([f, tau, amp]) => ({ f: f * fMul, tau: tau * tauMul, amp, phase: randIn(r, 0, TAU) })));
  mix(x, noiseBurst(0.03, r, { tau: 0.0025, type: m.click.type ?? 'bandpass', freq: m.click.freq, q: 0.9 }), 0, m.click.amp * 2);
  mix(x, thump(0.1, 150 * fMul, 85, { tau: long ? 0.045 : 0.025 }), 0, m.thud * (long ? 1.3 : 1));
  if (long) {
    // Held knock: the knuckle/stick stays on the surface and drags => audibly "long" (>= 350 ms).
    mix(x, scrape(r, { dur: 0.4, ...m.drag }), at(0.035), 1);
  } else {
    // Short knock: damp hard after ~110 ms so taps 250 ms apart never blur together.
    for (let i = at(0.09); i < x.length; i++) x[i] *= Math.exp(-(i - at(0.09)) / (0.012 * SR));
  }
  return x;
}

export const knockShort = (mat, seed) => () => knock(mat, false, seed);
export const knockLong = (mat, seed) => () => knock(mat, true, seed);

/** Ông Cả knocking from the cellar: stone heard through one stone wall (muffled, small room). */
export function knockCellar(long) {
  return () => {
    const x = pad(knock('stone', long, long ? 41 : 40), 0.08);
    const y = filter(filter(x, 'lowpass', 650, 0.8), 'lowpass', 900, 0.6);
    return reverb(y, { wet: 0.28, room: 0.7, damp: 0.5, size: 0.6 });
  };
}

// ---------------------------------------------------------------- filing the bars (dũa)

function fileStroke(r, durSec, strength) {
  const n = secToN(durSec);
  const rasp = filter(whiteNoise(n, r), 'bandpass', 3200, 0.9);
  const ring = filter(whiteNoise(n, r), 'bandpass', 1650, 18);
  const ring2 = filter(whiteNoise(n, r), 'bandpass', 4150, 22);
  const out = new Float64Array(n);
  let teeth = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const speed = Math.sin((Math.PI * t) / durSec);
    teeth += (140 + 220 * speed) / SR;
    const saw = teeth - Math.floor(teeth);
    const am = Math.pow(0.35 + 0.65 * saw, 2);
    const env = Math.pow(Math.max(0, speed), 0.7) * strength;
    out[i] = (rasp[i] * am * 1.0 + ring[i] * 2.2 + ring2[i] * 1.6) * env;
  }
  return out;
}

function fileCycle(r, out, t0, strength, wrap) {
  mix(out, fileStroke(r, 0.29, strength), at(t0), 1, wrap); // push = cutting stroke
  mix(out, fileStroke(r, 0.16, strength * 0.42), at(t0 + 0.31), 1, wrap); // pull back
}

export function file() {
  const r = rng(21);
  const out = buf(0.5);
  fileCycle(r, out, 0.0, 1, false);
  return out;
}

export function fileLoop() {
  const r = rng(22);
  const L = 2.0;
  const out = buf(L);
  for (let i = 0; i < 4; i++) fileCycle(r, out, i * 0.5 + randIn(r, -0.008, 0.008), randIn(r, 0.88, 1), true);
  return out;
}

// ---------------------------------------------------------------- firecrackers (pháo)

export function pop(r, size = 1, bright = 1) {
  const x = new Float64Array(secToN(0.14));
  mix(x, noiseBurst(0.02, r, { tau: 0.0012, type: 'highpass', freq: 1500 }), 0, 1.0);
  mix(x, noiseBurst(0.1, r, { tau: 0.011 * size, type: 'bandpass', freq: 1300 * bright, q: 0.7 }), 0, 1.6);
  mix(x, thump(0.09, 200 * bright, 70, { tau: 0.018 * size, drop: 0.01 }), 0, 0.45 * size);
  const debris = 1 + Math.floor(r() * 3);
  for (let i = 0; i < debris; i++) {
    mix(x, noiseBurst(0.01, r, { tau: 0.0008, type: 'highpass', freq: 3000 }), at(randIn(r, 0.015, 0.09)), randIn(r, 0.05, 0.14));
  }
  return x;
}

export function firecracker() {
  const r = rng(31);
  const x = pad(pop(r, 1.1, 1), 0.3);
  return trimTail(reverb(x, { wet: 0.22, room: 0.72, damp: 0.4, size: 1.3 }), -50, 0.25);
}

/** One 4 s string of firecrackers (tràng pháo lẻ): matches the 4 s mask window in night30. */
export function firecrackerString() {
  const r = rng(32);
  const L = 4.0;
  const out = buf(L);
  // fuse sizzle before the first pop
  const fuse = filter(whiteNoise(at(0.16), r), 'highpass', 4000);
  for (let i = 0; i < fuse.length; i++) fuse[i] *= 0.12 * Math.sin((Math.PI * i) / fuse.length);
  mix(out, fuse, 0);
  let t = 0.15;
  while (t < 3.7) {
    const p = (t - 0.15) / 3.55; // 0..1 through the string
    const rate = 15 + 15 * Math.sin(Math.PI * Math.min(1, p * 1.2)); // dense in the middle
    const a = randIn(r, 0.35, 1) * (p > 0.92 ? 0.6 : 1);
    mix(out, pop(r, randIn(r, 0.7, 1.3), randIn(r, 0.75, 1.3)), at(t), a);
    if (r() < 0.12) mix(out, pop(r, 0.8, 1.2), at(t + 0.012), a * 0.6); // doubled crack
    t += -Math.log(1 - r()) / rate + 0.012;
  }
  return reverb(out, { wet: 0.25, room: 0.74, damp: 0.4, size: 1.3 });
}

/** Pháo nổ liền (0:00–0:10): dense multi-layer loop that obviously buries voices. */
export function firecrackerContinuous() {
  const r = rng(33);
  const L = 6.0;
  const near = buf(L);
  const mid = buf(L);
  const far = buf(L);
  for (const t of poissonTimes(L, 17, r)) mix(near, pop(r, randIn(r, 0.8, 1.4), randIn(r, 0.8, 1.3)), at(t), randIn(r, 0.5, 1), true);
  for (const t of poissonTimes(L, 32, r)) mix(mid, pop(r, randIn(r, 0.8, 1.2), randIn(r, 0.6, 1)), at(t), randIn(r, 0.25, 0.55), true);
  for (const t of poissonTimes(L, 85, r)) mix(far, pop(r, 1, randIn(r, 0.5, 0.8)), at(t), randIn(r, 0.1, 0.3), true);
  const rumble = brownNoise(secToN(L), r);
  const out = buf(L);
  mix(out, near, 0, 1);
  mix(out, loopProcess(mid, (x) => filter(x, 'lowpass', 3200)), 0, 1.35);
  mix(out, loopProcess(far, (x) => filter(x, 'bandpass', 900, 0.5)), 0, 2.2);
  mix(out, loopProcess(rumble, (x) => filter(x, 'lowpass', 220)), 0, 0.25);
  const wetMix = loopProcess(out, (x) => reverb(x, { wet: 0.35, room: 0.8, damp: 0.35, size: 1.5 }));
  return softClip(scale(wetMix, 1 / 1.1), 1.6);
}

/** Pháo thưa (0:10–0:15): sparse, distant cracks echoing off the sea wall. */
export function firecrackerSparse() {
  const r = rng(34);
  const L = 5.0;
  const out = buf(L);
  for (const t of poissonTimes(L, 2.2, r)) mix(out, pop(r, randIn(r, 0.9, 1.3), randIn(r, 0.7, 1.1)), at(t), randIn(r, 0.35, 1), true);
  const far = buf(L);
  for (const t of poissonTimes(L, 6, r)) mix(far, pop(r, 1, 0.6), at(t), randIn(r, 0.08, 0.2), true);
  mix(out, loopProcess(far, (x) => filter(x, 'lowpass', 1200)), 0, 1);
  return loopProcess(out, (x) => reverb(x, { wet: 0.42, room: 0.84, damp: 0.45, size: 1.6 }));
}

/** Diêm xòe: the 2 s warning before each string. */
export function match() {
  const r = rng(35);
  const out = buf(0.6);
  // scratch: rough head dragged on the strip
  mix(out, scrape(r, { dur: 0.075, freq: 2800, q: 1.1, grainRate: 400, amp: 0.9, rise: 0.005, fall: 0.01 }), 0);
  // ignition pop
  mix(out, noiseBurst(0.05, r, { tau: 0.005, type: 'highpass', freq: 1800 }), at(0.072), 0.9);
  mix(out, noiseBurst(0.12, r, { tau: 0.03, type: 'lowpass', freq: 350 }), at(0.075), 0.8); // "phựt"
  // flare hiss, dulling as it settles
  const n = at(0.5);
  const hiss = whiteNoise(n, r);
  const f = new Biquad('lowpass', 6000, 0.6);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    f.set(1800 + 4200 * Math.exp(-t / 0.08));
    hiss[i] = f.step(hiss[i]) * 0.55 * Math.min(1, t / 0.01) * Math.exp(-t / 0.16);
  }
  mix(out, hiss, at(0.08));
  return out;
}

// ---------------------------------------------------------------- forge (giờ búa) & canteen (giờ cơm)

export function anvil(r, strength = 1, damp = 1) {
  const x = modal(0.6, [
    { f: 1150 * randIn(r, 0.99, 1.01), tau: 0.22 * damp, amp: 1, phase: r() * TAU },
    { f: 2780, tau: 0.14 * damp, amp: 0.65, phase: r() * TAU },
    { f: 4150, tau: 0.09 * damp, amp: 0.45 * strength, phase: r() * TAU },
    { f: 5600, tau: 0.05 * damp, amp: 0.25 * strength, phase: r() * TAU },
  ]);
  mix(x, thump(0.12, 200, 120, { tau: 0.03 }), 0, 0.7 * strength);
  mix(x, noiseBurst(0.02, r, { tau: 0.0015, type: 'highpass', freq: 3000 }), 0, 0.6 * strength);
  mix(x, noiseBurst(0.08, r, { tau: 0.012, type: 'lowpass', freq: 900 }), 0, 0.5 * strength); // hot iron squash
  return scale(x, strength);
}

export function hammer() {
  const r = rng(51);
  return reverb(anvil(r, 1, 1), { wet: 0.12, room: 0.6, damp: 0.4, size: 0.8 });
}

export function forgeLoop() {
  const r = rng(52);
  const L = 4.8;
  const out = buf(L);
  const heavy = [0, 0.6, 1.2, 1.8, 2.4, 3.0];
  for (const t of heavy) {
    mix(out, anvil(r, randIn(r, 0.85, 1), 1), at(t + randIn(r, -0.01, 0.01)), 1, true);
    mix(out, anvil(r, 0.3, 0.5), at(t + 0.17), 0.35, true); // rebound tap on the anvil face
  }
  mix(out, anvil(r, 0.3, 0.5), at(3.75), 0.3, true); // smith turns the piece: two light taps
  mix(out, anvil(r, 0.3, 0.5), at(3.95), 0.3, true);
  // fire bed + crackle + bellows breath (all circular so the loop is seamless)
  const bed = loopProcess(brownNoise(secToN(L), r), (x) => filter(x, 'lowpass', 300));
  mix(out, bed, 0, 0.35);
  for (const t of poissonTimes(L, 5, r)) mix(out, noiseBurst(0.01, r, { tau: 0.001, type: 'highpass', freq: 2500 }), at(t), randIn(r, 0.03, 0.08), true);
  const bel = filter(whiteNoise(secToN(L), r), 'lowpass', 600);
  for (let i = 0; i < bel.length; i++) {
    const t = i / SR;
    const w = t > 3.4 && t < 4.7 ? Math.sin((Math.PI * (t - 3.4)) / 1.3) : 0;
    bel[i] *= 0.45 * w * w;
  }
  mix(out, bel, 0);
  return loopProcess(out, (x) => reverb(x, { wet: 0.15, room: 0.65, damp: 0.4, size: 0.9 }));
}

export function bowlClink(r, f0, damp = 1) {
  const x = modal(0.4, [
    { f: f0, tau: 0.12 * damp, amp: 1, phase: r() * TAU },
    { f: f0 * 2.31, tau: 0.08 * damp, amp: 0.5, phase: r() * TAU },
    { f: f0 * 4.18, tau: 0.04 * damp, amp: 0.3, phase: r() * TAU },
  ]);
  mix(x, noiseBurst(0.01, r, { tau: 0.0012, type: 'bandpass', freq: 3500, q: 1 }), 0, 0.6);
  return x;
}

export function dishes() {
  const r = rng(61);
  const out = buf(0.32);
  mix(out, bowlClink(r, 1320), 0, 1);
  mix(out, bowlClink(r, 1690, 0.7), at(0.045), 0.55);
  mix(out, noiseBurst(0.02, r, { tau: 0.002, type: 'bandpass', freq: 2900, q: 2 }), at(0.11), 0.35); // chopsticks
  return out;
}

export function canteenLoop() {
  const r = rng(62);
  const L = 6.0;
  const out = buf(L);
  for (const t of poissonTimes(L, 3, r)) mix(out, bowlClink(r, randIn(r, 1000, 1900), randIn(r, 0.5, 1)), at(t), randIn(r, 0.25, 0.8), true);
  for (const t of poissonTimes(L, 4.5, r)) mix(out, noiseBurst(0.02, r, { tau: 0.0018, type: 'bandpass', freq: randIn(r, 2400, 3400), q: 2 }), at(t), randIn(r, 0.15, 0.35), true);
  for (const t of poissonTimes(L, 0.6, r)) {
    mix(out, thump(0.1, 150, 90, { tau: 0.02 }), at(t), 0.4, true);
    mix(out, bowlClink(r, randIn(r, 900, 1200), 0.4), at(t), 0.45, true);
  }
  // crowd murmur bed: band noise with syllable-rate wobble (no words, just room)
  const n = secToN(L);
  const m1 = loopProcess(whiteNoise(n, r), (x) => filter(x, 'bandpass', 450, 0.6));
  const m2 = loopProcess(whiteNoise(n, r), (x) => filter(x, 'bandpass', 1100, 0.9));
  let g = 0;
  let target = 0.5;
  for (let i = 0; i < n; i++) {
    if (i % Math.round(SR / 5) === 0) target = randIn(r, 0.2, 1);
    g += (target - g) * 0.004;
    out[i] += (m1[i] * 0.22 + m2[i] * 0.1) * g;
  }
  return loopProcess(out, (x) => reverb(x, { wet: 0.25, room: 0.72, damp: 0.45, size: 1.1 }));
}

// ---------------------------------------------------------------- UI & guard cues

/** "Cạch": two bamboo sticks — dry, short, cuts through any bed. */
export function ping() {
  const r = rng(71);
  const out = buf(0.11);
  const click = (gain, mul) => {
    const x = modal(0.06, [
      { f: 1650 * mul, tau: 0.012, amp: 1 },
      { f: 2900 * mul, tau: 0.008, amp: 0.7 },
      { f: 4300 * mul, tau: 0.005, amp: 0.4 },
    ]);
    mix(x, noiseBurst(0.01, r, { tau: 0.0015, type: 'bandpass', freq: 5000, q: 0.8 }), 0, 1.2);
    return scale(x, gain);
  };
  mix(out, click(1, 1), 0);
  mix(out, click(0.45, 0.92), at(0.022)); // the second stick answers: "cạ-ch"
  return out;
}

/** "!" — guard has spotted / alarm raised: hard tick + rising two-step stab. */
export function alert() {
  const r = rng(72);
  const sq = [[1, 1], [3, 1 / 3], [5, 1 / 5], [7, 1 / 7], [9, 1 / 9]];
  const out = buf(0.32);
  mix(out, tone(0.08, () => 494, (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.03), sq), 0, 0.55);
  mix(out, tone(0.22, (t) => 659 * Math.pow(2, (2 / 12) * Math.min(1, t / 0.05)), (t) => Math.min(1, t / 0.003) * Math.exp(-t / 0.07), sq), at(0.075), 0.7);
  mix(out, noiseBurst(0.02, r, { tau: 0.0015, type: 'highpass', freq: 2500 }), 0, 0.5);
  mix(out, noiseBurst(0.02, r, { tau: 0.0015, type: 'highpass', freq: 2500 }), at(0.075), 0.4);
  return out;
}

/** "?" — guard heard something: soft, rising, questioning (quieter than "!"). */
export function guardQuestion() {
  const tri = [[1, 1], [3, -1 / 9], [5, 1 / 25], [7, -1 / 49]];
  return tone(
    0.28,
    (t) => 415 * Math.pow(2, (7 / 12) * Math.pow(Math.min(1, t / 0.2), 1.6)),
    (t) => Math.min(1, t / 0.015) * (t < 0.16 ? 1 : Math.exp(-(t - 0.16) / 0.04)),
    tri,
  );
}

/** "Xột xoạt" — a suspect shifts and tilts an ear (eavesdrop omen). */
export function rustle() {
  const r = rng(73);
  const out = buf(0.5);
  for (const [t0, g] of [[0, 1], [0.13, 0.7], [0.3, 0.85]]) {
    const n = at(0.11);
    const x = filter(whiteNoise(n, r), 'bandpass', randIn(r, 2800, 4200), 0.8);
    for (let i = 0; i < n; i++) {
      const crinkle = r() < 0.03 ? randIn(r, 1.5, 3) : 1;
      x[i] *= crinkle * Math.sin((Math.PI * i) / n) * g;
    }
    mix(out, x, at(t0));
  }
  return filter(out, 'highpass', 900);
}

// ---------------------------------------------------------------- ambience

/** Sóng lạch: slow swells on the sea wall (night 30 roof / beach). */
export function waves() {
  const r = rng(81);
  const L = 10.0;
  const out = buf(L);
  const events = [[0.4, 3.6, 1], [3.9, 3.4, 0.75], [7.0, 3.8, 0.9]];
  for (const [t0, len, g] of events) {
    const n = secToN(len);
    const x = whiteNoise(n, r);
    const f = new Biquad('lowpass', 400, 0.6);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = t < len * 0.35 ? Math.sin((Math.PI / 2) * (t / (len * 0.35))) : Math.pow(1 - (t - len * 0.35) / (len * 0.65), 1.5);
      f.set(250 + 1400 * env * env);
      x[i] = f.step(x[i]) * env * g;
    }
    mix(out, x, at(t0), 1, true);
  }
  const wash = loopProcess(brownNoise(secToN(L), r), (x) => filter(x, 'lowpass', 380));
  mix(out, wash, 0, 0.6);
  return out;
}
