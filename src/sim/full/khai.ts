import { AI_RULES } from '../../data/ai';
import { CHARACTERS } from '../../data/characters';
import { ENEMY_STATS } from '../../data/enemies';
import { findZoneAtPx, getLevel } from '../level';
import { LogFn, removeBagItemAt } from '../interact';
import { ActorId, GameState, PlayerSlot } from '../types';

/**
 * Bản đầy đủ — KỸ NĂNG phím Q: Khải (Ăn nói, Giải thích giúp, Đọc & viết) và Vật ngã của Hai Lò.
 * Tách từ `m2Features.ts` (T-035 #7) — KHÔNG đổi hành vi: thân hàm giữ nguyên chữ, thứ tự gọi mỗi tick giữ nguyên.
 */

export function handleM2Skill(state: GameState, player: PlayerSlot, log?: LogFn): void {
  if (!player.actorId) return;
  const actor = state.actors[player.actorId];
  if (!actor || actor.inCellar || actor.caughtNight30 || actor.escort) return;

  if (actor.id === 'thay_khai') {
    // Ăn nói: đứng <= 24 px địch/nghi phạm -> giữ chân 12 000 ms (Cai Hứa 6000 ms), hủy suspectReport
    if (actor.skillCooldownMs > 0) {
      actor.bubble = { text: 'Đang hồi Ăn nói…', remainingMs: AI_RULES.bubbleMs };
      return;
    }
    const nearEnemy = state.enemies.find(
      (e) => e.kind !== 'searchlight' && e.kind !== 'scarecrow' && Math.hypot(e.x - actor.x, e.y - actor.y) <= 28
    );
    if (nearEnemy) {
      const holdMs = nearEnemy.kind === 'cai_hua' ? 6000 : 12000;
      nearEnemy.alertState = 'pause';
      nearEnemy.stateTimerMs = holdMs;
      nearEnemy.bubble = { text: 'Đang nghe Khải…', remainingMs: 2500 };
      actor.skillCooldownMs = 10000;
      if (state.suspectReport && nearEnemy.kind === 'suspect' && nearEnemy.suspectId === state.suspectReport.suspectId) {
        state.suspectReport = null;
        log?.(state, 'khai', 'Khải Ăn nói cắt ngang kẻ chỉ điểm đang đi báo!');
      } else {
        log?.(state, 'khai', `Thầy Khải giữ chân ${ENEMY_STATS[nearEnemy.kind].name} (${holdMs / 1000} s).`);
      }
      return;
    }
    // Không có địch gần -> thử Giải thích giúp đồng đội <= 48 px
    if (!state.khaiExplainUsedToday) {
      const mate = Object.values(state.actors).find(
        (m) => m.id !== 'thay_khai' && !m.inCellar && m.suspicion > 0 && Math.hypot(m.x - actor.x, m.y - actor.y) <= 48
      );
      if (mate) {
        applyKhaiExplain(state, player, mate.id, log);
        return;
      }
    }
    actor.bubble = { text: 'Đứng gần lính/bạn để dùng chiêu Q.', remainingMs: AI_RULES.bubbleMs };
    return;
  }

  if (actor.id === 'hai_lo') {
    if (state.phase === 'night30' || state.phase === 'night30_m1') {
      const near = state.enemies.find((e) => Math.hypot(e.x - actor.x, e.y - actor.y) <= 28);
      if (near?.kind === 'cai_hua') {
        actor.bubble = { text: 'Không vật được Cai Hứa!', remainingMs: AI_RULES.bubbleMs };
        return;
      }
      if (near && (near.kind === 'guard_patrol' || near.kind === 'guard_post')) {
        if (actor.skillCooldownMs > 0) return;
        near.alertState = 'pause';
        near.stateTimerMs = 8000;
        near.bubble = { text: 'Á!', remainingMs: 2000 };
        actor.skillCooldownMs = 25000;
        log?.(state, 'hai_lo', 'Chú Hai Lò vật ngã lính gác (8 s)!');
        return;
      }
    }
    actor.bubble = { text: 'Vật ngã dùng sát lính ở Đêm 30.', remainingMs: AI_RULES.bubbleMs };
  }
}

export function applyKhaiExplain(state: GameState, player: PlayerSlot, targetId: ActorId, log?: LogFn): void {
  if (player.actorId !== 'thay_khai' || state.khaiExplainUsedToday) return;
  const khai = state.actors.thay_khai;
  const target = state.actors[targetId];
  if (!target || target.id === 'thay_khai' || khai.inCellar || target.inCellar) return;
  if (Math.hypot(khai.x - target.x, khai.y - target.y) > 48) return;

  state.khaiExplainUsedToday = true;
  if (target.suspicion > 0) {
    target.suspicion = Math.max(0, target.suspicion - 30);
    khai.ganBo = Math.min(100, khai.ganBo + 10);
  }
  log?.(state, 'khai', `Thầy Khải giải thích giúp ${CHARACTERS[targetId].name} (-30 Nghi ngờ).`);
}

export function applyKhaiWrite(
  state: GameState,
  player: PlayerSlot,
  doc: 'letter' | 'p5_note' | 'fake_pass',
  log?: LogFn
): void {
  if (player.actorId !== 'thay_khai') return;
  const khai = state.actors.thay_khai;
  const zoneId = findZoneAtPx(getLevel(state.levelId), khai.x, khai.y)?.id;
  if (zoneId !== 'buong_nam' && zoneId !== 'nha_an') return;

  if (doc === 'letter') {
    const holder = Object.values(state.actors).find((a) => a.storyItems.includes('letter_blank'));
    if (holder && Math.hypot(holder.x - khai.x, holder.y - khai.y) <= 48) {
      holder.storyItems = holder.storyItems.map((s) => (s === 'letter_blank' ? 'letter_written' : s));
      log?.(state, 'khai', 'Thầy Khải viết xong thư gửi mạ cho Tí.');
    }
  } else if (doc === 'p5_note') {
    if (!khai.storyItems.includes('p5_note')) {
      khai.storyItems.push('p5_note');
      log?.(state, 'khai', 'Thầy Khải soạn xong thư mật P5.');
    }
  } else if (doc === 'fake_pass') {
    const pIdx = khai.bag.indexOf('paper');
    const sIdx = khai.bag.indexOf('potato_stamp');
    if (pIdx !== -1 && sIdx !== -1) {
      const high = Math.max(pIdx, sIdx);
      const low = Math.min(pIdx, sIdx);
      removeBagItemAt(khai, high);
      removeBagItemAt(khai, low);
      khai.bag.push('fake_pass');
      khai.bagPayloads.push(null);
      state.puzzlesDone.P10 = 'done';
      state.puzzlesSolved.P10 = true;
      log?.(state, 'khai', 'Thầy Khải làm xong Giấy thông hành giả (R5)!');
    }
  }
}
