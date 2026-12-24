import { ACTOR_ORDER, CHARACTERS, CRAWL_RULES } from '../../data/characters';
import { INTERACT_RULES } from '../../data/items';
import { FULL_DOCK_SPOTS } from '../../data/levelsFull';
import { M1_NIGHT30 } from '../../data/levelsM1';
import { NIGHT30_FULL, NIGHT30_M1 } from '../../data/night30';
import { findZoneAtPx, getLevel, LevelDef, TILE, TilePoint, tileCenterPx, tileCharAt, tileDefAt } from '../level';
import { enterNight30M1 } from '../night30';
import { enterNight30Full } from '../night30Full';
import { createInitialState, fullParams, soloParams } from '../state';
import { ActorId, GameState } from '../types';
import { fmtSec, hasFlag, flagValue, pad, setExitCode } from './cli';
import { buildLattice, ExtraEdge, Lattice, LATTICE_PX, nodeIndex, nodePx, searchPath, SearchResult, snapToLattice } from './pathfind';
import { freshStamina, restMs, StaminaState, sustainedSpeedPxPerMs, travelMs } from './travelTime';

/**
 * T-035 #4 — `npm run sim:paths`: bảng thời gian E3 theo spec M2 D5 (docs/design/M2-noi-dung-day-du.md §1.5).
 *
 *   npm run sim:paths                 # cả hai bản đồ, in bảng
 *   npm run sim:paths -- --map full   # chỉ bản đồ full (hoặc m1)
 *   npm run sim:paths -- --json       # in JSON (cho bằng chứng QA)
 *   npm run sim:paths -- --strict     # thoát mã 1 nếu E3 (min > 60 s) KHÔNG đạt — dùng cho T-036 #1
 *
 * Mô hình D5: mỗi nhân vật × mỗi đường ra (mái, cổng phụ), nhóm có đủ đồ. Cộng (a) thời gian đi đường ngắn
 * nhất trên lưới va chạm nhân vật đó đi được (8 hướng, hitbox 10×6, lưới 2 px), ở tốc nhanh nhất hợp lệ
 * (giữ Chạy: luật thể lực engine, travelTime.ts) và (b) mọi thao tác bắt buộc trên đường. Không tính dũa,
 * không tính lính chặn. Cửa sắt mà chỉ Út mở được (luật chung interact.ts): Út tự mở thì cộng 8000 ms;
 * người khác đi qua thì CHỜ tới lúc Út sớm nhất mở xong (cột "chờ").
 *
 * Mốc tọa độ đêm 30: đọc từ `levelsFull.ts` khi có id (bars_nam, thang_xuong, grapple_anchor, cong_phu_k4,
 * FULL_DOCK_SPOTS) — phần còn lại sao từ hằng số viết cứng trong `sim/night30Full.ts` (FULL_N30_HARDCODED
 * dưới đây). Lệch → công cụ in CẢNH BÁO.
 */

type ExitMode = 'mai' | 'cong_phu' | 'none' | 'any';
type GateKind = 'window' | 'ladder' | 'side_gate' | 'ut_door';

interface GateSpec {
  at: TilePoint;
  kind: GateKind;
  label: string;
  actionMs: number;
  /** Bán kính tương tác (px) quanh tâm ô cổng — dùng khi tính lúc Út tới mở. */
  radiusPx: number;
}

interface MapSpec {
  id: 'full' | 'm1';
  title: string;
  state: GameState;
  lattice: Lattice;
  gates: GateSpec[];
  grapple?: { anchor: TilePoint; landing: TilePoint; radiusPx: number; ms: number; label: string };
  coracle?: { at: TilePoint; radiusPx: number; boardMs: number };
  warnings: string[];
}

/** Sao từ sim/night30Full.ts (viết cứng trong code). T-036 #12 sẽ đưa vào dữ liệu — khi đó đọc từ levelsFull.ts. */
const FULL_N30_HARDCODED = {
  nuDoor: { x: 9, y: 24 },
  ladderDoor: { x: 45, y: 13 },
  grappleLanding: { x: 45, y: 6 },
  /** handleNight30FullAction: cửa sổ, cửa buồng nữ, thang, móc dây, thúng ≤ 28 px; cổng phụ ≤ 32 px. */
  radiusPx: 28,
  sideGateRadiusPx: 32,
  /** interact.ts findLockedIronDoorNear: các ô 'i' Út KHÔNG mở bằng luật chung ở bản full. */
  utUnlockExcluded: ['66,21', '45,13', '30,8'],
};
const M1_UT_UNLOCK_EXCLUDED = ['66,13'];

const ACTORS: ActorId[] = [...ACTOR_ORDER];

function interactableAt(level: LevelDef, id: string, fallback: TilePoint, warnings: string[]): TilePoint {
  const it = level.interactables.find((i) => i.id === id);
  if (!it) {
    warnings.push(`Không thấy interactable "${id}" — dùng (${fallback.x},${fallback.y}).`);
    return fallback;
  }
  return it.at;
}

function nodeAtTile(lat: Lattice, p: TilePoint): number {
  const c = tileCenterPx(p);
  return nodeIndex(lat, c.x / LATTICE_PX, c.y / LATTICE_PX);
}

function utDoorGates(state: GameState, level: LevelDef, excluded: string[], skip: string[], nuDoor?: TilePoint): GateSpec[] {
  const out: GateSpec[] = [];
  for (let y = 0; y < level.grid.length; y++) {
    for (let x = 0; x < level.grid[0].length; x++) {
      const key = `${x},${y}`;
      if (tileCharAt(level, state, x, y) !== 'i' || excluded.includes(key) || skip.includes(key)) continue;
      const isNu = nuDoor !== undefined && nuDoor.x === x && nuDoor.y === y;
      out.push({
        at: { x, y },
        kind: 'ut_door',
        label: isNu ? `Út mở khóa buồng nữ (${key})` : `Út mở cửa sắt (${key})`,
        actionMs: isNu ? NIGHT30_FULL.unlockNuDurationMs : INTERACT_RULES.unlockIronMs,
        radiusPx: isNu ? FULL_N30_HARDCODED.radiusPx : INTERACT_RULES.interactRadiusPx,
      });
    }
  }
  return out;
}

function buildFullSpec(): MapSpec {
  const warnings: string[] = [];
  const state = createInitialState(fullParams('ti_sao', 1));
  enterNight30Full(state);
  const level = getLevel('full');
  const window = interactableAt(level, 'bars_nam', { x: 15, y: 17 }, warnings);
  const ladderSpot = interactableAt(level, 'thang_xuong', { x: 45, y: 14 }, warnings);
  const anchor = interactableAt(level, 'grapple_anchor', { x: 45, y: 8 }, warnings);
  const sideGate = interactableAt(level, 'cong_phu_k4', { x: 30, y: 8 }, warnings);
  const coracleSpot = FULL_DOCK_SPOTS.find((s) => s.isCoracle);
  if (!coracleSpot) warnings.push('FULL_DOCK_SPOTS không có điểm isCoracle.');
  const H = FULL_N30_HARDCODED;

  const expectChar = (p: TilePoint, ch: string, what: string): void => {
    const got = tileCharAt(level, state, p.x, p.y);
    if (got !== ch) warnings.push(`${what} (${p.x},${p.y}) lúc vào đêm 30 là '${got}', công cụ giả định '${ch}'.`);
  };
  expectChar(window, '=', 'Cửa sổ buồng nam');
  expectChar(H.nuDoor, 'i', 'Cửa buồng nữ');
  expectChar(H.ladderDoor, 'i', 'Cửa thang mái xưởng');
  expectChar(sideGate, 'i', 'Cổng phụ');
  if (tileDefAt(level, state, H.grappleLanding.x, H.grappleLanding.y).solid) warnings.push('Chỗ đáp dây móc là ô đặc.');
  if (Math.abs(ladderSpot.x - H.ladderDoor.x) + Math.abs(ladderSpot.y - H.ladderDoor.y) !== 1) {
    warnings.push(`thang_xuong (${ladderSpot.x},${ladderSpot.y}) không kề cửa thang (${H.ladderDoor.x},${H.ladderDoor.y}).`);
  }

  const gates: GateSpec[] = [
    {
      at: window,
      kind: 'window',
      label: 'nhấc song + qua cửa sổ',
      actionMs: NIGHT30_FULL.targetBars * NIGHT30_FULL.liftBarDurationMs + NIGHT30_FULL.climbWindowMs,
      radiusPx: H.radiusPx,
    },
    {
      at: H.ladderDoor,
      kind: 'ladder',
      label: 'chìa xưởng',
      actionMs: NIGHT30_FULL.unlockWorkshopDurationMs,
      radiusPx: H.radiusPx,
    },
    {
      at: sideGate,
      kind: 'side_gate',
      label: 'trình giấy cổng phụ',
      actionMs: NIGHT30_FULL.showPassDurationMs,
      radiusPx: H.sideGateRadiusPx,
    },
    ...utDoorGates(state, level, H.utUnlockExcluded, [], H.nuDoor),
  ];
  if (!gates.some((g) => g.kind === 'ut_door' && g.at.x === H.nuDoor.x && g.at.y === H.nuDoor.y)) {
    warnings.push('Cửa buồng nữ không nằm trong danh sách cửa Út mở được.');
  }
  const lattice = buildLattice(
    state,
    gates.map((g) => g.at)
  );
  return {
    id: 'full',
    title: 'Bản đồ full — Đêm 30 (21:00), vị trí đầu đêm theo sim/night30Full.ts',
    state,
    lattice,
    gates,
    grapple: {
      anchor,
      landing: H.grappleLanding,
      radiusPx: H.radiusPx,
      ms: NIGHT30_FULL.attachGrappleDurationMs + NIGHT30_FULL.descendWallDurationMs,
      label: 'móc dây + xuống dây',
    },
    coracle: coracleSpot ? { at: coracleSpot.at, radiusPx: H.radiusPx, boardMs: NIGHT30_FULL.boardCoracleDurationMs } : undefined,
    warnings,
  };
}

function buildM1Spec(): MapSpec {
  const warnings: string[] = [];
  const state = createInitialState(soloParams('ut_ren', 1, 'm1'));
  enterNight30M1(state);
  const level = getLevel('m1');
  const window = M1_NIGHT30.windowTile;
  const gates: GateSpec[] = [
    {
      at: window,
      kind: 'window',
      label: 'nhấc song + qua cửa sổ',
      actionMs: NIGHT30_M1.liftBarDurationMs + NIGHT30_M1.climbWindowMs,
      radiusPx: INTERACT_RULES.interactRadiusPx,
    },
    ...utDoorGates(state, level, M1_UT_UNLOCK_EXCLUDED, []),
  ];
  const lattice = buildLattice(
    state,
    gates.map((g) => g.at)
  );
  return { id: 'm1', title: 'Bản đồ m1 — Đêm 30 rút gọn (23:40), vị trí M1_NIGHT30', state, lattice, gates, warnings };
}

/* ---------------- Tìm đường + tính giờ thật ---------------- */

interface Leg {
  label: string;
  ms: number;
}

interface RouteResult {
  ok: boolean;
  walkPx: number;
  moveMs: number;
  actions: Leg[];
  waits: Leg[];
  totalMs: number;
  reason?: string;
}

interface Traveler {
  actor: ActorId;
  startNode: number;
  exit: ExitMode;
  /** Thời điểm (ms, giờ thật) Út mở xong từng cửa ut_door; undefined = Út không tới được. */
  utReadyAt: Map<number, number>;
  /** Cảnh huống "đứng sẵn": người khác qua cửa Út cũng tính như Út đứng đó mở (cộng actionMs). */
  utDoorAsAction?: boolean;
}

function crawlEdges(spec: MapSpec, node: number): ExtraEdge[] {
  const lat = spec.lattice;
  const level = lat.level;
  const p = nodePx(lat, node);
  const tx = Math.floor(p.x / TILE);
  const ty = Math.floor(p.y / TILE);
  const out: ExtraEdge[] = [];
  for (const [vx, vy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const n1x = tx + vx;
    const n1y = ty + vy;
    if (!tileDefAt(level, spec.state, n1x, n1y).crawl) continue;
    let edgeDist: number;
    if (vx === 1) edgeDist = n1x * TILE - p.x;
    else if (vx === -1) edgeDist = p.x - (n1x + 1) * TILE;
    else if (vy === 1) edgeDist = n1y * TILE - p.y;
    else edgeDist = p.y - (n1y + 1) * TILE;
    if (edgeDist > CRAWL_RULES.entryReachPx + 1e-6) continue;
    let k = 0;
    while (k <= CRAWL_RULES.maxTiles && tileDefAt(level, spec.state, tx + (k + 1) * vx, ty + (k + 1) * vy).crawl) k++;
    if (k < 1 || k > CRAWL_RULES.maxTiles) continue;
    const exit = { x: tx + (k + 1) * vx, y: ty + (k + 1) * vy };
    const to = nodeAtTile(lat, exit);
    if (lat.kind[to] !== 1 || lat.gateMask[to] !== 0) continue;
    out.push({ to, addMs: CRAWL_RULES.durationMs, label: `chui ô thoáng (${n1x},${n1y})` });
  }
  return out;
}

function search(spec: MapSpec, tr: Traveler, isGoal: (node: number) => boolean): SearchResult {
  const lat = spec.lattice;
  const canCrawl = CHARACTERS[tr.actor].canCrawl;
  const grapple = spec.grapple;
  const anchorPx = grapple ? tileCenterPx(grapple.anchor) : null;
  const landing = grapple ? nodeAtTile(lat, grapple.landing) : -1;
  const allowGrapple = grapple && (tr.exit === 'mai' || tr.exit === 'any');
  return searchPath({
    lattice: lat,
    start: tr.startNode,
    speedPxPerMs: sustainedSpeedPxPerMs(tr.actor),
    isGoal,
    onGate: (gi, t) => {
      const g = spec.gates[gi];
      if (g.kind === 'side_gate' && !(tr.exit === 'cong_phu' || tr.exit === 'any')) return null;
      if (g.kind !== 'ut_door' || tr.actor === 'ut_ren' || tr.utDoorAsAction) return t + g.actionMs;
      const ready = tr.utReadyAt.get(gi);
      return ready === undefined ? null : Math.max(t, ready);
    },
    extraEdges: (u) => {
      const out = canCrawl ? crawlEdges(spec, u) : [];
      if (allowGrapple && anchorPx) {
        const p = nodePx(lat, u);
        if (Math.hypot(p.x - anchorPx.x, p.y - anchorPx.y) <= grapple.radiusPx + 1e-6 && u !== landing) {
          out.push({ to: landing, addMs: grapple.ms, label: grapple.label });
        }
      }
      return out;
    },
  });
}

/** Tính lại thời gian THẬT dọc đường đã tìm: luật thể lực theo tick, thao tác, chờ Út. */
function evaluate(spec: MapSpec, tr: Traveler, res: SearchResult, finalAction?: Leg): RouteResult {
  const st: StaminaState = freshStamina();
  let now = 0;
  let moveMs = 0;
  let pendingPx = 0;
  const actions: Leg[] = [];
  const waits: Leg[] = [];
  const flush = (): void => {
    if (pendingPx <= 0) return;
    const ms = travelMs(tr.actor, pendingPx, st);
    now += ms;
    moveMs += ms;
    pendingPx = 0;
  };
  const doAction = (label: string, ms: number): void => {
    flush();
    restMs(ms, st);
    now += ms;
    actions.push({ label, ms });
  };
  for (const s of res.steps) {
    if (s.kind === 'start') continue;
    if (s.kind === 'edge') {
      doAction(s.label, s.addMs);
      continue;
    }
    for (const gi of s.gatesEntered) {
      const g = spec.gates[gi];
      if (g.kind !== 'ut_door' || tr.actor === 'ut_ren' || tr.utDoorAsAction) {
        doAction(g.label, g.actionMs);
      } else {
        flush();
        const ready = tr.utReadyAt.get(gi) ?? Infinity;
        const w = Math.max(0, ready - now);
        if (w > 0) {
          restMs(w, st);
          now += w;
          waits.push({ label: `chờ ${g.label.replace(/^Út /, 'Út ')}`, ms: w });
        }
      }
    }
    pendingPx += s.distPx;
  }
  flush();
  if (finalAction) doAction(finalAction.label, finalAction.ms);
  return { ok: true, walkPx: res.walkPx, moveMs, actions, waits, totalMs: now };
}

function routeToGoal(spec: MapSpec, tr: Traveler, isGoal: (n: number) => boolean, finalAction?: Leg): RouteResult {
  const res = search(spec, tr, isGoal);
  if (!res.found) return { ok: false, walkPx: 0, moveMs: 0, actions: [], waits: [], totalMs: Infinity, reason: 'không tới được' };
  return evaluate(spec, tr, res, finalAction);
}

function nearTile(spec: MapSpec, p: TilePoint, radiusPx: number, extra?: (node: number) => boolean): (node: number) => boolean {
  const lat = spec.lattice;
  const c = tileCenterPx(p);
  return (node) => {
    const q = nodePx(lat, node);
    return Math.hypot(q.x - c.x, q.y - c.y) <= radiusPx + 1e-6 && (!extra || extra(node));
  };
}

function inZone(spec: MapSpec, pred: (zoneId: string, area: string) => boolean): (node: number) => boolean {
  const lat = spec.lattice;
  return (node) => {
    const q = nodePx(lat, node);
    const z = findZoneAtPx(lat.level, q.x, q.y);
    return z !== undefined && pred(z.id, z.area);
  };
}

/** Lúc sớm nhất Út mở xong từng cửa ut_door (giờ thật, ms). */
function computeUtReadyAt(spec: MapSpec, utStart: number): Map<number, number> {
  const out = new Map<number, number>();
  const tr: Traveler = { actor: 'ut_ren', startNode: utStart, exit: 'any', utReadyAt: new Map() };
  spec.gates.forEach((g, gi) => {
    if (g.kind !== 'ut_door') return;
    const bit = 1 << gi;
    const r = routeToGoal(spec, tr, nearTile(spec, g.at, g.radiusPx, (n) => (spec.lattice.gateMask[n] & bit) === 0));
    if (r.ok) out.set(gi, r.totalMs + g.actionMs);
  });
  return out;
}

function actorStartNode(spec: MapSpec, actor: ActorId): number {
  const a = spec.state.actors[actor];
  return snapToLattice(spec.lattice, a.x, a.y);
}

/* ---------------- Bảng ---------------- */

interface E3Row {
  actor: ActorId;
  exit: 'mai' | 'cong_phu';
  route: RouteResult;
}

function describeLegs(legs: Leg[]): string {
  if (legs.length === 0) return '—';
  return legs.map((l) => `${l.label} ${fmtSec(l.ms)}`).join(' + ');
}

function sumMs(legs: Leg[]): number {
  return legs.reduce((s, l) => s + l.ms, 0);
}

function runFull(json: boolean, out: Record<string, unknown>): { minMs: number; ok: boolean } {
  const spec = buildFullSpec();
  const thresholdMs = NIGHT30_FULL.alarmRemainingSec * 1000;
  const utStart = actorStartNode(spec, 'ut_ren');
  const utReadyAt = computeUtReadyAt(spec, utStart);
  const coracle = spec.coracle;
  const rows: E3Row[] = [];
  if (coracle) {
    for (const actor of ACTORS) {
      for (const exit of ['mai', 'cong_phu'] as const) {
        const tr: Traveler = { actor, startNode: actorStartNode(spec, actor), exit, utReadyAt };
        const route = routeToGoal(spec, tr, nearTile(spec, coracle.at, coracle.radiusPx), {
          label: 'lên thúng',
          ms: coracle.boardMs,
        });
        rows.push({ actor, exit, route });
      }
    }
  }

  // Rò rỉ: tới bãi lạch mà không qua dây móc hay cổng phụ = bản đồ hở (L2).
  const beach = inZone(spec, (id) => id === 'bailach_k4');
  const leaks: string[] = [];
  for (const actor of ACTORS) {
    const tr: Traveler = { actor, startNode: actorStartNode(spec, actor), exit: 'none', utReadyAt };
    const r = routeToGoal(spec, tr, beach);
    if (r.ok) leaks.push(`${CHARACTERS[actor].name} tới bãi lạch không qua dây móc/cổng phụ (${fmtSec(r.totalMs)} s)`);
  }

  // Mốc trên đường (giờ thật tới nơi, chưa tính thao tác tại mốc).
  const keyPoints: Array<{ label: string; goal: (n: number) => boolean }> = [];
  const win = spec.gates.find((g) => g.kind === 'window');
  if (win) {
    keyPoints.push({
      label: 'Ngoài cửa sổ buồng nam',
      goal: nearTile(spec, win.at, win.radiusPx, inZone(spec, (id) => id !== 'buong_nam')),
    });
  }
  keyPoints.push({ label: 'Sân trong', goal: inZone(spec, (id) => id === 'san_trong') });
  const ladder = spec.gates.find((g) => g.kind === 'ladder');
  if (ladder) {
    keyPoints.push({
      label: 'Chân thang xưởng (mở bằng chìa)',
      goal: nearTile(spec, { x: ladder.at.x, y: ladder.at.y + 1 }, FULL_N30_HARDCODED.radiusPx, inZone(spec, (id) => id === 'xuong')),
    });
  }
  if (spec.grapple) {
    keyPoints.push({
      label: 'Mép tường biển (điểm móc)',
      goal: nearTile(spec, spec.grapple.anchor, spec.grapple.radiusPx, inZone(spec, (id) => id === 'mai_xuong')),
    });
  }
  keyPoints.push({ label: 'Sân sau', goal: inZone(spec, (id, area) => id === 'san_sau' && area === 'K1') });
  const side = spec.gates.find((g) => g.kind === 'side_gate');
  if (side) {
    keyPoints.push({
      label: 'Cổng phụ (phía sân sau)',
      goal: nearTile(spec, side.at, side.radiusPx, inZone(spec, (id, area) => id === 'san_sau' && area === 'K1')),
    });
  }
  keyPoints.push({ label: 'Bãi lạch (bất kỳ)', goal: beach });
  if (coracle) keyPoints.push({ label: 'Cạnh thúng (chưa lên)', goal: nearTile(spec, coracle.at, coracle.radiusPx) });
  const keyTable = keyPoints.map((kp) => ({
    label: kp.label,
    byActor: Object.fromEntries(
      ACTORS.map((actor) => {
        const tr: Traveler = { actor, startNode: actorStartNode(spec, actor), exit: 'any', utReadyAt };
        return [actor, routeToGoal(spec, tr, kp.goal)];
      })
    ) as Record<ActorId, RouteResult>,
  }));

  // Cảnh huống lúc báo động (critic 14.3): đứng sẵn ở chỗ khác, cửa Út coi như Út đứng đó mở (+8000).
  const scenarios: Array<{ label: string; at: TilePoint }> = [
    { label: 'Ngoài cửa sổ (16,17) — chỗ Út dũa', at: { x: 16, y: 17 } },
    { label: 'Sân trong cạnh cửa xưởng (39,18)', at: { x: 39, y: 18 } },
    { label: 'Chân thang xưởng (45,15), thang khóa', at: { x: 45, y: 15 } },
    { label: 'Trên mái xưởng (45,9)', at: { x: 45, y: 9 } },
    { label: 'Sân sau cạnh cổng phụ (30,10)', at: { x: 30, y: 10 } },
    { label: 'Vừa xuống dây (45,6)', at: { x: 45, y: 6 } },
  ];
  const scenarioTable = scenarios.map((sc) => {
    const startNode = snapToLattice(spec.lattice, tileCenterPx(sc.at).x, tileCenterPx(sc.at).y);
    const byActor = {} as Record<ActorId, Record<'mai' | 'cong_phu', RouteResult>>;
    for (const actor of ACTORS) {
      const r = {} as Record<'mai' | 'cong_phu', RouteResult>;
      for (const exit of ['mai', 'cong_phu'] as const) {
        if (startNode < 0 || !coracle) {
          r[exit] = { ok: false, walkPx: 0, moveMs: 0, actions: [], waits: [], totalMs: Infinity, reason: 'ô xuất phát đặc' };
          continue;
        }
        const tr: Traveler = { actor, startNode, exit, utReadyAt, utDoorAsAction: true };
        r[exit] = routeToGoal(spec, tr, nearTile(spec, coracle.at, coracle.radiusPx), { label: 'lên thúng', ms: coracle.boardMs });
      }
      byActor[actor] = r;
    }
    return { label: sc.label, byActor };
  });

  const feasible = rows.filter((r) => r.route.ok);
  const minRow = feasible.reduce<E3Row | null>((m, r) => (m === null || r.route.totalMs < m.route.totalMs ? r : m), null);
  const minMs = minRow ? minRow.route.totalMs : Infinity;
  const ok = minRow !== null && minMs > thresholdMs;

  if (json) {
    out.full = {
      thresholdMs,
      warnings: spec.warnings,
      utReadyAt: Object.fromEntries([...utReadyAt].map(([gi, ms]) => [spec.gates[gi].label, Math.round(ms)])),
      e3: rows.map((r) => ({
        actor: r.actor,
        exit: r.exit,
        ok: r.route.ok,
        walkTiles: +(r.route.walkPx / TILE).toFixed(2),
        moveMs: Math.round(r.route.moveMs),
        actions: r.route.actions.map((l) => ({ label: l.label, ms: l.ms })),
        waits: r.route.waits.map((l) => ({ label: l.label, ms: Math.round(l.ms) })),
        totalMs: Number.isFinite(r.route.totalMs) ? Math.round(r.route.totalMs) : null,
      })),
      minMs: Number.isFinite(minMs) ? Math.round(minMs) : null,
      e3Pass: ok,
      leaks,
      keyPoints: keyTable.map((k) => ({
        label: k.label,
        ms: Object.fromEntries(ACTORS.map((a) => [a, k.byActor[a].ok ? Math.round(k.byActor[a].totalMs) : null])),
      })),
      alarmScenarios: scenarioTable.map((s) => ({
        label: s.label,
        ms: Object.fromEntries(
          ACTORS.map((a) => [
            a,
            {
              mai: s.byActor[a].mai.ok ? Math.round(s.byActor[a].mai.totalMs) : null,
              cong_phu: s.byActor[a].cong_phu.ok ? Math.round(s.byActor[a].cong_phu.totalMs) : null,
            },
          ])
        ),
      })),
    };
    return { minMs, ok };
  }

  console.log(`\n=== ${spec.title} ===`);
  for (const w of spec.warnings) console.log(`CẢNH BÁO: ${w}`);
  console.log(
    `Tốc nhanh nhất hợp lệ = giữ Chạy (chạy ${fmtSec(2000)} s, đi ${fmtSec(3000)} s lúc hồi, lặp lại; luật engine theo tick). ` +
      `Lưới 8 hướng, bước ${LATTICE_PX} px. Không tính dũa, không tính lính.`
  );
  if (utReadyAt.size > 0) {
    const list = [...utReadyAt]
      .map(([gi, ms]) => `${spec.gates[gi].at.x},${spec.gates[gi].at.y}: ${fmtSec(ms)} s`)
      .join(' · ');
    console.log(`Út mở xong cửa sắt sớm nhất (từ đầu đêm): ${list}`);
  }
  console.log(`\n[E3 — D5] Từ vị trí đầu đêm 30 tới lúc lên xong thúng. Yêu cầu: mọi giá trị > ${fmtSec(thresholdMs, 0)} s`);
  console.log(
    `${pad('Nhân vật', 12)} ${pad('Đường', 9)} ${pad('Ô đi', 7, true)} ${pad('Đi (s)', 7, true)} ${pad('Thao tác (s)', 12, true)} ${pad('Chờ (s)', 8, true)} ${pad('TỔNG (s)', 9, true)}  > ${fmtSec(thresholdMs, 0)} s?`
  );
  for (const r of rows) {
    const name = CHARACTERS[r.actor].name;
    const exit = r.exit === 'mai' ? 'mái' : 'cổng phụ';
    if (!r.route.ok) {
      console.log(`${pad(name, 12)} ${pad(exit, 9)} ${pad('—', 7, true)} ${pad('—', 7, true)} ${pad('—', 12, true)} ${pad('—', 8, true)} ${pad('—', 9, true)}  KHÔNG TỚI ĐƯỢC`);
      continue;
    }
    const tot = r.route.totalMs;
    console.log(
      `${pad(name, 12)} ${pad(exit, 9)} ${pad((r.route.walkPx / TILE).toFixed(1).replace('.', ','), 7, true)} ${pad(fmtSec(r.route.moveMs), 7, true)} ` +
        `${pad(fmtSec(sumMs(r.route.actions)), 12, true)} ${pad(fmtSec(sumMs(r.route.waits)), 8, true)} ${pad(fmtSec(tot), 9, true)}  ${tot > thresholdMs ? 'ĐẠT' : 'KHÔNG'}`
    );
  }
  console.log('\nThao tác đã cộng / chờ, từng dòng:');
  for (const r of rows) {
    if (!r.route.ok) continue;
    const exit = r.exit === 'mai' ? 'mái' : 'cổng phụ';
    const waits = r.route.waits.length ? ` · chờ: ${describeLegs(r.route.waits)}` : '';
    console.log(`  ${CHARACTERS[r.actor].name} · ${exit}: ${describeLegs(r.route.actions)}${waits}`);
  }
  console.log(
    minRow
      ? `\nNhỏ nhất: ${fmtSec(minMs)} s (${CHARACTERS[minRow.actor].name}, ${minRow.exit === 'mai' ? 'mái' : 'cổng phụ'}) → E3 ${ok ? 'ĐẠT' : 'KHÔNG ĐẠT'} (cần > ${fmtSec(thresholdMs, 0)} s)`
      : '\nKhông nhân vật nào tới được thúng → không đo được E3.'
  );
  console.log(leaks.length ? `HỞ BẢN ĐỒ: ${leaks.join('; ')}` : 'Kiểm hở: không ai tới bãi lạch mà không qua dây móc hoặc cổng phụ.');

  console.log('\n[Mốc] Giờ thật sớm nhất tới mỗi mốc từ đầu đêm 30 (đã gồm thao tác trên đường, chưa gồm thao tác tại mốc), giây');
  console.log(`${pad('Mốc', 34)} ${ACTORS.map((a) => pad(CHARACTERS[a].name, 11, true)).join(' ')}`);
  for (const k of keyTable) {
    console.log(
      `${pad(k.label, 34)} ${ACTORS.map((a) => pad(k.byActor[a].ok ? fmtSec(k.byActor[a].totalMs) : '—', 11, true)).join(' ')}`
    );
  }

  console.log('\n[Báo động] Từ chỗ đang đứng lúc báo động tới lúc lên xong thúng (mái / cổng phụ), giây. Cửa sắt: Út đứng đó mở (+8 s).');
  console.log(`${pad('Đang đứng ở', 40)} ${ACTORS.map((a) => pad(CHARACTERS[a].name, 15, true)).join(' ')}`);
  for (const s of scenarioTable) {
    const cell = (r: RouteResult): string => (r.ok ? fmtSec(r.totalMs) : '—');
    console.log(
      `${pad(s.label, 40)} ${ACTORS.map((a) => pad(`${cell(s.byActor[a].mai)} / ${cell(s.byActor[a].cong_phu)}`, 15, true)).join(' ')}`
    );
  }
  return { minMs, ok };
}

function runM1(json: boolean, out: Record<string, unknown>): void {
  const spec = buildM1Spec();
  const utStart = actorStartNode(spec, 'ut_ren');
  const utReadyAt = computeUtReadyAt(spec, utStart);
  const win = spec.gates.find((g) => g.kind === 'window') as GateSpec;
  const outside = nearTile(spec, win.at, win.radiusPx, inZone(spec, (id) => id !== 'buong_nam'));
  const rows = ACTORS.map((actor) => {
    const tr: Traveler = { actor, startNode: actorStartNode(spec, actor), exit: 'any', utReadyAt };
    return { actor, route: routeToGoal(spec, tr, outside) };
  });
  if (json) {
    out.m1 = rows.map((r) => ({
      actor: r.actor,
      ok: r.route.ok,
      walkTiles: +(r.route.walkPx / TILE).toFixed(2),
      totalMs: r.route.ok ? Math.round(r.route.totalMs) : null,
      actions: r.route.actions,
    }));
    return;
  }
  console.log(`\n=== ${spec.title} ===`);
  for (const w of spec.warnings) console.log(`CẢNH BÁO: ${w}`);
  console.log('Từ vị trí đầu đêm tới lúc đứng ngoài cửa sổ buồng nam (đích của lát cắt M1). Không tính dũa.');
  console.log(`${pad('Nhân vật', 12)} ${pad('Ô đi', 7, true)} ${pad('TỔNG (s)', 9, true)}  Thao tác`);
  for (const r of rows) {
    console.log(
      `${pad(CHARACTERS[r.actor].name, 12)} ${pad(r.route.ok ? (r.route.walkPx / TILE).toFixed(1).replace('.', ',') : '—', 7, true)} ` +
        `${pad(r.route.ok ? fmtSec(r.route.totalMs) : '—', 9, true)}  ${r.route.ok ? describeLegs(r.route.actions) : 'không tới được'}`
    );
  }
}

function main(): void {
  const json = hasFlag('--json');
  const strict = hasFlag('--strict');
  const map = flagValue('--map') ?? 'all';
  const out: Record<string, unknown> = {};
  let e3: { minMs: number; ok: boolean } | null = null;
  if (map === 'all' || map === 'full') e3 = runFull(json, out);
  if (map === 'all' || map === 'm1') runM1(json, out);
  if (json) console.log(JSON.stringify(out, null, 2));
  if (strict && e3 && !e3.ok) {
    if (!json) console.log('\n--strict: E3 KHÔNG ĐẠT → thoát mã 1.');
    setExitCode(1);
  }
}

main();
