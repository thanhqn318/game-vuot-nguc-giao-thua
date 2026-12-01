// Checks every WAV in public/assets/audio against the manifest:
// header (RIFF/WAVE, PCM, mono, 22050 Hz, 16-bit, sizes consistent), duration, peak / clipping,
// clean edges for one-shots, seamless boundary for loops. NaN cannot survive 16-bit PCM; the
// generator asserts finiteness before writing.
// Run standalone: node scripts/audio/verify-audio.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readWav } from './lib/wav.mjs';
import { AUDIO } from './manifest.mjs';
import { SR } from './lib/dsp.mjs';

const FS = 32767;
const db = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);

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
      if (dur < 0.05 || dur > 4.5) errs.push(`one-shot duration ${dur.toFixed(3)} s`);
    }
  } else {
    errs.push('not in manifest');
  }
  return { dur, peakDb, rmsDb, edge, errs };
}

export function verifyAll(dir) {
  let ok = true;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.wav')).sort();
  console.log('\nVerify:');
  for (const a of AUDIO) {
    if (!files.includes(`${a.key}.wav`)) {
      console.log(`  MISSING ${a.key}.wav`);
      ok = false;
    }
  }
  let total = 0;
  for (const f of files) {
    const spec = AUDIO.find((a) => `${a.key}.wav` === f);
    let res;
    try {
      res = check(path.join(dir, f), spec);
    } catch (e) {
      res = { dur: 0, peakDb: 0, rmsDb: 0, edge: '', errs: [String(e.message ?? e)] };
    }
    total += fs.statSync(path.join(dir, f)).size;
    const status = res.errs.length ? 'FAIL' : 'ok  ';
    if (res.errs.length) ok = false;
    console.log(
      `  ${status} ${f.padEnd(32)} ${res.dur.toFixed(3).padStart(7)} s  peak ${res.peakDb.toFixed(2).padStart(6)}  rms ${res.rmsDb.toFixed(1).padStart(6)} dBFS  ${res.edge}${res.errs.length ? '  <- ' + res.errs.join('; ') : ''}`,
    );
  }
  console.log(`${files.length} files, ${(total / 1024 / 1024).toFixed(2)} MB total — ${ok ? 'ALL OK' : 'FAILURES'}`);
  return ok;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'assets', 'audio');
  process.exitCode = verifyAll(dir) ? 0 : 1;
}
