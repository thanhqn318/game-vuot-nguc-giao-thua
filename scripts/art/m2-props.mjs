// T-054 #3, #4, #7 — ô và đạo cụ M2 phần 2. Thư viện, không ghi file (generate-m2-props.mjs ghi).
// Ô mới nằm ở sheet RIÊNG `tiles-prison-m2` để `tiles/prison.png` (khung 0–58) giữ nguyên từng byte.
import { Canvas, spriteToCanvas, hexToRgb } from './png.mjs';
import { CHARS } from './palette.mjs';
import { buildTileset } from './generate-m1-assets.mjs';
import { deskCanvas, GRAPPLE, GRAPPLE_UP } from './m2-actions.mjs';
import { officeDesk } from './m2-npcs.mjs';

const col = (ch) => hexToRgb(CHARS[ch]);
const spr = (rows, name = 'prop') => spriteToCanvas(rows, CHARS, name);
const rng = (seed) => { let s = seed; return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); };
const clone = (c) => { const o = new Canvas(c.w, c.h); o.data.set(c.data); return o; };
const crop = (src, x0, y0, w, h) => { const c = new Canvas(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = src.get(x0 + x, y0 + y); c.set(x, y, p, p[3]); } return c; };
const over = (bg, rows, name, dx = 0, dy = 0) => { const c = clone(bg); c.blit(Array.isArray(rows) ? spr(rows, name) : rows, dx, dy); return c; };
const set = (c, x, y, k) => c.set(x, y, col(k));
const rect = (c, x, y, w, h, k) => c.fillRect(x, y, w, h, col(k));

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dith = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

const base = buildTileset().sheet;
const M1 = (i) => crop(base, i * 16, 0, 16, 16);
/** Ô nền / trang trí không được viền ink (art-style §4): đổi viền ink sang nâu tối cùng tông. */
const noInk = (c, to = '8') => { const o = clone(c), k = col('k'); for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const p = c.get(x, y); if (p[3] && p[0] === k[0] && p[1] === k[1] && p[2] === k[2]) set(o, x, y, to); } return o; };
export const FLOOR = M1(0), YARD = M1(1), WALL = M1(2);

// ================================================================== 1. Ô 16×16 (sheet tiles-prison-m2)
// ---- mép mái có chỗ bám `^` (16..18,21): cọc tre + gạch sứt + rễ cây xếp so le như một đường leo
const CLIMB_A = [
  '...kkkkk........',
  '..k22222k....V..',
  '...kk22kk...VvV.',
  '.....kk......v..',
  '..kkkkkkk.......',
  '.kYoLLLLok......',
  '..kkkkkkk.......',
  '...22222..kkkk..',
  '.........k2222k.',
  '.........k2222k.',
  '..........kkkk..',
  '..kkkkkkk.......',
  '.kYoLLLLok......',
  '..kkkkkkk.......',
  '...22222........',
  '................',
];
const CLIMB_B = [ // rễ cây lộc mọc từ mái thòng xuống
  '..kLlkkLlk......',
  '..kLlkklLk.V....',
  '...kLlkLlkVvV...',
  '...klLlLk..v....',
  '....kLllk.......',
  '....kLlk..kkkk..',
  '...kLlLk.k2222k.',
  '...kLkLlkk2222k.',
  '..kLlkklLkkkkk..',
  '.VkLk..kLk......',
  'VvkLlk.klLk.....',
  '.v.klk..kLk.....',
  '..kkkkk.klk.....',
  '.k22222k.k......',
  '.k22222k........',
  '..kkkkk.........',
];
const CLIMB_C = [
  '......kkkkkk....',
  '.V...k222222k...',
  'VvV...kk22kk....',
  '.v......kk......',
  '.......kkkkkkk..',
  '......kYoLLLLok.',
  '.......kkkkkkk..',
  '..kkkk..22222...',
  '.k2222k.........',
  '.k2222k.........',
  '..kkkk..........',
  '.......kkkkkkk..',
  '......kYoLLLLok.',
  '.......kkkkkkk..',
  '........22222...',
  '................',
];

// ---- rào tre (36..40,33)
function fence(seed, skip = []) {
  const c = clone(YARD);
  const r = rng(seed);
  const xs = [0, 3, 6, 10, 13], ws = [3, 3, 4, 3, 3];
  rect(c, 0, 4, 16, 12, '2');
  // hai nẹp ngang buộc lạt
  for (const y of [5, 11]) { rect(c, 0, y, 16, 2, 'l'); rect(c, 0, y + 1, 16, 1, '8'); }
  xs.forEach((x, i) => {
    if (skip.includes(i)) return;
    const top = Math.floor(r() * 3), w = ws[i];
    for (let y = top; y < 16; y++) {
      for (let k = 0; k < w; k++) set(c, x + k, y, k === 0 ? 'L' : k === w - 1 ? '8' : 'o');
    }
    set(c, x, top, 'l'); if (top > 0) set(c, x + 1, top - 1, 'L');
    const node = 3 + Math.floor(r() * 3); // mắt tre
    for (const ny of [node, node + 6]) for (let k = 0; k < w - 1; k++) set(c, x + k, ny, 'l');
    for (const y of [5, 11]) { set(c, x, y, '6'); set(c, x + 1, y + 1, 'W'); } // lạt buộc
  });
  return c;
}
function fenceGap() { // hai nan bị bẻ dạt, viền ink (chui được), qua khe thấy đất ngõ chợ sáng ấm
  const c = fence(5, [1, 2, 3]);
  c.blit(spr([
    '................',
    '..kk........kk..',
    '..kLk......kLk..',
    '..kLokkkkkkoLk..',
    '..kokk2222kkok..',
    '..kLk222222kLk..',
    '..kk22222222kk..',
    '.kLk22222222kLk.',
    '.kLk28888882kLk.',
    '.kok8l8ll8l8kok.',
    '.kLk8llLlll8kLk.',
    '.kk8lLllltLl8kk.',
    'kLk8lllLllll8kLk',
    'kokllLlllLlLlkok',
    'kLklLltlLlllLkLk',
    'kkkLllllllLllkkk',
  ], 'gap'), 0, 0);
  return c;
}
function logEnd(c, x, y, s = 5) { // đầu khúc củi
  const R = s === 5 ? ['.kkk.', 'kLLlk', 'kLl8k', 'kl88k', '.kkk.'] : ['.kkkk.', 'kLLLlk', 'kLllLk', 'kLlL8k', 'klL88k', '.kkkk.'];
  c.blit(spr(R, 'log'), x, y);
}
function woodpile() { // 48×16 trùm ba ô 37..39
  const c = new Canvas(48, 16);
  [0, 16, 32].forEach((x, i) => c.blit(fence(5 + i), x, 0));
  for (let i = 0; i < 5; i++) logEnd(c, 11 + i * 5, 0 + (i % 2), 5);
  for (let i = 0; i < 7; i++) logEnd(c, 6 + i * 5, 4 + (i % 3 === 1 ? 1 : 0), 6);
  for (let i = 0; i < 9; i++) logEnd(c, 1 + i * 5, 9 + (i % 2), 6);
  return c;
}
function fenceScraps(seed) { // chân rào sau khi khiêng củi đi: vỏ cây, dăm củi
  const c = fence(seed);
  c.blit(spr(['................', '..ll....L.......', '.lL8l..l8..lLl..', '..88.........8..'], 'scrap'), 0, 12);
  return c;
}

// ---- ngõ chợ
function marketGround(seed, paper = 0) {
  // đất nện xám ấm: nền stone như sân (áo nâu của mạ và áo tù vẫn nổi), hạt rơm và đất nâu cho khác sân lao
  const c = new Canvas(16, 16, col('4'));
  const r = rng(seed);
  for (let i = 0; i < 7; i++) { const x = Math.floor(r() * 15), y = Math.floor(r() * 16); set(c, x, y, 'l'); set(c, x + 1, y, r() < 0.5 ? 'l' : 'd'); }
  for (let i = 0; i < 6; i++) set(c, Math.floor(r() * 16), Math.floor(r() * 16), i % 2 ? 'L' : '5');
  for (let i = 0; i < 5; i++) set(c, Math.floor(r() * 16), Math.floor(r() * 16), 'm');
  for (let i = 0; i < paper; i++) { const x = Math.floor(r() * 15), y = Math.floor(r() * 15); set(c, x, y, 't'); if (r() < 0.45) set(c, x + 1, y + (r() < 0.5 ? 1 : 0), i % 3 ? 'r' : 'R'); }
  return c;
}
const PAPER_BITS = [ // xác pháo (overlay, nền trong): rải trên sân đêm 30 sau 0:00
  ['................', '...t............', '..........rt....', '................', '.....R..........', '.............t..', '.t..............', '........tr......', '................', '..r.............', '...........t....', '................', '......t.........', '.R............r.', '................', '................'],
  ['........t.......', '..tr............', '.............R..', '......t.........', '..........t.....', 't...............', '....rt....rt....', '................', '.......R......t.', '..t.............', '............t...', '.....tr.........', 'R...............', '.........t...r..', '...t............', '................'],
  ['.t....r.....t...', '....t....tr.....', '..R...t.......t.', '.....tr...R.....', 't.......t....rt.', '...rt.....t.....', '.t....t.R....t..', '....R....rt.....', '..t....t.....R..', 'r....t....t.....', '...t...rt....t..', '.R...t.....r....', '....t...t.R...t.', '.tr....R....t...', '.....t....t.....', '..t.........r...'],
];
// Bốn nhóm sạp 64×16 đúng nhãn FULL_FENCE_LANE.art.stallRows (hàng 35, x 36..51). Đêm Giao thừa chợ đã tan:
// sạp thu gọn, chỉ còn hàng sót. Vẽ bằng ink rồi đổi sang nâu tối (nền, không tương tác).
const YOKE = [ // quang gánh bánh bèo của mạ: hai thúng, đòn gánh gác ngang, chồng chén
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', 'kLoLLLLoLLLLoLLLLoLLLLoLLLLoLLLk', '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', '.....kL.Lk............kL.Lk.....', '....kL...Lk..kkkk....kL...Lk....', '...kkkkkkkkkk7WW7k..kkkkkkkkk...',
  '..kvVvVvVvVvkkkkkk.k77777777Wk..', '..kLoLoLoLoLk7WW7k.kLoLoLoLoLk..', '...kLoLoLoLkkkkkkk..kLoLoLoLk...', '....kkkkkkk.k6666k...kkkkkkk....',
];
const TRAYS = ['...kkkk...', '.kkLoLokk.', 'kLoLoLoLLk', '.kkkkkkkk.', 'kLoLoLoLLk', 'kkkkkkkkkk', 'kLLoLoLoLk', '.kkkkkkkk.', '.kLoloLlk.', '..kkkkkk..'];
const FIREWOOD = ['...kkkkkkkkkkk..', '..kLlLLlLlLLlLk.', '.kLllk6kLllk6kLk', '.klLlk6klLlk6klk', '.kLlLk6kLlLk6kLk', '..kllk6kllk6kl8k', '...kkkkkkkkkkkk.'];
const CHONG_LOW = ['kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', 'kLLLoLLLLoLLLLoLLLLoLLLLoLLLLk', 'kloloolooloolooloolooloolooolk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', '.kl8k....................kl8k.', '.kkkk....................kkkk.'];
const LEAVES = ['..kkkkkkk..', '.kVvVVvVVk.', 'kVVvVkLkVvk', 'kvVVvkLkVVk', 'kVvVVkLkvVk', '.kvVvkLkVk.', '..kkkkkkk..']; // bó lá dong buộc lạt
const SPLINTS = ['.kkkkkkk.', 'kLoLoLoLk', 'kLoLoLoLk', 'k6666666k', 'kLoLoLoLk', '.kkkkkkk.']; // bó lạt giang
const POT = ['kkkkkkk', 'kLlllk8'.slice(0, 5) + '8k', '.kll8k.', '.kkkkk.'];
const MARIGOLD = ['..kk.kk..', '.kYykYyk.', 'kyYokyYok', '.kokYkok.', '..kyYok..', '.VkvokvV.', '..vVvVv..'];
function stall(kind) {
  const c = new Canvas(64, 16);
  [0, 16, 32, 48].forEach((x, i) => c.blit(marketGround(40 + kind * 4 + i), x, 0));
  const put = (rows, x, y, n) => c.blit(spr(rows, n), x, y);
  if (kind === 0) { // thúng mủng, gánh củi, và gánh bánh bèo của mạ
    put(YOKE, 1, 5, 'yoke'); put(TRAYS, 35, 5, 'trays'); put(FIREWOOD, 47, 8, 'wood');
  } else if (kind === 1) { // lá dong, lạt giang
    put(CHONG_LOW, 2, 9, 'c'); put(LEAVES, 4, 3, 'l'); put(LEAVES, 16, 3, 'l'); put(SPLINTS, 34, 9, 's'); put(SPLINTS, 38, 5, 's'); put(LEAVES, 48, 8, 'l');
  } else if (kind === 2 || kind === 4) { // câu đối đỏ, tranh Tết (2: đêm 30) · bản ngày: trùm chiếu, không đỏ (4)
    if (kind === 2) {
      put(['kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', 'kLLoLLLLoLLLLoLLLLoLLLLoLLLLoLLLLoLLLLoLk'.slice(0, 40), 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk'], 2, 1, 'rack');
      for (const x of [2, 39]) { rect(c, x, 4, 3, 11, 'k'); rect(c, x + 1, 4, 1, 10, 'L'); }
      for (const x of [7, 13, 32]) { rect(c, x, 4, 4, 10, 'R'); rect(c, x, 4, 3, 9, 't'); for (const y of [5, 7, 8, 10]) set(c, x + 1, y, 'k'); set(c, x + 2, 6, 'k'); set(c, x, 9, 'k'); }
      rect(c, 19, 4, 11, 9, 'k'); rect(c, 20, 4, 9, 8, '7'); // tranh gà
      put(['....r..', '.t.yyr.', 'rttyyy.', '.ryyyy.', '..yyv..', '..o.o..'], 21, 5, 'hen');
    } else {
      put(CHONG_LOW, 4, 9, 'c'); put(['.kkkkkkkkkkkkkkkkkkkkkkkk.', 'kWLWWLWWLWWLWWLWWLWWLWWLWk', 'k5WL5WL5WL5WL5WL5WL5WL5WLk', '.kkkkkkkkkkkkkkkkkkkkkkkk.'], 6, 5, 'mat');
    }
    put(['.kkkkkkkkkkkkkk.', 'kWL5WL5WL5WL5WLk', 'kLWWLWWLWWLWWLWk', '.kkkkkkkkkkkkkk.'], 46, 10, 'roll'); put(['.kkkkkkkkkk.', 'kWL5WL5WL5Wk', '.kkkkkkkkkk.'], 48, 7, 'roll2');
  } else { // cúc vạn thọ, cành mai
    for (const x of [2, 13, 24]) { put(POT, x + 1, 12, 'pot'); put(MARIGOLD, x, 5, 'cuc'); }
    put(TRAYS.slice(4), 35, 9, 'tray');
    put(['.....k....k...', '..Y.kl.Y.kl.Y.', '.YoYkl.oYkl.oY', '..Yklkklkl..Y.', '...klklkl.Y...', '.Y..kllk.YoY..', 'YoY..klk..Y...', '.Y...kllk.....', '....kiIIik....', '...kiIWWIik...', '...kiiIIiik...', '....kkkkkk....'], 48, 3, 'mai');
  }
  return c;
}
const BARRIER = [
  '...kk......kk...', '...kLk....kLk...', 'kkkkLkkkkkkLkkkk', 'oLLoLLLoLLLLoLLL', 'lolLololLloolLol', 'kkkkLkkkkkkLkkkk', '...kLk....kLk...', '...kok....kok...',
  'kkkkLkkkkkkLkkkk', 'LLoLLLLoLLoLLLLo', 'olLoloLloloLolol', 'kkkkLkkkkkkLkkkk', '...kLk....kLk...', '...klk....klk...', '..k88k....k88k..', '..kkkk....kkkk..',
];
// mặt nhà phố chợ (hàng 38): 5 ô ghép được
function house(kind) {
  const c = new Canvas(16, 16, col('l'));
  rect(c, 0, 0, 16, 3, 'm'); for (let x = 0; x < 16; x += 4) { set(c, x, 2, '2'); set(c, x + 1, 1, '5'); set(c, x + 2, 1, '4'); } // mái hiên ngói xám
  rect(c, 0, 3, 16, 1, '8');
  for (let x = 0; x < 16; x += 4) { for (let y = 4; y < 15; y++) { set(c, x, y, '8'); set(c, x + 1, y, 'L'); } } // cửa lùa ván
  rect(c, 0, 15, 16, 1, '8');
  if (kind === 'couplet') { // câu đối giấy đỏ: nét mực gợi chữ, không viết chữ cụ thể
    for (const x of [2, 10]) { rect(c, x - 1, 4, 6, 11, 'R'); rect(c, x, 4, 4, 11, 't'); for (const [dx, dy] of [[1, 5], [2, 6], [1, 8], [2, 8], [1, 9], [2, 11], [1, 12], [2, 13]]) set(c, x + dx, dy, 'k'); }
  }
  if (kind === 'window') { rect(c, 3, 5, 10, 7, '8'); rect(c, 4, 6, 8, 5, 'y'); rect(c, 5, 7, 6, 3, 'Y'); for (const x of [6, 9]) rect(c, x, 6, 1, 5, 'l'); }
  if (kind === 'family') { // cửa sổ sáng, cả nhà quây quần: bóng người xa của đêm Giao thừa
    rect(c, 1, 4, 14, 10, '8'); rect(c, 2, 5, 12, 8, 'y'); rect(c, 3, 5, 10, 3, 'Y');
    c.blit(spr(['..22........', '.2222...22..', '.2222..2222.', '..22.22.22..', '.2222222222.', '222222222222', '222222222222'], 'family'), 2, 6);
  }
  if (kind === 'door') { rect(c, 2, 4, 12, 11, '8'); rect(c, 3, 5, 5, 10, 'l'); rect(c, 8, 5, 5, 10, 'l'); rect(c, 7, 5, 1, 10, 'k'); set(c, 6, 10, 'o'); set(c, 9, 10, 'o'); rect(c, 5, 5, 6, 3, 't'); for (const [x, y] of [[6, 6], [8, 5], [9, 7]]) set(c, x, y, 'k'); }
  return c;
}
const LANTERN_PAPER = [
  ['.......k........', '......kLk.......', '.....kkokk......', '....krttrrk.....', '...krtYYttrk....', '...ktYFFYttk....', '...ktYFFYttk....', '...krtYYttrk....', '....krttrrk.....', '.....kkokk......', '......kyk.......', '......kyk.......', '.......y........', '................', '................', '................'],
  ['.......k........', '......kLk.......', '.....kkokk......', '....krttrrk.....', '...krttYYtrk....', '...kttYFFYtk....', '...ktYFFFYtk....', '...krtYYYtrk....', '....krttrrk.....', '.....kkokk......', '......kyk.......', '.......yk.......', '.......y........', '................', '................', '................'],
];
// Tường đồn lính (cột 56) sau rào chắn: "Đầu ngõ có lính". Bóng lính chỉ là hình ngược sáng, không viền ink, không khố xanh.
function postWall(kind) {
  const c = new Canvas(16, 16, col('5'));
  rect(c, 0, 0, 16, 2, '6'); rect(c, 0, 2, 16, 1, 'm'); rect(c, 0, 13, 16, 3, '4'); rect(c, 0, 13, 16, 1, 'm');
  for (const [x, y] of [[3, 5], [11, 7], [6, 10], [13, 4]]) { set(c, x, y, '4'); set(c, x + 1, y, '4'); }
  if (kind === 'guard') {
    for (let y = 2; y < 16; y++) for (let x = 1; x < 15; x++) { const d = Math.hypot(x - 8, (y - 7) * 1.1) / 10 + (dith(x, y) - 0.5) * 0.3; set(c, x, y, d < 0.35 ? 'y' : d < 0.65 ? 'o' : d < 0.95 ? 'l' : '8'); }
    c.blit(spr(['......22......', '....222222....', '.222222222222.', '....2222......', '....2222......', '...222222.....', '..22222222....', '..22222222....', '..22222222....', '...222222.....', '...22..22.....', '...22..22.....', '...22..22.....'], 'postGuard'), 1, 3);
  }
  return c;
}

// ---- thang xưởng (45,14) + cửa mái (45,13)
const LADDER = [
  '...kLk....kLk...', '...kLkkkkkkLk...', '...kLLLLLLLLk...', '...kLkkkkkkok...', '...kLk....kok...', '...kLkkkkkkok...', '...kLLLLLLLLk...', '...kLkkkkkkok...',
  '..kLLk....koLk..', '..kLkkkkkkkkLk..', '..kLLLLLLLLLLk..', '..kLkkkkkkkkok..', '..kLk......kok..', '..kLk......kok..', '..kkk......kkk..', '...22......22...',
];
const HATCH_LOCKED = [
  'kkkkkkkkkkkkkkkk', 'kLLLLLLLLLLLLLLk', 'kLlllllllllllllk', 'k88888888888888k', 'kLllllkkkklllllk', 'kLlllkIiiIkllllk', 'k8888kIkkIk8888k', 'kLllkkkkkkkklllk',
  'kLllkoYooooklllk', 'k888kookkook888k', 'kLllkookkooklllk', 'kLllkooooooklllk', 'k8888kkkkkk8888k', 'kLklllllllllkLlk', 'kLLkkkkkkkkkkLLk', 'kkkkLk....kLkkkk',
];
const HATCH_OPEN = [
  'kkkkkkkkkkkkkkkk', 'kl8nnnnnnnnnn8lk', 'kl8nnn6nnnnnn8lk', 'kl8nnnnnnnn5n8lk', 'kl8nn5nnnnnnn8lk', 'kl8nnnnnnnnnn8lk', 'kl8kLknnnnkLk8lk', 'kl8kLkkkkkkLk8lk',
  'kl8kLLLLLLLLk8lk', 'kl8kLkkkkkkok8lk', 'kl8kLk2222kok8lk', 'kl8kLkkkkkkok8lk', 'kl8kLLLLLLLLk8lk', 'kl8kLkkkkkkok8lk', 'kkkkLk2222kokkkk', '...kLk....kok...',
];

// ---- W1: hình cá khắc tường + 8 viên gạch (hàng 21, cột 10..14). Miệng cá quay TÂY (trái).
function brickWall(kind) {
  const c = new Canvas(16, 16, col('4'));
  rect(c, 0, 0, 16, 1, '6'); rect(c, 0, 1, 16, 1, 'm');
  // hai hàng gạch đếm được: mỗi ô bản đồ đúng một viên mỗi hàng
  for (const [y, h] of [[6, 4], [11, 4]]) { rect(c, 0, y, 16, h, '5'); rect(c, 0, y + h - 1, 16, 1, '4'); rect(c, 0, y, 1, h, 'm'); rect(c, 0, y - 1, 16, 1, 'm'); set(c, 1, y, '6'); set(c, 2, y, '6'); }
  rect(c, 0, 15, 16, 1, 'm');
  if (kind === 'verse') for (const [x0, y] of [[2, 2], [3, 3], [2, 4]]) for (let x = x0; x < 14; x++) if ((x * 5 + y * 3) % 7 > 1) set(c, x, y, y === 3 ? '6' : 'k');
  if (kind === 'loose') { rect(c, 1, 11, 15, 4, 'k'); rect(c, 2, 12, 13, 3, '2'); rect(c, 4, 12, 7, 2, '7'); rect(c, 5, 13, 5, 1, 'W'); }
  return c;
}
const FISH = [ // nét khắc: rãnh mực, gờ sáng bên dưới (ánh sáng từ trên-trái)
  '................', '................', '.....kkkkk......', '...kk77777kk..kk', '..k77....k77kk7k', '.k7.k....k..77.k', 'k7.......k.....k', '.kk......k..kk.k', '.7kk....k..k77kk', '..77kkkkkkk7..77', '....7777777.....', '................', '................', '................', '................', '................',
];

// ================================================================== danh sách ô
export function buildTilesM2() {
  const list = [];
  const add = (key, label, canvas, extra = {}) => list.push({ key, label, canvas, ...extra });
  add('climb_a', 'Mép mái có chỗ bám A', over(WALL, CLIMB_A, 'climbA'));
  add('climb_b', 'Mép mái có chỗ bám B (rễ cây)', over(WALL, CLIMB_B, 'climbB'));
  add('climb_c', 'Mép mái có chỗ bám C', over(WALL, CLIMB_C, 'climbC'));
  add('fence_a', 'Rào tre A', fence(11));
  add('fence_b', 'Rào tre B', fence(23));
  const wp = noInk(woodpile());
  ['l', 'm', 'r'].forEach((k, i) => add(`woodpile_${k}`, `Đống củi che rào (${['trái', 'giữa', 'phải'][i]})`, crop(wp, i * 16, 0, 16, 16)));
  add('fence_gap', 'Khe rào (đêm 30)', fenceGap());
  add('fence_scrap_l', 'Rào + dăm củi (trái)', fenceScraps(5));
  add('fence_scrap_r', 'Rào + dăm củi (phải)', fenceScraps(7));
  add('market_a', 'Đất ngõ chợ A', marketGround(1));
  add('market_b', 'Đất ngõ chợ B (ít xác pháo)', marketGround(2, 4));
  add('market_c', 'Đất ngõ chợ C (nhiều xác pháo)', marketGround(3, 13));
  [['ganh', 'thúng mủng, gánh củi, gánh bánh bèo'], ['la', 'lá dong, lạt giang'], ['chu', 'câu đối, tranh Tết'], ['hoa', 'cúc vạn thọ, cành mai'], ['chu_dong', 'câu đối: trùm chiếu (ngày)']].forEach(([n, vi], k) => { const s = noInk(stall(k)); for (let i = 0; i < 4; i++) add(`stall_${n}_${i}`, `Sạp ${vi} ${i}`, crop(s, i * 16, 0, 16, 16)); });
  add('alley_barrier', 'Rào chắn đầu ngõ', noInk(over(marketGround(9), BARRIER, 'barrier')));
  add('house_plain', 'Mặt nhà phố chợ', house('plain'));
  add('house_couplet', 'Mặt nhà: đôi câu đối', house('couplet'));
  add('house_door', 'Mặt nhà: cửa, giấy đỏ', house('door'));
  add('house_window', 'Mặt nhà: cửa sổ sáng đèn', house('window'));
  add('house_family', 'Mặt nhà: bóng cả nhà sau cửa sổ', house('family'));
  add('post_wall', 'Tường đồn lính đầu ngõ', postWall('plain'));
  add('post_guard', 'Đồn lính: bóng lính ngược sáng', postWall('guard'));
  add('hatch_locked', 'Cửa mái xưởng (khóa)', spr(HATCH_LOCKED.map((r) => r.replace(/\./g, 'l')), 'hatchL'));
  add('hatch_open', 'Cửa mái xưởng (mở)', over(FLOOR, HATCH_OPEN, 'hatchO'));
  add('w1_brick', 'W1: hai viên gạch', brickWall('plain'));
  add('w1_brick_verse', 'W1: gạch + vè khắc', brickWall('verse'));
  add('w1_brick_loose', 'W1: viên sát nền đã rút, lộ giấy', brickWall('loose'));
  add('w1_fish', 'W1: hình cá khắc (miệng quay trái)', over(brickWall('plain'), FISH, 'fish', 0, 0));
  add('ladder', 'Thang xưởng (overlay)', spr(LADDER, 'ladder'), { overlay: true });
  add('lantern_a', 'Lồng đèn giấy a (overlay)', noInk(spr(LANTERN_PAPER[0], 'lanternA'), 'R'), { overlay: true });
  add('lantern_b', 'Lồng đèn giấy b (overlay)', noInk(spr(LANTERN_PAPER[1], 'lanternB'), 'R'), { overlay: true });
  PAPER_BITS.forEach((r, i) => add(`paper_bits_${i}`, `Xác pháo ${['thưa', 'vừa', 'dày'][i]} (overlay)`, spr(r, `bits${i}`), { overlay: true }));
  add('cloth_shadow', 'Bóng áo phơi trên đất (overlay)', (() => { const c = new Canvas(16, 16); const R = ['..............', '..kkkk..kkkk..', '.kkkkkkkkkkkk.', '.kkkkkkkkkkkk.', '..kkkk..kkkk..', '..kkkk..kkkk..', '..kkkk..kkkk..', '...kk....kk...']; R.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'k' && (x + y) % 2 === 0) set(c, x + 1, y + 4, '2'); })); return c; })(), { overlay: true });
  for (const f of [0, 1]) add(`boat_glow_${'ab'[f]}`, `Quầng đèn ghe loang xuống nước ${'ab'[f]} (overlay)`, (() => { const c = new Canvas(16, 16); [[6, 0, 'Y'], [5, 1, 'y'], [7, 1, 'y'], [6, 3, 'y'], [4, 4, 'o'], [8, 4, 'o'], [6, 6, 'o'], [5, 8, 'o'], [7, 10, 'o']].forEach(([x, y, k], i) => { const dx = (i + f) % 2 ? 1 : 0; set(c, x + dx, y, k); if (y < 7) set(c, x + dx + 1, y, k); }); return c; })(), { overlay: true });
  const pick = (y) => { const c = new Canvas(16, 16); for (const [x, d] of [[0, 1], [15, -1]]) for (let k = 0; k < 3; k++) { set(c, x + d * k, y, '7'); set(c, x + d * k, y + 4, '7'); } for (let k = 0; k < 5; k++) if (k !== 2) { set(c, 0, y + k, '7'); set(c, 15, y + k, '7'); } return c; };
  add('w1_mark_top', 'W1: dấu góc chọn viên hàng trên (overlay)', pick(5), { overlay: true });
  add('w1_mark_bottom', 'W1: dấu góc chọn viên sát nền (overlay)', pick(10), { overlay: true });
  return list;
}

// ================================================================== 2. Đạo cụ 24×32 (gốc neo giữa đáy), key props-m2
const PW = 24, PH = 32;
const JAR = ['.....kkkkkkkkkk.....', '....kLoLLLLLoLLk....', '....kkkkkkkkkkkk....', '...k8llllllllll8k...', '..k8lLLlllllllll8k..', '..klLLlllllllllllk..', '..klLlllllllllll8k..', '..k8oooooooooooo8k..', '..k88lllllllllll8k..', '...k88lllllllll8k...', '....k8888888888k....', '.....kkkkkkkkkk.....']; // chum sành da lươn: nâu, không đỏ
function at(rows, dx, dy, c = new Canvas(PW, PH)) { c.blit(spr(rows.map((r) => r), 'p24'), dx, dy); return c; }
function jar(state) {
  if (state === 'idle') return at(JAR, 2, 20);
  const c = at(['....kkkkkkkkkkkk....', '....knnInnnnInnk....', ...JAR.slice(3)], 2, 21);
  if (state === 'a') { at(['...I......6.....', '6....6.......I..', '..I..I..6..I....', '......6..I...6..', '..I..kIIk..I....'], 4, 16, c); at(['kkkkkkk', 'kLoLoLk', 'kkkkkkk'], 0, 29, c); }
  if (state === 'b') { at(['......6....I....', '..6.......6.....', '.I...I..I....6..', '....6..6...I....', '..I..I..kIIk....'], 4, 15, c); at(['kkkkkkk', 'kLoLoLk', 'kkkkkkk'], 0, 29, c); }
  if (state === 'done') { at(['kkkkkkk', 'kLoLoLk', 'kkkkkkk'], 0, 29, c); at(['.III.', 'InInI', '.II..'], 19, 29, c); }
  return c;
}
const SACK = ['.......kkkkk........', '......kLlLlLk.......', '.......kk6kk........', '.....kk56665kk......', '....k5666666655k....', '...k566666666655k...', '..k56666mmm666555k..', '..k5666mm6mm66555k..', '..k56666mmm666555k..', '..k55666666665554k..', '...k555566655554k...', '....kkkkkkkkkkkk....'];
function sack(state) {
  if (state === 'idle') { const c = at(SACK, 2, 20); at(['..kkkk..', '.k6665k.', 'k666655k', 'k655554k', '.kkkkkk.'], 14, 27, c); return c; }
  const open = ['....kkkkkkkkkk......', '...kYoLoLYoLLok.....', '....kkoLYoLokk......', '...k5kkkkkkkk5k.....', ...SACK.slice(4)];
  const c = at(open, 2, 20);
  if (state === 'a') at(['..L......o......', '.....Y.......L..', '...o....L..o....', '......L...Y.....'], 3, 15, c);
  if (state === 'b') at(['......o....L....', '..Y......L......', '....L..o.....Y..', '..o......L......'], 3, 14, c);
  at(state === 'done' ? ['....kkkkkk....', '..kkoLYoLokkk.', '.kLoLoLLoLYoLk', 'kLYoLoLoYLoLok', '.kkkkkkkkkkkk.'] : ['...kkkk...', '.kkoLYokk.', 'kLoLoLLoLk', '.kkkkkkkk.'], state === 'done' ? 10 : 13, state === 'done' ? 27 : 28, c);
  return c;
}
const BEAM = ['kkkkkkkkkkkkkkkkkkkkkkkk', 'LLLLLlLLLLLLLLLlLLLLLLLL', 'lllllllllllLllllllllllll', 'l8lllll8lllllll8llllll8l', '888888888888888888888888', 'kkkkkkkkkkkkkkkkkkkkkkkk'];
function beam(state) { // xà ngang ở mép trên, bọc vải buộc dây treo; khung 32 px cao để xà nằm trên đầu lính
  const c = new Canvas(PW, PH);
  at(BEAM, 0, 0, c);
  const B = ['..k...k..', '..kL.Lk..', '.kkLkLkk.', 'kLoLoLoLk', 'kGgLgLggk', 'kgGLgLggk', 'kgLgggLgk', '.kgggggk.', '..kkkkk..'];
  if (state === 'done') { // bọc tuột một dây, vải thõng, rỗng
    at(['..kL.....', '..kL.....', '.kGgk....', '.kggGk...', '..kggk...', '..kgGgk..', '...kggk..', '...kgk...', '....k....'], 6, 5, c);
    at(['..kkkkk...', '.kGggGgkk.', 'kggGgggGgk', '.kkkkkkkk.'], 9, 28, c);
    return c;
  }
  const dx = state === 'a' ? -2 : state === 'b' ? 2 : 0;
  at(B, 8 + dx, 5, c);
  if (state !== 'idle') at(state === 'a' ? ['5....5....5', '..5....5...', '....5....5.'] : ['..5....5...', '5....5....5', '...5....5..'], 6, 17, c); // bụi rơi
  else rect(c, 8, 31, 8, 1, '2');
  return c;
}
const CHONG = ['........................', 'kkkkkkkkkkkkkkkkkkkkkkkk', 'kLoLoLoLoLoLoLoLoLoLoLok', 'kLLLLLLLLLLLLLLLLLLLLLLk', 'koLoLoLoLoLoLoLoLoLoLoLk', 'kLLLLLLLLLLLLLLLLLLLLLLk', 'kLoLoLoLoLoLoLoLoLoLoLok', 'kkkkkkkkkkkkkkkkkkkkkkkk', 'kllk................kllk', 'kl8k................kl8k', 'kkkk................kkkk'];
function clothesline(taken) { // dây phơi (36,30): hai cọc tre, áo tù + khăn; lấy dây rồi thì áo vắt trên cọc
  const c = new Canvas(PW, PH);
  for (const x of [1, 20]) at(['kkk', ...Array(20).fill('kLk'), 'kkk'].map((r, i) => (i % 6 === 4 ? 'kok' : r)), x, 10, c);
  if (!taken) {
    rect(c, 3, 12, 18, 1, 'L'); set(c, 10, 13, 'L'); set(c, 12, 13, 'L');
    at(['kkkkkkkk', 'kGgkkGgk', 'kgggggGk', 'kkggggkk', '.kgggGk.', '.kggggk.', '.kgGggk.', '.kkkkkk.'], 4, 12, c); at(['kkkkkk', 'k7W77k', 'k77W7k', 'k7777k', 'kW77Wk', 'kkkkkk'], 13, 12, c);
  } else { at(['.kkkk.', 'kGgggk', 'kgGggk', 'kggGgk', '.kkgk.', '..kk..'], 0, 12, c); at(['.kkkkkkk.', 'k7W77ggGk', '.kkkkkkk.'], 8, 29, c); }
  return c;
}
export function buildProps24() {
  const list = [];
  const add = (key, label, canvas) => list.push({ key, label, canvas });
  for (const [k, vi, fn] of [['jar', 'Chum nước', jar], ['sack', 'Bao trấu', sack], ['beam', 'Bọc đồ trên xà', beam]]) {
    for (const st of ['idle', 'a', 'b', 'done']) add(`hide_${k}_${st}`, `${vi}: ${{ idle: 'nguyên', a: 'đang lục 1', b: 'đang lục 2', done: 'lục xong, rỗng' }[st]}`, fn(st));
  }
  add('writing_desk', 'Bàn viết thấp (Khải)', deskCanvas({ paper: true, written: 0 }));
  add('office_desk', 'Bàn giấy văn phòng', officeDesk());
  add('beam_ext', 'Xà nhà: đoạn nối hai bên', at(BEAM, 0, 0));
  add('clothesline', 'Dây phơi: còn dây', clothesline(false));
  add('clothesline_taken', 'Dây phơi: đã lấy dây', clothesline(true));
  add('bamboo_bed', 'Chõng tre góc nhà ăn', at(CHONG, 0, 21));
  return list;
}

// ================================================================== 3. Đạo cụ 16×16, key props-m2-16
const ROPE_ROW = (y) => { const t = y % 3; return `......k${t === 0 ? '8' : 'L'}${t === 2 ? '8' : 'L'}k......`; };
const ROPE_SEG = Array.from({ length: 15 }, (_, y) => ROPE_ROW(y)).concat([ROPE_ROW(0)]);
const BOWL = ['................', '................', '................', '................', '................', '................', '....kkkkkkkk....', '...k66666666k...', '...kkkkkkkkkk...', '...k77777777k...', '....kI7II7Ik....', '.....kWWWWk.....', '......kkkk......', '.....222222.....', '................', '................'];
const FISH_BOWL = ['................', '................', '................', '.k......kkkk....', 'kIkk.kkkIIIIkk..', 'kI6IkI6I6IIkIIk.', 'kIIIII6III6IIIk.', '.kkkIIIIIIIIkk..', '...kkkkkkkkkk...', '...k77777777k...', '....kI7II7Ik....', '.....kWWWWk.....', '......kkkk......', '.....222222.....', '................', '................']; // khúc cá nguyên, đuôi thò khỏi miệng bát
export function buildProps16() {
  const list = [];
  const add = (key, label, canvas) => list.push({ key, label, canvas });
  // đoạn dây xếp chồng dọc: nhịp xoắn 3 px, 15 px + 1 → dùng bước 15 px hoặc chồng 1 px để liền vân
  add('rope_seg', 'Dây thừng: đoạn giữa', spr(ROPE_SEG, 'ropeSeg'));
  add('rope_end', 'Dây thừng: đuôi cuộn trên cát (dây tới từ phía tường ở dưới)', spr([ROPE_ROW(0), ROPE_ROW(1), ROPE_ROW(2), ROPE_ROW(0), ROPE_ROW(1), '......kLLk......', '....kkkLLkkk....', '..kkL8LLL8LLkk..', '.kLLkkkkkkkL8Lk.', '.k8Lk.....kkLLk.', '.kLL8kkkkkL8LLk.', '..kkLLL8LLLLkk..', '....kkkkkkkkL8k.', '...........kkLLk', '.............kk.', '................'].reverse(), 'ropeEnd'));
  add('grapple', 'Dây móc (nằm)', (() => { const c = new Canvas(16, 16); c.blit(spr(GRAPPLE, 'g'), 1, 6); c.blit(spr(['.kkkk.', 'kL8LLk', 'k8kkLk', 'kLkk8k', 'kLL8Lk', '.kkkk.'], 'coil'), 9, 9); return c; })());
  add('grapple_fly', 'Móc đang bay', (() => { const c = new Canvas(16, 16); c.blit(spr(GRAPPLE_UP, 'g'), 4, 1); for (let y = 8; y < 16; y++) { const x = 7 + (y % 4 < 2 ? 0 : 1); set(c, x, y, y % 3 ? 'L' : '8'); } return c; })());
  add('bowl_plain', 'Bát cơm tù (thường)', spr(BOWL, 'bowl'));
  const steam = (rows) => { const c = spr(FISH_BOWL, 'fishBowl'); c.blit(spr(rows, 'st'), 0, 0); return c; };
  add('bowl_fish_a', 'Bát cá (dấu hiệu 1) a', steam(['......6...6.....', '.......6...6....', '................']));
  add('bowl_fish_b', 'Bát cá (dấu hiệu 1) b', steam(['.......6...6....', '......6...6.....', '................']));
  return list;
}

// ================================================================== 4. Đồ Tết ba bậc, 16×32, key props-tet
const VASE = ['....kkkkkkkk....', '.....kiIIik.....', '....kiIIIIik....', '...kiI6IIIIik...', '...kIIWWWWIIk...', '...kiiIIIIiik...', '....kiiiiiik....', '.....kkkkkk.....']; // chậu men lam
function mai(step) {
  const c = new Canvas(16, 32);
  const branch = [ // cành trụi đã tuốt lá
    '..k.......k.....', '..kl.....kl..k..', '...kl...kl..kl..', 'k...kl..kl.kl...', 'lk...kl.klkl....', '.lk..klklkl.....', '..lk..klklk...k.', '...lk.kllk...kl.', '....lkkllk..kl..', '.....klllk.kl...', '......kllkkl....', '......klllk.....', '.......kllk.....', '.......kllk.....', '......kllk......', '......kllk......', '.......kllk.....', '.......kllk.....',
  ];
  at16(c, branch, 0, 6);
  at16(c, VASE, 0, 24);
  const flowers = [[2, 6], [10, 6], [13, 7], [1, 9], [5, 9], [9, 9], [12, 10], [3, 12], [8, 12], [14, 12], [6, 14], [11, 14], [4, 15], [9, 17], [12, 16]];
  if (step === 2) { flowers.forEach(([x, y], i) => { if (i % 4 === 1) flower(c, x, y); else set(c, x, y, i % 2 ? 'V' : 'v'); }); }
  if (step === 3) { flowers.forEach(([x, y]) => flower(c, x, y)); [[1, 31], [4, 30], [12, 31], [14, 30]].forEach(([x, y]) => set(c, x, y, 'Y')); }
  return c;
}
function flower(c, x, y) { set(c, x, y, 'o'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(c, x + dx, y + dy, 'Y'); }
function at16(c, rows, dx, dy) { c.blit(spr(rows, 'tet'), dx, dy); }
function strip(c, x, y, h) { // dải giấy đỏ, nét mực gợi chữ
  rect(c, x - 1, y - 1, 6, h + 2, 'k'); rect(c, x, y, 4, h, 't'); rect(c, x, y, 4, 1, 'Y'); rect(c, x, y + h - 1, 4, 1, 'Y');
  for (let k = y + 3; k < y + h - 3; k += 4) { set(c, x + 1, k, 'k'); set(c, x + 2, k, 'k'); set(c, x + 1, k + 1, 'k'); set(c, x + 2, k + 2, 'k'); }
}
function couplet(step) {
  const c = new Canvas(16, 32);
  if (step === 1) { // hai cây đinh và vệt keo cũ
    for (const x of [3, 12]) { set(c, x, 5, 'i'); set(c, x, 6, 'I'); rect(c, x - 1, 8, 3, 12, 'W'); for (let y = 8; y < 20; y += 2) set(c, x - 1 + (y % 3), y, '5'); }
  } else if (step === 2) { // một dải giấy hồng điều mới, bên kia còn trống
    strip(c, 2, 6, 20); set(c, 12, 5, 'i'); set(c, 12, 6, 'I');
  } else {
    strip(c, 2, 8, 22); strip(c, 10, 8, 22);
    rect(c, 1, 1, 14, 6, 'k'); rect(c, 2, 2, 12, 4, 't'); for (const x of [4, 8, 11]) { set(c, x, 3, 'k'); set(c, x + 1, 3, 'k'); set(c, x, 4, 'k'); } rect(c, 2, 2, 12, 1, 'Y');
  }
  return c;
}
const CAKE = ['.kk.', 'kLLk', 'kVvk', 'kLLk', 'kVVk', 'kvVk', 'kLLk', 'kVvk', 'kVVk', 'kLLk', 'kvVk', '.kk.'];
function cakes(step) {
  const c = new Canvas(16, 32);
  if (step === 1) { // bó lá chuối, ống lạt, rá nếp
    at16(c, ['......kkkkkk....', '....kkVvVVvVkk..', '..kkVvVVvVVvVVk.', '.kVVvVVvVLLVvVk.', '.kvVVvVVvLLvVvk.', '.kVvVVvVVLLVVk..', '..kkkkkkkkkkk...', '.kkkkkkkkkkkk...', 'kLoLoLoLoLoLLk..', 'k7777W7777W7Lk..', '.kLoLoLoLoLok...', '..kkkkkkkkkk....'], 0, 20);
    return c;
  }
  at16(c, ['.kkkkkkkkkkkkkk.', 'kLoLLLoLLLoLLLLk', '.kkkkkkkkkkkkkk.'], 0, 4);
  const xs = step === 2 ? [3, 9] : [0, 4, 8, 12];
  xs.forEach((x, i) => { const y = 9 + (i % 2); rect(c, x + 1, 7, 1, y - 7, 'L'); at16(c, CAKE, x, y); if (step === 3) { rect(c, x + 1, y + 5, 2, 1, 't'); } });
  if (step === 3) at16(c, ['..kkkkkkkkkkkk..', '.kLoLoLoLoLoLLk.', '..kVvkkVvkkVvk..', '..kkkkkkkkkkkk..'], 0, 26);
  return c;
}
function altar(step) {
  const c = new Canvas(16, 32);
  at16(c, ['kkkkkkkkkkkkkkkk', 'kLLLLLLLLLLLLLLk', 'kkkkkkkkkkkkkkkk', '.kl8........l8k.', '.kl8........l8k.', '.kl8........l8k.', '.kk..........kk.'], 0, 25);
  const bowl = ['.kkkkk.', 'kI7I77k', 'k77I7Wk', '.kkkkk.'];
  at16(c, bowl, 5, 21);
  if (step >= 2) { for (const x of [7, 8]) { for (let y = 16; y < 21; y++) set(c, x, y, 'L'); } set(c, 7, 15, 'o'); set(c, 8, 15, 'o'); at16(c, ['.k.', 'k7k', 'kyk', 'kkk'], 1, 21); }
  if (step === 3) {
    for (const x of [6, 8, 10]) { for (let y = 14; y < 21; y++) set(c, x, y, 'L'); set(c, x, 13, 't'); }
    set(c, 7, 11, '6'); set(c, 8, 9, '6'); set(c, 9, 10, '6'); set(c, 7, 8, '6');
    at16(c, bowl, 5, 21);
    at16(c, ['..k.', '.kYk', 'kYFk', 'kyyk', '.kk.'], 1, 20); // đèn dầu
    at16(c, ['.kkk', 'kVVk', 'kLLk', 'kvVk'], 12, 21); // bánh tét
    rect(c, 5, 26, 6, 4, 'k'); rect(c, 6, 26, 4, 3, 't'); set(c, 7, 27, 'k'); set(c, 8, 27, 'k'); // giấy đỏ thả mép bàn
  }
  return c;
}
function firecracker(step) {
  const c = new Canvas(16, 32);
  at16(c, ['kkkkkkkkkkkk....', 'LLoLLLoLLLoLk...', 'kkkkkkkkkkkkk...'], 0, 2); // cần tre
  if (step === 1) { set(c, 10, 5, 'L'); set(c, 10, 6, 'L'); return c; }
  if (step === 2) { at16(c, ['....L.....', '..kkkkkkk.', '.k77W777Wk', '.k7777ttWk', '.k7W77ttWk', '.kW77777Wk', '..kkkkkkk.'], 5, 5); return c; } // phong pháo còn gói giấy, một dấu đỏ
  for (let y = 5; y < 26; y++) set(c, 10, y, 'L');
  for (let i = 0; i < 10; i++) { // từng cặp pháo tép
    const y = 6 + i * 2, w = i % 2;
    for (const x of [6 - w, 12 + w]) { rect(c, x - 1, y, 4, 2, 'k'); rect(c, x, y, 2, 2, i % 3 === 2 ? 'r' : 't'); }
    set(c, 9, y + 1, 't'); set(c, 11, y + 1, 't');
  }
  rect(c, 8, 26, 5, 4, 'k'); rect(c, 9, 26, 3, 3, 't'); set(c, 10, 27, 'Y'); // pháo đùng cuối dây
  [[2, 31], [5, 30], [8, 31], [13, 31], [14, 30]].forEach(([x, y], i) => set(c, x, y, i % 2 ? 'r' : 't'));
  return c;
}
export const TET_KINDS = [['mai', 'Cành mai', mai], ['couplet', 'Câu đối', couplet], ['banh_tet', 'Bánh tét', cakes], ['altar', 'Bàn cúng nhỏ', altar], ['phao', 'Dây pháo', firecracker]];
export function buildTet() {
  const list = [];
  for (const [k, vi, fn] of TET_KINDS) for (const s of [1, 2, 3]) list.push({ key: `${k}_${s}`, label: `${vi} bậc ${s}`, canvas: fn(s) });
  return list;
}

// ================================================================== 5. Hiệu ứng
/** Khói pháo 32×32, 8 khung: chớp → nổ → khói cuộn lên rồi tan bằng dither (không bán trong suốt). */
export function buildFirecrackerSmoke() {
  const out = [];
  const puffs = [[16, 22, 5, 0], [11, 23, 4, 1], [21, 23, 4, 2], [14, 18, 4, 3], [19, 17, 4, 4], [16, 26, 4, 5]];
  for (let f = 0; f < 8; f++) {
    const c = new Canvas(32, 32);
    const r = rng(900 + f);
    if (f >= 1) {
      const t = (f - 1) / 6;
      for (const [px, py, pr, i] of puffs) {
        const cx = px + Math.sin(i * 2.1 + t * 2) * (1 + t * 4), cy = py - t * (9 + (i % 3) * 3), R = pr * (0.8 + t * 0.9);
        const dens = f < 3 ? 1 : 1 - (f - 2) / 6;
        for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
          const d = Math.hypot(x - cx, y - cy) / R; if (d > 1) continue;
          if (dens * (1.25 - d * 0.6) < dith(x, y)) continue;
          const lit = (x - cx) + (y - cy) < -R * 0.45;
          c.set(x, y, col(lit ? '7' : d > 0.72 ? '5' : '6'));
        }
      }
    }
    if (f <= 2) {
      const R = [4, 7, 4][f];
      for (let a = 0; a < 16; a++) { const an = (a / 16) * Math.PI * 2, L = R + (a % 2 ? 3 : 0); for (let k = 0; k < L; k++) set(c, Math.round(16 + Math.cos(an) * k), Math.round(23 + Math.sin(an) * k * 0.8), k < R * 0.5 ? 'F' : k < R * 0.8 ? 'Y' : 'y'); }
    }
    if (f >= 1 && f <= 6) for (let i = 0; i < 12; i++) { // mảnh giấy đỏ văng rồi rơi
      const an = r() * Math.PI * 2, L = 4 + f * 2 + r() * 3; const x = Math.round(16 + Math.cos(an) * L), y = Math.round(23 + Math.sin(an) * L * 0.6 + f * 0.8);
      if (y < 32 && i < 13 - f) { set(c, x, y, i % 4 ? 't' : 'r'); }
    }
    out.push(c);
  }
  return out;
}
/** Hơi bếp 16×16, 4 khung lặp: rải dọc viền elip vùng che của bếp. */
export function buildKitchenSteam() {
  const out = [];
  for (let f = 0; f < 4; f++) {
    const c = new Canvas(16, 16);
    for (const [x0, ph, w] of [[4, 0, 2.3], [11, 2, 2.8]]) for (let k = 0; k < 3; k++) { // ba cụm nối nhau, trôi lên; khung 3 nối về khung 0
      const rise = ((k * 5.34 + f * 1.335 + ph * 1.2) % 16);
      const cy = 15 - rise, cx = x0 + Math.sin(rise * 0.55 + ph) * 1.8, R = w * (0.75 + rise / 26), dens = rise < 7 ? 1 : 1 - (rise - 7) / 10;
      for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const d = Math.hypot(x - cx, y - cy) / R; if (d > 1 || !c.inside(x, y) || dens < dith(x, y)) continue;
        c.set(x, y, col(x - cx + (y - cy) < -R * 0.3 ? '7' : d > 0.75 ? '5' : '6'));
      }
    }
    out.push(c);
  }
  return out;
}
/** Bếp lò lớn 32×32, 4 khung lửa (tâm vùng che (59,30)). */
export function buildStove() {
  const base32 = [
    '.....kkkkkk........kkkkkk.......', '...kk555555kk....kk555555kk.....', '..k5iiiiiiii5k..k5iiiiiiii5k....', '..kkmmmmmmmmkk..kkmmmmmmmmkk....', '.k5ki222222ik5kk5ki222222ik5k...', '..kki222222ikk..kki222222ikk....', '...ki222222ik....ki222222ik.....', '...kkkkkkkkkk....kkkkkkkkkk.....',
    '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', 'kLllllllllllllllllllllllllllll8k', 'kllllll8llllll8lllllll8llllll88k', 'k888888888888888888888888888888k', 'kll8lkkkkkkkkll8llkkkkkkkkl8ll8k', 'kll8k22222222kl8lk22222222k8ll8k', 'k888k22222222k888k22222222k8888k', 'kl8lk22222222kll8k22222222kll88k', 'kl8lk22222222kll8k22222222kll88k', 'k888k88l88l88k888kl88l88l8k8888k', '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.', '..2222222222222222222222222222..',
  ];
  const FL = [
    ['...y....', '..yYy.y.', '.yYFYyYy', 'yYFFFYFy', 'rYYFFYYr'], ['.....y..', '.y..yYy.', 'yYyyYFYy', 'yFYYFFYy', 'rYFFFYYr'], ['..y...y.', '.yYy.yY.', 'yYFYyYFy', 'yFFFYFFy', 'rYYFFFYr'], ['y...y...', 'Yy.yYy..', 'FYyYFYy.', 'FFYFFFYy', 'rYFFYYYr'],
  ];
  return FL.map((_, f) => {
    const c = new Canvas(32, 32);
    c.blit(spr(base32, 'stove'), 0, 12);
    c.blit(spr(FL[f], 'fl'), 5, 24); c.blit(spr(FL[(f + 2) % 4], 'fl'), 18, 24);
    // hơi trên miệng nồi
    for (const [x0, ph] of [[7, 0], [22, 2]]) for (let i = 0; i < 9; i++) { if ((i + f * 2 + ph) % 6 > 3) continue; set(c, Math.round(x0 + Math.sin((i + f * 2) * 0.8 + ph) * 1.6), 11 - i, i < 5 ? '7' : '6'); }
    return c;
  });
}
/** Đốm đỏ đầu nhang 5×5, 2 khung: vẽ TRÊN lớp tối để đốm vẫn đỏ trong đêm. */
export function buildEmber() {
  return [spr(['.....', '..r..', '.rtr.', '..r..', '.....'], 'e0'), spr(['..R..', '.rtr.', 'RtYtR', '.rtr.', '..R..'], 'e1')];
}
/**
 * Nón đèn pha: 18° (±9°), tầm 160 px. Đỉnh ở (0, 26), trục nằm ngang sang phải. Là LỚP SÁNG nên có alpha (ngoại lệ duy nhất
 * cùng quầng đèn bão): màu flame, 4 bậc mờ dần, hai mép chấm.
 */
export const CONE = { w: 162, h: 52, apexX: 0, apexY: 26, reach: 160, angleDeg: 18 };
export function buildSearchlightCone() {
  const c = new Canvas(CONE.w, CONE.h);
  const half = (CONE.angleDeg / 2) * (Math.PI / 180);
  const F = col('F');
  for (let y = 0; y < CONE.h; y++) for (let x = 0; x < CONE.w; x++) {
    const dx = x + 0.5, dy = y + 0.5 - CONE.apexY, d = Math.hypot(dx, dy), a = Math.abs(Math.atan2(dy, dx));
    if (d > CONE.reach || a > half) continue;
    const band = d < 40 ? 0.46 : d < 80 ? 0.4 : d < 120 ? 0.34 : 0.27;
    c.set(x, y, F, Math.round(band * 255));
  }
  // mép: chấm 2 sáng 2 nghỉ, cả hai cạnh và cung cuối
  for (let d = 6; d <= CONE.reach; d++) for (const s of [-1, 1]) if (d % 4 < 2) c.set(Math.floor(Math.cos(half) * d), Math.floor(CONE.apexY + s * Math.sin(half) * d - (s > 0 ? 0.5 : 0)), F, 235);
  for (let k = -40; k <= 40; k++) { const a = (k / 40) * half; if (((k + 40) >> 1) % 2 === 0) c.set(Math.floor(Math.cos(a) * (CONE.reach - 1)), Math.floor(CONE.apexY + Math.sin(a) * (CONE.reach - 1)), F, 200); }
  return c;
}
/** Quầng đèn bão của Cai Hứa: bán kính 40 px, 4 bậc, viền chấm = ranh giới "trong vòng sáng là bị thấy". */
export function buildLanternGlow() {
  const c = new Canvas(80, 80);
  for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
    const d = Math.hypot(x + 0.5 - 40, y + 0.5 - 40);
    const n = d + (dith(x, y) - 0.5) * 3;
    if (d > 40) continue;
    const [k, a] = n < 12 ? ['Y', 0.46] : n < 22 ? ['y', 0.36] : n < 32 ? ['y', 0.25] : ['o', 0.2];
    c.set(x, y, col(k), Math.round(a * 255));
  }
  for (let i = 0; i < 126; i++) if (i % 3 === 0) { const a = (i / 126) * Math.PI * 2; c.set(Math.floor(40 + Math.cos(a) * 39.4), Math.floor(40 + Math.sin(a) * 39.4), col('Y'), 220); }
  return c;
}
export { crop, over, spr as sprite, col as colour, rng, marketGround };
