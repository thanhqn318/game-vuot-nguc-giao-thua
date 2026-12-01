import { ActorId, GameState, PhaseId, PlayerId, VoiceLevel } from './types';

/**
 * Log chủ phòng cho số đo T1–T5 (GDD v1.2 §5.8.17).
 * - CỤC BỘ trên máy chủ phòng, KHÔNG nằm trong GameState, KHÔNG gửi qua mạng, KHÔNG vào bản lưu.
 * - Sim phát sự kiện qua `MetricSink` (tham số tùy chọn của stepSimulation); SimSession gom lại.
 * - Bật trong mọi bản thử M1a/M1b. Lấy ra: window.__VNGT_DEBUG__.getMetrics() / downloadMetrics().
 */
export type MetricKind =
  | 'voice_investigate_start'
  | 'voice_investigate_end'
  | 'disperse_shout'
  | 'disperse_hold_end'
  | 'forbidden_action_start'
  | 'voice_level_sample';

export interface MetricEvent {
  kind: MetricKind;
  tick: number;
  phase: PhaseId;
  /** "Lượt" của nhóm (1, 2, 3…) — đặt bằng debug setRun(n) trước mỗi lượt thử. */
  run: number;
  /** Chế độ: true = Lính nghe được, false = Thư thả. */
  earsOn: boolean;
  guardId: string | null;
  speakerPlayerId: PlayerId | null;
  speakerActorId: ActorId | null;
  voiceLevel: VoiceLevel | null;
  /** Khoảng cách người nói ↔ lính (ô), null nếu không áp dụng. */
  distTiles: number | null;
  inMask: boolean;
}

/** Phần sim điền; tick/phase/run/earsOn do sink tự thêm. */
export type MetricDraft = Omit<MetricEvent, 'tick' | 'phase' | 'run' | 'earsOn'>;

export type MetricSink = (state: GameState, ev: MetricDraft) => void;

export class MetricsLog {
  readonly events: MetricEvent[] = [];
  run = 1;

  readonly sink: MetricSink = (state, ev) => {
    this.events.push({ ...ev, tick: state.tick, phase: state.phase, run: this.run, earsOn: state.earsOn });
  };

  /** Ghi mức V của mỗi người chơi (gọi mỗi metrics.levelSampleMs). */
  sampleLevels(state: GameState): void {
    for (const p of Object.values(state.players)) {
      const actor = p.actorId ? state.actors[p.actorId] : null;
      this.sink(state, {
        kind: 'voice_level_sample',
        guardId: null,
        speakerPlayerId: p.id,
        speakerActorId: p.actorId,
        voiceLevel: p.voiceLevel,
        distTiles: null,
        inMask: actor ? actor.maskReduction > 0 : false,
      });
    }
  }
}
