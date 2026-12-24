// T-054 #5 — hoạt ảnh kỹ năng M2 của 4 nhân vật chính và lính (nằm, lục đồ). Khung 24×32, gốc neo giữa đáy (0.5, 1):
// thân 16×24 nằm đúng chỗ cũ nên đổi qua lại với sheet M1 không giật hình. Hướng ngang vẽ quay PHẢI.
import {
  Canvas, AW, AH, OX, OY, FW, FH, col, clone, warp, upper, limb, sideLegs, frontLegs, stamp, ALL_CHARS, hipFill, spr,
} from './m2-puppet.mjs';

// ------------------------------------------------------------------ thông số tay theo người (tọa độ trong hệ 16×24)
const RIG = {
  ti_sao: { arm: { c: 's', shade: 'd', hand: 'S' }, w: 2, neck: 14, top: 5, sh: { down: [[2, 15], [12, 15]], up: [[2, 15], [12, 15]], side: [7, 12] }, pants: { c: 's', hand: 'd' } },
  hai_lo: { arm: { c: 's', shade: 'd', hand: 'S' }, w: 3, neck: 12, top: 4, sh: { down: [[1, 13], [12, 13]], up: [[1, 13], [12, 13]], side: [6, 13] }, pants: { c: 'g', hand: 'g' } },
  thay_khai: { arm: { c: 'm', shade: '2', hand: 's' }, w: 2, neck: 11, top: 2, sh: { down: [[2, 13], [12, 13]], up: [[2, 13], [12, 13]], side: [6, 13] }, pants: { c: 'W', hand: 'W' } },
  ut_ren: { arm: { c: 's', shade: 'd', hand: 'S' }, w: 2, neck: 12, top: 2, sh: { down: [[2, 13], [12, 13]], up: [[2, 13], [12, 13]], side: [6, 13] }, pants: { c: 'g', hand: 'd' } },
  guard: { arm: { c: 'q', shade: 'K', hand: 's' }, w: 2, neck: 10, top: 1, sh: { down: [[2, 11], [12, 11]], up: [[2, 11], [12, 11]], side: [7, 11] }, pants: { c: 'K', hand: 'K' } },
};

const off = (pts) => pts.map(([x, y]) => [x + OX, y + OY]);
const act = () => new Canvas(AW, AH);
const px = (c, x, y, k) => c.set(x + OX, y + OY, col(k));

/**
 * Ghép một tư thế. arms: [{ pts, back?, ...style }] tọa độ 16×24. props: hàm vẽ xen giữa (back → trước thân).
 * bob: cả thân; head: [dx, dy] thêm cho đầu; lean: dịch ngang thân trên; noLegs: tự vẽ chân.
 */
function pose(key, dir, { arms = [], bob = 0, dx = 0, lean = 0, head = [0, 0], lift = null, near = 0, far = 0, liftNear = 0, liftFar = 0, noLegs = false, behind = null, legsDraw = null, front = null, face = null } = {}) {
  const c = act();
  const rig = RIG[key];
  if (behind) behind(c);
  if (!noLegs) {
    if (dir === 'side') sideLegs(c, key, near, far, { liftNear, liftFar, ox: OX, oy: OY });
    else frontLegs(c, key, dir, lift, { ox: OX, oy: OY });
  }
  if (legsDraw) legsDraw(c);
  const src = upper(key, dir);
  if (face) face(src);
  const draw = (a) => limb(c, off(a.pts), { ...rig.arm, w: rig.w, ...a });
  arms.filter((a) => a.back).forEach(draw);
  const big = act();
  big.blit(src, OX, OY);
  if (bob < 0 && !noLegs) hipFill(c, src, key, dx, OX, OY);
  const u = warp(big, (y) => {
    const isHead = y - OY < rig.neck;
    return [dx + (isHead ? lean + head[0] : y - OY < rig.neck + 4 ? Math.round(lean / 2) : 0), bob + (isHead ? head[1] : 0)];
  });
  c.blit(u, 0, 0);
  arms.filter((a) => !a.back).forEach(draw);
  if (front) front(c);
  return c;
}

// ------------------------------------------------------------------ đạo cụ cầm tay
function ropeLine(c, x, y0, y1) { // dây thừng dọc 2 px, có viền ink
  for (let y = y0; y <= y1; y++) {
    px(c, x - 1, y, 'k'); px(c, x + 2, y, 'k');
    const t = ((y % 3) + 3) % 3; // ba nhịp xoắn: hai tao dây đổi chỗ
    px(c, x, y, t === 0 ? '8' : 'L'); px(c, x + 1, y, t === 2 ? '8' : 'L');
  }
}
const GRAPPLE = [ // treo: ngạnh ở dưới, cong lên
  '...k...',
  '..k6k..',
  'k.kIk.k',
  'Ikk6kkI',
  'kIkIkIk',
  '.kI6Ik.',
  '..kkk..',
];
const GRAPPLE_UP = [...GRAPPLE].reverse(); // quăng lên: ngạnh ở trên
const COIL = ['.kkk.', 'kLoLk', 'koLok', 'kLoLk', '.kkk.'];

// ------------------------------------------------------------------ Tí: huýt sáo
function whistle() {
  const marksDown = (n) => (c) => {
    for (const [x, y] of n === 1 ? [[2, 12], [2, 13]] : [[1, 8], [0, 9], [0, 10], [0, 11], [1, 12], [2, 9], [2, 10], [2, 11]]) px(c, x, y, 'F');
  };
  const marksSide = (n) => (c) => {
    for (const [x, y] of n === 1 ? [[16, 11], [16, 12]] : [[17, 8], [18, 9], [18, 10], [18, 11], [17, 12], [16, 10]]) px(c, x, y, 'F');
  };
  const puff = (src) => { src.set(7, 12, col('k')); src.set(8, 12, col('k')); };
  const D = (o, arm) => pose('ti_sao', 'down', { ...o, arms: [{ pts: [[2, 15], [2, 17]], back: true, hand: 'd', handLen: 1 }, arm] });
  const Sd = (o, arm) => pose('ti_sao', 'side', { ...o, arms: [arm] });
  return {
    down: [
      D({ bob: 1 }, { pts: [[12, 15], [13, 17], [11, 16]] }), // hít hơi, tay đưa lên
      D({ bob: -1, face: puff }, { pts: [[12, 14], [13, 15], [9, 11]], handLen: 3 }),
      D({ bob: -1, face: puff, front: marksDown(2) }, { pts: [[12, 14], [13, 15], [9, 11]], handLen: 3 }),
    ],
    side: [
      Sd({ bob: 1, lean: -1 }, { pts: [[7, 13], [8, 16], [11, 15]] }),
      Sd({ bob: -1 }, { pts: [[7, 14], [10, 15], [12, 11]], handLen: 3 }),
      Sd({ bob: -1, lean: 1, front: marksSide(2) }, { pts: [[7, 14], [10, 15], [13, 11]], handLen: 3 }),
    ],
  };
}

// ------------------------------------------------------------------ Hai Lò: nhấc song, vật ngã
function bar(c, x, y0, y1) {
  for (let y = y0; y <= y1; y++) { px(c, x - 1, y, 'k'); px(c, x, y, 'I'); px(c, x + 1, y, 'i'); px(c, x + 2, y, 'k'); }
  for (let k = -1; k <= 2; k++) { px(c, x + k, y0 - 1, 'k'); px(c, x + k, y1 + 1, 'k'); }
}
function liftBar() {
  const P = (o, y0, y1, hi, lo, bx = 15) => pose('hai_lo', 'side', {
    near: 3, far: -2, ...o,
    front: (c) => { bar(c, bx, y0, y1); [hi, lo].forEach((h) => limb(c, off([[7 + (o.dx || 0), 14 + (o.bob || 0)], [10, h + 1], [bx - 1, h]]), { ...RIG.hai_lo.arm, w: 3, handLen: 3 })); },
  });
  return [
    P({ bob: 1, lean: 1 }, 2, 21, 10, 16), // nắm thanh song, hạ trọng tâm
    P({ bob: 2, dx: -1, lean: -1 }, 1, 20, 9, 15), // gồng (lặp 1–2)
    P({ bob: 1, dx: -1, lean: -1 }, 0, 19, 8, 14),
    P({ bob: 0, lean: -1 }, -7, 11, 1, 7), // thanh rời khỏi khung, nhấc cao
  ];
}
function takedown() {
  const P = (o, a, b) => pose('hai_lo', 'side', { ...o, arms: [{ pts: b, back: true }, { pts: a }] });
  return [
    P({ near: 2, far: -3, bob: 1, lean: -1 }, [[6, 13], [8, 15], [13, 10]], [[9, 13], [12, 16], [15, 16]]), // chuẩn bị: mở hai tay
    P({ near: 4, far: -3, bob: 1, lean: 2, dx: 1 }, [[8, 13], [12, 14], [16, 12]], [[10, 13], [13, 15], [16, 15]]), // ôm từ sau
    P({ near: 4, far: -3, bob: 3, lean: 2, dx: 1 }, [[8, 15], [11, 18], [15, 19]], [[10, 15], [13, 18], [16, 18]]), // hạ người xuống từ từ
    P({ near: 1, far: -1, bob: 2, lean: 1, head: [0, 1] }, [[7, 15], [7, 18], [10, 15]], [[9, 15], [11, 17], [12, 17]]), // tay để trước ngực: "xin lỗi chú em"
  ];
}

// ------------------------------------------------------------------ Khải: nói chuyện, viết
function khaiTalk() {
  const open = (src) => { src.set(7, 9, col('k')); src.set(8, 9, col('k')); src.set(7, 10, col('d')); src.set(8, 10, col('d')); };
  const openS = (src) => { src.set(10, 9, col('k')); src.set(11, 9, col('k')); };
  const D = (o, r, l) => pose('thay_khai', 'down', { ...o, arms: [{ pts: l }, { pts: r }] });
  const Sd = (o, a) => pose('thay_khai', 'side', { ...o, arms: [a[1] && { pts: a[1], back: true }, { pts: a[0] }].filter(Boolean) });
  const L = [[2, 13], [2, 16], [5, 16]];
  return {
    down: [
      D({}, [[12, 13], [13, 16], [10, 16]], L),
      D({ face: open }, [[12, 13], [14, 15], [15, 12]], L),
      D({ face: open, head: [0, -1] }, [[12, 13], [14, 15], [17, 13]], [[2, 13], [1, 16], [3, 15]]),
      D({ head: [0, 1] }, [[12, 13], [14, 16], [13, 14]], L),
    ],
    side: [
      Sd({}, [[[7, 13], [8, 16], [11, 16]]]),
      Sd({ face: openS }, [[[7, 13], [9, 15], [14, 13]]]),
      Sd({ face: openS, lean: 1 }, [[[7, 13], [10, 15], [15, 12]], [[9, 14], [12, 16], [14, 16]]]),
      Sd({ head: [0, 1] }, [[[7, 13], [9, 16], [13, 15]]]),
    ],
  };
}
// Bàn thấp: rộng 20 px. Trùng khít đạo cụ `writing_desk` (props-m2) khi đặt cùng gốc neo giữa đáy.
export const DESK = [
  '....kkkkkkkkkkkkkkkk....',
  '...kLLLLLLLLLLLLLLLLk...',
  '..kLLLLLLLLLLLLLLLLLLk..',
  '..kLLLLLLLLLLLLLLLLLLk..',
  '..kkkkkkkkkkkkkkkkkkkk..',
  '..kllllllllllllllllllk..',
  '..kkk..............kkk..',
];
const DESK_Y = AH - DESK.length;
export function deskCanvas({ paper = true, written = 0 } = {}) {
  const c = act();
  stamp(c, DESK, 0, DESK_Y, 'desk');
  if (paper) {
    c.fillRect(8, DESK_Y + 1, 7, 3, col('7'));
    c.fillRect(14, DESK_Y + 1, 1, 3, col('W'));
    for (let i = 0; i < written; i++) c.set(9 + (i % 3) * 2, DESK_Y + 1 + Math.floor(i / 3), col('k'));
  }
  // nghiên mực bên phải
  c.fillRect(16, DESK_Y + 1, 3, 2, col('k')); c.set(17, DESK_Y + 1, col('m'));
  return c;
}
function khaiWrite() {
  const F = (bx, written, headDy, dip = false) => {
    const c = act();
    const u = act();
    const src = upper('thay_khai', 'down');
    // mắt nhìn xuống giấy: tròng kính hạ 1 hàng
    u.blit(src, OX, OY);
    c.blit(warp(u, (y) => [0, 3 + (y - OY < 11 ? headDy : 0)]), 0, 0);
    c.blit(deskCanvas({ written }), 0, 0);
    const st = { ...RIG.thay_khai.arm };
    const by = DESK_Y + 2;
    limb(c, [[17, 23], [18, 25], [15, 26]], { ...st, handLen: 1 }); // tay trái chặn giấy
    limb(c, [[5, 23], [4, 25], [bx - 2, by - 1]], { ...st, handLen: 2 }); // tay phải cầm bút
    // bút lông: cán xiên, ngòi mực chạm giấy
    [[0, 0, 'k'], [1, -1, 'k'], [1, -2, 'L'], [2, -3, 'L'], [2, -4, 'L']].forEach(([dx, dy, k]) => { c.set(bx + dx, by + dy, col(k)); c.set(bx + dx + 1, by + dy, col('k')); });
    if (dip) c.set(bx, by + 1, col('k'));
    return c;
  };
  return [F(9, 1, 1), F(11, 3, 1), F(10, 5, 1), F(15, 6, 0, true)];
}

// ------------------------------------------------------------------ Út: mở khóa, leo
const footLimb = (c, pts, key = 'ut_ren') => limb(c, off(pts), { ...RIG[key].pants, handLen: 1, w: 2 });
function pick() {
  const S = (o, h1, h2, wire, glint) => pose('ut_ren', 'side', {
    near: 3, far: -2, bob: 3, ...o,
    arms: [{ pts: [[9, 16], [12, 17], h2], back: true }, { pts: [[7, 16], [9, 18], h1] }],
    front: (c) => { wire.forEach(([x, y], i) => px(c, x, y, i ? 'I' : '6')); if (glint) { px(c, 17, 12, 'F'); px(c, 18, 13, 'F'); px(c, 18, 11, 'F'); } },
  });
  const side = [
    S({ lean: 1 }, [13, 16], [13, 13], [[15, 15], [16, 14], [17, 14]]),
    S({ lean: 2, head: [0, 1] }, [13, 15], [13, 13], [[15, 14], [16, 14], [17, 13]]),
    S({ lean: 1, head: [0, 0] }, [13, 17], [13, 13], [[15, 16], [16, 15], [17, 14]], true),
  ];
  const U = (o, e1, e2, glint) => pose('ut_ren', 'up', {
    bob: 2, ...o,
    arms: [{ pts: [[2, 15], [1, 17 - e1], [3, 15 - e1]], back: true }, { pts: [[12, 15], [13, 17 - e2], [11, 15 - e2]], back: true }],
    front: glint ? (c) => { px(c, 14, 12, 'F'); px(c, 15, 11, 'F'); px(c, 15, 13, 'F'); } : null,
  });
  const up = [U({}, 0, 1), U({ head: [1, 0], bob: 3 }, 1, 0), U({ head: [-1, 0] }, 0, 1, true)];
  return { side, up };
}
function climb() {
  const st = RIG.ut_ren.arm;
  const C = (o, a, b, legs) => pose('ut_ren', 'up', {
    noLegs: true, ...o,
    legsDraw: (c) => legs.forEach((l) => footLimb(c, l)),
    arms: [{ pts: a, ...st }, { pts: b, ...st }],
  });
  return [
    C({ bob: 0 }, [[2, 13], [1, 7], [2, 1]], [[12, 13], [13, 7], [12, 1]], [[[4, 20], [4, 22]], [[8, 20], [8, 22]]]), // với tay bám mép ngói
    C({ bob: -2, dx: -1 }, [[1, 11], [0, 6], [2, -2]], [[11, 11], [13, 8], [12, 2]], [[[3, 18], [3, 21]], [[8, 18], [11, 18], [11, 20]]]), // co gối phải
    C({ bob: -3, dx: 1 }, [[3, 10], [1, 7], [2, 1]], [[13, 10], [14, 5], [12, -3]], [[[4, 17], [2, 18], [2, 20]], [[9, 17], [9, 21]]]), // co gối trái
    C({ bob: -2 }, [[2, 12], [0, 14], [1, 17]], [[12, 12], [14, 14], [13, 17]], [[[4, 18], [2, 19], [3, 20]], [[8, 18], [11, 19], [10, 20]]]), // chống tay, trườn lên mái
  ];
}

// ------------------------------------------------------------------ dây móc: cả bốn người (nhìn lưng, quay về phía biển)
function hookThrow(key) {
  const rig = RIG[key], [l, r] = rig.sh.up;
  const top = rig.top;
  return [
    pose(key, 'up', { bob: 1, arms: [{ pts: [l, [l[0] - 1, l[1] + 3]], back: true, handLen: 1 }, { pts: [r, [r[0] + 1, r[1] + 3]], back: true, handLen: 1 }], front: (c) => { stamp(c, GRAPPLE, OX + r[0], OY + 17, 'grapple'); stamp(c, COIL, OX + l[0] - 3, OY + 17, 'coil'); } }),
    pose(key, 'up', {
      bob: -1, lift: 'L', behind: (c) => { ropeLineSlant(c, [r[0], top - 2], [9, top - 5]); stamp(c, GRAPPLE_UP, OX + 6, Math.max(0, OY + top - 11), 'grapple'); },
      arms: [{ pts: [l, [l[0] - 1, l[1] + 3]], back: true, handLen: 1 }, { pts: [r, [r[0] + 1, top + 4], [r[0], top - 1]], back: true }],
      front: (c) => stamp(c, COIL, OX + l[0] - 3, OY + 16, 'coil'),
    }),
    pose(key, 'up', { bob: 2, behind: (c) => ropeLine(c, 7, -8, 12), arms: [{ pts: [l, [l[0], top + 5], [5, top - 1]], back: false }, { pts: [r, [r[0] + 1, top + 4], [8, top + 2 - 1]], back: false }] }), // giật thử, dây căng
  ];
}
function ropeLineSlant(c, a, b) {
  const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  for (let i = 0; i <= n; i++) { const x = Math.round(a[0] + ((b[0] - a[0]) * i) / n), y = Math.round(a[1] + ((b[1] - a[1]) * i) / n); px(c, x - 1, y, 'k'); px(c, x + 1, y, 'k'); px(c, x, y, 'L'); }
}
function ropeSlide(key) {
  const rig = RIG[key], [l, r] = rig.sh.up, top = rig.top;
  const hip = ALL_CHARS[key].legTop - 1;
  const F = (hi, lo, kick) => pose(key, 'up', {
    noLegs: true, bob: 0, behind: (c) => ropeLine(c, 7, -8, 23),
    legsDraw: (c) => { footLimb(c, [[4, hip], [2, hip + 1 - kick], [6, hip + 3]], key); footLimb(c, [[10, hip], [12, hip + kick], [8, hip + 3 + kick]], key); },
    arms: [{ pts: [l, [l[0] - 1, l[1] - 5], [6, hi]], handLen: 2 }, { pts: [r, [r[0] + 1, r[1] - 5], [7, lo]], handLen: 2 }],
  });
  return [F(top - 4, top - 1, 0), F(top - 1, top - 4, 1)];
}

// ------------------------------------------------------------------ Lính: bị vật ngã (nhẹ nhàng), nằm, ngồi dậy; lục đồ
const LIE_A = [
  '........................',
  '.....kYYk...............',
  '...kk2222kk..kkkkk......',
  '.kk22mmmm22kkqqbbqkkk...',
  'k2222222222kqqqbbqqqKkk.',
  '.kkkkkkkkkkqqsssbqqqKKKk',
  '..kdssssskkqqKKsbqqKKKKk',
  '...kkkkkkkkkkkkkkkkkkkkk',
];
const LIE_B = [
  '.....kYYk....kkkk.......',
  '...kk2222kk.kqbbqkk.....',
  '.kk22mmmm22kqqqbbqqkkk..',
  'k2222222222kqqqbbqqqKkk.',
  '.kkkkkkkkkkqqsssbqqqKKKk',
  '..kdssssskkqqqqsbqqqKKKk',
  '..kdssssskkqqKKbbqqKKKKk',
  '...kkkkkkkkkkkkkkkkkkkkk',
];
const SIT = [ // ngồi bệt, ngả ra sau, nón tuột ra sau gáy
  '........................',
  '.......kkkkk............',
  '..kk..k22222k...........',
  '.k22kk222sssk...........',
  'kYm22k22ssksk...........',
  'kY2m2kd2sssssk..........',
  '.k222kksssdkk...........',
  '..k22kkqqqkk............',
  '...k2kqqqqqqk...........',
  '....kkqqKqqqk...........',
  '....kqqKqqqqk...........',
  '....kqkbbbbbkk..........',
  '....ksk6bbbbqqkkkk......',
  '.....kkqqqqqqqqKKKkk....',
  '......kqqqqqqqKKKKKkk...',
  '.......kkkkkkkkkkkkkk...',
];
SIT[12] = '....kskbbbbbqqkkkk......';
function guardFall() {
  const g = (o, a, b) => pose('guard', 'side', { ...o, arms: [b && { pts: b, back: true }, { pts: a }].filter(Boolean) });
  const at = (rows) => { const c = act(); stamp(c, rows, 0, AH - rows.length, 'guard.floor'); return c; };
  return {
    fall: [
      g({ bob: 0, dx: -1, lean: -1, near: 2, far: -1 }, [[7, 11], [10, 12], [13, 9]], [[9, 11], [12, 11], [14, 11]]), // khựng lại, hai tay bật lên
      g({ bob: 3, dx: -2, lean: -2, near: 4, far: 1 }, [[6, 14], [8, 17], [11, 16]], [[8, 14], [10, 15], [12, 14]]), // khuỵu gối, được đỡ từ sau
      at(SIT),
    ],
    lie: [at(LIE_A), at(LIE_B)],
    getup: [at(SIT), g({ bob: 2, lean: 1, near: 3, far: -1 }, [[7, 13], [7, 11], [9, 8]], null), g({ bob: 1 }, [[7, 12], [7, 10], [9, 7]], null)], // ngồi dậy, tay xoa đầu
  };
}
function guardSearch() {
  const S = (o, a, b) => pose('guard', 'side', { ...o, arms: [{ pts: b, back: true }, { pts: a }] });
  const U = (o, a, b) => pose('guard', 'up', { ...o, arms: [{ pts: a, back: true }, { pts: b, back: true }] });
  const H = (o, a, b) => pose('guard', 'up', { ...o, arms: [{ pts: a }, { pts: b }] });
  return {
    side: [
      S({ bob: 2, lean: 2, near: 2, far: -2 }, [[9, 13], [12, 16], [15, 17]], [[11, 13], [14, 15], [16, 15]]),
      S({ bob: 3, lean: 2, near: 2, far: -2 }, [[9, 14], [13, 15], [16, 15]], [[11, 14], [13, 17], [15, 18]]),
      S({ bob: 2, lean: 1, near: 2, far: -2 }, [[9, 13], [12, 13], [15, 11]], [[11, 13], [14, 16], [16, 17]]),
    ],
    sideEnd: [
      S({ bob: 0, near: 1, far: -1 }, [[7, 11], [9, 14], [12, 13]], [[9, 11], [12, 14], [14, 14]]),
      S({ bob: 0, near: 1, far: -1, head: [0, -1] }, [[7, 11], [8, 14], [12, 15]], [[9, 11], [12, 15], [14, 16]]),
    ],
    up: [
      U({ bob: 3, head: [0, 1] }, [[2, 14], [0, 16], [1, 18]], [[12, 14], [13, 13], [12, 12]]),
      U({ bob: 4, head: [0, 1] }, [[2, 15], [1, 14], [2, 12]], [[12, 15], [14, 17], [13, 19]]),
      U({ bob: 3, head: [1, 1] }, [[2, 14], [-1, 15], [0, 17]], [[12, 14], [15, 15], [14, 17]]),
    ],
    high: [
      H({ bob: -1, head: [0, 0] }, [[2, 10], [0, 5], [1, -2]], [[12, 10], [14, 5], [13, 0]]),
      H({ bob: -1, head: [0, 0], lift: 'L' }, [[2, 10], [0, 5], [1, 0]], [[12, 10], [14, 4], [13, -3]]),
      H({ bob: -1, head: [0, 0], lift: 'R' }, [[2, 10], [0, 4], [1, -3]], [[12, 10], [14, 5], [13, -1]]),
    ],
  };
}

// ------------------------------------------------------------------ sheet
function sheet() {
  const frames = [], anims = {};
  return {
    add(name, fs, durationsMs, repeat = 0, extra = {}) {
      const ms = Array.isArray(durationsMs) ? durationsMs : fs.map(() => durationsMs);
      anims[name] = { start: frames.length, end: frames.length + fs.length - 1, durationsMs: ms, repeat, ...extra };
      frames.push(...fs);
      return this;
    },
    done: () => ({ frames, anims, w: AW, h: AH }),
  };
}
function ropeAnims(s, key) {
  const h = hookThrow(key), r = ropeSlide(key);
  return s.add('hook_up', h, [500, 300, 600], 0, { hold: 'lặp khung cuối tới khi hết 2000 ms' }).add('rope_slide', r, [220, 220], -1);
}

export function buildActionSheets() {
  const w = whistle(), t = khaiTalk(), p = pick(), g = guardFall(), se = guardSearch();
  const ti = sheet().add('whistle_down', w.down, [120, 120, 460]).add('whistle_side', w.side, [120, 120, 460]);
  const hl = sheet().add('lift_side', liftBar().slice(0, 3), [260, 200, 200], -1).add('lift_done_side', liftBar().slice(3), [400])
    .add('takedown_side', takedown(), [180, 160, 260, 700]);
  const kh = sheet().add('talk_down', t.down, [260, 180, 260, 200], -1).add('talk_side', t.side, [260, 180, 260, 200], -1)
    .add('write_down', khaiWrite(), [220, 220, 220, 420], -1);
  const ut = sheet().add('pick_side', p.side, [320, 260, 320], -1).add('pick_up', p.up, [320, 260, 320], -1)
    .add('climb_up', climb(), [350, 400, 400, 350], 0);
  for (const [s, k] of [[ti, 'ti_sao'], [hl, 'hai_lo'], [kh, 'thay_khai'], [ut, 'ut_ren']]) ropeAnims(s, k);
  const gu = sheet().add('fall_side', g.fall, [160, 240, 260]).add('lie_side', g.lie, [700, 700], -1).add('getup_side', g.getup, [500, 350, 350])
    .add('search_side', se.side, [180, 180, 180], -1).add('search_end_side', se.sideEnd, [350, 500])
    .add('search_up', se.up, [180, 180, 180], -1).add('search_high_up', se.high, [200, 200, 200], -1);
  return { ti_sao_m2: ti.done(), hai_lo_m2: hl.done(), thay_khai_m2: kh.done(), ut_ren_m2: ut.done(), guard_m2: gu.done() };
}
export { pose, sheet, RIG, act, off, px, ropeLine, GRAPPLE, GRAPPLE_UP, COIL };
