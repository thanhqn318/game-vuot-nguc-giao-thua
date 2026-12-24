import { CHARACTERS } from '../../data/characters';
import { FULL_DOCK_SPOTS } from '../../data/levelsFull';
import { CELLAR_RIDDLES, W1_STORY } from '../../data/puzzles';
import { safeSpotForLevel } from '../../data/schedule';
import { SUSPECT_INFO } from '../../data/storyFull';
import { tileCenterPx } from '../level';
import { LogFn, removeBagItemAt } from '../interact';
import { GameState, PlayerSlot } from '../types';

/**
 * Bản đầy đủ — CÂU ĐỐ & ĐƯỜNG DÂY: W1, W2 (đố hầm), W4, Bảy Thận (P9, P5 dự phòng, trình giấy), trạm xá (P7).
 * Tách từ `m2Features.ts` (T-035 #7) — KHÔNG đổi hành vi: thân hàm giữ nguyên chữ, thứ tự gọi mỗi tick giữ nguyên.
 */

/** Bước 5 của stepM2Features. */
export function stepW4Backup(state: GameState, log?: LogFn): void {
  // 5. Dự phòng W4 lúc 21:00 nếu P5 đã gửi qua Bảy Thận
  if (state.day === 29 && state.w4UnlockedAtNight29 && !state.cluesRead.includes('w4_unlocked')) {
    state.cluesRead.push('w4_unlocked');
    log?.(state, 'w4', 'W4 mở sớm qua tin Bảy Thận gửi về buồng!');
  }
}

export function applyW1GuessBrick(state: GameState, player: PlayerSlot, brickIndex: number, log?: LogFn): void {
  if (state.w1Solved || !player.actorId) return;
  const actor = state.actors[player.actorId];
  const wallPt = tileCenterPx({ x: 11, y: 20 });
  if (Math.hypot(actor.x - wallPt.x, actor.y - wallPt.y) > 48) return;
  if (brickIndex === 2) {
    state.w1Solved = true;
    state.puzzlesSolved.W1 = true;
    if (!actor.storyItems.includes('ledger_1')) actor.storyItems.push('ledger_1');
    log?.(state, 'w1', `${CHARACTERS[actor.id].name} tìm thấy ${W1_STORY.coverNote} (Sổ Chạp 1)!`);
  } else {
    actor.bubble = { text: 'Viên gạch chắc nịch.', remainingMs: 1800 };
  }
}

export function applyW4GuessSpot(state: GameState, player: PlayerSlot, spotIndex: number, log?: LogFn): void {
  if (state.w4Solved || !player.actorId) return;
  if (!state.puzzlesSolved.P5 && !state.w4UnlockedAtNight29) return;
  const spot = FULL_DOCK_SPOTS[spotIndex];
  if (!spot) return;
  if (spot.isCoracle) {
    state.w4Solved = true;
    state.puzzlesSolved.W4 = true;
    state.coracleSpotIndex = spotIndex;
    log?.(state, 'w4', `Giải xong W4: Đã đánh dấu gốc phi lao thứ 3 (${spot.label})!`);
  } else {
    state.actors[player.actorId].bubble = { text: 'Không khớp câu vè ngư dân.', remainingMs: 1800 };
  }
}

export function applyBayThanAction(
  state: GameState,
  player: PlayerSlot,
  op: 'give_medicine' | 'give_p5_backup' | 'show_pass',
  log?: LogFn
): void {
  if (!player.actorId) return;
  const actor = state.actors[player.actorId];
  const bt = state.enemies.find((e) => e.kind === 'bay_than');
  if (!bt || Math.hypot(bt.x - actor.x, bt.y - actor.y) > 48) return;

  if (op === 'give_medicine') {
    const idx = actor.storyItems.indexOf('medicine');
    if (idx === -1) return;
    actor.storyItems.splice(idx, 1);
    state.flags.giup_bay_than = true;
    state.puzzlesSolved.P9 = true;
    state.puzzlesDone.P9 = 'done';
    log?.(state, 'bay_than', `${CHARACTERS[actor.id].name} đưa thuốc cho Bảy Thận — mở đường Cổng phụ!`);
  } else if (op === 'give_p5_backup' && state.flags.giup_bay_than) {
    const bIdx = actor.bag.findIndex((it, i) => it === 'banh_tet' && actor.bagPayloads[i] === 'p5_note');
    if (bIdx === -1) return;
    removeBagItemAt(actor, bIdx);
    state.w4UnlockedAtNight29 = true;
    state.puzzlesSolved.P5 = true;
    state.puzzlesDone.P5 = 'backup';
    log?.(state, 'bay_than', 'Bảy Thận nhận bánh tét giấu thư P5 (dự phòng).');
  } else if (op === 'show_pass' && state.phase === 'night30' && state.flags.giup_bay_than && actor.bag.includes('fake_pass')) {
    state.night30SideGateOpenMs = 8000;
    state.tileOverrides['30,8'] = 'I';
    if (state.flags.duong_ra === 'none') state.flags.duong_ra = 'cong_phu';
    log?.(state, 'dem30', 'Bảy Thận mở cổng phụ K4 8 s!');
  }
}

export function applyRequestClinicVisit(state: GameState, player: PlayerSlot, log?: LogFn): void {
  if (!player.actorId || state.day < 28 || state.phase !== 'work_afternoon') return;
  if (state.clockMinutes < 14 * 60 || state.clockMinutes >= 15 * 60) return;
  state.clinicPassActorToday = player.actorId;
  const actor = state.actors[player.actorId];
  const txSpot = tileCenterPx(safeSpotForLevel(state.levelId, 'tram_xa'));
  actor.x = txSpot.x;
  actor.y = txSpot.y;
  if (state.flags.tin_bac_si) {
    if (!actor.storyItems.includes('ledger_2')) actor.storyItems.push('ledger_2');
    if (!actor.storyItems.includes('medicine')) actor.storyItems.push('medicine');
    state.puzzlesSolved.P7 = true;
    state.puzzlesDone.P7 = 'done';
    log?.(state, 'tram_xa', `Bác sĩ Marchand trao Sổ Chạp 2 + Thuốc cho ${CHARACTERS[actor.id].name}!`);
  } else {
    log?.(state, 'tram_xa', `${CHARACTERS[actor.id].name} vào trạm xá khám bệnh.`);
  }
}

export function solveNextCellarRiddle(state: GameState, answerWord: string, log?: LogFn): boolean {
  const riddle =
    state.cellarRiddlesSolved === 0
      ? CELLAR_RIDDLES.riddle1
      : state.cellarRiddlesSolved === 1
        ? CELLAR_RIDDLES.riddle2
        : null;
  if (!riddle || answerWord !== riddle.answerWord) return false;
  state.cellarRiddlesSolved += 1;
  const info = SUSPECT_INFO[state.chiDiemId];
  if (!state.cluesRead.includes('clue_2')) {
    state.cluesRead.push('clue_2');
    log?.(state, 'ham', `Ông Cả gõ trả Manh mối 2: ${info.clue2Text}`);
  } else if (!state.cluesRead.includes('clue_1')) {
    state.cluesRead.push('clue_1');
    log?.(state, 'ham', `Ông Cả kể Manh mối 1: ${info.clue1Text}`);
  }
  return true;
}
