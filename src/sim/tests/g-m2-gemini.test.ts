import { SUSPECT_INFO } from '../../data/storyFull';
import { getLevel, tileCenterPx } from '../level';
import { onNewDayStartFull } from '../full/day';
import { solveNextCellarRiddle } from '../full/puzzles';
import { evaluateFullEnding, getFullNight30MaskLevel, getFullNight30MatchWarning } from '../night30Full';
import { replayRecording, SimSession } from '../session';
import { fullParams, LOCAL_PLAYER } from '../state';
import { SuspectId } from '../types';
import { check, jumpPhase, sendInput, setClock, setPath, step, switchActor, teleportPx } from './harness';

/**
 * Ca G-M2-01…08 (trước đây `M2-01…08` trong runSimTests.ts §10) — do Gemini viết cho bản nháp M2.
 * ĐÂY LÀ CA ĐƠN VỊ, GÁN THẲNG TRẠNG THÁI BẰNG LỆNH debug, KHÔNG PHẢI TIÊU CHÍ M2 (spec M2 §2 dòng 69, T-035 #6).
 * Giữ lại làm lưới hồi quy cho code nháp. Tiêu chí M2 thật nằm ở file của từng việc (t038.test.ts…) và replay vàng.
 * Không chỉnh logic các ca này ngoài việc đổi tên; ca nào hỏng vì luật M2 mới thì việc sửa luật đó quyết định xóa/sửa ca.
 */
export const title = 'G-M2 (Gemini, ca đơn vị — không phải tiêu chí M2)';

export function run(): void {
  // G-M2-01: Khởi tạo full 80x39, 4 nhân vật chơi được, 2 đèn pha, xoay vòng cả 3 nghi phạm
  const seenSuspects = new Set<SuspectId>();
  for (let s = 1; s <= 40; s++) {
    const tmp = new SimSession(fullParams('ti_sao', s * 97));
    seenSuspects.add(tmp.state.chiDiemId);
  }
  const m2 = new SimSession(fullParams('ti_sao', 2027));
  const fullLv = getLevel('full');
  check(
    'G-M2-01-full-init-map-3suspects',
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

  // G-M2-02: H1 (11:00 ngày 27) + bẫy tin giả ngày 28 19:00 tự vạch mặt đúng chiDiemId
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
    'G-M2-02-h1-and-fake-rumor-trap',
    h1Opened && m2.state.flags.thu_tin_gia && m2.state.flags.chi_diem_lo && m2.state.fakeClueTriggeredBy === m2.state.chiDiemId,
    `h1=${h1Opened} lo=${m2.state.flags.chi_diem_lo} by=${m2.state.fakeClueTriggeredBy}`
  );

  // G-M2-03: H3 3 lựa chọn (b đúng -> loại nghi phạm sang ngày 29; b sai -> Cảnh giác +1, -15 Gắn bó)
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
    'G-M2-03-h3-full-b-right-and-wrong',
    h3Right.state.flags.chi_diem_lo && susRemoved && h3Wrong.state.canhGiac >= 1 && h3Wrong.state.actors.ut_ren.ganBo <= gbBefore - 15,
    `rightLo=${h3Right.state.flags.chi_diem_lo} rem=${susRemoved} wrongCg=${h3Wrong.state.canhGiac}`
  );

  // G-M2-04: Kỹ năng Khải (giải thích -30, viết thư/P5/thông hành R5 P10), H1=c khám Trạm xá 14h P7 -> Bảy Thận P9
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
    'G-M2-04-khai-skills-clinic-p7-p9-p10',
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

  // G-M2-05: W1 (gạch 2), W2 (2 câu đố hầm), W4 (cây 2), Đối chất ngày 29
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
    'G-M2-05-w1-w2-w4-confront',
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

  // G-M2-06: Đêm 30 đầy đủ 17 chùm pháo lẻ, liên tục 360..510, pháo thưa 510..585 báo động khi dũa -> 0:14 (60s)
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
    'G-M2-06-night30-full-firecrackers-sparse-alarm',
    warnBeforeFirst &&
      firstBurstMask === 1 &&
      contMask === 3 &&
      sparseMask === 0 &&
      n30f.state.night30Phase === 'alarm' &&
      Math.floor(n30f.state.clockMinutes) === 24 * 60 + 14 &&
      n30f.state.night30AlarmCountdownMs > 50_000,
    `warn=${warnBeforeFirst} m1=${firstBurstMask} cont=${contMask} sp=${sparseMask} ph=${n30f.state.night30Phase}`
  );

  // G-M2-07: Đánh giá kết cục KT5 / KT4 / KT2 / KT1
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
    'G-M2-07-endings-KT4-KT5-KT2-KT1',
    kt4 === 'KT4' && kt5 === 'KT5' && kt2MissingLedger === 'KT2' && kt1 === 'KT1',
    `kt4=${kt4} kt5=${kt5} kt2=${kt2MissingLedger} kt1=${kt1}`
  );

  // G-M2-08: Ngày 30 nghỉ Tết montage -> tự sang night30 21:00 + replay xác định trên bản full
  const mon = new SimSession(fullParams('ti_sao', 8801));
  jumpPhase(mon, 'day30_montage');
  for (let i = 0; i < 805; i++) step(mon, 1); // 40.25 s > 40 s montage
  const repM2 = replayRecording(ks.getRecording());
  check(
    'G-M2-08-day30-montage-transition-and-replay',
    mon.state.phase === 'night30' && mon.state.clockMinutes >= 21 * 60 && repM2.matches,
    `phase=${mon.state.phase} clock=${mon.state.clockMinutes} rep=${repM2.matches}`
  );
}
