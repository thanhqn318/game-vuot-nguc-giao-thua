import { CHARACTERS } from '../../data/characters';
import { TILE } from '../level';
import { fmtSec, hasFlag, flagValue, pad, setExitCode } from './cli';
import { LATTICE_PX } from './pathfind';
import {
  ACTORS,
  buildFullSpec,
  Check,
  CRITERIA,
  FENCE_DIRECT_FROM,
  FENCE_DIRECT_TO,
  FenceReport,
  Leg,
  measureFence,
  measureM1,
  measureNight30Extras,
  measurePathA,
  measureRouteB,
  measureUpperBound,
  measureUtToWindow,
  RouteBReport,
  RouteResult,
} from './simPaths';

/**
 * T-035 #4, #4b — `npm run sim:paths`: bảng đường đêm theo spec M2 D5, D15, D26, D27 (logic ở `simPaths.ts`).
 *
 *   npm run sim:paths                 # cả hai bản đồ, in bảng
 *   npm run sim:paths -- --map full   # chỉ bản đồ full (hoặc m1)
 *   npm run sim:paths -- --json       # in JSON (cho bằng chứng QA)
 *   npm run sim:paths -- --strict     # thêm: thoát mã 1 cả khi (e)/(f) "chưa có dữ liệu" hoặc có CẢNH BÁO (cổng T-036b)
 *
 * Thoát mã 1 khi một phép kiểm ĐO ĐƯỢC mà hỏng: (a) > 60 s · (b) > 38 s · (e) > 30 s hoặc ô đứng leo sai ·
 * (f) chênh ngoài 25–40 s, tổng > 100 s, cửa sổ an toàn < 8 s, ô đứng chui sát gác đứng, ngõ chợ thông ra chỗ khác ·
 * (d) HỞ BẢN ĐỒ. Mục "chưa có dữ liệu" (T-036b chưa thêm) không làm hỏng trừ khi `--strict`.
 */

const sec = (ms: number | undefined): string => (ms === undefined || !Number.isFinite(ms) ? '—' : fmtSec(ms));
const exitName = (e: 'mai' | 'cong_phu'): string => (e === 'mai' ? 'mái' : 'cổng phụ');

function describeLegs(legs: Leg[]): string {
  return legs.length === 0 ? '—' : legs.map((l) => `${l.label} ${fmtSec(l.ms)}`).join(' + ');
}

function sumMs(legs: Leg[]): number {
  return legs.reduce((s, l) => s + l.ms, 0);
}

function routeJson(r: RouteResult | undefined): Record<string, unknown> | null {
  if (!r) return null;
  return {
    ok: r.ok,
    reason: r.reason,
    walkTiles: +(r.walkPx / TILE).toFixed(2),
    moveMs: Math.round(r.moveMs),
    actions: r.actions.map((l) => ({ label: l.label, ms: l.ms })),
    waits: r.waits.map((l) => ({ label: l.label, ms: Math.round(l.ms) })),
    totalMs: Number.isFinite(r.totalMs) ? Math.round(r.totalMs) : null,
  };
}

function routeLine(r: RouteResult): string {
  if (!r.ok) return `KHÔNG ĐI ĐƯỢC (${r.reason ?? '—'})`;
  const waits = r.waits.length ? ` · chờ: ${describeLegs(r.waits)}` : '';
  return `${(r.walkPx / TILE).toFixed(1).replace('.', ',')} ô, đi ${fmtSec(r.moveMs)} s + thao tác ${fmtSec(sumMs(r.actions))} s = ${fmtSec(r.totalMs)} s  [${describeLegs(r.actions)}${waits}]`;
}

function printChecks(checks: Check[]): void {
  for (const c of checks) console.log(`  ${c.ok ? 'ĐẠT ' : 'HỎNG'}  ${c.id}: ${c.detail}`);
}

interface RunSummary {
  checks: Check[];
  missing: string[];
  warnings: string[];
}

function runFull(json: boolean, out: Record<string, unknown>): RunSummary {
  const spec = buildFullSpec();
  const ub = measureUpperBound(spec);
  const pathA = measurePathA();
  const ut = measureUtToWindow(spec);
  const extras = measureNight30Extras(spec);
  const routeB = measureRouteB();
  const fence = measureFence();

  const leakCheck: Check = {
    id: 'd-no-map-leak',
    ok: extras.leaks.length === 0,
    detail: extras.leaks.length ? extras.leaks.join('; ') : 'không ai tới bãi lạch mà không qua dây móc / cổng phụ',
  };
  const checks: Check[] = [ub.check, pathA.check, leakCheck, ...routeB.checks, ...fence.checks];
  const missing = [...routeB.missing.map((m) => `(e) ${m}`), ...fence.missing.map((m) => `(f) ${m}`)];
  const warnings = [...new Set([...spec.warnings, ...pathA.warnings, ...routeB.warnings, ...fence.warnings])];
  const notes = [...new Set([...spec.notes, ...routeB.notes, ...fence.notes])];

  if (json) {
    out.full = {
      warnings,
      notes,
      missing,
      checks,
      upperBound: {
        start: ub.start,
        limitMs: ub.limitMs,
        rows: ub.rows.map((r) => ({ actor: r.actor, exit: r.exit, ...routeJson(r.route) })),
        maxMs: ub.maxRow && Number.isFinite(ub.maxRow.route.totalMs) ? Math.round(ub.maxRow.route.totalMs) : null,
      },
      pathA: { order: pathA.order, budgetMs: pathA.budgetMs, route: routeJson(pathA.route) },
      utToWindow: { viaYard: routeJson(ut.viaYard), viaRoofEdge: routeJson(ut.viaRoofEdge ?? undefined), note: ut.note },
      routeB: routeBJson(routeB),
      fence: fenceJson(fence),
      utReadyAt: Object.fromEntries([...extras.utReadyAt].map(([gi, ms]) => [spec.gates[gi].label, Math.round(ms)])),
      leaks: extras.leaks,
      keyPoints: extras.keyPoints.map((k) => ({
        label: k.label,
        ms: Object.fromEntries(ACTORS.map((a) => [a, k.byActor[a].ok ? Math.round(k.byActor[a].totalMs) : null])),
      })),
      alarmScenarios: extras.scenarios.map((s) => ({
        label: s.label,
        ms: Object.fromEntries(
          ACTORS.map((a) => [
            a,
            {
              mai: s.byActor[a].mai.ok ? Math.round(s.byActor[a].mai.totalMs) : null,
              cong_phu: s.byActor[a].cong_phu.ok ? Math.round(s.byActor[a].cong_phu.totalMs) : null,
            },
          ])
        ),
      })),
    };
    return { checks, missing, warnings };
  }

  console.log(`\n=== ${spec.title} ===`);
  for (const w of warnings) console.log(`CẢNH BÁO: ${w}`);
  for (const n of notes) console.log(`Ghi chú: ${n}`);
  console.log(
    `Tốc nhanh nhất hợp lệ = giữ Chạy (chạy ${fmtSec(2000)} s, đi ${fmtSec(3000)} s lúc hồi, lặp lại; luật engine theo tick). ` +
      `Lưới 8 hướng, bước ${LATTICE_PX} px. Không tính dũa, không tính lính.`
  );

  // (a)
  console.log(
    `\n[a — D5] Cận trên: từ ô ngoài cửa sổ buồng nam (${ub.start.x},${ub.start.y}) (song đã nhấc) tới lúc lên xong thúng. ` +
      `Cửa sắt: Út đứng đó mở (+8 s). Yêu cầu mọi giá trị ≤ ${fmtSec(ub.limitMs, 0)} s`
  );
  console.log(
    `${pad('Nhân vật', 12)} ${pad('Đường', 9)} ${pad('Ô đi', 7, true)} ${pad('Đi (s)', 7, true)} ${pad('Thao tác (s)', 12, true)} ${pad('TỔNG (s)', 9, true)}  ≤ ${fmtSec(ub.limitMs, 0)} s?`
  );
  for (const r of ub.rows) {
    const name = CHARACTERS[r.actor].name;
    if (!r.route.ok) {
      console.log(`${pad(name, 12)} ${pad(exitName(r.exit), 9)} ${pad('—', 7, true)} ${pad('—', 7, true)} ${pad('—', 12, true)} ${pad('—', 9, true)}  KHÔNG TỚI ĐƯỢC`);
      continue;
    }
    console.log(
      `${pad(name, 12)} ${pad(exitName(r.exit), 9)} ${pad((r.route.walkPx / TILE).toFixed(1).replace('.', ','), 7, true)} ${pad(fmtSec(r.route.moveMs), 7, true)} ` +
        `${pad(fmtSec(sumMs(r.route.actions)), 12, true)} ${pad(fmtSec(r.route.totalMs), 9, true)}  ${r.route.totalMs <= ub.limitMs ? 'ĐẠT' : 'KHÔNG'}`
    );
  }
  console.log('Thao tác đã cộng, từng dòng:');
  for (const r of ub.rows) if (r.route.ok) console.log(`  ${CHARACTERS[r.actor].name} · ${exitName(r.exit)}: ${describeLegs(r.route.actions)}`);
  if (ub.maxRow) console.log(`Lớn nhất: ${sec(ub.maxRow.route.totalMs)} s (${CHARACTERS[ub.maxRow.actor].name}, ${exitName(ub.maxRow.exit)}).`);

  // (b)
  console.log(`\n[b — D15] Đường A khứ hồi của Tí (đêm 28, từ chỗ nằm, nhặt ${pathA.order.join(' → ')}, về chỗ nằm). Yêu cầu ≤ ${fmtSec(pathA.budgetMs, 0)} s`);
  console.log(`  ${routeLine(pathA.route)}`);

  // (c)
  console.log('\n[c] Út từ chỗ nằm buồng nữ tới ngoài cửa sổ buồng nam, đêm 30 (tham khảo, tốc D5)');
  console.log(`  qua sân + chỗ tụt (19,20): ${routeLine(ut.viaYard)}`);
  console.log(`  qua mép mái \`^\`:          ${ut.viaRoofEdge ? routeLine(ut.viaRoofEdge) : `chưa có dữ liệu (${ut.note ?? '—'})`}`);

  // (d)
  console.log(`\n[d] Kiểm hở đêm 30: ${extras.leaks.length ? `HỞ BẢN ĐỒ: ${extras.leaks.join('; ')}` : 'không ai tới bãi lạch mà không qua dây móc hoặc cổng phụ.'}`);
  if (extras.utReadyAt.size > 0) {
    console.log(`Út mở xong cửa sắt sớm nhất (từ đầu đêm): ${[...extras.utReadyAt].map(([gi, ms]) => `${spec.gates[gi].at.x},${spec.gates[gi].at.y}: ${fmtSec(ms)} s`).join(' · ')}`);
  }
  console.log('[Mốc] Giờ thật sớm nhất tới mỗi mốc từ đầu đêm 30 (đã gồm thao tác trên đường, chưa gồm thao tác tại mốc), giây');
  console.log(`${pad('Mốc', 34)} ${ACTORS.map((a) => pad(CHARACTERS[a].name, 11, true)).join(' ')}`);
  for (const k of extras.keyPoints) {
    console.log(`${pad(k.label, 34)} ${ACTORS.map((a) => pad(k.byActor[a].ok ? fmtSec(k.byActor[a].totalMs) : '—', 11, true)).join(' ')}`);
  }
  console.log('[Báo động] Từ chỗ đang đứng lúc báo động tới lúc lên xong thúng (mái / cổng phụ), giây. Cửa sắt: Út đứng đó mở (+8 s). Ngoài cửa sổ: xem (a).');
  console.log(`${pad('Đang đứng ở', 40)} ${ACTORS.map((a) => pad(CHARACTERS[a].name, 15, true)).join(' ')}`);
  for (const s of extras.scenarios) {
    const cell = (r: RouteResult): string => (r.ok ? fmtSec(r.totalMs) : '—');
    console.log(`${pad(s.label, 40)} ${ACTORS.map((a) => pad(`${cell(s.byActor[a].mai)} / ${cell(s.byActor[a].cong_phu)}`, 15, true)).join(' ')}`);
  }

  printRouteB(routeB);
  printFence(fence);

  console.log('\n[Tổng kết full]');
  printChecks(checks);
  for (const m of missing) console.log(`  CHƯA CÓ DỮ LIỆU  ${m}`);
  return { checks, missing, warnings };
}

function routeBJson(r: RouteBReport): Record<string, unknown> {
  return {
    status: r.status,
    missing: r.missing,
    frameMs: r.frameMs,
    budgetMs: r.budgetMs,
    climbMs: r.climbMs,
    climbSource: r.climbSource,
    oneWayMs: r.oneWayMs !== undefined ? Math.round(r.oneWayMs) : null,
    roundTrip: routeJson(r.roundTrip),
    windowLeftMs: r.windowLeftMs !== undefined ? Math.round(r.windowLeftMs) : null,
    yardOneWayMs: r.yardOneWayMs !== undefined ? Math.round(r.yardOneWayMs) : null,
    yardRoundTrip: routeJson(r.yardRoundTrip),
    reach: r.reach ?? null,
  };
}

function printRouteB(r: RouteBReport): void {
  console.log(
    `\n[e — D26] Đường B khứ hồi của Út (đêm 28–29, ĐI THƯỜNG): chỗ nằm buồng nữ → mở khóa → hành lang → leo \`^\` → vòng cửa sổ → về. ` +
      `Khung ${fmtSec(r.frameMs, 0)} s, yêu cầu khứ hồi ≤ ${fmtSec(r.budgetMs, 0)} s`
  );
  if (r.status === 'missing') {
    console.log(`  chưa có dữ liệu: ${r.missing.join('; ')}`);
    return;
  }
  console.log(`  Leo ${fmtSec(r.climbMs)} s (${r.climbSource}).`);
  if (r.roundTrip) console.log(`  khứ hồi: ${routeLine(r.roundTrip)}`);
  console.log(`  một chiều tới vòng cửa sổ: ${sec(r.oneWayMs)} s · thời gian ở cửa sổ còn lại = ${fmtSec(r.frameMs, 0)} − khứ hồi = ${sec(r.windowLeftMs)} s`);
  if (r.yardRoundTrip) console.log(`  (tham khảo, không leo) qua sân + chỗ tụt: một chiều ${sec(r.yardOneWayMs)} s · ${routeLine(r.yardRoundTrip)}`);
  if (r.reach) {
    console.log(
      `  vùng đêm của Út (loang từ chỗ nằm, cửa ${'(9,24)'} mở, Leo \`^\`): tới ${r.reach.zones.join(', ')}` +
        (r.reach.overflowTiles.length ? ` — RA NGOÀI vùng cho phép (${r.reach.allowed.join(', ')}): ${r.reach.overflowTiles.slice(0, 12).join(' ')}` : ' — trong vùng cho phép')
    );
  }
}

function fenceJson(f: FenceReport): Record<string, unknown> {
  return {
    status: f.status,
    missing: f.missing,
    hole: f.hole ?? null,
    holdMs: f.holdMs,
    sceneMs: f.sceneMs,
    scene: f.scene,
    timingSource: f.timingSource,
    direct: routeJson(f.direct),
    detour: routeJson(f.detour),
    extraMs: f.extraMs !== undefined ? Math.round(f.extraMs) : null,
    total: routeJson(f.total),
    safeWindow: f.safeWindow ?? null,
    deadEnd: f.deadEnd ?? null,
  };
}

function printFence(f: FenceReport): void {
  console.log(
    `\n[f — D27] Đường vòng lỗ rào của Tí (đêm 30, tốc D5): (${FENCE_DIRECT_FROM.x},${FENCE_DIRECT_FROM.y}) → chui → gặp mạ → chui về → cửa xưởng ` +
      `(${FENCE_DIRECT_TO.x},${FENCE_DIRECT_TO.y}), trừ đường thẳng; cảnh 4 khung dài nhất, tự sang. Yêu cầu chênh ${CRITERIA.fenceExtraMinMs / 1000}–${CRITERIA.fenceExtraMaxMs / 1000} s; ` +
      `mái kèm đường vòng ≤ ${CRITERIA.fenceTotalMaxMs / 1000} s; cửa sổ an toàn ≥ ${CRITERIA.fenceSafeWindowMinMs / 1000} s; ngõ cụt`
  );
  if (f.status === 'missing') {
    console.log(`  chưa có dữ liệu: ${f.missing.join('; ')}`);
    return;
  }
  console.log(`  Lỗ rào (${f.hole?.x},${f.hole?.y}); giữ E ${fmtSec(f.holdMs)} s + cảnh ${fmtSec(f.sceneMs)} s (${f.timingSource}).`);
  console.log(
    `  Cảnh gặp mạ theo chữ: 4 khung dài nhất ${fmtSec(f.scene.longestMs)} s (dùng để đo) · 3 khung ngắn nhất ("${f.scene.shortestVariant}") ${fmtSec(f.scene.shortestMs)} s · ` +
      `bấm E qua nhanh nhất ${fmtSec(f.scene.skipMs3)} s (3 khung) / ${fmtSec(f.scene.skipMs4)} s (4 khung).`
  );
  if (f.direct) console.log(`  đường thẳng: ${routeLine(f.direct)}`);
  if (f.detour) console.log(`  đường vòng:  ${routeLine(f.detour)}`);
  console.log(`  chênh lệch: ${sec(f.extraMs)} s`);
  if (f.total) console.log(`  Tí đi mái kèm đường vòng, từ ngoài cửa sổ tới lúc lên thúng (người khác đã móc dây): ${routeLine(f.total)}`);
  if (f.safeWindow) {
    console.log(
      `  cửa sổ an toàn ở ô đứng chui phía sân: lính ${f.safeWindow.guardUid}, vòng ${fmtSec(f.safeWindow.periodMs)} s, ` +
        `ngoài tầm liên tục dài nhất ${fmtSec(f.safeWindow.longestSafeMs)} s${f.safeWindow.alwaysSafe ? ' (luôn ngoài tầm)' : ''}`
    );
  }
  if (f.deadEnd) console.log(`  ngõ cụt: ${f.deadEnd.leaks.length ? `THÔNG RA ${f.deadEnd.leaks.join(', ')}` : `có (${f.deadEnd.nodes} điểm lưới)`}`);
}

function runM1(json: boolean, out: Record<string, unknown>): void {
  const { spec, rows } = measureM1();
  if (json) {
    out.m1 = rows.map((r) => ({ actor: r.actor, ...routeJson(r.route) }));
    return;
  }
  console.log(`\n=== ${spec.title} ===`);
  for (const w of spec.warnings) console.log(`CẢNH BÁO: ${w}`);
  console.log('Từ vị trí đầu đêm tới lúc đứng ngoài cửa sổ buồng nam (đích của lát cắt M1). Không tính dũa.');
  console.log(`${pad('Nhân vật', 12)} ${pad('Ô đi', 7, true)} ${pad('TỔNG (s)', 9, true)}  Thao tác`);
  for (const r of rows) {
    console.log(
      `${pad(CHARACTERS[r.actor].name, 12)} ${pad(r.route.ok ? (r.route.walkPx / TILE).toFixed(1).replace('.', ',') : '—', 7, true)} ` +
        `${pad(r.route.ok ? fmtSec(r.route.totalMs) : '—', 9, true)}  ${r.route.ok ? describeLegs(r.route.actions) : 'không tới được'}`
    );
  }
}

function main(): void {
  const json = hasFlag('--json');
  const strict = hasFlag('--strict');
  const map = flagValue('--map') ?? 'all';
  const out: Record<string, unknown> = {};
  let summary: RunSummary | null = null;
  if (map === 'all' || map === 'full') summary = runFull(json, out);
  if (map === 'all' || map === 'm1') runM1(json, out);
  if (json) console.log(JSON.stringify(out, null, 2));
  if (!summary) return;
  const failed = summary.checks.filter((c) => !c.ok);
  const strictFail = strict && (summary.missing.length > 0 || summary.warnings.length > 0);
  if (!json) {
    console.log(
      failed.length === 0
        ? `\nsim:paths: mọi phép kiểm đo được ĐẠT${summary.missing.length ? ` (${summary.missing.length} mục chưa có dữ liệu)` : ''}.`
        : `\nsim:paths: ${failed.length} phép kiểm HỎNG: ${failed.map((c) => c.id).join(', ')} → thoát mã 1.`
    );
    if (strictFail) console.log('--strict: còn mục chưa có dữ liệu hoặc CẢNH BÁO → thoát mã 1.');
  }
  if (failed.length > 0 || strictFail) setExitCode(1);
}

main();
