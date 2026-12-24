import { CAMERA_RULES } from '../../data/camera';
import { ACTOR_ORDER } from '../../data/characters';
import { earsRangeTiles, ENEMY_STATS, PATROL } from '../../data/enemies';
import { FULL_FAKE_HIDING_SPOTS, FULL_H3_LINE } from '../../data/levelsFull';
import { CELLAR_RIDDLES, KNOCK_RULES, W3_STORY } from '../../data/puzzles';
import { INFORMER_PUBLIC_LINES, NPC_LINES_M2, ONG_CA_INFORMER_LINES, SUSPECT_INFO } from '../../data/storyFull';
import { INFORMER_RULES, INFORMER_UI_TEXT, SUSPICION } from '../../data/suspicion';
import { VOICE_PARAMS } from '../../data/voice';
import { increaseCanhGiac, LogFn, sendToCellar } from '../interact';
import { countObstaclesOnRay, findZoneAtPx, getLevel, isSolidTile, levelSizePx, pxToTile, TILE, TilePoint, tileCenterPx } from '../level';
import { moveWithCollision } from '../movement';
import { controllerOf, makeEnemyFromSpawn } from '../state';
import { voiceObstacleMultiplier } from '../stealth';
import { canHearKnockEntry, maybeTriggerEavesdropRaid, recordKnockWords } from '../storyEvents';
import {
  ActorId,
  ActorState,
  EnemyState,
  GameState,
  InformerState,
  InformerView,
  PhaseId,
  PlayerId,
  PlayerSlot,
  SuspectId,
  Vec2,
  VoiceLevel,
} from '../types';

/**
 * Bản đầy đủ — KẺ CHỈ ĐIỂM (T-045; GDD §5.6, §5.8.6; story §4, §10.4, §10.5; spec M2 D3, D4, D17).
 *
 * Một trong 3 nghi phạm là kẻ thật (`state.chiDiemId`, chọn theo seed). File này giữ mọi thứ riêng của hắn ở bản full:
 * đi báo (đi thật trên bản đồ), Út nhận ra, manh mối của kẻ thật, Nghe lỏm, bẫy tin giả, bị dẫn đi, chuyển trại.
 *
 * LUẬT GIỮ BÍ MẬT (T-045 #2) — sửa file này phải giữ, `net:test` kiểm bằng phép thử không phụ thuộc:
 * 1. Chuỗi nào nói lên hắn là ai KHÔNG được vào `state.logs`, bong bóng, hay trường nào của snapshot công khai. Nó chỉ đi
 *    qua `informerViewFor(state, máy)` → gói riêng của đúng máy được biết.
 * 2. Trạng thái mới đặt trong `state.informer` (không bao giờ gửi) và là trường TÙY CHỌN: M1 không tạo → giữ hash.
 * 3. Hành vi nhìn thấy được của 3 nghi phạm phải như nhau, trừ lúc hắn đi báo (D3: vị trí, hướng, khung hoạt ảnh).
 */

const SUSPECT_IDS: readonly SuspectId[] = ['tu_keo', 'do_luong', 'nam_cuoi'];

function inf(state: GameState): InformerState {
  return (state.informer ??= {});
}

export function findInformer(state: GameState): EnemyState | undefined {
  return state.enemies.find((e) => e.kind === 'suspect' && e.suspectId === state.chiDiemId);
}

/* ------------------------------------------------------------------ */
/* Dòng HUD theo từng máy                                               */
/* ------------------------------------------------------------------ */

/** Xếp một dòng HUD cho `to` (danh sách máy, hoặc `'all'`). Dòng sau chờ dòng trước hiện xong. */
export function pushInformerNotice(state: GameState, to: 'all' | readonly PlayerId[], text: string): void {
  const ids = to === 'all' ? Object.keys(state.players) : to;
  if (ids.length === 0) return;
  const queues = (inf(state).notices ??= {});
  for (const id of ids) {
    const q = (queues[id] ??= []);
    if (q.length < INFORMER_RULES.noticeQueueMax) q.push({ text, remainingMs: INFORMER_RULES.noticeMs });
  }
}

function stepNotices(state: GameState, dtMs: number): void {
  const queues = state.informer?.notices;
  if (!queues) return;
  for (const id of Object.keys(queues)) {
    const q = queues[id];
    if (q.length > 0) {
      q[0].remainingMs -= dtMs;
      if (q[0].remainingMs <= 0) q.shift();
    }
    if (q.length === 0) delete queues[id];
  }
  if (Object.keys(queues).length === 0) delete inf(state).notices;
}

/* ------------------------------------------------------------------ */
/* Ai được biết gì (D3, D4)                                             */
/* ------------------------------------------------------------------ */

function addPlayer(list: PlayerId[] | undefined, id: PlayerId): PlayerId[] {
  if (!list) return [id];
  return list.includes(id) ? list : [...list, id];
}

function grantClue(state: GameState, clue: 'clue_1' | 'clue_2', readers: readonly PlayerId[]): void {
  if (!state.cluesRead.includes(clue)) state.cluesRead.push(clue);
  const cr = (inf(state).clueReaders ??= {});
  for (const id of readers) cr[clue] = addPlayer(cr[clue], id);
}

/** Đã `chi_diem_lo` lúc giải W3 (D17) → W3 xong mà không có manh mối 2. */
function w3SolvedAfterReveal(state: GameState): boolean {
  return Boolean(state.puzzlesSolved.W3) && !state.cluesRead.includes('clue_2') && state.flags.chi_diem_lo;
}

/** #3: khung lời W3 phần 2 theo kẻ thật, đúng thứ tự story §10.4 (khung nhịp bước = phụ đề `footstepLabel`). */
export function w3Part2Frames(id: SuspectId): string[] {
  const s = SUSPECT_INFO[id];
  return [
    W3_STORY.part2Frames[0],
    W3_STORY.part2Frames[1],
    s.ongCaGaitFrames[0],
    s.footstepLabel,
    s.ongCaNotAWordFrame,
    s.ongCaGaitFrames[1],
  ];
}

/** Phần về kẻ chỉ điểm mà máy `playerId` được biết. M1 (kẻ cố định, giao diện cũ) → `undefined`. */
export function informerViewFor(state: GameState, playerId: PlayerId): InformerView | undefined {
  if (state.isM1) return undefined;
  const f = state.informer;
  const s = SUSPECT_INFO[state.chiDiemId];
  // Chơi đơn: người chơi thấy mọi manh mối nhóm đã có, trừ dòng của Út (D4).
  const solo = state.mode === 'solo';
  const knows = (clue: 'clue_1' | 'clue_2'): boolean =>
    state.cluesRead.includes(clue) && (solo || Boolean(f?.clueReaders?.[clue]?.includes(playerId)));

  const v: InformerView = {};
  if (knows('clue_1')) v.clue1Text = s.clue1Text;
  if (knows('clue_2')) {
    v.clue2Text = s.clue2Text;
    v.w3Frames = w3Part2Frames(state.chiDiemId);
  } else if (w3SolvedAfterReveal(state)) {
    v.w3Frames = [W3_STORY.part2Frames[0], ...ONG_CA_INFORMER_LINES.w3ChiDiemLoFrames];
  }
  if (f?.utShownTo === playerId) v.utText = s.utWalkText;
  if (f?.walkSeenBy?.includes(playerId)) v.walkText = s.reportWalkText;
  const notice = f?.notices?.[playerId]?.[0];
  if (notice) v.notice = notice.text;
  return v;
}

/** Giao diện đọc hàm này (máy khách: phần đã nhận trong gói riêng; chủ phòng / chơi đơn: tính tại chỗ). */
export function getInformerView(state: GameState, playerId: PlayerId): InformerView {
  return state.guestView?.informer ?? informerViewFor(state, playerId) ?? {};
}

/** Nhóm đã ĐỌC manh mối 1 hoặc nghe manh mối 2 — thứ duy nhất AI Khải dựa vào ở H3 (D4). */
export function groupHasReadClue(state: GameState): boolean {
  return state.cluesRead.includes('clue_1') || state.cluesRead.includes('clue_2');
}

/** Công khai (GDD 5.6 (2)): nhóm có ≥ 1 manh mối — kể cả dòng của Út và dòng "đi về phía văn phòng" ĐÃ HIỆN trên một máy. */
export function groupHasInformerClue(state: GameState): boolean {
  if (state.guestView) return state.guestView.groupHasClue;
  const f = state.informer;
  return groupHasReadClue(state) || f?.utShownTo !== undefined || Boolean(f?.walkSeenBy?.length);
}

/* ------------------------------------------------------------------ */
/* Manh mối 1 (bát cơm), manh mối 2 (nhịp bước), câu đố hầm              */
/* ------------------------------------------------------------------ */

/** #4: đọc xong mảnh giấy dưới bát (giờ cơm 28). Chữ của kẻ thật chỉ tới máy người đọc. */
export function completeBowlClue(state: GameState, actor: ActorState, log?: LogFn): void {
  if (state.day !== 28) {
    actor.bubble = { text: INFORMER_UI_TEXT.emptyBowl, remainingMs: 2000 };
    return;
  }
  const reader = controllerOf(state, actor.id);
  grantClue(state, 'clue_1', reader ? [reader] : []);
  actor.bubble = { text: 'Đọc mảnh giấy dưới bát.', remainingMs: 2000 };
  if (reader) pushInformerNotice(state, [reader], SUSPECT_INFO[state.chiDiemId].clue1Text);
  log?.(state, 'clue', 'Có người đọc mảnh giấy dưới bát cơm (Manh mối 1).');
}

/** Ô Ông Cả gõ từ hầm sang (chung cho W3 và hầm). */
export function cellarKnockTile(state: GameState): TilePoint {
  return { x: 3, y: state.isM1 ? 11 : 19 };
}

/** Những máy nghe được tiếng gõ phát từ `at` ngay lúc này (cùng luật nghe gõ tường). */
function playersHearingKnock(state: GameState, at: TilePoint): PlayerId[] {
  const out: PlayerId[] = [];
  for (const p of Object.values(state.players)) {
    if (state.mode === 'solo') {
      out.push(p.id);
      continue;
    }
    const a = p.actorId ? state.actors[p.actorId] : null;
    if (a && canHearKnockEntry(state, { fromTx: at.x, fromTy: at.y }, a.x, a.y)) out.push(p.id);
  }
  return out;
}

/**
 * #3: Ông Cả gõ "Ai · Đi · Đêm" rồi gõ lại nhịp bước của KẺ THẬT → manh mối 2. Lượt gõ nhịp bước chỉ gửi tới máy nghe được
 * (`privateTo`); log chung không ghi nhãn nhịp.
 */
function playGaitClue(state: GameState, log?: LogFn): void {
  const s = SUSPECT_INFO[state.chiDiemId];
  const at = cellarKnockTile(state);
  recordKnockWords(state, 'ong_ca', KNOCK_RULES.ongCaAudioKey, ['Ai', 'Đi', 'Đêm'], '... .- ---', at.x, at.y, log);
  const hearers = playersHearingKnock(state, at);
  state.knockState.recentWords.push({
    sender: 'ong_ca',
    audioKey: KNOCK_RULES.ongCaAudioKey,
    words: [],
    label: s.footstepLabel,
    rawPattern: s.footstepPattern,
    tapGapsMs: [...s.tapDurationsMs],
    tick: state.tick,
    fromTx: at.x,
    fromTy: at.y,
    privateTo: hearers,
  });
  if (state.knockState.recentWords.length > KNOCK_RULES.recentHistoryMax) state.knockState.recentWords.shift();
  log?.(state, 'knock', `Gõ (Ông Cả): ${INFORMER_UI_TEXT.gaitLog}`);
  grantClue(state, 'clue_2', hearers);
}

/** #3: W3 phần 2 (sau câu xác nhận). `chi_diem_lo` → nhánh D17: không gõ nhịp bước, không mở manh mối 2. */
export function playW3Part2(state: GameState, log?: LogFn): void {
  const at = cellarKnockTile(state);
  recordKnockWords(state, 'ong_ca', KNOCK_RULES.ongCaAudioKey, ['Có'], '..', at.x, at.y, log);
  if (state.flags.chi_diem_lo) {
    const L = ONG_CA_INFORMER_LINES;
    recordKnockWords(
      state,
      'ong_ca',
      KNOCK_RULES.ongCaAudioKey,
      [...L.w3ChiDiemLoKnockWords],
      L.w3ChiDiemLoKnockPattern,
      at.x,
      at.y,
      log
    );
    log?.(state, 'puzzle', 'W3 hoàn thành: Đã mở 4 từ (Giờ, Đêm, Lính, Mái) và lộ trình gác đêm 30!');
    return;
  }
  playGaitClue(state, log);
  log?.(state, 'puzzle', 'W3 hoàn thành: Đã mở 4 từ (Giờ, Đêm, Lính, Mái), lộ trình gác đêm 30 và Manh mối 2!');
}

/** #5: thưởng một câu đố hầm (story §10.5): `chi_diem_lo` → câu riêng · thiếu manh mối 2 → gõ nhịp bước · thiếu 1 → kể · đủ. */
export function grantCellarReward(state: GameState, solverId: ActorId | undefined, log?: LogFn): void {
  const R = CELLAR_RIDDLES.rewards;
  const reader = solverId ? controllerOf(state, solverId) : null;
  const to: PlayerId[] = reader ? [reader] : state.mode === 'solo' ? Object.keys(state.players) : [];
  if (state.flags.chi_diem_lo) {
    pushInformerNotice(state, to, R.chiDiemLo);
    return;
  }
  if (!state.cluesRead.includes('clue_2')) {
    playGaitClue(state, log);
    if (reader) grantClue(state, 'clue_2', [reader]);
    const s = SUSPECT_INFO[state.chiDiemId];
    pushInformerNotice(state, to, s.ongCaGaitFrames[0]);
    pushInformerNotice(state, to, s.ongCaNotAWordFrame);
    pushInformerNotice(state, to, s.ongCaGaitFrames[1]);
    log?.(state, 'ham', 'Ông Cả gõ trả Manh mối 2.');
    return;
  }
  if (!state.cluesRead.includes('clue_1')) {
    grantClue(state, 'clue_1', to);
    pushInformerNotice(state, to, R.clue1Lead);
    pushInformerNotice(state, to, SUSPECT_INFO[state.chiDiemId].ongCaClue1Line);
    log?.(state, 'ham', 'Ông Cả kể Manh mối 1.');
    return;
  }
  pushInformerNotice(state, to, R.bothCluesFound);
}

/* ------------------------------------------------------------------ */
/* Út nhận ra (#6, D4)                                                  */
/* ------------------------------------------------------------------ */

function stepUtRecognize(state: GameState): void {
  if (state.utRecognizedSuspect) return;
  const ut = state.actors.ut_ren;
  if (!ut || ut.inCellar) return;
  const e = findInformer(state);
  if (!e) return;
  if (Math.hypot(ut.x - e.x, ut.y - e.y) > INFORMER_RULES.utRecognizeTiles * TILE + 1e-6) return;
  state.utRecognizedSuspect = true;
  state.utRecognizedDay = state.day === 27 || state.day === 28 || state.day === 29 ? state.day : null;
  // Dòng chỉ hiện trên máy người cầm BAN ĐẦU Út (chơi đơn: chỉ khi nhân vật chính là Út). Không ai → không hiện,
  // và không tính là manh mối của nhóm. Không vào log chung, không vào danh sách manh mối chung, không dùng bong bóng của Út.
  const owner = state.originalOwner.ut_ren;
  if (owner !== null && state.players[owner]) {
    inf(state).utShownTo = owner;
    pushInformerNotice(state, [owner], SUSPECT_INFO[state.chiDiemId].utWalkText);
  }
}

/* ------------------------------------------------------------------ */
/* Đi báo (#7, D3)                                                       */
/* ------------------------------------------------------------------ */

/** (x, y) chắc chắn nằm trong khung camera của máy đang cầm `a`, dù camera lệch hết vùng chết (WorldScene.updateCamera). */
export function isInCameraFrame(state: GameState, a: Vec2, x: number, y: number): boolean {
  const size = levelSizePx(getLevel(state.levelId));
  const inAxis = (target: number, p: number, view: number, deadzone: number, world: number): boolean => {
    const clamp = (v: number): number => (world <= view ? (world - view) / 2 : Math.max(0, Math.min(world - view, v)));
    const lo = clamp(target - view / 2 - deadzone / 2);
    const hi = clamp(target - view / 2 + deadzone / 2);
    return p >= hi && p <= lo + view;
  };
  return (
    inAxis(a.x, x, CAMERA_RULES.viewW, CAMERA_RULES.deadzoneW, size.w) &&
    inAxis(a.y, y, CAMERA_RULES.viewH, CAMERA_RULES.deadzoneH, size.h)
  );
}

/** Kẻ thật vừa thấy việc cấm / đồ cấm: rời lộ trình, đi về phía văn phòng, hết 20 s thì báo. */
export function startReportFull(state: GameState, targetActorId: ActorId, reason: string, log?: LogFn): void {
  if (state.flags.chi_diem_lo || state.suspectReport) return;
  // H1 = b: từ sau H1 tới hết ngày 28 hắn không báo cáo (GDD 5.7).
  if (state.h1State.winningChoice === 'b' && state.day <= 28) return;
  const e = findInformer(state);
  if (!e) return;
  state.suspectReport = {
    suspectId: state.chiDiemId,
    targetActorId,
    remainingMs: INFORMER_RULES.reportDelayMs,
    reason,
  };
  inf(state).walk = { phase: 'out', path: [], planned: false, stuckMs: 0 };

  // D3: dòng có tên chỉ hiện trên máy có hắn trong khung camera lúc hắn bắt đầu đi. Không vào log chung.
  const seers: PlayerId[] = [];
  for (const p of Object.values(state.players)) {
    const a = p.actorId ? state.actors[p.actorId] : null;
    if (a && isInCameraFrame(state, a, e.x, e.y)) seers.push(p.id);
  }
  for (const id of seers) inf(state).walkSeenBy = addPlayer(state.informer?.walkSeenBy, id);
  pushInformerNotice(state, seers, SUSPECT_INFO[state.chiDiemId].reportWalkText);
  void log;
}

function stopReportWalk(state: GameState): void {
  const w = state.informer?.walk;
  if (w && w.phase === 'out') inf(state).walk = { phase: 'back', path: [], planned: false, stuckMs: 0 };
}

/** Hắn báo xong: hậu quả công khai (D3) — +30, Cảnh giác +1, khám 17:00, dòng HUD không nêu tên. */
function completeReport(state: GameState, log?: LogFn): void {
  const rep = state.suspectReport;
  if (!rep) return;
  state.suspectReport = null;
  stopReportWalk(state);
  const target = state.actors[rep.targetActorId];
  if (!target || target.inCellar) return;
  target.suspicion = Math.min(SUSPICION.max, target.suspicion + SUSPICION.informerReport);
  target.flaggedForSearchToday = true;
  const before = state.canhGiac;
  increaseCanhGiac(state, 1, target.id, 'bị báo cáo', log);
  if (state.canhGiac > before) {
    const holder = controllerOf(state, target.id);
    if (holder) pushInformerNotice(state, [holder], INFORMER_PUBLIC_LINES.reportedYou);
    pushInformerNotice(
      state,
      Object.keys(state.players).filter((id) => id !== holder),
      INFORMER_PUBLIC_LINES.reportedPublic
    );
  }
  if (target.suspicion >= SUSPICION.cellarAt) sendToCellar(state, target, log);
}

function stepReport(state: GameState, dtMs: number, log?: LogFn): void {
  const rep = state.suspectReport;
  if (!rep) return;
  const e = findInformer(state);
  if (state.flags.chi_diem_lo || !e) {
    // D17: lộ là thôi báo ngay.
    state.suspectReport = null;
    stopReportWalk(state);
    return;
  }
  // Khải Ăn nói hắn (T-039 `talkedBy`), hoặc Tí huýt sáo KÉO được hắn (hắn là người đi xem) → hủy bộ đếm.
  const talked = e.alertState === 'chatted' || e.talkedBy !== undefined;
  const whistled = e.alertState === 'investigate' && e.investigateReason === 'whistle';
  if (talked || whistled) {
    state.suspectReport = null;
    stopReportWalk(state);
    pushInformerNotice(state, 'all', INFORMER_PUBLIC_LINES.reportCut);
    log?.(state, 'informer', INFORMER_PUBLIC_LINES.reportCut);
    return;
  }
  rep.remainingMs = Math.max(0, rep.remainingMs - dtMs);
  if (rep.remainingMs <= 0) completeReport(state, log);
}

/* ---- Đi thật trên bản đồ ---- */

function tileFree(state: GameState, crates: ReadonlySet<string>, x: number, y: number): boolean {
  return !isSolidTile(getLevel(state.levelId), state, x, y) && !crates.has(`${x},${y}`);
}

/**
 * Đường 4 hướng ngắn nhất (theo ô) từ `from` tới `to`; không tới được thì tới ô đi được gần `to` nhất. Chạy một lần mỗi
 * chuyến đi. Trả các điểm ngoặt (px, tâm ô). Tất định: thứ tự hướng cố định.
 */
function planTilePath(state: GameState, from: TilePoint, to: TilePoint): Vec2[] {
  const grid = getLevel(state.levelId).grid;
  const w = grid[0].length;
  const h = grid.length;
  if (from.x < 0 || from.y < 0 || from.x >= w || from.y >= h) return [];
  const crates = new Set<string>();
  for (const c of Object.values(state.cratePositions)) {
    const half = TILE / 2 - 0.01;
    for (const [ox, oy] of [[-half, -half], [half, -half], [-half, half], [half, half]] as const) {
      const t = pxToTile(c.x + ox, c.y + oy);
      crates.add(`${t.x},${t.y}`);
    }
  }
  const prev = new Int32Array(w * h).fill(-1);
  const start = from.y * w + from.x;
  prev[start] = start;
  const queue: number[] = [start];
  let best = start;
  let bestD = Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
  for (let qi = 0; qi < queue.length && bestD > 0; qi++) {
    const cur = queue[qi];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const ni = ny * w + nx;
      if (prev[ni] !== -1 || !tileFree(state, crates, nx, ny)) continue;
      prev[ni] = cur;
      queue.push(ni);
      const d = Math.abs(nx - to.x) + Math.abs(ny - to.y);
      if (d < bestD) {
        bestD = d;
        best = ni;
      }
    }
  }
  const tiles: TilePoint[] = [];
  for (let i = best; ; i = prev[i]) {
    tiles.push({ x: i % w, y: Math.floor(i / w) });
    if (i === start) break;
  }
  tiles.reverse();
  const out: Vec2[] = [];
  tiles.forEach((t, i) => {
    const a = tiles[i - 1];
    const b = tiles[i + 1];
    const straight = a && b && b.x - t.x === t.x - a.x && b.y - t.y === t.y - a.y;
    if (!straight) out.push(tileCenterPx(t));
  });
  return out;
}

/**
 * Bước đi ngoài lộ trình tuần của kẻ thật; stealth.ts gọi cho mỗi nghi phạm lúc họ sắp đi tuần (không đang quay mặt / đi xem /
 * bị giữ chân). Trả `true` = đã xử lý tick này (không đi tuần).
 */
export function stepSuspectOffRoute(state: GameState, enemy: EnemyState, dtMs: number): boolean {
  if (enemy.kind !== 'suspect') return false;
  // #8: cả 3 nghi phạm cùng khựng lại, nghiêng tai (story §4.4) — không riêng kẻ thật.
  if ((enemy.listenMs ?? 0) > 0) return true;
  const walk = state.informer?.walk;
  if (!walk || enemy.suspectId !== state.chiDiemId) return false;

  const from = pxToTile(enemy.x, enemy.y);
  if (!walk.planned) {
    let to: TilePoint = INFORMER_RULES.reportWalkTile;
    if (walk.phase === 'back') {
      const route = getLevel(state.levelId).patrolRoutes[enemy.patrolId];
      if (!route || route.length === 0) {
        delete inf(state).walk;
        return false;
      }
      to = route[enemy.waypointIndex % route.length];
    }
    walk.path = planTilePath(state, from, to);
    walk.planned = true;
    walk.stuckMs = 0;
  }

  const target = walk.path[0];
  if (!target) {
    if (walk.phase === 'back') {
      delete inf(state).walk;
      return false;
    }
    return true; // tới nơi: đứng đợi trước cửa văn phòng cho tới khi báo xong / bị dẫn đi hẳn
  }
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= PATROL.arrivePx) {
    walk.path.shift();
    walk.stuckMs = 0;
    return true;
  }
  const speed =
    walk.phase === 'led' ? INFORMER_RULES.ledAwaySpeed : ENEMY_STATS.suspect.patrolSpeed * PATROL.alertSpeedMul[state.canhGiac];
  const step = Math.min(dist, (speed * dtMs) / 1000);
  enemy.angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  moveWithCollision(state, enemy, (dx / dist) * step, (dy / dist) * step, false);
  if (dist - Math.hypot(target.x - enemy.x, target.y - enemy.y) < step * 0.25) {
    walk.stuckMs += dtMs;
    if (walk.stuckMs >= PATROL.stuckMs) walk.planned = false; // cửa vừa đóng, thùng vừa đẩy tới → tìm đường lại
  } else {
    walk.stuckMs = 0;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Nghe lỏm (#8, GDD 5.8.6)                                             */
/* ------------------------------------------------------------------ */

/** Kẻ thật nghe được người nói `a` ở mức `eff` (đã trừ vùng che) không — bảng tai nghi phạm + vật cản như mọi người nghe. */
export function informerHears(state: GameState, informer: EnemyState, a: ActorState, eff: VoiceLevel): boolean {
  const base = earsRangeTiles('suspect', 'V', eff, state.isM1);
  if (base <= 0) return false;
  const distTiles = Math.hypot(a.x - informer.x, a.y - informer.y) / TILE;
  if (state.isM1) return distTiles <= base + 1e-6; // M1 giữ luật cũ (hash replay)
  const obs = countObstaclesOnRay(getLevel(state.levelId), state, a.x, a.y, informer.x, informer.y);
  const sleepMul = state.phase === 'night' || state.phase === 'night30' ? VOICE_PARAMS.earsMul.sleep : 1;
  return distTiles <= base * voiceObstacleMultiplier(eff, obs, sleepMul) + 1e-6;
}

function rustleAround(state: GameState, speakers: readonly ActorState[]): void {
  const maxPx = INFORMER_RULES.rustleRangeTiles * TILE + 1e-6;
  let any = false;
  for (const e of state.enemies) {
    if (e.kind !== 'suspect') continue;
    if (!speakers.some((a) => Math.hypot(a.x - e.x, a.y - e.y) <= maxPx)) continue;
    e.listenMs = INFORMER_RULES.listenPoseMs;
    e.bubble ??= { text: INFORMER_PUBLIC_LINES.eavesdropRustle, remainingMs: INFORMER_RULES.listenPoseMs };
    any = true;
  }
  if (!any) return;
  const f = inf(state);
  const last = f.rustleTick;
  if (last === undefined || (state.tick - last) * 50 >= INFORMER_RULES.rustleCooldownMs) f.rustleTick = state.tick;
}

/** Bản full: cộng thanh Nghe lỏm. `speakers`: những người kẻ thật vừa nghe (hoặc cặp Trò chuyện). */
export function addEavesdropFull(state: GameState, delta: number, speakers: readonly ActorState[], log?: LogFn): void {
  if (state.flags.chi_diem_lo || state.flags.lo_ke_hoach) return;
  state.eavesdropMeter = Math.min(INFORMER_RULES.eavesdropMax, Math.max(0, state.eavesdropMeter + delta));
  if (delta > 0 && state.eavesdropMeter > INFORMER_RULES.eavesdropWarnAbove) rustleAround(state, speakers);
  if (state.eavesdropMeter < INFORMER_RULES.eavesdropMax) return;
  state.flags.lo_ke_hoach = true;
  // Nơi và ngày hắn nghe đủ — cho màn "Sự thật".
  const at = speakers[0];
  const level = getLevel(state.levelId);
  state.eavesdropSpotLabel = at ? (findZoneAtPx(level, at.x, at.y)?.name ?? level.defaultZone.name) : null;
  inf(state).eavesdropDay = state.day;
  log?.(state, 'eavesdrop', 'Kẻ chỉ điểm đã nghe đủ kế hoạch (lo_ke_hoach).');
  if (state.phase === 'evening') maybeTriggerEavesdropRaid(state, log);
}

/**
 * Tick của tiếng "xột xoạt" gần nhất (null = chưa có). Máy khách nhận qua snapshot (sự kiện), không nhận thanh ẩn.
 * M1: giữ cách cũ — dòng log 'eavesdrop' cuối khi thanh > 50.
 */
export function getRustleTick(state: GameState): number | null {
  if (state.guestView) return state.guestView.rustleTick;
  if (!state.isM1) return state.informer?.rustleTick ?? null;
  if (state.eavesdropMeter <= INFORMER_RULES.eavesdropWarnAbove) return null;
  for (let i = state.logs.length - 1; i >= 0; i--) if (state.logs[i].tag === 'eavesdrop') return state.logs[i].tick;
  return null;
}

/** Nghi phạm này đang nghiêng tai (hoạt cảnh `listen`). */
export function isSuspectListening(state: GameState, e: EnemyState): boolean {
  if (e.kind !== 'suspect') return false;
  if ((e.listenMs ?? 0) > 0) return true;
  return state.isM1 && !state.guestView && state.eavesdropMeter > INFORMER_RULES.eavesdropWarnAbove;
}

/* ------------------------------------------------------------------ */
/* Mỗi tick (gọi từ storyEvents.stepInformerAndEavesdrop, chỉ bản full)  */
/* ------------------------------------------------------------------ */

export function stepInformerFull(state: GameState, dtMs: number, log?: LogFn): void {
  stepNotices(state, dtMs);
  for (const e of state.enemies) {
    if (e.listenMs === undefined) continue;
    e.listenMs -= dtMs;
    if (e.listenMs <= 0) delete e.listenMs;
  }
  stepUtRecognize(state);
  stepReport(state, dtMs, log);
}

/* ------------------------------------------------------------------ */
/* Đêm 28–29: nghi phạm vắng mặt (spec T-042 #7 (m); D26 ý 2b; GDD 5.6)   */
/* ------------------------------------------------------------------ */

/**
 * Đầu mỗi giai đoạn (gọi từ day.onEnterPhaseFull). Họ là tù: pha `night` ngày 28–29 cả 3 rời bản đồ (không tuần, không nhìn,
 * không nghe, không tính trần an toàn, Út không nhận ra được), như đêm 30. 5:30 hiện lại ở đầu lộ trình; kẻ đã lộ thì vắng
 * hẳn. Báo cáo đang đếm dở lúc 21:00 → áp hậu quả NGAY (hắn kịp báo trước giờ tắt đèn; cả nhóm đã bị khóa, không ai chặn được).
 */
export function syncSuspectsForPhase(state: GameState, newPhase: PhaseId, log?: LogFn): void {
  if (state.levelId !== 'full') return;
  if (newPhase === 'night') {
    if (!state.flags.chi_diem_lo) completeReport(state, log);
    state.suspectReport = null;
    const f = inf(state);
    delete f.walk;
    f.suspectsLockedUp = true;
    state.enemies = state.enemies.filter((e) => e.kind !== 'suspect');
    return;
  }
  if (!state.informer?.suspectsLockedUp) return;
  delete state.informer.suspectsLockedUp;
  for (const spawn of getLevel(state.levelId).enemySpawns) {
    if (spawn.kind !== 'suspect' || state.enemies.some((e) => e.uid === spawn.uid)) continue;
    if (state.flags.chi_diem_lo && spawn.suspectId === state.chiDiemId) continue;
    state.enemies.push(makeEnemyFromSpawn(spawn, false));
  }
}

/* ------------------------------------------------------------------ */
/* Bị lộ (#9, D17)                                                       */
/* ------------------------------------------------------------------ */

/** Bước 3 của stepM2Features. */
export function stepFakeRumorTrap(state: GameState, log?: LogFn): void {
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
}

/**
 * Hết lật phiếu H3 mà kẻ thật đã lộ (bẫy 19:00 hoặc vạch đúng): bắt đầu hoạt cảnh 3 s "Lính dẫn [Tên] đi.". Trả `true` nếu
 * vừa bắt đầu — H3 giữ mọi người trong hàng thêm `ledAwayMs` rồi gọi `finishInformerLedAway`.
 */
export function beginInformerLedAway(state: GameState, log?: LogFn): boolean {
  if (!state.flags.chi_diem_lo || state.informer?.ledAway) return false;
  const e = findInformer(state);
  if (!e) return false;
  inf(state).ledAway = true;
  // Hắn đang đi tuần chỗ khác (T-046 #6 mới xếp nghi phạm vào hàng) → đứng ở ô trống đầu tiên của hàng để cả nhóm thấy.
  const inLine = FULL_H3_LINE.some((t) => {
    const c = tileCenterPx(t);
    return Math.hypot(c.x - e.x, c.y - e.y) <= TILE;
  });
  if (!inLine && state.levelId === 'full') {
    const taken = new Set(ACTOR_ORDER.map((id) => state.h3State.lineSlots[id]));
    const free = FULL_H3_LINE.find((_, i) => !taken.has(i));
    if (free) {
      const c = tileCenterPx(free);
      e.x = c.x;
      e.y = c.y;
    }
  }
  e.alertState = 'idle';
  e.stateTimerMs = 0;
  e.investigateTarget = null;
  e.returning = false;
  e.returnTrail = [];
  delete e.listenMs;
  inf(state).walk = { phase: 'led', path: [], planned: false, stuckMs: 0 };
  pushInformerNotice(state, 'all', SUSPECT_INFO[state.chiDiemId].ledAwayText);
  log?.(state, 'chi_diem', SUSPECT_INFO[state.chiDiemId].ledAwayText);
  return true;
}

/** Kẻ thật rời bản đồ (không lộ trình, không là người nghe, không tính vào trần an toàn). Chỉ khi đã lộ. */
export function finishInformerLedAway(state: GameState): void {
  if (!state.flags.chi_diem_lo) return;
  state.suspectReport = null;
  if (state.informer?.walk) delete inf(state).walk;
  state.enemies = state.enemies.filter((e) => !(e.kind === 'suspect' && e.suspectId === state.chiDiemId));
}

/** 5:30 sáng hôm sau khi hắn lộ: Ông Cả gõ "Không · Ai · Đâu" và nói câu chuyển trại (gọi từ day.onNewDayStartFull). */
export function onInformerTransferMorning(state: GameState, log?: LogFn): void {
  if (!state.flags.chi_diem_lo) return;
  finishInformerLedAway(state);
  if (state.informer?.transferred) return;
  inf(state).transferred = true;
  const L = ONG_CA_INFORMER_LINES;
  // Mọi người đang ở sân điểm danh: tiếng gõ phát ra ở góc tường chung với hầm (`knock_nam`) thì cả sân mới nghe được.
  const corner = getLevel(state.levelId).interactables.find((it) => it.id === 'knock_nam')?.at ?? cellarKnockTile(state);
  recordKnockWords(
    state,
    'ong_ca',
    KNOCK_RULES.ongCaAudioKey,
    [...L.transferKnockWords],
    L.transferKnockPattern,
    corner.x,
    corner.y,
    log
  );
  for (const frame of L.transferFrames) pushInformerNotice(state, 'all', frame);
}

/* ------------------------------------------------------------------ */
/* Đêm 30 (#10, story §4.4)                                              */
/* ------------------------------------------------------------------ */

/**
 * Hắn báo lúc 23:40 (`lo_ke_hoach`) hoặc 0:05: dòng CÓ TÊN hiện cho mọi máy (story §4.4 — hắn làm công khai, H3 đã qua),
 * lính vừa sinh ở bãi hô "Thêm người xuống bãi!".
 */
export function announceNight30Report(state: GameState, early: boolean, beachGuard: EnemyState, log?: LogFn): void {
  const s = SUSPECT_INFO[state.chiDiemId];
  const text = early ? s.night30EarlyReportText : s.night30AlarmRunText;
  pushInformerNotice(state, 'all', text);
  beachGuard.bubble = { text: NPC_LINES_M2.guardNight30.reinforce, remainingMs: INFORMER_RULES.noticeMs };
  log?.(state, 'chi_diem', `${text} Bãi lạch thêm lính tuần.`);
}

/* ------------------------------------------------------------------ */
/* Bẫy tin giả: Khải kể chỗ giấu giả                                     */
/* ------------------------------------------------------------------ */

export function applyPlantFakeRumor(state: GameState, player: PlayerSlot, suspectId: SuspectId, log?: LogFn): void {
  if (!state.flags.thu_tin_gia || player.actorId !== 'thay_khai' || !SUSPECT_IDS.includes(suspectId)) return;
  const enemy = state.enemies.find((e) => e.kind === 'suspect' && e.suspectId === suspectId);
  if (!enemy || Math.hypot(enemy.x - state.actors.thay_khai.x, enemy.y - state.actors.thay_khai.y) > 36) return;
  state.fakeCluePlantedTo[suspectId] = true;
  log?.(state, 'tin_gia', `Khải kể chỗ giấu giả (${FULL_FAKE_HIDING_SPOTS[suspectId].placeLabel}) cho ${SUSPECT_INFO[suspectId].name}.`);
}
