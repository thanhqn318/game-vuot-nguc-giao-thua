// M2 SFX recipes (T-055). M1 recipes stay in sfx.mjs and must not change (byte-identical goldens).
// Each recipe returns a raw Float64Array; fades, DC removal, normalisation and checks are applied by
// generate-audio.mjs from the manifest. Every recipe owns its seed => adding/removing one never shifts others.
import {
  SR, TAU, rng, randIn, secToN, buf, mix, scale, filter, Biquad, loopProcess, whiteNoise, brownNoise,
  modal, noiseBurst, thump, reverb, poissonTimes, peak,
} from './lib/dsp.mjs';
import { scrape, kengStrike } from './sfx.mjs';
import { sao } from './music.mjs';

const at = (sec) => Math.round(sec * SR);
const smooth = (u) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

// ---------------------------------------------------------------- building blocks

/** Scale a component to peak 1 so recipe gains read as relative levels. */
function norm(x, p = 1) {
  const m = peak(x);
  return m > 0 ? scale(x, p / m) : x;
}

/** Biquad whose cutoff follows freqAt(i) (sample index), updated every 32 samples. */
function sweep(x, type, freqAt, q = 0.707) {
  const f = new Biquad(type, freqAt(0), q);
  const out = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) {
    if ((i & 31) === 0) f.set(freqAt(i), q);
    out[i] = f.step(x[i]);
  }
  return out;
}

/** Smooth random control curve that is periodic over L seconds (for seamless loops). */
function loopLfo(r, L, points, lo = 0, hi = 1) {
  const v = Array.from({ length: points }, () => randIn(r, lo, hi));
  return (t) => {
    const p = ((((t / L) % 1) + 1) % 1) * points;
    const i = Math.floor(p);
    const a = v[i % points];
    const b = v[(i + 1) % points];
    return a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * (p - i)));
  };
}

/** Multiply a buffer by an amplitude function of time (seconds). */
function shape(x, ampAt) {
  for (let i = 0; i < x.length; i++) x[i] *= ampAt(i / SR);
  return x;
}

/**
 * Stick-slip creak (hinge, rope, bamboo, iron under strain): an impulse train whose rate follows
 * rate(t) excites resonant band-passes. Low rate (20–80 Hz) = "kẽo kẹt"; high rate (300+ Hz) = squeal.
 */
function creak(r, durSec, { rate, amp = () => 1, res, jitter = 0.2 }) {
  const n = secToN(durSec);
  const exc = new Float64Array(n);
  let ph = r();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (rate(t) * (1 + randIn(r, -jitter, jitter))) / SR;
    if (ph >= 1) {
      ph -= Math.floor(ph);
      exc[i] = amp(t) * randIn(r, 0.55, 1);
    }
  }
  const out = new Float64Array(n);
  for (const [f, q, g] of res) mix(out, norm(filter(exc, 'bandpass', f, q)), 0, g);
  const nf = Math.min(n, at(0.01));
  for (let i = 0; i < nf; i++) out[n - 1 - i] *= i / nf; // no hard stop
  return norm(out);
}

/** Air/water bubble: short sine whose pitch rises as it closes. */
function bubble(f0, tau = 0.012) {
  const dur = tau * 6;
  const n = secToN(dur);
  const x = new Float64Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (TAU * f0 * (1 + (0.9 * t) / dur)) / SR;
    x[i] = Math.sin(ph) * Math.exp(-t / tau) * Math.min(1, t / 0.0015);
  }
  return x;
}

/** Water drop ("tóc"). */
function drop(r, f0 = 1500) {
  const x = bubble(f0 * randIn(r, 0.9, 1.1), randIn(r, 0.006, 0.01));
  mix(x, noiseBurst(0.006, r, { tau: 0.0008, type: 'bandpass', freq: 3000, q: 1 }), 0, 0.2);
  return x;
}

/** Leather sole on stone: low knock + heel click + scuff. */
function step(r, { bright = 1, heavy = 1 } = {}) {
  const x = new Float64Array(secToN(0.2));
  mix(x, thump(0.14, 125 * heavy, 60, { tau: 0.022 * heavy, drop: 0.01 }), 0, 0.9);
  mix(x, norm(noiseBurst(0.05, r, { tau: 0.005, type: 'bandpass', freq: 1700 * bright, q: 1.2 })), 0, 0.55);
  mix(x, norm(noiseBurst(0.09, r, { tau: 0.02, type: 'bandpass', freq: 850 * bright, q: 0.8 })), at(0.025), 0.25);
  return x;
}

/** Ring of iron keys on the guard's belt (kept soft and below 4.5 kHz). */
function keys(r, count = 5, spread = 0.06) {
  const out = new Float64Array(secToN(spread + 0.15));
  for (let k = 0; k < count; k++) {
    const f = randIn(r, 2100, 3600);
    const x = modal(0.12, [
      { f, tau: randIn(r, 0.012, 0.03), amp: 1, phase: r() * TAU },
      { f: f * randIn(r, 1.25, 1.45), tau: 0.01, amp: 0.4, phase: r() * TAU },
    ], { attack: 0.0006 });
    mix(out, x, at(randIn(r, 0, spread)), randIn(r, 0.4, 1));
  }
  return norm(out);
}

/** Hollow wood hit (lids, beams, gate planks). */
function woodHit(r, f0, damp = 1) {
  const x = modal(0.3, [
    { f: f0, tau: 0.05 * damp, amp: 1, phase: r() * TAU },
    { f: f0 * 2.7, tau: 0.025 * damp, amp: 0.5, phase: r() * TAU },
    { f: f0 * 5.1, tau: 0.012 * damp, amp: 0.22, phase: r() * TAU },
  ]);
  mix(x, thump(0.1, 140, 80, { tau: 0.02 }), 0, 0.6);
  mix(x, noiseBurst(0.02, r, { tau: 0.002, type: 'lowpass', freq: 2500 }), 0, 0.5);
  return norm(x);
}

/** Iron piece hit (latches, bars, hooks). damp < 1 = held/damped. */
function ironHit(r, f0, damp = 1) {
  const x = modal(0.7, [
    { f: f0, tau: 0.22 * damp, amp: 1, phase: r() * TAU },
    { f: f0 * 2.76, tau: 0.14 * damp, amp: 0.6, phase: r() * TAU },
    { f: f0 * 5.4, tau: 0.07 * damp, amp: 0.3, phase: r() * TAU },
    { f: f0 * 8.9, tau: 0.035 * damp, amp: 0.15, phase: r() * TAU },
  ], { attack: 0.0008 });
  mix(x, thump(0.12, 170, 90, { tau: 0.025 }), 0, 0.5);
  mix(x, noiseBurst(0.02, r, { tau: 0.0015, type: 'bandpass', freq: 2600, q: 0.8 }), 0, 0.5);
  return norm(x);
}

/** Small clay/tile clink. */
function clayClink(r, f0 = 1050) {
  const x = modal(0.12, [
    { f: f0 * randIn(r, 0.95, 1.05), tau: 0.03, amp: 1, phase: r() * TAU },
    { f: f0 * 2.27, tau: 0.018, amp: 0.5, phase: r() * TAU },
    { f: f0 * 3.7, tau: 0.009, amp: 0.2, phase: r() * TAU },
  ]);
  mix(x, noiseBurst(0.01, r, { tau: 0.001, type: 'bandpass', freq: 2500 }), 0, 0.3);
  return norm(x);
}

/** Soft water splash (paddle catch, slap on the hull). */
function splash(r, dur = 0.3, bright = 1400, attack = 0.012, tau = 0.07) {
  const n = secToN(dur);
  const x = filter(whiteNoise(n, r), 'lowpass', bright, 0.7);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    x[i] *= Math.min(1, t / attack) * Math.exp(-Math.max(0, t - attack) / tau);
  }
  const out = norm(x);
  for (let k = 0; k < 5; k++) mix(out, bubble(randIn(r, 500, 1300), randIn(r, 0.005, 0.01)), at(randIn(r, 0.01, dur * 0.6)), randIn(r, 0.08, 0.2));
  return out;
}

/** Rope fibres under load. */
function ropeCreak(r, dur = 0.2, lo = 28, hi = 55) {
  return creak(r, dur, {
    rate: (t) => lo + (hi - lo) * Math.sin((Math.PI * t) / dur),
    amp: (t) => Math.sin((Math.PI * t) / dur),
    res: [[330, 4, 1], [780, 6, 0.55], [1500, 8, 0.2]],
  });
}

/** Cloth grab / body shift. */
function cloth(r, dur = 0.12, freq = 1500) {
  const n = secToN(dur);
  const x = filter(whiteNoise(n, r), 'bandpass', freq, 0.8);
  for (let i = 0; i < n; i++) x[i] *= Math.pow(Math.sin((Math.PI * i) / n), 0.8) * (r() < 0.02 ? 1.8 : 1);
  return norm(x);
}

// ---------------------------------------------------------------- đêm 28–29: lính rọi đèn buồng (D15)

/** Boots approaching along the stone corridor + key ring: plays ~2 s before each lamp sweep. */
export function guardSteps() {
  const r = rng(401);
  const out = buf(2.0);
  const times = [0.05, 0.55, 1.03, 1.5];
  times.forEach((t, k) => {
    const d = k / (times.length - 1); // 0 = far, 1 = at the cell door
    const g = 0.32 + 0.68 * d;
    mix(out, filter(step(r, { bright: 0.8 + 0.3 * d }), 'lowpass', 900 + 2600 * d), at(t + randIn(r, -0.01, 0.01)), g);
    mix(out, filter(keys(r, 4, 0.05), 'lowpass', 2200 + 1800 * d), at(t + 0.02), 0.2 * g);
  });
  return reverb(out, { wet: 0.22, room: 0.75, damp: 0.5, size: 1.0 });
}

/** Đèn bão held up at the cell door for exactly 3 s: bail squeak, globe rattle, wick hiss, lowered. */
export function lampSweep() {
  const r = rng(402);
  const L = 3.0;
  const out = buf(L);
  // wick flame bed (steady, soft)
  const flick = loopLfo(r, L, 40, 0.6, 1);
  const hiss = norm(filter(filter(whiteNoise(secToN(L), r), 'bandpass', 1300, 0.5), 'lowpass', 3500));
  shape(hiss, (t) => flick(t) * smooth(t / 0.25) * smooth((L - t) / 0.3));
  mix(out, hiss, 0, 0.16);
  // raise: bail squeak + glass globe rattle + keys
  const squeak = (lo, hi, dur) =>
    creak(r, dur, { rate: (t) => lo + (hi - lo) * (t / dur), amp: (t) => Math.sin((Math.PI * t) / dur), res: [[1350, 7, 1], [2600, 9, 0.35]] });
  mix(out, squeak(420, 620, 0.18), at(0.04), 0.45);
  for (const t of [0.09, 0.13, 0.21]) mix(out, clayClink(r, 1900), at(t), 0.22);
  mix(out, keys(r, 3, 0.04), at(0.02), 0.18);
  // the lantern sways while the guard looks in
  mix(out, squeak(260, 340, 0.22), at(1.05), 0.25);
  mix(out, squeak(300, 240, 0.2), at(1.9), 0.2);
  mix(out, clayClink(r, 2000), at(1.95), 0.1);
  // lowered: squeak + globe clink
  mix(out, squeak(600, 380, 0.16), at(2.62), 0.4);
  mix(out, clayClink(r, 1850), at(2.74), 0.25);
  mix(out, keys(r, 3, 0.04), at(2.7), 0.15);
  return reverb(out, { wet: 0.18, room: 0.7, damp: 0.5, size: 0.9 });
}

/** Night in the cells (đêm 28–29): room tone, sea through the wall, snoring, gecko, drips. */
export function nightCellLoop() {
  const r = rng(403);
  const L = 12.0;
  const n = secToN(L);
  const out = buf(L);
  mix(out, norm(loopProcess(brownNoise(n, r), (x) => filter(x, 'lowpass', 200))), 0, 0.1);
  const sea = norm(loopProcess(whiteNoise(n, r), (x) => filter(filter(x, 'lowpass', 360), 'lowpass', 420)));
  shape(sea, (t) => 0.45 + 0.55 * Math.pow(Math.sin((TAU * t) / L), 2));
  mix(out, sea, 0, 0.09);
  // a cellmate snoring: inhale rattle + exhale breath, three cycles, each a little different
  for (const [t0, rate, form, g] of [[0.6, 30, 420, 1], [4.7, 34, 460, 0.8], [8.6, 28, 400, 0.9]]) {
    const inh = 1.15;
    const nIn = secToN(inh);
    const exc = new Float64Array(nIn);
    let ph = 0;
    for (let i = 0; i < nIn; i++) {
      ph += (rate * (1 + 0.12 * Math.sin((TAU * 2.5 * i) / SR))) / SR;
      if (ph >= 1) {
        ph -= 1;
        exc[i] = randIn(r, 0.7, 1);
      }
    }
    const voiced = norm(filter(exc, 'bandpass', form, 2.5));
    mix(voiced, norm(filter(exc, 'bandpass', form * 2.6, 3)), 0, 0.4);
    mix(voiced, norm(filter(whiteNoise(nIn, r), 'bandpass', 700, 0.8)), 0, 0.25);
    shape(voiced, (t) => Math.pow(Math.sin((Math.PI * t) / inh), 1.5));
    mix(out, voiced, at(t0), 0.42 * g, true);
    const exh = 0.95;
    const breath = norm(filter(whiteNoise(secToN(exh), r), 'lowpass', 900));
    shape(breath, (t) => Math.pow(Math.sin((Math.PI * t) / exh), 2));
    mix(out, breath, at(t0 + inh + 0.15), 0.12 * g, true);
  }
  // thạch sùng tặc lưỡi: "chặc chặc chặc…" once per loop
  for (let k = 0; k < 6; k++) {
    const f = 2500 - 70 * k;
    const c = modal(0.05, [{ f, tau: 0.006, amp: 1 }, { f: f * 1.55, tau: 0.004, amp: 0.4 }], { attack: 0.0008 });
    mix(c, noiseBurst(0.006, r, { tau: 0.0008, type: 'bandpass', freq: 3000 }), 0, 0.3);
    mix(out, c, at(6.9 + k * 0.105 + randIn(r, -0.006, 0.006)), 0.22 * (1 - 0.08 * k), true);
  }
  // drips from the roof
  for (const t of poissonTimes(L, 0.35, r)) mix(out, drop(r, randIn(r, 1200, 1700)), at(t), randIn(r, 0.08, 0.16), true);
  return loopProcess(out, (x) => reverb(x, { wet: 0.2, room: 0.72, damp: 0.5, size: 0.9 }));
}

// ---------------------------------------------------------------- ngày: bếp, trạm xá, lục đồ, bánh tét

/** Bếp đỏ lửa (vùng che −1): wood fire roar, crackle, the big pot boiling, lid rattling. */
export function kitchenFireLoop() {
  const r = rng(411);
  const L = 6.0;
  const n = secToN(L);
  const out = buf(L);
  const flick = loopLfo(r, L, 60, 0.5, 1);
  const roar = norm(loopProcess(brownNoise(n, r), (x) => filter(filter(x, 'lowpass', 650), 'highpass', 70)));
  const mid = norm(loopProcess(whiteNoise(n, r), (x) => filter(x, 'bandpass', 900, 0.7)));
  for (let i = 0; i < n; i++) {
    const f = flick(i / SR);
    out[i] += roar[i] * f * 0.8 + mid[i] * f * f * 0.12;
  }
  for (const t of poissonTimes(L, 7, r)) {
    mix(out, norm(noiseBurst(0.012, r, { tau: 0.0012, type: 'bandpass', freq: randIn(r, 1400, 3200), q: 1.2 })), at(t), randIn(r, 0.08, 0.28), true);
  }
  for (const t of poissonTimes(L, 0.8, r)) {
    const snap = norm(noiseBurst(0.05, r, { tau: 0.005, type: 'bandpass', freq: randIn(r, 900, 1700), q: 0.9 }));
    mix(snap, thump(0.05, 220, 120, { tau: 0.01 }), 0, 0.3);
    mix(out, snap, at(t), randIn(r, 0.4, 0.65), true);
  }
  for (const t of poissonTimes(L, 18, r)) mix(out, bubble(randIn(r, 240, 650), randIn(r, 0.008, 0.02)), at(t), randIn(r, 0.06, 0.16), true);
  for (const base of [0.7, 2.75, 4.8]) {
    for (let k = 0; k < 4; k++) {
      const lid = modal(0.08, [{ f: 860, tau: 0.02, amp: 1, phase: r() * TAU }, { f: 2150, tau: 0.012, amp: 0.45, phase: r() * TAU }]);
      mix(out, lid, at(base + k * 0.045 + randIn(r, -0.005, 0.005)), 0.22 * (1 - 0.15 * k), true);
    }
  }
  return loopProcess(out, (x) => reverb(x, { wet: 0.16, room: 0.66, damp: 0.45, size: 0.8 }));
}

/** Trạm xá: the French wall clock, a sterilizer simmering, someone coughing behind the wall. */
export function infirmaryLoop() {
  const r = rng(412);
  const L = 6.0;
  const n = secToN(L);
  const out = buf(L);
  mix(out, norm(loopProcess(brownNoise(n, r), (x) => filter(x, 'lowpass', 260))), 0, 0.09);
  for (let k = 0; k < 12; k++) {
    const f = k % 2 ? 1650 : 2050;
    const tick = modal(0.1, [
      { f, tau: 0.009, amp: 1, phase: r() * TAU },
      { f: f * 1.62, tau: 0.006, amp: 0.35, phase: r() * TAU },
      { f: 430, tau: 0.035, amp: 0.45, phase: r() * TAU },
    ], { attack: 0.0006 });
    mix(out, tick, at(k * 0.5), k % 2 ? 0.32 : 0.4, true);
  }
  const simmer = buf(L);
  for (const t of poissonTimes(L, 7, r)) mix(simmer, bubble(randIn(r, 300, 620), randIn(r, 0.01, 0.02)), at(t), randIn(r, 0.3, 1), true);
  mix(out, norm(loopProcess(simmer, (x) => filter(x, 'lowpass', 1500))), 0, 0.1);
  // "khụ khụ" through the ward wall
  const cough = buf(0.7);
  for (const [t0, g, len] of [[0, 1, 0.16], [0.25, 0.7, 0.13]]) {
    const nn = secToN(len);
    const nz = whiteNoise(nn, r);
    const c = norm(filter(nz, 'bandpass', 520, 1.6));
    mix(c, norm(filter(nz, 'bandpass', 1400, 2.2)), 0, 0.55);
    shape(c, (t) => Math.min(1, t / 0.006) * Math.exp(-Math.max(0, t - 0.02) / 0.05));
    mix(cough, c, at(t0), g);
    mix(cough, thump(0.1, 140, 90, { tau: 0.03 }), at(t0), 0.25 * g);
  }
  mix(out, norm(filter(cough, 'lowpass', 1300)), at(3.6), 0.3, true);
  return loopProcess(out, (x) => reverb(x, { wet: 0.2, room: 0.7, damp: 0.5, size: 0.8 }));
}

/** Lấy lọ thuốc: two glass vials clink, then set down on the wooden shelf. */
export function medicine() {
  const r = rng(413);
  const out = buf(0.5);
  const vial = (f) =>
    modal(0.3, [
      { f, tau: 0.05, amp: 1, phase: r() * TAU },
      { f: f * 1.47, tau: 0.04, amp: 0.4, phase: r() * TAU },
      { f: f * 2.08, tau: 0.025, amp: 0.25, phase: r() * TAU },
    ], { attack: 0.0006 });
  mix(out, vial(2300), 0, 0.8);
  mix(out, vial(2650), at(0.085), 0.5);
  mix(out, woodHit(r, 520, 0.6), at(0.26), 0.35);
  return out;
}

/** Lính lục chum nước (chỗ giấu giả, K2): lid dragged off, hand sloshing in water, lid back on. */
export function rummageJar() {
  const r = rng(421);
  const out = buf(2.4);
  mix(out, norm(scrape(r, { dur: 0.32, freq: 520, q: 0.9, grainRate: 60, amp: 1, rise: 0.02, fall: 0.05 })), at(0.02), 0.5);
  mix(out, woodHit(r, 260), at(0.38), 0.7);
  mix(out, modal(0.6, [{ f: 190, tau: 0.25, amp: 1 }, { f: 410, tau: 0.15, amp: 0.5 }, { f: 760, tau: 0.08, amp: 0.25 }]), at(0.38), 0.18);
  for (const [t, g] of [[0.6, 0.9], [0.98, 0.75], [1.36, 0.85]]) {
    const len = randIn(r, 0.3, 0.4);
    const sl = norm(filter(whiteNoise(secToN(len), r), 'bandpass', randIn(r, 650, 950), 0.6));
    const am = loopLfo(r, len, 12, 0.3, 1);
    shape(sl, (tt) => am(tt) * Math.min(1, tt / 0.03) * Math.pow(1 - tt / len, 1.3));
    mix(out, sl, at(t), g * 0.7);
    for (let k = 0; k < 6; k++) mix(out, bubble(randIn(r, 400, 1000), randIn(r, 0.006, 0.012)), at(t + randIn(r, 0.02, len)), randIn(r, 0.08, 0.2));
  }
  mix(out, norm(scrape(r, { dur: 0.16, freq: 560, q: 0.9, grainRate: 60, amp: 1, rise: 0.02, fall: 0.04 })), at(1.82), 0.4);
  mix(out, woodHit(r, 270), at(1.98), 0.75);
  return reverb(out, { wet: 0.16, room: 0.7, damp: 0.45, size: 1.0 });
}

/** Lính lục bao trấu (chỗ giấu giả, K3): hands digging in rice husk, sack lifted and dropped. */
export function rummageSack() {
  const r = rng(422);
  const out = buf(2.4);
  const husk = (len, f) => {
    const n = secToN(len);
    const x = filter(filter(whiteNoise(n, r), 'bandpass', f, 0.7), 'lowpass', 4500);
    const am = loopLfo(r, len, Math.round(len * 40), 0.15, 1);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      x[i] *= am(t) * Math.pow(Math.sin((Math.PI * t) / len), 0.7) * (r() < 0.01 ? 2.2 : 1);
    }
    return norm(x);
  };
  mix(out, husk(0.45, 2300), at(0.05), 0.8);
  mix(out, husk(0.5, 2000), at(0.62), 0.9);
  mix(out, husk(0.35, 2500), at(1.2), 0.6);
  mix(out, cloth(r, 0.25, 1200), at(1.55), 0.45);
  mix(out, thump(0.2, 110, 58, { tau: 0.05 }), at(1.85), 0.9);
  const spill = norm(filter(whiteNoise(secToN(0.4), r), 'bandpass', 2200, 0.6));
  shape(spill, (t) => Math.exp(-t / 0.12));
  mix(out, spill, at(1.86), 0.45);
  return reverb(out, { wet: 0.15, room: 0.7, damp: 0.5, size: 0.9 });
}

/** Lính lục xà nhà (chỗ giấu giả, K2 xưởng): stool dragged, climbs, knocks the beam, dust falls. */
export function rummageBeam() {
  const r = rng(423);
  const out = buf(2.4);
  mix(out, norm(scrape(r, { dur: 0.28, freq: 360, q: 0.8, grainRate: 40, amp: 1, rise: 0.02, fall: 0.05 })), at(0.0), 0.55);
  mix(out, creak(r, 0.3, { rate: (t) => 35 + 120 * t, amp: (t) => Math.sin((Math.PI * t) / 0.3), res: [[650, 8, 1], [1300, 10, 0.4]] }), at(0.36), 0.45);
  mix(out, woodHit(r, 300, 1.4), at(0.82), 0.8);
  mix(out, woodHit(r, 290, 1.4), at(1.06), 0.7);
  mix(out, creak(r, 0.36, { rate: (t) => 25 + 80 * Math.sin((Math.PI * t) / 0.36), amp: (t) => Math.sin((Math.PI * t) / 0.36), res: [[480, 9, 1], [1020, 10, 0.5]] }), at(1.25), 0.5);
  const dust = norm(filter(whiteNoise(secToN(0.8), r), 'highpass', 2200));
  shape(dust, (t) => 0.5 * Math.sin((Math.PI * t) / 0.8));
  mix(out, filter(dust, 'lowpass', 5000), at(1.3), 0.1);
  for (const t of poissonTimes(0.7, 14, r)) mix(out, noiseBurst(0.006, r, { tau: 0.0008, type: 'bandpass', freq: 3000 }), at(1.32 + t), randIn(r, 0.04, 0.1));
  mix(out, thump(0.15, 120, 60, { tau: 0.03 }), at(2.12), 0.6);
  return reverb(out, { wet: 0.18, room: 0.74, damp: 0.45, size: 1.1 });
}

/** Bóc bánh tét (2000 ms): tug and snap the bamboo ties, peel two banana leaves, the sticky "bẹp". */
export function unwrapBanh() {
  const r = rng(424);
  const out = buf(2.0);
  for (const t of [0.02, 0.17]) mix(out, norm(scrape(r, { dur: 0.1, freq: 1700, q: 1.2, grainRate: 120, amp: 1, rise: 0.01, fall: 0.03 })), at(t), 0.45);
  const snap = modal(0.08, [{ f: 1550, tau: 0.01, amp: 1 }, { f: 3150, tau: 0.006, amp: 0.4 }], { attack: 0.0006 });
  mix(snap, norm(noiseBurst(0.02, r, { tau: 0.002, type: 'highpass', freq: 1800 })), 0, 0.6);
  mix(out, norm(snap), at(0.38), 0.75);
  const peel = (len, f0, f1) => {
    const n = secToN(len);
    const x = sweep(whiteNoise(n, r), 'bandpass', (i) => f0 + ((f1 - f0) * i) / n, 0.9);
    for (let i = 0; i < n; i++) x[i] *= Math.pow(Math.sin((Math.PI * i) / n), 0.8) * (r() < 0.004 ? 2.5 : 1);
    return norm(filter(x, 'lowpass', 4500));
  };
  mix(out, peel(0.58, 1100, 2400), at(0.52), 0.8);
  mix(out, peel(0.6, 950, 2100), at(1.2), 0.7);
  mix(out, norm(noiseBurst(0.08, r, { tau: 0.025, type: 'lowpass', freq: 420 })), at(1.83), 0.4);
  return out;
}

/** Tí huýt sáo (Q): a short two-note call, kept between 1.2 and 2 kHz so it is clear but not piercing. */
export function whistle() {
  const r = rng(425);
  const out = buf(0.66);
  const note = (dur, fAt) => {
    const n = secToN(dur);
    const x = new Float64Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      ph += (TAU * fAt(t) * (1 + 0.007 * Math.sin(TAU * 6 * t))) / SR;
      x[i] = (Math.sin(ph) + 0.04 * Math.sin(2 * ph)) * Math.min(1, t / 0.025) * Math.min(1, (dur - t) / 0.05);
    }
    const air = filter(whiteNoise(n, r), 'bandpass', 1700, 1.5);
    for (let i = 0; i < n; i++) x[i] += air[i] * 0.25 * Math.min(1, i / (0.02 * SR)) * Math.min(1, (n - i) / (0.05 * SR));
    return x;
  };
  mix(out, note(0.16, (t) => 1380 + 380 * smooth(t / 0.08)), at(0.01), 0.75);
  mix(out, note(0.38, (t) => 1200 + 700 * Math.pow(smooth(t / 0.24), 0.8)), at(0.24), 1);
  return out;
}

// ---------------------------------------------------------------- đêm 30: K4, song, khóa, cổng, dây, thúng

/** Đèn pha tháp canh: arc/generator hum, arc hiss, ratchet of the turning mechanism. Positional loop. */
export function searchlightLoop() {
  const r = rng(431);
  const L = 4.0;
  const n = secToN(L);
  const out = buf(L);
  const f = Math.round(100 * L) / L;
  const hum = new Float64Array(n);
  for (let k = 1; k <= 8; k++) {
    const ph = r() * TAU;
    for (let i = 0; i < n; i++) hum[i] += Math.sin((TAU * f * k * i) / SR + ph) / k;
  }
  mix(out, norm(loopProcess(hum, (x) => filter(x, 'lowpass', 900, 0.7))), 0, 0.45);
  const fl = loopLfo(r, L, 160, 0.45, 1);
  const hiss = norm(loopProcess(whiteNoise(n, r), (x) => filter(filter(x, 'bandpass', 2600, 0.6), 'lowpass', 4500)));
  shape(hiss, fl);
  mix(out, hiss, 0, 0.1);
  for (let k = 0; k < 16; k++) {
    const c = modal(0.04, [{ f: 1650, tau: 0.007, amp: 1, phase: r() * TAU }, { f: 2950, tau: 0.004, amp: 0.35, phase: r() * TAU }], { attack: 0.0006 });
    mix(out, c, at(k * 0.25 + randIn(r, -0.004, 0.004)), k % 4 === 0 ? 0.32 : 0.18, true);
  }
  mix(out, creak(r, 0.3, { rate: (t) => 300 + 80 * (t / 0.3), amp: (t) => Math.sin((Math.PI * t) / 0.3), res: [[1250, 7, 1]] }), at(2.2), 0.1, true);
  return out;
}

/** Gió trên mái: sea wind over the tiles, a thin "vi vu" through gaps, a loose tile now and then. */
export function windRoofLoop() {
  const r = rng(432);
  const L = 10.0;
  const n = secToN(L);
  const out = buf(L);
  const gust = loopLfo(r, L, 7, 0.25, 1);
  const pitch = loopLfo(r, L, 5, 0, 1);
  const g = (i) => gust((i % n) / SR);
  const body = norm(loopProcess(whiteNoise(n, r), (x) => sweep(x, 'bandpass', (i) => 280 + 520 * g(i), 0.7)));
  const whistleF = (i) => 680 + 260 * pitch((i % n) / SR);
  const thin = norm(loopProcess(whiteNoise(n, r), (x) => sweep(sweep(x, 'bandpass', whistleF, 25), 'bandpass', whistleF, 25)));
  const low = norm(loopProcess(brownNoise(n, r), (x) => filter(x, 'lowpass', 140)));
  for (let i = 0; i < n; i++) {
    const v = g(i);
    out[i] += body[i] * Math.pow(v, 1.5) + thin[i] * v * v * 0.16 + low[i] * v * 0.25;
  }
  let best = 0;
  for (let i = 0; i < n; i += 441) if (g(i) > g(best)) best = i;
  for (const dt of [0, 0.07, 0.18]) mix(out, clayClink(r, 980), best + at(dt), 0.18, true);
  mix(out, clayClink(r, 1100), (best + Math.round(n / 2)) % n, 0.1, true);
  return out;
}

/** Út mở khóa (khóa thường 4000 / khóa sắt 8000 ms): pick scratching, pin ticks, a set pin "tách". */
export function lockpickLoop() {
  const r = rng(433);
  const L = 2.0;
  const out = buf(L);
  for (const t of poissonTimes(L, 3, r)) mix(out, norm(scrape(r, { dur: randIn(r, 0.08, 0.15), freq: 2900, q: 2, grainRate: 200, amp: 1, rise: 0.01, fall: 0.02 })), at(t), randIn(r, 0.15, 0.3), true);
  for (const t of poissonTimes(L, 7, r)) {
    const c = modal(0.03, [{ f: randIn(r, 2600, 3800), tau: 0.004, amp: 1, phase: r() * TAU }], { attack: 0.0005 });
    mix(out, c, at(t), randIn(r, 0.15, 0.45), true);
  }
  for (const t of [0.7, 1.62]) {
    const set = modal(0.2, [
      { f: 950, tau: 0.04, amp: 1, phase: r() * TAU },
      { f: 2230, tau: 0.025, amp: 0.6, phase: r() * TAU },
      { f: 3700, tau: 0.012, amp: 0.25, phase: r() * TAU },
    ], { attack: 0.0005 });
    mix(out, set, at(t), 0.7, true);
  }
  return loopProcess(out, (x) => filter(x, 'lowpass', 6000));
}

/** Ổ khóa bật: bolt slides, latch "cạch", small rattle. End of every unlock (and chìa xưởng 1000 ms). */
export function unlock() {
  const r = rng(434);
  const out = buf(0.45);
  mix(out, norm(scrape(r, { dur: 0.06, freq: 2100, q: 2, grainRate: 300, amp: 1, rise: 0.008, fall: 0.015 })), 0, 0.35);
  mix(out, ironHit(r, 720, 0.25), at(0.06), 1);
  for (const t of [0.17, 0.215]) mix(out, ironHit(r, 1250, 0.08), at(t), 0.18);
  return out;
}

/** Hai Lò nhấc song (3000 ms, hold): iron grinding out of the mortar, groaning, crumbs. Loop. */
export function liftBarLoop() {
  const r = rng(435);
  const L = 1.5;
  const n = secToN(L);
  const out = buf(L);
  const heave = (t) => 0.45 + 0.55 * Math.pow(Math.sin((TAU * t) / L), 2);
  const grit = loopLfo(r, L, 90, 0.2, 1);
  const grind = norm(loopProcess(whiteNoise(n, r), (x) => filter(x, 'bandpass', 450, 0.8)));
  shape(grind, (t) => heave(t) * grit(t));
  mix(out, grind, 0, 0.7);
  for (const t0 of [0.12, 0.87]) {
    const g = creak(r, 0.5, { rate: (t) => 90 + 70 * Math.sin((Math.PI * t) / 0.5), amp: (t) => Math.sin((Math.PI * t) / 0.5), res: [[520, 10, 1], [1340, 12, 0.45]] });
    mix(out, g, at(t0), 0.32, true);
  }
  for (const t of poissonTimes(L, 6, r)) mix(out, noiseBurst(0.006, r, { tau: 0.0009, type: 'bandpass', freq: 2400 }), at(t), randIn(r, 0.08, 0.2), true);
  return loopProcess(out, (x) => filter(x, 'lowpass', 5000));
}

/** Thanh song bật ra rồi đặt xuống bậu đá. Plays when a bar is lifted (3000 ms done). */
export function liftBarDone() {
  const r = rng(436);
  const out = buf(0.85);
  mix(out, ironHit(r, 410, 1), 0, 1);
  mix(out, thump(0.15, 180, 90, { tau: 0.03 }), 0, 0.5);
  for (let k = 0; k < 6; k++) mix(out, noiseBurst(0.006, r, { tau: 0.0009, type: 'bandpass', freq: randIn(r, 1800, 3000) }), at(randIn(r, 0.02, 0.2)), randIn(r, 0.08, 0.2));
  mix(out, ironHit(r, 400, 0.3), at(0.46), 0.55);
  mix(out, thump(0.12, 140, 80, { tau: 0.025 }), at(0.46), 0.4);
  return reverb(out, { wet: 0.14, room: 0.7, damp: 0.45, size: 0.9 });
}

/** Út leo (1500 ms): hands on stone, feet scraping the wall, roof tiles clink at the top. */
export function climb() {
  const r = rng(437);
  const out = buf(1.5);
  for (const [t, g] of [[0.0, 0.5], [0.55, 0.45]]) {
    mix(out, norm(noiseBurst(0.03, r, { tau: 0.008, type: 'lowpass', freq: 1800 })), at(t), g);
    mix(out, thump(0.06, 160, 100, { tau: 0.012 }), at(t), g * 0.4);
  }
  mix(out, norm(scrape(r, { dur: 0.3, freq: 900, q: 0.8, grainRate: 80, amp: 1, rise: 0.03, fall: 0.06 })), at(0.15), 0.42);
  mix(out, norm(scrape(r, { dur: 0.25, freq: 820, q: 0.8, grainRate: 80, amp: 1, rise: 0.03, fall: 0.06 })), at(0.72), 0.36);
  mix(out, clayClink(r, 1050), at(1.13), 0.42);
  mix(out, clayClink(r, 1180), at(1.24), 0.3);
  mix(out, thump(0.1, 120, 70, { tau: 0.025 }), at(1.3), 0.35);
  return out;
}

/** Vật ngã (nhẹ, không bạo lực): grab, feet scuffle, a body sits down hard on the sand. */
export function takedown() {
  const r = rng(438);
  const out = buf(0.9);
  mix(out, cloth(r, 0.1, 1600), 0, 0.5);
  mix(out, norm(scrape(r, { dur: 0.12, freq: 700, q: 0.8, grainRate: 70, amp: 1, rise: 0.01, fall: 0.03 })), at(0.06), 0.35);
  mix(out, norm(scrape(r, { dur: 0.1, freq: 640, q: 0.8, grainRate: 70, amp: 1, rise: 0.01, fall: 0.03 })), at(0.15), 0.3);
  mix(out, thump(0.35, 95, 48, { tau: 0.09, drop: 0.03 }), at(0.26), 1);
  mix(out, norm(noiseBurst(0.12, r, { tau: 0.04, type: 'lowpass', freq: 500 })), at(0.26), 0.5);
  const sand = norm(filter(whiteNoise(secToN(0.25), r), 'bandpass', 2000, 0.7));
  shape(sand, (t) => Math.exp(-t / 0.06));
  mix(out, sand, at(0.27), 0.14);
  mix(out, woodHit(r, 700, 0.4), at(0.56), 0.12); // the guard's hat taps the ground
  return out;
}

/** Cổng phụ mở (Bảy Thận ngoảnh mặt): bolt drawn, long hinge creak, gate foot scraping sand. */
export function gateOpen() {
  const r = rng(439);
  const out = buf(1.8);
  mix(out, norm(scrape(r, { dur: 0.15, freq: 1800, q: 1.8, grainRate: 150, amp: 1, rise: 0.01, fall: 0.03 })), 0, 0.5);
  mix(out, ironHit(r, 620, 0.3), at(0.15), 0.8);
  mix(out, creak(r, 1.2, { rate: (t) => 22 + 40 * Math.sin((Math.PI * t) / 1.2), amp: (t) => Math.sin((Math.PI * t) / 1.2), res: [[430, 9, 1], [910, 11, 0.6], [1650, 12, 0.22]] }), at(0.3), 0.65);
  mix(out, norm(scrape(r, { dur: 1.0, freq: 900, q: 0.6, grainRate: 50, amp: 1, rise: 0.15, fall: 0.2 })), at(0.38), 0.2);
  return reverb(out, { wet: 0.18, room: 0.75, damp: 0.5, size: 1.2 });
}

/** Cổng phụ đóng (hết 8000 ms): short creak, plank slam, bolt shot home. */
export function gateClose() {
  const r = rng(440);
  const out = buf(1.1);
  mix(out, creak(r, 0.35, { rate: (t) => 50 - 25 * (t / 0.35), amp: (t) => Math.sin((Math.PI * t) / 0.35), res: [[430, 9, 1], [910, 11, 0.6]] }), 0, 0.5);
  mix(out, woodHit(r, 170, 1.4), at(0.38), 1);
  mix(out, thump(0.25, 110, 55, { tau: 0.07 }), at(0.38), 0.7);
  mix(out, norm(scrape(r, { dur: 0.08, freq: 1900, q: 1.8, grainRate: 150, amp: 1, rise: 0.01, fall: 0.02 })), at(0.6), 0.35);
  mix(out, ironHit(r, 640, 0.25), at(0.68), 0.55);
  return reverb(out, { wet: 0.2, room: 0.78, damp: 0.5, size: 1.2 });
}

/** Móc dây (2000 ms): rope swung, hook strikes the sea-wall edge, scrapes, catches, rope pulled taut. */
export function grapple() {
  const r = rng(441);
  const out = buf(2.0);
  const nW = secToN(0.36);
  const whoosh = sweep(whiteNoise(nW, r), 'bandpass', (i) => 300 + (1200 * i) / nW, 1.2);
  shape(whoosh, (t) => Math.pow(Math.min(1, t / 0.3), 2) * Math.min(1, (0.36 - t) / 0.03));
  mix(out, norm(whoosh), 0, 0.4);
  const hook = modal(0.5, [
    { f: 1250, tau: 0.06, amp: 1, phase: r() * TAU },
    { f: 2950, tau: 0.04, amp: 0.45, phase: r() * TAU },
    { f: 4300, tau: 0.02, amp: 0.15, phase: r() * TAU },
  ], { attack: 0.0006 });
  mix(hook, thump(0.12, 150, 80, { tau: 0.025 }), 0, 0.7);
  mix(out, norm(hook), at(0.36), 1);
  mix(out, norm(scrape(r, { dur: 0.38, freq: 1500, q: 1.5, grainRate: 110, amp: 1, rise: 0.02, fall: 0.05 })), at(0.44), 0.3);
  mix(out, ironHit(r, 900, 0.2), at(0.83), 0.6);
  for (const [t, g] of [[1.0, 0.6], [1.3, 0.5], [1.58, 0.35]]) mix(out, ropeCreak(r, 0.2), at(t), g);
  return reverb(out, { wet: 0.16, room: 0.75, damp: 0.5, size: 1.2 });
}

/** Xuống dây (3000 ms): hand-over-hand rope creak, feet against the wall, landing on sand. */
export function ropeDescend() {
  const r = rng(442);
  const out = buf(3.0);
  for (let k = 0; k < 5; k++) {
    const t = 0.05 + 0.5 * k;
    mix(out, ropeCreak(r, 0.2, 25, 50), at(t), randIn(r, 0.5, 0.65));
    mix(out, norm(scrape(r, { dur: 0.15, freq: 1300, q: 0.9, grainRate: 150, amp: 1, rise: 0.02, fall: 0.04 })), at(t + 0.03), 0.2);
  }
  for (let k = 0; k < 4; k++) {
    const t = 0.3 + 0.5 * k;
    mix(out, thump(0.08, 140, 90, { tau: 0.02 }), at(t), 0.3);
    mix(out, norm(noiseBurst(0.02, r, { tau: 0.004, type: 'bandpass', freq: 2000 })), at(t), 0.12);
  }
  mix(out, thump(0.3, 100, 50, { tau: 0.07 }), at(2.55), 1);
  const sand = norm(filter(whiteNoise(secToN(0.3), r), 'lowpass', 2500));
  shape(sand, (t) => Math.exp(-t / 0.08));
  mix(out, sand, at(2.56), 0.45);
  mix(out, cloth(r, 0.12, 900), at(2.75), 0.2);
  return reverb(out, { wet: 0.12, room: 0.7, damp: 0.5, size: 1.1 });
}

/** Chín Lưới chèo thúng chai: one paddle, three strokes per loop, swirl, drips, basket creak. */
export function oarsLoop() {
  const r = rng(443);
  const L = 4.0;
  const n = secToN(L);
  const out = buf(L);
  for (let k = 0; k < 3; k++) {
    const t0 = (k * L) / 3 + randIn(r, -0.02, 0.02);
    mix(out, splash(r, 0.3, 1600, 0.012, 0.07), at(t0), 0.75, true);
    const len = 0.55;
    const sw = norm(filter(whiteNoise(secToN(len), r), 'bandpass', 650, 0.9));
    const am = loopLfo(r, len, 8, 0.4, 1);
    shape(sw, (t) => am(t) * Math.sin((Math.PI * t) / len));
    mix(out, sw, at(t0 + 0.05), 0.45, true);
    for (const t of poissonTimes(0.5, 30, r)) mix(out, bubble(randIn(r, 450, 1100), randIn(r, 0.006, 0.012)), at(t0 + 0.08 + t), randIn(r, 0.05, 0.14), true);
    let td = t0 + 0.75;
    for (let d = 0; d < 3; d++) {
      mix(out, drop(r, randIn(r, 1300, 1900)), at(td), 0.12, true);
      td += randIn(r, 0.08, 0.16);
    }
    mix(out, creak(r, 0.2, { rate: (t) => 30 + 20 * (t / 0.2), amp: (t) => Math.sin((Math.PI * t) / 0.2), res: [[560, 7, 1], [1250, 9, 0.4]] }), at(t0 + 0.3), 0.16, true);
  }
  const bed = norm(loopProcess(brownNoise(n, r), (x) => filter(x, 'lowpass', 500)));
  const lf = loopLfo(r, L, 6, 0.5, 1);
  shape(bed, lf);
  mix(out, bed, 0, 0.22);
  return loopProcess(out, (x) => filter(x, 'lowpass', 5000));
}

/** Lên thúng (2000 ms): foot on the bamboo rim, the basket rocks and slaps the water, settles. */
export function coracleBoard() {
  const r = rng(444);
  const out = buf(2.0);
  const bamboo = (g, t) => {
    const x = modal(0.25, [
      { f: 220, tau: 0.06, amp: 1, phase: r() * TAU },
      { f: 530, tau: 0.03, amp: 0.5, phase: r() * TAU },
      { f: 1180, tau: 0.015, amp: 0.25, phase: r() * TAU },
    ]);
    mix(x, thump(0.1, 130, 80, { tau: 0.02 }), 0, 0.6);
    mix(out, norm(x), at(t), g);
  };
  bamboo(0.8, 0.0);
  bamboo(0.5, 0.42);
  const bc = (t, g, d = 0.25) =>
    mix(out, creak(r, d, { rate: (u) => 40 + 40 * Math.sin((Math.PI * u) / d), amp: (u) => Math.sin((Math.PI * u) / d), res: [[700, 7, 1], [1500, 9, 0.4]] }), at(t), g);
  bc(0.05, 0.32);
  bc(0.7, 0.24);
  bc(1.2, 0.14, 0.2);
  for (const [t, g] of [[0.15, 1], [0.6, 0.7], [1.05, 0.5], [1.45, 0.3]]) mix(out, splash(r, 0.3, 1300, 0.008, 0.06), at(t), g * 0.7);
  return reverb(out, { wet: 0.12, room: 0.7, damp: 0.5, size: 1.0 });
}

/** Nước vỗ bãi lạch (close, on the sand and around the boat). Bed loop for the beach area. */
export function lappingLoop() {
  const r = rng(445);
  const L = 8.0;
  const n = secToN(L);
  const out = buf(L);
  for (const t of poissonTimes(L, 1.3, r)) {
    mix(out, splash(r, 0.35, randIn(r, 900, 1300), 0.025, 0.12), at(t), randIn(r, 0.5, 1), true);
    const foam = norm(filter(whiteNoise(secToN(0.7), r), 'bandpass', 2400, 0.7));
    shape(foam, (u) => Math.min(1, u / 0.05) * Math.exp(-u / 0.22));
    mix(out, foam, at(t + 0.04), randIn(r, 0.08, 0.16), true);
  }
  const bed = norm(loopProcess(brownNoise(n, r), (x) => filter(x, 'lowpass', 300)));
  shape(bed, loopLfo(r, L, 5, 0.5, 1));
  mix(out, bed, 0, 0.4);
  return out;
}

/** Cai Hứa đi tuần (đêm 30, từ 23:00): slow heavy steps, lantern bail squeaks. Positional loop. */
export function caiHuaStepsLoop() {
  const r = rng(446);
  const L = 2.4;
  const out = buf(L);
  for (let k = 0; k < 4; k++) {
    const t = k * 0.6 + randIn(r, -0.01, 0.01);
    mix(out, step(r, { bright: 0.75, heavy: 0.85 }), at(t), k % 2 ? 0.85 : 1, true);
    if (k % 2 === 0) {
      const sq = creak(r, 0.13, { rate: (u) => 380 + 140 * (u / 0.13), amp: (u) => Math.sin((Math.PI * u) / 0.13), res: [[1300, 6, 1], [2500, 8, 0.3]] });
      mix(out, sq, at(t + 0.08), 0.18, true);
    }
  }
  return loopProcess(out, (x) => reverb(x, { wet: 0.16, room: 0.7, damp: 0.5, size: 1.1 }));
}

// ---------------------------------------------------------------- Lặng. / stings

/** Chuông chùa xa lúc "Lặng." (23:50): a big bronze bell struck with a wooden log, far across town. */
export function templeBell() {
  const r = rng(451);
  const L = 7.0;
  const f0 = 98;
  const parts = [[1, 3.6, 1], [2.02, 3.0, 0.65], [2.76, 2.4, 0.5], [3.93, 1.9, 0.32], [5.42, 1.3, 0.2], [6.8, 0.9, 0.12], [8.9, 0.6, 0.06]];
  const x = modal(L, parts.map(([k, tau, amp]) => ({ f: f0 * k * randIn(r, 0.998, 1.002), tau, amp, detune: randIn(r, 0.35, 1.1), phase: r() * TAU })), { attack: 0.004 });
  mix(x, thump(0.4, 75, 45, { tau: 0.15, drop: 0.03 }), 0, 0.5);
  mix(x, noiseBurst(0.08, r, { tau: 0.03, type: 'lowpass', freq: 400 }), 0, 0.4);
  const far = filter(filter(x, 'lowpass', 1700, 0.7), 'highpass', 70);
  return reverb(far, { wet: 0.34, room: 0.86, damp: 0.55, size: 1.6 });
}

/** Phục kích (KT5): lantern flare, a hard low hit with one muffled kẻng stroke, a D/Eb rub, a falling sáo. */
export function stingAmbush() {
  const r = rng(452);
  const L = 3.6;
  const out = buf(L);
  const nW = secToN(0.2);
  const flare = sweep(whiteNoise(nW, r), 'bandpass', (i) => 400 + (2000 * i) / nW, 1);
  shape(flare, (t) => Math.pow(t / 0.2, 2));
  mix(out, norm(flare), 0, 0.4);
  const t0 = 0.2;
  mix(out, thump(0.9, 90, 38, { tau: 0.28, drop: 0.04 }), at(t0), 1);
  mix(out, norm(filter(kengStrike(r, 1, 3.2), 'lowpass', 2200)), at(t0), 0.55);
  const nP = secToN(L - t0);
  const pad = new Float64Array(nP);
  for (const [hz, g] of [[146.83, 1], [155.56, 0.85], [73.42, 0.7], [110, 0.35]]) {
    for (let i = 0; i < nP; i++) {
      const t = i / SR;
      pad[i] += g * (Math.sin(TAU * hz * t) + 0.25 * Math.sin(TAU * 2 * hz * t)) * Math.min(1, t / 0.08) * Math.exp(-t / 1.3);
    }
  }
  mix(out, norm(filter(pad, 'lowpass', 900)), at(t0), 0.5);
  const s = sao({ f: 440, dur: 1.0, orn: '', prevF: 0 }, r, { breath: 0.5 });
  const s2 = sao({ f: 415.3, dur: 0.9, orn: '', prevF: 440 }, r, { breath: 0.5 });
  mix(out, norm(s), at(0.75), 0.3);
  mix(out, norm(s2), at(0.75 + 1.0), 0.28);
  return reverb(out, { wet: 0.3, room: 0.82, damp: 0.5, size: 1.4 });
}

/** Báo động trước 0:00 (KT4 cutscene, 5 s): the boat lamp goes out — low thud, D drone, sáo falls, oars recede. */
export function stingBoatGone() {
  const r = rng(453);
  const L = 4.6;
  const out = buf(L);
  mix(out, thump(0.7, 70, 42, { tau: 0.22, drop: 0.04 }), 0, 0.6);
  const n = secToN(L);
  const pad = new Float64Array(n);
  for (const [hz, g] of [[73.42, 1], [110, 0.6], [146.83, 0.35]]) {
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      pad[i] += g * Math.sin(TAU * hz * t) * smooth(t / 0.8) * Math.pow(Math.max(0, 1 - Math.max(0, t - 0.8) / 3.6), 1.5);
    }
  }
  mix(out, norm(filter(pad, 'lowpass', 600)), 0, 0.5);
  let prev = 0;
  let t = 0.3;
  for (const [hz, dur] of [[440, 1.0], [349.23 * Math.pow(2, 20 / 1200), 1.0], [293.66, 1.6]]) {
    mix(out, norm(sao({ f: hz, dur, orn: '', prevF: prev }, r, { breath: 0.5 })), at(t), 0.3);
    prev = hz;
    t += dur;
  }
  for (const [tt, g] of [[0.9, 0.25], [2.2, 0.12]]) mix(out, filter(splash(r, 0.3, 1600, 0.012, 0.07), 'lowpass', 900), at(tt), g);
  return reverb(out, { wet: 0.34, room: 0.84, damp: 0.5, size: 1.5 });
}

