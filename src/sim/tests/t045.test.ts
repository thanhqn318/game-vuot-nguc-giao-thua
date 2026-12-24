import { EARS, earsRangeTiles, PATROL } from '../../data/enemies';
import { FULL_NIGHT30, LEVEL_FULL } from '../../data/levelsFull';
import { NIGHT30_FULL } from '../../data/night30';
import { CELLAR_RIDDLES, KNOCK_TIMING, KNOCK_WORDS, W3_STORY } from '../../data/puzzles';
import { safeSpotForLevel } from '../../data/schedule';
import { INFORMER_PUBLIC_LINES, NPC_LINES_M2, ONG_CA_INFORMER_LINES, SUSPECT_INFO } from '../../data/storyFull';
import { INFORMER_RULES } from '../../data/suspicion';
import { recordNotebookProgress } from '../../systems/storage';
import { informerClueLines, profileClueLines, utClueLine } from '../../ui/clueText';
import { getInformerView, getRustleTick, groupHasInformerClue, isInCameraFrame, w3Part2Frames } from '../full/informer';
import { buildKnockPlayback } from '../knockSchedule';
import { getLevel, isSolidTile, pxToTile, TILE, tileCenterPx } from '../level';
import { SimSession } from '../session';
import { fullParams, LOCAL_PLAYER, soloParams, stateHash } from '../state';
import { computeSafeCeilingState } from '../stealth';
import { canHearKnockEntry } from '../storyEvents';
import { holdInteract, sendPlayerCommand } from '../tools/scenario';
import { ActorId, EnemyState, SuspectId } from '../types';
import { check, jumpPhase, setClock, setPath, step, switchActor, teleport, teleportPx } from './harness';

/**
 * T-045 — Kẻ chỉ điểm xoay vòng (và T-042 #7 (m): nghi phạm vắng mặt ban đêm, làm ở T-045 theo Producer).
 * Phép thử bí mật trên mạng (#2, #12) ở `src/net/secrecyTests.ts` (`net:test`, `net:test:long`).
 * `debug` chỉ dựng tiền điều kiện; việc được kiểm đi bằng lệnh người chơi + bước mô phỏng.
 */
export const title = 'T-045 kẻ chỉ điểm xoay vòng; T-042 #7 (m) nghi phạm vắng ban đêm';

const ALL: readonly SuspectId[] = ['tu_keo', 'do_luong', 'nam_cuoi'];
/** #1: ba seed ghi lại, ra đủ ba người (QA dùng lại được). */
export const INFORMER_SEEDS: Readonly<Record<SuspectId, number>> = { tu_keo: 7, do_luong: 1, nam_cuoi: 2 };
const T = (ms: number): number => Math.ceil(ms / 50);
const L = LOCAL_PLAYER;

const game = (id: SuspectId, main: ActorId = 'ti_sao'): SimSession => new SimSession(fullParams(main, INFORMER_SEEDS[id]));
const informer = (s: SimSession): EnemyState | undefined => s.state.enemies.find((e) => e.suspectId === s.state.chiDiemId);
const suspects = (s: SimSession): EnemyState[] => s.state.enemies.filter((e) => e.kind === 'suspect');
const setEnemy = (s: SimSession, id: SuspectId, patch: Record<string, unknown>): void => {
  const i = s.state.enemies.findIndex((e) => e.suspectId === id);
  for (const [k, v] of Object.entries(patch)) setPath(s, `enemies.${i}.${k}`, v);
};
const logText = (s: SimSession): string => s.state.logs.map((l) => l.message).join('\n');
/** Không tên nghi phạm nào trong log chung / bong bóng (thứ mọi máy nhận). */
const namesIn = (text: string): SuspectId[] => ALL.filter((id) => text.includes(SUSPECT_INFO[id].name));

/** Ngày `day`, `h:m`; các cảnh truyện 17:30 / 19:00 coi như đã qua trừ khi ca cần. */
function at(s: SimSession, day: 27 | 28 | 29, h: number, m: number, opts: { h3?: boolean } = {}): void {
  setPath(s, 'day', day);
  setPath(s, 'h1State.triggered', true);
  setPath(s, 'haiLoPrivate.triggered', true);
  if (!opts.h3) setPath(s, 'h3State.triggered', true);
  setClock(s, h, m);
  step(s, 1);
}

/** Đặt `actor` (đang được cầm) mang đồ cấm ngay trước mặt kẻ thật, chờ tới lúc hắn thấy. Trả true nếu hắn bắt đầu đi báo. */
function letInformerSee(s: SimSession, actor: ActorId, maxTicks = 80): boolean {
  setPath(s, `actors.${actor}.bag`, ['wire']);
  setPath(s, `actors.${actor}.bagPayloads`, [null]);
  for (let i = 0; i < maxTicks && !s.state.suspectReport; i++) {
    const e = informer(s);
    if (!e) return false;
    const r = (e.angleDeg * Math.PI) / 180;
    teleportPx(s, actor, e.x + Math.cos(r) * 32, e.y + Math.sin(r) * 32);
    step(s, 1);
  }
  return s.state.suspectReport !== null;
}
/** Bỏ đồ cấm và đi khỏi (để không bị thấy lần hai). */
function hide(s: SimSession, actor: ActorId): void {
  setPath(s, `actors.${actor}.bag`, []);
  setPath(s, `actors.${actor}.bagPayloads`, []);
  teleport(s, actor, 24, 19);
  step(s, 1);
}
function tapQ(s: SimSession): void {
  sendPlayerCommand(s, { type: 'skill', playerId: L });
  step(s, 2);
  sendPlayerCommand(s, { type: 'skill_release', playerId: L });
  step(s, 1);
}
function solveW3(s: SimSession, actor: ActorId = 'ti_sao'): void {
  teleport(s, actor, 5, 17);
  step(s, 1);
  sendPlayerCommand(s, { type: 'w3_start', playerId: L });
  step(s, 2);
  for (const w of ['Lính', 'Không', 'Mái']) {
    sendPlayerCommand(s, { type: 'knock_tap', playerId: L, quickWord: w });
    step(s, 2);
  }
}

export function run(): void {
  seeds();
  w3();
  bowlClue();
  cellar();
  utRecognizes();
  report();
  eavesdrop();
  exposed();
  night30();
  suspectsAtNight();
  wiring();
}

/* ---------------- #1 ---------------- */
function seeds(): void {
  const got = ALL.map((id) => game(id).state.chiDiemId);
  check('T045-1-three-seeds-three-informers', got.every((x, i) => x === ALL[i]), got.join(','));
  check('T045-1-same-seed-same-informer', ALL.every((id) => stateHash(game(id).state) === stateHash(game(id).state)), '');
  check('T045-1-m1-always-tu-keo', [1, 2, 7].every((n) => new SimSession(soloParams('ut_ren', n, 'm1')).state.chiDiemId === 'tu_keo'), '');
}

/* ---------------- #3: W3 phần 2 ---------------- */
function w3(): void {
  const labels = new Set<string>();
  for (const id of ALL) {
    const info = SUSPECT_INFO[id];
    const s = game(id);
    at(s, 28, 20, 5);
    teleport(s, 'ti_sao', 5, 17);
    step(s, 1);
    sendPlayerCommand(s, { type: 'w3_start', playerId: L });
    step(s, 1);
    const part1 = s.state.knockState.recentWords.filter((w) => w.sender === 'ong_ca');
    const ti = s.state.actors.ti_sao;
    check(`T045-3-part1-audible-at-corner-${id}`, part1.length === 2 && part1.every((w) => canHearKnockEntry(s.state, w, ti.x, ti.y)), JSON.stringify(part1.map((w) => [w.fromTx, w.fromTy])));
    solveW3(s);
    const gait = s.state.knockState.recentWords.find((w) => w.label);
    const taps = gait ? buildKnockPlayback([gait]) : [];
    const gaps = taps.slice(1).map((t, i) => t.offsetMs - taps[i].offsetMs);
    labels.add(gait?.label ?? '');
    check(
      `T045-3-gait-of-real-informer-${id}`,
      gait?.label === info.footstepLabel &&
        info.footstepLabel.startsWith('nhịp bước:') &&
        !info.footstepLabel.includes('?') &&
        gait.rawPattern === info.footstepPattern &&
        JSON.stringify(gaps) === JSON.stringify([...info.tapDurationsMs]),
      `${gait?.label} ${gait?.rawPattern} ${JSON.stringify(gaps)}`
    );
    // '-' phát bằng mẫu dài: audioDirector ghép khóa `sfx-knock_cellar` + `_long` từ cờ này.
    check(
      `T045-3-long-taps-${id}`,
      gait?.audioKey === 'cellar' && taps.map((t) => (t.long ? '-' : '.')).join('') === info.footstepPattern,
      taps.map((t) => (t.long ? '-' : '.')).join('')
    );
    const v = getInformerView(s.state, L);
    check(
      `T045-3-frames-in-order-${id}`,
      JSON.stringify(v.w3Frames) ===
        JSON.stringify([W3_STORY.part2Frames[0], W3_STORY.part2Frames[1], info.ongCaGaitFrames[0], info.footstepLabel, info.ongCaNotAWordFrame, info.ongCaGaitFrames[1]]) &&
        v.clue2Text === info.clue2Text &&
        s.state.cluesRead.includes('clue_2'),
      JSON.stringify(v.w3Frames)
    );
    check(`T045-3-public-log-nameless-${id}`, !logText(s).includes(info.footstepLabel) && namesIn(logText(s)).length === 0, namesIn(logText(s)).join(','));
  }
  check('T045-3-three-different-sets', labels.size === 3 && new Set(ALL.map((x) => w3Part2Frames(x).join())).size === 3, [...labels].join(' | '));

  // Nhánh chi_diem_lo (D17): không nhịp bước, không manh mối 2, vẫn có 4 từ + lộ trình (W3 xong).
  const lo = game('do_luong');
  at(lo, 28, 20, 5);
  setPath(lo, 'flags.chi_diem_lo', true);
  solveW3(lo);
  const loWords = lo.state.knockState.recentWords.map((w) => w.words.join(' · '));
  check(
    'T045-3-exposed-branch',
    lo.state.puzzlesSolved.W3 === true &&
      !lo.state.cluesRead.includes('clue_2') &&
      !lo.state.knockState.recentWords.some((w) => w.label) &&
      loWords.includes(ONG_CA_INFORMER_LINES.w3ChiDiemLoKnockWords.join(' · ')) &&
      W3_STORY.unlockedWords.every((w) => lo.state.wordsLearned.includes(w)) &&
      ONG_CA_INFORMER_LINES.w3ChiDiemLoFrames.every((f) => getInformerView(lo.state, L).w3Frames?.includes(f)),
    loWords.join(' / ')
  );

  // Ngày 27 chưa có W3 (manh mối 2 không mở sớm).
  const d27 = game('tu_keo');
  at(d27, 27, 20, 5);
  solveW3(d27);
  check('T045-3-no-w3-on-day-27', d27.state.knockState.w3Stage === 'not_started' && !d27.state.cluesRead.includes('clue_2'), d27.state.knockState.w3Stage);

  // M1: vẫn Tư Kéo, không trường mới nào của T-045 trong trạng thái (4 replay vàng giữ hash).
  const m1 = new SimSession(soloParams('ut_ren', 7, 'm1'));
  switchActor(m1, 'ti_sao');
  setPath(m1, 'h3State.triggered', true);
  setPath(m1, 'haiLoPrivate.triggered', true);
  setClock(m1, 20, 5);
  teleport(m1, 'ti_sao', 5, 9);
  step(m1, 2);
  sendPlayerCommand(m1, { type: 'w3_start', playerId: L });
  step(m1, 2);
  for (const w of ['Lính', 'Không', 'Mái']) {
    sendPlayerCommand(m1, { type: 'knock_tap', playerId: L, quickWord: w });
    step(m1, 2);
  }
  const m1Gait = m1.state.knockState.recentWords.find((w) => w.label);
  check(
    'T045-3-m1-unchanged',
    m1Gait?.label === W3_STORY.footstepLabel && !('privateTo' in m1Gait) && m1.state.informer === undefined && m1.state.guestView === undefined,
    `${m1Gait?.label} informer=${JSON.stringify(m1.state.informer)}`
  );
}

/* ---------------- #4 ---------------- */
function bowlClue(): void {
  for (const id of ALL) {
    const s = game(id);
    at(s, 28, 11, 5);
    teleport(s, 'ti_sao', 46, 27);
    step(s, 1);
    holdInteract(s, 1200);
    const v = getInformerView(s.state, L);
    check(
      `T045-4-bowl-is-real-informers-${id}`,
      v.clue1Text === SUSPECT_INFO[id].clue1Text && v.notice === SUSPECT_INFO[id].clue1Text && !logText(s).includes(SUSPECT_INFO[id].clue1Text),
      `${v.clue1Text} · ${s.state.actors.ti_sao.bubble?.text}`
    );
  }
  const early = game('tu_keo');
  at(early, 27, 11, 5);
  teleport(early, 'ti_sao', 46, 27);
  step(early, 1);
  holdInteract(early, 1200);
  check('T045-4-no-clue-on-day-27', !early.state.cluesRead.includes('clue_1'), early.state.cluesRead.join(','));
}

/* ---------------- #5: câu đố hầm ---------------- */
function cellar(): void {
  const inCellar = (id: SuspectId, before: (s: SimSession) => void = () => undefined): SimSession => {
    const s = game(id);
    at(s, 28, 20, 5);
    before(s);
    setPath(s, 'actors.ti_sao.inCellar', true);
    setPath(s, 'actors.ti_sao.cellarPhasesLeft', 2);
    const cell = safeSpotForLevel('full', 'ham');
    teleport(s, 'ti_sao', cell.x, cell.y);
    step(s, 1);
    return s;
  };
  /** Trả lời bằng tiếng gõ thật: bấm, giữ (ngắn 100 ms / dài 400 ms), nhả; rồi im cho hết từ. */
  const answer = (s: SimSession, word: string): void => {
    for (const c of KNOCK_WORDS.find((w) => w.word === word)!.pattern) {
      sendPlayerCommand(s, { type: 'knock_press', playerId: L });
      step(s, c === '-' ? 8 : 2);
      sendPlayerCommand(s, { type: 'knock_tap', playerId: L, durationMs: c === '-' ? 400 : 100 });
      step(s, 4);
    }
    step(s, T(KNOCK_TIMING.wordBreakMs));
  };
  for (const id of ALL) {
    const info = SUSPECT_INFO[id];
    const s = inCellar(id);
    answer(s, 'Đợi');
    const v1 = getInformerView(s.state, L);
    const gait = s.state.knockState.recentWords.find((w) => w.label);
    check(
      `T045-5-first-missing-is-clue2-${id}`,
      v1.clue2Text === info.clue2Text && v1.clue1Text === undefined && gait?.label === info.footstepLabel && v1.notice === info.ongCaGaitFrames[0],
      `${v1.clue2Text} · ${v1.notice}`
    );
    step(s, 3 * T(INFORMER_RULES.noticeMs) + 6); // các khung của manh mối 2 hiện hết
    answer(s, 'Bếp');
    const lead = getInformerView(s.state, L).notice;
    step(s, T(INFORMER_RULES.noticeMs) + 2);
    const v2 = getInformerView(s.state, L);
    check(
      `T045-5-then-clue1-retold-${id}`,
      v2.clue1Text === info.clue1Text && lead === CELLAR_RIDDLES.rewards.clue1Lead && v2.notice === info.ongCaClue1Line,
      `${lead} → ${v2.notice}`
    );
    check(`T045-5-log-nameless-${id}`, namesIn(logText(s)).length === 0 && !logText(s).includes(info.clue1Text), '');
  }
  const both = inCellar('nam_cuoi', (s) => setPath(s, 'cluesRead', ['clue_1', 'clue_2']));
  answer(both, 'Đợi');
  check('T045-5-both-clues-found', getInformerView(both.state, L).notice === CELLAR_RIDDLES.rewards.bothCluesFound, String(getInformerView(both.state, L).notice));
  const lo = inCellar('nam_cuoi', (s) => setPath(s, 'flags.chi_diem_lo', true));
  answer(lo, 'Đợi');
  check(
    'T045-5-already-exposed',
    getInformerView(lo.state, L).notice === CELLAR_RIDDLES.rewards.chiDiemLo && lo.state.cluesRead.length === 0,
    String(getInformerView(lo.state, L).notice)
  );
}

/* ---------------- #6 ---------------- */
function utRecognizes(): void {
  const near = (s: SimSession): void => {
    const e = informer(s)!;
    teleportPx(s, 'ut_ren', e.x + 30, e.y);
    step(s, 2);
  };
  for (const id of ALL) {
    const s = game(id, 'ut_ren');
    at(s, 28, 7, 0);
    const e = informer(s)!;
    teleportPx(s, 'ut_ren', e.x + 60, e.y);
    step(s, 1);
    const far = s.state.utRecognizedSuspect;
    near(s);
    const text = SUSPECT_INFO[id].utWalkText;
    check(
      `T045-6-line-on-ut-machine-${id}`,
      !far && s.state.utRecognizedSuspect && s.state.utRecognizedDay === 28 && getInformerView(s.state, L).utText === text && getInformerView(s.state, L).notice === text,
      `xa=${far} ngày=${s.state.utRecognizedDay} ${getInformerView(s.state, L).utText}`
    );
    check(
      `T045-6-not-in-common-list-${id}`,
      !s.state.cluesRead.some((c) => c.startsWith('ut_walk')) &&
        !informerClueLines(s.state, L).join('\n').includes(text) &&
        utClueLine(s.state, L) === text &&
        s.state.actors.ut_ren.bubble?.text !== text &&
        !logText(s).includes(text) &&
        groupHasInformerClue(s.state),
      s.state.cluesRead.join(',')
    );
  }
  // Chơi đơn, nhân vật chính không phải Út: Út nhận ra (ghi ngày) nhưng dòng không hiện và không tính là manh mối của nhóm.
  const other = game('tu_keo', 'ti_sao');
  at(other, 28, 7, 0);
  near(other);
  check(
    'T045-6-solo-other-main-hidden',
    other.state.utRecognizedSuspect && other.state.utRecognizedDay === 28 && getInformerView(other.state, L).utText === undefined && !groupHasInformerClue(other.state),
    JSON.stringify(getInformerView(other.state, L))
  );
}

/* ---------------- #7: báo cáo ---------------- */
function report(): void {
  const office = INFORMER_RULES.reportWalkTile;
  const level = getLevel('full');
  const nextTo = level.zones.some((z) => z.id === 'van_phong' && office.x === z.rect.x + z.rect.w && office.y >= z.rect.y && office.y < z.rect.y + z.rect.h);
  check('T045-7-walk-goal-is-office-door', nextTo && !isSolidTile(level, null, office.x, office.y), JSON.stringify(office));

  for (const id of ALL) {
    const s = game(id);
    at(s, 28, 7, 0);
    const seen = letInformerSee(s, 'ti_sao');
    const flaggedAtSight = s.state.actors.ti_sao.flaggedForSearchToday;
    const v = getInformerView(s.state, L);
    check(
      `T045-7-walk-line-when-in-frame-${id}`,
      seen && v.notice === SUSPECT_INFO[id].reportWalkText && v.walkText === SUSPECT_INFO[id].reportWalkText && groupHasInformerClue(s.state),
      `thấy=${seen} ${v.notice}`
    );
    hide(s, 'ti_sao');
    const start = { x: informer(s)!.x, y: informer(s)!.y };
    let onSolid = false;
    for (let i = 0; i < 396; i++) {
      step(s, 1);
      const t = pxToTile(informer(s)!.x, informer(s)!.y);
      if (isSolidTile(level, s.state, t.x, t.y)) onSolid = true;
    }
    const e = informer(s)!;
    const goal = tileCenterPx(office);
    check(
      `T045-7-really-walks-to-office-${id}`,
      s.state.suspectReport !== null && !onSolid && Math.hypot(e.x - goal.x, e.y - goal.y) <= 3 * TILE && Math.hypot(e.x - start.x, e.y - start.y) > 8 * TILE,
      `từ ${pxToTile(start.x, start.y).x},${pxToTile(start.x, start.y).y} tới ${pxToTile(e.x, e.y).x},${pxToTile(e.x, e.y).y}, còn ${s.state.suspectReport?.remainingMs} ms`
    );
    check(`T045-7-nothing-before-20s-${id}`, s.state.canhGiac === 0 && s.state.actors.ti_sao.suspicion === 0 && !flaggedAtSight, `cg=${s.state.canhGiac} sus=${s.state.actors.ti_sao.suspicion}`);
    step(s, 12);
    const st = s.state;
    check(
      `T045-7-consequence-${id}`,
      st.suspectReport === null && st.actors.ti_sao.suspicion === 30 && st.canhGiac === 1 && st.actors.ti_sao.flaggedForSearchToday && getInformerView(st, L).notice === INFORMER_PUBLIC_LINES.reportedYou,
      `sus=${st.actors.ti_sao.suspicion} cg=${st.canhGiac} ${getInformerView(st, L).notice}`
    );
    check(`T045-7-public-lines-nameless-${id}`, namesIn(logText(s) + st.enemies.map((x) => x.bubble?.text ?? '').join()).length === 0, namesIn(logText(s)).join(','));
    let back = false;
    for (let i = 0; i < 900 && !back; i++) {
      step(s, 1);
      back = s.state.informer?.walk === undefined;
    }
    const wp0 = informer(s)!.waypointIndex;
    step(s, 200);
    check(`T045-7-back-on-patrol-${id}`, back && informer(s)!.waypointIndex !== wp0, `về=${back}`);
    check(`T045-7-no-stuck-${id}`, !s.state.logs.some((l) => l.tag === 'patrol_stuck' && l.message.includes('suspect')), '');
  }

  // Bị khám 17:00: người bị báo, không cần Nghi ngờ >= 30.
  const search = game('do_luong');
  at(search, 28, 14, 30);
  letInformerSee(search, 'ti_sao');
  teleport(search, 'ti_sao', 24, 19);
  setPath(search, 'actors.ti_sao.bag', ['wire']);
  step(search, 405);
  setPath(search, 'actors.ti_sao.suspicion', 0);
  setPath(search, 'suspectReport', null);
  setClock(search, 16, 59);
  step(search, 80);
  check('T045-7-searched-at-17', !search.state.actors.ti_sao.bag.includes('wire'), `${search.state.phase} ${search.state.actors.ti_sao.bag.join(',')}`);

  // Chặn bằng Ăn nói của Khải (chạm Q thật).
  const talk = game('nam_cuoi', 'thay_khai');
  at(talk, 28, 7, 0);
  letInformerSee(talk, 'thay_khai');
  const e1 = informer(talk)!;
  teleportPx(talk, 'thay_khai', e1.x + 12, e1.y);
  step(talk, 1);
  tapQ(talk);
  check(
    'T045-7-cut-by-khai-talk',
    talk.state.suspectReport === null && informer(talk)!.talkedBy === 'thay_khai' && logText(talk).includes(INFORMER_PUBLIC_LINES.reportCut) && namesIn(logText(talk)).length === 0,
    `${informer(talk)!.alertState}`
  );
  hide(talk, 'thay_khai');
  step(talk, 500);
  check('T045-7-cut-means-no-consequence', talk.state.canhGiac === 0 && talk.state.actors.thay_khai.suspicion < 30 && !talk.state.actors.thay_khai.flaggedForSearchToday, `cg=${talk.state.canhGiac}`);

  // Chặn bằng huýt sáo: phải KÉO được hắn (hắn là người gần nhất đi xem), không phải chỉ làm hắn quay mặt.
  const whistle = (nearest: boolean): SimSession => {
    const s = game('do_luong');
    at(s, 28, 7, 0);
    letInformerSee(s, 'ti_sao');
    const e = informer(s)!;
    if (!nearest) setEnemy(s, 'tu_keo', { x: e.x, y: e.y - 2 * TILE, alertState: 'idle' });
    teleportPx(s, 'ti_sao', e.x, nearest ? e.y - 40 : e.y - 3 * TILE);
    setPath(s, 'actors.ti_sao.bag', []);
    setPath(s, 'actors.ti_sao.bagPayloads', []);
    step(s, 1);
    sendPlayerCommand(s, { type: 'skill', playerId: L });
    step(s, 2);
    return s;
  };
  const pulled = whistle(true);
  const turned = whistle(false);
  check(
    'T045-7-cut-by-whistle-only-if-pulled',
    pulled.state.suspectReport === null && informer(pulled)!.alertState === 'investigate' && turned.state.suspectReport !== null && informer(turned)!.alertState !== 'investigate',
    `kéo=${informer(pulled)!.alertState}/${pulled.state.suspectReport === null} quay=${informer(turned)!.alertState}/${turned.state.suspectReport !== null}`
  );

  // H1 = b: không báo cáo tới hết 28, Nghe lỏm vẫn chạy; ngày 29 báo lại.
  const h1b = (day: 28 | 29): SimSession => {
    const s = game('tu_keo');
    at(s, day, 7, 0);
    setPath(s, 'h1State.winningChoice', 'b');
    letInformerSee(s, 'ti_sao', 40);
    return s;
  };
  const b28 = h1b(28);
  const b29 = h1b(29);
  check('T045-7-h1b-blocks-until-end-of-28', b28.state.suspectReport === null && !b28.state.actors.ti_sao.flaggedForSearchToday && b29.state.suspectReport !== null, '');

  // Ngoài khung camera: không dòng, không manh mối. Ô biên của phép xét khung.
  const s0 = game('tu_keo');
  const a = { x: 40 * TILE, y: 20 * TILE };
  check(
    'T045-7-camera-frame',
    isInCameraFrame(s0.state, a, a.x + 220, a.y) && !isInCameraFrame(s0.state, a, a.x + 241, a.y) && !isInCameraFrame(s0.state, a, a.x, a.y + 140) &&
      // Sát mép trái bản đồ camera bị kẹp: thấy xa hơn về bên phải.
      isInCameraFrame(s0.state, { x: 40, y: a.y }, 440, a.y),
    ''
  );
  check('T045-7-no-notice-when-out-of-frame', outOfFrameReport(), '');

  // D3: chỉ thấy hắn đi báo, chưa đọc manh mối nào → H3 b mở cho người chơi; AI Khải vẫn không dựa vào dòng đó (D4).
  const h3 = game('do_luong');
  at(h3, 28, 7, 0, { h3: true });
  letInformerSee(h3, 'ti_sao');
  hide(h3, 'ti_sao');
  setPath(h3, 'suspectReport', null);
  setClock(h3, 19, 0);
  step(h3, 2);
  const noClueRead = h3.state.cluesRead.length === 0;
  sendPlayerCommand(h3, { type: 'h3_vote', playerId: L, choice: 'b', suspectId: 'do_luong' });
  step(h3, 1);
  const accepted = h3.state.h3State.votes.ti_sao;
  step(h3, 400);
  check('T045-7-seeing-him-walk-opens-h3b', noClueRead && accepted === 'b', `đã đọc=${h3.state.cluesRead.join()} phiếu=${accepted}`);
  check('T045-7-ai-khai-ignores-walk-line', h3.state.h3State.aiVotes.thay_khai?.choice === 'c', JSON.stringify(h3.state.h3State.aiVotes.thay_khai));
  const none = game('do_luong');
  at(none, 28, 18, 59, { h3: true });
  setClock(none, 19, 0);
  step(none, 2);
  sendPlayerCommand(none, { type: 'h3_vote', playerId: L, choice: 'b', suspectId: 'do_luong' });
  step(none, 1);
  check('T045-7-no-clue-keeps-h3b-closed', none.state.h3State.votes.ti_sao === undefined, String(none.state.h3State.votes.ti_sao));
}

function outOfFrameReport(): boolean {
  // Chơi đơn: AI Khải đứng Chờ mang đồ cấm trước mặt kẻ thật, người chơi cầm Tí ở buồng nam (khung camera không có hắn).
  const s = game('do_luong');
  at(s, 28, 7, 0);
  teleport(s, 'ti_sao', 7, 17);
  setPath(s, 'actors.thay_khai.aiMode', 'wait');
  const ok = letInformerSee(s, 'thay_khai');
  step(s, 2);
  const v = getInformerView(s.state, L);
  return ok && v.notice === undefined && v.walkText === undefined && !groupHasInformerClue(s.state);
}

/* ---------------- #8: Nghe lỏm ---------------- */
function eavesdrop(): void {
  check(
    'T045-8-ears-row',
    [1, 2, 3].map((l) => EARS.suspect.voiceV[l as 1 | 2 | 3]).join() === '2,4,8' &&
      [1, 2, 3].every((l) => EARS.suspect.actionN[l as 1 | 2 | 3] === 0) &&
      [1, 2, 3].map((l) => earsRangeTiles('suspect', 'V', l as 1 | 2 | 3, false)).join() === '2,4,8' &&
      [1, 2, 3].map((l) => earsRangeTiles('suspect', 'V', l as 1 | 2 | 3, true)).join() === '1,3,8',
    ''
  );
  /** Hai người chơi cạnh nhau ở sân, kẻ thật cách `tiles` ô, cùng nói mức `level` trong 1 s. Hai nghi phạm kia ở `othersAt`. */
  const talk = (tiles: number, level: 1 | 2 | 3, meter: number, othersAt: [number, number], ticks = 20): SimSession => {
    const s = new SimSession({
      ...fullParams('hai_lo', INFORMER_SEEDS.nam_cuoi),
      mode: 'online',
      players: [
        { id: 'a', name: 'A', actorId: 'hai_lo' },
        { id: 'b', name: 'B', actorId: 'thay_khai' },
      ],
    });
    setPath(s, 'h1State.triggered', true);
    setClock(s, 7, 0);
    setPath(s, 'eavesdropMeter', meter);
    teleport(s, 'hai_lo', 26, 21);
    teleport(s, 'thay_khai', 26, 22);
    step(s, 1);
    const pin = (id: SuspectId, tx: number, ty: number): void => setEnemy(s, id, { x: tx * TILE + 8, y: ty * TILE + 8, alertState: 'idle' });
    for (let i = 0; i < ticks; i++) {
      pin('nam_cuoi', 26 + tiles, 21);
      pin('tu_keo', othersAt[0], 21);
      pin('do_luong', othersAt[1], 21);
      if (i % 8 === 0) for (const p of ['a', 'b']) s.enqueue({ type: 'voice_level', playerId: p, level });
      step(s, 1);
    }
    return s;
  };
  const m = (s: SimSession): number => s.state.eavesdropMeter;
  const v1 = [talk(2, 1, 0, [36, 37]), talk(3, 1, 0, [36, 37])].map(m);
  const v2 = [talk(4, 2, 0, [36, 37]), talk(5, 2, 0, [36, 37])].map(m);
  check('T045-8-range-v1-2-tiles', v1[0] > 3 && v1[0] <= 4.2 && v1[1] === 0, v1.join(' / '));
  check('T045-8-range-v2-4-tiles', v2[0] > 9 && v2[0] <= 10.5 && v2[1] === 0, v2.join(' / '));
  // Thanh chỉ theo KẺ THẬT: hai người kia đứng sát mà hắn ở xa → không tăng.
  check('T045-8-innocents-do-not-fill', m(talk(12, 2, 0, [27, 28])) === 0, '');

  // > 50: cả nghi phạm trong 8 ô khựng lại, nghiêng tai; người ở xa thì không.
  const loud = talk(3, 2, 60, [27, 37]);
  const by = (s: SimSession, id: SuspectId): EnemyState => s.state.enemies.find((e) => e.suspectId === id)!;
  check(
    'T045-8-all-suspects-near-lean',
    (by(loud, 'nam_cuoi').listenMs ?? 0) > 0 && (by(loud, 'tu_keo').listenMs ?? 0) > 0 && !by(loud, 'do_luong').listenMs && getRustleTick(loud.state) !== null,
    suspects(loud).map((e) => `${e.suspectId}:${e.listenMs}`).join(' ')
  );
  const before = by(loud, 'tu_keo').x;
  step(loud, 10);
  const frozen = by(loud, 'tu_keo').x === before;
  step(loud, 200);
  check('T045-8-lean-then-walk-on', frozen && !by(loud, 'tu_keo').listenMs && by(loud, 'tu_keo').x !== before, '');
  check('T045-8-quiet-below-50', getRustleTick(talk(3, 2, 20, [27, 28]).state) === null, '');

  // Đầy → lo_ke_hoach, ghi nơi và ngày; không tăng Cảnh giác; log chung không nói ai.
  const full = talk(3, 2, 95, [36, 37]);
  check(
    'T045-8-full-records-place-and-day',
    full.state.flags.lo_ke_hoach && full.state.eavesdropSpotLabel === 'Sân trong' && full.state.informer?.eavesdropDay === 27 && full.state.canhGiac === 0 && namesIn(logText(full)).length === 0,
    `${full.state.eavesdropSpotLabel} ngày ${full.state.informer?.eavesdropDay}`
  );
}

/* ---------------- #9: chi_diem_lo ---------------- */
function exposed(): void {
  for (const id of ALL) {
    const s = game(id);
    at(s, 28, 18, 58, { h3: true });
    setPath(s, 'cluesRead', ['clue_1']);
    setPath(s, 'actors.ti_sao.ganBo', 80); // Tí dẫn, cả nhóm nghe theo → b thắng bằng phiếu thật
    setClock(s, 19, 0);
    step(s, 2);
    sendPlayerCommand(s, { type: 'h3_vote', playerId: L, choice: 'b', suspectId: id });
    for (let i = 0; i < 500 && s.state.h3State.phase !== 'reveal'; i++) step(s, 1);
    const byVote = s.state.flags.chi_diem_lo && s.state.h3State.winningSuspect === id;
    const sawInRevealed = informer(s) !== undefined;
    let ledTicks = 0;
    for (let i = 0; i < 200 && s.state.h3State.active; i++) {
      step(s, 1);
      if (s.state.informer?.ledAway && informer(s)) ledTicks++;
    }
    check(
      `T045-9-led-away-3s-after-reveal-${id}`,
      byVote && sawInRevealed && Math.abs(ledTicks - T(INFORMER_RULES.ledAwayMs)) <= 2 && informer(s) === undefined && suspects(s).length === 2,
      `phiếu=${byVote} trong lúc lật=${sawInRevealed} dẫn ${ledTicks} tick còn ${suspects(s).length}`
    );
    check(`T045-9-line-${id}`, logText(s).includes(SUSPECT_INFO[id].ledAwayText), getInformerView(s.state, L).notice ?? '');
    // Sáng 29: Ông Cả gõ Không · Ai · Đâu và nói câu chuyển trại. (Chờ dòng "Lính dẫn…" hiện hết 5 s rồi mới bấm Đợi.)
    step(s, T(INFORMER_RULES.noticeMs));
    for (let i = 0; i < 40 && s.state.day === 28; i++) {
      sendPlayerCommand(s, { type: 'skip_phase', playerId: L });
      step(s, 2);
    }
    for (const a of ['ti_sao', 'hai_lo', 'thay_khai'] as const) if (s.state.day === 28) teleport(s, a, 7, 18);
    for (let i = 0; i < 1300 && s.state.day === 28; i++) step(s, 1);
    step(s, 2);
    const knock = s.state.knockState.recentWords.find((w) => w.sender === 'ong_ca' && w.words.join(' · ') === 'Không · Ai · Đâu');
    const ti = s.state.actors.ti_sao;
    const first = getInformerView(s.state, L).notice;
    step(s, T(INFORMER_RULES.noticeMs) + 1);
    const second = getInformerView(s.state, L).notice;
    check(
      `T045-9-morning-29-transfer-${id}`,
      s.state.day === 29 && informer(s) === undefined && Boolean(knock) && canHearKnockEntry(s.state, knock!, ti.x, ti.y) && first === ONG_CA_INFORMER_LINES.transferFrames[0] && second === ONG_CA_INFORMER_LINES.transferFrames[1],
      `ngày ${s.state.day} gõ=${knock?.words.join(' ')} "${first}" / "${second}"`
    );
  }
  // Lộ giữa lúc đang đi báo → thôi ngay, không hậu quả, không dòng "cắt ngang". Nghe lỏm cũng thôi.
  const s = game('tu_keo');
  at(s, 28, 7, 0);
  letInformerSee(s, 'ti_sao');
  hide(s, 'ti_sao');
  setPath(s, 'flags.chi_diem_lo', true);
  setPath(s, 'eavesdropMeter', 40);
  step(s, 2);
  const stopped = s.state.suspectReport === null;
  letInformerSee(s, 'ti_sao', 40);
  step(s, 420);
  check('T045-9-stops-at-once', stopped && s.state.canhGiac === 0 && s.state.eavesdropMeter === 40 && !logText(s).includes(INFORMER_PUBLIC_LINES.reportCut), `cg=${s.state.canhGiac}`);
}

/* ---------------- #10: đêm 30 ---------------- */
function night30(): void {
  const uid = FULL_NIGHT30.informerBeachGuard.uid;
  const at30 = (id: SuspectId, early: boolean, lo: boolean, sec: number): SimSession => {
    const s = game(id);
    jumpPhase(s, 'night30');
    setPath(s, 'flags.lo_ke_hoach', early);
    setPath(s, 'flags.chi_diem_lo', lo);
    setPath(s, 'night30H5Resolved', true);
    step(s, 1);
    setPath(s, 'phaseElapsedMs', sec * 1000 - 500);
    step(s, 1);
    return s;
  };
  const beach = (s: SimSession): number => s.state.enemies.filter((e) => e.patrolId === 'R_dem30_k4_bailach').length;
  for (const id of ALL) {
    const info = SUSPECT_INFO[id];
    for (const [early, sec, text] of [
      [true, NIGHT30_FULL.loReportEarlySec, info.night30EarlyReportText],
      [false, NIGHT30_FULL.loReportLateSec, info.night30AlarmRunText],
    ] as const) {
      const s = at30(id, early, false, sec);
      const n0 = beach(s);
      const before = s.state.enemies.some((e) => e.uid === uid);
      step(s, 14);
      const g = s.state.enemies.find((e) => e.uid === uid);
      check(
        `T045-10-night30-${early ? '2340' : '0005'}-${id}`,
        !before && beach(s) === n0 + 1 && getInformerView(s.state, L).notice === text && g?.bubble?.text === NPC_LINES_M2.guardNight30.reinforce,
        `${getInformerView(s.state, L).notice} lính bãi ${n0} → ${beach(s)}`
      );
    }
  }
  const lo = at30('tu_keo', true, true, NIGHT30_FULL.loReportEarlySec);
  step(lo, 14);
  setPath(lo, 'phaseElapsedMs', NIGHT30_FULL.loReportLateSec * 1000);
  step(lo, 4);
  check('T045-10-exposed-no-report', !lo.state.enemies.some((e) => e.uid === uid) && getInformerView(lo.state, L).notice === undefined, '');
}

/* ---------------- T-042 #7 (m) ---------------- */
function suspectsAtNight(): void {
  const spawnUids = LEVEL_FULL.enemySpawns.filter((e) => e.kind === 'suspect').map((e) => e.uid);
  /** Tới đêm bằng phím Đợi từ 20:58, mọi người ở buồng. */
  const toNight = (id: SuspectId, day: 28 | 29, before: (s: SimSession) => void = () => undefined): SimSession => {
    const s = game(id, 'ut_ren');
    at(s, day, 20, 55);
    teleport(s, 'ut_ren', 9, 28);
    for (const [i, a] of (['ti_sao', 'hai_lo', 'thay_khai'] as const).entries()) teleport(s, a, 7 + i, 18);
    step(s, 1);
    before(s);
    for (let i = 0; i < 400 && s.state.phase !== 'night'; i++) step(s, 1);
    return s;
  };
  for (const day of [28, 29] as const) {
    const s = toNight('do_luong', day);
    step(s, 20); // giây 1 của đêm
    check(`T042-7m-absent-at-second-1-day${day}`, s.state.phase === 'night' && s.state.day === day && suspects(s).length === 0, `${s.state.phase} ${suspects(s).length}`);
    // Không ai trong danh sách người nghe / trần an toàn: đặt đúng chỗ cũ của họ thì trần bằng lúc bỏ hẳn họ khỏi bản đồ.
    const spawn = tileCenterPx(LEVEL_FULL.patrolRoutes.R_SUSPECT_2[0]);
    teleportPx(s, 'ut_ren', spawn.x, spawn.y);
    step(s, 1);
    const ceil = computeSafeCeilingState(s.state, 'ut_ren');
    check(`T042-7m-no-listener-no-recognition-day${day}`, ceil.raw >= 0 && !s.state.utRecognizedSuspect && s.state.eavesdropMeter === 0, JSON.stringify(ceil));
    step(s, 600);
    check(`T042-7m-absent-all-night-day${day}`, s.state.phase !== 'night' || suspects(s).length === 0, '');
  }
  const back = (lo: boolean): SimSession => {
    const s = toNight('do_luong', 28, (x) => {
      if (!lo) return;
      setPath(x, 'flags.chi_diem_lo', true);
      setPath(x, 'enemies', x.state.enemies.filter((e) => e.suspectId !== 'do_luong'));
    });
    for (let i = 0; i < 1300 && s.state.day === 28; i++) step(s, 1);
    return s;
  };
  const m = back(false);
  const atStart = suspects(m).every((e) => {
    const p = tileCenterPx(LEVEL_FULL.patrolRoutes[e.patrolId][0]);
    return Math.hypot(e.x - p.x, e.y - p.y) <= PATROL.arrivePx && e.waypointIndex <= 1;
  });
  check(
    'T042-7m-back-at-route-start-0530',
    m.state.day === 29 && m.state.phase === 'rollcall_morning' && spawnUids.every((u) => m.state.enemies.some((e) => e.uid === u)) && atStart,
    suspects(m).map((e) => `${e.uid}@${pxToTile(e.x, e.y).x},${pxToTile(e.x, e.y).y}`).join(' ')
  );
  const lo = back(true);
  step(lo, 200);
  check('T042-7m-exposed-stays-gone', lo.state.day === 29 && suspects(lo).length === 2 && informer(lo) === undefined, suspects(lo).map((e) => e.uid).join(','));
  check(
    'T042-7m-r-suspect-1-original-route',
    JSON.stringify(LEVEL_FULL.patrolRoutes.R_SUSPECT_1) === JSON.stringify([[24, 28], [52, 28], [52, 30], [44, 30], [44, 28]].map(([x, y]) => ({ x, y }))),
    JSON.stringify(LEVEL_FULL.patrolRoutes.R_SUSPECT_1)
  );

  // Báo cáo đang đếm dở lúc 21:00 → áp hậu quả ngay lúc vào đêm, không chờ hết 20 s, không hủy.
  const rep = toNight('nam_cuoi', 28, (s) => {
    letInformerSee(s, 'ut_ren');
    setPath(s, 'actors.ut_ren.bag', []);
    setPath(s, 'actors.ut_ren.bagPayloads', []);
    teleport(s, 'ut_ren', 9, 28);
    setClock(s, 20, 59);
    step(s, 1);
  });
  const st = rep.state;
  check(
    'T042-7m-report-in-progress-applies-at-21',
    st.phase === 'night' && st.phaseElapsedMs <= 100 && st.actors.ut_ren.suspicion === 30 && st.canhGiac === 1 && st.suspectReport === null && !logText(rep).includes(INFORMER_PUBLIC_LINES.reportCut),
    `${st.phase} ${st.phaseElapsedMs} ms sus=${st.actors.ut_ren.suspicion} cg=${st.canhGiac}`
  );
  step(rep, 420);
  check('T042-7m-report-applies-once', rep.state.actors.ut_ren.suspicion === 30 && rep.state.canhGiac === 1, `sus=${rep.state.actors.ut_ren.suspicion}`);
}

/* ---------------- #7 cuối, #11: không viết cứng tên; hồ sơ ngoài ván ---------------- */
const SOURCES = import.meta.glob<string>(['../../**/*.ts', '!../../data/**', '!../tests/**', '!../runSimTests.ts', '!../../net/*Tests.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

function wiring(): void {
  const bad: string[] = [];
  for (const [file, src] of Object.entries(SOURCES)) {
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
    for (const id of ALL) if (code.includes(SUSPECT_INFO[id].name)) bad.push(`${file}: ${SUSPECT_INFO[id].name}`);
  }
  check('T045-7-no-hardcoded-names', Object.keys(SOURCES).length > 40 && bad.length === 0, bad.join(' | ') || `${Object.keys(SOURCES).length} file`);

  // #11: hồ sơ ngoài ván ghi manh mối kèm mã người → ván sau hiện đúng chữ của kẻ thật ván đó.
  const s = game('nam_cuoi');
  setPath(s, 'cluesRead', ['clue_1', 'w4_unlocked']);
  step(s, 1);
  const meta = recordNotebookProgress(s.state);
  const lines = profileClueLines(meta.seenSuspectClues);
  check('T045-11-profile-keeps-real-informer', lines.length === 1 && lines[0].includes(SUSPECT_INFO.nam_cuoi.clue1Text), lines.join(' | '));
}
