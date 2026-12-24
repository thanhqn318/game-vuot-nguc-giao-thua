/**
 * T-033 — Kiểm bản đồ `full` (level-designer): đường thoát Đêm 30 cho cả 4 nhân vật (L1), tường biển (L2),
 * lộ trình lính (L4), và luật GDD §6.3 "đường ngắn nhất từ vị trí đầu Đêm 30 tới thúng > 60 s".
 *
 * Chạy trong games/vuot-nguc-giao-thua (Node ≥ 20):
 *   node scripts/ssr-test.mjs docs/qa/evidence/T-033/pathcheck.ts
 *
 * Thoát ≠ 0 nếu bản đồ hỏng (L1/L2/L4). Luật > 60 s chỉ IN RA kết quả (đã biết KHÔNG đạt trên lưới 80×39 —
 * xem docs/levels/k1-k4.md §8). Chỉ đọc dữ liệu, không chạy mô phỏng, không đổi code game.
 *
 * Mô hình đường đi: Dijkstra trên tâm ô, 8 hướng (chéo √2, cấm cắt góc khi một trong hai ô kề cạnh là ô đặc),
 * ô 'V' chỉ Tí chui được (1 hoặc 2 ô, mất CRAWL_RULES.durationMs). Đích "trong R px" = tâm ô cách tâm mốc ≤ R.
 * Khoảng cách lưới (octile) dài hơn đường thật ~0–8 %, nên thời gian in ra là CẬN TRÊN nhẹ của đường ngắn nhất thật.
 */
import { FULL_DOCK_SPOTS, FULL_REINFORCEMENTS, FULL_SEARCHLIGHTS, FULL_TIMED_GUARDS, LEVEL_FULL } from '../../../../src/data/levelsFull';
import { OUT_OF_BOUNDS_TILE, TILE_DEFS } from '../../../../src/data/tiles';
import { CHARACTERS, CRAWL_RULES, FOOT_HITBOX, RUN_RULES } from '../../../../src/data/characters';
import { NIGHT30_FULL } from '../../../../src/data/night30';
import { INTERACT_RULES } from '../../../../src/data/items';

type Pt = { x: number; y: number };
type Ov = Record<string, string>;
type Who = 'ti_sao' | 'hai_lo' | 'thay_khai' | 'ut_ren';

const T = 16;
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

function charAt(ov: Ov, x: number, y: number): string {
  if (x < 0 || y < 0 || x >= W || y >= H) return OUT_OF_BOUNDS_TILE;
  return ov[`${x},${y}`] ?? grid[y][x];
}
function def(ov: Ov, x: number, y: number) {
  return TILE_DEFS[charAt(ov, x, y)] ?? TILE_DEFS[OUT_OF_BOUNDS_TILE];
}
const walkable = (ov: Ov, x: number, y: number): boolean => !def(ov, x, y).solid;
const center = (p: Pt): Pt => ({ x: p.x * T + T / 2, y: p.y * T + T / 2 });

/** Hitbox chân 10×6 tại tâm (cx, cy) có chạm ô đặc không (giống rectHitsSolid, bỏ qua thùng). */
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

/** Lính đi thẳng từ tâm ô a tới tâm ô b (moveEnemyToward): lấy mẫu mỗi 1 px. */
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

/* ---------------- Trạng thái ô ---------------- */

// Ngày 27–29 + đêm 28–29: lịch luôn mở ô thoáng buồng nam (FULL_TILE_SCHEDULE).
const DAY: Ov = { '9,13': 'V' };
// = sim/night30Full.ts enterNight30Full (thay TOÀN BỘ tileOverrides).
const N30: Ov = { '9,21': 'i', '9,24': 'i', '45,13': 'i', '30,8': 'i', '15,17': '=' };
const NIGHT_ROUTES = new Set([
  'R_dem30_k1_san',
  'R_dem30_k2_ngoai',
  'R_dem30_k4_tuongbien',
  'R_dem30_k4_bailach',
  'R_dem30_caihua',
  'POST_DEM30_bay_than',
  'POST_DEM30_hl',
]);

/* ---------------- L4: lộ trình lính ---------------- */

console.log('\n[L4] Lộ trình lính: mọi điểm đi được, mọi đoạn (kể cả đoạn khép vòng) không chạm ô đặc với hitbox 10×6');
for (const [id, pts] of Object.entries(LEVEL_FULL.patrolRoutes)) {
  const ov = NIGHT_ROUTES.has(id) ? N30 : DAY;
  let okRoute = true;
  pts.forEach((p, i) => {
    if (!walkable(ov, p.x, p.y)) {
      bad(`${id}[${i}] (${p.x},${p.y}) là ô đặc '${charAt(ov, p.x, p.y)}'`);
      okRoute = false;
    }
  });
  if (pts.length > 1) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const hit = segmentHit(ov, a, b);
      if (hit) {
        bad(`${id} đoạn ${i}->${(i + 1) % pts.length} (${a.x},${a.y})->(${b.x},${b.y}) chạm ${hit}`);
        okRoute = false;
      }
    }
  }
  if (okRoute) good(`${id}: ${pts.length} điểm, vòng ${routeLen(pts).toFixed(1)} ô`);
}

console.log('\n[L4] Đoạn từ chỗ sinh tới điểm 0 của lộ trình');
const spawnChecks: Array<{ who: string; at: Pt; route: string; ov: Ov }> = [
  // Đêm 30 — chỗ sinh đọc cứng ở sim/night30Full.ts
  { who: 'g_dem30_hl', at: { x: 9, y: 23 }, route: 'POST_DEM30_hl', ov: N30 },
  { who: 'g_dem30_san', at: { x: 21, y: 17 }, route: 'R_dem30_k1_san', ov: N30 },
  { who: 'g_dem30_k2', at: { x: 42, y: 17 }, route: 'R_dem30_k2_ngoai', ov: N30 },
  { who: 'g_dem30_tuong', at: { x: 18, y: 10 }, route: 'R_dem30_k4_tuongbien', ov: N30 },
  { who: 'g_dem30_bailach', at: { x: 10, y: 3 }, route: 'R_dem30_k4_bailach', ov: N30 },
  { who: 'bay_than_k4', at: { x: 31, y: 8 }, route: 'POST_DEM30_bay_than', ov: N30 },
  { who: 'g_dem30_t1', at: { x: 35, y: 28 }, route: 'R_dem30_k1_san', ov: N30 },
  { who: 'g_dem30_t2_bai', at: { x: 25, y: 4 }, route: 'R_dem30_k4_bailach', ov: N30 },
  { who: 'cai_hua_dem30', at: { x: 22, y: 16 }, route: 'R_dem30_caihua', ov: N30 },
  { who: 'g_dem30_chidiem_bai', at: { x: 35, y: 5 }, route: 'R_dem30_k4_bailach', ov: N30 },
  { who: 'cai_hua phục kích 0:00', at: { x: 45, y: 6 }, route: '', ov: N30 },
  // Ngày 27–29
  ...LEVEL_FULL.enemySpawns.map((s) => ({ who: s.uid, at: s.at, route: s.patrolId, ov: DAY })),
  ...FULL_TIMED_GUARDS.map((g) => ({ who: `${g.spawn.uid} (theo giờ)`, at: g.spawn.at, route: g.spawn.patrolId, ov: DAY })),
  ...FULL_REINFORCEMENTS.map((r) => ({ who: `tăng cường ${r.tier} ${r.phases.join('/')}`, at: r.entry, route: r.routeId, ov: DAY })),
];
for (const c of spawnChecks) {
  if (!walkable(c.ov, c.at.x, c.at.y)) {
    bad(`${c.who}: chỗ sinh (${c.at.x},${c.at.y}) là ô đặc '${charAt(c.ov, c.at.x, c.at.y)}'`);
    continue;
  }
  if (!c.route) {
    good(`${c.who}: (${c.at.x},${c.at.y}) đi được`);
    continue;
  }
  const route = LEVEL_FULL.patrolRoutes[c.route];
  if (!route || route.length === 0) {
    bad(`${c.who}: không có lộ trình ${c.route}`);
    continue;
  }
  const hit = segmentHit(c.ov, c.at, route[0]);
  if (hit) bad(`${c.who}: (${c.at.x},${c.at.y}) -> ${c.route}[0] (${route[0].x},${route[0].y}) chạm ${hit}`);
  else good(`${c.who}: (${c.at.x},${c.at.y}) -> ${c.route}[0] thông`);
}

/* ---------------- Dijkstra ---------------- */

function dijkstra(
  ov: Ov,
  canCrawl: boolean,
  tilesPerSec: number,
  from: Pt,
  goal: (x: number, y: number) => boolean
): { sec: number; tiles: number; at: Pt } | null {
  const N = W * H;
  const best = new Float64Array(N).fill(Infinity);
  const tiles = new Float64Array(N).fill(Infinity);
  const heap: Array<[number, number]> = [];
  const push = (s: number, i: number): void => {
    heap.push([s, i]);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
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
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  const relax = (x: number, y: number, s: number, d: number): void => {
    const j = y * W + x;
    if (s < best[j] - 1e-9) {
      best[j] = s;
      tiles[j] = d;
      push(s, j);
    }
  };
  const s0 = from.y * W + from.x;
  best[s0] = 0;
  tiles[s0] = 0;
  push(0, s0);
  while (heap.length > 0) {
    const [s, i] = pop();
    if (s > best[i] + 1e-9) continue;
    const x = i % W;
    const y = Math.floor(i / W);
    if (goal(x, y)) return { sec: s, tiles: tiles[i], at: { x, y } };
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (!walkable(ov, nx, ny)) continue;
        if (dx !== 0 && dy !== 0 && (!walkable(ov, x + dx, y) || !walkable(ov, x, y + dy))) continue;
        const step = dx !== 0 && dy !== 0 ? Math.SQRT2 : 1;
        relax(nx, ny, s + step / tilesPerSec, tiles[i] + step);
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
        if (walkable(ov, ex, ey)) relax(ex, ey, s + CRAWL_RULES.durationMs / 1000, tiles[i] + k + 1);
      }
    }
  }
  return null;
}

const near = (p: Pt, rPx: number) => (x: number, y: number): boolean =>
  Math.hypot((x - p.x) * T, (y - p.y) * T) <= rPx + 1e-6;

/* ---------------- Kế hoạch đường thoát ---------------- */

type Step = { label: string; goal?: (x: number, y: number) => boolean; actionSec?: number; actionLabel?: string; set?: Ov; teleport?: Pt };

function runPlan(who: Who, start: Pt, steps: Step[], base: Ov, tilesPerSec: number) {
  let ov: Ov = { ...base };
  let pos = start;
  let sec = 0;
  let tiles = 0;
  let actions = 0;
  const legs: string[] = [];
  for (const st of steps) {
    if (st.goal) {
      const r = dijkstra(ov, who === 'ti_sao', tilesPerSec, pos, st.goal);
      if (!r) return { ok: false, sec, tiles, actions, legs: [...legs, `KHÔNG TỚI ĐƯỢC: ${st.label}`] };
      sec += r.sec;
      tiles += r.tiles;
      pos = r.at;
      legs.push(`${st.label}: ${r.tiles.toFixed(2)} ô -> (${pos.x},${pos.y})`);
    }
    if (st.actionSec) {
      sec += st.actionSec;
      actions += st.actionSec;
      legs.push(`  + ${st.actionSec} s ${st.actionLabel ?? ''}`);
    }
    if (st.set) ov = { ...ov, ...st.set };
    if (st.teleport) pos = st.teleport;
  }
  return { ok: true, sec, tiles, actions, legs };
}

const runTiles = (who: Who): number => CHARACTERS[who].runSpeed / T;
/** Chạy liền tối đa RUN_RULES.maxStaminaMs rồi đi thường RUN_RULES.cooldownMs → tốc trung bình thực tế. */
const sustainedTiles = (who: Who): number =>
  (CHARACTERS[who].runSpeed * RUN_RULES.maxStaminaMs + CHARACTERS[who].walkSpeed * RUN_RULES.cooldownMs) /
  (RUN_RULES.maxStaminaMs + RUN_RULES.cooldownMs) /
  T;

const coracle = FULL_DOCK_SPOTS.find((s) => s.isCoracle)!.at;
const R28 = 28; // night30Full.ts: cửa sổ, cửa buồng nữ, thang xưởng, điểm móc, thúng
const R32 = 32; // night30Full.ts: cổng phụ
const sec = (ms: number): number => ms / 1000;

const stepLift = (withLift: boolean): Step => ({
  label: 'tới cửa sổ (trong buồng)',
  goal: near({ x: 15, y: 17 }, R28),
  actionSec: withLift ? 2 * sec(NIGHT30_FULL.liftBarDurationMs) : 0,
  actionLabel: 'Hai Lò nhấc 2 thanh song (dũa không tính)',
  set: { '15,17': '.' },
});
const stepNuDoor: Step = {
  label: 'tới cửa buồng nữ',
  goal: near({ x: 9, y: 24 }, R28),
  actionSec: sec(NIGHT30_FULL.unlockNuDurationMs),
  actionLabel: 'Út mở khóa buồng nữ',
  set: { '9,24': 'I' },
};
const stepsRoof: Step[] = [
  { label: 'tới chân thang xưởng', goal: near({ x: 45, y: 14 }, R28), actionSec: sec(NIGHT30_FULL.unlockWorkshopDurationMs), actionLabel: 'chìa xưởng', set: { '45,13': 'I' } },
  {
    label: 'lên mái xưởng tới mép tường biển',
    goal: near({ x: 45, y: 8 }, R28),
    actionSec: sec(NIGHT30_FULL.attachGrappleDurationMs + NIGHT30_FULL.descendWallDurationMs),
    actionLabel: 'móc dây + tụt dây (đáp 45,6)',
    teleport: { x: 45, y: 6 },
  },
  { label: 'qua bãi lạch tới thúng', goal: near(coracle, R28), actionSec: sec(NIGHT30_FULL.boardCoracleDurationMs), actionLabel: 'lên thúng' },
];
const stepBarGate: Step = {
  label: 'tới cổng song (phía sân trong)',
  goal: (x, y) => y >= 14 && near({ x: 30, y: 13 }, INTERACT_RULES.interactRadiusPx)(x, y),
  actionSec: sec(INTERACT_RULES.unlockIronMs),
  actionLabel: 'Út mở khóa cổng song',
  set: { '30,13': 'I' },
};
const stepsSide: Step[] = [
  { label: 'tới cổng phụ', goal: near({ x: 30, y: 8 }, R32), actionSec: sec(NIGHT30_FULL.showPassDurationMs), actionLabel: 'trình giấy thông hành', set: { '30,8': 'I' } },
  { label: 'qua bãi lạch tới thúng', goal: near(coracle, R28), actionSec: sec(NIGHT30_FULL.boardCoracleDurationMs), actionLabel: 'lên thúng' },
];

const START: Record<Who, Pt> = {
  ti_sao: { x: 10, y: 17 },
  hai_lo: { x: 12, y: 17 },
  thay_khai: { x: 10, y: 19 },
  ut_ren: { x: 9, y: 28 },
}; // = sim/night30Full.ts

type Plan = { name: string; who: Who; steps: Step[]; base: Ov; note?: string };
const plans: Plan[] = [];
for (const who of ['hai_lo', 'thay_khai', 'ti_sao'] as Who[]) {
  for (const withLift of [true, false]) {
    const tag = withLift ? 'tính nhấc song' : 'không tính nhấc song';
    plans.push({
      name: `${CHARACTERS[who].name} · mái (${tag})`,
      who,
      steps: [stepLift(withLift), ...stepsRoof],
      base: N30,
      note: who === 'ti_sao' ? 'Tí không mang được dây móc (đồ nặng) — cần người khác móc trước' : undefined,
    });
    plans.push({
      name: `${CHARACTERS[who].name} · cổng phụ (${tag}; cổng song đã do Út mở)`,
      who,
      steps: [stepLift(withLift), ...stepsSide],
      base: { ...N30, '30,13': 'I' },
    });
  }
}
plans.push({ name: 'Út Rèn · mái', who: 'ut_ren', steps: [stepNuDoor, ...stepsRoof], base: N30 });
plans.push({ name: 'Út Rèn · cổng phụ (tự mở cổng song)', who: 'ut_ren', steps: [stepNuDoor, stepBarGate, ...stepsSide], base: N30 });

/* ---------------- L1 / L2: liên thông ---------------- */

console.log('\n[L1/L2] Liên thông Đêm 30');
const allWho: Who[] = ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'];
const beach = (_x: number, y: number): boolean => y <= 7;
const backyard = (x: number, y: number): boolean => x >= 1 && x <= 39 && y >= 9 && y <= 12;
{
  // Tí không ra được sân sau bằng ô thoáng ở Đêm 30 (bị bít) khi song còn nguyên.
  const r = dijkstra(N30, true, 1, START.ti_sao, backyard);
  if (r) bad(`Tí ra được sân sau khi song còn nguyên (qua ô thoáng?) -> (${r.at.x},${r.at.y})`);
  else good('Đầu Đêm 30, song còn nguyên: Tí KHÔNG ra được sân sau (ô thoáng 9,13 bị bít)');
  for (const who of allWho) {
    const r2 = dijkstra(N30, who === 'ti_sao', 1, START[who], beach);
    if (r2) bad(`${CHARACTERS[who].name} tới được bãi lạch khi chưa làm gì -> (${r2.at.x},${r2.at.y})`);
    else good(`${CHARACTERS[who].name}: chưa thao tác thì không tới được bãi lạch`);
  }
  // L2: từ mái xưởng (thang đã mở) không xuống được bãi lạch nếu không có dây móc
  const r3 = dijkstra({ ...N30, '45,13': 'I', '15,17': '.', '9,24': 'I', '30,13': 'I' }, true, 1, { x: 45, y: 10 }, beach);
  if (r3) bad(`Từ mái xưởng đi bộ xuống bãi lạch được -> (${r3.at.x},${r3.at.y}) (tường biển hở)`);
  else good('L2: mọi cửa trong đã mở, cổng phụ khóa: từ mái xưởng KHÔNG đi bộ xuống bãi được — bắt buộc dây móc (45,8) -> đáp (45,6)');
  if (walkable(N30, 45, 8)) bad("(45,8) đi được — phải là tường"); else good(`(45,8) = '${charAt(N30, 45, 8)}' (tường)`);
  if (!walkable(N30, 45, 6)) bad('(45,6) chỗ đáp dây/phục kích là ô đặc');
  else good('(45,6) chỗ đáp dây = chỗ Cai Hứa phục kích, x=45 ≥ 38 & y=6 < 8 -> điều kiện KT5 của code bật ngay khi người đầu tiên tụt xuống');
  // Bảy Thận
  const booth = charAt(N30, 31, 8);
  if (walkable(N30, 31, 8) && def(N30, 31, 8).blocksSight && !walkable(N30, 31, 7) && !walkable(N30, 31, 9) && !walkable(N30, 32, 8)) {
    good(`Chòi Bảy Thận (31,8) '${booth}': đi được, chặn nhìn, kín 3 phía (chỉ thông cổng 30,8)`);
  } else bad(`Chòi Bảy Thận (31,8) '${booth}' không đúng thiết kế`);
  const sl = FULL_SEARCHLIGHTS[0];
  if (def(N30, sl.at.x, sl.at.y).blocksSight) bad(`Đèn pha đặt trên ô chặn nhìn (${sl.at.x},${sl.at.y}) -> không bao giờ thấy ai`);
  else good(`Đèn pha (${sl.at.x},${sl.at.y}) '${charAt(N30, sl.at.x, sl.at.y)}' không chặn nhìn`);
  for (const sp of FULL_DOCK_SPOTS) {
    const r4 = dijkstra(N30, false, 1, { x: 45, y: 6 }, near(sp.at, R28));
    if (r4) good(`Điểm W4 #${sp.index + 1} (${sp.at.x},${sp.at.y}) ${sp.isCoracle ? '[THÚNG] ' : ''}tới được từ chỗ đáp dây: ${r4.tiles.toFixed(1)} ô`);
    else bad(`Điểm W4 #${sp.index + 1} (${sp.at.x},${sp.at.y}) không tới được`);
  }
}

/* ---------------- Thời gian & luật > 60 s ---------------- */

console.log('\n[L1 + GDD §6.3] Đường ngắn nhất từ vị trí đầu Đêm 30 tới thúng (không tính dũa)');
let minPure = Infinity;
let minPureName = '';
for (const p of plans) {
  const pure = runPlan(p.who, START[p.who], p.steps, p.base, runTiles(p.who));
  const sus = runPlan(p.who, START[p.who], p.steps, p.base, sustainedTiles(p.who));
  if (!pure.ok) {
    bad(`${p.name}: ${pure.legs[pure.legs.length - 1]}`);
    continue;
  }
  good(
    `${p.name}: ${pure.tiles.toFixed(1)} ô + ${pure.actions} s thao tác = ${pure.sec.toFixed(1)} s (chạy liền ${CHARACTERS[p.who].runSpeed} px/s) · ${sus.sec.toFixed(1)} s (chạy theo thể lực)`
  );
  for (const l of pure.legs) info(l);
  if (p.note) info(`(ghi chú) ${p.note}`);
  if (pure.sec < minPure) {
    minPure = pure.sec;
    minPureName = p.name;
  }
}
console.log(`\n  Luật GDD §6.3 (> 60 s): nhỏ nhất ${minPure.toFixed(1)} s — ${minPureName}`);
console.log(minPure > 60 ? '  => ĐẠT' : '  => KHÔNG ĐẠT (đã biết; lưới 80×39 không đủ chỗ — xem docs/levels/k1-k4.md §8, chờ game-designer chọn hướng)');

console.log(`\n${failures === 0 ? 'Bản đồ: ĐẠT mọi kiểm L1/L2/L4' : `Bản đồ: ${failures} lỗi`}`);
if (failures > 0) process.exit(1);
