// Proof-of-style sheet for Vượt Ngục Giao Thừa.
// Run: node scripts/art/style-sample.mjs   (from games/vuot-nguc-giao-thua)
// Output: docs/preview/style-sample.png (x4) and docs/preview/style-sample-1x.png
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, spriteToCanvas, hexToRgb } from './png.mjs';
import { CHARS, HEX, PALETTE } from './palette.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const rgb = (k) => hexToRgb(HEX[k]);
const spr = (rows, name) => spriteToCanvas(rows, CHARS, name);

// ---------------------------------------------------------------- characters 16x24, front idle
const TI_SAO = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '.....kkkkkk.....',
  '....kyyYYyyk....',
  '...kyyyyyyyyk...',
  '..kooooooooook..',
  '...khsssssshk...',
  '...kssksskssk...',
  '...kssssssssk...',
  '....kssddssk....',
  '....kyYyyyyk....',
  '...kggyyggggk...',
  '..ksgggyggggsk..',
  '..ksggggggggsk..',
  '..kdkggggggkdk..',
  '...kGGGGGGGGk...',
  '...kGGGkkGGGk...',
  '....ksk..ksk....',
  '....ksk..ksk....',
  '....kdk..kdk....',
  '...kkkk..kkkk...',
];

const HAI_LO = [
  '................',
  '................',
  '................',
  '................',
  '.....kkkkkk.....',
  '....kwwwwwwk....',
  '...kwWwwwwWwk...',
  '...kWWWWWWWWk...',
  '...kdssssssdk...',
  '...kskssssksk...',
  '...ksshhhhssk...',
  '....kdssssdk....',
  '.kssskwwwwksssk.',
  'kssssWwwwwWssssk',
  'ksdskwwwwwwksdsk',
  'ksdskwwwwwwksdsk',
  'ksdskwwWWwwksdsk',
  'kddkwwwwwwwwkddk',
  '.kkkwwwwwwwwkkk.',
  '...kwwwwwwwwk...',
  '...kggggggggk...',
  '...kgggkkgggk...',
  '...kggk..kggk...',
  '..kkkkk..kkkkk..',
];

const THAY_KHAI = [
  '................',
  '................',
  '.....kkkkkk.....',
  '....khhhhhhk....',
  '...khhhmmhhhk...',
  '...khsssshhhk...',
  '...kssssssssk...',
  '...kkwksskwkk...',
  '...kssssssssk...',
  '....kssddssk....',
  '.....kssssk.....',
  '....kkwwwwkk....',
  '...k222ww222k...',
  '..k2222m22222k..',
  '..k2m222222m2k..',
  '..k2m222222m2k..',
  '..k2m222222m2k..',
  '..ksk222222ksk..',
  '...kk22m222kk...',
  '....k222222k....',
  '....k2m22m2k....',
  '....kWWkkWWk....',
  '....kWk..kWk....',
  '...kkkk..kkkk...',
];

const UT_REN = [
  '................',
  '................',
  '......kkkk......',
  '.....khhmhk.....',
  '.....khhhhk.....',
  '....kkhhhhkk....',
  '...krrrrrrrrk...',
  '...kRrrrrrrRk...',
  '...khsssssshk...',
  '...kskssssksk...',
  '...khssddsshk...',
  '....kssssskhk...',
  '...kggllllggkhk.',
  '..kgglLllLlggkk.',
  '..ksglllllllgsk.',
  '..ksklllllllksk.',
  '..kdklllLlllkdk.',
  '...kklllllllkLk.',
  '....klllllllkLk.',
  '....kgggkgggkIIk',
  '....kggk.kggkiik',
  '....kggk.kggk...',
  '....kddk.kddk...',
  '...kkkkk.kkkkk..',
];

const GUARD = [
  '................',
  '......kYYk......',
  '....kk2222kk....',
  '..kk22mmmm22kk..',
  'k22222222222222k',
  '.kkkkkkkkkkkkkk.',
  '...kddddddddk...',
  '...kskssssksk...',
  '...kssssssssk...',
  '....kssddssk....',
  '...kkqqqqqqkk...',
  '..kqqqqKKqqqqk..',
  '..kqKqqqqqqKqk..',
  '..kqKqqqqqqKqk..',
  '..kbbbbbbbbbbk..',
  '..kqkbbbbbbkqk..',
  '..kskqqqqqqksk..',
  '...kkqqqqqqkk...',
  '....kqqqqqqk....',
  '....kqqkkqqk....',
  '....kKKkkKKk....',
  '....kKKkkKKk....',
  '....kKKkkKKk....',
  '...kkkk..kkkk...',
];

// ---------------------------------------------------------------- props / UI
const LANTERN = [
  '...kkkk...',
  '..k....k..',
  '..kkkkkk..',
  '..kIiiIk..',
  '..kYYYYk..',
  '.kyYFFYyk.',
  '.kyFFFFyk.',
  '.kyYFFYyk.',
  '.kyyYYyyk.',
  '..kyyyyk..',
  '..kiIIik..',
  '.kiiiiiik.',
  '.kkkkkkkk.',
];

// Đèn Hoa Kỳ — voice meter V0..V3. Interior '.' cells of the chimney get flame overrides.
const OIL_LAMP = [
  '....kkkk....',
  '....k6.k....',
  '....k6.k....',
  '...k6..6k...',
  '..k6....6k..',
  '..k6....6k..',
  '..k6....6k..',
  '...k6..6k...',
  '..koyyyyok..',
  '...kooook...',
  '.k76666667k.',
  'k76oooooo67k',
  'k6oooooooo6k',
  'k6oooooooo6k',
  '.k6oooooo6k.',
  '..kkkkkkkk..',
  '...k6666k...',
  '..kkkkkkkk..',
];
const FLAMES = {
  0: [],
  1: [[5, 7, 'Y'], [6, 7, 'y']],
  2: [[5, 5, 'y'], [6, 5, 'Y'], [5, 6, 'Y'], [6, 6, 'F'], [4, 6, 'y'], [7, 6, 'y'], [5, 7, 'F'], [6, 7, 'Y']],
  3: [[6, 1, 't'], [6, 2, 't'], [5, 3, 't'], [6, 3, 'Y'], [4, 4, 't'], [5, 4, 'Y'], [6, 4, 'Y'], [7, 4, 't'],
      [3, 5, 't'], [4, 5, 'Y'], [5, 5, 'F'], [6, 5, 'F'], [7, 5, 'Y'], [8, 5, 't'],
      [3, 6, 't'], [4, 6, 'Y'], [5, 6, 'F'], [6, 6, 'F'], [7, 6, 'Y'], [8, 6, 't'], [5, 7, 'Y'], [6, 7, 'Y']],
};
function oilLamp(level) {
  const rows = OIL_LAMP.map((r) => r.split(''));
  for (const [x, y, ch] of FLAMES[level]) rows[y][x] = ch;
  return spr(rows.map((r) => r.join('')), `lamp${level}`);
}

// Đồ cấm gói lá chuối (không viền đỏ — luật của concept).
const BUNDLE = [
  '...kkkkkk...',
  '..kVVVVvVk..',
  '.kVVvVVVvVk.',
  'kVVVv6VVVvVk',
  'kv66666666vk',
  'kVVVv6VVvVVk',
  '.kVvVVVvVVk.',
  '..kvvvvvvk..',
  '...kkkkkk...',
];

// "Tai lính" — bubble with an ear profile, tail points down to the guard.
const EAR = [
  '.kkkkkkk.',
  'k7777777k',
  'k777kk77k',
  'k77k77k7k',
  'k77k7k7k7',
  'k7777k7kk',
  'k777k77k.',
  'k777kk7k.',
  'k7777777k',
  '.kkk7kkk.',
  '...k7k...',
  '....k....',
];

// ---------------------------------------------------------------- tiles 16x16 (procedural from palette)
function stoneFloor(seed = 1) {
  const c = new Canvas(16, 16);
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = Math.floor(y / 8);
    const ox = row ? 8 : 0;
    const lx = (x + ox) % 16, ly = y % 8;
    let k = 'stoneLight';
    if (ly === 7 || (lx === 15 && ly > 0)) k = 'stone';
    else if (rnd() < 0.035) k = 'stone';
    c.set(x, y, rgb(k));
  }
  return c;
}

const WALL = [
  '6666666666666666',
  '5666665666666656',
  '5555555555555555',
  'kkkkkkkkkkkkkkkk',
  '5444444m54444444',
  '4444444m44444444',
  '4444444m44444444',
  'mmmmmmmmmmmmmmmm',
  '444m544444444m54',
  '444m444444444m44',
  '444m444444444m44',
  'mmmmmmmmmmmmmmmm',
  '5444444m54444444',
  'm444444mm444444m',
  'mmmmmmmmmmmmmmmm',
  '2222222222222222',
];

const BARS = [
  'iiiiiiiiiiiiiiii',
  'IIIIIIIIIIIIIIII',
  'kiiiiiiiiiiiiiik',
  '.Ii..Ii..Ii..Ii.',
  '.Ii..Ii..Ii..Ii.',
  '.Ii..Ii..Ii..Ii.',
  '.Ii..Ii..Ii..Ii.',
  '.Ii..Ii..Ii..Ii.',
  '.Ii..Ii..Ii..Ii.',
  '.Ii..Ii..Ii..Ii.',
  '.Ii..Ii..Ii..Ii.',
  '.Ii..Ii..Ii..Ii.',
  '.Ii..Ii..Ii..Ii.',
  'iiiiiiiiiiiiiiii',
  'IIIIIIIIIIIIIIII',
  'kkkkkkkkkkkkkkkk',
];

const DOOR = [
  'kkkkkkkkkkkkkkkk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kIIIIIIIIIIIIIIk',
  'kiiiiiiiiiiiiiik',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8LlkkIlk',
  'kLll8Lll8LlkIIlk',
  'kLll8Lll8Lliiilk',
  'kLll8Lll8LlkkIlk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kIIIIIIIIIIIIIIk',
  'kiiiiiiiiiiiiiik',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'k888888888888888',
  'kkkkkkkkkkkkkkkk',
];

// ---------------------------------------------------------------- overlay helpers
function drawCone(cv, ox, oy, dirDeg, fovDeg, range, fillKey, alpha, edgeKey) {
  const a0 = ((dirDeg - fovDeg / 2) * Math.PI) / 180, a1 = ((dirDeg + fovDeg / 2) * Math.PI) / 180;
  for (let y = oy - range; y <= oy + range; y++) for (let x = ox - range; x <= ox + range; x++) {
    const dx = x - ox, dy = y - oy, d = Math.hypot(dx, dy);
    if (d > range || d < 3) continue;
    let a = Math.atan2(dy, dx);
    while (a < a0) a += Math.PI * 2;
    if (a > a1) continue;
    const edge = d > range - 1 || Math.min(a - a0, a1 - a) * d < 1;
    if (edge) { if ((x + y) % 3 !== 0) cv.blend(x, y, rgb(edgeKey), 0.85); }
    else cv.blend(x, y, rgb(fillKey), alpha * (1 - (d / range) * 0.5));
  }
}
function dottedRing(cv, cx, cy, r, key, alpha = 0.9, step = 3) {
  const n = Math.round(2 * Math.PI * r);
  for (let i = 0; i < n; i += step) {
    const a = (i / n) * Math.PI * 2;
    cv.blend(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.75), rgb(key), alpha);
  }
}
function noiseZone(cv, cx, cy, r) {
  // warm "che tiếng" zone: soft fill + wavy dashed rim, ellipse for 3/4 view
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    const d = Math.hypot(x - cx, (y - cy) / 0.75);
    if (d > r) continue;
    if ((x + 2 * y) % 6 === 0) cv.blend(x, y, rgb('tiYellow'), 0.35);
  }
  const n = Math.round(2 * Math.PI * r);
  for (let i = 0; i < n; i++) {
    if (i % 4 === 3) continue;
    const a = (i / n) * Math.PI * 2;
    const rr = r + Math.sin(a * 10) * 1.2;
    cv.blend(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 0.75), rgb('tiYellow'), 0.8);
  }
}
function glint(cv, x, y, w, h) { // interactable: paper-white corner brackets
  const p = rgb('paper');
  for (const [px, py] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) {
    cv.set(px, py, p);
    cv.set(px + (px === x ? 1 : -1), py, p);
    cv.set(px, py + (py === y ? 1 : -1), p);
  }
}
function shadowBlob(cv, cx, cy, w) {
  for (let x = -w; x <= w; x++) for (let y = -1; y <= 1; y++) {
    if (Math.abs(x) === w && y !== 0) continue;
    cv.blend(cx + x, cy + y, rgb('ink'), 0.35);
  }
}

// ---------------------------------------------------------------- scene
const SW = 240, SH = 135;
const sprites = {
  ti: spr(TI_SAO, 'ti'), hai: spr(HAI_LO, 'hai'), khai: spr(THAY_KHAI, 'khai'), ut: spr(UT_REN, 'ut'),
  guard: spr(GUARD, 'guard'), lantern: spr(LANTERN, 'lantern'), bundle: spr(BUNDLE, 'bundle'), ear: spr(EAR, 'ear'),
  wall: spr(WALL, 'wall'), wallLow: spr([...WALL.slice(4), ...WALL.slice(4, 8)], 'wallLow'), bars: spr(BARS, 'bars'), door: spr(DOOR, 'door'),
};
const ACTORS = [
  ['ti', 46, 78], ['hai', 70, 70], ['khai', 96, 76], ['ut', 118, 72], ['guard', 206, 60],
];

function world(withActors = true) {
  const cv = new Canvas(SW, SH, rgb('stone'));
  for (let ty = 0; ty < 9; ty++) for (let tx = 0; tx < 15; tx++) cv.blit(stoneFloor(tx * 7 + ty * 13 + 3), tx * 16, ty * 16);
  // back wall: 2 tile rows
  for (let tx = 0; tx < 15; tx++) { cv.blit(sprites.wall, tx * 16, 0); cv.blit(sprites.wallLow, tx * 16, 16); }
  // wall top cap row is first 3 px of upper wall; make upper wall row a solid cap band
  for (let tx = 0; tx < 15; tx++) cv.fillRect(tx * 16, 0, 16, 2, rgb('plaster'));
  // door into wall (2 tiles tall)
  cv.blit(sprites.door, 2 * 16, 4);
  // cell bars: dark cell interior behind bars, 3 tiles wide
  for (let tx = 8; tx < 11; tx++) {
    cv.fillRect(tx * 16, 4, 16, 28, rgb('shadow'));
    cv.blit(sprites.bars, tx * 16, 4); cv.blit(sprites.bars, tx * 16, 16);
  }
  // wall shadow on floor
  for (let x = 0; x < SW; x++) { cv.blend(x, 32, rgb('ink'), 0.45); cv.blend(x, 33, rgb('ink'), 0.25); }
  // lantern on wall
  cv.blit(sprites.lantern, 104, 14);
  // contraband bundle on floor
  cv.blit(sprites.bundle, 150, 104);
  // actors with ground shadows
  for (const [k, x, y] of ACTORS) shadowBlob(cv, x + 8, y + 23, 5);
  if (withActors) drawActors(cv);
  return cv;
}
function drawActors(cv, tint = null) {
  for (const [k, x, y] of ACTORS) {
    let s = sprites[k];
    if (tint) {
      s = new Canvas(s.w, s.h); s.blit(sprites[k], 0, 0);
      for (let p = 0; p < s.data.length; p += 4) for (let c = 0; c < 3; c++) s.data[p + c] = Math.round(s.data[p + c] * tint[c]);
    }
    cv.blit(s, x, y);
  }
}

function overlays(cv, night) {
  const g = ACTORS.find((a) => a[0] === 'guard');
  const gx = g[1] + 8, gy = g[2] + 16;
  drawCone(cv, gx, gy, 160, 70, night ? 48 : 72, 'flame', night ? 0.22 : 0.28, 'flame');
  noiseZone(cv, 30, 112, 26); // e.g. bếp / lò rèn zone
  // voice ring around Khải (V2): radius = guard hearing for V2 (3 tiles = 48px)
  dottedRing(cv, 104, 98, 48, 'paper', 0.9, 3);
  cv.blit(sprites.ear, g[1] + 5, g[2] - 8);
  glint(cv, 31, 3, 18, 29); // door interactable
  glint(cv, 148, 102, 16, 13); // bundle pickup
}

function applyNight(cv) {
  const amb = [0.40, 0.44, 0.64];
  const lights = [[109, 24, 50, [1.0, 0.9, 0.72]]];
  for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) {
    const i = (y * cv.w + x) * 4;
    let m = [...amb];
    for (const [lx, ly, r, tint] of lights) {
      const d = Math.hypot(x - lx, (y - ly) / 0.8);
      if (d < r) {
        const t = d < r * 0.55 ? 1 : 1 - (d - r * 0.55) / (r * 0.45);
        const tq = Math.round(t * 4) / 4; // banded light, pixel-art friendly
        m = m.map((v, c) => Math.max(v, amb[c] * (1 - tq) + tint[c] * tq));
      }
    }
    for (let c = 0; c < 3; c++) cv.data[i + c] = Math.min(255, Math.round(cv.data[i + c] * m[c] + (c === 2 ? 10 : 0)));
  }
}

// rim light pass for player characters at night: 1px paper rim on top-left edge (readability rule)
function rimActors(cv) {
  for (const [k, x0, y0] of ACTORS) {
    if (k === 'guard') continue;
    const s = sprites[k];
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      if (s.get(x, y)[3] === 0) continue;
      const outline = s.get(x, y)[0] === 0x14;
      const outside = x === 0 || s.get(x - 1, y)[3] === 0 || y === 0 || s.get(x, y - 1)[3] === 0;
      if (outline && outside) cv.blend(x0 + x, y0 + y, rgb('plaster'), 0.5);
    }
  }
}

// ---------------------------------------------------------------- sheet
const sheet = new Canvas(SW, 52 + SH + 4 + SH + 14, rgb('paper'));
// lineup on paper (colour), then grayscale copy for value check
const line = ['ti', 'hai', 'khai', 'ut', 'guard'];
line.forEach((k, i) => sheet.blit(sprites[k], 4 + i * 20, 4));
const gray = new Canvas(100, 28);
line.forEach((k, i) => gray.blit(sprites[k], i * 20, 0));
for (let p = 0; p < gray.data.length; p += 4) {
  const l = Math.round(0.299 * gray.data[p] + 0.587 * gray.data[p + 1] + 0.114 * gray.data[p + 2]);
  gray.data[p] = gray.data[p + 1] = gray.data[p + 2] = l;
}
sheet.blit(gray, 4, 30);
// dark-floor lineup (characters on stone) to check separation from ground
const strip = new Canvas(104, 26, rgb('stoneDark'));
line.forEach((k, i) => strip.blit(sprites[k], 2 + i * 20, 1));
sheet.blit(strip, 108, 2);
// props + UI
sheet.blit(sprites.lantern, 108, 30);
[0, 1, 2, 3].forEach((lv) => sheet.blit(oilLamp(lv), 122 + lv * 14, 30));
sheet.blit(sprites.bundle, 182, 34);
sheet.blit(sprites.ear, 198, 36);

const day = world(); overlays(day, false);
sheet.blit(day, 0, 52);
const night = world(false); applyNight(night); drawActors(night, [0.70, 0.72, 0.88]); rimActors(night); overlays(night, true);
sheet.blit(night, 0, 52 + SH + 4);
// palette swatches
PALETTE.forEach(([id, , hex], i) => sheet.fillRect(i * 7 + 8, sheet.h - 11, 7, 8, hexToRgb(hex)));

const out = path.join(ROOT, 'docs', 'preview');
sheet.save(path.join(out, 'style-sample-1x.png'));
sheet.scaled(4).save(path.join(out, 'style-sample.png'));
const chars = new Canvas(104, 28, rgb('stoneLight'));
line.forEach((k, i) => chars.blit(sprites[k], 2 + i * 20, 2));
chars.scaled(8).save(path.join(out, 'style-chars-x8.png'));
console.log('wrote', path.join(out, 'style-sample.png'), `${sheet.w * 4}x${sheet.h * 4}`);
