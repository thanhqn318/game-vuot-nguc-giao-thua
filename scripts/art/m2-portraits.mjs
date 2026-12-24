// T-054 #7 — chân dung 48×48 của mạ Tí (cảnh gặp ở lỗ rào). Cùng khung giấy + dải màu dưới như ui/portraits.png, sheet riêng.
import { Canvas, hexToRgb } from './png.mjs';
import { HEX } from './palette.mjs';

const rgb = (k) => hexToRgb(HEX[k]);
function ell(c, cx, cy, rx, ry, k) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) c.set(x, y, rgb(k));
  }
}
const rect = (c, x, y, w, h, k) => c.fillRect(x, y, w, h, rgb(k));
function outline(c) {
  const src = new Canvas(c.w, c.h); src.data.set(c.data);
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    if (src.get(x, y)[3]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => src.inside(x + dx, y + dy) && src.get(x + dx, y + dy)[3])) c.set(x, y, rgb('ink'));
  }
}
function frame(draw, k1, k2) {
  const f = new Canvas(48, 48);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    if ((x === 0 || x === 47) && (y === 0 || y === 47)) continue;
    const edge = x === 0 || y === 0 || x === 47 || y === 47 || ((x === 1 || x === 46) && (y === 1 || y === 46));
    f.set(x, y, rgb(edge ? 'ink' : 'paper'));
  }
  for (let x = 2; x < 46; x++) f.set(x, 2, rgb('plaster'));
  for (let y = 2; y < 41; y++) f.set(45, y, rgb('plaster'));
  const b = new Canvas(48, 48);
  draw(b);
  outline(b);
  for (let y = 2; y <= 40; y++) for (let x = 2; x <= 45; x++) { const p = b.get(x, y); if (p[3]) f.set(x, y, p); }
  rect(f, 1, 41, 46, 1, 'ink');
  rect(f, 1, 42, 46, 4, k1); rect(f, 1, 46, 46, 1, k2);
  return f;
}
function maTi(smile) {
  return (c) => {
    // nón lá đeo sau lưng: vành sáng ló hai vai
    ell(c, 24, 36, 20, 9, 'stoneLight'); ell(c, 24, 35.5, 19, 8.2, 'plaster'); ell(c, 24, 35.8, 15.5, 6.6, 'stoneLight'); ell(c, 24, 36, 14.8, 6.2, 'plaster');
    // vai áo cánh nâu
    ell(c, 24, 41, 14, 8, 'wood'); ell(c, 20, 39, 6, 4, 'woodLight');
    rect(c, 23, 36, 2, 6, 'woodDark');
    rect(c, 20, 28, 8, 6, 'skinDark');
    // khăn cổ vàng nghệ bạc màu — cùng mảnh vải với khăn của Tí
    ell(c, 24, 33.5, 9.5, 3.4, 'tiDark'); rect(c, 26, 34, 4, 6, 'tiDark'); rect(c, 27, 35, 1, 4, 'tiYellow'); rect(c, 18, 32, 5, 1, 'tiYellow');
    // tóc: khối sau, búi thấp bên phải
    ell(c, 24, 17, 11, 11, 'shadow'); ell(c, 34.5, 25, 3.6, 3.8, 'shadow'); rect(c, 34, 23, 2, 1, 'stoneDark');
    // mặt trái xoan, gò má hơi hóp
    ell(c, 24, 21, 8.3, 9.4, 'skin'); ell(c, 22, 20, 4.8, 6, 'skinLight');
    rect(c, 16, 24, 1, 3, 'skinDark'); rect(c, 31, 24, 1, 3, 'skinDark');
    // tóc rẽ giữa ôm hai bên trán
    for (let y = 9; y <= 19; y++) { const w = y < 11 ? 9 : Math.max(1, 9 - Math.round((y - 9) * 0.95)); rect(c, 15, y, w, 1, 'shadow'); rect(c, 33 - w, y, w, 1, 'shadow'); }
    rect(c, 24, 8, 1, 3, 'skin'); rect(c, 18, 9, 3, 1, 'stoneDark'); rect(c, 28, 10, 3, 1, 'stoneDark');
    rect(c, 17, 13, 2, 1, 'stoneLight'); // sợi bạc sớm
    // mày: lo = dốc vào giữa; cười = cong nhẹ
    if (smile) { rect(c, 18, 17, 4, 1, 'ink'); rect(c, 27, 17, 4, 1, 'ink'); } else { rect(c, 18, 18, 1, 1, 'ink'); rect(c, 19, 17, 3, 1, 'ink'); rect(c, 27, 17, 3, 1, 'ink'); rect(c, 30, 18, 1, 1, 'ink'); }
    for (const x of [18, 27]) {
      if (smile) { rect(c, x, 20, 4, 1, 'ink'); c.set(x, 21, rgb('skinDark')); c.set(x + 3, 21, rgb('skinDark')); } // mắt híp lại khi cười
      else { rect(c, x, 20, 4, 1, 'ink'); rect(c, x, 21, 4, 1, 'paper'); rect(c, x + 1, 21, 2, 1, 'ink'); } // nhìn thẳng vào con
    }
    rect(c, 23, 23, 2, 2, 'skinDark');
    if (smile) { rect(c, 21, 27, 6, 1, 'skinDark'); c.set(20, 26, rgb('skinDark')); c.set(27, 26, rgb('skinDark')); } else { rect(c, 22, 27, 4, 1, 'skinDark'); }
    // đầu nén nhang ở góc trái, đốm đỏ
    for (let y = 26; y <= 40; y++) c.set(8, y, rgb('woodLight'));
    c.set(8, 25, rgb('tetRed')); c.set(8, 24, rgb('maiGold'));
  };
}
export const PORTRAITS_M2 = [['ma_ti', 'Mạ Tí: lo, thương'], ['ma_ti_smile', 'Mạ Tí: cười (lời dặn cuối)']];
export function buildPortraitsM2() { return [frame(maTi(false), 'tiDark', 'wood'), frame(maTi(true), 'tiDark', 'wood')]; }
