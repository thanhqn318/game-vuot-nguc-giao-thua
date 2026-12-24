/**
 * Phím tương tác E / tay cầm A ở phía người chơi (T-030, T-031, T-032 — GDD §3.1, §5.5):
 * - Ở góc gõ, bàn gõ đang đóng: nhấn = mở bàn gõ (từ 20:00, W3 chưa xong: bắt đầu luôn W3 với Ông Cả).
 * - Ở góc gõ, bàn gõ đang mở: bấm xuống gửi `knock_press`, nhả gửi `knock_tap` kèm thời lượng giữ. Lúc này E không
 *   gây tương tác nào khác.
 * - Cú bấm đã "tiêu" cho việc khác (mở bàn gõ, đổi nhân vật, tạm dừng, cú gõ bị hủy) → phải NHẢ phím thật rồi bấm lại
 *   mới tương tác được.
 *
 * Không dùng Phaser (scene truyền vào trạng thái từng khung) để `sim:test` chạy được cùng SimSession thật.
 */
import { W3_STORY } from '../data/puzzles';
import { findNearestInteractable } from '../sim/interact';
import { isAtKnockSpot } from '../sim/storyEvents';
import type { ActorId, CommandDraft, GameState, HeldInput, PlayerId } from '../sim/types';

/** Những gì `InteractKeys.frame()` cần từ scene ở mỗi khung hình. Scene giữ một object và sửa tại chỗ. */
export interface InteractKeyFrame {
  state: GameState;
  playerId: PlayerId;
  /** Nhân vật người chơi đang cầm THEO `state` — lệnh đổi nhân vật vừa gửi có thể chưa được áp. */
  localActor: ActorId | null;
  /** Bàn gõ tường đang mở. */
  boardOpen: boolean;
  /** Đồng hồ khung hình (ms) — đo thời lượng giữ phím gõ. */
  nowMs: number;
  /** Nút A tay cầm đang giữ (cùng vai với E). */
  padA: boolean;
  send: (cmd: CommandDraft) => void;
  openBoard: () => void;
}

export class InteractKeys {
  /** Phải NHẢ phím thật (E / A) rồi mới tương tác được. */
  private requireRelease = false;
  /** Phím gõ (E / A) khung trước — bắt cạnh bấm xuống. */
  private prevKeyHeld = false;
  /** `nowMs` lúc bấm xuống để gõ; −1 = không đang giữ để gõ. */
  private pressAt = -1;
  /** Nhân vật đang giữ phím để gõ — đổi nhân vật giữa chừng thì hủy cú giữ. */
  private pressActor: ActorId | null = null;

  reset(): void {
    this.requireRelease = false;
    this.prevKeyHeld = false;
    this.pressAt = -1;
    this.pressActor = null;
  }

  /** Đang giữ E / A để gõ (đã gửi `knock_press`, chưa nhả). */
  get knockHeld(): boolean {
    return this.pressAt >= 0;
  }

  /** Bỏ cú giữ đang dở (không ghi tiếng gõ). */
  cancelKnock(send: (cmd: CommandDraft) => void, playerId: PlayerId): void {
    if (this.pressAt < 0) return;
    this.pressAt = -1;
    this.pressActor = null;
    send({ type: 'knock_cancel', playerId });
  }

  /**
   * Đổi nhân vật (phím 1–4): hủy cú giữ của nhân vật cũ TRƯỚC lệnh đổi (lệnh nhả không bị tính cho nhân vật mới),
   * và nếu phím đang giữ thì nhân vật mới chỉ tương tác sau khi nhả ra bấm lại.
   */
  onSwitchActor(physicalHeld: boolean, send: (cmd: CommandDraft) => void, playerId: PlayerId): void {
    if (physicalHeld) this.requireRelease = true;
    this.cancelKnock(send, playerId);
  }

  /** Tạm dừng khi đang giữ để gõ → hủy cú giữ; chơi tiếp thì phải nhả rồi bấm lại. */
  onPause(send: (cmd: CommandDraft) => void, playerId: PlayerId): void {
    if (this.pressAt < 0) return;
    this.cancelKnock(send, playerId);
    this.requireRelease = true;
  }

  /** Mở ô chat khi đang giữ để gõ → hủy cú giữ (bàn phím bị khóa nên sẽ không thấy lệnh nhả thật). */
  onKeyboardBlocked(send: (cmd: CommandDraft) => void, playerId: PlayerId): void {
    if (this.pressAt < 0) return;
    this.cancelKnock(send, playerId);
    this.prevKeyHeld = false;
  }

  /** Xử lý E / A của một khung; trả về `HeldInput` để gửi cho sim (interact đã lọc). */
  frame(f: InteractKeyFrame, heldIn: HeldInput): HeldInput {
    const physical = heldIn.interact || f.padA;
    let held = physical && !heldIn.interact ? { ...heldIn, interact: true } : heldIn;
    const justDown = physical && !this.prevKeyHeld;
    this.prevKeyHeld = physical;

    const aid = f.localActor;
    const actor = aid ? f.state.actors[aid] : null;
    const atKnock = Boolean(actor && isAtKnockSpot(f.state, actor));

    // T-031: đang giữ mà rời góc gõ / đóng bàn / đổi nhân vật → HỦY cú giữ (không ghi tiếng gõ, sim chạy lại
    // đồng hồ ngắt từ ngay). Phím vẫn đang giữ thì phải nhả ra mới tương tác tiếp, tránh E lỡ tay mở thứ khác.
    if (this.pressAt >= 0 && (!f.boardOpen || !atKnock || aid !== this.pressActor)) {
      this.cancelKnock(f.send, f.playerId);
      if (physical) this.requireRelease = true;
    }

    if (f.boardOpen && atKnock) {
      if (justDown && this.pressAt < 0) {
        this.pressAt = f.nowMs;
        this.pressActor = aid;
        f.send({ type: 'knock_press', playerId: f.playerId });
      } else if (!physical && this.pressAt >= 0) {
        const durationMs = Math.max(0, Math.round(f.nowMs - this.pressAt));
        this.pressAt = -1;
        this.pressActor = null;
        f.send({ type: 'knock_tap', playerId: f.playerId, durationMs });
      }
      held = { ...held, interact: false };
    } else if (!f.boardOpen && justDown && actor && findNearestInteractable(f.state, actor)?.kind === 'knock') {
      f.openBoard();
      if (f.state.clockMinutes >= W3_STORY.unlockMinutes && !f.state.puzzlesSolved.W3) {
        f.send({ type: 'w3_start', playerId: f.playerId });
      }
      // Cú nhấn này chỉ để mở bàn; phải nhả E rồi bấm lại mới gõ / tương tác.
      this.requireRelease = true;
      held = { ...held, interact: false };
    }

    // T-032 (N1): chỉ mở khóa khi phím THẬT đã nhả. Không dựa vào `held.interact`: nhánh gõ ở trên ép nó về false
    // dù E vẫn đang giữ — vd khung bấm đổi nhân vật, lệnh đổi chưa áp nên nhân vật cũ vẫn "đứng ở góc gõ, bàn mở";
    // nếu mở khóa ở đó thì khung sau nhân vật mới thấy E đang giữ như một cú bấm mới và tự tương tác.
    if (this.requireRelease) {
      if (!physical) this.requireRelease = false;
      else if (held.interact) held = { ...held, interact: false };
    }
    return held;
  }
}
