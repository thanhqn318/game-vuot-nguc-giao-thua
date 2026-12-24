import { DEVICE_MEDIA_QUERIES, DEVICE_TEXT } from '../../data/device';
import { FULL_RESERVED_TILES } from '../../data/levelsFull';
import { FEATURE_FLAGS } from '../../data/schedule';
import { detectTouchOnlyDevice, isTouchOnlyDevice } from '../../systems/deviceCaps';
import {
  FEATURE_FLAG_HOOKS,
  FEATURE_FLAG_KEYS,
  FeatureFlagHookId,
  isFeatureEnabled,
  resetFeatureFlagReads,
  wasFeatureFlagRead,
} from '../featureFlags';
import { getLevel, pxToTile, tileCharAt, tileDefAt } from '../level';
import { SimSession } from '../session';
import { fullParams, LOCAL_PLAYER } from '../state';
import { hasFlag } from '../tools/cli';
import { sendPlayerCommand, setHeld } from '../tools/scenario';
import { EndingId, FeatureFlagKey, GameState } from '../types';
import { check, jumpPhase, setClock, setPath, step, teleport } from './harness';

/**
 * T-037 — Hai cờ bật mặc định (công tắc khẩn) và chặn online trên thiết bị chỉ cảm ứng
 * (spec M2 `docs/design/M2-noi-dung-day-du.md` T-037 #1, #2, #3, #5; §1.3; D2, D26–D28).
 *
 * - #1, #3: kiểm bắt buộc ngay.
 * - #2 (mỗi cờ có ≥ 1 chỗ đọc) và #5 (công tắc khẩn) **chỉ bắt buộc ở T-059**. Trước đó, ca chưa đạt mà móc của nó chưa nối
 *   in "CHƯA NỐI" (không đỏ). Móc ĐÃ nối (ván thử đã gọi `isFeatureEnabled(state, cờ, móc)`, `sim/featureFlags.ts`) → hành vi
 *   "khi tắt" ở bảng §1.3 thành kiểm bắt buộc ngay. Chạy với `--t059` (QA T-059 #2) → mọi ca CHƯA NỐI thành hỏng:
 *     npm run sim:test -- --t059
 * - #5 phần "chạy yên trọn ván `full` seed 1" mất ≈ 15 s mỗi cờ nên KHÔNG nằm trong `run()` (ngân sách sim:test): nằm ở
 *   `runLong()` (quy ước `TestModule.runLong` của T-062): `npm run sim:test:long [-- --t059]` hoặc `npm run test:all [-- --t059]`.
 *
 * Lệnh `debug` (setPath / jumpPhase / setClock / teleport) chỉ DỰNG tiền điều kiện; hành vi được kiểm xảy ra qua lệnh người chơi
 * (`input`, `confront_start`, qua `sendPlayerCommand`/`setHeld` = `validateGuestCommand`) + bước mô phỏng (spec M2 §0).
 */
export const title = 'T-037 hai cờ (công tắc khẩn), chặn online thiết bị chỉ cảm ứng';
export const longTitle = 'T-037 #5 công tắc khẩn: mỗi cờ tắt, chạy yên trọn ván full seed 1';

/** QA T-059: CHƯA NỐI → hỏng. */
const STRICT_T059 = hasFlag('--t059');

const VALID_ENDINGS: readonly EndingId[] = ['KT1', 'KT2', 'KT4', 'KT5'];
/** D26 ý 4: ba ô mép mái (16..18,21) — tắt `enableNightPathB` thì là tường. */
const ROOF_EDGE_TILES = [16, 17, 18].map((x) => ({ x, y: 21 }));
/** D26 ý 1: cửa sắt buồng nữ và ô Út đứng trong buồng nữ, ngay dưới cửa. */
const NU_DOOR = { x: 9, y: 24 };
const NU_DOOR_INSIDE = { x: 9, y: 25 };
/** Hành lang buồng ngay dưới mép mái (17,21); leo được thì Út sang (17,20). */
const ROOF_CLIMB_FROM = { x: 17, y: 22 };

/* ---------------- helper ---------------- */

/**
 * Ca của #2/#5: đạt → `check` đạt. Chưa đạt mà móc đã nối (hoặc `--t059`) → hỏng. Chưa đạt, móc chưa nối → in CHƯA NỐI.
 */
function gated(name: string, cond: boolean, detail: string, wired: boolean, owner: string): void {
  if (cond) {
    check(name, true);
    return;
  }
  if (wired || STRICT_T059) {
    check(name, false, `${detail}${wired ? '' : ` — CHƯA NỐI (${owner}), --t059`}`);
    return;
  }
  console.log(`    [t037] ${name} CHƯA NỐI (${owner}; chỉ bắt buộc ở T-059): ${detail}`);
}

function hookOwner(hook: FeatureFlagHookId): string {
  return FEATURE_FLAG_HOOKS[hook].owner;
}

function sessionWithFlags(actor: 'ti_sao' | 'ut_ren', flags: Partial<Record<FeatureFlagKey, boolean>>, seed = 1): SimSession {
  return new SimSession({ ...fullParams(actor, seed), featureFlags: flags });
}

/** Ô "là tường": đặc, chặn nhìn, không phải ô Chui `V` hay mép mái `^` (D26 ý 4, D27). */
function isWallTile(st: GameState, x: number, y: number): boolean {
  const lv = getLevel(st.levelId);
  const ch = tileCharAt(lv, st, x, y);
  const def = tileDefAt(lv, st, x, y);
  return def.solid && def.blocksSight && ch !== 'V' && ch !== '^';
}

function describeTiles(st: GameState, tiles: Array<{ x: number; y: number }>): string {
  const lv = getLevel(st.levelId);
  return tiles.map((t) => `(${t.x},${t.y})='${tileCharAt(lv, st, t.x, t.y)}'`).join(' ');
}

/** Ô lỗ rào: lấy từ dữ liệu (T-036b dời vị trí) — mọi ô dành sẵn của cờ `enableMarketFenceHole`. */
function fenceHoleTiles(): Array<{ x: number; y: number }> {
  return FULL_RESERVED_TILES.filter((r) => r.flag === 'enableMarketFenceHole').map((r) => ({ x: r.at.x, y: r.at.y }));
}

/** Đêm 28 (hoặc 29) dựng sẵn như t038: H3 và cảnh riêng đã qua, nhảy vào đêm (21:00). */
function enterNight(s: SimSession, day: 28 | 29): void {
  setPath(s, 'day', day);
  setPath(s, 'h3State.triggered', true);
  setPath(s, 'haiLoPrivate.triggered', true);
  jumpPhase(s, 'night');
  step(s, 1);
}

/* ---------------- Node fs (quét mã nguồn cho #1, #2, #3) ---------------- */

interface DirentLike {
  name: string;
  isDirectory(): boolean;
}
interface FsLike {
  readdirSync(p: string, o: { withFileTypes: true }): DirentLike[];
  readFileSync(p: string, enc: 'utf8'): string;
  existsSync(p: string): boolean;
}

function nodeFs(): FsLike | null {
  const p = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const fs = p?.getBuiltinModule?.('node:fs') as FsLike | undefined;
  return fs && fs.existsSync('src/sim/featureFlags.ts') ? fs : null;
}

/** Mọi file văn bản trong `src/` (đường dẫn dạng `src/...`, dấu `/`). `null` = không đọc được (không có fs / sai thư mục). */
function readSourceTree(): Map<string, string> | null {
  const fs = nodeFs();
  if (!fs) return null;
  const out = new Map<string, string>();
  const walk = (dir: string): void => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = `${dir}/${ent.name}`;
      if (ent.isDirectory()) walk(p);
      else if (/\.(ts|js|mjs|json|html|css)$/.test(ent.name)) out.set(p, fs.readFileSync(p, 'utf8'));
    }
  };
  walk('src');
  return out;
}

/** Thân một phương thức lớp (từ tên tới dòng `  }` đóng ở thụt 2 khoảng). */
function methodBody(src: string, name: string): string {
  const start = src.search(new RegExp(`\\n\\s+(?:private |public )?${name}\\(\\)`));
  if (start < 0) return '';
  const end = src.indexOf('\n  }\n', start);
  return end < 0 ? src.slice(start) : src.slice(start, end);
}

/* ======================================================================== */

export function run(): void {
  const sources = readSourceTree();
  if (!sources) console.log('    [t037] không đọc được src/ bằng node:fs — bỏ qua các ca quét mã nguồn (#1b, #2, #3c)');

  // ============ #1: đúng 2 cờ, mặc định true; không còn cờ điện thoại online ============
  {
    const keys = Object.keys(FEATURE_FLAGS).sort();
    check(
      'T037-1-two-flags-default-true',
      keys.length === 2 &&
        keys[0] === 'enableMarketFenceHole' &&
        keys[1] === 'enableNightPathB' &&
        Object.values(FEATURE_FLAGS).every((v) => v === true) &&
        [...FEATURE_FLAG_KEYS].sort().join() === keys.join(),
      `FEATURE_FLAGS=${JSON.stringify(FEATURE_FLAGS)} FEATURE_FLAG_KEYS=${FEATURE_FLAG_KEYS.join()}`
    );

    if (sources) {
      const needle = ['enable', 'Mobile', 'Online', 'Client'].join('');
      const hits = [...sources].filter(([, text]) => text.includes(needle)).map(([p]) => p);
      check('T037-1-no-mobile-online-flag', hits.length === 0, `còn trong: ${hits.join(', ')}`);
    }

    // Ghi đè lúc tạo ván (dùng cho #5): chỉ đổi đúng cờ được ghi đè; không ghi đè → trạng thái không có trường mới (giữ hash).
    const plain = new SimSession(fullParams('ti_sao', 1));
    const empty = sessionWithFlags('ti_sao', {});
    const off = sessionWithFlags('ti_sao', { enableNightPathB: false });
    const m1 = new SimSession({ ...fullParams('ti_sao', 1), levelId: 'm1', featureFlags: undefined });
    check(
      'T037-1-override-at-new-game',
      !('featureFlagOverrides' in plain.state) &&
        !('featureFlagOverrides' in empty.state) &&
        !('featureFlagOverrides' in m1.state) &&
        isFeatureEnabled(plain.state, 'enableNightPathB', 'story_line') &&
        isFeatureEnabled(plain.state, 'enableMarketFenceHole', 'story_line') &&
        !isFeatureEnabled(off.state, 'enableNightPathB', 'story_line') &&
        isFeatureEnabled(off.state, 'enableMarketFenceHole', 'story_line') &&
        JSON.stringify(off.state.featureFlagOverrides) === '{"enableNightPathB":false}',
      `plain=${JSON.stringify(plain.state.featureFlagOverrides)} off=${JSON.stringify(off.state.featureFlagOverrides)}`
    );
    resetFeatureFlagReads();
  }

  // ============ #3: thiết bị chỉ cảm ứng bị chặn online, không phụ thuộc cờ (D28) ============
  {
    check('T037-3-touch-only-blocked', isTouchOnlyDevice(true, false) === true);
    check('T037-3-touch-laptop-not-blocked', isTouchOnlyDevice(true, true) === false);
    check('T037-3-no-touch-not-blocked', isTouchOnlyDevice(false, true) === false && isTouchOnlyDevice(false, false) === false);
    check(
      'T037-3-queries-and-text',
      DEVICE_MEDIA_QUERIES.primaryCoarse === '(pointer: coarse)' &&
        DEVICE_MEDIA_QUERIES.anyFine === '(any-pointer: fine)' &&
        DEVICE_TEXT.touchOnlyOnlineBlocked === 'Bản điện thoại hiện chỉ chơi đơn.' &&
        detectTouchOnlyDevice() === false, // Node: không có matchMedia → coi là máy có chuột
      JSON.stringify({ DEVICE_MEDIA_QUERIES, DEVICE_TEXT })
    );

    if (sources) {
      const lobby = sources.get('src/scenes/LobbyScene.ts') ?? '';
      const guard = methodBody(lobby, 'blockTouchOnlyOnline');
      const guardedFirst = (name: string): boolean => {
        const body = methodBody(lobby, name);
        const g = body.indexOf('this.blockTouchOnlyOnline()');
        const ps = body.indexOf('ensurePeerSession(');
        return g >= 0 && ps > g;
      };
      check(
        'T037-3-lobby-guards-create-and-join',
        guard.includes('detectTouchOnlyDevice()') &&
          guard.includes('DEVICE_TEXT.touchOnlyOnlineBlocked') &&
          guardedFirst('handleCreateRoom') &&
          guardedFirst('handleJoinRoom') &&
          !/FEATURE_FLAGS|isFeatureEnabled/.test(lobby),
        `guard=${guard.length > 0} create=${guardedFirst('handleCreateRoom')} join=${guardedFirst('handleJoinRoom')} ` +
          `đọc cờ=${/FEATURE_FLAGS|isFeatureEnabled/.test(lobby)}`
      );
    }
  }

  // ============ #2: mỗi cờ có ≥ 1 chỗ đọc trong src/ (chỉ bắt buộc ở T-059) ============
  if (sources) {
    const readers: Record<FeatureFlagKey, string[]> = { enableNightPathB: [], enableMarketFenceHole: [] };
    const hooksWired = new Set<string>();
    const directReads: string[] = [];
    const exempt = (p: string) => p === 'src/sim/featureFlags.ts' || p === 'src/data/schedule.ts' || p.startsWith('src/sim/tests/');
    for (const [p, text] of sources) {
      if (exempt(p)) continue;
      // Đọc thẳng giá trị hằng số (bỏ qua ghi đè của ván) — trái quy ước `sim/featureFlags.ts`. `typeof FEATURE_FLAGS` thì được.
      if (/\bFEATURE_FLAGS\s*(\.|\[)/.test(text)) directReads.push(p);
      const re = /isFeatureEnabled\(\s*[^,()]+,\s*([^,()]+?)\s*,\s*'([a-z_]+)'\s*\)/g;
      for (let m = re.exec(text); m; m = re.exec(text)) {
        const flagArg = m[1].trim();
        const hook = m[2] as FeatureFlagHookId;
        const def = FEATURE_FLAG_HOOKS[hook];
        if (!def) continue;
        hooksWired.add(hook);
        const lit = /^'(\w+)'$/.exec(flagArg);
        const flags = lit ? (def.flags as readonly string[]).filter((f) => f === lit[1]) : def.flags;
        for (const f of flags as readonly FeatureFlagKey[]) readers[f].push(`${p} (${hook})`);
      }
    }
    for (const f of FEATURE_FLAG_KEYS) {
      gated(`T037-2-read-site-${f}`, readers[f].length > 0, `chưa có chỗ gọi isFeatureEnabled(…, ${f}, …) nào trong src/`, false, 'T-042, T-043, T-047');
    }
    gated(
      'T037-2-no-direct-FEATURE_FLAGS-read',
      directReads.length === 0,
      `đọc thẳng FEATURE_FLAGS (ghi đè của ván không có tác dụng) ở: ${directReads.join(', ')}`,
      false,
      'đổi sang isFeatureEnabled'
    );
    const hookLine = (Object.keys(FEATURE_FLAG_HOOKS) as FeatureFlagHookId[])
      .filter((h) => FEATURE_FLAG_HOOKS[h].required)
      .map((h) => `${h} (${hookOwner(h)}): ${hooksWired.has(h) ? 'đã nối' : 'chưa nối'}`)
      .join(' · ');
    console.log(`    [t037] #2 móc bắt buộc: ${hookLine}`);
  }

  // ============ #5 (phần nhanh): mỗi cờ tắt → đúng hành vi "khi tắt" ở bảng §1.3 ============
  // --- enableNightPathB = false ---
  {
    // (a) Đêm 28: Út trong buồng nữ, cạnh cửa sắt (9,24), quay mặt vào cửa, giữ E → không có hành động Mở khóa.
    resetFeatureFlagReads();
    const s = sessionWithFlags('ut_ren', { enableNightPathB: false });
    enterNight(s, 28);
    teleport(s, 'ut_ren', NU_DOOR_INSIDE.x, NU_DOOR_INSIDE.y);
    step(s, 1);
    const lv = getLevel('full');
    const doorLocked = tileCharAt(lv, s.state, NU_DOOR.x, NU_DOOR.y) === 'i';
    setHeld(s, { moveY: -1 });
    step(s, 1);
    setHeld(s, { interact: true });
    let unlockSeen = false;
    for (let i = 0; i < 30; i++) {
      step(s, 1);
      if (s.state.actors.ut_ren.busyActionId === 'unlock') unlockSeen = true;
    }
    setHeld(s, {});
    step(s, 1);
    const progress = s.state.puzzleProgressMs[`unlock_${NU_DOOR.x}_${NU_DOOR.y}`] ?? 0;
    gated(
      'T037-5-pathB-off-no-night-unlock',
      doorLocked && s.state.phase === 'night' && !unlockSeen && progress === 0,
      `phase=${s.state.phase} cửa='${tileCharAt(lv, s.state, NU_DOOR.x, NU_DOOR.y)}' (trước đó ${doorLocked ? 'khóa' : 'KHÔNG khóa'}) ` +
        `Mở khóa=${unlockSeen} tiến độ=${progress} ms`,
      wasFeatureFlagRead('enableNightPathB', 'night_unlock'),
      hookOwner('night_unlock')
    );

    // (b) Mép mái (16..18,21) là tường: đầu ván (ban ngày 27), đêm 28, đầu đêm 30; Út giữ E ở hành lang dưới mép mái không leo được.
    const day27Walls = (() => {
      const d = sessionWithFlags('ut_ren', { enableNightPathB: false });
      return ROOF_EDGE_TILES.every((t) => isWallTile(d.state, t.x, t.y)) ? '' : `ngày 27: ${describeTiles(d.state, ROOF_EDGE_TILES)}`;
    })();
    const night28Walls = ROOF_EDGE_TILES.every((t) => isWallTile(s.state, t.x, t.y)) ? '' : `đêm 28: ${describeTiles(s.state, ROOF_EDGE_TILES)}`;
    teleport(s, 'ut_ren', ROOF_CLIMB_FROM.x, ROOF_CLIMB_FROM.y);
    step(s, 1);
    setHeld(s, { moveY: -1 });
    step(s, 1);
    setHeld(s, { interact: true });
    let climbed = false;
    for (let i = 0; i < 40; i++) {
      step(s, 1);
      const t = pxToTile(s.state.actors.ut_ren.x, s.state.actors.ut_ren.y);
      if (t.y <= 20 && t.x >= 16 && t.x <= 18) climbed = true;
    }
    setHeld(s, {});
    step(s, 1);
    const n30 = sessionWithFlags('ut_ren', { enableNightPathB: false });
    jumpPhase(n30, 'night30');
    step(n30, 1);
    const night30Walls =
      n30.state.phase === 'night30' && ROOF_EDGE_TILES.every((t) => isWallTile(n30.state, t.x, t.y))
        ? ''
        : `đêm 30 (${n30.state.phase}): ${describeTiles(n30.state, ROOF_EDGE_TILES)}`;
    gated(
      'T037-5-pathB-off-roof-edge-is-wall',
      !day27Walls && !night28Walls && !night30Walls && !climbed,
      [day27Walls, night28Walls, night30Walls, climbed ? 'Út leo được sang mái thấp' : ''].filter(Boolean).join(' | '),
      wasFeatureFlagRead('enableNightPathB', 'reserved_tiles'),
      hookOwner('reserved_tiles')
    );
  }
  {
    // (c) Đối chất ngày 29 đóng lúc 21:00. Đối chứng dương: cùng điều kiện nhánh A, lúc 19:30 thì mở được.
    resetFeatureFlagReads();
    const prep = (s: SimSession) => {
      setPath(s, 'day', 29);
      setPath(s, 'flags.bep_khai', true);
      setPath(s, 'actors.hai_lo.ganBo', 70);
      setPath(s, 'h3State.triggered', true);
      setPath(s, 'haiLoPrivate.triggered', true);
    };
    const ev = sessionWithFlags('ti_sao', { enableNightPathB: false });
    prep(ev);
    setClock(ev, 19, 30);
    step(ev, 2);
    sendPlayerCommand(ev, { type: 'confront_start', playerId: LOCAL_PLAYER });
    step(ev, 2);
    const ni = sessionWithFlags('ti_sao', { enableNightPathB: false });
    prep(ni);
    jumpPhase(ni, 'night');
    step(ni, 2);
    const nightPhase = ni.state.phase;
    sendPlayerCommand(ni, { type: 'confront_start', playerId: LOCAL_PLAYER });
    step(ni, 2);
    const wired = wasFeatureFlagRead('enableNightPathB', 'confront_close');
    gated(
      'T037-5-pathB-confront-setup-1930-opens',
      ev.state.phase === 'evening' && ev.state.confrontation.triggered,
      `19:30 phase=${ev.state.phase} confrontation=${JSON.stringify(ev.state.confrontation)} (đổi điều kiện nhánh A? sửa tiền điều kiện ca này)`,
      wired,
      hookOwner('confront_close')
    );
    gated(
      'T037-5-pathB-off-confront-closed-after-2100',
      nightPhase === 'night' && ni.state.clockMinutes >= 21 * 60 && !ni.state.confrontation.triggered,
      `phase=${nightPhase} clock=${ni.state.clockMinutes.toFixed(1)} confrontation=${JSON.stringify(ni.state.confrontation)}`,
      wired,
      hookOwner('confront_close')
    );
  }

  // --- enableMarketFenceHole = false ---
  {
    // (d) Ô lỗ rào là tường cả ván: đầu ván (ngày 27) và đầu đêm 30.
    resetFeatureFlagReads();
    const tiles = fenceHoleTiles();
    const d27 = sessionWithFlags('ti_sao', { enableMarketFenceHole: false });
    const atStart = tiles.every((t) => isWallTile(d27.state, t.x, t.y));
    const n30 = sessionWithFlags('ti_sao', { enableMarketFenceHole: false });
    jumpPhase(n30, 'night30');
    step(n30, 1);
    const atNight30 = n30.state.phase === 'night30' && tiles.every((t) => isWallTile(n30.state, t.x, t.y));
    gated(
      'T037-5-fence-off-hole-is-wall',
      tiles.length > 0 && atStart && atNight30,
      tiles.length === 0
        ? 'không thấy ô nào của enableMarketFenceHole trong FULL_RESERVED_TILES'
        : `ngày 27: ${describeTiles(d27.state, tiles)} · đêm 30 (${n30.state.phase}): ${describeTiles(n30.state, tiles)}`,
      wasFeatureFlagRead('enableMarketFenceHole', 'reserved_tiles'),
      hookOwner('reserved_tiles')
    );
  }
  resetFeatureFlagReads();
}

/**
 * T-037 #5 (phần dài, ≈ 15 s mỗi cờ): đặt từng cờ `false` bằng ghi đè lúc tạo ván, chạy YÊN trọn ván `full` seed 1 tới kết thúc.
 * Bắt buộc: không ném lỗi, hết ván, kết thúc hợp lệ, ghi đè còn nguyên. Hành vi "khi tắt" quan sát thụ động mỗi lần đổi giai đoạn
 * (mép mái / lỗ rào là tường) theo luật `gated` như phần nhanh. Không thêm replay vàng nào với cờ tắt.
 */
export function runLong(): void {
  const MAX_TICKS = 80_000;
  for (const flag of FEATURE_FLAG_KEYS) {
    resetFeatureFlagReads();
    const s = sessionWithFlags('ti_sao', { [flag]: false }, 1);
    const watch = flag === 'enableNightPathB' ? ROOF_EDGE_TILES : fenceHoleTiles();
    const badAt: string[] = [];
    let error = '';
    let prevKey = '';
    try {
      while (s.state.tick < MAX_TICKS && !s.state.night30Finished) {
        s.stepOnce();
        const key = `${s.state.day}/${s.state.phase}`;
        if (key !== prevKey) {
          prevKey = key;
          if (!watch.every((t) => isWallTile(s.state, t.x, t.y)) && badAt.length < 5) badAt.push(`${key}: ${describeTiles(s.state, watch)}`);
        }
      }
    } catch (err) {
      error = String(err);
    }
    check(
      `T037-5-long-${flag}-off-full-run-ends`,
      !error && s.state.night30Finished && VALID_ENDINGS.includes(s.state.endingId) && s.state.featureFlagOverrides?.[flag] === false,
      `lỗi=${error || 'không'} hết ván=${s.state.night30Finished} kết thúc=${s.state.endingId} tick=${s.state.tick} ` +
        `ghi đè=${JSON.stringify(s.state.featureFlagOverrides)}`
    );
    gated(
      `T037-5-long-${flag}-off-tiles-wall-every-phase`,
      watch.length > 0 && badAt.length === 0,
      watch.length === 0 ? 'không có ô nào để quan sát' : badAt.join(' | '),
      wasFeatureFlagRead(flag, 'reserved_tiles'),
      hookOwner('reserved_tiles')
    );
    console.log(`    [t037 dài] ${flag}=false: ${s.state.night30Finished ? `hết ván ${s.state.endingId}` : 'CHƯA HẾT VÁN'} sau ${s.state.tick} tick`);
  }
  resetFeatureFlagReads();
}
