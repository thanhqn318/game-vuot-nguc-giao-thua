// Checks every WAV in public/assets/audio against the manifest:
// header (RIFF/WAVE, PCM, mono, 22050 Hz, 16-bit, sizes consistent), duration, peak / clipping,
// clean edges for one-shots, seamless boundary for loops. NaN cannot survive 16-bit PCM; the
// generator asserts finiteness before writing.
// T-055 adds (all read-only on src/):
//   - M1 goldens: the 33 M1 files must keep the sha256 pinned in golden-m1.json (QA/replays depend on them)
//   - code keys: every 'sfx-…' / 'bgm-…' literal in src/ must exist in the manifest (lists keys not wired yet)
//   - footsteps (manh mối 2, T-044/D1): renders the 3 suspect gaits from the real cellar WAVs with the
//     code's prevVoiceFadeMs and checks the taps stay separate and the long tap rings out before the next one
//   - "HF" column: share of energy above 4 kHz (a rough "chói" indicator for the listening pass)
// Run standalone: node scripts/audio/verify-audio.mjs [--preview <dir>]   (--preview writes the 3 gait mixes)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readWav, writeWav } from './lib/wav.mjs';
import { AUDIO, loadGroupOf } from './manifest.mjs';
import { SR, filter } from './lib/dsp.mjs';

const FS = 32767;
const db = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');

function hfShare(samples) {
  const x = Float64Array.from(samples, (v) => v / FS);
  const hi = filter(filter(x, 'highpass', 4000), 'highpass', 4000);
  let a = 0;
  let b = 0;
  for (let i = 0; i < x.length; i++) {
    a += x[i] * x[i];
    b += hi[i] * hi[i];
  }
  return a > 0 ? b / a : 0;
}

function check(file, spec) {
  const errs = [];
  const w = readWav(file);
  const { fmt, samples } = w;
  if (fmt.format !== 1) errs.push(`format ${fmt.format} != PCM`);
  if (fmt.channels !== 1) errs.push(`channels ${fmt.channels}`);
  if (fmt.sampleRate !== SR) errs.push(`rate ${fmt.sampleRate}`);
  if (fmt.bits !== 16) errs.push(`bits ${fmt.bits}`);
  if (fmt.byteRate !== SR * 2 || fmt.blockAlign !== 2) errs.push('byteRate/blockAlign');
  if (w.riffSize !== w.fileSize - 8) errs.push(`RIFF size ${w.riffSize} vs ${w.fileSize - 8}`);
  const n = samples.length;
  const dur = n / fmt.sampleRate;
  let pk = 0;
  let sq = 0;
  let clipped = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(samples[i]);
    if (a > pk) pk = a;
    if (a >= FS) clipped++;
    sq += samples[i] * samples[i];
  }
  const peakDb = db(pk / FS);
  const rmsDb = db(Math.sqrt(sq / n) / FS);
  if (clipped) errs.push(`${clipped} clipped samples`);
  if (peakDb > -2.9) errs.push(`peak ${peakDb.toFixed(2)} dBFS > -3`);
  let edge = '';
  if (spec) {
    if (Math.abs(peakDb - spec.peakDb) > 0.3) errs.push(`peak ${peakDb.toFixed(2)} != target ${spec.peakDb}`);
    if (spec.loop) {
      // boundary jump must look like an ordinary sample step
      const diffs = [];
      for (let i = 1; i < n; i++) diffs.push(Math.abs(samples[i] - samples[i - 1]));
      diffs.sort((a, b) => a - b);
      const p999 = diffs[Math.floor(diffs.length * 0.999)];
      const jump = Math.abs(samples[0] - samples[n - 1]);
      edge = `loop seam ${jump} (p99.9 step ${p999})`;
      if (jump > Math.max(p999, 0.01 * FS)) errs.push(`loop seam jump ${jump}`);
      if (dur < 1) errs.push('loop too short');
    } else {
      const a0 = Math.abs(samples[0]);
      const a1 = Math.abs(samples[n - 1]);
      edge = `edges ${a0}/${a1}`;
      if (a0 > 0.002 * FS || a1 > 0.002 * FS) errs.push(`edge click (${a0}, ${a1})`);
      const maxSec = spec.maxSec ?? 4.5;
      if (dur < 0.05 || dur > maxSec) errs.push(`one-shot duration ${dur.toFixed(3)} s (max ${maxSec})`);
    }
  } else {
    errs.push('not in manifest');
  }
  return { dur, peakDb, rmsDb, edge, errs, hf: hfShare(samples) };
}

// ---------------------------------------------------------------- M1 goldens

function checkGoldens(dir) {
  const gpath = path.join(HERE, 'golden-m1.json');
  if (!fs.existsSync(gpath)) {
    console.log('  (no golden-m1.json)');
    return true;
  }
  const g = JSON.parse(fs.readFileSync(gpath, 'utf8')).files;
  let ok = true;
  let same = 0;
  for (const [key, hash] of Object.entries(g)) {
    const f = path.join(dir, `${key}.wav`);
    if (!fs.existsSync(f)) {
      console.log(`  FAIL M1 golden ${key}.wav missing`);
      ok = false;
      continue;
    }
    const h = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
    if (h !== hash) {
      console.log(`  FAIL M1 golden ${key}.wav changed (${h.slice(0, 12)} != ${hash.slice(0, 12)})`);
      ok = false;
    } else same++;
  }
  const m1InManifest = AUDIO.filter((a) => !a.m2).map((a) => a.key);
  const unpinned = m1InManifest.filter((k) => !(k in g));
  if (unpinned.length) {
    console.log(`  FAIL M1 keys without golden: ${unpinned.join(', ')}`);
    ok = false;
  }
  console.log(`M1 goldens: ${same}/${Object.keys(g).length} byte-identical ${ok ? 'OK' : 'FAILURES'}`);
  return ok;
}

// ---------------------------------------------------------------- keys used by code (src/, read-only)

function listTs(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listTs(p));
    else if (/\.(ts|tsx|js|mjs)$/.test(e.name)) out.push(p);
  }
  return out;
}

function checkCodeKeys() {
  const src = path.join(ROOT, 'src');
  if (!fs.existsSync(src)) return true;
  const keys = new Set(AUDIO.map((a) => a.key));
  const used = new Map(); // key -> files
  const prefixes = new Map(); // template prefix -> files
  const loaded = new Set();
  for (const f of listTs(src)) {
    const text = fs.readFileSync(f, 'utf8');
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    for (const m of text.matchAll(/(['"`])((?:sfx|bgm)-[a-z0-9_]+)\1/g)) {
      if (!used.has(m[2])) used.set(m[2], new Set());
      used.get(m[2]).add(rel);
      if (rel.endsWith('BootScene.ts')) loaded.add(m[2]);
    }
    for (const m of text.matchAll(/`((?:sfx|bgm)-[a-z0-9_]*)\$\{/g)) {
      if (!prefixes.has(m[1])) prefixes.set(m[1], new Set());
      prefixes.get(m[1]).add(rel);
    }
  }
  let ok = true;
  for (const [k, files] of used) {
    if (!keys.has(k)) {
      console.log(`  FAIL code uses '${k}' (${[...files].join(', ')}) but it is not in the manifest`);
      ok = false;
    }
  }
  for (const [p, files] of prefixes) {
    if (![...keys].some((k) => k.startsWith(p))) {
      console.log(`  FAIL code builds keys from '${p}…' (${[...files].join(', ')}) but no manifest key starts with it`);
      ok = false;
    }
  }
  const byPrefix = (k) => [...prefixes.keys()].some((p) => k.startsWith(p));
  const unwired = AUDIO.filter((a) => !used.has(a.key) && !byPrefix(a.key)).map((a) => a.key);
  const notLoaded = AUDIO.filter((a) => !loaded.has(a.key)).map((a) => a.key);
  console.log(`Code keys: ${used.size} literal + ${prefixes.size} template prefix(es) in src/ — ${ok ? 'all exist in the manifest' : 'FAILURES'}`);
  if (unwired.length) console.log(`  not referenced by src/ yet (${unwired.length}): ${unwired.join(', ')}`);
  if (notLoaded.length) console.log(`  not loaded in BootScene yet (${notLoaded.length}): ${notLoaded.join(', ')}`);
  return ok;
}

// ---------------------------------------------------------------- footsteps (manh mối 2)

// GDD §5.5 table (fallback when src/ cannot be parsed).
const GAITS_GDD = {
  tu_keo: { pattern: '......', gaps: [180, 180, 450, 180, 180] },
  do_luong: { pattern: '....', gaps: [150, 520, 150] },
  nam_cuoi: { pattern: '..-..-', gaps: [200, 200, 650, 200, 200] },
};

function readGaitsFromSrc() {
  const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');
  const story = read(path.join(ROOT, 'src', 'data', 'storyFull.ts'));
  const puzzles = read(path.join(ROOT, 'src', 'data', 'puzzles.ts'));
  const knockInput = read(path.join(ROOT, 'src', 'data', 'knockInput.ts'));
  const fade = Number(/prevVoiceFadeMs:\s*(\d+)/.exec(knockInput)?.[1] ?? NaN);
  const w3Pattern = /footstepPattern:\s*'([.\-]+)'/.exec(puzzles)?.[1];
  const w3Gaps = /footstepTapDurationsMs:\s*\[([\d,\s]+)\]/.exec(puzzles)?.[1];
  const out = {};
  const ids = Object.keys(GAITS_GDD);
  const start = story.indexOf('SUSPECT_INFO');
  for (const id of ids) {
    const i = story.indexOf(`\n  ${id}: {`, start);
    if (i < 0) continue;
    const nexts = ids.map((o) => story.indexOf(`\n  ${o}: {`, i + 1)).filter((v) => v > i);
    const block = story.slice(i, nexts.length ? Math.min(...nexts) : undefined);
    let pattern = /footstepPattern:\s*'([.\-]+)'/.exec(block)?.[1];
    let gaps = /tapDurationsMs:\s*\[([\d,\s]+)\]/.exec(block)?.[1];
    if (!pattern && /footstepPattern:\s*W3_STORY\.footstepPattern/.test(block)) pattern = w3Pattern;
    if (!gaps && /tapDurationsMs:\s*W3_STORY\.footstepTapDurationsMs/.test(block)) gaps = w3Gaps;
    if (pattern && gaps) out[id] = { pattern, gaps: gaps.split(',').map((s) => Number(s.trim())).filter((v) => !Number.isNaN(v)) };
  }
  return { gaits: out, fade };
}

/** RMS level (dB re full scale) of a 10 ms window starting at sample i. */
function winDb(x, i) {
  const w = Math.round(0.01 * SR);
  let s = 0;
  let c = 0;
  for (let k = Math.max(0, i); k < Math.min(x.length, i + w); k++) {
    s += x[k] * x[k];
    c++;
  }
  return c ? db(Math.sqrt(s / c)) : -Infinity;
}

function checkFootsteps(dir, previewDir) {
  const load = (k) => Float64Array.from(readWav(path.join(dir, `${k}.wav`)).samples, (v) => v / FS);
  let short;
  let long;
  try {
    short = load('sfx-knock_cellar');
    long = load('sfx-knock_cellar_long');
  } catch {
    console.log('  FAIL footsteps: cellar WAVs missing');
    return false;
  }
  const { gaits: fromSrc, fade } = readGaitsFromSrc();
  let ok = true;
  const fadeMs = Number.isFinite(fade) ? fade : 25;
  if (!Number.isFinite(fade)) console.log('  (prevVoiceFadeMs not found in src/data/knockInput.ts, using 25 ms)');
  else if (fade < 20 || fade > 30) {
    console.log(`  FAIL footsteps: prevVoiceFadeMs = ${fade} (spec D1: 20–30 ms)`);
    ok = false;
  }
  console.log(`Footsteps (manh mối 2, sfx-knock_cellar / _long, previous voice fades ${fadeMs} ms at the next onset):`);
  for (const id of Object.keys(GAITS_GDD)) {
    const gdd = GAITS_GDD[id];
    const g = fromSrc[id] ?? gdd;
    const errs = [];
    if (!fromSrc[id]) errs.push('not parsed from src/data/storyFull.ts (using GDD table)');
    else if (g.pattern !== gdd.pattern || g.gaps.join() !== gdd.gaps.join()) errs.push(`src ${g.pattern} ${g.gaps.join('/')} != GDD ${gdd.pattern} ${gdd.gaps.join('/')}`);
    // GDD §5.5 rhythm rules
    const taps = [...g.pattern];
    if (taps.length < 4 || taps.length > 6) errs.push(`${taps.length} taps (4–6)`);
    if (g.gaps.length !== taps.length - 1) errs.push(`${g.gaps.length} gaps for ${taps.length} taps`);
    taps.forEach((s, k) => {
      if (s !== '-') return;
      const after = g.gaps[k];
      if (after !== undefined && after < 650) errs.push(`long tap ${k + 1} followed by ${after} ms (< 650)`);
    });
    // render with the real samples
    const onsets = [0];
    for (const gap of g.gaps) onsets.push(onsets[onsets.length - 1] + gap);
    const on = onsets.map((ms) => Math.round((ms / 1000) * SR));
    const lastLen = (taps[taps.length - 1] === '-' ? long : short).length;
    const mixBuf = new Float64Array(on[on.length - 1] + lastLen);
    const fadeN = Math.round((fadeMs / 1000) * SR);
    taps.forEach((s, k) => {
      const smp = s === '-' ? long : short;
      const stop = k + 1 < on.length ? on[k + 1] - on[k] : smp.length;
      for (let i = 0; i < smp.length; i++) {
        let gain = 1;
        if (i >= stop) gain = Math.max(0, 1 - (i - stop) / fadeN);
        if (gain <= 0) break;
        mixBuf[on[k] + i] += smp[i] * gain;
      }
    });
    // separation: level just before each next onset vs the previous tap's peak window
    const peakOf = (k) => {
      let m = -Infinity;
      for (let i = on[k]; i < on[k] + Math.round(0.03 * SR); i += Math.round(0.002 * SR)) m = Math.max(m, winDb(mixBuf, i));
      return m;
    };
    let worstValley = -Infinity;
    for (let k = 1; k < on.length; k++) {
      const v = winDb(mixBuf, on[k] - Math.round(0.01 * SR)) - peakOf(k - 1);
      worstValley = Math.max(worstValley, v);
    }
    if (worstValley > -25) errs.push(`taps blur: level before an onset only ${worstValley.toFixed(1)} dB below the previous tap`);
    // long taps: audible ring >= 350 ms (reads as "ngân"), and gone (< -40 dB) before the next onset
    const longInfo = [];
    taps.forEach((s, k) => {
      if (s !== '-') return;
      const pk = peakOf(k);
      const nextAt = k + 1 < on.length ? on[k + 1] : on[k] + Math.round(0.65 * SR);
      let ring = 0;
      for (let ms = 0; on[k] + Math.round(((ms + 10) / 1000) * SR) <= nextAt; ms += 5) {
        if (winDb(mixBuf, on[k] + Math.round((ms / 1000) * SR)) - pk > -35) ring = ms;
      }
      const before = winDb(mixBuf, nextAt - Math.round(0.03 * SR)) - pk;
      longInfo.push(`ring ${ring} ms, ${Number.isFinite(before) ? before.toFixed(0) + ' dB' : 'silent'} before next`);
      if (ring < 350) errs.push(`long tap ${k + 1} rings only ${ring} ms (< 350, not heard as "ngân")`);
      if (before > -40) errs.push(`long tap ${k + 1} still ${before.toFixed(1)} dB at the next onset (> -40)`);
    });
    const total = (mixBuf.length / SR) * 1000;
    console.log(
      `  ${errs.length ? 'FAIL' : 'ok  '} ${id.padEnd(9)} ${g.pattern.padEnd(7)} ${g.gaps.join('/').padEnd(22)} worst gap ${worstValley.toFixed(1)} dB · ${Math.round(total)} ms${longInfo.length ? ' · long: ' + longInfo.join('; ') : ''}${errs.length ? '  <- ' + errs.join('; ') : ''}`,
    );
    if (errs.length) ok = false;
    if (previewDir) {
      fs.mkdirSync(previewDir, { recursive: true });
      const padded = new Float64Array(mixBuf.length + Math.round(0.3 * SR));
      padded.set(mixBuf, Math.round(0.15 * SR));
      writeWav(path.join(previewDir, `footsteps-${id}.wav`), padded, SR);
    }
  }
  if (previewDir) console.log(`  previews written to ${previewDir}`);
  return ok;
}

// ---------------------------------------------------------------- main

export function verifyAll(dir, { previewDir } = {}) {
  let ok = true;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.wav')).sort();
  console.log('\nVerify:');
  for (const a of AUDIO) {
    if (!files.includes(`${a.key}.wav`)) {
      console.log(`  MISSING ${a.key}.wav`);
      ok = false;
    }
  }
  const size = { m1: 0, m2: 0, bgm: 0, sfx: 0, sec: 0 };
  const group = { boot: 0, night30: 0, ending: 0 };
  for (const f of files) {
    const spec = AUDIO.find((a) => `${a.key}.wav` === f);
    let res;
    try {
      res = check(path.join(dir, f), spec);
    } catch (e) {
      res = { dur: 0, peakDb: 0, rmsDb: 0, edge: '', errs: [String(e.message ?? e)], hf: 0 };
    }
    const bytes = fs.statSync(path.join(dir, f)).size;
    size[spec?.m2 ? 'm2' : 'm1'] += bytes;
    size[f.startsWith('bgm-') ? 'bgm' : 'sfx'] += bytes;
    size.sec += res.dur;
    if (spec) group[loadGroupOf(spec.key)] += bytes;
    const status = res.errs.length ? 'FAIL' : 'ok  ';
    if (res.errs.length) ok = false;
    console.log(
      `  ${status} ${f.padEnd(32)} ${res.dur.toFixed(3).padStart(7)} s  peak ${res.peakDb.toFixed(2).padStart(6)}  rms ${res.rmsDb.toFixed(1).padStart(6)} dBFS  HF ${(100 * res.hf).toFixed(1).padStart(4)}%  ${res.edge}${res.errs.length ? '  <- ' + res.errs.join('; ') : ''}`,
    );
  }
  const MB = (b) => (b / 1024 / 1024).toFixed(2);
  console.log(`${files.length} files, ${MB(size.m1 + size.m2)} MB total (M1 ${MB(size.m1)} · M2 ${MB(size.m2)} · nhạc ${MB(size.bgm)} · SFX ${MB(size.sfx)}), ${size.sec.toFixed(1)} s audio — ${ok ? 'ALL OK' : 'FAILURES'}`);
  console.log(`  by load group: boot ${MB(group.boot)} MB · night30 ${MB(group.night30)} MB · ending ${MB(group.ending)} MB (manifest.json 'load')`);
  console.log(`  estimate if encoded Ogg Vorbis mono ~56 kb/s: ~${MB(size.sec * 7000)} MB`);
  console.log('');
  const g = checkGoldens(dir);
  const c = checkCodeKeys();
  const s = checkFootsteps(dir, previewDir);
  return ok && g && c && s;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = path.join(ROOT, 'public', 'assets', 'audio');
  const pi = process.argv.indexOf('--preview');
  const previewDir = pi > 0 ? path.resolve(process.argv[pi + 1] ?? 'audio-preview') : undefined;
  process.exitCode = verifyAll(dir, { previewDir }) ? 0 : 1;
}
