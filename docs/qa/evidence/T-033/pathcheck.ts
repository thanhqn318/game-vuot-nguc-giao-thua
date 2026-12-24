/**
 * T-033 — Kiểm bản đồ `full` (level-designer): đường thoát Đêm 30 cho cả 4 nhân vật (L1), tường biển (L2),
 * lộ trình lính (L4), và cận trên đường thoát D5 (GDD §6.3: từ ô ngoài cửa sổ buồng nam tới thúng ≤ 60 s).
 *
 * Chạy trong games/vuot-nguc-giao-thua (Node ≥ 20):
 *   node scripts/ssr-test.mjs docs/qa/evidence/T-033/pathcheck.ts
 *
 * Thoát ≠ 0 nếu bản đồ hỏng (L1/L2/L4) hoặc cận trên D5 vượt 60 s.
 * T-035 #11 (2026-12-24, tech-lead): bỏ bảng thời gian cũ "từ đầu Đêm 30 tới thúng" (luật E3 đã bỏ ở D5). Bảng thời gian
 * nay là `npm run sim:paths` (T-035 #4); phần cận trên ở đây gọi CHÍNH hàm `measureUpperBound` của nó
 * (src/sim/tools/simPaths.ts) nên ra cùng số. Ô dành sẵn có `onTile`/`when` (T-036b #22: `^`, lỗ rào) được áp vào
 * trạng thái ô ngày / đêm 30 trước khi kiểm lộ trình lính và liên thông. Đường B (D26) và lỗ rào (D27) cũng gọi chính hàm của
 * `sim:paths` (e), (f) (cảnh gặp mạ tính từ chữ FENCE_HOLE_STORY, GDD v2.1 §6.3); chưa có dữ liệu thì chỉ in, không hỏng.
 *
 * Kiểm liên thông L1/L2: Dijkstra trên tâm ô, 8 hướng (chéo √2, cấm cắt góc khi một trong hai ô kề cạnh là ô đặc),
 * ô 'V' chỉ Tí chui được (1 hoặc 2 ô). Đích "trong R px" = tâm ô cách tâm mốc ≤ R.
 */
import { FULL_DOCK_SPOTS, FULL_REINFORCEMENTS, FULL_RESERVED_TILES, FULL_SEARCHLIGHTS, FULL_TIMED_GUARDS, LEVEL_FULL } from '../../../../src/data/levelsFull';
import { OUT_OF_BOUNDS_TILE, TILE_DEFS } from '../../../../src/data/tiles';
import { CHARACTERS, CRAWL_RULES, FOOT_HITBOX } from '../../../../src/data/characters';
import { measureFence, measureRouteB, measureUpperBound } from '../../../../src/sim/tools/simPaths';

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
// T-036b #22: ô dành sẵn có trạng thái bật (`^` mọi lúc, lỗ rào 'V' đêm 30) — như hàm dựng của T-047 #20.
for (const r of FULL_RESERVED_TILES as unknown as Array<{ at: Pt; onTile?: string; when?: string }>) {
  if (typeof r.onTile !== 'string') continue;
  const k = `${r.at.x},${r.at.y}`;
  if (r.when === 'always') DAY[k] = r.onTile;
  if (r.when === 'always' || r.when === 'night30') N30[k] = r.onTile;
}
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

/* ---------------- Mốc đêm 30 ---------------- */

const coracle = FULL_DOCK_SPOTS.find((s) => s.isCoracle)!.at;
const R28 = 28; // night30Full.ts: cửa sổ, cửa buồng nữ, thang xưởng, điểm móc, thúng

const START: Record<Who, Pt> = {
  ti_sao: { x: 10, y: 17 },
  hai_lo: { x: 12, y: 17 },
  thay_khai: { x: 10, y: 19 },
  ut_ren: { x: 9, y: 28 },
}; // = sim/night30Full.ts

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

/* ---------------- Cận trên đường thoát (D5, T-035 #11) ---------------- */

// Bảng thời gian cũ của T-033 (từ đầu Đêm 30 tới thúng, luật E3 đã bỏ ở D5) thay bằng cận trên D5,
// tính bằng CHÍNH hàm của `npm run sim:paths` (a) → cùng số, cùng mô hình (lưới 2 px, luật thể lực engine).
console.log('\n[D5] Cận trên đường thoát: từ ô ngoài cửa sổ buồng nam (song đã nhấc) tới lúc lên xong thúng = npm run sim:paths (a)');
{
  const ub = measureUpperBound();
  for (const w of ub.warnings) info(`CẢNH BÁO: ${w}`);
  for (const r of ub.rows) {
    const name = `${CHARACTERS[r.actor].name} · ${r.exit === 'mai' ? 'mái' : 'cổng phụ'}`;
    if (!r.route.ok) {
      bad(`${name}: ${r.route.reason ?? 'không tới được thúng'}`);
      continue;
    }
    const s = (r.route.totalMs / 1000).toFixed(1);
    const legs = r.route.actions.map((l) => `${l.label} ${(l.ms / 1000).toFixed(1)} s`).join(' + ');
    if (r.route.totalMs > ub.limitMs) bad(`${name}: ${s} s vượt cận trên ${ub.limitMs / 1000} s`);
    else good(`${name}: ${s} s ≤ ${ub.limitMs / 1000} s (${legs})`);
  }
}

/* ---------------- Đường B, lỗ rào (D26, D27) = sim:paths (e), (f) ---------------- */

console.log('\n[D26/D27] Đường B khứ hồi và đường vòng lỗ rào = npm run sim:paths (e), (f)');
{
  const b = measureRouteB();
  if (b.status === 'missing') info(`(e) chưa có dữ liệu: ${b.missing.join('; ')}`);
  for (const c of b.checks) (c.ok ? good : bad)(`(e) ${c.id}: ${c.detail}`);
  const fz = measureFence();
  if (fz.status === 'missing') info(`(f) chưa có dữ liệu: ${fz.missing.join('; ')}`);
  else info(`(f) cảnh gặp mạ ${(fz.sceneMs / 1000).toFixed(1)} s (${fz.timingSource})`);
  for (const c of fz.checks) (c.ok ? good : bad)(`(f) ${c.id}: ${c.detail}`);
}

console.log(`\n${failures === 0 ? 'Bản đồ: ĐẠT mọi kiểm L1/L2/L4' : `Bản đồ: ${failures} lỗi`}`);
if (failures > 0) process.exit(1);
