import { FULL_REINFORCEMENTS } from '../../data/levelsFull';
import { FULL_BED_SPOTS, FULL_WAIT_STOPS_BY_DAY, NIGHT_PHASE_RULES } from '../../data/schedule';
import { isStoryClockPaused, setStoryPause } from '../full/day';
import { findZoneAtPx, getLevel, tileCenterPx, tileCharAt } from '../level';
import { SimSession } from '../session';
import { fullParams, LOCAL_PLAYER, NewGameParams, soloParams } from '../state';
import { getActorZone } from '../zones';
import { ActorId, GameState, PhaseId } from '../types';
import { check, jumpPhase, sendInput, setClock, setPath, step, teleport } from './harness';

/**
 * T-038 — Lịch 3 ngày và luật theo ngày (spec M2 `docs/design/M2-noi-dung-day-du.md` T-038 #1–#13, D6, D15).
 * Lệnh `debug` (setPath / setClock / jumpPhase / teleport) CHỈ dựng tiền điều kiện; hành vi được kiểm xảy ra qua lệnh người chơi
 * (input, skip_phase = phím T, ai_order = phím R, give_item, stash_op, hai_lo_choice, w3_start, confront_start…) + bước mô phỏng.
 * Mã ca: `T038-<tiêu chí>-<mô tả>`. Các dòng bảng 5.2.2 thuộc việc chưa làm (T-040, T-043) in "CHƯA NỐI", không làm đỏ sim:test.
 */
export const title = 'T-038 lịch 3 ngày & luật theo ngày';

const LAMP = NIGHT_PHASE_RULES.nightLampSweep;
const VENT_IN = { x: 9, y: 14 }; // trong buồng nam, ngay dưới ô thoáng vent_nam (9,13)

function newFull(actor: ActorId = 'ti_sao', seed = 3800): SimSession {
  return new SimSession(fullParams(actor, seed));
}

function skip(s: SimSession): void {
  s.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER });
  step(s, 1);
}

function stepUntil(s: SimSession, pred: (st: GameState) => boolean, maxTicks: number): boolean {
  for (let i = 0; i < maxTicks; i++) {
    if (pred(s.state)) return true;
    s.stepOnce();
  }
  return pred(s.state);
}

/** Chạy tới khi tick KẾ TIẾP bắt đầu ở giây đêm `ms` (lệnh gửi bây giờ áp ở tick đó). */
function stepToNightMs(s: SimSession, ms: number): void {
  stepUntil(s, (st) => st.phase !== 'night' || st.phaseElapsedMs >= ms, 2000);
}

function zoneOf(s: SimSession, id: ActorId): string | undefined {
  const a = s.state.actors[id];
  return findZoneAtPx(getLevel(s.state.levelId), a.x, a.y)?.id;
}

/** Tí chui ô thoáng buồng nam bằng phím: quay về phía ô thoáng (1 tick đi), giữ E hết 1000 ms, thả. */
function crawlVent(s: SimSession, dirY: -1 | 1, holdTicks = 22): void {
  sendInput(s, { moveY: dirY });
  step(s, 1);
  sendInput(s, { interact: true });
  step(s, holdTicks);
  sendInput(s, {});
  step(s, 1);
}

function lampLogs(st: GameState): string[] {
  return st.logs.filter((l) => l.tag === 'lamp').map((l) => l.message);
}

/** Đêm 28 dựng sẵn (H3 và cảnh riêng đã qua — kẻo 21:00 > 19:00 kích hoạt chúng), Tí cầm, đứng ngay dưới ô thoáng. */
function night28(seed: number, tiAt = VENT_IN): SimSession {
  const s = newFull('ti_sao', seed);
  setPath(s, 'day', 28);
  setPath(s, 'h3State.triggered', true);
  setPath(s, 'haiLoPrivate.triggered', true);
  jumpPhase(s, 'night');
  teleport(s, 'ti_sao', tiAt.x, tiAt.y);
  step(s, 1);
  return s;
}

/** Hết đêm (chạy yên tới 60 s) rồi sang 5:30 sáng hôm sau. */
function finishNight(s: SimSession): void {
  stepUntil(s, (st) => st.phase !== 'night', 1300);
}

/**
 * T-062: ca DÀI (~11 s, chạy yên ~31 000 tick) — chỉ chạy trong `npm run sim:test:long` và `npm run test:all`, không trong `npm test`.
 */
export function runLong(): void {
  // ============ #12, #9, #2 (không tự Theo), #5 (60 s), #6h (ngày 27 không đêm): một ván chạy yên 27 → hết đêm 29 ============
  {
    const s = newFull('ti_sao', 3812);
    const clockMsByDay: Record<number, number> = {};
    const nightMsByDay: Record<number, number> = {};
    const frozenMsByDay: Record<number, number> = {};
    // Điểm danh sáng: tick bắt đầu (ngày 27 = trạng thái đầu ván, tick 0) → tick vào lao động sáng.
    const rollcallStart: Record<number, number> = { 27: 0 };
    const rollcallTicks: Record<number, number> = {};
    let autoFollow = false;
    let day27HadNight = false;
    let prevPhase = s.state.phase;
    let prevElapsed = s.state.phaseElapsedMs;
    let prevDay = s.state.day as number;
    let nightTicks28 = 0;
    for (let i = 0; i < 31000 && s.state.phase !== 'day30_montage'; i++) {
      s.stepOnce();
      const st = s.state;
      const advanced = st.phase !== prevPhase || st.day !== prevDay || st.phaseElapsedMs > prevElapsed;
      // Thời gian thực tính cho ngày trước tick này (ngày đổi lúc 5:30).
      const d = st.day !== prevDay ? prevDay : st.day;
      if (advanced) clockMsByDay[d] = (clockMsByDay[d] ?? 0) + 50;
      else frozenMsByDay[d] = (frozenMsByDay[d] ?? 0) + 50;
      if (prevPhase === 'night' && advanced) nightMsByDay[d] = (nightMsByDay[d] ?? 0) + 50;
      if (st.phase === 'night' && st.day === 28) nightTicks28++;
      if (st.phase === 'rollcall_morning' && prevPhase !== 'rollcall_morning') rollcallStart[st.day] = st.tick;
      if (st.phase === 'work_morning' && prevPhase === 'rollcall_morning') rollcallTicks[st.day] = st.tick - rollcallStart[st.day];
      if (st.phase === 'night' && st.day === 27) day27HadNight = true;
      for (const id of ['hai_lo', 'thay_khai', 'ut_ren'] as ActorId[]) if (st.actors[id].aiMode === 'follow') autoFollow = true;
      prevPhase = st.phase;
      prevElapsed = st.phaseElapsedMs;
      prevDay = st.day;
    }
    const sec = (ms: number | undefined) => (ms ?? 0) / 1000;
    const d27 = sec(clockMsByDay[27]);
    const d28 = sec(clockMsByDay[28]);
    const d29 = sec(clockMsByDay[29]);
    check(
      'T038-12-day-length-idle',
      Math.abs(d27 - 441) <= 1 &&
        Math.abs(d28 - 485) <= 1 &&
        Math.abs(d29 - 485) <= 1 &&
        Math.abs(d28 - sec(nightMsByDay[28]) - 425) <= 1 &&
        Math.abs(d29 - sec(nightMsByDay[29]) - 425) <= 1 &&
        (frozenMsByDay[27] ?? 0) > 0,
      `27=${d27}s (20 s điểm danh, không đêm) 28=${d28}s (đêm ${sec(nightMsByDay[28])}s) 29=${d29}s (đêm ${sec(nightMsByDay[29])}s) ` +
        `dừng: 27=${sec(frozenMsByDay[27])}s 28=${sec(frozenMsByDay[28])}s 29=${sec(frozenMsByDay[29])}s`
    );
    check(
      'T038-9-rollcall-27-20s-else-4s',
      rollcallTicks[27] === 400 && rollcallTicks[28] === 80 && rollcallTicks[29] === 80,
      JSON.stringify(rollcallTicks)
    );
    check('T038-5-night-max-60s', nightTicks28 === 1200, `đêm 28 chạy yên ${nightTicks28} tick`);
    check('T038-5-day27-no-night', !day27HadNight && s.state.day === 30, `day27HadNight=${day27HadNight} day=${s.state.day}`);
    check('T038-2-no-auto-follow', !autoFollow, 'AI tự vào Theo trong ván chạy yên');
  }
}

export function run(): void {
  // ============ #1 E4: Hai Lò ở hành lang VP ============
  {
    const kindAt = (day: number, h: number, m: number) => {
      const s = newFull('hai_lo', 3801);
      setPath(s, 'day', day);
      setClock(s, h, m);
      teleport(s, 'hai_lo', 60, 22); // hành lang VP (55..66, 21..22)
      step(s, 1);
      const a = s.state.actors.hai_lo;
      return getActorZone(s.state, a.x, a.y, 'hai_lo').kind;
    };
    const k27 = kindAt(27, 10, 30);
    const k28 = kindAt(28, 10, 30);
    const k29 = kindAt(29, 10, 30);
    const k28late = kindAt(28, 11, 5);
    check(
      'T038-1-E4-hai-lo-hanh-lang-vp',
      k27 === 'suspicious' && k28 === 'valid' && k29 === 'valid' && k28late !== 'valid',
      `27 10:30=${k27} 28 10:30=${k28} 29 10:30=${k29} 28 11:05=${k28late}`
    );
  }

  // ============ #2 R1: đầu đêm 28, 29 mọi AI về Chờ (kể cả đang Theo lúc 20:59); ban ngày Theo lịch ============
  {
    const s = newFull('ti_sao', 3802);
    setPath(s, 'day', 28);
    setPath(s, 'h3State.triggered', true);
    setPath(s, 'haiLoPrivate.triggered', true);
    setClock(s, 20, 58);
    step(s, 1);
    const aiInBeds = (['hai_lo', 'thay_khai', 'ut_ren'] as ActorId[]).every((id) => {
      const p = tileCenterPx(FULL_BED_SPOTS[id]);
      return s.state.actors[id].x === p.x && s.state.actors[id].y === p.y;
    });
    teleport(s, 'ti_sao', 11, 17); // cạnh chỗ nằm Hai Lò (12,17)
    step(s, 1);
    s.enqueue({ type: 'ai_order', playerId: LOCAL_PLAYER }); // phím R
    step(s, 1);
    const followAt2059 = s.state.actors.hai_lo.aiMode === 'follow' && s.state.clockMinutes < 21 * 60;
    stepUntil(s, (st) => st.phase === 'night', 200);
    const hl = s.state.actors.hai_lo;
    const nightModes = (['hai_lo', 'thay_khai', 'ut_ren'] as ActorId[]).map((id) => s.state.actors[id].aiMode);
    const r28 = nightModes.every((m) => m === 'wait') && hl.followLeader === null && s.state.players[LOCAL_PLAYER].actorId === 'ti_sao';
    // Hết đêm 28 → 5:30 ngày 29: ban ngày AI Theo lịch.
    teleport(s, 'ti_sao', 10, 17);
    step(s, 1);
    skip(s);
    const day29Modes = (['hai_lo', 'thay_khai', 'ut_ren'] as ActorId[]).map((id) => s.state.actors[id].aiMode);
    const dayOk = s.state.day === 29 && day29Modes.every((m) => m === 'schedule');
    // Đêm 29
    setClock(s, 20, 59);
    step(s, 1);
    stepUntil(s, (st) => st.phase === 'night', 200);
    const r29 = s.state.day === 29 && (['hai_lo', 'thay_khai', 'ut_ren'] as ActorId[]).every((id) => s.state.actors[id].aiMode === 'wait');
    check(
      'T038-2-R1-night-wait-day-schedule',
      aiInBeds && followAt2059 && r28 && dayOk && r29,
      `beds18:30=${aiInBeds} follow20:59=${followAt2059} night28=${nightModes.join(',')} day29=${day29Modes.join(',')} night29=${r29}`
    );
  }

  // ============ #3 Buổi sáng: Nghi ngờ −25 (Khải −15), Nghe lỏm −10; Cảnh giác −1 chỉ khi hôm trước không tăng ============
  {
    // Ca A: ngày 27 có tăng (vắng điểm danh 17:00) → sáng 28 KHÔNG giảm.
    const a = newFull('ti_sao', 3803);
    setPath(a, 'canhGiac', 1);
    setClock(a, 16, 59);
    teleport(a, 'ti_sao', 45, 18); // xưởng: ngoài sân trong lúc kẻng 17:00
    step(a, 1);
    stepUntil(a, (st) => st.phase === 'rollcall_afternoon', 100);
    const cgAfterAbsent = a.state.canhGiac;
    stepUntil(a, (st) => st.phase === 'bath', 200);
    for (let i = 0; i < 6 && a.state.day === 27; i++) skip(a);
    check(
      'T038-3-cg-raised-day27-no-decrease',
      cgAfterAbsent === 2 && a.state.day === 28 && a.state.phase === 'rollcall_morning' && a.state.canhGiac === 2,
      `cg sau vắng=${cgAfterAbsent} sáng ${a.state.day}: cg=${a.state.canhGiac}`
    );

    // Ca B: không tăng → sáng 28 giảm; cùng ván kiểm trừ Nghi ngờ / Nghe lỏm ở sáng 28 và sáng 29.
    const b = newFull('ti_sao', 3804);
    setPath(b, 'canhGiac', 1);
    setPath(b, 'actors.ti_sao.suspicion', 40);
    setPath(b, 'actors.hai_lo.suspicion', 40);
    setPath(b, 'actors.thay_khai.suspicion', 40);
    setPath(b, 'actors.ut_ren.suspicion', 10);
    setPath(b, 'eavesdropMeter', 30);
    setClock(b, 18, 30);
    step(b, 1);
    for (let i = 0; i < 4 && b.state.day === 27; i++) skip(b);
    const s28 = (['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'] as ActorId[]).map((id) => b.state.actors[id].suspicion);
    const m28 = b.state.eavesdropMeter;
    const cg28 = b.state.canhGiac;
    // Sang sáng 29 qua đêm 28 (không tăng gì): Cảnh giác 1 (dựng lại) → 0.
    setPath(b, 'canhGiac', 1);
    setPath(b, 'actors.ti_sao.suspicion', 30);
    setPath(b, 'actors.thay_khai.suspicion', 30);
    setPath(b, 'eavesdropMeter', 15);
    setPath(b, 'h3State.triggered', true);
    setClock(b, 20, 59);
    teleport(b, 'ti_sao', 10, 17);
    step(b, 1);
    stepUntil(b, (st) => st.phase === 'night', 200);
    skip(b); // mọi người ở buồng → Đợi kết thúc đêm
    check(
      'T038-3-morning-drops-and-cg-decay',
      s28.join(',') === '15,15,25,0' &&
        m28 === 20 &&
        cg28 === 0 &&
        b.state.day === 29 &&
        b.state.actors.ti_sao.suspicion === 5 &&
        b.state.actors.thay_khai.suspicion === 15 &&
        b.state.eavesdropMeter === 5 &&
        b.state.canhGiac === 0,
      `sáng28 sus=${s28.join(',')} nghe lỏm=${m28} cg=${cg28} · sáng${b.state.day} Tí=${b.state.actors.ti_sao.suspicion} Khải=${b.state.actors.thay_khai.suspicion} nghe lỏm=${b.state.eavesdropMeter} cg=${b.state.canhGiac}`
    );
  }

  // ============ #4 D6: Hai Lò chọn Im lặng 17:30 ngày 28 → 5:30 ngày 29: −25 trước, +30 sau ============
  {
    const s = newFull('hai_lo', 3805);
    setPath(s, 'day', 28);
    setPath(s, 'h3State.triggered', true);
    setPath(s, 'actors.hai_lo.suspicion', 0);
    setClock(s, 17, 29);
    step(s, 1);
    stepUntil(s, (st) => st.haiLoPrivate.modalOpen, 100);
    const modal = s.state.haiLoPrivate.modalOpen;
    s.enqueue({ type: 'hai_lo_choice', playerId: LOCAL_PLAYER, choice: 'im' });
    step(s, 1);
    const susBefore = s.state.actors.hai_lo.suspicion;
    for (let i = 0; i < 3 && s.state.phase !== 'evening'; i++) skip(s);
    teleport(s, 'hai_lo', 12, 17);
    step(s, 1);
    for (let i = 0; i < 5 && s.state.phase !== 'night'; i++) skip(s); // 19:00, 20:00, 21:00 → đêm
    skip(s); // mọi người ở buồng → hết đêm
    check(
      'T038-4-D6-silence-after-morning-drop',
      modal && s.state.privateDialogHaiLo === 'im' && susBefore === 0 && s.state.day === 29 && s.state.actors.hai_lo.suspicion === 30,
      `modal=${modal} choice=${s.state.privateDialogHaiLo} trước=${susBefore} sáng${s.state.day}=${s.state.actors.hai_lo.suspicion}`
    );
  }

  // ============ #5 Đêm 28–29: tầm nghe ×1,5; kết thúc sớm khi mọi người ở buồng/hầm + Đợi ============
  {
    const probe = (phase: 'evening' | 'night', distTiles: number, walk: boolean) => {
      const s = newFull('ti_sao', 3806);
      setPath(s, 'day', 28);
      setPath(s, 'h3State.triggered', true);
      setPath(s, 'haiLoPrivate.triggered', true);
      if (phase === 'evening') setClock(s, 20, 0);
      else jumpPhase(s, 'night');
      step(s, 1);
      // Chỉ giữ lính tuần sân trong, đặt cách Tí `distTiles` về phía Đông, quay lưng (0°), đứng yên.
      setPath(s, 'enemies', s.state.enemies.filter((e) => e.uid === 'g_k1_san'));
      teleport(s, 'ti_sao', 30, 17);
      step(s, 1);
      const t = tileCenterPx({ x: 30, y: 17 });
      setPath(s, 'enemies.0.x', t.x + distTiles * 16);
      setPath(s, 'enemies.0.y', t.y);
      setPath(s, 'enemies.0.angleDeg', 0);
      setPath(s, 'enemies.0.savedAngleDeg', 0);
      setPath(s, 'enemies.0.patrolId', 'NONE');
      setPath(s, 'enemies.0.alertState', 'idle');
      step(s, 1);
      if (walk) {
        sendInput(s, { moveX: -1 }); // bước thường (N1) ra xa lính
        step(s, 1);
      }
      const g = s.state.enemies.find((e) => e.uid === 'g_k1_san')!;
      return { alert: g.alertState, safeRaw: s.state.actors.ti_sao.safeRaw };
    };
    const eveStep = probe('evening', 2.6, true);
    const nightStep = probe('night', 2.6, true);
    const eveCeil = probe('evening', 4, false);
    const nightCeil = probe('night', 4, false);
    check(
      'T038-5-night-hearing-x1.5',
      eveStep.alert === 'idle' && nightStep.alert === 'pause' && eveCeil.safeRaw === 2 && nightCeil.safeRaw === 1,
      `bước N1 ở 2,8 ô: tối=${eveStep.alert} đêm=${nightStep.alert} · trần ở 4 ô: tối=${eveCeil.safeRaw} đêm=${nightCeil.safeRaw}`
    );

    // Kết thúc sớm: một người ngoài buồng → Đợi bị từ chối; về buồng (Hai Lò ở hầm vẫn tính) → hết đêm.
    const e = night28(3807, { x: 25, y: 20 });
    setPath(e, 'actors.hai_lo.inCellar', true);
    setPath(e, 'actors.hai_lo.cellarPhasesLeft', 2);
    teleport(e, 'hai_lo', 2, 19);
    step(e, 1);
    skip(e);
    const refused = e.state.phase === 'night';
    teleport(e, 'ti_sao', 10, 17);
    step(e, 1);
    skip(e);
    check(
      'T038-5-night-ends-early-when-all-in-dorm',
      refused && e.state.phase === 'rollcall_morning' && e.state.day === 29,
      `ngoài buồng→${refused ? 'từ chối' : 'đã tua'} · về buồng→${e.state.phase} ngày ${e.state.day}`
    );
  }

  // ============ #6 Rọi đèn (D15) ============
  {
    // Lịch + gác quay về cửa buồng trong lúc rọi.
    const g = night28(3860);
    stepToNightMs(g, 5000);
    const gAt5 = g.state.enemies.find((e) => e.uid === LAMP.guardUid)!.angleDeg;
    stepToNightMs(g, 9000);
    const gAt9 = g.state.enemies.find((e) => e.uid === LAMP.guardUid)!.angleDeg;
    stepToNightMs(g, 7000 + 4000 + 50);
    const sweepsDone = g.state.nightLamp?.finished.length ?? -1;
    check(
      'T038-6-schedule-and-guard-faces-door',
      JSON.stringify(LAMP.sweeps) ===
        JSON.stringify([
          { dorm: 'buong_nam', atSec: 4 },
          { dorm: 'buong_nu', atSec: 8 },
          { dorm: 'buong_nam', atSec: 52 },
          { dorm: 'buong_nu', atSec: 56 },
        ]) &&
        LAMP.durationMs === 3000 &&
        gAt5 === 270 &&
        gAt9 === 90 &&
        sweepsDone === 2,
      `gác giây 5=${gAt5} giây 9=${gAt9} số lần rọi xong tới giây 11=${sweepsDone}`
    );

    // (a) việc cấm trong buồng lúc giây 5 (trao dây thép cho Hai Lò = trao đồ cấm) và chỗ giấu đang mở → +30, bị ngắt.
    const a1 = night28(3861, { x: 11, y: 17 });
    setPath(a1, 'actors.ti_sao.bag', ['wire']);
    setPath(a1, 'actors.ti_sao.bagPayloads', [null]);
    stepToNightMs(a1, 5000);
    a1.enqueue({ type: 'give_item', playerId: LOCAL_PLAYER, targetActorId: 'hai_lo', bagIndex: 0 });
    step(a1, 3);
    // Lệnh áp đầu tick, rọi đèn xét ngay trong tick đó → chỉ còn thấy qua log.
    const startedGive = lampLogs(a1.state).some((m) => m.includes('Tí Sáo') && m.includes('làm việc cấm'));
    const ti1 = a1.state.actors.ti_sao;
    check(
      'T038-6a-forbidden-in-dorm-caught',
      startedGive && ti1.suspicion === 30 && ti1.busyActionId === null && ti1.bag[0] === 'wire' && a1.state.actors.hai_lo.bag.length === 0,
      `bắt đầu=${startedGive} sus=${ti1.suspicion} busy=${ti1.busyActionId} túi Tí=${ti1.bag.join(',')} túi Hai Lò=${a1.state.actors.hai_lo.bag.join(',')}`
    );
    const a2 = night28(3862, { x: 6, y: 16 });
    setPath(a2, 'actors.ti_sao.bag', ['wire']);
    setPath(a2, 'actors.ti_sao.bagPayloads', [null]);
    stepToNightMs(a2, 5000);
    a2.enqueue({ type: 'stash_op', playerId: LOCAL_PLAYER, stashId: 'buong_nam', op: 'put', bagIndex: 0 });
    step(a2, 3);
    const startedStash = lampLogs(a2.state).some((m) => m.includes('Tí Sáo') && m.includes('mở chỗ giấu'));
    check(
      'T038-6a-stash-open-caught',
      startedStash && a2.state.actors.ti_sao.suspicion === 30 && a2.state.actors.ti_sao.busyActionId === null && a2.state.stashes.buong_nam.length === 0,
      `bắt đầu=${startedStash} sus=${a2.state.actors.ti_sao.suspicion} chỗ giấu=${a2.state.stashes.buong_nam.join(',')}`
    );

    // (b) chui ra giây 1, về giây 10 → giây 7 giường trống +40, Cảnh giác không đổi; về trước 60 → 5:30 không vắng.
    const b = night28(3863);
    stepToNightMs(b, 1000);
    crawlVent(b, -1);
    const outB = zoneOf(b, 'ti_sao');
    stepToNightMs(b, 7050);
    const susB7 = b.state.actors.ti_sao.suspicion;
    const cgB7 = b.state.canhGiac;
    stepToNightMs(b, 10000);
    crawlVent(b, 1);
    const backB = zoneOf(b, 'ti_sao');
    finishNight(b);
    const absentB = b.state.logs.some((l) => l.message.includes('chưa về buồng'));
    check(
      'T038-6b-out-at-1-back-at-10',
      outB === 'san_sau' && susB7 === 40 && cgB7 === 0 && backB === 'buong_nam' && !absentB && b.state.day === 29 &&
        b.state.actors.ti_sao.suspicion === 15 && b.state.canhGiac === 0,
      `ra=${outB} giây7: sus=${susB7} cg=${cgB7} · về=${backB} vắng5:30=${absentB} sáng29 sus=${b.state.actors.ti_sao.suspicion} cg=${b.state.canhGiac}`
    );

    // (c) ra giây 8, về giây 45 → không phạt gì.
    const c = night28(3864);
    stepToNightMs(c, 8000);
    crawlVent(c, -1);
    const outC = zoneOf(c, 'ti_sao');
    stepToNightMs(c, 45000);
    crawlVent(c, 1);
    stepToNightMs(c, 59000);
    const susC = c.state.actors.ti_sao.suspicion;
    finishNight(c);
    check(
      'T038-6c-out-8-back-45-no-penalty',
      outC === 'san_sau' && susC === 0 && !c.state.logs.some((l) => l.message.includes('chưa về buồng')) && c.state.canhGiac === 0,
      `ra=${outC} sus giây 59=${susC} cg=${c.state.canhGiac} lamp=${lampLogs(c.state).join(' | ')}`
    );

    // (d) ra giây 8, chưa về lúc 55 → +40; không về trước 60 → 5:30 thêm vắng (+50, Cảnh giác +1).
    const d = night28(3865);
    stepToNightMs(d, 8000);
    crawlVent(d, -1);
    stepToNightMs(d, 55050);
    const susD55 = d.state.actors.ti_sao.suspicion;
    finishNight(d);
    const absentD = d.state.logs.some((l) => l.message.includes('chưa về buồng'));
    check(
      'T038-6d-out-8-not-back-55-and-60',
      susD55 === 40 && absentD && d.state.day === 29 && d.state.actors.ti_sao.suspicion === 40 + 50 - 25 && d.state.canhGiac === 1,
      `giây55 sus=${susD55} vắng=${absentD} sáng29 sus=${d.state.actors.ti_sao.suspicion} cg=${d.state.canhGiac}`
    );

    // (e) chui VÀO lại lúc giây 53 (đang rọi) → +30, không tính thêm giường trống.
    const e = night28(3866);
    stepToNightMs(e, 8000);
    crawlVent(e, -1);
    stepToNightMs(e, 53000);
    crawlVent(e, 1, 4);
    const caughtE = zoneOf(e, 'ti_sao') === 'san_sau';
    stepToNightMs(e, 55050);
    const susE55 = e.state.actors.ti_sao.suspicion;
    stepToNightMs(e, 55500);
    crawlVent(e, 1);
    const backE = zoneOf(e, 'ti_sao');
    finishNight(e);
    check(
      'T038-6e-crawl-in-during-sweep',
      caughtE && susE55 === 30 && backE === 'buong_nam' && e.state.actors.ti_sao.suspicion === 5,
      `bị đẩy lại sân sau=${caughtE} giây55 sus=${susE55} về=${backE} sáng29 sus=${e.state.actors.ti_sao.suspicion}`
    );

    // (e2) bắt đầu chui RA lúc giây 5 (đang rọi) → +30, không +40 ở lần rọi 4–7; ra lại sau đó, chưa về lúc 55 → +40.
    const e2 = night28(3867);
    stepToNightMs(e2, 5000);
    crawlVent(e2, -1, 4);
    const insideAfterCatch = zoneOf(e2, 'ti_sao') === 'buong_nam';
    stepToNightMs(e2, 7050);
    const susE7 = e2.state.actors.ti_sao.suspicion;
    stepToNightMs(e2, 7500);
    crawlVent(e2, -1);
    const outE2 = zoneOf(e2, 'ti_sao');
    stepToNightMs(e2, 55050);
    const susE2at55 = e2.state.actors.ti_sao.suspicion;
    check(
      'T038-6e2-crawl-out-during-sweep',
      insideAfterCatch && susE7 === 30 && outE2 === 'san_sau' && susE2at55 === 70,
      `bị giữ trong buồng=${insideAfterCatch} giây7 sus=${susE7} (không phải 70) ra lại=${outE2} giây55 sus=${susE2at55}`
    );

    // (f) giường trống tối đa 1 lần mỗi đêm; người ở hầm không bao giờ tính.
    const f = night28(3868);
    setPath(f, 'actors.hai_lo.inCellar', true);
    setPath(f, 'actors.hai_lo.cellarPhasesLeft', 2);
    setPath(f, 'actors.hai_lo.suspicion', 0);
    teleport(f, 'hai_lo', 2, 19);
    step(f, 1);
    stepToNightMs(f, 1000);
    crawlVent(f, -1);
    stepToNightMs(f, 59000);
    const susF = f.state.actors.ti_sao.suspicion;
    check(
      'T038-6f-empty-bed-once-cellar-exempt',
      susF === 40 && f.state.actors.hai_lo.suspicion === 0 && (f.state.nightLamp?.emptyBed ?? []).join(',') === 'ti_sao',
      `Tí sus giây59=${susF} Hai Lò (hầm) sus=${f.state.actors.hai_lo.suspicion} emptyBed=${f.state.nightLamp?.emptyBed.join(',')}`
    );

    // (g) đêm kết thúc sớm ở giây 20 → không có lần rọi giây 52.
    const gg = night28(3869, { x: 10, y: 17 });
    stepToNightMs(gg, 20000);
    skip(gg);
    const lamp = gg.state.nightLamp;
    check(
      'T038-6g-early-end-no-later-sweep',
      gg.state.day === 29 && gg.state.phase === 'rollcall_morning' && lamp?.finished.join(',') === '0,1' &&
        !lampLogs(gg.state).some((m) => m.includes('giây 52') || m.includes('giây 56')),
      `ngày ${gg.state.day} ${gg.state.phase} finished=${lamp?.finished.join(',')} lamp=${lampLogs(gg.state).join(' | ')}`
    );

    // (h) ngày 27 không có đêm, đêm 30 không rọi; M1 không có trường mới (4 replay vàng M1 giữ hash: §13 của sim:test).
    const h27 = newFull('ti_sao', 3870);
    setClock(h27, 20, 59);
    step(h27, 1);
    stepUntil(h27, (st) => st.day === 28, 200);
    const no27 = h27.state.phase === 'rollcall_morning' && lampLogs(h27.state).length === 0 && h27.state.nightLamp === undefined;
    const h30 = newFull('ti_sao', 3871);
    jumpPhase(h30, 'night30');
    step(h30, 1);
    teleport(h30, 'ti_sao', 25, 20);
    step(h30, 1260);
    const no30 = lampLogs(h30.state).length === 0 && h30.state.nightLamp === undefined;
    const m1 = new SimSession(soloParams('ti_sao', 3872, 'm1'));
    setClock(m1, 16, 59);
    teleport(m1, 'ti_sao', 45, 10); // xưởng M1 → vắng 17:00 (tăng Cảnh giác qua increaseCanhGiac)
    step(m1, 1);
    stepUntil(m1, (st) => st.phase === 'bath', 300);
    jumpPhase(m1, 'night30_m1');
    step(m1, 200);
    const m1Json = JSON.stringify(m1.state);
    const m1Clean =
      m1.state.canhGiac >= 1 && !m1Json.includes('"nightLamp"') && !m1Json.includes('"storyPause"') && !m1Json.includes('"canhGiacRaisedToday"');
    check('T038-6h-no-sweep-day27-night30-m1', no27 && no30 && m1Clean, `27=${no27} 30=${no30} m1 sạch=${m1Clean} (cg m1=${m1.state.canhGiac})`);
  }

  // ============ #7 Bảng 5.2.2 — mỗi dòng đúng ngày, đúng giờ (±1 phút truyện) ============
  {
    const pending: string[] = [];
    const at = (day: number, h: number, m: number, actor: ActorId = 'ti_sao', extra?: (s: SimSession) => void) => {
      const s = newFull(actor, 3870 + day + h);
      setPath(s, 'day', day);
      extra?.(s);
      setClock(s, h, m);
      step(s, 1);
      return s;
    };
    const tile = (s: SimSession, x: number, y: number) => tileCharAt(getLevel('full'), s.state, x, y);
    const hasEnemy = (s: SimSession, uid: string) => s.state.enemies.some((e) => e.uid === uid);
    const untilMin = (s: SimSession, minutes: number) => stepUntil(s, (st) => st.clockMinutes >= minutes, 2400);

    pending.push('27 7:00 Ông Cả thì thầm (T-040)', '27 14:00 Ông Cả bị giải xuống hầm (T-040)', '27 18:30 W2 + Dạy gõ Hai Lò (T-040)');

    // 27 · 11:00 H1 (chỉ ngày 27)
    const h1 = at(27, 10, 59);
    const h1Before = h1.state.h1State.triggered;
    stepUntil(h1, (st) => st.h1State.triggered, 200);
    const h1Min = h1.state.clockMinutes;
    const h1d28 = at(28, 11, 0);
    step(h1d28, 2);
    check('T038-7-27-1100-H1', !h1Before && h1.state.h1State.active && Math.abs(h1Min - 660) <= 1 && !h1d28.state.h1State.triggered, `trước=${h1Before} lúc=${h1Min} ngày28=${h1d28.state.h1State.triggered}`);

    // 27 · 18:30 tối trong buồng: khóa buồng, AI về chỗ nằm (W1 không giới hạn giờ; W2, Dạy gõ chờ T-040)
    const e27 = at(27, 18, 29);
    untilMin(e27, 18 * 60 + 30);
    const locked = tile(e27, 9, 21) === 'i' && tile(e27, 9, 24) === 'i';
    const inDorm = zoneOf(e27, 'hai_lo') === 'buong_nam' && zoneOf(e27, 'ut_ren') === 'buong_nu';
    check('T038-7-27-1830-evening-dorm', e27.state.phase === 'evening' && locked && inDorm, `phase=${e27.state.phase} khóa=${locked} AI ở buồng=${inDorm}`);

    // 28 · 9:00–10:00 buổi thăm (phòng thăm khóa ngày 27, 29)
    const v27 = at(27, 9, 30);
    const v28 = at(28, 9, 30);
    const v29 = at(29, 9, 30);
    const v28b = at(28, 8, 59);
    check(
      'T038-7-28-0900-visit-only-28',
      tile(v28, 29, 33) === 'D' && tile(v27, 29, 33) === 'd' && tile(v29, 29, 33) === 'd' && tile(v28b, 29, 33) === 'd' &&
        hasEnemy(v28, 'g_k1_tham') && !hasEnemy(v27, 'g_k1_tham') && !hasEnemy(v29, 'g_k1_tham'),
      `cửa (29,33): 27=${tile(v27, 29, 33)} 28=${tile(v28, 29, 33)} 29=${tile(v29, 29, 33)} 28 8:59=${tile(v28b, 29, 33)}`
    );

    // 28, 29 · 10:00–11:00 thư ký vắng
    for (const day of [28, 29]) {
      const c = at(day, 9, 59);
      const before = hasEnemy(c, 'clerk_vp');
      untilMin(c, 10 * 60 + 1);
      const away = !hasEnemy(c, 'clerk_vp');
      untilMin(c, 11 * 60 + 1);
      const back = hasEnemy(c, 'clerk_vp');
      check(`T038-7-${day}-1000-clerk-away`, before && away && back, `9:59=${before} 10:01 vắng=${away} 11:01=${back}`);
    }

    // 28 · 11:00 manh mối 1 (mảnh giấy dưới bát, giữ E 1 s ở giờ cơm)
    const readClue = (h: number, m: number) => {
      const s = at(28, h, m);
      teleport(s, 'ti_sao', 46, 26);
      step(s, 1);
      sendInput(s, { interact: true });
      step(s, 24);
      sendInput(s, {});
      step(s, 1);
      return s.state.cluesRead.includes('clue_1');
    };
    check('T038-7-28-1100-clue-1', readClue(11, 0) && !readClue(10, 58), '');

    // 28 · 12:00–14:00 Dạy gõ của Út (xưởng)
    const teach = (h: number, m: number) => {
      const s = at(28, h, m);
      teleport(s, 'ut_ren', 45, 18);
      teleport(s, 'ti_sao', 46, 18);
      step(s, 1);
      sendInput(s, { interact: true });
      step(s, 82);
      sendInput(s, {});
      step(s, 1);
      return s.state.taughtKnockActors.includes('ti_sao');
    };
    check('T038-7-28-1200-teach-knock-ut', teach(12, 1) && !teach(11, 50), '');
    pending.push('28 12:00–14:00 Dạy gõ Út chỉ ngày 28 (hiện mở mọi ngày — T-041)');

    // 28, 29 · 14:00–15:00 giờ khám trạm xá
    const k = (day: number, h: number, m: number) => tile(at(day, h, m), 66, 21);
    check(
      'T038-7-28-29-1400-clinic-door',
      k(28, 14, 30) === 'I' && k(29, 14, 30) === 'I' && k(27, 14, 30) === 'i' && k(28, 15, 1) === 'i',
      `28=${k(28, 14, 30)} 29=${k(29, 14, 30)} 27=${k(27, 14, 30)} 28 15:01=${k(28, 15, 1)}`
    );

    // 28 · 17:30 cảnh riêng Hai Lò (chỉ ngày 28)
    const p28 = at(28, 17, 29, 'hai_lo');
    const pBefore = p28.state.haiLoPrivate.triggered;
    stepUntil(p28, (st) => st.haiLoPrivate.triggered, 100);
    const pMin = p28.state.clockMinutes;
    const p29 = at(29, 17, 31, 'hai_lo');
    step(p29, 2);
    check('T038-7-28-1730-private-scene', !pBefore && p28.state.haiLoPrivate.modalOpen && Math.abs(pMin - 1050) <= 1 && !p29.state.haiLoPrivate.triggered, `trước=${pBefore} lúc=${pMin} ngày29=${p29.state.haiLoPrivate.triggered}`);

    // 28 · 19:00 khám buồng lớn → H3 (chỉ ngày 28)
    const h3 = newFull('ti_sao', 3890);
    setPath(h3, 'day', 28);
    setClock(h3, 18, 59);
    step(h3, 1);
    const h3Before = h3.state.h3State.triggered;
    stepUntil(h3, (st) => st.h3State.triggered, 100);
    const h3Min = h3.state.clockMinutes;
    const h3d29 = newFull('ti_sao', 3891);
    setPath(h3d29, 'day', 29);
    setClock(h3d29, 19, 1);
    step(h3d29, 2);
    check('T038-7-28-1900-H3', !h3Before && h3.state.h3State.active && Math.abs(h3Min - 1140) <= 1 && !h3d29.state.h3State.triggered, `trước=${h3Before} lúc=${h3Min} ngày29=${h3d29.state.h3State.triggered}`);

    // 28 · 20:00 W3 ở góc gõ buồng nam
    const w3 = (h: number, m: number) => {
      const s = at(28, h, m, 'ti_sao', (x) => setPath(x, 'h3State.triggered', true));
      teleport(s, 'ti_sao', 5, 17);
      step(s, 1);
      s.enqueue({ type: 'w3_start', playerId: LOCAL_PLAYER });
      step(s, 1);
      return s.state.knockState.w3Stage;
    };
    check('T038-7-28-2000-W3', w3(20, 0) === 'part1_waiting_confirm' && w3(19, 58) === 'not_started', '');

    pending.push('29 6:00 bánh tét trả về cổng bếp → W4 (T-043)');

    // 29 · 11:00 dấu hiệu 1, 12:00 dấu hiệu 2 (nếu bep_khai; không có ở ngày 28)
    const sig = at(29, 10, 59, 'ti_sao', (x) => setPath(x, 'flags.bep_khai', true));
    const sigBefore = sig.state.signFishSeen;
    stepUntil(sig, (st) => st.signFishSeen, 100);
    const fishMin = sig.state.clockMinutes;
    untilMin(sig, 11 * 60 + 59);
    const wallBefore = sig.state.signWallSeen;
    stepUntil(sig, (st) => st.signWallSeen, 100);
    const wallMin = sig.state.clockMinutes;
    const sig28 = at(28, 12, 5, 'ti_sao', (x) => setPath(x, 'flags.bep_khai', true));
    step(sig28, 2);
    check(
      'T038-7-29-1100-1200-signs',
      !sigBefore && Math.abs(fishMin - 660) <= 1 && !wallBefore && Math.abs(wallMin - 720) <= 1 && !sig28.state.signFishSeen && !sig28.state.signWallSeen,
      `dấu hiệu 1 lúc ${fishMin}, dấu hiệu 2 lúc ${wallMin}, ngày 28: ${sig28.state.signFishSeen}/${sig28.state.signWallSeen}`
    );

    // 29 · 19:00 đối chất mở (không mở ngày 28, không trước 19:00)
    const conf = (day: number, h: number, m: number) => {
      const s = at(day, h, m, 'ti_sao', (x) => {
        setPath(x, 'h3State.triggered', true);
        setPath(x, 'actors.hai_lo.ganBo', 70);
      });
      s.enqueue({ type: 'confront_start', playerId: LOCAL_PLAYER });
      step(s, 1);
      return s.state.confrontation.triggered;
    };
    check('T038-7-29-1900-confrontation', conf(29, 19, 0) && !conf(29, 18, 58) && !conf(28, 19, 5), '');

    pending.push('29 21:00 bảng kế hoạch (T-043)');

    // 30 · hoạt cảnh 40 s
    const mon = newFull('ti_sao', 3892);
    jumpPhase(mon, 'day30_montage');
    step(mon, 1);
    let monTicks = 0;
    while (mon.state.phase === 'day30_montage' && monTicks < 1000) {
      mon.stepOnce();
      monTicks++;
    }
    check('T038-7-30-montage-40s', mon.state.phase === 'night30' && Math.abs(monTicks + 1 - 800) <= 1, `hoạt cảnh ${monTicks + 1} tick`);

    for (const p of pending) console.log(`    [t038] #7 CHƯA NỐI (việc sau): ${p}`);
  }

  // ============ #8 Đợi (T) dừng đúng mốc theo ngày; không tua qua điểm danh, Hội ý, cảnh riêng, cờ dừng đồng hồ ============
  {
    const runStops = (day: 27 | 28 | 29) => {
      const s = newFull('ti_sao', 3880 + day);
      if (day !== 27) setPath(s, 'day', day);
      step(s, 1);
      const stops: number[] = [];
      let guard = 0;
      while (guard++ < 60) {
        const dayBefore = s.state.day;
        // Hội ý / cảnh truyện đang chạy: Đợi bị từ chối (đồng hồ đứng) → chạy tới khi xong.
        if (s.state.h1State.active || s.state.h3State.active || s.state.haiLoPrivate.modalOpen) {
          const c0 = s.state.clockMinutes;
          skip(s);
          if (s.state.clockMinutes !== c0) return { stops, blockedOk: false };
          stepUntil(s, (st) => !st.h1State.active && !st.h3State.active && !st.haiLoPrivate.modalOpen, 2000);
          continue;
        }
        skip(s);
        if (s.state.day !== dayBefore || s.state.phase === 'night') {
          stops.push(1260);
          break;
        }
        stops.push(Math.round(s.state.clockMinutes));
      }
      return { stops, blockedOk: true };
    };
    for (const day of [27, 28, 29] as const) {
      const r = runStops(day);
      const want = [...FULL_WAIT_STOPS_BY_DAY[day]];
      check(`T038-8-wait-stops-day${day}`, r.blockedOk && JSON.stringify(r.stops) === JSON.stringify(want), `được ${r.stops.join(',')} cần ${want.join(',')}`);
    }
    // Spec: đúng danh sách mốc theo ngày (dữ liệu).
    const spec = {
      27: [360, 420, 660, 720, 840, 1020, 1050, 1110, 1260],
      28: [360, 540, 600, 660, 720, 840, 1020, 1050, 1110, 1140, 1200, 1260],
      29: [360, 600, 660, 720, 840, 1020, 1050, 1110, 1140, 1260],
    };
    check('T038-8-wait-stops-data', JSON.stringify(FULL_WAIT_STOPS_BY_DAY) === JSON.stringify(spec), JSON.stringify(FULL_WAIT_STOPS_BY_DAY));

    // Điểm danh 17:00 được xử lý (Tí ở xưởng bị tính vắng) trước khi Đợi tua tiếp.
    const r = newFull('ti_sao', 3885);
    setClock(r, 16, 0);
    teleport(r, 'ti_sao', 45, 18);
    step(r, 1);
    skip(r);
    const at17 = r.state.phase === 'rollcall_afternoon' && r.state.logs.some((l) => l.tag === 'rollcall' && l.message.includes('vắng'));
    skip(r);
    check('T038-8-wait-handles-rollcall', at17 && r.state.phase === 'bath', `17:00 xử lý=${at17} rồi ${r.state.phase}`);
  }

  // ============ #10 Phân khu lao động 5.2.1 (chơi đơn, 3–4 người, 2 người) ============
  {
    const table: Record<27 | 28 | 29, Record<ActorId, [string, string]>> = {
      27: { ti_sao: ['xuong', 'san_trong'], hai_lo: ['xuong', 'bep'], thay_khai: ['xuong', 'san_trong'], ut_ren: ['xuong', 'xuong'] },
      28: { ti_sao: ['san_trong', 'xuong'], hai_lo: ['bep', 'bep'], thay_khai: ['hanh_lang_vp', 'hanh_lang_vp'], ut_ren: ['xuong', 'xuong'] },
      29: { ti_sao: ['xuong', 'san_trong'], hai_lo: ['bep', 'bep'], thay_khai: ['hanh_lang_vp', 'xuong'], ut_ren: ['xuong', 'xuong'] },
    };
    const zoneTile: Record<string, { x: number; y: number }> = {
      xuong: { x: 45, y: 20 },
      san_trong: { x: 30, y: 26 },
      bep: { x: 60, y: 27 },
      hanh_lang_vp: { x: 60, y: 22 },
    };
    const probe = (params: NewGameParams) => {
      const s = new SimSession(params);
      const bad: string[] = [];
      for (const day of [27, 28, 29] as const) {
        for (const [phase, h] of [['work_morning', 7], ['work_afternoon', 15]] as Array<[PhaseId, number]>) {
          const st: GameState = JSON.parse(JSON.stringify(s.state));
          st.day = day;
          st.phase = phase;
          st.clockMinutes = h * 60;
          for (const id of ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'] as ActorId[]) {
            for (const [zid, t] of Object.entries(zoneTile)) {
              const p = tileCenterPx(t);
              const kind = getActorZone(st, p.x, p.y, id).kind;
              const own = table[day][id][phase === 'work_morning' ? 0 : 1];
              const expected = params.players.length === 2 ? null : zid === own ? 'valid' : 'suspicious';
              if (expected && kind !== expected) bad.push(`${day} ${phase} ${id}@${zid}=${kind}`);
            }
          }
        }
      }
      return { s, bad };
    };
    const solo = probe(fullParams('ti_sao', 3810));
    const four = probe({
      seed: 3811,
      mainActor: 'ti_sao',
      levelId: 'full',
      mode: 'online',
      players: (['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'] as ActorId[]).map((id, i) => ({ id: `p${i}`, name: `P${i}`, actorId: id })),
    });
    const three = probe({
      seed: 3812,
      mainActor: 'ti_sao',
      levelId: 'full',
      mode: 'online',
      players: (['ti_sao', 'hai_lo', 'ut_ren'] as ActorId[]).map((id, i) => ({ id: `p${i}`, name: `P${i}`, actorId: id })),
    });
    // 2 người (Tí + Khải): ngày 28 sáng Tí sân trong / Khải HL VP → chung "xưởng" (ưu tiên xưởng > bếp > sân > HL VP), khu gốc vẫn hợp lệ.
    const two = probe({
      seed: 3813,
      mainActor: 'ti_sao',
      levelId: 'full',
      mode: 'online',
      players: [
        { id: 'p0', name: 'P0', actorId: 'ti_sao' },
        { id: 'p1', name: 'P1', actorId: 'thay_khai' },
      ],
    });
    const st2: GameState = JSON.parse(JSON.stringify(two.s.state));
    st2.day = 28;
    st2.phase = 'work_morning';
    st2.clockMinutes = 7 * 60;
    const k2 = (id: ActorId, z: string) => getActorZone(st2, tileCenterPx(zoneTile[z]).x, tileCenterPx(zoneTile[z]).y, id).kind;
    const twoOk =
      k2('ti_sao', 'xuong') === 'valid' &&
      k2('ti_sao', 'san_trong') === 'valid' &&
      k2('thay_khai', 'xuong') === 'valid' &&
      k2('thay_khai', 'hanh_lang_vp') === 'valid' &&
      k2('thay_khai', 'bep') === 'suspicious' &&
      k2('hai_lo', 'xuong') === 'suspicious';
    check(
      'T038-10-labor-zones',
      solo.bad.length === 0 && four.bad.length === 0 && three.bad.length === 0 && twoOk,
      `đơn: ${solo.bad.join('; ')} | 4 người: ${four.bad.join('; ')} | 3 người: ${three.bad.join('; ')} | 2 người ok=${twoOk}`
    );
  }

  // ============ #11 Lính tăng cường đổi lộ trình ở đầu mỗi giai đoạn (bản full) ============
  {
    const s = newFull('ti_sao', 3820);
    setPath(s, 'day', 28);
    setPath(s, 'h3State.triggered', true);
    setPath(s, 'haiLoPrivate.triggered', true);
    setPath(s, 'canhGiac', 2);
    setClock(s, 7, 0);
    step(s, 110); // vào sau 5 s
    const seen: string[] = [];
    const snap = (label: string) => {
      const t1 = s.state.enemies.find((e) => e.uid === 'reinforce_t1');
      const t2 = s.state.enemies.find((e) => e.uid === 'reinforce_t2');
      seen.push(`${label}:${t1?.patrolId ?? '-'}/${t2?.patrolId ?? '-'}`);
    };
    snap('work_morning');
    const want: Record<string, string> = {
      work_morning: 'R_T1_xuong/R_T2_k3',
      meal: 'R_T1_nhaan/R_T2_san',
      work_afternoon: 'R_T1_xuong/R_T2_k3',
      rollcall_afternoon: '-/-',
      bath: 'R_T1_san/R_T2_hlbuong',
      evening: 'R_T1_hlbuong/R_T2_sansau',
      night: 'R_T1_hlbuong/R_T2_sansau',
    };
    let entryOk = true;
    for (let i = 0; i < 20 && s.state.phase !== 'night'; i++) {
      const before = s.state.phase;
      if (before === 'evening' && s.state.clockMinutes >= 20 * 60) {
        teleport(s, 'ti_sao', 10, 17);
        step(s, 1);
      }
      skip(s);
      if (s.state.phase !== before) {
        snap(s.state.phase);
        // Vừa vào giai đoạn: lính đứng ở ô vào (cửa khu gần nhất) của lộ trình mới, mới đi được ≤ 1 tick.
        for (const tier of ['T1', 'T2'] as const) {
          const e = s.state.enemies.find((x) => x.uid === (tier === 'T1' ? 'reinforce_t1' : 'reinforce_t2'));
          const def = FULL_REINFORCEMENTS.find((r) => r.tier === tier && r.phases.includes(s.state.phase));
          if (!e || !def) continue;
          const p = tileCenterPx(def.entry);
          if (Math.hypot(e.x - p.x, e.y - p.y) > 4) entryOk = false;
        }
      }
    }
    // Sáng 29: Cảnh giác 2 → 1 (hôm qua không tăng) → T2 rời đi ngay đầu giai đoạn điểm danh, T1 vào lại lúc 6:00 trên lộ trình xưởng.
    skip(s); // hết đêm
    const t2Gone = !s.state.enemies.some((e) => e.uid === 'reinforce_t2') && !s.state.pendingReinforcements.some((p) => p.tier === 'T2');
    const cg29 = s.state.canhGiac;
    skip(s); // 6:00
    step(s, 2);
    snap(`d29-${s.state.phase}`);
    const ok =
      seen.every((x) => {
        const [label, routes] = x.split(':');
        return want[label] === undefined || want[label] === routes;
      }) &&
      seen.some((x) => x.startsWith('night:')) &&
      seen[seen.length - 1] === 'd29-work_morning:R_T1_xuong/-' &&
      t2Gone &&
      cg29 === 1 &&
      entryOk;
    check('T038-11-reinforcement-route-per-phase', ok, `${seen.join(' | ')} · sáng29 cg=${cg29} T2 rời=${t2Gone}`);
  }

  // ============ #13 Móc dừng đồng hồ truyện ============
  {
    const s = newFull('ti_sao', 3830);
    setPath(s, 'day', 28);
    setClock(s, 7, 0);
    step(s, 2);
    setPath(s, 'storyPause', { w2: true });
    step(s, 1);
    const c0 = s.state.clockMinutes;
    const e0 = s.state.phaseElapsedMs;
    const g0 = s.state.enemies.find((e) => e.uid === 'g_k1_san')!;
    const gx0 = g0.x;
    const gy0 = g0.y;
    step(s, 100);
    skip(s); // Đợi bị từ chối khi đồng hồ đang dừng
    const g1 = s.state.enemies.find((e) => e.uid === 'g_k1_san')!;
    const frozen = s.state.clockMinutes === c0 && s.state.phaseElapsedMs === e0;
    const patrolMoved = Math.hypot(g1.x - gx0, g1.y - gy0) > 16;
    setPath(s, 'storyPause.w2', false);
    step(s, 1);
    const resumedFrom = s.state.clockMinutes;
    step(s, 20);
    const resumed = s.state.phaseElapsedMs === e0 + 21 * 50 && s.state.clockMinutes > c0 && resumedFrom - c0 < 0.2;
    // Hàm cho T-040 (gọi từ storyEvents.ts): bật/tắt, tắt hết thì trường biến mất.
    const tmp: GameState = JSON.parse(JSON.stringify(s.state));
    setStoryPause(tmp, 'teach', true);
    const onOk = isStoryClockPaused(tmp);
    setStoryPause(tmp, 'teach', false);
    const offOk = !isStoryClockPaused(tmp) && tmp.storyPause === undefined;
    check(
      'T038-13-story-pause-hook',
      frozen && patrolMoved && resumed && onOk && offOk,
      `đứng=${frozen} lính đi=${patrolMoved} chạy lại=${resumed} (từ ${c0.toFixed(2)} → ${s.state.clockMinutes.toFixed(2)}) helper=${onOk}/${offOk}`
    );
  }

}
