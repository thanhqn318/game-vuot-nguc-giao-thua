/**
 * QA T-038 (qa-tester, độc lập với src/sim/tests/t038.test.ts) — spec M2 T-038 #1–#13.
 * Chạy: node scripts/ssr-test.mjs docs/qa/evidence/T-038/qa-t038.ts   (Node >= 20, thư mục game)
 * `debug` chỉ để dựng tiền điều kiện; hành vi xảy ra qua lệnh người chơi (sendPlayerCommand = validateGuestCommand).
 */
import { SimSession } from '../../../../src/sim/session';
import { fullParams, LOCAL_PLAYER, NewGameParams } from '../../../../src/sim/state';
import { findZoneAtPx, getLevel, tileCenterPx, tileCharAt } from '../../../../src/sim/level';
import { ActorId, GameState } from '../../../../src/sim/types';
import { sendPlayerCommand, setHeld, walkTo } from '../../../../src/sim/tools/scenario';
import { assertNoOverlap, jumpPhase, setClock, setPath, step, teleport } from '../../../../src/sim/tests/harness';
import { getActorZone } from '../../../../src/sim/zones';

const P = LOCAL_PLAYER;
const IDS: ActorId[] = ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'];
let ok = 0; const fails: string[] = [];
const c = (id: string, cond: boolean, detail: string) => { if (cond) ok++; else fails.push(id); console.log(`${cond ? 'ĐẠT ' : 'HỎNG'} [${id}] ${detail}`); };
const zone = (s: SimSession, id: ActorId) => findZoneAtPx(getLevel('full'), s.state.actors[id].x, s.state.actors[id].y)?.id ?? '-';
const T = (s: SimSession) => { sendPlayerCommand(s, { type: 'skip_phase', playerId: P }); step(s, 1); };
const sus = (s: SimSession, id: ActorId = 'ti_sao') => Math.round(s.state.actors[id].suspicion * 100) / 100;
const until = (s: SimSession, f: (g: GameState) => boolean, max = 40000) => { let n = 0; while (!f(s.state) && n++ < max) s.stepOnce(); return f(s.state); };
/** Chạy tới khi giây đêm = sec (tick kế tiếp là tick đầu sau mốc). */
const toSec = (s: SimSession, sec: number) => until(s, (g) => g.phase !== 'night' || g.phaseElapsedMs >= sec * 1000, 2000);
const lampLog = (s: SimSession) => s.state.logs.filter((l) => l.tag === 'lamp').map((l) => l.message);

function nightSession(day: 28 | 29, seed: number, actor: ActorId = 'ti_sao', at = { x: 9, y: 14 }): SimSession {
  const s = new SimSession(fullParams(actor, seed));
  setPath(s, 'day', day); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true);
  setClock(s, 20, 59); step(s, 1);
  for (const id of IDS) if (id !== actor) teleport(s, id, id === 'ut_ren' ? 9 : 12, id === 'ut_ren' ? 28 : id === 'hai_lo' ? 17 : 19);
  teleport(s, actor, at.x, at.y); step(s, 1);
  until(s, (g) => g.phase === 'night', 200);
  return s;
}
/** Chui bằng phím thật: hướng + giữ E `ticks` tick. */
function crawl(s: SimSession, dy: -1 | 1, ticks = 22): void {
  setHeld(s, { moveY: dy }); step(s, 1); setHeld(s, { interact: true }); step(s, ticks); setHeld(s, {}); step(s, 1);
}

/* ===== #1 E4: biên giờ ===== */
{
  const at = (day: number, h: number, m: number) => {
    const s = new SimSession(fullParams('hai_lo', 1)); setPath(s, 'day', day); setClock(s, h, m); teleport(s, 'hai_lo', 60, 21); step(s, 1);
    const a = s.state.actors.hai_lo; return getActorZone(s.state, a.x, a.y, 'hai_lo').kind;
  };
  const r = { d27_1030: at(27, 10, 30), d28_0958: at(28, 9, 58), d28_1000: at(28, 10, 0), d28_1030: at(28, 10, 30), d29_1030: at(29, 10, 30), d28_1105: at(28, 11, 5), d29_1105: at(29, 11, 5) };
  c('1-E4', r.d27_1030 === 'suspicious' && r.d28_0958 === 'suspicious' && r.d28_1000 === 'valid' && r.d28_1030 === 'valid' && r.d29_1030 === 'valid' && r.d28_1105 !== 'valid' && r.d29_1105 !== 'valid', JSON.stringify(r));
}

/* ===== #2 R1 ===== */
for (const day of [28, 29] as const) {
  for (const main of ['ti_sao', 'thay_khai'] as ActorId[]) {
    const s = new SimSession(fullParams(main, 20 + day)); setPath(s, 'day', day); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true);
    setClock(s, 18, 29); step(s, 1); until(s, (g) => g.phase === 'evening', 100); step(s, 1);
    const beds = IDS.filter((i) => i !== main).every((i) => zone(s, i) === (i === 'ut_ren' ? 'buong_nu' : 'buong_nam'));
    setClock(s, 20, 57); teleport(s, main, 11, 17); step(s, 1);
    sendPlayerCommand(s, { type: 'ai_order', playerId: P }); step(s, 1);
    const followed = IDS.filter((i) => s.state.actors[i].aiMode === 'follow');
    until(s, (g) => g.phase === 'night', 300);
    const night = IDS.filter((i) => i !== main).map((i) => `${i}:${s.state.actors[i].aiMode}`);
    const allWait = night.every((x) => x.endsWith(':wait'));
    let autoFollow = false; for (let i = 0; i < 600; i++) { s.stepOnce(); if (IDS.some((k) => s.state.actors[k].aiMode === 'follow')) autoFollow = true; }
    const leaders = IDS.every((i) => s.state.actors[i].followLeader === null);
    c(`2-R1-day${day}-${main}`, beds && followed.length === 1 && allWait && leaders && !autoFollow, `18:30 ở buồng=${beds} Theo lúc 20:57=${followed} · 21:00 ${night.join(' ')} · tự Theo=${autoFollow}`);
  }
}

/* ===== #3, #4 buổi sáng, đi qua đồng hồ thật (không gọi onNewDay trực tiếp) ===== */
{
  const run = (day: 27 | 28, raise: boolean, im = false) => {
    const s = new SimSession(fullParams('ti_sao', 40)); setPath(s, 'day', day); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true);
    if (im) setPath(s, 'privateDialogHaiLo', 'im');
    setPath(s, 'canhGiac', 1); setPath(s, 'eavesdropMeter', 25);
    setPath(s, 'enemies', []); // bỏ lính để không cộng Nghi ngờ khác
    setPath(s, 'actors.ti_sao.suspicion', 60); setPath(s, 'actors.hai_lo.suspicion', im ? 0 : 60); setPath(s, 'actors.thay_khai.suspicion', 60); setPath(s, 'actors.ut_ren.suspicion', 60);
    setClock(s, 16, 59); teleport(s, 'ti_sao', raise ? 45 : 30, raise ? 18 : 20); step(s, 1);
    until(s, (g) => g.phase === 'bath', 400);
    const cg = s.state.canhGiac; const before = IDS.map((i) => sus(s, i));
    setClock(s, 20, 59); teleport(s, 'ti_sao', 10, 17); step(s, 1); setPath(s, 'enemies', []); step(s, 1);
    until(s, (g) => g.day !== day, 1500);
    return { cg, before, after: IDS.map((i) => sus(s, i)), cgAfter: s.state.canhGiac, eav: s.state.eavesdropMeter, day: s.state.day, phase: s.state.phase };
  };
  const d27r = run(27, true); const d27n = run(27, false); const d28r = run(28, true); const d28n = run(28, false); const im = run(28, false, true);
  c('3-27-tăng', d27r.cg === 2 && d27r.cgAfter === 2 && d27r.day === 28, JSON.stringify(d27r));
  c('3-27-không-tăng', d27n.cg === 1 && d27n.cgAfter === 0 && d27n.eav === 15 && d27n.after.join() === '35,35,45,35', JSON.stringify(d27n));
  c('3-28-tăng', d28r.cg === 2 && d28r.cgAfter === 2 && d28r.day === 29, JSON.stringify(d28r));
  c('3-28-không-tăng', d28n.cg === 1 && d28n.cgAfter === 0 && d28n.after.join() === '35,35,45,35' && d28n.eav === 15, JSON.stringify(d28n));
  c('4-D6-im', im.after[1] === 30, JSON.stringify(im));
}

/* ===== #5 đêm: 60 s, ×1,5 mọi loại tiếng, kết thúc sớm, vắng ===== */
{
  const s = nightSession(28, 50, 'ti_sao', { x: 10, y: 17 }); const t0 = s.state.tick; until(s, (g) => g.phase !== 'night'); 
  c('5-60s', Math.abs(s.state.tick - t0 - 1200) <= 1 && s.state.day === 29, `đêm ${(s.state.tick - t0) / 20} s → ngày ${s.state.day} ${s.state.phase}`);
  c('5-ở-buồng-5:30-không-phạt', IDS.every((i) => sus(s, i) === 0) && s.state.canhGiac === 0 && !s.state.logs.some((l) => /vắng|chưa về buồng/.test(l.message)), IDS.map((i) => `${i}=${sus(s, i)}`).join(' '));

  // tầm nghe: lính sân quay lưng đứng cách d ô về phía Đông; Tí phát tiếng.
  const hear = (phase: 'day' | 'night', d: number, noise: 'walk' | 'run' | 'v1' | 'v2' | 'v3' | 'whistle') => {
    const q = new SimSession(fullParams('ti_sao', 51)); setPath(q, 'day', 28); setPath(q, 'h3State.triggered', true); setPath(q, 'haiLoPrivate.triggered', true);
    if (phase === 'night') jumpPhase(q, 'night'); else setClock(q, 20, 0); step(q, 1); // 'day' = tối 20:00 (không phải giờ ngủ), sân = khả nghi
    setPath(q, 'enemies', q.state.enemies.filter((e) => e.uid === 'g_k1_san')); teleport(q, 'ti_sao', 24, 17); step(q, 1);
    const p = tileCenterPx({ x: 24, y: 17 });
    const set = (k: string, v: unknown) => setPath(q, `enemies.0.${k}`, v);
    set('x', p.x + d * 16); set('y', p.y); set('angleDeg', 0); set('savedAngleDeg', 0); set('patrolId', 'NONE'); set('alertState', 'idle'); set('firstV3UsedThisPhase', true); step(q, 1);
    if (noise === 'walk') setHeld(q, { moveY: 1 }); else if (noise === 'run') setHeld(q, { moveY: 1, run: true });
    else if (noise === 'whistle') sendPlayerCommand(q, { type: 'skill', playerId: P });
    else sendPlayerCommand(q, { type: 'voice_level', playerId: P, level: noise === 'v1' ? 1 : noise === 'v2' ? 2 : 3 });
    step(q, 1); const e = q.state.enemies[0];
    return e.alertState !== 'idle' || e.bubble !== null;
  };
  // [tiếng, tầm gốc ô] theo bảng 5.1 cột lính tuần + Huýt sáo 6 ô
  for (const [n, r] of [['walk', 2], ['run', 4], ['v1', 1], ['v2', 3], ['v3', 8], ['whistle', 6]] as const) {
    const inDay = hear('day', r * 0.97, n), outDay = hear('day', r * 1.4, n), inNight = hear('night', r * 1.4, n), outNight = hear('night', r * 1.56, n);
    c(`5-x1.5-${n}`, inDay && !outDay && inNight && !outNight, `tầm gốc ${r} ô: tối ${(r * 0.97).toFixed(1)}→${inDay}, tối ${(r * 1.4).toFixed(1)}→${outDay}, đêm ${(r * 1.4).toFixed(1)}→${inNight} (cần true), đêm ${(r * 1.56).toFixed(1)}→${outNight}`);
  }

  // Đợi bị từ chối khi có người ngoài buồng; hầm được tính
  const e = nightSession(29, 52, 'ti_sao', { x: 10, y: 17 }); T(e); c('5-kết-thúc-sớm-29', e.state.phase === 'day30_montage' || e.state.day === 30, `${e.state.day} ${e.state.phase}`);
  // Vắng nhiều người: +50 mỗi người, Cảnh giác
  const m = nightSession(28, 53, 'ti_sao', { x: 10, y: 17 }); setPath(m, 'enemies', []); teleport(m, 'ti_sao', 20, 11); step(m, 1); toSec(m, 59.9);
  const susBefore = sus(m); until(m, (g) => g.phase !== 'night');
  c('5-vắng-5:30-một-lần', sus(m) === susBefore + 50 - 25 && m.state.canhGiac === 1 && m.state.logs.filter((l) => /vắng điểm danh|chưa về buồng/.test(l.message)).length === 1, `trước ${susBefore} sau ${sus(m)} cg=${m.state.canhGiac} log=${m.state.logs.filter((l) => /vắng điểm danh|chưa về buồng/.test(l.message)).map((l) => l.message).join('|')}`);
}

/* ===== #6 rọi đèn (kịch bản riêng) ===== */
{
  // a: 5 việc khác nhau lúc rọi: trao đồ cấm trực tiếp, trao đồ THƯỜNG (đối chứng), đưa đồ cấm qua song, bóc bánh tét, chỗ giấu
  const give = (item: string, sec: number) => { const s = nightSession(28, 60, 'ti_sao', { x: 11, y: 17 }); setPath(s, 'actors.ti_sao.bag', [item]); setPath(s, 'actors.ti_sao.bagPayloads', [null]); toSec(s, sec); sendPlayerCommand(s, { type: 'give_item', playerId: P, targetActorId: 'hai_lo', bagIndex: 0 }); step(s, 25); return { sus: sus(s), ti: s.state.actors.ti_sao.bag.join(), hl: s.state.actors.hai_lo.bag.join(), hlsus: sus(s, 'hai_lo') }; };
  const g1 = give('wire', 5), g2 = give('paper', 5), g3 = give('wire', 20), g4 = give('wire', 3.5);
  c('6a-trao-cấm-lúc-rọi', g1.sus === 30 && g1.ti === 'wire' && g1.hl === '' && g1.hlsus === 0, JSON.stringify(g1));
  c('6a-trao-đồ-thường-không-phạt', g2.sus === 0 && g2.hl === 'paper', JSON.stringify(g2));
  c('6a-ngoài-giờ-rọi-không-phạt', g3.sus === 0 && g3.hl === 'wire', JSON.stringify(g3));
  c('6a-bắt-đầu-trước-rọi-còn-dở', g4.sus === 30 && g4.hl === '', `bắt đầu giây 3,5: ${JSON.stringify(g4)}`);
  // qua song cửa sắt buồng nam? Người bên kia phải đứng hành lang; dùng cửa sổ song (15,17): Tí (14,17) ↔ Út (16,17)
  const bars = nightSession(28, 61, 'ti_sao', { x: 14, y: 17 }); teleport(bars, 'ut_ren', 16, 17); setPath(bars, 'actors.ti_sao.bag', ['wire']); setPath(bars, 'actors.ti_sao.bagPayloads', [null]); toSec(bars, 5);
  sendPlayerCommand(bars, { type: 'handoff_bars', playerId: P, targetActorId: 'ut_ren', bagIndex: 0 }); step(bars, 40);
  c('6a-chuyền-cấm-qua-song-lúc-rọi', sus(bars) === 30 && bars.state.actors.ut_ren.bag.length === 0, `Tí=${sus(bars)} túi Út=${bars.state.actors.ut_ren.bag} log=${lampLog(bars).slice(0, 2)}`);
  // R5 của Khải ở bàn lúc rọi
  const r5 = nightSession(28, 62, 'thay_khai', { x: 12, y: 15 }); setPath(r5, 'actors.thay_khai.bag', ['paper', 'potato_stamp']); setPath(r5, 'actors.thay_khai.bagPayloads', [null, null]); setPath(r5, 'actors.ti_sao.storyItems', []); setPath(r5, 'actors.hai_lo.storyItems', ['p5_note']); setPath(r5, 'actors.thay_khai.suspicion', 0); toSec(r5, 3); setHeld(r5, { interact: true }); step(r5, 100); setHeld(r5, {}); step(r5, 1);
  c('6a-làm-R5-lúc-rọi', sus(r5, 'thay_khai') === 30 && r5.state.actors.thay_khai.bag.includes('paper'), `Khải=${sus(r5, 'thay_khai')} túi=${r5.state.actors.thay_khai.bag}`);
  // chỗ giấu buồng nữ do Út
  const st = nightSession(28, 63, 'ut_ren', { x: 7, y: 30 }); setPath(st, 'actors.ut_ren.bag', ['wire']); setPath(st, 'actors.ut_ren.bagPayloads', [null]); toSec(st, 9); sendPlayerCommand(st, { type: 'stash_op', playerId: P, stashId: 'buong_nu', op: 'put', bagIndex: 0 }); step(st, 40);
  c('6a-chỗ-giấu-buồng-nữ', sus(st, 'ut_ren') === 30 && st.state.stashes.buong_nu.length === 0, `Út=${sus(st, 'ut_ren')} chỗ giấu=${st.state.stashes.buong_nu}`);

  // b–e2 bằng phím, theo bảng spec; thêm mốc biên
  const scen = (name: string, evs: Array<[number, -1 | 1, number?]>, want: { at?: Array<[number, number]>; morning: number; cg: number }, day: 28 | 29 = 28) => {
    const s = nightSession(day, 64); let i = 0; const got: string[] = []; let good = true; const checks = [...(want.at ?? [])];
    const all = [...evs.map((e) => ({ t: e[0], e })), ...checks.map((k) => ({ t: k[0], k }))].sort((a, b) => a.t - b.t) as Array<{ t: number; e?: [number, -1 | 1, number?]; k?: [number, number] }>;
    for (const x of all) { toSec(s, x.t); if (x.e) crawl(s, x.e[1], x.e[2] ?? 22); else { const v = sus(s); got.push(`${x.t}s=${v}`); if (v !== x.k![1]) good = false; } i++; }
    const cgNight = s.state.canhGiac;
    until(s, (g) => g.phase !== 'night'); const v = sus(s); if (v !== want.morning || s.state.canhGiac !== want.cg) good = false;
    c(name, good, `${got.join(' ')} · cg đêm=${cgNight} · sáng: ${v} (cần ${want.morning}) cg=${s.state.canhGiac} (cần ${want.cg})`);
    return s;
  };
  scen('6b-ra1-về10', [[1, -1], [10, 1]], { at: [[6.9, 0], [7.1, 40], [59, 40]], morning: 15, cg: 0 });
  scen('6c-ra8-về45', [[8, -1], [45, 1]], { at: [[59, 0]], morning: 0, cg: 0 });
  scen('6c-ngày29', [[8, -1], [45, 1]], { at: [[59, 0]], morning: 0, cg: 0 }, 29);
  scen('6d-ra8-không-về', [[8, -1]], { at: [[54.9, 0], [55.1, 40]], morning: 65, cg: 1 });
  scen('6d2-ra8-về57 (sau rọi, trước 60)', [[8, -1], [57, 1]], { at: [[55.1, 40]], morning: 15, cg: 0 });
  scen('6e-vào53-rồi-vào56', [[8, -1], [53, 1, 4], [56, 1]], { at: [[54.9, 30], [55.1, 30]], morning: 5, cg: 0 });
  scen('6e2-ra5-ra7.5-không-về-tới-57', [[5, -1, 4], [7.5, -1], [57, 1]], { at: [[6.9, 30], [7.1, 30], [55.1, 70]], morning: 45, cg: 0 });
  scen('6-biên: chui ra xong đúng trước giây 4 (2,9→3,95)', [[2.8, -1]], { at: [[7.1, 40]], morning: 65, cg: 1 });
  scen('6-biên: đang chui dở khi rọi bắt đầu (3,5)', [[3.5, -1]], { at: [[5, 30], [7.1, 30]], morning: 5, cg: 0 });
  scen('6-biên: vào lại xong ở 51,9', [[8, -1], [50.7, 1]], { at: [[55.1, 0]], morning: 0, cg: 0 });
  scen('6-biên: bắt đầu vào ở 54,8', [[8, -1], [54.7, 1, 6], [56, 1]], { at: [[55.1, 30]], morning: 5, cg: 0 });
  scen('6f-ngoài-cả-đêm: giường trống 1 lần', [[1, -1]], { at: [[7.1, 40], [59, 40]], morning: 65, cg: 1 });
  // f: hầm; đủ 100 → biệt giam
  const f = nightSession(28, 65, 'ut_ren', { x: 9, y: 26 }); setPath(f, 'actors.ti_sao.inCellar', true); setPath(f, 'actors.ti_sao.cellarPhasesLeft', 3); teleport(f, 'ti_sao', 2, 19); step(f, 1); toSec(f, 59);
  c('6f-hầm-không-tính', sus(f, 'ti_sao') === 0 && (f.state.nightLamp?.emptyBed.length ?? -1) === 0, `emptyBed=${f.state.nightLamp?.emptyBed}`);
  const h = nightSession(28, 66); setPath(h, 'actors.ti_sao.suspicion', 65); toSec(h, 1); crawl(h, -1); toSec(h, 7.2);
  c('6-≥100-vào-hầm', h.state.actors.ti_sao.inCellar && h.state.players[P].actorId !== 'ti_sao', `Tí hầm=${h.state.actors.ti_sao.inCellar}, người chơi chuyển sang ${h.state.players[P].actorId}`);
  toSec(h, 59.5); const susHL = sus(h, 'hai_lo'); until(h, (g) => g.phase !== 'night'); const inC = h.state.actors.ti_sao.inCellar;
  c('6-ở-hầm-qua-5:30-không-vắng', !h.state.logs.some((l) => /Tí Sáo (vắng|chưa về)/.test(l.message)) && h.state.canhGiac === 0, `Tí còn ở hầm=${inC} HL=${susHL}`);
  // AI Chờ (người chơi bỏ lại) ngoài buồng cũng bị tính giường trống
  const ai = nightSession(28, 67); toSec(ai, 8); crawl(ai, -1); sendPlayerCommand(ai, { type: 'switch_actor', playerId: P, actorId: 'hai_lo' }); step(ai, 1); toSec(ai, 55.2);
  c('6-AI-bỏ-ngoài-buồng', sus(ai) === 40 && sus(ai, 'hai_lo') === 0, `Tí (AI, sân sau)=${sus(ai)} Hai Lò=${sus(ai, 'hai_lo')}`);
  // g, h
  const g = nightSession(28, 68, 'ti_sao', { x: 10, y: 17 }); toSec(g, 5); T(g); c('6g-kết-thúc-giữa-lúc-rọi', g.state.day === 29 && IDS.every((i) => sus(g, i) === 0), `ngày ${g.state.day}, lamp=${JSON.stringify(g.state.nightLamp)}`);
  // giữ E liên tục khi bị bắt chui: không bị bắt lặp
  const rep = nightSession(28, 69); toSec(rep, 4.2); setHeld(rep, { moveY: -1 }); step(rep, 1); setHeld(rep, { interact: true }); step(rep, 50); c('6-giữ-E-không-bị-phạt-lặp', sus(rep) === 30, `sau 2,5 s giữ E: ${sus(rep)}`); setHeld(rep, {}); step(rep, 1);
  // gác quay mặt
  const gd = nightSession(28, 70, 'ti_sao', { x: 10, y: 17 }); const ang: string[] = []; for (const t of [3.9, 4.1, 6.9, 7.1, 8.1, 10.9, 11.1, 52.1, 56.1]) { toSec(gd, t); const e = gd.state.enemies.find((x) => x.uid === 'g_k1_hl')!; ang.push(`${t}s:${e.angleDeg}`); }
  c('6-gác-quay-về-cửa', ang[1].endsWith(':270') && ang[2].endsWith(':270') && ang[4].endsWith(':90') && ang[5].endsWith(':90') && ang[7].endsWith(':270') && ang[8].endsWith(':90'), ang.join(' '));
}

/* ===== #8 Đợi bằng phím T, ván thật 27→29 không debug ===== */
{
  for (const main of IDS) {
    const s = new SimSession(fullParams(main, 80)); const stops: Record<number, number[]> = { 27: [], 28: [], 29: [] }; const blocked: string[] = []; let n = 0;
    while (s.state.phase !== 'day30_montage' && s.state.phase !== 'night30' && n++ < 200) {
      const g = s.state; const scene = g.h1State.active ? 'H1' : g.h3State.active ? 'H3' : g.haiLoPrivate.modalOpen ? 'riêng' : g.confrontation.active ? 'đối chất' : '';
      const key = g.day * 1440 + g.clockMinutes; const d = g.day;
      if (scene) { T(s); if (s.state.day * 1440 + s.state.clockMinutes !== key) blocked.push(`${scene} BỊ TUA`); else if (!blocked.includes(scene)) blocked.push(scene); if (scene === 'riêng') sendPlayerCommand(s, { type: 'hai_lo_choice', playerId: P, choice: 'im' }); step(s, 20); continue; }
      if (g.phase === 'night') { until(s, (x) => x.phase !== 'night'); continue; }
      T(s); const now = s.state;
      if (now.day !== d) stops[d].push(1260); else stops[d].push(Math.round(now.clockMinutes));
    }
    const want = { 27: [360, 420, 660, 720, 840, 1020, 1050, 1110, 1260], 28: [360, 540, 600, 660, 720, 840, 1020, 1050, 1110, 1140, 1200, 1260], 29: [360, 600, 660, 720, 840, 1020, 1050, 1110, 1140, 1260] };
    c(`8-mốc-T-${main}`, JSON.stringify(stops) === JSON.stringify(want) && !blocked.some((b) => b.includes('BỊ TUA')) && blocked.includes('H1') && blocked.includes('H3') && blocked.includes('riêng') === (main === 'hai_lo'), `27:${stops[27].length} 28:${stops[28].length} 29:${stops[29].length} mốc · chặn đúng khi: ${blocked.join(', ')}${JSON.stringify(stops) === JSON.stringify(want) ? '' : ' ' + JSON.stringify(stops)}`);
  }
  // T khi Tí đang chui
  const s = nightSession(28, 81); toSec(s, 12); setHeld(s, { moveY: -1 }); step(s, 1); setHeld(s, { interact: true }); step(s, 3); T(s); c('8-T-khi-đang-chui', s.state.phase === 'night', `${s.state.phase} "${s.state.actors.ti_sao.bubble?.text}"`);
  // T khi đang Trò chuyện (cảnh thoại 8–12 s)
  const q = new SimSession(fullParams('ti_sao', 82)); setPath(q, 'day', 28); setClock(q, 7, 0); teleport(q, 'ti_sao', 30, 20); teleport(q, 'hai_lo', 31, 20); step(q, 1); sendPlayerCommand(q, { type: 'pair_talk', playerId: P, targetActorId: 'hai_lo' }); step(q, 2);
  const talking = q.state.activePairTalk !== null && q.state.activePairTalk !== undefined; const c0 = q.state.clockMinutes; T(q);
  console.log(`GHI  [8-T-khi-Trò-chuyện] cảnh thoại đang chạy=${talking}, T tua=${q.state.clockMinutes - c0 > 5} (${c0.toFixed(1)}→${q.state.clockMinutes.toFixed(1)}), cảnh còn=${!!q.state.activePairTalk}`);
}

/* ===== #9, #12: ván chạy yên cả 3 ngày rồi đêm 30, 4 nhân vật chính × seed ===== */
for (const [main, seed] of [['ti_sao', 101], ['hai_lo', 202], ['thay_khai', 303], ['ut_ren', 404]] as Array<[ActorId, number]>) {
  const s = new SimSession(fullParams(main, seed)); const dur: Record<string, number> = {}; let overlap: string | null = null; let maxSus = 0; let nan = false; let frozen = 0;
  let prev = `${s.state.day}|${s.state.phase}`; let prevEl = 0; let n = 0;
  while (s.state.phase !== 'night30' && n++ < 45000) {
    if (s.state.haiLoPrivate.modalOpen && (frozen += 50) >= 25000) sendPlayerCommand(s, { type: 'hai_lo_choice', playerId: P, choice: 'im' }); // người cầm Hai Lò phải tự chọn: cảnh riêng không có hạn giờ
    s.stepOnce(); const k = `${s.state.day}|${s.state.phase}`; const moved = k !== prev || s.state.phaseElapsedMs > prevEl;
    if (moved) dur[prev] = (dur[prev] ?? 0) + 50; else dur[`${prev}|dừng`] = (dur[`${prev}|dừng`] ?? 0) + 50;
    prev = k; prevEl = s.state.phaseElapsedMs; overlap = overlap ?? (n % 10 === 0 ? assertNoOverlap(s) : null); for (const i of IDS) { maxSus = Math.max(maxSus, s.state.actors[i].suspicion); if (!Number.isFinite(s.state.actors[i].x)) nan = true; }
  }
  const day = (d: number) => Object.entries(dur).filter(([k]) => k.startsWith(`${d}|`) && !k.endsWith('dừng')).reduce((a, [, v]) => a + v, 0) / 1000;
  const night = (d: number) => (dur[`${d}|night`] ?? 0) / 1000;
  c(`12-chạy-yên-${main}`, Math.abs(day(27) - 441) <= 1 && Math.abs(day(28) - 485) <= 1 && Math.abs(day(29) - 485) <= 1 && night(27) === 0 && Math.abs(night(28) - 60) <= 1 && !overlap && !nan && maxSus <= 100, `27=${day(27)} 28=${day(28)} (đêm ${night(28)}) 29=${day(29)} (đêm ${night(29)}) · dừng: ${Object.entries(dur).filter(([k]) => k.endsWith('dừng')).map(([k, v]) => `${k.replace('|dừng', '')}=${v / 1000}`).join(' ')} · chồng ô=${overlap} · tới ${s.state.phase}`);
  c(`9-điểm-danh-sáng-${main}`, dur['27|rollcall_morning'] === 20000 && dur['28|rollcall_morning'] === 4000 && dur['29|rollcall_morning'] === 4000, `${dur['27|rollcall_morning']}/${dur['28|rollcall_morning']}/${dur['29|rollcall_morning']} ms`);
  const t30 = s.state.tick; until(s, (g) => g.night30Outcome !== 'none', 16000); console.log(`     đêm 30 chạy yên: ${((s.state.tick - t30) / 20).toFixed(1)} s, outcome=${s.state.night30Outcome}`);
}

/* ===== #10 ván 2 người: đủ 6 cặp × 3 ngày × 2 buổi ===== */
{
  const table: Record<number, Record<ActorId, [string, string]>> = { 27: { ti_sao: ['xuong', 'san_trong'], hai_lo: ['xuong', 'bep'], thay_khai: ['xuong', 'san_trong'], ut_ren: ['xuong', 'xuong'] }, 28: { ti_sao: ['san_trong', 'xuong'], hai_lo: ['bep', 'bep'], thay_khai: ['hanh_lang_vp', 'hanh_lang_vp'], ut_ren: ['xuong', 'xuong'] }, 29: { ti_sao: ['xuong', 'san_trong'], hai_lo: ['bep', 'bep'], thay_khai: ['hanh_lang_vp', 'xuong'], ut_ren: ['xuong', 'xuong'] } };
  const pr = ['xuong', 'bep', 'san_trong', 'hanh_lang_vp']; const tile: Record<string, { x: number; y: number }> = { xuong: { x: 48, y: 20 }, bep: { x: 60, y: 28 }, san_trong: { x: 28, y: 26 }, hanh_lang_vp: { x: 62, y: 22 } };
  let bad: string[] = []; let n = 0;
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = IDS[i], b = IDS[j]; const prm: NewGameParams = { seed: 9, mainActor: a, levelId: 'full', mode: 'online', players: [{ id: 'p0', name: '', actorId: a }, { id: 'p1', name: '', actorId: b }] };
    const s = new SimSession(prm);
    for (const day of [27, 28, 29]) for (const per of [0, 1] as const) {
      setPath(s, 'day', day); setClock(s, per === 0 ? 7 : 15, 0); step(s, 1);
      const pool = new Set([a, b].flatMap((x) => table[day][x])); const shared = pr.find((z) => pool.has(z))!;
      for (const id of IDS) for (const z of pr) {
        const p = tileCenterPx(tile[z]); const kind = getActorZone(s.state, p.x, p.y, id).kind; const base = table[day][id][per];
        const want = z === base || ((id === a || id === b) && z === shared) ? 'valid' : 'suspicious'; n++; if (kind !== want) bad.push(`${a}+${b} ${day}/${per} ${id}@${z}=${kind} cần ${want}`);
      }
    }
  }
  c('10-khu-2-người', bad.length === 0, `${n} phép kiểm, sai ${bad.length} ${bad.slice(0, 5).join('; ')}`);
  bad = []; n = 0;
  const s = new SimSession(fullParams('ti_sao', 9));
  for (const day of [27, 28, 29]) for (const per of [0, 1] as const) { setPath(s, 'day', day); setClock(s, per === 0 ? 7 : 15, 0); step(s, 1); for (const id of IDS) for (const z of pr) { const p = tileCenterPx(tile[z]); const kind = getActorZone(s.state, p.x, p.y, id).kind; n++; if (kind !== (z === table[day][id][per] ? 'valid' : 'suspicious')) bad.push(`${day}/${per} ${id}@${z}=${kind}`); } }
  c('10-khu-chơi-đơn', bad.length === 0, `${n} phép kiểm ${bad.join('; ')}`);
}

/* ===== #11 tăng cường qua từng giai đoạn, ván thật (T), Cảnh giác 1 và 2 ===== */
for (const cg of [1, 2]) {
  const s = new SimSession(fullParams('ti_sao', 110 + cg)); setPath(s, 'day', 28); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true); setPath(s, 'canhGiac', cg); setClock(s, 6, 1); step(s, 1);
  const seen: string[] = []; const stuck0 = s.state.logs.filter((l) => l.tag === 'patrol_stuck').length;
  const at = (id: string) => s.state.enemies.find((e) => e.uid === id);
  const names: Array<[number, string]> = [[7 * 60, 'sáng'], [11 * 60 + 30, 'cơm'], [13 * 60, 'chiều'], [18 * 60, 'tắm'], [19 * 60 + 30, 'tối']];
  for (const [m, nm] of names) { setPath(s, 'canhGiac', cg); until(s, (g) => g.clockMinutes >= m, 8000); if (nm === 'tối') { teleport(s, 'ti_sao', 10, 17); step(s, 1); } seen.push(`${nm}:${at('reinforce_t1')?.patrolId}/${at('reinforce_t2')?.patrolId}`); }
  until(s, (g) => g.phase === 'night'); step(s, 100); seen.push(`đêm:${at('reinforce_t1')?.patrolId}/${at('reinforce_t2')?.patrolId}`);
  const t2 = (r: string) => (cg === 2 ? r : 'undefined');
  const want = [`sáng:R_T1_xuong/${t2('R_T2_k3')}`, `cơm:R_T1_nhaan/${t2('R_T2_san')}`, `chiều:R_T1_xuong/${t2('R_T2_k3')}`, `tắm:R_T1_san/${t2('R_T2_hlbuong')}`, `tối:R_T1_hlbuong/${t2('R_T2_sansau')}`, `đêm:R_T1_hlbuong/${t2('R_T2_sansau')}`];
  c(`11-tăng-cường-cg${cg}`, JSON.stringify(seen) === JSON.stringify(want), `${seen.join(' ')} kẹt=${s.state.logs.filter((l) => l.tag === 'patrol_stuck').length - stuck0}`);
}

/* ===== #13 móc dừng: 2 cờ chồng nhau, giữ ở 20:59, đêm (rọi đứng yên), T bị chặn ===== */
{
  const s = new SimSession(fullParams('ti_sao', 130)); setClock(s, 20, 59); teleport(s, 'ti_sao', 10, 17); step(s, 1); setPath(s, 'storyPause', { w2: true, teach: true }); step(s, 1); const m0 = s.state.clockMinutes; step(s, 400); setPath(s, 'storyPause.teach', false); step(s, 200); T(s);
  const held = s.state.clockMinutes === m0 && s.state.phase === 'evening'; setPath(s, 'storyPause.w2', false); step(s, 2); const m1 = s.state.clockMinutes; until(s, (g) => g.day === 28, 200);
  c('13-giữ-20:59', held && m1 - m0 < 0.4 && s.state.day === 28, `giữ=${held} (${m0.toFixed(2)}) nhả → ${m1.toFixed(2)} → ngày ${s.state.day}`);
  const n = nightSession(28, 131); toSec(n, 3); setPath(n, 'storyPause', { w2: true }); step(n, 1); const e0 = n.state.phaseElapsedMs; crawl(n, -1); step(n, 300); const frozen = n.state.phaseElapsedMs === e0 && sus(n) === 0; setPath(n, 'storyPause', {}); step(n, 1); toSec(n, 7.2);
  c('13-đêm-đứng-yên', frozen && sus(n) === 40, `đứng=${frozen}, bỏ cờ → giây 7: ${sus(n)}`);
}
void walkTo; void tileCharAt;
console.log(`\nTỔNG: ${ok} đạt, ${fails.length} hỏng${fails.length ? ': ' + fails.join(' · ') : ''}`);
