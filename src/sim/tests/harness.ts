import { FOOT_HITBOX } from '../../data/characters';
import { getLevel, rectHitsSolid } from '../level';
import { SimSession } from '../session';
import { LOCAL_PLAYER, soloParams } from '../state';
import { ActorId, HeldInput, PhaseId } from '../types';

/**
 * T-035 — Khung chung của `npm run sim:test` (không thư viện test).
 *
 * - `runSimTests.ts` chạy các ca cũ rồi tự nạp MỌI file `src/sim/tests/*.test.ts` (sắp theo tên),
 *   gọi `run()` của từng file (`npm test` chạy mỗi file thành một tiến trình song song; `runLong()` chỉ ở `sim:test:long`, T-062). Ca mới của mỗi việc đặt ở file riêng (`t038.test.ts`…), KHÔNG sửa chung
 *   `runSimTests.ts` (spec M2 §0 quy tắc 5).
 * - Ca đơn vị được dùng lệnh `debug` (teleport/setClock/setPath…) để DỰNG tiền điều kiện; hành vi được kiểm phải
 *   xảy ra qua lệnh người chơi + bước mô phỏng. Replay vàng thì KHÔNG được có `debug` (tests/replays.ts).
 */

let passed = 0;
let failed = 0;
const failedNames: string[] = [];

export function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
  } else {
    failed++;
    failedNames.push(name);
    console.error(`FAIL [${name}]: ${detail}`);
  }
}

export function testCounts(): { passed: number; failed: number; failedNames: string[] } {
  return { passed, failed, failedNames: [...failedNames] };
}

export function approx(a: number, b: number, tol = 0.015): boolean {
  return Math.abs(a - b) <= tol;
}

export function makeFixture(actor: ActorId = 'ut_ren', seed = 101): SimSession {
  return new SimSession(soloParams(actor, seed, 't004_fixture'));
}

export function sendInput(s: SimSession, input: Partial<HeldInput>): void {
  s.enqueue({
    type: 'input',
    playerId: LOCAL_PLAYER,
    input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false, ...input },
  });
}

export function teleport(s: SimSession, actorId: ActorId, tx: number, ty: number): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'teleport', actorId, tx, ty } });
}

export function teleportPx(s: SimSession, actorId: ActorId, x: number, y: number): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'teleport_px', actorId, x, y } });
}

export function jumpPhase(s: SimSession, phase: PhaseId): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase } });
}

export function setClock(s: SimSession, h: number, m: number): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'set_clock', minutes: h * 60 + m } });
}

export function setPath(s: SimSession, path: string, value: unknown): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'set', path, value } });
}

export function switchActor(s: SimSession, actorId: ActorId): void {
  s.enqueue({ type: 'switch_actor', playerId: LOCAL_PLAYER, actorId });
}

export function aiOrder(s: SimSession): void {
  s.enqueue({ type: 'ai_order', playerId: LOCAL_PLAYER });
}

export function step(s: SimSession, n: number): void {
  for (let i = 0; i < n; i++) s.stepOnce();
}

export function assertNoOverlap(s: SimSession): string | null {
  const level = getLevel(s.state.levelId);
  for (const a of Object.values(s.state.actors)) {
    if (a.crawl) continue;
    if (rectHitsSolid(level, s.state, a.x - FOOT_HITBOX.w / 2, a.y - FOOT_HITBOX.h / 2, FOOT_HITBOX.w, FOOT_HITBOX.h, false)) {
      return `actor ${a.id} chồng vật chặn tại (${a.x.toFixed(2)}, ${a.y.toFixed(2)})`;
    }
  }
  for (const e of s.state.enemies) {
    if (rectHitsSolid(level, s.state, e.x - FOOT_HITBOX.w / 2, e.y - FOOT_HITBOX.h / 2, FOOT_HITBOX.w, FOOT_HITBOX.h, false)) {
      return `enemy ${e.uid} chồng vật chặn tại (${e.x.toFixed(2)}, ${e.y.toFixed(2)})`;
    }
  }
  return null;
}

/**
 * Một file `*.test.ts` xuất `run()` (ca nhanh, chạy trong `npm test` / `npm run sim:test`) và/hoặc `runLong()`
 * (ca chạy lâu — vd. chạy yên 3 ngày — chỉ chạy trong `npm run sim:test:long` và `npm run test:all`, T-062).
 * `title` (tùy chọn) hiện trong dòng tóm tắt. Phải có ít nhất một trong hai hàm.
 */
export interface TestModule {
  run?: () => void;
  runLong?: () => void;
  title?: string;
}
