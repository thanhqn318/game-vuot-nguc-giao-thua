// Phần dùng chung khi ghi asset M2 phần 2: ghép sheet ngang, kiểm bảng màu, nền ngày/đêm cho ảnh duyệt.
import { Canvas, hexToRgb } from './png.mjs';
import { HEX, PALETTE } from './palette.mjs';

export const rgb = (k) => hexToRgb(HEX[k]);
const ALLOWED = new Set(PALETTE.map(([, , h]) => h.toLowerCase()));
export function assertPalette(c, label, { alpha = false } = {}) {
  for (let i = 0; i < c.data.length; i += 4) {
    if (!c.data[i + 3]) continue;
    if (!alpha && c.data[i + 3] !== 255) throw new Error(`${label}: điểm ảnh bán trong suốt`);
    const hex = '#' + [0, 1, 2].map((k) => c.data[i + k].toString(16).padStart(2, '0')).join('');
    if (!ALLOWED.has(hex)) throw new Error(`${label}: màu ngoài bảng ${hex}`);
  }
}
export function strip(frames, w, h, label) {
  const c = new Canvas(w * frames.length, h);
  frames.forEach((f, i) => { if (f.w !== w || f.h !== h) throw new Error(`${label}[${i}] ${f.w}×${f.h}, cần ${w}×${h}`); c.blit(f, i * w, 0); });
  return c;
}
export const NIGHT_ENV = [0.40, 0.44, 0.64];
export const NIGHT_ACT = [0.70, 0.72, 0.88];
export function mul(c, m) { const o = new Canvas(c.w, c.h); for (let i = 0; i < c.data.length; i += 4) { for (let k = 0; k < 3; k++) o.data[i + k] = c.data[i + k] * m[k]; o.data[i + 3] = c.data[i + 3]; } return o; }
export function grey(c) { const o = new Canvas(c.w, c.h); for (let i = 0; i < c.data.length; i += 4) { const v = Math.round(0.299 * c.data[i] + 0.587 * c.data[i + 1] + 0.114 * c.data[i + 2]); o.data[i] = o.data[i + 1] = o.data[i + 2] = v; o.data[i + 3] = c.data[i + 3]; } return o; }
export function flipX(c) { const o = new Canvas(c.w, c.h); for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const p = c.get(x, y); o.set(c.w - 1 - x, y, p, p[3]); } return o; }
export function shadow(c, cx, fy) { for (let dx = -5; dx <= 5; dx++) for (let dy = -1; dy <= 1; dy++) { if (Math.abs(dx) === 5 && dy) continue; c.blend(cx + dx, fy + dy, rgb('ink'), 0.35); } }
export function tileFill(tile, w, h) { const c = new Canvas(w, h); for (let y = 0; y < h; y += tile.h) for (let x = 0; x < w; x += tile.w) c.blit(tile, x, y); return c; }
export const cut = (src, x0, y0, w, h) => { const c = new Canvas(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = src.get(x0 + x, y0 + y); c.set(x, y, p, p[3]); } return c; };
