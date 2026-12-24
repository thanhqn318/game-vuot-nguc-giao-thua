/**
 * QA T-039 (qa-tester, độc lập với src/sim/tests/t039.test.ts) — spec M2 T-039 #1–#7.
 * Chạy: node scripts/ssr-test.mjs docs/qa/evidence/T-039/qa-t039.ts
 */
import { SimSession, replayRecording } from '../../../../src/sim/session';
import { cloneState, fullParams, LOCAL_PLAYER, soloParams, stateHash } from '../../../../src/sim/state';
import { findZoneAtPx, getLevel, rectHitsSolid, tileCenterPx } from '../../../../src/sim/level';
import { ActorId, EnemyState, PhaseId } from '../../../../src/sim/types';
import { sendPlayerCommand, setHeld } from '../../../../src/sim/tools/scenario';
import { jumpPhase, setClock, setPath, step, teleport, teleportPx } from '../../../../src/sim/tests/harness';
import { canSee } from '../../../../src/sim/vision';
import { getActorZone } from '../../../../src/sim/zones';
import { getInteractPrompt } from '../../../../src/sim/interact';
import { getPuzzleHintLevel } from '../../../../src/sim/full/khai';

const P = LOCAL_PLAYER; const IDS: ActorId[] = ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'];
let ok = 0; const fails: string[] = [];
const c = (id: string, cond: boolean, d: string) => { if (cond) ok++; else fails.push(id); console.log(`${cond ? 'ĐẠT ' : 'HỎNG'} [${id}] ${d}`); };
const note = (id: string, d: string) => console.log(`GHI  [${id}] ${d}`);
const E = (s: SimSession, uid: string) => s.state.enemies.find((e) => e.uid === uid)!;
const EI = (s: SimSession, uid: string) => s.state.enemies.findIndex((e) => e.uid === uid);
const K = (s: SimSession) => s.state.actors.thay_khai;
const q = (s: SimSession, down: boolean) => sendPlayerCommand(s, down ? { type: 'skill', playerId: P } : { type: 'skill_release', playerId: P });
/** Bấm Q ở tick t, nhả sau `ticks` tick. Thời gian giữ = ticks×50 ms. */
const press = (s: SimSession, ticks: number) => { q(s, true); step(s, ticks); q(s, false); step(s, 1); };
const free = (s: SimSession, x: number, y: number) => !rectHitsSolid(getLevel('full'), s.state, x - 5, y - 3, 10, 6, false);
/** Cô lập: chỉ giữ lính `uid`, đứng yên ở ô `at` quay `ang`. */
function arena(uid: string, main: ActorId, day: 27 | 28 | 29, phase: PhaseId, at = { x: 48, y: 28 }, ang = 180, seed = 7): SimSession {
  const s = new SimSession(fullParams(main, seed)); setPath(s, 'day', day); setPath(s, 'h1State.triggered', true); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true);
  jumpPhase(s, phase); step(s, 2); const e = s.state.enemies.find((x) => x.uid === uid); if (!e) throw new Error('không có ' + uid);
  const p = tileCenterPx(at); const g: EnemyState = JSON.parse(JSON.stringify(e)); Object.assign(g, { x: p.x, y: p.y, angleDeg: ang, savedAngleDeg: ang, patrolId: 'NONE', alertState: 'idle', postAngles: [ang], postOrigin: { x: p.x, y: p.y }, guardPoint: { x: p.x, y: p.y } });
  setPath(s, 'enemies', [g]); setPath(s, 'storyPause', { w2: true }); step(s, 1); // đồng hồ đứng → giai đoạn không đổi giữa ca
  return s;
}
const near = (s: SimSession, id: ActorId, uid: string, d: number, ang = 0) => { const e = E(s, uid); const r = (ang * Math.PI) / 180; teleportPx(s, id, e.x + Math.cos(r) * d, e.y + Math.sin(r) * d); step(s, 1); };

/* ===== #1 Ăn nói: từng loại đối thủ, biên khoảng cách ===== */
const kinds: Array<[string, 27 | 28, PhaseId, string]> = [['g_k2_tuan', 27, 'meal', 'lính tuần'], ['g_k2_banren', 27, 'meal', 'gác đứng'], ['clerk_vp', 28, 'work_morning', 'thư ký'], ['suspect_tu_keo', 27, 'meal', 'nghi phạm Tư Kéo'], ['suspect_do_luong', 27, 'meal', 'nghi phạm Đồ Lương'], ['bay_than', 28, 'meal', 'Bảy Thận']];
for (const [uid, day, ph, nm] of kinds) {
  const r: Record<string, string> = {};
  for (const d of [23.9, 24, 24.6, 25, 28]) { const s = arena(uid, 'thay_khai', day, ph); near(s, 'thay_khai', uid, d); press(s, 2); r[d] = E(s, uid).alertState === 'chatted' ? 'nói' : 'không'; }
  const s = arena(uid, 'thay_khai', day, ph); near(s, 'thay_khai', uid, 20); press(s, 2); const e0 = E(s, uid); const line = e0.bubble?.text; const x0 = e0.x; let ticks = 1; while (E(s, uid).alertState === 'chatted' && ticks < 400) { step(s, 1); ticks++; }
  const still = E(s, uid).x === x0;
  c(`1-${nm}`, r['23.9'] === 'nói' && r['24'] === 'nói' && r['24.6'] === 'không' && r['25'] === 'không' && r['28'] === 'không' && Math.abs(ticks * 50 - 12000) <= 100 && still && !!line, `${JSON.stringify(r)} · nói ${(ticks * 50) / 1000}s · đứng yên=${still} · "${line}" → "${E(s, uid).bubble?.text}"`);
}
{ // Cai Hứa thật ở đêm 30 (sinh từ 23:00)
  const s = new SimSession(fullParams('thay_khai', 8)); jumpPhase(s, 'night30'); step(s, 2); let n = 0; while (!s.state.enemies.some((e) => e.kind === 'cai_hua') && n++ < 9000) step(s, 1);
  const ch = s.state.enemies.find((e) => e.kind === 'cai_hua'); if (!ch) note('1-Cai Hứa', 'không sinh trong đêm 30'); else {
    const g = JSON.parse(JSON.stringify(ch)); g.patrolId = 'NONE'; g.angleDeg = 180; setPath(s, 'enemies', [g]); step(s, 1); near(s, 'thay_khai', ch.uid, 20, 0); // sau lưng/bên đông
    press(s, 2); const e = E(s, ch.uid); const line = e.bubble?.text; let t = 1; while (E(s, ch.uid).alertState === 'chatted' && t < 400) { step(s, 1); t++; }
    c('1-Cai Hứa thật 6 s', Math.abs(t * 50 - 6000) <= 100, `giây đêm ${(s.state.phaseElapsedMs / 1000).toFixed(0)}: nói ${(t * 50) / 1000}s "${line}"`);
  }
}
{ // mù & điếc: nón, khóe mắt, tiếng bước, giọng, huýt sáo, việc cấm trước mặt
  const mk = (talk: boolean) => { const s = arena('g_k2_banren', 'thay_khai', 27, 'work_morning', { x: 48, y: 19 }, 0); near(s, 'thay_khai', 'g_k2_banren', 18, 180); if (talk) press(s, 2); return s; };
  const blind = (talk: boolean) => { // Út mở túi trao đồ cấm ngay trước mặt lính, 2 ô
    const s = mk(talk); near(s, 'ut_ren', 'g_k2_banren', 34, 0); near(s, 'hai_lo', 'g_k2_banren', 44, 0); setPath(s, 'actors.ut_ren.bag', ['wire']); setPath(s, 'actors.ut_ren.bagPayloads', [null]); setPath(s, 'actors.hai_lo.bag', []);
    const sees0 = canSee(s.state, E(s, 'g_k2_banren'), 'ut_ren'); sendPlayerCommand(s, { type: 'switch_actor', playerId: P, actorId: 'ut_ren' }); step(s, 1); sendPlayerCommand(s, { type: 'give_item', playerId: P, targetActorId: 'hai_lo', bagIndex: 0 }); step(s, 30);
    return { sees0, st: E(s, 'g_k2_banren').alertState, sus: s.state.actors.ut_ren.suspicion, moved: s.state.actors.hai_lo.bag.join() };
  };
  const off = blind(false), on = blind(true); c('1-mù-việc-cấm-trước-mặt', off.sees0 && off.sus === 30 && !on.sees0 && on.sus === 0 && on.moved === 'wire', `không nói: ${JSON.stringify(off)} · đang nói: ${JSON.stringify(on)}`);
  const deaf = (talk: boolean, how: 'run' | 'whistle' | 'v3') => { const s = arena('g_k2_banren', 'thay_khai', 27, 'work_afternoon', { x: 30, y: 26 }, 0); setPath(s, 'enemies.0.firstV3UsedThisPhase', true); near(s, 'thay_khai', 'g_k2_banren', 18, 180); if (talk) press(s, 2); near(s, 'ti_sao', 'g_k2_banren', 40, 90); setPath(s, 'phase', 'night'); setPath(s, 'day', 28); sendPlayerCommand(s, { type: 'switch_actor', playerId: P, actorId: 'ti_sao' }); step(s, 1); if (how === 'run') setHeld(s, { moveX: 1, run: true }); else if (how === 'whistle') sendPlayerCommand(s, { type: 'skill', playerId: P }); else sendPlayerCommand(s, { type: 'voice_level', playerId: P, level: 3 }); step(s, 2); return E(s, 'g_k2_banren').alertState; };
  for (const h of ['run', 'whistle', 'v3'] as const) { const a = deaf(false, h), b = deaf(true, h); c(`1-điếc-${h}`, a !== 'idle' && b === 'chatted', `không nói=${a} · đang nói=${b}`); }
}
{ // khả nghi: lính KHÁC nhìn thấy Khải đang nói → không +; nơi cấm vẫn cấm; hồi 10 s từ lúc hết
  const run = (talk: boolean) => { const s = arena('g_k2_tuan', 'thay_khai', 28, 'work_morning', { x: 30, y: 20 }, 0); const g2 = JSON.parse(JSON.stringify(E(s, 'g_k2_tuan'))); g2.uid = 'g_nhin'; g2.x += 44; g2.angleDeg = 180; g2.savedAngleDeg = 180; setPath(s, 'enemies', [E(s, 'g_k2_tuan'), g2]); near(s, 'thay_khai', 'g_k2_tuan', 18, 180); setPath(s, 'actors.thay_khai.suspicion', 0); step(s, 1); if (talk) press(s, 2); step(s, 60); return { sus: +K(s).suspicion.toFixed(1), sees: canSee(s.state, E(s, 'g_nhin'), 'thay_khai'), z: getActorZone(s.state, K(s).x, K(s).y, 'thay_khai').kind }; };
  const a = run(false), b = run(true); c('1-không-khả-nghi-khi-nói', a.sus > 15 && a.z === 'suspicious' && b.sees && b.sus === 0 && b.z === 'valid', `không nói=${JSON.stringify(a)} · đang nói=${JSON.stringify(b)}`);
  const s = arena('g_k2_tuan', 'thay_khai', 27, 'meal'); near(s, 'thay_khai', 'g_k2_tuan', 20); press(s, 2); step(s, 20); const e = E(s, 'g_k2_tuan'); teleportPx(s, 'thay_khai', e.x + 32, e.y); step(s, 3); const at32 = E(s, 'g_k2_tuan').alertState; teleportPx(s, 'thay_khai', e.x + 32.6, e.y); step(s, 2); const at326 = E(s, 'g_k2_tuan').alertState; const cd = K(s).skillCooldownMs; teleportPx(s, 'thay_khai', e.x + 20, e.y); step(s, 1); press(s, 2); const b1 = K(s).bubble?.text; const re1 = E(s, 'g_k2_tuan').alertState; const wait = Math.ceil(K(s).skillCooldownMs / 50); step(s, wait); press(s, 2); const re2 = E(s, 'g_k2_tuan').alertState;
  c('1-rời-32px-và-hồi-10s', at32 === 'chatted' && at326 !== 'chatted' && cd >= 9850 && re1 !== 'chatted' && /Chưa nói tiếp được/.test(b1 ?? '') && re2 === 'chatted', `32px=${at32} 32,6px=${at326} hồi=${cd} chạm lúc hồi "${b1}" → ${re1}; hết hồi → ${re2}`);
}
{ // D10 biên thời gian giữ
  const r: string[] = []; let good = true;
  for (const [ms, want] of [[50, 'nói'], [250, 'nói'], [300, 'hủy'], [500, 'hủy'], [750, 'hủy'], [800, 'giải thích'], [1500, 'giải thích']] as const) {
    const s = arena('g_k2_tuan', 'thay_khai', 27, 'meal'); near(s, 'thay_khai', 'g_k2_tuan', 20); near(s, 'ti_sao', 'g_k2_tuan', 40); setPath(s, 'actors.ti_sao.suspicion', 45); step(s, 1); press(s, ms / 50);
    const got = E(s, 'g_k2_tuan').alertState === 'chatted' ? 'nói' : s.state.khaiExplainUsedToday ? 'giải thích' : 'hủy'; if (got !== want || (want === 'giải thích' ? s.state.actors.ti_sao.suspicion !== 15 : s.state.actors.ti_sao.suspicion !== 45)) good = false; r.push(`${ms}ms→${got}`);
  }
  c('1/2-D10-biên-giữ-Q', good, r.join(' '));
  // đang giữ thì bị ngắt: đổi nhân vật, vào điểm danh, bấm E viết, bị dẫn đi
  const s = arena('g_k2_tuan', 'thay_khai', 27, 'meal'); near(s, 'thay_khai', 'g_k2_tuan', 20); setPath(s, 'actors.ti_sao.suspicion', 45); near(s, 'ti_sao', 'g_k2_tuan', 40); q(s, true); step(s, 8); sendPlayerCommand(s, { type: 'switch_actor', playerId: P, actorId: 'hai_lo' }); step(s, 20); const stray = K(s).qHoldMs; sendPlayerCommand(s, { type: 'switch_actor', playerId: P, actorId: 'thay_khai' }); step(s, 20); sendPlayerCommand(s, { type: 'skill_release', playerId: P }); step(s, 1);
  c('2-đổi-người-khi-giữ-Q', stray === undefined && !s.state.khaiExplainUsedToday && E(s, 'g_k2_tuan').alertState !== 'chatted', `qHoldMs sau đổi=${stray}, lượt=${s.state.khaiExplainUsedToday}`);
}
{ // khóa: điểm danh, khám, Hội ý, cảnh riêng
  for (const [nm, prep] of [['điểm danh 5:30', (s: SimSession) => { setPath(s, 'phase', 'rollcall_morning'); }], ['khám 17:00', (s: SimSession) => setPath(s, 'phase', 'rollcall_afternoon')], ['H1', (s: SimSession) => { setPath(s, 'h1State.active', true); setPath(s, 'h1State.phaseTimerMs', 30000); }], ['H3', (s: SimSession) => { setPath(s, 'h3State.active', true); setPath(s, 'h3State.phase', 'deliberate'); setPath(s, 'h3State.phaseTimerMs', 30000); }], ['cảnh riêng', (s: SimSession) => setPath(s, 'haiLoPrivate.modalOpen', true)], ['đối chất', (s: SimSession) => setPath(s, 'confrontation.active', true)]] as Array<[string, (s: SimSession) => void]>) {
    const s = arena('g_k2_tuan', 'thay_khai', 28, 'meal'); prep(s); step(s, 1); near(s, 'thay_khai', 'g_k2_tuan', 20); press(s, 2); c(`1-khóa-${nm}`, E(s, 'g_k2_tuan').alertState !== 'chatted' && K(s).talkingTo === undefined, `${E(s, 'g_k2_tuan').alertState}`);
  }
}

/* ===== #2 Giải thích giúp ===== */
{
  const setup = (m: Partial<Record<ActorId, [number, number, number]>>, ph: PhaseId = 'meal') => { const s = arena('g_k2_tuan', 'thay_khai', 27, ph, { x: 42, y: 31 }); teleport(s, 'thay_khai', 48, 28); step(s, 1); for (const id of IDS) { if (id === 'thay_khai') continue; const v = m[id]; if (v) { teleportPx(s, id, K(s).x + v[0], K(s).y + v[1]); setPath(s, `actors.${id}.suspicion`, v[2]); } else { teleport(s, id, 28, 28); setPath(s, `actors.${id}.suspicion`, 90); } } step(s, 1); return s; };
  const v = (s: SimSession) => IDS.map((i) => +s.state.actors[i].suspicion.toFixed(1)).join('/');
  let s = setup({ ti_sao: [48, 0, 50], hai_lo: [-20, 0, 49] }); let g0 = K(s).ganBo; press(s, 16); c('2-48px-cao-nhất', s.state.actors.ti_sao.suspicion === 20 && s.state.actors.hai_lo.suspicion === 49 && K(s).ganBo === g0 + 10, v(s) + ` gắn bó Khải ${g0}→${K(s).ganBo}`);
  s = setup({ ti_sao: [48.6, 0, 50] }); press(s, 16); c('2-48,6px-ngoài-tầm', s.state.actors.ti_sao.suspicion === 50 && !s.state.khaiExplainUsedToday && K(s).bubble?.text === 'Không ai cần giải thích.', v(s) + ` "${K(s).bubble?.text}"`);
  s = setup({ ti_sao: [20, 0, 10] }); press(s, 16); c('2-kẹp-0', s.state.actors.ti_sao.suspicion === 0 && s.state.khaiExplainUsedToday, v(s));
  s = setup({ hai_lo: [0, 20, 40], ut_ren: [0, -20, 40] }); press(s, 16); c('2-hòa-HaiLò-trước-Út', s.state.actors.hai_lo.suspicion === 10 && s.state.actors.ut_ren.suspicion === 40, v(s));
  s = setup({ ti_sao: [20, 0, 80] }); setPath(s, 'actors.ti_sao.inCellar', true); press(s, 16); c('2-người-ở-hầm-không-tính', !s.state.khaiExplainUsedToday, v(s));
  // 1 lần/ngày, đặt lại 5:30 đi qua đồng hồ thật (tối 27 → 28; đêm 28 → 29)
  for (const day of [27, 28] as const) { const t = new SimSession(fullParams('thay_khai', 9)); setPath(t, 'day', day); setPath(t, 'h3State.triggered', true); setPath(t, 'haiLoPrivate.triggered', true); setClock(t, 20, 50); teleport(t, 'thay_khai', 10, 19); teleport(t, 'ti_sao', 11, 19); setPath(t, 'actors.ti_sao.suspicion', 100 - 5); step(t, 1); press(t, 16); const a = t.state.actors.ti_sao.suspicion; press(t, 16); const b = t.state.actors.ti_sao.suspicion; const used = t.state.khaiExplainUsedToday; let n = 0; while (t.state.day === day && n++ < 1600) t.stepOnce(); while (t.state.phase === 'rollcall_morning') t.stepOnce(); const reset = !t.state.khaiExplainUsedToday; teleport(t, 'ti_sao', 30, 20); teleport(t, 'thay_khai', 31, 20); setPath(t, 'actors.ti_sao.suspicion', 60); step(t, 1); press(t, 16); c(`2-1-lần-ngày-${day}`, a === 65 && b === 65 && used && reset && t.state.actors.ti_sao.suspicion === 30, `lần1=${a} lần2=${b} sang ngày ${t.state.day}: đặt lại=${reset}, dùng lại → ${t.state.actors.ti_sao.suspicion}`); }
}

/* ===== #3 Đọc & viết ===== */
{
  const desk = (at: { x: number; y: number }, bag: string[] = [], story: string[] = [], tiAt = { x: 13, y: 16 }) => { const s = new SimSession(fullParams('thay_khai', 10)); setPath(s, 'day', 28); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true); setClock(s, 19, 30); step(s, 1); setPath(s, 'enemies', []); setPath(s, 'actors.hai_lo.storyItems', []); setPath(s, 'actors.ti_sao.storyItems', story); setPath(s, 'actors.thay_khai.bag', bag); setPath(s, 'actors.thay_khai.bagPayloads', bag.map(() => null)); teleport(s, 'thay_khai', at.x, at.y); teleport(s, 'ti_sao', tiAt.x, tiAt.y); step(s, 1); return s; };
  const hold = (s: SimSession, ms: number) => { setHeld(s, { interact: true }); step(s, ms / 50); setHeld(s, {}); step(s, 1); };
  for (const [nm, bag, story, ms, done] of [['thư', [], ['letter_blank'], 5000, (s: SimSession) => s.state.actors.ti_sao.storyItems.includes('letter_written')], ['P5', [], [], 5000, (s: SimSession) => K(s).storyItems.includes('p5_note')], ['R5', ['paper', 'potato_stamp'], [], 8000, (s: SimSession) => K(s).bag.includes('fake_pass')]] as Array<[string, string[], string[], number, (s: SimSession) => boolean]>) {
    const mk = () => { const s = desk({ x: 12, y: 15 }, bag, story); if (nm === 'R5') setPath(s, 'puzzlesSolved.P5', true); step(s, 1); return s; };
    const a = mk(); hold(a, ms - 50); const early = done(a); hold(a, 1000); const acc = done(a); const b = mk(); hold(b, ms); const full = done(b);
    // vừa giữ E vừa bấm phím đi: không trôi, không mất
    const m = mk(); const x0 = K(m).x; setHeld(m, { interact: true, moveX: 1 }); step(m, 20); const busy = K(m).busyActionId; const moved = Math.abs(K(m).x - x0); setHeld(m, {}); step(m, 1);
    c(`3-${nm}`, !early && !acc && full, `${ms - 50}ms=${early}, thả rồi giữ 1 s nữa=${acc} (không cộng dồn), ${ms}ms=${full}; giữ E+D: busy=${busy} trôi ${moved.toFixed(1)}px`);
  }
  // 48 px với người giữ giấy: thử cả hai phía của biên
  for (const [d, want] of [[47, true], [49, false]] as const) { const s = desk({ x: 12, y: 15 }, [], ['letter_blank']); setPath(s, 'puzzlesSolved.P5', true); teleportPx(s, 'ti_sao', K(s).x - d, K(s).y); step(s, 1); hold(s, 5000); c(`3-thư-người-giữ-giấy-${d}px`, s.state.actors.ti_sao.storyItems.includes('letter_written') === want, `${s.state.actors.ti_sao.storyItems}`); }
  // Khải tự giữ giấy
  { const s = desk({ x: 12, y: 15 }, [], []); setPath(s, 'puzzlesSolved.P5', true); setPath(s, 'actors.thay_khai.storyItems', ['letter_blank']); step(s, 1); hold(s, 5000); c('3-thư-Khải-tự-giữ-giấy', K(s).storyItems.includes('letter_written'), `${K(s).storyItems}`); }
  // người khác ở bàn: không viết được; không phải bàn: không viết
  { const s = desk({ x: 12, y: 18 }, [], ['letter_blank']); hold(s, 5000); c('3-không-ở-bàn', !s.state.actors.ti_sao.storyItems.includes('letter_written'), 'Khải cách bàn 3 ô'); }
  // bàn góc nhà ăn: viết ở cả 3 chỗ ngồi; còn các bàn khác?
  { const r: string[] = []; for (const t of [{ x: 41, y: 24 }, { x: 42, y: 24 }, { x: 41, y: 25 }, { x: 47, y: 28 }, { x: 50, y: 30 }]) { const s = desk(t, [], ['letter_blank'], { x: t.x, y: t.y + 1 }); r.push(`(${t.x},${t.y})=${getInteractPrompt(s.state, K(s))?.label ?? 'không nhãn'}`); } note('3-nhà-ăn', r.join(' · ')); }
  // R5 + nghi phạm kẻ chỉ điểm thấy → báo; lính thấy → +30, ngắt, giữ đồ; giữ E tiếp không tự làm lại
  { const s = desk({ x: 41, y: 24 }, ['paper', 'potato_stamp'], []); setPath(s, 'puzzlesSolved.P5', true); setPath(s, 'phase', 'meal'); setPath(s, 'clockMinutes', 680); step(s, 1); const g = JSON.parse(JSON.stringify(new SimSession(fullParams('ti_sao', 1)).state.enemies.find((e) => e.uid === 'g_k2_tuan'))); const p = tileCenterPx({ x: 44, y: 24 }); Object.assign(g, { x: p.x, y: p.y, angleDeg: 180, savedAngleDeg: 180, patrolId: 'NONE' }); setPath(s, 'enemies', [g]); setPath(s, 'actors.thay_khai.suspicion', 0); setPath(s, 'storyPause', { w2: true }); step(s, 1); setHeld(s, { interact: true }); step(s, 100); const k = K(s); c('3-R5-bị-thấy', k.suspicion === 30 && k.busyActionId === null && k.bag.join() === 'paper,potato_stamp', `ng=${k.suspicion} busy=${k.busyActionId} túi=${k.bag}`); setHeld(s, {}); step(s, 1); }
}

/* ===== #4 Gợi ý ===== */
{
  const mk = () => { const s = new SimSession(fullParams('ti_sao', 11)); jumpPhase(s, 'work_morning'); step(s, 1); setPath(s, 'enemies', []); setPath(s, 'storyPause', { w2: true }); teleport(s, 'thay_khai', 30, 25); teleport(s, 'ti_sao', 12, 20); step(s, 1); return s; };
  const s = mk(); setHeld(s, { interact: true }); step(s, 1); setHeld(s, {}); step(s, 1); const lv: number[] = []; for (let i = 0; i < 4; i++) { lv.push(getPuzzleHintLevel(s.state, 'W1')); step(s, 1205); } c('4-60/120/180-đọc-vè', lv.join() === '0,1,2,3', lv.join());
  const w = mk(); step(w, 1205 * 3); const lvBtn = getPuzzleHintLevel(w.state, 'W1'); note('4-chỉ-mở-bảng-chọn-gạch', `đứng ở tường W1, chỉ mở nút "W1: Chọn gạch" (UI, không gửi lệnh sim) rồi chờ 180 s → bậc ${lvBtn}`);
  const b = mk(); sendPlayerCommand(b, { type: 'w1_guess_brick', playerId: P, brickIndex: 0 }); step(b, 1202); c('4-chọn-gạch-cũng-tính-mở', getPuzzleHintLevel(b.state, 'W1') === 1, `bậc ${getPuzzleHintLevel(b.state, 'W1')}`);
  // W4: đồng hồ gợi ý
  const z = new SimSession(fullParams('ti_sao', 12)); setPath(z, 'day', 29); setPath(z, 'puzzlesSolved.P5', true); setClock(z, 6, 0); teleport(z, 'thay_khai', 60, 28); teleport(z, 'ti_sao', 30, 20); step(z, 1); let k = 0; while (getPuzzleHintLevel(z.state, 'W4') < 3 && k++ < 4000) z.stepOnce(); note('4-W4', `P5 xong, 6:00 ngày 29, chưa ai mở bảng W4: bậc 3 tự mở lúc ${Math.floor(z.state.clockMinutes / 60)}:${String(Math.floor(z.state.clockMinutes % 60)).padStart(2, '0')} (${(k * 50) / 1000}s)`);
}

/* ===== #5 Vật ngã ===== */
{
  const n30 = (ang = 0) => { const s = new SimSession(fullParams('hai_lo', 13)); jumpPhase(s, 'night30'); step(s, 2); const g = JSON.parse(JSON.stringify(E(s, 'g_dem30_san'))); const p = tileCenterPx({ x: 30, y: 26 }); Object.assign(g, { x: p.x, y: p.y, angleDeg: ang, savedAngleDeg: ang, patrolId: 'NONE' }); setPath(s, 'enemies', [g]); step(s, 1); return s; };
  const hit = (d: number, rel: number, facing = 0) => { const s = n30(facing); const e = E(s, 'g_dem30_san'); const r = ((facing + rel) * Math.PI) / 180; teleportPx(s, 'hai_lo', e.x + Math.cos(r) * d, e.y + Math.sin(r) * d); q(s, true); step(s, 1); return { down: E(s, 'g_dem30_san').alertState === 'downed', flag: s.state.flags.co_nguoi_bi_thuong }; };
  const t: string[] = []; let good = true; for (const [d, rel, want] of [[16, 180, true], [16.5, 180, false], [12, 91, true], [12, -91, true], [12, 90, false], [12, 89, false], [12, 0, false], [12, 45, false], [12, 135, true]] as const) for (const f of [0, 90, 225]) { const r = hit(d, rel, f); if (r.down !== want || r.flag !== want) { good = false; t.push(`HỎNG d=${d} góc=${rel} hướng=${f}: ${JSON.stringify(r)}`); } }
  c('5-biên-16px-90°', good, good ? '9 vị trí × 3 hướng nhìn đúng' : t.join(' '));
  const s = n30(); const e = E(s, 'g_dem30_san'); teleportPx(s, 'hai_lo', e.x - 12, e.y); q(s, true); step(s, 1); let k = 1; while (E(s, 'g_dem30_san').alertState === 'downed' && k < 700) { step(s, 1); k++; } c('5-nằm-30s', Math.abs(k * 50 - 30000) <= 100, `${(k * 50) / 1000}s; log=${s.state.logs.filter((l) => l.tag === 'vat_nga').map((l) => l.message)}; số đo=${JSON.stringify(s.metrics.vatNgaSummary())}`);
  // từng giai đoạn khác không vật được
  const r: string[] = []; let none = true; for (const ph of ['work_morning', 'meal', 'evening', 'night'] as PhaseId[]) { const a = arena('g_k2_tuan', 'hai_lo', 28, ph, { x: 30, y: 26 }, 0); near(a, 'hai_lo', 'g_k2_tuan', 12, 180); q(a, true); step(a, 1); const dn = E(a, 'g_k2_tuan')?.alertState === 'downed'; if (dn || a.state.flags.co_nguoi_bi_thuong) none = false; r.push(`${ph}:${dn}`); } c('5-chỉ-đêm-30', none, r.join(' '));
  // Cai Hứa thật + lính thường cạnh nhau: chọn lính thường; Cai Hứa một mình: không
  { const a = new SimSession(fullParams('hai_lo', 14)); jumpPhase(a, 'night30'); step(a, 2); let n = 0; while (!a.state.enemies.some((x) => x.kind === 'cai_hua') && n++ < 9000) step(a, 1); const ch = JSON.parse(JSON.stringify(a.state.enemies.find((x) => x.kind === 'cai_hua'))); ch.patrolId = 'NONE'; ch.angleDeg = 0; const p = tileCenterPx({ x: 30, y: 26 }); ch.x = p.x; ch.y = p.y; setPath(a, 'enemies', [ch]); step(a, 1); teleportPx(a, 'hai_lo', p.x - 12, p.y); q(a, true); step(a, 1); const x = a.state.enemies[0]; c('5-Cai-Hứa-thật', x.alertState !== 'downed' && !a.state.flags.co_nguoi_bi_thuong && a.state.actors.hai_lo.bubble?.text === 'Không vật được Cai Hứa.', `${x.alertState} "${a.state.actors.hai_lo.bubble?.text}" flag=${a.state.flags.co_nguoi_bi_thuong}`); }
  // Khải đang nói với lính, Hai Lò vật từ sau
  { const a = n30(); const e2 = E(a, 'g_dem30_san'); sendPlayerCommand(a, { type: 'switch_actor', playerId: P, actorId: 'thay_khai' }); teleportPx(a, 'thay_khai', e2.x + 18, e2.y); step(a, 1); press(a, 2); const talk = E(a, 'g_dem30_san').alertState; sendPlayerCommand(a, { type: 'switch_actor', playerId: P, actorId: 'hai_lo' }); teleportPx(a, 'hai_lo', e2.x - 12, e2.y); step(a, 1); q(a, true); step(a, 1); c('5-vật-lính-đang-nghe-Khải', talk === 'chatted' && E(a, 'g_dem30_san').alertState === 'downed' && K(a).talkingTo === undefined && K(a).skillCooldownMs > 9800, `${talk}→${E(a, 'g_dem30_san').alertState}`); }
}
/* ===== #6 bị bắt đêm 30: lính tuần, gác, Cai Hứa; cả 4 nhân vật ===== */
{
  const r: string[] = []; let good = true;
  for (const who of IDS) for (const kind of ['guard_patrol', 'guard_post', 'cai_hua'] as const) { const s = new SimSession(fullParams(who, 15)); jumpPhase(s, 'night30'); step(s, 2); const g = JSON.parse(JSON.stringify(E(s, 'g_dem30_san'))); const p = tileCenterPx({ x: 30, y: 26 }); Object.assign(g, { kind, x: p.x, y: p.y, angleDeg: 0, savedAngleDeg: 0, patrolId: 'NONE' }); setPath(s, 'enemies', [g]); teleportPx(s, who, p.x + 24, p.y); let n = 0; while (!s.state.actors[who].caughtNight30 && n++ < 200) step(s, 1); if (!s.state.actors[who].caughtNight30 || s.state.flags.co_nguoi_bi_thuong) { good = false; r.push(`${who}/${kind}: bắt=${s.state.actors[who].caughtNight30} cờ=${s.state.flags.co_nguoi_bi_thuong}`); } }
  c('6-bị-bắt-không-bật-cờ', good, good ? '4 nhân vật × 3 loại lính' : r.join(' '));
}
/* ===== #7 + tất định, lưu giữa lúc nói/giữ Q ===== */
{
  const s = new SimSession(fullParams('thay_khai', 16)); step(s, 401); const p = E(s, 'g_k2_banren'); teleportPx(s, 'thay_khai', p.x, p.y + (free(s, p.x, p.y + 20) ? 20 : -20)); step(s, 1); press(s, 2); step(s, 40); q(s, true); step(s, 6);
  const mid = cloneState(s.state); step(s, 400); const rec = s.getRecording(); const rr = replayRecording(rec); c('7-tất-định', rr.matches && rr.hash === stateHash(s.state), `hash ${rr.hash} talkingTo giữa=${mid.actors.thay_khai.talkingTo} qHold=${mid.actors.thay_khai.qHoldMs}`);
  const m1 = new SimSession(soloParams('ti_sao', 1, 'm1')); step(m1, 2000); const js = JSON.stringify(m1.state); c('7-M1-không-có-trường-mới', !/qHoldMs|talkingTo|talkedBy|vatNga|khaiHintLevels|nightLamp|storyPause|canhGiacRaisedToday/.test(js), 'sau 2000 tick M1');
}
void findZoneAtPx;
console.log(`\nTỔNG: ${ok} đạt, ${fails.length} hỏng${fails.length ? ': ' + fails.join(' · ') : ''}`);
