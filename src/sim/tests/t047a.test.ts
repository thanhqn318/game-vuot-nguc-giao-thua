import { CHARACTERS, CLIMB_RULES } from '../../data/characters';
import { FULL_NIGHT_PATH_B, FULL_RESERVED_TILES } from '../../data/levelsFull';
import { DAY_SCHEDULE } from '../../data/schedule';
import { NIGHT_PATH_B_LINES } from '../../data/storyFull';
import { SUSPICION } from '../../data/suspicion';
import { inspectSaveSlot, writeSaveSlot } from '../../systems/storage';
import { TICK_MS } from '../engine';
import { applyReservedTiles } from '../full/reservedTiles';
import { getInteractPrompt } from '../interact';
import { getLevel, pxToTile, tileCenterPx, tileCharAt, tileDefAt, TilePoint } from '../level';
import { SimSession } from '../session';
import { createInitialState, fullParams, LOCAL_PLAYER, NewGameParams, soloParams, stateHash } from '../state';
import { sendPlayerCommand, setHeld, switchTo, walkTo } from '../tools/scenario';
import { ActorId, EnemyState, FeatureFlagKey, GameState } from '../types';
import { check, jumpPhase, setClock, setPath, step, teleport } from './harness';

/**
 * T-047a — ô `^` (mép mái có chỗ bám), hành động Leo của Út, hàm dựng ô dành sẵn (spec M2 D26 ý 4, tiêu chí #20).
 *
 * Tiền điều kiện (chỗ đứng, giờ, vị trí lính) dựng bằng `debug`; mọi hành vi được kiểm chạy qua lệnh người chơi
 * (`setHeld`, `sendPlayerCommand`, `walkTo` — đều qua `validateGuestCommand`) + bước mô phỏng.
 * #20d (đêm 30 tự đặt ô) là của T-047b; #20f (4 replay M1 giữ hash) nằm ở phần `replays` của `npm test`.
 */
export const title = 'T-047a ô ^, hành động Leo, ô dành sẵn';

const CLIMB_TICKS = CLIMB_RULES.durationMs / TICK_MS;
const CLIMB_TILES = FULL_NIGHT_PATH_B.climbTiles;
const HOLE = FULL_RESERVED_TILES.find((r) => r.id === 'lo_rao_cho')!.at;

/* ---------------- helper ---------------- */

function newFull(actor: ActorId = 'ut_ren', seed = 4701, extra: Partial<NewGameParams> = {}): SimSession {
  return new SimSession({ ...fullParams(actor, seed), ...extra });
}

/** Sân thử yên tĩnh: giờ lao động sáng 27, không lính. */
function quietDay(actor: ActorId = 'ut_ren', extra: Partial<NewGameParams> = {}): SimSession {
  const s = newFull(actor, 4701, extra);
  setClock(s, 7, 0);
  setPath(s, 'enemies', []);
  step(s, 1);
  return s;
}

/** Đêm 28, giây 13: giữa hai lượt rọi đèn, chỉ còn gác hành lang `g_k1_hl` đứng ở `at` (px tâm ô), nhìn về `angleDeg`. */
function nightWithGuard(at: TilePoint, angleDeg: number): SimSession {
  const s = newFull('ut_ren');
  setPath(s, 'day', 28);
  setPath(s, 'h3State.triggered', true);
  setPath(s, 'haiLoPrivate.triggered', true);
  jumpPhase(s, 'night');
  step(s, 1);
  const g = JSON.parse(JSON.stringify(s.state.enemies.find((e) => e.uid === 'g_k1_hl'))) as EnemyState;
  const p = tileCenterPx(at);
  setPath(s, 'enemies', [
    { ...g, x: p.x, y: p.y, postOrigin: p, guardPoint: p, angleDeg, savedAngleDeg: angleDeg, postAngles: [angleDeg], postTurnTimerMs: 0 },
  ]);
  setPath(s, 'phaseElapsedMs', 13_000);
  return s;
}

const guard = (s: SimSession): EnemyState => s.state.enemies.find((e) => e.uid === 'g_k1_hl')!;
const at = (s: SimSession, id: ActorId): { x: number; y: number; tile: TilePoint } => {
  const a = s.state.actors[id];
  return { x: a.x, y: a.y, tile: pxToTile(a.x, a.y) };
};
const isAt = (s: SimSession, id: ActorId, p: TilePoint): boolean => {
  const c = tileCenterPx(p);
  const a = s.state.actors[id];
  return a.x === c.x && a.y === c.y;
};
const show = (s: SimSession, id: ActorId): string => {
  const a = s.state.actors[id];
  return `${id}=(${a.x.toFixed(1)},${a.y.toFixed(1)}) ${a.dir} bận=${a.busyActionId ?? '-'} ${a.busyProgressMs}ms bóng="${a.bubble?.text ?? ''}"`;
};

/** Đứng ở ô `from`, bấm hướng `dir` một nhịp để quay mặt, rồi nhả. */
function faceFrom(s: SimSession, id: ActorId, from: TilePoint, dir: 'up' | 'down'): void {
  teleport(s, id, from.x, from.y);
  step(s, 1);
  setHeld(s, { moveY: dir === 'up' ? -1 : 1 });
  step(s, 1);
  setHeld(s, {});
  step(s, 1);
}

function holdE(s: SimSession, ticks: number): void {
  setHeld(s, { interact: true });
  step(s, ticks);
}

function release(s: SimSession): void {
  setHeld(s, {});
  step(s, 1);
}

function charAt(st: GameState, p: TilePoint): string {
  return tileCharAt(getLevel(st.levelId), st, p.x, p.y);
}
const roofChars = (st: GameState): string => CLIMB_TILES.map((t) => charAt(st, t)).join('');

function withLocalStorage(fn: () => void): void {
  const store = new Map<string, string>();
  const g = globalThis as unknown as { localStorage?: Storage };
  const prev = g.localStorage;
  g.localStorage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    key(i: number) { return [...store.keys()][i] ?? null; },
    getItem(k: string) { return store.get(k) ?? null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) { store.set(k, v); },
  };
  try {
    fn();
  } finally {
    g.localStorage = prev;
  }
}

/** Lưu qua bộ lưu thật rồi mở lại như WorldScene. */
function saveAndLoad(s: SimSession): SimSession | null {
  if (!writeSaveSlot(1, s.state).ok) return null;
  const slot = inspectSaveSlot(1);
  return slot.status === 'ok' ? new SimSession(s.params, slot.record.payload) : null;
}

/* ---------------- ca kiểm ---------------- */

export function run(): void {
  climbBothWays();
  othersAndGuardsSeeAWall();
  interruptions();
  blockedLanding();
  detection();
  followerCut();
  reservedTiles();
  savePoints();
  night30AndOnline();
}

function climbBothWays(): void {
  // (a) Hai chiều ở cả ba ô, đúng 1500 ms, vào đúng tâm ô đáp.
  for (let i = 0; i < CLIMB_TILES.length; i++) {
    const corridor = FULL_NIGHT_PATH_B.climbStandCorridor[i];
    const roof = FULL_NIGHT_PATH_B.climbStandRoof[i];
    for (const [from, to, dir] of [
      [corridor, roof, 'up'],
      [roof, corridor, 'down'],
    ] as Array<[TilePoint, TilePoint, 'up' | 'down']>) {
      const s = quietDay();
      faceFrom(s, 'ut_ren', from, dir);
      const before = at(s, 'ut_ren');
      holdE(s, CLIMB_TICKS - 1);
      const early = at(s, 'ut_ren');
      const busy = s.state.actors.ut_ren.busyActionId;
      step(s, 1);
      const landed = isAt(s, 'ut_ren', to);
      // Giữ E tiếp: đang quay lưng lại mép mái và chưa bấm lại → không tự leo về.
      step(s, CLIMB_TICKS + 5);
      check(
        `T047a-20a-climb-${dir}-x${from.x}`,
        busy === 'climb' && early.x === before.x && early.y === before.y && landed && isAt(s, 'ut_ren', to),
        `trước=${JSON.stringify(before)} tick ${CLIMB_TICKS - 1}=${JSON.stringify(early)} bận=${busy} cuối ${show(s, 'ut_ren')}`
      );
    }
  }

  // (a) Trọn đường bằng phím: hành lang → leo → cửa sổ buồng nam → về hành lang.
  {
    const s = quietDay();
    teleport(s, 'ut_ren', 10, 22);
    step(s, 1);
    const go = walkTo(s, 'ut_ren', { x: 17, y: 22 });
    const climb = (dir: 'up' | 'down'): void => {
      setHeld(s, { moveY: dir === 'up' ? -1 : 1 });
      step(s, 2);
      holdE(s, CLIMB_TICKS);
      release(s);
    };
    climb('up');
    const onRoof = at(s, 'ut_ren').tile;
    const toWindow = walkTo(s, 'ut_ren', FULL_NIGHT_PATH_B.handoffStand);
    const back = walkTo(s, 'ut_ren', { x: 16, y: 20 });
    climb('down');
    const end = at(s, 'ut_ren').tile;
    check(
      'T047a-20a-round-trip-by-keys',
      go.ok && onRoof.x === 17 && onRoof.y === 20 && toWindow.ok && back.ok && end.x === 16 && end.y === 22,
      `đi=${go.ok} mái=${JSON.stringify(onRoof)} cửa sổ=${toWindow.ok} về=${back.ok} cuối=${JSON.stringify(end)}`
    );
  }

  // Quay lưng, đứng xa hơn tầm với, hoặc quay vào tường thường: E không leo, không có gợi ý.
  {
    const s = quietDay();
    faceFrom(s, 'ut_ren', { x: 17, y: 22 }, 'down');
    const promptAway = getInteractPrompt(s.state, s.state.actors.ut_ren);
    holdE(s, 5);
    const away = s.state.actors.ut_ren.busyActionId;
    release(s);
    faceFrom(s, 'ut_ren', { x: 17, y: 22 }, 'up');
    const promptFacing = getInteractPrompt(s.state, s.state.actors.ut_ren);
    faceFrom(s, 'ut_ren', { x: 15, y: 22 }, 'up');
    holdE(s, 5);
    const plainWall = s.state.actors.ut_ren.busyActionId;
    check(
      'T047a-20-needs-facing',
      away === null && plainWall === null && promptAway === null && promptFacing?.label === CLIMB_RULES.promptLabel,
      `quay lưng=${away} tường thường=${plainWall} gợi ý=${promptAway?.label}/${promptFacing?.label}`
    );
  }
}

function othersAndGuardsSeeAWall(): void {
  // (b) Ba người kia, cả hai phía: đi không qua, bấm E chỉ có bong bóng.
  for (const id of ['ti_sao', 'hai_lo', 'thay_khai'] as ActorId[]) {
    for (const [from, dir] of [
      [{ x: 18, y: 22 }, 'up'],
      [{ x: 18, y: 20 }, 'down'],
    ] as Array<[TilePoint, 'up' | 'down']>) {
      const s = quietDay(id);
      teleport(s, id, from.x, from.y);
      step(s, 1);
      setHeld(s, { moveY: dir === 'up' ? -1 : 1 });
      step(s, 40);
      setHeld(s, {});
      step(s, 1);
      const pushed = at(s, id);
      const prompt = getInteractPrompt(s.state, s.state.actors[id]);
      holdE(s, 1);
      const bubble = s.state.actors[id].bubble?.text;
      step(s, CLIMB_TICKS + 5);
      const after = at(s, id);
      check(
        `T047a-20b-${id}-${dir}-is-wall`,
        pushed.tile.y === from.y &&
          bubble === NIGHT_PATH_B_LINES.climbOnlyUt &&
          prompt === null &&
          s.state.actors[id].busyActionId === null &&
          after.x === pushed.x &&
          after.y === pushed.y,
        `đẩy=${JSON.stringify(pushed)} bóng="${bubble}" gợi ý=${prompt?.label} cuối ${show(s, id)}`
      );
    }
  }

  // Lính đi xem một điểm bên kia mép mái không qua được; `^` chặn nhìn và tính là một bức tường đá.
  {
    const s = nightWithGuard({ x: 17, y: 22 }, 270);
    teleport(s, 'ut_ren', 9, 28);
    const goal = tileCenterPx({ x: 17, y: 19 });
    setPath(s, 'enemies.0.alertState', 'investigate');
    setPath(s, 'enemies.0.investigateReason', 'noise_n2');
    setPath(s, 'enemies.0.investigateTarget', goal);
    let minY = Infinity;
    for (let i = 0; i < 60; i++) {
      step(s, 1);
      minY = Math.min(minY, guard(s).y);
    }
    const def = tileDefAt(getLevel('full'), s.state, 17, 21);
    check(
      'T047a-20b-guard-is-blocked',
      charAt(s.state, { x: 17, y: 21 }) === '^' && pxToTile(0, minY).y === 22 && minY < tileCenterPx({ x: 17, y: 22 }).y && def.blocksSight && def.sound === 'stone',
      `y nhỏ nhất=${minY.toFixed(1)} trạng thái=${guard(s).alertState}`
    );
  }
}

function interruptions(): void {
  // (c) Thả ở 1000 ms: đứng nguyên chỗ cũ, tiến độ 0, lần sau phải đủ 1500 ms (không cộng dồn).
  {
    const s = quietDay();
    faceFrom(s, 'ut_ren', { x: 18, y: 22 }, 'up');
    const before = at(s, 'ut_ren');
    holdE(s, 1000 / TICK_MS);
    const mid = s.state.actors.ut_ren.busyProgressMs;
    release(s);
    const a = s.state.actors.ut_ren;
    const cancelled = a.busyActionId === null && a.busyProgressMs === 0 && a.busyMeta === null && a.x === before.x && a.y === before.y;
    const trailCut = a.trail.some((t) => t.cut);
    holdE(s, CLIMB_TICKS - 1);
    const notYet = at(s, 'ut_ren').y === before.y;
    step(s, 1);
    check(
      'T047a-20c-release-cancels-no-carry-over',
      mid === 1000 && cancelled && !trailCut && notYet && isAt(s, 'ut_ren', { x: 18, y: 20 }),
      `giữa chừng=${mid} hủy=${cancelled} vệt cut=${trailCut} chưa tới=${notYet} cuối ${show(s, 'ut_ren')}`
    );
  }

  // Đổi sang nhân vật khác giữa lúc leo = thả: Út đứng nguyên chỗ, không treo trạng thái bận.
  {
    const s = quietDay();
    faceFrom(s, 'ut_ren', { x: 17, y: 22 }, 'up');
    const before = at(s, 'ut_ren');
    holdE(s, 20);
    const switched = switchTo(s, 'ti_sao');
    const busyAfter = s.state.actors.ut_ren.busyActionId;
    step(s, CLIMB_TICKS);
    const a = at(s, 'ut_ren');
    check(
      'T047a-20c-switch-actor-cancels',
      switched && busyAfter === null && a.x === before.x && a.y === before.y,
      `đổi=${switched} bận=${busyAfter} ${show(s, 'ut_ren')}`
    );
  }

  // Kẻng 17:00 giữa lúc leo đưa Út ra sân điểm danh: việc leo bị hủy, không nhảy ngược lên mái.
  {
    const s = newFull('ut_ren');
    setClock(s, 16, 59);
    setPath(s, 'enemies', []);
    step(s, 1);
    faceFrom(s, 'ut_ren', { x: 17, y: 22 }, 'up');
    const work = DAY_SCHEDULE.find((p) => p.id === 'work_afternoon')!;
    setPath(s, 'phaseElapsedMs', work.durationRealSec * 1000 - 10 * TICK_MS);
    holdE(s, 5);
    const climbing = s.state.actors.ut_ren.busyActionId === 'climb' && s.state.phase === 'work_afternoon';
    for (let i = 0; i < 20 && s.state.phase === 'work_afternoon'; i++) step(s, 1);
    step(s, 1);
    const cancelledAtOnce = s.state.actors.ut_ren.busyActionId === null;
    step(s, CLIMB_TICKS);
    const spawn = getLevel('full').actorSpawns.ut_ren;
    check(
      'T047a-20c-rollcall-teleport-cancels',
      climbing && cancelledAtOnce && s.state.phase === 'rollcall_afternoon' && isAt(s, 'ut_ren', spawn),
      `đang leo=${climbing} hủy ngay=${cancelledAtOnce} pha=${s.state.phase} ${show(s, 'ut_ren')} (chỗ điểm danh ${JSON.stringify(spawn)})`
    );
  }
}

function blockedLanding(): void {
  // Ô đáp có người từ đầu → không có hành động, không có gợi ý.
  {
    const s = quietDay();
    teleport(s, 'ti_sao', 17, 20);
    faceFrom(s, 'ut_ren', { x: 17, y: 22 }, 'up');
    const prompt = getInteractPrompt(s.state, s.state.actors.ut_ren);
    holdE(s, 1);
    const busy = s.state.actors.ut_ren.busyActionId;
    const bubble = s.state.actors.ut_ren.bubble?.text;
    step(s, CLIMB_TICKS + 5);
    const stayed = at(s, 'ut_ren').tile.y === 22;
    // Ô bên cạnh trống thì vẫn leo được.
    release(s);
    faceFrom(s, 'ut_ren', { x: 18, y: 22 }, 'up');
    holdE(s, CLIMB_TICKS);
    check(
      'T047a-20-occupied-landing-no-action',
      busy === null && prompt === null && bubble === CLIMB_RULES.blockedBubble && stayed && isAt(s, 'ut_ren', { x: 18, y: 20 }),
      `bận=${busy} gợi ý=${prompt?.label} bóng="${bubble}" ở lại=${stayed} ô bên ${show(s, 'ut_ren')}`
    );
  }
  // Có người bước vào ô đáp giữa lúc leo → tới nơi thì dừng, về trạng thái đứng ở chỗ cũ.
  {
    const s = quietDay();
    faceFrom(s, 'ut_ren', { x: 17, y: 22 }, 'up');
    const before = at(s, 'ut_ren');
    holdE(s, 15);
    teleport(s, 'hai_lo', 17, 20);
    step(s, CLIMB_TICKS);
    const a = at(s, 'ut_ren');
    check(
      'T047a-20-landing-taken-midway',
      a.x === before.x && a.y === before.y && s.state.actors.ut_ren.busyActionId === null && !s.state.actors.ut_ren.trail.some((t) => t.cut),
      show(s, 'ut_ren')
    );
  }
  // Lính đứng ở ô đáp phía hành lang cũng là có người.
  {
    const s = nightWithGuard({ x: 17, y: 22 }, 0);
    faceFrom(s, 'ut_ren', { x: 17, y: 20 }, 'down');
    holdE(s, CLIMB_TICKS + 5);
    check('T047a-20-guard-on-landing', at(s, 'ut_ren').tile.y === 20 && guard(s).x === tileCenterPx({ x: 17, y: 22 }).x, show(s, 'ut_ren'));
  }
}

function detection(): void {
  // Đang leo ở hành lang ban đêm vẫn bị lính thấy: +40 nơi cấm, không +30 (Leo không là việc cấm); hủy leo, 3 s sau về buồng nữ.
  {
    const s = nightWithGuard({ x: 15, y: 22 }, 180); // quay lưng lúc Út vào chỗ
    faceFrom(s, 'ut_ren', { x: 17, y: 22 }, 'up');
    const before = at(s, 'ut_ren');
    const sus0 = s.state.actors.ut_ren.suspicion;
    holdE(s, 4);
    const climbing = s.state.actors.ut_ren.busyActionId === 'climb' && s.state.actors.ut_ren.escort === null;
    setPath(s, 'enemies.0.alertState', 'idle');
    setPath(s, 'enemies.0.angleDeg', 0); // quay lại nhìn dọc hành lang
    let seenTick = 0;
    for (let i = 1; i <= CLIMB_TICKS - 5 && !seenTick; i++) {
      step(s, 1);
      if (s.state.actors.ut_ren.escort) seenTick = i;
    }
    const a = s.state.actors.ut_ren;
    const caught = a.busyActionId === null && a.x === before.x && a.y === before.y && a.suspicion - sus0 === SUSPICION.seenForbidden;
    step(s, SUSPICION.escortMs / TICK_MS + 1);
    const zone = getLevel('full').zones.find((z) => z.id === 'buong_nu')!.rect;
    const t = at(s, 'ut_ren').tile;
    const home = t.x >= zone.x && t.x < zone.x + zone.w && t.y >= zone.y && t.y < zone.y + zone.h;
    check(
      'T047a-20-seen-while-climbing',
      climbing && seenTick > 0 && caught && home,
      `đang leo=${climbing} bị thấy sau ${seenTick} tick, Nghi ngờ ${sus0}→${a.suspicion}, về buồng=${home} ${show(s, 'ut_ren')}`
    );
  }
  // Đối chứng: đã sang mái thì mép mái che, gác ở hành lang không thấy.
  {
    const s = nightWithGuard({ x: 17, y: 23 }, 270);
    teleport(s, 'ut_ren', 17, 20);
    step(s, 40);
    check('T047a-20-roof-hidden-from-corridor', s.state.actors.ut_ren.escort === null && s.state.actors.ut_ren.suspicion === 0, show(s, 'ut_ren'));
  }
  // N1: gác quay lưng trong 2 ô nghe tiếng leo và quay lại; Út đứng yên thì không. Rón rén tới rồi mới leo vẫn là N1.
  {
    const heard = (climb: boolean): { turned: boolean; noise: number } => {
      const s = nightWithGuard({ x: 15, y: 22 }, 180);
      teleport(s, 'ut_ren', 17, 22);
      step(s, 1);
      setHeld(s, { moveY: -1, sneak: true });
      step(s, 1);
      setHeld(s, { sneak: true, interact: climb });
      let turned = guard(s).alertState === 'pause';
      let noise = 0;
      for (let i = 0; i < 6; i++) {
        step(s, 1);
        noise = Math.max(noise, s.state.actors.ut_ren.noiseLevel);
        turned ||= guard(s).alertState === 'pause' && Math.abs(guard(s).angleDeg) < 30;
      }
      return { turned, noise };
    };
    const on = heard(true);
    const off = heard(false);
    check('T047a-20-noise-n1', on.turned && on.noise === 1 && !off.turned && off.noise === 0, `leo=${JSON.stringify(on)} đứng yên=${JSON.stringify(off)}`);
  }
}

function followerCut(): void {
  const prep = (): SimSession => {
    const s = quietDay();
    teleport(s, 'ut_ren', 14, 22);
    teleport(s, 'ti_sao', 13, 22);
    step(s, 1);
    sendPlayerCommand(s, { type: 'ai_order', playerId: LOCAL_PLAYER });
    step(s, 1);
    walkTo(s, 'ut_ren', { x: 17, y: 22 });
    setHeld(s, { moveY: -1 });
    step(s, 1);
    return s;
  };
  // Người theo coi mép mái là chỗ đứt vệt: dừng ở hành lang, về Chờ.
  {
    const s = prep();
    const following = s.state.actors.ti_sao.aiMode === 'follow';
    holdE(s, CLIMB_TICKS);
    release(s);
    const landed = at(s, 'ut_ren').tile.y === 20;
    walkTo(s, 'ut_ren', { x: 16, y: 16 });
    step(s, 40);
    const ti = s.state.actors.ti_sao;
    const cut = s.state.actors.ut_ren.trail.filter((t) => t.cut);
    const stand = tileCenterPx({ x: 17, y: 22 });
    check(
      'T047a-20-follower-cut',
      following && landed && ti.aiMode === 'wait' && at(s, 'ti_sao').tile.y === 22 && Math.hypot(ti.x - stand.x, ti.y - stand.y) <= 16 && cut.length === 1,
      `đang theo=${following} Út lên=${landed} Tí ${ti.aiMode} ${show(s, 'ti_sao')} điểm cut=${JSON.stringify(cut)}`
    );
  }
  // Leo hụt không để lại chỗ đứt vệt: Tí vẫn theo Út đi tiếp trong hành lang.
  {
    const s = prep();
    holdE(s, 20);
    release(s);
    walkTo(s, 'ut_ren', { x: 8, y: 22 });
    step(s, 20);
    const d = Math.hypot(s.state.actors.ti_sao.x - s.state.actors.ut_ren.x, s.state.actors.ti_sao.y - s.state.actors.ut_ren.y);
    check('T047a-20-cancelled-climb-keeps-follower', s.state.actors.ti_sao.aiMode === 'follow' && d <= 40, `Tí ${s.state.actors.ti_sao.aiMode} cách ${d.toFixed(1)} px`);
  }
}

function reservedTiles(): void {
  // (h) Gọi hàm trên `tileOverrides` rỗng.
  const place = (moment: 'day' | 'night30', off?: FeatureFlagKey): string => {
    const st = createInitialState({ ...fullParams('ut_ren', 1), featureFlags: off ? { [off]: false } : undefined });
    st.tileOverrides = {};
    applyReservedTiles(st, moment);
    applyReservedTiles(st, moment); // gọi lại không đổi gì
    return JSON.stringify(Object.entries(st.tileOverrides).sort());
  };
  const roof = CLIMB_TILES.map((t) => [`${t.x},${t.y}`, '^']);
  const hole = [`${HOLE.x},${HOLE.y}`, 'V'];
  const want = (rows: string[][]): string => JSON.stringify([...rows].sort());
  check('T047a-20h-night30-both', place('night30') === want([...roof, hole]), place('night30'));
  check('T047a-20h-day-roof-only', place('day') === want(roof), place('day'));
  check('T047a-20h-pathB-off-only-hole', place('night30', 'enableNightPathB') === want([hole]), place('night30', 'enableNightPathB'));
  check('T047a-20h-fence-off-only-roof', place('night30', 'enableMarketFenceHole') === want(roof), place('night30', 'enableMarketFenceHole'));

  // (e) Cờ tắt: tường thường — Út giữ E không có gì xảy ra, người khác cũng không thấy bong bóng.
  {
    const s = quietDay('ut_ren', { featureFlags: { enableNightPathB: false } });
    faceFrom(s, 'ut_ren', { x: 17, y: 22 }, 'up');
    holdE(s, CLIMB_TICKS + 5);
    const ut = at(s, 'ut_ren').tile;
    const busy = s.state.actors.ut_ren.busyActionId;
    release(s);
    switchTo(s, 'ti_sao');
    faceFrom(s, 'ti_sao', { x: 18, y: 22 }, 'up');
    holdE(s, 2);
    check(
      'T047a-20e-flag-off-plain-wall',
      roofChars(s.state) === '###' && ut.y === 22 && busy === null && s.state.actors.ti_sao.bubble === null,
      `ô="${roofChars(s.state)}" Út ${JSON.stringify(ut)} ${show(s, 'ti_sao')}`
    );
  }

  // M1 không có ô dành sẵn.
  check('T047a-20f-m1-untouched', Object.keys(createInitialState(soloParams('ut_ren', 1, 'm1')).tileOverrides).length === 0);
}

function savePoints(): void {
  // (g) Đi qua mọi giai đoạn ngày 27–29 bằng nút Đợi; ở đầu mỗi giai đoạn: lưu → tải → còn `^`, lỗ rào là tường, Út leo được.
  withLocalStorage(() => {
    const s = newFull('ut_ren');
    setPath(s, 'h1State.triggered', true);
    setPath(s, 'h3State.triggered', true);
    setPath(s, 'haiLoPrivate.triggered', true);
    step(s, 1);
    const good = (st: GameState): boolean => roofChars(st) === '^^^' && charAt(st, HOLE) === '#';
    const visited: string[] = [];
    const bad: string[] = [];
    let prev = '';
    for (let i = 0; i < 400 && s.state.phase !== 'day30_montage'; i++) {
      const key = `${s.state.day}/${s.state.phase}`;
      if (key !== prev) {
        prev = key;
        visited.push(key);
        // Đủ người trong buồng thì ban đêm mới bấm Đợi được.
        if (s.state.phase === 'evening') teleport(s, 'ut_ren', FULL_NIGHT_PATH_B.bedStart.x, FULL_NIGHT_PATH_B.bedStart.y);
        const loaded = saveAndLoad(s);
        if (!loaded || !good(s.state) || !good(loaded.state)) {
          bad.push(`${key}: đang chạy "${roofChars(s.state)}", tải lại "${loaded ? roofChars(loaded.state) : 'không tải được'}"`);
        } else {
          setPath(loaded, 'enemies', []);
          faceFrom(loaded, 'ut_ren', { x: 17, y: 22 }, 'up');
          holdE(loaded, CLIMB_TICKS);
          if (!isAt(loaded, 'ut_ren', { x: 17, y: 20 })) bad.push(`${key}: tải lại không leo được, ${show(loaded, 'ut_ren')}`);
        }
      }
      sendPlayerCommand(s, { type: 'skip_phase', playerId: LOCAL_PLAYER });
      step(s, 1);
    }
    const phases = DAY_SCHEDULE.map((p) => p.id as string);
    const expected = [27, 28, 29].flatMap((d) => [...phases, ...(d === 27 ? [] : ['night'])].map((p) => `${d}/${p}`));
    check(
      'T047a-20g-every-save-point-27-29',
      bad.length === 0 && expected.every((k) => visited.includes(k)),
      `lỗi: ${bad.join(' | ') || 'không'}; thiếu giai đoạn: ${expected.filter((k) => !visited.includes(k)).join(', ') || 'không'}`
    );

    // Tải xong là điều khiển được ngay (lệnh đánh số tiếp từ điểm lưu).
    const played = newFull('ut_ren');
    for (let i = 0; i < 30; i++) {
      setHeld(played, { moveX: i % 2 ? 1 : -1 });
      step(played, 1);
    }
    release(played);
    const resumed = saveAndLoad(played);
    const x0 = resumed?.state.actors.ut_ren.x ?? 0;
    if (resumed) {
      setHeld(resumed, { moveX: 1 });
      step(resumed, 5);
    }
    check(
      'T047a-load-accepts-player-commands',
      played.state.players[LOCAL_PLAYER].lastSeq > 20 && resumed !== null && resumed.state.actors.ut_ren.x > x0 + 10,
      `lastSeq=${played.state.players[LOCAL_PLAYER].lastSeq} x ${x0} → ${resumed?.state.actors.ut_ren.x}`
    );

    // Điểm lưu tạo trước T-047a (không có `^`) vẫn có mép mái sau khi tải.
    const old = newFull('ut_ren');
    step(old, 3);
    setPath(old, 'tileOverrides', {});
    step(old, 1);
    const oldLoaded = saveAndLoad(old);
    check('T047a-20g-old-save-gets-tiles', oldLoaded !== null && good(oldLoaded.state), oldLoaded ? roofChars(oldLoaded.state) : 'không tải được');

    // Công tắc khẩn: điểm lưu có `^`, tải lên với cờ tắt → tường.
    const on = newFull('ut_ren');
    step(on, 3);
    setPath(on, 'featureFlagOverrides', { enableNightPathB: false });
    step(on, 1);
    const offLoaded = saveAndLoad(on);
    check('T047a-20g-flag-off-clears-saved-tiles', offLoaded !== null && roofChars(offLoaded.state) === '###', offLoaded ? roofChars(offLoaded.state) : 'không tải được');

    // Đêm 30 (T-047b #20d): tải lại phải giống hệt ván đang chạy.
    const n30 = newFull('ut_ren');
    jumpPhase(n30, 'night30');
    step(n30, 5);
    const n30Loaded = saveAndLoad(n30);
    check('T047a-20g-night30-load-identical', n30Loaded !== null && stateHash(n30Loaded.state) === stateHash(n30.state));
  });
}

function night30AndOnline(): void {
  // Nền cho T-047b: khi ô đã được đặt ở đêm 30, Út leo được qua nhánh lệnh riêng của đêm đó, và thả E vẫn hủy.
  {
    const s = newFull('ut_ren');
    jumpPhase(s, 'night30');
    step(s, 1);
    applyReservedTiles(s.state, 'night30');
    setPath(s, 'enemies', []);
    faceFrom(s, 'ut_ren', { x: 16, y: 22 }, 'up');
    holdE(s, 20);
    release(s);
    const cancelled = at(s, 'ut_ren').tile.y === 22 && s.state.actors.ut_ren.busyActionId === null;
    holdE(s, CLIMB_TICKS);
    check('T047a-night30-climb-works', s.state.phase === 'night30' && cancelled && isAt(s, 'ut_ren', { x: 16, y: 20 }), `hủy=${cancelled} ${show(s, 'ut_ren')}`);
  }

  // Online: máy khách cầm Út leo chỉ bằng lệnh `input` có sẵn; rớt mạng giữa lúc leo thì hủy.
  {
    const online = (): SimSession => {
      const s = new SimSession({
        ...fullParams('ti_sao', 4702),
        mode: 'online',
        players: [
          { id: 'host', name: 'A', actorId: 'ti_sao' },
          { id: 'guest', name: 'B', actorId: 'ut_ren' },
        ],
      });
      setClock(s, 7, 0);
      setPath(s, 'enemies', []);
      teleport(s, 'ut_ren', 17, 22);
      step(s, 1);
      setHeld(s, { moveY: -1 }, 'guest');
      step(s, 1);
      setHeld(s, { interact: true }, 'guest');
      return s;
    };
    const s = online();
    step(s, CLIMB_TICKS);
    const landed = isAt(s, 'ut_ren', { x: 17, y: 20 });

    const d = online();
    step(d, 15);
    const y = d.state.actors.ut_ren.y;
    setPath(d, 'players.guest.actorId', null); // như chủ phòng làm khi máy khách rớt
    step(d, CLIMB_TICKS);
    const ut = d.state.actors.ut_ren;
    check(
      'T047a-online-guest-climb-and-drop',
      landed && ut.busyActionId === null && ut.y === y,
      `khách leo=${landed} rớt mạng ${show(d, 'ut_ren')}`
    );
  }

  check('T047a-only-ut-can-climb', Object.values(CHARACTERS).filter((c) => c.canClimb).map((c) => c.id).join() === 'ut_ren');
}
