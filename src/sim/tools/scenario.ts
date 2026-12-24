import { CHARACTERS } from '../../data/characters';
import { validateGuestCommand } from '../../net/validateGuestCommand';
import { TICK_MS } from '../engine';
import { TilePoint, tileCenterPx } from '../level';
import { Recording, SimSession } from '../session';
import { LOCAL_PLAYER } from '../state';
import { ActorId, Command, CommandDraft, HeldInput, PlayerId } from '../types';
import { writeTextFile } from './cli';
import { buildLattice, LATTICE_PX, nodePx, searchPath, snapToLattice, walkWaypoints } from './pathfind';
import { ReplayExpect } from '../tests/replays';

/**
 * T-035 #3 — Bộ trợ giúp viết kịch bản bằng LỆNH NGƯỜI CHƠI THẬT (cho replay vàng, T-058).
 *
 * Mọi hàm ở đây chỉ gửi lệnh mà bàn phím/tay cầm sinh ra được (`input` với moveX/moveY ∈ {-1,0,1},
 * `switch_actor`…) và kiểm từng lệnh bằng `validateGuestCommand` — cùng bộ kiểm máy khách online (T-018).
 * KHÔNG BAO GIỜ gửi lệnh `debug` (không dịch chuyển, không gán trạng thái).
 */

export interface WalkToOptions {
  playerId?: PlayerId;
  /** Giữ Chạy (Space). Engine tự áp luật thể lực 2000/3000 ms. */
  run?: boolean;
  /** Giữ Rón rén (Shift). */
  sneak?: boolean;
  /** Tới đích khi tâm nhân vật cách tâm ô đích ≤ arrivePx theo mỗi trục. Mặc định: nửa bước một tick (≥ 1 px). */
  arrivePx?: number;
  /** Bỏ cuộc sau chừng này tick (mặc định 3600 = 3 phút). */
  maxTicks?: number;
}

export interface WalkToResult {
  ok: boolean;
  ticks: number;
  /** Số lệnh `input` đã gửi (chỉ gửi khi phím đổi, như bàn phím). */
  commands: number;
  x: number;
  y: number;
  reason?: string;
}

const IDLE: HeldInput = { moveX: 0, moveY: 0, sneak: false, run: false, interact: false };

/** Gửi một lệnh người chơi qua SimSession, kiểm bằng validateGuestCommand. Ném lỗi nếu lệnh không hợp lệ. */
export function sendPlayerCommand(session: SimSession, draft: CommandDraft): Command {
  if (draft.type === 'debug') throw new Error('scenario: không được gửi lệnh debug trong kịch bản người chơi');
  const cmd = session.enqueue(draft);
  const verdict = validateGuestCommand(cmd, { peerId: draft.playerId, state: session.state });
  if (!verdict.ok) {
    throw new Error(`scenario: lệnh ${draft.type} bị validateGuestCommand từ chối (${verdict.code}: ${verdict.reason})`);
  }
  return cmd;
}

/** Đặt phím đang giữ (chỉ gửi khi khác phím đang giữ hiện tại). */
export function setHeld(session: SimSession, input: Partial<HeldInput>, playerId: PlayerId = LOCAL_PLAYER): boolean {
  const next: HeldInput = { ...IDLE, ...input };
  const cur = session.state.players[playerId]?.input;
  if (
    cur &&
    cur.moveX === next.moveX &&
    cur.moveY === next.moveY &&
    cur.sneak === next.sneak &&
    cur.run === next.run &&
    cur.interact === next.interact
  ) {
    return false;
  }
  sendPlayerCommand(session, { type: 'input', playerId, input: next });
  return true;
}

export function stepTicks(session: SimSession, n: number): void {
  for (let i = 0; i < n; i++) session.stepOnce();
}

/** Giữ E trong `ms` (làm tròn lên theo tick) rồi thả. Trả số tick đã chạy. */
export function holdInteract(session: SimSession, ms: number, playerId: PlayerId = LOCAL_PLAYER): number {
  setHeld(session, { interact: true }, playerId);
  const n = Math.ceil(ms / TICK_MS);
  stepTicks(session, n);
  setHeld(session, {}, playerId);
  session.stepOnce();
  return n + 1;
}

/** Đổi sang cầm `actorId` (phím 1–4). Trả true nếu sau 1 tick đã cầm. */
export function switchTo(session: SimSession, actorId: ActorId, playerId: PlayerId = LOCAL_PLAYER): boolean {
  if (session.state.players[playerId]?.actorId === actorId) return true;
  sendPlayerCommand(session, { type: 'switch_actor', playerId, actorId });
  session.stepOnce();
  return session.state.players[playerId]?.actorId === actorId;
}

/**
 * Đi bộ nhân vật `actorId` tới tâm ô `tile` chỉ bằng lệnh di chuyển 8 hướng.
 * Đường tìm trên lưới va chạm hiện tại (pathfind.ts, nới 2 px khỏi tường); lái vòng kín mỗi tick theo vị trí thật,
 * tự lập lại đường nếu 2 s không tiến. Kết thúc: gửi lệnh thả phím (áp ở tick kế, nhân vật không trôi thêm).
 * Nếu người chơi chưa cầm `actorId` thì gửi `switch_actor` trước.
 */
export function walkTo(session: SimSession, actorId: ActorId, tile: TilePoint, opts: WalkToOptions = {}): WalkToResult {
  const playerId = opts.playerId ?? LOCAL_PLAYER;
  const maxTicks = opts.maxTicks ?? 3600;
  const cfg = CHARACTERS[actorId];
  const target = tileCenterPx(tile);
  let commands = 0;
  let ticks = 0;
  const actor = () => session.state.actors[actorId];
  const finish = (ok: boolean, reason?: string): WalkToResult => {
    if (setHeld(session, {}, playerId)) commands++;
    return { ok, ticks, commands, x: actor().x, y: actor().y, reason };
  };

  if (!switchTo(session, actorId, playerId)) return finish(false, `không cầm được ${actorId}`);

  const plan = (): Array<{ x: number; y: number }> | null => {
    for (const margin of [2, 0]) {
      const lat = buildLattice(session.state, [], margin);
      const start = snapToLattice(lat, actor().x, actor().y, 24);
      const goal = snapToLattice(lat, target.x, target.y, 4);
      if (start < 0 || goal < 0) continue;
      const g = nodePx(lat, goal);
      const speed = cfg.walkSpeed / 1000;
      const res = searchPath({
        lattice: lat,
        start,
        speedPxPerMs: speed,
        isGoal: (n) => n === goal,
        heuristicMs: (n) => {
          const p = nodePx(lat, n);
          const dx = Math.abs(p.x - g.x);
          const dy = Math.abs(p.y - g.y);
          return (Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy)) / speed;
        },
      });
      if (res.found) {
        const pts = walkWaypoints(lat, res);
        pts.push({ x: target.x, y: target.y });
        return pts;
      }
    }
    return null;
  };

  let waypoints = plan();
  if (!waypoints) return finish(false, `không có đường tới (${tile.x},${tile.y})`);
  let wi = 0;
  let replans = 0;
  let bestDist = Math.hypot(actor().x - target.x, actor().y - target.y);
  let sinceProgress = 0;

  while (ticks < maxTicks) {
    const a = actor();
    if (a.caughtNight30 || a.escort || a.inCellar) return finish(false, 'nhân vật bị bắt/dẫn đi');
    if (session.state.players[playerId]?.actorId !== actorId) return finish(false, 'mất quyền cầm nhân vật');

    const running = Boolean(opts.run) && !opts.sneak && a.runCooldownMs <= 0;
    const speed = opts.sneak ? cfg.sneakSpeed : running ? cfg.runSpeed : cfg.walkSpeed;
    const tol = opts.arrivePx ?? Math.max(1, (speed * TICK_MS) / 1000 / 2);

    // Bỏ qua các điểm ngoặt đã tới.
    while (wi < waypoints.length - 1) {
      const w = waypoints[wi];
      if (Math.abs(w.x - a.x) <= tol && Math.abs(w.y - a.y) <= tol) wi++;
      else break;
    }
    const w = waypoints[wi];
    const dx = w.x - a.x;
    const dy = w.y - a.y;
    if (wi === waypoints.length - 1 && Math.abs(dx) <= tol && Math.abs(dy) <= tol) return finish(true);

    const moveX = (Math.abs(dx) > tol ? Math.sign(dx) : 0) as -1 | 0 | 1;
    const moveY = (Math.abs(dy) > tol ? Math.sign(dy) : 0) as -1 | 0 | 1;
    if (setHeld(session, { moveX, moveY, run: Boolean(opts.run), sneak: Boolean(opts.sneak) }, playerId)) commands++;
    session.stepOnce();
    ticks++;

    const d = Math.hypot(actor().x - target.x, actor().y - target.y);
    if (d < bestDist - 0.5) {
      bestDist = d;
      sinceProgress = 0;
    } else if (++sinceProgress >= 40) {
      if (replans >= 5) return finish(false, 'kẹt: 5 lần lập lại đường vẫn không tiến');
      replans++;
      sinceProgress = 0;
      waypoints = plan();
      if (!waypoints) return finish(false, 'mất đường giữa chừng');
      wi = 0;
    }
  }
  return finish(false, `quá ${maxTicks} tick`);
}

/** Khoảng cách lưới dùng bởi walkTo (để tài liệu/test nhắc tới). */
export const WALK_LATTICE_PX = LATTICE_PX;

/**
 * Lấy bản ghi của phiên kèm `expect` (định dạng replay vàng, xem src/sim/tests/replays.ts).
 * Không chứa lệnh debug nếu kịch bản chỉ dùng các hàm trong file này.
 */
export function recordingWithExpect(session: SimSession, expect: ReplayExpect, note?: string): Recording & { expect: ReplayExpect; note?: string } {
  const rec = session.getRecording();
  return note ? { ...rec, note, expect } : { ...rec, expect };
}

/** Chỉ trong Node: ghi replay vàng ra file JSON (QA dùng khi sinh `docs/qa/replays/*.json`). */
export function saveReplay(path: string, session: SimSession, expect: ReplayExpect, note?: string): void {
  writeTextFile(path, `${JSON.stringify(recordingWithExpect(session, expect, note), null, 1)}\n`);
}
