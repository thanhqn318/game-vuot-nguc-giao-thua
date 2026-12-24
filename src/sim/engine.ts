import { AI_RULES } from '../data/ai';
import { CHARACTERS, COLLISION, CRAWL_RULES, FOOT_HITBOX, MOVE_NOISE, RUN_RULES } from '../data/characters';
import { NIGHT30_FULL, NIGHT30_M1 } from '../data/night30';
import {
  DAY_SCHEDULE,
  DAY27_ROLLCALL_MORNING_SEC,
  DAY30_MONTAGE_SEC,
  formatClock,
  NIGHT_PHASE_RULES,
} from '../data/schedule';
import { VOICE_PARAMS } from '../data/voice';
import {
  applyItemCommand,
  cancelUnheldClimbs,
  increaseCanhGiac,
  onEnterPhase,
  sendToCellar,
  startHoldInteract,
  syncScheduledWorld,
  tryPushCrate,
  updateBusyAction,
  updateEscorts,
} from './interact';
import {
  countObstaclesOnRay,
  dirVec,
  findZoneAtPx,
  getLevel,
  isSolidTile,
  LevelDef,
  pxToTile,
  rectHitsSolid,
  TILE,
  tileCenterPx,
  tileDefAt,
} from './level';
import { applyConfrontChoice, applyConfrontStart, applyH1Vote, applyH5Vote } from './full/council';
import { isStoryClockPaused, onNewDayStartFull, stepM2Features } from './full/day';
import { applyPlantFakeRumor } from './full/informer';
import { applyKhaiExplain, applyKhaiWrite, handleM2Skill, handleM2SkillRelease, stepFullSkills } from './full/khai';
import { applyBayThanAction, applyRequestClinicVisit, applyW1GuessBrick, applyW4GuessSpot } from './full/puzzles';
import { buildH3DecisionMetric, MetricSink } from './metrics';
import { appendTrailPoint, ensureUnstuck, moveWithCollision } from './movement';
import { isNight30Quiet, stepNight30 } from './night30';
import { enterDay30Montage, enterNight30Full, handleNight30FullAction, stepNight30Full } from './night30Full';
import { controllerOf } from './state';
import { computeSafeCeilingState, getMaskReductionAt, performWhistle, stepEnemies } from './stealth';
import {
  applyH3Swap,
  applyH3Vote,
  applyHaiLoChoice,
  executePairTalk,
  flushKnockWord,
  handleKnockPress,
  handleKnockTap,
  isClockFrozenByStory,
  recordVoiceForEavesdrop,
  startW3Event,
  stepH3,
  stepHaiLoPrivate,
  stepInformerAndEavesdrop,
  stepKnockTimers,
  cancelKnockPress,
} from './storyEvents';
import { ActorId, ActorState, Command, DebugOp, GameState, HeldInput, PhaseId, PlayerSlot } from './types';
import { clampSuspicion, getWaitStopsForState, updateVisitRooms } from './zones';

/** Tick cố định 20 Hz (GDD 0, 5.9.1). */
export const TICK_MS = 50;

/**
 * Một bước mô phỏng. HÀM THUẦN theo nghĩa: kết quả chỉ phụ thuộc (state, commands).
 * Không đọc đồng hồ thật, không Math.random (dùng sim/rng.ts), không chạm Phaser/DOM.
 */
export function stepSimulation(state: GameState, commands: Command[], metrics?: MetricSink): void {
  state.tick += 1;

  for (const actor of Object.values(state.actors)) {
    actor.noiseLevel = MOVE_NOISE.idle;
    if (actor.skillCooldownMs > 0) {
      actor.skillCooldownMs = Math.max(0, actor.skillCooldownMs - TICK_MS);
    }
    if (actor.bubble) {
      actor.bubble.remainingMs = Math.max(0, actor.bubble.remainingMs - TICK_MS);
      if (actor.bubble.remainingMs === 0) actor.bubble = null;
    }
  }

  for (const cmd of commands) {
    applyCommand(state, cmd, metrics);
  }

  // Đồng bộ lịch bản đồ (cửa, gác theo giờ, tăng cường, đèn khám) & phòng thăm & dẫn về
  syncScheduledWorld(state, TICK_MS, pushLog);
  updateVisitRooms(state, TICK_MS);
  updateEscorts(state, TICK_MS);
  stepKnockTimers(state, pushLog);
  stepInformerAndEavesdrop(state, TICK_MS, pushLog);
  stepHaiLoPrivate(state, TICK_MS, pushLog);
  const h3ChoiceBefore = state.h3State.winningChoice;
  stepH3(state, TICK_MS, pushLog);
  if (metrics && h3ChoiceBefore === 'none' && state.h3State.winningChoice !== 'none') {
    // T-024: log chủ phòng ghi lựa chọn H3 + người nhận (critic GDD 9.3).
    const ev = buildH3DecisionMetric(state);
    if (ev) metrics(state, ev);
  }
  stepM2Features(state, TICK_MS, pushLog);
  // T-039: giữ Q của Khải, Ăn nói, Vật ngã, gợi ý câu đố (bản full; M1 không làm gì).
  stepFullSkills(state, TICK_MS, pushLog);

  // Nhân vật đang Chui tự chạy hết 1000 ms (kể cả khi người chơi vừa đổi đi — T-004 §4, C6).
  for (const actor of Object.values(state.actors)) {
    if (!actor.crawl) continue;
    const holderId = controllerOf(state, actor.id);
    const holder = holderId ? state.players[holderId] : null;
    updateCrawl(state, actor, holder, TICK_MS);
  }
  cancelUnheldClimbs(state);

  // Nhân vật do người chơi cầm
  const storyLocked =
    isClockFrozenByStory(state) ||
    isNight30Quiet(state) ||
    state.h1State.active ||
    state.h5State.active ||
    state.confrontation.active ||
    state.phase === 'day30_montage' ||
    (state.phase === 'night30' && state.night30Phase === 'quiet_newyear');
  for (const p of Object.values(state.players)) {
    if (p.voiceLevel > 0 && !p.mutedUntilPhaseEnd) {
      p.totalVoiceActiveTicks += 1;
    }
    if (!p.actorId) {
      p.prevInteract = p.input.interact;
      continue;
    }
    const actor = state.actors[p.actorId];
    const interactRising = p.input.interact && !p.prevInteract;
    if (!actor || actor.caughtNight30 || actor.inCellar || actor.escort || storyLocked) {
      // T-020 / L3: khi bị khóa điều khiển (vd "Lặng" 30–35 s đêm 30) KHÔNG tiêu cạnh lên của E.
      // Bấm (giữ) E trong lúc khóa → tính là một lần bấm ngay tick đầu được điều khiển lại.
      // Nhả E thì xóa trạng thái; giữ E từ TRƯỚC lúc khóa thì vẫn coi như đang giữ (không bấm lại).
      if (!p.input.interact) p.prevInteract = false;
      continue;
    }
    p.prevInteract = p.input.interact;

    if (actor.crawl) {
      decayStaminaWhileBusy(actor, TICK_MS);
      continue;
    }

    if (state.phase === 'night30' && handleNight30FullAction(state, p, TICK_MS, pushLog)) {
      decayStaminaWhileBusy(actor, TICK_MS);
      continue;
    }

    if (actor.busyActionId) {
      updateBusyAction(state, actor, p, TICK_MS, pushLog);
      decayStaminaWhileBusy(actor, TICK_MS);
      continue;
    }

    if (tryPushCrate(state, actor, p.input, TICK_MS, interactRising)) {
      decayStaminaWhileBusy(actor, TICK_MS);
      recordLeaderTrail(actor);
      continue;
    }

    if (interactRising && tryStartCrawl(state, actor, p, metrics)) {
      updateCrawl(state, actor, p, TICK_MS);
      decayStaminaWhileBusy(actor, TICK_MS);
      continue;
    }

    if (interactRising && startHoldInteract(state, actor, p, metrics, pushLog)) {
      updateBusyAction(state, actor, p, TICK_MS, pushLog);
      decayStaminaWhileBusy(actor, TICK_MS);
      continue;
    }

    movePlayerActor(state, actor, p.input, TICK_MS);
    recordLeaderTrail(actor);
  }

  if (!storyLocked) stepAiActors(state, TICK_MS);

  stepEnemies(state, TICK_MS, metrics, pushLog);

  for (const actor of Object.values(state.actors)) {
    actor.maskReduction = getMaskReductionAt(state, actor.x, actor.y);
    const ceil = computeSafeCeilingState(state, actor.id);
    actor.safeRaw = ceil.raw;
    actor.safeCeiling = ceil.shown;
  }

  // T-038 #13: móc dừng đồng hồ truyện theo cờ `storyPause` (W2, Dạy gõ — T-040 bật/tắt; M1 không bao giờ có cờ).
  const clockFrozen =
    isClockFrozenByStory(state) ||
    state.h1State.active ||
    state.h5State.active ||
    state.confrontation.active ||
    isStoryClockPaused(state);
  if (!clockFrozen) {
    advanceClock(state, TICK_MS);
  }
}

function applyCommand(state: GameState, cmd: Command, metrics?: MetricSink): void {
  if (cmd.type === 'debug') {
    applyDebug(state, cmd.op);
    return;
  }
  const player = state.players[cmd.playerId];
  if (!player) return;
  if (cmd.seq <= player.lastSeq) return;
  player.lastSeq = cmd.seq;

  switch (cmd.type) {
    case 'input':
      // Phòng thủ nhiều lớp (bổ sung T-018): chơi đơn / lệnh chủ phòng / replay cũ không qua validateGuestCommand.
      player.input = sanitizeHeldInput(cmd.input);
      break;
    case 'switch_actor':
      handleSwitchActor(state, player, cmd.actorId);
      break;
    case 'ai_order':
      handleAiOrder(state, player);
      break;
    case 'skip_phase':
      handleSkipPhase(state, player);
      break;
    case 'skill':
      handleSkill(state, player, metrics);
      break;
    case 'skill_release':
      // T-039 (D10): nhả Q — chỉ có nghĩa với Khải bản full đang giữ Q.
      if (!state.isM1) handleM2SkillRelease(state, player, cmd.cancel === true, pushLog);
      break;
    case 'give_item':
    case 'handoff_bars':
    case 'stash_op':
    case 'kitchen_cook':
    case 'unwrap_banh_tet':
    case 'place_herb_pot':
      applyItemCommand(state, player, cmd, metrics);
      break;
    case 'knock_tap': {
      const a = player.actorId ? state.actors[player.actorId] : null;
      // T-045 #5: bản full — người trong hầm trả lời câu đố của Ông Cả bằng tiếng gõ (M1 không có câu đố hầm).
      if (a && (!a.inCellar || !state.isM1) && !a.caughtNight30 && !a.escort) {
        handleKnockTap(state, a, cmd.durationMs, cmd.quickWord, pushLog);
      }
      break;
    }
    case 'knock_press': {
      const a = player.actorId ? state.actors[player.actorId] : null;
      if (a && (!a.inCellar || !state.isM1) && !a.caughtNight30 && !a.escort) handleKnockPress(state, a);
      break;
    }
    case 'knock_cancel': {
      if (player.actorId) cancelKnockPress(state, player.actorId);
      break;
    }
    case 'knock_flush': {
      const a = player.actorId ? state.actors[player.actorId] : null;
      if (a) flushKnockWord(state, a, pushLog);
      break;
    }
    case 'w3_start': {
      const a = player.actorId ? state.actors[player.actorId] : null;
      if (a) startW3Event(state, a, pushLog);
      break;
    }
    case 'pair_talk': {
      const a = player.actorId ? state.actors[player.actorId] : null;
      if (a) executePairTalk(state, a, cmd.targetActorId, pushLog);
      break;
    }
    case 'hai_lo_choice':
      applyHaiLoChoice(state, player, cmd.choice, pushLog);
      break;
    case 'h3_swap':
      applyH3Swap(state, player, cmd.dir);
      break;
    case 'h3_vote':
      applyH3Vote(state, player, cmd.choice, cmd.suspectId);
      break;
    case 'h1_vote':
      applyH1Vote(state, player, cmd.choice, pushLog);
      break;
    case 'h5_vote':
      applyH5Vote(state, player, cmd.choice, pushLog);
      break;
    case 'khai_explain':
      applyKhaiExplain(state, player, cmd.targetActorId, pushLog);
      break;
    case 'khai_write':
      applyKhaiWrite(state, player, cmd.doc, pushLog);
      break;
    case 'plant_fake_rumor':
      applyPlantFakeRumor(state, player, cmd.suspectId, pushLog);
      break;
    case 'w1_guess_brick':
      applyW1GuessBrick(state, player, cmd.brickIndex, pushLog);
      break;
    case 'w4_guess_spot':
      applyW4GuessSpot(state, player, cmd.spotIndex, pushLog);
      break;
    case 'confront_start':
      applyConfrontStart(state, player, pushLog);
      break;
    case 'confront_choice':
      applyConfrontChoice(state, player, cmd.choice, pushLog);
      break;
    case 'bay_than_action':
      applyBayThanAction(state, player, cmd.op, pushLog);
      break;
    case 'request_clinic_visit':
      applyRequestClinicVisit(state, player, pushLog);
      break;
    case 'voice_level':
      if (player.mutedUntilPhaseEnd) {
        player.voiceLevel = 0;
      } else {
        player.voiceLevel = cmd.level;
        if (player.actorId) recordVoiceForEavesdrop(state, player.actorId, cmd.level);
      }
      break;
    case 'whisper_text': {
      if (typeof cmd.text !== 'string') break;
      const text = cmd.text.slice(0, VOICE_PARAMS.text.maxChars * 4).trim().slice(0, VOICE_PARAMS.text.maxChars);
      const a = player.actorId ? state.actors[player.actorId] : null;
      if (!a || !text || player.textWhisperCooldownMs > 0 || a.inCellar || a.caughtNight30 || a.escort) break;
      player.textWhisperCooldownMs = VOICE_PARAMS.text.cooldownMs;
      a.textWhisperMs = VOICE_PARAMS.text.baseMs + text.length * VOICE_PARAMS.text.perCharMs;
      a.bubble = { text, remainingMs: VOICE_PARAMS.text.bubbleMs };
      recordVoiceForEavesdrop(state, a.id, 1);
      pushLog(state, 'whisper', `${CHARACTERS[a.id].name} thì thầm: ${text}`);
      break;
    }
    case 'send_ping': {
      if (player.pingCooldownMs > 0) break;
      const a = player.actorId ? state.actors[player.actorId] : null;
      if (typeof cmd.x !== 'number' || typeof cmd.y !== 'number' || !Number.isFinite(cmd.x) || !Number.isFinite(cmd.y)) break;
      const pingLevel = getLevel(state.levelId);
      const levelWpx = (pingLevel.grid[0]?.length ?? 0) * TILE;
      const levelHpx = pingLevel.grid.length * TILE;
      if (cmd.x < 0 || cmd.y < 0 || cmd.x > levelWpx || cmd.y > levelHpx) break;
      const origin = a ? { x: a.x, y: a.y } : { x: cmd.x, y: cmd.y };
      const distTiles = Math.hypot(cmd.x - origin.x, cmd.y - origin.y) / TILE;
      // Tọa độ đã bị kẹp trong bản đồ ở trên (trước khi dò tia) nên countObstaclesOnRay luôn có giới hạn.
      // Giữ thứ tự thông báo cũ: tường đá ưu tiên hơn "quá xa".
      const tooFar = distTiles > VOICE_PARAMS.ping.tiles + 1e-6;
      const obs = countObstaclesOnRay(pingLevel, state, origin.x, origin.y, cmd.x, cmd.y);
      if (tooFar || obs.stone >= 1) {
        if (a) {
          a.bubble = {
            text: obs.stone >= 1 ? 'Tường đá chặn ping!' : 'Ping quá xa!',
            remainingMs: VOICE_PARAMS.react.turnMs,
          };
        }
        break;
      }
      player.pingCooldownMs = VOICE_PARAMS.ping.cooldownMs;
      state.pings.push({
        id: state.nextPingId++,
        kind: cmd.kind,
        senderActorId: player.actorId,
        senderPlayerId: player.id,
        x: cmd.x,
        y: cmd.y,
        remainingMs: VOICE_PARAMS.ping.durationMs,
      });
      break;
    }
    case 'toggle_mute':
      if (cmd.muted && !player.mutedUntilPhaseEnd) {
        player.mutedUntilPhaseEnd = true;
        if (player.voiceLevel > 0) {
          player.muteTailMs = VOICE_PARAMS.mute.tailMs;
          player.muteTailLevel = player.voiceLevel;
        }
        player.voiceLevel = 0;
        pushLog(state, 'voice', 'Đã tắt mic cho tới hết giai đoạn.');
      }
      break;
    case 'set_ears_on':
      state.earsOn = Boolean(cmd.earsOn);
      pushLog(state, 'voice', state.earsOn ? 'Chế độ: Lính nghe được.' : 'Chế độ: Thư thả.');
      break;
  }
}

function handleSkill(state: GameState, player: PlayerSlot, metrics?: MetricSink): void {
  if (!player.actorId) return;
  const actor = state.actors[player.actorId];
  if (!actor || actor.inCellar || actor.caughtNight30 || actor.escort) return;

  if (actor.id === 'ti_sao') {
    performWhistle(state, actor);
  } else if (!state.isM1 && (actor.id === 'thay_khai' || actor.id === 'hai_lo')) {
    handleM2Skill(state, player, pushLog, metrics);
  } else if (actor.id === 'hai_lo') {
    actor.bubble = { text: 'Vật ngã chỉ dùng được ở Đêm 30.', remainingMs: AI_RULES.bubbleMs };
  } else if (actor.id === 'ut_ren') {
    actor.bubble = { text: '[Giữ E] để Rèn / Mở khóa / Dũa.', remainingMs: AI_RULES.bubbleMs };
  } else {
    actor.bubble = { text: 'Chưa có trong bản thử', remainingMs: AI_RULES.bubbleMs };
  }
}

function handleSkipPhase(state: GameState, player: PlayerSlot): void {
  if (
    state.phase === 'night30_m1' ||
    state.phase === 'night30' ||
    state.phase === 'day30_montage' ||
    isClockFrozenByStory(state) ||
    state.h1State.active ||
    state.h5State.active ||
    state.confrontation.active ||
    isStoryClockPaused(state)
  ) {
    return;
  }

  const someoneCrawling = Object.values(state.actors).some((a) => a.crawl !== null);
  if (someoneCrawling) {
    if (player.actorId && state.actors[player.actorId]) {
      state.actors[player.actorId].bubble = { text: 'Đang chui, chưa đợi được.', remainingMs: 1200 };
    }
    return;
  }

  if (state.mode === 'solo') {
    skipToNextPhase(state);
    return;
  }

  player.ready = !player.ready;
  const allReady = Object.values(state.players).every((p) => p.ready);
  if (allReady) {
    for (const p of Object.values(state.players)) p.ready = false;
    skipToNextPhase(state);
  }
}

function handleSwitchActor(state: GameState, player: PlayerSlot, targetId: ActorId): void {
  const target = state.actors[targetId];
  if (!target) {
    pushLog(state, 'switch', `Mã nhân vật không hợp lệ: ${String(targetId)}.`);
    return;
  }
  if (!state.playableActors.includes(targetId)) {
    pushLog(state, 'switch', AI_RULES.bubbles.khaiLocked);
    if (player.actorId && state.actors[player.actorId]) {
      state.actors[player.actorId].bubble = { text: AI_RULES.bubbles.khaiLocked, remainingMs: AI_RULES.bubbleMs };
    }
    return;
  }
  if (target.inCellar || target.caughtNight30) {
    pushLog(state, 'switch', `${CHARACTERS[targetId].name} hiện không điều khiển được.`);
    return;
  }
  const holder = controllerOf(state, targetId);
  if (holder !== null && holder !== player.id) {
    pushLog(state, 'switch', `${CHARACTERS[targetId].name} đang có người cầm.`);
    return;
  }
  if (player.actorId === targetId) return;

  const oldId = player.actorId;
  if (oldId && state.actors[oldId]) {
    const oldActor = state.actors[oldId];
    oldActor.aiMode = 'wait';
    oldActor.followLeader = null;
    oldActor.followSeq = 0;
    oldActor.aiStuckMs = 0;
    for (const a of Object.values(state.actors)) {
      if (a.aiMode === 'follow' && a.followLeader === oldId) {
        a.aiMode = 'wait';
        a.followLeader = null;
        a.followSeq = 0;
        a.aiStuckMs = 0;
        a.bubble = { text: AI_RULES.bubbles.cutStop, remainingMs: AI_RULES.bubbleMs };
      }
    }
  }

  player.actorId = targetId;
  player.input = { ...player.input, interact: false };
  player.prevInteract = false;

  target.aiMode = 'schedule';
  target.followLeader = null;
  target.followSeq = 0;
  target.aiStuckMs = 0;
}

function handleAiOrder(state: GameState, player: PlayerSlot): void {
  if (!player.actorId) return;
  const commander = state.actors[player.actorId];
  if (!commander || commander.inCellar || commander.caughtNight30) return;

  const maxDistPx = AI_RULES.orderRangeTiles * TILE;
  let best: ActorState | null = null;
  let bestDist = Infinity;

  for (const id of state.playableActors) {
    if (id === commander.id) continue;
    if (controllerOf(state, id) !== null) continue;
    const cand = state.actors[id];
    if (!cand || cand.inCellar || cand.caughtNight30) continue;
    const d = Math.hypot(cand.x - commander.x, cand.y - commander.y);
    if (d <= maxDistPx + 1e-6 && d < bestDist - 1e-6) {
      bestDist = d;
      best = cand;
    }
  }

  if (!best) {
    commander.bubble = { text: AI_RULES.bubbles.noTarget, remainingMs: AI_RULES.bubbleMs };
    pushLog(state, 'ai', AI_RULES.bubbles.noTarget);
    return;
  }

  if (best.aiMode === 'follow') {
    best.aiMode = 'wait';
    best.followLeader = null;
    best.followSeq = 0;
    best.aiStuckMs = 0;
    best.bubble = { text: AI_RULES.bubbles.wait, remainingMs: AI_RULES.bubbleMs };
  } else {
    best.aiMode = 'follow';
    best.followLeader = commander.id;
    best.followSeq = ++state.nextFollowSeq;
    best.aiStuckMs = 0;
    best.bubble = { text: AI_RULES.bubbles.follow, remainingMs: AI_RULES.bubbleMs };
  }
}

function applyDebug(state: GameState, op: DebugOp): void {
  switch (op.kind) {
    case 'teleport': {
      const a = state.actors[op.actorId];
      if (!a) {
        pushLog(state, 'debug', `teleport: không có nhân vật ${String(op.actorId)}.`);
        return;
      }
      const p = tileCenterPx({ x: op.tx, y: op.ty });
      a.x = p.x;
      a.y = p.y;
      a.crawl = null;
      a.trail = [];
      break;
    }
    case 'teleport_px': {
      const a = state.actors[op.actorId];
      if (!a) {
        pushLog(state, 'debug', `teleport_px: không có nhân vật ${String(op.actorId)}.`);
        return;
      }
      a.x = op.x;
      a.y = op.y;
      a.crawl = null;
      a.trail = [];
      break;
    }
    case 'skip_phase':
      skipToNextPhase(state);
      break;
    case 'jump_phase':
      jumpToPhase(state, op.phase);
      break;
    case 'set_clock': {
      const def = DAY_SCHEDULE.find((p) => op.minutes >= p.startMinutes && op.minutes < p.endMinutes);
      if (!def) break;
      const changedPhase = state.phase !== def.id;
      jumpToPhase(state, def.id, changedPhase);
      const frac = (op.minutes - def.startMinutes) / (def.endMinutes - def.startMinutes);
      state.phaseElapsedMs = Math.floor((frac * def.durationRealSec * 1000) / TICK_MS) * TICK_MS;
      state.clockMinutes = op.minutes;
      syncScheduledWorld(state, 0, pushLog);
      break;
    }
    case 'set': {
      const keys = op.path.split('.');
      let obj = state as unknown as Record<string, unknown>;
      for (let i = 0; i < keys.length - 1; i++) {
        const next = obj[keys[i]];
        if (typeof next !== 'object' || next === null) return;
        obj = next as Record<string, unknown>;
      }
      obj[keys[keys.length - 1]] = JSON.parse(JSON.stringify(op.value ?? null));
      break;
    }
  }
  pushLog(state, 'debug', `${op.kind}`);
}

function jumpToPhase(state: GameState, phase: PhaseId, triggerEnter = true): void {
  state.phaseElapsedMs = 0;
  if (phase === 'night30_m1') {
    state.day = 30;
    state.phase = phase;
    state.clockMinutes = NIGHT30_M1.startMinutes;
    if (triggerEnter) onEnterPhase(state, phase, pushLog);
    return;
  }
  if (phase === 'night30') {
    if (triggerEnter) enterNight30Full(state, pushLog);
    else {
      state.day = 30;
      state.phase = 'night30';
      state.clockMinutes = NIGHT30_FULL.startMinutes;
    }
    return;
  }
  if (phase === 'day30_montage') {
    enterDay30Montage(state, pushLog);
    return;
  }
  if (phase === 'night') {
    state.phase = 'night';
    state.clockMinutes = NIGHT_PHASE_RULES.startMinutes;
    if (triggerEnter) onEnterPhase(state, 'night', pushLog);
    return;
  }
  const def = DAY_SCHEDULE.find((p) => p.id === phase);
  if (!def) return;
  state.phase = phase;
  state.clockMinutes = def.startMinutes;
  if (triggerEnter) onEnterPhase(state, phase, pushLog);
}

function tryStartCrawl(state: GameState, actor: ActorState, holder: PlayerSlot, metrics?: MetricSink): boolean {
  const cfg = CHARACTERS[actor.id];
  if (!cfg.canCrawl || actor.crawl || actor.busyActionId) return false;

  const level = getLevel(state.levelId);
  const t = pxToTile(actor.x, actor.y);
  const { vx, vy } = dirVec(actor.dir);
  const n1 = { x: t.x + vx, y: t.y + vy };
  if (!tileDefAt(level, state, n1.x, n1.y).crawl) return false;

  let edgeDist = Infinity;
  if (vx === 1) edgeDist = n1.x * TILE - actor.x;
  else if (vx === -1) edgeDist = actor.x - (n1.x + 1) * TILE;
  else if (vy === 1) edgeDist = n1.y * TILE - actor.y;
  else edgeDist = actor.y - (n1.y + 1) * TILE;
  if (edgeDist > CRAWL_RULES.entryReachPx + 1e-6) return false;

  let k = 0;
  while (k <= CRAWL_RULES.maxTiles && tileDefAt(level, state, t.x + (k + 1) * vx, t.y + (k + 1) * vy).crawl) {
    k++;
  }
  if (k < 1 || k > CRAWL_RULES.maxTiles) return false;

  const exitTile = { x: t.x + (k + 1) * vx, y: t.y + (k + 1) * vy };
  const exitCenter = tileCenterPx(exitTile);
  if (
    isSolidTile(level, state, exitTile.x, exitTile.y) ||
    rectHitsSolid(
      level,
      state,
      exitCenter.x - FOOT_HITBOX.w / 2,
      exitCenter.y - FOOT_HITBOX.h / 2,
      FOOT_HITBOX.w,
      FOOT_HITBOX.h,
      false
    )
  ) {
    actor.bubble = { text: CRAWL_RULES.blockedBubble, remainingMs: CRAWL_RULES.blockedBubbleMs };
    pushLog(state, 'crawl', CRAWL_RULES.blockedBubble);
    return false;
  }

  const origX = actor.x;
  const origY = actor.y;
  const fromX = vx !== 0 ? origX : t.x * TILE + TILE / 2;
  const fromY = vy !== 0 ? origY : t.y * TILE + TILE / 2;
  actor.crawl = {
    fromX,
    fromY,
    origX,
    origY,
    toX: exitCenter.x,
    toY: exitCenter.y,
    elapsedMs: 0,
  };
  appendTrailPoint(actor, origX, origY, true);
  metrics?.(state, {
    kind: 'forbidden_action_start',
    guardId: null,
    speakerPlayerId: holder.id,
    speakerActorId: actor.id,
    voiceLevel: null,
    distTiles: null,
    inMask: actor.maskReduction > 0,
  });
  return true;
}

function updateCrawl(state: GameState, actor: ActorState, holder: PlayerSlot | null, dtMs: number): void {
  const c = actor.crawl;
  if (!c) return;
  if (holder && !holder.input.interact) {
    actor.x = c.origX;
    actor.y = c.origY;
    actor.crawl = null;
    actor.noiseLevel = MOVE_NOISE.idle;
    void state;
    return;
  }

  c.elapsedMs = Math.min(CRAWL_RULES.durationMs, c.elapsedMs + dtMs);
  const frac = c.elapsedMs / CRAWL_RULES.durationMs;
  actor.x = c.fromX + (c.toX - c.fromX) * frac;
  actor.y = c.fromY + (c.toY - c.fromY) * frac;
  actor.noiseLevel = MOVE_NOISE.crawl;
  if (c.elapsedMs >= CRAWL_RULES.durationMs) {
    actor.x = c.toX;
    actor.y = c.toY;
    actor.crawl = null;
  }
}

function decayStaminaWhileBusy(actor: ActorState, dtMs: number): void {
  actor.running = false;
  actor.sneaking = false;
  if (actor.runCooldownMs > 0) {
    actor.runCooldownMs = Math.max(0, actor.runCooldownMs - dtMs);
    if (actor.runCooldownMs === 0) actor.runStaminaMs = RUN_RULES.maxStaminaMs;
  } else if (actor.runStaminaMs < RUN_RULES.maxStaminaMs) {
    actor.runStaminaMs = Math.min(RUN_RULES.maxStaminaMs, actor.runStaminaMs + dtMs * RUN_RULES.regenPerMs);
    if (RUN_RULES.maxStaminaMs - actor.runStaminaMs < 1e-6) actor.runStaminaMs = RUN_RULES.maxStaminaMs;
  }
}

function movePlayerActor(state: GameState, actor: ActorState, input: HeldInput, dtMs: number): void {
  const level = getLevel(state.levelId);
  if (!ensureUnstuck(level, state, actor)) {
    pushLog(state, 'stuck', `Nhân vật ${actor.id} bị kẹt không thoát được trong bán kính ${COLLISION.stuckSearchPx} px.`);
  }

  const dtSec = dtMs / 1000;
  const moving = input.moveX !== 0 || input.moveY !== 0;
  actor.sneaking = input.sneak;

  if (input.run && !input.sneak && moving && actor.runCooldownMs <= 0) {
    actor.running = true;
    actor.runStaminaMs = Math.max(0, actor.runStaminaMs - dtMs);
    if (actor.runStaminaMs === 0) {
      actor.runCooldownMs = RUN_RULES.cooldownMs;
    }
  } else {
    actor.running = false;
    if (actor.runCooldownMs > 0) {
      actor.runCooldownMs = Math.max(0, actor.runCooldownMs - dtMs);
      if (actor.runCooldownMs === 0) actor.runStaminaMs = RUN_RULES.maxStaminaMs;
    } else if (actor.runStaminaMs < RUN_RULES.maxStaminaMs) {
      actor.runStaminaMs = Math.min(RUN_RULES.maxStaminaMs, actor.runStaminaMs + dtMs * RUN_RULES.regenPerMs);
      if (RUN_RULES.maxStaminaMs - actor.runStaminaMs < 1e-6) actor.runStaminaMs = RUN_RULES.maxStaminaMs;
    }
  }

  if (!moving) {
    actor.noiseLevel = MOVE_NOISE.idle;
    return;
  }

  const cfg = CHARACTERS[actor.id];
  const speed = actor.sneaking ? cfg.sneakSpeed : actor.running ? cfg.runSpeed : cfg.walkSpeed;
  let dx = input.moveX * speed * dtSec;
  let dy = input.moveY * speed * dtSec;
  if (input.moveX !== 0 && input.moveY !== 0) {
    dx *= Math.SQRT1_2;
    dy *= Math.SQRT1_2;
  }

  if (Math.abs(input.moveX) >= Math.abs(input.moveY)) {
    actor.dir = input.moveX < 0 ? 'left' : 'right';
  } else {
    actor.dir = input.moveY < 0 ? 'up' : 'down';
  }

  const singleAxis = input.moveX === 0 || input.moveY === 0;
  const res = moveWithCollision(state, actor, dx, dy, singleAxis);
  if (res.movedDist <= 1e-4) actor.noiseLevel = MOVE_NOISE.idle;
  else if (actor.sneaking) actor.noiseLevel = MOVE_NOISE.sneak;
  else if (actor.running) actor.noiseLevel = MOVE_NOISE.run;
  else actor.noiseLevel = MOVE_NOISE.walk;
}

function recordLeaderTrail(actor: ActorState): void {
  const last = actor.trail[actor.trail.length - 1];
  if (!last || last.cut || Math.hypot(actor.x - last.x, actor.y - last.y) >= AI_RULES.trailStepPx) {
    appendTrailPoint(actor, actor.x, actor.y, false);
  }
}

function stepAiActors(state: GameState, dtMs: number): void {
  const level = getLevel(state.levelId);
  const followersByLeader = new Map<ActorId, ActorState[]>();
  for (const actor of Object.values(state.actors)) {
    if (controllerOf(state, actor.id) !== null || actor.inCellar || actor.caughtNight30 || actor.crawl || actor.escort) {
      continue;
    }
    if (actor.aiMode === 'follow' && actor.followLeader) {
      const list = followersByLeader.get(actor.followLeader) ?? [];
      list.push(actor);
      followersByLeader.set(actor.followLeader, list);
    } else if (actor.aiMode === 'wait') {
      stepAiWait(state, level, actor, dtMs);
    }
  }

  for (const [leaderId, followers] of followersByLeader) {
    followers.sort((a, b) => a.followSeq - b.followSeq);
    const leader = state.actors[leaderId];
    const leaderHeld = controllerOf(state, leaderId) !== null;
    if (!leader || !leaderHeld || leader.inCellar || leader.caughtNight30) {
      for (const f of followers) stopFollowToWait(f);
      continue;
    }
    followers.forEach((f, idx) => stepAiFollow(state, f, leader, idx + 1, dtMs));
  }
}

function stopFollowToWait(actor: ActorState): void {
  actor.aiMode = 'wait';
  actor.followLeader = null;
  actor.followSeq = 0;
  actor.aiStuckMs = 0;
  actor.running = false;
  actor.sneaking = false;
  actor.noiseLevel = MOVE_NOISE.idle;
  actor.bubble = { text: AI_RULES.bubbles.cutStop, remainingMs: AI_RULES.bubbleMs };
}

function stepAiFollow(
  state: GameState,
  follower: ActorState,
  leader: ActorState,
  orderIndex: number,
  dtMs: number
): void {
  const desiredGap = AI_RULES.followGapPx * orderIndex;
  const poly: Array<{ x: number; y: number; cut?: boolean }> = [
    ...leader.trail,
    { x: leader.x, y: leader.y },
  ];

  let firstCutAfterFollower = -1;
  let closestIdx = 0;
  let closestDist = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const d = Math.hypot(poly[i].x - follower.x, poly[i].y - follower.y);
    if (d < closestDist) {
      closestDist = d;
      closestIdx = i;
    }
  }
  for (let i = closestIdx; i < poly.length; i++) {
    if (poly[i].cut) {
      firstCutAfterFollower = i;
      break;
    }
  }

  let targetIdx = poly.length - 1;
  let targetPos = { x: poly[targetIdx].x, y: poly[targetIdx].y };
  let isCutTarget = false;

  if (firstCutAfterFollower !== -1) {
    targetIdx = firstCutAfterFollower;
    targetPos = { x: poly[targetIdx].x, y: poly[targetIdx].y };
    isCutTarget = true;
  } else {
    let acc = 0;
    targetIdx = 0;
    targetPos = { x: poly[0].x, y: poly[0].y };
    for (let i = poly.length - 1; i > 0; i--) {
      const seg = Math.hypot(poly[i].x - poly[i - 1].x, poly[i].y - poly[i - 1].y);
      if (acc + seg >= desiredGap) {
        const rem = desiredGap - acc;
        const t = seg > 1e-6 ? rem / seg : 0;
        targetIdx = i - 1;
        targetPos = {
          x: poly[i].x + (poly[i - 1].x - poly[i].x) * t,
          y: poly[i].y + (poly[i - 1].y - poly[i].y) * t,
        };
        break;
      }
      acc += seg;
    }
  }

  if (isCutTarget && Math.hypot(targetPos.x - follower.x, targetPos.y - follower.y) <= 8) {
    stopFollowToWait(follower);
    return;
  }

  const distToTarget = Math.hypot(targetPos.x - follower.x, targetPos.y - follower.y);
  if (!isCutTarget && closestIdx >= targetIdx && distToTarget <= 1.5) {
    decayStaminaWhileBusy(follower, dtMs);
    follower.sneaking = leader.sneaking;
    follower.noiseLevel = MOVE_NOISE.idle;
    follower.aiStuckMs = 0;
    return;
  }

  const nextVertexIdx = Math.min(targetIdx, closestIdx + 1);
  const steer = closestIdx < targetIdx ? poly[nextVertexIdx] : targetPos;
  const sdx = steer.x - follower.x;
  const sdy = steer.y - follower.y;
  const sDist = Math.hypot(sdx, sdy);
  if (sDist <= 1e-4) {
    if (isCutTarget) stopFollowToWait(follower);
    return;
  }

  const dirX = sdx / sDist;
  const dirY = sdy / sDist;
  const input: HeldInput = {
    moveX: (Math.abs(dirX) < 0.05 ? 0 : Math.sign(dirX)) as -1 | 0 | 1,
    moveY: (Math.abs(dirY) < 0.05 ? 0 : Math.sign(dirY)) as -1 | 0 | 1,
    sneak: leader.sneaking,
    run: leader.running,
    interact: false,
  };

  const dtSec = dtMs / 1000;
  follower.sneaking = input.sneak;
  if (input.run && !input.sneak && follower.runCooldownMs <= 0) {
    follower.running = true;
    follower.runStaminaMs = Math.max(0, follower.runStaminaMs - dtMs);
    if (follower.runStaminaMs === 0) follower.runCooldownMs = RUN_RULES.cooldownMs;
  } else {
    follower.running = false;
    if (follower.runCooldownMs > 0) {
      follower.runCooldownMs = Math.max(0, follower.runCooldownMs - dtMs);
      if (follower.runCooldownMs === 0) follower.runStaminaMs = RUN_RULES.maxStaminaMs;
    } else if (follower.runStaminaMs < RUN_RULES.maxStaminaMs) {
      follower.runStaminaMs = Math.min(RUN_RULES.maxStaminaMs, follower.runStaminaMs + dtMs * RUN_RULES.regenPerMs);
    }
  }

  const cfg = CHARACTERS[follower.id];
  const speed = follower.sneaking ? cfg.sneakSpeed : follower.running ? cfg.runSpeed : cfg.walkSpeed;
  const step = Math.min(sDist, speed * dtSec);
  const mx = dirX * step;
  const my = dirY * step;

  if (Math.abs(mx) >= Math.abs(my)) follower.dir = mx < 0 ? 'left' : 'right';
  else follower.dir = my < 0 ? 'up' : 'down';

  const singleAxis = Math.abs(dirX) < 0.05 || Math.abs(dirY) < 0.05;
  const res = moveWithCollision(state, follower, mx, my, singleAxis);
  if (res.movedDist <= 1e-4) follower.noiseLevel = MOVE_NOISE.idle;
  else if (follower.sneaking) follower.noiseLevel = MOVE_NOISE.sneak;
  else if (follower.running) follower.noiseLevel = MOVE_NOISE.run;
  else follower.noiseLevel = MOVE_NOISE.walk;

  if (res.movedDist < 0.25) {
    follower.aiStuckMs += dtMs;
    if (follower.aiStuckMs >= AI_RULES.stuckMs) {
      stopFollowToWait(follower);
    }
  } else {
    follower.aiStuckMs = 0;
  }
}

function stepAiWait(state: GameState, level: LevelDef, actor: ActorState, dtMs: number): void {
  decayStaminaWhileBusy(actor, dtMs);
  const spots = level.shadowSpots;
  if (!spots || spots.length === 0 || actor.aiStuckMs >= AI_RULES.stuckMs) {
    actor.noiseLevel = MOVE_NOISE.idle;
    return;
  }

  const maxPx = AI_RULES.waitShadowRangeTiles * TILE;
  let bestSpot: { x: number; y: number } | null = null;
  let bestDist = Infinity;

  for (const s of spots) {
    const c = tileCenterPx(s);
    const d = Math.hypot(c.x - actor.x, c.y - actor.y);
    if (d > maxPx + 1e-6) continue;
    if (
      d < bestDist - 1e-6 ||
      (Math.abs(d - bestDist) <= 1e-6 &&
        bestSpot !== null &&
        (c.y < bestSpot.y || (c.y === bestSpot.y && c.x < bestSpot.x)))
    ) {
      bestDist = d;
      bestSpot = c;
    }
  }

  if (!bestSpot || bestDist <= 1) {
    if (
      bestSpot &&
      bestDist <= 1 &&
      !rectHitsSolid(
        level,
        state,
        bestSpot.x - FOOT_HITBOX.w / 2,
        bestSpot.y - FOOT_HITBOX.h / 2,
        FOOT_HITBOX.w,
        FOOT_HITBOX.h,
        false
      )
    ) {
      actor.x = bestSpot.x;
      actor.y = bestSpot.y;
    }
    actor.noiseLevel = MOVE_NOISE.idle;
    actor.aiStuckMs = 0;
    return;
  }

  const speed = CHARACTERS[actor.id].walkSpeed;
  const step = Math.min(bestDist, speed * (dtMs / 1000));
  const dx = ((bestSpot.x - actor.x) / bestDist) * step;
  const dy = ((bestSpot.y - actor.y) / bestDist) * step;
  if (Math.abs(dx) >= Math.abs(dy)) actor.dir = dx < 0 ? 'left' : 'right';
  else actor.dir = dy < 0 ? 'up' : 'down';

  const res = moveWithCollision(state, actor, dx, dy, Math.abs(dx) < 0.05 || Math.abs(dy) < 0.05);
  actor.noiseLevel = res.movedDist > 1e-4 ? MOVE_NOISE.walk : MOVE_NOISE.idle;
  if (res.movedDist < 0.25) actor.aiStuckMs += dtMs;
  else actor.aiStuckMs = 0;
}

function finishNightPhaseFull(state: GameState): void {
  const level = getLevel(state.levelId);
  for (const a of Object.values(state.actors)) {
    if (a.inCellar) continue;
    const z = findZoneAtPx(level, a.x, a.y)?.id;
    const ownDorm = a.id === 'ut_ren' ? 'buong_nu' : 'buong_nam';
    if (z !== ownDorm) {
      a.suspicion = clampSuspicion(a.suspicion + 50);
      increaseCanhGiac(state, 1, a.id, `${CHARACTERS[a.id].name} chưa về buồng lúc hết đêm`, pushLog);
      if (a.suspicion >= 100) sendToCellar(state, a, pushLog);
    }
  }
  state.phaseElapsedMs = 0;
  for (const p of Object.values(state.players)) p.ready = false;
  if (state.day === 28) {
    onNewDayStartFull(state, 29, pushLog);
    state.phase = 'rollcall_morning';
    state.clockMinutes = 5 * 60 + 30;
    onEnterPhase(state, 'rollcall_morning', pushLog);
  } else {
    enterDay30Montage(state, pushLog);
  }
}

function advanceClock(state: GameState, dtMs: number): void {
  if (state.phase === 'night30_m1') {
    state.phaseElapsedMs += dtMs;
    stepNight30(state, dtMs, pushLog);
    return;
  }
  if (state.phase === 'night30') {
    stepNight30Full(state, dtMs, pushLog);
    return;
  }

  state.phaseElapsedMs += dtMs;
  if (state.phase === 'day30_montage') {
    const durMs = DAY30_MONTAGE_SEC * 1000;
    if (state.phaseElapsedMs >= durMs) {
      enterNight30Full(state, pushLog);
    }
    return;
  }
  if (state.phase === 'night') {
    const durMs = NIGHT_PHASE_RULES.maxDurationSec * 1000;
    const prog = Math.min(1, state.phaseElapsedMs / durMs);
    state.clockMinutes = NIGHT_PHASE_RULES.startMinutes + NIGHT_PHASE_RULES.storyMinutes * prog;
    if (state.phaseElapsedMs >= durMs) {
      finishNightPhaseFull(state);
    }
    return;
  }

  const idx = DAY_SCHEDULE.findIndex((p) => p.id === state.phase);
  if (idx === -1) return;
  const phaseDef = DAY_SCHEDULE[idx];
  const durationRealSec =
    !state.isM1 && state.day === 27 && state.phase === 'rollcall_morning'
      ? DAY27_ROLLCALL_MORNING_SEC
      : phaseDef.durationRealSec;
  const durationMs = durationRealSec * 1000;

  const progress = Math.min(1, state.phaseElapsedMs / durationMs);
  state.clockMinutes = phaseDef.startMinutes + (phaseDef.endMinutes - phaseDef.startMinutes) * progress;

  if (state.phaseElapsedMs >= durationMs) {
    state.phaseElapsedMs = 0;
    for (const p of Object.values(state.players)) p.ready = false;
    if (idx + 1 < DAY_SCHEDULE.length) {
      const next = DAY_SCHEDULE[idx + 1];
      state.phase = next.id;
      state.clockMinutes = next.startMinutes;
      pushLog(state, 'phase', `Chuyển sang ${next.label} (${formatClock(state.clockMinutes)}).`);
      onEnterPhase(state, next.id, pushLog);
    } else if (state.isM1) {
      state.day = 30;
      state.phase = 'night30_m1';
      state.clockMinutes = NIGHT30_M1.startMinutes;
      pushLog(state, 'phase', 'Bước vào Đêm 30 rút gọn (90 s).');
      onEnterPhase(state, 'night30_m1', pushLog);
    } else if (state.day === 27) {
    // Ngày 27 khóa ban đêm → qua sáng 28
      onNewDayStartFull(state, 28, pushLog);
      state.phase = 'rollcall_morning';
      state.clockMinutes = 5 * 60 + 30;
      onEnterPhase(state, 'rollcall_morning', pushLog);
    } else {
      state.phase = 'night';
      state.clockMinutes = NIGHT_PHASE_RULES.startMinutes;
      pushLog(state, 'phase', `Vào ban đêm Ngày ${state.day} (21:00–4:30, tối đa 60 s).`);
      onEnterPhase(state, 'night', pushLog);
    }
  }
}

/** Tua tới sự kiện kế tiếp theo bảng mốc `WAIT_STOPS` (M1 & M2). */
export function skipToNextPhase(state: GameState): void {
  if (state.phase === 'night30_m1' || state.phase === 'night30' || state.phase === 'day30_montage') return;
  if (state.phase === 'night') {
    const level = getLevel(state.levelId);
    const allInDorm = Object.values(state.actors).every((a) => {
      if (a.inCellar) return true;
      const z = findZoneAtPx(level, a.x, a.y)?.id;
      return z === (a.id === 'ut_ren' ? 'buong_nu' : 'buong_nam');
    });
    if (!allInDorm) {
      pushLog(state, 'wait', 'Chưa đủ người về buồng để kết thúc đêm.');
      return;
    }
    finishNightPhaseFull(state);
    return;
  }

  const idx = DAY_SCHEDULE.findIndex((p) => p.id === state.phase);
  if (idx === -1) return;
  const phaseDef = DAY_SCHEDULE[idx];
  const durationRealSec =
    !state.isM1 && state.day === 27 && state.phase === 'rollcall_morning'
      ? DAY27_ROLLCALL_MORNING_SEC
      : phaseDef.durationRealSec;

  const stops = getWaitStopsForState(state);
  const curFloored = Math.floor(state.clockMinutes + 1e-4);
  const nextStop = stops.find((m) => m > curFloored);

  if (nextStop !== undefined && nextStop < phaseDef.endMinutes) {
    const frac = (nextStop - phaseDef.startMinutes) / (phaseDef.endMinutes - phaseDef.startMinutes);
    state.phaseElapsedMs = Math.round((frac * durationRealSec * 1000) / TICK_MS) * TICK_MS;
    state.clockMinutes = nextStop;
    syncScheduledWorld(state, 0, pushLog);
    pushLog(state, 'wait', `Đợi tới ${formatClock(nextStop)}.`);
    return;
  }

  state.phaseElapsedMs = durationRealSec * 1000;
  advanceClock(state, 0);
}

export function pushLog(state: GameState, tag: string, message: string): void {
  state.logs.push({
    tick: state.tick,
    clockText: formatClock(state.clockMinutes),
    tag,
    message,
  });
  if (state.logs.length > 120) state.logs.shift();
}

/** Phòng thủ nhiều lớp: ép input về đúng miền (moveX/Y ∈ {-1,0,1}, cờ là boolean). */
export function sanitizeHeldInput(raw: unknown): HeldInput {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const axis = (v: unknown): -1 | 0 | 1 => {
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.sign(v) : 0;
    return (n === 0 ? 0 : n) as -1 | 0 | 1;
  };
  return {
    moveX: axis(r.moveX),
    moveY: axis(r.moveY),
    sneak: r.sneak === true,
    run: r.run === true,
    interact: r.interact === true,
  };
}
