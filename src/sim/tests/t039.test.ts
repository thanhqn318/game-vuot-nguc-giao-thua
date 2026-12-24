import { CHARACTERS, FOOT_HITBOX, KHAI_SKILL, KHAI_SKILL_TEXT, VAT_NGA, VAT_NGA_TEXT } from '../../data/characters';
import { W4_STORY } from '../../data/puzzles';
import { KHAI_BUBBLES, M2_HINTS, NIGHT30_FULL_LINES, NPC_LINES_M2, SUSPECT_INFO } from '../../data/storyFull';
import { SUSPICION } from '../../data/suspicion';
import { onNewDayStartFull } from '../full/day';
import { canVatNgaNow, getPuzzleHintLevel, isW4Open } from '../full/khai';
import { getInteractPrompt } from '../interact';
import { getLevel, rectHitsSolid, tileCenterPx } from '../level';
import { summarizeVatNga } from '../metrics';
import { SimSession } from '../session';
import { fullParams, LOCAL_PLAYER, NewGameParams } from '../state';
import { sendPlayerCommand, setHeld } from '../tools/scenario';
import { ActorId, EnemyState, PlayerId } from '../types';
import { canSee } from '../vision';
import { getActorZone, isDoingForbiddenAction } from '../zones';
import { check, jumpPhase, setClock, setPath, step, teleport, teleportPx } from './harness';

/**
 * T-039 — Kỹ năng Khải (Ăn nói / Giải thích giúp / Đọc & viết / Gợi ý), Vật ngã của Hai Lò, cờ `co_nguoi_bi_thuong`.
 * Spec M2 T-039 #1–#7, D10, D14; GDD v1.9 §3.1, §4.2, §5.5, §7.3.
 *
 * Hành vi được kiểm luôn xảy ra qua LỆNH NGƯỜI CHƠI (`skill`, `skill_release`, `input`, `switch_actor`, `voice_level`) —
 * mọi lệnh đó đi qua `sendPlayerCommand` (= `validateGuestCommand`, như máy khách online). Lệnh `debug` (teleport, setClock,
 * jumpPhase, setPath) chỉ dùng để DỰNG tiền điều kiện (spec M2 §0).
 */
export const title = 'T-039 kỹ năng Khải, Vật ngã, cờ bị thương';

const P = LOCAL_PLAYER;

/* ---------------- helper ---------------- */

function enemyBy(s: SimSession, pred: (e: EnemyState) => boolean, what: string): EnemyState {
  const e = s.state.enemies.find(pred);
  if (!e) throw new Error(`t039: không thấy lính ${what}`);
  return e;
}
const byUid = (uid: string) => (e: EnemyState) => e.uid === uid;

function enemyIndex(s: SimSession, uid: string): number {
  const i = s.state.enemies.findIndex((e) => e.uid === uid);
  if (i < 0) throw new Error(`t039: không thấy lính ${uid}`);
  return i;
}

function freeAt(s: SimSession, x: number, y: number): boolean {
  const lv = getLevel(s.state.levelId);
  return !rectHitsSolid(lv, s.state, x - FOOT_HITBOX.w / 2, y - FOOT_HITBOX.h / 2, FOOT_HITBOX.w, FOOT_HITBOX.h, false);
}

/** Dịch chuyển (debug — tiền điều kiện) `actorId` tới điểm cách (cx, cy) đúng `dist` px theo góc đầu tiên không vướng tường. */
function placeAround(
  s: SimSession,
  actorId: ActorId,
  cx: number,
  cy: number,
  dist: number,
  anglesDeg: number[]
): { x: number; y: number; angleDeg: number } {
  for (const a of anglesDeg) {
    const r = (a * Math.PI) / 180;
    const x = cx + Math.cos(r) * dist;
    const y = cy + Math.sin(r) * dist;
    if (freeAt(s, x, y)) {
      teleportPx(s, actorId, x, y);
      return { x, y, angleDeg: a };
    }
  }
  throw new Error(`t039: không có chỗ trống cách (${cx},${cy}) ${dist} px`);
}

/**
 * Tiền điều kiện: lính / nghi phạm ĐANG ĐI (tuần, nghi phạm, Bảy Thận) khác `keepUid` mà ở trong 96 px quanh lính mục tiêu
 * thì dời sang bếp (60,30) — để ca Ăn nói chỉ có đúng một mục tiêu trong tầm, không phụ thuộc lộ trình tuần của ngày.
 */
function parkMoversAround(s: SimSession, keepUid: string): void {
  const keep = enemyBy(s, byUid(keepUid), keepUid);
  const far = tileCenterPx({ x: 60, y: 30 });
  s.state.enemies.forEach((e, i) => {
    if (e.uid === keepUid || e.kind === 'guard_post' || e.kind === 'clerk' || e.kind === 'searchlight') return;
    if (dist(e, keep) > 96) return;
    setPath(s, `enemies.${i}.x`, far.x);
    setPath(s, `enemies.${i}.y`, far.y);
  });
}

function pressQ(s: SimSession, playerId: PlayerId = P): void {
  sendPlayerCommand(s, { type: 'skill', playerId });
}
function releaseQ(s: SimSession, playerId: PlayerId = P, cancel = false): void {
  sendPlayerCommand(s, cancel ? { type: 'skill_release', playerId, cancel: true } : { type: 'skill_release', playerId });
}
/** Chạm Q: bấm, giữ `heldTicks` tick (50 ms), nhả. Lệnh nhả áp ở tick thứ heldTicks+1 → đã giữ heldTicks × 50 ms. */
function tapQ(s: SimSession, heldTicks = 2, playerId: PlayerId = P): void {
  pressQ(s, playerId);
  step(s, heldTicks);
  releaseQ(s, playerId);
  step(s, 1);
}
/** Giữ E `ms` rồi nhả (như holdInteract của scenario, có playerId). */
function holdE(s: SimSession, ms: number, playerId: PlayerId = P): void {
  setHeld(s, { interact: true }, playerId);
  step(s, Math.ceil(ms / 50));
  setHeld(s, {}, playerId);
  step(s, 1);
}
/** Các góc (độ, tính từ lính) nằm SAU LƯNG lính đang nhìn hướng `facingDeg` (lệch > 90° so với hướng nhìn). */
function behindAngles(facingDeg: number): number[] {
  return [0, 20, -20, 40, -40, 60, -60, 75, -75].map((d) => facingDeg + 180 + d);
}
function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function dirFromAngle(a: number): { moveX: -1 | 0 | 1; moveY: -1 | 0 | 1 } {
  const r = (a * Math.PI) / 180;
  const cx = Math.cos(r);
  const cy = Math.sin(r);
  return { moveX: cx > 0.5 ? 1 : cx < -0.5 ? -1 : 0, moveY: cy > 0.5 ? 1 : cy < -0.5 ? -1 : 0 };
}

/** Ván full, nhân vật chính `actor`, ngày 27 lao động sáng (Khải: xưởng là khu hợp lệ). */
function day27Morning(actor: ActorId, seed: number): SimSession {
  const s = new SimSession(fullParams(actor, seed));
  jumpPhase(s, 'work_morning');
  step(s, 2);
  return s;
}

/** Ván full ở đêm 30 (giây đêm ≈ 0,1: chưa có pháo, gác hành lang chưa xoay hướng). */
function night30(actor: ActorId, seed: number): SimSession {
  const s = new SimSession(fullParams(actor, seed));
  jumpPhase(s, 'night30');
  step(s, 2);
  return s;
}

export function run(): void {
  runTalk();
  runExplain();
  runWrite();
  runHints();
  runVatNga();
  runCaughtFlag();
  runKhaiPlayable();
}

/* ================= #1 Ăn nói (chạm Q, D10) ================= */

function runTalk(): void {
  // ---- (a) chạm Q với gác bàn rèn ở 20 px → Ăn nói; nón + khóe mắt tắt; lượt Giải thích không đổi ----
  {
    const s = day27Morning('thay_khai', 3901);
    parkMoversAround(s, 'g_k2_banren');
    const g0 = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    const pl = placeAround(s, 'thay_khai', g0.x, g0.y, 20, [180, 90, 0, 270]);
    step(s, 1);
    const explainBefore = s.state.khaiExplainUsedToday;
    tapQ(s);
    const g = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    const khai = s.state.actors.thay_khai;
    const seesNow = canSee(s.state, g, 'thay_khai');
    step(s, 10);
    const g2 = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    check(
      'T039-1a-tap-20px-an-noi',
      g.alertState === 'chatted' &&
        g.talkedBy === 'thay_khai' &&
        khai.talkingTo === g.uid &&
        g.bubble?.text === KHAI_SKILL_TEXT.guardStalled[0] &&
        s.state.khaiExplainUsedToday === explainBefore &&
        !seesNow &&
        g2.alertState === 'chatted' &&
        !g2.sight.thay_khai.seen &&
        g2.peripheralExposure.thay_khai === 0,
      `alert=${g.alertState} by=${g.talkedBy} talkingTo=${khai.talkingTo} sees=${seesNow} d=${dist(pl, g0).toFixed(1)} bubble=${g.bubble?.text}`
    );

    // ---- Khải rời > 32 px (đi bộ bằng phím) → hết Ăn nói, hồi 10 000 ms bắt đầu từ lúc đó ----
    // Bước mô phỏng xét khoảng cách ở ĐẦU tick (vị trí cuối tick trước) → so với khoảng cách cuối tick trước đó.
    const away = dirFromAngle(pl.angleDeg);
    setHeld(s, away);
    const dists: number[] = [];
    let endDist = -1;
    let lastTalkDist = -1;
    for (let i = 0; i < 80; i++) {
      step(s, 1);
      const k = s.state.actors.thay_khai;
      const gg = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
      if (k.talkingTo === undefined) {
        endDist = dists[dists.length - 1] ?? -1; // khoảng cách lúc bị xét là hết
        lastTalkDist = dists[dists.length - 2] ?? -1; // lần xét trước: còn nói
        break;
      }
      dists.push(dist(k, gg));
    }
    setHeld(s, {});
    step(s, 1);
    const gEnd = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    const cdAfter = s.state.actors.thay_khai.skillCooldownMs;
    check(
      'T039-1-ends-when-khai-leaves-32px',
      endDist > KHAI_SKILL.talkBreakPx &&
        lastTalkDist <= KHAI_SKILL.talkBreakPx + 1e-6 &&
        gEnd.alertState !== 'chatted' &&
        gEnd.talkedBy === undefined &&
        cdAfter > CHARACTERS.thay_khai.skillCooldownMs - 200 &&
        cdAfter <= CHARACTERS.thay_khai.skillCooldownMs,
      `endDist=${endDist.toFixed(1)} lastTalk=${lastTalkDist.toFixed(1)} alert=${gEnd.alertState} cd=${cdAfter}`
    );

    // ---- (c) có mục tiêu ≤ 24 px nhưng Ăn nói đang hồi → "Chưa nói tiếp được. Còn n giây.", không gì khác ----
    parkMoversAround(s, 'g_k2_banren');
    placeAround(s, 'thay_khai', gEnd.x, gEnd.y, 20, [pl.angleDeg]);
    step(s, 1);
    const cdBeforeTap = s.state.actors.thay_khai.skillCooldownMs;
    const explainBefore2 = s.state.khaiExplainUsedToday;
    tapQ(s);
    const gC = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    const k2 = s.state.actors.thay_khai;
    // Lệnh nhả áp ở tick thứ 3 sau lúc đọc hồi → còn lại cdBeforeTap − 150 ms.
    const expectN = Math.ceil((cdBeforeTap - 150) / 1000);
    check(
      'T039-1c-cooldown-bubble-no-effect',
      k2.bubble?.text === KHAI_BUBBLES.talkCooldown.replace('[n]', String(expectN)) &&
        gC.alertState !== 'chatted' &&
        k2.talkingTo === undefined &&
        k2.qHoldMs === undefined &&
        s.state.khaiExplainUsedToday === explainBefore2,
      `bubble=${k2.bubble?.text} expectN=${expectN} alert=${gC.alertState}`
    );
  }

  // ---- (b) không có mục tiêu ≤ 24 px → "Không có ai để nói chuyện.", không tốn gì ----
  {
    const s = day27Morning('thay_khai', 3902);
    teleport(s, 'thay_khai', 12, 16); // trong buồng nam, không lính nào trong 24 px
    step(s, 1);
    tapQ(s);
    const k = s.state.actors.thay_khai;
    check(
      'T039-1b-no-target-bubble',
      k.bubble?.text === KHAI_BUBBLES.noTalkTarget &&
        k.talkingTo === undefined &&
        k.skillCooldownMs === 0 &&
        !s.state.khaiExplainUsedToday &&
        !s.state.enemies.some((e) => e.alertState === 'chatted'),
      `bubble=${k.bubble?.text} cd=${k.skillCooldownMs}`
    );
  }

  // ---- (d) đứng cách 26 px, chạm Q → không Ăn nói, lượt Giải thích không đổi ----
  {
    const s = day27Morning('thay_khai', 3903);
    parkMoversAround(s, 'g_k2_banren');
    const g0 = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    placeAround(s, 'thay_khai', g0.x, g0.y, 26, [180, 90, 0, 270]);
    step(s, 1);
    tapQ(s);
    const g = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    const k = s.state.actors.thay_khai;
    check(
      'T039-1d-26px-no-talk',
      g.alertState !== 'chatted' &&
        k.talkingTo === undefined &&
        k.bubble?.text === KHAI_BUBBLES.noTalkTarget &&
        !s.state.khaiExplainUsedToday &&
        k.skillCooldownMs === 0,
      `alert=${g.alertState} d=${dist(k, g).toFixed(1)} bubble=${k.bubble?.text} talkingTo=${k.talkingTo}`
    );
  }

  // ---- hết 12 000 ms thì thôi; lính đứng yên trong lúc nói (lính tuần) ----
  {
    const s = day27Morning('thay_khai', 3904);
    const g0 = enemyBy(s, (e) => e.kind === 'guard_patrol' && e.area === 'K2', 'lính tuần K2');
    placeAround(s, 'thay_khai', g0.x, g0.y, 12, [180, 0, 90, 270, 135, 45, 225, 315]);
    step(s, 1);
    tapQ(s);
    const g1 = enemyBy(s, byUid(g0.uid), g0.uid);
    const pos1 = { x: g1.x, y: g1.y };
    const chattedAtStart = g1.alertState === 'chatted';
    step(s, 236);
    const g2 = enemyBy(s, byUid(g0.uid), g0.uid);
    const stillChatted = g2.alertState === 'chatted';
    const stood = dist(g2, pos1) < 1e-6;
    step(s, 5);
    const g3 = enemyBy(s, byUid(g0.uid), g0.uid);
    check(
      'T039-1-patrol-stands-12s',
      chattedAtStart && stillChatted && stood && g3.alertState !== 'chatted' && s.state.actors.thay_khai.talkingTo === undefined,
      `start=${chattedAtStart} at236=${stillChatted} stood=${stood} after=${g3.alertState}`
    );
  }

  // ---- Cai Hứa chỉ nghe 6000 ms (kind đặt bằng debug, tiền điều kiện) ----
  {
    const s = day27Morning('thay_khai', 3905);
    parkMoversAround(s, 'g_k2_banren');
    setPath(s, `enemies.${enemyIndex(s, 'g_k2_banren')}.kind`, 'cai_hua');
    step(s, 1);
    const ch = () => enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    placeAround(s, 'thay_khai', ch().x, ch().y, 20, [180, 90, 0, 270]);
    step(s, 1);
    tapQ(s);
    const g1 = ch();
    const ok1 = g1.kind === 'cai_hua' && g1.alertState === 'chatted' && g1.bubble?.text === NPC_LINES_M2.caiHua.stalled[0];
    step(s, 116);
    const mid = ch().alertState === 'chatted';
    step(s, 5);
    check(
      'T039-1-cai-hua-6s',
      ok1 && mid && ch().alertState !== 'chatted',
      `start=${g1.alertState} bubble=${g1.bubble?.text} mid=${mid} end=${ch().alertState}`
    );
  }

  // ---- nghi phạm: Ăn nói được, `talkedBy` đọc được từ ngoài (T-045 dùng), câu riêng của nghi phạm ----
  {
    const s = day27Morning('thay_khai', 3906);
    const sus0 = enemyBy(s, (e) => e.kind === 'suspect' && e.suspectId === s.state.chiDiemId, 'kẻ chỉ điểm');
    placeAround(s, 'thay_khai', sus0.x, sus0.y, 12, [180, 0, 90, 270, 135, 45, 225, 315]);
    step(s, 1);
    tapQ(s);
    const sus = enemyBy(s, byUid(sus0.uid), sus0.uid);
    check(
      'T039-1-suspect-talkedBy',
      sus.alertState === 'chatted' &&
        sus.talkedBy === 'thay_khai' &&
        !!sus.suspectId &&
        sus.bubble?.text === SUSPECT_INFO[sus.suspectId].stalledLines[0],
      `alert=${sus.alertState} by=${sus.talkedBy} bubble=${sus.bubble?.text}`
    );
  }

  // ---- không nghe: Khải nói V3 sát lính — đang Ăn nói thì lính không phản ứng (đối chứng: không Ăn nói thì có) ----
  {
    const ctrl = day27Morning('thay_khai', 3907);
    parkMoversAround(ctrl, 'g_k2_banren');
    const c0 = enemyBy(ctrl, byUid('g_k2_banren'), 'g_k2_banren');
    placeAround(ctrl, 'thay_khai', c0.x, c0.y, 20, [180, 90, 0, 270]);
    step(ctrl, 1);
    sendPlayerCommand(ctrl, { type: 'voice_level', playerId: P, level: 3 });
    step(ctrl, 2);
    const cg = enemyBy(ctrl, byUid('g_k2_banren'), 'g_k2_banren');
    const ctrlReacted = cg.alertState === 'pause' || cg.bubble?.text === '!' || cg.bubble?.text === 'Im!';

    const s = day27Morning('thay_khai', 3907);
    parkMoversAround(s, 'g_k2_banren');
    const g0 = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    placeAround(s, 'thay_khai', g0.x, g0.y, 20, [180, 90, 0, 270]);
    step(s, 1);
    tapQ(s);
    sendPlayerCommand(s, { type: 'voice_level', playerId: P, level: 3 });
    step(s, 4);
    const g = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    sendPlayerCommand(s, { type: 'voice_level', playerId: P, level: 0 });
    step(s, 1);
    check(
      'T039-1-target-does-not-hear',
      ctrlReacted && g.alertState === 'chatted' && g.bubble?.text === KHAI_SKILL_TEXT.guardStalled[0],
      `ctrl=${cg.alertState}/${cg.bubble?.text} talk=${g.alertState}/${g.bubble?.text}`
    );
  }

  // ---- Khải đang nói không bị tính là ở nơi khả nghi (hành lang buồng, ngày 27 lao động sáng) ----
  {
    const s = day27Morning('thay_khai', 3908);
    const g0 = enemyBy(s, byUid('g_k1_hl'), 'g_k1_hl');
    const behind = g0.angleDeg + 180;
    const pl = placeAround(s, 'thay_khai', g0.x, g0.y, 20, [behind, behind + 30, behind - 30, 90, 270]);
    step(s, 1);
    const k0 = s.state.actors.thay_khai;
    const zoneBefore = getActorZone(s.state, k0.x, k0.y, 'thay_khai').kind;
    tapQ(s);
    const susStart = s.state.actors.thay_khai.suspicion;
    const zoneTalk = getActorZone(s.state, s.state.actors.thay_khai.x, s.state.actors.thay_khai.y, 'thay_khai').kind;
    step(s, 20);
    const susAfter = s.state.actors.thay_khai.suspicion;
    const stillTalking = s.state.actors.thay_khai.talkingTo !== undefined;
    // kết thúc bằng cách đi xa (phím di chuyển thật)
    setHeld(s, dirFromAngle(pl.angleDeg));
    for (let i = 0; i < 60 && s.state.actors.thay_khai.talkingTo !== undefined; i++) step(s, 1);
    setHeld(s, {});
    step(s, 1);
    const k = s.state.actors.thay_khai;
    const zoneAfter = getActorZone(s.state, k.x, k.y, 'thay_khai').kind;
    check(
      'T039-1-khai-not-suspicious-while-talking',
      zoneBefore === 'suspicious' && zoneTalk === 'valid' && stillTalking && susAfter === susStart && zoneAfter === 'suspicious',
      `before=${zoneBefore} talk=${zoneTalk} after=${zoneAfter} sus ${susStart}→${susAfter}`
    );
  }

  // ---- không dùng khi điểm danh; nhả kiểu "hủy" (mở chat) không tính là chạm ----
  {
    const s = new SimSession(fullParams('thay_khai', 3909)); // 5:30 ngày 27: điểm danh
    const g0 = enemyBy(s, (e) => e.kind === 'guard_patrol' && e.area === 'K1', 'lính tuần K1');
    placeAround(s, 'thay_khai', g0.x, g0.y, 12, [180, 0, 90, 270, 135, 45, 225, 315]);
    step(s, 1);
    tapQ(s);
    const rollcallNoTalk = s.state.phase === 'rollcall_morning' && !s.state.enemies.some((e) => e.alertState === 'chatted');

    const c = day27Morning('thay_khai', 3910);
    parkMoversAround(c, 'g_k2_banren');
    const cg = enemyBy(c, byUid('g_k2_banren'), 'g_k2_banren');
    placeAround(c, 'thay_khai', cg.x, cg.y, 20, [180, 90, 0, 270]);
    step(c, 1);
    pressQ(c);
    step(c, 2);
    releaseQ(c, P, true);
    step(c, 1);
    const cancelNoTalk = !c.state.enemies.some((e) => e.alertState === 'chatted') && c.state.actors.thay_khai.qHoldMs === undefined;
    check('T039-1-locked-rollcall-and-cancel', rollcallNoTalk && cancelNoTalk, `rollcall=${rollcallNoTalk} cancel=${cancelNoTalk}`);
  }
}

/* ================= #2 Giải thích giúp (giữ Q 800 ms, D10) ================= */

/** Khải ở xưởng (50,21); đặt đồng đội theo độ lệch px và Nghi ngờ. Đồng đội là AI "Theo lịch" nên đứng yên trong giai đoạn. */
function explainSetup(
  seed: number,
  mates: Partial<Record<ActorId, { dx: number; dy: number; sus: number }>>,
  khaiAt: { x: number; y: number } = { x: 50, y: 21 }
): SimSession {
  const s = day27Morning('thay_khai', seed);
  const k = tileCenterPx(khaiAt);
  teleportPx(s, 'thay_khai', k.x, k.y);
  for (const id of ['ti_sao', 'hai_lo', 'ut_ren'] as ActorId[]) {
    const m = mates[id];
    if (m) {
      teleportPx(s, id, k.x + m.dx, k.y + m.dy);
      setPath(s, `actors.${id}.suspicion`, m.sus);
    } else {
      teleport(s, id, 28, 28); // sân trong, xa Khải
      setPath(s, `actors.${id}.suspicion`, 0);
    }
  }
  step(s, 1);
  return s;
}

function runExplain(): void {
  // ---- giữ đủ 800 ms → người Nghi ngờ cao nhất trong 48 px −30; Khải +10 gắn bó; thanh hiện từ 300 ms; có lính gần vẫn dùng ----
  {
    const s = explainSetup(3921, {
      ti_sao: { dx: 12, dy: 0, sus: 50 },
      hai_lo: { dx: -12, dy: 0, sus: 30 },
      ut_ren: { dx: 60, dy: 0, sus: 60 }, // ngoài 48 px
    });
    const gan0 = s.state.actors.thay_khai.ganBo;
    pressQ(s);
    step(s, 5);
    const at250 = s.state.actors.thay_khai.qHoldMs ?? -1;
    step(s, 2);
    const at350 = s.state.actors.thay_khai.qHoldMs ?? -1;
    step(s, 8);
    const at750NotYet = !s.state.khaiExplainUsedToday && s.state.actors.ti_sao.suspicion === 50;
    step(s, 1);
    releaseQ(s);
    step(s, 1);
    const st = s.state;
    check(
      'T039-2-hold-800-explain',
      at250 === 250 &&
        at250 < KHAI_SKILL.tapMaxMs &&
        at350 >= KHAI_SKILL.tapMaxMs &&
        at750NotYet &&
        st.khaiExplainUsedToday &&
        st.actors.ti_sao.suspicion === 50 + SUSPICION.khaiExplain &&
        st.actors.hai_lo.suspicion === 30 &&
        st.actors.ut_ren.suspicion === 60 &&
        st.actors.thay_khai.ganBo === gan0 + KHAI_SKILL.shelterGanBo &&
        st.actors.thay_khai.talkingTo === undefined,
      `q250=${at250} q350=${at350} notYet=${at750NotYet} used=${st.khaiExplainUsedToday} ti=${st.actors.ti_sao.suspicion} gan=${gan0}→${st.actors.thay_khai.ganBo}`
    );

    // ---- 1 lần/ngày: giữ lần nữa → bong bóng, không ai đổi; sang ngày mới (5:30) đặt lại ----
    pressQ(s);
    step(s, 17);
    releaseQ(s);
    step(s, 1);
    const usedBubble = s.state.actors.thay_khai.bubble?.text === KHAI_SKILL_TEXT.explainUsedToday && s.state.actors.hai_lo.suspicion === 30;
    onNewDayStartFull(s.state, 28);
    check('T039-2-once-per-day-reset-0530', usedBubble && !s.state.khaiExplainUsedToday, `bubble=${s.state.actors.thay_khai.bubble?.text}`);
  }

  // ---- giữ có lính Ăn nói được trong 24 px vẫn ra Giải thích giúp (không Ăn nói); cách 300–800 ms là hủy ----
  {
    const s = day27Morning('thay_khai', 3922);
    parkMoversAround(s, 'g_k2_banren');
    const g = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    const pl = placeAround(s, 'thay_khai', g.x, g.y, 20, [180, 90, 0, 270]);
    teleportPx(s, 'ti_sao', pl.x, pl.y + (freeAt(s, pl.x, pl.y + 14) ? 14 : -14));
    setPath(s, 'actors.ti_sao.suspicion', 40);
    step(s, 1);
    pressQ(s);
    step(s, 10); // 500 ms
    releaseQ(s);
    step(s, 1);
    const cancelled = !s.state.khaiExplainUsedToday && s.state.actors.ti_sao.suspicion === 40 && !s.state.enemies.some((e) => e.alertState === 'chatted');
    pressQ(s);
    step(s, 16);
    releaseQ(s);
    step(s, 1);
    const explained = s.state.khaiExplainUsedToday && s.state.actors.ti_sao.suspicion === 10 && !s.state.enemies.some((e) => e.alertState === 'chatted');
    check('T039-2-cancel-300-800-and-guard-near', cancelled && explained, `cancel=${cancelled} explained=${explained}`);
  }

  // ---- hòa Nghi ngờ → người gần Khải nhất ----
  {
    const s = explainSetup(3923, { ti_sao: { dx: 30, dy: 0, sus: 40 }, ut_ren: { dx: 0, dy: 15, sus: 40 } });
    pressQ(s);
    step(s, 16);
    releaseQ(s);
    step(s, 1);
    check(
      'T039-2-tie-nearest',
      s.state.actors.ut_ren.suspicion === 10 && s.state.actors.ti_sao.suspicion === 40,
      `ut=${s.state.actors.ut_ren.suspicion} ti=${s.state.actors.ti_sao.suspicion}`
    );
  }

  // ---- hòa cả khoảng cách → thứ tự Tí, Hai Lò, Út ----
  {
    const s = explainSetup(3924, {
      ut_ren: { dx: 0, dy: 20, sus: 40 },
      hai_lo: { dx: -20, dy: 0, sus: 40 },
      ti_sao: { dx: 20, dy: 0, sus: 40 },
    });
    pressQ(s);
    step(s, 16);
    releaseQ(s);
    step(s, 1);
    const a = s.state.actors;
    check(
      'T039-2-tie-order-ti-hailo-ut',
      a.ti_sao.suspicion === 10 && a.hai_lo.suspicion === 40 && a.ut_ren.suspicion === 40,
      `ti=${a.ti_sao.suspicion} hl=${a.hai_lo.suspicion} ut=${a.ut_ren.suspicion}`
    );
  }

  // ---- không ai trong 48 px có Nghi ngờ > 0 (Khải tự có 20 — không tính chính mình) → bong bóng, không tốn lượt; kẹp ở 0 ----
  {
    const s = explainSetup(3925, { ti_sao: { dx: 12, dy: 0, sus: 0 }, hai_lo: { dx: 70, dy: 0, sus: 80 } });
    const selfSus = s.state.actors.thay_khai.suspicion;
    pressQ(s);
    step(s, 16);
    releaseQ(s);
    step(s, 1);
    const noOne = s.state.actors.thay_khai.bubble?.text === KHAI_BUBBLES.explainNoTarget && !s.state.khaiExplainUsedToday;
    const selfSame = s.state.actors.thay_khai.suspicion === selfSus && selfSus > 0;
    // kẹp ở 0
    setPath(s, 'actors.ti_sao.suspicion', 12);
    step(s, 1);
    pressQ(s);
    step(s, 16);
    releaseQ(s);
    step(s, 1);
    check(
      'T039-2-no-target-not-self-clamp0',
      noOne && selfSame && s.state.actors.ti_sao.suspicion === 0 && s.state.khaiExplainUsedToday,
      `noOne=${noOne} self=${selfSus} ti=${s.state.actors.ti_sao.suspicion}`
    );
  }

  // ---- không dùng khi Khải ở hầm ----
  {
    const s = explainSetup(3926, { ti_sao: { dx: 12, dy: 0, sus: 50 } });
    setPath(s, 'actors.thay_khai.inCellar', true);
    step(s, 1);
    pressQ(s);
    step(s, 17);
    releaseQ(s);
    step(s, 1);
    check(
      'T039-2-not-in-cellar',
      !s.state.khaiExplainUsedToday && s.state.actors.ti_sao.suspicion === 50 && s.state.actors.thay_khai.qHoldMs === undefined,
      `used=${s.state.khaiExplainUsedToday}`
    );
  }
}

/* ================= #3 Đọc & viết (giữ E ở bàn) ================= */

/** Tối 27 (buồng nam hợp lệ), Khải đứng ở bàn viết buồng nam (12,15). */
function writeSetup(seed: number, tiNear: boolean): SimSession {
  const s = new SimSession(fullParams('thay_khai', seed));
  setClock(s, 19, 30);
  step(s, 1);
  teleport(s, 'thay_khai', 12, 15);
  if (tiNear) teleport(s, 'ti_sao', 13, 16);
  else teleport(s, 'ti_sao', 30, 25);
  teleport(s, 'hai_lo', 30, 26);
  teleport(s, 'ut_ren', 9, 28);
  step(s, 1);
  return s;
}

function runWrite(): void {
  // ---- thư cho mạ: 5000 ms, cần người giữ letter_blank ≤ 48 px; thả là hủy, không cộng dồn ----
  {
    const s = writeSetup(3931, true);
    const label = getInteractPrompt(s.state, s.state.actors.thay_khai)?.label;
    holdE(s, 4800);
    const notAt4800 = s.state.actors.ti_sao.storyItems.includes('letter_blank');
    holdE(s, 3000);
    const notAfterSecond = s.state.actors.ti_sao.storyItems.includes('letter_blank');
    const progAfter = s.state.actors.thay_khai.busyProgressMs;
    holdE(s, 5000);
    const done = s.state.actors.ti_sao.storyItems.includes('letter_written') && !s.state.actors.ti_sao.storyItems.includes('letter_blank');
    check(
      'T039-3-letter-5000-release-cancels',
      label === KHAI_SKILL_TEXT.writeLabels.letter && notAt4800 && notAfterSecond && progAfter === 0 && done,
      `label=${label} 4800=${notAt4800} 2nd=${notAfterSecond} done=${done}`
    );
  }

  // ---- người giữ giấy đi xa > 48 px giữa lúc viết → hủy ----
  {
    const s = writeSetup(3932, true);
    setHeld(s, { interact: true });
    step(s, 40);
    const writing = s.state.actors.thay_khai.busyActionId === 'write_letter';
    teleport(s, 'ti_sao', 30, 25);
    step(s, 2);
    const cancelled = s.state.actors.thay_khai.busyActionId === null;
    const bubbleText = s.state.actors.thay_khai.bubble?.text;
    step(s, 80);
    setHeld(s, {});
    step(s, 1);
    check(
      'T039-3-letter-holder-leaves-cancels',
      writing && cancelled && s.state.actors.ti_sao.storyItems.includes('letter_blank') && bubbleText === KHAI_SKILL_TEXT.letterHolderLeft,
      `writing=${writing} cancelled=${cancelled} bubble=${bubbleText}`
    );
  }

  // ---- soạn thư mật P5: 5000 ms (khi chưa có bản nào) ----
  {
    const s = writeSetup(3933, false);
    setPath(s, 'actors.hai_lo.storyItems', []); // bỏ bản P5 dựng sẵn của M1 (tiền điều kiện, xem báo cáo)
    step(s, 1);
    const label = getInteractPrompt(s.state, s.state.actors.thay_khai)?.label;
    holdE(s, 5000);
    const has = s.state.actors.thay_khai.storyItems.filter((x) => x === 'p5_note').length === 1;
    const labelAfter = getInteractPrompt(s.state, s.state.actors.thay_khai)?.label;
    check(
      'T039-3-p5-note-5000',
      label === KHAI_SKILL_TEXT.writeLabels.p5_note && has && labelAfter === KHAI_SKILL_TEXT.writeDeskIdleLabel,
      `label=${label} has=${has} after=${labelAfter}`
    );
  }

  // ---- R5 giấy thông hành: 8000 ms, cần paper + potato_stamp; là việc cấm ----
  {
    const s = writeSetup(3934, false);
    setPath(s, 'actors.thay_khai.bag', ['paper', 'potato_stamp']);
    setPath(s, 'actors.thay_khai.bagPayloads', [null, null]);
    step(s, 1);
    const label = getInteractPrompt(s.state, s.state.actors.thay_khai)?.label;
    setHeld(s, { interact: true });
    step(s, 20);
    const forbidden = isDoingForbiddenAction(s.state, s.state.actors.thay_khai);
    step(s, 138); // 158 tick = 7900 ms
    const notYet = !s.state.actors.thay_khai.bag.includes('fake_pass');
    step(s, 2); // 160 tick = 8000 ms
    setHeld(s, {});
    step(s, 1);
    const k = s.state.actors.thay_khai;
    check(
      'T039-3-r5-8000-forbidden',
      label === KHAI_SKILL_TEXT.writeLabels.fake_pass &&
        forbidden &&
        notYet &&
        k.bag.includes('fake_pass') &&
        !k.bag.includes('paper') &&
        !k.bag.includes('potato_stamp') &&
        s.state.puzzlesSolved.P10 === true,
      `label=${label} forbidden=${forbidden} notYet=${notYet} bag=${k.bag.join(',')}`
    );
  }

  // ---- lính thấy lúc làm R5 → +30, ngắt; thư thì không phải việc cấm ----
  {
    const watch = (s: SimSession) => {
      const i = enemyIndex(s, 'g_k1_hl');
      const p = tileCenterPx({ x: 12, y: 18 });
      setPath(s, `enemies.${i}.x`, p.x);
      setPath(s, `enemies.${i}.y`, p.y);
      setPath(s, `enemies.${i}.angleDeg`, 270);
      setPath(s, `enemies.${i}.savedAngleDeg`, 270);
      setPath(s, `enemies.${i}.postAngles`, [270]);
      step(s, 1);
    };
    const s = writeSetup(3935, false);
    setPath(s, 'actors.thay_khai.bag', ['paper', 'potato_stamp']);
    setPath(s, 'actors.thay_khai.bagPayloads', [null, null]);
    watch(s);
    const sus0 = s.state.actors.thay_khai.suspicion;
    holdE(s, 2000);
    const k = s.state.actors.thay_khai;
    const caught = k.suspicion === sus0 + SUSPICION.caughtAction && k.busyActionId === null && !k.bag.includes('fake_pass') && k.bag.includes('paper');

    const t = writeSetup(3936, true);
    watch(t);
    const susT = t.state.actors.thay_khai.suspicion;
    holdE(t, 5000);
    const letterOk = t.state.actors.ti_sao.storyItems.includes('letter_written') && t.state.actors.thay_khai.suspicion === susT;
    check('T039-3-r5-caught-letter-not-forbidden', caught && letterOk, `sus ${sus0}→${k.suspicion} caught=${caught} letter=${letterOk}`);
  }

  // ---- bàn góc nhà ăn cũng viết được ----
  {
    const s = writeSetup(3937, false);
    teleport(s, 'thay_khai', 41, 24);
    teleport(s, 'ti_sao', 42, 25);
    step(s, 1);
    holdE(s, 5000);
    check('T039-3-dining-table', s.state.actors.ti_sao.storyItems.includes('letter_written'), `ti=${s.state.actors.ti_sao.storyItems.join(',')}`);
  }
}

/* ================= #4 Gợi ý ================= */

function runHints(): void {
  // ---- không có Khải: bậc 1, 2, 3 mở ở 60, 120, 180 s kể từ lần đầu mở (đọc vè W1 bằng E) ----
  {
    // Lao động sáng 27: Khải (AI) ở khu lao động, không vào buồng nam trong 180 s tới
    // (tối thì AI về giường — chỗ giường Khải cách vè W1 45 px, tức là Khải "đọc" vè và mở ngay bậc 1).
    const s = day27Morning('ti_sao', 3941);
    teleport(s, 'thay_khai', 30, 25); // Khải ở xa
    teleport(s, 'ti_sao', 12, 20);
    step(s, 1);
    setHeld(s, { interact: true });
    step(s, 1);
    setHeld(s, {});
    step(s, 1);
    const t0 = s.state.puzzleFirstOpenTick.W1;
    const opened = t0 !== undefined;
    const lv0 = getPuzzleHintLevel(s.state, 'W1');
    step(s, (t0 ?? 0) + 1199 - s.state.tick);
    const lvBefore60 = getPuzzleHintLevel(s.state, 'W1');
    step(s, 1);
    const lv60 = getPuzzleHintLevel(s.state, 'W1');
    step(s, 1200);
    const lv120 = getPuzzleHintLevel(s.state, 'W1');
    step(s, 1200);
    const lv180 = getPuzzleHintLevel(s.state, 'W1');
    check(
      'T039-4-hints-60-120-180-no-khai',
      opened && lv0 === 0 && lvBefore60 === 0 && lv60 === 1 && lv120 === 2 && lv180 === 3,
      `opened=${opened} ${lv0}/${lvBefore60}/${lv60}/${lv120}/${lv180}`
    );
  }

  // ---- Khải ≤ 48 px chỗ đố W1 → bậc 1 mở ngay (60 px thì chưa) ----
  {
    const s = new SimSession(fullParams('thay_khai', 3942));
    setClock(s, 19, 30);
    step(s, 1);
    const w1 = tileCenterPx({ x: 12, y: 21 });
    placeAround(s, 'thay_khai', w1.x, w1.y, 60, [270, 300, 240]);
    step(s, 2);
    const far = getPuzzleHintLevel(s.state, 'W1');
    placeAround(s, 'thay_khai', w1.x, w1.y, 40, [270, 300, 240]);
    step(s, 1);
    const near = getPuzzleHintLevel(s.state, 'W1');
    check('T039-4-khai-near-w1-level1', far === 0 && near === 1, `far=${far} near=${near}`);
  }

  // ---- W4 đang mở (P5 xong, 6:00 ngày 29): Khải đứng cạnh người đang đọc → bậc 1 ngay ----
  {
    const s = new SimSession(fullParams('ti_sao', 3943));
    setPath(s, 'day', 29);
    setPath(s, 'puzzlesSolved.P5', true);
    setClock(s, 6, 30);
    step(s, 1);
    teleport(s, 'ti_sao', 44, 20);
    teleport(s, 'thay_khai', 30, 25);
    step(s, 2);
    const open = isW4Open(s.state) && s.state.puzzleFirstOpenTick.W4 !== undefined;
    const far = getPuzzleHintLevel(s.state, 'W4');
    teleport(s, 'thay_khai', 45, 20);
    step(s, 1);
    const near = getPuzzleHintLevel(s.state, 'W4');
    check(
      'T039-4-w4-khai-near-level1',
      open && far === 0 && near === 1 && W4_STORY.hints.length === KHAI_SKILL.hintMaxLevel,
      `open=${open} far=${far} near=${near}`
    );
  }
}

/* ================= #5 Vật ngã ================= */

function runVatNga(): void {
  // ---- sau lưng ≤ 16 px → nằm 30 s, cờ bị thương, N2, log số đo, nhắc lần đầu ----
  {
    const s = night30('hai_lo', 3951);
    const g0 = enemyBy(s, byUid('g_dem30_hl'), 'gác hành lang đêm 30');
    // Lính tuần sân trong đứng sẵn trong hành lang, quay mặt đi — để nghe tiếng N2.
    const si = s.state.enemies.findIndex((e) => e.kind === 'guard_patrol');
    const listenerUid = s.state.enemies[si].uid;
    const lp = tileCenterPx({ x: 12, y: 22 });
    setPath(s, `enemies.${si}.x`, lp.x);
    setPath(s, `enemies.${si}.y`, lp.y);
    setPath(s, `enemies.${si}.angleDeg`, 0);
    placeAround(s, 'hai_lo', g0.x, g0.y, 12, behindAngles(g0.angleDeg));
    step(s, 1);
    const hl = s.state.actors.hai_lo;
    const hint = hl.bubble?.text === M2_HINTS.vatNga && s.state.vatNgaHintShown === true;
    const qGlow = canVatNgaNow(s.state, P);
    pressQ(s);
    step(s, 1);
    const downTick = s.state.tick; // tick ra đòn
    const g = enemyBy(s, byUid('g_dem30_hl'), 'g_dem30_hl');
    const listener = enemyBy(s, byUid(listenerUid), listenerUid);
    const ev = s.metrics.events.filter((e) => e.kind === 'vat_nga');
    const logged = s.state.logs.some((l) => l.tag === 'vat_nga');
    check(
      'T039-5-behind-16px-takedown',
      g.alertState === 'downed' &&
        g.stateTimerMs > VAT_NGA.downMs - 100 &&
        s.state.flags.co_nguoi_bi_thuong === true &&
        s.state.vatNgaCount === 1 &&
        s.state.actors.hai_lo.bubble?.text === NIGHT30_FULL_LINES.vatNgaDone,
      `alert=${g.alertState} t=${g.stateTimerMs} flag=${s.state.flags.co_nguoi_bi_thuong} n=${s.state.vatNgaCount}`
    );
    check('T039-5-first-eligible-hint-q-glow', hint && qGlow, `hint=${hint} glow=${qGlow} bubble=${hl.bubble?.text}`);
    check(
      'T039-5-noise-n2-at-spot',
      listener.alertState === 'investigate' && !!listener.investigateTarget && dist(listener.investigateTarget, s.state.actors.hai_lo) < 1,
      `listener=${listener.alertState} target=${JSON.stringify(listener.investigateTarget)}`
    );
    check(
      'T039-5-metric-log',
      ev.length === 1 &&
        ev[0].guardId === g.uid &&
        ev[0].speakerActorId === 'hai_lo' &&
        ev[0].vatNga !== undefined &&
        Math.abs(ev[0].vatNga.nightSec - s.state.phaseElapsedMs / 1000) < 0.2 &&
        ev[0].vatNga.countThisGame === 1 &&
        summarizeVatNga(s.metrics.events).total === 1 &&
        logged,
      `ev=${JSON.stringify(ev)}`
    );

    // đang nằm: không nhìn (Hai Lò đứng ngay trước mặt), không nghe (Hai Lò chạy sát bên)
    placeAround(s, 'hai_lo', g.x, g.y, 20, [g.angleDeg, g.angleDeg + 20, g.angleDeg - 20]);
    step(s, 1);
    const blind = !canSee(s.state, enemyBy(s, byUid('g_dem30_hl'), 'g'), 'hai_lo');
    setHeld(s, { run: true, moveX: 1 });
    step(s, 3);
    setHeld(s, {});
    step(s, 1);
    const deaf = enemyBy(s, byUid('g_dem30_hl'), 'g').alertState === 'downed';
    // hết 30 000 ms thì đứng dậy
    step(s, downTick + 590 - s.state.tick);
    const stillDown = enemyBy(s, byUid('g_dem30_hl'), 'g').alertState === 'downed';
    step(s, 12);
    const up = enemyBy(s, byUid('g_dem30_hl'), 'g').alertState !== 'downed';
    check('T039-5-down-30s-blind-deaf', blind && deaf && stillDown && up, `blind=${blind} deaf=${deaf} at590=${stillDown} up=${up}`);
  }

  // ---- trước mặt lính, hoặc sau lưng 17 px → không có tác dụng ----
  {
    const s = night30('hai_lo', 3952);
    const g0 = enemyBy(s, byUid('g_dem30_hl'), 'g_dem30_hl');
    placeAround(s, 'hai_lo', g0.x, g0.y, 12, [g0.angleDeg, g0.angleDeg + 30, g0.angleDeg - 30]);
    pressQ(s);
    step(s, 1);
    const front = enemyBy(s, byUid('g_dem30_hl'), 'g').alertState !== 'downed' && !s.state.flags.co_nguoi_bi_thuong;
    placeAround(s, 'hai_lo', g0.x, g0.y, 17, behindAngles(g0.angleDeg));
    pressQ(s);
    step(s, 1);
    const far = enemyBy(s, byUid('g_dem30_hl'), 'g').alertState !== 'downed' && !s.state.flags.co_nguoi_bi_thuong;
    check('T039-5-front-or-17px-no-effect', front && far && s.state.vatNgaCount === undefined, `front=${front} far=${far}`);
  }

  // ---- không có thời gian hồi (D14): hạ liền hai lính ----
  {
    const s = night30('hai_lo', 3953);
    const g0 = enemyBy(s, byUid('g_dem30_hl'), 'g_dem30_hl');
    const si = s.state.enemies.findIndex((e) => e.kind === 'guard_patrol');
    const p2 = tileCenterPx({ x: 15, y: 22 });
    setPath(s, `enemies.${si}.x`, p2.x);
    setPath(s, `enemies.${si}.y`, p2.y);
    setPath(s, `enemies.${si}.angleDeg`, 0);
    placeAround(s, 'hai_lo', g0.x, g0.y, 12, behindAngles(g0.angleDeg));
    pressQ(s);
    step(s, 1);
    const first = s.state.vatNgaCount === 1;
    const g2 = s.state.enemies[si];
    placeAround(s, 'hai_lo', g2.x, g2.y, 12, behindAngles(g2.angleDeg));
    pressQ(s);
    step(s, 1);
    check(
      'T039-5-no-cooldown',
      first && s.state.vatNgaCount === 2 && s.state.enemies[si].alertState === 'downed' && summarizeVatNga(s.metrics.events).total === 2,
      `n=${s.state.vatNgaCount} g2=${s.state.enemies[si].alertState}`
    );
  }

  // ---- Cai Hứa: không vật được (bong bóng); nghi phạm: không tác dụng. Kiểu lính đặt bằng debug (tiền điều kiện) ----
  {
    const s = night30('hai_lo', 3954);
    const i = enemyIndex(s, 'g_dem30_hl');
    setPath(s, `enemies.${i}.kind`, 'cai_hua');
    step(s, 1);
    const g0 = s.state.enemies[i];
    placeAround(s, 'hai_lo', g0.x, g0.y, 12, behindAngles(g0.angleDeg));
    pressQ(s);
    step(s, 1);
    const caiHuaOk =
      s.state.enemies[i].alertState !== 'downed' &&
      s.state.actors.hai_lo.bubble?.text === NIGHT30_FULL_LINES.vatNgaCaiHua &&
      !s.state.flags.co_nguoi_bi_thuong;

    const t = night30('hai_lo', 3955);
    const j = enemyIndex(t, 'g_dem30_hl');
    setPath(t, `enemies.${j}.kind`, 'suspect');
    setPath(t, `enemies.${j}.suspectId`, t.state.chiDiemId);
    step(t, 1);
    const h0 = t.state.enemies[j];
    placeAround(t, 'hai_lo', h0.x, h0.y, 12, behindAngles(h0.angleDeg));
    pressQ(t);
    step(t, 1);
    const suspectOk = t.state.enemies[j].alertState !== 'downed' && !t.state.flags.co_nguoi_bi_thuong && !t.state.vatNgaHintShown;
    check('T039-5-cai-hua-and-suspect-no-effect', caiHuaOk && suspectOk, `caiHua=${caiHuaOk} suspect=${suspectOk}`);
  }

  // ---- nhắc lần đầu chỉ MỘT lần mỗi ván; ngoài đêm 30 thì Q không vật ----
  {
    const s = night30('hai_lo', 3956);
    const g0 = enemyBy(s, byUid('g_dem30_hl'), 'g_dem30_hl');
    placeAround(s, 'hai_lo', g0.x, g0.y, 12, behindAngles(g0.angleDeg));
    step(s, 1);
    const first = s.state.actors.hai_lo.bubble?.text === M2_HINTS.vatNga;
    teleport(s, 'hai_lo', 12, 17);
    step(s, Math.ceil(VAT_NGA.hintBubbleMs / 50) + 2);
    const g1 = enemyBy(s, byUid('g_dem30_hl'), 'g_dem30_hl'); // gác đã có thể xoay hướng
    placeAround(s, 'hai_lo', g1.x, g1.y, 12, behindAngles(g1.angleDeg));
    step(s, 1);
    const eligibleAgain = canVatNgaNow(s.state, P);
    const again = s.state.actors.hai_lo.bubble?.text === M2_HINTS.vatNga;

    const d = day27Morning('hai_lo', 3957);
    const dg = enemyBy(d, byUid('g_k2_banren'), 'g_k2_banren');
    placeAround(d, 'hai_lo', dg.x, dg.y, 12, behindAngles(dg.angleDeg));
    pressQ(d);
    step(d, 1);
    const dayNo = enemyBy(d, byUid('g_k2_banren'), 'g').alertState !== 'downed' && !d.state.flags.co_nguoi_bi_thuong;
    check(
      'T039-5-hint-once-and-only-night30',
      first && eligibleAgain && !again && dayNo && d.state.actors.hai_lo.bubble?.text === VAT_NGA_TEXT.onlyNight30,
      `first=${first} eligibleAgain=${eligibleAgain} again=${again} day=${dayNo} bubble=${d.state.actors.hai_lo.bubble?.text}`
    );
  }
}

/* ================= #6 Bị bắt ở đêm 30 KHÔNG bật cờ bị thương ================= */

function runCaughtFlag(): void {
  const s = night30('ti_sao', 3961);
  const g0 = enemyBy(s, byUid('g_dem30_hl'), 'g_dem30_hl');
  placeAround(s, 'ti_sao', g0.x, g0.y, 28, [g0.angleDeg, g0.angleDeg + 15, g0.angleDeg - 15]);
  let caught = false;
  for (let i = 0; i < 40 && !caught; i++) {
    step(s, 1);
    caught = s.state.actors.ti_sao.caughtNight30;
  }
  check(
    'T039-6-caught-night30-no-injury-flag',
    caught && s.state.flags.co_nguoi_bi_thuong === false,
    `caught=${caught} flag=${s.state.flags.co_nguoi_bi_thuong}`
  );
}

/* ================= #7 Khải là nhân vật chính / mượn khi online ================= */

function runKhaiPlayable(): void {
  // chơi đơn: chọn Khải làm nhân vật chính (#1, #2 ở trên đều chạy với Khải là nhân vật chính)
  {
    const s = new SimSession(fullParams('thay_khai', 3971));
    check(
      'T039-7-khai-main-solo',
      s.state.players[P].actorId === 'thay_khai' && s.state.playableActors.includes('thay_khai') && s.state.mainActor === 'thay_khai',
      `actor=${s.state.players[P].actorId}`
    );
  }
  // online: khách đổi sang Khải (phím 3) rồi chạm Q / giữ Q — lệnh đi qua validateGuestCommand như máy khách thật
  {
    const params: NewGameParams = {
      seed: 3972,
      mainActor: 'ti_sao',
      levelId: 'full',
      mode: 'online',
      earsOn: true,
      players: [
        { id: 'p-host', name: 'Chủ', actorId: 'ti_sao' },
        { id: 'p-guest', name: 'Khách', actorId: 'ut_ren' },
      ],
    };
    const s = new SimSession(params);
    jumpPhase(s, 'work_morning');
    step(s, 2);
    parkMoversAround(s, 'g_k2_banren');
    sendPlayerCommand(s, { type: 'switch_actor', playerId: 'p-guest', actorId: 'thay_khai' });
    step(s, 1);
    const borrowed = s.state.players['p-guest'].actorId === 'thay_khai';
    const g0 = enemyBy(s, byUid('g_k2_banren'), 'g_k2_banren');
    placeAround(s, 'thay_khai', g0.x, g0.y, 20, [180, 90, 0, 270]);
    teleportPx(s, 'hai_lo', g0.x, g0.y - 40);
    setPath(s, 'actors.hai_lo.suspicion', 40);
    step(s, 1);
    tapQ(s, 2, 'p-guest');
    const talked = enemyBy(s, byUid('g_k2_banren'), 'g').alertState === 'chatted';
    pressQ(s, 'p-guest');
    step(s, 16);
    releaseQ(s, 'p-guest');
    step(s, 1);
    const explained = s.state.khaiExplainUsedToday && s.state.actors.hai_lo.suspicion === 10;
    check('T039-7-online-borrow-khai-skills', borrowed && talked && explained, `borrowed=${borrowed} talk=${talked} explain=${explained}`);
  }
}
