import { PATROL } from '../../data/enemies';
import { TICK_MS } from '../engine';
import { EnemyState, GameState } from '../types';

/**
 * T-035 #5 — Đếm lần kẹt của từng lính khi quan sát một ván (gọi `observe(state)` sau MỖI tick).
 * Chỉ đọc trạng thái; không đổi mô phỏng. Dùng bởi `npm run sim:stuck` và ca kiểm t035.
 *
 * Engine (stealth.ts) có cùng một cơ chế gỡ kẹt ở 3 nhánh di chuyển: `stuckMs` dồn tới PATROL.stuckMs (1000 ms)
 * mà không tiến được ≥ 1 px về đích → bỏ đích đó và đặt lại `stuckMs = 0`. Công cụ đếm mỗi lần gỡ như vậy:
 * - `tuan`: đang đi lộ trình → engine ghi log `patrol_stuck` và bỏ qua điểm lộ trình. Dấu hiệu lộ trình cắt
 *   qua tường/thùng (TECH §7) — level-designer phải sửa.
 * - `dixem`: đang Đi xem chỗ có tiếng → bỏ chỗ đó (đứng nhìn quanh rồi quay về), không log.
 * - `quave`: đang quay về theo vết → bỏ một điểm vết (hoặc bỏ hẳn, gác đứng nhảy về chỗ gốc), không log.
 * `dixem`/`quave` thường do chỗ có tiếng / vết đi nằm sát góc tường; vài lần là bình thường, nhiều lần ở cùng
 * một lính là dấu hiệu bản đồ có góc kẹt.
 */

type Mode = 'route' | 'investigate' | 'return' | 'other';

export interface StuckCount {
  uid: string;
  kind: string;
  patrolId: string;
  tuan: number;
  dixem: number;
  quave: number;
  /** Lần kẹt đầu tiên: ngày, giai đoạn, giờ truyện, tick. */
  first: string | null;
}

interface Prev {
  stuckMs: number;
  mode: Mode;
  x: number;
  y: number;
  trailLen: number;
}

export function describeWhen(state: GameState): string {
  const h = Math.floor(state.clockMinutes / 60) % 24;
  const m = Math.floor(state.clockMinutes % 60);
  return `ngày ${state.day} ${state.phase} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} (tick ${state.tick})`;
}

function modeOf(e: EnemyState): Mode {
  if (e.returning) return 'return';
  if (e.alertState === 'investigate' && e.investigateTarget !== null) return 'investigate';
  if (e.alertState === 'idle') return 'route';
  return 'other';
}

export class StuckDetector {
  private readonly byUid = new Map<string, StuckCount>();
  private readonly prev = new Map<string, Prev>();

  observe(st: GameState): void {
    const loggedNow = new Set<string>();
    for (let i = st.logs.length - 1; i >= 0 && st.logs[i].tick === st.tick; i--) {
      const l = st.logs[i];
      if (l.tag === 'patrol_stuck') loggedNow.add(l.message.replace(/^patrol_stuck\s+/, ''));
    }
    for (const e of st.enemies) {
      let c = this.byUid.get(e.uid);
      if (!c) {
        c = { uid: e.uid, kind: e.kind, patrolId: e.patrolId, tuan: 0, dixem: 0, quave: 0, first: null };
        this.byUid.set(e.uid, c);
      }
      const p = this.prev.get(e.uid);
      if (loggedNow.has(e.uid)) {
        c.tuan++;
        c.first ??= describeWhen(st);
      } else if (p && p.stuckMs >= PATROL.stuckMs - TICK_MS && e.stuckMs === 0) {
        const still = Math.hypot(e.x - p.x, e.y - p.y) < 1;
        if (p.mode === 'investigate' && still && e.investigateTarget === null) {
          c.dixem++;
          c.first ??= describeWhen(st);
        } else if (p.mode === 'return' && ((still && e.returnTrail.length < p.trailLen) || !e.returning)) {
          c.quave++;
          c.first ??= describeWhen(st);
        }
      }
      this.prev.set(e.uid, { stuckMs: e.stuckMs, mode: modeOf(e), x: e.x, y: e.y, trailLen: e.returnTrail.length });
    }
  }

  counts(): StuckCount[] {
    return [...this.byUid.values()].sort((a, b) => a.uid.localeCompare(b.uid));
  }

  total(): number {
    return this.counts().reduce((s, c) => s + c.tuan + c.dixem + c.quave, 0);
  }
}
