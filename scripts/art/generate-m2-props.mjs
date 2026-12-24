// T-054 phần 2 — ghi ô mới, đạo cụ, đồ Tết ba bậc, hiệu ứng, props-m2.json và ba ảnh duyệt:
//   docs/preview/m2-props.png · docs/preview/m2-ngo-cho.png · docs/preview/m2-mep-mai.png
// Chạy: node scripts/art/generate-m2-props.mjs  (npm run assets gọi nối tiếp). Chỉ tạo file MỚI; lưới bản đồ chỉ đọc.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './png.mjs';
import { drawText, measure } from './font-vn.mjs';
import { buildSheet, FW, FH } from './m1-chars.mjs';
import { buildTileset } from './generate-m1-assets.mjs';
import { m2FrameMap } from './m2-tiles.mjs';
import { buildSuspectSheets } from './m2-suspects.mjs';
import { buildActionSheets } from './m2-actions.mjs';
import { buildNpcSheets, LANTERN } from './m2-npcs.mjs';
import { sprite } from './m2-props.mjs';
import {
  buildTilesM2, buildProps24, buildProps16, buildTet, TET_KINDS, buildFirecrackerSmoke, buildKitchenSteam, buildStove, buildEmber,
  buildSearchlightCone, buildLanternGlow, CONE, FLOOR, YARD,
} from './m2-props.mjs';
import { rgb, assertPalette, strip, mul, grey, flipX, shadow, tileFill, cut, NIGHT_ENV, NIGHT_ACT } from './m2-write.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'public', 'assets');
const PREVIEW = path.join(ROOT, 'docs', 'preview');

// ------------------------------------------------------------------ vị trí gợi ý trên bản đồ `full` (ô)
// Ngõ chợ: đọc thẳng FULL_FENCE_LANE + lưới trong levelsFull.ts (level-designer sở hữu), không chép tọa độ.
function readLane() {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'data', 'levelsFull.ts'), 'utf8');
  const a = src.indexOf('export const FULL_FENCE_LANE'); const body = src.slice(src.indexOf('} = {', a), src.indexOf('\n};', a));
  const nums = (t) => [...t.matchAll(/(\w+): (\d+)/g)].reduce((o, [, k, v]) => ({ ...o, [k]: +v }), {});
  const one = (name) => { const m = body.match(new RegExp(`${name}: \\{([^}]*)\\}`)); if (!m) throw new Error(`FULL_FENCE_LANE: thiếu ${name}`); return nums(m[1]); };
  const list = (name) => { const i = body.indexOf(`${name}: [`); return body.slice(i, body.indexOf('],', i)); };
  const stalls = [...list('stallRows').matchAll(/rect: \{([^}]*)\}, label: '([^']*)'/g)].map((m) => ({ ...nums(m[1]), label: m[2] }));
  const hole = src.match(/id: 'lo_rao_cho',\s*flag: '[^']*',\s*at: \{ x: (\d+), y: (\d+) \}/);
  const lane = { fence: one('bambooFence'), barricade: one('barricade'), houses: one('houseFronts'), meetAt: one('meetAt'), meetStand: one('meetStand'), standYard: one('standYard'), standLane: one('standLane'), shadow: one('followerShadow'), lanterns: [...list('lanterns').matchAll(/\{ x: (\d+), y: (\d+) \}/g)].map((m) => ({ x: +m[1], y: +m[2] })), stalls, hole: { x: +hole[1], y: +hole[2] } };
  if (stalls.length !== 4 || stalls.some((r) => r.w !== 4)) throw new Error('FULL_FENCE_LANE.art.stallRows đổi: art có 4 nhóm × 4 ô, cần vẽ lại');
  if (lane.fence.w !== 5 || lane.hole.x - lane.fence.x !== 2) throw new Error('Rào tre / lỗ rào đổi chỗ: cần xếp lại khung rào');
  return lane;
}
const LANE = readLane();
const STALL_KEYS = ['ganh', 'la', 'chu', 'hoa'];
const HOUSES = ['house_plain', 'house_couplet', 'house_door', 'house_couplet', 'house_plain', 'house_family', 'house_plain'];
function marketCells(night30) {
  const cells = {}, { barricade: B, houses: H, stalls } = LANE;
  const top = B.y, x0 = H.x, x1 = B.x - 1, wallX = B.x + 1;
  for (let y = top; y < H.y; y++) for (let x = x0; x <= x1; x++) {
    const h = (x * 7 + y * 13) % 9;
    cells[`${x},${y}`] = !night30 ? 'market_a' : h < 4 ? 'market_a' : h < 8 ? 'market_b' : 'market_c';
  }
  stalls.forEach((r, i) => { const k = !night30 && STALL_KEYS[i] === 'chu' ? 'chu_dong' : STALL_KEYS[i]; for (let j = 0; j < r.w; j++) cells[`${r.x + j},${r.y}`] = `stall_${k}_${j}`; });
  for (let j = 0; j < B.h; j++) { cells[`${B.x},${B.y + j}`] = 'alley_barrier'; cells[`${wallX},${B.y + j}`] = night30 && j === 1 ? 'post_guard' : 'post_wall'; }
  for (let j = 0; j < H.w; j++) { const k = HOUSES[j % 7]; cells[`${H.x + j},${H.y}`] = night30 || k === 'house_plain' ? k : k === 'house_family' ? 'house_window' : 'house_plain'; }
  return cells;
}
const FX = LANE.fence.x, FY = LANE.fence.y;
// mép mái `^`: đọc từ FULL_RESERVED_TILES (id mai_noi_1..3)
const CLIMB = (() => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'data', 'levelsFull.ts'), 'utf8');
  const at = [...src.matchAll(/id: 'mai_noi_\d', flag: '[^']*', at: \{ x: (\d+), y: (\d+) \}, tile: '#', onTile: '\^'/g)].map((m) => `${m[1]},${m[2]}`);
  if (at.length !== 3) throw new Error(`FULL_RESERVED_TILES: cần 3 ô ^ (mai_noi_1..3), đọc được ${at.length}`);
  return Object.fromEntries(at.map((k, i) => [k, ['climb_a', 'climb_b', 'climb_c'][i]]));
})();
const PLACE = {
  always: {
    ...CLIMB, [`${FX},${FY}`]: 'fence_a', [`${FX + 4},${FY}`]: 'fence_b',
    '10,21': 'w1_brick', '11,21': 'w1_brick', '12,21': 'w1_brick_verse', '13,21': 'w1_brick', '14,21': 'w1_fish', '45,13': 'hatch_locked',
  },
  days27_29: { [`${FX + 1},${FY}`]: 'woodpile_l', [`${FX + 2},${FY}`]: 'woodpile_m', [`${FX + 3},${FY}`]: 'woodpile_r' },
  night30: { [`${FX + 1},${FY}`]: 'fence_scrap_l', [`${FX + 2},${FY}`]: 'fence_gap', [`${FX + 3},${FY}`]: 'fence_scrap_r' },
};

function readGrid() {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'data', 'levelsFull.ts'), 'utf8');
  const a = src.indexOf('const GRID_FULL'), b = src.indexOf('];', a);
  return [...src.slice(a, b).matchAll(/^\s*'([^']*)',/gm)].map((m) => m[1]);
}

function main() {
  // ---------------------------------------------------------------- 1) ghi file
  const tiles = buildTilesM2(), p24 = buildProps24(), p16 = buildProps16(), tet = buildTet();
  const T = Object.fromEntries(tiles.map((t) => [t.key, t.canvas])), P24 = Object.fromEntries(p24.map((t) => [t.key, t.canvas]));
  const P16 = Object.fromEntries(p16.map((t) => [t.key, t.canvas])), TET = Object.fromEntries(tet.map((t) => [t.key, t.canvas]));
  const smoke = buildFirecrackerSmoke(), steam = buildKitchenSteam(), stove = buildStove(), ember = buildEmber();
  const cone = buildSearchlightCone(), glow = buildLanternGlow();
  const files = {};
  const put = (key, file, frames, w, h, extra = {}, alpha = false) => {
    const sheet = frames.length ? strip(frames, w, h, key) : null;
    if (alpha) { const f = frames[0]; assertPalette(f, file, { alpha: true }); f.save(path.join(OUT, file)); } else { assertPalette(sheet, file); sheet.save(path.join(OUT, file)); }
    files[key] = { file, frameWidth: w, frameHeight: h, count: frames.length, ...extra };
  };
  const idx = (list) => Object.fromEntries(list.map((t, i) => [t.key, i]));
  put('tiles-prison-m2', 'tiles/prison-m2.png', tiles.map((t) => t.canvas), 16, 16, { frames: idx(tiles), overlayFrames: tiles.filter((t) => t.overlay).map((t) => t.key), origin: [0.5, 0.5] });
  put('props-m2', 'props/props-m2.png', p24.map((t) => t.canvas), 24, 32, { frames: idx(p24), origin: [0.5, 1] });
  put('props-m2-16', 'props/props-m2-16.png', p16.map((t) => t.canvas), 16, 16, { frames: idx(p16), origin: [0.5, 0.5] });
  put('props-tet', 'props/tet-decor.png', tet.map((t) => t.canvas), 16, 32, { frames: idx(tet), origin: [0.5, 1], stepByDay: { 27: 1, 28: 2, 29: 2, 30: 3 } });
  put('props-stove', 'props/kitchen-stove.png', stove, 32, 32, { origin: [0.5, 1], anims: { burn: { start: 0, end: 3, durationsMs: [130, 130, 130, 130], repeat: -1 } } });
  put('vfx-firecracker-smoke', 'vfx/firecracker-smoke.png', smoke, 32, 32, { origin: [0.5, 0.72], anims: { pop: { start: 0, end: 7, durationsMs: [60, 80, 90, 120, 140, 160, 180, 200], repeat: 0 } } });
  put('vfx-kitchen-steam', 'vfx/kitchen-steam.png', steam, 16, 16, { origin: [0.5, 1], anims: { rise: { start: 0, end: 3, durationsMs: [180, 180, 180, 180], repeat: -1 } } });
  put('vfx-ember', 'vfx/ember.png', ember, 5, 5, { origin: [0.5, 0.5], anims: { glow: { start: 0, end: 1, durationsMs: [420, 420], repeat: -1 } }, layer: 'trên lớp tối' });
  const lampCore = LANTERN.map((r) => sprite(r, 'lampCore'));
  put('vfx-lamp-core', 'vfx/lamp-core.png', lampCore, 5, 9, { origin: [0.5, 0.5], anims: { flicker: { start: 0, end: 1, durationsMs: [180, 140], repeat: -1 } }, layer: 'trên lớp tối, đặt tại anchors.lamp của spr-cai_hua_lamp' });
  put('vfx-searchlight-cone', 'vfx/searchlight-cone.png', [cone], CONE.w, CONE.h, { origin: [0, 0.5], reachPx: CONE.reach, angleDeg: CONE.angleDeg, alpha: true, layer: 'lớp sáng, xoay theo angleDeg' }, true);
  put('vfx-lantern-glow', 'vfx/lantern-glow.png', [glow], 80, 80, { origin: [0.5, 0.5], radiusPx: 40, alpha: true, layer: 'lớp sáng, bám theo Cai Hứa' }, true);
  const json = {
    note: 'T-054 phần 2. Khung theo tên; vị trí tính bằng ô trên bản đồ `full`, là gợi ý (level-designer chốt).',
    sheets: files,
    full: {
      always: PLACE.always, days27_29: { ...PLACE.days27_29, ...marketCells(false) }, night30: { ...PLACE.night30, ...marketCells(true) },
      states: {
        '45,13': { normal: 'hatch_locked', open: 'hatch_open', note: 'open khi khóa thang đã mở (chìa xưởng)' },
        '11,21': { normal: 'w1_brick', solved: 'w1_brick_loose', note: 'solved = giải xong W1 (viên sát nền, index 2)' },
      },
      overlays: { always: { '45,14': 'ladder', [`${LANE.shadow.x},${LANE.shadow.y}`]: 'cloth_shadow' }, night30: { ...Object.fromEntries(LANE.lanterns.map((p) => [`${p.x},${p.y}`, 'lantern_a'])), '40,1': 'boat_glow_a' }, anims: { lantern: ['lantern_a', 'lantern_b'], boat_glow: ['boat_glow_a', 'boat_glow_b'] }, depthNote: 'lantern treo trên đầu người: vẽ TRÊN nhân vật; cloth_shadow, boat_glow, paper_bits: dưới nhân vật. boat_glow tắt cùng boat_light_off', paperBits: ['paper_bits_0', 'paper_bits_1', 'paper_bits_2'] },
      props: [
        { sheet: 'props-m2', key: 'hide_jar_idle', states: ['hide_jar_a', 'hide_jar_b', 'hide_jar_done'], at: { x: 54, y: 24 }, searchFrom: { x: 53, y: 24 }, guardAnim: 'search_side', who: 'tu_keo' },
        { sheet: 'props-m2', key: 'hide_sack_idle', states: ['hide_sack_a', 'hide_sack_b', 'hide_sack_done'], at: { x: 62, y: 24 }, searchFrom: { x: 62, y: 25 }, guardAnim: 'search_up', who: 'do_luong' },
        { sheet: 'props-m2', key: 'hide_beam_idle', states: ['hide_beam_a', 'hide_beam_b', 'hide_beam_done'], at: { x: 51, y: 19 }, searchFrom: { x: 51, y: 20 }, guardAnim: 'search_high_up', who: 'nam_cuoi', note: 'beam_ext đặt nối hai bên' },
        { sheet: 'props-m2', key: 'clothesline', states: ['clothesline_taken'], at: { x: 36, y: 30 }, note: 'taken sau khi lấy dây phơi (P6)' },
        { sheet: 'props-m2', key: 'writing_desk', at: { x: 12, y: 15 } },
        { sheet: 'props-m2', key: 'bamboo_bed', at: { x: 41.5, y: 24 } },
        { sheet: 'props-stove', anim: 'burn', at: { x: 59, y: 30 } },
      ],
    },
  };
  fs.writeFileSync(path.join(OUT, 'props', 'props-m2.json'), JSON.stringify(json, null, 2) + '\n');

  // ---------------------------------------------------------------- 2) dựng cảnh
  const M1M2 = buildTileset().sheet, F = m2FrameMap();
  const M1_NAME = { floor: 0, yard: 1, wall: 2, bars: 3, door_wood: 4, door_iron: 5, vent: 6, wall_low: 8, table: 13 };
  const tileOf = (name) => T[name] || cut(M1M2, (M1_NAME[name] ?? F[name]) * 16, 0, 16, 16);
  const CHAR = { ' ': 'wall', '.': 'floor', ',': 'yard', '#': 'wall', '=': 'bars', D: 'door_wood', d: 'door_wood', I: 'door_iron', i: 'door_iron', V: 'vent', _: 'wall_low', '^': 'climb_a' };
  const grid = readGrid();
  const SP = { ...buildSuspectSheets(), ...buildActionSheets(), ...buildNpcSheets() };
  const m1Cache = {};
  const m1 = (k, i) => { m1Cache[k] ||= buildSheet(k).sheet; return cut(m1Cache[k], i * FW, 0, FW, FH); };
  const act = (k, anim, i = 0) => (SP[k] ? SP[k].frames[SP[k].anims[anim].start + i] : m1(k, anim));
  function scene(x0, y0, w, h, { cells = {}, props = [], actors = [], lights = [], amb = null, ambAct = NIGHT_ACT, beam = null, halo = null, over = [] } = {}) {
    const env = new Canvas(w * 16, h * 16), who = new Canvas(w * 16, h * 16);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) env.blit(tileOf(cells[`${x0 + x},${y0 + y}`] ?? CHAR[grid[y0 + y]?.[x0 + x] ?? ' '] ?? 'wall'), x * 16, y * 16);
    const X = (tx) => Math.round((tx - x0) * 16), Y = (ty) => Math.round((ty - y0) * 16);
    for (const [c, tx, ty, lay] of props) (lay === 'act' ? who : env).blit(c, X(tx) + 8 - (c.w >> 1), c.h === 16 ? Y(ty) : Y(ty) + 16 - c.h);
    for (const [c, tx, ty, flip] of actors) { shadow(env, X(tx) + 8, Y(ty) + 11); who.blit(flip ? flipX(c) : c, X(tx) + 8 - (c.w >> 1), Y(ty) + 12 - c.h); }
    const out = new Canvas(env.w, env.h);
    if (!amb) { out.blit(env, 0, 0); out.blit(who, 0, 0); } else {
      // vòng sáng: mỗi điểm lấy mức sáng cao nhất giữa môi trường và đèn (4 bậc)
      const lit = (src, base) => { const o = new Canvas(src.w, src.h); for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const p = src.get(x, y); if (!p[3]) continue; let m = [...base]; for (const [lx, ly, r, col] of lights) { const d = Math.hypot(x - X(lx) - 8, y - Y(ly) - 8) / r; if (d >= 1) continue; const s = [1, 0.78, 0.5, 0.25][Math.floor(d * 4)]; m = m.map((v, k) => Math.max(v, v + (col[k] - v) * s)); } o.set(x, y, [0, 1, 2].map((k) => Math.min(255, Math.round(p[k] * m[k])))); } return o; };
      out.blit(lit(env, amb), 0, 0);
      if (halo) for (let yy = 0; yy < 80; yy++) for (let xx = 0; xx < 80; xx++) { const p = glow.get(xx, yy); if (p[3]) out.blend(X(halo.x) + 8 - 40 + xx, Y(halo.y) + 4 - 40 + yy, p, p[3] / 255); }
      if (beam) blendRot(out, cone, X(beam.x) + 8, Y(beam.y) + 5, beam.deg);
      out.blit(lit(who, ambAct), 0, 0);
    }
    for (const [c, tx, ty, dx = 0, dy = 0] of over) out.blit(c, X(tx) + 8 - (c.w >> 1) + dx, Y(ty) + 8 - (c.h >> 1) + dy);
    return out;
  }
  function blendRot(dst, tex, ax, ay, deg) {
    const a = (deg * Math.PI) / 180, co = Math.cos(a), si = Math.sin(a);
    for (let y = 0; y < dst.h; y++) for (let x = 0; x < dst.w; x++) { const dx = x - ax, dy = y - ay; const u = Math.floor(dx * co + dy * si), v = Math.floor(-dx * si + dy * co + CONE.apexY); if (!tex.inside(u, v)) continue; const p = tex.get(u, v); if (p[3]) dst.blend(x, y, p, p[3] / 255); }
  }
  const WARM = [1.0, 0.86, 0.66];
  const ALLEY = [0.60, 0.51, 0.47]; // ngõ chợ: ấm hơn trong lao

  // ---------------------------------------------------------------- 3) m2-ngo-cho.png
  const ink = rgb('ink');
  const Wm = 37 * 16 * 2 + 40;
  const label = (t, w) => { const o = new Canvas(w, 20); drawText(o, t, 8, 1, ink); return o; };
  const stack = (rows, w, file) => { const H = rows.reduce((a, r) => a + r.h, 10); const pv = new Canvas(w, H, rgb('paper')); let y = 4; for (const r of rows) { pv.blit(r, 0, y); y += r.h; } pv.save(path.join(PREVIEW, file)); };
  const pad = (c, w, gap = 6) => { const o = new Canvas(w, c.h + gap); o.blit(c, 8, 0); return o; };
  const side = (list, w, gap = 8) => { const h = Math.max(...list.map((c) => c.h)); const o = new Canvas(w, h + 6); let x = 8; for (const c of list) { o.blit(c, x, 0); x += c.w + gap; } return o; };
  const lanternArt = LANE.lanterns.map((p, i) => [T[i % 2 ? 'lantern_a' : 'lantern_b'], p.x, p.y]);
  const lampLights = [...LANE.lanterns.map((p) => [p.x, p.y, 68, WARM]), [41, 38, 46, WARM], [48, 38, 46, WARM], [55, 38, 46, WARM], [56, 35, 30, WARM]];
  const n30 = { ...PLACE.always, ...PLACE.night30, ...marketCells(true) }, d27 = { ...PLACE.always, ...PLACE.days27_29, ...marketCells(false) };
  // sân (hàng ≤ 33) tối lạnh, ngõ (hàng ≥ 34) ấm: ghép hai lần dựng
  const alleyNight = (x0, w, y0, h, extra) => { const o = { cells: n30, lights: lampLights, ...extra, over: [...lanternArt, ...(extra.over || [])] }; const cold = scene(x0, y0, w, h, { ...o, amb: NIGHT_ENV, lights: [[38, 34, 26, WARM]], over: [] }), warm = scene(x0, y0, w, h, { ...o, amb: ALLEY, ambAct: [0.86, 0.76, 0.72] }); const cutY = (34 - y0) * 16; const r = new Canvas(cold.w, cold.h); r.blit(cold, 0, 0); r.blit(cut(warm, 0, cutY, warm.w, warm.h - cutY), 0, cutY); return r; };
  const maUp = act('ma_ti', 'idle_up'), maSide = act('ma_ti', 'talk_side');
  const emberAt = (anim, tx, ty) => { const [ax, ay] = SP.ma_ti.anchors.ember[SP.ma_ti.anims[anim].start]; return [ember[1], tx, ty, ax - 12, ay - 32 + 12 - 8 + 0]; };
  const nightA = alleyNight(28, 30, 28, 11, { props: [[P24.clothesline_taken, 36, 30], [T.cloth_shadow, 37, 31]], actors: [[m1('ti_sao', 24), LANE.standYard.x, LANE.standYard.y], [maUp, LANE.meetAt.x, LANE.meetAt.y], [m1('guard', 14), 31, 32], [m1('ut_ren', 0), 37, 31]], over: [emberAt('idle_up', 37, 37)] });
  const nightB = alleyNight(34, 14, 31, 8, { actors: [[m1('ti_sao', 12), 38, 37, true], [maSide, 37, 37]], over: [emberAt('talk_side', 37, 37)] });
  const rowsNgo = [
    label('Ngõ chợ đêm Giao thừa (hàng 28–38, cột 28–57, vị trí đọc từ FULL_FENCE_LANE): khe rào (38,33), 4 nhóm sạp, rào chắn cột 55, tường đồn cột 56 ×2', Wm), pad(nightA.scaled(2), Wm),
    label('Cảnh gặp ở (37,37)/(38,37) ×3   ·   ngày 27–29: đống củi che khe, ngõ chưa có đỏ ×2', Wm),
    side([nightB.scaled(2), scene(34, 28, 22, 11, { cells: d27, props: [[P24.clothesline, 36, 30], [T.cloth_shadow, 37, 31]], actors: [[m1('ti_sao', 0), 39, 31], [m1('guard', 14), 35, 32]] }).scaled(2)], Wm),
    label('Bảng xám: đêm / ngày   ·   cỡ thật 1×', Wm), side([grey(nightB).scaled(2), nightB, grey(nightB)], Wm),
  ];
  rowsNgo[2] = label('Cảnh gặp ở (37,37) và (38,37) ×2   ·   ngày 27–29: đống củi che khe, ngõ chưa có đỏ ×2', Wm);
  stack(rowsNgo, Wm, 'm2-ngo-cho.png');

  // ---------------------------------------------------------------- 4) m2-mep-mai.png
  const roofCells = { ...PLACE.always }; for (let y = 14; y <= 20; y++) for (let x = 16; x <= 18; x++) roofCells[`${x},${y}`] = 'roof_h'; roofCells['19,20'] = 'roof_drop';
  const plain = { ...roofCells }; for (const x of [16, 17, 18]) delete plain[`${x},21`];
  const climbActors = [[act('ut_ren', 6), 16, 22], [act('ut_ren_m2', 'climb_up', 1), 17, 21.4], [act('ut_ren_m2', 'climb_up', 3), 18, 20.6]];
  const R1 = [12, 16, 12, 9];
  const We = 12 * 16 * 3 * 2 + 40;
  stack([
    label('Mép mái có chỗ bám (16..18,21): ngày · đêm 28–29 ×3. Út đứng sát, đang leo, trườn lên mái', We),
    side([scene(...R1, { cells: roofCells, actors: climbActors }).scaled(3), scene(...R1, { cells: roofCells, actors: climbActors, amb: NIGHT_ENV, lights: [[19, 22, 44, WARM]] }).scaled(3)], We),
    label('Tường thường (bản cũ) để so · bảng xám ×2 · cỡ thật 1× (ngày, đêm)', We),
    side([scene(...R1, { cells: plain }).scaled(2), grey(scene(...R1, { cells: roofCells })).scaled(2), scene(...R1, { cells: roofCells }), scene(...R1, { cells: roofCells, amb: NIGHT_ENV })], We),
    label('Ba khung ×8: climb_a · climb_b (rễ cây) · climb_c', We), side(['climb_a', 'climb_b', 'climb_c'].map((k) => T[k].scaled(8)), We),
  ], We, 'm2-mep-mai.png');

  // ---------------------------------------------------------------- 5) m2-props.png
  const W = 1500, Z = 3, rows = [];
  const grids = (list, w, h, bg, night) => {
    const per = Math.floor((W - 16) / (Math.max(w * Z, 62) + 8)), cw = Math.max(w * Z, 62) + 8;
    for (let i0 = 0; i0 < list.length; i0 += per) {
      const o = new Canvas(W, h * Z + 34);
      list.slice(i0, i0 + per).forEach((t, i) => {
        const b = tileFill(bg, w, h); if (night) b.data.set(mul(b, NIGHT_ENV).data); b.blit(t.canvas, 0, 0); o.blit(b.scaled(Z), 8 + i * cw, 0);
        const words = `${i0 + i} ${t.key}`.split('_'); const ls = ['']; for (const [k, wd] of words.entries()) { const piece = k < words.length - 1 ? `${wd}_` : wd; if (measure(ls[ls.length - 1] + piece) > cw - 2 && ls[ls.length - 1]) ls.push(piece); else ls[ls.length - 1] += piece; }
        ls.slice(0, 2).forEach((l, k) => drawText(o, l, 8 + i * cw, h * Z + k * 13, rgb('stoneDark')));
      });
      rows.push(o);
    }
  };
  rows.push(label('tiles/prison-m2.png — key tiles-prison-m2, 16×16 (ô mới; prison.png 0–58 không đổi)', W)); grids(tiles, 16, 16, YARD);
  rows.push(label('props/props-m2.png — key props-m2, 24×32, gốc neo giữa đáy', W)); grids(p24, 24, 32, FLOOR);
  rows.push(label('props/props-m2-16.png — key props-m2-16, 16×16   ·   props/tet-decor.png — key props-tet, 16×32: bậc 1 ngày 27, bậc 2 ngày 28–29, bậc 3 đêm 30', W)); grids(p16, 16, 16, FLOOR); grids(tet, 16, 32, FLOOR);
  rows.push(label('Hiệu ứng: khói pháo 8 khung · hơi bếp 4 · bếp lò 4 · đốm nhang 2 (trên nền đêm)', W));
  { const o = new Canvas(W, 32 * Z + 6); let x = 8; for (const c of [...smoke, ...steam, ...stove, ...ember]) { const b = mul(tileFill(YARD, c.w, c.h), NIGHT_ENV); b.blit(c, 0, 0); if (x + c.w * 2 > W) break; o.blit(b.scaled(2), x, 0); x += c.w * 2 + 4; } rows.push(o); }

  // cảnh dùng thật
  const inKit = { };
  const hide = (night) => [
    scene(49, 22, 7, 5, { props: [[P24.hide_jar_a, 54, 24, 'act']], actors: [[act('guard_m2', 'search_side', 0), 53, 24]] }),
    scene(59, 22, 7, 5, { cells: inKit, props: [[P24.hide_sack_b, 62, 24, 'act']], actors: [[act('guard_m2', 'search_up', 1), 62, 25]] }),
    scene(48, 17, 7, 5, { props: [[P24.beam_ext, 49.5, 19], [P24.beam_ext, 52.5, 19], [P24.hide_beam_b, 51, 19, 'act']], actors: [[act('guard_m2', 'search_high_up', 1), 51, 20]] }),
    scene(48, 17, 7, 5, { props: [[P24.beam_ext, 49.5, 19], [P24.beam_ext, 52.5, 19], [P24.hide_beam_done, 51, 19, 'act']], actors: [[act('guard_m2', 'search_end_side', 1), 52, 20]] }),
  ];
  rows.push(label('Lính lục ba chỗ giấu giả: chum nước (54,24) · bao trấu (62,24) · xà nhà (51,19) · lục xong, trống trơn ×3', W), side(hide().map((c) => c.scaled(3)), W));
  // Tết ba bậc trong góc buồng
  const tetRoom = (s) => scene(5, 21, 8, 1, {}) && (() => {
    const cells = {}; const c = scene(20, 13, 8, 4, { cells: Object.fromEntries([...Array(8).keys()].flatMap((i) => [[`${20 + i},13`, 'wall'], [`${20 + i},14`, 'floor'], [`${20 + i},15`, 'floor'], [`${20 + i},16`, 'floor']])), props: [...TET_KINDS.map(([k], i) => [TET[`${k}_${s}`], 20.5 + i * 1.5, 14.2]), ...(s === 3 ? [[T.paper_bits_2, 26, 15], [T.paper_bits_1, 27, 15], [T.paper_bits_0, 25, 16]] : [])], actors: [[m1(s === 1 ? 'thay_khai' : s === 2 ? 'ti_sao' : 'hai_lo', 0), 22 + s, 16]] });
    return s === 1 ? desat(c) : c;
  })();
  rows.push(label('Tết ba bậc: ngày 27 (không đỏ, giảm bão hòa 15%) · ngày 28–29 (hai điểm đỏ) · đêm 30 ×3', W), side([1, 2, 3].map((s) => tetRoom(s).scaled(3)), W));
  // bãi lạch: đèn pha + dây; Cai Hứa đèn bão; vật ngã
  const beach = { '45,8': 'wall_hook_rope', '22,7': 'searchlight_on', '34,3': 'casuarina_tall', '27,4': 'rock_mound' };
  for (let x = 1; x <= 45; x++) { beach[`${x},2`] ??= 'sand_shore'; for (let y = 3; y <= 7; y++) beach[`${x},${y}`] ??= (x * 7 + y * 3) % 5 ? 'sand' : 'sand_b'; }
  for (let x = 0; x < 80; x++) { beach[`${x},0`] = 'water_0'; beach[`${x},1`] = x < 47 ? 'water_shore_0' : 'water_0'; }
  rows.push(label('Đèn pha: nón 18 độ, tầm 160 px (texture vfx-searchlight-cone xoay quanh đỉnh)   ·   xuống dây ở (45,8)', W));
  rows.push(side([
    scene(14, 0, 20, 9, { cells: beach, amb: NIGHT_ENV, beam: { x: 22, y: 7, deg: 318 }, actors: [[m1('guard', 14), 24, 6], [m1('ut_ren', 14), 27, 3]] }).scaled(2),
    scene(40, 3, 8, 7, { cells: beach, amb: NIGHT_ENV, props: [[P16.rope_seg, 45, 7], [P16.rope_seg, 45, 6], [P16.rope_end, 45, 5]], actors: [[act('ut_ren_m2', 'rope_slide', 1), 45, 7], [act('hai_lo_m2', 'hook_up', 0), 43, 9], [m1('ti_sao', 0), 43, 6]] }).scaled(3),
  ], W));
  const caiL = act('cai_hua_lamp', 'walk_side', 0);
  const caiScene = scene(20, 14, 13, 7, { amb: NIGHT_ENV, ambAct: NIGHT_ACT, halo: { x: 25, y: 16 }, actors: [[caiL, 25, 16], [m1('ti_sao', 18), 30, 18]] });
  { const [ax, ay] = SP.cai_hua_lamp.anchors.lamp[SP.cai_hua_lamp.anims.walk_side.start]; caiScene.blit(lampCore[0], (25 - 20) * 16 + 8 - 12 + ax - 2, (16 - 14) * 16 + 12 - 32 + ay - 4); }
  const down = scene(20, 14, 11, 6, { amb: NIGHT_ENV, actors: [[act('hai_lo_m2', 'takedown_side', 1), 21.6, 15.4], [act('guard_m2', 'fall_side', 0), 22.7, 15.4], [act('hai_lo_m2', 'takedown_side', 2), 25, 15.4], [act('guard_m2', 'fall_side', 1), 26.1, 15.4], [act('hai_lo_m2', 'takedown_side', 3), 27.4, 18], [act('guard_m2', 'lie_side', 1), 29, 18.2]] });
  rows.push(label('Cai Hứa đêm 30: đèn bão, vòng sáng 40 px   ·   vật ngã: ôm từ sau, đỡ xuống, nón úp mặt ×3', W), side([caiScene.scaled(3), down.scaled(3)], W));
  // bếp: hơi rải viền elip che tiếng; thang; W1; bát cá; pháo
  const kc = { x: 59, y: 30 };
  const steamRing = [...Array(16).keys()].map((i) => { const a = (i / 16) * Math.PI * 2; return [steam[i % 4], kc.x + Math.cos(a) * 4, kc.y + Math.sin(a) * 3, 'act']; });
  rows.push(label('Bếp đỏ lửa (59,30): hơi bếp rải theo viền elip che tiếng ×2   ·   thang xưởng (45,13)/(45,14): khóa, mở   ·   tường W1 (10..14,21), viên thứ 3 đã rút ×3', W));
  rows.push(side([
    scene(54, 26, 11, 8, { props: [[stove[0], 59, 30], ...steamRing], actors: [[m1('hai_lo', 12), 57, 31]] }).scaled(2),
    scene(43, 12, 4, 4, { cells: PLACE.always, props: [[T.ladder, 45, 14]], actors: [[m1('ut_ren', 6), 44, 15]] }).scaled(3),
    scene(43, 12, 4, 4, { cells: { ...PLACE.always, '45,13': 'hatch_open' }, props: [[T.ladder, 45, 14]] , amb: NIGHT_ENV }).scaled(3),
    scene(9, 19, 7, 4, { cells: { ...PLACE.always, '11,21': 'w1_brick_loose' }, props: [[P16.bowl_plain, 10, 19], [P16.bowl_fish_a, 14, 19]], actors: [[m1('ti_sao', 6), 12, 20]] }).scaled(3),
  ], W));
  const H = rows.reduce((a, r) => a + r.h, 10);
  const pv = new Canvas(W, H, rgb('paper')); let y = 4; for (const r of rows) { pv.blit(r, 0, y); y += r.h; }
  pv.save(path.join(PREVIEW, 'm2-props.png'));
  console.log(`m2 props: tiles-prison-m2(${tiles.length}) props-m2(${p24.length}) props-m2-16(${p16.length}) props-tet(${tet.length}) · khói 8 · hơi 4 · bếp 4 · đốm 2 · nón đèn pha · quầng đèn bão`);
}
function desat(c) { const o = new Canvas(c.w, c.h); const g = grey(c); for (let i = 0; i < c.data.length; i++) o.data[i] = i % 4 === 3 ? c.data[i] : Math.round(c.data[i] * 0.85 + g.data[i] * 0.15); return o; }
main();
