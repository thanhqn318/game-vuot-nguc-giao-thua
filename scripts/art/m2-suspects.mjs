// T-054 #1 — ba dáng đi nghi phạm. Khung 16×24, cùng tên hoạt ảnh với sheet M1 (idle_*, walk_*, listen) nên code chỉ đổi key texture.
// Mốc chạm đất khớp bảng nhịp SUSPECT_INFO.tapDurationsMs (T-044): thời lượng khung cộng lại đúng từng khoảng.
//   Tư Kéo   · · ·   180 180 450 → 810 ms  (ba bước dồn, chúi tới, hai tay như nắm càng xe; bước thứ tư lướt không tiếng)
//   Đồ Lương · ·     150 520     → 670 ms  (chân, gậy, rồi nghỉ lấy hơi và lê chân kia)
//   Năm Cười · · —   200 200 650 → 1050 ms (hai bước nhẹ, một bước nhún vai phải như gánh nặng)
import {
  Canvas, FW, FH, col, clone, warp, upper, limb, sideLegs, frontLegs, ALL_CHARS, mirror, hipFill,
} from './m2-puppet.mjs';

const frame = () => new Canvas(FW, FH);

// ------------------------------------------------------------------ Tư Kéo
// Cột "lean": đầu chúi tới 2 px, vai 1 px. Tay đưa ra trước, nắm lại (nắm càng xe).
function keo(dir, { lift = null, near = 0, far = 0, liftNear = 0, liftFar = 0, bob = 0, lean = 1, arm = 0, hands = 'shaft' }) {
  const c = frame();
  const key = 'suspect';
  if (dir === 'side') {
    sideLegs(c, key, near, far, { liftNear, liftFar });
    if (bob < 0) hipFill(c, upper(key, 'side'), key);
    const u = warp(upper(key, 'side'), (y) => [y < 11 ? 1 + lean : y < 14 ? lean : 0, bob + (y < 11 ? lean : 0)]);
    c.blit(u, 0, 0);
    const y = 12 + bob;
    if (hands === 'shaft') limb(c, [[7 + lean, y], [8 + lean, y + 3], [11 + lean, y + 3 + arm]], { c: 's', shade: 'd', hand: 's' });
    else limb(c, [[6, y], [6, y + 4]], { c: 's', shade: 'd', hand: 'd' });
    return c;
  }
  frontLegs(c, key, dir, lift);
  if (bob < 0) hipFill(c, upper(key, dir), key);
  if (dir === 'down') {
    const u = warp(upper(key, dir), (y) => [0, bob + (y < 11 ? lean : 0)]);
    if (hands === 'shaft') {
      c.blit(u, 0, 0);
      // khuỷu chìa ra ngoài, hai nắm tay trước bụng, so le theo nhịp
      limb(c, [[2, 12 + bob], [2, 14 + bob], [4, 15 + bob + arm]], { c: 's', shade: 'd', hand: 'S' });
      limb(c, [[12, 12 + bob], [12, 14 + bob], [10, 15 + bob - arm]], { c: 's', shade: 'd', hand: 'S' });
    } else {
      limb(c, [[2, 12 + bob], [2, 15 + bob]], { c: 's', hand: 'd', handLen: 1 });
      limb(c, [[12, 12 + bob], [12, 15 + bob]], { c: 's', hand: 'd', handLen: 1 });
      c.blit(u, 0, 0);
    }
    return c;
  }
  const u = warp(upper(key, dir), (y) => [0, bob + (y < 12 ? lean : 0)]);
  limb(c, [[2, 13 + bob], [hands === 'shaft' ? 1 : 2, 15 + bob + (hands === 'shaft' ? 0 : 1)]], { c: 's', hand: 'd', handLen: 1 });
  limb(c, [[12, 13 + bob], [hands === 'shaft' ? 13 : 12, 15 + bob + (hands === 'shaft' ? 0 : 1)]], { c: 's', hand: 'd', handLen: 1 });
  c.blit(u, 0, 0);
  return c;
}
function keoSheet() {
  const idle = (d) => [keo(d, { lean: d === 'side' ? 1 : 0, hands: 'rest' }), keo(d, { lean: d === 'side' ? 1 : 0, bob: 1, hands: 'rest' })];
  // chạm T · lướt · chạm P · lướt · chạm T · giữ · lướt P (không tiếng)
  const walk = (d) => (d === 'side'
    ? [
      keo(d, { near: 3, far: -2, arm: 0 }), keo(d, { near: 0, far: 0, liftFar: 1, bob: -1, arm: -1 }),
      keo(d, { near: -2, far: 3, arm: 0 }), keo(d, { near: 0, far: 0, liftNear: 1, bob: -1, arm: -1 }),
      keo(d, { near: 3, far: -3, bob: 1, arm: 0, lean: 2 }), keo(d, { near: 2, far: -2, lean: 1, bob: 0 }),
      keo(d, { near: -1, far: 2, lean: 1, bob: 0, liftFar: 1 }),
    ]
    : [
      keo(d, { lift: 'R', arm: 0 }), keo(d, { bob: -1, arm: 1 }),
      keo(d, { lift: 'L', arm: 0 }), keo(d, { bob: -1, arm: -1 }),
      keo(d, { lift: 'R', bob: 1, arm: 0, lean: 2 }), keo(d, { bob: 0 }),
      keo(d, { lift: 'L', bob: 0 }),
    ]);
  const D = [90, 90, 90, 90, 110, 160, 180];
  return pack('suspect', idle, walk, D);
}

// ------------------------------------------------------------------ Ông Đồ Lương
function cane(c, x, y0, y1, tap = false) {
  // gậy trúc 1 px sáng, viền ink hai bên; tay cầm cong
  for (let y = y0; y <= y1; y++) { c.set(x - 1, y, col('k')); c.set(x + 1, y, col('k')); c.set(x, y, col(y % 5 === 3 ? 'l' : 'L')); }
  c.set(x, y0 - 1, col('k')); c.set(x, y1 + 1, col('k'));
  if (tap) { c.set(x - 1, y1, col('k')); c.set(x + 1, y1, col('k')); }
}
function luong(dir, { lift = null, near = 0, far = 0, liftNear = 0, liftFar = 0, bob = 0, dx = 0, head = 0, caneUp = 0, caneX = 0 }) {
  const c = frame();
  const key = 'suspect_b';
  if (dir === 'side') {
    sideLegs(c, key, near, far, { liftNear, liftFar, ox: -1 });
    c.blit(warp(upper(key, 'side'), (y) => [dx - 1, bob + (y < 11 ? 1 + head : 0)]), 0, 0);
    const cx = 13 + caneX;
    cane(c, cx, 13 - caneUp, 22 - caneUp);
    limb(c, [[6 + dx, 13 + bob], [cx - 2, 14 - caneUp]], { c: 'g', shade: 'g', hand: 's' });
    return c;
  }
  frontLegs(c, key, dir, lift);
  const u = warp(upper(key, dir), (y) => [dx, bob + (y < 11 ? 1 + head : 0)]);
  const right = dir === 'down' ? 1 : 14; // tay phải của ông: trái người xem khi nhìn thẳng
  const free = dir === 'down' ? 12 : 2;
  limb(c, [[free + dx, 12 + bob], [free + dx, 15 + bob]], { c: 'g', hand: 's', handLen: 1 });
  if (dir === 'up') {
    limb(c, [[12 + dx, 12 + bob], [12, 14 - caneUp]], { c: 'g', hand: 's', handLen: 1 });
    c.blit(u, 0, 0);
    cane(c, right, 13 - caneUp, 22 - caneUp);
    c.set(right - 1, 14 - caneUp, col('s')); c.set(right, 14 - caneUp, col('s'));
  } else {
    c.blit(u, 0, 0);
    cane(c, right, 13 - caneUp, 22 - caneUp);
    limb(c, [[3 + dx, 12 + bob], [2, 14 - caneUp]], { c: 'g', hand: 's', handLen: 1 });
    c.set(1, 14 - caneUp, col('s')); c.set(1, 15 - caneUp, col('s'));
  }
  return c;
}
function luongSheet() {
  const idle = (d) => [luong(d, {}), luong(d, { bob: 1 })];
  const walk = (d) => (d === 'side'
    ? [
      luong(d, { near: 3, far: -2, caneUp: 2, caneX: 0 }), // chân
      luong(d, { near: 3, far: -2, bob: 1, dx: 1, caneX: 1 }), // gậy
      luong(d, { near: 2, far: -2, bob: 1, dx: 1, head: 1, caneX: 1 }), // nghỉ, lấy hơi
      luong(d, { near: 0, far: 1, liftFar: 1, bob: 0, caneX: 0 }), // lê chân kia lên
    ]
    : [
      luong(d, { lift: d === 'down' ? 'R' : 'L', caneUp: 2 }),
      luong(d, { lift: d === 'down' ? 'R' : 'L', bob: 1, dx: d === 'down' ? -1 : 1 }),
      luong(d, { bob: 1, dx: d === 'down' ? -1 : 1, head: 1 }),
      luong(d, { lift: d === 'down' ? 'L' : 'R', bob: 0 }),
    ]);
  return pack('suspect_b', idle, walk, [150, 150, 210, 160]);
}

// ------------------------------------------------------------------ Năm Cười
// Vai phải luôn thấp 1 px; tay phải co lên vai như đỡ đòn gánh, tay trái đánh rộng giữ thăng bằng.
function cuoi(dir, { lift = null, near = 0, far = 0, liftNear = 0, liftFar = 0, bob = 0, dx = 0, sw = 0, carry = true }) {
  const c = frame();
  const key = 'suspect_c';
  if (dir === 'side') {
    sideLegs(c, key, near, far, { liftNear, liftFar });
    if (bob < 0) hipFill(c, upper(key, 'side'), key);
    c.blit(warp(upper(key, 'side'), (y) => [y < 11 ? dx : 0, bob]), 0, 0);
    if (carry) limb(c, [[6, 13 + bob], [9, 14 + bob], [8, 11 + bob]], { c: 's', shade: 'd', hand: 'S' });
    else limb(c, [[6, 13 + bob], [6, 17 + bob]], { c: 's', shade: 'd', hand: 'd', w: 2 });
    return c;
  }
  frontLegs(c, key, dir, lift);
  if (bob < 0) hipFill(c, upper(key, dir), key, dx);
  const low = dir === 'down' ? (x) => x < 8 : (x) => x >= 8; // bên vai phải của anh ta
  const src = upper(key, dir);
  const u = new Canvas(FW, FH);
  const legTop = ALL_CHARS[key].legTop;
  for (let y = 0; y < legTop; y++) for (let x = 0; x < FW; x++) {
    const p = src.get(x, y); if (!p[3]) continue;
    const drop = carry && y >= 11 && y <= 13 && low(x) ? 1 : 0;
    u.set(x + dx, y + bob + drop, p);
    if (drop && y === 13) u.set(x + dx, y + bob, src.get(x, 13));
  }
  const R = dir === 'down' ? [1, 1] : [13, -1]; // x vai phải, chiều ra ngoài
  const L = dir === 'down' ? [13, 1] : [1, -1];
  if (carry) {
    const lx = Math.max(1, Math.min(13, L[0] + dx));
    limb(c, [[lx, 12 + bob], [lx + (dir === 'down' ? 0 : 0), 15 + bob - sw]], { c: 's', shade: 'd', hand: 'd', handLen: 1 });
    c.blit(u, 0, 0);
    // khuỷu tay phải chĩa ra, bàn tay úp lên vai
    limb(c, dir === 'down' ? [[2 + dx, 13 + bob], [0, 14 + bob], [2 + dx, 11 + bob]] : [[12 + dx, 13 + bob], [14, 14 + bob], [12 + dx, 11 + bob]], { c: 's', shade: 'd', hand: 'S', handLen: 1 });
  } else {
    limb(c, [[R[0], 12 + bob], [R[0], 16 + bob]], { c: 's', shade: 'd', hand: 'd', handLen: 1 });
    limb(c, [[L[0], 12 + bob], [L[0], 16 + bob]], { c: 's', shade: 'd', hand: 'd', handLen: 1 });
    c.blit(u, 0, 0);
  }
  return c;
}
function cuoiSheet() {
  const idle = (d) => [cuoi(d, { carry: false }), cuoi(d, { bob: 1, carry: false })];
  const s = (d) => (d === 'up' ? 1 : -1); // nghiêng về vai phải
  const walk = (d) => (d === 'side'
    ? [
      cuoi(d, { near: 2, far: -2 }), cuoi(d, { near: 0, far: 0, liftFar: 1, bob: -1, dx: 1 }),
      cuoi(d, { near: -2, far: 2 }), cuoi(d, { near: 0, far: 0, liftNear: 1, bob: -1, dx: 1 }),
      cuoi(d, { near: 3, far: -3, bob: 2, dx: -1 }), cuoi(d, { near: 2, far: -2, bob: -1, dx: 0 }),
      cuoi(d, { near: -1, far: 1, liftFar: 1, bob: 0, dx: 1 }),
    ]
    : [
      cuoi(d, { lift: 'R', dx: 0, sw: 0 }), cuoi(d, { bob: -1, dx: -s(d), sw: 1 }),
      cuoi(d, { lift: 'L', dx: -s(d), sw: 1 }), cuoi(d, { bob: -1, dx: 0, sw: 0 }),
      cuoi(d, { lift: 'R', bob: 2, dx: s(d), sw: 1 }), cuoi(d, { bob: -1, dx: s(d), sw: 0 }),
      cuoi(d, { lift: 'L', bob: 0, dx: 0, sw: 0 }),
    ]);
  return pack('suspect_c', idle, walk, [100, 100, 100, 100, 190, 200, 260]);
}

// ------------------------------------------------------------------ nghiêng tai: một hàm chung cho cả ba (cùng số khung, cùng ms)
const NECK = { suspect: 11, suspect_b: 11, suspect_c: 11 };
const ARM = { suspect: { c: 's', shade: 'd' }, suspect_b: { c: 'g', shade: 'g' }, suspect_c: { c: 's', shade: 'd' } };
const EAR_Y = { suspect: 8, suspect_b: 9, suspect_c: 8 };
function listen(key, f) {
  const c = frame();
  frontLegs(c, key, 'down');
  const neck = NECK[key];
  const armY = 12;
  const wide = key === 'suspect_c' ? 1 : 2;
  if (key !== 'suspect_b') limb(c, [[wide, armY], [wide, armY + 3]], { ...ARM[key], hand: 'd', handLen: 1 });
  // đầu ngả về phía bàn tay khum (phải người xem); khung 2 ngả thêm và hạ 1 px
  c.blit(warp(upper(key, 'down'), (y) => (y < neck ? [f ? 1 : 0, (key === 'suspect_b' ? 1 : 0) + f] : [0, 0])), 0, 0);
  if (key === 'suspect_b') { cane(c, 1, 13, 22); limb(c, [[3, 12], [2, 14]], { ...ARM[key], hand: 's', handLen: 1 }); c.set(1, 14, col('s')); }
  const ey = EAR_Y[key] + f;
  limb(c, [[12, armY], [13, armY - 1], [13, ey]], { ...ARM[key], hand: 'S', handLen: 1 });
  return c;
}

export const LISTEN_MS = [260, 260];
export const IDLE_MS = [340, 340];

function pack(key, idle, walk, walkMs) {
  const frames = [], anims = {};
  const add = (name, fs, ms, extra = {}) => { anims[name] = { start: frames.length, end: frames.length + fs.length - 1, durationsMs: ms, repeat: -1, ...extra }; frames.push(...fs); };
  for (const d of ['down', 'up', 'side']) {
    add(`idle_${d}`, idle(d), IDLE_MS);
    add(`walk_${d}`, walk(d), walkMs);
  }
  add('listen', [listen(key, 0), listen(key, 1)], LISTEN_MS);
  return { frames, anims, w: FW, h: FH };
}

/** Khoảng giữa hai tiếng chạm (ms) → dùng để tự kiểm với bảng T-044. taps = chỉ số khung chạm đất trong walk_*. */
export const GAIT_CHECK = {
  suspect_m2: { suspect: 'tu_keo', taps: [0, 2, 4], gapsMs: [180, 180, 450] },
  suspect_b_m2: { suspect: 'do_luong', taps: [0, 1], gapsMs: [150, 520] },
  suspect_c_m2: { suspect: 'nam_cuoi', taps: [0, 2, 4], gapsMs: [200, 200, 650] },
};

export function buildSuspectSheets() {
  return { suspect_m2: keoSheet(), suspect_b_m2: luongSheet(), suspect_c_m2: cuoiSheet() };
}
export { cane, mirror };
