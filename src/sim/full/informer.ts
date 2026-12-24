import { FULL_FAKE_HIDING_SPOTS } from '../../data/levelsFull';
import { SUSPECT_INFO } from '../../data/storyFull';
import { LogFn } from '../interact';
import { GameState, PlayerSlot, SuspectId } from '../types';

/**
 * Bản đầy đủ — KẺ CHỈ ĐIỂM: bẫy tin giả (rải tin, tự lộ lúc 19:00 ngày 28).
 * Tách từ `m2Features.ts` (T-035 #7) — KHÔNG đổi hành vi: thân hàm giữ nguyên chữ, thứ tự gọi mỗi tick giữ nguyên.
 */

/** Bước 3 của stepM2Features. */
export function stepFakeRumorTrap(state: GameState, log?: LogFn): void {
  // 3. Bẫy tin giả (Ngày 28 19:00): nếu đã rải cho đúng chiDiemId -> lộ ngay!
  if (
    state.day === 28 &&
    state.phase === 'evening' &&
    state.clockMinutes >= 19 * 60 &&
    state.flags.thu_tin_gia &&
    !state.flags.chi_diem_lo &&
    state.fakeCluePlantedTo[state.chiDiemId] &&
    !state.fakeClueTriggeredBy
  ) {
    state.fakeClueTriggeredBy = state.chiDiemId;
    state.flags.chi_diem_lo = true;
    const spot = FULL_FAKE_HIDING_SPOTS[state.chiDiemId];
    state.meetingLogs.push(`Bẫy tin giả 19:00: ${spot.logText} Kẻ chỉ điểm (${SUSPECT_INFO[state.chiDiemId].name}) tự lộ!`);
    log?.(state, 'chi_diem', `Bẫy tin giả thành công: ${SUSPECT_INFO[state.chiDiemId].name} đã lộ mặt!`);
  }
}

export function applyPlantFakeRumor(state: GameState, player: PlayerSlot, suspectId: SuspectId, log?: LogFn): void {
  if (!state.flags.thu_tin_gia || player.actorId !== 'thay_khai') return;
  const enemy = state.enemies.find((e) => e.kind === 'suspect' && e.suspectId === suspectId);
  if (!enemy || Math.hypot(enemy.x - state.actors.thay_khai.x, enemy.y - state.actors.thay_khai.y) > 36) return;
  state.fakeCluePlantedTo[suspectId] = true;
  log?.(state, 'tin_gia', `Khải kể chỗ giấu giả (${FULL_FAKE_HIDING_SPOTS[suspectId].placeLabel}) cho ${SUSPECT_INFO[suspectId].name}.`);
}
