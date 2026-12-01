import { BUILD_CONFIG } from '../config';
import { SimSession, Recording, replayRecording } from '../sim/session';
import { cloneState, LOCAL_PLAYER, stateHash } from '../sim/state';
import { ActorId, CommandDraft, DebugOp, GameState, HeldInput, PhaseId } from '../sim/types';

/**
 * Móc gỡ rối cho qa-tester: window.__VNGT_DEBUG__ (chỉ khi BUILD_CONFIG.debug).
 * Mọi thao tác SỬA trạng thái đi qua lệnh `debug` trong hàng đợi → được ghi vào bản ghi replay.
 * Danh sách hàm: docs/TECH.md §8.
 */
export interface DebugHost {
  session(): SimSession;
  /** Khởi động lại WorldScene với ván mới / bản ghi để xem lại. */
  restart(opts: { seed?: number; mainActor?: ActorId; replay?: Recording }): void;
}

export function installDebugHook(host: DebugHost): void {
  if (!BUILD_CONFIG.debug) return;

  const send = (draft: CommandDraft) => host.session().enqueue(draft);
  const debugOp = (op: DebugOp) =>
    send({ type: 'debug', playerId: LOCAL_PLAYER, op });

  const api = {
    config: BUILD_CONFIG,
    getState: (): GameState => cloneState(host.session().state),
    hash: (): string => stateHash(host.session().state),
    getLogs: () => [...host.session().state.logs],

    // --- Sửa trạng thái (áp ở tick kế tiếp) ---
    teleport: (actorId: ActorId, tx: number, ty: number) => debugOp({ kind: 'teleport', actorId, tx, ty }),
    setClock: (hour: number, minute: number) => debugOp({ kind: 'set_clock', minutes: hour * 60 + minute }),
    jumpPhase: (phase?: PhaseId) => debugOp(phase ? { kind: 'jump_phase', phase } : { kind: 'skip_phase' }),
    set: (path: string, value: unknown) => debugOp({ kind: 'set', path, value }),

    // --- Điều khiển như người chơi ---
    input: (partial: Partial<HeldInput>) =>
      send({
        type: 'input',
        playerId: LOCAL_PLAYER,
        input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false, ...partial },
      }),
    switchActor: (actorId: ActorId) => send({ type: 'switch_actor', playerId: LOCAL_PLAYER, actorId }),

    // --- Thời gian ---
    pause: () => {
      host.session().paused = true;
    },
    resume: () => {
      host.session().paused = false;
    },
    /** Chạy đúng n tick (50 ms/tick) ngay lập tức, kể cả khi đang pause. */
    step: (n = 1) => {
      for (let i = 0; i < n; i++) host.session().stepOnce();
      return host.session().state.tick;
    },

    // --- Log số đo T1–T5 (GDD 5.8.17) ---
    setRun: (n: number) => {
      host.session().metrics.run = n;
    },
    getMetrics: () => [...host.session().metrics.events],
    downloadMetrics: (name = 'vngt-metrics.json') => {
      const blob = new Blob([JSON.stringify(host.session().metrics.events)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
    },

    // --- Ghi & phát lại tất định ---
    getRecording: (): Recording => host.session().getRecording(),
    /** Phát lại không vẽ; trả về { hash, matches } — matches=false nghĩa là sim KHÔNG tất định (lỗi). */
    replay: (rec: Recording, untilTick?: number) => {
      const r = replayRecording(rec, untilTick);
      return { hash: r.hash, matches: r.matches, tick: r.state.tick, state: r.state };
    },
    /** Phát lại có hình (khởi động lại WorldScene, bàn phím bị bỏ qua). */
    watch: (rec: Recording) => host.restart({ replay: rec }),
    newGame: (seed = 2026, mainActor?: ActorId) => host.restart({ seed, mainActor }),
  };

  (window as unknown as { __VNGT_DEBUG__: typeof api }).__VNGT_DEBUG__ = api;
}
