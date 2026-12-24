import { AI_RULES } from '../data/ai';
import { COLLISION, FOOT_HITBOX } from '../data/characters';
import { getLevel, LevelDef, rectHitsSolid } from './level';
import { ActorState, GameState } from './types';

export interface MoveResult {
  movedX: number;
  movedY: number;
  movedDist: number;
  stuckLogged: boolean;
}

function hitsAt(level: LevelDef, state: GameState, x: number, y: number): boolean {
  return rectHitsSolid(
    level,
    state,
    x - FOOT_HITBOX.w / 2,
    y - FOOT_HITBOX.h / 2,
    FOOT_HITBOX.w,
    FOOT_HITBOX.h,
    false
  );
}

/**
 * Gỡ kẹt đầu tick nếu hitbox đang chồng ô đặc/thùng (T-004 §3.2 ý 5).
 * Tìm tâm trống gần nhất trong bán kính `stuckSearchPx` (ưu tiên lên, trái, phải, xuống).
 * Trả về true nếu đã thoát kẹt (hoặc không kẹt), false nếu không tìm được chỗ trống.
 */
export function ensureUnstuck(level: LevelDef, state: GameState, pos: { x: number; y: number }): boolean {
  if (!hitsAt(level, state, pos.x, pos.y)) return true;

  const r = COLLISION.stuckSearchPx;
  const maxSq = r * r;
  let bestOx = 0;
  let bestOy = 0;
  let bestSq = Infinity;

  for (let oy = -r; oy <= r; oy++) {
    for (let ox = -r; ox <= r; ox++) {
      const sq = ox * ox + oy * oy;
      if (sq === 0 || sq > maxSq) continue;
      // Tie-break cùng khoảng cách: lên (oy nhỏ hơn), trái (ox nhỏ hơn), phải, xuống
      if (sq > bestSq) continue;
      if (sq === bestSq && (oy > bestOy || (oy === bestOy && ox >= bestOx))) continue;
      if (!hitsAt(level, state, pos.x + ox, pos.y + oy)) {
        bestSq = sq;
        bestOx = ox;
        bestOy = oy;
      }
    }
  }

  if (bestSq < Infinity) {
    pos.x += bestOx;
    pos.y += bestOy;
    return true;
  }
  return false;
}

/** Nhị phân tìm bước tối đa không va chạm trong đoạn [0, delta] dọc một trục. */
function maxFreeStepOnAxis(
  level: LevelDef,
  state: GameState,
  x: number,
  y: number,
  delta: number,
  axis: 'x' | 'y'
): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    const nx = axis === 'x' ? x + delta * mid : x;
    const ny = axis === 'y' ? y + delta * mid : y;
    if (!hitsAt(level, state, nx, ny)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return delta * lo;
}

/**
 * Thử trượt theo một trục (X hoặc Y), dùng chung cho X trước và Y sau (T-004 §3.2 ý 2 & 4).
 * Nếu bị chặn hoàn toàn và đang đi 1 trục (`singleAxis`), thử chống vướng góc `cornerAssistPx`.
 */
function stepAxis(
  level: LevelDef,
  state: GameState,
  pos: { x: number; y: number },
  delta: number,
  axis: 'x' | 'y',
  singleAxis: boolean
): void {
  if (Math.abs(delta) < 1e-9) return;
  const nx = axis === 'x' ? pos.x + delta : pos.x;
  const ny = axis === 'y' ? pos.y + delta : pos.y;
  if (!hitsAt(level, state, nx, ny)) {
    pos.x = nx;
    pos.y = ny;
    return;
  }

  const free = maxFreeStepOnAxis(level, state, pos.x, pos.y, delta, axis);
  if (Math.abs(free) > 1e-6) {
    if (axis === 'x') pos.x += free;
    else pos.y += free;
    // Kiểm tra phần còn lại xem có bị vướng góc sau khi chạm sát mép không
    const rem = delta - free;
    if (singleAxis && Math.abs(rem) > 1e-6) {
      applyCornerAssist(level, state, pos, rem, axis);
    }
    return;
  }

  if (singleAxis) {
    applyCornerAssist(level, state, pos, delta, axis);
  }
}

function applyCornerAssist(
  level: LevelDef,
  state: GameState,
  pos: { x: number; y: number },
  primaryDelta: number,
  primaryAxis: 'x' | 'y'
): void {
  const perp: 'x' | 'y' = primaryAxis === 'x' ? 'y' : 'x';
  const shiftPos = (d: number) =>
    perp === 'x' ? { x: pos.x + d, y: pos.y } : { x: pos.x, y: pos.y + d };
  const afterPos = (p: { x: number; y: number }) =>
    primaryAxis === 'x' ? { x: p.x + primaryDelta, y: p.y } : { x: p.x, y: p.y + primaryDelta };

  for (let d = 1; d <= COLLISION.cornerAssistPx; d++) {
    const pPlus = shiftPos(d);
    const pMinus = shiftPos(-d);
    const okPlus = !hitsAt(level, state, pPlus.x, pPlus.y) && !hitsAt(level, state, afterPos(pPlus).x, afterPos(pPlus).y);
    const okMinus = !hitsAt(level, state, pMinus.x, pMinus.y) && !hitsAt(level, state, afterPos(pMinus).x, afterPos(pMinus).y);

    if (okPlus && okMinus) return; // Cả hai phía cùng thoáng ở cùng d → không trợ
    if (!okPlus && !okMinus) continue;

    const sign = okPlus ? 1 : -1;
    // Tìm độ lệch liên tục nhỏ nhất trong [d - 1, d] để dừng sát mép 0 px (vd. 83.00 thay vì 83.20)
    let lo = d - 1;
    let hi = d;
    for (let it = 0; it < 14; it++) {
      const mid = (lo + hi) * 0.5;
      const mp = shiftPos(sign * mid);
      const ma = afterPos(mp);
      if (!hitsAt(level, state, mp.x, mp.y) && !hitsAt(level, state, ma.x, ma.y)) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    const needed = hi;
    const shift = sign * Math.min(needed, Math.abs(primaryDelta));
    if (perp === 'x') {
      if (!hitsAt(level, state, pos.x + shift, pos.y)) pos.x += shift;
    } else {
      if (!hitsAt(level, state, pos.x, pos.y + shift)) pos.y += shift;
    }
    const cand = afterPos(pos);
    if (!hitsAt(level, state, cand.x, cand.y)) {
      pos.x = cand.x;
      pos.y = cand.y;
    }
    return;
  }
}

/** Ghi một điểm vệt bước của người dẫn. `cut`: người theo dừng ở đây (Chui, Leo — D21). */
export function appendTrailPoint(actor: ActorState, x: number, y: number, cut = false): void {
  actor.trail.push(cut ? { x, y, cut: true } : { x, y });
  if (actor.trail.length > AI_RULES.trailMax) actor.trail.shift();
}

/**
 * Di chuyển thực thể (nhân vật hoặc lính) với bước con <= substepPx (4 px),
 * tách X trước rồi Y, sát mép 0 px, chống vướng góc và gỡ kẹt (T-004 §3.2).
 */
export function moveWithCollision(
  state: GameState,
  pos: { x: number; y: number },
  dx: number,
  dy: number,
  singleAxis: boolean
): MoveResult {
  const level = getLevel(state.levelId);
  const startX = pos.x;
  const startY = pos.y;

  const unstuck = ensureUnstuck(level, state, pos);
  if (!unstuck) {
    pos.x += dx;
    pos.y += dy;
    const mx = pos.x - startX;
    const my = pos.y - startY;
    return { movedX: mx, movedY: my, movedDist: Math.hypot(mx, my), stuckLogged: true };
  }

  const maxDelta = Math.max(Math.abs(dx), Math.abs(dy));
  const substeps = Math.max(1, Math.ceil(maxDelta / COLLISION.substepPx));
  const sx = dx / substeps;
  const sy = dy / substeps;

  for (let i = 0; i < substeps; i++) {
    stepAxis(level, state, pos, sx, 'x', singleAxis);
    stepAxis(level, state, pos, sy, 'y', singleAxis);
  }

  const mx = pos.x - startX;
  const my = pos.y - startY;
  return { movedX: mx, movedY: my, movedDist: Math.hypot(mx, my), stuckLogged: false };
}
