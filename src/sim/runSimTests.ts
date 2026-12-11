import { FOOT_HITBOX } from '../data/characters';
import { HISTORY_DRAFT_NOTE, HISTORY_NOTES_BLOCKS } from '../data/historyNotes';
import {
  applyMicGainDeltaToStorage,
  defaultSettings,
  PRIVACY_CONSENT_VERBATIM,
  rebindSettingKey,
  resetSettingsTab,
} from '../data/settings';
import { SUSPECT_INFO } from '../data/storyFull';
import { VOICE_PARAMS } from '../data/voice';
import { copySaveSlot, inspectSaveSlot, loadNotebookProfile, recordNotebookProgress, writeSaveSlot } from '../systems/storage';
import { finalizeThreeStepCalibration, MicLevelProcessor, defaultVoicePrefs } from '../voice/micMeter';
import { prepareNight30File } from './interact';
import { buildKnockPlayback, w3SubtitleIndex } from './knockSchedule';
import { summarizeH3Decisions } from './metrics';
import { PATROL } from '../data/enemies';
import { KNOCK_PLAYBACK, KNOCK_TIMING, W3_STORY } from '../data/puzzles';
import { describeMicError, shouldShowSoloMicPrompt } from '../voice/micConsent';
import { onNewDayStartFull, solveNextCellarRiddle } from './m2Features';
import { getNight30MaskLevel, isNight30Quiet } from './night30';
import { evaluateFullEnding, getFullNight30MaskLevel, getFullNight30MatchWarning } from './night30Full';
import { countObstaclesOnRay, getLevel, isSolidTile, rectHitsSolid, TILE, tileCenterPx, tileCharAt, tileDefAt } from './level';
import { KNOCK_INPUT } from '../data/knockInput';
import { Recording, replayRecording, SimSession } from './session';
import { fullParams, LOCAL_PLAYER, NewGameParams, SCHEMA_VERSION, soloParams, stateHash } from './state';
import { computeSafeCeilingState, getActorZone, getMaskReductionAt } from './stealth';
import { ActorId, HeldInput, PhaseId, SuspectId } from './types';
import { canSee } from './vision';

let passed = 0;
let failed = 0;

function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.error(`FAIL [${name}]: ${detail}`);
  }
}

function approx(a: number, b: number, tol = 0.015): boolean {
  return Math.abs(a - b) <= tol;
}

function makeFixture(actor: ActorId = 'ut_ren', seed = 101): SimSession {
  const s = new SimSession(soloParams(actor, seed, 't004_fixture'));
  return s;
}

function sendInput(s: SimSession, input: Partial<HeldInput>): void {
  s.enqueue({
    type: 'input',
    playerId: LOCAL_PLAYER,
    input: { moveX: 0, moveY: 0, sneak: false, run: false, interact: false, ...input },
  });
}

function teleport(s: SimSession, actorId: ActorId, tx: number, ty: number): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'teleport', actorId, tx, ty } });
}

function teleportPx(s: SimSession, actorId: ActorId, x: number, y: number): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'teleport_px', actorId, x, y } });
}

function jumpPhase(s: SimSession, phase: PhaseId): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase } });
}

function setClock(s: SimSession, h: number, m: number): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'set_clock', minutes: h * 60 + m } });
}

function setPath(s: SimSession, path: string, value: unknown): void {
  s.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'set', path, value } });
}

function switchActor(s: SimSession, actorId: ActorId): void {
  s.enqueue({ type: 'switch_actor', playerId: LOCAL_PLAYER, actorId });
}

function aiOrder(s: SimSession): void {
  s.enqueue({ type: 'ai_order', playerId: LOCAL_PLAYER });
}

function step(s: SimSession, n: number): void {
  for (let i = 0; i < n; i++) s.stepOnce();
}

function assertNoOverlap(s: SimSession): string | null {
  const level = getLevel(s.state.levelId);
  for (const a of Object.values(s.state.actors)) {
    if (a.crawl) continue;
    if (rectHitsSolid(level, s.state, a.x - FOOT_HITBOX.w / 2, a.y - FOOT_HITBOX.h / 2, FOOT_HITBOX.w, FOOT_HITBOX.h, false)) {
      return `actor ${a.id} chồng vật chặn tại (${a.x.toFixed(2)}, ${a.y.toFixed(2)})`;
    }
  }
  for (const e of s.state.enemies) {
    if (rectHitsSolid(level, s.state, e.x - FOOT_HITBOX.w / 2, e.y - FOOT_HITBOX.h / 2, FOOT_HITBOX.w, FOOT_HITBOX.h, false)) {
      return `enemy ${e.uid} chồng vật chặn tại (${e.x.toFixed(2)}, ${e.y.toFixed(2)})`;
    }
  }
  return null;
}

// ============================================================================
// 1. T-002: Bản đồ M1 (67×31, ô '_' rào thấp, gác đứng postAngles, 37.6s g_m1_san)
// ============================================================================
{
  const m1 = new SimSession(soloParams('ut_ren', 2026, 'm1'));
  const lv = getLevel('m1');
  check('T002-size', lv.grid.length === 31 && lv.grid[0].length === 67);

  let lowFenceOk = true;
  for (let y = 6; y <= 12; y++) {
    for (let x = 17; x <= 19; x++) {
      const def = tileDefAt(lv, m1.state, x, y);
      if (!def.solid || def.blocksSight || def.sound !== null) lowFenceOk = false;
    }
  }
  check('T002-low-fence-tiles', lowFenceOk && isSolidTile(lv, m1.state, 18, 9));

  // Tia từ mái thấp (16,9) sang sân (21,9) đi qua 3 ô '_' không gặp tường đá nào
  const obs = countObstaclesOnRay(lv, m1.state, 16 * 16 + 8, 9 * 16 + 8, 21 * 16 + 8, 9 * 16 + 8);
  check('T002-low-fence-ray', obs.stone === 0 && obs.bars === 0 && obs.wood === 0, JSON.stringify(obs));

  // Gác đứng g_k3_vp xoay đúng 2 hướng [180, 270]
  const vp0 = m1.state.enemies.find((e) => e.uid === 'g_k3_vp')!.angleDeg;
  step(m1, 80);
  const vp1 = m1.state.enemies.find((e) => e.uid === 'g_k3_vp')!.angleDeg;
  step(m1, 80);
  const vp2 = m1.state.enemies.find((e) => e.uid === 'g_k3_vp')!.angleDeg;
  check('T002-vp-postAngles', vp0 === 180 && vp1 === 270 && vp2 === 180, `${vp0}->${vp1}->${vp2}`);
}

// ============================================================================
// 2. T-004 [TĐ]: A1–A4, B1–B8, C1–C6, D1–D5, D7–D10, E1–E6, F1–F2, G1–G9, H1–H2
// ============================================================================
{
  // A1
  const s = makeFixture('ut_ren');
  teleportPx(s, 'ut_ren', 104, 24); step(s, 1);
  sendInput(s, { moveX: 1 }); step(s, 10);
  const a1W = s.state.actors.ut_ren.x - 104;
  sendInput(s, {}); teleportPx(s, 'ut_ren', 104, 24); step(s, 1);
  sendInput(s, { moveX: 1, moveY: 1 }); step(s, 10);
  const a1Dx = s.state.actors.ut_ren.x - 104;
  const a1Dy = s.state.actors.ut_ren.y - 24;
  sendInput(s, {}); teleportPx(s, 'ut_ren', 104, 24); step(s, 1);
  sendInput(s, { moveX: 1, sneak: true }); step(s, 10);
  const a1S = s.state.actors.ut_ren.x - 104;
  sendInput(s, {}); switchActor(s, 'ti_sao'); teleportPx(s, 'ti_sao', 24, 24); step(s, 1);
  sendInput(s, { moveX: 1 }); step(s, 10);
  const a1Ti = s.state.actors.ti_sao.x - 24;
  check('T004-A1', approx(a1W, 32) && approx(a1Dx, 22.63, 0.02) && approx(a1Dy, 22.63, 0.02) && approx(a1S, 16) && approx(a1Ti, 36));
}

{
  // A2, A3, A4
  const s = makeFixture('ut_ren');
  teleportPx(s, 'ut_ren', 216, 152); step(s, 1);
  sendInput(s, { moveX: 1, run: true });
  step(s, 20);
  const x20 = s.state.actors.ut_ren.x;
  step(s, 20);
  const running40 = s.state.actors.ut_ren.running;
  const cd40 = s.state.actors.ut_ren.runCooldownMs;
  step(s, 1);
  const running41 = s.state.actors.ut_ren.running;
  step(s, 59);
  const stam100 = s.state.actors.ut_ren.runStaminaMs;
  step(s, 1);
  check('T004-A2', approx(x20, 316) && running40 && cd40 === 3000 && !running41 && stam100 === 2000 && s.state.actors.ut_ren.running);

  const s3 = makeFixture('ut_ren');
  teleportPx(s3, 'ut_ren', 24, 24); step(s3, 1);
  sendInput(s3, { moveX: 1, run: true }); step(s3, 20);
  sendInput(s3, {}); step(s3, 30);
  check('T004-A3', s3.state.actors.ut_ren.runStaminaMs === 2000);

  const s4 = makeFixture('ut_ren');
  teleportPx(s4, 'ut_ren', 24, 24); step(s4, 1);
  sendInput(s4, { moveX: 1, sneak: true, run: true }); step(s4, 10);
  check('T004-A4', approx(s4.state.actors.ut_ren.x, 40) && s4.state.actors.ut_ren.runStaminaMs === 2000);
}

{
  // B1..B8 & H1
  const s = makeFixture('ut_ren');
  teleportPx(s, 'ut_ren', 152, 40); step(s, 1);
  sendInput(s, { moveX: 1 }); step(s, 20);
  check('T004-B1', approx(s.state.actors.ut_ren.x, 171) && approx(s.state.actors.ut_ren.y, 40));
  sendInput(s, { moveX: 1, moveY: 1 }); step(s, 40);
  check('T004-B2', approx(s.state.actors.ut_ren.x, 171) && approx(s.state.actors.ut_ren.y, 93));

  const s3 = makeFixture('ut_ren');
  teleportPx(s3, 'ut_ren', 40, 81); step(s3, 1);
  sendInput(s3, { moveX: 1 }); step(s3, 30);
  check('T004-B3-go', approx(s3.state.actors.ut_ren.y, 83) && s3.state.actors.ut_ren.x >= 120);
  sendInput(s3, {}); teleportPx(s3, 'ut_ren', 40, 78); step(s3, 1);
  sendInput(s3, { moveX: 1 }); step(s3, 30);
  check('T004-B3-stop', approx(s3.state.actors.ut_ren.x, 59) && approx(s3.state.actors.ut_ren.y, 78));

  const s4 = makeFixture('ut_ren');
  teleportPx(s4, 'ut_ren', 104, 72); step(s4, 1);
  sendInput(s4, { moveY: 1 }); step(s4, 30);
  check('T004-B4-c', approx(s4.state.actors.ut_ren.x, 104) && s4.state.actors.ut_ren.y >= 150);
  sendInput(s4, {}); teleportPx(s4, 'ut_ren', 108, 72); step(s4, 1);
  sendInput(s4, { moveY: 1 }); step(s4, 30);
  check('T004-B4-off', approx(s4.state.actors.ut_ren.x, 107) && s4.state.actors.ut_ren.y >= 150);

  const s5 = makeFixture('ut_ren', 777);
  let overlapErr: string | null = null;
  for (let t = 0; t < 2400; t += 20) {
    const mx = ([-1, 0, 1] as const)[(t * 7 + 1) % 3];
    const my = ([-1, 0, 1] as const)[(t * 11 + 2) % 3];
    sendInput(s5, { moveX: mx, moveY: my, run: (t / 20) % 4 === 0 });
    for (let k = 0; k < 20; k++) {
      step(s5, 1);
      overlapErr = overlapErr ?? assertNoOverlap(s5);
    }
  }
  const rep = replayRecording(s5.getRecording());
  check('T004-B5', overlapErr === null, overlapErr ?? '');
  check('T004-H1', rep.matches && s5.state.schemaVersion === SCHEMA_VERSION, `matches=${rep.matches} v=${s5.state.schemaVersion}`);

  const s6 = makeFixture('ti_sao');
  teleportPx(s6, 'ti_sao', 24, 24); step(s6, 1);
  sendInput(s6, { moveX: 1, run: true }); step(s6, 40);
  check('T004-B6', approx(s6.state.actors.ti_sao.x, 171));

  const s7 = makeFixture('ut_ren');
  teleportPx(s7, 'ut_ren', 72, 56); step(s7, 1);
  check('T004-B7', assertNoOverlap(s7) === null && Math.hypot(s7.state.actors.ut_ren.x - 72, s7.state.actors.ut_ren.y - 56) <= 16);

  const s8 = makeFixture('ut_ren');
  teleportPx(s8, 'ut_ren', 104, 136); step(s8, 1);
  sendInput(s8, { moveX: 1 }); step(s8, 20);
  check('T004-B8', approx(s8.state.actors.ut_ren.x + 5, 128));
}

{
  // C1..C6
  const c1 = makeFixture('ti_sao');
  teleportPx(c1, 'ti_sao', 168, 56); step(c1, 1);
  sendInput(c1, { moveX: 1 }); step(c1, 1);
  sendInput(c1, { moveX: 0, interact: true }); step(c1, 5);
  const midN = c1.state.actors.ti_sao.noiseLevel;
  step(c1, 15);
  check('T004-C1', approx(c1.state.actors.ti_sao.x, 200) && midN === 1 && c1.metrics.events.some((e) => e.kind === 'forbidden_action_start'));

  const c2 = makeFixture('ti_sao');
  teleportPx(c2, 'ti_sao', 168, 56); step(c2, 1);
  sendInput(c2, { moveX: 1 }); step(c2, 1);
  sendInput(c2, { interact: true }); step(c2, 10);
  sendInput(c2, { interact: false }); step(c2, 1);
  check('T004-C2', approx(c2.state.actors.ti_sao.x, 171));

  const c4 = makeFixture('ti_sao');
  teleportPx(c4, 'ti_sao', 168, 152); step(c4, 1);
  sendInput(c4, { moveX: 1 }); step(c4, 1);
  sendInput(c4, { interact: true }); step(c4, 20);
  check('T004-C4', approx(c4.state.actors.ti_sao.x, 216));

  const c5 = makeFixture('ti_sao');
  teleportPx(c5, 'ti_sao', 168, 152);
  setPath(c5, 'cratePositions.crate_t1', { x: 216, y: 152 });
  step(c5, 1); sendInput(c5, { moveX: 1 }); step(c5, 1);
  sendInput(c5, { interact: true }); step(c5, 3);
  check('T004-C5', approx(c5.state.actors.ti_sao.x, 171) && c5.state.logs.some((l) => l.message.includes('Lối ra bị chặn.')));

  const c6 = makeFixture('ti_sao');
  teleportPx(c6, 'ti_sao', 168, 56); step(c6, 1);
  sendInput(c6, { moveX: 1 }); step(c6, 1);
  sendInput(c6, { interact: true }); step(c6, 5);
  switchActor(c6, 'ut_ren'); step(c6, 15);
  check('T004-C6', approx(c6.state.actors.ti_sao.x, 200) && c6.state.actors.ti_sao.aiMode === 'wait');
}

{
  // D1..D5, D7..D10
  const d1 = makeFixture('ut_ren');
  setClock(d1, 7, 0); setPath(d1, 'enemies.1.angleDeg', 0); setPath(d1, 'enemies.1.savedAngleDeg', 0);
  teleportPx(d1, 'ut_ren', 248, 72); step(d1, 1);
  const seen = canSee(d1.state, d1.state.enemies[0], 'ut_ren');
  step(d1, 11);
  const s12 = d1.state.actors.ut_ren.suspicion;
  step(d1, 20);
  check('T004-D1', seen && approx(s12, 15, 0.5) && approx(d1.state.actors.ut_ren.suspicion, 25, 0.5));

  const d4 = makeFixture('ut_ren');
  setClock(d4, 7, 0); setPath(d4, 'enemies.1.angleDeg', 0); setPath(d4, 'enemies.1.savedAngleDeg', 0);
  setPath(d4, 'herbPotsActive', [{ x: 288, y: 72, remainingMs: 2000 }]);
  teleportPx(d4, 'ut_ren', 248, 72); step(d4, 40);
  const s40 = d4.state.actors.ut_ren.suspicion;
  step(d4, 12);
  check('T004-D4', s40 === 0 && approx(d4.state.actors.ut_ren.suspicion, 15, 0.5));

  const d5 = makeFixture('ut_ren');
  setPath(d5, 'enemies.0.x', 264); setPath(d5, 'enemies.0.y', 104); setPath(d5, 'enemies.0.angleDeg', 135);
  teleportPx(d5, 'ut_ren', 216, 152); step(d5, 1);
  check('T004-D5-diag', !canSee(d5.state, d5.state.enemies[0], 'ut_ren'));
}

{
  // E1, E3, F1, F2, G1, G3, G8
  const e1 = makeFixture('ut_ren');
  let minY = Infinity;
  for (let i = 0; i < 1200; i++) {
    step(e1, 1);
    const y = e1.state.enemies.find((e) => e.uid === 'g_wall')!.y;
    if (y < minY) minY = y;
  }
  check('T004-E1', minY >= 115 - 0.01 && e1.state.logs.some((l) => l.message.includes('patrol_stuck g_wall')));

  const f1 = makeFixture('ut_ren');
  sendInput(f1, { moveX: 1 }); switchActor(f1, 'hai_lo'); step(f1, 1);
  check('T004-F1', f1.state.players[LOCAL_PLAYER].actorId === 'hai_lo' && f1.state.actors.ut_ren.aiMode === 'wait');

  const f2 = makeFixture('ut_ren');
  switchActor(f2, 'thay_khai'); step(f2, 1);
  check('T004-F2', f2.state.players[LOCAL_PLAYER].actorId === 'ut_ren');

  const g3 = makeFixture('ut_ren');
  teleportPx(g3, 'ut_ren', 104, 40); teleportPx(g3, 'hai_lo', 84, 40); step(g3, 1);
  aiOrder(g3); step(g3, 1);
  sendInput(g3, { moveY: 1 }); step(g3, 40);
  sendInput(g3, {}); step(g3, 60);
  const g3d = Math.hypot(g3.state.actors.ut_ren.x - g3.state.actors.hai_lo.x, g3.state.actors.ut_ren.y - g3.state.actors.hai_lo.y);
  check('T004-G3', g3.state.actors.hai_lo.y > 112 && g3d >= 17 && g3d <= 23.5);

  const g8 = makeFixture('ut_ren');
  teleportPx(g8, 'hai_lo', 120, 24);
  setPath(g8, 'actors.hai_lo.aiMode', 'wait');
  step(g8, 30);
  check('T004-G8', approx(g8.state.actors.hai_lo.x, 152, 1) && approx(g8.state.actors.hai_lo.y, 24, 1));
}

// ============================================================================
// 3. T-005 [TĐ]: Lịch ngày 28, T, Điểm danh, Khám 17:00, Zone, Tương tác, P5/P3/P4, Mở khóa, Q, Dũa cùn
// ============================================================================
function tileToPx(tx: number, ty: number): { x: number; y: number } {
  return tileCenterPx({ x: tx, y: ty });
}

function makeM1(actor: ActorId = 'ut_ren', seed = 2026): SimSession {
  return new SimSession(soloParams(actor, seed, 'm1'));
}

{
  // A1: Trọn ngày 28 = 8500 tick lịch + 420 tick dừng đồng hồ H3 (intro+deliberate+tiebreak+reveal) = 8920 tick -> night30_m1
  const a1 = makeM1('ut_ren');
  step(a1, 8920);
  check('T005-A1', a1.state.phase === 'night30_m1' && a1.state.day === 30, a1.state.phase);

  // A2: Bấm T solo nhảy 6:00 -> 9:00 -> cửa mở + gác phòng thăm; 15:00 -> dừng ở điểm danh 17:00
  const a2 = makeM1('ut_ren');
  setClock(a2, 6, 0); step(a2, 1);
  a2.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(a2, 1);
  const lv = getLevel('m1');
  check(
    'T005-A2-visit',
    approx(a2.state.clockMinutes, 540, 0.25) &&
      tileCharAt(lv, a2.state, 29, 25) === 'D' &&
      a2.state.enemies.some((e) => e.uid === 'g_k1_tham'),
    `clock=${a2.state.clockMinutes}`
  );
  setClock(a2, 15, 0); step(a2, 1);
  a2.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(a2, 1);
  check(
    'T005-A2-rollcall',
    a2.state.phase === 'rollcall_afternoon' && approx(a2.state.clockMinutes, 1020, 0.25),
    `phase=${a2.state.phase} clock=${a2.state.clockMinutes}`
  );

  // A3: Online 2 người cần đủ Sẵn sàng
  const params2p: NewGameParams = {
    seed: 11,
    mainActor: 'ut_ren',
    levelId: 'm1',
    mode: 'online',
    players: [
      { id: 'p1', name: 'A', actorId: 'ut_ren' },
      { id: 'p2', name: 'B', actorId: 'ti_sao' },
    ],
  };
  const a3 = new SimSession(params2p);
  a3.enqueue({ type: 'skip_phase', playerId: 'p1' }); step(a3, 1);
  const waitP1 = a3.state.players.p1.ready && a3.state.phase === 'rollcall_morning';
  a3.enqueue({ type: 'skip_phase', playerId: 'p2' }); step(a3, 1);
  check('T005-A3', waitP1 && a3.state.phase === 'work_morning' && !a3.state.players.p1.ready && !a3.state.players.p2.ready);

  // A4: Điểm danh 17:00 (Tí ngoài sân -> +50, Cảnh giác +1; Hai Lò schedule -> +0)
  const a4 = makeM1('ti_sao');
  setClock(a4, 16, 59); step(a4, 1);
  const xuongSpot = tileToPx(45, 10);
  teleportPx(a4, 'ti_sao', xuongSpot.x, xuongSpot.y); step(a4, 1);
  a4.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(a4, 1);
  check(
    'T005-A4',
    a4.state.phase === 'rollcall_afternoon' &&
      a4.state.actors.ti_sao.suspicion === 50 &&
      a4.state.canhGiac === 1 &&
      a4.state.actors.hai_lo.suspicion === 0
  );

  // A5: Khám 17:00 (a) wax_mold bị thu; (b) file trong banh_tet giữ nguyên; (c) Tư Kéo đánh dấu bị thu
  const a5a = makeM1('ti_sao');
  setClock(a5a, 16, 5); step(a5a, 1);
  setPath(a5a, 'actors.ti_sao.suspicion', 35);
  setPath(a5a, 'actors.ti_sao.bag', ['wax_mold']);
  setPath(a5a, 'actors.ti_sao.bagPayloads', [null]);
  step(a5a, 1);
  const lampOn = a5a.state.actors.ti_sao.searchLampActive;
  a5a.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(a5a, 1);
  check('T005-A5a', lampOn && a5a.state.actors.ti_sao.bag.length === 0 && a5a.state.actors.ti_sao.suspicion === 65);

  const a5b = makeM1('ti_sao');
  setClock(a5b, 16, 5); step(a5b, 1);
  setPath(a5b, 'actors.ti_sao.suspicion', 35);
  setPath(a5b, 'actors.ti_sao.bag', ['banh_tet']);
  setPath(a5b, 'actors.ti_sao.bagPayloads', ['file']);
  a5b.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(a5b, 1);
  check('T005-A5b', a5b.state.actors.ti_sao.bag[0] === 'banh_tet' && a5b.state.actors.ti_sao.suspicion === 35);

  const a5c = makeM1('hai_lo');
  setClock(a5c, 16, 5); step(a5c, 1);
  setPath(a5c, 'actors.hai_lo.flaggedForSearchToday', true);
  setPath(a5c, 'actors.hai_lo.bag', ['workshop_key']);
  setPath(a5c, 'actors.hai_lo.bagPayloads', [null]);
  a5c.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(a5c, 1);
  check('T005-A5c', a5c.state.actors.hai_lo.bag.length === 0 && a5c.state.actors.hai_lo.suspicion === 30);
}

{
  // B1: Zone chính xác
  const b1 = makeM1('hai_lo');
  const vpSpot = tileToPx(64, 13);
  setClock(b1, 9, 30); step(b1, 1);
  const z930 = getActorZone(b1.state, vpSpot.x, vpSpot.y, 'hai_lo').kind;
  setClock(b1, 10, 15); step(b1, 1);
  const z1015 = getActorZone(b1.state, vpSpot.x, vpSpot.y, 'hai_lo').kind;
  setClock(b1, 12, 30); step(b1, 1);
  const z1230 = getActorZone(b1.state, vpSpot.x, vpSpot.y, 'hai_lo').kind;
  check('T005-B1-hai', z930 === 'suspicious' && z1015 === 'valid' && z1230 === 'suspicious');

  // Phòng thăm 15s & 1 lần
  const pv = makeM1('ut_ren');
  setClock(pv, 9, 10); step(pv, 1);
  const visitSpot = tileToPx(29, 27);
  teleportPx(pv, 'ut_ren', visitSpot.x, visitSpot.y); step(pv, 200);
  const v200 = getActorZone(pv.state, visitSpot.x, visitSpot.y, 'ut_ren').kind;
  step(pv, 105);
  const v305 = getActorZone(pv.state, visitSpot.x, visitSpot.y, 'ut_ren').kind;
  check('T005-B1-visit-15s', v200 === 'valid' && v305 === 'suspicious');

  switchActor(pv, 'ti_sao');
  teleportPx(pv, 'ti_sao', visitSpot.x, visitSpot.y); step(pv, 20);
  const yardSpot = tileToPx(29, 20);
  teleportPx(pv, 'ti_sao', yardSpot.x, yardSpot.y); step(pv, 5);
  teleportPx(pv, 'ti_sao', visitSpot.x, visitSpot.y); step(pv, 5);
  check('T005-B1-visit-once', getActorZone(pv.state, visitSpot.x, visitSpot.y, 'ti_sao').kind === 'suspicious');

  // B2: g_k3_vp guardPoint & postOrigin & timed guard
  const b2 = makeM1('ti_sao');
  setClock(b2, 9, 30); step(b2, 1);
  const hasThamIn = b2.state.enemies.some((e) => e.uid === 'g_k1_tham');
  setClock(b2, 10, 5); step(b2, 1);
  const hasThamOut = b2.state.enemies.some((e) => e.uid === 'g_k1_tham');
  const vpEnemy = b2.state.enemies.find((e) => e.uid === 'g_k3_vp')!;
  check('T005-B2', hasThamIn && !hasThamOut && vpEnemy.postOrigin.x === 65 * 16 + 8 && vpEnemy.guardPoint.x === 63 * 16 + 8);

  // B3: Tăng cường
  const b3 = makeM1('ut_ren');
  setClock(b3, 7, 0); step(b3, 1);
  setPath(b3, 'canhGiac', 1); step(b3, 99);
  const beforeT1 = b3.state.enemies.some((e) => e.uid === 'reinforce_t1');
  step(b3, 1);
  const t1 = b3.state.enemies.find((e) => e.uid === 'reinforce_t1');
  const t1Route = t1?.patrolId;
  setClock(b3, 11, 10); step(b3, 1);
  const t1Meal = b3.state.enemies.find((e) => e.uid === 'reinforce_t1');
  check(
    'T005-B3',
    !beforeT1 && t1Route === 'R_T1_xuong' && t1Meal?.patrolId === 'R_T1_nhaan',
    `before=${beforeT1} t1=${t1Route} meal=${t1Meal?.patrolId} pending=${JSON.stringify(b3.state.pendingReinforcements)}`
  );

  // B4: Vùng che theo giờ & kẹp nhà ăn
  const b4 = makeM1('ut_ren');
  setClock(b4, 12, 30); step(b4, 1);
  const m1230 = getMaskReductionAt(b4.state, 45 * 16 + 8, 10 * 16 + 8);
  setClock(b4, 14, 30); step(b4, 1);
  const m1430Idle = getMaskReductionAt(b4.state, 45 * 16 + 8, 10 * 16 + 8);
  setPath(b4, 'actors.ut_ren.busyActionId', 'craft_R3'); step(b4, 1);
  const m1430Forge = getMaskReductionAt(b4.state, 45 * 16 + 8, 10 * 16 + 8);
  setPath(b4, 'actors.ut_ren.busyActionId', null); step(b4, 1);
  setClock(b4, 11, 30); step(b4, 1);
  const mMealIn = getMaskReductionAt(b4.state, 47 * 16 + 8, 20 * 16 + 8);
  const mMealYard = getMaskReductionAt(b4.state, 39 * 16 + 8, 20 * 16 + 8);
  check(
    'T005-B4',
    m1230 === 2 && m1430Idle === 0 && m1430Forge === 2 && mMealIn === 1 && mMealYard === 0,
    `m1230=${m1230} idle=${m1430Idle} forge=${m1430Forge} mealIn=${mMealIn} mealYard=${mMealYard}`
  );
}

{
  // C1, C3, C4, C5: Nhặt, Chỗ giấu, Đẩy thùng, Nơi cấm escort & Hầm
  const c1 = makeM1('hai_lo');
  setClock(c1, 7, 0); step(c1, 1);
  const keSpot = tileToPx(64, 17);
  teleportPx(c1, 'hai_lo', keSpot.x, keSpot.y); step(c1, 1);
  sendInput(c1, { interact: true }); step(c1, 10); sendInput(c1, {}); step(c1, 1);
  sendInput(c1, { interact: true }); step(c1, 10); sendInput(c1, {}); step(c1, 1);
  check('T005-C1-wax', c1.state.actors.hai_lo.bag.length === 1 && c1.state.actors.hai_lo.bag[0] === 'wax');

  // Bí mật sân sau (2,1) cho Tí
  const secSpot = tileToPx(2, 1);
  switchActor(c1, 'ti_sao'); teleportPx(c1, 'ti_sao', secSpot.x, secSpot.y); step(c1, 1);
  sendInput(c1, { interact: true }); step(c1, 10); sendInput(c1, {});
  check('T005-C1-secret', c1.state.actors.ti_sao.bag[0] === 'scrap_iron');

  // C4: Hai Lò đẩy crate_xuong_1 (từ (49,10) đẩy lên vì (50,9) là tường #)
  const c4 = makeM1('hai_lo');
  setClock(c4, 7, 0); step(c4, 1);
  const crateStart = { ...c4.state.cratePositions.crate_xuong_1 };
  teleportPx(c4, 'hai_lo', crateStart.x, crateStart.y + 14); step(c4, 1);
  sendInput(c4, { moveY: -1, interact: true }); step(c4, 10);
  const crateMoved = crateStart.y - c4.state.cratePositions.crate_xuong_1.y;
  check(
    'T005-C4',
    approx(crateMoved, 16, 0.2) && c4.state.actors.hai_lo.noiseLevel === 1,
    `moved=${crateMoved} noise=${c4.state.actors.hai_lo.noiseLevel} pos=${JSON.stringify(c4.state.cratePositions.crate_xuong_1)} actorY=${c4.state.actors.hai_lo.y}`
  );

  // C5: Nơi cấm escort -> cellar (sus 80 + 40 = 100) -> thả sau 2 giai đoạn
  const c5 = makeM1('ti_sao');
  setClock(c5, 7, 0); step(c5, 1);
  setPath(c5, 'actors.ti_sao.suspicion', 80);
  setPath(c5, 'actors.ti_sao.bag', ['wax_mold']);
  setPath(c5, 'actors.ti_sao.bagPayloads', [null]);
  setPath(c5, 'actors.ti_sao.confiscatedBag', ['banh_tet']);
  setPath(c5, 'actors.ti_sao.confiscatedPayloads', [null]);
  teleportPx(c5, 'ti_sao', 62 * 16 + 8, 9 * 16 + 8); // trong van_phong (cấm)
  setPath(c5, 'enemies.5.x', 61 * 16 + 8);
  setPath(c5, 'enemies.5.y', 9 * 16 + 8);
  setPath(c5, 'enemies.5.angleDeg', 0);
  step(c5, 8);
  const inCellarNow = c5.state.actors.ti_sao.inCellar && c5.state.actors.ti_sao.bag.length === 0;
  // Qua 2 giai đoạn (work_morning -> meal -> work_afternoon)
  c5.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(c5, 1); // 9:00
  c5.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(c5, 1); // 10:00
  c5.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(c5, 1); // 11:00 meal (1 left)
  const stillIn = c5.state.actors.ti_sao.inCellar;
  c5.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER }); step(c5, 1); // 12:00 work_afternoon (released!)
  check(
    'T005-C5-cellar',
    inCellarNow &&
      stillIn &&
      !c5.state.actors.ti_sao.inCellar &&
      c5.state.actors.ti_sao.suspicion === 50 &&
      c5.state.actors.ti_sao.bag[0] === 'banh_tet'
  );
}

{
  // D1..D7: Full-day kịch bản P5 + P3 + P4 + Mở khóa + Q + Dũa cùn + replay()
  const run = makeM1('hai_lo', 888);

  // 1) P5: nấu bánh tét giấu thư lúc 6:05, giao tại phòng thăm lúc 9:05
  setClock(run, 6, 5); step(run, 1);
  const stove = tileToPx(57, 22);
  teleportPx(run, 'hai_lo', stove.x, stove.y); step(run, 1);
  run.enqueue({ type: 'kitchen_cook', playerId: LOCAL_PLAYER, product: 'banh_tet', hideStoryItemId: 'p5_note' });
  step(run, 400);
  check('T005-D1-cook', run.state.actors.hai_lo.bag[0] === 'banh_tet' && run.state.actors.hai_lo.bagPayloads[0] === 'p5_note');

  setClock(run, 9, 5); step(run, 1);
  const barsTham = tileToPx(29, 28);
  teleportPx(run, 'hai_lo', barsTham.x, barsTham.y - 16); step(run, 1);
  sendInput(run, { interact: true }); step(run, 20); sendInput(run, {});
  check('T005-D1-P5', run.state.puzzlesSolved.P5 === true && run.state.actors.hai_lo.bag.length === 0);

  // 2) P3 đối chứng: không có nồi lá → Tí chui vent_vp bị khóe mắt g_k3_vp bắt +30 sau 6 tick!
  const p3Fail = makeM1('ti_sao');
  setClock(p3Fail, 10, 15); step(p3Fail, 1);
  const ventBefore = tileToPx(64, 9);
  teleportPx(p3Fail, 'ti_sao', ventBefore.x, ventBefore.y); step(p3Fail, 1);
  sendInput(p3Fail, { moveX: -1 }); step(p3Fail, 1);
  sendInput(p3Fail, { moveX: 0, interact: true }); step(p3Fail, 10);
  sendInput(p3Fail, {});
  check(
    'T005-D2-periph-caught',
    p3Fail.state.actors.ti_sao.suspicion >= 30 && p3Fail.state.actors.ti_sao.crawl === null,
    `sus=${p3Fail.state.actors.ti_sao.suspicion} crawl=${JSON.stringify(p3Fail.state.actors.ti_sao.crawl)} dir=${p3Fail.state.actors.ti_sao.dir} x=${p3Fail.state.actors.ti_sao.x}`
  );

  // 3) P3 thành công: Hai Lò nấu herb_pot, đặt ở (64,12), Tí chui vent_vp + ấn R2 wax_mold
  setClock(run, 7, 10); step(run, 1);
  const keSpot = tileToPx(64, 17);
  teleportPx(run, 'hai_lo', keSpot.x, keSpot.y); step(run, 1);
  sendInput(run, { interact: true }); step(run, 10); sendInput(run, {}); // wax
  teleportPx(run, 'hai_lo', stove.x, stove.y); step(run, 1);
  run.enqueue({ type: 'kitchen_cook', playerId: LOCAL_PLAYER, product: 'herb_pot' });
  step(run, 400);
  teleportPx(run, 'ti_sao', stove.x + 8, stove.y); step(run, 1);
  run.enqueue({ type: 'give_item', playerId: LOCAL_PLAYER, targetActorId: 'ti_sao', bagIndex: 0 });
  step(run, 20); // trao wax cho Tí
  setClock(run, 10, 15); step(run, 1);
  const potSpot = tileToPx(64, 12);
  teleportPx(run, 'hai_lo', potSpot.x, potSpot.y); step(run, 1);
  run.enqueue({ type: 'place_herb_pot', playerId: LOCAL_PLAYER, bagIndex: 0 });
  step(run, 20);
  check('T005-D2-pot-placed', run.state.herbPotsActive.length === 1);

  switchActor(run, 'ti_sao');
  teleportPx(run, 'ti_sao', ventBefore.x, ventBefore.y); step(run, 1);
  sendInput(run, { moveX: -1 }); step(run, 1);
  sendInput(run, { interact: true }); step(run, 20); sendInput(run, {});
  const keyHook = tileToPx(61, 9);
  teleportPx(run, 'ti_sao', keyHook.x, keyHook.y); step(run, 1);
  sendInput(run, { interact: true }); step(run, 60); sendInput(run, {});
  check('T005-D2-P3', run.state.puzzlesSolved.P3 === true && run.state.actors.ti_sao.bag.includes('wax_mold'));

  // 4) P4: Tí trao wax_mold cho Út ở chỗ khuất mắt lính (30,15), Út lấy scrap_iron, rèn ở forge_main lúc 12:30
  setClock(run, 12, 30); step(run, 1);
  const forge = tileToPx(43, 7);
  const scrapSpot = tileToPx(42, 13);
  const tradeSpot = tileToPx(30, 15);
  switchActor(run, 'ut_ren');
  teleportPx(run, 'ut_ren', scrapSpot.x, scrapSpot.y); step(run, 1);
  sendInput(run, { interact: true }); step(run, 10); sendInput(run, {});
  teleportPx(run, 'ti_sao', tradeSpot.x + 8, tradeSpot.y);
  teleportPx(run, 'ut_ren', tradeSpot.x, tradeSpot.y); step(run, 1);
  switchActor(run, 'ti_sao'); step(run, 1);
  run.enqueue({ type: 'give_item', playerId: LOCAL_PLAYER, targetActorId: 'ut_ren', bagIndex: 0 });
  step(run, 20);
  switchActor(run, 'ut_ren'); step(run, 1);
  teleportPx(run, 'ut_ren', forge.x, forge.y); step(run, 1);
  sendInput(run, { interact: true }); step(run, 200); sendInput(run, {});
  check(
    'T005-D3-P4',
    run.state.puzzlesSolved.P4 === true && run.state.actors.ut_ren.bag.includes('workshop_key'),
    `p4=${run.state.puzzlesSolved.P4} bag=${JSON.stringify(run.state.actors.ut_ren.bag)} busy=${run.state.actors.ut_ren.busyActionId} tiBag=${JSON.stringify(run.state.actors.ti_sao.bag)}`
  );

  // R3 ngoài giờ búa (14:30) bị từ chối
  const r3Late = makeM1('ut_ren');
  setClock(r3Late, 14, 30); step(r3Late, 1);
  setPath(r3Late, 'actors.ut_ren.bag', ['wax_mold', 'scrap_iron']);
  setPath(r3Late, 'actors.ut_ren.bagPayloads', [null, null]);
  teleportPx(r3Late, 'ut_ren', forge.x, forge.y); step(r3Late, 1);
  sendInput(r3Late, { interact: true }); step(r3Late, 20); sendInput(r3Late, {});
  check('T005-D3-late', !r3Late.state.puzzlesSolved.P4 && r3Late.state.actors.ut_ren.bag.includes('wax_mold'));

  // D4: Mở khóa cộng dồn khi bị ngắt (cửa (9,16) buồng nữ lúc 18:40 + bị ngắt tại (9,13) giữ tiến độ)
  const d4 = makeM1('ut_ren');
  setClock(d4, 18, 40); step(d4, 1);
  const doorNu = tileToPx(9, 17);
  teleportPx(d4, 'ut_ren', doorNu.x, doorNu.y); step(d4, 1);
  sendInput(d4, { interact: true }); step(d4, 80); sendInput(d4, {});
  check(
    'T005-D4-mid',
    d4.state.puzzleProgressMs.unlock_9_16 === 4000,
    `prog=${d4.state.puzzleProgressMs.unlock_9_16} sus=${d4.state.actors.ut_ren.suspicion} busy=${d4.state.actors.ut_ren.busyActionId}`
  );
  sendInput(d4, { interact: true }); step(d4, 80); sendInput(d4, {});
  check(
    'T005-D4-open',
    tileCharAt(getLevel('m1'), d4.state, 9, 16) === 'I',
    `tile=${tileCharAt(getLevel('m1'), d4.state, 9, 16)} prog=${d4.state.puzzleProgressMs.unlock_9_16}`
  );

  // D5: Kỹ năng Q Huýt sáo + hồi 8000 ms + tường đá chặn
  const d5 = makeM1('ti_sao');
  setClock(d5, 10, 15); step(d5, 1);
  const vpCorr = tileToPx(64, 11);
  teleportPx(d5, 'ti_sao', vpCorr.x, vpCorr.y); step(d5, 1);
  d5.enqueue({ type: 'skill', playerId: LOCAL_PLAYER }); step(d5, 1);
  const vpEnemy = d5.state.enemies.find((e) => e.uid === 'g_k3_vp')!;
  check('T005-D5-whistle', vpEnemy.alertState === 'investigate' && d5.state.actors.ti_sao.skillCooldownMs > 0);

  // D6: Dũa cùn
  const d6 = makeM1('ut_ren');
  const res1 = prepareNight30File(d6.state);
  check('T005-D6-stash', res1 === 'stash_nam' && d6.state.actors.ut_ren.bag.includes('file'));
  setPath(d6, 'actors.ut_ren.bag', []); setPath(d6, 'actors.ut_ren.bagPayloads', []);
  step(d6, 1);
  const res2 = prepareNight30File(d6.state);
  check('T005-D6-dull', res2 === 'dull' && d6.state.actors.ut_ren.bag.includes('file_dull'));

  // D7: Replay tất định kịch bản full-day P5 + P3 + P4
  const fullRep = replayRecording(run.getRecording());
  check('T005-D7-replay', fullRep.matches, `matches=${fullRep.matches}`);
}

{
  // =========================================================================
  // T-006: W3 gõ tường 12 từ, Trò chuyện, Cảnh Hai Lò 17:30, H3 rút gọn,
  //        Tư Kéo + manh mối + Nghe lỏm, Trao đồ qua song sắt (C1)
  // =========================================================================

  // T006-A1: Trao đồ qua song sắt (Tí (14,9) -> Út (16,9) qua song (15,9))
  const ha = makeM1('ti_sao');
  setClock(ha, 7, 0); step(ha, 1);
  setPath(ha, 'actors.ti_sao.bag', ['file']);
  setPath(ha, 'actors.ti_sao.bagPayloads', [null]);
  const sideA = tileToPx(14, 9);
  const sideB = tileToPx(16, 9);
  teleportPx(ha, 'ti_sao', sideA.x, sideA.y);
  teleportPx(ha, 'ut_ren', sideB.x, sideB.y); step(ha, 1);
  ha.enqueue({ type: 'handoff_bars', playerId: LOCAL_PLAYER, targetActorId: 'ut_ren', bagIndex: 0 });
  step(ha, 30); // 1500 ms
  check(
    'T006-A1-handoff-ok',
    ha.state.actors.ti_sao.bag.length === 0 && ha.state.actors.ut_ren.bag[0] === 'file',
    `ti=${ha.state.actors.ti_sao.bag} ut=${ha.state.actors.ut_ren.bag}`
  );

  // Đồ nặng không qua song + tường đá không qua song
  setPath(ha, 'actors.hai_lo.bag', ['herb_pot']);
  setPath(ha, 'actors.hai_lo.bagPayloads', [null]);
  teleportPx(ha, 'hai_lo', sideA.x, sideA.y);
  switchActor(ha, 'hai_lo'); step(ha, 1);
  ha.enqueue({ type: 'handoff_bars', playerId: LOCAL_PLAYER, targetActorId: 'ut_ren', bagIndex: 0 });
  step(ha, 30);
  check('T006-A1-heavy-reject', ha.state.actors.hai_lo.bag[0] === 'herb_pot');

  teleportPx(ha, 'ti_sao', tileToPx(5, 9).x, tileToPx(5, 9).y);
  teleportPx(ha, 'ut_ren', tileToPx(3, 9).x, tileToPx(3, 9).y);
  setPath(ha, 'actors.ti_sao.bag', ['wax']);
  switchActor(ha, 'ti_sao'); step(ha, 1);
  ha.enqueue({ type: 'handoff_bars', playerId: LOCAL_PLAYER, targetActorId: 'ut_ren', bagIndex: 0 });
  step(ha, 30);
  check('T006-A1-wall-reject', ha.state.actors.ti_sao.bag[0] === 'wax');

  // T006-B1: Gõ tường 12 từ ('.-' -> 'Đi', từ chưa học hiện '?') + Út dạy 'Ai','Đâu' lúc 12:30
  const kb = makeM1('ti_sao');
  setClock(kb, 12, 30); step(kb, 1);
  const knockSpot = tileToPx(5, 9);
  teleportPx(kb, 'ti_sao', knockSpot.x, knockSpot.y); step(kb, 1);
  kb.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 100 });
  kb.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 400 });
  step(kb, 15); // >700 ms flush -> 'Đi'
  const lastK = kb.state.knockState.recentWords[kb.state.knockState.recentWords.length - 1];
  check(
    'T006-B1-knock-decode',
    lastK?.words[0] === 'Đi' && lastK.audioKey === 'wood',
    `lastK=${JSON.stringify(lastK)}`
  );

  // T-030: ngắt từ / hết câu chỉ tính IM LẶNG (nhả → bấm), không tính lúc đang giữ phím (GDD §5.5).
  // Dùng lệnh thật: `knock_press` (bấm xuống) + `knock_tap` có durationMs (nhả). 1 tick = 50 ms.
  {
    const mk = () => {
      const s = makeM1('ti_sao');
      setClock(s, 12, 30); step(s, 1);
      teleportPx(s, 'ti_sao', knockSpot.x, knockSpot.y); step(s, 1);
      return s;
    };
    const tap = (s: SimSession, holdMs: number) => {
      s.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER });
      step(s, Math.round(holdMs / 50));
      s.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: holdMs });
      step(s, 1);
    };
    const playerWords = (s: SimSession) =>
      s.state.knockState.recentWords.filter((e) => e.sender === 'ti_sao').map((e) => `${e.words.join('|')}:${e.rawPattern}`);

    // (1) gõ ngắn, nghỉ ~200 ms, giữ dài 500 ms: nghỉ + giữ > 700 nhưng im lặng chỉ ~200 → KHÔNG tách từ → "Đi" (.-)
    const k1 = mk();
    tap(k1, 100);
    step(k1, 4); // nghỉ ~200–250 ms (nghỉ + giữ 500 vượt 700 ms)
    tap(k1, 500);
    const midHold = playerWords(k1).length;
    step(k1, 15); // im 750 ms → chốt từ
    const w1 = playerWords(k1);
    check('T030-knock-hold-no-split', midHold === 0 && w1.length === 1 && w1[0] === 'Đi:.-', `mid=${midHold} words=${JSON.stringify(w1)}`);

    // (1b) giữ rất dài (1000 ms) sau khi nghỉ 600 ms: tổng 1600 nhưng không tách từ, không hết câu giữa chừng
    const k1b = mk();
    tap(k1b, 100);
    step(k1b, 11); // 600 ms im
    k1b.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER });
    step(k1b, 20); // đang giữ 1000 ms
    const midB = playerWords(k1b).length;
    k1b.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 1000 });
    step(k1b, 16);
    const w1b = playerWords(k1b);
    check('T030-knock-long-hold-no-split', midB === 0 && w1b.length === 1 && w1b[0] === 'Đi:.-', `mid=${midB} words=${JSON.stringify(w1b)}`);

    // (2) im lặng thật 700 ms vẫn ngắt từ: "." | "-" thành hai lượt riêng
    //   (2a) chỉ đồng hồ: im đủ 700 ms là chốt "." ngay, không chờ tiếng sau
    const k2a = mk();
    tap(k2a, 100);
    step(k2a, 13); // đồng hồ mới đo được 650 ms im
    const before700 = playerWords(k2a).length;
    step(k2a, 1); // 700 ms im
    const at700 = playerWords(k2a);
    check('T030-knock-silence-700-timer', before700 === 0 && at700.length === 1 && at700[0] === '?:.', `before=${before700} at=${JSON.stringify(at700)}`);
    //   (2b) bấm tiếng sau đúng lúc im 700 ms → "." và "-" vẫn là hai lượt riêng
    const k2 = mk();
    tap(k2, 100);
    step(k2, 13); // bấm ở tick thứ 14 sau lúc nhả = 700 ms im lặng
    tap(k2, 400);
    step(k2, 15);
    const w2 = playerWords(k2);
    check(
      'T030-knock-silence-700-breaks-word',
      w2.length === 2 && w2[0] === '?:.' && w2[1] === '?:-',
      `words=${JSON.stringify(w2)}`
    );

    // (3) im lặng 1500 ms sau từ cuối → hết câu; 1000 ms im + đang giữ → chưa hết câu
    const k3 = mk();
    tap(k3, 100);
    tap(k3, 100); // ".." → giữ 100 ms, im 50 ms
    step(k3, 14); // im 750 ms → chốt "Có"
    const openAfterWord = k3.state.knockState.sentenceOpen === true;
    step(k3, 10); // tổng im 1250 ms
    const openBefore = k3.state.knockState.sentenceOpen === true;
    k3.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER });
    step(k3, 10); // giữ thêm 500 ms (1250 + 500 ≥ 1500 nhưng không phải im lặng)
    const openWhileHeld = k3.state.knockState.sentenceOpen === true;
    k3.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 500 });
    step(k3, 1);
    step(k3, 30); // im 1550 ms
    const closed = k3.state.knockState.sentenceOpen === undefined;
    const sentenceLogs = k3.state.logs.filter((l) => l.tag === 'knock' && l.message.includes('hết câu')).length;
    const w3w = playerWords(k3);
    const k3Entries = k3.state.knockState.recentWords.filter((e) => e.sender === 'ti_sao');
    const sepOk = k3Entries.length === 2 && !k3Entries[0].sentenceEnd && k3Entries[1].sentenceEnd === true;
    check(
      'T030-knock-silence-1500-breaks-sentence',
      openAfterWord && openBefore && openWhileHeld && closed && sentenceLogs === 1 &&
        w3w.length === 2 && w3w[0] === 'Có:..' && w3w[1] === '?:-' && sepOk,
      `sep=${sepOk} afterWord=${openAfterWord} before=${openBefore} held=${openWhileHeld} closed=${closed} logs=${sentenceLogs} words=${JSON.stringify(w3w)}`
    );
  }

  // T-030: `knock_press` ở xa góc gõ bị bỏ qua (không treo đồng hồ ngắt từ); giữ quá maxHoldMs thì tự coi như nhả
  {
    const kp = makeM1('ti_sao');
    setClock(kp, 12, 30); step(kp, 1);
    kp.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER });
    step(kp, 1);
    const ignoredAway = kp.state.knockState.pressTicks === undefined;
    teleportPx(kp, 'ti_sao', knockSpot.x, knockSpot.y); step(kp, 1);
    kp.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER });
    step(kp, 1);
    const heldAtSpot = kp.state.knockState.pressTicks?.ti_sao !== undefined;
    step(kp, Math.ceil(KNOCK_INPUT.maxHoldMs / 50) + 1);
    const autoReleased = kp.state.knockState.pressTicks === undefined;
    check('T030-knock-press-guards', ignoredAway && heldAtSpot && autoReleased, `away=${ignoredAway} held=${heldAtSpot} auto=${autoReleased}`);
  }

  // T-031 (L2): đang giữ E rồi rời góc gõ / đổi nhân vật / hủy → cú giữ bị bỏ (không ghi tiếng), đồng hồ ngắt từ
  // chạy lại ngay; tiếng đang chờ luôn ghi cho người đã gõ (không rơi sang Hai Lò). Online: cú giữ riêng từng nhân vật.
  {
    const awaySpot = tileToPx(46, 10);
    const mk31 = (actor: ActorId = 'ti_sao') => {
      const s = makeM1(actor);
      setClock(s, 12, 30); step(s, 1);
      teleportPx(s, actor, knockSpot.x, knockSpot.y); step(s, 1);
      return s;
    };
    const entries = (s: SimSession) =>
      s.state.knockState.recentWords.filter((e) => e.sender !== 'ong_ca').map((e) => `${e.sender}:${e.rawPattern}`);

    // (a) Tái hiện QA: gõ "." rồi bấm giữ, đi khỏi góc (vẫn giữ), lệnh nhả tới khi đã ở xa → bị từ chối.
    const wa = mk31();
    wa.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER }); step(wa, 2);
    wa.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 100 }); step(wa, 1); // "." chờ chốt
    const releaseTick = wa.state.tick;
    step(wa, 3);
    wa.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER }); step(wa, 2);
    const heldBeforeWalk = wa.state.knockState.pressTicks?.ti_sao !== undefined;
    teleportPx(wa, 'ti_sao', awaySpot.x, awaySpot.y); step(wa, 1);
    const prunedOnLeave = wa.state.knockState.pressTicks === undefined;
    wa.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 500 }); step(wa, 1); // nhả ở xa → từ chối
    const pendingAfterReject = wa.state.knockState.taps.map((t) => t.kind).join('');
    let flushTick = -1;
    for (let i = 0; i < 80 && flushTick < 0; i++) {
      step(wa, 1);
      if (entries(wa).length > 0) flushTick = wa.state.tick;
    }
    const flushDelayMs = (flushTick - releaseTick) * 50;
    const ew = entries(wa);
    check(
      'T031-walkaway-cancels-press',
      heldBeforeWalk && prunedOnLeave && pendingAfterReject === '.' && flushTick > 0 && flushDelayMs <= 800 &&
        ew.length === 1 && ew[0] === 'ti_sao:.',
      `held=${heldBeforeWalk} pruned=${prunedOnLeave} pending=${pendingAfterReject} delay=${flushDelayMs} entries=${JSON.stringify(ew)}`
    );

    // (b) `knock_cancel` (đóng bàn / mở chat / tạm dừng) ở ngay góc: không ghi tiếng, đồng hồ chạy lại
    const wb = mk31();
    wb.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER }); step(wb, 2);
    wb.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 100 }); step(wb, 2);
    wb.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER }); step(wb, 4);
    wb.enqueue({ type: 'knock_cancel', playerId: LOCAL_PLAYER }); step(wb, 1);
    const cancelled = wb.state.knockState.pressTicks === undefined && wb.state.knockState.taps.length === 1;
    step(wb, 10); // tổng im ~800 ms kể từ lúc nhả "."
    const eb = entries(wb);
    check(
      'T031-cancel-no-tap',
      cancelled && eb.length === 1 && eb[0] === 'ti_sao:.',
      `cancelled=${cancelled} entries=${JSON.stringify(eb)}`
    );

    // (c) Đổi nhân vật khi đang giữ: cú giữ của người cũ bị bỏ; lệnh nhả sau đó (của Hai Lò ở xa) không ghi gì.
    //     Tiếng "." đang chờ vẫn được chốt cho Tí Sáo, không phải Hai Lò.
    const wc = mk31();
    wc.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER }); step(wc, 2);
    wc.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 100 }); step(wc, 2);
    wc.enqueue({ type: 'knock_press', playerId: LOCAL_PLAYER }); step(wc, 2);
    teleportPx(wc, 'hai_lo', awaySpot.x, awaySpot.y); step(wc, 1);
    switchActor(wc, 'hai_lo'); step(wc, 1);
    const switchedCancelled = wc.state.knockState.pressTicks === undefined;
    wc.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 400 }); step(wc, 1);
    step(wc, 16);
    const ec = entries(wc);
    check(
      'T031-switch-actor-cancels-press',
      wc.state.players[LOCAL_PLAYER].actorId === 'hai_lo' && switchedCancelled && ec.length === 1 && ec[0] === 'ti_sao:.',
      `actor=${wc.state.players[LOCAL_PLAYER].actorId} cancelled=${switchedCancelled} entries=${JSON.stringify(ec)}`
    );

    // (d) Online: hai người ở hai góc gõ — cú giữ riêng từng người, nhả của người này không xóa giữ của người kia,
    //     người kia đang giữ cũng không treo ngắt từ của người này; tiếng hai người không ghép vào một từ.
    const params31: NewGameParams = {
      seed: 31,
      mainActor: 'ti_sao',
      levelId: 'm1',
      mode: 'online',
      players: [
        { id: 'p1', name: 'A', actorId: 'ti_sao' },
        { id: 'p2', name: 'B', actorId: 'ut_ren' },
      ],
    };
    const on = new SimSession(params31);
    setClock(on, 12, 30); step(on, 1);
    const spot2 = tileToPx(3, 11);
    teleportPx(on, 'ti_sao', knockSpot.x, knockSpot.y);
    teleportPx(on, 'ut_ren', spot2.x, spot2.y); step(on, 1);
    on.enqueue({ type: 'knock_press', playerId: 'p1' });
    on.enqueue({ type: 'knock_press', playerId: 'p2' }); step(on, 2);
    const bothHeld = on.state.knockState.pressTicks?.ti_sao !== undefined && on.state.knockState.pressTicks?.ut_ren !== undefined;
    on.enqueue({ type: 'knock_tap', playerId: 'p1', durationMs: 100 }); step(on, 1);
    const p2StillHeld = on.state.knockState.pressTicks?.ut_ren !== undefined && on.state.knockState.pressTicks?.ti_sao === undefined;
    step(on, 15); // p1 im 750 ms trong khi p2 vẫn giữ → từ của p1 vẫn chốt
    const p1Flushed = JSON.stringify(entries(on));
    on.enqueue({ type: 'knock_tap', playerId: 'p2', durationMs: 1000 }); step(on, 1);
    on.enqueue({ type: 'knock_press', playerId: 'p1' }); step(on, 2);
    on.enqueue({ type: 'knock_tap', playerId: 'p1', durationMs: 100 }); step(on, 1); // p1 gõ khi "-" của p2 đang chờ
    step(on, 16);
    const eo = entries(on);
    check(
      'T031-online-press-per-actor',
      bothHeld && p2StillHeld && p1Flushed === '["ti_sao:."]' &&
        eo.length === 3 && eo[1] === 'ut_ren:-' && eo[2] === 'ti_sao:.' && on.state.knockState.pressTicks === undefined,
      `both=${bothHeld} p2held=${p2StillHeld} p1=${p1Flushed} entries=${JSON.stringify(eo)}`
    );

    // (e) "Chốt từ" do người khác bấm (p2 ở góc kia) → từ đang chờ vẫn ghi cho p1
    on.enqueue({ type: 'knock_press', playerId: 'p1' }); step(on, 2);
    on.enqueue({ type: 'knock_tap', playerId: 'p1', durationMs: 500 }); step(on, 1);
    on.enqueue({ type: 'knock_flush', playerId: 'p2' }); step(on, 1);
    const ed = entries(on);
    check('T031-flush-attributed-to-tapper', ed.length === 4 && ed[3] === 'ti_sao:-', `entries=${JSON.stringify(ed)}`);
  }

  // Dạy gõ Ai/Đâu tại xưởng 12:30 (4000 ms, không đổi ganBo)
  const ganBefore = kb.state.actors.ti_sao.ganBo;
  const shopSpot = tileToPx(46, 10);
  teleportPx(kb, 'ti_sao', shopSpot.x, shopSpot.y);
  teleportPx(kb, 'ut_ren', shopSpot.x + 16, shopSpot.y); step(kb, 1);
  sendInput(kb, { interact: true }); step(kb, 80); sendInput(kb, {});
  check(
    'T006-B1-teach-ut',
    kb.state.wordsLearned.includes('Ai') &&
      kb.state.wordsLearned.includes('Đâu') &&
      kb.state.actors.ti_sao.ganBo === ganBefore &&
      kb.state.talkedActorsToday.length === 0
  );

  // T006-B2: W3 lúc 20:00 -> xác nhận Lính · Không · Mái -> mở 4 từ + clue_2
  const w3 = makeM1('hai_lo');
  setClock(w3, 20, 0); step(w3, 1);
  teleportPx(w3, 'hai_lo', knockSpot.x, knockSpot.y); step(w3, 1);
  w3.enqueue({ type: 'w3_start', playerId: LOCAL_PLAYER }); step(w3, 1);
  w3.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 400 }); // '-'
  w3.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 100 }); // '.'
  w3.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 100 }); // '.' -> Lính (-..)
  step(w3, 1);
  w3.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, quickWord: 'Không' }); step(w3, 1);
  w3.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 400 }); // '-'
  w3.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 400 }); // '-'
  w3.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, durationMs: 100 }); // '.' -> Mái (--.)
  step(w3, 2);
  check(
    'T006-B2-w3',
    w3.state.puzzlesSolved.W3 === true &&
      w3.state.wordsLearned.includes('Lính') &&
      w3.state.wordsLearned.includes('Mái') &&
      w3.state.cluesRead.includes('clue_2'),
    `W3=${w3.state.puzzlesSolved.W3} words=${w3.state.wordsLearned.length} clues=${JSON.stringify(w3.state.cluesRead)}`
  );

  // T006-C1: Trò chuyện giờ cơm (+5 gắn bó, 1 lần/ngày, Tư Kéo đứng gần +20 Nghe lỏm) + Út nhận ra Tư Kéo
  const pt = makeM1('ut_ren');
  setClock(pt, 11, 20); step(pt, 1);
  const diningSpot = tileToPx(47, 20);
  teleportPx(pt, 'ut_ren', diningSpot.x, diningSpot.y);
  teleportPx(pt, 'ti_sao', diningSpot.x + 16, diningSpot.y);
  setPath(pt, 'enemies.6.x', diningSpot.x + 24);
  setPath(pt, 'enemies.6.y', diningSpot.y); // tu_keo trong 3 ô & <= 32 px gần Út
  step(pt, 2);
  pt.enqueue({ type: 'pair_talk', playerId: LOCAL_PLAYER, targetActorId: 'ti_sao' }); step(pt, 2);
  const talkOnceGb = pt.state.actors.ut_ren.ganBo === 50 && pt.state.actors.ti_sao.ganBo === 50;
  pt.enqueue({ type: 'pair_talk', playerId: LOCAL_PLAYER, targetActorId: 'hai_lo' }); step(pt, 2); // bị từ chối lần 2 trong ngày
  check(
    'T006-C1-pair-talk',
    talkOnceGb &&
      pt.state.actors.hai_lo.ganBo === 45 &&
      pt.state.eavesdropMeter >= 20 &&
      pt.state.utRecognizedSuspect &&
      pt.state.cluesRead.includes('ut_walk_tu_keo')
  );

  // T006-D1: Tư Kéo báo cáo 20 s -> hủy khi Tí huýt Q; không hủy -> +30 Nghi ngờ & Cảnh giác +1; Nghe lỏm 100 -> tịch thu chỗ giấu không tăng Cảnh giác
  const inf = makeM1('ti_sao');
  setClock(inf, 11, 10); step(inf, 1);
  setPath(inf, 'actors.ti_sao.bag', ['wax_mold']);
  setPath(inf, 'actors.ti_sao.bagPayloads', [null]);
  teleportPx(inf, 'ti_sao', tileToPx(26, 20).x, tileToPx(26, 20).y);
  setPath(inf, 'enemies.6.x', tileToPx(24, 20).x);
  setPath(inf, 'enemies.6.y', tileToPx(24, 20).y);
  setPath(inf, 'enemies.6.angleDeg', 0);
  step(inf, 10);
  const reportStarted = inf.state.suspectReport !== null;
  inf.enqueue({ type: 'skill', playerId: LOCAL_PLAYER }); step(inf, 2); // huýt Q chặn Tư Kéo
  const cancelledByWhistle = inf.state.suspectReport === null && inf.state.actors.ti_sao.suspicion === 0;
  check('T006-D1-report-whistle', reportStarted && cancelledByWhistle, `started=${reportStarted} sus=${inf.state.actors.ti_sao.suspicion}`);

  const inf2 = makeM1('ti_sao');
  setClock(inf2, 11, 10); step(inf2, 1);
  setPath(inf2, 'actors.ti_sao.bag', ['wax_mold']);
  setPath(inf2, 'actors.ti_sao.bagPayloads', [null]);
  teleportPx(inf2, 'ti_sao', tileToPx(26, 20).x, tileToPx(26, 20).y);
  setPath(inf2, 'enemies.6.x', tileToPx(24, 20).x);
  setPath(inf2, 'enemies.6.y', tileToPx(24, 20).y);
  setPath(inf2, 'enemies.6.angleDeg', 0);
  step(inf2, 415); // > 20 s
  check('T006-D1-report-timeout', inf2.state.actors.ti_sao.suspicion >= 30 && inf2.state.canhGiac >= 1, `sus=${inf2.state.actors.ti_sao.suspicion} cg=${inf2.state.canhGiac}`);

  // Nghe lỏm 100 tịch thu chỗ giấu buồng nam (ưu tiên công cụ file) vào buổi tối, KHÔNG tăng Cảnh giác
  const eav2 = makeM1('ut_ren');
  setClock(eav2, 11, 15); step(eav2, 1);
  setPath(eav2, 'eavesdropMeter', 85);
  teleportPx(eav2, 'ut_ren', diningSpot.x, diningSpot.y);
  teleportPx(eav2, 'ti_sao', diningSpot.x + 16, diningSpot.y);
  setPath(eav2, 'enemies.6.x', diningSpot.x + 24);
  setPath(eav2, 'enemies.6.y', diningSpot.y);
  step(eav2, 2);
  eav2.enqueue({ type: 'pair_talk', playerId: LOCAL_PLAYER, targetActorId: 'ti_sao' }); step(eav2, 2); // 85 + 20 -> 100
  setClock(eav2, 18, 35); step(eav2, 2);
  check(
    'T006-D1-eavesdrop-raid',
    eav2.state.flags.lo_ke_hoach === true &&
      eav2.state.stashes.buong_nam.length === 0 &&
      eav2.state.canhGiac === 0
  );

  // T006-E1: Cảnh riêng Hai Lò 17:30 (AI < 50 -> Khai; Player hai_lo -> mở modal chọn Im)
  const hlAi = makeM1('ut_ren');
  setClock(hlAi, 17, 30); step(hlAi, 2);
  check('T006-E1-hailo-ai', hlAi.state.flags.bep_khai === true && hlAi.state.haiLoPrivate.choice === 'khai');

  const hlPlayer = makeM1('hai_lo');
  setClock(hlPlayer, 17, 30); step(hlPlayer, 2);
  const modalWasOpen = hlPlayer.state.haiLoPrivate.modalOpen === true;
  hlPlayer.enqueue({ type: 'hai_lo_choice', playerId: LOCAL_PLAYER, choice: 'im' }); step(hlPlayer, 2);
  check(
    'T006-E1-hailo-player',
    modalWasOpen && !hlPlayer.state.haiLoPrivate.modalOpen && hlPlayer.state.flags.bep_khai === false
  );

  // T006-F1: H3 rút gọn 19:00 (đồng hồ dừng, mở cửa buồng, cách >= 3 ô, đổi chỗ <= 1 lần, thuyết phục AI khi ganBo >= 60 -> bầu a, replay matches)
  const h3a = makeM1('ut_ren', 777);
  setClock(h3a, 18, 59); step(h3a, 1);
  setPath(h3a, 'actors.ut_ren.ganBo', 60); step(h3a, 1);
  setClock(h3a, 19, 0); step(h3a, 2);
  const slots = Object.values(h3a.state.h3State.lineSlots).sort((x, y) => x - y);
  const minGapOk = slots.every((v, idx) => idx === 0 || v - slots[idx - 1] >= 3);
  const doorsOpen = tileCharAt(getLevel('m1'), h3a.state, 9, 13) === 'I';
  const swapOk = (() => {
    const before = h3a.state.h3State.lineSlots.ut_ren;
    const dir: -1 | 1 = before > 0 && !slots.includes(before - 1) ? -1 : 1;
    h3a.enqueue({ type: 'h3_swap', playerId: LOCAL_PLAYER, dir });
    step(h3a, 1);
    return h3a.state.h3State.lineSlots.ut_ren !== before && h3a.state.h3State.swapUsed.ut_ren;
  })();
  h3a.enqueue({ type: 'h3_vote', playerId: LOCAL_PLAYER, choice: 'a' });
  step(h3a, 420); // qua intro + deliberate + reveal
  check(
    'T006-F1-h3-confess',
    minGapOk &&
      doorsOpen &&
      swapOk &&
      h3a.state.h3Choice === 'a' &&
      h3a.state.h3Confessor === 'ut_ren' &&
      h3a.state.actors.ut_ren.ganBo === 75 &&
      h3a.state.meetingLogs.length === 3 &&
      !h3a.state.h3State.active,
    `choice=${h3a.state.h3Choice} conf=${h3a.state.h3Confessor} gb=${h3a.state.actors.ut_ren.ganBo}`
  );

  // Hòa phiếu H3 -> phá hòa tất định + H3=c tăng Cảnh giác
  const h3c = makeM1('ti_sao', 999);
  setClock(h3c, 19, 0); step(h3c, 2);
  h3c.enqueue({ type: 'h3_vote', playerId: LOCAL_PLAYER, choice: 'c' });
  step(h3c, 420);
  check(
    'T006-F1-h3-silent',
    (h3c.state.h3Choice === 'c' ? h3c.state.canhGiac === 1 : h3c.state.h3Confessor !== null) &&
      h3c.state.meetingLogs.length === 3
  );

  const h3Rep = replayRecording(h3a.getRecording());
  check('T006-F1-replay', h3Rep.matches, `matches=${h3Rep.matches}`);
}

{
  // =========================================================================
  // T-007: Đêm 30 rút gọn night30_m1 + "Sự thật" mini + nối âm thanh
  // =========================================================================

  // T007-A1: Vào night30_m1 -> file từ stash sang Út, chỉ K1 (2 lính khi CG=0, +g_m1_t1 khi CG=1)
  const n1 = makeM1('ut_ren');
  n1.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase: 'night30_m1' } });
  step(n1, 1);
  check(
    'T007-A1-enter',
    n1.state.phase === 'night30_m1' &&
      n1.state.actors.ut_ren.bag.includes('file') &&
      n1.state.enemies.length === 2 &&
      n1.state.enemies.some((e) => e.uid === 'g_m1_san') &&
      n1.state.enemies.some((e) => e.uid === 'g_m1_hl'),
    `enemies=${n1.state.enemies.map((e) => e.uid)} bag=${n1.state.actors.ut_ren.bag}`
  );

  // CG=1 (hoặc H3=c) thêm g_m1_t1 ngay giây 0; mất hết file -> nhận file_dull
  const nCg1 = makeM1('ut_ren');
  setPath(nCg1, 'canhGiac', 1);
  setPath(nCg1, 'stashes.buong_nam', []);
  setPath(nCg1, 'stashPayloads.buong_nam', []);
  step(nCg1, 1);
  nCg1.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase: 'night30_m1' } });
  step(nCg1, 1);
  check(
    'T007-A1-cg1-dull',
    nCg1.state.actors.ut_ren.bag.includes('file_dull') &&
      nCg1.state.enemies.some((e) => e.uid === 'g_m1_t1') &&
      nCg1.state.night30AlertBannerMs > 0
  );

  // T007-A2: H3 = a (ti_sao nhận tội) -> ở hầm 0-35 s, g_m1_hl đứng sát cửa (9,14); giây 35 thả ra + lùi gác
  const nH3a = makeM1('ut_ren');
  setPath(nH3a, 'h3Choice', 'a');
  setPath(nH3a, 'h3Confessor', 'ti_sao');
  step(nH3a, 1);
  nH3a.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase: 'night30_m1' } });
  step(nH3a, 1);
  const hlSatCua = nH3a.state.enemies.find((e) => e.uid === 'g_m1_hl')!;
  const cellarWait = nH3a.state.actors.ti_sao.inCellar && Math.round(hlSatCua.y) === 14 * 16 + 8;
  step(nH3a, 705); // > 35 s
  const hlDem = nH3a.state.enemies.find((e) => e.uid === 'g_m1_hl')!;
  check(
    'T007-A2-h3a',
    cellarWait && !nH3a.state.actors.ti_sao.inCellar && Math.round(hlDem.y) === 15 * 16 + 8,
    `cellarWait=${cellarWait} hlY=${hlDem.y} tiCellar=${nH3a.state.actors.ti_sao.inCellar}`
  );

  // T007-B1 & B2: Nhịp Lặng 30-35 s, Dũa ngoài pháo (> 300 ms) từ CG=1 -> Báo động
  step(nCg1, 599); // tới ~30 s Lặng
  const quietNow = isNight30Quiet(nCg1.state);
  const xBeforeQuiet = nCg1.state.actors.ut_ren.x;
  sendInput(nCg1, { moveY: -1 }); step(nCg1, 20); sendInput(nCg1, {});
  const movedDuringQuiet = Math.abs(nCg1.state.actors.ut_ren.x - xBeforeQuiet) > 0.1;

  // Giây 31.x (maskLevel=0), CG=1 -> Út dũa > 300 ms -> Báo động!
  const nAlarm = makeM1('ut_ren');
  setPath(nAlarm, 'canhGiac', 1); step(nAlarm, 1);
  nAlarm.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase: 'night30_m1' } });
  step(nAlarm, 1); // 50 ms (giây 0.05, ngoài pháo)
  const winOutside = tileToPx(15, 9);
  teleportPx(nAlarm, 'ut_ren', winOutside.x + 12, winOutside.y); step(nAlarm, 1);
  sendInput(nAlarm, { interact: true }); step(nAlarm, 10); sendInput(nAlarm, {}); // 500 ms > 300 ms
  check(
    'T007-B1-B2-quiet-alarm',
    quietNow &&
      !movedDuringQuiet &&
      getNight30MaskLevel(7) === 1 &&
      getNight30MaskLevel(40) === 3 &&
      nAlarm.state.canhGiac === 2 &&
      nAlarm.state.night30Outcome === 'alarm' &&
      nAlarm.state.night30Finished === true,
    `quiet=${quietNow} outcome=${nAlarm.state.night30Outcome} cg=${nAlarm.state.canhGiac}`
  );

  // T007-C1: Thoát hoàn chỉnh qua cửa sổ Đêm 30 + replay()
  const nWin = makeM1('ut_ren', 2030);
  nWin.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase: 'night30_m1' } });
  step(nWin, 720); // tới giây 36 (pháo nổ liền)
  teleportPx(nWin, 'ut_ren', winOutside.x + 12, winOutside.y); step(nWin, 1);
  sendInput(nWin, { interact: true }); step(nWin, 600); sendInput(nWin, {}); // 30 000 ms dũa thường
  const cutOk = nWin.state.night30BarsCut === 1;
  switchActor(nWin, 'hai_lo');
  teleportPx(nWin, 'hai_lo', winOutside.x - 12, winOutside.y); step(nWin, 1);
  sendInput(nWin, { interact: true }); step(nWin, 60); sendInput(nWin, {}); step(nWin, 1); // nhả E trước khi bấm E qua cửa sổ
  const liftOk = nWin.state.night30BarsLifted === 1 && tileCharAt(getLevel('m1'), nWin.state, 15, 9) === '.';
  sendInput(nWin, { interact: true }); step(nWin, 20); sendInput(nWin, {}); step(nWin, 1); // Hai Lò qua cửa sổ 1000 ms
  switchActor(nWin, 'ti_sao');
  teleportPx(nWin, 'ti_sao', winOutside.x - 12, winOutside.y); step(nWin, 1);
  sendInput(nWin, { interact: true }); step(nWin, 20); sendInput(nWin, {}); // Tí qua cửa sổ 1000 ms
  check(
    'T007-C1-escape',
    cutOk &&
      liftOk &&
      nWin.state.night30EscapedActors.includes('hai_lo') &&
      nWin.state.night30EscapedActors.includes('ti_sao') &&
      nWin.state.night30Outcome === 'success' &&
      nWin.state.night30Finished === true,
    `cut=${cutOk} lift=${liftOk} escaped=${JSON.stringify(nWin.state.night30EscapedActors)} outcome=${nWin.state.night30Outcome}`
  );

  const nWinRep = replayRecording(nWin.getRecording());
  check('T007-C1-replay', nWinRep.matches, `matches=${nWinRep.matches}`);
}

{
  // =========================================================================
  // T-010: Giọng nói bậc B, Trần an toàn v1.4, Không mic, Thư thả, Log T1–T5
  // =========================================================================

  // T010-A1: Trần an toàn v1.4 (Leff, đếm tường, marginTiles, điểm danh, H3a, pháo đêm 30)
  const ceilSess = makeM1('ti_sao', 3010);
  step(ceilSess, 1);
  // Điểm danh sáng -> cố định safeRaw = 1, safeCeiling = 1
  const rcCeil = computeSafeCeilingState(ceilSess.state, 'ti_sao');
  check('T010-A1-rollcall-v1', rcCeil.raw === 1 && rcCeil.shown === 1, `raw=${rcCeil.raw} shown=${rcCeil.shown}`);

  // Sang work_morning: chỗ bếp hai_lo trong vùng che −1 với lính đứng sát ngoài -> tăng được Leff
  jumpPhase(ceilSess, 'work_morning');
  const hlSpot = tileCenterPx({ x: 35, y: 12 }); // bếp (trong che −1 khi nấu/khung giờ, hoặc test ở khoảng trống)
  teleportPx(ceilSess, 'ti_sao', hlSpot.x, hlSpot.y);
  step(ceilSess, 1);
  const dayValidCeil = computeSafeCeilingState(ceilSess.state, 'ti_sao');
  check('T010-A1-day-valid-min1', dayValidCeil.raw >= 1, `raw=${dayValidCeil.raw}`);

  // Vượt tường đá (trong hầm (2, 10) tới gác đứng (9, 15)) -> V1/V2 bị tường đá chặn, V3 còn 0.25*8 = 2 ô -> an toàn V3 (raw=3, shown=2)
  teleport(ceilSess, 'ti_sao', 2, 10);
  step(ceilSess, 1);
  const behindWall = computeSafeCeilingState(ceilSess.state, 'ti_sao');
  check(
    'T010-A1-wall-cap-shown',
    behindWall.raw === 3 && behindWall.shown === 2,
    `raw=${behindWall.raw} shown=${behindWall.shown}`
  );

  // Đêm 30: H3=a trước giây 35 ở buồng nam -> safeRaw = 1; giây 40 (pháo nổ liền che=3) -> safeRaw=3, safeCeiling=3
  const n30Ceil = makeM1('hai_lo', 3011);
  setPath(n30Ceil, 'h3Choice', 'a');
  setPath(n30Ceil, 'h3Confessor', 'ti_sao');
  n30Ceil.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase: 'night30_m1' } });
  step(n30Ceil, 220); // giây 11 (không pháo, < 35s)
  teleport(n30Ceil, 'hai_lo', 6, 15); // trong buong_nam
  step(n30Ceil, 1);
  const h3aEarly = computeSafeCeilingState(n30Ceil.state, 'hai_lo');
  step(n30Ceil, 580); // tới giây 40 (pháo liền che=3)
  const n30Fw = computeSafeCeilingState(n30Ceil.state, 'hai_lo');
  check(
    'T010-A1-n30-h3a-and-fireworks',
    h3aEarly.raw === 1 && n30Fw.raw === 3 && n30Fw.shown === 3,
    `early=(${h3aEarly.raw},${h3aEarly.shown}) fw=(${n30Fw.raw},${n30Fw.shown})`
  );

  // T010-B1: Phản ứng V1/V2/V3, Hồi quay mặt 8000 ms [C3], giới hạn guard_post không rời chỗ, hồi Đi xem 20 000 ms
  const reactSess = makeM1('ti_sao', 3012);
  jumpPhase(reactSess, 'work_morning');
  const pat = reactSess.state.enemies.find((e) => e.kind === 'guard_patrol')!;
  teleportPx(reactSess, 'ti_sao', pat.x + 12, pat.y); // trong tầm V1 (1 ô)
  reactSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 1 });
  step(reactSess, 2); // V1 kích pause 1000 ms + "…"
  const v1Triggered = pat.alertState === 'pause' && pat.bubble?.text === '…';
  reactSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 0 });
  step(reactSess, 32); // hết 1500 ms quay mặt -> vào voiceTurnCooldownMs 8000 ms
  const inTurnCd = pat.alertState === 'idle' && pat.voiceTurnCooldownMs > 0;
  // Bắn tiếp V1 trong khi đang hồi 8 s -> chỉ hiện bong bóng "…", KHÔNG pause
  reactSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 1 });
  step(reactSess, 2);
  const c3NoPause = pat.alertState !== 'pause' && pat.bubble?.text === '…';
  reactSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 0 });
  step(reactSess, 170); // chờ hết hồi 8 s (>8500 ms)

  // V3 lần 1 chỉ cảnh báo tại chỗ; V3 lần 2 -> Đi xem + log metrics
  teleportPx(reactSess, 'ti_sao', pat.x + TILE * 2, pat.y);
  reactSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 3 });
  step(reactSess, 2);
  const firstV3AlertOnly = pat.firstV3UsedThisPhase && pat.alertState === 'pause' && pat.bubble?.text === '!';
  reactSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 0 });
  step(reactSess, 35); // hết 1500 ms
  reactSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 3 });
  step(reactSess, 2);
  const secondV3Investigate =
    pat.alertState === 'investigate' &&
    reactSess.metrics.events.some((ev) => ev.kind === 'voice_investigate_start' && ev.guardId === pat.uid);
  reactSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 0 });
  // Cho lính đi tới, nhìn 3 s, và quay về xong -> nhận voiceInvestigateCooldownMs = 20 000 ms
  step(reactSess, 240);
  const invCooldownActive = !pat.returning && pat.alertState === 'idle' && pat.voiceInvestigateCooldownMs > 0;

  // guard_post không rời chỗ khi nghe V2/V3 -> chỉ quát "Im!"
  const postSess = makeM1('ti_sao', 3018);
  jumpPhase(postSess, 'work_morning');
  const postGuard = postSess.state.enemies.find((e) => e.kind === 'guard_post')!;
  const postOrigin = { x: postGuard.x, y: postGuard.y };
  teleportPx(postSess, 'ti_sao', postGuard.x + TILE * 2, postGuard.y);
  postSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 3 });
  step(postSess, 2); // lần 1: "!"
  postSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 0 });
  step(postSess, 35);
  postSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 3 });
  step(postSess, 2); // lần 2: vẫn không rời chỗ, quát "Im!"
  const postNoLeave =
    postGuard.alertState !== 'investigate' &&
    Math.hypot(postGuard.x - postOrigin.x, postGuard.y - postOrigin.y) < 1 &&
    postGuard.bubble?.text === 'Im!';

  check(
    'T010-B1-react-c3-cooldowns',
    v1Triggered && inTurnCd && c3NoPause && firstV3AlertOnly && secondV3Investigate && invCooldownActive && postNoLeave,
    `v1=${v1Triggered} cd=${inTurnCd} c3=${c3NoPause} v3a=${firstV3AlertOnly} v3b=${secondV3Investigate} invCd=${invCooldownActive} post=${postNoLeave}`
  );

  // T010-C1: Tụ tập >= 2 người ngoài vùng che -> hết Đi xem do giọng quát "Tản ra!" + giữ 10 000 ms + metric disperse_shout/hold_end
  const dispSess = makeM1('ti_sao', 3013);
  jumpPhase(dispSess, 'work_morning');
  const dPat = dispSess.state.enemies.find((e) => e.kind === 'guard_patrol')!;
  // Đặt Tí Sáo và Hai Lò tụ sát nhau cách tuần tra 2 ô (cả hai ngoài vùng che)
  teleportPx(dispSess, 'ti_sao', dPat.x + TILE * 2, dPat.y);
  teleportPx(dispSess, 'hai_lo', dPat.x + TILE * 2 + 10, dPat.y);
  setPath(dispSess, `actors.hai_lo.aiMode`, 'wait');
  dispSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 3 });
  step(dispSess, 2);
  dispSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 0 });
  step(dispSess, 35);
  // Lần 2 kích Đi xem
  dispSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 3 });
  step(dispSess, 2);
  dispSess.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 0 });
  // Cho lính tới chỗ nói + nhìn 3 s -> kích Tản ra! -> giữ 10 s
  step(dispSess, 110);
  const disperseShouted =
    dPat.alertState === 'guarding' &&
    dispSess.metrics.events.some((ev) => ev.kind === 'disperse_shout' && ev.guardId === dPat.uid);
  step(dispSess, 210); // hết 10 s giữ
  const disperseEnded = dispSess.metrics.events.some((ev) => ev.kind === 'disperse_hold_end' && ev.guardId === dPat.uid);
  check(
    'T010-C1-disperse-and-metrics',
    disperseShouted && disperseEnded,
    `shout=${disperseShouted} end=${disperseEnded}`
  );

  // T010-D1: Điểm danh chiều (6 s) phạt nói V2 (+15), V3 (+25 sau hồi 5 s); Đêm 30 đuổi 85 px/s
  const rcPen = makeM1('ti_sao', 3014);
  jumpPhase(rcPen, 'rollcall_afternoon');
  step(rcPen, 1);
  const susBefore = rcPen.state.actors.ti_sao.suspicion;
  rcPen.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 2 });
  step(rcPen, 2); // +15
  const afterV2 = rcPen.state.actors.ti_sao.suspicion;
  rcPen.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 3 });
  step(rcPen, 10); // đang hồi 5 s -> không cộng thêm
  const duringCd = rcPen.state.actors.ti_sao.suspicion;
  step(rcPen, 95); // hết 5 s (5250 ms < 6000 ms) -> cộng +25
  const afterV3 = rcPen.state.actors.ti_sao.suspicion;
  check(
    'T010-D1-rollcall-penalty',
    afterV2 === susBefore + VOICE_PARAMS.rollcall.v2Penalty &&
      duringCd === afterV2 &&
      afterV3 === afterV2 + VOICE_PARAMS.rollcall.v3Penalty,
    `before=${susBefore} v2=${afterV2} cd=${duringCd} v3=${afterV3} phase=${rcPen.state.phase}`
  );

  const n30Chase = makeM1('ti_sao', 3015);
  n30Chase.enqueue({ type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'jump_phase', phase: 'night30_m1' } });
  step(n30Chase, 220); // giây 11 (không pháo, không lặng)
  const n30Guard = n30Chase.state.enemies.find((e) => e.kind === 'guard_patrol')!;
  const offsetX = n30Guard.x > 25 * TILE ? -TILE * 2 : TILE * 2;
  teleportPx(n30Chase, 'ti_sao', n30Guard.x + offsetX, n30Guard.y);
  n30Chase.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 2 });
  step(n30Chase, 3);
  check(
    'T010-D1-night30-chase',
    n30Guard.alertState === 'chase' && n30Guard.chaseRemainingMs > 0,
    `state=${n30Guard.alertState} rem=${n30Guard.chaseRemainingMs} gx=${n30Guard.x} gy=${n30Guard.y}`
  );

  // T010-E1: Thì thầm chữ, Ping 16 ô chặn tường đá, Tắt mic đuôi 1 s + mở ở pha sau, Thư thả (bỏ qua giọng, vẫn nghe N2)
  const noMic = makeM1('ti_sao', 3016);
  jumpPhase(noMic, 'work_morning');
  const nmPat = noMic.state.enemies.find((e) => e.kind === 'guard_patrol')!;
  teleportPx(noMic, 'ti_sao', nmPat.x + 12, nmPat.y);
  noMic.enqueue({ type: 'whisper_text', playerId: LOCAL_PLAYER, text: 'Cẩn thận lính' });
  step(noMic, 2);
  const whisperOk =
    noMic.state.actors.ti_sao.bubble?.text === 'Cẩn thận lính' &&
    noMic.state.actors.ti_sao.textWhisperMs > 0 &&
    nmPat.alertState === 'pause';

  // Ping cùng phòng OK; Ping xuyên tường đá hoặc >16 ô bị chặn
  noMic.enqueue({ type: 'send_ping', playerId: LOCAL_PLAYER, kind: 'attention', x: nmPat.x + 20, y: nmPat.y });
  step(noMic, 1);
  const pingClearOk = noMic.state.pings.length === 1;
  step(noMic, 45); // qua hồi 2 s ping
  const behindStonePx = tileCenterPx({ x: 4, y: 15 }); // sau tường đá
  noMic.enqueue({ type: 'send_ping', playerId: LOCAL_PLAYER, kind: 'guard', x: behindStonePx.x, y: behindStonePx.y });
  step(noMic, 1);
  const pingBlockedStone = noMic.state.pings.length === 1 && noMic.state.actors.ti_sao.bubble?.text === 'Tường đá chặn ping!';

  // Mute: đuôi 1000 ms, khóa tới hết phase, sang phase sau mở lại
  noMic.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 2 });
  step(noMic, 1);
  noMic.enqueue({ type: 'toggle_mute', playerId: LOCAL_PLAYER, muted: true });
  step(noMic, 5); // 250 ms -> vẫn còn tail 750 ms
  const muteTailActive =
    noMic.state.players[LOCAL_PLAYER].mutedUntilPhaseEnd && noMic.state.players[LOCAL_PLAYER].muteTailMs > 0;
  noMic.enqueue({ type: 'toggle_mute', playerId: LOCAL_PLAYER, muted: false }); // không được mở giữa pha
  step(noMic, 20); // hết tail 1 s
  const muteLockedMidPhase = noMic.state.players[LOCAL_PLAYER].mutedUntilPhaseEnd && noMic.state.players[LOCAL_PLAYER].muteTailMs === 0;
  jumpPhase(noMic, 'meal');
  step(noMic, 1);
  const muteUnlockedNextPhase = !noMic.state.players[LOCAL_PLAYER].mutedUntilPhaseEnd;

  // Chế độ Thư thả: lính bỏ qua giọng V3, nhưng vẫn nghe N3 chạy ở khu không hợp lệ (K2 xưởng)
  const chill = makeM1('ti_sao', 3017);
  jumpPhase(chill, 'work_morning');
  chill.enqueue({ type: 'set_ears_on', playerId: LOCAL_PLAYER, earsOn: false });
  const chPat = chill.state.enemies.find((e) => e.uid === 'g_k2_tuan')!;
  teleportPx(chill, 'ti_sao', chPat.x + TILE * 2, chPat.y);
  chill.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 3 });
  step(chill, 2);
  const chillIgnoresVoice = chPat.alertState === 'idle';
  chill.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 0 });
  sendInput(chill, { moveX: 1, run: true }); // bước chạy tạo N3 ở xưởng (ti_sao không hợp lệ tại xưởng)
  step(chill, 4);
  const chillHearsFootstep = chPat.alertState === 'investigate';
  sendInput(chill, {});

  check(
    'T010-E1-nomic-mute-chill',
    whisperOk &&
      pingClearOk &&
      pingBlockedStone &&
      muteTailActive &&
      muteLockedMidPhase &&
      muteUnlockedNextPhase &&
      chillIgnoresVoice &&
      chillHearsFootstep,
    `w=${whisperOk} pOk=${pingClearOk} pBlk=${pingBlockedStone} tail=${muteTailActive} lock=${muteLockedMidPhase} unlk=${muteUnlockedNextPhase} chV=${chillIgnoresVoice} chN=${chillHearsFootstep}`
  );

  // T010-F1: MicLevelProcessor (VAD bandRatio, trễ tăng V1/V3, ducking -12 dB, PTT) + hiệu chỉnh 3 bước + Metrics 200 ms + replay determinism
  const mic = new MicLevelProcessor(defaultVoicePrefs());
  // bandRatio thấp (< 0.6) -> dù dB to cũng giữ V0
  for (let i = 0; i < 20; i++) mic.step(-15, 0.3, 25, -40, true);
  const bandRejected = mic.current === 0;
  // Giọng nói thật (-28 dB, trong bandRatio 0.85) -> sau vad 200ms + upMs 200ms lên V2
  for (let i = 0; i < 25; i++) mic.step(-28, 0.85, 25, -40, true);
  const reachedV2 = mic.current === 2;
  // Nói to -14 dB -> lên V3 sau upMsV3 400ms; nếu âm thanh game -8 dB (duck) thì ngưỡng V3 (-26+8+6 = -12) nâng lên -> rớt xuống V2 sau 600ms
  for (let i = 0; i < 24; i++) mic.step(-14, 0.85, 25, -40, true);
  const reachedV3 = mic.current === 3;
  for (let i = 0; i < 30; i++) mic.step(-14, 0.85, 25, -8, true);
  const duckedToV2 = mic.current === 2;

  const calWarn = finalizeThreeStepCalibration([-36, -35], [-20, -21], [-22, -21]);
  const sampleCountOk = reactSess.metrics.events.filter((e) => e.kind === 'voice_level_sample').length >= 10;
  const t010Rep = replayRecording(reactSess.getRecording());

  check(
    'T010-F1-micmeter-calib-metrics-replay',
    bandRejected && reachedV2 && reachedV3 && duckedToV2 && calWarn.noisyRoomWarn && calWarn.echoForcePtt && sampleCountOk && t010Rep.matches,
    `rej=${bandRejected} v2=${reachedV2} v3=${reachedV3} duck=${duckedToV2} warn=${calWarn.noisyRoomWarn} ptt=${calWarn.echoForcePtt} smp=${sampleCountOk} rep=${t010Rep.matches}`
  );

  // T010-G1 (T-008 #29a): H3 19:00 gần cai_hua_h3 áp dụng luật "lúc phải im" (V2 +15 / V3 +25, safeRaw=1)
  const h3Voice = makeM1('ut_ren', 3019);
  setClock(h3Voice, 19, 0);
  step(h3Voice, 2);
  const caiHua = h3Voice.state.enemies.find((e) => e.uid === 'cai_hua_h3')!;
  teleportPx(h3Voice, 'ut_ren', caiHua.x + TILE, caiHua.y);
  step(h3Voice, 1);
  const h3Ceil = computeSafeCeilingState(h3Voice.state, 'ut_ren');
  const h3SusBefore = h3Voice.state.actors.ut_ren.suspicion;
  h3Voice.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 2 });
  step(h3Voice, 2);
  const h3SusV2 = h3Voice.state.actors.ut_ren.suspicion;
  check(
    'T010-G1-h3-caihua-silent',
    h3Ceil.raw === 1 && h3SusV2 === h3SusBefore + VOICE_PARAMS.rollcall.v2Penalty,
    `raw=${h3Ceil.raw} before=${h3SusBefore} afterV2=${h3SusV2}`
  );

  // T010-G2 (T-008 #34a): Thì thầm V1 liên tục 20 s cạnh gác đứng -> quay mặt tối đa 3 lần, cách nhau >= 9500 ms
  const contV1 = makeM1('hai_lo', 3020);
  jumpPhase(contV1, 'work_morning');
  const vpGuard = contV1.state.enemies.find((e) => e.uid === 'g_k3_vp')!;
  teleportPx(contV1, 'hai_lo', vpGuard.x - TILE, vpGuard.y);
  contV1.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level: 1 });
  let prevPause = false;
  const turnTicks: number[] = [];
  for (let i = 0; i < 400; i++) {
    step(contV1, 1);
    const isPause = vpGuard.alertState === 'pause';
    if (isPause && !prevPause) turnTicks.push(i);
    prevPause = isPause;
  }
  const gapsOk = turnTicks.length >= 2 && turnTicks.every((tk, idx) => idx === 0 || (tk - turnTicks[idx - 1]) * 50 >= 9500);
  check(
    'T010-G2-continuous-v1-max3',
    turnTicks.length <= 3 && turnTicks.length >= 2 && gapsOk,
    `turns=${JSON.stringify(turnTicks)}`
  );
}

// ============================================================================
// 10. M2: Bản Đầy đủ (27-Đêm 30, 3 nghi phạm, H1/H3/H5, Khải, P7/P9/P10, W1/W2/W4, Đêm 30 đầy đủ, KT1..KT5)
// ============================================================================
{
  // M2-01: Khởi tạo full 80x39, 4 nhân vật chơi được, 2 đèn pha, xoay vòng cả 3 nghi phạm
  const seenSuspects = new Set<SuspectId>();
  for (let s = 1; s <= 40; s++) {
    const tmp = new SimSession(fullParams('ti_sao', s * 97));
    seenSuspects.add(tmp.state.chiDiemId);
  }
  const m2 = new SimSession(fullParams('ti_sao', 2027));
  const fullLv = getLevel('full');
  check(
    'M2-01-full-init-map-3suspects',
    !m2.state.isM1 &&
      m2.state.day === 27 &&
      m2.state.playableActors.length === 4 &&
      fullLv.grid[0].length === 80 &&
      fullLv.grid.length === 39 &&
      m2.state.searchlights.length === 1 &&
      m2.state.coracleSpotIndex === 2 &&
      seenSuspects.size === 3,
    `w=${fullLv.grid[0].length} h=${fullLv.grid.length} sl=${m2.state.searchlights.length} susp=${[...seenSuspects].join(',')}`
  );

  // M2-02: H1 (11:00 ngày 27) + bẫy tin giả ngày 28 19:00 tự vạch mặt đúng chiDiemId
  jumpPhase(m2, 'meal');
  step(m2, 2);
  const h1Opened = m2.state.h1State.active;
  m2.enqueue({ type: 'h1_vote', playerId: LOCAL_PLAYER, choice: 'a' });
  step(m2, 2);
  switchActor(m2, 'thay_khai');
  const realSus = m2.state.enemies.find((e) => e.kind === 'suspect' && e.suspectId === m2.state.chiDiemId)!;
  teleportPx(m2, 'thay_khai', realSus.x, realSus.y);
  m2.enqueue({ type: 'plant_fake_rumor', playerId: LOCAL_PLAYER, suspectId: m2.state.chiDiemId });
  setPath(m2, 'day', 28);
  jumpPhase(m2, 'evening');
  setClock(m2, 19, 0);
  step(m2, 2);
  check(
    'M2-02-h1-and-fake-rumor-trap',
    h1Opened && m2.state.flags.thu_tin_gia && m2.state.flags.chi_diem_lo && m2.state.fakeClueTriggeredBy === m2.state.chiDiemId,
    `h1=${h1Opened} lo=${m2.state.flags.chi_diem_lo} by=${m2.state.fakeClueTriggeredBy}`
  );

  // M2-03: H3 3 lựa chọn (b đúng -> loại nghi phạm sang ngày 29; b sai -> Cảnh giác +1, -15 Gắn bó)
  const h3Right = new SimSession(fullParams('ut_ren', 3301));
  setPath(h3Right, 'day', 28);
  setPath(h3Right, 'cluesRead', ['clue_1']);
  setClock(h3Right, 19, 0);
  step(h3Right, 2);
  h3Right.enqueue({ type: 'h3_vote', playerId: LOCAL_PLAYER, choice: 'b', suspectId: h3Right.state.chiDiemId });
  step(h3Right, 520);
  onNewDayStartFull(h3Right.state, 29);
  const susRemoved = !h3Right.state.enemies.some((e) => e.kind === 'suspect' && e.suspectId === h3Right.state.chiDiemId);

  const h3Wrong = new SimSession(fullParams('ut_ren', 3301));
  setPath(h3Wrong, 'day', 28);
  setPath(h3Wrong, 'cluesRead', ['clue_1']);
  setClock(h3Wrong, 19, 0);
  step(h3Wrong, 2);
  const wrongSid = (['tu_keo', 'do_luong', 'nam_cuoi'] as SuspectId[]).find((x) => x !== h3Wrong.state.chiDiemId)!;
  const gbBefore = h3Wrong.state.actors.ut_ren.ganBo;
  h3Wrong.enqueue({ type: 'h3_vote', playerId: LOCAL_PLAYER, choice: 'b', suspectId: wrongSid });
  step(h3Wrong, 520);
  check(
    'M2-03-h3-full-b-right-and-wrong',
    h3Right.state.flags.chi_diem_lo && susRemoved && h3Wrong.state.canhGiac >= 1 && h3Wrong.state.actors.ut_ren.ganBo <= gbBefore - 15,
    `rightLo=${h3Right.state.flags.chi_diem_lo} rem=${susRemoved} wrongCg=${h3Wrong.state.canhGiac}`
  );

  // M2-04: Kỹ năng Khải (giải thích -30, viết thư/P5/thông hành R5 P10), H1=c khám Trạm xá 14h P7 -> Bảy Thận P9
  const ks = new SimSession(fullParams('thay_khai', 4401));
  jumpPhase(ks, 'meal');
  step(ks, 2);
  ks.enqueue({ type: 'h1_vote', playerId: LOCAL_PLAYER, choice: 'c' });
  step(ks, 2);
  const dormPt = tileCenterPx({ x: 10, y: 17 });
  teleportPx(ks, 'thay_khai', dormPt.x, dormPt.y);
  teleportPx(ks, 'ti_sao', dormPt.x + 12, dormPt.y);
  setPath(ks, 'actors.ti_sao.suspicion', 50);
  step(ks, 1);
  ks.enqueue({ type: 'khai_explain', playerId: LOCAL_PLAYER, targetActorId: 'ti_sao' });
  ks.enqueue({ type: 'khai_write', playerId: LOCAL_PLAYER, doc: 'letter' });
  ks.enqueue({ type: 'khai_write', playerId: LOCAL_PLAYER, doc: 'p5_note' });
  setPath(ks, 'actors.thay_khai.bag', ['paper', 'potato_stamp']);
  setPath(ks, 'actors.thay_khai.bagPayloads', [null, null]);
  ks.enqueue({ type: 'khai_write', playerId: LOCAL_PLAYER, doc: 'fake_pass' });
  setPath(ks, 'day', 28);
  jumpPhase(ks, 'work_afternoon');
  setClock(ks, 14, 5);
  step(ks, 1);
  ks.enqueue({ type: 'request_clinic_visit', playerId: LOCAL_PLAYER });
  step(ks, 1);
  const gotP7 =
    ks.state.puzzlesSolved.P7 &&
    ks.state.actors.thay_khai.storyItems.includes('ledger_2') &&
    ks.state.actors.thay_khai.storyItems.includes('medicine');
  const bt = ks.state.enemies.find((e) => e.kind === 'bay_than')!;
  teleportPx(ks, 'thay_khai', bt.x + 8, bt.y);
  ks.enqueue({ type: 'bay_than_action', playerId: LOCAL_PLAYER, op: 'give_medicine' });
  step(ks, 1);
  check(
    'M2-04-khai-skills-clinic-p7-p9-p10',
    ks.state.actors.ti_sao.suspicion === 20 &&
      ks.state.actors.ti_sao.storyItems.includes('letter_written') &&
      ks.state.actors.thay_khai.storyItems.includes('p5_note') &&
      ks.state.puzzlesSolved.P10 &&
      ks.state.actors.thay_khai.bag.includes('fake_pass') &&
      gotP7 &&
      ks.state.puzzlesSolved.P9 &&
      ks.state.flags.giup_bay_than,
    `sus=${ks.state.actors.ti_sao.suspicion} p10=${ks.state.puzzlesSolved.P10} p7=${gotP7} p9=${ks.state.puzzlesSolved.P9}`
  );

  // M2-05: W1 (gạch 2), W2 (2 câu đố hầm), W4 (cây 2), Đối chất ngày 29
  const ws = new SimSession(fullParams('ti_sao', 5501));
  const w1Wall = tileCenterPx({ x: 11, y: 20 });
  teleportPx(ws, 'ti_sao', w1Wall.x, w1Wall.y);
  ws.enqueue({ type: 'w1_guess_brick', playerId: LOCAL_PLAYER, brickIndex: 2 });
  step(ws, 1);
  const w2a = solveNextCellarRiddle(ws.state, 'Đợi');
  const w2b = solveNextCellarRiddle(ws.state, 'Bếp');
  setPath(ws, 'puzzlesSolved.P5', true);
  ws.enqueue({ type: 'w4_guess_spot', playerId: LOCAL_PLAYER, spotIndex: 2 });
  setPath(ws, 'day', 29);
  setPath(ws, 'flags.bep_khai', true);
  setPath(ws, 'signFishSeen', true);
  setPath(ws, 'signWallSeen', true);
  jumpPhase(ws, 'evening');
  setClock(ws, 19, 10);
  step(ws, 1);
  ws.enqueue({ type: 'confront_start', playerId: LOCAL_PLAYER });
  ws.enqueue({ type: 'confront_choice', playerId: LOCAL_PLAYER, choice: 'confess' });
  step(ws, 1);
  check(
    'M2-05-w1-w2-w4-confront',
    ws.state.w1Solved &&
      ws.state.actors.ti_sao.storyItems.includes('ledger_1') &&
      w2a &&
      w2b &&
      ws.state.cluesRead.includes('clue_1') &&
      ws.state.cluesRead.includes('clue_2') &&
      ws.state.w4Solved &&
      ws.state.flags.bep_thu_nhan &&
      SUSPECT_INFO[ws.state.chiDiemId].name.length > 0,
    `w1=${ws.state.w1Solved} w2=${ws.state.cellarRiddlesSolved} w4=${ws.state.w4Solved} conf=${ws.state.flags.bep_thu_nhan}`
  );

  // M2-06: Đêm 30 đầy đủ 17 chùm pháo lẻ, liên tục 360..510, pháo thưa 510..585 báo động khi dũa -> 0:14 (60s)
  const n30f = new SimSession(fullParams('hai_lo', 6601));
  setPath(n30f, 'canhGiac', 1);
  jumpPhase(n30f, 'night30');
  step(n30f, 1);
  setPath(n30f, 'phaseElapsedMs', 10_500);
  step(n30f, 1);
  const warnBeforeFirst = getFullNight30MatchWarning(n30f.state);
  setPath(n30f, 'phaseElapsedMs', 14_000);
  step(n30f, 1);
  const firstBurstMask = getFullNight30MaskLevel(n30f.state);
  setPath(n30f, 'phaseElapsedMs', 380_000);
  step(n30f, 1);
  // 23:55 H5 kich hoat -> bo phieu 'b' (Di truoc) de mo dong ho Dem 30
  n30f.enqueue({ type: 'h5_vote', playerId: LOCAL_PLAYER, choice: 'b' });
  step(n30f, 1);
  const contMask = getFullNight30MaskLevel(n30f.state);
  setPath(n30f, 'phaseElapsedMs', 515_000);
  step(n30f, 1);
  const sparseMask = getFullNight30MaskLevel(n30f.state);
  setPath(n30f, 'actors.hai_lo.bag', ['file']);
  const winPx = tileCenterPx({ x: 15, y: 17 });
  teleportPx(n30f, 'hai_lo', winPx.x, winPx.y);
  sendInput(n30f, { interact: true });
  step(n30f, 10); // > 300ms dua ngoai nhip phao khi canhGiac=1 -> nhay 2 & alarm 0:14
  check(
    'M2-06-night30-full-firecrackers-sparse-alarm',
    warnBeforeFirst &&
      firstBurstMask === 1 &&
      contMask === 3 &&
      sparseMask === 0 &&
      n30f.state.night30Phase === 'alarm' &&
      Math.floor(n30f.state.clockMinutes) === 24 * 60 + 14 &&
      n30f.state.night30AlarmCountdownMs > 50_000,
    `warn=${warnBeforeFirst} m1=${firstBurstMask} cont=${contMask} sp=${sparseMask} ph=${n30f.state.night30Phase}`
  );

  // M2-07: Đánh giá kết cục KT5 / KT4 / KT2 / KT1
  const endSt = new SimSession(fullParams('ut_ren', 7701)).state;
  const kt4 = evaluateFullEnding(endSt);
  endSt.flags.bep_khai = true;
  endSt.flags.bep_thu_nhan = false;
  endSt.flags.duong_ra = 'mai';
  endSt.actors.ut_ren.y = 5 * 16;
  const kt5 = evaluateFullEnding(endSt);
  endSt.flags.bep_khai = false;
  endSt.flags.duong_ra = 'cong_phu';
  endSt.night30EscapedActors = ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'];
  endSt.actors.ti_sao.storyItems = ['ledger_1'];
  endSt.actors.thay_khai.storyItems = ['ledger_2'];
  endSt.flags.chi_diem_lo = true;
  const kt2MissingLedger = evaluateFullEnding(endSt);
  endSt.actors.hai_lo.storyItems = ['ledger_3'];
  const kt1 = evaluateFullEnding(endSt);
  check(
    'M2-07-endings-KT4-KT5-KT2-KT1',
    kt4 === 'KT4' && kt5 === 'KT5' && kt2MissingLedger === 'KT2' && kt1 === 'KT1',
    `kt4=${kt4} kt5=${kt5} kt2=${kt2MissingLedger} kt1=${kt1}`
  );

  // M2-08: Ngày 30 nghỉ Tết montage -> tự sang night30 21:00 + replay xác định trên bản full
  const mon = new SimSession(fullParams('ti_sao', 8801));
  jumpPhase(mon, 'day30_montage');
  for (let i = 0; i < 805; i++) step(mon, 1); // 40.25 s > 40 s montage
  const repM2 = replayRecording(ks.getRecording());
  check(
    'M2-08-day30-montage-transition-and-replay',
    mon.state.phase === 'night30' && mon.state.clockMinutes >= 21 * 60 && repM2.matches,
    `phase=${mon.state.phase} clock=${mon.state.clockMinutes} rep=${repM2.matches}`
  );
}

// ============================================================================
// 11. M3: Lưu/Tải 3 ô, SCHEMA_VERSION, Cài đặt & Đổi phím, Trần nền ồn +6 dB, Quyền riêng tư
// ============================================================================
{
  const store = new Map<string, string>();
  let failOnceQuota = false;
  const g = globalThis as unknown as { localStorage?: Storage };
  const prevLs = g.localStorage;
  g.localStorage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    key(i: number) { return [...store.keys()][i] ?? null; },
    getItem(k: string) { return store.has(k) ? store.get(k)! : null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) {
      if (failOnceQuota) {
        failOnceQuota = false;
        throw new Error('QuotaExceededError');
      }
      store.set(k, v);
    },
  };

  try {
    // M3-01: Lưu 3 ô, sao chép, Night 30 checkpoint & finished flag
    const s1 = new SimSession(fullParams('ti_sao', 9901));
    jumpPhase(s1, 'meal');
    step(s1, 1);
    const w1 = writeSaveSlot(1, s1.state);
    const cp = copySaveSlot(1, 2);
    const n30Cp = new SimSession(fullParams('ti_sao', 9901));
    jumpPhase(n30Cp, 'night30');
    step(n30Cp, 1);
    const finState = { ...n30Cp.state, night30Finished: true };
    writeSaveSlot(1, finState, n30Cp.state);
    const slot1 = inspectSaveSlot(1);
    const slot2 = inspectSaveSlot(2);
    check(
      'M3-01-save-slots-copy-n30-checkpoint',
      w1.ok &&
        cp.ok &&
        slot1.status === 'ok' &&
        slot1.record.summary.finished === true &&
        slot1.record.night30Checkpoint?.phase === 'night30' &&
        slot2.status === 'ok' &&
        slot2.record.payload.phase === 'meal',
      `w1=${w1.ok} cp=${cp.ok} s1=${slot1.status} s2=${slot2.status}`
    );

    // M3-02: SCHEMA_VERSION cũ, JSON hỏng & fallback QuotaExceededError (cắt còn 20 log)
    store.set('vngt.save.1', JSON.stringify({ schemaVersion: 1, slot: 1, summary: slot1.status === 'ok' ? slot1.record.summary : undefined, payload: s1.state }));
    store.set('vngt.save.2', '{bad_json');
    const inc = inspectSaveSlot(1);
    const bad = inspectSaveSlot(2);
    failOnceQuota = true;
    const bigLogs = Array.from({ length: 45 }, (_, i) => ({ tick: i, clockText: '09:00', tag: 't', message: `L${i}` }));
    const bigState = { ...s1.state, logs: bigLogs };
    const qRes = writeSaveSlot(3, bigState);
    const slot3 = inspectSaveSlot(3);
    check(
      'M3-02-schema-version-corrupted-quota',
      inc.status === 'incompatible' &&
        inc.foundVersion === 1 &&
        bad.status === 'corrupted' &&
        qRes.ok &&
        slot3.status === 'ok' &&
        slot3.record.payload.logs.length <= 20,
      `inc=${inc.status} bad=${bad.status} q=${qRes.ok} logs=${slot3.status === 'ok' ? slot3.record.payload.logs.length : -1}`
    );

    // M3-03: Rebind phím (swap & cấm TAB/ENTER/F2) + dịch chuyển F/W/N theo micGainDb +4 dB
    const cfg = defaultSettings();
    const r1 = rebindSettingKey(cfg, 'interact', 'F');
    const rSwap = rebindSettingKey(cfg, 'skill', 'F');
    const rBad = rebindSettingKey(cfg, 'interact', 'TAB');
    const rBadF2 = rebindSettingKey(cfg, 'interact', 'F2');
    const calShifted = applyMicGainDeltaToStorage(0, 4);
    const resetCtrl = resetSettingsTab(cfg, 'controls');
    check(
      'M3-03-rebind-swap-forbidden-mic-gain',
      r1.ok &&
        rSwap.ok &&
        rSwap.swappedWith === 'interact' &&
        cfg.keyBindings.interact === 'Q' &&
        cfg.keyBindings.skill === 'F' &&
        !rBad.ok &&
        !rBadF2.ok &&
        calShifted.floorDbfs === VOICE_PARAMS.calib.defaultsDbfs.F + 4 &&
        calShifted.whisperDbfs === VOICE_PARAMS.calib.defaultsDbfs.W + 4 &&
        calShifted.normalDbfs === VOICE_PARAMS.calib.defaultsDbfs.N + 4 &&
        resetCtrl.keyBindings.interact === 'E',
      `r1=${r1.ok} sw=${rSwap.ok ? rSwap.swappedWith : 'x'} calF=${calShifted.floorDbfs}`
    );

    // M3-04: Nguyên văn GDD §5.8.15, sạch 12+ (<,>,->), và trần nền ồn +6 dB
    const allM3Texts = [
      PRIVACY_CONSENT_VERBATIM,
      HISTORY_DRAFT_NOTE,
      ...HISTORY_NOTES_BLOCKS.flatMap((b) => [b.heading, ...b.paragraphs]),
    ].join('\n');
    const cleanChars = !/[<>→↔]/.test(allM3Texts);
    const hasExactPrivacy = PRIVACY_CONSENT_VERBATIM.includes('Không ghi âm, không lưu, không gửi giọng tới máy chủ nào') &&
      PRIVACY_CONSENT_VERBATIM.includes('Pháp lý NĐ 13/2023/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân: cần kiểm chứng; hỏi chuyên gia trước khi bán.');
    const floorProc = new MicLevelProcessor(defaultVoicePrefs());
    for (let i = 0; i < 400; i++) floorProc.step(-10, 0.2, 25, -40, true);
    const cappedFloor = floorProc.effectiveFloorDbfs;
    check(
      'M3-04-privacy-clean12plus-floor-cap6',
      cleanChars && hasExactPrivacy && VOICE_PARAMS.floor.capDb === 6 && cappedFloor <= defaultVoicePrefs().F + 6.01,
      `clean=${cleanChars} priv=${hasExactPrivacy} cap=${VOICE_PARAMS.floor.capDb} floor=${cappedFloor}`
    );

    // M3-05: Notebook profile persistence & deduplication
    const np1 = recordNotebookProgress(finState, 'KT1');
    const np2 = recordNotebookProgress(finState, 'KT1');
    const loadedNp = loadNotebookProfile();
    check(
      'M3-05-notebook-profile-persist',
      np1.unlockedEndings.length === 1 && np2.unlockedEndings.length === 1 && loadedNp.unlockedEndings[0]?.endingId === 'KT1',
      `len=${loadedNp.unlockedEndings.length}`
    );
  } finally {
    g.localStorage = prevLs;
  }
}

// ============================================================================
// 12. Kiểm toán 2026-12-08: T-017, T-019, T-020, T-024 + phòng thủ lệnh (bổ sung T-018)
// ============================================================================
{
  // T-020 / L3: giữ E từ 34,95 s (trong "Lặng") sang pháo liền -> Út vẫn dũa đứt song (kịch bản audit3 "masked")
  const runN30 = (mode: 'masked' | 'from36') => {
    const s = new SimSession(soloParams('ut_ren', 2031, 'm1'));
    jumpPhase(s, 'night30_m1');
    step(s, 2);
    for (let i = 0; i < 1800 && !s.state.night30Finished; i++) {
      const sec = s.state.phaseElapsedMs / 1000;
      const want = mode === 'from36' ? sec >= 36 : getNight30MaskLevel(sec + 0.05) >= 1;
      sendInput(s, { interact: want });
      s.stepOnce();
    }
    return s;
  };
  const masked = runN30('masked');
  const from36 = runN30('from36');
  check(
    'T020-L3-hold-E-through-quiet-files',
    masked.state.night30BarsCut === 1 && from36.state.night30BarsCut === 1,
    `masked cut=${masked.state.night30BarsCut} out=${masked.state.night30Outcome} · from36 cut=${from36.state.night30BarsCut}`
  );
  // Bấm E trong lúc Lặng phải được tính đúng 1 lần ngay tick đầu hết Lặng (cạnh lên không bị nuốt)
  const q = new SimSession(soloParams('ut_ren', 2032, 'm1'));
  jumpPhase(q, 'night30_m1');
  step(q, 1);
  const winTileOut = tileCenterPx({ x: 15, y: 9 });
  while (q.state.phaseElapsedMs < 33000) q.stepOnce();
  teleportPx(q, 'ut_ren', winTileOut.x + 12, winTileOut.y);
  step(q, 1);
  sendInput(q, { interact: true });
  while (q.state.phaseElapsedMs < 34900) q.stepOnce();
  const busyDuringQuiet = q.state.actors.ut_ren.busyActionId;
  step(q, 4);
  check(
    'T020-L3-press-in-quiet-starts-on-unlock',
    busyDuringQuiet === null && q.state.actors.ut_ren.busyActionId === 'file_bars',
    `quiet=${busyDuringQuiet} after=${q.state.actors.ut_ren.busyActionId}`
  );
  const qRep = replayRecording(q.getRecording());
  check('T020-L3-replay', qRep.matches);

  // T-020 / L5: lưu (qua bộ lưu thật) -> tải -> chơi tiếp = hash giống ván không ngắt (kịch bản audit7)
  const store = new Map<string, string>();
  const g = globalThis as unknown as { localStorage?: Storage };
  const prevLs = g.localStorage;
  g.localStorage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    key(i: number) { return [...store.keys()][i] ?? null; },
    getItem(k: string) { return store.has(k) ? store.get(k)! : null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) { store.set(k, v); },
  };
  try {
    const cases: Array<[string, NewGameParams, number]> = [
      ['full', fullParams('hai_lo', 555), 3300],
      ['m1', soloParams('ut_ren', 555, 'm1'), 3000],
    ];
    for (const [label, params, pre] of cases) {
      const a = new SimSession(params);
      for (let i = 0; i < pre; i++) {
        if (i % 50 === 0) {
          const k = i / 50;
          sendInput(a, { moveX: ((k % 3) - 1) as -1 | 0 | 1, moveY: (((k >> 1) % 3) - 1) as -1 | 0 | 1 });
        }
        a.stepOnce();
      }
      const finiteSentinel = a.state.enemies.every((e) => Number.isFinite(e.stuckCheckDist));
      const w = writeSaveSlot(1, a.state);
      const slot = inspectSaveSlot(1);
      const loaded = slot.status === 'ok' ? slot.record.payload : null;
      const b = loaded ? new SimSession(params, loaded) : null;
      let firstDiverge = -1;
      if (b) {
        for (let i = 0; i < 4000; i++) {
          a.stepOnce();
          b.stepOnce();
          if (stateHash(a.state) !== stateHash(b.state)) {
            firstDiverge = a.state.tick;
            break;
          }
        }
      }
      check(
        `T020-L5-save-load-continue-${label}`,
        w.ok && b !== null && finiteSentinel && firstDiverge === -1 && stateHash(a.state) === stateHash(b.state),
        `ok=${w.ok} finite=${finiteSentinel} diverge=${firstDiverge}`
      );
    }
    // Bản lưu cũ (Infinity đã thành null) được chuẩn hóa khi tải
    const old = new SimSession(fullParams('hai_lo', 556));
    step(old, 5);
    const raw = JSON.parse(JSON.stringify(old.state).replace(/"stuckCheckDist":\d+/g, '"stuckCheckDist":null'));
    const fixed = new SimSession(fullParams('hai_lo', 556), raw);
    check(
      'T020-L5-old-save-null-normalized',
      fixed.state.enemies.length > 0 && fixed.state.enemies.every((e) => e.stuckCheckDist === PATROL.stuckDistUnset)
    );
  } finally {
    g.localStorage = prevLs;
  }

  // T-024: log metrics ghi lựa chọn H3 + người nhận (critic 9.3)
  const h3Run = (actor: ActorId, seed: number, choice: 'a' | 'c') => {
    const s = makeM1(actor, seed);
    setClock(s, 19, 0);
    step(s, 2);
    s.enqueue({ type: 'h3_vote', playerId: LOCAL_PLAYER, choice });
    step(s, 420);
    return s;
  };
  const h3Ut = h3Run('ut_ren', 777, 'a');
  const h3Hl = h3Run('hai_lo', 778, 'a');
  const evUt = h3Ut.metrics.events.filter((e) => e.kind === 'h3_decision');
  const evHl = h3Hl.metrics.events.filter((e) => e.kind === 'h3_decision');
  check(
    'T024-H3-metric-logged-once',
    evUt.length === 1 &&
      evHl.length === 1 &&
      evUt[0].h3?.choice === h3Ut.state.h3State.winningChoice &&
      evUt[0].h3?.confessorActorId === h3Ut.state.h3Confessor &&
      evHl[0].h3?.confessorActorId === h3Hl.state.h3Confessor &&
      (evHl[0].h3?.confessorActorId !== 'hai_lo' || evHl[0].h3?.confessorPlayerId === LOCAL_PLAYER) &&
      evUt[0].h3?.humanActors.includes('ut_ren') === true,
    `ut=${JSON.stringify(evUt[0]?.h3)} hl=${JSON.stringify(evHl[0]?.h3)}`
  );
  const sumHl = summarizeH3Decisions(evHl);
  const sumBoth = summarizeH3Decisions([...evUt, ...evHl, ...evUt]);
  const hlNonCostlyA = evHl[0]?.h3?.choice === 'a' && evHl[0]?.h3?.confessorActorId !== 'ut_ren';
  check(
    'T024-H3-summary-70pct',
    sumHl.games === 1 &&
      sumHl.needsCostForA === hlNonCostlyA &&
      sumBoth.games === 3 &&
      sumBoth.aNonCostlyShare <= 1 / 3 + 1e-9 &&
      !sumBoth.needsCostForA,
    `hl=${JSON.stringify(sumHl)} both=${JSON.stringify(sumBoth)}`
  );

  // T-024 / W3: sau câu xác nhận, Ông Cả gõ nhịp bước dùng footstepTapDurationsMs; âm thanh phát đủ mọi lượt gõ
  const w3b = makeM1('hai_lo');
  setClock(w3b, 20, 0); step(w3b, 1);
  const knockIt = getLevel('m1').interactables.find((it) => it.kind === 'knock')!;
  const ksPx = tileCenterPx(knockIt.at);
  teleportPx(w3b, 'hai_lo', ksPx.x, ksPx.y); step(w3b, 1);
  w3b.enqueue({ type: 'w3_start', playerId: LOCAL_PLAYER }); step(w3b, 1);
  const part1Entries = w3b.state.knockState.recentWords.filter((e) => e.sender === 'ong_ca');
  const part1Taps = buildKnockPlayback(part1Entries);
  w3b.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, quickWord: 'Lính' }); step(w3b, 1);
  w3b.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, quickWord: 'Không' }); step(w3b, 1);
  w3b.enqueue({ type: 'knock_tap', playerId: LOCAL_PLAYER, quickWord: 'Mái' }); step(w3b, 2);
  const foot = w3b.state.knockState.recentWords.find((e) => e.label === W3_STORY.footstepLabel);
  const lastTick = foot?.tick ?? -1;
  const part2Entries = w3b.state.knockState.recentWords.filter((e) => e.sender === 'ong_ca' && e.tick === lastTick);
  const sched = buildKnockPlayback(part2Entries);
  const footTaps = sched.filter((t) => t.entry === foot);
  const footGaps = footTaps.slice(1).map((t, i) => t.offsetMs - footTaps[i].offsetMs);
  check(
    'T024-W3-footstep-rhythm-used',
    w3b.state.puzzlesSolved.W3 === true &&
      Boolean(foot) &&
      JSON.stringify(foot?.tapGapsMs) === JSON.stringify([...W3_STORY.footstepTapDurationsMs]) &&
      footTaps.length === W3_STORY.footstepPattern.length &&
      JSON.stringify(footGaps) === JSON.stringify(W3_STORY.footstepTapDurationsMs.slice(0, footTaps.length - 1)) &&
      part2Entries.length === 3 &&
      new Set(sched.map((t) => t.entry)).size === 3 &&
      part1Entries.length === 2 &&
      new Set(part1Taps.map((t) => t.entry)).size === 2,
    `foot=${JSON.stringify(foot)} gaps=${JSON.stringify(footGaps)} p2=${part2Entries.length} p1=${part1Entries.length} W3=${w3b.state.puzzlesSolved.W3}`
  );
  // T-030 Q1: phát lại nhiều từ phải giữ khoảng ngắt từ (≥ wordBreakMs) và ngắt câu (≥ sentenceBreakMs), GDD §5.5
  {
    const onsetGaps = (taps: { offsetMs: number }[]) => taps.slice(1).map((t, i) => t.offsetMs - taps[i].offsetMs);
    const coEntry = part2Entries.find((e) => e.words.join('|') === 'Có');
    const aiEntry = part2Entries.find((e) => e.words.join('|') === 'Ai|Đi|Đêm');
    const aiTaps = sched.filter((t) => t.entry === aiEntry);
    const aiGaps = onsetGaps(aiTaps);
    // "... .- ---": ranh giới từ sau tiếng thứ 3 và thứ 5
    const wordIdx = [2, 4];
    const wordGapsOk = wordIdx.every((i) => aiGaps[i] >= KNOCK_TIMING.wordBreakMs);
    const intraOk = aiGaps.every((g, i) => wordIdx.includes(i) || g < KNOCK_TIMING.wordBreakMs);
    const coLast = sched.filter((t) => t.entry === coEntry).pop();
    const sentenceGap = coLast && aiTaps[0] ? aiTaps[0].offsetMs - coLast.offsetMs : -1;
    // Câu gõ tổng hợp có dấu "/" trong rawPattern (hai câu trong một lượt)
    const synth = buildKnockPlayback([
      { sender: 'ong_ca', audioKey: 'cellar', words: ['Lính', 'Không', 'Mái'], rawPattern: '-.. -- / --.', tick: 0, fromTx: 0, fromTy: 0 },
    ]);
    const synthGaps = onsetGaps(synth);
    // Part 1 (W3): "Giờ · Đêm" rồi "Lính · Không · Mái" là 2 câu
    const p1Gaps = onsetGaps(part1Taps);
    const p1Boundary = part1Taps.findIndex((t) => t.entry === part1Entries[1]) - 1;
    check(
      'T030-Q1-knock-word-and-sentence-gaps',
      KNOCK_PLAYBACK.wordGapMs >= KNOCK_TIMING.wordBreakMs &&
        KNOCK_PLAYBACK.sentenceGapMs >= KNOCK_TIMING.sentenceBreakMs &&
        aiTaps.length === 8 &&
        wordGapsOk &&
        intraOk &&
        sentenceGap >= KNOCK_TIMING.sentenceBreakMs &&
        synth.length === 8 &&
        synthGaps[2] >= KNOCK_TIMING.wordBreakMs && synthGaps[2] < KNOCK_TIMING.sentenceBreakMs &&
        synthGaps[4] >= KNOCK_TIMING.sentenceBreakMs &&
        p1Boundary >= 0 && p1Gaps[p1Boundary] >= KNOCK_TIMING.sentenceBreakMs &&
        p1Gaps.filter((g) => g >= KNOCK_TIMING.wordBreakMs).length === 4,
      `ai=${JSON.stringify(aiGaps)} sent=${sentenceGap} synth=${JSON.stringify(synthGaps)} p1=${JSON.stringify(p1Gaps)}`
    );
  }
  // Bảng gõ hiện đủ 4/4 câu part1Frames theo thời gian và khi bấm
  const nFrames = W3_STORY.part1Frames.length;
  const seenAuto = new Set<number>();
  for (let t = 0; t < nFrames * W3_STORY.subtitleFrameMs; t += 500) seenAuto.add(w3SubtitleIndex(t, 0, nFrames, W3_STORY.subtitleFrameMs));
  const seenManual = new Set<number>();
  for (let k = 0; k < nFrames; k++) seenManual.add(w3SubtitleIndex(0, k, nFrames, W3_STORY.subtitleFrameMs));
  check('T024-W3-part1-all-4-frames', nFrames === 4 && seenAuto.size === 4 && seenManual.size === 4, `auto=${seenAuto.size} manual=${seenManual.size}`);

  // T-019: lời nhắc bật mic chỉ khi chơi đơn + cài đặt mới; không khi đã từ chối / online / bậc C
  check(
    'T019-solo-mic-prompt-rules',
    shouldShowSoloMicPrompt({ online: false, metersMic: true, consentAccepted: false, noMicMode: false }) &&
      !shouldShowSoloMicPrompt({ online: true, metersMic: true, consentAccepted: false, noMicMode: false }) &&
      !shouldShowSoloMicPrompt({ online: false, metersMic: false, consentAccepted: false, noMicMode: false }) &&
      !shouldShowSoloMicPrompt({ online: false, metersMic: true, consentAccepted: true, noMicMode: false }) &&
      !shouldShowSoloMicPrompt({ online: false, metersMic: true, consentAccepted: false, noMicMode: true }) &&
      describeMicError({ name: 'NotAllowedError', message: 'Permission denied' }).includes('từ chối') &&
      describeMicError({ name: 'NotFoundError' }).includes('không tìm thấy') &&
      // T-030 G3: lỗi lạ → câu tiếng Việt chung, không lộ nguyên văn tiếng Anh
      describeMicError({ name: 'NotSupportedError', message: 'Not supported' }).includes('không hỗ trợ') &&
      !describeMicError(new Error('Weird failure')).includes('Weird') &&
      describeMicError(new Error('Weird failure')).includes('micro'),
    'luật lời nhắc / thông báo lỗi mic'
  );

  // Phòng thủ lệnh trong sim (bổ sung T-018): input kẹp miền, whisper không phải chuỗi, ping tọa độ khổng lồ, đối chất
  const dz = makeM1('ti_sao', 4242);
  jumpPhase(dz, 'work_morning');
  step(dz, 1);
  dz.enqueue({
    type: 'input',
    playerId: LOCAL_PLAYER,
    input: { moveX: 50, moveY: Number.NaN, sneak: 'x', run: false, interact: 1 } as unknown as HeldInput,
  });
  step(dz, 1);
  const inp = dz.state.players[LOCAL_PLAYER].input;
  const inputClamped = inp.moveX === 1 && inp.moveY === 0 && inp.sneak === false && inp.interact === false;
  dz.enqueue({ type: 'whisper_text', playerId: LOCAL_PLAYER, text: 12345 as unknown as string });
  step(dz, 1);
  const whisperIgnored = dz.state.actors.ti_sao.textWhisperMs === 0;
  const t0 = Date.now();
  dz.enqueue({ type: 'send_ping', playerId: LOCAL_PLAYER, kind: 'attention', x: 1e12, y: -1e12 });
  dz.enqueue({ type: 'send_ping', playerId: LOCAL_PLAYER, kind: 'attention', x: Number.POSITIVE_INFINITY, y: 5 });
  step(dz, 1);
  const pingFast = Date.now() - t0 < 500 && dz.state.pings.length === 0;
  check(
    'T018-sim-defense-input-whisper-ping',
    inputClamped && whisperIgnored && pingFast,
    `input=${JSON.stringify(inp)} whisper=${whisperIgnored} ping=${pingFast}`
  );

  // applyConfrontChoice: online, người không cầm Hai Lò không được chọn thay Hai Lò
  const cf = new SimSession(fullParams('ti_sao', 5502));
  cf.state.mode = 'online';
  cf.state.confrontation.active = true;
  cf.state.confrontation.branch = 'A';
  cf.enqueue({ type: 'confront_choice', playerId: LOCAL_PLAYER, choice: 'confess' });
  step(cf, 1);
  const blockedOther = cf.state.confrontation.active === true && !cf.state.flags.bep_thu_nhan;
  switchActor(cf, 'hai_lo');
  step(cf, 1);
  cf.enqueue({ type: 'confront_choice', playerId: LOCAL_PLAYER, choice: 'confess' });
  step(cf, 1);
  const allowedHaiLo = (cf.state.confrontation.active as boolean) === false && cf.state.flags.bep_thu_nhan === true;
  check('T018-sim-defense-confront-hai-lo-only', blockedOther && allowedHaiLo, `blocked=${blockedOther} allowed=${allowedHaiLo} actor=${cf.state.players[LOCAL_PLAYER].actorId}`);
}

// ============================================================================
// 13. T-021 — Replay vàng M1a (docs/qa/replays/*.json): hồi quy tất định.
//   Hash cuối được CHỐT ở bảng dưới (và trong file). Đổi luật sim làm lệch hash -> ca này HỎNG:
//   xem lại thay đổi có cố ý không; nếu cố ý thì qa-tester ghi lại replay + cập nhật bảng (docs/qa/T-021.md).
//   Không replay nào được chứa lệnh `debug` (teleport/set/setClock/jumpPhase...).
// ============================================================================
{
  const goldenFiles = import.meta.glob<Recording>('../../docs/qa/replays/*.json', { eager: true, import: 'default' });
  const byName = new Map<string, Recording>();
  for (const [p, rec] of Object.entries(goldenFiles)) byName.set(p.slice(p.lastIndexOf('/') + 1), rec);
  type GoldenExpect = {
    file: string;
    hash: string;
    ticks: number;
    /** Ghi từ màn tiêu đề (Enter) bằng bàn phím thật: tham số phải đúng mặc định của TitleScene. */
    fromTitle: boolean;
    outcome: 'success' | 'timeout';
    escaped: ActorId[];
    extra: (st: ReturnType<typeof replayRecording>['state']) => boolean;
  };
  const GOLDEN: GoldenExpect[] = [
    {
      file: 'm1a-kb-title-escape.json',
      hash: 'f9797913',
      ticks: 2206,
      fromTitle: true,
      outcome: 'success',
      escaped: ['hai_lo', 'ti_sao'],
      // H3 bỏ phiếu c bằng chuột -> Cảnh giác 1; Út dũa thường (giữ E từ lúc "Lặng" — L3)
      extra: (st) => st.h3State.winningChoice === 'c' && st.canhGiac === 1 && st.actors.ut_ren.bag.includes('file') && !st.puzzlesSolved.P3,
    },
    {
      file: 'm1a-kb-title-wait.json',
      hash: 'cc023ada',
      ticks: 2589,
      fromTitle: true,
      outcome: 'timeout',
      escaped: [],
      // Chỉ bấm T: lỡ P3/P4/P5/W3, không kẹt, AI H3 = a (Út nhận)
      extra: (st) => !st.puzzlesSolved.P3 && !st.puzzlesSolved.P4 && !st.puzzlesSolved.W3 && st.night30BarsCut === 0 && st.h3Confessor === 'ut_ren',
    },
    {
      file: 'm1a-script-main-p3p4w3-success.json',
      // T-030 (qa 2026-12-11): 75746489 -> 1a379c33. Chỉ do dữ liệu nhịp bước Tư Kéo (G1) lưu trong
      // knockState.recentWords (tapGapsMs 90/90/90 -> 180/180/450/180/180, rawPattern '...' -> '......', label mới).
      // Trả 3 dòng footstep* trong puzzles.ts về cũ thì hash lại đúng 75746489; kết quả/mốc không đổi (docs/qa/T-030.md).
      // T-031 (qa 2026-12-11): 1a379c33 -> c4d44927. Chỉ do nhãn nhịp bước (W3_STORY.footstepLabel, L3) lưu trong
      // knockState.recentWords[].label. Trả riêng dòng footstepLabel về cũ thì hash lại đúng 1a379c33; kết quả/mốc không đổi (docs/qa/T-031.md).
      hash: 'c4d44927',
      ticks: 6785,
      fromTitle: false,
      outcome: 'success',
      escaped: ['hai_lo', 'ti_sao'],
      extra: (st) => Boolean(st.puzzlesSolved.P3 && st.puzzlesSolved.P4 && st.puzzlesSolved.P5 && st.puzzlesSolved.W3) && st.canhGiac === 0,
    },
    {
      file: 'm1a-script-file-dull-success.json',
      hash: '62549175',
      ticks: 5404,
      fromTitle: false,
      outcome: 'success',
      escaped: ['hai_lo', 'ti_sao'],
      // Ca chống kẹt A: lộ kế hoạch -> dũa cùn 40 s vẫn thoát
      extra: (st) => st.actors.ut_ren.bag.includes('file_dull') && st.flags.lo_ke_hoach === true,
    },
  ];
  check('T021-golden-count', byName.size === GOLDEN.length, `files=${[...byName.keys()].join(',')}`);
  for (const g of GOLDEN) {
    const rec = byName.get(g.file);
    if (!rec) {
      check(`T021-golden-${g.file}`, false, 'thiếu file');
      continue;
    }
    const debugCmds = rec.commands.filter((c) => c.type === 'debug').length;
    const r = replayRecording(rec);
    const st = r.state;
    const paramsOk =
      rec.params.levelId === 'm1' &&
      rec.params.mode === 'solo' &&
      (!g.fromTitle || (rec.params.seed === 2026 && rec.params.mainActor === 'ut_ren' && rec.params.earsOn === true));
    const escOk = JSON.stringify([...st.night30EscapedActors].sort()) === JSON.stringify([...g.escaped].sort());
    check(
      `T021-golden-${g.file}`,
      rec.finalHash === g.hash &&
        rec.ticks === g.ticks &&
        r.hash === g.hash &&
        r.matches &&
        debugCmds === 0 &&
        paramsOk &&
        st.phase === 'night30_m1' &&
        st.night30Finished &&
        st.night30Outcome === g.outcome &&
        escOk &&
        g.extra(st),
      `hash=${r.hash} (chốt ${g.hash}, file ${rec.finalHash}) ticks=${rec.ticks} debug=${debugCmds} params=${paramsOk} ` +
        `phase=${st.phase} fin=${st.night30Finished} out=${st.night30Outcome} esc=${st.night30EscapedActors.join('+')} extra=${g.extra(st)}`
    );
  }
}

console.log(`sim:test kết thúc — ĐẠT ${passed}/${passed + failed}, THẤT BẠI ${failed}`);
if (failed > 0) {
  throw new Error(`sim:test thất bại ${failed} ca kiểm thử`);
}
