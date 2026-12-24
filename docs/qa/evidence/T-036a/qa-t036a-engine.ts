/**
 * QA T-036a (qa-tester) — kiểm tại chỗ bằng ENGINE thật (không dùng lại phép tính của mapcheck-t036a.ts).
 * Chạy: node scripts/ssr-test.mjs docs/qa/evidence/T-036a/qa-t036a-engine.ts
 */
import { SimSession } from '../../../../src/sim/session';
import { fullParams, LOCAL_PLAYER } from '../../../../src/sim/state';
import { countObstaclesOnRay, findZoneAtPx, getLevel, isSolidTile, rectHitsSolid, tileCenterPx, tileCharAt } from '../../../../src/sim/level';
import { ActorId, GameState } from '../../../../src/sim/types';
import { sendPlayerCommand, setHeld, walkTo } from '../../../../src/sim/tools/scenario';
import { jumpPhase, setClock, setPath, step, teleport, teleportPx } from '../../../../src/sim/tests/harness';
import { hasLineOfSight } from '../../../../src/sim/vision';
import { getActorZone, getMaskReductionAt } from '../../../../src/sim/zones';
import { FULL_CELLAR, FULL_DINING_TABLES, FULL_DOCK_SPOTS, FULL_FAKE_HIDING_SPOTS, FULL_RESERVED_TILES, FULL_SIGN2_GUARD, FULL_W1, FULL_XUONG_NHA_AN, LEVEL_FULL } from '../../../../src/data/levelsFull';

const P = LOCAL_PLAYER; const L = getLevel('full'); const px = tileCenterPx;
let ok = 0; const fails: string[] = [];
const c = (id: string, v: boolean, d: string) => { if (v) ok++; else fails.push(id); console.log(`${v ? 'ĐẠT ' : 'HỎNG'} [${id}] ${d}`); };
const S = (day: number, h: number, m: number, main: ActorId = 'ti_sao') => { const s = new SimSession(fullParams(main, 77)); setPath(s, 'day', day); setPath(s, 'h1State.triggered', true); setPath(s, 'h3State.triggered', true); setPath(s, 'haiLoPrivate.triggered', true); setClock(s, h, m); step(s, 1); return s; };
const zid = (x: number, y: number) => findZoneAtPx(L, px({ x, y }).x, px({ x, y }).y)?.id;

{ // #2 đứng quanh từng gốc cây, để đèn pha thật quét 40 s
  const s = new SimSession(fullParams('ti_sao', 78)); jumpPhase(s, 'night30'); step(s, 2);
  const free = (x: number, y: number) => !rectHitsSolid(L, s.state, x - 5, y - 3, 10, 6, false);
  const lit = (tx: number, ty: number) => { let hit = 0, pts = 0; for (let dx = -28; dx <= 28; dx += 14) for (let dy = -28; dy <= 28; dy += 14) { const p = px({ x: tx, y: ty }); const x = p.x + dx, y = p.y + dy; if (Math.hypot(dx, dy) > 28 || !free(x, y)) continue; pts++; const q = new SimSession(fullParams('ti_sao', 78)); jumpPhase(q, 'night30'); step(q, 2); setPath(q, 'enemies', []); teleportPx(q, 'ti_sao', x, y); step(q, 1); const cg0 = q.state.canhGiac; for (let i = 0; i < 260; i++) { q.stepOnce(); if (q.state.canhGiac > cg0) { hit++; break; } } } return { hit, pts }; };
  const res = FULL_DOCK_SPOTS.map((d) => ({ i: d.index + 1, sp: d.species, cut: d.cutTop, ok: d.isCoracle, ...lit(d.at.x, d.at.y) }));
  const right = res.find((r) => r.ok)!; c('2-W4-đèn-pha-thật', right.hit === 0 && right.pts > 5 && res[0].hit > 0 && res.filter((r) => r.sp === 'phi_lao').length >= 4 && res.filter((r) => r.cut).length >= 3, res.map((r) => `#${r.i}${r.ok ? '(thúng)' : ''} ${r.sp}${r.cut ? '/cụt' : ''}: dính ${r.hit}/${r.pts}`).join(' · '));
}
{ // #3
  const s = S(28, 19, 5); const stash = LEVEL_FULL.interactables.filter((i) => i.kind === 'stash').map((i) => `${i.at.x},${i.at.y}`); const r: string[] = []; let good = Object.keys(FULL_FAKE_HIDING_SPOTS).length === 3;
  for (const f of Object.values(FULL_FAKE_HIDING_SPOTS)) { const q = S(28, 12, 5, 'ut_ren'); teleport(q, 'ut_ren', 30, 25); setPath(q, 'enemies', []); step(q, 1); const w = walkTo(q, 'ut_ren', f.searchFrom, { maxTicks: 4000 }); const okk = w.ok && !stash.includes(`${f.at.x},${f.at.y}`) && !isSolidTile(L, s.state, f.searchFrom.x, f.searchFrom.y); if (!okk) good = false; r.push(`(${f.at.x},${f.at.y}) khu ${zid(f.at.x, f.at.y)}: đi từ (30,25) tới (${f.searchFrom.x},${f.searchFrom.y}) ${w.ok ? 'được' : w.reason}`); } c('3-chỗ-giấu-giả', good, r.join(' · '));
}
{ // #4 đếm bức bằng engine + gõ nghe được giữa hầm và góc gõ
  const s = S(27, 19, 0); const kn = LEVEL_FULL.interactables.find((i) => i.id === 'knock_nam')!; const spot = { x: 5, y: 17 }; let bad = 0, n = 0; for (const z of LEVEL_FULL.zones.filter((q) => q.id === 'ham')) for (let y = z.rect.y; y < z.rect.y + z.rect.h; y++) for (let x = z.rect.x; x < z.rect.x + z.rect.w; x++) { if (isSolidTile(L, s.state, x, y)) continue; n++; const o = countObstaclesOnRay(L, s.state, px(spot).x, px(spot).y, px({ x, y }).x, px({ x, y }).y); if (o.stone !== 1) bad++; }
  const a = S(28, 19, 30, 'hai_lo'); teleport(a, 'ti_sao', 3, 19); setPath(a, 'actors.ti_sao.inCellar', true); teleport(a, 'hai_lo', 5, 17); step(a, 1); sendPlayerCommand(a, { type: 'knock_tap', playerId: P, durationMs: 100 }); step(a, 20);
  c('4-hầm-1-bức', bad === 0 && n >= 18, `${n} ô sàn hầm, sai ${bad}; góc gõ (${kn.at.x},${kn.at.y}); gõ ở (5,17): từ=${JSON.stringify(a.state.knockState.recentWords.slice(-1))}; hầm A/B: ${JSON.stringify(FULL_CELLAR).slice(0, 160)}`);
}
{ // #5, #6
  const s = S(29, 13, 0); const a = FULL_XUONG_NHA_AN.xuongSpot, b = FULL_XUONG_NHA_AN.nhaAnSpot; const o = countObstaclesOnRay(L, s.state, px(a).x, px(a).y, px(b).x, px(b).y);
  c('5-xưởng-nhà-ăn', zid(a.x, a.y) === 'xuong' && zid(b.x, b.y) === 'nha_an' && o.stone === 0 && Math.hypot(a.x - b.x, a.y - b.y) <= 12, `(${a.x},${a.y}) ${zid(a.x, a.y)} ↔ (${b.x},${b.y}) ${zid(b.x, b.y)}: ${Math.hypot(a.x - b.x, a.y - b.y).toFixed(1)} ô, đá=${o.stone} song=${o.bars}`);
  const from = FULL_SIGN2_GUARD.pingFrom, at = FULL_SIGN2_GUARD.stop.at; teleport(s, 'ti_sao', from.x, from.y); step(s, 1); const z = getActorZone(s.state, px(from).x, px(from).y, 'ti_sao').kind; sendPlayerCommand(s, { type: 'send_ping', playerId: P, kind: 'guard' as never, x: px(at).x, y: px(at).y }); step(s, 1);
  const ob = countObstaclesOnRay(L, s.state, px(from).x, px(from).y, px(at).x, px(at).y); c('6-dấu-hiệu-2', z === 'valid' && s.state.pings.length === 1 && ob.stone === 0 && Math.hypot(from.x - at.x, from.y - at.y) <= 16, `Tí ở (${from.x},${from.y}) khu ${z}; ping tới (${at.x},${at.y}) ${s.state.pings.length ? 'được' : 'bị chặn: ' + s.state.actors.ti_sao.bubble?.text}; đá=${ob.stone} song=${ob.bars}; (tham khảo: tia NHÌN supercover của lính ${hasLineOfSight(s.state, px(from).x, px(from).y, px(at).x, px(at).y) ? 'thông' : 'bị góc tường chặn'}; người chơi nhìn bằng camera nên không ảnh hưởng)`);
}
{ // #7 khoảng cách THẬT nhỏ nhất từ chỗ ngồi tới từng nghi phạm khi họ đi suốt giờ cơm; + 2 người online nói V2 ở bàn góc / giữa nhà ăn
  const min: Record<string, number> = {}; for (const day of [27, 28, 29]) for (const seed of [1, 2, 3]) { const s = S(day, 11, 0); setPath(s, 'rngState', seed * 7919); while (s.state.phase === 'meal') { s.stepOnce(); for (const st of FULL_DINING_TABLES.flatMap((t) => t.seats)) for (const e of s.state.enemies) if (e.kind === 'suspect') { const k = `(${st.x},${st.y})`; min[k] = Math.min(min[k] ?? 99, Math.hypot(e.x - px(st).x, e.y - px(st).y) / 16); } } }
  const talk = (ax: number, ay: number, bx: number, by: number, chi: string) => { const s = new SimSession({ seed: 5, mainActor: 'ti_sao', levelId: 'full', mode: 'online', earsOn: true, players: [{ id: 'p0', name: '', actorId: 'ti_sao' }, { id: 'p1', name: '', actorId: 'hai_lo' }] }); setPath(s, 'h1State.triggered', true); setPath(s, 'chiDiemId', chi); setClock(s, 11, 0); teleport(s, 'ti_sao', ax, ay); teleport(s, 'hai_lo', bx, by); step(s, 1); let n = 0; while (s.state.phase === 'meal') { if (n++ % 20 === 0) for (const p of ['p0', 'p1']) sendPlayerCommand(s, { type: 'voice_level', playerId: p, level: 2 }); s.stepOnce(); } return Math.round(s.state.eavesdropMeter); };
  const corner = ['tu_keo', 'do_luong', 'nam_cuoi'].map((q) => talk(41, 24, 42, 24, q)); const mid = ['tu_keo', 'do_luong', 'nam_cuoi'].map((q) => talk(46, 27, 47, 27, q));
  c('7-bàn-góc-yên', Object.values(min).every((v) => v > 2.5) && corner.every((v) => v === 0) && mid.some((v) => v > 0), `khoảng cách nhỏ nhất khi nghi phạm đi thật: ${Object.entries(min).map(([k, v]) => `${k}=${v.toFixed(2)} ô`).join(' ')}; hai người nói V2 suốt giờ cơm, thanh Nghe lỏm theo kẻ chỉ điểm: bàn góc ${corner} · giữa nhà ăn ${mid}`);
}
{ // #8 vùng che theo giờ và khoảng cách
  const at = (h: number, m: number, x: number, y: number) => { const s = S(27, h, m); return getMaskReductionAt(s.state, x, y); }; const b = px({ x: 59, y: 30 }); const t = [[9, 58, 0], [10, 1, 1], [11, 28, 1], [11, 32, 0], [15, 28, 0], [15, 32, 1], [16, 58, 1], [13, 0, 0]].map(([h, m, w]) => ({ k: `${h}:${m}`, got: at(h, m, b.x, b.y), w }));
  const d4 = at(10, 30, b.x + 63, b.y), d41 = at(10, 30, b.x + 66, b.y), din = at(10, 30, px({ x: 54, y: 30 }).x, b.y); c('8-bếp-đỏ-lửa', t.every((x) => x.got === x.w) && d4 === 1 && d41 === 0 && din === 0, t.map((x) => `${x.k}=${x.got}`).join(' ') + ` · 3,9 ô=${d4} 4,1 ô=${d41} · nhà ăn (54,30)=${din}`);
}
{ // #11 cửa phòng thăm: đi bộ thật
  const r: string[] = []; let good = true; for (const [day, h, m, want] of [[28, 9, 5, true], [28, 8, 50, false], [28, 10, 5, false], [27, 9, 30, false], [29, 9, 30, false]] as const) { const s = S(day, h, m); setPath(s, 'enemies', []); setPath(s, 'storyPause', { w2: true }); teleport(s, 'ti_sao', 29, 30); step(s, 1); const w = walkTo(s, 'ti_sao', { x: 29, y: 35 }, { maxTicks: 200 }); if (w.ok !== want) good = false; r.push(`ngày ${day} ${h}:${String(m).padStart(2, '0')}→${w.ok ? 'vào được' : 'chặn'}`); } c('11-phòng-thăm', good, r.join(' · '));
}
{ // #13 ô dành sẵn: có id, là tường với mọi người, mọi lúc
  const r: string[] = []; let good = FULL_RESERVED_TILES.length === 5 && new Set(FULL_RESERVED_TILES.map((t) => t.id)).size === 5; for (const mk of [() => S(27, 13, 0), () => { const s = S(28, 20, 0); jumpPhase(s, 'night'); step(s, 1); return s; }, () => { const s = S(29, 20, 0); jumpPhase(s, 'night30'); step(s, 1); return s; }]) { const s = mk(); for (const t of FULL_RESERVED_TILES) { const sol = isSolidTile(L, s.state, t.at.x, t.at.y); if ((t.id === 'bam_leo_mai_noi') === sol) good = false; } r.push(`${s.state.day}/${s.state.phase}: ` + FULL_RESERVED_TILES.map((t) => `${t.id}='${tileCharAt(L, s.state, t.at.x, t.at.y)}'`).join(' ')); } c('13-ô-dành-sẵn', good, r.join(' | '));
}
{ // #14 đứng ở panelStand, đoán gạch bằng lệnh
  const s = S(27, 19, 0); teleport(s, 'ti_sao', FULL_W1.panelStand.x, FULL_W1.panelStand.y); step(s, 1); const row = FULL_W1.bricks.filter((b) => b.course === 'sat_nen').sort((a, b) => (FULL_W1.fish.mouthDx < 0 ? b.at.x - a.at.x : a.at.x - b.at.x)); sendPlayerCommand(s, { type: 'w1_guess_brick', playerId: P, brickIndex: 1 }); step(s, 1); const wrong = s.state.w1Solved; sendPlayerCommand(s, { type: 'w1_guess_brick', playerId: P, brickIndex: row[2].index }); step(s, 1);
  c('14-W1', !wrong && s.state.w1Solved && FULL_W1.bricks.length === 8 && row[2].index === FULL_W1.correctBrickIndex, `cá (${FULL_W1.fish.at.x},${FULL_W1.fish.at.y}) miệng ${FULL_W1.fish.mouthDx < 0 ? 'Tây' : 'Đông'}; viên thứ 3 sát nền = index ${row[2].index} (${row[2].at.x},${row[2].at.y}); đoán đúng → giải=${s.state.w1Solved}`);
}
{ // #16 đường A bằng LỆNH NGƯỜI CHƠI, từ giường, ra sau giây 7, về trước giây 52; có gác trạm xá thật
  for (const day of [28, 29]) { const s = S(day, 20, 59); teleport(s, 'ti_sao', 10, 17); step(s, 1); while (s.state.phase !== 'night') s.stepOnce(); while (s.state.phaseElapsedMs < 7000) s.stepOnce(); const t0 = s.state.phaseElapsedMs; const log: string[] = []; const crawl = (dy: number, dx = 0) => { setHeld(s, { moveY: dy as -1 | 0 | 1, moveX: dx as -1 | 0 | 1 }); step(s, 1); setHeld(s, { interact: true }); step(s, 21); setHeld(s, {}); step(s, 1); }; const E = () => { setHeld(s, { interact: true }); let n = 0; step(s, 1); while (s.state.actors.ti_sao.busyActionId && n++ < 60) step(s, 1); setHeld(s, {}); step(s, 1); return n; };
    const go = (x: number, y: number, run = true) => { const w = walkTo(s, 'ti_sao', { x, y }, { run, maxTicks: 1200 }); if (!w.ok) log.push(`(${x},${y}): ${w.reason}`); };
    go(9, 14); crawl(-1); go(39, 12); crawl(0, 1); go(71, 12); crawl(1); go(74, 16, false); const e1 = E(); go(70, 19, false); const e2 = E(); go(71, 14, false); crawl(-1); go(41, 12); crawl(0, -1); go(9, 12); crawl(1); const t1 = s.state.phaseElapsedMs; const a = s.state.actors.ti_sao; const inDorm = findZoneAtPx(L, a.x, a.y)?.id; while (s.state.phase === 'night') s.stepOnce();
    c(`16-đường-A-ngày-${day}`, log.length === 0 && inDorm === 'buong_nam' && a.storyItems.includes('ledger_2') && a.storyItems.includes('medicine') && t1 - t0 <= 38000 && t1 <= 52000, `ra giây ${t0 / 1000}, về giây ${t1 / 1000} = ${(t1 - t0) / 1000} s (nhặt ${(e1 + 1) * 50}+${(e2 + 1) * 50} ms trong code, spec 500); đồ ${a.storyItems}; Nghi ngờ sáng hôm sau=${Math.round(a.suspicion)} cg=${s.state.canhGiac} ${log.join(' ')} ${s.state.logs.filter((l) => ['lamp', 'forbidden', 'caught'].includes(l.tag) && /Tí/.test(l.message)).map((l) => l.message).join('|')}`); }
}
void (0 as unknown as GameState);
console.log(`\nTỔNG: ${ok} đạt, ${fails.length} hỏng ${fails.join(' · ')}`);
