// "Con rối" 16×24 → tư thế mới cho T-054 phần 2 (dáng đi nghi phạm, hoạt ảnh kỹ năng, NPC).
// Đầu, thân, chân lấy nguyên từ sprite M1 (giữ đúng người); chỉ thay các hàng thân bằng bản KHÔNG TAY rồi vẽ tay
// bằng nét 2 px có viền ink. Thư viện, không ghi file.
import { Canvas } from './png.mjs';
import {
  FW, FH, CHARACTERS, spr, col, clone, mirror, copyRegion, buildDirectionsSpec, override, pad24, drawSideLeg, liftLeg,
} from './m1-chars.mjs';
import { EXTRA_CHARACTERS } from './m1-extra-chars.mjs';

export const AW = 24; // khung hành động
export const AH = 32;
export const OX = 4; // thân 16×24 nằm ở (4, 8) trong khung 24×32: gốc neo giữa đáy trùng với khung 16×24
export const OY = 8;

export const ALL_CHARS = { ...CHARACTERS, ...EXTRA_CHARACTERS };

/** Hàng thân không tay, theo hướng nhìn cuối cùng (Út "up" đã lật gương). */
const ARMLESS = {
  ti_sao: {
    down: { 14: '...kggyyggggk...', 15: '...kgggygggGk...', 16: '...kgggggggGk...', 17: '...kgggggggGk...' },
    up: { 14: '...kggggyyggk...', 15: '...kgggggyggk...', 16: '...kggggggggk...', 17: '...kggggggggk...' },
    side: { 15: '....kggggggGk...', 16: '....kggggggGk...', 17: '....kgggggggk...' },
  },
  hai_lo: {
    down: { 12: '...kkswwwwskk...', 13: '...ksWwwwwWsk...', 14: '...kswwwwwwsk...', 15: '...kswwwwwwsk...', 16: '...kswwWWwwsk...', 17: '...kwwwwwwwwk...', 18: '...kwwwwwwwwk...' },
    up: { 12: '...kkssssskkk...', 13: '...kssssssssk...', 14: '...ksssddsssk...', 15: '...ksssddsssk...', 16: '...kswwwwwwsk...', 17: '...kwwwWWwwwk...', 18: '...kggggggggk...' },
    side: { 12: '...kkssssswwk...', 13: '...ksssssswwwk..', 14: '...ksssssswwwk..', 15: '...kdsssssWwwk..', 16: '...kdsssssWwwk..', 17: '...kdddsswwwk...' },
  },
  thay_khai: {
    down: { 13: '...k222m2222k...', 14: '...k22222222k...', 15: '...k22222222k...', 16: '...k22222222k...', 17: '....k222222k....', 18: '....k22m222k....' },
    up: { 13: '...k22222222k...', 14: '...k22222222k...', 15: '...k22222222k...', 16: '...k22222222k...', 17: '....k222222k....', 18: '....k222222k....' },
    side: { 13: '....k2222222k...', 14: '....k2222222k...', 15: '....k2222222k...', 16: '....k2222222k...', 17: '....k2222222k...', 18: '....k2222222k...' },
  },
  ut_ren: {
    down: { 12: '...kggllllggkhk.', 13: '...kglLllLlgkhk.', 14: '...kgllllllgkk..', 15: '...klllllllLk...', 16: '...klllLllllk...', 17: '...kllllllllk...', 18: '....kllllllk....', 19: '....kgggkggk....', 20: '....kggk.kggk...', 21: '....kggk.kggk...', 22: '....kddk.kddk...', 23: '...kkkkk.kkkkk..' },
    up: { 12: '.khkggggggggk...', 13: '.khkgglgglggk...', 14: '..kkggggggggk...', 15: '...kggggggggk...', 16: '...kgggLggggk...', 17: '...kggggggggk...', 18: '....kggggggk....', 19: '....kggkgggk....', 20: '...kggk.kggk....', 21: '...kggk.kggk....', 22: '...kddk.kddk....', 23: '..kkkkk.kkkkk...' },
    side: { 12: '...khkgglllk....', 13: '...khkglLllLk...', 14: '....kggglLllk...', 15: '....kggglLllk...', 16: '....kggglLllk...', 17: '....kggglLllk...', 18: '....kggglllgk...', 19: '....kgggggggk...', 20: '................' },
  },
  guard: {
    down: { 10: '....kqqqqqqk....', 11: '...kqqqKKqqqk...', 12: '...kqqqqqqqqk...', 13: '...kqqqqqqqqk...', 14: '...kbbbbbbbbk...', 15: '...kbbbbbbbbk...', 16: '...kqqqqqqqqk...', 17: '...kkqqqqqqkk...' },
    up: { 10: '....kqqqqqqk....', 11: '...kqqqqqqqqk...', 12: '...kqqqqqqqqk...', 13: '...kqqqqqqqqk...', 14: '...kbbbbbbbbk...', 15: '...kbbbbbbbbk...', 16: '...kqqqbbqqqk...', 17: '...kkqqbbqqkk...' },
    side: { 10: '....kkqqqqqk....', 11: '....kqqqqqqqk...', 12: '....kqqqqqKqk...', 13: '....kqqqqqKqk...', 14: '....kbbbbbbbk...', 15: '....kbbbbbbbk...', 16: '....kqqqqqqqk...' },
  },
  suspect: {
    down: { 11: '...k76ggggggk...', 12: '...k76ggggggk...', 13: '...k76ggggggk...', 14: '...k67ggggggk...', 15: '...k66ggggggk...', 16: '...kk6gggggkk...' },
    up: { 12: '...kgggggg67k...', 13: '...kgggggg67k...', 14: '...kggggggg6k...', 15: '...kggggggggk...', 16: '...kggggggggk...', 17: '...kkggggggkk...' },
    side: { 11: '....k77gggk.....', 12: '....k67ggggk....', 13: '....k6gggggk....', 14: '....k6gggggk....', 15: '....kggggggk....' },
  },
  suspect_b: {
    down: { 11: '...kgg7777ggk...', 12: '...kgg6776ggk...', 13: '...kggggggggk...', 14: '...kggggggggk...', 15: '...kggggggggk...' },
    up: { 11: '...kggGggGggk...', 12: '...kggggggggk...', 13: '...kgGGGGGGgk...', 14: '...kggggggggk...', 15: '...kggggggggk...' },
    side: { 11: '....kggggg77k...', 12: '...kgggGggggk...', 13: '...kggggggggk...', 14: '...kggggggggk...', 15: '...kggggggggk...' },
  },
  suspect_c: {
    down: { 11: '...kkggggggkk...', 12: '...kggGGGGggk...', 13: '...kggggggggk...', 14: '...kggGGGGggk...', 15: '...kggggggggk...', 16: '...kggggggggk...', 17: '...kggggggggk...' },
    up: { 11: '...kkggggggkk...', 12: '...kggggggggk...', 13: '...kgggGGgggk...', 14: '...kggggggggk...', 15: '...kggggggggk...', 16: '...kggggggggk...', 17: '...kggggggggk...' },
    side: { 11: '...kkgggggggk...', 12: '...kgggggggGgk..', 13: '...kggggggggGk..', 14: '...kgggggggggk..', 15: '...kgggggggggk..', 16: '...kgggggggggk..' },
  },
};

/** Vẽ một chi 2 px (hoặc w px): `pts` đường gãy (tọa độ khung), `c` ký tự màu tay áo, `hand` ký tự màu bàn tay ở đoạn cuối. */
export function limb(c, pts, { c: fill = 'g', shade = null, hand = 's', handLen = 2, w = 2, outline = true } = {}) {
  const cells = [];
  for (let i = 0; i < pts.length - 1; i++) {
    let [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx - dy;
    for (;;) {
      if (!cells.length || cells[cells.length - 1][0] !== x0 || cells[cells.length - 1][1] !== y0) cells.push([x0, y0]);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 > -dy) { e -= dy; x0 += sx; }
      if (e2 < dx) { e += dx; y0 += sy; }
    }
  }
  const map = new Map();
  cells.forEach(([x, y], i) => {
    const isHand = hand && i >= cells.length - handLen;
    for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) {
      const k = isHand ? hand : shade && (a === w - 1 || b === w - 1) ? shade : fill;
      map.set(`${x + a},${y + b}`, k);
    }
  });
  if (outline) {
    for (const key of map.keys()) {
      const [x, y] = key.split(',').map(Number);
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k2 = `${x + ax},${y + ay}`;
        if (!map.has(k2)) c.set(x + ax, y + ay, col('k'));
      }
    }
  }
  for (const [key, k] of map) { const [x, y] = key.split(',').map(Number); c.set(x, y, col(k)); }
}

/** Dán ma trận ký tự lên canvas tại (dx, dy). */
export function stamp(c, rows, dx, dy, name = 'stamp') { c.blit(spr(rows, name), dx, dy); }

const cache = {};
export function dirs(key) {
  if (!cache[key]) cache[key] = buildDirectionsSpec(ALL_CHARS[key], key);
  return cache[key];
}

/** Thân 16×24 không tay (có chân đứng yên). */
export function armless(key, dir) {
  const id = `${key}|${dir}`;
  if (cache[id]) return clone(cache[id]);
  const d = dirs(key);
  const base = dir === 'down' ? d.down : dir === 'up' ? d.up : d.sideIdle[0];
  const o = clone(base);
  for (const [r, row] of Object.entries(ARMLESS[key][dir] || {})) {
    if (row === '................') continue;
    for (let x = 0; x < FW; x++) o.set(x, +r, [0, 0, 0], 0);
    o.blit(spr([row], `${id}.${r}`), 0, +r);
  }
  return cache[id] = o, clone(o);
}
/** Phần trên (hàng < legTop) không tay. */
export function upper(key, dir) {
  const ch = ALL_CHARS[key];
  const c = new Canvas(FW, FH);
  copyRegion(c, armless(key, dir), 0, 0, FW, ch.legTop, 0, 0);
  return c;
}

/** Vá khe hông: khi thân nhún lên (bob < 0) thì kéo hàng hông (legTop − 1) xuống lấp chỗ hở, như shiftUpper của M1. */
export function hipFill(c, u, key, dx = 0, ox = 0, oy = 0) {
  const y = ALL_CHARS[key].legTop - 1;
  for (let x = 0; x < u.w; x++) { const p = u.get(x, y); if (p[3]) c.set(x + dx + ox, y + oy, p); }
}

/** Dịch từng hàng/khối: shift(y) → [dx, dy]. Vẽ từ dưới lên để phần trên đè phần dưới. */
export function warp(src, shift) {
  const o = new Canvas(src.w, src.h);
  for (let y = src.h - 1; y >= 0; y--) {
    const [dx, dy] = shift(y);
    for (let x = 0; x < src.w; x++) { const p = src.get(x, y); if (p[3]) o.set(x + dx, y + dy, p); }
  }
  return o;
}

/** Chân nhìn ngang: near/far = độ lệch bàn chân (+ = trước), liftNear/liftFar = nhấc. */
export function sideLegs(c, key, near, far, { liftNear = 0, liftFar = 0, ox = 0, oy = 0 } = {}) {
  const ch = ALL_CHARS[key];
  const t = new Canvas(FW, FH);
  drawSideLeg(t, ch.legTop, ch.side, far, ch.side.Pd, liftFar);
  drawSideLeg(t, ch.legTop, ch.side, near, ch.side.P, liftNear);
  c.blit(t, ox, oy);
}
const LEG_X = { 'ut_ren|up': [2, 12], suspect_c: [2, 13], cai_hua: [2, 11] };
/** Chân nhìn thẳng/lưng: lift = 'L' | 'R' | null (phía người xem). */
export function frontLegs(c, key, dir, lift = null, { ox = 0, oy = 0 } = {}) {
  const ch = ALL_CHARS[key];
  const src = armless(key, dir);
  const t = lift ? liftLeg(src, ch.legTop, lift, LEG_X[`${key}|${dir}`] || LEG_X[key] || ch.legX) : src;
  const o = new Canvas(FW, FH);
  copyRegion(o, t, 0, ch.legTop, FW, FH - ch.legTop, 0, ch.legTop);
  c.blit(o, ox, oy);
}

export { spr, col, clone, mirror, copyRegion, override, pad24, Canvas, FW, FH };
