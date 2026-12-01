// "Mực & Đèn dầu" — 32-colour master palette for Vượt Ngục Giao Thừa.
// Keep in sync with docs/art-style.md (section 3).
export const PALETTE = [
  // id, key, hex, role
  [1, 'ink', '#14101a', 'Viền (outline), mực chữ'],
  [2, 'shadow', '#2e2836', 'Bóng sâu, tóc, áo the'],
  [3, 'stoneDark', '#4b4553', 'Đá tối, mạch vữa, highlight áo đen'],
  [4, 'stone', '#716a73', 'Đá (sàn, tường)'],
  [5, 'stoneLight', '#9d959a', 'Mặt đá được chiếu'],
  [6, 'plaster', '#cdc4b8', 'Vữa, giấy bóng, quần trắng'],
  [7, 'paper', '#f2e8d0', 'Giấy dó, khăn, highlight sáng nhất'],
  [8, 'woodDark', '#3e2617', 'Gỗ tối, khe ván'],
  [9, 'wood', '#6e4325', 'Gỗ, tạp dề da'],
  [10, 'woodLight', '#a56b3c', 'Gỗ sáng, thớ ván'],
  [11, 'ironDark', '#2c3a48', 'Sắt tối (song, khóa)'],
  [12, 'iron', '#5d7385', 'Sắt sáng'],
  [13, 'skinDark', '#7c4a32', 'Da bóng, miệng'],
  [14, 'skin', '#c08156', 'Da'],
  [15, 'skinLight', '#e7b48a', 'Da sáng'],
  [16, 'garb', '#5c6272', 'Áo tù (xám chàm bạc)'],
  [17, 'garbLight', '#8a90a0', 'Áo tù sáng'],
  [18, 'tiDark', '#b07a1e', 'Vàng nghệ tối, đồng thau'],
  [19, 'tiYellow', '#f0b838', 'Màu khóa của Tí Sáo, ánh đèn dầu'],
  [20, 'brickDark', '#7a2e22', 'Gạch đỏ tối'],
  [21, 'brick', '#b6472c', 'Màu khóa của Út Rèn (khăn gạch)'],
  [22, 'khakiDark', '#6b6034', 'Kaki lính tối, xà cạp'],
  [23, 'khaki', '#a39456', 'Kaki lính'],
  [24, 'sash', '#2f4d96', 'Khố xanh — dấu nhận diện lính'],
  [25, 'tetRed', '#e23b2b', 'Đỏ Tết: pháo, câu đối, ngọn đèn V3, báo động'],
  [26, 'maiGold', '#ffd35c', 'Vàng mai, lửa, núm nón dấu'],
  [27, 'flame', '#fff6d8', 'Lõi lửa, chớp pháo, ánh sáng'],
  [28, 'leafDark', '#3f6a4a', 'Lá chuối tối (gói đồ cấm), rêu'],
  [29, 'leaf', '#7fa35a', 'Lá chuối, cây'],
  [30, 'night', '#1b2a4a', 'Màu phủ đêm, nước lạch'],
  [31, 'ping', '#63c7d6', 'Đồng đội: ping, viền chân dung, chỉ báo bạn'],
  [32, 'fwPink', '#d45aa8', 'Pháo hoa (chỉ đêm 30)'],
];

export const HEX = Object.fromEntries(PALETTE.map(([, k, h]) => [k, h]));

// Char map used by sprite strings. Aliases (h, w, W) reuse palette entries.
export const CHARS = {
  k: HEX.ink, '2': HEX.shadow, h: HEX.shadow, m: HEX.stoneDark, '4': HEX.stone, '5': HEX.stoneLight,
  '6': HEX.plaster, W: HEX.plaster, '7': HEX.paper, w: HEX.paper,
  '8': HEX.woodDark, l: HEX.wood, L: HEX.woodLight,
  i: HEX.ironDark, I: HEX.iron,
  d: HEX.skinDark, s: HEX.skin, S: HEX.skinLight,
  g: HEX.garb, G: HEX.garbLight,
  o: HEX.tiDark, y: HEX.tiYellow,
  R: HEX.brickDark, r: HEX.brick,
  K: HEX.khakiDark, q: HEX.khaki, b: HEX.sash,
  t: HEX.tetRed, Y: HEX.maiGold, F: HEX.flame,
  v: HEX.leafDark, V: HEX.leaf, n: HEX.night, c: HEX.ping, p: HEX.fwPink,
};
