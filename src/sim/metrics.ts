import { VOICE_PARAMS } from '../data/voice';
import { countObstaclesOnRay, getLevel, TILE } from './level';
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
  duoActiveSamples = 0;
  duoHeardSamples = 0;

  readonly sink: MetricSink = (state, ev) => {
    this.events.push({ ...ev, tick: state.tick, phase: state.phase, run: this.run, earsOn: state.earsOn });
  };

  /** Ghi mức V của mỗi người chơi & % thời gian nghe được nhau ván >= 2 người (mỗi 200 ms). */
  sampleLevels(state: GameState): void {
    const players = Object.values(state.players);
    for (const p of players) {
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

    if (players.length >= 2 && !state.haiLoPrivate.modalOpen && !state.h3State.active) {
      const p0 = players[0];
      const p1 = players[1];
      const a0 = p0.actorId ? state.actors[p0.actorId] : null;
      const a1 = p1.actorId ? state.actors[p1.actorId] : null;
      if (a0 && a1 && !a0.inCellar && !a1.inCellar) {
        this.duoActiveSamples += 1;
        const distTiles = Math.hypot(a0.x - a1.x, a0.y - a1.y) / TILE;
        const obs = countObstaclesOnRay(getLevel(state.levelId), state, a0.x, a0.y, a1.x, a1.y);
        const wallDb =
          obs.stone * Math.abs(VOICE_PARAMS.obstacle.stone.db) +
          obs.bars * Math.abs(VOICE_PARAMS.obstacle.bars.db) +
          obs.wood * Math.abs(VOICE_PARAMS.obstacle.wood.db);
        const distDb = distTiles <= VOICE_PARAMS.prox.fullTiles ? 0 : 6 * Math.log2(distTiles / VOICE_PARAMS.prox.fullTiles);
        if (
          obs.stone < VOICE_PARAMS.obstacle.muteStoneWalls &&
          wallDb < VOICE_PARAMS.obstacle.muteDb &&
          distTiles <= VOICE_PARAMS.prox.muteTiles &&
          distDb + wallDb <= 12 + 1e-6
        ) {
          this.duoHeardSamples += 1;
        }
      }
    }
  }

  duoHearShare(): number {
    return this.duoActiveSamples > 0 ? this.duoHeardSamples / this.duoActiveSamples : 0;
  }
}
