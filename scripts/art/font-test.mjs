// Proof sheet for the "Mực 18" Vietnamese bitmap font + font atlas export.
// Run: node scripts/art/font-test.mjs   (from games/vuot-nguc-giao-thua)
// Output:
//   docs/preview/font-test.png        UI-layer pixels x2 (= how it looks on a 1920x1080 screen)
//   docs/preview/font-test-1x.png     UI-layer pixels x1 (= how it looks on 960x540)
//   docs/preview/font-test-zoom.png   hard glyphs x8 with zone guides
//   public/assets/ui/font-vn-18.png + .json   glyph atlas (white glyphs, tint at runtime)
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Canvas, hexToRgb } from './png.mjs';
import { HEX } from './palette.mjs';
import { LINE_H, SPACE_W, TRACK, getGlyph, measure, drawText, vietnameseAccented, BASE, LATE_GLYPHS } from './font-vn.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const rgb = (k) => hexToRgb(HEX[k]);
const missing = [];

// ------------------------------------------------------------------ proof sheet
const W = 640, H = 470;
const c = new Canvas(W, H, rgb('paper'));
const ink = rgb('ink');
let y = 6;
drawText(c, 'Phông "Mực 18" — dòng 18 px ở lớp UI 960×540 (= 9 px nội). Trang thử 134 ký tự có dấu.', 8, y, ink, missing);
y += LINE_H + 4;
c.fillRect(8, y - 2, W - 16, 1, rgb('stone'));

const vowels = ['a', 'ă', 'â', 'e', 'ê', 'i', 'o', 'ô', 'ơ', 'u', 'ư', 'y'];
const tones = ['', '̀', '́', '̉', '̃', '̣'];
const y0 = y;
vowels.forEach((v, i) => {
  const forms = tones.map((t) => (v + t).normalize('NFC'));
  const row = y0 + i * LINE_H;
  if (i % 2 === 0) c.fillRect(8, row, 300, LINE_H, rgb('plaster'));
  drawText(c, forms.join('  '), 14, row, ink, missing);
  drawText(c, forms.map((f) => f.toUpperCase()).join('  '), 150, row, ink, missing);
});
let row = y0 + vowels.length * LINE_H;
drawText(c, 'đ  Đ', 14, row, ink, missing);

// right column: alphabet, digits, punctuation, words with stacked marks
const rx = 320;
const lines = [
  'abcdefghijklmnopqrstuvwxyz',
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  '0123456789 .,:;!?-−—·+/()"\'%&… ↔',
  'ễ ặ ộ ữ ẫ ằ ấ ẩ ỗ ồ ớ ợ ử ự ỹ ỵ',
  'Ễ Ặ Ộ Ữ Ẫ Ằ Ấ Ẩ Ỗ Ồ Ớ Ợ Ử Ự Ỹ Ỵ',
  'Nguyễn · Trường · Người · Đường',
  'Khuya · Quyển · Nghiêng · Thuở',
];
lines.forEach((t, i) => drawText(c, t, rx, y0 + i * LINE_H, ink, missing));

// sample UI strings on paper and on dark
let sy = y0 + 13 * LINE_H + 8;
c.fillRect(8, sy - 4, W - 16, 1, rgb('stone'));
const samples = [
  '28 tháng Chạp · 10:40 · Lao động sáng',
  'Khu của bạn: Xưởng · Hợp lệ          che −2',
  'Bạn vừa làm Cảnh giác +1: bị thấy ở nơi cấm.',
  'Tết đến rồi, ở yên đấy! Đừng nói to — lính đang nghe.',
  'Ông Cả gõ: Có · Không · Đi · Đợi. Mỗi tiếng gõ là một chữ.',
  '[E] Ô phát cơm (song bếp ↔ nhà ăn)',
];
samples.forEach((t, i) => drawText(c, t, 14, sy + i * LINE_H, ink, missing));
sy += samples.length * LINE_H + 6;
c.fillRect(8, sy, W - 16, LINE_H * 4 + 8, rgb('shadow'));
const dark = [
  ['paper', 'Đêm ba mươi. Pháo nổ liền — nói được, nhưng đừng đứng sai chỗ.'],
  ['maiGold', 'Thì thầm: "Lính quay lưng thì chui." — Chú Hai Lò'],
  ['ping', 'Út Rèn ping: Cửa sổ buồng nam · Tí Sáo đang nói'],
  ['tetRed', 'CẢNH GIÁC 2 — BÁO ĐỘNG! Mọi người về buồng ngay.'],
];
dark.forEach(([k, t], i) => drawText(c, t, 14, sy + 4 + i * LINE_H, rgb(k), missing));

c.scaled(2).save(path.join(ROOT, 'docs/preview/font-test.png'));
c.save(path.join(ROOT, 'docs/preview/font-test-1x.png'));

// ------------------------------------------------------------------ zoom with zone guides
const hard = ['ễ', 'ặ', 'ộ', 'ữ', 'ẩ', 'ằ', 'ỵ', 'ợ', 'Ễ', 'Ặ', 'Ộ', 'Ữ', 'Ẩ', 'Ằ', 'Ỵ', 'Ợ', 'Đ', 'đ', 'g', 'l', 'I'];
const zw = hard.reduce((s, ch) => s + getGlyph(ch).w + 3, 6);
const z = new Canvas(zw, LINE_H, rgb('paper'));
const guide = (rowY, k) => { for (let x = 0; x < zw; x++) z.set(x, rowY, rgb(k)); };
[0, 1, 2].forEach((r) => guide(r, 'plaster'));      // caps tier 2
[3, 4].forEach((r) => guide(r, 'stoneLight'));      // tier 1
[8, 9, 10, 11, 12, 13, 14].forEach((r) => guide(r, 'plaster')); // x-height band
guide(14, 'stoneLight');                            // baseline row
guide(16, 'plaster');                               // dot-below row
let zx = 3;
for (const ch of hard) { zx += drawText(z, ch, zx, 0, ink, missing) + 3; }
z.scaled(8).save(path.join(ROOT, 'docs/preview/font-test-zoom.png'));

// ------------------------------------------------------------------ atlas export
const charset = [
  ...' abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  ...Object.keys(BASE).filter((k) => !/^[a-zA-Z0-9ı]$/.test(k) && !LATE_GLYPHS.includes(k)),
  ...vietnameseAccented(),
  ...LATE_GLYPHS, // appended last: older glyph positions in the atlas never move
].filter((ch, i, a) => a.indexOf(ch) === i && ch !== 'ı');
const cols = 32, cellW = 10;
const rows = Math.ceil(charset.length / cols);
const atlas = new Canvas(cols * cellW, rows * LINE_H);
const meta = { lineHeight: LINE_H, baselineRow: 14, space: SPACE_W, tracking: TRACK, glyphs: {} };
charset.forEach((ch, i) => {
  const gx = (i % cols) * cellW, gy = Math.floor(i / cols) * LINE_H;
  if (ch === ' ') { meta.glyphs[ch] = { x: gx, y: gy, w: 0, advance: SPACE_W + TRACK }; return; }
  const g = getGlyph(ch);
  if (!g) { missing.push(ch); return; }
  if (g.w > cellW) throw new Error(`glyph ${ch} too wide: ${g.w}`);
  for (const [px, py] of g.px) atlas.set(gx + px, gy + py, [255, 255, 255]);
  meta.glyphs[ch] = { x: gx, y: gy, w: g.w, advance: g.w + TRACK };
});
const outDir = path.join(ROOT, 'public/assets/ui');
atlas.save(path.join(outDir, 'font-vn-18.png'));
fs.writeFileSync(path.join(outDir, 'font-vn-18.json'), JSON.stringify(meta));

const acc = vietnameseAccented();
console.log(`accented: ${acc.length}, atlas glyphs: ${Object.keys(meta.glyphs).length}, atlas ${atlas.w}x${atlas.h}`);
console.log('widest sample line (UI px):', Math.max(...samples.map(measure)));
if (missing.length) console.log('MISSING:', [...new Set(missing)].join(' '));
