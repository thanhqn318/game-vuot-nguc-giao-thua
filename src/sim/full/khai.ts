import { ACTOR_ORDER, CHARACTERS, KHAI_SKILL, KHAI_SKILL_TEXT, VAT_NGA, VAT_NGA_TEXT } from '../../data/characters';
import { ENEMY_STATS, PATROL } from '../../data/enemies';
import { INTERACT_RULES, RECIPES } from '../../data/items';
import { FULL_DINING_TABLES } from '../../data/levelsFull';
import { W4_STORY } from '../../data/puzzles';
import { BAY_THAN_LINES, KHAI_BUBBLES, M2_HINTS, NIGHT30_FULL_LINES, NPC_LINES_M2, SUSPECT_INFO } from '../../data/storyFull';
import { SUSPICION } from '../../data/suspicion';
import { TICK_MS } from '../engine';
import { InteractPrompt, LogFn, removeBagItemAt } from '../interact';
import { getLevel, TILE, tileCenterPx } from '../level';
import { MetricSink } from '../metrics';
import { controllerOf } from '../state';
import { emitNoiseAt } from '../stealth';
import { ActorId, ActorState, BusyMeta, EnemyId, EnemyState, GameState, PlayerSlot } from '../types';
import { angleDiffDeg } from '../vision';
import { clampSuspicion } from '../zones';

/**
 * Bản đầy đủ — KỸ NĂNG của Thầy Khải và Vật ngã của Hai Lò (T-039; GDD §3.1, §4.2, §5.5, §7.3; spec M2 D10, D14).
 *
 * Phím Q của Khải (D10) đi bằng hai lệnh: `skill` (bấm xuống) bắt đầu đếm giữ `qHoldMs` trên Khải; `skill_release` (nhả).
 *  - Nhả < `tapMaxMs` (300 ms) = CHẠM = Ăn nói (mục tiêu ≤ 24 px; không có → "Không có ai để nói chuyện.";
 *    đang hồi → "Chưa nói tiếp được. Còn n giây."). Không bao giờ rơi sang Giải thích giúp.
 *  - Nhả trong [300, 800) ms = hủy, không tốn gì. Giữ đủ 800 ms = Giải thích giúp (bước mô phỏng tự kích hoạt).
 * Lính bị Ăn nói / Vật ngã: `alertState` = `chatted` / `downed` → không nhìn, không nghe, đứng yên (vision.isEnemyDisabled).
 * Mọi trạng thái mới là trường TÙY CHỌN (`qHoldMs`, `talkingTo`, `talkedBy`, `vatNgaCount`…): bản M1 không bao giờ tạo
 * nên 4 replay vàng M1 giữ nguyên hash.
 */

type KhaiDoc = 'letter' | 'p5_note' | 'fake_pass';

/** Loại đối thủ nghe Khải Ăn nói (spec T-039 #1: lính tuần, gác đứng, thư ký, nghi phạm, Cai Hứa; Bảy Thận là lính, GDD 6.1). */
const TALKABLE_KINDS: ReadonlySet<EnemyId> = new Set<EnemyId>([
  'guard_patrol',
  'guard_post',
  'clerk',
  'suspect',
  'cai_hua',
  'bay_than',
]);

/** Vật ngã chỉ áp cho lính tuần, gác đứng (spec T-039 #5). Bảy Thận đêm 30 là gác đứng ở cổng phụ (GDD 6.1). */
const VAT_NGA_KINDS: ReadonlySet<EnemyId> = new Set<EnemyId>(['guard_patrol', 'guard_post', 'bay_than']);

const WRITE_ACTION: Record<KhaiDoc, string> = {
  letter: 'write_letter',
  p5_note: 'write_p5',
  fake_pass: 'craft_R5',
};

const R5 = RECIPES.find((r) => r.id === 'R5')!;

/** Bong bóng hệ thống của Khải (ms) — dài hơn `AI_RULES.bubbleMs` để kịp đọc câu ≤ 40 ký tự. */
const CHARACTERS_BUBBLE_MS = KHAI_SKILL.talkBubbleMs;

/* ------------------------------------------------------------------ */
/* Trạng thái khóa                                                     */
/* ------------------------------------------------------------------ */

/** Hội ý, cảnh truyện, hoạt cảnh, "Lặng." — không dùng kỹ năng Q (giống `storyLocked` của engine, trừ cờ dừng đồng hồ). */
function isSkillStoryLocked(state: GameState): boolean {
  return (
    state.haiLoPrivate.modalOpen ||
    state.h3State.active ||
    state.h1State.active ||
    state.h5State.active ||
    state.confrontation.active ||
    state.phase === 'day30_montage' ||
    (state.phase === 'night30' && state.night30Phase === 'quiet_newyear')
  );
}

function canActorUseSkill(state: GameState, actor: ActorState): boolean {
  return (
    !actor.inCellar &&
    !actor.caughtNight30 &&
    !actor.escort &&
    !actor.crawl &&
    !actor.busyActionId &&
    !state.night30EscapedActors.includes(actor.id) &&
    !isSkillStoryLocked(state)
  );
}

function bubble(target: { bubble: { text: string; remainingMs: number } | null }, text: string, ms: number): void {
  target.bubble = { text, remainingMs: ms };
}

/* ------------------------------------------------------------------ */
/* Lệnh: phím Q bấm / nhả                                              */
/* ------------------------------------------------------------------ */

/** Lệnh `skill` (bấm Q) cho Khải / Hai Lò ở bản full. */
export function handleM2Skill(state: GameState, player: PlayerSlot, log?: LogFn, metrics?: MetricSink): void {
  if (!player.actorId) return;
  const actor = state.actors[player.actorId];
  if (!actor || actor.inCellar || actor.caughtNight30 || actor.escort) return;

  if (actor.id === 'thay_khai') {
    if (!canActorUseSkill(state, actor)) return;
    // D10: bắt đầu đếm giữ. Chạm hay giữ do lúc nhả (skill_release) / bước mô phỏng quyết định.
    actor.qHoldMs = 0;
    return;
  }

  if (actor.id === 'hai_lo') {
    if (state.phase !== 'night30') {
      bubble(actor, VAT_NGA_TEXT.onlyNight30, VAT_NGA.bubbleMs);
      return;
    }
    if (!canActorUseSkill(state, actor)) return;
    performVatNga(state, player, actor, log, metrics);
  }
}

/** Lệnh `skill_release` (nhả Q). Chỉ có nghĩa với Khải đang giữ Q. */
export function handleM2SkillRelease(state: GameState, player: PlayerSlot, cancel: boolean, log?: LogFn): void {
  if (player.actorId !== 'thay_khai') return;
  const khai = state.actors.thay_khai;
  if (khai.qHoldMs === undefined) return;
  const heldMs = khai.qHoldMs;
  delete khai.qHoldMs;
  if (cancel) return;
  if (heldMs < KHAI_SKILL.tapMaxMs) {
    performTalk(state, khai, log);
  }
  // 300–800 ms: hủy, không tốn lượt (D10).
}

/* ------------------------------------------------------------------ */
/* Ăn nói (#1)                                                          */
/* ------------------------------------------------------------------ */

/** Mục tiêu Ăn nói gần nhất trong 24 px (không tính lính đang nằm vì Vật ngã). */
export function findTalkTarget(state: GameState, khai: ActorState): EnemyState | null {
  let best: EnemyState | null = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    if (!TALKABLE_KINDS.has(e.kind) || e.alertState === 'downed') continue;
    const d = Math.hypot(e.x - khai.x, e.y - khai.y);
    if (d <= KHAI_SKILL.talkRangePx + 1e-6 && d < bestD) {
      best = e;
      bestD = d;
    }
  }
  return best;
}

function stalledLine(state: GameState, e: EnemyState, idx: 0 | 1): string {
  if (e.kind === 'suspect' && e.suspectId) return SUSPECT_INFO[e.suspectId].stalledLines[idx];
  if (e.kind === 'cai_hua') {
    return state.phase === 'night30' && idx === 0 ? NPC_LINES_M2.caiHua.night30Stalled : NPC_LINES_M2.caiHua.stalled[idx];
  }
  if (e.kind === 'clerk') return NPC_LINES_M2.clerk.stalled[idx];
  if (e.kind === 'bay_than') return BAY_THAN_LINES.stalled[idx];
  return KHAI_SKILL_TEXT.guardStalled[idx];
}

/** Ms còn lại tới khi Khải Ăn nói được lần nữa (0 = sẵn sàng). Đang nói thì = phần còn lại của cuộc nói + hồi. */
export function khaiTalkReadyInMs(state: GameState): number {
  const khai = state.actors.thay_khai;
  if (khai.talkingTo !== undefined) {
    const e = state.enemies.find((x) => x.uid === khai.talkingTo);
    return Math.max(0, e?.stateTimerMs ?? 0) + CHARACTERS.thay_khai.skillCooldownMs;
  }
  return khai.skillCooldownMs;
}

function performTalk(state: GameState, khai: ActorState, log?: LogFn): void {
  if (!canActorUseSkill(state, khai)) return;
  // Không dùng khi đang điểm danh / khám người (spec T-039 #1).
  if (state.phase === 'rollcall_morning' || state.phase === 'rollcall_afternoon') return;
  const pairTalk = state.activePairTalk;
  if (pairTalk && pairTalk.actors.includes('thay_khai')) return;

  const target = findTalkTarget(state, khai);
  if (!target) {
    bubble(khai, KHAI_BUBBLES.noTalkTarget, CHARACTERS_BUBBLE_MS);
    return;
  }
  const readyIn = khaiTalkReadyInMs(state);
  if (readyIn > 0) {
    bubble(khai, KHAI_BUBBLES.talkCooldown.replace('[n]', String(Math.ceil(readyIn / 1000))), CHARACTERS_BUBBLE_MS);
    return;
  }

  const holdMs = target.kind === 'cai_hua' ? KHAI_SKILL.talkHoldCaiHuaMs : KHAI_SKILL.talkHoldMs;
  const wasTurned = target.alertState === 'pause';
  if (target.kind !== 'guard_post' && !wasTurned && !target.returning && target.alertState !== 'investigate') {
    target.savedAngleDeg = target.angleDeg;
  }
  target.alertState = 'chatted';
  target.stateTimerMs = holdMs;
  target.talkedBy = 'thay_khai';
  target.investigateTarget = null;
  target.chaseTargetActorId = null;
  target.chaseRemainingMs = 0;
  target.watchActor = null;
  target.returning = false;
  target.angleDeg = (Math.atan2(khai.y - target.y, khai.x - target.x) * 180) / Math.PI;
  bubble(target, stalledLine(state, target, 0), KHAI_SKILL.talkBubbleMs);
  khai.talkingTo = target.uid;
  log?.(state, 'khai', `Thầy Khải bắt chuyện, giữ chân ${ENEMY_STATS[target.kind].name} (${holdMs / 1000} s).`);
}

function endTalk(state: GameState, khai: ActorState, e: EnemyState | undefined, log?: LogFn): void {
  if (e && e.alertState === 'chatted' && e.talkedBy === 'thay_khai') {
    e.alertState = 'idle';
    e.stateTimerMs = 0;
    e.angleDeg = e.savedAngleDeg;
    // Đang rời lộ trình / chỗ gác lúc bị giữ chân → quay về như sau Đi xem.
    if (e.leaveOrigin || e.returnTrail.length > 0) {
      e.returning = true;
      e.stuckMs = 0;
      e.stuckCheckDist = PATROL.stuckDistUnset;
    }
    bubble(e, stalledLine(state, e, 1), KHAI_SKILL.talkBubbleMs);
    log?.(state, 'khai', `${ENEMY_STATS[e.kind].name} thôi nghe Khải.`);
  }
  if (e && e.talkedBy === 'thay_khai') delete e.talkedBy;
  delete khai.talkingTo;
  // Hồi 10 000 ms tính từ lúc cuộc nói kết thúc (spec §1.7: "12 s mỗi lần, hồi 10 s").
  khai.skillCooldownMs = CHARACTERS.thay_khai.skillCooldownMs;
}

function stepTalk(state: GameState, dtMs: number, log?: LogFn): void {
  const khai = state.actors.thay_khai;
  if (khai.talkingTo !== undefined) {
    const e = state.enemies.find((x) => x.uid === khai.talkingTo);
    if (!e || e.alertState !== 'chatted' || e.talkedBy !== 'thay_khai') {
      endTalk(state, khai, e, log);
    } else {
      e.stateTimerMs = Math.max(0, e.stateTimerMs - dtMs);
      const d = Math.hypot(khai.x - e.x, khai.y - e.y);
      if (e.stateTimerMs <= 0 || d > KHAI_SKILL.talkBreakPx + 1e-6 || khai.inCellar || khai.caughtNight30) {
        endTalk(state, khai, e, log);
      } else {
        e.angleDeg = (Math.atan2(khai.y - e.y, khai.x - e.x) * 180) / Math.PI;
      }
    }
  }
  // Lưới an toàn: lính còn `chatted` mà không ai đang nói với hắn (vd. bản lưu cắt giữa chừng) → về bình thường.
  for (const e of state.enemies) {
    if (e.alertState !== 'chatted') continue;
    const by = e.talkedBy ? state.actors[e.talkedBy] : undefined;
    if (!by || by.talkingTo !== e.uid) {
      e.alertState = 'idle';
      e.stateTimerMs = 0;
      e.angleDeg = e.savedAngleDeg;
      delete e.talkedBy;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Giải thích giúp (#2)                                                 */
/* ------------------------------------------------------------------ */

/** Người sẽ được Giải thích giúp: Nghi ngờ cao nhất trong 48 px (> 0); hòa → gần Khải nhất; vẫn hòa → Tí, Hai Lò, Út. */
export function findExplainTarget(state: GameState, khai: ActorState): ActorState | null {
  const cands = ACTOR_ORDER.filter((id) => id !== 'thay_khai')
    .map((id) => state.actors[id])
    .filter(
      (m) =>
        !m.inCellar &&
        !m.caughtNight30 &&
        !state.night30EscapedActors.includes(m.id) &&
        m.suspicion > 0 &&
        Math.hypot(m.x - khai.x, m.y - khai.y) <= KHAI_SKILL.explainRangePx + 1e-6
    );
  if (cands.length === 0) return null;
  cands.sort((a, b) => {
    if (b.suspicion !== a.suspicion) return b.suspicion - a.suspicion;
    const da = Math.hypot(a.x - khai.x, a.y - khai.y);
    const db = Math.hypot(b.x - khai.x, b.y - khai.y);
    if (da !== db) return da - db;
    return ACTOR_ORDER.indexOf(a.id) - ACTOR_ORDER.indexOf(b.id);
  });
  return cands[0];
}

function performExplain(state: GameState, khai: ActorState, log?: LogFn): void {
  if (khai.inCellar) return;
  if (state.khaiExplainUsedToday) {
    bubble(khai, KHAI_SKILL_TEXT.explainUsedToday, CHARACTERS_BUBBLE_MS);
    return;
  }
  const target = findExplainTarget(state, khai);
  if (!target) {
    bubble(khai, KHAI_BUBBLES.explainNoTarget, CHARACTERS_BUBBLE_MS);
    return;
  }
  state.khaiExplainUsedToday = true;
  target.suspicion = clampSuspicion(target.suspicion + SUSPICION.khaiExplain);
  // Che chở (GDD 5.7): người được giúp đang có Nghi ngờ > 0 (luôn đúng vì đã lọc ở trên).
  khai.ganBo = Math.min(100, khai.ganBo + KHAI_SKILL.shelterGanBo);
  log?.(state, 'khai', `Thầy Khải giải thích giúp ${CHARACTERS[target.id].name} (${SUSPICION.khaiExplain} Nghi ngờ).`);
}

function stepQHold(state: GameState, dtMs: number, log?: LogFn): void {
  const khai = state.actors.thay_khai;
  if (khai.qHoldMs === undefined) return;
  if (controllerOf(state, 'thay_khai') === null || !canActorUseSkill(state, khai)) {
    delete khai.qHoldMs;
    return;
  }
  khai.qHoldMs += dtMs;
  if (khai.qHoldMs >= KHAI_SKILL.explainHoldMs) {
    delete khai.qHoldMs;
    performExplain(state, khai, log);
  }
}

/**
 * Lệnh cũ `khai_explain` (bảng M2 nháp; giữ cho tương thích mạng/bản ghi). Chạy ĐÚNG luật D10 như giữ Q đủ 800 ms:
 * người được giúp do luật chọn (Nghi ngờ cao nhất trong 48 px), `targetActorId` bị bỏ qua.
 */
export function applyKhaiExplain(state: GameState, player: PlayerSlot, _targetId: ActorId, log?: LogFn): void {
  if (player.actorId !== 'thay_khai') return;
  const khai = state.actors.thay_khai;
  if (!canActorUseSkill(state, khai)) return;
  performExplain(state, khai, log);
}

/* ------------------------------------------------------------------ */
/* Đọc & viết (#3)                                                      */
/* ------------------------------------------------------------------ */

export function isKhaiWriteAction(action: string): boolean {
  return action === 'write_letter' || action === 'write_p5' || action === 'craft_R5';
}

/** Khải đang đứng ở bàn viết nào: `ban_viet_nam` (buồng nam) hoặc id bàn trong `FULL_DINING_TABLES`. */
export function khaiWritingDeskAt(state: GameState, actor: ActorState): string | null {
  if (state.isM1) return null;
  const level = getLevel(state.levelId);
  const desk = level.interactables.find((i) => i.id === 'ban_viet_nam');
  if (desk) {
    const p = tileCenterPx(desk.at);
    if (Math.hypot(actor.x - p.x, actor.y - p.y) <= INTERACT_RULES.interactRadiusPx) return desk.id;
  }
  for (const t of FULL_DINING_TABLES) {
    for (const s of t.seats) {
      const p = tileCenterPx(s);
      if (Math.hypot(actor.x - p.x, actor.y - p.y) <= KHAI_SKILL.diningSeatReachPx) return t.id;
    }
  }
  return null;
}

function findLetterHolder(state: GameState, khai: ActorState): ActorState | null {
  let best: ActorState | null = null;
  let bestD = Infinity;
  for (const id of ACTOR_ORDER) {
    const a = state.actors[id];
    if (a.inCellar || !a.storyItems.includes('letter_blank')) continue;
    const d = Math.hypot(a.x - khai.x, a.y - khai.y);
    if (d <= KHAI_SKILL.letterHolderRangePx + 1e-6 && d < bestD) {
      best = a;
      bestD = d;
    }
  }
  return best;
}

/** Thư mật P5 đã có ở đâu đó chưa (túi truyện, trong bánh tét, trong chỗ giấu) — tránh soạn hai bản. */
function p5NoteExists(state: GameState): boolean {
  for (const a of Object.values(state.actors)) {
    if (a.storyItems.includes('p5_note') || a.bagPayloads.includes('p5_note') || a.confiscatedPayloads.includes('p5_note')) {
      return true;
    }
  }
  return state.stashPayloads.buong_nam.includes('p5_note') || state.stashPayloads.buong_nu.includes('p5_note');
}

function canWriteDoc(state: GameState, khai: ActorState, doc: KhaiDoc): boolean {
  if (doc === 'letter') return findLetterHolder(state, khai) !== null;
  if (doc === 'p5_note') return !state.puzzlesSolved.P5 && !p5NoteExists(state);
  return R5.inputs.every((it) => khai.bag.includes(it));
}

/** Việc sẽ viết khi giữ E: thư cho mạ → thư mật P5 → giấy thông hành (R5, việc cấm, làm sau cùng cho an toàn). */
export function pickKhaiDoc(state: GameState, khai: ActorState): KhaiDoc | null {
  for (const doc of ['letter', 'p5_note', 'fake_pass'] as const) {
    if (canWriteDoc(state, khai, doc)) return doc;
  }
  return null;
}

function writeDurationMs(doc: KhaiDoc): number {
  return doc === 'letter' ? KHAI_SKILL.writeLetterMs : doc === 'p5_note' ? KHAI_SKILL.writeP5Ms : R5.craftMs;
}

/** Nhãn [E] khi Khải đứng ở bàn viết (null = không ở bàn). */
export function getKhaiWritePrompt(state: GameState, actor: ActorState): InteractPrompt | null {
  if (actor.id !== 'thay_khai' || actor.busyActionId) return null;
  const desk = khaiWritingDeskAt(state, actor);
  if (!desk) return null;
  const doc = pickKhaiDoc(state, actor);
  return {
    label: doc ? KHAI_SKILL_TEXT.writeLabels[doc] : KHAI_SKILL_TEXT.writeDeskIdleLabel,
    x: actor.x,
    y: actor.y,
    w: 20,
    h: 20,
  };
}

/**
 * Bắt đầu viết (giữ E). `forcedDoc` = lệnh `khai_write` chọn sẵn việc. Trả true nếu đã xử lý cú bấm
 * (kể cả khi đứng ở bàn mà chưa có gì để viết: hiện bong bóng, không rơi sang tương tác khác).
 */
export function tryStartKhaiWrite(
  state: GameState,
  actor: ActorState,
  player: PlayerSlot,
  forcedDoc?: KhaiDoc,
  metrics?: MetricSink
): boolean {
  if (state.isM1 || actor.id !== 'thay_khai' || actor.busyActionId) return false;
  const desk = khaiWritingDeskAt(state, actor);
  if (!desk) return false;
  const doc = forcedDoc ?? pickKhaiDoc(state, actor);
  if (!doc || !canWriteDoc(state, actor, doc)) {
    if (!forcedDoc) bubble(actor, KHAI_SKILL_TEXT.writeDeskIdleBubble, CHARACTERS_BUBBLE_MS);
    return !forcedDoc;
  }
  const holder = doc === 'letter' ? findLetterHolder(state, actor) : null;
  const action = WRITE_ACTION[doc];
  actor.busyActionId = action;
  actor.busyProgressMs = 0;
  actor.busyTargetMs = writeDurationMs(doc);
  const meta: BusyMeta = { action, doc };
  if (desk === 'ban_viet_nam') meta.interactId = desk;
  if (holder) meta.targetActorId = holder.id;
  actor.busyMeta = meta;
  if (doc === 'fake_pass') {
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

/** Gọi mỗi tick trong lúc viết: false = phải hủy (người giữ giấy đi xa, mất đồ R5, rời bàn). */
export function checkKhaiWriteBusy(state: GameState, actor: ActorState): boolean {
  const meta = actor.busyMeta;
  if (!meta?.doc || !khaiWritingDeskAt(state, actor)) return false;
  if (meta.doc === 'letter') {
    const holder = meta.targetActorId ? state.actors[meta.targetActorId] : null;
    if (
      !holder ||
      holder.inCellar ||
      !holder.storyItems.includes('letter_blank') ||
      Math.hypot(holder.x - actor.x, holder.y - actor.y) > KHAI_SKILL.letterHolderRangePx + 1e-6
    ) {
      bubble(actor, KHAI_SKILL_TEXT.letterHolderLeft, CHARACTERS_BUBBLE_MS);
      return false;
    }
    return true;
  }
  if (meta.doc === 'fake_pass') return R5.inputs.every((it) => actor.bag.includes(it));
  return true;
}

export function finishKhaiWrite(state: GameState, khai: ActorState, meta: BusyMeta, log?: LogFn): void {
  if (meta.doc === 'letter') {
    const holder = meta.targetActorId ? state.actors[meta.targetActorId] : null;
    if (holder && holder.storyItems.includes('letter_blank')) {
      holder.storyItems = holder.storyItems.map((s) => (s === 'letter_blank' ? 'letter_written' : s));
      log?.(state, 'khai', 'Thầy Khải viết xong thư gửi mạ cho Tí.');
    }
  } else if (meta.doc === 'p5_note') {
    if (!p5NoteExists(state)) {
      khai.storyItems.push('p5_note');
      log?.(state, 'khai', 'Thầy Khải soạn xong thư mật P5.');
    }
  } else if (meta.doc === 'fake_pass') {
    const idxs = R5.inputs.map((it) => khai.bag.indexOf(it));
    if (idxs.every((i) => i !== -1)) {
      for (const i of [...idxs].sort((a, b) => b - a)) removeBagItemAt(khai, i);
      khai.bag.push(R5.output);
      khai.bagPayloads.push(null);
      state.puzzlesDone.P10 = 'done';
      state.puzzlesSolved.P10 = true;
      log?.(state, 'khai', 'Thầy Khải làm xong Giấy thông hành giả (R5)!');
    }
  }
}

/**
 * Lệnh cũ `khai_write` (bảng M2 nháp). Giờ chỉ BẮT ĐẦU viết đúng việc đã chọn, và như mọi việc viết,
 * phải giữ E suốt thời gian viết (thả là hủy) — không còn xong ngay lập tức (spec §2 dòng 19, 28).
 */
export function applyKhaiWrite(state: GameState, player: PlayerSlot, doc: KhaiDoc, _log?: LogFn): void {
  if (player.actorId !== 'thay_khai') return;
  const khai = state.actors.thay_khai;
  if (!canActorUseSkill(state, khai)) return;
  tryStartKhaiWrite(state, khai, player, doc);
}

/* ------------------------------------------------------------------ */
/* Gợi ý (#4)                                                           */
/* ------------------------------------------------------------------ */

export type HintPuzzleId = 'W1' | 'W4';

/** Ghi lần đầu mở câu đố (mốc của gợi ý 60/120/180 s). Gọi lại không đổi gì. */
export function markPuzzleOpened(state: GameState, id: HintPuzzleId): void {
  if (state.puzzleFirstOpenTick[id] === undefined) state.puzzleFirstOpenTick[id] = state.tick;
}

/** W4 đang mở: có đố chữ của ngư dân (P5 xong và đã tới 6:00 ngày 29, hoặc dự phòng Bảy Thận) mà chưa giải. */
export function isW4Open(state: GameState): boolean {
  if (state.isM1 || state.w4Solved) return false;
  if (state.w4UnlockedAtNight29) return true;
  if (!state.puzzlesSolved.P5) return false;
  return state.day > 29 || (state.day === 29 && state.clockMinutes >= W4_STORY.unlockMinutes);
}

/** Bậc gợi ý đang mở (0–3) của câu đố: theo thời gian từ lần đầu mở, hoặc bậc 1 nhờ Khải đứng gần (lấy lớn hơn). */
export function getPuzzleHintLevel(state: GameState, id: HintPuzzleId): number {
  const t0 = state.puzzleFirstOpenTick[id];
  const byTime =
    t0 === undefined ? 0 : Math.min(KHAI_SKILL.hintMaxLevel, Math.floor(((state.tick - t0) * TICK_MS) / KHAI_SKILL.hintStepMs));
  return Math.max(byTime, state.khaiHintLevels?.[id] ?? 0);
}

function unlockKhaiHint(state: GameState, id: HintPuzzleId, log?: LogFn): void {
  if ((state.khaiHintLevels?.[id] ?? 0) >= 1) return;
  state.khaiHintLevels = { ...(state.khaiHintLevels ?? {}), [id]: 1 };
  log?.(state, 'khai', `Thầy Khải đọc câu đố ${id}: mở gợi ý bậc 1.`);
}

function stepKhaiHints(state: GameState, log?: LogFn): void {
  const khai = state.actors.thay_khai;
  const khaiHere = !khai.inCellar && !khai.caughtNight30 && !state.night30EscapedActors.includes('thay_khai');
  // W1: chỗ đố = vè khắc cạnh hình cá ở buồng nam.
  if (!state.w1Solved && khaiHere) {
    const w1 = getLevel(state.levelId).interactables.find((i) => i.id === 'ca_khac_w1');
    if (w1) {
      const p = tileCenterPx(w1.at);
      if (Math.hypot(khai.x - p.x, khai.y - p.y) <= KHAI_SKILL.hintRangePx + 1e-6) unlockKhaiHint(state, 'W1', log);
    }
  }
  // W4: câu đố là mảnh giấy trong bánh tét, đọc ở bất cứ đâu → "chỗ đố" = người đang được người chơi cầm.
  if (isW4Open(state)) {
    markPuzzleOpened(state, 'W4');
    if (khaiHere) {
      for (const p of Object.values(state.players)) {
        const a = p.actorId ? state.actors[p.actorId] : null;
        if (a && Math.hypot(a.x - khai.x, a.y - khai.y) <= KHAI_SKILL.hintRangePx + 1e-6) {
          unlockKhaiHint(state, 'W4', log);
          break;
        }
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Vật ngã (#5)                                                         */
/* ------------------------------------------------------------------ */

/** Lính Hai Lò vật được: lính tuần / gác đứng ≤ 16 px, Hai Lò đứng SAU LƯNG (góc nhìn ↔ lính→Hai Lò > 90°). */
export function findVatNgaTarget(state: GameState, haiLo: ActorState): EnemyState | null {
  if (state.phase !== 'night30') return null;
  let best: EnemyState | null = null;
  let bestD = Infinity;
  for (const e of state.enemies) {
    if (!VAT_NGA_KINDS.has(e.kind) || e.alertState === 'downed') continue;
    const d = Math.hypot(haiLo.x - e.x, haiLo.y - e.y);
    if (d > VAT_NGA.rangePx + 1e-6 || d >= bestD) continue;
    const toHaiLo = (Math.atan2(haiLo.y - e.y, haiLo.x - e.x) * 180) / Math.PI;
    if (d > 1e-6 && Math.abs(angleDiffDeg(toHaiLo, e.angleDeg)) <= VAT_NGA.behindMinDeg + 1e-6) continue;
    best = e;
    bestD = d;
  }
  return best;
}

function performVatNga(state: GameState, player: PlayerSlot, haiLo: ActorState, log?: LogFn, metrics?: MetricSink): void {
  const target = findVatNgaTarget(state, haiLo);
  if (!target) {
    const caiHua = state.enemies.find(
      (e) => e.kind === 'cai_hua' && Math.hypot(e.x - haiLo.x, e.y - haiLo.y) <= VAT_NGA.rangePx + 1e-6
    );
    bubble(haiLo, caiHua ? NIGHT30_FULL_LINES.vatNgaCaiHua : VAT_NGA_TEXT.noTarget, VAT_NGA.bubbleMs);
    return;
  }
  // Ăn nói đang dở với lính này → kết thúc cuộc nói (lính đã nằm).
  if (target.talkedBy) {
    const by = state.actors[target.talkedBy];
    delete target.talkedBy;
    if (by?.talkingTo === target.uid) {
      delete by.talkingTo;
      by.skillCooldownMs = CHARACTERS.thay_khai.skillCooldownMs;
    }
  }
  target.alertState = 'downed';
  target.stateTimerMs = VAT_NGA.downMs;
  target.investigateTarget = null;
  target.chaseTargetActorId = null;
  target.chaseRemainingMs = 0;
  target.watchActor = null;
  target.returning = false;
  target.bubble = null;
  for (const id of ACTOR_ORDER) {
    target.sight[id] = { exposureMs: 0, seen: false, lostMs: 0 };
    target.peripheralExposure[id] = 0;
  }

  state.flags.co_nguoi_bi_thuong = true;
  state.vatNgaCount = (state.vatNgaCount ?? 0) + 1;
  bubble(haiLo, NIGHT30_FULL_LINES.vatNgaDone, VAT_NGA.bubbleMs);
  const nightSec = state.phaseElapsedMs / 1000;
  log?.(state, 'vat_nga', `Chú Hai Lò vật ngã ${ENEMY_STATS[target.kind].name} (giây đêm ${nightSec.toFixed(1)}).`);
  metrics?.(state, {
    kind: 'vat_nga',
    guardId: target.uid,
    speakerPlayerId: player.id,
    speakerActorId: haiLo.id,
    voiceLevel: null,
    distTiles: Math.hypot(haiLo.x - target.x, haiLo.y - target.y) / TILE,
    inMask: haiLo.maskReduction > 0,
    vatNga: { nightSec, enemyKind: target.kind, countThisGame: state.vatNgaCount },
  });
  // Tiếng N2 tại chỗ (GDD 4.2): lính khác nghe được thì đi xem.
  emitNoiseAt(state, haiLo.x, haiLo.y, VAT_NGA.noiseLevel as 1 | 2 | 3);
}

function stepDowned(state: GameState, dtMs: number): void {
  for (const e of state.enemies) {
    if (e.alertState !== 'downed') continue;
    e.stateTimerMs = Math.max(0, e.stateTimerMs - dtMs);
    if (e.stateTimerMs > 0) continue;
    e.alertState = 'idle';
    e.angleDeg = e.savedAngleDeg;
    if (e.leaveOrigin || e.returnTrail.length > 0) {
      e.returning = true;
      e.stuckMs = 0;
      e.stuckCheckDist = PATROL.stuckDistUnset;
    }
  }
}

/** Lần đầu mỗi ván Hai Lò (người cầm) đủ điều kiện Vật ngã → bong bóng nhắc (spec §1.6; không nói tên kết thúc). */
function stepVatNgaHint(state: GameState): void {
  if (state.vatNgaHintShown || state.phase !== 'night30') return;
  const hl = state.actors.hai_lo;
  if (controllerOf(state, 'hai_lo') === null || !canActorUseSkill(state, hl)) return;
  if (!findVatNgaTarget(state, hl)) return;
  state.vatNgaHintShown = true;
  bubble(hl, M2_HINTS.vatNga, VAT_NGA.hintBubbleMs);
}

/** Hai Lò (đang được `playerId` cầm) có đang đủ điều kiện Vật ngã không — HUD làm "nút Q sáng". */
export function canVatNgaNow(state: GameState, playerId: string): boolean {
  const p = state.players[playerId];
  if (!p || p.actorId !== 'hai_lo' || state.phase !== 'night30') return false;
  const hl = state.actors.hai_lo;
  return canActorUseSkill(state, hl) && findVatNgaTarget(state, hl) !== null;
}

/* ------------------------------------------------------------------ */
/* Bước mô phỏng                                                       */
/* ------------------------------------------------------------------ */

/** Gọi mỗi tick (engine, sau stepM2Features). Bản M1 không làm gì. */
export function stepFullSkills(state: GameState, dtMs: number, log?: LogFn): void {
  if (state.isM1) return;
  stepQHold(state, dtMs, log);
  stepTalk(state, dtMs, log);
  stepDowned(state, dtMs);
  stepVatNgaHint(state);
  stepKhaiHints(state, log);
}

