import { H3_METRIC_RULES } from '../data/storyM1';
import { VOICE_PARAMS } from '../data/voice';
import { countObstaclesOnRay, getLevel, TILE } from './level';
import { ActorId, GameState, PhaseId, PlayerId, SuspectId, VoiceLevel } from './types';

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
  | 'voice_level_sample'
  /** T-024: kết quả H3 (lựa chọn + người nhận) — một lần mỗi ván, lúc chốt phiếu. */
  | 'h3_decision'
  /** T-039 #5 (D14): mỗi lần Hai Lò Vật ngã — ai (speaker*), lính nào (guardId), giây đêm nào (vatNga.nightSec). */
  | 'vat_nga';

/** T-039 #5: chi tiết một lần Vật ngã cho log số đo (T-060 đo việc lạm dụng). */
export interface VatNgaMetricDetail {
  /** Giây đêm 30 (không tính thời gian H5, như night30Full). */
  nightSec: number;
  enemyKind: string;
  /** Số lần Vật ngã trong ván tính cả lần này (`GameState.vatNgaCount`). */
  countThisGame: number;
}

/** T-024: chi tiết H3 cho log chủ phòng (critic GDD 9.3). */
export interface H3MetricDetail {
  /** Phương án thắng: a = Nhận tội, b = Vạch mặt, c = Im lặng. */
  choice: 'a' | 'b' | 'c';
  /** Người nhận tội (chỉ khi a). */
  confessorActorId: ActorId | null;
  /** Người chơi đang cầm người nhận (null = AI cầm). */
  confessorPlayerId: PlayerId | null;
  /** Phiếu cuối của từng nhân vật có mặt. */
  votes: Partial<Record<ActorId, 'a' | 'b' | 'c'>>;
  /** Nhân vật nào do người thật cầm lúc bỏ phiếu. */
  humanActors: ActorId[];
  tieBrokenByMatch: boolean;
  /** Nghi phạm bị vạch mặt (chỉ khi b). */
  accusedSuspect: SuspectId | null;
}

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
  /** Chỉ có ở `h3_decision`. */
  h3?: H3MetricDetail;
  /** Chỉ có ở `vat_nga`. */
  vatNga?: VatNgaMetricDetail;
}

/** Phần sim điền; tick/phase/run/earsOn do sink tự thêm. */
export type MetricDraft = Omit<MetricEvent, 'tick' | 'phase' | 'run' | 'earsOn'>;

/** T-024: dựng sự kiện `h3_decision` từ trạng thái ngay sau khi H3 chốt phiếu. */
export function buildH3DecisionMetric(state: GameState): MetricDraft | null {
  const h3 = state.h3State;
  if (h3.winningChoice === 'none') return null;
  const confessor = h3.winningChoice === 'a' ? state.h3Confessor : null;
  let confessorPlayerId: PlayerId | null = null;
  const humanActors: ActorId[] = [];
  for (const p of Object.values(state.players)) {
    if (!p.actorId) continue;
    humanActors.push(p.actorId);
    if (confessor && p.actorId === confessor) confessorPlayerId = p.id;
  }
  return {
    kind: 'h3_decision',
    guardId: null,
    speakerPlayerId: confessorPlayerId,
    speakerActorId: confessor,
    voiceLevel: null,
    distTiles: null,
    inMask: false,
    h3: {
      choice: h3.winningChoice,
      confessorActorId: confessor,
      confessorPlayerId,
      votes: { ...h3.votes },
      humanActors,
      tieBrokenByMatch: h3.tieBrokenByMatch,
      accusedSuspect: h3.winningChoice === 'b' ? h3.winningSuspect ?? null : null,
    },
  };
}

/** T-024: tổng hợp nhiều ván (gộp log các lượt thử) để đo ngưỡng 70% của critic 9.3. */
export function summarizeH3Decisions(events: readonly MetricEvent[]): {
  games: number;
  byChoice: Record<'a' | 'b' | 'c', number>;
  aNonCostlyConfessor: number;
  aNonCostlyShare: number;
  needsCostForA: boolean;
} {
  const byChoice = { a: 0, b: 0, c: 0 };
  let aNonCostly = 0;
  let games = 0;
  for (const ev of events) {
    if (ev.kind !== 'h3_decision' || !ev.h3) continue;
    games += 1;
    byChoice[ev.h3.choice] += 1;
    if (ev.h3.choice === 'a' && ev.h3.confessorActorId !== H3_METRIC_RULES.costlyConfessor) aNonCostly += 1;
  }
  const share = games > 0 ? aNonCostly / games : 0;
  return {
    games,
    byChoice,
    aNonCostlyConfessor: aNonCostly,
    aNonCostlyShare: share,
    needsCostForA: games > 0 && share > H3_METRIC_RULES.aNonUtShareMax,
  };
}

/** T-039 #5 (D14): tổng số lần Vật ngã — cả log và theo từng lượt thử (`run`). "Cuối ván có tổng số lần". */
export function summarizeVatNga(events: readonly MetricEvent[]): { total: number; byRun: Record<number, number> } {
  const byRun: Record<number, number> = {};
  let total = 0;
  for (const ev of events) {
    if (ev.kind !== 'vat_nga') continue;
    total += 1;
    byRun[ev.run] = (byRun[ev.run] ?? 0) + 1;
  }
  return { total, byRun };
}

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

  /** T-024: tóm tắt H3 của log này (xem summarizeH3Decisions). */
  h3Summary(): ReturnType<typeof summarizeH3Decisions> {
    return summarizeH3Decisions(this.events);
  }

  /** T-039 #5: tổng số lần Vật ngã của log này (xem summarizeVatNga). */
  vatNgaSummary(): ReturnType<typeof summarizeVatNga> {
    return summarizeVatNga(this.events);
  }

  duoHearShare(): number {
    return this.duoActiveSamples > 0 ? this.duoHeardSamples / this.duoActiveSamples : 0;
  }
}
