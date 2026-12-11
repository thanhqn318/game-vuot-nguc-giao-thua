import { AI_RULES } from '../data/ai';
import { CHARACTERS } from '../data/characters';
import { ENEMY_STATS } from '../data/enemies';
import { FULL_DOCK_SPOTS, FULL_FAKE_HIDING_SPOTS } from '../data/levelsFull';
import { CELLAR_RIDDLES, W1_STORY } from '../data/puzzles';
import { DAY27_ROLLCALL_MORNING_SEC, NIGHT_PHASE_RULES, safeSpotForLevel } from '../data/schedule';
import { CONFRONT_STORY, H1_STORY, H3_FULL_OPTIONS, H5_STORY, SUSPECT_INFO } from '../data/storyFull';
import { findZoneAtPx, getLevel, tileCenterPx } from './level';
import { LogFn, removeBagItemAt, sendToCellar } from './interact';
import { nextRandom } from './rng';
import { controllerOf } from './state';
import { clampSuspicion } from './zones';
import { ActorId, GameState, PlayerSlot, SuspectId } from './types';

/** Chuyển sang ngày mới trong chế độ M2 đầy đủ. */
export function onNewDayStartFull(state: GameState, newDay: 28 | 29 | 30, log?: LogFn): void {
  state.day = newDay;
  state.dailyPickups = {};
  state.dailyCrafted = { herb_pot: 0, banh_tet: 0 };
  state.talkedPairsToday = [];
  state.talkedActorsToday = [];
  state.khaiExplainUsedToday = false;
  state.clinicPassActorToday = null;

  for (const v of Object.values(state.visitRoom)) {
    v.used = false;
    v.active = false;
    v.elapsedMs = 0;
  }

  // 5:30: trừ nghi ngờ mỗi người (-25, Khải -15) & Nghe lỏm -10
  for (const id of Object.keys(state.actors) as ActorId[]) {
    const a = state.actors[id];
    const drop = id === 'thay_khai' ? 15 : 25;
    a.suspicion = Math.max(0, a.suspicion - drop);
    a.flaggedForSearchToday = false;
    a.searchLampActive = false;
    a.forbiddenPenaltyGiven = false;
  }
  state.eavesdropMeter = Math.max(0, state.eavesdropMeter - 10);

  // Nếu kẻ chỉ điểm đã lộ → chuyển trại sáng hôm sau
  if (state.flags.chi_diem_lo) {
    state.enemies = state.enemies.filter((e) => !(e.kind === 'suspect' && e.suspectId === state.chiDiemId));
  }

  log?.(state, 'day', `Sáng ${newDay} tháng Chạp (5:30).`);
}

/** Bước logic đặc trưng M2 mỗi tick (H1, H5, bẫy tin giả, Dấu hiệu 1/2, rọi đèn đêm). */
export function stepM2Features(state: GameState, dtMs: number, log?: LogFn): void {
  if (state.isM1) return;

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

  // 4. Dấu hiệu 1 & 2 của Hai Lò ngày 29
  if (state.day === 29 && state.flags.bep_khai) {
    if (state.phase === 'meal' && !state.signFishSeen && state.clockMinutes >= 11 * 60 + 5) {
      state.signFishSeen = true;
      log?.(state, 'dau_hieu', 'Dấu hiệu 1: Dưới đáy bát của Hai Lò có khúc cá thừa lạ.');
    }
    if (state.phase === 'work_afternoon' && !state.signWallSeen && state.clockMinutes >= 12 * 60 + 15) {
      state.signWallSeen = true;
      log?.(state, 'dau_hieu', 'Dấu hiệu 2: Lính tuần dừng đo dưới chân tường biển.');
    }
  }

  // 5. Dự phòng W4 lúc 21:00 nếu P5 đã gửi qua Bảy Thận
  if (state.day === 29 && state.w4UnlockedAtNight29 && !state.cluesRead.includes('w4_unlocked')) {
    state.cluesRead.push('w4_unlocked');
    log?.(state, 'w4', 'W4 mở sớm qua tin Bảy Thận gửi về buồng!');
  }

  // 6. Rọi đèn cửa buồng ban đêm (21:00–4:30 ngày 28–29)
  if (state.phase === 'night') {
    const prevBucket = Math.floor(Math.max(0, state.phaseElapsedMs - dtMs) / 20000);
    const curBucket = Math.floor(state.phaseElapsedMs / 20000);
    if (curBucket > prevBucket && state.phaseElapsedMs > 1000) {
      const level = getLevel(state.levelId);
      for (const a of Object.values(state.actors)) {
        if (a.inCellar) continue;
        const zoneId = findZoneAtPx(level, a.x, a.y)?.id;
        const ownDorm = a.id === 'ut_ren' ? 'buong_nu' : 'buong_nam';
        if (zoneId !== ownDorm && (a.busyActionId || a.crawl)) {
          a.suspicion = clampSuspicion(a.suspicion + 30);
          a.bubble = { text: 'Bị đèn pin rọi!', remainingMs: 2500 };
          log?.(state, 'night', `Rọi đèn đêm thấy ${CHARACTERS[a.id].name} làm việc cấm (+30 Nghi ngờ).`);
        }
      }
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

export function applyPlantFakeRumor(state: GameState, player: PlayerSlot, suspectId: SuspectId, log?: LogFn): void {
  if (!state.flags.thu_tin_gia || player.actorId !== 'thay_khai') return;
  const enemy = state.enemies.find((e) => e.kind === 'suspect' && e.suspectId === suspectId);
  if (!enemy || Math.hypot(enemy.x - state.actors.thay_khai.x, enemy.y - state.actors.thay_khai.y) > 36) return;
  state.fakeCluePlantedTo[suspectId] = true;
  log?.(state, 'tin_gia', `Khải kể chỗ giấu giả (${FULL_FAKE_HIDING_SPOTS[suspectId].placeLabel}) cho ${SUSPECT_INFO[suspectId].name}.`);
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

export { DAY27_ROLLCALL_MORNING_SEC, H3_FULL_OPTIONS, NIGHT_PHASE_RULES, sendToCellar };
