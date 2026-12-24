import { FOOT_HITBOX } from '../../data/characters';
import { getLevel, LevelDef, TILE, TilePoint, tileDefAt } from '../level';
import { GameState } from '../types';

/**
 * T-035 — Tìm đường cho CÔNG CỤ (sim:paths, walkTo, sim:stuck). Không dùng trong luồng chơi.
 *
 * Mô hình: lưới điểm cách nhau LATTICE_PX px (tâm hitbox chân 10×6). Một điểm "trống" khi hitbox đặt tại đó
 * không chạm ô đặc / thùng — đúng phép thử `rectHitsSolid` của `movement.ts`. Đi 8 hướng như bàn phím
 * (GDD 3.1: "8 hướng"; chéo đã chuẩn hóa tốc ×√½ trong engine) nên độ dài đường = metric octile, đúng với
 * cái người chơi bàn phím làm được. Bước chéo đòi điểm trung gian theo trục X trống (engine đi X trước rồi Y).
 *
 * "Cổng" (gate) = ô đặc lúc bắt đầu nhưng mở được bằng thao tác (song cửa sổ, cửa sắt, thang, cổng phụ).
 * Hitbox chạm ô cổng lần đầu → gọi `onGate` để cộng thời gian thao tác hoặc chờ. Không theo dõi "đã mở"
 * (đường ngắn nhất không quay lại cổng) — đủ cho công cụ đo.
 */
export const LATTICE_PX = 2;

const NODE_BLOCKED = 0;
const NODE_FREE = 1;

export interface Lattice {
  level: LevelDef;
  cols: number;
  rows: number;
  /** NODE_BLOCKED / NODE_FREE theo từng điểm lưới. */
  kind: Uint8Array;
  /** Bit i bật = hitbox tại điểm này chạm cổng thứ i (`gates[i]`). */
  gateMask: Int32Array;
  gates: TilePoint[];
}

export function nodeIndex(lat: Lattice, col: number, row: number): number {
  return row * lat.cols + col;
}

export function nodePx(lat: Lattice, node: number): { x: number; y: number } {
  return { x: (node % lat.cols) * LATTICE_PX, y: Math.floor(node / lat.cols) * LATTICE_PX };
}

/**
 * Dựng lưới va chạm từ trạng thái hiện tại (đã tính tileOverrides và vị trí thùng).
 * `gates`: ô đặc được coi là "mở được" (tối đa 30).
 * `marginPx`: nới hitbox mỗi phía khi lập kế hoạch (walkTo dùng 2 px để không cạ góc tường); đo đường dùng 0.
 */
export function buildLattice(state: GameState, gates: TilePoint[] = [], marginPx = 0): Lattice {
  if (gates.length > 30) throw new Error('buildLattice: tối đa 30 cổng');
  const level = getLevel(state.levelId);
  const wPx = level.grid[0].length * TILE;
  const hPx = level.grid.length * TILE;
  const cols = Math.floor(wPx / LATTICE_PX) + 1;
  const rows = Math.floor(hPx / LATTICE_PX) + 1;
  const kind = new Uint8Array(cols * rows);
  const gateMask = new Int32Array(cols * rows);
  const gateBit = new Map<string, number>();
  gates.forEach((g, i) => gateBit.set(`${g.x},${g.y}`, 1 << i));
  const crates = Object.values(state.cratePositions);
  const boxW = FOOT_HITBOX.w + 2 * marginPx;
  const boxH = FOOT_HITBOX.h + 2 * marginPx;
  const halfW = boxW / 2;
  const halfH = boxH / 2;
  const halfCrate = TILE / 2;

  for (let row = 0; row < rows; row++) {
    const y = row * LATTICE_PX;
    const top = y - halfH;
    const y0 = Math.floor(top / TILE);
    const y1 = Math.floor((top + boxH - 0.001) / TILE);
    for (let col = 0; col < cols; col++) {
      const x = col * LATTICE_PX;
      const left = x - halfW;
      const x0 = Math.floor(left / TILE);
      const x1 = Math.floor((left + boxW - 0.001) / TILE);
      let blocked = false;
      let mask = 0;
      for (let ty = y0; ty <= y1 && !blocked; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          if (!tileDefAt(level, state, tx, ty).solid) continue;
          const bit = gateBit.get(`${tx},${ty}`);
          if (bit === undefined) {
            blocked = true;
            break;
          }
          mask |= bit;
        }
      }
      if (!blocked) {
        for (const c of crates) {
          if (
            left < c.x + halfCrate - 0.001 &&
            left + boxW > c.x - halfCrate + 0.001 &&
            top < c.y + halfCrate - 0.001 &&
            top + boxH > c.y - halfCrate + 0.001
          ) {
            blocked = true;
            break;
          }
        }
      }
      const i = row * cols + col;
      kind[i] = blocked ? NODE_BLOCKED : NODE_FREE;
      gateMask[i] = blocked ? 0 : mask;
    }
  }
  return { level, cols, rows, kind, gateMask, gates };
}

export function isNodeFree(lat: Lattice, node: number): boolean {
  return node >= 0 && node < lat.kind.length && lat.kind[node] === NODE_FREE && lat.gateMask[node] === 0;
}

/** Điểm lưới trống (không chạm cổng) gần (x, y) nhất trong bán kính `maxPx`; -1 nếu không có. */
export function snapToLattice(lat: Lattice, x: number, y: number, maxPx = 16): number {
  const c0 = Math.round(x / LATTICE_PX);
  const r0 = Math.round(y / LATTICE_PX);
  const reach = Math.ceil(maxPx / LATTICE_PX);
  let best = -1;
  let bestD = Infinity;
  for (let dr = -reach; dr <= reach; dr++) {
    for (let dc = -reach; dc <= reach; dc++) {
      const col = c0 + dc;
      const row = r0 + dr;
      if (col < 0 || row < 0 || col >= lat.cols || row >= lat.rows) continue;
      const n = row * lat.cols + col;
      if (!isNodeFree(lat, n)) continue;
      const d = Math.hypot(col * LATTICE_PX - x, row * LATTICE_PX - y);
      if (d <= maxPx && (d < bestD || (d === bestD && n < best))) {
        bestD = d;
        best = n;
      }
    }
  }
  return best;
}

/* ---------------- Dijkstra / A* phụ thuộc thời gian ---------------- */

export interface ExtraEdge {
  to: number;
  /** Thời gian thêm (ms) — thao tác như Chui 1000 ms, móc + xuống dây 5000 ms. */
  addMs: number;
  label: string;
}

export interface SearchSpec {
  lattice: Lattice;
  start: number;
  /** Tốc dùng làm thước đo khi chọn đường (px/ms). Thời gian thật tính lại sau bằng luật thể lực. */
  speedPxPerMs: number;
  isGoal: (node: number) => boolean;
  /**
   * Hitbox chạm cổng `gateIndex` lần đầu ở thời điểm `arriveMs` → trả thời điểm rời cổng (≥ arriveMs),
   * hoặc `null` nếu nhân vật này không qua được cổng đó.
   */
  onGate?: (gateIndex: number, arriveMs: number) => number | null;
  /** Cạnh đặc biệt (Chui, dây móc…) từ một điểm. */
  extraEdges?: (node: number) => ExtraEdge[];
  /** Ước lượng thời gian còn lại (ms, không được lớn hơn thật). Bỏ trống = Dijkstra. */
  heuristicMs?: (node: number) => number;
}

export type PathStep =
  | { kind: 'start'; node: number }
  | { kind: 'walk'; node: number; distPx: number; gatesEntered: number[] }
  | { kind: 'edge'; node: number; addMs: number; label: string };

export interface SearchResult {
  found: boolean;
  /** Thời gian theo thước đo `speedPxPerMs` (chỉ để so sánh đường). */
  metricMs: number;
  goal: number;
  steps: PathStep[];
  /** Tổng quãng đi bộ (px), không tính đoạn Chui/dây. */
  walkPx: number;
}

const DIRS: Array<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

class MinHeap {
  private keys: number[] = [];
  private vals: number[] = [];
  get size(): number {
    return this.keys.length;
  }
  push(key: number, val: number): void {
    const k = this.keys;
    const v = this.vals;
    k.push(key);
    v.push(val);
    let i = k.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] < k[i] || (k[p] === k[i] && v[p] <= v[i])) break;
      [k[p], k[i]] = [k[i], k[p]];
      [v[p], v[i]] = [v[i], v[p]];
      i = p;
    }
  }
  pop(): [number, number] {
    const k = this.keys;
    const v = this.vals;
    const top: [number, number] = [k[0], v[0]];
    const lk = k.pop() as number;
    const lv = v.pop() as number;
    if (k.length > 0) {
      k[0] = lk;
      v[0] = lv;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < k.length && (k[l] < k[m] || (k[l] === k[m] && v[l] < v[m]))) m = l;
        if (r < k.length && (k[r] < k[m] || (k[r] === k[m] && v[r] < v[m]))) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]];
        [v[m], v[i]] = [v[i], v[m]];
        i = m;
      }
    }
    return top;
  }
}

const VIA_NONE = 0;
const VIA_WALK = 1;
const VIA_EDGE = 2;

/** Tìm đường nhanh nhất (theo thước đo) từ `start` tới điểm đầu tiên thỏa `isGoal`. Tất định (hòa → chỉ số nhỏ). */
export function searchPath(spec: SearchSpec): SearchResult {
  const lat = spec.lattice;
  const n = lat.kind.length;
  const best = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const via = new Uint8Array(n);
  const edgeInfo = new Map<number, ExtraEdge>();
  const done = new Uint8Array(n);
  const heap = new MinHeap();
  const h = spec.heuristicMs ?? (() => 0);
  const fail: SearchResult = { found: false, metricMs: Infinity, goal: -1, steps: [], walkPx: 0 };
  if (spec.start < 0 || lat.kind[spec.start] !== NODE_FREE) return fail;

  best[spec.start] = 0;
  via[spec.start] = VIA_NONE;
  heap.push(h(spec.start), spec.start);

  while (heap.size > 0) {
    const [, u] = heap.pop();
    if (done[u]) continue;
    done[u] = 1;
    const tu = best[u];
    if (spec.isGoal(u)) return reconstruct(lat, spec.start, u, tu, prev, via, edgeInfo);

    const col = u % lat.cols;
    const row = (u - col) / lat.cols;
    const maskU = lat.gateMask[u];
    for (const [dc, dr] of DIRS) {
      const c2 = col + dc;
      const r2 = row + dr;
      if (c2 < 0 || r2 < 0 || c2 >= lat.cols || r2 >= lat.rows) continue;
      const v = r2 * lat.cols + c2;
      if (lat.kind[v] !== NODE_FREE || done[v]) continue;
      if (dc !== 0 && dr !== 0) {
        const mid = row * lat.cols + c2;
        if (lat.kind[mid] !== NODE_FREE) continue;
      }
      const dist = dc !== 0 && dr !== 0 ? LATTICE_PX * Math.SQRT2 : LATTICE_PX;
      let t = tu + dist / spec.speedPxPerMs;
      const entered = lat.gateMask[v] & ~maskU;
      if (entered !== 0) {
        if (!spec.onGate) continue;
        let ok = true;
        for (let gi = 0; gi < lat.gates.length; gi++) {
          if ((entered & (1 << gi)) === 0) continue;
          const after = spec.onGate(gi, t);
          if (after === null) {
            ok = false;
            break;
          }
          t = Math.max(t, after);
        }
        if (!ok) continue;
      }
      if (t < best[v] - 1e-9) {
        best[v] = t;
        prev[v] = u;
        via[v] = VIA_WALK;
        heap.push(t + h(v), v);
      }
    }
    if (spec.extraEdges) {
      for (const e of spec.extraEdges(u)) {
        if (e.to < 0 || e.to >= n || lat.kind[e.to] !== NODE_FREE || done[e.to]) continue;
        const t = tu + e.addMs;
        if (t < best[e.to] - 1e-9) {
          best[e.to] = t;
          prev[e.to] = u;
          via[e.to] = VIA_EDGE;
          edgeInfo.set(e.to, e);
          heap.push(t + h(e.to), e.to);
        }
      }
    }
  }
  return fail;
}

function reconstruct(
  lat: Lattice,
  start: number,
  goal: number,
  metricMs: number,
  prev: Int32Array,
  via: Uint8Array,
  edgeInfo: Map<number, ExtraEdge>
): SearchResult {
  const nodes: number[] = [];
  for (let v = goal; v !== -1; v = prev[v]) {
    nodes.push(v);
    if (v === start) break;
  }
  nodes.reverse();
  const steps: PathStep[] = [{ kind: 'start', node: start }];
  let walkPx = 0;
  for (let i = 1; i < nodes.length; i++) {
    const u = nodes[i - 1];
    const v = nodes[i];
    if (via[v] === VIA_EDGE) {
      const e = edgeInfo.get(v) as ExtraEdge;
      steps.push({ kind: 'edge', node: v, addMs: e.addMs, label: e.label });
      continue;
    }
    const a = nodePx(lat, u);
    const b = nodePx(lat, v);
    const distPx = Math.hypot(b.x - a.x, b.y - a.y);
    walkPx += distPx;
    const entered = lat.gateMask[v] & ~lat.gateMask[u];
    const gatesEntered: number[] = [];
    for (let gi = 0; gi < lat.gates.length; gi++) if (entered & (1 << gi)) gatesEntered.push(gi);
    steps.push({ kind: 'walk', node: v, distPx, gatesEntered });
  }
  return { found: true, metricMs, goal, steps, walkPx };
}

/** Điểm lưới trong bán kính `radiusPx` quanh (x, y). */
export function withinPx(lat: Lattice, x: number, y: number, radiusPx: number): (node: number) => boolean {
  return (node) => {
    const p = nodePx(lat, node);
    return Math.hypot(p.x - x, p.y - y) <= radiusPx + 1e-6;
  };
}

/** Gộp các bước đi bộ liên tiếp cùng hướng thành điểm ngoặt (px) — dùng cho walkTo. */
export function walkWaypoints(lat: Lattice, res: SearchResult): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  let lastDir = '';
  let prevNode = res.steps.length > 0 ? res.steps[0].node : -1;
  for (const s of res.steps) {
    if (s.kind === 'start') continue;
    const a = nodePx(lat, prevNode);
    const b = nodePx(lat, s.node);
    const dir = `${Math.sign(b.x - a.x)},${Math.sign(b.y - a.y)}`;
    if (s.kind === 'edge' || (dir !== lastDir && lastDir !== '')) pts.push(a);
    lastDir = s.kind === 'edge' ? '' : dir;
    prevNode = s.node;
  }
  if (prevNode >= 0) pts.push(nodePx(lat, prevNode));
  return pts;
}
