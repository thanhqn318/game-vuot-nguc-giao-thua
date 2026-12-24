// M2 tiles & props for the `full` map (K4 bãi lạch, tường biển, mái thấp, chòi gác...).
// Library only: generate-m1-assets.mjs#buildTileset() appends these frames AFTER the 16 M1 frames of
// `tiles-prison`, so M1 frame indices 0–15 never move. Preview: node scripts/art/generate-m2-tiles.mjs
//
// Rules (docs/art-style.md §4–5):
//  - ground tiles, walls, trees, shrine, rock: NO ink outline (background) — edges in darker same-hue colours.
//  - things you act on (hook point, coracle) or structures that behave like doors keep ink on outer/bottom edges.
//  - trees sit on sand: every tree/shrine/rock frame is pre-composited on the sand tile (one image per map cell).
//  - frames marked `overlay: true` have a transparent background and are drawn as sprites (like the crate, frame 7).
import { Canvas, spriteToCanvas, hexToRgb } from './png.mjs';
import { CHARS, HEX, PALETTE } from './palette.mjs';

const rgb = (k) => hexToRgb(HEX[k]);
const spr = (rows, name) => spriteToCanvas(rows, CHARS, name);
const rng = (seed) => { let s = seed; return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); };

export const M2_FIRST_FRAME = 16;

const PAL_RGB = PALETTE.map(([, , hex]) => hexToRgb(hex));
export function quantise(c) {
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
  return c;
}
const over = (bg, fg) => { const c = new Canvas(bg.w, bg.h); c.blit(bg, 0, 0); c.blit(fg, 0, 0); return c; };
const flipX = (rows) => rows.map((r) => [...r].reverse().join(''));

// ------------------------------------------------------------------ sand (cát bãi lạch)
// Pale warm plaster base so khaki soldiers (darker, outlined) and the dark tree silhouettes pop.
function sand(seed, { ripples = false, wetTop = false } = {}) {
  const c = new Canvas(16, 16, rgb('plaster'));
  const r = rng(seed);
  for (let i = 0; i < 12; i++) c.set(Math.floor(r() * 16), Math.floor(r() * 16), rgb('stoneLight'));
  for (let i = 0; i < 3; i++) c.set(Math.floor(r() * 16), Math.floor(r() * 16), rgb('stone'));
  if (ripples) {
    // two short wind ripples (gợn gió), each a shallow arc of stoneLight
    const arc = [0, 0, -1, -1, -1, -1, 0, 0];
    for (const [x0, y0] of [[1, 5], [8, 11]]) arc.forEach((dy, i) => c.set((x0 + i) % 16, y0 + dy, rgb('stoneLight')));
    for (const [x0, y0] of [[10, 3]]) arc.slice(1, 6).forEach((dy, i) => c.set((x0 + i) % 16, y0 + dy, rgb('stoneLight')));
  }
  if (wetTop) {
    // wet band at the top (meets water_shore foam). Irregular lower edge, tileable horizontally.
    const depth = [2, 2, 3, 3, 3, 2, 2, 1, 1, 2, 2, 3, 2, 2, 1, 1];
    for (let x = 0; x < 16; x++) {
      for (let y = 0; y < depth[x]; y++) c.set(x, y, rgb('stone'));
      c.set(x, depth[x], rgb('stoneLight'));
    }
    c.set(5, 0, rgb('stoneLight')); c.set(12, 1, rgb('stoneLight'));
  }
  return c;
}

// ------------------------------------------------------------------ water (nước lạch), 4-frame loop
// Bands of crests drift left/right 4 px per frame → frame 4 == frame 0 (seamless, tileable both axes).
function water(frame, { shore = false } = {}) {
  const c = new Canvas(16, 16, rgb('night'));
  const bands = [
    { y: 1, phase: 2, dir: 1, len: 4, len2: 2 },
    { y: 5, phase: 11, dir: -1, len: 3, len2: 2 },
    { y: 9, phase: 6, dir: 1, len: 5, len2: 1 },
    { y: 13, phase: 14, dir: -1, len: 3, len2: 2 },
  ];
  for (const b of bands) {
    if (shore && b.y >= 9) continue;
    const off = (b.phase + b.dir * frame * 4 + 64) % 16;
    for (let i = -1; i < b.len + 1; i++) c.set((off + i + 16) % 16, b.y + 1, rgb('ironDark'));
    for (let i = 0; i < b.len; i++) c.set((off + i) % 16, b.y, rgb('iron'));
    const off2 = (off + 8) % 16;
    for (let i = 0; i < b.len2; i++) c.set((off2 + i) % 16, b.y + 1, rgb('ironDark'));
  }
  // one blinking glint per frame
  const glints = [[12, 3], [4, 11], [9, 7], [1, 15]];
  const [gx, gy] = glints[frame];
  if (!(shore && gy >= 9)) c.set(gx, gy, rgb('stoneLight'));
  if (shore) {
    // foam front laps in and out: 12 → 11 → 12 → 13 (rows), wavy edge drifts with the frame
    const front = 11 + [1, 0, 1, 2][frame];
    const edge = [0, 0, 1, 1, 0, -1, -1, 0, 0, 1, 0, 0, -1, 0, 1, 1];
    for (let x = 0; x < 16; x++) {
      const top = front + edge[(x + frame * 4) % 16];
      c.set(x, top - 1, rgb('ironDark'));
      for (let y = top; y < 16; y++) {
        let k = 'stone'; // wet sand under the wash
        if (y === top) k = (x + frame) % 5 === 0 ? 'stoneLight' : 'plaster';
        else if (y === top + 1) k = (x + frame) % 3 === 0 ? 'plaster' : 'stoneLight';
        c.set(x, y, rgb(k));
      }
    }
  }
  return c;
}

// ------------------------------------------------------------------ trees (6 điểm W4). '.' = sand shows through
// Trees are drawn TALL (16×32, phi lao cao 16×48). The bottom 16 rows become the map tile (composited on sand, the cell
// that is solid in the grid); the rows above become transparent `*_top` / `*_crown` overlay frames for the cell(s) above.
// Without the overlays the base tiles still read (bare trunk leaving the tile = cut; spire = tall casuarina).
//
// Phi lao CỤT NGỌN: tall bare trunk, broken top (dark spikes + fresh ochre wood in the notch), drooping needle tufts.
// Three variants differ only in break shape and tuft placement — none may look "special" (W4 answer is #3).
const CASUARINA_CUT_A = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '......8.........',
  '......8L.8......',
  '......8Lo8......',
  '......8Ll8......',
  '...8..8Ll8......',
  '..vV8.8Ll8......',
  '.vVvv88Ll8......',
  '.vVvVv8Ll8......',
  '.v.v.v8Ll8......',
  '.v.v..8Ll8......',
  '...v..8Ll8......',
  '......8Ll8......',
  '......8Ll8..8...',
  '......8Ll888vV..',
  '......8Ll8.vVvv.',
  '......8Ll8vVvVvv',
  '......8Ll8v.v.v.',
  '...8..8Ll8v.v.v.',
  '..8V..8Ll8......',
  '.vVv888Ll8......',
  'vVvVv.8Ll8......',
  'v.v.v.8Ll8......',
  'v.v.v.8Ll8......',
  '......8Ll8......',
  '.....88Ll88.....',
  '...5588ll8855...',
  '....55555555....',
];
const CASUARINA_CUT_B = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.........8......',
  '......8..8......',
  '......8oL8......',
  '......8Ll8..8...',
  '......8Ll8.8Vv..',
  '......8Ll88vVvv.',
  '......8Ll8vVvVv.',
  '......8Ll8v.v.v.',
  '......8Ll8v.v...',
  '......8Ll8......',
  '......8Ll8......',
  '...8..8Ll8......',
  '..8V..8Ll8......',
  '.vVv888Ll8......',
  'vVvVv.8Ll8......',
  'v.v.v.8Ll8......',
  'v.v.v.8Ll8......',
  '......8Ll8..8...',
  '......8Ll8.8Vv..',
  '......8Ll88vVvv.',
  '......8Ll8vVvVv.',
  '......8Ll8v.v.v.',
  '......8Ll8v.v...',
  '.....88Ll88.....',
  '...5588ll8855...',
  '....55555555....',
];
const CASUARINA_CUT_C = [
  '................',
  '................',
  '................',
  '................',
  '.......8........',
  '......8L8.8.....',
  '......8Lo88.....',
  '......8Ll8......',
  '......8Ll8......',
  '......8Ll8......',
  '......8Ll8......',
  '...8..8Ll8......',
  '..8Vv.8Ll8......',
  '.vVvv88Ll8......',
  'vVvVv.8Ll8......',
  'v.v.v.8Ll8......',
  'v.v...8Ll8......',
  '......8Ll8..8...',
  '......8Ll8.8V...',
  '......8Ll88vVv..',
  '......8Ll8vVvVv.',
  '......8Ll8v.v.v.',
  '......8Ll8v.v...',
  '...8..8Ll8......',
  '.vVv888Ll8......',
  'vVvVv.8Ll8......',
  'v.v.v.8Ll8......',
  '......8Ll8......',
  '......8Ll8......',
  '.....88Ll88.....',
  '...5588ll8855...',
  '....55555555....',
];
// Phi lao CAO: a slender spire 3 tiles high, tiers of drooping needles, highlights on the upper-left.
const CASUARINA_TALL = [
  '................',
  '................',
  '................',
  '.......v........',
  '.......v........',
  '.......vv.......',
  '......vVv.......',
  '.......Vv.......',
  '......vVvv......',
  '.....v.Vv.v.....',
  '......vVvv......',
  '......VvVv......',
  '.....vVvvVv.....',
  '.....v.vv.v.....',
  '......vVvv......',
  '.....vVvVvv.....',
  '.....VvvVvv.....',
  '....vVvVvvVv....',
  '....v.vVv.v.v...',
  '.....vVvvVv.....',
  '....vVvVvvvv....',
  '....VvvVvVvv....',
  '...vVvVvvvVvv...',
  '...v.vVv.vv.v...',
  '....vVvvVvvv....',
  '...vVvVvvVvvv...',
  '...VvvVvVvvVv...',
  '..vVvVvvvVvvVv..',
  '..v.v.vVv.vv.v..',
  '...vVvvVvvVvvv..',
  '..vVvVvvVvvvVvv.',
  '..VvvVvVvvVvvVv.',
  '.vVvVvvvVvvVvvv.',
  '.v.v.vVv.v.vv.v.',
  '..vVvvVvvVvvVvv.',
  '.vVvVvvVvvvVvvv.',
  '.VvvVvVvvVvvVvvv',
  'vVvVvvvVvvVvvVvv',
  'v.v.v.vv8vv.v.v.',
  'v.v.v..8l8.v.v.v',
  '.......8L8......',
  '.......8Ll8.....',
  '......88Ll8.....',
  '......8Lll8.....',
  '.....88Lll88....',
  '....8l8Lll8l8...',
  '...5588ll88555..',
  '....5555555555..',
];
// Dứa dại: low fan of spiky strap leaves on stilt roots, orange fruit head in the middle (tips reach the cell above).
const PANDANUS = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '......v.........',
  '..v...v....v....',
  '...v..V...v.....',
  '...Vv.V..vV...v.',
  'v...Vv.V.V...vV.',
  '.v...VvVvV..vV..',
  '..vV..vVVv.vV...',
  '....vVvVVvVv..vv',
  '.vv..vVvVvvVv...',
  'vVvv.VvVVvVv.vvv',
  '...vVvVoLvVvv...',
  '..vv.vVoLooVv...',
  '.v..vvoooo8vv.v.',
  '...v..vo8vv..v..',
  '......8l8.......',
  '.....8.l.8......',
  '....8..l..8.....',
  '...8...l...8....',
  '...5555555555...',
  '....55555555....',
];
// Bàng già (lá đỏ mùa đông): three flat tiers on horizontal branches, red-brown/ochre leaves with some green left,
// thick rough trunk with spreading roots.
const BANG = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '......RoR.......',
  '....RoRRvRR.....',
  '...RLoRRvRRoR...',
  '....8R88R8RR8...',
  '.......8l.......',
  '...RoRR8lvRRo...',
  '.RRLoRRvlRRoRvR.',
  'RoRvRRRolRRvRRoR',
  '.8R88RR88RR8R88.',
  '...8...8l8..8...',
  '..oRvR.8lRRvRo..',
  '.RLoRRvR8RRoRvRR',
  'RoRvVRRRlRRvRRoR',
  'RRvRRoRRRRvRoRRR',
  '.88R88R8l8R88R8.',
  '...8..8lL8..8...',
  '......8lL8......',
  '......8Ll8......',
  '......8Ll8......',
  '......8lL8......',
  '......8Ll8......',
  '.....8lLl88.....',
  '.....8lLll8.....',
  '....8l8ll8l8....',
  '...8l8.ll8.l8...',
  '...5588ll8855...',
  '...5555555555...',
];
// ------------------------------------------------------------------ chòi gác cổng phụ `C` (on the sea-wall row)
// Wooden sentry box with a gable roof, dark inside (Bảy Thận stands in it). Corners show the wall cap.
const GUARD_HUT = [
  '.......88.......',
  '.....88LL88.....',
  '...88LLLlll88...',
  '.88LLLllllll188.',
  '8LLLlllllllllll8',
  '8888888888888888',
  'Ll82222222222l8L',
  'Ll82222222222l8l',
  'Ll8m22222222ml8l',
  'Ll8m22222222ml8l',
  'Ll8m22222222ml8l',
  'Ll8mmmmmmmmmml8l',
  'Ll8m88888888ml8l',
  'Ll8m22222222ml8l',
  'L8888888888888l8',
  '8888888888888888',
].map((r) => r.replace('1', 'l'));

// ------------------------------------------------------------------ bệ đèn pha (22,7): lamp drum on a brick plinth
function searchlight(lit) {
  // Big round lens on a U-yoke (reads as "đèn pha" at once; the runtime beam shows where it points).
  // Ink outline: it is the danger source, not scenery. Lit = flame core + maiGold ring; off = dull iron glass.
  const [c0, c1, c2] = lit ? ['F', 'F', 'Y'] : ['I', 'i', 'i'];
  const rows = [
    '.....kkkkkk.....',
    '....kiIIIIik....',
    '...kiIAAAAIik...',
    '..kkIABBBBAIkk..',
    '..kiIABBBBAIik..',
    '..kiIABBBBCIik..',
    '..kkIACCCCCIkk..',
    '...kiIIIIIIik...',
    '....kiiiiiik....',
    '..4444kiik4444..',
    '..5444444444m4..',
    '..4m444m444m4m..',
    '..mmmmmmmmmmmm..',
    '..44m444m444m4..',
    '..222222222222..',
    '.55555555555555.',
  ];
  return rows.map((r) => r.replace(/A/g, c2).replace(/B/g, c0).replace(/C/g, c1 === 'F' ? 'Y' : 'i'));
}

// ------------------------------------------------------------------ mái ngói (mái thấp / mái xưởng) — walkable roof
// Weathered grey ngói âm dương with a few old terracotta tiles; darker & striped vs the stoneLight floor so
// "đang đứng trên mái" reads at once. Kept grey (not brick red) so Út's brick headscarf still pops.
function roof(slopeEast, seed) {
  // Shingle courses (ngói vảy): 4×4 tiles with a rounded dark lower edge, alternate courses offset by 2.
  // slopeEast = courses run in columns and the rounded edge faces east (mái thấp drains toward the yard).
  const c = new Canvas(16, 16);
  const r = rng(seed);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const u = slopeEast ? y : x; // across the slope
    const v = slopeEast ? x : y; // down the slope
    const course = Math.floor(v / 4);
    const lu = (u + (course % 2) * 2) % 4, lv = v % 4;
    let k = 'stone';
    if (lv === 3) k = lu === 1 || lu === 2 ? 'stoneDark' : 'shadow';
    else if (lu === 3) k = 'stoneDark';
    else if (lv === 0 && lu === 0) k = 'stoneLight';
    c.set(x, y, rgb(k));
  }
  // rêu phong: two moss specks (no red accents: a repeated red pixel turns into a dotted grid across a roof)
  for (let i = 0; i < 2; i++) { const x = Math.floor(r() * 16), y = Math.floor(r() * 16); if (c.get(x, y)[0] === hexToRgb(HEX.stone)[0]) c.set(x, y, rgb('leafDark')); }
  return c;
}

// ------------------------------------------------------------------ chỗ tụt (19,20): roof edge → firewood steps → water jar
// Left 5 columns = roof; then the eave; right part = yard with a stepped woodpile and a lu nước (water jar).
const ROOF_DROP_FG = [
  '.....28888......',
  '.....2LLLLLo8...',
  '.....2llllll8...',
  '.....28888888...',
  '.....2.8LLLLLo8.',
  '.....2.8llllll8.',
  '.....2.88888888.',
  '.....2..8LLLLLo8',
  '.....2..8llllll8',
  '.....2..88888888',
  '.....2..........',
  '.....2...8dddd8.',
  '.....2..8dnnnId8',
  '.....2..8dnnnnd8',
  '.....2..88dddd88',
  '.....2....8888..',
];

// ------------------------------------------------------------------ miếu nhỏ (13–14, 3–4): 32×32 → 4 tiles
// Small coastal shrine (miếu thờ của dân chài): terracotta roof with up-curled ridge ends and a pearl,
// lime-washed walls, dark niche with an incense bowl and one glowing stick, stone plinth + steps.
// Painted on a char grid (easier to keep symmetric than 32 hand-typed rows).
function paintGrid(w, h) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  const api = {
    px: (x, y, ch) => { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = ch; },
    rect: (x, y, rw, rh, ch) => { for (let yy = y; yy < y + rh; yy++) for (let xx = x; xx < x + rw; xx++) api.px(xx, yy, ch); },
    rows: () => g.map((r) => r.join('')),
  };
  return api;
}
function shrineRows() {
  const p = paintGrid(32, 32);
  // ridge (bờ nóc) with up-curled ends (đầu đao) and a pearl (ngọc) in the middle
  p.rect(3, 3, 26, 1, '6'); p.rect(4, 4, 24, 1, '5');
  p.px(1, 1, '6'); p.px(2, 2, '6'); p.px(1, 2, '5');
  p.px(30, 1, '6'); p.px(29, 2, '6'); p.px(30, 2, '5');
  p.px(15, 1, 'o'); p.px(16, 1, 'o'); p.px(15, 2, 'o'); p.px(16, 2, 'o'); p.px(14, 2, '6'); p.px(17, 2, '6'); p.px(15, 0, 'L');
  // terracotta roof, tile channels running toward the viewer; sunlit upper rows, shaded right edge
  const span = [[5, 4, 24], [6, 4, 24], [7, 3, 26], [8, 3, 26], [9, 2, 28], [10, 2, 28], [11, 2, 28]];
  for (const [y, x0, w] of span) for (let x = x0; x < x0 + w; x++) {
    let ch = (x % 3 === 2) ? '8' : (y <= 7 && x % 3 === 0 ? 'r' : 'R');
    if (x >= x0 + w - 2) ch = '8';
    p.px(x, y, ch);
  }
  p.rect(2, 12, 28, 1, '8'); // eave board
  p.rect(4, 13, 24, 1, '2'); // shadow under the eave
  // facade: lime-washed walls, two wooden columns, open dark porch with altar
  // walls one step darker than the sand (stoneLight) so the building separates from the beach; lit top edge
  p.rect(4, 14, 24, 12, '5'); p.rect(4, 14, 24, 1, '6'); p.rect(4, 14, 1, 12, '6');
  p.rect(3, 14, 1, 12, '4'); p.rect(27, 14, 1, 12, '4'); p.rect(28, 14, 1, 12, 'm');
  p.rect(4, 23, 3, 3, '4'); p.rect(25, 23, 2, 3, '4'); // weathered wall foot
  p.rect(9, 15, 14, 11, '2'); // porch (dark)
  p.rect(9, 15, 14, 2, 'm'); // back wall top, a touch lighter
  for (const cx of [7, 23]) { p.rect(cx, 14, 1, 12, 'L'); p.rect(cx + 1, 14, 1, 12, 'l'); p.px(cx, 25, '8'); p.px(cx + 1, 25, '8'); }
  p.rect(7, 14, 18, 1, '8'); // lintel
  p.rect(11, 15, 10, 2, '8'); for (const x of [12, 14, 17, 19]) p.px(x, 15, 'o'); // plaque (hoành phi)
  // altar table + incense bowl + three sticks, one glowing tip
  p.rect(11, 21, 10, 1, 'L'); p.rect(11, 22, 10, 1, 'l'); p.px(11, 23, '8'); p.px(20, 23, '8'); p.px(11, 24, '8'); p.px(20, 24, '8');
  p.rect(13, 19, 6, 1, 'o'); p.rect(14, 20, 4, 1, 'o');
  for (const x of [14, 16, 17]) { p.px(x, 17, 'R'); p.px(x, 18, 'R'); }
  p.px(16, 17, 'Y'); p.px(14, 17, 'L'); p.px(17, 17, 'L');
  // plinth + steps
  p.rect(3, 26, 26, 1, '5'); p.rect(3, 27, 26, 1, '4'); p.rect(3, 28, 26, 1, 'm'); p.rect(29, 26, 1, 3, 'm');
  for (const x of [8, 14, 20, 26]) p.px(x, 27, 'm');
  p.rect(12, 27, 8, 1, '5'); p.rect(12, 28, 8, 1, '4'); p.rect(11, 29, 10, 1, '5'); p.rect(11, 30, 10, 1, 'm');
  p.rect(4, 29, 7, 1, '5'); p.rect(21, 29, 8, 1, '5'); p.rect(6, 30, 5, 1, '5'); p.rect(21, 30, 5, 1, '5');
  return p.rows();
}
const SHRINE = shrineRows();

// ------------------------------------------------------------------ mô đá (27,4) — rock mound (solid, hides you from the lamp)
const ROCK_MOUND = [
  '................',
  '................',
  '.....5655.......',
  '....565544......',
  '...5654444m.....',
  '...5544444m.55..',
  '..55444m444m564.',
  '..5444mm44m56444',
  '.5654444mmm5444m',
  '.5544444m5544m4m',
  '.544m444m544mm4m',
  '.44mm44mm444m4mm',
  '..mmmmmm2mmmmmm.',
  '...2222222222...',
  '...5555555555...',
  '................',
];

// ------------------------------------------------------------------ trụ cổng (31,7) — square gate pillar on the beach
const GATE_PILLAR = [
  '...6666666666...',
  '..666666666665..',
  '..555555555555m.',
  '...2222222222m..',
  '...54444m44444..',
  '...44444m4444m..',
  '...mmmmmmmmmmm..',
  '...4m44444m44m..',
  '...4m44444m44m..',
  '...mmmmmmmmmmm..',
  '...54444m4444m..',
  '...44444m4444m..',
  '...mmmmmmmmmmm..',
  '...4444m44444m..',
  '..522222222222m.',
  '..555555555555..',
];

// ------------------------------------------------------------------ wall variants (start from the M1 wall face)
const WALL_FACE = [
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
const VENT = [ // = M1 frame 6 (ô thoáng)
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
// Ô thoáng buồng nam đóng ván (đêm 30, D19): two planks nailed over the vent. Not interactable → no paper corners.
const VENT_BOARDS = [
  '................',
  '................',
  '.8888888888888..',
  '.LLLLLLLLLLLLLL8',
  '.LiLlllllllliLl8',
  '.llllllllllllll8',
  '.88888888888888.',
  '................',
  '.8888888888888..',
  '.LLLLLLLLLLLLLL8',
  '.LiLlllllllliLl8',
  '.llllllllllllll8',
  '.88888888888888.',
  '................',
  '................',
  '................',
];
// Điểm móc dây (45,8) on the sea wall: an iron ring-bolt on the cap (interactable → ink outline).
const HOOK_FG = [
  '......kkkk......',
  '.....kIiiIk.....',
  '....kIk66kik....',
  '....kik66kik....',
  '.....kIiik......',
  '....kkiiiikk....',
  '....kmmmmmmk....',
  '.....kkkkkk.....',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
];
// …with the grapple rope already fastened, running over the cap to the beach side (after "móc dây").
const HOOK_ROPE_FG = [
  '......kLok......',
  '.....kILoIk.....',
  '....kIkoLkik....',
  '....kikLokik....',
  '.....kIoLk......',
  '....kkiiiikk....',
  '....kmmmmmmk....',
  '.....kkkkkk.....',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
];

// ------------------------------------------------------------------ props with transparent background (overlay)
// Thúng chai (coracle) beached right side up, paddle across — interactable (lên thúng) → ink outline.
const CORACLE = [
  '................',
  '................',
  '................',
  '.....kkkkkk.....',
  '...kkoLoLoLokk..',
  '..koLo88888LoLk.',
  '.koL8822222888ok',
  '.kL822222222228k',
  'kLo82LLLLLLLL28k',
  'kLo822222222228k',
  '.koo8822222888ok',
  '.kooLooo8888oook',
  '..kkooLoLoLookk.',
  '....kkkkkkkkk...',
  '.....2222222....',
  '................',
];
// Đốm đèn ghe ngoài lạch (D5): a far fishing boat, just a hull sliver + mast + lantern. a/b flicker, off = tắt.
// Scenery → no ink; the hull barely separates from the night water on purpose: the light is the point.
function boatLight(state) {
  const lamp = state === 'off'
    ? ['................', '................', '......m.........']
    : state === 'a'
      ? ['......o.........', '.....oYo........', '......F.........']
      : ['.....o.o........', '......Y.........', '.....oFo........'];
  return [
    '................',
    '................',
    '................',
    '................',
    '................',
    lamp[0],
    lamp[1],
    lamp[2],
    '......2.........',
    '......2.........',
    '......2.........',
    '..mmmmmmmmmm....',
    '...22222222.....',
    '................',
    '................',
    '................',
  ];
}

// ------------------------------------------------------------------ assembly
/**
 * Returns the M2 tile list IN FRAME ORDER (frame = M2_FIRST_FRAME + index).
 * Each entry: { key, label, canvas, overlay? }.
 */
export function buildM2Tiles() {
  const sandA = sand(101);
  const sandB = sand(202, { ripples: true });
  const sandShore = sand(303, { wetTop: true });
  const onSand = (rows, name, bg = sandA) => over(bg, spr(rows, name));
  const wall = spr(WALL_FACE, 'wall');
  const list = [];
  const add = (key, label, canvas, extra = {}) => list.push({ key, label, canvas, ...extra });

  add('sand', 'Cát bãi lạch', sandA);
  add('sand_b', 'Cát bãi lạch (gợn gió)', sandB);
  add('sand_shore', 'Cát ướt mép nước', sandShore);
  for (let f = 0; f < 4; f++) add(`water_${f}`, `Nước lạch ${f}`, water(f));
  for (let f = 0; f < 4; f++) add(`water_shore_${f}`, `Sóng vỗ bờ ${f}`, water(f, { shore: true }));
  // tall sprites → base tile (bottom 16 rows on sand) + transparent top overlays (cells above)
  const trees = [
    ['casuarina_cut_a', 'Phi lao cụt ngọn A', CASUARINA_CUT_A, sandA],
    ['casuarina_cut_b', 'Phi lao cụt ngọn B', CASUARINA_CUT_B, sandB],
    ['casuarina_cut_c', 'Phi lao cụt ngọn C', CASUARINA_CUT_C, sandA],
    ['casuarina_tall', 'Phi lao cao', CASUARINA_TALL, sandA],
    ['pandanus', 'Bụi dứa dại', PANDANUS, sandB],
    ['bang', 'Bàng già', BANG, sandA],
  ];
  const tops = [];
  for (const [key, label, rows, bg] of trees) {
    const n = rows.length / 16;
    const slice = (k) => rows.slice(k * 16, k * 16 + 16);
    add(key, label, onSand(slice(n - 1), key, bg));
    if (n >= 2) tops.push([`${key}_top`, `${label} (ô trên, overlay)`, slice(n - 2)]);
    if (n >= 3) tops.push([`${key}_crown`, `${label} (ô trên nữa, overlay)`, slice(n - 3)]);
  }
  add('guard_hut', 'Chòi gác cổng phụ', over(wall, spr(GUARD_HUT, 'hut')));
  add('searchlight_on', 'Bệ đèn pha (sáng)', onSand(searchlight(true), 'slOn'));
  add('searchlight_off', 'Bệ đèn pha (tắt)', onSand(searchlight(false), 'slOff'));
  const roofH = roof(true, 7);
  add('roof_h', 'Mái ngói (dốc ngang)', roofH);
  add('roof_v', 'Mái ngói (dốc dọc)', roof(false, 9));
  const dropBg = new Canvas(16, 16);
  const yard = (() => { // = M1 dirtYard(11)
    const c = new Canvas(16, 16, rgb('stone'));
    const r = rng(11);
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(r() * 16), y = Math.floor(r() * 16);
      const k = r() < 0.5 ? 'stoneDark' : 'stoneLight';
      c.set(x, y, rgb(k));
      if (k === 'stoneLight') c.set((x + 1) % 16, y, rgb('stoneDark'));
    }
    return c;
  })();
  dropBg.blit(yard, 0, 0);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 5; x++) dropBg.set(x, y, roofH.get(x, y));
  add('roof_drop', 'Chỗ tụt mái thấp (củi + lu nước)', over(dropBg, spr(ROOF_DROP_FG, 'drop')));
  const shrineBig = new Canvas(32, 32);
  for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) shrineBig.blit(ty === 0 ? sandA : sandB, tx * 16, ty * 16);
  shrineBig.blit(spr(SHRINE, 'shrine'), 0, 0);
  const cut = (src, x0, y0) => { const c = new Canvas(16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) c.set(x, y, src.get(x0 + x, y0 + y)); return c; };
  add('shrine_tl', 'Miếu nhỏ (trên-trái)', cut(shrineBig, 0, 0));
  add('shrine_tr', 'Miếu nhỏ (trên-phải)', cut(shrineBig, 16, 0));
  add('shrine_bl', 'Miếu nhỏ (dưới-trái)', cut(shrineBig, 0, 16));
  add('shrine_br', 'Miếu nhỏ (dưới-phải)', cut(shrineBig, 16, 16));
  add('rock_mound', 'Mô đá', onSand(ROCK_MOUND, 'rock', sandB));
  add('vent_boarded', 'Ô thoáng đóng ván', over(spr(VENT, 'vent'), spr(VENT_BOARDS, 'boards')));
  add('wall_hook', 'Tường biển: điểm móc dây', over(wall, spr(HOOK_FG, 'hook')));
  add('wall_hook_rope', 'Tường biển: đã móc dây', over(wall, spr(HOOK_ROPE_FG, 'hookRope')));
  add('gate_pillar', 'Trụ cổng phụ', onSand(GATE_PILLAR, 'pillar'));
  for (const [key, label, rows] of tops) add(key, label, spr(rows, key), { overlay: true });
  add('coracle', 'Thúng chai (prop)', spr(CORACLE, 'coracle'), { overlay: true });
  add('boat_light_a', 'Đèn ghe ngoài lạch a (prop)', spr(boatLight('a'), 'boatA'), { overlay: true });
  add('boat_light_b', 'Đèn ghe ngoài lạch b (prop)', spr(boatLight('b'), 'boatB'), { overlay: true });
  add('boat_light_off', 'Đèn ghe tắt (prop)', spr(boatLight('off'), 'boatOff'), { overlay: true });
  return list;
}

/** key → frame index in `tiles-prison` (computed from buildM2Tiles order). */
export function m2FrameMap() {
  return Object.fromEntries(buildM2Tiles().map((t, i) => [t.key, M2_FIRST_FRAME + i]));
}
export { flipX };
