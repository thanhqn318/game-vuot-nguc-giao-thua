import { ENEMY_STATS } from '../data/enemies';
import { DAY_SCHEDULE } from '../data/schedule';
import { SUSPICION } from '../data/suspicion';
import { getLevel, LevelDef, TILE, tileDefAt } from './level';
import { ActorId, EnemyState, GameState, Vec2 } from './types';

const EPS = 1e-9;

function tileBlocksSight(level: LevelDef, state: GameState, tx: number, ty: number): boolean {
  return tileDefAt(level, state, tx, ty).blocksSight;
}

/** Tỉ lệ t ∈ [0, 1] đầu tiên mà đoạn (x0,y0)→(x1,y1) cắt AABB [l,t,r,b], hoặc null. */
function segmentIntersectsBoxT(
  x0: number,
  y0: number,
  dx: number,
  dy: number,
  left: number,
  top: number,
  right: number,
  bottom: number
): number | null {
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < EPS) {
    if (x0 < left || x0 > right) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (left - x0) * inv;
    let t2 = (right - x0) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dy) < EPS) {
    if (y0 < top || y0 > bottom) return null;
  } else {
    const inv = 1 / dy;
    let t1 = (top - y0) * inv;
    let t2 = (bottom - y0) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  return tMin;
}

/** Tỉ lệ t ∈ [0, 1] đầu tiên mà đoạn (x0,y0)→(x1,y1) đi vào hình tròn (cx,cy,r), hoặc null. */
function segmentIntersectsCircleT(
  x0: number,
  y0: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  r: number
): number | null {
  const fx = x0 - cx;
  const fy = y0 - cy;
  const a = dx * dx + dy * dy;
  if (a < EPS) {
    return fx * fx + fy * fy <= r * r + 1e-6 ? 0 : null;
  }
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  if (c <= 1e-6) return 0; // Điểm đầu nằm trong hình tròn hơi
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) / (2 * a);
  const t2 = (-b + sqrtD) / (2 * a);
  if (t1 >= 0 && t1 <= 1) return t1;
  if (t2 >= 0 && t2 <= 1) return 0;
  return null;
}

/**
 * Tìm tỉ lệ t ∈ [0, 1] đầu tiên mà tia từ (x0,y0) tới (x1,y1) bị chặn bởi ô blocksSight, thùng, hoặc hơi nồi.
 * Trả về `null` nếu đường nhìn thông suốt. Duyệt ô supercover + chặn góc chéo (T-004 §5.2).
 */
export function findFirstSightBlockT(
  state: GameState,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): number | null {
  const level = getLevel(state.levelId);
  const dx = x1 - x0;
  const dy = y1 - y0;
  let bestT: number | null = null;
  const pushT = (t: number | null) => {
    if (t !== null && (bestT === null || t < bestT)) bestT = t;
  };

  // 1. Hơi nồi nước lá (remainingMs > 0)
  for (const pot of state.herbPotsActive) {
    if (pot.remainingMs <= 0) continue;
    pushT(segmentIntersectsCircleT(x0, y0, dx, dy, pot.x, pot.y, SUSPICION.herbPotRadiusPx));
  }

  // 2. Thùng 16×16
  const halfCrate = TILE / 2;
  for (const crate of Object.values(state.cratePositions)) {
    pushT(
      segmentIntersectsBoxT(
        x0,
        y0,
        dx,
        dy,
        crate.x - halfCrate,
        crate.y - halfCrate,
        crate.x + halfCrate,
        crate.y + halfCrate
      )
    );
  }

  // 3. Ô blocksSight (DDA supercover + không lọt khe chéo)
  let tx = Math.floor(x0 / TILE);
  let ty = Math.floor(y0 / TILE);
  if (tileBlocksSight(level, state, tx, ty)) {
    return 0;
  }

  const endTx = Math.floor(x1 / TILE);
  const endTy = Math.floor(y1 / TILE);
  if (tx === endTx && ty === endTy) return bestT;

  const sx = dx > EPS ? 1 : dx < -EPS ? -1 : 0;
  const sy = dy > EPS ? 1 : dy < -EPS ? -1 : 0;

  const tDeltaX = sx === 0 ? Infinity : TILE / Math.abs(dx);
  const tDeltaY = sy === 0 ? Infinity : TILE / Math.abs(dy);

  let tMaxX = Infinity;
  if (sx > 0) tMaxX = ((tx + 1) * TILE - x0) / dx;
  else if (sx < 0) tMaxX = (tx * TILE - x0) / dx;

  let tMaxY = Infinity;
  if (sy > 0) tMaxY = ((ty + 1) * TILE - y0) / dy;
  else if (sy < 0) tMaxY = (ty * TILE - y0) / dy;

  for (let guard = 0; guard < 256; guard++) {
    const nextT = Math.min(tMaxX, tMaxY);
    if (nextT > 1 + 1e-9) break;

    if (Math.abs(tMaxX - tMaxY) <= 1e-9) {
      // Đi đúng qua đỉnh chung: kiểm tra cả hai ô kề cạnh trước khi vào ô chéo
      if (tileBlocksSight(level, state, tx + sx, ty) || tileBlocksSight(level, state, tx, ty + sy)) {
        pushT(Math.max(0, nextT));
        break;
      }
      tx += sx;
      ty += sy;
      tMaxX += tDeltaX;
      tMaxY += tDeltaY;
    } else if (tMaxX < tMaxY) {
      tx += sx;
      tMaxX += tDeltaX;
    } else {
      ty += sy;
      tMaxY += tDeltaY;
    }

    if (tileBlocksSight(level, state, tx, ty)) {
      pushT(Math.max(0, nextT));
      break;
    }
    if (tx === endTx && ty === endTy) break;
  }

  return bestT;
}

export function hasLineOfSight(state: GameState, x0: number, y0: number, x1: number, y1: number): boolean {
  return findFirstSightBlockT(state, x0, y0, x1, y1) === null;
}

/** Tầm nhìn hiện tại của một đối thủ (ngày vs đêm; Thư ký cúi 4 s / ngẩng 1 s). */
export function enemyVisionRangePx(state: GameState, enemy: EnemyState): number {
  if (enemy.kind === 'clerk' && state.tick % 100 < 80) return 0;
  const cfg = ENEMY_STATS[enemy.kind];
  const phaseDef = DAY_SCHEDULE.find((p) => p.id === state.phase);
  const isNight =
    Boolean(phaseDef?.isSleepHours) ||
    state.phase === 'night' ||
    state.phase === 'night30_m1' ||
    state.phase === 'night30';
  return isNight ? cfg.visionNightPx : cfg.visionRangePx;
}

/** Hiệu hai góc (độ), chuẩn hóa về [-180, 180]. */
export function angleDiffDeg(aDeg: number, bDeg: number): number {
  return ((((aDeg - bDeg + 180) % 360) + 360) % 360) - 180;
}

/**
 * T-039: lính đang bị Khải Ăn nói (`chatted`) hoặc bị Hai Lò Vật ngã (`downed`) — không nhìn (nón + khóe mắt),
 * không nghe, không đuổi, đứng yên. Bản M1 không bao giờ vào hai trạng thái này.
 */
export function isEnemyDisabled(enemy: EnemyState): boolean {
  return enemy.alertState === 'chatted' || enemy.alertState === 'downed';
}

/** Lính `enemy` có đang thấy nhân vật `actorId` (trong nón + đường nhìn thông) ở tick hiện tại không. */
export function canSee(state: GameState, enemy: EnemyState, actorId: ActorId): boolean {
  if (isEnemyDisabled(enemy)) return false;
  const range = enemyVisionRangePx(state, enemy);
  if (range <= 0) return false;
  const actor = state.actors[actorId];
  if (!actor || actor.inCellar || actor.caughtNight30) return false;

  const dx = actor.x - enemy.x;
  const dy = actor.y - enemy.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range + 1e-6) return false;

  if (dist > 1e-6) {
    const cfg = ENEMY_STATS[enemy.kind];
    const angleToActor = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (Math.abs(angleDiffDeg(angleToActor, enemy.angleDeg)) > cfg.visionAngleDeg / 2 + 1e-6) {
      return false;
    }
  }

  return hasLineOfSight(state, enemy.x, enemy.y, actor.x, actor.y);
}

/** Bắn tia tầm nhìn cho WorldScene vẽ nón khớp hoàn toàn với `canSee` (T-004 §5.5). */
export function castSightRay(state: GameState, x0: number, y0: number, angleRad: number, rangePx: number): Vec2 {
  const x1 = x0 + Math.cos(angleRad) * rangePx;
  const y1 = y0 + Math.sin(angleRad) * rangePx;
  const hitT = findFirstSightBlockT(state, x0, y0, x1, y1);
  if (hitT === null) return { x: x1, y: y1 };
  const t = Math.max(0, Math.min(1, hitT));
  return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t };
}
