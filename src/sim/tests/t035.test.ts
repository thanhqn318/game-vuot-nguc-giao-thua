import { CHARACTERS } from '../../data/characters';
import { TilePoint, tileCenterPx } from '../level';
import { replayRecording, SimSession } from '../session';
import { fullParams, LOCAL_PLAYER, soloParams } from '../state';
import { GameState } from '../types';
import { holdInteract, sendPlayerCommand, walkTo } from '../tools/scenario';
import { measureFence, measureRouteB, utNightFrameMs } from '../tools/simPaths';
import { StuckDetector } from '../tools/stuckDetector';
import { freshStamina, travelMs } from '../tools/travelTime';
import { check, makeFixture, sendInput, setPath, step, teleport } from './harness';
import { checkReplay, matchPartial, ReplayFile } from './replays';

/**
 * T-035 — kiểm chính hạ tầng kiểm thử: định dạng replay có `expect`, chặn lệnh debug, walkTo,
 * và mô hình thể lực của sim:paths khớp engine.
 */
export const title = 'T-035 hạ tầng kiểm thử';

export function run(): void {
  // (Chạy đầu tiên: các phép đo lưới 2 px của sim:paths chậm đi ~3–4 lần nếu chạy sau walkTo/SimSession ở dưới — JIT/GC.)
  // ---- #4b (e), (f): sim:paths đo đường B và đường vòng lỗ rào trên DỮ LIỆU GIẢ (độc lập với dữ liệu thật của T-036b #23, #24) ----
  {
    const ring: TilePoint[] = [];
    for (let y = 14; y <= 20; y++) for (let x = 16; x <= 18; x++) if (Math.max(x - 15, Math.abs(y - 17)) <= 3) ring.push({ x, y });
    const roofEdge = (st: GameState): void => {
      for (const x of [16, 17, 18]) st.tileOverrides[`${x},21`] = '^';
    };
    const dataB = {
      unlockable: [{ x: 9, y: 24 }],
      windowRing: ring,
      climbStandCorridor: [16, 17, 18].map((x) => ({ x, y: 22 })),
      climbStandRoof: [16, 17, 18].map((x) => ({ x, y: 20 })),
      roundTripBudgetMs: 30_000,
    };
    const b = measureRouteB(dataB, roofEdge);
    const rt = b.roundTrip;
    const climbs = rt ? rt.edgeLabels.filter((l) => l.startsWith('leo mép mái')).length : 0;
    const unlocks = rt ? rt.actions.filter((a) => a.label.startsWith('Út mở khóa (9,24)')).length : 0;
    check(
      'T035-4b-e-route-b-fixture',
      b.status === 'ok' &&
        rt !== undefined &&
        rt.ok &&
        climbs === 2 &&
        unlocks === 1 &&
        b.frameMs === utNightFrameMs() &&
        b.frameMs === 45_000 &&
        b.oneWayMs !== undefined &&
        b.oneWayMs < rt.totalMs &&
        b.windowLeftMs === b.frameMs - rt.totalMs &&
        b.checks.every((c) => c.ok),
      `status=${b.status} missing=${b.missing.join('|')} rt=${rt?.ok ? rt.totalMs.toFixed(0) : rt?.reason} leo=${climbs} mở=${unlocks} ` +
        `checks=${JSON.stringify(b.checks)}`
    );
    const tight = measureRouteB({ ...dataB, roundTripBudgetMs: 1000 }, roofEdge);
    // Đối chứng âm D26 ý 2b: cửa xưởng (40,18) để mở ban đêm → Út ra được xưởng → kiểm vùng đêm phải hỏng.
    const doorOpen = measureRouteB(dataB, (st) => {
      roofEdge(st);
      st.tileOverrides['40,18'] = 'D';
    });
    const reachCheck = doorOpen.checks.find((c) => c.id === 'e-night-reachable-zones');
    const noData = measureRouteB(null, roofEdge);
    check(
      'T035-4b-e-route-b-budget-and-missing',
      tight.checks.some((c) => c.id === 'e-route-b-round-trip' && !c.ok) &&
        reachCheck?.ok === false &&
        (doorOpen.reach?.zones ?? []).includes('xuong') &&
        noData.status === 'missing' &&
        noData.missing.some((m) => m.startsWith('FULL_NIGHT_PATH_B')),
      `tight=${JSON.stringify(tight.checks)} cửa mở=${JSON.stringify(reachCheck)} noData=${noData.missing.join('|')}`
    );

    // Ngõ chợ giả ở dải trống phía nam, cô lập khỏi dữ liệu thật đang vẽ (xóa hàng 34–38 cột 36–79 và tường 36..40,33 trước).
    const hole = { x: 37, y: 33 };
    const lane = (openToVisitRoom: boolean) => (st: GameState): void => {
      for (let y = 34; y <= 38; y++) for (let x = 36; x <= 79; x++) st.tileOverrides[`${x},${y}`] = ' ';
      for (let x = 36; x <= 40; x++) st.tileOverrides[`${x},33`] = '#';
      st.tileOverrides[`${hole.x},${hole.y}`] = 'V';
      st.tileOverrides['37,34'] = '.';
      for (let x = 37; x <= 50; x++) st.tileOverrides[`${x},35`] = '.';
      if (openToVisitRoom) {
        st.tileOverrides['36,35'] = '.';
        st.tileOverrides['35,35'] = '.';
      }
    };
    const reserved = [{ id: 'lo_rao_cho', flag: 'enableMarketFenceHole', at: hole, tile: '#', note: 'ca kiểm', onTile: 'V', when: 'night30' as const }];
    const laneData = { standYard: { x: 37, y: 32 }, standLane: { x: 37, y: 34 }, meetAt: { x: 50, y: 34 }, meetStand: { x: 50, y: 35 } };
    const fz = measureFence(laneData, lane(false), reserved);
    const id = (k: string) => fz.checks.find((c) => c.id === k);
    check(
      'T035-4b-f-fence-fixture',
      fz.status === 'ok' &&
        fz.direct?.ok === true &&
        fz.detour?.ok === true &&
        fz.extraMs !== undefined &&
        Math.abs(fz.extraMs - (fz.detour.totalMs - fz.direct.totalMs)) < 1e-6 &&
        fz.extraMs > fz.holdMs + fz.sceneMs &&
        id('f-detour-via-hole')?.ok === true &&
        id('f-lane-dead-end')?.ok === true &&
        id('f-stand-tiles')?.ok === true &&
        fz.total?.ok === true &&
        fz.total.edgeLabels.includes('xuống dây (đã có người móc)') &&
        fz.safeWindow !== undefined &&
        fz.safeWindow.periodMs > 20_000 &&
        fz.safeWindow.longestSafeMs > 0,
      `status=${fz.status} missing=${fz.missing.join('|')} extra=${fz.extraMs} sw=${JSON.stringify(fz.safeWindow)} checks=${JSON.stringify(fz.checks)}`
    );
    const leak = measureFence({ standLane: laneData.standLane, meetAt: laneData.meetAt, meetStand: laneData.meetStand }, lane(true), reserved);
    const leakCheck = leak.checks.find((c) => c.id === 'f-lane-dead-end');
    check(
      'T035-4b-f-fence-dead-end-negative-control',
      leakCheck?.ok === false && (leak.deadEnd?.leaks ?? []).includes('phong_tham'),
      JSON.stringify(leak.deadEnd)
    );
  }

  // ---- #1: matchPartial ----
  const sample = {
    phase: 'night30',
    endingId: 'KT2',
    flags: { chi_diem_lo: true, duong_ra: 'mai' },
    night30EscapedActors: ['ut_ren', 'ti_sao'],
    canhGiac: 1,
    actors: { ut_ren: { bag: ['file', 'grapple'] } },
  };
  const okCases = [
    { endingId: 'KT2', flags: { chi_diem_lo: true } },
    { 'flags.duong_ra': 'mai', night30EscapedActors: { $sameSet: ['ti_sao', 'ut_ren'] } },
    { 'actors.ut_ren.bag': { $includes: ['grapple'] }, canhGiac: { $gte: 1 } },
    { canhGiac: { $lte: 1 }, endingId: { $in: ['KT1', 'KT2'] }, 'flags.missing': { $truthy: false } },
    { 'actors.ut_ren.bag': { $excludes: ['file_dull'] } },
  ];
  const badCases: Array<[Record<string, unknown>, string]> = [
    [{ endingId: 'KT1' }, 'endingId'],
    [{ flags: { chi_diem_lo: false } }, 'flags.chi_diem_lo'],
    [{ night30EscapedActors: { $sameSet: ['ut_ren'] } }, 'night30EscapedActors'],
    [{ night30EscapedActors: ['ti_sao', 'ut_ren'] }, 'night30EscapedActors'],
    [{ canhGiac: { $gte: 2 } }, 'canhGiac'],
    [{ phase: { $bogus: 1 } }, 'toán tử lạ'],
  ];
  const okAll = okCases.every((c) => matchPartial(sample, c).length === 0);
  const badAll = badCases.every(([c, mention]) => {
    const f = matchPartial(sample, c);
    return f.length > 0 && f.some((x) => x.includes(mention));
  });
  check(
    'T035-1-expect-matcher',
    okAll && badAll,
    `ok=${okCases.map((c) => matchPartial(sample, c).join(';')).join(' | ')} bad=${badCases.map(([c]) => matchPartial(sample, c).join(';')).join(' | ')}`
  );

  // ---- #1, #3: replay bằng lệnh người chơi thật (walkTo) + expect cuối & expect.at ----
  const s = new SimSession(fullParams('ti_sao', 3501));
  const from = { x: s.state.actors.ti_sao.x, y: s.state.actors.ti_sao.y };
  const w1 = walkTo(s, 'ti_sao', { x: 45, y: 18 }, { run: true }); // sân trong → qua cửa (40,18) → xưởng
  const tickAfterWalk = s.state.tick;
  const w2 = walkTo(s, 'ut_ren', { x: 9, y: 23 }); // đổi sang Út (phím 4) → qua cửa (19,22) → hành lang buồng
  step(s, 2);
  const target1 = tileCenterPx({ x: 45, y: 18 });
  const target2 = tileCenterPx({ x: 9, y: 23 });
  const near1 = Math.hypot(w1.x - target1.x, w1.y - target1.y);
  const near2 = Math.hypot(s.state.actors.ut_ren.x - target2.x, s.state.actors.ut_ren.y - target2.y);
  const rec = s.getRecording();
  const onlyPlayerCmds = rec.commands.every(
    (c) =>
      (c.type === 'input' && [-1, 0, 1].includes(c.input.moveX) && [-1, 0, 1].includes(c.input.moveY)) ||
      c.type === 'switch_actor'
  );
  check(
    'T035-3-walkTo-real-input',
    w1.ok && w2.ok && near1 <= 4 && near2 <= 4 && onlyPlayerCmds && rec.commands.length === w1.commands + w2.commands + 1,
    `w1=${JSON.stringify(w1)} w2=${JSON.stringify(w2)} from=${JSON.stringify(from)} d1=${near1.toFixed(1)} d2=${near2.toFixed(1)} cmds=${rec.commands.length} only=${onlyPlayerCmds}`
  );

  const file: ReplayFile = {
    ...rec,
    expect: {
      params: { levelId: 'full', mode: 'solo' },
      final: { 'players.local.actorId': 'ut_ren', day: 27 },
      at: [{ tick: tickAfterWalk, match: { 'players.local.actorId': 'ti_sao' }, note: 'xong đoạn Tí' }],
    },
  };
  const good = checkReplay('t035-good.json', file);
  const badAt = checkReplay('t035-bad-at.json', {
    ...file,
    expect: { final: { day: 27 }, at: [{ tick: tickAfterWalk, match: { 'players.local.actorId': 'ut_ren' } }] },
  });
  const noExpect = checkReplay('t035-no-expect.json', { ...rec });
  const badHash = checkReplay('t035-bad-hash.json', { ...file, finalHash: '00000000' });
  check(
    'T035-1-replay-expect-runner',
    good.failures.length === 0 &&
      good.hashOk &&
      badAt.failures.some((f) => f.includes('t035-bad-at.json') && f.includes(`tick ${tickAfterWalk}`)) &&
      noExpect.failures.some((f) => f.includes('thiếu trường "expect"')) &&
      badHash.failures.some((f) => f.includes('00000000')),
    `good=${good.failures.join(';')} badAt=${badAt.failures.join(';')} noExp=${noExpect.failures.join(';')} hash=${badHash.failures.join(';')}`
  );

  // ---- #2: replay có lệnh debug → hỏng, nêu file + tick ----
  const d = new SimSession(fullParams('ti_sao', 3502));
  sendInput(d, { moveX: 1 });
  step(d, 5);
  teleport(d, 'ti_sao', 30, 20);
  const debugTick = d.state.tick + 1;
  step(d, 3);
  const dRec = d.getRecording();
  const dRes = checkReplay('t035-debug.json', { ...dRec, expect: { final: { day: 27 } } });
  check(
    'T035-2-golden-rejects-debug',
    dRes.debugCommands.length === 1 &&
      dRes.failures.some((f) => f.includes('t035-debug.json') && f.includes(`tick ${debugTick}`) && f.includes('teleport')),
    dRes.failures.join(' | ')
  );

  // ---- #3: walkTo không tới được → trả lỗi, không treo, không gửi lệnh debug ----
  const u = new SimSession(soloParams('ti_sao', 3503, 'm1'));
  const wNo = walkTo(u, 'ti_sao', { x: 0, y: 0 }, { maxTicks: 200 });
  check(
    'T035-3-walkTo-unreachable',
    !wNo.ok && wNo.ticks === 0 && u.getRecording().commands.every((c) => c.type !== 'debug'),
    JSON.stringify(wNo)
  );

  // ---- #3: holdInteract + sendPlayerCommand chặn debug ----
  let threw = false;
  try {
    sendPlayerCommand(u, { type: 'debug', playerId: LOCAL_PLAYER, op: { kind: 'skip_phase' } });
  } catch {
    threw = true;
  }
  const ticksHeld = holdInteract(u, 120);
  check('T035-3-scenario-no-debug', threw && ticksHeld === 4 && u.state.players[LOCAL_PLAYER].input.interact === false, `threw=${threw} held=${ticksHeld}`);

  // ---- #4: mô hình thể lực của sim:paths (travelTime.ts) khớp engine ----
  // Hai Lò giữ Chạy đúng 1 chu kỳ 5 s (chạy 2 s + đi 3 s) dọc bãi lạch hàng y=5 (thẳng 44 ô), bỏ lính.
  const r = new SimSession(fullParams('hai_lo', 3504));
  teleport(r, 'hai_lo', 2, 5);
  setPath(r, 'enemies', []);
  step(r, 2);
  const x0 = r.state.actors.hai_lo.x;
  sendInput(r, { moveX: 1, run: true });
  const runTicks = 100;
  step(r, runTicks);
  sendInput(r, {});
  step(r, 1);
  const dist = r.state.actors.hai_lo.x - x0;
  const modelMs = travelMs('hai_lo', dist, freshStamina());
  const engineMs = runTicks * 50;
  const avg = (CHARACTERS.hai_lo.runSpeed * 2 + CHARACTERS.hai_lo.walkSpeed * 3) / 5;
  check(
    'T035-4-stamina-model-matches-engine',
    Math.abs(modelMs - engineMs) <= 50 && Math.abs(dist - avg * 5) <= 1,
    `dist=${dist.toFixed(2)} model=${modelMs.toFixed(1)} engine=${engineMs} avg5s=${(avg * 5).toFixed(1)}`
  );

  // Bản ghi của walkTo phát lại tất định
  const rep = replayRecording(rec);
  check('T035-3-walkTo-replay-deterministic', rep.matches, `hash=${rep.hash} file=${rec.finalHash}`);
  // ---- #5: bộ đếm kẹt của sim:stuck bắt được cả 3 loại (đối chứng âm: không thì "0 lần kẹt" vô nghĩa) ----
  const fx = makeFixture('ut_ren'); // t004_fixture: lộ trình g_wall cắt qua tường (ca T004-E1)
  const detA = new StuckDetector();
  for (let i = 0; i < 1200; i++) {
    fx.stepOnce();
    detA.observe(fx.state);
  }
  const wall = detA.counts().find((c) => c.uid === 'g_wall');
  const k = new SimSession(fullParams('ti_sao', 3505));
  step(k, 60);
  const iSan = k.state.enemies.findIndex((e) => e.uid === 'g_k1_san');
  const iK2 = k.state.enemies.findIndex((e) => e.uid === 'g_k2_tuan');
  // g_k1_san quay về một điểm thẳng phía trên, sau tường hàng 13; g_k2_tuan đi xem một điểm sau tường hàng 13.
  setPath(k, `enemies.${iSan}.returning`, true);
  setPath(k, `enemies.${iSan}.returnTrail`, [{ x: k.state.enemies[iSan].x, y: 100 }]);
  setPath(k, `enemies.${iK2}.alertState`, 'investigate');
  setPath(k, `enemies.${iK2}.investigateTarget`, { x: k.state.enemies[iK2].x, y: 100 });
  const detB = new StuckDetector();
  for (let i = 0; i < 400; i++) {
    k.stepOnce();
    detB.observe(k.state);
  }
  const san = detB.counts().find((c) => c.uid === 'g_k1_san');
  const k2 = detB.counts().find((c) => c.uid === 'g_k2_tuan');
  check(
    'T035-5-stuck-detector-negative-control',
    (wall?.tuan ?? 0) >= 1 && (san?.quave ?? 0) >= 1 && (k2?.dixem ?? 0) >= 1,
    `g_wall=${JSON.stringify(wall)} san=${JSON.stringify(san)} k2=${JSON.stringify(k2)}`
  );

}
