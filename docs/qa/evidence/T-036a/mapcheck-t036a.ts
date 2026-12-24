/**
 * T-036a — Kiểm bản đồ `full` cho luật ban ngày và đêm 28–29 (level-designer, 2026-12-23).
 *
 * Chạy trong games/vuot-nguc-giao-thua (Node ≥ 20):
 *   node scripts/ssr-test.mjs docs/qa/evidence/T-036a/mapcheck-t036a.ts
 *
 * Kiểm các tiêu chí [TĐ] của T-036a (spec docs/design/M2-noi-dung-day-du.md): #2 W4, #3 chỗ giấu giả, #4 hầm,
 * #5 xưởng ↔ nhà ăn, #6 dấu hiệu 2, #7 bàn ăn, #8 bếp đỏ lửa, #9 tăng cường + kiểm kẹt hình học, #11 lịch ô `days`,
 * #13 ô dành sẵn, #14 W1, #16 Đường A khứ hồi ≤ 38 s. Thoát ≠ 0 nếu có mục HỎNG.
 *
 * Chỉ đọc src/data/* (không import src/sim — tech-lead đang tách sim song song). Các luật sao lại từ code, ghi nguồn:
 *  - đếm vật cản trên tia Bresenham = `countObstaclesOnRay` (sim/level.ts): không tính 2 ô đầu mút, 'iron' tính như song,
 *    đoạn ô cùng loại liên tiếp = 1 bức;
 *  - kiểm đoạn lộ trình bằng hitbox chân 10×6 lấy mẫu mỗi 1 px (= docs/qa/evidence/T-033/pathcheck.ts);
 *  - thể lực khi chạy = `sim/tools/travelTime.ts` (tick 50 ms, chạy tới cạn 2000 ms → khóa 3000 ms đi thường; đứng yên /
 *    thao tác thì hồi 2/3 ms mỗi ms).
 * Đường đi đo trên TÂM Ô, 8 hướng, chéo √2, cấm cắt góc tường — dài hơn đường thật trên lưới 2 px của `sim:paths`
 * khoảng 0–8 %, nên số in ra là CẬN TRÊN nhẹ. Con số chính thức của #16 là `npm run sim:paths` (b) khi T-035 xong.
 */
import {
  FULL_CELLAR,
  FULL_DINING_TABLES,
  FULL_DOCK_SPOTS,
  FULL_FAKE_HIDING_SPOTS,
  FULL_MASK_CLOCK_WINDOWS,
  FULL_NIGHT_PATH_A,
  FULL_REINFORCEMENTS,
  FULL_RESERVED_TILES,
  FULL_SEARCHLIGHTS,
  FULL_SIGN2_GUARD,
  FULL_TILE_SCHEDULE,
  FULL_TIMED_GUARDS,
  FULL_W1,
  FULL_W4_SHRINE,
  FULL_XUONG_NHA_AN,
  LEVEL_FULL,
} from '../../../../src/data/levelsFull';
import { OUT_OF_BOUNDS_TILE, TILE_DEFS } from '../../../../src/data/tiles';
import { CHARACTERS, CRAWL_RULES, FOOT_HITBOX, RUN_RULES } from '../../../../src/data/characters';
import { INTERACT_RULES } from '../../../../src/data/items';
import { ENEMY_STATS } from '../../../../src/data/enemies';
import { W4_STORY } from '../../../../src/data/puzzles';
import { FEATURE_FLAGS, safeSpotForLevel } from '../../../../src/data/schedule';

type Pt = { x: number; y: number };
type Ov = Record<string, string>;

const T = 16;
const TICK_MS = 50; // engine 20 Hz (TECH.md §3)
const grid = LEVEL_FULL.grid;
const W = grid[0].length;
const H = grid.length;
let failures = 0;
const bad = (msg: string): void => {
  failures++;
  console.log(`  HỎNG  ${msg}`);
};
const good = (msg: string): void => console.log(`  ĐẠT   ${msg}`);
const info = (msg: string): void => console.log(`        ${msg}`);
const head = (msg: string): void => console.log(`\n${msg}`);
const expect = (ok: boolean, msg: string): void => (ok ? good(msg) : bad(msg));
const f = (n: number, d = 2): string => n.toFixed(d).replace('.', ',');
const p2s = (p: Pt): string => `(${p.x},${p.y})`;
const same = (a: Pt, b: Pt): boolean => a.x === b.x && a.y === b.y;

/* ---------------- Trạng thái ô ---------------- */

// Ngày 27–29: lịch luôn mở ô thoáng buồng nam (FULL_TILE_SCHEDULE).
const DAY: Ov = { '9,13': 'V' };
// Đêm 28–29: + khóa cửa buồng nam/nữ (18:30 → 29:00).
const NIGHT: Ov = { '9,13': 'V', '9,21': 'i', '9,24': 'i' };
// Đêm 30 (= sim/night30Full.ts enterNight30Full, thay TOÀN BỘ tileOverrides).
const N30: Ov = { '9,21': 'i', '9,24': 'i', '45,13': 'i', '30,8': 'i', '15,17': '=' };
const NIGHT30_ROUTES = new Set([
  'R_dem30_k1_san',
  'R_dem30_k2_ngoai',
  'R_dem30_k4_tuongbien',
  'R_dem30_k4_bailach',
  'R_dem30_caihua',
  'POST_DEM30_bay_than',
  'POST_DEM30_hl',
  'R_T1_dem30',
]);

function charAt(ov: Ov, x: number, y: number): string {
  if (x < 0 || y < 0 || x >= W || y >= H) return OUT_OF_BOUNDS_TILE;
  return ov[`${x},${y}`] ?? grid[y][x];
}
function def(ov: Ov, x: number, y: number) {
  return TILE_DEFS[charAt(ov, x, y)] ?? TILE_DEFS[OUT_OF_BOUNDS_TILE];
}
const walkable = (ov: Ov, x: number, y: number): boolean => !def(ov, x, y).solid;
const center = (p: Pt): Pt => ({ x: p.x * T + T / 2, y: p.y * T + T / 2 });
const isDoorChar = (c: string): boolean => c === 'D' || c === 'd' || c === 'I' || c === 'i';

function zoneAt(x: number, y: number) {
  return LEVEL_FULL.zones.find((z) => x >= z.rect.x && x < z.rect.x + z.rect.w && y >= z.rect.y && y < z.rect.y + z.rect.h);
}
function interactable(id: string): Pt {
  const it = LEVEL_FULL.interactables.find((i) => i.id === id);
  if (!it) {
    bad(`Thiếu interactable "${id}"`);
    return { x: -1, y: -1 };
  }
  return it.at;
}

/** = countObstaclesOnRay (sim/level.ts), tính trên ô. */
function rayObstacles(ov: Ov, a: Pt, b: Pt): { stone: number; bars: number; wood: number; tiles: Pt[] } {
  const out = { stone: 0, bars: 0, wood: 0 };
  const tiles: Pt[] = [];
  let tx = a.x;
  let ty = a.y;
  const ex = b.x;
  const ey = b.y;
  const dx = Math.abs(ex - tx);
  const dy = -Math.abs(ey - ty);
  const sx = tx < ex ? 1 : -1;
  const sy = ty < ey ? 1 : -1;
  let err = dx + dy;
  let prev: 'stone' | 'bars' | 'wood' | null = null;
  for (;;) {
    if (tx === ex && ty === ey) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      tx += sx;
    }
    if (e2 <= dx) {
      err += dx;
      ty += sy;
    }
    if (tx === ex && ty === ey) break;
    tiles.push({ x: tx, y: ty });
    const s = def(ov, tx, ty).sound;
    const kind = s === 'iron' ? 'bars' : s;
    if (kind && kind !== prev) out[kind] += 1;
    prev = kind;
  }
  return { ...out, tiles };
}

/* ---------------- Hitbox lộ trình (= T-033 pathcheck) ---------------- */

function hitboxHit(ov: Ov, cx: number, cy: number): string | null {
  const left = cx - FOOT_HITBOX.w / 2;
  const top = cy - FOOT_HITBOX.h / 2;
  const x0 = Math.floor(left / T);
  const y0 = Math.floor(top / T);
  const x1 = Math.floor((left + FOOT_HITBOX.w - 0.001) / T);
  const y1 = Math.floor((top + FOOT_HITBOX.h - 0.001) / T);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (def(ov, tx, ty).solid) return `(${tx},${ty}) '${charAt(ov, tx, ty)}'`;
    }
  }
  return null;
}
function segmentHit(ov: Ov, a: Pt, b: Pt): string | null {
  const A = center(a);
  const B = center(b);
  const n = Math.max(1, Math.ceil(Math.hypot(B.x - A.x, B.y - A.y)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const hit = hitboxHit(ov, A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t);
    if (hit) return hit;
  }
  return null;
}
function routeClear(ov: Ov, id: string): string | null {
  const pts = LEVEL_FULL.patrolRoutes[id];
  if (!pts || pts.length === 0) return `không có lộ trình ${id}`;
  for (let i = 0; i < pts.length; i++) {
    if (!walkable(ov, pts[i].x, pts[i].y)) return `${id}[${i}] ${p2s(pts[i])} là ô đặc '${charAt(ov, pts[i].x, pts[i].y)}'`;
  }
  if (pts.length > 1) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const hit = segmentHit(ov, a, b);
      if (hit) return `${id} đoạn ${p2s(a)}->${p2s(b)} chạm ${hit}`;
    }
  }
  return null;
}
function routeLen(pts: Pt[]): number {
  if (pts.length < 2) return 0;
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return s;
}

/* ---------------- Dijkstra trên tâm ô, có Chui, trả về từng bước ---------------- */

const TI = CHARACTERS.ti_sao;
const SUST_TILES =
  (TI.runSpeed * RUN_RULES.maxStaminaMs + TI.walkSpeed * RUN_RULES.cooldownMs) / (RUN_RULES.maxStaminaMs + RUN_RULES.cooldownMs) / T;

type PathStep = { kind: 'walk'; tiles: number } | { kind: 'crawl'; via: Pt };
type PathRes = { at: Pt; walkTiles: number; steps: PathStep[] };

function shortest(ov: Ov, canCrawl: boolean, from: Pt, goal: (x: number, y: number) => boolean): PathRes | null {
  const N = W * H;
  const best = new Float64Array(N).fill(Infinity);
  const prev = new Int32Array(N).fill(-1);
  const how = new Uint8Array(N); // 1 = đi, 2 = chui
  const stepLen = new Float64Array(N);
  const crawlVia = new Int32Array(N).fill(-1);
  const heap: Array<[number, number]> = [];
  const push = (s: number, i: number): void => {
    heap.push([s, i]);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p][0] < heap[k][0] || (heap[p][0] === heap[k][0] && heap[p][1] <= heap[k][1])) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop() as [number, number];
    if (heap.length > 0) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        const less = (a: number, b: number): boolean => heap[a][0] < heap[b][0] || (heap[a][0] === heap[b][0] && heap[a][1] < heap[b][1]);
        if (l < heap.length && less(l, m)) m = l;
        if (r < heap.length && less(r, m)) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  const relax = (j: number, s: number, from: number, kind: 1 | 2, len: number, via: number): void => {
    if (s < best[j] - 1e-9) {
      best[j] = s;
      prev[j] = from;
      how[j] = kind;
      stepLen[j] = len;
      crawlVia[j] = via;
      push(s, j);
    }
  };
  const s0 = from.y * W + from.x;
  best[s0] = 0;
  push(0, s0);
  while (heap.length > 0) {
    const [s, i] = pop();
    if (s > best[i] + 1e-9) continue;
    const x = i % W;
    const y = (i - x) / W;
    if (goal(x, y)) {
      const steps: PathStep[] = [];
      let walkTiles = 0;
      for (let v = i; v !== s0 && v !== -1; v = prev[v]) {
        if (how[v] === 1) {
          steps.push({ kind: 'walk', tiles: stepLen[v] });
          walkTiles += stepLen[v];
        } else {
          const c = crawlVia[v];
          steps.push({ kind: 'crawl', via: { x: c % W, y: (c - (c % W)) / W } });
        }
      }
      steps.reverse();
      return { at: { x, y }, walkTiles, steps };
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (!walkable(ov, nx, ny)) continue;
        if (dx !== 0 && dy !== 0 && (!walkable(ov, x + dx, y) || !walkable(ov, x, y + dy))) continue;
        const len = dx !== 0 && dy !== 0 ? Math.SQRT2 : 1;
        relax(ny * W + nx, s + len / SUST_TILES, i, 1, len, -1);
      }
    }
    if (canCrawl) {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        let k = 0;
        while (k < CRAWL_RULES.maxTiles && def(ov, x + (k + 1) * dx, y + (k + 1) * dy).crawl) k++;
        if (k < 1) continue;
        const ex = x + (k + 1) * dx;
        const ey = y + (k + 1) * dy;
        if (walkable(ov, ex, ey)) relax(ey * W + ex, s + CRAWL_RULES.durationMs / 1000, i, 2, 0, (y + dy) * W + (x + dx));
      }
    }
  }
  return null;
}

/* ---------------- Thể lực (= sim/tools/travelTime.ts) ---------------- */

type Stamina = { staminaMs: number; cooldownMs: number };
function travelMs(distPx: number, st: Stamina): number {
  let left = distPx;
  let ms = 0;
  while (left > 1e-9) {
    let speed: number;
    if (st.cooldownMs <= 0) {
      speed = TI.runSpeed;
      st.staminaMs = Math.max(0, st.staminaMs - TICK_MS);
      if (st.staminaMs === 0) st.cooldownMs = RUN_RULES.cooldownMs;
    } else {
      speed = TI.walkSpeed;
      st.cooldownMs = Math.max(0, st.cooldownMs - TICK_MS);
      if (st.cooldownMs === 0) st.staminaMs = RUN_RULES.maxStaminaMs;
    }
    const step = (speed * TICK_MS) / 1000;
    if (step >= left) {
      ms += (TICK_MS * left) / step;
      left = 0;
    } else {
      ms += TICK_MS;
      left -= step;
    }
  }
  return ms;
}
function restMs(ms: number, st: Stamina): void {
  let left = ms;
  while (left > 1e-9) {
    const dt = Math.min(TICK_MS, left);
    if (st.cooldownMs > 0) {
      st.cooldownMs = Math.max(0, st.cooldownMs - dt);
      if (st.cooldownMs === 0) st.staminaMs = RUN_RULES.maxStaminaMs;
    } else if (st.staminaMs < RUN_RULES.maxStaminaMs) {
      st.staminaMs = Math.min(RUN_RULES.maxStaminaMs, st.staminaMs + dt * RUN_RULES.regenPerMs);
    }
    left -= dt;
  }
}

/* ================================================================================== */

console.log('T-036a — kiểm bản đồ full (ban ngày + đêm 28–29). Tọa độ theo ô (16 px).');

/* ---------- #2 W4 ---------- */
head('[#2] W4: 6 điểm quanh miếu, ≥ 4 phi lao, ≥ 3 cụt ngọn, điểm đúng = phi lao cụt ngọn thứ 3 tính từ miếu, không bao giờ dính đèn pha');
{
  const labelsOk =
    FULL_DOCK_SPOTS.length === 6 && W4_STORY.spotLabels.length === 6 && FULL_DOCK_SPOTS.every((s, i) => s.index === i && s.label === W4_STORY.spotLabels[i]);
  expect(labelsOk, 'Nhãn 6 điểm = W4_STORY.spotLabels (một nguồn), đúng thứ tự index');
  for (const s of FULL_DOCK_SPOTS) {
    if (charAt(DAY, s.at.x, s.at.y) !== 'Y') bad(`Điểm #${s.index + 1} ${p2s(s.at)} không phải ô cây 'Y' (là '${charAt(DAY, s.at.x, s.at.y)}')`);
  }
  const sr = FULL_W4_SHRINE.rect;
  let shrineSolid = true;
  for (let y = sr.y; y < sr.y + sr.h; y++) for (let x = sr.x; x < sr.x + sr.w; x++) if (!def(DAY, x, y).solid) shrineSolid = false;
  expect(shrineSolid, `Miếu ${sr.w}×${sr.h} ô tại (${sr.x}..${sr.x + sr.w - 1}, ${sr.y}..${sr.y + sr.h - 1}) là khối đặc`);
  const phiLao = FULL_DOCK_SPOTS.filter((s) => s.species === 'phi_lao');
  const cut = phiLao.filter((s) => s.cutTop);
  expect(phiLao.length >= 4, `Phi lao: ${phiLao.length} (cần ≥ 4)`);
  expect(cut.length >= 3, `Phi lao cụt ngọn: ${cut.length} (cần ≥ 3)`);
  const sc = { x: (sr.x + sr.w / 2) * T, y: (sr.y + sr.h / 2) * T };
  const byDist = cut
    .map((s) => ({ s, d: Math.hypot(center(s.at).x - sc.x, center(s.at).y - sc.y) / T }))
    .sort((a, b) => a.d - b.d);
  byDist.forEach((e, i) => info(`cụt ngọn thứ ${i + 1} tính từ tâm miếu: điểm #${e.s.index + 1} ${p2s(e.s.at)} — ${f(e.d)} ô${e.s.isCoracle ? '  [THÚNG]' : ''}`));
  const coracles = FULL_DOCK_SPOTS.filter((s) => s.isCoracle);
  expect(coracles.length === 1, `Đúng 1 điểm isCoracle (có ${coracles.length})`);
  const third = byDist[2];
  expect(
    !!third && third.s.isCoracle && (byDist[1] ? third.d > byDist[1].d + 1e-6 : true),
    `Phi lao cụt ngọn thứ 3 theo khoảng cách = điểm thúng${third ? ` (#${third.s.index + 1}, hơn thứ 2 ${f(third.d - byDist[1].d)} ô)` : ''}`
  );

  // Đèn pha: điểm (px) có từng nằm trong vệt ở BẤT KỲ góc quét nào trong [min, max] không (bỏ qua vật che = thận trọng).
  const sl = FULL_SEARCHLIGHTS[0];
  const slc = center(sl.at);
  const range = ENEMY_STATS.searchlight.visionRangePx;
  const half = ENEMY_STATS.searchlight.visionAngleDeg / 2;
  const angDist = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);
  const everLit = (px: number, py: number): boolean => {
    if (Math.hypot(px - slc.x, py - slc.y) > range) return false;
    const a = (Math.atan2(py - slc.y, px - slc.x) * 180) / Math.PI;
    const an = (a + 360) % 360;
    const inside = an >= sl.minAngleDeg && an <= sl.maxAngleDeg;
    const d = inside ? 0 : Math.min(angDist(a, sl.minAngleDeg), angDist(a, sl.maxAngleDeg));
    return d <= half + 1e-9;
  };
  const boardR = 28; // night30Full.ts: lên thúng ≤ 28 px
  for (const s of FULL_DOCK_SPOTS) {
    const c = center(s.at);
    let lit = 0;
    let minD = Infinity;
    for (let py = c.y - boardR; py <= c.y + boardR; py += 2) {
      for (let px = c.x - boardR; px <= c.x + boardR; px += 2) {
        const tx = Math.floor(px / T);
        const ty = Math.floor(py / T);
        const onTree = tx === s.at.x && ty === s.at.y;
        if (!onTree && (Math.hypot(px - c.x, py - c.y) > boardR || !walkable(N30, tx, ty))) continue;
        minD = Math.min(minD, Math.hypot(px - slc.x, py - slc.y));
        if (everLit(px, py)) lit++;
      }
    }
    if (s.isCoracle) {
      expect(lit === 0, `Điểm thúng #${s.index + 1}: ô cây + mọi chỗ đứng lên thúng (≤ ${boardR} px) KHÔNG BAO GIỜ trong vệt đèn ở mọi góc ${sl.minAngleDeg}°..${sl.maxAngleDeg}° (gần đèn nhất ${f(minD, 1)} px > tầm ${range} px)`);
    } else {
      info(`điểm #${s.index + 1} ${p2s(s.at)} ${s.species}${s.cutTop ? ' cụt ngọn' : ''}: ${lit > 0 ? 'CÓ LÚC dính đèn' : 'không dính đèn'} (gần đèn nhất ${f(minD, 1)} px)`);
    }
  }
}

/* ---------- #3 Chỗ giấu giả ---------- */
head('[#3] 3 chỗ giấu giả: chum nước (nhà ăn, K2), bao trấu (kho bếp, K3), xà nhà (xưởng, K2); có tọa độ, không trùng chỗ giấu thật, lính tới được');
{
  const realStashes = LEVEL_FULL.interactables.filter((i) => i.kind === 'stash').map((i) => i.at);
  const want: Record<string, { zone: string; area: string }> = {
    tu_keo: { zone: 'nha_an', area: 'K2' },
    do_luong: { zone: 'bep', area: 'K3' },
    nam_cuoi: { zone: 'xuong', area: 'K2' },
  };
  const h3Yard: Pt = { x: 30, y: 25 }; // hàng H3 lúc 19:00 ngày 28 (FULL_H3_LINE)
  const seen = new Set<string>();
  for (const [sid, spot] of Object.entries(FULL_FAKE_HIDING_SPOTS)) {
    const z = zoneAt(spot.at.x, spot.at.y);
    const okZone = z?.id === want[sid].zone && z?.area === want[sid].area && spot.zoneId === want[sid].zone;
    const okWalk = walkable(DAY, spot.at.x, spot.at.y) && walkable(DAY, spot.searchFrom.x, spot.searchFrom.y);
    const adj = Math.max(Math.abs(spot.at.x - spot.searchFrom.x), Math.abs(spot.at.y - spot.searchFrom.y)) <= 1;
    const notReal = realStashes.every((r) => !same(r, spot.at) && !same(r, spot.searchFrom));
    const k = `${spot.at.x},${spot.at.y}`;
    const unique = !seen.has(k);
    seen.add(k);
    const reach = shortest(DAY, false, h3Yard, (x, y) => x === spot.searchFrom.x && y === spot.searchFrom.y);
    expect(
      okZone && okWalk && adj && notReal && unique && !!reach,
      `${spot.placeLabel} (${sid}) tại ${p2s(spot.at)} khu '${z?.id}' ${z?.area}, lính đứng lục ${p2s(spot.searchFrom)}` +
        (reach ? `, từ sân trong ${p2s(h3Yard)} đi ${f(reach.walkTiles, 1)} ô` : ', KHÔNG TỚI ĐƯỢC')
    );
  }
}

/* ---------- #4 Hầm ---------- */
head('[#4] Hầm: ≥ 2 ô hầm cạnh nhau; ô người bị biệt giam chung đúng 1 bức tường đá với góc gõ buồng nam');
{
  const [A, B] = FULL_CELLAR.cells;
  const cellOk = (r: { x: number; y: number; w: number; h: number }): boolean => {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (!walkable(DAY, x, y) || zoneAt(x, y)?.id !== 'ham') return false;
    return true;
  };
  expect(FULL_CELLAR.cells.length >= 2 && cellOk(A.rect) && cellOk(B.rect), `${FULL_CELLAR.cells.length} ô hầm, mọi ô sàn thuộc khu 'ham'`);
  const d = FULL_CELLAR.divider;
  const adjacent = A.rect.y + A.rect.h === d.y && B.rect.y === d.y + 1 && d.x >= A.rect.x && d.x < A.rect.x + A.rect.w;
  expect(adjacent && charAt(DAY, d.x, d.y) === 'i', `Hai ô hầm cạnh nhau, ngăn bằng cửa sắt ${p2s(d)} '${charAt(DAY, d.x, d.y)}' (trao qua song hand_ham)`);
  const kc = FULL_CELLAR.knockCornerNam;
  expect(same(kc, interactable('knock_nam')) && same(FULL_CELLAR.knockSpotHam, interactable('knock_ham')), 'Góc gõ khớp interactable knock_nam / knock_ham');
  const sol = safeSpotForLevel('full', 'ham');
  expect(same(FULL_CELLAR.solitarySpawn, sol), `Chỗ thả người biệt giam ${p2s(FULL_CELLAR.solitarySpawn)} = safeSpotForLevel('full','ham') ${p2s(sol)}`);
  const inRect = (p: Pt, r: { x: number; y: number; w: number; h: number }): boolean => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
  expect(inRect(FULL_CELLAR.solitarySpawn, B.rect) && inRect(FULL_CELLAR.knockSpotHam, B.rect) && inRect(FULL_CELLAR.ongCaSpot, A.rect), 'Người biệt giam + góc gõ hầm ở hầm B, Ông Cả ở hầm A');
  for (const cell of [A, B]) {
    const counts = new Map<number, number>();
    for (let y = cell.rect.y; y < cell.rect.y + cell.rect.h; y++) {
      for (let x = cell.rect.x; x < cell.rect.x + cell.rect.w; x++) {
        const r = rayObstacles(DAY, kc, { x, y });
        counts.set(r.stone, (counts.get(r.stone) ?? 0) + 1);
      }
    }
    const all1 = counts.size === 1 && counts.has(1);
    expect(all1, `${cell.label}: mọi ô sàn ↔ góc gõ ${p2s(kc)} qua đúng 1 bức tường đá (phân bố số bức: ${[...counts].map(([k, v]) => `${k} bức × ${v} ô`).join(', ')})`);
  }
}

/* ---------- #5 Xưởng ↔ nhà ăn ---------- */
head('[#5] Xưởng ↔ nhà ăn: cặp ô qua cửa cách ≤ 12 ô, tia không qua tường đá');
{
  const { xuongSpot: a, nhaAnSpot: b, doorTiles } = FULL_XUONG_NHA_AN;
  const r = rayObstacles(DAY, a, b);
  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  const viaDoor = r.tiles.some((t) => doorTiles.some((d) => same(d, t)));
  const doorsOk = doorTiles.every((d) => charAt(DAY, d.x, d.y) === 'D');
  expect(
    zoneAt(a.x, a.y)?.id === 'xuong' && zoneAt(b.x, b.y)?.id === 'nha_an' && dist <= 12 && r.stone === 0 && viaDoor && doorsOk,
    `${p2s(a)} xưởng ↔ ${p2s(b)} nhà ăn: ${f(dist, 1)} ô, tia qua cửa rộng (${doorTiles.length} ô 'D'), tường đá ${r.stone}, song ${r.bars}, cửa gỗ đóng ${r.wood}`
  );
}

/* ---------- #6 Dấu hiệu 2 ---------- */
head('[#6] Dấu hiệu 2: từ điểm dừng chân tường biển của lính sân sau, có ô khu hợp lệ ngày 29 cách ≤ 16 ô, tia không qua tường đá');
{
  const g = FULL_SIGN2_GUARD;
  const stop = g.stop.at;
  const route = LEVEL_FULL.patrolRoutes[g.spawn.patrolId] ?? [];
  const z = zoneAt(stop.x, stop.y);
  expect(
    walkable(DAY, stop.x, stop.y) && z?.id === 'san_sau' && z?.area === 'K1' && charAt(DAY, stop.x, stop.y - 1) === '#' && route.some((p) => same(p, stop)),
    `Điểm dừng ${p2s(stop)} ở sân sau K1, sát chân tường biển (ô phía Bắc '${charAt(DAY, stop.x, stop.y - 1)}'), nằm trên lộ trình ${g.spawn.patrolId}`
  );
  expect(same(interactable('diem_dau_hieu_2'), stop), 'interactable diem_dau_hieu_2 trùng điểm dừng');
  const rc = routeClear(DAY, g.spawn.patrolId);
  const sp = segmentHit(DAY, g.spawn.at, route[0]);
  expect(!rc && !sp, `Lộ trình ${g.spawn.patrolId} ${f(routeLen(route), 0)} ô + đoạn sinh ${p2s(g.spawn.at)} → điểm 0 không chạm ô đặc${rc ? ` — ${rc}` : ''}${sp ? ` — sinh chạm ${sp}` : ''}`);
  let n = 0;
  let nearest: { p: Pt; d: number; bars: number } | null = null;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!walkable(DAY, x, y) || zoneAt(x, y)?.id !== 'san_trong') continue;
      const d = Math.hypot(x - stop.x, y - stop.y);
      if (d > 16) continue;
      const r = rayObstacles(DAY, stop, { x, y });
      if (r.stone > 0) continue;
      n++;
      if (!nearest || d < nearest.d) nearest = { p: { x, y }, d, bars: r.bars };
    }
  }
  const pf = rayObstacles(DAY, stop, g.pingFrom);
  const pfd = Math.hypot(g.pingFrom.x - stop.x, g.pingFrom.y - stop.y);
  expect(
    n >= 1 && zoneAt(g.pingFrom.x, g.pingFrom.y)?.id === 'san_trong' && pfd <= 16 && pf.stone === 0,
    `${n} ô sân trong (hợp lệ: Tí chiều 29, cả nhóm lúc tắm giặt) thấy/ping được; gần nhất ${nearest ? `${p2s(nearest.p)} ${f(nearest.d, 1)} ô` : '—'}; ô mẫu ${p2s(g.pingFrom)}: ${f(pfd, 1)} ô, ${pf.bars} đoạn song, ${pf.stone} tường đá`
  );
}

/* ---------- #7 Bàn ăn ---------- */
head('[#7] Nhà ăn: ≥ 1 chỗ ngồi ở bàn ăn cách MỌI đoạn lộ trình nghi phạm > 2,5 ô');
{
  const segs: Array<[Pt, Pt, string]> = [];
  for (const s of LEVEL_FULL.enemySpawns.filter((e) => e.kind === 'suspect')) {
    const r = LEVEL_FULL.patrolRoutes[s.patrolId];
    segs.push([s.at, r[0], `${s.uid} sinh`]);
    for (let i = 0; i < r.length; i++) segs.push([r[i], r[(i + 1) % r.length], s.patrolId]);
  }
  const distSeg = (p: Pt, a: Pt, b: Pt): number => {
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const L = vx * vx + vy * vy;
    let t = L > 0 ? ((p.x - a.x) * vx + (p.y - a.y) * vy) / L : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
  };
  const minDist = (p: Pt): { d: number; by: string } =>
    segs.reduce((m, [a, b, id]) => {
      const d = distSeg(p, a, b);
      return d < m.d ? { d, by: id } : m;
    }, { d: Infinity, by: '' });
  let quietSeats = 0;
  for (const t of FULL_DINING_TABLES) {
    for (const s of t.seats) {
      const m = minDist(s);
      const ok = walkable(DAY, s.x, s.y) && zoneAt(s.x, s.y)?.id === 'nha_an' && m.d > 2.5;
      if (ok) quietSeats++;
      const line = `${t.label} chỗ ${p2s(s)}: cách lộ trình nghi phạm gần nhất ${f(m.d)} ô (${m.by})`;
      if (t.quietFromSuspects) expect(ok, line);
      else info(line);
    }
  }
  expect(quietSeats >= 1, `${quietSeats} chỗ ngồi yên (cần ≥ 1)`);
  let quietTiles = 0;
  let allTiles = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (walkable(DAY, x, y) && zoneAt(x, y)?.id === 'nha_an') {
        allTiles++;
        if (minDist({ x, y }).d > 2.5) quietTiles++;
      }
  info(`(tham khảo) ô nhà ăn cách mọi nghi phạm > 2,5 ô: ${quietTiles}/${allTiles} — nghi phạm KHÔNG phủ kín nhà ăn`);
}

/* ---------- #8 Bếp đỏ lửa ---------- */
head('[#8] Vùng che bếp đỏ lửa: tâm ở bếp, bán kính 4 ô, che −1, khung 10:00–11:30 và 15:30–17:00');
{
  const m = LEVEL_FULL.soundMasks.find((s) => s.id === 'mask_kitchen');
  if (!m) bad('Không có soundMask mask_kitchen');
  else {
    const stove = interactable('kitchen_stove');
    const wins = FULL_MASK_CLOCK_WINDOWS.mask_kitchen ?? [];
    const winsOk =
      wins.length === 2 && wins[0].fromMinutes === 600 && wins[0].toMinutes === 690 && wins[1].fromMinutes === 930 && wins[1].toMinutes === 1020;
    expect(
      zoneAt(m.at.x, m.at.y)?.id === 'bep' && same(m.at, stove) && m.radiusTiles === 4 && m.reduction === 1 && winsOk,
      `mask_kitchen tâm ${p2s(m.at)} = bếp nấu ${p2s(stove)} (khu 'bep'), r = ${m.radiusTiles} ô, −${m.reduction}, khung ${wins.map((w) => `${Math.floor(w.fromMinutes / 60)}:${String(w.fromMinutes % 60).padStart(2, '0')}–${Math.floor(w.toMinutes / 60)}:${String(w.toMinutes % 60).padStart(2, '0')}`).join(', ')}`
    );
    const leaks: string[] = [];
    let inside = 0;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!walkable(DAY, x, y)) continue;
        if (Math.hypot(x - m.at.x, y - m.at.y) > m.radiusTiles + 1e-9) continue;
        inside++;
        const zid = zoneAt(x, y)?.id;
        if (zid !== 'bep') leaks.push(`${x},${y}:${zid}`);
      }
    expect(leaks.length === 0, `Đĩa 4 ô phủ ${inside} ô sàn, tất cả thuộc bếp (không lọt qua tường sang nhà ăn/hành lang)${leaks.length ? ` — lọt: ${leaks.join(' ')}` : ''}`);
  }
}

/* ---------- #9 Tăng cường + hình học mọi lộ trình ---------- */
head('[#9] Lộ trình tăng cường đủ mọi giai đoạn bảng GDD 5.3 (+ R_T1_dem30), điểm vào ở cửa khu gần nhất, không chạm tường');
{
  const required: Array<[string, 'T1' | 'T2']> = [
    ['work_morning', 'T1'],
    ['work_morning', 'T2'],
    ['work_afternoon', 'T1'],
    ['work_afternoon', 'T2'],
    ['meal', 'T1'],
    ['meal', 'T2'],
    ['bath', 'T1'],
    ['bath', 'T2'],
    ['evening', 'T1'],
    ['evening', 'T2'],
    ['night', 'T1'],
    ['night', 'T2'],
    ['night30', 'T1'],
  ];
  for (const [phase, tier] of required) {
    const r = FULL_REINFORCEMENTS.find((e) => e.tier === tier && (e.phases as string[]).includes(phase));
    if (!r) {
      bad(`Thiếu ${tier} cho giai đoạn ${phase}`);
      continue;
    }
    const ov = phase === 'night30' ? N30 : phase === 'night' ? NIGHT : DAY;
    const route = LEVEL_FULL.patrolRoutes[r.routeId];
    const doorNear =
      isDoorChar(charAt(ov, r.entry.x, r.entry.y)) ||
      [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => isDoorChar(charAt(ov, r.entry.x + dx, r.entry.y + dy))));
    const rc = routeClear(ov, r.routeId);
    const sp = route && route.length ? segmentHit(ov, r.entry, route[0]) : 'không có lộ trình';
    expect(
      !!route && walkable(ov, r.entry.x, r.entry.y) && doorNear && !rc && !sp,
      `${tier} ${phase}: ${r.routeId} (${f(routeLen(route ?? []), 0)} ô), vào ${p2s(r.entry)} cạnh cửa${rc ? ` — ${rc}` : ''}${sp ? ` — vào chạm ${sp}` : ''}${doorNear ? '' : ' — điểm vào KHÔNG kề cửa'}`
    );
  }
  // Mọi lộ trình + mọi chỗ sinh (giống T-033 L4, thêm lộ trình mới của T-036a).
  let nRoutes = 0;
  for (const id of Object.keys(LEVEL_FULL.patrolRoutes)) {
    const rc = routeClear(NIGHT30_ROUTES.has(id) ? N30 : DAY, id);
    if (rc) bad(rc);
    else nRoutes++;
  }
  info(`${nRoutes}/${Object.keys(LEVEL_FULL.patrolRoutes).length} lộ trình không chạm ô đặc (hitbox 10×6, cả đoạn khép vòng)`);
  for (const g of FULL_TIMED_GUARDS) {
    const route = LEVEL_FULL.patrolRoutes[g.spawn.patrolId];
    const hit = route ? segmentHit(DAY, g.spawn.at, route[0]) : 'không có lộ trình';
    if (hit) bad(`${g.spawn.uid} (theo giờ): sinh ${p2s(g.spawn.at)} → điểm 0 chạm ${hit}`);
  }
  const tram = FULL_TIMED_GUARDS.find((g) => g.spawn.uid === 'g_k3_tramxa');
  expect(!!tram && tram.toMinutes >= 28 * 60 + 30, `Gác trạm xá có mặt suốt đêm 28–29 (tới ${tram ? `${Math.floor(tram.toMinutes / 60)}:${String(tram.toMinutes % 60).padStart(2, '0')}` : '?'}, đêm hết 28:30)`);
}

/* ---------- #11 Lịch ô có `days` ---------- */
head('[#11] Lịch ô có trường `days`; cửa phòng thăm chỉ mở 9:00–10:00 ngày 28');
{
  const allHave = FULL_TILE_SCHEDULE.every((s) => Array.isArray(s.days) && s.days.length > 0 && s.days.every((d) => d >= 27 && d <= 29));
  expect(allHave, `${FULL_TILE_SCHEDULE.length} dòng lịch đều có days ⊂ {27, 28, 29}`);
  const visit = FULL_TILE_SCHEDULE.find((s) => s.at.x === 29 && s.at.y === 33);
  expect(
    !!visit && visit.days.length === 1 && visit.days[0] === 28 && visit.fromMinutes === 540 && visit.toMinutes === 600 && visit.tile === 'D' && grid[33][29] === 'd',
    `Cửa phòng thăm (29,33): lưới '${grid[33][29]}' (đóng), mở 'D' 9:00–10:00 days = [${visit?.days.join(', ')}]`
  );
}

/* ---------- #13 Ô dành sẵn cho cờ ---------- */
head('[#13] Ô dành sẵn cho cờ chờ chủ dự án: lỗ rào = ô tường có id; dải mái nối buồng nữ ↔ buồng nam, mỗi ô có id');
{
  const ids = new Set<string>();
  // T-036b (2026-12-24): cờ nay bật mặc định (T-037) và lỗ rào dời về tường nam SÂN TRONG (D27) — chỉ kiểm cờ có tồn tại.
  // Phần "khi bật" (onTile/when, ngõ chợ, đường B) kiểm ở docs/qa/evidence/T-036b/mapcheck-t036b.ts.
  for (const r of FULL_RESERVED_TILES) {
    const flagOk = Object.prototype.hasOwnProperty.call(FEATURE_FLAGS, r.flag);
    const tileOk = charAt(DAY, r.at.x, r.at.y) === r.tile;
    const uniq = !ids.has(r.id);
    ids.add(r.id);
    expect(flagOk && tileOk && uniq, `${r.id} ${p2s(r.at)} '${charAt(DAY, r.at.x, r.at.y)}' — cờ ${r.flag} (đang ${(FEATURE_FLAGS as Record<string, boolean>)[r.flag]})`);
  }
  const fence = FULL_RESERVED_TILES.find((r) => r.id === 'lo_rao_cho');
  expect(
    !!fence && fence.tile === '#' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => walkable(DAY, fence.at.x + dx, fence.at.y + dy) && zoneAt(fence.at.x + dx, fence.at.y + dy)?.id === 'san_trong'),
    'Lỗ rào là ô TƯỜNG kề sân trong (T-036b dời, D27)'
  );
  const roof = FULL_RESERVED_TILES.filter((r) => r.id.startsWith('mai_noi_'));
  const roofOk =
    roof.length >= 2 &&
    roof.every((r) => r.tile === '#' && zoneAt(r.at.x, r.at.y - 1)?.id === 'mai_thap' && zoneAt(r.at.x, r.at.y + 1)?.id === 'hanh_lang_buong') &&
    roof.every((r, i) => i === 0 || (r.at.y === roof[0].at.y && Math.abs(r.at.x - roof[i - 1].at.x) === 1));
  expect(roofOk, `Dải mái nối ${roof.length} ô liền nhau, mỗi ô nằm giữa mái thấp (Bắc) và hành lang buồng — lối từ buồng nữ (Nam)`);
  const grip = FULL_RESERVED_TILES.find((r) => r.id === 'bam_leo_mai_noi');
  expect(!!grip && walkable(DAY, grip.at.x, grip.at.y) && roof.some((r) => Math.abs(r.at.x - grip.at.x) + Math.abs(r.at.y - grip.at.y) === 1), 'Điểm bám leo đi được, kề dải mái');
}

/* ---------- #14 W1 ---------- */
head('[#14] W1: hình cá + 8 viên gạch có tọa độ; viên đúng ở hàng sát nền, thứ 3 theo hướng miệng cá');
{
  const w = FULL_W1;
  const fishWall = charAt(DAY, w.fish.at.x, w.fish.at.y) === '#' && zoneAt(w.fish.at.x, w.fish.at.y - 1)?.id === 'buong_nam';
  expect(fishWall, `Hình cá ở ô tường ${p2s(w.fish.at)}, mặt quay vào buồng nam, miệng quay ${w.fish.mouthDx < 0 ? 'TÂY' : 'ĐÔNG'}`);
  const keys = new Set(w.bricks.map((b) => `${b.at.x},${b.at.y},${b.course}`));
  const bricksOk =
    w.bricks.length === 8 &&
    keys.size === 8 &&
    w.bricks.every((b, i) => b.index === i && charAt(DAY, b.at.x, b.at.y) === '#' && zoneAt(b.at.x, b.at.y - 1)?.id === 'buong_nam' && b.at.y === w.fish.at.y);
  expect(bricksOk, '8 viên gạch khác nhau, cùng bức tường với hình cá, nhìn từ trong buồng nam');
  const target = { x: w.fish.at.x + 3 * w.fish.mouthDx, y: w.fish.at.y };
  const correct = w.bricks[w.correctBrickIndex];
  const matches = w.bricks.filter((b) => b.course === 'sat_nen' && same(b.at, target));
  // "thứ 3": đếm các viên sát nền theo hướng miệng → viên thứ 3 phải là viên đúng
  const along = w.bricks
    .filter((b) => b.course === 'sat_nen' && Math.sign(b.at.x - w.fish.at.x) === w.fish.mouthDx)
    .sort((a, b) => Math.abs(a.at.x - w.fish.at.x) - Math.abs(b.at.x - w.fish.at.x));
  expect(
    !!correct && correct.course === 'sat_nen' && same(correct.at, target) && matches.length === 1 && along[2] === correct,
    `Viên đúng index ${w.correctBrickIndex} ${p2s(correct?.at ?? { x: -1, y: -1 })} hàng ${correct?.course} = viên sát nền thứ 3 theo miệng cá`
  );
  const ps = w.panelStand;
  const pc = center(ps);
  const far = [w.fish.at, ...w.bricks.map((b) => b.at)].map((t) => Math.hypot(center(t).x - pc.x, center(t).y - pc.y));
  expect(
    walkable(DAY, ps.x, ps.y) && zoneAt(ps.x, ps.y)?.id === 'buong_nam' && Math.max(...far) <= 48,
    `Ô đứng chọn gạch ${p2s(ps)}: tới cá và mọi viên ≤ ${f(Math.max(...far), 1)} px (≤ 48)`
  );
  const verse = interactable('ca_khac_w1');
  expect(same(verse, w.verseAt) && Math.hypot(center(verse).x - pc.x, center(verse).y - pc.y) <= INTERACT_RULES.interactRadiusPx, `Vè (interactable ca_khac_w1) ${p2s(verse)} trong tầm E ${INTERACT_RULES.interactRadiusPx} px từ ô đứng`);
}

/* ---------- #16 Đường A khứ hồi ---------- */
head('[#16] Đường A khứ hồi (D15): Tí trong buồng nam → vent_nam → sân sau → trạm xá (ledger_2 + medicine) → về buồng, ≤ 38 s');
{
  const ledger = interactable(FULL_NIGHT_PATH_A.pickupIds[0]);
  const meds = interactable(FULL_NIGHT_PATH_A.pickupIds[1]);
  const R = INTERACT_RULES.interactRadiusPx;
  const near = (p: Pt) => (x: number, y: number): boolean => Math.hypot((x - p.x) * T, (y - p.y) * T) <= R + 1e-6;
  type Ev = { kind: 'walk'; tiles: number } | { kind: 'act'; ms: number; label: string };

  for (const vt of FULL_NIGHT_PATH_A.crawlTiles) {
    if (!def(NIGHT, vt.x, vt.y).crawl) bad(`Ô chui ${p2s(vt)} đêm 28–29 không phải ô thoáng (là '${charAt(NIGHT, vt.x, vt.y)}')`);
  }

  const plan = (start: Pt, order: Pt[]): { events: Ev[]; legs: string[]; ok: boolean } => {
    const events: Ev[] = [];
    const legs: string[] = [];
    let pos = start;
    const goals: Array<{ goal: (x: number, y: number) => boolean; label: string; after?: Ev }> = [
      { goal: near(order[0]), label: `tới cạnh ${p2s(order[0])}`, after: { kind: 'act', ms: INTERACT_RULES.pickupMs, label: 'nhặt' } },
      { goal: near(order[1]), label: `tới cạnh ${p2s(order[1])}`, after: { kind: 'act', ms: INTERACT_RULES.pickupMs, label: 'nhặt' } },
      { goal: (x, y) => x === start.x && y === start.y, label: `về ${p2s(start)}` },
    ];
    for (const g of goals) {
      const r = shortest(NIGHT, true, pos, g.goal);
      if (!r) return { events, legs: [...legs, `KHÔNG TỚI ĐƯỢC: ${g.label}`], ok: false };
      let walkRun = 0;
      const parts: string[] = [];
      for (const s of r.steps) {
        if (s.kind === 'walk') walkRun += s.tiles;
        else {
          if (walkRun > 0) {
            events.push({ kind: 'walk', tiles: walkRun });
            parts.push(`${f(walkRun)} ô`);
          }
          walkRun = 0;
          events.push({ kind: 'act', ms: CRAWL_RULES.durationMs, label: `chui ${p2s(s.via)}` });
          parts.push(`chui ${p2s(s.via)}`);
        }
      }
      if (walkRun > 0) {
        events.push({ kind: 'walk', tiles: walkRun });
        parts.push(`${f(walkRun)} ô`);
      }
      if (g.after) {
        events.push(g.after);
        parts.push(`${g.after.label} ${f(g.after.ms / 1000, 1)} s`);
      }
      legs.push(`${g.label} → ${p2s(r.at)}: ${parts.join(' + ')}`);
      pos = r.at;
    }
    return { events, legs, ok: true };
  };

  const evaluate = (events: Ev[]) => {
    const st: Stamina = { staminaMs: RUN_RULES.maxStaminaMs, cooldownMs: 0 };
    let tick = 0;
    let walkTiles = 0;
    let actMs = 0;
    // gộp các đoạn đi liền nhau (engine không ngắt bước giữa hai ô)
    const merged: Ev[] = [];
    for (const e of events) {
      const last = merged[merged.length - 1];
      if (e.kind === 'walk' && last && last.kind === 'walk') last.tiles += e.tiles;
      else merged.push({ ...e });
    }
    for (const e of merged) {
      if (e.kind === 'walk') {
        walkTiles += e.tiles;
        tick += travelMs(e.tiles * T, st);
      } else {
        actMs += e.ms;
        restMs(e.ms, st);
        tick += e.ms;
      }
    }
    return {
      walkTiles,
      actMs,
      tickModelMs: tick,
      simpleD5Ms: (walkTiles / SUST_TILES) * 1000 + actMs,
      walkOnlyMs: (walkTiles / (TI.walkSpeed / T)) * 1000 + actMs,
      sneakOnlyMs: (walkTiles / (TI.sneakSpeed / T)) * 1000 + actMs,
    };
  };

  const runFrom = (start: Pt, label: string, isCriterion: boolean): void => {
    const tries = [
      { name: 'gầm giường trước', p: plan(start, [ledger, meds]) },
      { name: 'tủ thuốc trước', p: plan(start, [meds, ledger]) },
    ].filter((t) => t.p.ok);
    if (tries.length === 0) {
      bad(`${label}: không đi được khứ hồi`);
      return;
    }
    const scored = tries.map((t) => ({ ...t, e: evaluate(t.p.events) })).sort((a, b) => a.e.tickModelMs - b.e.tickModelMs);
    const best = scored[0];
    const budget = FULL_NIGHT_PATH_A.roundTripBudgetMs;
    const line =
      `${label} (${best.name}): ${f(best.e.walkTiles)} ô + thao tác ${f(best.e.actMs / 1000, 1)} s = ` +
      `${f(best.e.tickModelMs / 1000, 1)} s (thể lực engine) · ${f(best.e.simpleD5Ms / 1000, 1)} s (D5 trung bình ${f(SUST_TILES)} ô/s, không hồi khi thao tác) — ngân sách ${f(budget / 1000, 0)} s`;
    if (isCriterion) expect(best.e.tickModelMs <= budget && best.e.simpleD5Ms <= budget, line);
    else info(line);
    for (const l of best.p.legs) info(`  ${l}`);
    info(
      `  tham khảo: chỉ đi thường ${f(best.e.walkOnlyMs / 1000, 1)} s · rón rén cả đường ${f(best.e.sneakOnlyMs / 1000, 1)} s · ` +
        `cửa sổ giữa 2 lần rọi buồng nam 7 → 52 s = 45 s (D15) → dư ${f(45 - best.e.tickModelMs / 1000, 1)} s khi chạy`
    );
  };
  runFrom(FULL_NIGHT_PATH_A.startInside, `Từ ô trong buồng ngay dưới ô thoáng ${p2s(FULL_NIGHT_PATH_A.startInside)}`, true);
  runFrom(FULL_NIGHT_PATH_A.bedStart, `Từ chỗ nằm của Tí ${p2s(FULL_NIGHT_PATH_A.bedStart)}`, false);
}

console.log(`\n${failures === 0 ? 'T-036a: ĐẠT mọi kiểm tự động' : `T-036a: ${failures} mục HỎNG`}`);
if (failures > 0) process.exit(1);
