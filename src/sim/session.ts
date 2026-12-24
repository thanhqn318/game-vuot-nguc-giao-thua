import { VOICE_PARAMS } from '../data/voice';
import { stepSimulation, TICK_MS } from './engine';
import { restoreReservedTiles } from './full/reservedTiles';
import { MetricsLog } from './metrics';
import { cloneState, createInitialState, NewGameParams, stateHash } from './state';
import { Command, CommandDraft, GameState, PlayerId } from './types';

/**
 * Bản ghi để phát lại tất định: tham số ván + mọi lệnh đã áp (kèm tick).
 * Cùng bản ghi → cùng GameState (so bằng stateHash). QA dùng qua window.__VNGT_DEBUG__.
 */
export interface Recording {
  version: 1;
  params: NewGameParams;
  commands: Command[];
  /** Số tick đã chạy lúc lấy bản ghi. */
  ticks: number;
  /** stateHash lúc lấy bản ghi — replay phải ra đúng giá trị này. */
  finalHash: string;
}

/**
 * Chủ trạng thái (host). Chơi đơn = host + 1 người chơi cục bộ, không mạng.
 * Online (T-009): máy chủ phòng tạo SimSession y hệt; lệnh nhận từ DataChannel đi vào enqueue()
 * qua cùng một đường; snapshot gửi đi = cloneState(session.state) (hoặc phần cắt gọn).
 *
 * Luồng: scene → enqueue(lệnh) → hàng đợi → update(delta) chạy n tick cố định 50 ms
 * → mỗi tick lấy lệnh của tick đó → stepSimulation(). Scene chỉ đọc `state` để vẽ.
 */
export class SimSession {
  state: GameState;
  readonly params: NewGameParams;
  private queue: Command[] = [];
  private accumulatorMs = 0;
  private seqByPlayer: Record<PlayerId, number> = {};
  private recorded: Command[] = [];
  paused = false;
  /** Log số đo T1–T5 (chỉ trên máy chủ phòng / chơi đơn; không thuộc GameState). */
  readonly metrics = new MetricsLog();

  /** `initial`: điểm lưu (tải ván, chuyển chủ phòng). Mọi đường tải đều qua đây. */
  constructor(params: NewGameParams, initial?: GameState) {
    this.params = params;
    this.state = initial ? cloneState(initial) : createInitialState(params);
    if (initial) {
      restoreReservedTiles(this.state);
      // Đánh số lệnh tiếp từ điểm lưu: đếm lại từ 1 thì engine coi mọi lệnh mới là lệnh cũ (seq ≤ lastSeq) và bỏ hết.
      for (const p of Object.values(this.state.players)) this.seqByPlayer[p.id] = p.lastSeq;
    }
  }

  /** Thêm lệnh của một người chơi; áp ở tick kế tiếp. Trả về lệnh đầy đủ (có seq/tick). */
  enqueue(draft: CommandDraft): Command {
    const seq = (this.seqByPlayer[draft.playerId] ?? 0) + 1;
    this.seqByPlayer[draft.playerId] = seq;
    const cmd = { ...draft, seq, tick: this.state.tick + 1 } as Command;
    this.queue.push(cmd);
    return cmd;
  }

  /**
   * Nhận lệnh đã có seq/tick (từ mạng hoặc từ bản ghi). Lệnh có tick quá khứ được dời sang tick kế tiếp
   * (host là nguồn sự thật về thời gian). Bỏ trùng theo seq do engine lo.
   */
  receive(cmd: Command): void {
    const tick = Math.max(cmd.tick, this.state.tick + 1);
    this.queue.push({ ...cmd, tick });
  }

  /** Gọi mỗi khung hình với delta thật (ms). Chạy 0..n tick cố định. */
  update(deltaMs: number): number {
    if (this.paused) return 0;
    // Kẹp delta: tab ẩn / máy giật không làm "nhảy cóc" nhiều giây (GDD 5.9.4: tab ẩn = tạm vắng).
    this.accumulatorMs += Math.min(deltaMs, 250);
    let steps = 0;
    while (this.accumulatorMs >= TICK_MS) {
      this.accumulatorMs -= TICK_MS;
      this.stepOnce();
      steps++;
    }
    return steps;
  }

  /** Chạy đúng 1 tick (debug: tua từng bước). */
  stepOnce(): void {
    const nextTick = this.state.tick + 1;
    const now: Command[] = [];
    const later: Command[] = [];
    for (const c of this.queue) (c.tick <= nextTick ? now : later).push(c);
    this.queue = later;
    for (const c of now) c.tick = nextTick;
    this.recorded.push(...now);
    stepSimulation(this.state, now, this.metrics.sink);
    const every = Math.max(1, Math.round(VOICE_PARAMS.metrics.levelSampleMs / TICK_MS));
    if (this.state.tick % every === 0) this.metrics.sampleLevels(this.state);
  }

  /** Alpha nội suy giữa 2 tick (0..1) — scene có thể dùng để vẽ mượt. */
  get interpolationAlpha(): number {
    return this.accumulatorMs / TICK_MS;
  }

  getRecording(): Recording {
    return {
      version: 1,
      params: JSON.parse(JSON.stringify(this.params)) as NewGameParams,
      commands: this.recorded.map((c) => ({ ...c })),
      ticks: this.state.tick,
      finalHash: stateHash(this.state),
    };
  }
}

/**
 * Phát lại bản ghi KHÔNG cần Phaser (chạy trong trình duyệt hoặc bất kỳ JS runtime nào).
 * `untilTick` mặc định = rec.ticks. Trả về trạng thái cuối + hash để so với rec.finalHash.
 * `onTick` (T-035, tùy chọn): gọi sau mỗi tick với trạng thái hiện tại — để kiểm `expect.at` của replay vàng.
 * Chỉ ĐỌC trạng thái trong `onTick`; sửa vào là làm hỏng phép so hash.
 */
export function replayRecording(
  rec: Recording,
  untilTick = rec.ticks,
  onTick?: (state: GameState) => void
): { state: GameState; hash: string; matches: boolean } {
  const state = createInitialState(rec.params);
  const byTick = new Map<number, Command[]>();
  for (const c of rec.commands) {
    const list = byTick.get(c.tick) ?? [];
    list.push(c);
    byTick.set(c.tick, list);
  }
  while (state.tick < untilTick) {
    stepSimulation(state, byTick.get(state.tick + 1) ?? []);
    onTick?.(state);
  }
  const hash = stateHash(state);
  return { state, hash, matches: untilTick === rec.ticks && hash === rec.finalHash };
}
