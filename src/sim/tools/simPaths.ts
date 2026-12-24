import * as CharactersData from '../../data/characters';
import { CHARACTERS, CRAWL_RULES } from '../../data/characters';
import { ENEMY_STATS } from '../../data/enemies';
import { INTERACT_RULES } from '../../data/items';
import * as LevelsFull from '../../data/levelsFull';
import {
  FULL_BAR_HANDOFFS,
  FULL_DOCK_SPOTS,
  FULL_GUARD_POSTS,
  FULL_NIGHT30,
  FULL_NIGHT_PATH_A,
  FULL_RESERVED_TILES,
  FULL_TILE_SCHEDULE,
} from '../../data/levelsFull';
import { M1_NIGHT30 } from '../../data/levelsM1';
import { NIGHT30_FULL, NIGHT30_M1 } from '../../data/night30';
import { FEATURE_FLAGS, FULL_BED_SPOTS, NIGHT_PHASE_RULES } from '../../data/schedule';
import { FENCE_HOLE_STORY } from '../../data/storyFull';
import { TileDef } from '../../data/tiles';
import { stepSimulation } from '../engine';
import { findZoneAtPx, getLevel, LevelDef, TILE, TilePoint, tileCenterPx, tileCharAt, tileDefAt } from '../level';
import { enterNight30M1 } from '../night30';
import { enterNight30Full } from '../night30Full';
import { createInitialState, fullParams, soloParams } from '../state';
import { ActorId, GameState } from '../types';
import { buildLattice, ExtraEdge, Lattice, LATTICE_PX, nodeIndex, nodePx, PathStep, searchPath, SearchResult, snapToLattice } from './pathfind';
import { freshStamina, restMs, StaminaState, sustainedSpeedPxPerMs, travelMs } from './travelTime';

/**
 * T-035 #4, #4b — Thư viện đo đường đêm cho `npm run sim:paths` (CLI ở `runSimPaths.ts`) và
 * `docs/qa/evidence/T-033/pathcheck.ts` (#11 — dùng CHUNG hàm `measureUpperBound` nên số giống hệt).
 *
 * Bảng (spec M2 `docs/design/M2-noi-dung-day-du.md` T-035 #4, D5, D15, D26, D27):
 *   (a) Cận trên D5: từ ô ngoài cửa sổ buồng nam (song đã nhấc) tới lúc lên xong thúng, 4 nhân vật × 2 đường, ≤ 60 s.
 *   (b) Đường A khứ hồi của Tí (D15, đêm 28–29), ≤ FULL_NIGHT_PATH_A.roundTripBudgetMs (38 s).
 *   (c) Út từ buồng nữ tới ngoài cửa sổ ở đêm 30 (tham khảo): qua sân, và qua mép mái `^` nếu có ô `^`.
 *   (d) Kiểm hở đêm 30 (không ai tới bãi lạch mà không qua dây móc / cổng phụ), mốc, cảnh huống báo động.
 *   (e) Đường B khứ hồi của Út (D26, đêm 28–29), đi thường, ≤ FULL_NIGHT_PATH_B.roundTripBudgetMs (30 s).
 *   (f) Đường vòng lỗ rào của Tí (D27, đêm 30): chênh 25–40 s, tổng mái kèm đường vòng ≤ 100 s, cửa sổ an toàn
 *       ≥ 8 s mỗi vòng lính sân, ô đứng chui xa gác đứng > 2 ô, ngõ chợ cụt.
 * (e), (f) cần dữ liệu của T-036b (#22 `onTile`/`when`, #23 `FULL_NIGHT_PATH_B`, #24 `FULL_FENCE_LANE`) — chưa có thì
 * báo "chưa có dữ liệu" (không tính là hỏng; `--strict` mới tính). Định dạng dữ liệu: `docs/TECH.md` §7.1.
 *
 * Mô hình chung: đường ngắn nhất 8 hướng trên lưới 2 px (hitbox 10×6, pathfind.ts); tốc "nhanh nhất hợp lệ" = giữ Chạy
 * theo luật thể lực engine (travelTime.ts) — riêng (e) đi thường (chạy là N2). Thao tác lấy từ `src/data/*`.
 * Không tính dũa, không tính lính (trừ cửa sổ an toàn của (f): chạy engine thật, không lệnh).
 * Mốc đêm 30 (cửa sổ, cửa buồng nữ, thang, điểm móc, chỗ đáp, cổng phụ, ô không mở khóa được) đọc từ `FULL_NIGHT30`.
 */

/* ---------------- Ngưỡng (tiêu chí spec, không phải số cân bằng gameplay) ---------------- */

export const CRITERIA = {
  /** D5 / T-036b #1: mọi giá trị bảng (a) ≤ 60 s. */
  upperBoundMs: 60_000,
  /** D15: dùng khi dữ liệu không có `FULL_NIGHT_PATH_A.roundTripBudgetMs`. */
  pathABudgetFallbackMs: 38_000,
  /** D26 / T-036b #23: dùng khi dữ liệu không có `FULL_NIGHT_PATH_B.roundTripBudgetMs`. */
  pathBBudgetFallbackMs: 30_000,
  /** D27 / T-036b #24. */
  fenceExtraMinMs: 25_000,
  fenceExtraMaxMs: 40_000,
  fenceTotalMaxMs: 100_000,
  fenceSafeWindowMinMs: 8_000,
  fenceMeetRadiusPx: 24,
  fencePostClearTiles: 2,
  /** D26: Leo 1500 ms khi `characters.ts` chưa có `CLIMB_RULES` (T-047 #20 thêm). */
  climbFallbackMs: 1500,
};

/**
 * Mốc đêm 30 ĐỌC TỪ DỮ LIỆU `FULL_NIGHT30` (levelsFull.ts, T-036b #12/#17) — trước đây công cụ giữ bản sao viết cứng.
 * Chỉ hai bán kính tương tác còn là hằng số của code (`night30Full.ts` handleNight30FullAction): cửa sổ, cửa buồng nữ, thang,
 * móc dây, thúng ≤ 28 px; cổng phụ ≤ 32 px.
 */
export const FULL_N30 = {
  window: FULL_NIGHT30.windowBars,
  nuDoor: FULL_NIGHT30.nuDoor,
  ladderStand: FULL_NIGHT30.ladderStand,
  ladderDoor: FULL_NIGHT30.ladderDoor,
  grappleAnchor: FULL_NIGHT30.grappleAnchor,
  grappleLanding: FULL_NIGHT30.grappleLanding,
  sideGate: FULL_NIGHT30.sideGate,
  radiusPx: 28,
  sideGateRadiusPx: 32,
  /** Ô cửa sắt Út KHÔNG mở khóa được ở đêm 30 (D19, `FULL_NIGHT30.noUnlockTiles`). */
  utUnlockExcluded: FULL_NIGHT30.noUnlockTiles.map((p) => `${p.x},${p.y}`),
};
const M1_UT_UNLOCK_EXCLUDED = ['66,13'];
/** Lộ trình lính sân trong đêm 30 (D27: cửa sổ an toàn ở ô đứng chui). */
const YARD_ROUTE_ID = 'R_dem30_k1_san';

export const ACTORS: ActorId[] = [...CharactersData.ACTOR_ORDER];

/* ---------------- Kiểu ---------------- */

export type ExitMode = 'mai' | 'cong_phu' | 'none' | 'any';
type GateKind = 'window' | 'ladder' | 'side_gate' | 'ut_door';

export interface GateSpec {
  at: TilePoint;
  kind: GateKind;
  label: string;
  actionMs: number;
  /** Bán kính tương tác (px) quanh tâm ô cổng — dùng khi tính lúc Út tới mở. */
  radiusPx: number;
}

export interface MapSpec {
  id: 'full' | 'm1' | 'night28';
  title: string;
  state: GameState;
  lattice: Lattice;
  gates: GateSpec[];
  grapple?: { anchor: TilePoint; landing: TilePoint; radiusPx: number; ms: number; label: string };
  coracle?: { at: TilePoint; radiusPx: number; boardMs: number };
  warnings: string[];
  /** Ghi chú không phải lỗi (vd. công cụ tự đặt ô dành sẵn vì code chưa đặt). */
  notes: string[];
}

export interface Leg {
  label: string;
  ms: number;
}

export interface RouteResult {
  ok: boolean;
  walkPx: number;
  moveMs: number;
  actions: Leg[];
  waits: Leg[];
  totalMs: number;
  /** Giờ (ms) tại các mốc `mark` của kế hoạch. */
  marks: Record<string, number>;
  endNode: number;
  /** Nhãn các cạnh đặc biệt đã đi (chui, leo, dây móc…) — dùng để kiểm "đi qua lỗ rào". */
  edgeLabels: string[];
  reason?: string;
}

export interface Traveler {
  actor: ActorId;
  startNode: number;
  exit: ExitMode;
  /** Thời điểm (ms, giờ thật) Út mở xong từng cửa ut_door; undefined = Út không tới được. */
  utReadyAt: Map<number, number>;
  /** Cảnh huống "đứng sẵn": người khác qua cửa Út cũng tính như Út đứng đó mở (cộng actionMs). */
  utDoorAsAction?: boolean;
  /** 'run' (mặc định) = giữ Chạy theo luật thể lực; 'walk' = đi thường (D26: chạy là N2). */
  pace?: 'run' | 'walk';
  /** Cho phép Leo ô `^` (mặc định = CHARACTERS[actor].canClimb). */
  allowClimb?: boolean;
  /** Ô thoáng ("x,y") không được chui — dùng cho kiểm ngõ cụt. */
  noCrawlTiles?: string[];
  /** Ghi đè thời gian cạnh dây móc (người khác đã móc: chỉ còn xuống dây). */
  grappleMs?: number;
}

export interface Check {
  id: string;
  ok: boolean;
  detail: string;
}

const FAIL_ROUTE = (reason: string): RouteResult => ({
  ok: false,
  walkPx: 0,
  moveMs: 0,
  actions: [],
  waits: [],
  totalMs: Infinity,
  marks: {},
  endNode: -1,
  edgeLabels: [],
  reason,
});

/* ---------------- Đọc dữ liệu tùy chọn (T-036b, T-047 chưa thêm thì không lỗi biên dịch) ---------------- */

function optionalExport<T>(ns: unknown, name: string): T | undefined {
  return (ns as Record<string, unknown>)[name] as T | undefined;
}

function isPt(v: unknown): v is TilePoint {
  return typeof v === 'object' && v !== null && Number.isInteger((v as TilePoint).x) && Number.isInteger((v as TilePoint).y);
}

function ptList(v: unknown): TilePoint[] | undefined {
  return Array.isArray(v) && v.every(isPt) ? (v as TilePoint[]) : undefined;
}

const key = (p: TilePoint): string => `${p.x},${p.y}`;
const p2s = (p: TilePoint): string => `(${p.x},${p.y})`;
const s1 = (ms: number): string => (ms / 1000).toFixed(1).replace('.', ',');

/** Một dòng `FULL_RESERVED_TILES` (T-036b #22 thêm `onTile`, `when`). */
export interface ReservedTileRow {
  id: string;
  flag: string;
  at: TilePoint;
  tile: string;
  note: string;
  onTile?: string;
  when?: 'always' | 'night30';
}

export function reservedRows(): ReservedTileRow[] {
  return FULL_RESERVED_TILES as unknown as ReservedTileRow[];
}

/** `FULL_NIGHT_PATH_B` (T-036b #23) — định dạng ở TECH.md §7.1. */
export interface PathBData {
  unlockable?: TilePoint[];
  /** Vùng Út tới được ban đêm 28–29 (D26 ý 2b); mặc định 4 khu buồng nữ, hành lang buồng, mái thấp, sân trong. */
  reachableZones?: string[];
  /** Chỗ nằm của Út (mặc định `FULL_BED_SPOTS.ut_ren`). */
  bedStart?: TilePoint;
  climbStandCorridor?: TilePoint[];
  climbStandRoof?: TilePoint[];
  windowRing?: TilePoint[];
  roundTripBudgetMs?: number;
}

/** `FULL_FENCE_LANE` (T-036b #24) — định dạng ở TECH.md §7.1. Ô lỗ rào lấy từ `FULL_RESERVED_TILES` (`lo_rao_cho`). */
export interface FenceLaneData {
  /** id dòng `FULL_RESERVED_TILES` của ô lỗ rào (mặc định 'lo_rao_cho'). */
  holeId?: string;
  /** zone của ngõ chợ (mặc định 'ngo_cho'). */
  zoneId?: string;
  standYard?: TilePoint;
  standLane?: TilePoint;
  meetAt?: TilePoint;
  meetStand?: TilePoint;
}

export function dataPathB(): PathBData | undefined {
  return optionalExport<PathBData>(LevelsFull, 'FULL_NIGHT_PATH_B');
}

export function dataFenceLane(): FenceLaneData | undefined {
  return optionalExport<FenceLaneData>(LevelsFull, 'FULL_FENCE_LANE');
}

let climbRuleCache: { ms: number; reachPx: number; source: string } | null = null;

/** Số Leo: `CLIMB_RULES = { durationMs, entryReachPx? }` ở characters.ts (T-047 #20, quy ước TECH.md §7.1). */
function climbRule(): { ms: number; reachPx: number; source: string } {
  if (climbRuleCache) return climbRuleCache;
  const r = optionalExport<{ durationMs?: number; entryReachPx?: number }>(CharactersData, 'CLIMB_RULES');
  climbRuleCache =
    r && typeof r.durationMs === 'number'
      ? { ms: r.durationMs, reachPx: r.entryReachPx ?? CRAWL_RULES.entryReachPx, source: 'characters.ts CLIMB_RULES' }
      : { ms: CRITERIA.climbFallbackMs, reachPx: CRAWL_RULES.entryReachPx, source: 'mặc định D26 (characters.ts chưa có CLIMB_RULES)' };
  return climbRuleCache;
}

/**
 * Đặt ô dành sẵn (T-036b #22) vào `tileOverrides` theo `when` — như hàm dựng của T-047 #20. Code đã đặt rồi thì không đổi.
 * Áp cả khi cờ đang TẮT (để đo trước khi T-037 bật cờ) và ghi chú điều đó.
 */
export function applyReservedTiles(state: GameState, moment: 'day' | 'night30', notes: string[]): void {
  for (const r of reservedRows()) {
    if (typeof r.onTile !== 'string' || (r.when !== 'always' && r.when !== 'night30')) continue;
    if (r.when === 'night30' && moment !== 'night30') continue;
    const k = key(r.at);
    if (state.tileOverrides[k] === r.onTile) continue;
    state.tileOverrides[k] = r.onTile;
    const flagOn = (FEATURE_FLAGS as Record<string, boolean>)[r.flag] === true;
    notes.push(
      `công cụ tự đặt ô dành sẵn ${r.id} ${p2s(r.at)} = '${r.onTile}' (${moment === 'night30' ? 'đêm 30' : 'ban ngày/đêm 28–29'}; ` +
        `code chưa đặt — T-047 #20${flagOn ? '' : `; cờ ${r.flag} đang TẮT, số đo giả định cờ bật`})`
    );
  }
}

function isClimbTile(level: LevelDef, state: GameState, x: number, y: number): boolean {
  const def = tileDefAt(level, state, x, y) as TileDef & { climb?: boolean };
  return def.climb === true || tileCharAt(level, state, x, y) === '^';
}

export function hasClimbTiles(state: GameState): boolean {
  const level = getLevel(state.levelId);
  for (let y = 0; y < level.grid.length; y++) {
    for (let x = 0; x < level.grid[0].length; x++) if (isClimbTile(level, state, x, y)) return true;
  }
  return false;
}

/* ---------------- Dựng bản đồ ---------------- */

function interactableAt(level: LevelDef, id: string, fallback: TilePoint, warnings: string[]): TilePoint {
  const it = level.interactables.find((i) => i.id === id);
  if (!it) {
    warnings.push(`Không thấy interactable "${id}" — dùng (${fallback.x},${fallback.y}).`);
    return fallback;
  }
  return it.at;
}

export function nodeAtTile(lat: Lattice, p: TilePoint): number {
  const c = tileCenterPx(p);
  return nodeIndex(lat, c.x / LATTICE_PX, c.y / LATTICE_PX);
}

function utDoorGates(state: GameState, level: LevelDef, excluded: string[], nuDoor?: TilePoint): GateSpec[] {
  const out: GateSpec[] = [];
  for (let y = 0; y < level.grid.length; y++) {
    for (let x = 0; x < level.grid[0].length; x++) {
      const k = `${x},${y}`;
      if (tileCharAt(level, state, x, y) !== 'i' || excluded.includes(k)) continue;
      const isNu = nuDoor !== undefined && nuDoor.x === x && nuDoor.y === y;
      out.push({
        at: { x, y },
        kind: 'ut_door',
        label: isNu ? `Út mở khóa buồng nữ (${k})` : `Út mở cửa sắt (${k})`,
        actionMs: isNu ? NIGHT30_FULL.unlockNuDurationMs : INTERACT_RULES.unlockIronMs,
        radiusPx: isNu ? FULL_N30.radiusPx : INTERACT_RULES.interactRadiusPx,
      });
    }
  }
  return out;
}

/** Trạng thái đêm 30 (21:00) + ô dành sẵn. `prepare` (ca kiểm / dữ liệu giả) chạy trước khi dựng lưới. */
export function buildFullSpec(prepare?: (s: GameState) => void): MapSpec {
  const warnings: string[] = [];
  const notes: string[] = [];
  const state = createInitialState(fullParams('ti_sao', 1));
  enterNight30Full(state);
  applyReservedTiles(state, 'night30', notes);
  prepare?.(state);
  const level = getLevel('full');
  const H0 = FULL_N30;
  // Mốc lấy từ FULL_NIGHT30; interactable cùng tên phải trùng (lệch → CẢNH BÁO, công cụ vẫn theo dữ liệu đêm 30).
  const sameAs = (id: string, p: TilePoint): void => {
    const it = interactableAt(level, id, p, warnings);
    if (it.x !== p.x || it.y !== p.y) warnings.push(`interactable ${id} ${p2s(it)} lệch FULL_NIGHT30 ${p2s(p)}.`);
  };
  sameAs('bars_nam', H0.window);
  sameAs('thang_xuong', H0.ladderStand);
  sameAs('grapple_anchor', H0.grappleAnchor);
  sameAs('cong_phu_k4', H0.sideGate);
  const window = H0.window;
  const ladderSpot = H0.ladderStand;
  const anchor = H0.grappleAnchor;
  const sideGate = H0.sideGate;
  const coracleSpot = FULL_DOCK_SPOTS.find((s) => s.isCoracle);
  if (!coracleSpot) warnings.push('FULL_DOCK_SPOTS không có điểm isCoracle.');
  const H = FULL_N30;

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
    { at: H.ladderDoor, kind: 'ladder', label: 'chìa xưởng', actionMs: NIGHT30_FULL.unlockWorkshopDurationMs, radiusPx: H.radiusPx },
    { at: sideGate, kind: 'side_gate', label: 'trình giấy cổng phụ', actionMs: NIGHT30_FULL.showPassDurationMs, radiusPx: H.sideGateRadiusPx },
    ...utDoorGates(state, level, H.utUnlockExcluded, H.nuDoor),
  ];
  if (!gates.some((g) => g.kind === 'ut_door' && g.at.x === H.nuDoor.x && g.at.y === H.nuDoor.y)) {
    warnings.push('Cửa buồng nữ không nằm trong danh sách cửa Út mở được.');
  }
  return {
    id: 'full',
    title: 'Bản đồ full — Đêm 30 (21:00), vị trí đầu đêm theo sim/night30Full.ts',
    state,
    lattice: buildLattice(state, gates.map((g) => g.at)),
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
    notes,
  };
}

/**
 * Trạng thái đêm 28 (21:00): lịch ô `FULL_TILE_SCHEDULE` của ngày 28 lúc 21:00 (khóa buồng, ô thoáng buồng nam mở)
 * + ô dành sẵn `when: 'always'`. Chỉ dựng lưới, không chạy mô phỏng. `unlockable` = cửa Út mở được (cổng 8000 ms).
 */
export function buildNight28Spec(unlockable: TilePoint[], prepare?: (s: GameState) => void): MapSpec {
  const warnings: string[] = [];
  const notes: string[] = [];
  const state = createInitialState(fullParams('ut_ren', 1));
  state.day = 28;
  state.clockMinutes = NIGHT_PHASE_RULES.startMinutes;
  for (const s of FULL_TILE_SCHEDULE) {
    if (s.days.includes(28) && state.clockMinutes >= s.fromMinutes && state.clockMinutes < s.toMinutes) state.tileOverrides[key(s.at)] = s.tile;
  }
  applyReservedTiles(state, 'day', notes);
  prepare?.(state);
  const level = getLevel('full');
  const gates: GateSpec[] = [];
  for (const p of unlockable) {
    const ch = tileCharAt(level, state, p.x, p.y);
    if (ch !== 'i') {
      warnings.push(`Cửa mở khóa được ${p2s(p)} lúc 21:00 ngày 28 là '${ch}', không phải cửa sắt khóa 'i'.`);
      continue;
    }
    gates.push({ at: p, kind: 'ut_door', label: `Út mở khóa ${p2s(p)}`, actionMs: INTERACT_RULES.unlockIronMs, radiusPx: INTERACT_RULES.interactRadiusPx });
  }
  return {
    id: 'night28',
    title: 'Bản đồ full — Đêm 28 (21:00), lịch ô ngày 28',
    state,
    lattice: buildLattice(state, gates.map((g) => g.at)),
    gates,
    warnings,
    notes,
  };
}

export function buildM1Spec(): MapSpec {
  const state = createInitialState(soloParams('ut_ren', 1, 'm1'));
  enterNight30M1(state);
  const level = getLevel('m1');
  const gates: GateSpec[] = [
    {
      at: M1_NIGHT30.windowTile,
      kind: 'window',
      label: 'nhấc song + qua cửa sổ',
      actionMs: NIGHT30_M1.liftBarDurationMs + NIGHT30_M1.climbWindowMs,
      radiusPx: INTERACT_RULES.interactRadiusPx,
    },
    ...utDoorGates(state, level, M1_UT_UNLOCK_EXCLUDED),
  ];
  return {
    id: 'm1',
    title: 'Bản đồ m1 — Đêm 30 rút gọn (23:40), vị trí M1_NIGHT30',
    state,
    lattice: buildLattice(state, gates.map((g) => g.at)),
    gates,
    warnings: [],
    notes: [],
  };
}

/* ---------------- Cạnh đặc biệt: Chui, Leo, dây móc ---------------- */

/** Khoảng cách (px) từ tâm hitbox tới mép gần của ô kề theo hướng (vx, vy). */
function edgeDistPx(p: { x: number; y: number }, n1x: number, n1y: number, vx: number, vy: number): number {
  if (vx === 1) return n1x * TILE - p.x;
  if (vx === -1) return p.x - (n1x + 1) * TILE;
  if (vy === 1) return n1y * TILE - p.y;
  return p.y - (n1y + 1) * TILE;
}

const DIR4: Array<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function crawlEdges(spec: MapSpec, node: number, noCrawl?: string[]): ExtraEdge[] {
  const lat = spec.lattice;
  const level = lat.level;
  const p = nodePx(lat, node);
  const tx = Math.floor(p.x / TILE);
  const ty = Math.floor(p.y / TILE);
  const out: ExtraEdge[] = [];
  for (const [vx, vy] of DIR4) {
    const n1x = tx + vx;
    const n1y = ty + vy;
    if (!tileDefAt(level, spec.state, n1x, n1y).crawl) continue;
    if (edgeDistPx(p, n1x, n1y, vx, vy) > CRAWL_RULES.entryReachPx + 1e-6) continue;
    let k = 0;
    while (k <= CRAWL_RULES.maxTiles && tileDefAt(level, spec.state, tx + (k + 1) * vx, ty + (k + 1) * vy).crawl) k++;
    if (k < 1 || k > CRAWL_RULES.maxTiles) continue;
    if (noCrawl && Array.from({ length: k }, (_, i) => `${tx + (i + 1) * vx},${ty + (i + 1) * vy}`).some((c) => noCrawl.includes(c))) continue;
    const to = nodeAtTile(lat, { x: tx + (k + 1) * vx, y: ty + (k + 1) * vy });
    if (lat.kind[to] !== 1 || lat.gateMask[to] !== 0) continue;
    out.push({ to, addMs: CRAWL_RULES.durationMs, label: `chui ô thoáng (${n1x},${n1y})` });
  }
  return out;
}

/** Leo (T-047 #20): đứng sát ô `climb`/`^`, quay mặt vào → ô đi được cách 2 ô theo hướng đó. */
export function climbEdges(spec: MapSpec, node: number): ExtraEdge[] {
  const lat = spec.lattice;
  const level = lat.level;
  const rule = climbRule();
  const p = nodePx(lat, node);
  const tx = Math.floor(p.x / TILE);
  const ty = Math.floor(p.y / TILE);
  const out: ExtraEdge[] = [];
  for (const [vx, vy] of DIR4) {
    const n1x = tx + vx;
    const n1y = ty + vy;
    if (!isClimbTile(level, spec.state, n1x, n1y)) continue;
    if (edgeDistPx(p, n1x, n1y, vx, vy) > rule.reachPx + 1e-6) continue;
    const dest = { x: tx + 2 * vx, y: ty + 2 * vy };
    if (tileDefAt(level, spec.state, dest.x, dest.y).solid) continue;
    const to = nodeAtTile(lat, dest);
    if (lat.kind[to] !== 1 || lat.gateMask[to] !== 0) continue;
    out.push({ to, addMs: rule.ms, label: `leo mép mái (${n1x},${n1y})` });
  }
  return out;
}

/* ---------------- Tìm đường + tính giờ thật ---------------- */

function search(spec: MapSpec, tr: Traveler, isGoal: (node: number) => boolean, opened: Set<number>): SearchResult {
  const lat = spec.lattice;
  const canCrawl = CHARACTERS[tr.actor].canCrawl;
  const canClimb = tr.allowClimb ?? CHARACTERS[tr.actor].canClimb;
  const grapple = spec.grapple;
  const anchorPx = grapple ? tileCenterPx(grapple.anchor) : null;
  const landing = grapple ? nodeAtTile(lat, grapple.landing) : -1;
  const allowGrapple = grapple && (tr.exit === 'mai' || tr.exit === 'any');
  const speed = tr.pace === 'walk' ? CHARACTERS[tr.actor].walkSpeed / 1000 : sustainedSpeedPxPerMs(tr.actor);
  return searchPath({
    lattice: lat,
    start: tr.startNode,
    speedPxPerMs: speed,
    isGoal,
    onGate: (gi, t) => {
      if (opened.has(gi)) return t;
      const g = spec.gates[gi];
      if (g.kind === 'side_gate' && !(tr.exit === 'cong_phu' || tr.exit === 'any')) return null;
      if (g.kind !== 'ut_door' || tr.actor === 'ut_ren' || tr.utDoorAsAction) return t + g.actionMs;
      const ready = tr.utReadyAt.get(gi);
      return ready === undefined ? null : Math.max(t, ready);
    },
    extraEdges: (u) => {
      const out = canCrawl ? crawlEdges(spec, u, tr.noCrawlTiles) : [];
      if (canClimb) out.push(...climbEdges(spec, u));
      if (allowGrapple && anchorPx) {
        const p = nodePx(lat, u);
        if (Math.hypot(p.x - anchorPx.x, p.y - anchorPx.y) <= grapple.radiusPx + 1e-6 && u !== landing) {
          out.push({ to: landing, addMs: tr.grappleMs ?? grapple.ms, label: tr.grappleMs !== undefined ? 'xuống dây (đã có người móc)' : grapple.label });
        }
      }
      return out;
    },
  });
}

type PlanRec = PathStep | { kind: 'mark'; label: string };

/** Tính lại thời gian THẬT dọc chuỗi bước: luật thể lực theo tick (hoặc đi thường), thao tác, chờ Út; cửa mở rồi thì thôi tính. */
function evaluate(spec: MapSpec, tr: Traveler, steps: PlanRec[], walkPx: number, endNode: number): RouteResult {
  const st: StaminaState = freshStamina();
  const cfg = CHARACTERS[tr.actor];
  const opened = new Set<number>();
  const marks: Record<string, number> = {};
  const edgeLabels: string[] = [];
  let now = 0;
  let moveMs = 0;
  let pendingPx = 0;
  const actions: Leg[] = [];
  const waits: Leg[] = [];
  const flush = (): void => {
    if (pendingPx <= 0) return;
    const ms = tr.pace === 'walk' ? (pendingPx / cfg.walkSpeed) * 1000 : travelMs(tr.actor, pendingPx, st);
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
  for (const s of steps) {
    if (s.kind === 'start') continue;
    if (s.kind === 'mark') {
      flush();
      marks[s.label] = now;
      continue;
    }
    if (s.kind === 'edge') {
      edgeLabels.push(s.label);
      doAction(s.label, s.addMs);
      continue;
    }
    for (const gi of s.gatesEntered) {
      if (opened.has(gi)) continue;
      opened.add(gi);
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
          waits.push({ label: `chờ ${g.label}`, ms: w });
        }
      }
    }
    pendingPx += s.distPx;
  }
  flush();
  return { ok: true, walkPx, moveMs, actions, waits, totalMs: now, marks, endNode, edgeLabels };
}

/** Một bước kế hoạch nhiều chặng. */
export type PlanStep =
  | { kind: 'go'; label: string; goal: (node: number) => boolean; tr?: Partial<Traveler> }
  | { kind: 'act'; label: string; ms: number }
  | { kind: 'edge'; label: string; pick: (from: number) => ExtraEdge | null }
  | { kind: 'mark'; label: string };

/** Chạy kế hoạch nhiều chặng, thời gian (thể lực, cửa đã mở) tính liền mạch qua các chặng. */
export function runPlan(spec: MapSpec, tr: Traveler, plan: PlanStep[]): RouteResult {
  const steps: PlanRec[] = [{ kind: 'start', node: tr.startNode }];
  const opened = new Set<number>();
  let node = tr.startNode;
  let walkPx = 0;
  for (const p of plan) {
    if (p.kind === 'go') {
      const res = search(spec, { ...tr, ...p.tr, startNode: node }, p.goal, opened);
      if (!res.found) return FAIL_ROUTE(`không tới được: ${p.label}`);
      for (const s of res.steps) {
        if (s.kind === 'start') continue;
        if (s.kind === 'walk') for (const gi of s.gatesEntered) opened.add(gi);
        steps.push(s);
      }
      walkPx += res.walkPx;
      node = res.goal;
    } else if (p.kind === 'act') {
      steps.push({ kind: 'edge', node, addMs: p.ms, label: p.label });
    } else if (p.kind === 'edge') {
      const e = p.pick(node);
      if (!e) return FAIL_ROUTE(`không có cạnh: ${p.label}`);
      steps.push({ kind: 'edge', node: e.to, addMs: e.addMs, label: e.label });
      node = e.to;
    } else {
      steps.push(p);
    }
  }
  return evaluate(spec, tr, steps, walkPx, node);
}

export function routeToGoal(spec: MapSpec, tr: Traveler, isGoal: (n: number) => boolean, finalAction?: Leg): RouteResult {
  const plan: PlanStep[] = [{ kind: 'go', label: 'đích', goal: isGoal }];
  if (finalAction) plan.push({ kind: 'act', label: finalAction.label, ms: finalAction.ms });
  return runPlan(spec, tr, plan);
}

export function nearTile(spec: MapSpec, p: TilePoint, radiusPx: number, extra?: (node: number) => boolean): (node: number) => boolean {
  const lat = spec.lattice;
  const c = tileCenterPx(p);
  return (node) => {
    const q = nodePx(lat, node);
    return Math.hypot(q.x - c.x, q.y - c.y) <= radiusPx + 1e-6 && (!extra || extra(node));
  };
}

/** Điểm lưới nằm TRONG ô `p` (tâm hitbox thuộc ô). */
export function onTile(spec: MapSpec, p: TilePoint): (node: number) => boolean {
  const lat = spec.lattice;
  return (node) => {
    const q = nodePx(lat, node);
    return Math.floor(q.x / TILE) === p.x && Math.floor(q.y / TILE) === p.y;
  };
}

export function inZone(spec: MapSpec, pred: (zoneId: string, area: string) => boolean): (node: number) => boolean {
  const lat = spec.lattice;
  return (node) => {
    const q = nodePx(lat, node);
    const z = findZoneAtPx(lat.level, q.x, q.y);
    return z !== undefined && pred(z.id, z.area);
  };
}

function zoneIdOfNode(spec: MapSpec, node: number): string | undefined {
  const q = nodePx(spec.lattice, node);
  return findZoneAtPx(spec.lattice.level, q.x, q.y)?.id;
}

export function tileNode(spec: MapSpec, p: TilePoint): number {
  const c = tileCenterPx(p);
  return snapToLattice(spec.lattice, c.x, c.y);
}

/** Lúc sớm nhất Út mở xong từng cửa ut_door (giờ thật, ms). */
export function computeUtReadyAt(spec: MapSpec, utStart: number): Map<number, number> {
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

export function actorStartNode(spec: MapSpec, actor: ActorId): number {
  const a = spec.state.actors[actor];
  return snapToLattice(spec.lattice, a.x, a.y);
}

/* ---------------- (a) Cận trên D5 ---------------- */

export interface UpperBoundRow {
  actor: ActorId;
  exit: 'mai' | 'cong_phu';
  route: RouteResult;
}

export interface UpperBoundReport {
  start: TilePoint;
  limitMs: number;
  rows: UpperBoundRow[];
  maxRow: UpperBoundRow | null;
  check: Check;
  warnings: string[];
  notes: string[];
}

/** Ô đứng ngoài cửa sổ buồng nam (song đã nhấc): phía ngoài song của `hand_cua_so_nam`. */
export function outsideWindowTile(): TilePoint {
  return FULL_BAR_HANDOFFS.find((h) => h.id === 'hand_cua_so_nam')?.sideB ?? { x: 16, y: 17 };
}

/**
 * (a) D5: mỗi nhân vật × mỗi đường ra, đồ đủ cho đường đó, từ ô ngoài cửa sổ (song đã nhấc) tới lúc lên xong thúng.
 * Cửa sắt Út mở: tính như Út đứng đó mở (+8000 ms, "mở cổng song sân sau 8000 (Út)" của D5). Yêu cầu mọi giá trị ≤ 60 s.
 */
export function measureUpperBound(spec: MapSpec = buildFullSpec()): UpperBoundReport {
  const start = outsideWindowTile();
  const startNode = tileNode(spec, start);
  const rows: UpperBoundRow[] = [];
  for (const actor of ACTORS) {
    for (const exit of ['mai', 'cong_phu'] as const) {
      const route =
        startNode < 0 || !spec.coracle
          ? FAIL_ROUTE(startNode < 0 ? 'ô xuất phát đặc' : 'không có thúng')
          : routeToGoal(
              spec,
              { actor, startNode, exit, utReadyAt: new Map(), utDoorAsAction: true },
              nearTile(spec, spec.coracle.at, spec.coracle.radiusPx),
              { label: 'lên thúng', ms: spec.coracle.boardMs }
            );
      rows.push({ actor, exit, route });
    }
  }
  const maxRow = rows.reduce<UpperBoundRow | null>((m, r) => (m === null || r.route.totalMs > m.route.totalMs ? r : m), null);
  const bad = rows.filter((r) => !r.route.ok || r.route.totalMs > CRITERIA.upperBoundMs);
  return {
    start,
    limitMs: CRITERIA.upperBoundMs,
    rows,
    maxRow,
    check: {
      id: 'a-upper-bound-60s',
      ok: rows.length > 0 && bad.length === 0,
      detail: bad.length
        ? bad.map((r) => `${CHARACTERS[r.actor].name}/${r.exit}: ${r.route.ok ? `${s1(r.route.totalMs)} s` : r.route.reason}`).join('; ')
        : `lớn nhất ${maxRow ? s1(maxRow.route.totalMs) : '—'} s`,
    },
    warnings: spec.warnings,
    notes: spec.notes,
  };
}

/* ---------------- (b) Đường A khứ hồi (D15) ---------------- */

export interface PathAReport {
  route: RouteResult;
  order: string[];
  budgetMs: number;
  check: Check;
  warnings: string[];
}

export function measurePathA(prepare?: (s: GameState) => void): PathAReport {
  const spec = buildNight28Spec([], prepare);
  const warnings = [...spec.warnings];
  const data = FULL_NIGHT_PATH_A;
  const budgetMs = data.roundTripBudgetMs ?? CRITERIA.pathABudgetFallbackMs;
  const level = getLevel('full');
  for (const vt of data.crawlTiles) {
    if (!tileDefAt(level, spec.state, vt.x, vt.y).crawl) warnings.push(`Ô chui Đường A ${p2s(vt)} đêm 28 là '${tileCharAt(level, spec.state, vt.x, vt.y)}', không phải ô thoáng.`);
  }
  const picks = data.pickupIds.map((id) => ({ id, at: interactableAt(level, id, data.bedStart, warnings) }));
  const startNode = tileNode(spec, data.bedStart);
  let best: { route: RouteResult; order: string[] } | null = null;
  for (const order of picks.length === 2 ? [picks, [picks[1], picks[0]]] : [picks]) {
    const plan: PlanStep[] = [];
    for (const p of order) {
      plan.push({ kind: 'go', label: `tới ${p.id}`, goal: nearTile(spec, p.at, INTERACT_RULES.interactRadiusPx) });
      plan.push({ kind: 'act', label: `nhặt ${p.id}`, ms: INTERACT_RULES.pickupMs });
    }
    plan.push({ kind: 'go', label: 'về chỗ nằm', goal: onTile(spec, data.bedStart) });
    const route = runPlan(spec, { actor: 'ti_sao', startNode, exit: 'none', utReadyAt: new Map() }, plan);
    if (!best || route.totalMs < best.route.totalMs) best = { route, order: order.map((p) => p.id) };
  }
  const route = best ? best.route : FAIL_ROUTE('không có điểm nhặt');
  return {
    route,
    order: best ? best.order : [],
    budgetMs,
    check: {
      id: 'b-path-a-round-trip',
      ok: route.ok && route.totalMs <= budgetMs,
      detail: route.ok ? `${s1(route.totalMs)} s / ${budgetMs / 1000} s` : route.reason ?? 'không tới được',
    },
    warnings,
  };
}

/* ---------------- (c) Út tới ngoài cửa sổ ở đêm 30 ---------------- */

export interface UtWindowReport {
  viaYard: RouteResult;
  viaRoofEdge: RouteResult | null;
  note?: string;
}

/** Điểm hợp lệ cho bước "leo về phía `wantZones`": từ `node` có cạnh Leo đáp vào một trong các khu đó. */
function climbToward(spec: MapSpec, wantZones: (z: string | undefined) => boolean): (node: number) => ExtraEdge | null {
  return (node) => climbEdges(spec, node).find((e) => wantZones(zoneIdOfNode(spec, e.to))) ?? null;
}

export function measureUtToWindow(spec: MapSpec = buildFullSpec()): UtWindowReport {
  const win = spec.gates.find((g) => g.kind === 'window');
  if (!win) return { viaYard: FAIL_ROUTE('không có cửa sổ'), viaRoofEdge: null };
  const outside = nearTile(spec, win.at, win.radiusPx, inZone(spec, (id) => id !== 'buong_nam'));
  const tr: Traveler = { actor: 'ut_ren', startNode: actorStartNode(spec, 'ut_ren'), exit: 'any', utReadyAt: new Map() };
  const viaYard = routeToGoal(spec, { ...tr, allowClimb: false }, outside);
  if (!hasClimbTiles(spec.state)) return { viaYard, viaRoofEdge: null, note: 'chưa có ô `^` trong dữ liệu' };
  const toRoof = climbToward(spec, (z) => z === 'mai_thap');
  const viaRoofEdge = runPlan(spec, tr, [
    { kind: 'go', label: 'tới ô đứng leo (hành lang)', goal: (n) => toRoof(n) !== null },
    { kind: 'edge', label: 'leo mép mái', pick: toRoof },
    { kind: 'go', label: 'tới ngoài cửa sổ', goal: outside },
  ]);
  return { viaYard, viaRoofEdge };
}

/* ---------------- (e) Đường B khứ hồi (D26) ---------------- */

export interface RouteBReport {
  /** Loang từ chỗ nằm (cửa mở khóa được coi là qua được, Leo `^`): các khu chạm tới và các ô tràn ra ngoài vùng cho phép. */
  reach?: { zones: string[]; overflowTiles: string[]; allowed: string[] };
  status: 'ok' | 'missing';
  missing: string[];
  warnings: string[];
  notes: string[];
  frameMs: number;
  budgetMs: number;
  climbMs: number;
  climbSource: string;
  roundTrip?: RouteResult;
  oneWayMs?: number;
  windowLeftMs?: number;
  yardRoundTrip?: RouteResult;
  yardOneWayMs?: number;
  checks: Check[];
}

/**
 * Khung của Út = từ lúc HẾT lần rọi buồng nữ thứ nhất tới lúc BẮT ĐẦU lần thứ hai (GDD v2.2 §5.2, spec D26-b: giây 11 → 56 = 45 s;
 * phải qua ô cửa vào buồng trước giây 56). Tính từ lịch rọi `NIGHT_PHASE_RULES.nightLampSweep`.
 */
export function utNightFrameMs(): number {
  const lamp = NIGHT_PHASE_RULES.nightLampSweep;
  const nu = lamp.sweeps.filter((s) => s.dorm === 'buong_nu').map((s) => s.atSec).sort((a, b) => a - b);
  return nu.length >= 2 ? nu[1] * 1000 - (nu[0] * 1000 + lamp.durationMs) : 0;
}

/** Vùng Út tới được ban đêm 28–29 khi không có `FULL_NIGHT_PATH_B.reachableZones` (D26 ý 2b). */
const NIGHT_REACHABLE_ZONES_DEFAULT = ['buong_nu', 'hanh_lang_buong', 'mai_thap', 'san_trong'];

function hitboxFreeAtTile(spec: MapSpec, p: TilePoint): boolean {
  const n = nodeAtTile(spec.lattice, p);
  return n >= 0 && spec.lattice.kind[n] === 1;
}

/** (e). `data = null` = coi như chưa có dữ liệu (ca kiểm); bỏ trống = đọc `FULL_NIGHT_PATH_B` thật. */
export function measureRouteB(dataIn?: PathBData | null, prepare?: (s: GameState) => void): RouteBReport {
  const data = dataIn === undefined ? dataPathB() : dataIn ?? undefined;
  const rule = climbRule();
  const base: RouteBReport = {
    status: 'missing',
    missing: [],
    warnings: [],
    notes: [],
    frameMs: utNightFrameMs(),
    budgetMs: data?.roundTripBudgetMs ?? CRITERIA.pathBBudgetFallbackMs,
    climbMs: rule.ms,
    climbSource: rule.source,
    checks: [],
  };
  const unlockable = ptList(data?.unlockable) ?? [FULL_N30.nuDoor];
  const spec = buildNight28Spec(unlockable, prepare);
  base.warnings.push(...spec.warnings);
  base.notes.push(...spec.notes);
  if (!hasClimbTiles(spec.state)) base.missing.push('ô `^` (FULL_RESERVED_TILES mai_noi_*.onTile — T-036b #22; tiles.ts `^` — T-047 #20)');
  if (!data) base.missing.push('FULL_NIGHT_PATH_B (T-036b #23)');
  const ring = ptList(data?.windowRing);
  if (data && (!ring || ring.length === 0)) base.missing.push('FULL_NIGHT_PATH_B.windowRing');
  if (data && !ptList(data.unlockable)) base.missing.push('FULL_NIGHT_PATH_B.unlockable');
  if (base.missing.length > 0 || !ring) return base;
  base.status = 'ok';

  // Ô đứng leo (T-036b #23): hitbox 10×6 không chạm ô đặc, kề một ô `^`.
  const level = getLevel('full');
  const standBad: string[] = [];
  for (const [label, list] of [
    ['hành lang', ptList(data?.climbStandCorridor)],
    ['mái', ptList(data?.climbStandRoof)],
  ] as const) {
    if (!list) {
      base.warnings.push(`FULL_NIGHT_PATH_B thiếu ô đứng leo phía ${label} (climbStand${label === 'mái' ? 'Roof' : 'Corridor'}).`);
      continue;
    }
    for (const p of list) {
      const nextToClimb = DIR4.some(([vx, vy]) => isClimbTile(level, spec.state, p.x + vx, p.y + vy));
      if (!hitboxFreeAtTile(spec, p) || !nextToClimb) standBad.push(`${label} ${p2s(p)}${nextToClimb ? ' chạm ô đặc' : ' không kề ô `^`'}`);
    }
  }
  base.checks.push({ id: 'e-climb-stand-tiles', ok: standBad.length === 0, detail: standBad.length ? standBad.join('; ') : 'mọi ô đứng leo đứng được, kề `^`' });

  const ringKeys = new Set(ring.map(key));
  const inRing = (n: number): boolean => {
    const q = nodePx(spec.lattice, n);
    return ringKeys.has(`${Math.floor(q.x / TILE)},${Math.floor(q.y / TILE)}`);
  };
  const ringZones = new Set(ring.map((p) => findZoneAtPx(level, tileCenterPx(p).x, tileCenterPx(p).y)?.id));
  const toRing = climbToward(spec, (z) => ringZones.has(z));
  const fromRing = climbToward(spec, (z) => !ringZones.has(z));
  const bed = isPt(data?.bedStart) ? data.bedStart : FULL_BED_SPOTS.ut_ren;
  const bedNode = tileNode(spec, bed);
  const tr: Traveler = { actor: 'ut_ren', startNode: bedNode, exit: 'none', utReadyAt: new Map(), pace: 'walk' };
  const roundTrip = runPlan(spec, tr, [
    { kind: 'go', label: 'tới ô đứng leo (hành lang)', goal: (n) => toRing(n) !== null },
    { kind: 'edge', label: 'leo lên mái', pick: toRing },
    { kind: 'go', label: 'tới vòng cửa sổ', goal: inRing },
    { kind: 'mark', label: 'cửa sổ' },
    { kind: 'go', label: 'tới ô đứng leo (mái)', goal: (n) => fromRing(n) !== null },
    { kind: 'edge', label: 'leo xuống hành lang', pick: fromRing },
    { kind: 'go', label: 'về chỗ nằm', goal: onTile(spec, bed) },
  ]);
  base.roundTrip = roundTrip;
  if (roundTrip.ok) {
    base.oneWayMs = roundTrip.marks['cửa sổ'];
    base.windowLeftMs = base.frameMs - roundTrip.totalMs;
  }
  const yard = runPlan(spec, { ...tr, allowClimb: false }, [
    { kind: 'go', label: 'tới vòng cửa sổ (qua sân)', goal: inRing },
    { kind: 'mark', label: 'cửa sổ' },
    { kind: 'go', label: 'về chỗ nằm', goal: onTile(spec, bed) },
  ]);
  base.yardRoundTrip = yard;
  if (yard.ok) base.yardOneWayMs = yard.marks['cửa sổ'];
  // D26 ý 2b, T-036b #23 (D26-a): hai cửa gỗ (40,18), (40,28) đóng ban đêm → Út chỉ tới được 4 khu. Loang từ chỗ nằm,
  // cửa `unlockable` coi như đã mở, ô `^` qua bằng Leo. Ô không thuộc khu nào chỉ được là ô cửa / song.
  const allowed: string[] = Array.isArray(data?.reachableZones) ? [...(data?.reachableZones ?? [])] : NIGHT_REACHABLE_ZONES_DEFAULT;
  const seen = floodFill(spec, bedNode, false, [], { passGates: true, climb: true });
  const zonesHit = new Set<string>();
  const overflow = new Set<string>();
  for (let n = 0; n < seen.length; n++) {
    if (!seen[n]) continue;
    const q = nodePx(spec.lattice, n);
    const z = findZoneAtPx(level, q.x, q.y)?.id;
    const tx = Math.floor(q.x / TILE);
    const ty = Math.floor(q.y / TILE);
    if (z !== undefined) zonesHit.add(z);
    const doorLike = 'DdIi='.includes(tileCharAt(level, spec.state, tx, ty));
    if (z === undefined ? !doorLike : !allowed.includes(z)) overflow.add(`(${tx},${ty})${z ? ' ' + z : ''}`);
  }
  base.reach = { zones: [...zonesHit].sort(), overflowTiles: [...overflow], allowed };
  base.checks.push({
    id: 'e-night-reachable-zones',
    ok: overflow.size === 0,
    detail: overflow.size
      ? `Út ra ngoài vùng đêm (${allowed.join(', ')}): ${[...overflow].slice(0, 12).join(' ')}${overflow.size > 12 ? ` … (${overflow.size} ô)` : ''}`
      : `chỉ tới ${[...zonesHit].sort().join(', ')} (cửa (40,18), (40,28) đóng ban đêm)`,
  });
  base.checks.unshift({
    id: 'e-route-b-round-trip',
    ok: roundTrip.ok && roundTrip.totalMs <= base.budgetMs,
    detail: roundTrip.ok
      ? `khứ hồi ${s1(roundTrip.totalMs)} s / ${base.budgetMs / 1000} s, còn ${s1((base.windowLeftMs ?? 0))} s ở cửa sổ`
      : roundTrip.reason ?? 'không đi được',
  });
  return base;
}

/* ---------------- (f) Đường vòng lỗ rào (D27) ---------------- */

export interface FenceReport {
  status: 'ok' | 'missing';
  missing: string[];
  warnings: string[];
  notes: string[];
  hole?: TilePoint;
  holdMs: number;
  /** Cảnh dùng để đo = bản 4 khung dài nhất ở nhịp tự sang (spec D27 ý 4, GDD v2.1 §6.3). */
  sceneMs: number;
  scene: FenceSceneTiming;
  timingSource: string;
  direct?: RouteResult;
  detour?: RouteResult;
  extraMs?: number;
  total?: RouteResult;
  safeWindow?: { guardUid: string; periodMs: number; longestSafeMs: number; alwaysSafe: boolean };
  deadEnd?: { nodes: number; leaks: string[] };
  checks: Check[];
}

/** Ô bắt đầu của đường thẳng và đích "cửa xưởng" (D27 / T-035 #4b (f)). */
export const FENCE_DIRECT_FROM: TilePoint = { x: 20, y: 20 };
export const FENCE_DIRECT_TO: TilePoint = { x: 40, y: 18 };

export interface FenceSceneTiming {
  /** Biến thể dài nhất (có khung chỉ thúng), nhịp tự sang. */
  longestMs: number;
  longestVariant: string;
  longestFrames: number[];
  /** Biến thể ngắn nhất (3 khung, thúng đã đánh dấu), nhịp tự sang. */
  shortestMs: number;
  shortestVariant: string;
  /** Bấm E sang sớm nhanh nhất: 3 khung / 4 khung × fenceMeetAdvanceMinMs. */
  skipMs3: number;
  skipMs4: number;
}

/**
 * Thời lượng cảnh gặp mạ tính TỪ CHỮ (GDD v2.1 §6.3 sửa đợt 12, spec D27 ý 4): khung = opening[v], reply[v], boatHint (nếu thúng
 * chưa đánh dấu), farewell; mỗi khung max(fenceMeetFrameMinMs, số ký tự × fenceMeetMsPerChar). Đếm ký tự theo điểm mã Unicode của `text`.
 */
export function fenceSceneTiming(): FenceSceneTiming {
  const n = NIGHT30_FULL;
  const sc = FENCE_HOLE_STORY.scene;
  const frame = (t: string): number => Math.max(n.fenceMeetFrameMinMs, Array.from(t).length * n.fenceMeetMsPerChar);
  const variants = Object.keys(sc.opening) as Array<keyof typeof sc.opening>;
  let longest = { ms: -1, v: '', frames: [] as number[] };
  let shortest = { ms: Infinity, v: '' };
  for (const v of variants) {
    const base = [frame(sc.opening[v].text), frame(sc.reply[v].text)];
    const four = [...base, frame(sc.boatHint.text), frame(sc.farewell.text)];
    const three = [...base, frame(sc.farewell.text)];
    const ms4 = four.reduce((x, y) => x + y, 0);
    const ms3 = three.reduce((x, y) => x + y, 0);
    if (ms4 > longest.ms) longest = { ms: ms4, v, frames: four };
    if (ms3 < shortest.ms) shortest = { ms: ms3, v };
  }
  return {
    longestMs: longest.ms,
    longestVariant: longest.v,
    longestFrames: longest.frames,
    shortestMs: shortest.ms,
    shortestVariant: shortest.v,
    skipMs3: 3 * n.fenceMeetAdvanceMinMs,
    skipMs4: 4 * n.fenceMeetAdvanceMinMs,
  };
}

function fenceTiming(): { holdMs: number; sceneMs: number; scene: FenceSceneTiming; source: string } {
  const scene = fenceSceneTiming();
  return {
    holdMs: NIGHT30_FULL.fenceMeetHoldMs,
    sceneMs: scene.longestMs,
    scene,
    source: `night30.ts + FENCE_HOLE_STORY: bản 4 khung dài nhất "${scene.longestVariant}" tự sang ${scene.longestFrames.map((m) => s1(m)).join(' + ')} s`,
  };
}

/** Lính sân đêm 30, Cảnh giác 0, chạy engine thật không lệnh: đoạn liên tục dài nhất lính ở ngoài `radiusPx` của ô. */
function yardGuardSafeWindow(
  at: TilePoint,
  radiusPx: number,
  prepare: ((s: GameState) => void) | undefined,
  warnings: string[]
): FenceReport['safeWindow'] {
  const state = createInitialState(fullParams('ti_sao', 1));
  enterNight30Full(state);
  applyReservedTiles(state, 'night30', []);
  prepare?.(state);
  state.canhGiac = 0;
  const guard = state.enemies.find((e) => e.patrolId === YARD_ROUTE_ID);
  if (!guard) {
    warnings.push(`Đêm 30 không có lính đi lộ trình ${YARD_ROUTE_ID}.`);
    return undefined;
  }
  const c = tileCenterPx(at);
  const loopStarts: number[] = [];
  const safe: boolean[] = [];
  let prevWp = guard.waypointIndex;
  let disturbed = false;
  const maxTicks = 4000;
  for (let i = 0; i < maxTicks && loopStarts.length < 3; i++) {
    stepSimulation(state, []);
    const g = state.enemies.find((e) => e.uid === guard.uid);
    if (!g) break;
    if (g.alertState !== 'idle' && g.alertState !== 'pause') disturbed = true;
    if (g.waypointIndex === 0 && prevWp !== 0) loopStarts.push(safe.length);
    prevWp = g.waypointIndex;
    safe.push(Math.hypot(g.x - c.x, g.y - c.y) > radiusPx);
  }
  if (disturbed) warnings.push(`Lính ${guard.uid} rời lộ trình (đi xem/đuổi) trong lúc đo cửa sổ an toàn — số đo có thể sai.`);
  if (loopStarts.length < 3) {
    warnings.push(`Lính ${guard.uid} không đi đủ 2 vòng trong ${maxTicks} tick.`);
    return undefined;
  }
  const window = safe.slice(loopStarts[0], loopStarts[2]);
  const periodTicks = loopStarts[1] - loopStarts[0];
  let best = 0;
  let run = 0;
  for (const s of window) {
    run = s ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const alwaysSafe = window.every((s) => s);
  return { guardUid: guard.uid, periodMs: periodTicks * 50, longestSafeMs: Math.min(best, periodTicks) * 50, alwaysSafe };
}

/** Tràn lưới (8 hướng + chui; Leo và qua cổng nếu bật) từ `start`, bỏ các ô thoáng `noCrawl`. */
function floodFill(spec: MapSpec, start: number, canCrawl: boolean, noCrawl: string[], opts: { passGates?: boolean; climb?: boolean } = {}): Uint8Array {
  const lat = spec.lattice;
  const seen = new Uint8Array(lat.kind.length);
  if (start < 0 || lat.kind[start] !== 1) return seen;
  const queue: number[] = [start];
  seen[start] = 1;
  const free = (n: number): boolean => lat.kind[n] === 1 && (opts.passGates === true || lat.gateMask[n] === 0);
  while (queue.length > 0) {
    const u = queue.pop() as number;
    const col = u % lat.cols;
    const row = (u - col) / lat.cols;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const c2 = col + dc;
        const r2 = row + dr;
        if (c2 < 0 || r2 < 0 || c2 >= lat.cols || r2 >= lat.rows) continue;
        const v = r2 * lat.cols + c2;
        if (seen[v] || !free(v)) continue;
        if (dc !== 0 && dr !== 0 && !free(row * lat.cols + c2)) continue;
        seen[v] = 1;
        queue.push(v);
      }
    }
    const special = [...(canCrawl ? crawlEdges(spec, u, noCrawl) : []), ...(opts.climb ? climbEdges(spec, u) : [])];
    {
      for (const e of special) {
        if (!seen[e.to]) {
          seen[e.to] = 1;
          queue.push(e.to);
        }
      }
    }
  }
  return seen;
}

/**
 * (f). `dataIn = null` = coi như chưa có dữ liệu; `reserved` / `prepareIn` chỉ để ca kiểm dựng dữ liệu giả (t035.test.ts);
 * mặc định đọc `levelsFull.ts`.
 */
export function measureFence(
  dataIn?: FenceLaneData | null,
  prepareIn?: (s: GameState) => void,
  reserved: ReservedTileRow[] = reservedRows()
): FenceReport {
  const data = dataIn === undefined ? dataFenceLane() : dataIn ?? undefined;
  const timing = fenceTiming();
  const rep: FenceReport = {
    status: 'missing',
    missing: [],
    warnings: [],
    notes: [],
    holdMs: timing.holdMs,
    sceneMs: timing.sceneMs,
    scene: timing.scene,
    timingSource: timing.source,
    checks: [],
  };
  const holeId = typeof data?.holeId === 'string' ? data.holeId : 'lo_rao_cho';
  const laneZone = typeof data?.zoneId === 'string' ? data.zoneId : 'ngo_cho';
  const row = reserved.find((r) => r.id === holeId);
  if (!row) rep.missing.push(`FULL_RESERVED_TILES ${holeId}`);
  else if (row.onTile !== 'V' || row.when !== 'night30') rep.missing.push(`FULL_RESERVED_TILES ${holeId}.onTile = 'V', when = 'night30' (T-036b #22)`);
  if (!data) rep.missing.push('FULL_FENCE_LANE (T-036b #24)');
  else if (!isPt(data.meetStand)) rep.missing.push('FULL_FENCE_LANE.meetStand');
  if (rep.missing.length > 0 || !row || !data || !isPt(data.meetStand)) return rep;
  rep.status = 'ok';
  const hole = row.at;
  rep.hole = hole;
  const meetStand = data.meetStand;
  const prepare = (s: GameState): void => {
    s.tileOverrides[key(hole)] = 'V';
    prepareIn?.(s);
  };

  const spec = buildFullSpec(prepare);
  rep.warnings.push(...spec.warnings);
  rep.notes.push(...spec.notes);
  const level = getLevel('full');
  if (!tileDefAt(level, spec.state, hole.x, hole.y).crawl) rep.warnings.push(`Ô lỗ rào ${p2s(hole)} đêm 30 là '${tileCharAt(level, spec.state, hole.x, hole.y)}', không phải ô thoáng.`);
  if (hole.y !== 33 || hole.x < 36 || hole.x > 39) rep.warnings.push(`Ô lỗ rào ${p2s(hole)} ngoài vị trí D27 (x 36..39, y 33).`);

  // Ô đứng, bán kính gặp mạ.
  const standIssues: string[] = [];
  for (const [label, p] of [
    ['phía sân', data.standYard],
    ['phía ngõ', data.standLane],
  ] as const) {
    if (!isPt(p)) {
      rep.warnings.push(`FULL_FENCE_LANE thiếu ô đứng chui ${label}.`);
      continue;
    }
    const adj = Math.abs(p.x - hole.x) + Math.abs(p.y - hole.y) === 1;
    if (!hitboxFreeAtTile(spec, p) || !adj) standIssues.push(`${label} ${p2s(p)}${adj ? ' chạm ô đặc' : ' không kề ô lỗ rào'}`);
  }
  if (!hitboxFreeAtTile(spec, meetStand)) standIssues.push(`meetStand ${p2s(meetStand)} chạm ô đặc`);
  if (isPt(data.meetAt)) {
    const a = tileCenterPx(meetStand);
    const b = tileCenterPx(data.meetAt);
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > CRITERIA.fenceMeetRadiusPx + 1e-6) standIssues.push(`meetStand cách meetAt ${d.toFixed(1)} px > ${CRITERIA.fenceMeetRadiusPx}`);
  } else rep.warnings.push('FULL_FENCE_LANE thiếu meetAt (chỗ mạ đứng).');
  rep.checks.push({ id: 'f-stand-tiles', ok: standIssues.length === 0, detail: standIssues.length ? standIssues.join('; ') : 'ô đứng chui, ô gặp mạ hợp lệ' });

  // Đường thẳng và đường vòng (Tí, tốc nhanh nhất hợp lệ D5).
  const ti: Traveler = { actor: 'ti_sao', startNode: tileNode(spec, FENCE_DIRECT_FROM), exit: 'mai', utReadyAt: new Map(), utDoorAsAction: true };
  const meetPlan: PlanStep[] = [
    { kind: 'go', label: 'tới chỗ gặp mạ', goal: onTile(spec, meetStand) },
    { kind: 'act', label: 'giữ E gặp mạ', ms: timing.holdMs },
    { kind: 'act', label: 'cảnh gặp mạ', ms: timing.sceneMs },
  ];
  const direct = runPlan(spec, ti, [{ kind: 'go', label: 'tới cửa xưởng', goal: onTile(spec, FENCE_DIRECT_TO) }]);
  const detour = runPlan(spec, ti, [...meetPlan, { kind: 'go', label: 'tới cửa xưởng', goal: onTile(spec, FENCE_DIRECT_TO) }]);
  rep.direct = direct;
  rep.detour = detour;
  const holeLabel = `chui ô thoáng (${hole.x},${hole.y})`;
  const holeCrawls = detour.edgeLabels.filter((l) => l === holeLabel).length;
  if (direct.ok && detour.ok) {
    rep.extraMs = detour.totalMs - direct.totalMs;
    const ok = rep.extraMs >= CRITERIA.fenceExtraMinMs && rep.extraMs <= CRITERIA.fenceExtraMaxMs;
    rep.checks.push({
      id: 'f-detour-extra-25-40s',
      ok,
      detail: `vòng ${s1(detour.totalMs)} s − thẳng ${s1(direct.totalMs)} s = ${s1(rep.extraMs)} s (cần ${CRITERIA.fenceExtraMinMs / 1000}–${CRITERIA.fenceExtraMaxMs / 1000} s)`,
    });
  } else {
    rep.checks.push({ id: 'f-detour-extra-25-40s', ok: false, detail: `thẳng: ${direct.reason ?? 'ok'} · vòng: ${detour.reason ?? 'ok'}` });
  }
  rep.checks.push({
    id: 'f-detour-via-hole',
    ok: detour.ok && holeCrawls === 2,
    detail: detour.ok ? `chui lỗ rào ${holeCrawls} lần (cần 2: ra và về)` : 'không đi được',
  });

  // Tổng: Tí đi mái kèm đường vòng, từ ô ngoài cửa sổ tới lúc lên thúng; người khác đã móc dây.
  if (spec.coracle) {
    const total = runPlan(spec, { ...ti, startNode: tileNode(spec, outsideWindowTile()), grappleMs: NIGHT30_FULL.descendWallDurationMs }, [
      ...meetPlan,
      { kind: 'go', label: 'tới thúng (đường mái)', goal: nearTile(spec, spec.coracle.at, spec.coracle.radiusPx) },
      { kind: 'act', label: 'lên thúng', ms: spec.coracle.boardMs },
    ]);
    rep.total = total;
    rep.checks.push({
      id: 'f-roof-with-detour-100s',
      ok: total.ok && total.totalMs <= CRITERIA.fenceTotalMaxMs,
      detail: total.ok ? `${s1(total.totalMs)} s / ${CRITERIA.fenceTotalMaxMs / 1000} s` : total.reason ?? 'không đi được',
    });
  }

  // Cửa sổ an toàn ở ô đứng chui phía sân; xa gác đứng.
  if (isPt(data.standYard)) {
    const radius = ENEMY_STATS.guard_patrol.visionNightPx;
    const sw = yardGuardSafeWindow(data.standYard, radius, prepare, rep.warnings);
    rep.safeWindow = sw;
    rep.checks.push({
      id: 'f-safe-window-8s',
      ok: sw !== undefined && sw.longestSafeMs >= CRITERIA.fenceSafeWindowMinMs,
      detail: sw
        ? `${sw.guardUid}: vòng ${s1(sw.periodMs)} s, ngoài ${radius} px liên tục dài nhất ${s1(sw.longestSafeMs)} s${sw.alwaysSafe ? ' (luôn ngoài tầm)' : ''} (cần ≥ ${CRITERIA.fenceSafeWindowMinMs / 1000} s)`
        : 'không đo được',
    });
    const near: string[] = [];
    for (const e of spec.state.enemies) {
      const post = (FULL_GUARD_POSTS as Record<string, { guardPoint: TilePoint }>)[e.uid];
      if (!post) continue;
      const d = Math.max(Math.abs(post.guardPoint.x - data.standYard.x), Math.abs(post.guardPoint.y - data.standYard.y));
      if (d <= CRITERIA.fencePostClearTiles) near.push(`${e.uid} ${p2s(post.guardPoint)} cách ${d} ô`);
    }
    rep.checks.push({ id: 'f-stand-clear-of-posts', ok: near.length === 0, detail: near.length ? near.join('; ') : `> ${CRITERIA.fencePostClearTiles} ô từ mọi gác đứng đêm 30` });
  }

  // Ngõ cụt: từ ngõ (không qua lỗ rào) không tới được khu nào khác ngoài zone ngõ chợ.
  const laneStart = tileNode(spec, isPt(data.standLane) ? data.standLane : meetStand);
  const seen = floodFill(spec, laneStart, true, [key(hole)]);
  const leakZones = new Set<string>();
  const forbiddenNodes = new Map<number, string>();
  if (isPt(data.standYard)) forbiddenNodes.set(tileNode(spec, data.standYard), 'ô đứng chui phía sân');
  for (const a of ACTORS) forbiddenNodes.set(actorStartNode(spec, a), `chỗ đầu đêm của ${CHARACTERS[a].name}`);
  let count = 0;
  for (let n = 0; n < seen.length; n++) {
    if (!seen[n]) continue;
    count++;
    const z = zoneIdOfNode(spec, n);
    if (z !== undefined && z !== laneZone) leakZones.add(z);
    const f = forbiddenNodes.get(n);
    if (f) leakZones.add(f);
  }
  if (!level.zones.some((z) => z.id === laneZone)) rep.warnings.push(`Chưa có zone \`${laneZone}\` (T-036b #24).`);
  rep.deadEnd = { nodes: count, leaks: [...leakZones] };
  rep.checks.push({
    id: 'f-lane-dead-end',
    ok: count > 0 && leakZones.size === 0,
    detail: count === 0 ? 'ô bắt đầu kiểm ngõ đặc' : leakZones.size ? `ngõ chợ thông ra: ${[...leakZones].join(', ')}` : `ngõ cụt (${count} điểm lưới, chỉ ra qua ô lỗ rào)`,
  });
  return rep;
}

/* ---------------- (d) Kiểm hở, mốc, báo động (đêm 30, từ đầu đêm) ---------------- */

export interface Night30Extras {
  utReadyAt: Map<number, number>;
  leaks: string[];
  keyPoints: Array<{ label: string; byActor: Record<ActorId, RouteResult> }>;
  scenarios: Array<{ label: string; byActor: Record<ActorId, Record<'mai' | 'cong_phu', RouteResult>> }>;
}

export function measureNight30Extras(spec: MapSpec): Night30Extras {
  const utReadyAt = computeUtReadyAt(spec, actorStartNode(spec, 'ut_ren'));
  const coracle = spec.coracle;
  const beach = inZone(spec, (id) => id === 'bailach_k4');
  const leaks: string[] = [];
  for (const actor of ACTORS) {
    const r = routeToGoal(spec, { actor, startNode: actorStartNode(spec, actor), exit: 'none', utReadyAt }, beach);
    if (r.ok) leaks.push(`${CHARACTERS[actor].name} tới bãi lạch không qua dây móc/cổng phụ (${s1(r.totalMs)} s)`);
  }

  const keyGoals: Array<{ label: string; goal: (n: number) => boolean }> = [];
  const win = spec.gates.find((g) => g.kind === 'window');
  if (win) keyGoals.push({ label: 'Ngoài cửa sổ buồng nam', goal: nearTile(spec, win.at, win.radiusPx, inZone(spec, (id) => id !== 'buong_nam')) });
  keyGoals.push({ label: 'Sân trong', goal: inZone(spec, (id) => id === 'san_trong') });
  const ladder = spec.gates.find((g) => g.kind === 'ladder');
  if (ladder) {
    keyGoals.push({
      label: 'Chân thang xưởng (mở bằng chìa)',
      goal: nearTile(spec, FULL_N30.ladderStand, FULL_N30.radiusPx, inZone(spec, (id) => id === 'xuong')),
    });
  }
  if (spec.grapple) {
    keyGoals.push({ label: 'Mép tường biển (điểm móc)', goal: nearTile(spec, spec.grapple.anchor, spec.grapple.radiusPx, inZone(spec, (id) => id === 'mai_xuong')) });
  }
  keyGoals.push({ label: 'Sân sau', goal: inZone(spec, (id, area) => id === 'san_sau' && area === 'K1') });
  const side = spec.gates.find((g) => g.kind === 'side_gate');
  if (side) keyGoals.push({ label: 'Cổng phụ (phía sân sau)', goal: nearTile(spec, side.at, side.radiusPx, inZone(spec, (id, area) => id === 'san_sau' && area === 'K1')) });
  keyGoals.push({ label: 'Bãi lạch (bất kỳ)', goal: beach });
  if (coracle) keyGoals.push({ label: 'Cạnh thúng (chưa lên)', goal: nearTile(spec, coracle.at, coracle.radiusPx) });
  const keyPoints = keyGoals.map((kp) => ({
    label: kp.label,
    byActor: Object.fromEntries(
      ACTORS.map((actor) => [actor, routeToGoal(spec, { actor, startNode: actorStartNode(spec, actor), exit: 'any', utReadyAt }, kp.goal)])
    ) as Record<ActorId, RouteResult>,
  }));

  // Cảnh huống lúc báo động (critic 14.3): đứng sẵn ở chỗ khác, cửa Út coi như Út đứng đó mở (+8000).
  // ("Ngoài cửa sổ" = bảng (a), không lặp lại ở đây.)
  const spots: Array<{ label: string; at: TilePoint }> = [
    { label: 'Sân trong cạnh cửa xưởng (39,18)', at: { x: 39, y: 18 } },
    { label: 'Chân thang xưởng (45,15), thang khóa', at: { x: 45, y: 15 } },
    { label: 'Trên mái xưởng (45,9)', at: { x: 45, y: 9 } },
    { label: 'Sân sau cạnh cổng phụ (30,10)', at: { x: 30, y: 10 } },
    { label: 'Vừa xuống dây (45,6)', at: { x: 45, y: 6 } },
  ];
  const scenarios = spots.map((sc) => {
    const startNode = tileNode(spec, sc.at);
    const byActor = {} as Record<ActorId, Record<'mai' | 'cong_phu', RouteResult>>;
    for (const actor of ACTORS) {
      const r = {} as Record<'mai' | 'cong_phu', RouteResult>;
      for (const exit of ['mai', 'cong_phu'] as const) {
        r[exit] =
          startNode < 0 || !coracle
            ? FAIL_ROUTE('ô xuất phát đặc')
            : routeToGoal(spec, { actor, startNode, exit, utReadyAt, utDoorAsAction: true }, nearTile(spec, coracle.at, coracle.radiusPx), {
                label: 'lên thúng',
                ms: coracle.boardMs,
              });
      }
      byActor[actor] = r;
    }
    return { label: sc.label, byActor };
  });
  return { utReadyAt, leaks, keyPoints, scenarios };
}

/** Bảng m1: từ vị trí đầu đêm tới ngoài cửa sổ buồng nam. */
export function measureM1(): { spec: MapSpec; rows: Array<{ actor: ActorId; route: RouteResult }> } {
  const spec = buildM1Spec();
  const utReadyAt = computeUtReadyAt(spec, actorStartNode(spec, 'ut_ren'));
  const win = spec.gates.find((g) => g.kind === 'window') as GateSpec;
  const outside = nearTile(spec, win.at, win.radiusPx, inZone(spec, (id) => id !== 'buong_nam'));
  const rows = ACTORS.map((actor) => ({
    actor,
    route: routeToGoal(spec, { actor, startNode: actorStartNode(spec, actor), exit: 'any', utReadyAt }, outside),
  }));
  return { spec, rows };
}
