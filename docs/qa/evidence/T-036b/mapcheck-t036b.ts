/**
 * T-036b — Kiểm bản đồ `full`: đêm 30 (#10, #12, #17, #18, #21), ô dành sẵn (#22), đường B + vùng đêm của Út (#23),
 * lỗ rào + ngõ chợ (#24). level-designer, 2026-12-24.
 *
 * Chạy trong games/vuot-nguc-giao-thua (Node ≥ 20):
 *   node scripts/ssr-test.mjs docs/qa/evidence/T-036b/mapcheck-t036b.ts
 * Thoát ≠ 0 nếu có mục HỎNG. Dòng "SỐ" chỉ in số (không chặn).
 *
 * Chỉ đọc src/data/* (không import src/sim). Luật sao lại từ code, ghi nguồn:
 *  - va chạm: hitbox chân 10×6 (characters.ts FOOT_HITBOX), ô đặc theo tiles.ts;
 *  - đi tuần: stealth.ts stepPatrol (tick 50 ms, tới điểm khi ≤ PATROL.arrivePx; Cảnh giác nhân alertSpeedMul; T1 nhân
 *    NIGHT30_M1.t1SpeedMul); thể lực: sim/tools/travelTime.ts.
 * Đường đi đo trên TÂM Ô, 8 hướng, chéo √2, cấm cắt góc — dài hơn lưới 2 px của `sim:paths` khoảng 0–8 % (nên đường vòng
 * lỗ rào ở đây ra dài hơn số chính thức một chút). Số chính thức của (e), (f) là `npm run sim:paths` (T-035 #4b).
 */
import {
  FULL_BAR_HANDOFFS,
  FULL_DOCK_SPOTS,
  FULL_FENCE_LANE,
  FULL_GUARD_POSTS,
  FULL_NIGHT30,
  FULL_NIGHT_PATH_B,
  FULL_PICKUP_WINDOWS,
  FULL_REINFORCEMENTS,
  FULL_RESERVED_TILES,
  FULL_SEARCHLIGHTS,
  FULL_TILE_SCHEDULE,
  FULL_TIMED_GUARDS,
  LEVEL_FULL,
} from '../../../../src/data/levelsFull';
import { TILE_DEFS } from '../../../../src/data/tiles';
import { CHARACTERS, CRAWL_RULES, FOOT_HITBOX, RUN_RULES } from '../../../../src/data/characters';
import { ENEMY_STATS, PATROL } from '../../../../src/data/enemies';
import { INTERACT_RULES } from '../../../../src/data/items';
import { NIGHT30_FULL, NIGHT30_M1 } from '../../../../src/data/night30';
import { FULL_BED_SPOTS, NIGHT_PHASE_RULES } from '../../../../src/data/schedule';
import { FENCE_HOLE_STORY } from '../../../../src/data/storyFull';

type Pt = { x: number; y: number };
type Ov = Record<string, string>;

const T = 16;
const TICK_MS = 50;
const grid = LEVEL_FULL.grid;
const W = grid[0].length;
const H = grid.length;
let failures = 0;
const bad = (msg: string): void => {
  failures++;
  console.log(`  HỎNG  ${msg}`);
};
const good = (msg: string): void => console.log(`  ĐẠT   ${msg}`);
const info = (msg: string): void => console.log(`  SỐ    ${msg}`);
const head = (msg: string): void => console.log(`\n${msg}`);
const expect = (ok: boolean, msg: string): void => (ok ? good(msg) : bad(msg));
const f = (n: number, d = 2): string => n.toFixed(d).replace('.', ',');
const s1 = (ms: number): string => f(ms / 1000, 1);
const p2s = (p: Pt): string => `(${p.x},${p.y})`;
const key = (p: Pt): string => `${p.x},${p.y}`;
const same = (a: Pt, b: Pt): boolean => a.x === b.x && a.y === b.y;
const ctr = (p: Pt): Pt => ({ x: p.x * T + T / 2, y: p.y * T + T / 2 });
const distPx = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);
const tileDist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------------- Ô, khu, va chạm ---------------- */

function charAt(ov: Ov, x: number, y: number): string {
  if (x < 0 || y < 0 || x >= W || y >= H) return ' ';
  return ov[`${x},${y}`] ?? grid[y][x];
}
function solid(ov: Ov, x: number, y: number): boolean {
  return (TILE_DEFS[charAt(ov, x, y)] ?? TILE_DEFS[' ']).solid;
}
function zoneAt(x: number, y: number): (typeof LEVEL_FULL.zones)[number] | undefined {
  return LEVEL_FULL.zones.find((z) => x >= z.rect.x && x < z.rect.x + z.rect.w && y >= z.rect.y && y < z.rect.y + z.rect.h);
}
/** Hitbox chân 10×6 tâm (cx, cy) px không chạm ô đặc. */
function hitboxFree(ov: Ov, cx: number, cy: number): boolean {
  const x0 = cx - FOOT_HITBOX.w / 2;
  const y0 = cy - FOOT_HITBOX.h / 2;
  const x1 = x0 + FOOT_HITBOX.w - 1e-6;
  const y1 = y0 + FOOT_HITBOX.h - 1e-6;
  for (let ty = Math.floor(y0 / T); ty <= Math.floor(y1 / T); ty++) {
    for (let tx = Math.floor(x0 / T); tx <= Math.floor(x1 / T); tx++) if (solid(ov, tx, ty)) return false;
  }
  return true;
}
/** Đoạn thẳng giữa hai tâm ô, lấy mẫu mỗi 1 px (= T-033 pathcheck). */
function segmentClear(ov: Ov, a: Pt, b: Pt): boolean {
  const pa = ctr(a);
  const pb = ctr(b);
  const n = Math.max(1, Math.ceil(distPx(pa, pb)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!hitboxFree(ov, pa.x + (pb.x - pa.x) * t, pa.y + (pb.y - pa.y) * t)) return false;
  }
  return true;
}
function routeClear(ov: Ov, pts: Pt[]): string[] {
  const out: string[] = [];
  if (pts.length === 1) {
    if (!hitboxFree(ov, ctr(pts[0]).x, ctr(pts[0]).y)) out.push(`điểm ${p2s(pts[0])}`);
    return out;
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (!segmentClear(ov, a, b)) out.push(`${p2s(a)}→${p2s(b)}`);
  }
  return out;
}
function pointSegDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L2 = dx * dx + dy * dy;
  const t = L2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function routeMinDist(p: Pt, pts: Pt[]): number {
  let m = Infinity;
  for (let i = 0; i < pts.length; i++) m = Math.min(m, pointSegDist(p, pts[i], pts[(i + 1) % pts.length]));
  return m;
}
function routeLenTiles(pts: Pt[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) s += tileDist(pts[i], pts[(i + 1) % pts.length]);
  return s;
}

/* ---------------- Trạng thái ô theo thời điểm ---------------- */

/** Ô dành sẵn đặt theo `when` (cờ coi như bật — T-037 mặc định true). */
function reservedOverlay(moment: 'day' | 'night30'): Ov {
  const ov: Ov = {};
  for (const r of FULL_RESERVED_TILES) {
    if (r.onTile === null) continue;
    if (r.when === 'always' || (r.when === 'night30' && moment === 'night30')) ov[key(r.at)] = r.onTile;
  }
  return ov;
}
/** Lịch ô ngày `day` lúc `minutes` (như interact.ts syncScheduledWorld) + ô dành sẵn `always`. */
function scheduleOverlay(day: number, minutes: number): Ov {
  const ov: Ov = {};
  for (const s of FULL_TILE_SCHEDULE) {
    if (s.days.includes(day) && minutes >= s.fromMinutes && minutes < s.toMinutes) ov[key(s.at)] = s.tile;
  }
  return { ...ov, ...reservedOverlay('day') };
}
const DAY28_10H = scheduleOverlay(28, 10 * 60);
const N28 = scheduleOverlay(28, NIGHT_PHASE_RULES.startMinutes);
const N29 = scheduleOverlay(29, NIGHT_PHASE_RULES.startMinutes);
/** Đầu đêm 30: startTiles (thay toàn bộ) + ô bít + ô dành sẵn. */
const N30: Ov = (() => {
  const ov: Ov = {};
  for (const t of FULL_NIGHT30.startTiles) ov[key(t.at)] = t.tile;
  for (const t of FULL_NIGHT30.sealedTiles) ov[key(t.at)] = t.tile;
  return { ...ov, ...reservedOverlay('night30') };
})();

/* ---------------- Tìm đường trên tâm ô (Dijkstra, đơn vị = ô) ---------------- */

interface Graph {
  ov: Ov;
  /** Ô đặc nhưng coi là đi qua được (cửa Út đã mở…). */
  pass?: Set<string>;
  /** Cạnh thêm không tốn quãng đi (Leo…): thời gian thao tác cộng riêng. */
  extra?: (p: Pt) => Pt[];
}
function walkable(g: Graph, x: number, y: number): boolean {
  return !solid(g.ov, x, y) || (g.pass !== undefined && g.pass.has(`${x},${y}`));
}
function dijkstra(g: Graph, from: Pt): Map<string, number> {
  const dist = new Map<string, number>();
  const open: Array<{ d: number; p: Pt }> = [{ d: 0, p: from }];
  dist.set(key(from), 0);
  while (open.length > 0) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].d < open[bi].d) bi = i;
    const { d, p } = open.splice(bi, 1)[0];
    if (d > (dist.get(key(p)) ?? Infinity) + 1e-9) continue;
    const nbs: Array<{ q: Pt; w: number }> = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const q = { x: p.x + dx, y: p.y + dy };
        if (!walkable(g, q.x, q.y)) continue;
        if (dx !== 0 && dy !== 0 && (!walkable(g, p.x + dx, p.y) || !walkable(g, p.x, p.y + dy))) continue;
        nbs.push({ q, w: dx !== 0 && dy !== 0 ? Math.SQRT2 : 1 });
      }
    }
    if (g.extra) for (const q of g.extra(p)) nbs.push({ q, w: 0 });
    for (const { q, w } of nbs) {
      const nd = d + w;
      if (nd < (dist.get(key(q)) ?? Infinity) - 1e-9) {
        dist.set(key(q), nd);
        open.push({ d: nd, p: q });
      }
    }
  }
  return dist;
}
function pathTiles(g: Graph, a: Pt, b: Pt): number {
  return dijkstra(g, a).get(key(b)) ?? Infinity;
}

/* ---------------- Thể lực (= sim/tools/travelTime.ts) ---------------- */

interface Stamina {
  staminaMs: number;
  cooldownMs: number;
}
function travelRunMs(px: number, st: Stamina): number {
  const cfg = CHARACTERS.ti_sao;
  let left = px;
  let ms = 0;
  while (left > 1e-9) {
    let speed: number;
    if (st.cooldownMs <= 0) {
      speed = cfg.runSpeed;
      st.staminaMs = Math.max(0, st.staminaMs - TICK_MS);
      if (st.staminaMs === 0) st.cooldownMs = RUN_RULES.cooldownMs;
    } else {
      speed = cfg.walkSpeed;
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
function rest(ms: number, st: Stamina): void {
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
/** Tí, tốc nhanh nhất hợp lệ: số = ô đi (giữ Chạy theo thể lực), { act } = thao tác ms (hồi thể lực). */
function tiPlanMs(plan: Array<number | { act: number }>): number {
  const st: Stamina = { staminaMs: RUN_RULES.maxStaminaMs, cooldownMs: 0 };
  let ms = 0;
  for (const p of plan) {
    if (typeof p === 'number') ms += travelRunMs(p * T, st);
    else {
      rest(p.act, st);
      ms += p.act;
    }
  }
  return ms;
}

/* ======================================================================================= */
head('[Lưới] 80 × 39, mọi ký tự có trong tiles.ts');
{
  const sizeOk = H === 39 && grid.every((r) => r.length === 80);
  const unknown = new Set<string>();
  for (const r of grid) for (const ch of r) if (!TILE_DEFS[ch]) unknown.add(ch);
  expect(sizeOk && unknown.size === 0, `${grid.length} hàng × ${W} ký tự; ký tự lạ: ${unknown.size ? [...unknown].join(' ') : 'không'}`);
}

/* ======================================================================================= */
head('[#22] Ô dành sẵn có `flag`, `onTile`, `when`; ô `^` trong tiles.ts');
{
  const climbDef = TILE_DEFS['^'] as ((typeof TILE_DEFS)[string] & { climb?: boolean }) | undefined;
  expect(
    !!climbDef && climbDef.solid && climbDef.blocksSight && climbDef.sound === 'stone' && climbDef.climb === true,
    "tiles.ts '^': đặc, chặn nhìn, tiếng 'stone', climb = true"
  );
  const roof = FULL_RESERVED_TILES.filter((r) => r.id.startsWith('mai_noi_'));
  expect(
    roof.length === 3 &&
      roof.every((r) => r.flag === 'enableNightPathB' && r.onTile === '^' && r.when === 'always' && r.tile === '#' && grid[r.at.y][r.at.x] === '#') &&
      roof.map((r) => key(r.at)).join(' ') === '16,21 17,21 18,21',
    `mai_noi_1..3 = ${roof.map((r) => `${p2s(r.at)} '${r.tile}'→'${r.onTile}' ${r.when}`).join(' · ')}`
  );
  const hole = FULL_RESERVED_TILES.find((r) => r.id === 'lo_rao_cho');
  expect(
    !!hole &&
      hole.flag === 'enableMarketFenceHole' &&
      hole.onTile === 'V' &&
      hole.when === 'night30' &&
      hole.at.y === 33 &&
      hole.at.x >= 36 &&
      hole.at.x <= 39 &&
      grid[hole.at.y][hole.at.x] === '#',
    `lo_rao_cho ${hole ? p2s(hole.at) : '—'}: lưới '${hole ? grid[hole.at.y][hole.at.x] : '?'}', onTile '${hole?.onTile}', when '${hole?.when}' (x 36..39, y 33)`
  );
  expect(grid[10][0] === '#' && !FULL_RESERVED_TILES.some((r) => r.at.x === 0 && r.at.y === 10), '(0,10) là tường thường, không còn id');
  const grip = FULL_RESERVED_TILES.find((r) => r.id === 'bam_leo_mai_noi');
  expect(!!grip && grip.onTile === null && grid[grip.at.y][grip.at.x] === '.', 'bam_leo_mai_noi (18,22): ô sàn, onTile = null (chỉ đánh dấu)');
  expect(
    FULL_RESERVED_TILES.every((r) => typeof r.flag === 'string' && (r.when === 'always' || r.when === 'night30') && (r.onTile === null || typeof r.onTile === 'string')),
    `${FULL_RESERVED_TILES.length} dòng đều có flag, onTile, when`
  );
}

/* ======================================================================================= */
head('[#23] Đường B (FULL_NIGHT_PATH_B), vùng đêm của Út, cửa gỗ đêm 28–29, dây phơi');
{
  const B = FULL_NIGHT_PATH_B;
  expect(B.unlockable.length === 1 && same(B.unlockable[0], { x: 9, y: 24 }) && charAt(N28, 9, 24) === 'i', `unlockable = [(9,24)], lúc 21:00 ngày 28 là '${charAt(N28, 9, 24)}'`);
  expect(B.sweptDoors.some((d) => d.dorm === 'buong_nu' && same(d.at, { x: 9, y: 24 })), 'sweptDoors có { buong_nu, (9,24) } (D26-b)');
  // Ô đứng leo: hitbox tự do, kề '^', ô bên kia (cách 2 ô) đi được.
  const standBad: string[] = [];
  const checkStands = (label: string, list: Pt[], dy: number): void => {
    for (const p of list) {
      const c = ctr(p);
      if (!hitboxFree(N28, c.x, c.y) || charAt(N28, p.x, p.y + dy) !== '^' || solid(N28, p.x, p.y + 2 * dy)) standBad.push(`${label} ${p2s(p)}`);
    }
  };
  checkStands('hành lang', B.climbStandCorridor, -1);
  checkStands('mái', B.climbStandRoof, 1);
  expect(
    standBad.length === 0,
    `ô đứng leo hành lang ${B.climbStandCorridor.map(p2s).join('')} ↔ mái ${B.climbStandRoof.map(p2s).join('')}: hitbox tự do, kề '^', bên kia đi được${standBad.length ? ` — lỗi: ${standBad.join(', ')}` : ''}`
  );
  expect(B.climbTiles.every((p) => charAt(N28, p.x, p.y) === '^'), `ô leo ${B.climbTiles.map(p2s).join('')} là '^' lúc đêm 28 (ô dành sẵn when 'always')`);
  // Vòng cửa sổ: đủ và đúng.
  const win = B.windowBars;
  const ringR = NIGHT30_FULL.h5RingTiles * T;
  const ringKeys = new Set(B.windowRing.map(key));
  const ringBad = B.windowRing.filter((p) => p.x <= win.x || solid(N28, p.x, p.y) || distPx(ctr(p), ctr(win)) > ringR + 1e-6);
  const missing: Pt[] = [];
  for (let y = win.y - 3; y <= win.y + 3; y++) {
    for (let x = win.x + 1; x <= win.x + 3; x++) {
      if (!solid(N28, x, y) && distPx(ctr({ x, y }), ctr(win)) <= ringR + 1e-6 && !ringKeys.has(`${x},${y}`)) missing.push({ x, y });
    }
  }
  expect(
    ringBad.length === 0 && missing.length === 0,
    `windowRing ${B.windowRing.length} ô phía ngoài song, tâm ≤ ${ringR} px tới ${p2s(win)}${ringBad.length ? `; sai: ${ringBad.map(p2s).join('')}` : ''}${missing.length ? `; thiếu: ${missing.map(p2s).join('')}` : ''}`
  );
  const hand = FULL_BAR_HANDOFFS.find((h) => h.id === 'hand_cua_so_nam');
  expect(!!hand && same(hand.sideB, B.handoffStand) && ringKeys.has(key(B.handoffStand)), `handoffStand ${p2s(B.handoffStand)} = phía ngoài hand_cua_so_nam, nằm trong vòng`);
  expect(same(B.bedStart, FULL_BED_SPOTS.ut_ren), `bedStart ${p2s(B.bedStart)} = FULL_BED_SPOTS.ut_ren`);

  // Không lộ trình nào chạm ô '^': so số đoạn hỏng khi '^' là ô đặc với khi '^' là ô sàn.
  const openClimb: Ov = { ...DAY28_10H };
  for (const p of B.climbTiles) openClimb[key(p)] = '.';
  const touch: string[] = [];
  for (const [id, pts] of Object.entries(LEVEL_FULL.patrolRoutes)) {
    if (routeClear(openClimb, pts).length < routeClear(DAY28_10H, pts).length) touch.push(id);
  }
  expect(touch.length === 0, `không lộ trình nào chạm ô '^'${touch.length ? `: ${touch.join(', ')}` : ''}`);
  expect(routeClear(N28, LEVEL_FULL.patrolRoutes.R_T1_hlbuong).length === 0, 'R_T1_hlbuong (T1 hành lang buồng ban đêm) không chạm ô đặc lúc đêm 28');

  // Hai dòng cửa gỗ đêm 28–29.
  for (const p of [
    { x: 40, y: 18 },
    { x: 40, y: 28 },
  ]) {
    const row = FULL_TILE_SCHEDULE.find((s) => same(s.at, p) && s.tile === 'd');
    expect(
      !!row && row.fromMinutes === 21 * 60 && row.days.join(',') === '28,29' && row.toMinutes >= NIGHT_PHASE_RULES.startMinutes + NIGHT_PHASE_RULES.storyMinutes,
      `FULL_TILE_SCHEDULE ${p2s(p)} → 'd' 21:00 → ${row ? row.toMinutes : '?'} phút, days [${row ? row.days.join(', ') : ''}]; đêm 28 '${charAt(N28, p.x, p.y)}', đêm 29 '${charAt(N29, p.x, p.y)}', 10:00 '${charAt(DAY28_10H, p.x, p.y)}', đầu đêm 30 '${charAt(N30, p.x, p.y)}'`
    );
    expect(!solid(N30, p.x, p.y) && !solid(DAY28_10H, p.x, p.y), `${p2s(p)} đi qua được ban ngày và đầu đêm 30 (đường mái)`);
  }

  // Lộ trình LÍNH chạy ban đêm 28–29 không chạm ô đặc lúc 21:00 (hai cửa đóng). Nghi phạm không có mặt pha `night` 28–29 (T-045).
  const nightRoutes = new Set<string>();
  for (const e of LEVEL_FULL.enemySpawns) if (e.kind !== 'suspect') nightRoutes.add(e.patrolId);
  for (const r of FULL_REINFORCEMENTS) if (r.phases.includes('night')) nightRoutes.add(r.routeId);
  for (const tg of FULL_TIMED_GUARDS) if (tg.days.some((d) => d === 28 || d === 29) && tg.toMinutes > NIGHT_PHASE_RULES.startMinutes) nightRoutes.add(tg.spawn.patrolId);
  const nightBad: string[] = [];
  for (const id of nightRoutes) {
    const pts = LEVEL_FULL.patrolRoutes[id];
    if (!pts) {
      nightBad.push(`${id} (không có)`);
      continue;
    }
    const segs = routeClear(N28, pts);
    if (segs.length) nightBad.push(`${id}: ${segs.join(' ')}`);
  }
  expect(nightBad.length === 0, `${nightRoutes.size} lộ trình lính chạy đêm 28–29 không chạm ô đặc lúc 21:00 (gồm (40,18), (40,28) đóng)${nightBad.length ? ` — ${nightBad.join('; ')}` : ''}`);
  const suspectBad = LEVEL_FULL.enemySpawns
    .filter((e) => e.kind === 'suspect')
    .map((e) => `${e.patrolId}: ${routeClear(N28, LEVEL_FULL.patrolRoutes[e.patrolId]).join(' ') || 'không chạm'}`);
  info(`lộ trình nghi phạm lúc đêm 28 (cần T-045 cho nghi phạm rời bản đồ pha night 28–29): ${suspectBad.join(' · ')}`);

  // Bất biến vùng đêm: loang từ giường Út, (9,24) qua được, '^' qua bằng Leo (sang ô cách 2 ô).
  const climbExtra = (p: Pt): Pt[] => {
    const out: Pt[] = [];
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ]) {
      if (charAt(N28, p.x + dx, p.y + dy) === '^' && !solid(N28, p.x + 2 * dx, p.y + 2 * dy)) out.push({ x: p.x + 2 * dx, y: p.y + 2 * dy });
    }
    return out;
  };
  const gB: Graph = { ov: N28, pass: new Set(B.unlockable.map(key)), extra: climbExtra };
  const reach = dijkstra(gB, B.bedStart);
  const leaks: string[] = [];
  const zonesSeen = new Set<string>();
  for (const k of reach.keys()) {
    const [x, y] = k.split(',').map(Number);
    const z = zoneAt(x, y);
    if (z) zonesSeen.add(z.id);
    if (!z || !B.reachableZones.includes(z.id)) leaks.push(`(${k})${z ? ` ${z.id}` : ' ngoài khu'}`);
  }
  expect(
    leaks.length === 0 && B.reachableZones.every((z) => zonesSeen.has(z)),
    `vùng đêm của Út: ${reach.size} ô, khu {${[...zonesSeen].join(', ')}} = {${B.reachableZones.join(', ')}}${leaks.length ? ` — tràn: ${leaks.slice(0, 12).join(' ')}${leaks.length > 12 ? '…' : ''}` : ''}`
  );

  // Khứ hồi đi thường (Út 64 px/s): giường → mở khóa 8 s → leo 1,5 s → vòng cửa sổ → leo 1,5 s → giường.
  const walkMs = (tiles: number, speed: number): number => (tiles * T * 1000) / speed;
  const climbMs = 1500;
  let bestRing: Pt = B.windowRing[0];
  for (const r of B.windowRing) if ((reach.get(key(r)) ?? Infinity) < (reach.get(key(bestRing)) ?? Infinity)) bestRing = r;
  const toRing = reach.get(key(bestRing)) ?? Infinity;
  const roundTrip = 2 * walkMs(toRing, CHARACTERS.ut_ren.walkSpeed) + INTERACT_RULES.unlockIronMs + 2 * climbMs;
  const frameMs = (56 - 11) * 1000;
  expect(
    roundTrip <= B.roundTripBudgetMs,
    `khứ hồi đi thường (tâm ô): 2 × ${f(toRing)} ô ở ${CHARACTERS.ut_ren.walkSpeed} px/s + mở khóa ${INTERACT_RULES.unlockIronMs / 1000} s + leo 2 × 1,5 s = ${s1(roundTrip)} s ≤ ${B.roundTripBudgetMs / 1000} s; khung giây 11 → 56 còn ${s1(frameMs - roundTrip)} s ở cửa sổ (tới ${p2s(bestRing)})`
  );
  const toHand = reach.get(key(B.handoffStand)) ?? Infinity;
  info(
    `tới ô trao đồ ${p2s(B.handoffStand)}: khứ hồi đi thường ${s1(2 * walkMs(toHand, CHARACTERS.ut_ren.walkSpeed) + INTERACT_RULES.unlockIronMs + 2 * climbMs)} s; ` +
      `rón rén cả đường (${CHARACTERS.ut_ren.sneakSpeed} px/s) tới vòng: ${s1(2 * walkMs(toRing, CHARACTERS.ut_ren.sneakSpeed) + INTERACT_RULES.unlockIronMs + 2 * climbMs)} s`
  );

  // Dây phơi theo khung giờ.
  const dp = FULL_PICKUP_WINDOWS.day_phoi;
  const nightEnd = NIGHT_PHASE_RULES.startMinutes + NIGHT_PHASE_RULES.storyMinutes;
  const nightMatch = !!dp && dp.windows.some((w) => w.fromMinutes < nightEnd && w.toMinutes > NIGHT_PHASE_RULES.startMinutes);
  expect(
    !!dp && dp.days.join(',') === '29' && dp.windows.map((w) => `${w.fromMinutes}-${w.toMinutes}`).join(' ') === '660-720 1050-1110' && !nightMatch,
    `FULL_PICKUP_WINDOWS.day_phoi: ngày [${dp ? dp.days.join(', ') : ''}], ${dp ? dp.windows.map((w) => `${w.fromMinutes}–${w.toMinutes}`).join(', ') : ''} phút; không khung nào chạm đêm (${NIGHT_PHASE_RULES.startMinutes}–${nightEnd})`
  );
}

/* ======================================================================================= */
head('[#24] Lỗ rào + ngõ chợ (FULL_FENCE_LANE)');
{
  const L = FULL_FENCE_LANE;
  const holeRow = FULL_RESERVED_TILES.find((r) => r.id === L.holeId);
  const hole = holeRow ? holeRow.at : { x: -1, y: -1 };
  expect(charAt(N30, hole.x, hole.y) === 'V' && charAt(N28, hole.x, hole.y) === '#', `ô lỗ rào ${p2s(hole)}: đêm 28 '${charAt(N28, hole.x, hole.y)}', đêm 30 '${charAt(N30, hole.x, hole.y)}'`);
  const standOk = (p: Pt): boolean => Math.abs(p.x - hole.x) + Math.abs(p.y - hole.y) === 1 && hitboxFree(N30, ctr(p).x, ctr(p).y);
  expect(
    standOk(L.standYard) && standOk(L.standLane) && zoneAt(L.standYard.x, L.standYard.y)?.id === 'san_trong',
    `ô đứng chui phía sân ${p2s(L.standYard)} (san_trong), phía ngõ ${p2s(L.standLane)}: kề lỗ rào, hitbox tự do`
  );
  const gap = hole.y * T - ctr(L.standYard).y;
  expect(gap <= CRAWL_RULES.entryReachPx, `từ tâm ${p2s(L.standYard)} tới mép ô thoáng ${gap} px ≤ ${CRAWL_RULES.entryReachPx} px (chui được)`);
  const dMeet = distPx(ctr(L.meetStand), ctr(L.meetAt));
  expect(
    !solid(N30, L.meetAt.x, L.meetAt.y) && hitboxFree(N30, ctr(L.meetStand).x, ctr(L.meetStand).y) && dMeet <= 24,
    `meetAt ${p2s(L.meetAt)} đi được; meetStand ${p2s(L.meetStand)} cách ${f(dMeet, 1)} px ≤ 24`
  );
  // Từ lối sau dãy sạp (hàng 34) không gặp được mạ xuyên sạp.
  let nearest = Infinity;
  for (let x = 36 * T; x < 57 * T; x++) {
    for (let y = 34 * T; y < 35 * T; y++) {
      if (hitboxFree(N30, x + 0.5, y + 0.5)) nearest = Math.min(nearest, distPx({ x: x + 0.5, y: y + 0.5 }, ctr(L.meetAt)));
    }
  }
  expect(nearest > 24, `điểm gần mạ nhất ở lối sau dãy sạp (hàng 34) cách ${f(nearest, 1)} px > 24 (không gặp xuyên sạp)`);
  const zLane = LEVEL_FULL.zones.filter((z) => z.id === L.zoneId);
  expect(
    zLane.length > 0 && zLane.every((z) => z.alwaysForbidden === true) && zoneAt(hole.x, hole.y)?.id === L.zoneId,
    `zone ${L.zoneId}: ${zLane.length} hình chữ nhật, alwaysForbidden, gồm cả ô lỗ rào`
  );

  // Ngõ cụt: loang từ ô đứng phía ngõ, KHÔNG chui lỗ rào.
  const lane = dijkstra({ ov: N30 }, L.standLane);
  const out: string[] = [];
  for (const k of lane.keys()) {
    const [x, y] = k.split(',').map(Number);
    if (zoneAt(x, y)?.id !== L.zoneId) out.push(`(${k})`);
  }
  expect(lane.has(key(L.meetStand)) && out.length === 0, `ngõ cụt: ${lane.size} ô tới được, đều trong ${L.zoneId}, gồm meetStand${out.length ? ` — tràn: ${out.slice(0, 10).join(' ')}` : ''}`);
  expect(grid.slice(33, 39).every((r) => r[35] === '#'), 'tường đông phòng thăm x = 35 (hàng 33–38) kín');
  const sl = FULL_SEARCHLIGHTS[0];
  let minSl = Infinity;
  for (const k of lane.keys()) {
    const [x, y] = k.split(',').map(Number);
    minSl = Math.min(minSl, distPx(ctr({ x, y }), ctr(sl.at)));
  }
  expect(minSl > ENEMY_STATS.searchlight.visionRangePx, `ngõ chợ cách đèn pha ≥ ${f(minSl, 0)} px > ${ENEMY_STATS.searchlight.visionRangePx} px (ngoài tầm mọi góc quét)`);
  const postNear: string[] = [];
  for (const e of FULL_NIGHT30.enemies) {
    const post = FULL_GUARD_POSTS[e.uid];
    if (post && Math.max(Math.abs(post.guardPoint.x - L.standYard.x), Math.abs(post.guardPoint.y - L.standYard.y)) <= 2) postNear.push(e.uid);
  }
  expect(postNear.length === 0, `ô đứng chui phía sân > 2 ô từ guardPoint mọi gác đứng đêm 30${postNear.length ? `: ${postNear.join(', ')}` : ''}`);
  // Ô bóng tối cho người Theo Tí.
  const sh = L.followerShadow;
  const shIn = (LEVEL_FULL.shadowSpots ?? []).some((p) => same(p, sh));
  const dYard = routeMinDist(sh, LEVEL_FULL.patrolRoutes.R_dem30_k1_san);
  const dCai = routeMinDist(sh, LEVEL_FULL.patrolRoutes.R_dem30_caihua);
  const dT1 = routeMinDist(sh, LEVEL_FULL.patrolRoutes.R_T1_dem30);
  expect(
    shIn && !solid(N30, sh.x, sh.y) && tileDist(sh, L.standYard) <= 3 && dYard >= 1 && dCai >= 1 && dT1 >= 1,
    `ô bóng tối ${p2s(sh)} trong shadowSpots, cách ô đứng chui ${f(tileDist(sh, L.standYard))} ô ≤ 3; cách lộ trình lính sân ${f(dYard)}, Cai Hứa ${f(dCai)}, R_T1_dem30 ${f(dT1)} ô (≥ 1)`
  );

  // Thời gian. Cảnh 4 khung dài nhất ở nhịp tự sang (D27 ý 4) + bản 6000 ms cũ để đối chiếu.
  const n30x = NIGHT30_FULL as unknown as Record<string, number | undefined>;
  const frameMin = n30x.fenceMeetFrameMinMs ?? 1500;
  const perChar = n30x.fenceMeetMsPerChar ?? 60;
  const holdMs = n30x.fenceMeetHoldMs ?? 2000;
  const sc = FENCE_HOLE_STORY.scene;
  const frame = (t: string): number => Math.max(frameMin, t.length * perChar);
  let longest = 0;
  for (const v of Object.keys(sc.opening) as Array<keyof typeof sc.opening>) {
    longest = Math.max(longest, frame(sc.opening[v].text) + frame(sc.reply[v].text) + frame(sc.boatHint.text) + frame(sc.farewell.text));
  }
  const gTi: Graph = { ov: N30 };
  const d0 = pathTiles(gTi, { x: 20, y: 20 }, { x: 40, y: 18 });
  const d1 = pathTiles(gTi, { x: 20, y: 20 }, L.standYard);
  const d2 = pathTiles(gTi, L.standLane, L.meetStand);
  const d4 = pathTiles(gTi, L.standYard, { x: 40, y: 18 });
  info(`chặng (ô, tâm ô): thẳng (20,20)→(40,18) ${f(d0)} · (20,20)→ô chui ${f(d1)} · ngõ ${p2s(L.standLane)}→${p2s(L.meetStand)} ${f(d2)} (×2) · ô chui→(40,18) ${f(d4)}`);
  const laneWalk = tiPlanMs([d2, { act: holdMs + longest }, d2]) - holdMs - longest;
  info(`đi bộ trong ngõ (khứ hồi, chạy theo thể lực): ≈ ${s1(laneWalk)} s`);
  const direct = tiPlanMs([d0]);
  const roofOv: Ov = { ...N30, [key(FULL_NIGHT30.ladderDoor)]: FULL_NIGHT30.ladderOpenTile };
  const gRoof: Graph = { ov: roofOv };
  const outside = FULL_BAR_HANDOFFS.find((h) => h.id === 'hand_cua_so_nam')?.sideB ?? { x: 16, y: 17 };
  const coracle = FULL_DOCK_SPOTS.find((s) => s.isCoracle)?.at ?? { x: 7, y: 3 };
  const dLand = dijkstra(gRoof, FULL_NIGHT30.grappleLanding);
  let toCoracle = Infinity;
  for (const k of dLand.keys()) {
    const [x, y] = k.split(',').map(Number);
    if (distPx(ctr({ x, y }), ctr(coracle)) <= 28) toCoracle = Math.min(toCoracle, dLand.get(k) ?? Infinity);
  }
  const a1 = pathTiles(gRoof, outside, L.standYard);
  const a4 = pathTiles(gRoof, L.standYard, FULL_NIGHT30.ladderStand);
  const a5 = pathTiles(gRoof, FULL_NIGHT30.ladderStand, { x: 45, y: 9 });
  const variants: Array<{ label: string; sceneMs: number; gate: boolean }> = [
    { label: `cảnh 4 khung dài nhất ${s1(longest)} s (D27 ý 4 — số của tiêu chí)`, sceneMs: longest, gate: true },
    { label: 'cảnh 6000 ms (bản cũ; số mặc định của sim:paths khi night30.ts chưa có số cảnh)', sceneMs: 6000, gate: false },
  ];
  for (const vr of variants) {
    const detour = tiPlanMs([d1, { act: CRAWL_RULES.durationMs }, d2, { act: holdMs + vr.sceneMs }, d2, { act: CRAWL_RULES.durationMs }, d4]);
    const extra = detour - direct;
    const msg = `${vr.label}: vòng ${s1(detour)} s − thẳng ${s1(direct)} s = ${s1(extra)} s (GDD v2.2: ≈ 27 s, không dưới 26 s; spec 25–40 s)`;
    if (vr.gate) expect(extra >= 26_000 && extra <= 40_000, msg);
    else info(msg);
    // Mái kèm đường vòng: ngoài cửa sổ → lỗ rào → mạ → về → cửa xưởng → chân thang (chìa 1 s) → đỉnh mái (45,9)
    // → xuống dây 3 s (người khác đã móc) → bãi → cạnh thúng → lên 2 s.
    const total = tiPlanMs([
      a1,
      { act: CRAWL_RULES.durationMs },
      d2,
      { act: holdMs + vr.sceneMs },
      d2,
      { act: CRAWL_RULES.durationMs },
      a4,
      { act: NIGHT30_FULL.unlockWorkshopDurationMs },
      a5,
      { act: NIGHT30_FULL.descendWallDurationMs },
      toCoracle,
      { act: NIGHT30_FULL.boardCoracleDurationMs },
    ]);
    const msg2 = `${vr.label}: Tí đi mái kèm đường vòng, ngoài cửa sổ → lên thúng ${s1(total)} s ≤ 100 s`;
    if (vr.gate) expect(total <= 100_000, msg2);
    else info(msg2);
  }

  // Cửa sổ an toàn ở ô đứng chui phía sân: mô phỏng lộ trình như stepPatrol (tick 50 ms, không lệnh, không va chạm).
  interface G {
    x: number;
    y: number;
    i: number;
    route: Pt[];
    speed: number;
  }
  const mk = (at: Pt, routeId: string, speed: number): G => ({ x: ctr(at).x, y: ctr(at).y, i: 0, route: LEVEL_FULL.patrolRoutes[routeId], speed });
  const stepG = (g: G): void => {
    const wp = ctr(g.route[g.i % g.route.length]);
    const d = distPx(g, wp);
    if (d <= PATROL.arrivePx) {
      g.i = (g.i + 1) % g.route.length;
      return;
    }
    const st = Math.min(d, (g.speed * TICK_MS) / 1000);
    g.x += ((wp.x - g.x) / d) * st;
    g.y += ((wp.y - g.y) / d) * st;
    if (distPx(g, wp) <= PATROL.arrivePx) g.i = (g.i + 1) % g.route.length;
  };
  const N = FULL_NIGHT30;
  const yardSpawn = N.enemies.find((e) => e.uid === 'g_dem30_san');
  const radius = ENEMY_STATS.guard_patrol.visionNightPx;
  const target = ctr(L.standYard);
  const measure = (cg: 0 | 1, withT1: boolean, withCai: boolean): { laps: number; minBest: number; period: number } => {
    const mul = PATROL.alertSpeedMul[cg];
    const yard = mk(yardSpawn ? yardSpawn.at : { x: 21, y: 17 }, yardSpawn ? yardSpawn.patrolId : 'R_dem30_k1_san', ENEMY_STATS.guard_patrol.patrolSpeed * mul);
    const others: G[] = [];
    if (withT1) others.push(mk(N.t1.at, N.t1.patrolId, ENEMY_STATS.guard_patrol.patrolSpeed * NIGHT30_M1.t1SpeedMul));
    let cai: G | null = null;
    const ticks = Math.round((NIGHT30_FULL.totalDurationSec * 1000) / TICK_MS);
    const tFrom = withCai ? Math.round((NIGHT30_FULL.caiHuaPatrolStartSec * 1000) / TICK_MS) : 0;
    const safe: boolean[] = [];
    const lapStarts: number[] = [];
    let prevI = yard.i;
    for (let k = 0; k < ticks; k++) {
      if (withCai && cai === null && k >= tFrom) cai = mk(N.caiHua.at, N.caiHua.patrolId, ENEMY_STATS.cai_hua.patrolSpeed * mul);
      stepG(yard);
      for (const o of others) stepG(o);
      if (cai) stepG(cai);
      if (yard.i === 0 && prevI !== 0) lapStarts.push(k);
      prevI = yard.i;
      const all = cai ? [yard, ...others, cai] : [yard, ...others];
      safe.push(all.every((g) => distPx(g, target) > radius));
    }
    // Đoạn an toàn liên tục; mỗi vòng lính sân (giữa hai lần bắt đầu vòng, từ tFrom) lấy đoạn dài nhất chạm vòng đó.
    const runs: Array<[number, number]> = [];
    let s = -1;
    for (let k = 0; k <= safe.length; k++) {
      const v = k < safe.length && safe[k];
      if (v && s < 0) s = k;
      if (!v && s >= 0) {
        runs.push([s, k]);
        s = -1;
      }
    }
    let minBest = Infinity;
    let laps = 0;
    for (let j = 0; j + 1 < lapStarts.length; j++) {
      const a = lapStarts[j];
      const b = lapStarts[j + 1];
      if (a < tFrom) continue;
      laps++;
      let best = 0;
      for (const [r0, r1] of runs) if (r1 > a && r0 < b) best = Math.max(best, r1 - r0);
      minBest = Math.min(minBest, best);
    }
    const period = lapStarts.length > 1 ? (lapStarts[lapStarts.length - 1] - lapStarts[0]) / (lapStarts.length - 1) : 0;
    return { laps, minBest: minBest * TICK_MS, period: period * TICK_MS };
  };
  const cases: Array<{ label: string; cg: 0 | 1; t1: boolean; cai: boolean; gate: boolean }> = [
    { label: '(f1) lính sân, Cảnh giác 0', cg: 0, t1: false, cai: false, gate: true },
    { label: '(f2) lính sân + Cai Hứa (ván không phục kích), từ 23:00, Cảnh giác 0', cg: 0, t1: false, cai: true, gate: true },
    { label: '(f3) lính sân + T1 (R_dem30_k1_san, sinh (35,28)), Cảnh giác 1', cg: 1, t1: true, cai: false, gate: true },
    { label: '(f4) lính sân + T1 + Cai Hứa, Cảnh giác 1 — chỉ ghi số (T-036b #24)', cg: 1, t1: true, cai: true, gate: false },
  ];
  for (const c of cases) {
    const r = measure(c.cg, c.t1, c.cai);
    const msg = `${c.label}: ${r.laps} vòng (≈ ${s1(r.period)} s/vòng), đoạn ngoài ${radius} px liên tục ngắn nhất ${s1(r.minBest)} s (cần ≥ 8 s)`;
    if (c.gate) expect(r.laps > 0 && r.minBest >= 8000, msg);
    else info(msg);
  }
}

/* ======================================================================================= */
head('[#10, #12, #17, #18, #21] Dữ liệu đêm 30 (FULL_NIGHT30)');
{
  const N = FULL_NIGHT30;
  const ia = (id: string): Pt | undefined => LEVEL_FULL.interactables.find((i) => i.id === id)?.at;
  const eq = (a: Pt | undefined, b: Pt): boolean => a !== undefined && same(a, b);
  expect(
    eq(ia('bars_nam'), N.windowBars) && eq(ia('thang_xuong'), N.ladderStand) && eq(ia('grapple_anchor'), N.grappleAnchor) && eq(ia('cong_phu_k4'), N.sideGate) && same(N.nuDoor, FULL_NIGHT_PATH_B.unlockable[0]),
    'mốc khớp interactable: cửa sổ = bars_nam, chân thang = thang_xuong, điểm móc = grapple_anchor, cổng phụ = cong_phu_k4, cửa buồng nữ = unlockable'
  );
  expect(
    (Object.keys(N.actorStart) as Array<keyof typeof N.actorStart>).every((id) => same(N.actorStart[id], FULL_BED_SPOTS[id])),
    'vị trí đầu đêm 30 = FULL_BED_SPOTS'
  );
  expect(
    N.startTiles.map((t) => `${key(t.at)}=${t.tile}`).join(' ') === '9,21=i 9,24=i 45,13=i 30,8=i 15,17==',
    `startTiles (đúng thứ tự cũ của night30Full.ts): ${N.startTiles.map((t) => `${p2s(t.at)}'${t.tile}'`).join(' ')}`
  );
  const byArea = (a: string): string[] => N.enemies.filter((e) => e.area === a).map((e) => `${e.uid}:${e.kind}`);
  expect(
    byArea('K1').length === 2 && byArea('K2').length === 1 && byArea('K4').length === 3 && FULL_SEARCHLIGHTS.length === 1,
    `bảng 6.2 cột đêm 30 — K1 ${byArea('K1').join(', ')} · K2 ${byArea('K2').join(', ')} · K4 ${byArea('K4').join(', ')} + đèn pha`
  );
  const caiPts = LEVEL_FULL.patrolRoutes[N.caiHua.patrolId];
  const caiLen = routeLenTiles(caiPts);
  const caiSec = (caiLen * T) / ENEMY_STATS.cai_hua.patrolSpeed;
  expect(
    Math.abs(caiSec - 31) <= 2 && caiPts.every((p) => p.y > N.seaWallRow),
    `Cai Hứa ${N.caiHua.patrolId}: ${f(caiLen, 0)} ô / ${ENEMY_STATS.cai_hua.patrolSpeed} px/s = ${f(caiSec, 1)} s (31 ± 2), không tới tường biển`
  );
  expect(same(N.caiHuaAmbushAt, N.grappleLanding) && !solid(N30, N.caiHuaAmbushAt.x, N.caiHuaAmbushAt.y), `điểm phục kích ${p2s(N.caiHuaAmbushAt)} = ô đáp dây, đi được`);
  const spawns = [...N.enemies, N.t1, N.caiHua, N.alarmBeachGuard, N.informerBeachGuard, N.guardChange];
  const routeBad: string[] = [];
  for (const sp of spawns) {
    const pts = LEVEL_FULL.patrolRoutes[sp.patrolId];
    if (!pts) {
      routeBad.push(`${sp.uid}: không có ${sp.patrolId}`);
      continue;
    }
    const segs = routeClear(N30, pts);
    if (pts.length > 1 && !segmentClear(N30, sp.at, pts[0])) segs.push(`sinh ${p2s(sp.at)}→${p2s(pts[0])}`);
    if (segs.length) routeBad.push(`${sp.uid}: ${segs.join(' ')}`);
  }
  expect(routeBad.length === 0, `${spawns.length} lính đêm 30: lộ trình + đoạn sinh → điểm 0 không chạm ô đặc${routeBad.length ? ` — ${routeBad.join('; ')}` : ''}`);
  const gc = N.guardChange;
  const coracle = FULL_DOCK_SPOTS.find((s) => s.isCoracle)?.at ?? { x: 7, y: 3 };
  const dl = tileDist(gc.at, N.grappleLanding);
  const dg = tileDist(gc.at, { x: N.sideGate.x, y: N.sideGate.y - 1 });
  const dc = tileDist(gc.at, coracle);
  expect(
    gc.uid === 'g_dem30_doigac' && gc.kind === 'guard_patrol' && gc.patrolId === 'R_dem30_k4_bailach' && dl >= 8 && dg >= 8 && dc >= 8,
    `đổi gác ${gc.uid} sinh ${p2s(gc.at)}: cách chỗ đáp dây ${f(dl)}, cổng phụ phía bãi ${f(dg)}, thúng ${f(dc)} ô (≥ 8)`
  );
  expect(
    N.exitThresholds.mai.length > 0 &&
      N.exitThresholds.mai.every((p) => !solid(N30, p.x, p.y) && zoneAt(p.x, p.y)?.id === 'mai_xuong') &&
      N.exitThresholds.cong_phu.some((p) => same(p, N.sideGate)),
    `ngưỡng ra: mái ${N.exitThresholds.mai.map(p2s).join('')} (đi được, khu mai_xuong) · cổng phụ ${N.exitThresholds.cong_phu.map(p2s).join('')}`
  );
  const nu = N.noUnlockTiles.map(key);
  expect(
    nu.includes('9,21') && nu.includes('30,8') && !nu.includes('30,13') && N.noUnlockTiles.every((p) => charAt(N30, p.x, p.y) === 'i' || charAt(N30, p.x, p.y) === grid[p.y][p.x]),
    `ô không mở khóa được đêm 30: ${N.noUnlockTiles.map((p) => `${p2s(p)}'${charAt(N30, p.x, p.y)}'`).join('')} (cổng song (30,13) không có)`
  );
  expect(N.sealedTiles.some((t) => same(t.at, { x: 9, y: 13 }) && t.tile === '#') && charAt(N30, 9, 13) === '#', 'vent_nam (9,13) bít ở đêm 30');
  const sl = FULL_SEARCHLIGHTS[0];
  expect(
    N.boatLightAt.y <= 1 && distPx(ctr(N.boatLightAt), ctr(sl.at)) > ENEMY_STATS.searchlight.visionRangePx && tileDist(N.boatLightAt, coracle) > 10,
    `đốm đèn ghe ${p2s(N.boatLightAt)}: ngoài lạch (hàng ≤ 1), ngoài tầm đèn pha, không chỉ thẳng gốc thúng (cách ${f(tileDist(N.boatLightAt, coracle), 1)} ô)`
  );
  const bt = N.bayThanD23;
  expect(
    !solid(N30, bt.spawn.at.x, bt.spawn.at.y) &&
      !same(bt.spawn.at, { x: N.sideGate.x, y: N.sideGate.y + 1 }) &&
      tileDist(bt.spawn.at, N.sideGate) <= 2 &&
      bt.post.facings.length > 0 &&
      LEVEL_FULL.patrolRoutes[bt.spawn.patrolId] !== undefined,
    `Bảy Thận D23 (chờ T-047b #13): ${p2s(bt.spawn.at)} đi được, không chắn ô trình giấy (30,9), facings [${bt.post.facings.join(', ')}]`
  );
}

console.log(`\n${failures === 0 ? 'TẤT CẢ ĐẠT' : `${failures} mục HỎNG`}`);
if (failures > 0) process.exitCode = 1;
