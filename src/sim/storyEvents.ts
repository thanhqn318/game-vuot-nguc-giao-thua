import { AI_RULES } from '../data/ai';
import { ACTOR_ORDER, CHARACTERS, MOVE_NOISE } from '../data/characters';
import { INTERACT_RULES, ITEMS } from '../data/items';
import { FULL_H3_LINE } from '../data/levelsFull';
import { M1_H3_LINE } from '../data/levelsM1';
import { KNOCK_INPUT } from '../data/knockInput';
import { KNOCK_RULES, KNOCK_TIMING, KNOCK_WORDS, W2_STORY, W3_CONFIRM_SEQUENCE, W3_STORY } from '../data/puzzles';
import { SUSPECT_INFO } from '../data/storyFull';
import { H3_RULES, HAI_LO_PRIVATE_SCENE, PAIR_TALK_RULES, PAIR_TALKS_DAY28 } from '../data/storyM1';
import { INFORMER_RULES, SUSPICION } from '../data/suspicion';
import {
  increaseCanhGiac,
  LogFn,
  pushBagItem,
  removeBagItemAt,
  removeFromStash,
  sendToCellar,
} from './interact';
import {
  addEavesdropFull,
  beginInformerLedAway,
  cellarKnockTile,
  findInformer,
  finishInformerLedAway,
  groupHasInformerClue,
  groupHasReadClue,
  informerHears,
  playW3Part2,
  startReportFull,
  stepInformerFull,
} from './full/informer';
import { solveNextCellarRiddle } from './full/puzzles';
import { countObstaclesOnRay, findZoneAtPx, getLevel, pxToTile, TILE, tileCenterPx, tileCharAt } from './level';
import { MetricSink } from './metrics';
import { nextRandom } from './rng';
import { controllerOf, makeEnemyFromSpawn } from './state';
import { ActorId, ActorState, GameState, KnockState, KnockTap, PlayerSlot, StoryItemId, SuspectId, VoiceLevel } from './types';
import { isDoingForbiddenAction, safePointForActor } from './zones';

/* ---------------- 1. Trao đồ qua song sắt (GDD §4.2 C1) ---------------- */

function distPointToTileBoxPx(px: number, py: number, tx: number, ty: number): number {
  const minX = tx * TILE;
  const maxX = minX + TILE;
  const minY = ty * TILE;
  const maxY = minY + TILE;
  const dx = px < minX ? minX - px : px > maxX ? px - maxX : 0;
  const dy = py < minY ? minY - py : py > maxY ? py - maxY : 0;
  return Math.hypot(dx, dy);
}

/** Kiểm tra 2 nhân vật có đang đứng hai bên một đoạn song sắt / cửa sắt hợp lệ không. */
export function isBarHandoffValid(state: GameState, a: ActorState, b: ActorState): boolean {
  if (a.id === b.id || a.inCellar || b.inCellar || a.caughtNight30 || b.caughtNight30) return false;
  if (a.crawl || b.crawl || a.escort || b.escort) return false;
  if (state.h3State.active || state.haiLoPrivate.modalOpen || state.activePairTalk) return false;

  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  if (dist > INTERACT_RULES.handoffBarsCenterMaxPx + 1e-6) return false;

  const level = getLevel(state.levelId);
  const obs = countObstaclesOnRay(level, state, a.x, a.y, b.x, b.y);
  if (obs.stone > 0 || obs.wood > 0 || obs.bars !== 1) return false;

  const mid = pxToTile((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = mid.x + dx;
      const ty = mid.y + dy;
      const ch = tileCharAt(level, state, tx, ty);
      if (ch !== '=' && ch !== 'i') continue;
      if (
        distPointToTileBoxPx(a.x, a.y, tx, ty) <= INTERACT_RULES.handoffBarsReachEdgePx + 1e-6 &&
        distPointToTileBoxPx(b.x, b.y, tx, ty) <= INTERACT_RULES.handoffBarsReachEdgePx + 1e-6
      ) {
        return true;
      }
    }
  }
  return false;
}

export function findBarHandoffTarget(state: GameState, actor: ActorState): ActorState | null {
  for (const id of ACTOR_ORDER) {
    if (id === actor.id) continue;
    const other = state.actors[id];
    if (other && isBarHandoffValid(state, actor, other)) return other;
  }
  return null;
}

export function startBarHandoff(
  state: GameState,
  actor: ActorState,
  player: PlayerSlot,
  targetActorId: ActorId,
  bagIndex: number | undefined,
  storyItemId: StoryItemId | undefined,
  requireHoldE: boolean,
  metrics?: MetricSink
): boolean {
  const target = state.actors[targetActorId];
  if (!target || !isBarHandoffValid(state, actor, target)) {
    actor.bubble = { text: 'Phải đứng sát hai bên song sắt.', remainingMs: 1500 };
    return false;
  }
  if (target.busyActionId) {
    actor.bubble = { text: 'Đồng đội đang bận.', remainingMs: 1500 };
    return false;
  }

  if (storyItemId) {
    if (!actor.storyItems.includes(storyItemId)) return false;
    actor.busyActionId = 'handoff_bars';
    actor.busyProgressMs = 0;
    actor.busyTargetMs = INTERACT_RULES.handoffBarsMs;
    actor.busyMeta = {
      action: 'handoff_bars',
      targetActorId,
      hideStoryItemId: storyItemId,
      handoffBars: requireHoldE,
    };
    return true;
  }

  const idx = bagIndex ?? 0;
  const item = actor.bag[idx];
  if (!item) return false;
  if (ITEMS[item].heavy) {
    actor.bubble = { text: 'Đồ nặng không qua song.', remainingMs: 1800 };
    return false;
  }
  if (target.bag.length >= CHARACTERS[target.id].bagCapacity) {
    actor.bubble = { text: 'Túi đầy.', remainingMs: 1500 };
    return false;
  }

  const isContra = ITEMS[item].contraband;
  actor.busyActionId = isContra ? 'handoff_contraband' : 'handoff_bars';
  actor.busyProgressMs = 0;
  actor.busyTargetMs = INTERACT_RULES.handoffBarsMs;
  actor.busyMeta = {
    action: actor.busyActionId,
    targetActorId,
    bagIndex: idx,
    handoffBars: requireHoldE,
  };
  if (isContra) {
    metrics?.(state, {
      kind: 'forbidden_action_start',
      guardId: null,
      speakerPlayerId: player.id,
      speakerActorId: actor.id,
      voiceLevel: null,
      distTiles: null,
      inMask: actor.maskReduction > 0,
    });
  }
  return true;
}

export function completeBarHandoff(
  state: GameState,
  actor: ActorState,
  targetActorId: ActorId,
  bagIndex: number | undefined,
  storyItemId: StoryItemId | undefined,
  log?: LogFn
): void {
  const target = state.actors[targetActorId];
  if (!target || !isBarHandoffValid(state, actor, target)) return;
  if (storyItemId) {
    const si = actor.storyItems.indexOf(storyItemId);
    if (si !== -1) {
      actor.storyItems.splice(si, 1);
      target.storyItems.push(storyItemId);
      log?.(state, 'handoff', `${CHARACTERS[actor.id].name} chuyền vật qua song cho ${CHARACTERS[target.id].name}.`);
    }
    return;
  }
  if (bagIndex === undefined) return;
  const rem = removeBagItemAt(actor, bagIndex);
  if (!rem) return;
  if (!pushBagItem(target, rem.item, rem.payload)) {
    pushBagItem(actor, rem.item, rem.payload);
    actor.bubble = { text: 'Túi đầy.', remainingMs: 1500 };
    return;
  }
  log?.(
    state,
    'handoff',
    `${CHARACTERS[actor.id].name} chuyền ${ITEMS[rem.item].name} qua song cho ${CHARACTERS[target.id].name}.`
  );
}

/* ---------------- 2. Gõ tường 12 từ, Dạy gõ & W3 (GDD §5.5, story §10.4) ---------------- */

export function isAtKnockSpot(state: GameState, actor: ActorState): boolean {
  const level = getLevel(state.levelId);
  for (const it of level.interactables) {
    if (it.kind !== 'knock') continue;
    const p = tileCenterPx(it.at);
    if (Math.hypot(actor.x - p.x, actor.y - p.y) <= INTERACT_RULES.interactRadiusPx) return true;
  }
  return false;
}

export function canHearKnockEntry(
  state: GameState,
  entry: { fromTx: number; fromTy: number },
  listenerX: number,
  listenerY: number
): boolean {
  const level = getLevel(state.levelId);
  const src = tileCenterPx({ x: entry.fromTx, y: entry.fromTy });
  const obs = countObstaclesOnRay(level, state, src.x, src.y, listenerX, listenerY);
  return obs.stone <= KNOCK_RULES.hearStoneWallsMax;
}

export function recordKnockWords(
  state: GameState,
  sender: ActorId | 'ong_ca',
  audioKey: 'wood' | 'bowl' | 'stone' | 'iron' | 'cellar',
  words: string[],
  rawPattern: string,
  fromTx: number,
  fromTy: number,
  log?: LogFn
): void {
  state.knockState.recentWords.push({
    sender,
    audioKey,
    words,
    rawPattern,
    tick: state.tick,
    fromTx,
    fromTy,
  });
  if (state.knockState.recentWords.length > KNOCK_RULES.recentHistoryMax) {
    state.knockState.recentWords.shift();
  }
  const speakerName = sender === 'ong_ca' ? 'Ông Cả' : CHARACTERS[sender].name;
  log?.(state, 'knock', `Gõ (${speakerName}): ${words.join(' · ')}`);
}

function tryAdvanceW3Confirm(state: GameState, word: string, log?: LogFn): void {
  if (state.knockState.w3Stage !== 'part1_waiting_confirm') return;
  if (word === '?') {
    state.knockState.confirmBuffer = [];
    return;
  }
  state.knockState.confirmBuffer.push(word);
  if (state.knockState.confirmBuffer.length > W3_CONFIRM_SEQUENCE.length) {
    state.knockState.confirmBuffer.shift();
  }
  const matched =
    state.knockState.confirmBuffer.length === W3_CONFIRM_SEQUENCE.length &&
    W3_CONFIRM_SEQUENCE.every((w, i) => state.knockState.confirmBuffer[i] === w);
  if (!matched) return;

  state.knockState.w3Stage = 'part2_done';
  state.puzzlesSolved.W3 = true;
  for (const w of W3_STORY.unlockedWords) {
    if (!state.wordsLearned.includes(w)) state.wordsLearned.push(w);
  }
  // T-045 #3: bản full gõ nhịp bước của KẺ THẬT (hoặc nhánh `chi_diem_lo`). Phần dưới là M1 (kẻ cố định, giữ hash).
  if (!state.isM1) {
    playW3Part2(state, log);
    return;
  }
  if (!state.cluesRead.includes('clue_2')) state.cluesRead.push('clue_2');

  const cellSpot = cellarKnockTile(state);
  recordKnockWords(state, 'ong_ca', KNOCK_RULES.ongCaAudioKey, ['Có'], '..', cellSpot.x, cellSpot.y, log);
  recordKnockWords(
    state,
    'ong_ca',
    KNOCK_RULES.ongCaAudioKey,
    ['Ai', 'Đi', 'Đêm'],
    '... .- ---',
    cellSpot.x,
    cellSpot.y,
    log
  );
  // T-024: manh mối 2 — Ông Cả gõ lại nhịp bước (W3_STORY.footstepTapDurationsMs).
  state.knockState.recentWords.push({
    sender: 'ong_ca',
    audioKey: KNOCK_RULES.ongCaAudioKey,
    words: [],
    label: W3_STORY.footstepLabel,
    rawPattern: W3_STORY.footstepPattern,
    tapGapsMs: [...W3_STORY.footstepTapDurationsMs],
    tick: state.tick,
    fromTx: cellSpot.x,
    fromTy: cellSpot.y,
  });
  if (state.knockState.recentWords.length > KNOCK_RULES.recentHistoryMax) state.knockState.recentWords.shift();
  log?.(state, 'knock', `Gõ (Ông Cả): ${W3_STORY.footstepLabel}`);
  log?.(
    state,
    'puzzle',
    'W3 hoàn thành: Đã mở 4 từ (Giờ, Đêm, Lính, Mái), lộ trình gác đêm 30 và Manh mối 2!'
  );
}

function tryAdvanceKnockStory(state: GameState, actor: ActorState, word: string, log?: LogFn): void {
  if (!state.isM1 && actor.inCellar) {
    solveNextCellarRiddle(state, word, log, actor.id);
    return;
  }
  if (!state.isM1 && !state.w2Solved && word === W2_STORY.expectedQuizAnswer) {
    state.w2Solved = true;
    state.puzzlesSolved.W2 = true;
    for (const w of W2_STORY.unlockedWords) {
      if (!state.wordsLearned.includes(w)) state.wordsLearned.push(w);
    }
    log?.(state, 'puzzle', 'W2 hoàn thành: Đã học 4 từ (Có, Không, Đi, Đợi) với Ông Cả!');
  }
  tryAdvanceW3Confirm(state, word, log);
}

/** T-032: tiếng cuối (mới nhất) đang chờ của một người gõ; `by` vắng = tiếng không rõ người gõ (bản lưu cũ). */
function lastPendingTap(ks: KnockState, by: ActorId | undefined): KnockTap | undefined {
  for (let i = ks.taps.length - 1; i >= 0; i--) if (ks.taps[i].by === by) return ks.taps[i];
  return undefined;
}

function countPendingTaps(ks: KnockState, by: ActorId | undefined): number {
  let n = 0;
  for (const t of ks.taps) if (t.by === by) n++;
  return n;
}

/**
 * T-032: chốt thành từ các tiếng đang chờ của MỘT người gõ (`by`), ghi cho `actor`; tiếng của người khác giữ
 * nguyên trong bộ đệm (đồng hồ ngắt từ của họ chạy riêng). Không có tiếng nào của `by` → không làm gì.
 */
function flushPendingWord(state: GameState, by: ActorId | undefined, actor: ActorState, log?: LogFn): void {
  const ks = state.knockState;
  let pattern = '';
  for (const t of ks.taps) if (t.by === by) pattern += t.kind;
  if (pattern === '') return;
  ks.taps = ks.taps.filter((t) => t.by !== by);
  // T-030: một từ gõ tay đã chốt → đang trong câu, tới khi im ≥ sentenceBreakMs (stepKnockTimers).
  ks.sentenceOpen = true;
  const matched = pattern.includes('?') ? null : KNOCK_WORDS.find((w) => w.pattern === pattern);
  const word = matched ? matched.word : '?';
  const tile = pxToTile(actor.x, actor.y);
  recordKnockWords(
    state,
    actor.id,
    CHARACTERS[actor.id].knockAudioKey,
    [word],
    pattern,
    tile.x,
    tile.y,
    log
  );
  if (word !== '?') tryAdvanceKnockStory(state, actor, word, log);
}

/**
 * Chốt từ đang chờ của CHÍNH nhân vật này (nút "Chốt từ", gõ nhanh một từ). T-032: không đụng tới tiếng của
 * người khác — từ của họ chốt theo đồng hồ riêng và luôn ghi cho người đã gõ.
 */
export function flushKnockWord(state: GameState, actor: ActorState, log?: LogFn): void {
  flushPendingWord(state, actor.id, actor, log);
}

/** Một tick sim = 50 ms (trùng `TICK_MS` của engine; khai báo lại để không vòng import engine ↔ storyEvents). */
const SIM_TICK_MS = 50;

export function handleKnockTap(
  state: GameState,
  actor: ActorState,
  durationMs: number | undefined,
  quickWord: string | undefined,
  log?: LogFn
): void {
  if (!isAtKnockSpot(state, actor)) {
    // T-031: lệnh nhả ở xa góc gõ → hủy cú giữ đang dở (không ghi tiếng gõ), đồng hồ ngắt từ chạy lại ngay.
    cancelKnockPress(state, actor.id);
    actor.bubble = { text: 'Đứng sát góc gõ tường để gõ.', remainingMs: 1500 };
    return;
  }
  const tile = pxToTile(actor.x, actor.y);
  const audioKey = CHARACTERS[actor.id].knockAudioKey;

  if (quickWord) {
    const def = KNOCK_WORDS.find((w) => w.word === quickWord);
    if (!def) return;
    const w3ConfirmWord =
      state.knockState.w3Stage === 'part1_waiting_confirm' &&
      (W3_CONFIRM_SEQUENCE as readonly string[]).includes(quickWord);
    if (!state.wordsLearned.includes(quickWord) && !w3ConfirmWord) {
      recordKnockWords(state, actor.id, audioKey, ['?'], def.pattern, tile.x, tile.y, log);
      return;
    }
    flushKnockWord(state, actor, log);
    recordKnockWords(state, actor.id, audioKey, [def.word], def.pattern, tile.x, tile.y, log);
    tryAdvanceKnockStory(state, actor, def.word, log);
    return;
  }

  const ms = durationMs ?? 100;
  const ks = state.knockState;
  // T-030: ngắt từ chỉ tính IM LẶNG (nhả trước → bấm sau), không tính thời gian đang giữ phím.
  // Không có `knock_press` (bản cũ/debug) thì suy lúc bấm = lúc nhả − thời lượng giữ.
  const pressTick = ks.pressTicks?.[actor.id] ?? state.tick - Math.round(ms / SIM_TICK_MS);
  cancelKnockPress(state, actor.id);
  // T-032: ngắt từ chỉ so với tiếng trước của CHÍNH người này. Tiếng của người khác (góc gõ khác, online) nằm
  // riêng trong bộ đệm theo `by`: không cắt từ đang gõ dở của ai, không ghép tiếng hai người vào một từ.
  const prev = lastPendingTap(ks, actor.id);
  if (prev && (pressTick - prev.atTick) * SIM_TICK_MS >= KNOCK_TIMING.wordBreakMs) flushKnockWord(state, actor, log);
  const kind: '.' | '-' | '?' =
    ms < KNOCK_TIMING.shortMaxMs ? '.' : ms >= KNOCK_TIMING.longMinMs ? '-' : '?';
  ks.taps.push({ kind, atTick: state.tick, by: actor.id });
  ks.lastTapTick = state.tick;
  if (countPendingTaps(ks, actor.id) >= 3) flushKnockWord(state, actor, log);
}

/** T-030: người chơi bấm xuống nút gõ — từ giờ tới lúc nhả (`knock_tap`) không ngắt từ/câu. */
export function handleKnockPress(state: GameState, actor: ActorState): void {
  if (!isAtKnockSpot(state, actor)) return;
  const ks = state.knockState;
  (ks.pressTicks ??= {})[actor.id] = state.tick;
}

/**
 * T-031: bỏ cú giữ đang dở của một nhân vật (không ghi tiếng gõ). Xóa hẳn `pressTicks` khi rỗng để
 * trạng thái — và hash replay — giống hệt lúc chưa ai bấm.
 */
export function cancelKnockPress(state: GameState, actorId: ActorId): void {
  const pt = state.knockState.pressTicks;
  if (!pt || pt[actorId] === undefined) return;
  delete pt[actorId];
  if (Object.keys(pt).length === 0) delete state.knockState.pressTicks;
}

/**
 * T-031: cú giữ còn hiệu lực không. Hết hiệu lực (hủy, không ghi tiếng gõ) khi: giữ quá `maxHoldMs` (mất lệnh
 * nhả), nhân vật đã rời góc gõ, không còn người chơi nào cầm nó (đổi nhân vật), hoặc bị bắt/dẫn đi/xuống hầm.
 */
function pruneKnockPresses(state: GameState): void {
  const pt = state.knockState.pressTicks;
  if (!pt) return;
  for (const id of Object.keys(pt) as ActorId[]) {
    const t = pt[id];
    const a = state.actors[id];
    const expired = t === undefined || (state.tick - t) * SIM_TICK_MS >= KNOCK_INPUT.maxHoldMs;
    const gone =
      !a || (a.inCellar && state.isM1) || a.caughtNight30 || Boolean(a.escort) || controllerOf(state, id) === null || !isAtKnockSpot(state, a);
    if (expired || gone) cancelKnockPress(state, id);
  }
}

/**
 * Ngắt từ (im ≥ wordBreakMs) và hết câu (im ≥ sentenceBreakMs), GDD §5.5.
 * - Ngắt từ RIÊNG từng người gõ (T-032): im lặng = từ lúc NHẢ tiếng cuối của chính người đó (`atTick`) tới bây
 *   giờ, và chỉ khi người đó không đang giữ phím (`pressTicks`, riêng từng nhân vật).
 * - Hết câu: im lặng tính từ tiếng gõ gần nhất của bất kỳ ai (`lastTapTick`); còn tiếng chờ chốt hoặc còn người
 *   giữ phím thì chưa hết câu (QA T-031 G-c: chấp nhận cho online).
 */
export function stepKnockTimers(state: GameState, log?: LogFn): void {
  const ks = state.knockState;
  pruneKnockPresses(state);
  if (ks.taps.length === 0 && !ks.sentenceOpen) return;
  if (ks.taps.length > 0) {
    // Danh sách người gõ theo thứ tự tiếng đầu tiên còn chờ → từ chốt cùng tick ghi theo thứ tự đó (tất định).
    const owners: Array<ActorId | undefined> = [];
    for (const t of ks.taps) if (!owners.includes(t.by)) owners.push(t.by);
    for (const by of owners) {
      // Người này đang giữ phím → từ của họ chưa ngắt (người ở góc khác không treo, không cắt từ này).
      if (by !== undefined ? ks.pressTicks?.[by] !== undefined : ks.pressTicks !== undefined) continue;
      const last = lastPendingTap(ks, by);
      if (!last || (state.tick - last.atTick) * SIM_TICK_MS < KNOCK_TIMING.wordBreakMs) continue;
      // Tiếng không rõ người gõ (bản lưu cũ) → ghi cho người đang ở góc gõ, không có thì Hai Lò.
      const learner =
        (by !== undefined ? state.actors[by] : undefined) ??
        Object.values(state.players)
          .map((p) => (p.actorId ? state.actors[p.actorId] : null))
          .find((a) => a && isAtKnockSpot(state, a)) ??
        state.actors.hai_lo;
      flushPendingWord(state, by, learner, log);
    }
    return;
  }
  const silenceMs = (state.tick - ks.lastTapTick) * SIM_TICK_MS;
  // Đang có người giữ phím gõ → câu chưa hết (họ sắp gõ tiếp).
  if (ks.pressTicks) return;
  if (ks.sentenceOpen && silenceMs >= KNOCK_TIMING.sentenceBreakMs) {
    delete ks.sentenceOpen;
    for (let i = ks.recentWords.length - 1; i >= 0; i--) {
      if (ks.recentWords[i].sender !== 'ong_ca') {
        ks.recentWords[i].sentenceEnd = true;
        break;
      }
    }
    log?.(state, 'knock', 'Gõ tường: hết câu.');
  }
}

export function startW3Event(state: GameState, actor: ActorState, log?: LogFn): boolean {
  // T-045: bản full — W3 là tối 28 trở đi (tối 27 là W2); không thì manh mối 2 mở được từ ngày 27.
  if (state.clockMinutes < W3_STORY.unlockMinutes || (!state.isM1 && state.day < 28)) {
    actor.bubble = { text: 'Ông Cả chỉ gõ W3 từ 20:00.', remainingMs: 1500 };
    return false;
  }
  if (!isAtKnockSpot(state, actor)) {
    actor.bubble = { text: 'Đứng ở góc gõ tường buồng nam.', remainingMs: 1500 };
    return false;
  }
  if (state.knockState.w3Stage === 'not_started') {
    state.knockState.w3Stage = 'part1_waiting_confirm';
    state.knockState.confirmBuffer = [];
    // Bản full: ô hầm là (3,19) — trước đây dùng tọa độ M1 (3,11) nên buồng nam cách 2 tường, không nghe được phần 1.
    const at = cellarKnockTile(state);
    recordKnockWords(state, 'ong_ca', KNOCK_RULES.ongCaAudioKey, ['Giờ', 'Đêm'], '-.- ---', at.x, at.y, log);
    recordKnockWords(state, 'ong_ca', KNOCK_RULES.ongCaAudioKey, ['Lính', 'Không', 'Mái'], '-.. -- --.', at.x, at.y, log);
  }
  return true;
}

/** Dạy gõ "Ai", "Đâu" (12:00–14:00 tại xưởng, không tính Trò chuyện/Nghe lỏm, GDD §5.5). */
export function canTeachKnock(state: GameState, actor: ActorState): boolean {
  if (actor.id === 'ut_ren') return false;
  if (state.clockMinutes < INTERACT_RULES.teachKnockFromMinutes || state.clockMinutes >= INTERACT_RULES.teachKnockToMinutes) {
    return false;
  }
  if (state.taughtKnockActors.includes(actor.id)) return false;
  const level = getLevel(state.levelId);
  if (findZoneAtPx(level, actor.x, actor.y)?.id !== 'xuong') return false;
  const ut = state.actors.ut_ren;
  if (!ut || ut.inCellar || ut.escort) return false;
  return Math.hypot(ut.x - actor.x, ut.y - actor.y) <= INTERACT_RULES.teachKnockRangeTiles * TILE + 1e-6;
}

export function completeTeachKnock(state: GameState, actor: ActorState, log?: LogFn): void {
  if (!state.taughtKnockActors.includes(actor.id)) state.taughtKnockActors.push(actor.id);
  for (const w of ['Ai', 'Đâu']) {
    if (!state.wordsLearned.includes(w)) state.wordsLearned.push(w);
  }
  actor.bubble = { text: 'Đã học gõ "Ai", "Đâu"!', remainingMs: AI_RULES.bubbleMs };
  log?.(state, 'knock', `Út dạy ${CHARACTERS[actor.id].name} gõ từ "Ai" và "Đâu".`);
}

/* ---------------- 3. Trò chuyện theo cặp & Út nhận ra ---------------- */

export function pairKey(a: ActorId, b: ActorId): string {
  return [a, b].sort().join(':');
}

export function isSuspectNearPair(state: GameState, a: ActorState, b: ActorState): boolean {
  const maxPx = INFORMER_RULES.eavesdropNearPairTiles * TILE + 1e-6;
  for (const e of state.enemies) {
    if (e.kind !== 'suspect') continue;
    if (Math.hypot(e.x - a.x, e.y - a.y) <= maxPx || Math.hypot(e.x - b.x, e.y - b.y) <= maxPx) {
      return true;
    }
  }
  return false;
}

export function canStartPairTalk(
  state: GameState,
  actor: ActorState,
  target: ActorState
): { ok: boolean; reason?: string; suspectNear?: boolean } {
  if (actor.id === target.id) return { ok: false };
  if (state.phase !== 'meal' && state.phase !== 'evening') {
    return { ok: false, reason: 'Chỉ Trò chuyện vào giờ cơm hoặc tối.' };
  }
  if (actor.inCellar || target.inCellar || actor.escort || target.escort) return { ok: false };
  if (Math.hypot(actor.x - target.x, actor.y - target.y) > INTERACT_RULES.pairTalkRangePx + 1e-6) {
    return { ok: false, reason: 'Đứng gần hơn để Trò chuyện.' };
  }
  const key = pairKey(actor.id, target.id);
  if (state.talkedPairsToday.includes(key)) {
    return { ok: false, reason: 'Cặp này hôm nay đã Trò chuyện.' };
  }
  if (state.talkedActorsToday.includes(actor.id) || state.talkedActorsToday.includes(target.id)) {
    return { ok: false, reason: 'Mỗi nhân vật chỉ Trò chuyện 1 lần/ngày.' };
  }
  return { ok: true, suspectNear: isSuspectNearPair(state, actor, target) };
}

export function executePairTalk(
  state: GameState,
  actor: ActorState,
  targetActorId: ActorId,
  log?: LogFn
): boolean {
  const target = state.actors[targetActorId];
  if (!target) return false;
  const check = canStartPairTalk(state, actor, target);
  if (!check.ok) {
    if (check.reason) actor.bubble = { text: check.reason, remainingMs: 1500 };
    return false;
  }

  const key = pairKey(actor.id, target.id);
  state.talkedPairsToday.push(key);
  state.talkedActorsToday.push(actor.id, target.id);

  actor.ganBo = Math.min(100, actor.ganBo + PAIR_TALK_RULES.ganBoGain);
  target.ganBo = Math.min(100, target.ganBo + PAIR_TALK_RULES.ganBoGain);
  if ((actor.id === 'thay_khai' && target.id === 'ti_sao') || (actor.id === 'ti_sao' && target.id === 'thay_khai')) {
    state.dayChuProgress += 1;
  }

  const lines = PAIR_TALKS_DAY28[key] ?? [];
  const eavesdropped = Boolean(check.suspectNear);
  state.activePairTalk = {
    actors: [actor.id, target.id],
    lines: lines.map((l) => ({ speaker: l.speaker, text: l.text })),
    remainingMs: PAIR_TALK_RULES.displayMs,
    eavesdropped,
  };
  log?.(
    state,
    'talk',
    `${CHARACTERS[actor.id].name} và ${CHARACTERS[target.id].name} trò chuyện (+${PAIR_TALK_RULES.ganBoGain} gắn bó).`
  );
  if (eavesdropped && state.isM1) {
    addEavesdrop(state, INFORMER_RULES.eavesdropScriptedBonus, log);
    log?.(state, 'eavesdrop', PAIR_TALK_RULES.nearbyBlockedLog);
  } else if (eavesdropped) {
    // Bản full: ai cũng thấy "Có người đứng gần" khi BẤT KỲ nghi phạm nào ở gần; thanh ẩn chỉ tăng khi KẺ THẬT ở gần
    // (GDD 5.8.6), và không nói ra — nói "+20" ở đây là lộ người đứng gần có phải hắn không.
    const e = findInformer(state);
    const maxPx = INFORMER_RULES.eavesdropNearPairTiles * TILE + 1e-6;
    if (e && [actor, target].some((a) => Math.hypot(e.x - a.x, e.y - a.y) <= maxPx)) {
      addEavesdropFull(state, INFORMER_RULES.eavesdropScriptedBonus, [actor, target], log);
    }
    log?.(state, 'talk', `${PAIR_TALK_RULES.nearbyWarningText}.`);
  }
  return true;
}

/** Dòng log M1 khi Út nhận ra — snapshot giấu đúng dòng này khỏi máy không cầm Út. Bản full không ghi log. */
export function utRecognizeLogText(id: SuspectId): string {
  return `Út nhận ra dáng đi quen của ${SUSPECT_INFO[id].name}!`;
}

/** M1. Bản full: `stepInformerFull` (dòng riêng, không bong bóng, không vào danh sách manh mối chung). */
export function checkUtRecognizeSuspect(state: GameState, log?: LogFn): void {
  if (state.utRecognizedSuspect) return;
  const ut = state.actors.ut_ren;
  if (!ut || ut.inCellar) return;
  const informer = state.enemies.find((e) => e.kind === 'suspect' && e.suspectId === state.chiDiemId);
  if (!informer) return;
  if (Math.hypot(ut.x - informer.x, ut.y - informer.y) <= INFORMER_RULES.utRecognizeTiles * TILE + 1e-6) {
    state.utRecognizedSuspect = true;
    state.utRecognizedDay = state.day === 27 || state.day === 28 || state.day === 29 ? state.day : null;
    const clueKey = `ut_walk_${state.chiDiemId}`;
    if (!state.cluesRead.includes(clueKey)) state.cluesRead.push(clueKey);
    ut.bubble = { text: SUSPECT_INFO[state.chiDiemId].utWalkText, remainingMs: 3000 };
    log?.(state, 'clue', utRecognizeLogText(state.chiDiemId));
  }
}

/* ---------------- 4. Kẻ chỉ điểm + Nghe lỏm (GDD §5.6, §5.8.6) — bản full ở full/informer.ts ---------------- */

/** M1. Bản full: `addEavesdropFull`. */
export function addEavesdrop(state: GameState, delta: number, log?: LogFn): void {
  if (state.flags.chi_diem_lo || state.flags.lo_ke_hoach) return;
  const prev = state.eavesdropMeter;
  state.eavesdropMeter = Math.min(INFORMER_RULES.eavesdropMax, Math.max(0, prev + delta));
  if (delta > 0 && state.eavesdropMeter > INFORMER_RULES.eavesdropWarnAbove && state.eavesdropMeter < 100) {
    const informer = state.enemies.find((e) => e.kind === 'suspect');
    if (informer) {
      log?.(state, 'eavesdrop', 'Tiếng "xột xoạt"… Có người đang nghiêng tai nghe lỏm.');
    }
  }
  if (state.eavesdropMeter >= INFORMER_RULES.eavesdropMax) {
    state.flags.lo_ke_hoach = true;
    log?.(state, 'eavesdrop', 'Kẻ chỉ điểm đã nghe đủ kế hoạch (lo_ke_hoach)!');
    if (state.phase === 'evening') {
      maybeTriggerEavesdropRaid(state, log);
    }
  }
}

export function maybeTriggerEavesdropRaid(state: GameState, log?: LogFn): void {
  if (!state.flags.lo_ke_hoach || state.eavesdropRaidDone) return;
  state.eavesdropRaidDone = true;
  const stash = state.stashes.buong_nam;
  let pickedIdx = -1;
  for (const prio of INFORMER_RULES.toolRaidPriority) {
    const idx = stash.indexOf(prio);
    if (idx !== -1) {
      pickedIdx = idx;
      break;
    }
  }
  if (pickedIdx === -1) {
    pickedIdx = stash.findIndex((it) => it !== 'banh_tet' && ITEMS[it].contraband);
  }
  if (pickedIdx !== -1) {
    const rem = removeFromStash(state, 'buong_nam', pickedIdx);
    if (rem) {
      log?.(
        state,
        'eavesdrop',
        `Lính khám buồng nam vì lộ kế hoạch: tịch thu ${ITEMS[rem.item].name} ở chỗ giấu (Cảnh giác không tăng).`
      );
      return;
    }
  }
  log?.(state, 'eavesdrop', 'Lính khám buồng nam vì lộ kế hoạch nhưng chỗ giấu trống (Cảnh giác không tăng).');
}

export function startSuspectReport(
  state: GameState,
  suspectId: ActorState['id'] | SuspectId,
  targetActorId: ActorId,
  reason: string,
  log?: LogFn
): void {
  if (!state.isM1) {
    startReportFull(state, targetActorId, reason, log);
    return;
  }
  if (state.flags.chi_diem_lo || state.suspectReport) return;
  const susp: SuspectId =
    suspectId === 'tu_keo' || suspectId === 'do_luong' || suspectId === 'nam_cuoi'
      ? suspectId
      : state.chiDiemId;
  state.suspectReport = {
    suspectId: susp,
    targetActorId,
    remainingMs: INFORMER_RULES.reportDelayMs,
    reason,
  };
  log?.(state, 'informer', `${SUSPECT_INFO[susp].name} thấy ${CHARACTERS[targetActorId].name} (${reason}) — đang đi về phía văn phòng!`);
}

export function recordVoiceForEavesdrop(state: GameState, actorId: ActorId, level: VoiceLevel): void {
  if (level <= 0) return;
  const found = state.lastVoiceSpeakers.find((s) => s.actorId === actorId);
  if (found) {
    found.lastTick = state.tick;
    found.level = level;
  } else {
    state.lastVoiceSpeakers.push({ actorId, lastTick: state.tick, level });
  }
}

export function stepInformerAndEavesdrop(state: GameState, dtMs: number, log?: LogFn): void {
  if (state.activePairTalk) {
    state.activePairTalk.remainingMs = Math.max(0, state.activePairTalk.remainingMs - dtMs);
    if (state.activePairTalk.remainingMs <= 0) state.activePairTalk = null;
  }

  // T-045: bản full — Út nhận ra, đi báo, dòng HUD… ở full/informer.ts. Dưới đây là M1 (giữ nguyên chữ log để giữ hash).
  if (!state.isM1) stepInformerFull(state, dtMs, log);
  else checkUtRecognizeSuspect(state, log);

  // M1: hủy báo cáo nếu kẻ chỉ điểm bị huýt sáo / giữ chân
  const informer = findInformer(state);
  const informerName = SUSPECT_INFO[state.chiDiemId].name;
  if (state.isM1 && state.suspectReport) {
    if (!informer || informer.alertState === 'investigate' || informer.alertState === 'pause' || informer.alertState === 'chatted') {
      state.suspectReport = null;
      log?.(state, 'informer', `Đã cắt ngang ${informerName} — bộ đếm đi báo 20 s bị hủy!`);
    } else {
      state.suspectReport.remainingMs = Math.max(0, state.suspectReport.remainingMs - dtMs);
      if (state.suspectReport.remainingMs <= 0) {
        const rep = state.suspectReport;
        state.suspectReport = null;
        const target = state.actors[rep.targetActorId];
        if (target && !target.inCellar) {
          target.suspicion = Math.min(SUSPICION.max, target.suspicion + SUSPICION.informerReport);
          target.flaggedForSearchToday = true;
          increaseCanhGiac(state, 1, target.id, `${informerName} đi báo cáo`, log);
          if (target.suspicion >= SUSPICION.cellarAt) {
            sendToCellar(state, target, log);
          }
        }
      }
    }
  }

  // Nghe lỏm tự động từ cuộc trò chuyện >= 2 người trong 8 ô / 5000 ms (hook cho giọng T-010)
  // T-039 #1: kẻ chỉ điểm đang bị Khải Ăn nói thì không nghe lỏm (alertState 'chatted' chỉ có ở bản full).
  if (informer && !state.flags.chi_diem_lo && !state.flags.lo_ke_hoach && informer.alertState !== 'chatted') {
    const windowTicks = Math.round(INFORMER_RULES.eavesdropConvWindowMs / 50);
    const recent = state.lastVoiceSpeakers.filter((s) => state.tick - s.lastTick <= windowTicks);
    if (recent.length >= 2) {
      let anyConvPair = false;
      for (let i = 0; i < recent.length; i++) {
        for (let j = i + 1; j < recent.length; j++) {
          const a = state.actors[recent[i].actorId];
          const b = state.actors[recent[j].actorId];
          if (a && b && Math.hypot(a.x - b.x, a.y - b.y) <= INFORMER_RULES.eavesdropConvEavesdropTiles * TILE) {
            anyConvPair = true;
          }
        }
      }
      if (anyConvPair) {
        // T-045 #8: tầm nghe đọc bảng tai nghi phạm (`EARS.suspect`; M1 dùng cột lính tuần qua VOICE_EARS_M1_OVERRIDE).
        const heard = recent.filter((s) => {
          const a = state.actors[s.actorId];
          return Boolean(a) && informerHears(state, informer, a, Math.max(0, s.level - a.maskReduction) as VoiceLevel);
        });
        const heardRates = heard.map((s) => {
            const a = state.actors[s.actorId];
            const eff = Math.max(0, s.level - a.maskReduction) as 0 | 1 | 2 | 3;
            return INFORMER_RULES.eavesdropPerSec[eff];
        });
        if (heardRates.length > 0) {
          const maxRate = Math.max(...heardRates);
          const delta = (maxRate * dtMs) / 1000;
          if (state.isM1) addEavesdrop(state, delta, log);
          else addEavesdropFull(state, delta, heard.map((s) => state.actors[s.actorId]), log);
        }
      }
    }
  }
}

/* ---------------- 5. Cảnh riêng Hai Lò 17:30 (GDD §7.4, story §7.2.d) ---------------- */

export function stepHaiLoPrivate(state: GameState, dtMs: number, log?: LogFn): void {
  if (state.haiLoPrivate.bannerRemainingMs > 0) {
    state.haiLoPrivate.bannerRemainingMs = Math.max(0, state.haiLoPrivate.bannerRemainingMs - dtMs);
  }
  if (state.phase === 'night30_m1' || state.phase === 'night30' || state.phase === 'day30_montage') return;
  if (!state.isM1 && state.day !== 28) return;
  if (state.haiLoPrivate.triggered) return;
  if (state.clockMinutes < HAI_LO_PRIVATE_SCENE.triggerMinutes) return;

  state.haiLoPrivate.triggered = true;
  state.haiLoPrivate.bannerRemainingMs = HAI_LO_PRIVATE_SCENE.publicBannerMs;
  const owner = state.originalOwner.hai_lo;
  state.haiLoPrivate.ownerPlayerId = owner;

  if (owner !== null) {
    state.haiLoPrivate.modalOpen = true;
    log?.(state, 'story', '17:30: Cai Hứa gọi riêng Chú Hai Lò vào văn phòng.');
  } else {
    const choice: 'khai' | 'im' =
      state.actors.hai_lo.ganBo < HAI_LO_PRIVATE_SCENE.aiConfessBelowGanBo ? 'khai' : 'im';
    state.haiLoPrivate.choice = choice;
    state.privateDialogHaiLo = choice;
    state.flags.bep_khai = choice === 'khai';
    log?.(
      state,
      'story',
      `17:30 (AI Hai Lò, gắn bó ${state.actors.hai_lo.ganBo}): Hai Lò chọn ${choice === 'khai' ? 'Khai' : 'Im lặng'}.`
    );
  }
}

export function applyHaiLoChoice(
  state: GameState,
  player: PlayerSlot,
  choice: 'khai' | 'im',
  log?: LogFn
): boolean {
  if (!state.haiLoPrivate.modalOpen) return false;
  if (state.haiLoPrivate.ownerPlayerId !== player.id) return false;
  state.haiLoPrivate.modalOpen = false;
  state.haiLoPrivate.choice = choice;
  state.privateDialogHaiLo = choice;
  state.flags.bep_khai = choice === 'khai';
  log?.(state, 'story', `Cảnh riêng Hai Lò: Đã chọn ${choice === 'khai' ? 'Khai đường mái' : 'Im lặng'}.`);
  return true;
}

/* ---------------- 6. Hội ý H3 rút gọn 19:00 (GDD §5.7, §13 M1, story §7.2.e) ---------------- */

const H3_SLOT_CANDIDATES: ReadonlyArray<[number, number, number, number]> = [
  [0, 3, 7, 11],
  [1, 4, 8, 12],
  [0, 4, 8, 12],
  [1, 5, 9, 12],
  [0, 3, 6, 9],
  [2, 5, 8, 11],
];

function buildSeededH3Slots(state: GameState): Record<ActorId, number> {
  const baseIdx = Math.floor(nextRandom(state) * H3_SLOT_CANDIDATES.length);
  const chosen = [...H3_SLOT_CANDIDATES[baseIdx]];
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(state) * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return {
    ti_sao: chosen[0],
    hai_lo: chosen[1],
    thay_khai: chosen[2],
    ut_ren: chosen[3],
  };
}

function positionActorsForH3(state: GameState): void {
  const h3Line = state.isM1 ? M1_H3_LINE : FULL_H3_LINE;
  for (const id of ACTOR_ORDER) {
    const a = state.actors[id];
    if (a.inCellar || a.caughtNight30) continue;
    const slotIdx = state.h3State.lineSlots[id];
    const tp = h3Line[slotIdx];
    if (!tp) continue;
    const c = tileCenterPx(tp);
    a.x = c.x;
    a.y = c.y;
    a.dir = 'down';
    a.crawl = null;
    a.busyActionId = null;
    a.noiseLevel = MOVE_NOISE.idle;
  }
}

export function startH3IfDue(state: GameState, log?: LogFn): void {
  if (state.phase === 'night30_m1' || state.phase === 'night30' || state.phase === 'day30_montage') return;
  if (!state.isM1 && state.day !== 28) return;
  if (state.h3State.triggered || state.clockMinutes < H3_RULES.triggerMinutes) return;

  state.h3State.triggered = true;
  state.h3State.active = true;
  state.h3State.phase = 'intro';
  state.h3State.elapsedMs = 0;
  state.h3State.phaseTimerMs = H3_RULES.introMs;
  state.h3State.lineSlots = buildSeededH3Slots(state);
  state.h3State.swapUsed = { ti_sao: false, hai_lo: false, thay_khai: false, ut_ren: false };
  state.h3State.votes = {};
  state.h3State.accusedSuspect = {};
  state.h3State.aiVotes = {};
  state.h3State.tieBrokenByMatch = false;
  state.h3State.winningChoice = 'none';
  state.h3Active = true;

  // Mở khóa buồng nam/buồng nữ ngay lập tức và đặt hàng H3
  state.tileOverrides[state.isM1 ? '9,13' : '9,21'] = 'I';
  state.tileOverrides[state.isM1 ? '9,16' : '9,24'] = 'I';
  positionActorsForH3(state);

  if (!state.enemies.some((e) => e.uid === 'cai_hua_h3')) {
    state.enemies.push(
      makeEnemyFromSpawn(
        { uid: 'cai_hua_h3', kind: 'cai_hua', area: 'K1', at: { x: 23, y: state.isM1 ? 18 : 26 }, angleDeg: 0, patrolId: 'R_CAIHUA_H3' },
        state.isM1
      )
    );
  }
  log?.(state, 'h3', '19:00 — Cai Hứa tập hợp hàng 13 người ở sân (Hội ý H3).');
}

function presentH3Actors(state: GameState): ActorId[] {
  return ACTOR_ORDER.filter((id) => !state.actors[id].inCellar && !state.actors[id].caughtNight30);
}

/** Phương án b mở khi nhóm có ≥ 1 manh mối (T-045: kể cả dòng của Út / dòng "đi về phía văn phòng" ĐÃ HIỆN), hoặc hắn đã lộ. */
function canUnmaskInH3(state: GameState): boolean {
  return !state.isM1 && (groupHasInformerClue(state) || state.flags.chi_diem_lo);
}

function resolveH3Votes(state: GameState, log?: LogFn): void {
  const present = presentH3Actors(state);
  const finalVotes: Partial<Record<ActorId, 'a' | 'b' | 'c'>> = {};
  const accused: Partial<Record<ActorId, SuspectId>> = { ...state.h3State.accusedSuspect };
  const playerVotes: Array<{ actorId: ActorId; choice: 'a' | 'b' | 'c'; ganBo: number }> = [];

  for (const id of present) {
    const holder = controllerOf(state, id);
    if (holder !== null) {
      let c = state.h3State.votes[id] ?? H3_RULES.defaultInclination[id];
      if (c === 'b' && !canUnmaskInH3(state)) c = 'c';
      finalVotes[id] = c;
      playerVotes.push({ actorId: id, choice: c, ganBo: state.actors[id].ganBo });
    }
  }

  // Xác định người dẫn & phương án dẫn (GDD §5.7)
  let leaderId: ActorId | null = null;
  let leaderChoice: 'a' | 'b' | 'c' = 'c';
  if (state.mode === 'solo') {
    const mainPresent = present.includes(state.mainActor);
    if (mainPresent) {
      leaderId = state.mainActor;
    } else {
      leaderId = [...present].sort((x, y) => state.actors[y].ganBo - state.actors[x].ganBo)[0] ?? null;
    }
    leaderChoice = leaderId ? (finalVotes[leaderId] ?? H3_RULES.defaultInclination[leaderId]) : 'c';
  } else {
    const tally = new Map<'a' | 'b' | 'c', typeof playerVotes>([['a', []], ['b', []], ['c', []]]);
    for (const v of playerVotes) tally.get(v.choice)!.push(v);
    const ranked = (['a', 'b', 'c'] as const)
      .map((ch) => ({ ch, list: tally.get(ch)! }))
      .sort((x, y) => y.list.length - x.list.length);
    if (ranked[0].list.length > ranked[1].list.length) {
      leaderChoice = ranked[0].ch;
      leaderId = [...ranked[0].list].sort((x, y) => y.ganBo - x.ganBo)[0]?.actorId ?? null;
    } else if (playerVotes.length > 0) {
      const maxGan = Math.max(...playerVotes.map((v) => v.ganBo));
      const tops = playerVotes.filter((v) => v.ganBo === maxGan);
      const picked = tops[Math.floor(nextRandom(state) * tops.length)];
      leaderId = picked.actorId;
      leaderChoice = picked.choice;
    }
  }

  const leaderGan = leaderId ? state.actors[leaderId].ganBo : 0;
  const thresh = !state.isM1 && leaderId === 'thay_khai' ? 50 : leaderId ? H3_RULES.persuadeThreshold[leaderId] : 60;
  for (const id of present) {
    if (controllerOf(state, id) !== null) continue;
    let def: 'a' | 'b' | 'c' = H3_RULES.defaultInclination[id];
    // D4: AI Khải chỉ dựa vào manh mối 1/2 (hoặc hắn đã lộ), không dựa vào dòng của Út hay dòng "đi về phía văn phòng".
    if (!state.isM1 && id === 'thay_khai' && (groupHasReadClue(state) || state.flags.chi_diem_lo)) {
      def = 'b';
      accused[id] = state.chiDiemId;
    }
    const persuaded = def !== leaderChoice && leaderGan >= thresh;
    const picked = def === leaderChoice ? def : persuaded ? leaderChoice : def;
    finalVotes[id] = picked;
    if (picked === 'b' && !accused[id]) {
      accused[id] = leaderId && accused[leaderId] ? accused[leaderId] : state.chiDiemId;
    }
    state.h3State.aiVotes[id] = { choice: picked, persuaded, suspectId: accused[id] };
  }

  const votersA = present.filter((id) => finalVotes[id] === 'a');
  const votersB = present.filter((id) => finalVotes[id] === 'b');
  const votersC = present.filter((id) => finalVotes[id] === 'c');
  state.h3State.votes = finalVotes;
  state.h3State.accusedSuspect = accused;

  const groups: Array<{ ch: 'a' | 'b' | 'c'; voters: ActorId[] }> = [
    { ch: 'a', voters: votersA },
    { ch: 'b', voters: votersB },
    { ch: 'c', voters: votersC },
  ];
  const maxVotes = Math.max(...groups.map((g) => g.voters.length));
  const topGroups = groups.filter((g) => g.voters.length === maxVotes);
  let winner: 'a' | 'b' | 'c' = topGroups[0].ch;
  if (topGroups.length > 1) {
    const withGan = topGroups.map((g) => ({
      ch: g.ch,
      maxG: g.voters.length ? Math.max(...g.voters.map((id) => state.actors[id].ganBo)) : -1,
    }));
    const bestG = Math.max(...withGan.map((x) => x.maxG));
    const ganTied = withGan.filter((x) => x.maxG === bestG);
    if (ganTied.length > 1) {
      state.h3State.tieBrokenByMatch = true;
      winner = ganTied[Math.floor(nextRandom(state) * ganTied.length)].ch;
    } else {
      winner = ganTied[0].ch;
    }
  }

  state.h3State.winningChoice = winner;
  state.h3Choice = winner === 'b' ? 'c' : winner;

  if (winner === 'a') {
    const pool = votersA.length > 0 ? votersA : present;
    let confessor: ActorId | null = null;
    if (state.mode === 'solo' && pool.includes(state.mainActor)) {
      confessor = state.mainActor;
    } else {
      const topGan = Math.max(...pool.map((id) => state.actors[id].ganBo));
      const topPool = pool.filter((id) => state.actors[id].ganBo === topGan);
      if (topPool.length > 1) state.h3State.tieBrokenByMatch = true;
      confessor = topPool[Math.floor(nextRandom(state) * topPool.length)] ?? pool[0] ?? null;
    }
    state.h3Confessor = confessor;
    if (confessor) {
      state.actors[confessor].ganBo = Math.min(100, state.actors[confessor].ganBo + H3_RULES.confessGanBoGain);
      state.meetingLogs.push(
        `H3 (19:00): Chọn Nhận tội — ${CHARACTERS[confessor].name} đứng ra nhận (+${H3_RULES.confessGanBoGain} gắn bó).`,
        H3_RULES.confessSpeech[confessor],
        H3_RULES.caiHuaResultA
      );
      log?.(state, 'h3', `Kết quả H3: ${CHARACTERS[confessor].name} nhận tội thay cả buồng.`);
    }
  } else if (winner === 'b') {
    const suspCounts: Record<SuspectId, number> = { tu_keo: 0, do_luong: 0, nam_cuoi: 0 };
    for (const id of votersB) {
      const s = accused[id] ?? state.chiDiemId;
      suspCounts[s] += 1;
    }
    const pickedSusp = (Object.keys(suspCounts) as SuspectId[]).sort((x, y) => suspCounts[y] - suspCounts[x])[0];
    state.h3State.winningSuspect = pickedSusp;
    if (pickedSusp === state.chiDiemId) {
      // T-045 #9 (D17): hắn còn đứng đó tới hết lật phiếu, rồi lính dẫn đi 3 s (`stepH3` → `beginInformerLedAway`).
      state.flags.chi_diem_lo = true;
      state.meetingLogs.push(`H3 (19:00): Vạch mặt đúng ${SUSPECT_INFO[pickedSusp].name} — kẻ chỉ điểm bị chuyển đi!`);
      log?.(state, 'h3', `Kết quả H3: Vạch mặt đúng ${SUSPECT_INFO[pickedSusp].name}!`);
    } else {
      for (const id of votersB) {
        state.actors[id].ganBo = Math.max(0, state.actors[id].ganBo - 15);
      }
      increaseCanhGiac(state, 1, null, `H3 Vạch mặt sai ${SUSPECT_INFO[pickedSusp].name}`, log);
      state.meetingLogs.push(`H3 (19:00): Vạch mặt sai ${SUSPECT_INFO[pickedSusp].name} — Cảnh giác +1, người bỏ b mất -15 gắn bó.`);
      log?.(state, 'h3', `Kết quả H3: Vạch mặt sai ${SUSPECT_INFO[pickedSusp].name} (+1 Cảnh giác).`);
    }
  } else {
    state.h3Confessor = null;
    for (const id of present) {
      state.actors[id].ganBo = Math.max(0, state.actors[id].ganBo + H3_RULES.imGanBoPenalty);
    }
    increaseCanhGiac(state, 1, null, 'H3 Im lặng', log);
    state.meetingLogs.push(
      'H3 (19:00): Chọn Im lặng — cả nhóm -5 gắn bó, Cảnh giác +1 cho Đêm 30.',
      H3_RULES.caiHuaResultC,
      'Đêm 30 sẽ có thêm gác tăng cường tuần sân.'
    );
    log?.(state, 'h3', 'Kết quả H3: Cả nhóm im lặng (Cảnh giác +1).');
  }
}

export function applyH3Swap(state: GameState, player: PlayerSlot, dir: -1 | 1): boolean {
  if (!state.h3State.active || !player.actorId) return false;
  if (state.h3State.elapsedMs > H3_RULES.swapWindowMs) return false;
  const actorId = player.actorId;
  if (state.h3State.swapUsed[actorId]) return false;

  const h3Line = state.isM1 ? M1_H3_LINE : FULL_H3_LINE;
  const cur = state.h3State.lineSlots[actorId];
  const next = cur + dir;
  if (next < 0 || next >= h3Line.length) return false;
  const occupied = ACTOR_ORDER.some((id) => id !== actorId && state.h3State.lineSlots[id] === next);
  if (occupied) return false;

  state.h3State.lineSlots[actorId] = next;
  state.h3State.swapUsed[actorId] = true;
  positionActorsForH3(state);
  return true;
}

export function applyH3Vote(state: GameState, player: PlayerSlot, choice: 'a' | 'b' | 'c', suspectId?: SuspectId): boolean {
  if (!state.h3State.active || !player.actorId) return false;
  if (state.h3State.phase !== 'deliberate' && state.h3State.phase !== 'intro') return false;
  if (!presentH3Actors(state).includes(player.actorId)) return false;
  if (choice === 'b' && !canUnmaskInH3(state)) return false;
  state.h3State.votes[player.actorId] = choice;
  if (choice === 'b' && suspectId) {
    state.h3State.accusedSuspect[player.actorId] = suspectId;
  }
  return true;
}

export function stepH3(state: GameState, dtMs: number, log?: LogFn): void {
  startH3IfDue(state, log);
  const h3 = state.h3State;
  if (!h3.active) return;

  h3.elapsedMs += dtMs;
  h3.phaseTimerMs = Math.max(0, h3.phaseTimerMs - dtMs);

  if (h3.phase === 'intro' && h3.phaseTimerMs <= 0) {
    h3.phase = 'deliberate';
    h3.phaseTimerMs = state.mode === 'online' ? H3_RULES.deliberateOnlineMs : H3_RULES.deliberateSoloMs;
    return;
  }

  if (h3.phase === 'deliberate' && h3.phaseTimerMs <= 0) {
    resolveH3Votes(state, log);
    if (h3.tieBrokenByMatch) {
      h3.phase = 'tiebreak';
      h3.phaseTimerMs = H3_RULES.tiebreakMs;
    } else {
      h3.phase = 'reveal';
      h3.phaseTimerMs = H3_RULES.revealMs;
    }
    return;
  }

  if (h3.phase === 'tiebreak' && h3.phaseTimerMs <= 0) {
    h3.phase = 'reveal';
    h3.phaseTimerMs = H3_RULES.revealMs;
    return;
  }

  if (h3.phase === 'reveal' && h3.phaseTimerMs <= 0) {
    // T-045 #9 (D17): kẻ thật đã lộ → giữ hàng thêm 3 s cho hoạt cảnh "Lính dẫn [Tên] đi.", rồi hắn rời bản đồ.
    if (!state.isM1) {
      if (beginInformerLedAway(state, log)) {
        h3.phaseTimerMs = INFORMER_RULES.ledAwayMs;
        return;
      }
      finishInformerLedAway(state);
    }
    h3.phase = 'done';
    h3.active = false;
    state.h3Active = false;
    const chIdx = state.enemies.findIndex((e) => e.uid === 'cai_hua_h3');
    if (chIdx !== -1) state.enemies.splice(chIdx, 1);
    for (const id of presentH3Actors(state)) {
      const a = state.actors[id];
      const spot = safePointForActor(state, id, 'evening');
      a.x = spot.x;
      a.y = spot.y;
      a.trail = [];
    }
  }
}

export function isClockFrozenByStory(state: GameState): boolean {
  return state.haiLoPrivate.modalOpen || state.h3State.active;
}

/* ---------------- Hook kiểm tra hành động cấm qua song / dạy gõ ---------------- */

export function isStoryForbiddenCheckDisabled(actionId: string): boolean {
  return actionId === 'teach_knock';
}

export { isDoingForbiddenAction };
