import { LEVELS } from '../data/levels';
import { OUT_OF_BOUNDS_TILE, TILE_DEFS, TileDef } from '../data/tiles';
import { ActorId, AreaId, Dir, EnemyId, GameState, SuspectId } from './types';

/**
 * Định dạng bản đồ (level-designer viết trong src/data/levels*.ts — xem docs/TECH.md §6).
 * MỌI tọa độ trong LevelDef tính bằng Ô (1 ô = 16 px), gốc (0,0) góc trên-trái của `grid`.
 */
export const TILE = 16;

export interface TileRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TilePoint {
  x: number;
  y: number;
}

export interface ZoneDef {
  id: string; // khớp LaborZoneId trong schedule.ts nếu là khu lao động
  name: string; // hiện trên HUD
  area: AreaId;
  rect: TileRect;
  alwaysForbidden?: boolean;
}

export interface SoundMaskDef {
  id: string;
  label: string;
  at: TilePoint;
  radiusTiles: number;
  reduction: 1 | 2 | 3;
  activePhases: string[];
}

export type InteractableKind =
  | 'stash'
  | 'knock'
  | 'forge'
  | 'scrap'
  | 'kitchen'
  | 'vp_cabinet'
  | 'vent'
  | 'bars'
  | 'crate'
  | 'clue'
  | 'secret_scrap'
  | 'lore'
  | 'hint_spot'
  | 'clinic_door';

export interface InteractableDef {
  id: string;
  label: string;
  at: TilePoint;
  kind: InteractableKind;
}

export interface EnemySpawnDef {
  uid: string;
  kind: EnemyId;
  suspectId?: SuspectId;
  area: AreaId;
  at: TilePoint;
  angleDeg: number;
  patrolId: string;
  /** Tùy chọn: danh sách góc xoay theo chu kỳ (độ). Không khai báo → cộng 90° mỗi lần. */
  postAngles?: number[];
}

export interface LevelDef {
  id: string;
  /** Mỗi chuỗi một hàng, cùng độ dài. Ký tự theo TILE_DEFS (src/data/tiles.ts). */
  grid: string[];
  zones: ZoneDef[];
  /** Khu mặc định khi không nằm trong zone nào. */
  defaultZone: { name: string };
  soundMasks: SoundMaskDef[];
  interactables: InteractableDef[];
  /** Ô bóng tối đánh dấu cho AI Chờ tự nép vào (trong AI_RULES.waitShadowRangeTiles). */
  shadowSpots?: TilePoint[];
  actorSpawns: Record<ActorId, TilePoint>;
  enemySpawns: EnemySpawnDef[];
  /** Lộ trình tuần: danh sách điểm (ô); 1 điểm = gác đứng; đi vòng lặp. */
  patrolRoutes: Record<string, TilePoint[]>;
  /** Thùng đẩy được: vị trí ban đầu (ô). Vị trí lúc chơi nằm trong GameState.cratePositions (px). */
  crates: Record<string, TilePoint>;
}

/* ---------------- Tra bản đồ theo id (danh sách ở src/data/levels.ts) ---------------- */

const validated = new Set<string>();

export function getLevel(id: string): LevelDef {
  const lv = LEVELS[id];
  if (!lv) throw new Error(`Không có bản đồ "${id}"`);
  if (!validated.has(id)) {
    validateLevel(lv);
    validated.add(id);
  }
  return lv;
}

function validateLevel(level: LevelDef): void {
  const w = level.grid[0]?.length ?? 0;
  level.grid.forEach((row, i) => {
    if (row.length !== w) {
      throw new Error(`Bản đồ ${level.id}: hàng ${i} dài ${row.length}, cần ${w}`);
    }
    for (const ch of row) {
      if (!TILE_DEFS[ch]) throw new Error(`Bản đồ ${level.id}: ký tự ô lạ "${ch}" ở hàng ${i}`);
    }
  });
}

/* ---------------- Truy vấn lưới (thuần, dùng chung host/máy khách/replay) ---------------- */

export function levelSizeTiles(level: LevelDef): { w: number; h: number } {
  return { w: level.grid[0].length, h: level.grid.length };
}

export function levelSizePx(level: LevelDef): { w: number; h: number } {
  const s = levelSizeTiles(level);
  return { w: s.w * TILE, h: s.h * TILE };
}

/** Ký tự ô hiện tại (đã tính tileOverrides trong state). */
export function tileCharAt(level: LevelDef, state: GameState | null, tx: number, ty: number): string {
  if (ty < 0 || ty >= level.grid.length || tx < 0 || tx >= level.grid[0].length) {
    return OUT_OF_BOUNDS_TILE;
  }
  const ov = state?.tileOverrides[`${tx},${ty}`];
  return ov ?? level.grid[ty][tx];
}

export function tileDefAt(level: LevelDef, state: GameState | null, tx: number, ty: number): TileDef {
  return TILE_DEFS[tileCharAt(level, state, tx, ty)] ?? TILE_DEFS[OUT_OF_BOUNDS_TILE];
}

export function isSolidTile(level: LevelDef, state: GameState | null, tx: number, ty: number): boolean {
  return tileDefAt(level, state, tx, ty).solid;
}

/**
 * Hình chữ nhật px (thế giới) có chạm ô đặc hoặc thùng 16×16 không.
 * Dùng cho va chạm hitbox chân 10×6. `canCrawl` cho phép đi qua ô `crawl` (chỉ khi Chui).
 */
export function rectHitsSolid(
  level: LevelDef,
  state: GameState | null,
  left: number,
  top: number,
  w: number,
  h: number,
  canCrawl = false
): boolean {
  const x0 = Math.floor(left / TILE);
  const y0 = Math.floor(top / TILE);
  const x1 = Math.floor((left + w - 0.001) / TILE);
  const y1 = Math.floor((top + h - 0.001) / TILE);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const def = tileDefAt(level, state, tx, ty);
      if (def.solid && !(canCrawl && def.crawl)) return true;
    }
  }
  if (state) {
    const right = left + w;
    const bottom = top + h;
    const halfCrate = TILE / 2;
    for (const c of Object.values(state.cratePositions)) {
      if (
        left < c.x + halfCrate - 0.001 &&
        right > c.x - halfCrate + 0.001 &&
        top < c.y + halfCrate - 0.001 &&
        bottom > c.y - halfCrate + 0.001
      ) {
        return true;
      }
    }
  }
  return false;
}

/** Vector đơn vị (ô) của hướng quay mặt. */
export function dirVec(dir: Dir): { vx: number; vy: number } {
  if (dir === 'right') return { vx: 1, vy: 0 };
  if (dir === 'left') return { vx: -1, vy: 0 };
  if (dir === 'down') return { vx: 0, vy: 1 };
  return { vx: 0, vy: -1 };
}

export interface ClimbSpot {
  /** Ô `climb` ngay trước mặt. */
  wall: TilePoint;
  /** Ô đáp: cách 2 ô theo hướng quay mặt. */
  land: TilePoint;
  /** Hitbox chân `footW`×`footH` đứng được ở tâm ô đáp (chưa xét có người). */
  landOpen: boolean;
}

/** Ô `climb` mà người đứng ở (x, y) px, quay mặt `dir`, đang đứng sát (≤ `reachPx` tới mép ô). `null` = không có. */
export function findClimbSpot(
  level: LevelDef,
  state: GameState | null,
  pos: { x: number; y: number; dir: Dir },
  reachPx: number,
  footW: number,
  footH: number
): ClimbSpot | null {
  const t = pxToTile(pos.x, pos.y);
  const { vx, vy } = dirVec(pos.dir);
  const wall = { x: t.x + vx, y: t.y + vy };
  if (!tileDefAt(level, state, wall.x, wall.y).climb) return null;

  const c = tileCenterPx(wall);
  const edgeDist = Math.abs(vx !== 0 ? c.x - pos.x : c.y - pos.y) - TILE / 2;
  if (edgeDist > reachPx + 1e-6) return null;

  const land = { x: t.x + 2 * vx, y: t.y + 2 * vy };
  const p = tileCenterPx(land);
  return { wall, land, landOpen: !rectHitsSolid(level, state, p.x - footW / 2, p.y - footH / 2, footW, footH) };
}

/** Tâm ô → px. */
export function tileCenterPx(p: TilePoint): { x: number; y: number } {
  return { x: p.x * TILE + TILE / 2, y: p.y * TILE + TILE / 2 };
}

export function pxToTile(x: number, y: number): TilePoint {
  return { x: Math.floor(x / TILE), y: Math.floor(y / TILE) };
}

export function findZoneAtPx(level: LevelDef, x: number, y: number): ZoneDef | undefined {
  const t = pxToTile(x, y);
  return level.zones.find(
    (z) => t.x >= z.rect.x && t.x < z.rect.x + z.rect.w && t.y >= z.rect.y && t.y < z.rect.y + z.rect.h
  );
}

/* ---------------- Dò tia vật cản (GDD 5.8.4 — dùng chung cho giọng, tiếng động 5.1, ping) ---------------- */

export interface RayObstacles {
  /** Số BỨC tường đá: mỗi đoạn ô 'stone' liên tiếp trên tia = 1 bức (dày 1 hay 3 ô đều = 1). */
  stone: number;
  /** Số đoạn song sắt / cửa sắt liên tiếp. */
  bars: number;
  /** Số đoạn cửa gỗ đóng liên tiếp [M2]. */
  wood: number;
}

/**
 * Dò tia Bresenham từ ô chứa (x0,y0) tới ô chứa (x1,y1) (px thế giới), đếm vật cản theo ĐOẠN liên tiếp.
 * Ô đầu và ô cuối (chỗ người nói / người nghe đứng) không tính. 'iron' gộp vào `bars` (GDD 5.1: ×0,5 như song).
 * KHÔNG dùng "×0,5 mỗi ô" của bản nghiên cứu khả thi — GDD 5.8.4 là nguồn sự thật.
 */
export function countObstaclesOnRay(
  level: LevelDef,
  state: GameState | null,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): RayObstacles {
  const out: RayObstacles = { stone: 0, bars: 0, wood: 0 };
  let tx = Math.floor(x0 / TILE);
  let ty = Math.floor(y0 / TILE);
  const ex = Math.floor(x1 / TILE);
  const ey = Math.floor(y1 / TILE);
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
    const s = tileDefAt(level, state, tx, ty).sound;
    const kind = s === 'iron' ? 'bars' : s;
    if (kind && kind !== prev) out[kind] += 1;
    prev = kind;
  }
  return out;
}
