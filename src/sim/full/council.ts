import { DAY29_SIGN_MINUTES } from '../../data/schedule';
import { CONFRONT_STORY, H1_STORY, H5_STORY } from '../../data/storyFull';
import { LogFn } from '../interact';
import { nextRandom } from '../rng';
import { controllerOf } from '../state';
import { clampSuspicion } from '../zones';
import { ActorId, GameState, PlayerSlot } from '../types';

/**
 * Bản đầy đủ — HỘI Ý & ĐỐI CHẤT: H1, H5 (bỏ phiếu, đếm ngược), 2 dấu hiệu ngày 29, đối chất 19:00 ngày 29.
 * Tách từ `m2Features.ts` (T-035 #7) — KHÔNG đổi hành vi: thân hàm giữ nguyên chữ, thứ tự gọi mỗi tick giữ nguyên.
 */

/** Bước 1–2 của stepM2Features: tự mở H1 lúc 11:00 ngày 27, đếm ngược Hội ý H1 & H5. */
export function stepCouncilTimers(state: GameState, dtMs: number, log?: LogFn): void {
  // 1. Tự kích hoạt H1 lúc 11:00 Ngày 27
  if (state.day === 27 && state.phase === 'meal' && !state.h1State.triggered) {
    state.h1State.triggered = true;
    state.h1State.active = true;
    state.h1State.phase = 'deliberate';
    state.h1State.phaseTimerMs = 15000;
    log?.(state, 'hoi_y', H1_STORY.title);
  }

  // 2. Đếm ngược Hội ý H1 & H5
  if (state.h1State.active && state.h1State.phase === 'deliberate') {
    state.h1State.phaseTimerMs = Math.max(0, state.h1State.phaseTimerMs - dtMs);
    if (state.h1State.phaseTimerMs <= 0) {
      resolveH1Votes(state, log);
    }
  }
  if (state.h5State.active && state.h5State.phase === 'deliberate') {
    state.h5State.phaseTimerMs = Math.max(0, state.h5State.phaseTimerMs - dtMs);
    if (state.h5State.phaseTimerMs <= 0) {
      resolveH5Votes(state, log);
    }
  }
}

/** Bước 4 của stepM2Features. */
export function stepDay29Signs(state: GameState, log?: LogFn): void {
  // 4. Dấu hiệu 1 & 2 của Hai Lò ngày 29 (T-038 #7: đúng 11:00 / 12:00 theo GDD 5.2.2; T-043 đổi sang tương tác)
  if (state.day === 29 && state.flags.bep_khai) {
    if (state.phase === 'meal' && !state.signFishSeen && state.clockMinutes >= DAY29_SIGN_MINUTES.fish) {
      state.signFishSeen = true;
      log?.(state, 'dau_hieu', 'Dấu hiệu 1: Dưới đáy bát của Hai Lò có khúc cá thừa lạ.');
    }
    if (state.phase === 'work_afternoon' && !state.signWallSeen && state.clockMinutes >= DAY29_SIGN_MINUTES.wall) {
      state.signWallSeen = true;
      log?.(state, 'dau_hieu', 'Dấu hiệu 2: Lính tuần dừng đo dưới chân tường biển.');
    }
  }
}

export function applyH1Vote(state: GameState, player: PlayerSlot, choice: 'a' | 'b' | 'c', log?: LogFn): void {
  if (!state.h1State.active || state.h1State.phase !== 'deliberate' || !player.actorId) return;
  state.h1State.votes[player.actorId] = choice;
  const allHumanVoted = Object.values(state.players).every(
    (p) => !p.actorId || state.h1State.votes[p.actorId] !== undefined
  );
  if (allHumanVoted) resolveH1Votes(state, log);
}

function resolveCouncilVotes<T extends string>(
  state: GameState,
  votes: Partial<Record<ActorId, T>>,
  aiLeans: Record<ActorId, T>,
  choices: readonly T[]
): {
  winner: T;
  finalVotes: Partial<Record<ActorId, T>>;
  aiVotes: Partial<Record<ActorId, { choice: T; persuaded: boolean }>>;
  tieBroken: boolean;
} {
  const present = (['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'] as ActorId[]).filter(
    (id) => !state.actors[id].inCellar && !state.actors[id].caughtNight30
  );
  const finalVotes: Partial<Record<ActorId, T>> = {};
  const counts: Record<string, number> = {};
  for (const c of choices) counts[c] = 0;

  let leaderId: ActorId = state.mainActor;
  if (!present.includes(leaderId) && present.length > 0) leaderId = present[0];
  let leaderChoice = votes[leaderId] ?? aiLeans[leaderId];

  for (const id of present) {
    if (controllerOf(state, id) !== null) {
      const ch = votes[id] ?? aiLeans[id];
      finalVotes[id] = ch;
      if (id === leaderId) leaderChoice = ch;
    }
  }

  const aiVotes: Partial<Record<ActorId, { choice: T; persuaded: boolean }>> = {};
  const thresh = leaderId === 'thay_khai' ? 50 : 60;
  const leaderGan = state.actors[leaderId]?.ganBo ?? 40;
  for (const id of present) {
    if (controllerOf(state, id) !== null) continue;
    const def = aiLeans[id];
    const persuaded = def !== leaderChoice && leaderGan >= thresh;
    const ch = def === leaderChoice ? def : persuaded ? leaderChoice : def;
    finalVotes[id] = ch;
    aiVotes[id] = { choice: ch, persuaded };
  }

  for (const id of present) {
    const ch = finalVotes[id];
    if (ch) counts[ch] = (counts[ch] ?? 0) + 1;
  }

  let bestCount = -1;
  let tied: T[] = [];
  for (const c of choices) {
    const n = counts[c] ?? 0;
    if (n > bestCount) {
      bestCount = n;
      tied = [c];
    } else if (n === bestCount) {
      tied.push(c);
    }
  }
  let tieBroken = false;
  let winner = tied[0];
  if (tied.length > 1) {
    let bestGan = -1;
    let ganTied: T[] = [];
    for (const c of tied) {
      const maxG = Math.max(
        ...present.filter((id) => finalVotes[id] === c).map((id) => state.actors[id].ganBo),
        -1
      );
      if (maxG > bestGan) {
        bestGan = maxG;
        ganTied = [c];
      } else if (maxG === bestGan) {
        ganTied.push(c);
      }
    }
    if (ganTied.length > 1) {
      tieBroken = true;
      winner = ganTied[Math.floor(nextRandom(state) * ganTied.length)];
    } else {
      winner = ganTied[0];
    }
  }
  return { winner, finalVotes, aiVotes, tieBroken };
}

export function resolveH1Votes(state: GameState, log?: LogFn): void {
  if (!state.h1State.active) return;
  const res = resolveCouncilVotes(state, state.h1State.votes, H1_STORY.aiLeans, ['a', 'b', 'c'] as const);
  state.h1State.votes = res.finalVotes;
  state.h1State.aiVotes = res.aiVotes;
  state.h1State.tieBrokenByMatch = res.tieBroken;
  state.h1State.winningChoice = res.winner;
  state.h1State.phase = 'done';
  state.h1State.active = false;

  if (res.winner === 'a') {
    state.flags.thu_tin_gia = true;
    state.meetingLogs.push('H1 (27 Tết): Thử kẻ chỉ điểm bằng tin giả.');
  } else if (res.winner === 'b') {
    state.meetingLogs.push('H1 (27 Tết): Giấu kín — kẻ chỉ điểm tạm không báo cáo tới hết ngày 28.');
  } else {
    state.flags.tin_bac_si = true;
    state.actors.thay_khai.suspicion = clampSuspicion(state.actors.thay_khai.suspicion + 20);
    state.meetingLogs.push('H1 (27 Tết): Nhờ bác sĩ Marchand (Khải +20 Nghi ngờ).');
  }
  log?.(state, 'hoi_y', H1_STORY.results[res.winner]);
}

export function applyH5Vote(state: GameState, player: PlayerSlot, choice: 'a' | 'b', log?: LogFn): void {
  if (!state.h5State.active || state.h5State.phase !== 'deliberate' || !player.actorId) return;
  state.h5State.votes[player.actorId] = choice;
  const allHumanVoted = Object.values(state.players).every(
    (p) => !p.actorId || state.h5State.votes[p.actorId] !== undefined
  );
  if (allHumanVoted) resolveH5Votes(state, log);
}

export function resolveH5Votes(state: GameState, log?: LogFn): void {
  if (!state.h5State.active) return;
  const res = resolveCouncilVotes(state, state.h5State.votes, H5_STORY.aiLeans, ['a', 'b'] as const);
  state.h5State.votes = res.finalVotes;
  state.h5State.aiVotes = res.aiVotes;
  state.h5State.tieBrokenByMatch = res.tieBroken;
  state.h5State.winningChoice = res.winner;
  state.h5State.phase = 'done';
  state.h5State.active = false;

  state.flags.cho_nhau = res.winner === 'a';
  state.meetingLogs.push(`H5 (23:55): ${res.winner === 'a' ? 'Chờ đủ người' : 'Đi trước'}.`);
  log?.(state, 'hoi_y', H5_STORY.results[res.winner]);
}

export function applyConfrontStart(state: GameState, player: PlayerSlot, log?: LogFn): void {
  if (state.day !== 29 || state.phase !== 'evening' || state.clockMinutes < 19 * 60) return;
  if (state.confrontation.triggered || !player.actorId) return;
  const eligibleA = state.flags.bep_khai && (state.actors.hai_lo.ganBo >= 60 || (state.signFishSeen && state.signWallSeen));
  const eligibleB = !state.flags.bep_khai && state.actors.hai_lo.ganBo >= 60;
  if (!eligibleA && !eligibleB) return;

  state.confrontation.triggered = true;
  state.confrontation.active = true;
  state.confrontation.branch = eligibleA ? 'A' : 'B';
  if (eligibleB) {
    state.actors.hai_lo.ganBo = Math.max(0, state.actors.hai_lo.ganBo - 10);
    state.confrontation.active = false;
    state.meetingLogs.push('Đối chất 29: Hai Lò không khai, cả nhóm mất -10 Gắn bó vì nghi oan.');
    log?.(state, 'doi_chat', CONFRONT_STORY.branchBText);
  } else {
    log?.(state, 'doi_chat', CONFRONT_STORY.branchAPrompt);
  }
}

export function applyConfrontChoice(state: GameState, player: PlayerSlot, choice: 'confess' | 'deny', log?: LogFn): void {
  if (!state.confrontation.active || state.confrontation.branch !== 'A') return;
  // Chỉ người cầm Hai Lò được chọn thay Hai Lò. Ngoại lệ: chơi đơn mà Hai Lò do AI cầm (chỉ có 1 người, tránh kẹt).
  const haiLoHolder = Object.values(state.players).find((p) => p.actorId === 'hai_lo');
  const allowed = player.actorId === 'hai_lo' || (state.mode === 'solo' && !haiLoHolder && Boolean(player.actorId));
  if (!allowed) return;
  state.confrontation.choice = choice;
  state.confrontation.active = false;
  if (choice === 'confess') {
    state.flags.bep_thu_nhan = true;
    state.actors.hai_lo.ganBo = Math.max(0, state.actors.hai_lo.ganBo - 20);
    state.meetingLogs.push('Đối chất 29: Hai Lò thú nhận & hẹn giờ giả 1:00 với Cai Hứa (-20 Gắn bó).');
    log?.(state, 'doi_chat', CONFRONT_STORY.confessText);
  } else {
    state.meetingLogs.push('Đối chất 29: Hai Lò giữ im lặng khi bị gặng hỏi.');
    log?.(state, 'doi_chat', CONFRONT_STORY.denyText);
  }
}
