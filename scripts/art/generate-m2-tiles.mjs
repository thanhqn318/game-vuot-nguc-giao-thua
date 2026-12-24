// T-054 (phần 1): M2 tiles & props for the `full` map, appended to `tiles-prison` after the 16 M1 frames.
// Run: node scripts/art/generate-m2-tiles.mjs   (from games/vuot-nguc-giao-thua)
// Writes:
//   public/assets/tiles/prison.png          (same file generate-m1-assets.mjs writes: M1 frames 0–15 + M2 frames)
//   public/assets/tiles/prison-frames.json  (name → frame index for every frame + suggested placements on map `full`)
//   docs/preview/m2-tiles.png               (frame strip ×4 with indices, K4 day/night mock from the real grid ×2,
//                                            K1 low-roof strip, W4 trees close-up in colour + grey)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, hexToRgb } from './png.mjs';
import { HEX } from './palette.mjs';
import { buildSheet, FW, FH } from './m1-chars.mjs';
import { drawText, measure } from './font-vn.mjs';
import { buildTileset } from './generate-m1-assets.mjs';
import { buildM2Tiles, M2_FIRST_FRAME } from './m2-tiles.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'public', 'assets');
const PREVIEW = path.join(ROOT, 'docs', 'preview');
const rgb = (k) => hexToRgb(HEX[k]);

const M1_FRAMES = [
  'floor', 'yard', 'wall', 'bars', 'door_wood', 'door_iron', 'vent', 'crate', 'wall_low', 'wall_top',
  'floor_shadow', 'floor_b', 'yard_b', 'table', 'mat', 'cell_dark',
];

// ------------------------------------------------------------------ suggested placements on map `full`
// (render-only; the sim keeps reading TILE_DEFS). Coordinates in tiles, see docs/levels/k1-k4.md §2.1–2.2.
export const FULL_PLACEMENTS = {
  // 6 điểm W4 (FULL_DOCK_SPOTS index 0..5) — three cut variants are deliberately alike (no hint which is #3)
  '16,3': 'casuarina_cut_a', // #1 cụt ngọn gần miếu
  '19,3': 'casuarina_cut_b', // #2 cụt ngọn phía sáng đèn
  '7,3': 'casuarina_cut_c', // #3 cụt ngọn phía khuất đèn (thúng thật)
  '34,3': 'casuarina_tall', // #4 phi lao cao gần mép nước
  '11,4': 'pandanus', // #5 dứa dại sau miếu
  '3,4': 'bang', // #6 bàng già cạnh bến ghe
  '13,3': 'shrine_tl', '14,3': 'shrine_tr', '13,4': 'shrine_bl', '14,4': 'shrine_br',
  '27,4': 'rock_mound',
  '22,7': 'searchlight_on',
  '31,7': 'gate_pillar',
  '31,8': 'guard_hut',
  '45,8': 'wall_hook',
  '19,20': 'roof_drop',
};
// Transparent overlay frames for the cell(s) ABOVE each tree (draw after tiles, under actors: depth 2).
// The cells are walkable (lối tuần / cát / nước) — the overlay is only a picture, the sim never sees it.
export const FULL_OVERLAYS = {
  '16,2': 'casuarina_cut_a_top',
  '19,2': 'casuarina_cut_b_top',
  '7,2': 'casuarina_cut_c_top',
  '34,2': 'casuarina_tall_top',
  '34,1': 'casuarina_tall_crown',
  '11,3': 'pandanus_top',
  '3,3': 'bang_top',
};
export const FULL_REGIONS = [
  { note: 'Biển hàng 0', rect: { x: 0, y: 0, w: 80, h: 1 }, chars: ' ', frame: 'water_0', animate: 'water_0..water_3' },
  { note: 'Biển hàng 1 trên bãi (sóng vỗ)', rect: { x: 0, y: 1, w: 47, h: 1 }, chars: ' ', frame: 'water_shore_0', animate: 'water_shore_0..water_shore_3' },
  { note: 'Biển hàng 1 ngoài bãi', rect: { x: 47, y: 1, w: 33, h: 1 }, chars: ' ', frame: 'water_0', animate: 'water_0..water_3' },
  { note: 'Cát ướt mép nước', rect: { x: 1, y: 2, w: 45, h: 1 }, chars: ',', frame: 'sand_shore' },
  { note: 'Cát bãi lạch (xen sand/sand_b theo (x*7+y*3)%5==0 → sand_b)', rect: { x: 1, y: 3, w: 45, h: 5 }, chars: ',', frame: 'sand' },
  { note: 'Mái thấp', rect: { x: 16, y: 14, w: 3, h: 7 }, chars: '.', frame: 'roof_h' },
  { note: 'Mái xưởng', rect: { x: 41, y: 9, w: 5, h: 4 }, chars: '.', frame: 'roof_v' },
];
// Đêm 30 only (D19: ô thoáng buồng nam bị bít → đóng ván).
export const FULL_NIGHT30_PLACEMENTS = { '9,13': 'vent_boarded' };
// Cells whose picture follows game state (same cell, different frame).
export const FULL_STATE_FRAMES = {
  '45,8': { normal: 'wall_hook', grappled: 'wall_hook_rope', note: "grappled = đã móc dây (duong_ra === 'mai')" },
  '22,7': { normal: 'searchlight_on', off: 'searchlight_off', note: 'off = đèn pha không chạy (nếu có)' },
};
// Props drawn as sprites (like the crate): transparent frames, positions are suggestions for level-designer.
export const FULL_PROPS = [
  { key: 'coracle', at: { x: 8, y: 2 }, depth: 8, when: 'Đêm 30 từ 0:00 (night30.boatArriveSec) tới khi thúng rời', note: 'cạnh gốc #3 (7,3), phía nước' },
  { key: 'boat_light_a', alt: 'boat_light_b', off: 'boat_light_off', at: { x: 40, y: 0 }, depth: 2, fps: 3, when: 'Đêm 30 trước 0:00; khung off khi báo động trước 0:00 (D5)' },
];

function readFullGrid() {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'data', 'levelsFull.ts'), 'utf8');
  const start = src.indexOf('const GRID_FULL');
  const end = src.indexOf('];', start);
  return [...src.slice(start, end).matchAll(/^\s*'([^']*)',/gm)].map((m) => m[1]);
}

function main() {
  const tiles = buildTileset();
  if (tiles.m1Count !== 16) throw new Error(`M1 tile count changed: ${tiles.m1Count}`);
  tiles.sheet.save(path.join(OUT, 'tiles', 'prison.png'));
  const m2 = buildM2Tiles();
  const F = {};
  M1_FRAMES.forEach((k, i) => { F[k] = i; });
  m2.forEach((t, i) => { F[t.key] = M2_FIRST_FRAME + i; });
  fs.writeFileSync(path.join(OUT, 'tiles', 'prison-frames.json'), JSON.stringify({
    texture: 'tiles-prison', frameWidth: 16, frameHeight: 16, frames: F,
    overlayFrames: m2.filter((t) => t.overlay).map((t) => t.key),
    animations: { water: ['water_0', 'water_1', 'water_2', 'water_3'], water_shore: ['water_shore_0', 'water_shore_1', 'water_shore_2', 'water_shore_3'], boat_light: ['boat_light_a', 'boat_light_b'] },
    full: { placements: FULL_PLACEMENTS, overlays: FULL_OVERLAYS, regions: FULL_REGIONS, night30: FULL_NIGHT30_PLACEMENTS, stateFrames: FULL_STATE_FRAMES, props: FULL_PROPS },
  }, null, 2) + '\n');

  const frame = (i) => { const c = new Canvas(16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const p = tiles.sheet.get(i * 16 + x, y); c.set(x, y, p, p[3]); } return c; };
  const chars = {};
  for (const k of ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren', 'guard']) chars[k] = buildSheet(k).sheet;
  const charFrame = (k, idx, flip = false) => { const c = new Canvas(FW, FH); for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const p = chars[k].get(idx * FW + (flip ? FW - 1 - x : x), y); c.set(x, y, p, p[3]); } return c; };

  // ---------------------------------------------------------------- map mock (render rule = what the programmer wires)
  const grid = readFullGrid();
  const M1_CHAR = { ' ': 'wall', '.': 'floor', ',': 'yard', '#': 'wall', '=': 'bars', D: 'door_wood', d: 'door_wood', I: 'door_iron', i: 'door_iron', V: 'vent', _: 'wall_low', Y: 'casuarina_cut_a', C: 'guard_hut' };
  const inRect = (x, y, r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
  function artKey(x, y, waterFrame, night30) {
    const ch = grid[y]?.[x] ?? ' ';
    if (night30 && x === 9 && y === 13) return 'vent_boarded';
    if (FULL_PLACEMENTS[`${x},${y}`]) return FULL_PLACEMENTS[`${x},${y}`];
    for (const r of FULL_REGIONS) {
      if (!inRect(x, y, r.rect) || !r.chars.includes(ch)) continue;
      if (r.frame.startsWith('water')) return r.frame.replace('_0', `_${waterFrame}`);
      if (r.frame === 'sand' && (x * 7 + y * 3) % 5 === 0) return 'sand_b';
      return r.frame;
    }
    return M1_CHAR[ch] ?? 'wall';
  }
  function renderMap(x0, y0, w, h, { waterFrame = 0, night30 = false, actors = [], props = [] } = {}) {
    const env = new Canvas(w * 16, h * 16);
    for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) env.blit(frame(F[artKey(x0 + tx, y0 + ty, waterFrame, night30)]), tx * 16, ty * 16);
    for (const [pos, key] of Object.entries(FULL_OVERLAYS)) {
      const [ox, oy] = pos.split(',').map(Number);
      if (ox >= x0 && oy >= y0 && ox < x0 + w && oy < y0 + h) env.blit(frame(F[key]), (ox - x0) * 16, (oy - y0) * 16);
    }
    for (const [key, tx, ty] of props) env.blit(frame(F[key]), (tx - x0) * 16, (ty - y0) * 16);
    const act = new Canvas(w * 16, h * 16);
    for (const [k, idx, tx, ty, flip] of actors) {
      const px = (tx - x0) * 16, py = (ty - y0) * 16 + 12 - FH; // feet near the bottom of the tile
      for (let dx = -5; dx <= 5; dx++) for (let dy = -1; dy <= 1; dy++) { if (Math.abs(dx) === 5 && dy) continue; env.blend(px + 8 + dx, py + FH - 1 + dy, rgb('ink'), 0.35); }
      act.blit(charFrame(k, idx, flip), px, py);
    }
    return { env, act };
  }
  const mul = (c, m) => { const o = new Canvas(c.w, c.h); for (let i = 0; i < c.data.length; i += 4) { o.data[i] = c.data[i] * m[0]; o.data[i + 1] = c.data[i + 1] * m[1]; o.data[i + 2] = c.data[i + 2] * m[2]; o.data[i + 3] = c.data[i + 3]; } return o; };
  const grey = (c) => { const o = new Canvas(c.w, c.h); for (let i = 0; i < c.data.length; i += 4) { const v = Math.round(0.299 * c.data[i] + 0.587 * c.data[i + 1] + 0.114 * c.data[i + 2]); o.data[i] = o.data[i + 1] = o.data[i + 2] = v; o.data[i + 3] = c.data[i + 3]; } return o; };
  const compose = ({ env, act }, night, beam) => {
    const out = new Canvas(env.w, env.h);
    out.blit(night ? mul(env, [0.40, 0.44, 0.64]) : env, 0, 0);
    if (beam) { // searchlight wedge (flame 35%) from the lamp, like the runtime light layer
      const { cx, cy, angle, len, half } = beam;
      for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
        const dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy);
        if (d > len || d < 4) continue;
        let a = (Math.atan2(dy, dx) * 180) / Math.PI; if (a < 0) a += 360;
        let da = Math.abs(a - angle); if (da > 180) da = 360 - da;
        if (da <= half) out.blend(x, y, rgb('flame'), da > half - 1.5 ? 0.5 : 0.35);
      }
    }
    out.blit(night ? mul(act, [0.70, 0.72, 0.88]) : act, 0, 0);
    return out;
  };

  // K4: rows 0–13, cols 0–47
  const k4Actors = [['guard', 14, 25, 2], ['guard', 12, 9, 6, true], ['ti_sao', 0, 5, 4], ['hai_lo', 0, 43, 10], ['thay_khai', 6, 44, 11], ['guard', 0, 31, 8]];
  const k4Day = compose(renderMap(0, 0, 48, 14, { actors: k4Actors, props: [['boat_light_a', 40, 0]] }), false);
  const k4Night = compose(renderMap(0, 0, 48, 14, { waterFrame: 2, night30: true, actors: k4Actors, props: [['coracle', 8, 2], ['boat_light_b', 40, 0]] }), true,
    { cx: 22 * 16 + 8, cy: 7 * 16 + 4, angle: 235, len: 160, half: 9 });
  // K1 low roof: cols 12–24, rows 13–24
  const k1Actors = [['ut_ren', 12, 17, 16], ['hai_lo', 0, 18, 19], ['thay_khai', 12, 21, 20], ['guard', 0, 23, 17]];
  const k1 = renderMap(12, 13, 13, 12, { actors: k1Actors, night30: true });
  const k1Day = compose(k1, false);
  const k1Night = compose(k1, true);

  // ---------------------------------------------------------------- sheet layout
  const S = 4, PER_ROW = 18, CELL = 16 * S + 18;
  const rowsStrip = Math.ceil(m2.length / PER_ROW);
  const W = Math.max(k4Day.w * 2 + 16, PER_ROW * CELL + 16, 8 + (k1Day.w * 2 + 12) * 3 + 8 + 6 * 72 + 8);
  const stripH = rowsStrip * (16 * S + 62) + 30;
  const k4H = k4Day.h * 2;
  const bottomH = Math.max(k1Day.h * 2, 530) + 30;
  const H = stripH + (k4H + 30) * 2 + bottomH + 20;
  const pv = new Canvas(W, H, rgb('paper'));
  const ink = rgb('ink');
  drawText(pv, `T-054 · tiles-prison khung ${M2_FIRST_FRAME}–${M2_FIRST_FRAME + m2.length - 1} (M2). Khung 0–15 của M1 giữ nguyên. ×4`, 8, 4, ink);
  m2.forEach((t, i) => {
    const cx = 8 + (i % PER_ROW) * CELL, cy = 26 + Math.floor(i / PER_ROW) * (16 * S + 62);
    if (t.overlay) pv.fillRect(cx, cy, 16 * S, 16 * S, rgb('night'));
    pv.blit(t.canvas.scaled(S), cx, cy);
    drawText(pv, `${M2_FIRST_FRAME + i} ${t.overlay ? '(overlay)' : ''}`, cx, cy + 16 * S + 1, ink);
    // Vietnamese label wrapped to ≤ 2 lines of the cell width
    const words = t.label.replace(/, overlay\)/, ')').replace(/ \(prop\)/, '').split(' '); const lines = ['']; 
    for (const w of words) { const tryL = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${w}` : w; if (measure(tryL) <= CELL - 6 || !lines[lines.length - 1]) lines[lines.length - 1] = tryL; else if (lines.length < 3) lines.push(w); }
    lines.forEach((l, li) => drawText(pv, l, cx, cy + 16 * S + 15 + li * 13, rgb('stoneDark')));
  });
  let y = stripH;
  drawText(pv, 'K4 bãi lạch + tường biển + sân sau + mái xưởng (lưới thật levelsFull.ts, hàng 0–13, cột 0–47) — ngày ×2', 8, y, ink);
  pv.blit(k4Day.scaled(2), 8, y + 20); y += k4H + 30;
  drawText(pv, 'Đêm 30 (lớp tối ×(0.40,0.44,0.64), nhân vật ×(0.70,0.72,0.88), vệt đèn pha flame 35%, thúng chai đã vào, ô thoáng đóng ván)', 8, y, ink);
  pv.blit(k4Night.scaled(2), 8, y + 20); y += k4H + 30;
  drawText(pv, 'K1 mái thấp + chỗ tụt (19,20): ngày / đêm / xám', 8, y, ink);
  pv.blit(k1Day.scaled(2), 8, y + 20);
  pv.blit(k1Night.scaled(2), 8 + k1Day.w * 2 + 12, y + 20);
  pv.blit(grey(k1Day).scaled(2), 8 + (k1Day.w * 2 + 12) * 2, y + 20);
  // W4 trees close-up colour + grey + night (6 điểm, đúng thứ tự spotLabels)
  const trees = ['casuarina_cut_a', 'casuarina_cut_b', 'casuarina_cut_c', 'casuarina_tall', 'pandanus', 'bang'];
  const tx0 = 8 + (k1Day.w * 2 + 12) * 3 + 8;
  drawText(pv, '6 điểm W4 ×3 (có ô trên): màu / xám / đêm / 1×', tx0, y, ink);
  trees.forEach((k, i) => {
    const cx = tx0 + i * 56;
    const two = new Canvas(16, 48);
    for (let r = 0; r < 3; r++) two.blit(frame(F[['water_shore_0', 'sand_shore', 'sand'][r]]), 0, r * 16);
    if (F[`${k}_crown`] !== undefined) two.blit(frame(F[`${k}_crown`]), 0, 0);
    if (F[`${k}_top`] !== undefined) two.blit(frame(F[`${k}_top`]), 0, 16);
    two.blit(frame(F[k]), 0, 32);
    pv.blit(two.scaled(3), cx, y + 20);
    pv.blit(grey(two).scaled(3), cx, y + 20 + 150);
    pv.blit(mul(two, [0.40, 0.44, 0.64]).scaled(3), cx, y + 20 + 300);
    pv.blit(two, cx + 16, y + 20 + 450);
    drawText(pv, String(i + 1), cx + 2, y + 20 + 144 - 18, rgb('ink'));
  });
  pv.save(path.join(PREVIEW, 'm2-tiles.png'));

  console.log(`prison.png: ${tiles.count} frames (M1 0–15, M2 ${M2_FIRST_FRAME}–${tiles.count - 1})`);
  m2.forEach((t, i) => console.log(`  ${String(M2_FIRST_FRAME + i).padStart(2)} ${t.key}${t.overlay ? ' (overlay)' : ''}`));
}

main();
