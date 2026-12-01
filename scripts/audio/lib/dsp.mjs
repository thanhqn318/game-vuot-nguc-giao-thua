// Small DSP toolkit for code-synthesised audio (Node 20, no dependencies).
// Every buffer is a Float64Array of mono samples in [-1, 1] at SR.

export const SR = 22050;
export const TAU = Math.PI * 2;

/** Deterministic PRNG (mulberry32). Each sound gets its own seed => reproducible output. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Uniform in [lo, hi). */
export const randIn = (r, lo, hi) => lo + (hi - lo) * r();

export const secToN = (sec) => Math.max(1, Math.round(sec * SR));
export const buf = (sec) => new Float64Array(secToN(sec));
export const dbToLin = (db) => Math.pow(10, db / 20);
export const linToDb = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);
export const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** Add src into dst starting at sample offset. wrap=true => circular (seamless loops). */
export function mix(dst, src, offset = 0, gain = 1, wrap = false) {
  const n = dst.length;
  const off = Math.round(offset);
  for (let i = 0; i < src.length; i++) {
    let j = off + i;
    if (wrap) j = ((j % n) + n) % n;
    else if (j < 0 || j >= n) continue;
    dst[j] += src[i] * gain;
  }
  return dst;
}

export function scale(x, g) {
  for (let i = 0; i < x.length; i++) x[i] *= g;
  return x;
}

export function concat(...arrs) {
  const n = arrs.reduce((s, a) => s + a.length, 0);
  const out = new Float64Array(n);
  let o = 0;
  for (const a of arrs) {
    out.set(a, o);
    o += a.length;
  }
  return out;
}

// ---------------------------------------------------------------- filters

/** RBJ biquad, stateful, parameters can be changed per sample. */
export class Biquad {
  constructor(type = 'lowpass', freq = 1000, q = 0.707) {
    this.type = type;
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
    this.set(freq, q);
  }
  set(freq, q = this.q) {
    this.q = q;
    const f = Math.min(Math.max(freq, 10), SR * 0.45);
    const w = (TAU * f) / SR;
    const cs = Math.cos(w);
    const al = Math.sin(w) / (2 * q);
    let b0, b1, b2;
    const a0 = 1 + al;
    switch (this.type) {
      case 'highpass':
        b0 = (1 + cs) / 2;
        b1 = -(1 + cs);
        b2 = (1 + cs) / 2;
        break;
      case 'bandpass': // constant 0 dB peak gain
        b0 = al;
        b1 = 0;
        b2 = -al;
        break;
      default: // lowpass
        b0 = (1 - cs) / 2;
        b1 = 1 - cs;
        b2 = (1 - cs) / 2;
    }
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = (-2 * cs) / a0;
    this.a2 = (1 - al) / a0;
  }
  step(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

/** Static biquad over a whole buffer (returns a new buffer). */
export function filter(x, type, freq, q = 0.707) {
  const f = new Biquad(type, freq, q);
  const out = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = f.step(x[i]);
  return out;
}

/** Run a processing function over a loop in steady state so the loop point stays seamless. */
export function loopProcess(x, fn) {
  const n = x.length;
  const y = fn(concat(x, x, x));
  return y.slice(2 * n, 3 * n);
}

// ---------------------------------------------------------------- generators

export function whiteNoise(n, r) {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = r() * 2 - 1;
  return out;
}

/** Brown-ish noise (leaky integrated white), roughly normalised. */
export function brownNoise(n, r) {
  const out = new Float64Array(n);
  let v = 0;
  for (let i = 0; i < n; i++) {
    v = v * 0.985 + (r() * 2 - 1) * 0.12;
    out[i] = v;
  }
  return out;
}

/**
 * Modal synthesis: sum of exponentially decaying sinusoids.
 * modes: [{ f, tau (s, 1/e decay), amp, detune (Hz, optional beating twin) }]
 */
export function modal(durSec, modes, { attack = 0.0015 } = {}) {
  const n = secToN(durSec);
  const out = new Float64Array(n);
  const na = Math.max(1, Math.round(attack * SR));
  for (const m of modes) {
    if (m.f >= SR * 0.48) continue;
    const ph0 = m.phase ?? 0;
    const k = (TAU * m.f) / SR;
    const k2 = m.detune ? (TAU * (m.f + m.detune)) / SR : 0;
    const d = Math.exp(-1 / (m.tau * SR));
    let e = m.amp;
    for (let i = 0; i < n; i++) {
      let s = Math.sin(ph0 + k * i);
      if (k2) s = 0.5 * (s + Math.sin(ph0 + k2 * i));
      out[i] += s * e * (i < na ? i / na : 1);
      e *= d;
    }
  }
  return out;
}

/** Noise burst with exponential decay, optionally filtered. */
export function noiseBurst(durSec, r, { tau = 0.01, type, freq, q = 0.707, attack = 0.0008 } = {}) {
  const n = secToN(durSec);
  let x = whiteNoise(n, r);
  const na = Math.max(1, Math.round(attack * SR));
  const d = Math.exp(-1 / (tau * SR));
  let e = 1;
  for (let i = 0; i < n; i++) {
    x[i] *= e * (i < na ? i / na : 1);
    e *= d;
  }
  if (type) x = filter(x, type, freq, q);
  return x;
}

/** Sine with exponential pitch drop (thumps, kicks). */
export function thump(durSec, f0, f1, { tau = 0.08, drop = 0.03 } = {}) {
  const n = secToN(durSec);
  const out = new Float64Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t / drop);
    ph += (TAU * f) / SR;
    const a = Math.min(1, i / (0.002 * SR)) * Math.exp(-t / tau);
    out[i] = Math.sin(ph) * a;
  }
  return out;
}

// ---------------------------------------------------------------- envelopes & dynamics

/** Short raised-cosine fades so one-shots never click at the edges. */
export function fadeEdges(x, inMs = 2, outMs = 8) {
  const ni = Math.min(x.length, Math.round((inMs / 1000) * SR));
  const no = Math.min(x.length, Math.round((outMs / 1000) * SR));
  for (let i = 0; i < ni; i++) x[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / ni);
  for (let i = 0; i < no; i++) x[x.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / no);
  return x;
}

export function removeDC(x) {
  let m = 0;
  for (const v of x) m += v;
  m /= x.length;
  for (let i = 0; i < x.length; i++) x[i] -= m;
  return x;
}

export function softClip(x, drive = 1.5) {
  const k = Math.tanh(drive);
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * drive) / k;
  return x;
}

export function peak(x) {
  let p = 0;
  for (const v of x) {
    const a = Math.abs(v);
    if (a > p) p = a;
  }
  return p;
}

export function rms(x) {
  let s = 0;
  for (const v of x) s += v * v;
  return Math.sqrt(s / x.length);
}

export function normalizePeak(x, targetDb) {
  const p = peak(x);
  if (p > 0) scale(x, dbToLin(targetDb) / p);
  return x;
}

/** Trim a one-shot once it has decayed below thresholdDb (keeps a minimum length). */
export function trimTail(x, thresholdDb = -60, minSec = 0.05) {
  const thr = dbToLin(thresholdDb) * peak(x);
  let end = x.length;
  while (end > secToN(minSec) && Math.abs(x[end - 1]) < thr) end--;
  return x.slice(0, Math.min(x.length, end + Math.round(0.004 * SR)));
}

// ---------------------------------------------------------------- space

/** Schroeder/Freeverb-style mono reverb. Returns dry*(1-wet)+wet*reverb, same length. */
export function reverb(x, { wet = 0.2, room = 0.78, damp = 0.35, size = 1 } = {}) {
  const combMs = [25.3, 26.9, 28.9, 30.7, 32.2, 33.8].map((v) => v * size);
  const apMs = [5.0, 1.7];
  const n = x.length;
  const out = new Float64Array(n);
  for (const ms of combMs) {
    const d = Math.max(1, Math.round((ms / 1000) * SR));
    const line = new Float64Array(d);
    let idx = 0;
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const y = line[idx];
      lp = y * (1 - damp) + lp * damp;
      line[idx] = x[i] + lp * room;
      idx = (idx + 1) % d;
      out[i] += y;
    }
  }
  let y = scale(out, 1 / combMs.length);
  for (const ms of apMs) {
    const d = Math.max(1, Math.round((ms / 1000) * SR));
    const line = new Float64Array(d);
    let idx = 0;
    const g = 0.5;
    const z = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const bufv = line[idx];
      const v = y[i] + bufv * g;
      z[i] = bufv - v * g;
      line[idx] = v;
      idx = (idx + 1) % d;
    }
    y = z;
  }
  const res = new Float64Array(n);
  for (let i = 0; i < n; i++) res[i] = x[i] * (1 - wet) + y[i] * wet * 2.2;
  return res;
}

/** Pad a one-shot with silence (for reverb tails) before processing. */
export function pad(x, sec) {
  return concat(x, new Float64Array(secToN(sec)));
}

/** Poisson event times in [0, len) with given rate (events/s). */
export function poissonTimes(len, rate, r) {
  const ts = [];
  let t = -Math.log(1 - r()) / rate;
  while (t < len) {
    ts.push(t);
    t += -Math.log(1 - r()) / rate;
  }
  return ts;
}

export function assertFinite(name, x) {
  for (let i = 0; i < x.length; i++) {
    if (!Number.isFinite(x[i])) throw new Error(`${name}: non-finite sample at ${i}`);
  }
}
