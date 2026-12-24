// Generates every WAV for the game from code (no external deps, no downloaded audio).
// Run from games/vuot-nguc-giao-thua:  npm run audio   (== node scripts/audio/generate-audio.mjs)
// Output: public/assets/audio/<key>.wav — PCM 16-bit mono 22050 Hz. Then runs verify-audio.mjs.
// Optional: node scripts/audio/generate-audio.mjs sfx-knock_wood bgm-day28   (only those keys)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, fadeEdges, removeDC, normalizePeak, assertFinite } from './lib/dsp.mjs';
import { writeWav } from './lib/wav.mjs';
import { AUDIO, loadGroupOf } from './manifest.mjs';
import { verifyAll } from './verify-audio.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'public', 'assets', 'audio');

const only = process.argv.slice(2);
const todo = only.length ? AUDIO.filter((a) => only.includes(a.key)) : AUDIO;

fs.mkdirSync(OUT, { recursive: true });
for (const a of todo) {
  const t0 = Date.now();
  let x = a.render();
  removeDC(x);
  if (!a.loop) fadeEdges(x, 1.5, a.fadeOutMs ?? 10);
  normalizePeak(x, a.peakDb);
  assertFinite(a.key, x);
  writeWav(path.join(OUT, `${a.key}.wav`), x, SR);
  console.log(`  ${a.key.padEnd(28)} ${(x.length / SR).toFixed(3)} s  ${a.loop ? 'loop' : '    '}  ${Date.now() - t0} ms`);
}

// Remove stale files from older generators (e.g. renamed keys) — only when regenerating everything.
if (!only.length) {
  const keep = new Set(AUDIO.map((a) => `${a.key}.wav`));
  for (const f of fs.readdirSync(OUT)) {
    if (f.endsWith('.wav') && !keep.has(f)) {
      fs.unlinkSync(path.join(OUT, f));
      console.log(`  removed stale ${f}`);
    }
  }
}

console.log(`Generated ${todo.length} file(s) in public/assets/audio/`);

// T-055: small index for the code (keys, loop flag, length, load group). Always rebuilt from the manifest
// and the WAV headers on disk, so a partial run still writes a complete index.
const index = AUDIO.filter((a) => fs.existsSync(path.join(OUT, `${a.key}.wav`))).map((a) => {
  const bytes = fs.statSync(path.join(OUT, `${a.key}.wav`)).size;
  return {
    key: a.key,
    file: `${a.key}.wav`,
    loop: Boolean(a.loop),
    durationSec: Math.round(((bytes - 44) / 2 / SR) * 1000) / 1000,
    load: loadGroupOf(a.key),
    milestone: a.m2 ? 'M2' : 'M1',
  };
});
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ generatedBy: 'scripts/audio/generate-audio.mjs', format: 'wav pcm16 mono 22050', sounds: index }, null, 1) + '\n');
console.log(`Wrote public/assets/audio/manifest.json (${index.length} keys)`);
const ok = verifyAll(OUT);
if (!ok) process.exitCode = 1;
