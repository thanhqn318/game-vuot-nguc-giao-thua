// Generates M1 game PNG assets into public/assets/ using the "Mực & Đèn dầu" 32-colour palette.
// Run: node scripts/art/generate-m1-assets.mjs (from games/vuot-nguc-giao-thua)
// Outputs: sprites/*.png + sprites/anims.json, tiles/prison.png, ui/oil-lamp.png, ui/lamp-ring.png,
//          ui/mask-badge.png (UI scale), ui/zone-icons.png, and docs/preview/m1-*.png for review.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, spriteToCanvas, hexToRgb } from './png.mjs';
import { CHARS, HEX, PALETTE } from './palette.mjs';
import { buildSheet, CHARACTERS, FW, FH } from './m1-chars.mjs';
import { drawText, measure } from './font-vn.mjs';
import { buildM2Tiles } from './m2-tiles.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'public', 'assets');
const PREVIEW = path.join(ROOT, 'docs', 'preview');
const rgb = (k) => hexToRgb(HEX[k]);
const spr = (rows, name) => spriteToCanvas(rows, CHARS, name);

// ------------------------------------------------------------------ tiles 16x16
function stoneFloor(seed) {
  const c = new Canvas(16, 16);
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const ox = Math.floor(y / 8) ? 8 : 0;
    const lx = (x + ox) % 16, ly = y % 8;
    let k = 'stoneLight';
    if (ly === 7 || (lx === 15 && ly > 0)) k = 'stone';
    else if (rnd() < 0.03) k = 'stone';
    c.set(x, y, rgb(k));
  }
  return c;
}
function dirtYard(seed) {
  const c = new Canvas(16, 16, rgb('stone'));
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(rnd() * 16), y = Math.floor(rnd() * 16);
    const k = rnd() < 0.5 ? 'stoneDark' : 'stoneLight';
    c.set(x, y, rgb(k));
    if (k === 'stoneLight') c.set((x + 1) % 16, y, rgb('stoneDark')); // pebble with shadow to the right
  }
  return c;
}
const WALL_FACE = [ // upper wall tile: cap + brick face (no ink — background)
  '6666666666666666',
  '5666665666666656',
  '5555555555555555',
  '2222222222222222',
  '5444444m54444444',
  '4444444m44444444',
  '4444444m44444444',
  'mmmmmmmmmmmmmmmm',
  '444m544444444m54',
  '444m444444444m44',
  '444m444444444m44',
  'mmmmmmmmmmmmmmmm',
  '5444444m54444444',
  '4444444m44444444',
  'm444444mm444444m',
  '2222222222222222',
];
const WALL_LOW = [
  '5444444m54444444',
  '4444444m44444444',
  '4444444m44444444',
  'mmmmmmmmmmmmmmmm',
  '444m544444444m54',
  '444m444444444m44',
  '444m444444444m44',
  'mmmmmmmmmmmmmmmm',
  '5444444m54444444',
  '4444444m44444444',
  '4444444m44444444',
  'mmmmmmmmmmmmmmmm',
  '444m544444444m54',
  '444m444444444m44',
  'm44mm4444444mm4m',
  '2222222222222222',
];
const WALL_TOP = [ // seen from above (wall running away from camera)
  '6666666666666666',
  '6555555555555556',
  '6566666566666656',
  '6566666566666656',
  '6555555555555556',
  '6666665666666656',
  '6666665666666656',
  '6555555555555556',
  '6566666566666656',
  '6566666566666656',
  '6555555555555556',
  '6666665666666656',
  '6666665666666656',
  '6555555555555556',
  '6566666566666656',
  '5555555555555555',
];
const BARS = [
  'iiiiiiiiiiiiiiii',
  'IIIIIIIIIIIIIIII',
  'kiiiiiiiiiiiiiik',
  '2Ii22Ii22Ii22Ii2',
  '2Ii22Ii22Ii22Ii2',
  '2Ii22Ii22Ii22Ii2',
  '2Ii22Ii22Ii22Ii2',
  'iiiiiiiiiiiiiiii',
  'kkkkkkkkkkkkkkkk',
  '2Ii22Ii22Ii22Ii2',
  '2Ii22Ii22Ii22Ii2',
  '2Ii22Ii22Ii22Ii2',
  '2Ii22Ii22Ii22Ii2',
  'iiiiiiiiiiiiiiii',
  'IIIIIIIIIIIIIIII',
  'kkkkkkkkkkkkkkkk',
];
const DOOR_WOOD = [
  'kkkkkkkkkkkkkkkk',
  'kLll8Lll8Lll8llk',
  'kIIIIIIIIIIIIIIk',
  'kiiiiiiiiiiiiiik',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8Lll8llk',
  'kLll8Lll8LlkkIlk',
  'kLll8Lll8LlkIIlk',
  'kLll8Lll8Lliiilk',
  'kLll8Lll8LlkkIlk',
  'kLll8Lll8Lll8llk',
  'kIIIIIIIIIIIIIIk',
  'kiiiiiiiiiiiiiik',
  'kLll8Lll8Lll8llk',
  'k888888888888888',
  'kkkkkkkkkkkkkkkk',
];
const DOOR_IRON = [
  'kkkkkkkkkkkkkkkk',
  'kIIIIIIIIIIIIIIk',
  'kIiiiiiiiiiiiiik',
  'kIi5iiiiiiii5iik',
  'kIiikkkkkkkkiiik',
  'kIiik222222kiiik',
  'kIiikI2I2I2kiiik',
  'kIiikkkkkkkkiiik',
  'kIiiiiiiiiiYYiik',
  'kIiiiiiiiiikkiik',
  'kIiiiiiiiiiiiiik',
  'kIi5iiiiiiii5iik',
  'kIiiiiiiiiiiiiik',
  'kIIIIIIIIIIIIIIk',
  'kiiiiiiiiiiiiiik',
  'kkkkkkkkkkkkkkkk',
];
const VENT = [ // ô thoáng on a wall face — interactable, ink frame
  '5444444m54444444',
  '4444444m44444444',
  '4444444m44444444',
  'mmkkkkkkkkkkkkmm',
  '44kIIIIIIIIIIk44',
  '44kIkkIkkIkkIk44',
  '44kIkkIkkIkkIk44',
  '44kIkkIkkIkkIk44',
  'm4kIkkIkkIkkIk4m',
  '44kIkkIkkIkkIk44',
  '44kiiiiiiiiiik44',
  '44kkkkkkkkkkkk44',
  '5444444m54444444',
  '4444444m44444444',
  'm444444mm444444m',
  '2222222222222222',
];
const CRATE = [ // wooden crate — interactable / pushable (ink outline)
  '................',
  '.kkkkkkkkkkkkkk.',
  '.kLLLLLLLLLLLLk.',
  '.kL8888888888lk.',
  '.kL8Llllllll8lk.',
  '.kL8lL8llll88lk.',
  '.kL8ll8Lll8l8lk.',
  '.kL8lll8L8ll8lk.',
  '.kL8llll88ll8lk.',
  '.kL8lll8ll8l8lk.',
  '.kL8ll8llll88lk.',
  '.kL88llllllL8lk.',
  '.kL8888888888lk.',
  '.kllllllllllll8k',
  '.k888888888888kk',
  '..kkkkkkkkkkkk..',
];
const TABLE = [ // bàn ăn dài — top view slab (tile, no ink: furniture background)
  '8888888888888888',
  'LLLLLLLLLLLLLLLL',
  'lLllllLlllllLlll',
  'llllllllllllllll',
  'lllLllllllLlllll',
  'llllllllllllllll',
  'lLllllllLlllllll',
  'llllllllllllllll',
  'lllllLllllllllLl',
  'llllllllllllllll',
  'llLlllllllLlllll',
  'llllllllllllllll',
  '8888888888888888',
  '.88..........88.',
  '.88..........88.',
  '................',
];
const MAT = [ // chiếu cói on the floor of the cell
  '6565656565656565',
  '5656565656565656',
  'oooooooooooooooo',
  '6565656565656565',
  '5656565656565656',
  '6565656565656565',
  '5656565656565656',
  '6565656565656565',
  '5656565656565656',
  '6565656565656565',
  '5656565656565656',
  '6565656565656565',
  '5656565656565656',
  'oooooooooooooooo',
  '6565656565656565',
  '5656565656565656',
];

function buildTileset() {
  // 0 sàn đá · 1 sân đất · 2 tường (mặt đứng có gờ) · 3 song sắt · 4 cửa gỗ · 5 cửa sắt · 6 ô thoáng · 7 thùng gỗ
  // 8 tường thấp (hàng dưới) · 9 đỉnh tường nhìn từ trên · 10 sàn đá có bóng tường · 11 sàn đá biến thể
  // 12 sân đất biến thể · 13 bàn ăn · 14 chiếu cói · 15 sàn tối trong buồng (sau song)
  const tiles = [
    stoneFloor(3), dirtYard(11), spr(WALL_FACE, 'wall'), spr(BARS, 'bars'), spr(DOOR_WOOD, 'door'),
    spr(DOOR_IRON, 'doorIron'), spr(VENT, 'vent'), spr(CRATE, 'crate'), spr(WALL_LOW, 'wallLow'),
    spr(WALL_TOP, 'wallTop'),
  ];
  const shadowFloor = stoneFloor(3);
  for (let x = 0; x < 16; x++) { shadowFloor.blend(x, 0, rgb('ink'), 0.45); shadowFloor.blend(x, 1, rgb('ink'), 0.25); }
  // quantise the blended shadow back onto palette colours
  quantise(shadowFloor);
  tiles.push(shadowFloor, stoneFloor(29), dirtYard(57), spr(TABLE, 'table'), spr(MAT, 'mat'));
  const dark = new Canvas(16, 16, rgb('shadow'));
  for (let x = 0; x < 16; x++) { dark.set(x, 7, rgb('stoneDark')); dark.set((x + 8) % 16, 15, rgb('stoneDark')); }
  for (let y = 0; y < 7; y++) { dark.set(15, y, rgb('stoneDark')); dark.set(7, y + 8, rgb('stoneDark')); }
  tiles.push(dark);
  // M2 (T-054): appended AFTER frame 15 so M1 frame indices never move. Definitions: scripts/art/m2-tiles.mjs.
  const m1Count = tiles.length;
  for (const t of buildM2Tiles()) tiles.push(t.canvas);
  const sheet = new Canvas(16 * tiles.length, 16);
  tiles.forEach((t, i) => sheet.blit(t, i * 16, 0));
  return { sheet, count: tiles.length, m1Count };
}
export { buildTileset };

const PAL_RGB = PALETTE.map(([, , hex]) => hexToRgb(hex));
function quantise(c) {
  for (let i = 0; i < c.data.length; i += 4) {
    if (!c.data[i + 3]) continue;
    let best = 0, bd = Infinity;
    PAL_RGB.forEach((p, j) => {
      const d = (p[0] - c.data[i]) ** 2 + (p[1] - c.data[i + 1]) ** 2 + (p[2] - c.data[i + 2]) ** 2;
      if (d < bd) { bd = d; best = j; }
    });
    [c.data[i], c.data[i + 1], c.data[i + 2]] = PAL_RGB[best];
    c.data[i + 3] = 255;
  }
}

// ------------------------------------------------------------------ oil lamp (đèn Hoa Kỳ 12x18) + flames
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
  '..kkkkkkkkk.',
  '...k6666k...',
  '..kkkkkkkk..',
].map((r) => r.padEnd(12, '.').slice(0, 12));
// [x, y, char] overrides inside the chimney. Each level: 2 sway frames (a, b).
const FLAMES = {
  0: [[]],
  1: [
    [[5, 7, 'Y'], [6, 7, 'y'], [5, 6, 'y']],
    [[5, 7, 'y'], [6, 7, 'Y'], [6, 6, 'y']],
  ],
  2: [
    [[5, 4, 'y'], [5, 5, 'y'], [6, 5, 'Y'], [5, 6, 'Y'], [6, 6, 'F'], [4, 6, 'y'], [7, 6, 'y'], [5, 7, 'F'], [6, 7, 'Y']],
    [[6, 4, 'y'], [5, 5, 'Y'], [6, 5, 'y'], [5, 6, 'F'], [6, 6, 'Y'], [4, 6, 'y'], [7, 6, 'y'], [5, 7, 'Y'], [6, 7, 'F']],
  ],
  3: [
    [[6, 1, 'y'], [6, 2, 'y'], [5, 3, 'y'], [6, 3, 'Y'], [4, 4, 'y'], [5, 4, 'Y'], [6, 4, 'Y'], [7, 4, 'y'],
      [3, 5, 'y'], [4, 5, 'Y'], [5, 5, 'F'], [6, 5, 'F'], [7, 5, 'Y'], [8, 5, 'y'],
      [3, 6, 'y'], [4, 6, 'Y'], [5, 6, 'F'], [6, 6, 'F'], [7, 6, 'Y'], [8, 6, 'y'], [5, 7, 'Y'], [6, 7, 'Y']],
    [[5, 1, 'y'], [5, 2, 'y'], [5, 3, 'Y'], [6, 3, 'y'], [4, 4, 'y'], [5, 4, 'Y'], [6, 4, 'Y'], [7, 4, 'y'],
      [3, 5, 'y'], [4, 5, 'Y'], [5, 5, 'F'], [6, 5, 'Y'], [7, 5, 'Y'], [8, 5, 'y'],
      [3, 6, 'y'], [4, 6, 'Y'], [5, 6, 'F'], [6, 6, 'F'], [7, 6, 'Y'], [8, 6, 'y'], [5, 7, 'Y'], [6, 7, 'Y']],
  ],
};
// tint: 'normal' (vàng ở mọi mức — không mức nào mặc định đỏ, GDD 5.8.3 sửa đợt 3) · 'gold' (vàng mai, không đỏ: an toàn) · 'red' (đỏ: nguy thật)
const TINTS = {
  normal: (ch) => ch,
  gold: (ch) => (ch === 't' ? 'Y' : ch === 'y' ? 'Y' : ch),
  red: (ch) => (ch === 'y' || ch === 'Y' ? 't' : ch),
};
function oilLamp(level, sway = 0, tint = 'normal') {
  const rows = OIL_LAMP.map((r) => r.split(''));
  // V3 đỏ (nguy): chỉ viền ngọn đổi tetRed, lõi giữ maiGold/flame → vẫn đọc là ngọn bùng to
  const tf = tint === 'red' && level === 3 ? (ch) => (ch === 'y' ? 't' : ch) : TINTS[tint];
  for (const [x, y, ch] of FLAMES[level][Math.min(sway, FLAMES[level].length - 1)]) rows[y][x] = tf(ch);
  return spr(rows.map((r) => r.join('')), `lamp${level}`);
}
// frames 16x24 (lamp 12x18 at x=2, y=4):
//  0 V0 · 1–3 V1a/V2a/V3a (bình thường, vàng; V3 KHÔNG đỏ) · 4–6 V1b/V2b/V3b
//  7–8 V3 vàng mai a/b (vượt trần hiển thị nhưng vẫn an toàn / pháo liền)
//  9–10 V2 đỏ a/b · 11–12 V1 đỏ a/b · 13–14 V3 đỏ a/b (nói vượt trần thật — nguy)
const LAMP_ORDER = [
  [0, 0, 'normal'], [1, 0, 'normal'], [2, 0, 'normal'], [3, 0, 'normal'],
  [1, 1, 'normal'], [2, 1, 'normal'], [3, 1, 'normal'],
  [3, 0, 'gold'], [3, 1, 'gold'],
  [2, 0, 'red'], [2, 1, 'red'], [1, 0, 'red'], [1, 1, 'red'],
  [3, 0, 'red'], [3, 1, 'red'],
];
function buildOilLampSheet() {
  const sheet = new Canvas(16 * LAMP_ORDER.length, 24);
  LAMP_ORDER.forEach(([lv, sw, t], i) => sheet.blit(oilLamp(lv, sw, t), i * 16 + 2, 4));
  return { sheet, frames: LAMP_ORDER.length };
}

// ------------------------------------------------------------------ safe-ceiling ring 52x24
// Overlay centred on the lamp: lamp frame (16x24) sits at x = RING_LAMP_X inside the ring frame.
// Notches = sound-wave arcs on both sides, inner → outer = V0 (im) · V1 (thì thầm) · V2 (nói thường)
// (+ a 4th V3 arc: fireworks frames 6–7, or plain frame 8 if ceiling.maxShownStrongMask = 3). Read by count/length/pattern, colour is the third cue.
const RING_W = 52, RING_H = 24, RING_CX = 26, RING_CY = 14, RING_LAMP_X = 18;
const NOTCHES = [ // radius, half-angle (deg)
  [9, 26], [14, 30], [19, 30], [24, 20],
];
// states: lit (liền tiYellow) · off (chấm stone) · over (liền tetRed) · caution (đứt đoạn maiGold)
//         festA / festB (cung V3 pháo: đoạn fwPink/tetRed xen kẽ, đổi pha giữa 2 khung)
function drawNotch(c, n, state) {
  const [r, ha] = NOTCHES[n];
  for (let y = 0; y < RING_H; y++) for (let x = 0; x < RING_W; x++) {
    const dx = x + 0.5 - RING_CX, dy = (y + 0.5 - RING_CY) * 1.1;
    const d = Math.hypot(dx, dy);
    const sang = (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI;
    const ang = Math.abs(sang);
    if (state === 'off') {
      if (ang <= ha && Math.abs(d - r) <= 0.5 && (x + y) % 2 === 0) c.set(x, y, rgb('stone'));
      continue;
    }
    const seg = Math.floor((sang + 90) / (state === 'caution' ? 13 : 9)) % 2;
    if (state === 'caution' && seg === 1) { // gaps: ink chain links → dashed arc reads without colour
      if (ang <= ha + 7 && Math.abs(d - r) <= 2.0 && Math.abs(d - r) > 1.0) c.set(x, y, rgb('ink'));
      continue;
    }
    let fill = rgb('tiYellow');
    if (state === 'over') fill = rgb('tetRed');
    else if (state === 'caution') fill = rgb('maiGold');
    else if (state === 'festA') fill = rgb(seg ? 'fwPink' : 'tetRed');
    else if (state === 'festB') fill = rgb(seg ? 'tetRed' : 'fwPink');
    if (ang <= ha && Math.abs(d - r) <= 1.0) c.set(x, y, fill);
    else if (ang <= ha + 7 && Math.abs(d - r) <= 2.0 && !c.get(x, y)[3]) c.set(x, y, rgb('ink'));
  }
}
function ringFrame(states) {
  const c = new Canvas(RING_W, RING_H);
  states.forEach((st, n) => st && drawNotch(c, n, st));
  return c;
}
function sparkles(c, phase) {
  const pts = phase ? [[3, 4], [48, 6], [6, 21], [46, 20], [26, 1]] : [[5, 7], [47, 3], [2, 17], [49, 18], [24, 2]];
  for (const [x, y] of pts) {
    c.set(x, y, rgb('flame'));
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!c.get(x + ox, y + oy)[3]) c.set(x + ox, y + oy, rgb(phase ? 'maiGold' : 'fwPink'));
  }
  return c;
}
const RING_FRAMES = [
  ['trần V0', ['lit', 'off', 'off']],
  ['trần V1', ['lit', 'lit', 'off']],
  ['trần V2', ['lit', 'lit', 'lit']],
  ['nguy (đỏ)', ['over', 'over', 'over']],
  ['tắt (nháy)', ['off', 'off', 'off']],
  ['vượt trần hiển thị nhưng an toàn', ['caution', 'caution', 'caution']],
  ['pháo liền A', ['lit', 'lit', 'lit', 'festA'], 0],
  ['pháo liền B', ['lit', 'lit', 'lit', 'festB'], 1],
  ['trần V3 (chỉ khi maxShownStrongMask = 3, không tia pháo)', ['lit', 'lit', 'lit', 'lit']],
];
function buildRingSheet() {
  const frames = RING_FRAMES.map(([, st, sp]) => (sp === undefined ? ringFrame(st) : sparkles(ringFrame(st), sp)));
  const sheet = new Canvas(RING_W * frames.length, RING_H);
  frames.forEach((f, i) => sheet.blit(f, i * RING_W, 0));
  return { sheet, frames: frames.length };
}

// ------------------------------------------------------------------ "che −n" badge (UI scale, 1:1 on 960x540)
const BADGE_W = 60, BADGE_H = 22;
function badgeFrame(n) {
  const c = new Canvas(BADGE_W, BADGE_H);
  // ink plate with 1px tiYellow rim; left tab with the zone hatch pattern (same as floor zone)
  for (let y = 0; y < BADGE_H; y++) for (let x = 0; x < BADGE_W; x++) {
    const corner = (x === 0 || x === BADGE_W - 1) && (y === 0 || y === BADGE_H - 1);
    if (corner) continue;
    const rim = x === 0 || y === 0 || x === BADGE_W - 1 || y === BADGE_H - 1;
    c.set(x, y, rim ? rgb('tiYellow') : rgb('ink'));
  }
  for (let y = 2; y < BADGE_H - 2; y++) for (let x = 2; x < 12; x++) if ((x + y) % 4 === 0) c.set(x, y, rgb('tiYellow'));
  for (let y = 2; y < BADGE_H - 2; y++) c.set(12, y, rgb('tiDark'));
  const text = `che −${n}`;
  const w = measure(text);
  drawText(c, text, 14 + Math.floor((BADGE_W - 16 - w) / 2), 2, rgb('tiYellow'));
  return c;
}
function buildBadgeSheet() {
  const frames = [badgeFrame(1), badgeFrame(2)];
  const sheet = new Canvas(BADGE_W * frames.length, BADGE_H);
  frames.forEach((f, i) => sheet.blit(f, i * BADGE_W, 0));
  return sheet;
}

// ------------------------------------------------------------------ zone legality icons 10x10 (native, draw x2)
// Shape carries meaning (colour-blind safe): hợp lệ = tròn + dấu tích · khả nghi = tam giác + "?" · cấm = bát giác + "X"
const ZONE_ICONS = [
  [ // hợp lệ
    '...kkkk...',
    '.kk7777kk.',
    '.k777777k.',
    'k7777777kk',
    'k7k777kk7k',
    'k77k7kk77k',
    'k777kk777k',
    '.k777777k.',
    '.kk7777kk.',
    '...kkkk...',
  ],
  [ // khả nghi
    '....kk....',
    '...kYYk...',
    '...kYYk...',
    '..kYkkYk..',
    '..kYYkYk..',
    '.kYYYkYYk.',
    '.kYYkYYYk.',
    'kYYYYYYYYk',
    'kYYYkYYYYk',
    'kkkkkkkkkk',
  ],
  [ // cấm
    '..kkkkkk..',
    '.kttttttk.',
    'kt7ttt7ttk',
    'ktt7t7tttk',
    'kttt7ttttk',
    'ktt7t7tttk',
    'kt7ttt7ttk',
    'kttttttttk',
    '.kttttttk.',
    '..kkkkkk..',
  ],
];
function fixZoneIcons() {
  // re-centre the X on the "cấm" icon (drawn by rows above, keep symmetric 6x5 cross)
  ZONE_ICONS[2] = [
    '..kkkkkk..',
    '.kttttttk.',
    'kttttttttk',
    'ktt7tt7ttk',
    'kttt77tttk',
    'kttt77tttk',
    'ktt7tt7ttk',
    'kttttttttk',
    '.kttttttk.',
    '..kkkkkk..',
  ];
  ZONE_ICONS[0] = [
    '...kkkk...',
    '.kk7777kk.',
    '.k777777k.',
    'k777777k7k',
    'k77777kk7k',
    'k7k77kk77k',
    'k7kkkk777k',
    '.k7kk777k.',
    '.kk7777kk.',
    '...kkkk...',
  ];
}
function buildZoneIcons() {
  fixZoneIcons();
  const sheet = new Canvas(10 * 3, 10);
  ZONE_ICONS.forEach((rows, i) => sheet.blit(spr(rows, `zone${i}`), i * 10, 0));
  return sheet;
}

// ------------------------------------------------------------------ preview
function grayscale(c) {
  const o = new Canvas(c.w, c.h); o.data.set(c.data);
  for (let p = 0; p < o.data.length; p += 4) {
    const l = Math.round(0.299 * o.data[p] + 0.587 * o.data[p + 1] + 0.114 * o.data[p + 2]);
    o.data[p] = o.data[p + 1] = o.data[p + 2] = l;
  }
  return o;
}
function deutan(c) { // rough red-green confusion simulation (for checking only)
  const o = new Canvas(c.w, c.h); o.data.set(c.data);
  for (let p = 0; p < o.data.length; p += 4) {
    const r = o.data[p], g = o.data[p + 1], b = o.data[p + 2];
    const rg = Math.round(0.625 * r + 0.375 * g);
    o.data[p] = rg; o.data[p + 1] = Math.round(0.7 * g + 0.3 * r); o.data[p + 2] = Math.round(0.3 * g + 0.7 * b);
  }
  return o;
}

function main() {
  const sheets = {};
  const animsJson = {};
  for (const key of Object.keys(CHARACTERS)) {
    const { sheet, anims, frames } = buildSheet(key);
    sheet.save(path.join(OUT, 'sprites', `${key}.png`));
    sheets[key] = sheet;
    animsJson[key] = { texture: `spr-${key}`, frameWidth: FW, frameHeight: FH, frames, anims };
  }
  fs.writeFileSync(path.join(OUT, 'sprites', 'anims.json'), JSON.stringify(animsJson, null, 2) + '\n');

  const tiles = buildTileset();
  tiles.sheet.save(path.join(OUT, 'tiles', 'prison.png'));
  const lamp = buildOilLampSheet();
  lamp.sheet.save(path.join(OUT, 'ui', 'oil-lamp.png'));
  const ring = buildRingSheet();
  ring.sheet.save(path.join(OUT, 'ui', 'lamp-ring.png'));
  const badge = buildBadgeSheet();
  badge.save(path.join(OUT, 'ui', 'mask-badge.png'));
  const zones = buildZoneIcons();
  zones.save(path.join(OUT, 'ui', 'zone-icons.png'));

  // ---- preview 1: character sheets (x4) on paper + on dark stone
  const keys = Object.keys(sheets);
  const maxW = Math.max(...keys.map((k) => sheets[k].w));
  const pv = new Canvas(maxW + 8, keys.length * 2 * 28 + 8, rgb('paper'));
  keys.forEach((k, i) => {
    const y = 4 + i * 56;
    pv.blit(sheets[k], 4, y);
    pv.fillRect(0, y + 26, maxW + 8, 28, rgb('stoneDark'));
    pv.blit(sheets[k], 4, y + 28);
  });
  pv.scaled(4).save(path.join(PREVIEW, 'm1-sprites.png'));

  // ---- preview 2: mini scene (tiles + characters walking in 3 directions) x4
  const SW = 240, SH = 112;
  const scene = new Canvas(SW, SH);
  const tile = (i) => { const t = new Canvas(16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const p = tiles.sheet.get(i * 16 + x, y); t.set(x, y, p, p[3]); } return t; };
  for (let ty = 0; ty < 7; ty++) for (let tx = 0; tx < 15; tx++) scene.blit(tile(ty >= 2 && tx > 9 ? 1 : (tx + ty) % 5 === 0 ? 11 : 0), tx * 16, ty * 16);
  for (let tx = 0; tx < 15; tx++) { scene.blit(tile(2), tx * 16, 0); scene.blit(tile(8), tx * 16, 16); scene.blit(tile(10), tx * 16, 32); }
  scene.blit(tile(4), 32, 16); scene.blit(tile(6), 80, 16);
  for (let tx = 6; tx < 9; tx++) { scene.blit(tile(15), tx * 16, 16); scene.blit(tile(3), tx * 16, 16); }
  scene.blit(tile(5), 160, 16);
  scene.blit(tile(9), 224, 48); scene.blit(tile(9), 224, 64);
  scene.blit(tile(13), 112, 80); scene.blit(tile(13), 128, 80); scene.blit(tile(14), 16, 80);
  scene.blit(tile(7), 192, 80);
  const frameOf = (k, idx) => { const f = new Canvas(FW, FH); for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const p = sheets[k].get(idx * FW + x, y); f.set(x, y, p, p[3]); } return f; };
  const shadow = (x, y) => { for (let dx = -5; dx <= 5; dx++) for (let dy = -1; dy <= 1; dy++) { if (Math.abs(dx) === 5 && dy) continue; scene.blend(x + dx, y + dy, rgb('ink'), 0.35); } };
  const place = [['ti_sao', 2, 20, 50], ['hai_lo', 14, 52, 46], ['thay_khai', 8, 84, 48], ['ut_ren', 18, 150, 44], ['guard', 12, 200, 40], ['suspect', 18, 120, 56]];
  for (const [k, f, x, y] of place) { shadow(x + 8, y + 23); scene.blit(frameOf(k, f), x, y); }
  quantise(scene);
  const scenePv = new Canvas(SW * 2 + 4, SH, rgb('paper'));
  scenePv.blit(scene, 0, 0); scenePv.blit(grayscale(scene), SW + 4, 0);
  scenePv.scaled(3).save(path.join(PREVIEW, 'm1-scene.png'));

  // ---- preview 3: tiles + HUD pieces (x4 native) and colour-blind check
  // M1 preview shows only the 16 M1 frames (M2 frames: docs/preview/m2-tiles.png via generate-m2-tiles.mjs)
  const ui = new Canvas(Math.max(16 * tiles.m1Count, RING_W * RING_FRAMES.length, 16 * lamp.frames) + 8, 132, rgb('paper'));
  ui.blit(sub(tiles.sheet, 0, 0, 16 * tiles.m1Count, 16), 4, 4);
  ui.blit(lamp.sheet, 4, 26);
  ui.blit(ring.sheet, 4, 54);
  const pvLamp = [[0], [1], [2], [2, 'red'], [0], [3, 'gold'], [3, 'gold'], [3, 'gold'], [3]];
  pvLamp.forEach(([lv, t], i) => ui.blit(oilLamp(lv, 0, t || 'normal'), 4 + i * RING_W + RING_LAMP_X + 2, 54 + 4));
  ui.blit(zones, 4, 82);
  ui.blit(grayscale(zones), 40, 82);
  ui.blit(deutan(zones), 76, 82);
  ui.blit(grayscale(sub(ui, 0, 54, ui.w, 26)), 0, 100);
  ui.scaled(4).save(path.join(PREVIEW, 'm1-tiles-ui.png'));

  // ---- preview 4: HUD mock at UI scale (1:1 on 960x540) — lamp x2 + ring x2 + badge, all meter states + zone line
  const hud = new Canvas(612, 342, rgb('shadow'));
  const x2 = (c) => c.scaled(2);
  const paperBox = (x, y, w, h) => { hud.fillRect(x, y, w, h, rgb('ink')); hud.fillRect(x + 1, y + 1, w - 2, h - 2, rgb('paper')); };
  const STATES = [ // ring frame, lamp level, tint, badge (0/1) or -1, caption
    [0, 0, 'normal', -1, 'Trần: im'],
    [1, 1, 'normal', 0, 'Trần: thầm'],
    [2, 2, 'normal', 1, 'Trần: nói'],
    [5, 3, 'gold', -1, 'Vượt, an toàn'],
    [3, 2, 'red', -1, 'Nguy!'],
    [6, 3, 'gold', -1, 'Pháo liền'],
    [2, 3, 'normal', -1, 'V3 thường'],
    [3, 3, 'red', -1, 'V3 nguy!'],
    [8, 3, 'normal', -1, 'Trần V3 (dev)'],
  ];
  STATES.forEach(([rf, lv, t, bd, cap], i) => {
    const bx = 8 + (i % 3) * 200, by = 8 + Math.floor(i / 3) * 70;
    paperBox(bx, by, 194, 62);
    hud.blit(x2(sub(ring.sheet, rf * RING_W, 0, RING_W, RING_H)), bx + 2, by + 7);
    hud.blit(x2(oilLamp(lv, 0, t)), bx + 2 + (RING_LAMP_X + 2) * 2, by + 7 + 8);
    if (bd >= 0) hud.blit(sub(badge, bd * BADGE_W, 0, BADGE_W, BADGE_H), bx + 110, by + 6);
    drawText(hud, cap, bx + 110, by + 34, rgb(t === 'red' ? 'tetRed' : 'ink'));
  });
  const zl = [['Xưởng rèn · Hợp lệ', 'paper', 0], ['Hành lang VP · Khả nghi', 'maiGold', 1], ['Kho · Cấm', 'tetRed', 2]];
  zl.forEach(([label, bg, ic], i) => {
    const y = 230 + i * 34;
    const text = `Khu của bạn: ${label}`;
    const w = measure(text) + 36;
    hud.fillRect(8, y, w, 26, rgb('ink'));
    hud.fillRect(9, y + 1, w - 2, 24, rgb(bg));
    hud.blit(x2(sub(zones, ic * 10, 0, 10, 10)), 13, y + 3);
    drawText(hud, text, 38, y + 4, rgb(ic === 2 ? 'paper' : 'ink'));
  });
  const hudPv = new Canvas(hud.w, hud.h * 2 + 8, rgb('paper'));
  hudPv.blit(hud, 0, 0); hudPv.blit(deutan(grayscale(hud)), 0, hud.h + 8);
  hudPv.scaled(2).save(path.join(PREVIEW, 'm1-hud.png'));
  hud.save(path.join(PREVIEW, 'm1-hud-1x.png'));

  console.log('sprites:', keys.map((k) => `${k}(${animsJson[k].frames})`).join(' '));
  console.log(`tiles: ${tiles.count} (M1 ${tiles.m1Count} + M2 ${tiles.count - tiles.m1Count}) · oil-lamp: ${lamp.frames} · lamp-ring: ${ring.frames} · mask-badge: 2 · zone-icons: 3`);
}
function sub(src, x0, y0, w, h) {
  const c = new Canvas(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c.set(x, y, src.get(x0 + x, y0 + y), src.get(x0 + x, y0 + y)[3]);
  return c;
}

// Run only when executed directly (generate-m2-tiles.mjs imports buildTileset without side effects).
const isMain = process.argv[1] && path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isMain) {
  main();
  // `npm run assets` runs only this file → chain the later scripts so it always yields the FULL set:
  // generate-m1-extra rewrites ui/mask-badge.png with the 3rd frame "che −3" (this file only draws 2),
  // generate-m2-tiles writes tiles/prison-frames.json + docs/preview/m2-tiles.png; generate-m2-chars / generate-m2-props
  // (T-054 phần 2) only write NEW files (sprites/*_m2 etc., tiles/prison-m2.png, props/, vfx/). No top-level await (import cycle).
  import('./generate-m1-extra.mjs').then(() => import('./generate-m2-tiles.mjs'))
    .then(() => import('./generate-m2-chars.mjs')).then(() => import('./generate-m2-props.mjs')).catch((e) => { console.error(e); process.exitCode = 1; });
}
