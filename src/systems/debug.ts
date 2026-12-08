import { BUILD_CONFIG } from '../config';
import { prepareNight30File } from '../sim/interact';
import { SimSession, Recording, replayRecording } from '../sim/session';
import { cloneState, LOCAL_PLAYER, stateHash } from '../sim/state';
import { ActorId, CommandDraft, DebugOp, GameState, HeldInput, PhaseId, PingKind, StoryItemId } from '../sim/types';
import { canSee as simCanSee } from '../sim/vision';
import { VoiceModule } from '../voice';

/**
 * Móc gỡ rối cho qa-tester: window.__VNGT_DEBUG__ (chỉ khi BUILD_CONFIG.debug).
 * Mọi thao tác SỬA trạng thái đi qua lệnh `debug` trong hàng đợi → được ghi vào bản ghi replay.
 * Danh sách hàm: docs/TECH.md §8 + T-004 §10.
 */
export interface DebugHost {
  isActive(): boolean;
  session(): SimSession;
  voice?(): VoiceModule;
  cameraState(): { scrollX: number; scrollY: number; switching: boolean };
  /** Khởi động lại WorldScene với ván mới / bản ghi để xem lại (dừng mọi scene khác). */
  restart(opts: { seed?: number; mainActor?: ActorId; levelId?: string; replay?: Recording; earsOn?: boolean }): void;
}

export function installDebugHook(host: DebugHost): void {
  if (!BUILD_CONFIG.debug) return;

  const activeSession = (): SimSession => {
    if (!host.isActive()) {
      throw new Error('Không có phiên WorldScene đang chạy (đang ở Title/Ending). Gọi newGame() hoặc watch() để vào lại.');
    }
    return host.session();
  };

  const send = (draft: CommandDraft) => activeSession().enqueue(draft);
  const debugOp = (op: DebugOp) => send({ type: 'debug', playerId: LOCAL_PLAYER, op });

  const api = {
    config: BUILD_CONFIG,
    isActive: () => host.isActive(),
    getState: (): GameState => cloneState(activeSession().state),
    hash: (): string => stateHash(activeSession().state),
    getLogs: () => [...activeSession().state.logs],

    // --- Sửa trạng thái (áp ở tick kế tiếp) ---
    teleport: (actorId: ActorId, tx: number, ty: number) => debugOp({ kind: 'teleport', actorId, tx, ty }),
    teleportPx: (actorId: ActorId, x: number, y: number) => debugOp({ kind: 'teleport_px', actorId, x, y }),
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
    aiOrder: () => send({ type: 'ai_order', playerId: LOCAL_PLAYER }),
    skill: () => send({ type: 'skill', playerId: LOCAL_PLAYER }),
    giveItem: (targetActorId: ActorId, bagIndex = 0, storyItemId?: StoryItemId) =>
      send({ type: 'give_item', playerId: LOCAL_PLAYER, targetActorId, bagIndex, storyItemId }),
    stashOp: (stashId: 'buong_nam' | 'buong_nu', op: 'put' | 'take', index = 0) =>
      send(
        op === 'put'
          ? { type: 'stash_op', playerId: LOCAL_PLAYER, stashId, op, bagIndex: index }
          : { type: 'stash_op', playerId: LOCAL_PLAYER, stashId, op, stashIndex: index }
      ),
    kitchenCook: (product: 'herb_pot' | 'banh_tet', hideBagIndex?: number, hideStoryItemId?: StoryItemId) =>
      send({ type: 'kitchen_cook', playerId: LOCAL_PLAYER, product, hideBagIndex, hideStoryItemId }),
    unwrapBanhTet: (bagIndex = 0) => send({ type: 'unwrap_banh_tet', playerId: LOCAL_PLAYER, bagIndex }),
    placeHerbPot: (bagIndex?: number) => send({ type: 'place_herb_pot', playerId: LOCAL_PLAYER, bagIndex }),
    handoffBars: (targetActorId: ActorId, bagIndex = 0, storyItemId?: StoryItemId) =>
      send({ type: 'handoff_bars', playerId: LOCAL_PLAYER, targetActorId, bagIndex, storyItemId }),
    knockTap: (durationMs = 100) => send({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs }),
    knockQuickWord: (quickWord: string) => send({ type: 'knock_tap', playerId: LOCAL_PLAYER, quickWord }),
    knockFlush: () => send({ type: 'knock_flush', playerId: LOCAL_PLAYER }),
    w3Start: () => send({ type: 'w3_start', playerId: LOCAL_PLAYER }),
    pairTalk: (targetActorId: ActorId) => send({ type: 'pair_talk', playerId: LOCAL_PLAYER, targetActorId }),
    haiLoChoice: (choice: 'khai' | 'im') => send({ type: 'hai_lo_choice', playerId: LOCAL_PLAYER, choice }),
    h3Swap: (dir: -1 | 1) => send({ type: 'h3_swap', playerId: LOCAL_PLAYER, dir }),
    h3Vote: (choice: 'a' | 'c') => send({ type: 'h3_vote', playerId: LOCAL_PLAYER, choice }),
    setVoiceLevel: (level: 0 | 1 | 2 | 3) => send({ type: 'voice_level', playerId: LOCAL_PLAYER, level }),
    whisperText: (text: string) => send({ type: 'whisper_text', playerId: LOCAL_PLAYER, text }),
    sendPing: (kind: PingKind, x: number, y: number) => send({ type: 'send_ping', playerId: LOCAL_PLAYER, kind, x, y }),
    toggleMute: (muted: boolean) => send({ type: 'toggle_mute', playerId: LOCAL_PLAYER, muted }),
    setEarsOn: (earsOn: boolean) => send({ type: 'set_ears_on', playerId: LOCAL_PLAYER, earsOn }),
    setMockMic: (dbfs: number | null, bandRatio = 0.85, dtMs = 700) => {
      const v = host.voice?.();
      if (!v) return null;
      v.setMockDbfs?.(dbfs, bandRatio);
      if (dbfs !== null) v.tick?.(dtMs, { pttHeld: true });
      const lv = v.currentLevel();
      send({ type: 'voice_level', playerId: LOCAL_PLAYER, level: lv });
      return lv;
    },
    voiceTelemetry: () => host.voice?.().telemetry?.() ?? null,
    previewPrepareNight30File: () => prepareNight30File(cloneState(activeSession().state)),

    // --- Đọc nón nhìn & camera (T-004) ---
    canSee: (enemyUid: string, actorId: ActorId): boolean => {
      const s = cloneState(activeSession().state);
      const enemy = s.enemies.find((e) => e.uid === enemyUid);
      if (!enemy) return false;
      return simCanSee(s, enemy, actorId);
    },
    camera: () => {
      activeSession();
      return host.cameraState();
    },

    // --- Thời gian ---
    pause: () => {
      activeSession().paused = true;
    },
    resume: () => {
      activeSession().paused = false;
    },
    /** Chạy đúng n tick (50 ms/tick) ngay lập tức, kể cả khi đang pause. */
    step: (n = 1) => {
      const s = activeSession();
      for (let i = 0; i < n; i++) s.stepOnce();
      return s.state.tick;
    },

    // --- Log số đo T1–T5 (GDD 5.8.17) ---
    setRun: (n: number) => {
      activeSession().metrics.run = n;
    },
    getMetrics: () => [...activeSession().metrics.events],
    downloadMetrics: (name = 'vngt-metrics.json') => {
      const blob = new Blob([JSON.stringify(activeSession().metrics.events)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
    },

    // --- Ghi & phát lại tất định ---
    getRecording: (): Recording => activeSession().getRecording(),
    /** Phát lại không vẽ; trả về { hash, matches } — matches=false nghĩa là sim KHÔNG tất định (lỗi). */
    replay: (rec: Recording, untilTick?: number) => {
      const r = replayRecording(rec, untilTick);
      return { hash: r.hash, matches: r.matches, tick: r.state.tick, state: r.state };
    },
    /** Phát lại có hình (khởi động lại WorldScene, bàn phím bị bỏ qua). */
    watch: (rec: Recording) => host.restart({ replay: rec }),
    newGame: (seed = 2026, mainActor?: ActorId, levelId?: string, earsOn?: boolean) =>
      host.restart({ seed, mainActor, levelId, earsOn }),
  };

  (window as unknown as { __VNGT_DEBUG__: typeof api }).__VNGT_DEBUG__ = api;
}
