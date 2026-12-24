import { replayRecording, SimSession } from '../sim/session';
import { cloneState, createM1InitialState, NewGameParams } from '../sim/state';
import { Command, HeldInput } from '../sim/types';
import {
  applySnapshotToLocalState,
  buildPrivatePlayerInfo,
  buildPublicSnapshot,
  ChunkReassembler,
  ClientPredictor,
  computeOnlineSharedLaborZone,
  decodeSafeCeilingByte,
  decodeSnapshot,
  decodeVoiceLevelByte,
  encodeSafeCeilingByte,
  encodeSnapshot,
  encodeVoiceLevelByte,
  EntityInterpolator,
  NET_CONFIG,
  PeerSession,
  predictPlayerActorStep,
  shouldForceRelay,
  splitRelMessage,
  utf8ByteLength,
  validateGuestCommand,
} from './index';
import type { GuestCommandContext } from './index';
import * as secrecy from './secrecyTests';
import { cpuTimeMs, flagValue, wallClockMs } from '../sim/tools/cli';

/**
 * T-045 (theo quy ước `--shard` / `runLong` của T-062, docs/TECH.md §8.3.1):
 *   (không có)  = ca nhanh (`npm test`, `npm run net:test`)
 *   long        = chỉ ca dài (`npm run net:test:long`, và là một phần của `npm run sim:test:long` / `test:all`)
 */
const SHARD = flagValue('--shard');
if (SHARD !== undefined && SHARD !== 'long') throw new Error(`net:test: không có phần "${SHARD}" (chỉ có "long").`);
const RUN_FAST = SHARD === undefined;
const startWallMs = wallClockMs();
const startCpuMs = cpuTimeMs();

let passed = 0;
let failed = 0;
const failedNames: string[] = [];

function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
  } else {
    failed++;
    failedNames.push(name);
    console.error(`FAIL [${name}]: ${detail}`);
  }
}

function approx(a: number, b: number, eps = 0.01): boolean {
  return Math.abs(a - b) <= eps;
}

function makeOnlineParams(): NewGameParams {
  return {
    seed: 2026,
    mainActor: 'ut_ren',
    levelId: 'm1',
    mode: 'online',
    earsOn: true,
    players: [
      { id: 'p-host', name: 'Út Rèn', actorId: 'ut_ren' },
      { id: 'p-guest', name: 'Tí Sáo', actorId: 'ti_sao' },
    ],
  };
}

// ============================================================================
// 1. snapshot.ts: lọc bí mật + mã/giải nhị phân DataView (> 1024 B)
// ============================================================================
if (RUN_FAST) {
  const state = createM1InitialState({
    seed: 2026,
    mainActor: 'ut_ren',
    levelId: 'm1',
    mode: 'online',
    earsOn: true,
    players: [
      { id: 'p-ut', name: 'Út Rèn', actorId: 'ut_ren' },
      { id: 'p-hai', name: 'Hai Lò', actorId: 'hai_lo' },
    ],
  });

  // Giấu tài liệu trong bánh tét của Hai Lò & kích hoạt cảnh riêng Hai Lò + Út nhận ra Tư Kéo
  state.actors.hai_lo.bag = ['banh_tet'];
  state.actors.hai_lo.bagPayloads = ['p5_note'];
  state.stashes.buong_nam = ['banh_tet'];
  state.stashPayloads.buong_nam = ['file'];
  state.haiLoPrivate = {
    triggered: true,
    modalOpen: true,
    ownerPlayerId: 'p-hai',
    bannerRemainingMs: 25000,
    choice: 'khai',
  };
  state.privateDialogHaiLo = 'khai';
  state.flags.bep_khai = true;
  state.utRecognizedSuspect = true;
  state.cluesRead.push('ut_walk_tu_keo');
  state.actors.ut_ren.bubble = { text: 'Cái dáng đi này… Tư Kéo.', remainingMs: 3000 };

  const snapForUt = buildPublicSnapshot(state, 'p-ut');
  const snapForHai = buildPublicSnapshot(state, 'p-hai');
  const jsonUt = JSON.stringify(snapForUt);

  check('SNAP-hide-chiDiemId', !('chiDiemId' in snapForUt) && !jsonUt.includes('chiDiemId'));
  check(
    'SNAP-hide-banhTet-for-other',
    snapForUt.actors.hai_lo.bag[0] === 'banh_tet' && snapForUt.actors.hai_lo.bagPayloads[0] === null
  );
  check(
    'SNAP-show-banhTet-for-holder',
    snapForHai.actors.hai_lo.bagPayloads[0] === 'p5_note'
  );
  check(
    'SNAP-hide-haiLoPrivate',
    !('haiLoPrivate' in snapForUt) &&
      !('privateDialogHaiLo' in snapForUt) &&
      snapForUt.flags.bep_khai === false &&
      snapForUt.haiLoPublic.triggered === true &&
      snapForUt.haiLoPublic.bannerRemainingMs === 25000
  );
  check(
    'SNAP-hide-utClue-from-Hai',
    !snapForHai.cluesRead.includes('ut_walk_tu_keo') && snapForHai.actors.ut_ren.bubble === null
  );

  // Kiểm tra buildPrivatePlayerInfo chỉ cấp cho đúng chủ sở hữu
  const privHai = buildPrivatePlayerInfo(state, 'p-hai');
  const privUt = buildPrivatePlayerInfo(state, 'p-ut');
  check('PRIV-hai-gets-modal', privHai.haiLoPrivate?.choice === 'khai' && privHai.bepKhai === true);
  check('PRIV-ut-no-haiLo', privUt.haiLoPrivate === undefined && privUt.bepKhai === undefined);
  check('PRIV-ut-gets-walk', privUt.utRecognizedSuspect === true && privUt.utWalkClueUnlocked === true);
  check('PRIV-hai-no-utWalk', privHai.utRecognizedSuspect === undefined);

  // Kiểm tra mã hóa DataView nhị phân (> 1024 B & < 16 KB) + round-trip
  const encoded = encodeSnapshot(snapForUt);
  check(
    'SNAP-auto-binary-over-1024',
    encoded instanceof ArrayBuffer && encoded.byteLength > 0 && encoded.byteLength < NET_CONFIG.MAX_DC_BYTES,
    encoded instanceof ArrayBuffer ? `bytes=${encoded.byteLength}` : 'expected ArrayBuffer'
  );
  const decoded = decodeSnapshot(encoded);
  check(
    'SNAP-binary-roundtrip',
    decoded.tick === snapForUt.tick &&
      decoded.phase === snapForUt.phase &&
      decoded.enemies.length === snapForUt.enemies.length &&
      approx(decoded.actors.ut_ren.x, snapForUt.actors.ut_ren.x) &&
      approx(decoded.actors.ut_ren.y, snapForUt.actors.ut_ren.y) &&
      decoded.actors.hai_lo.bag[0] === 'banh_tet' &&
      decoded.actors.hai_lo.bagPayloads[0] === null
  );

  // Kiểm tra applySnapshotToLocalState áp vào GameState cục bộ
  const localClient = createM1InitialState(makeOnlineParams());
  applySnapshotToLocalState(localClient, decoded, privUt);
  check(
    'SNAP-apply-private',
    localClient.utRecognizedSuspect === true &&
      localClient.cluesRead.includes('ut_walk_tu_keo') &&
      localClient.flags.bep_khai === false
  );
}

// ============================================================================
// 2. prediction.ts: khớp SimSession, reconcile (<=2 / 2..16 / >16), nội suy 100ms
// ============================================================================
if (RUN_FAST) {
  const params = makeOnlineParams();
  const hostSim = new SimSession(params);
  const clientCollisionState = cloneState(hostSim.state);
  const predictor = new ClientPredictor();

  const moveRight: HeldInput = { moveX: 1, moveY: 0, sneak: false, run: false, interact: false };
  predictor.reset(buildPublicSnapshot(hostSim.state, 'p-guest').actors.ti_sao);

  // Chạy 5 tick dự đoán cục bộ vs 5 tick SimSession thật trên host
  for (let seq = 1; seq <= 5; seq++) {
    hostSim.enqueue({ type: 'input', playerId: 'p-guest', input: moveRight });
    hostSim.stepOnce();
    predictor.recordLocalInput(seq, 'ti_sao', moveRight, clientCollisionState);
  }

  const predPos = predictor.currentPredictedPos!;
  const hostPos = hostSim.state.actors.ti_sao;
  check(
    'PRED-matches-host-sim',
    approx(predPos.x, hostPos.x, 0.001) && approx(predPos.y, hostPos.y, 0.001),
    `pred=(${predPos.x.toFixed(3)},${predPos.y.toFixed(3)}) host=(${hostPos.x.toFixed(3)},${hostPos.y.toFixed(3)})`
  );

  // Reconcile khi sai số <= 2 px -> giữ nguyên (action = 'keep')
  const snapKeep = buildPublicSnapshot(hostSim.state, 'p-guest');
  snapKeep.lastSeq = 5;
  snapKeep.actors.ti_sao.x += 1.5;
  const rKeep = predictor.reconcile(snapKeep, 'ti_sao', clientCollisionState);
  check('PRED-reconcile-keep', rKeep.action === 'keep' && approx(rKeep.displayPos.x, predPos.x, 0.001));

  // Reconcile khi sai số 2..16 px -> smooth 100 ms
  const snapSmooth = buildPublicSnapshot(hostSim.state, 'p-guest');
  snapSmooth.lastSeq = 5;
  snapSmooth.actors.ti_sao.x += 10;
  const targetSmoothX = snapSmooth.actors.ti_sao.x;
  const rSmooth = predictor.reconcile(snapSmooth, 'ti_sao', clientCollisionState);
  check('PRED-reconcile-smooth-start', rSmooth.action === 'smooth');
  const midPos = predictor.stepVisual(50);
  const endPos = predictor.stepVisual(50);
  check(
    'PRED-reconcile-smooth-100ms',
    midPos.x > predPos.x && midPos.x < targetSmoothX && approx(endPos.x, targetSmoothX, 0.01),
    `mid=${midPos.x.toFixed(2)} end=${endPos.x.toFixed(2)} target=${targetSmoothX.toFixed(2)}`
  );

  // Reconcile khi sai số > 16 px -> snap ngay
  const snapFar = buildPublicSnapshot(hostSim.state, 'p-guest');
  snapFar.lastSeq = 5;
  snapFar.actors.ti_sao.x += 40;
  const rSnap = predictor.reconcile(snapFar, 'ti_sao', clientCollisionState);
  check('PRED-reconcile-snap', rSnap.action === 'snap' && approx(rSnap.displayPos.x, snapFar.actors.ti_sao.x, 0.01));

  // Kiểm tra predictPlayerActorStep thuần (trực tiếp)
  const testActor = { ...hostSim.state.actors.ut_ren };
  const startX = testActor.x;
  predictPlayerActorStep(clientCollisionState, testActor, moveRight, 50);
  check('PRED-step-moves', testActor.x > startX);

  // Kiểm tra EntityInterpolator trễ 100 ms
  const interp = new EntityInterpolator();
  const s0 = buildPublicSnapshot(hostSim.state, 'p-guest');
  const s1 = buildPublicSnapshot(hostSim.state, 'p-guest');
  s1.actors.ut_ren.x = s0.actors.ut_ren.x + 20;
  s1.enemies[0].x = s0.enemies[0].x + 10;
  s1.enemies[0].angleDeg = 90;
  s0.enemies[0].angleDeg = 0;

  interp.pushSnapshot(s0, 100);
  interp.pushSnapshot(s1, 200);
  // renderTime = 250 -> sampleTime = 250 - 100 = 150 -> alpha = 0.5
  const frame = interp.sample(250, 'ti_sao');
  check(
    'INTERP-100ms-linear',
    frame !== null &&
      frame.actors.ti_sao === undefined &&
      approx(frame.actors.ut_ren!.x, s0.actors.ut_ren.x + 10, 0.01) &&
      approx(frame.enemies[s0.enemies[0].uid].x, s0.enemies[0].x + 5, 0.01) &&
      approx(frame.enemies[s0.enemies[0].uid].angleDeg, 45, 0.01)
  );
}

// ============================================================================
// 3. peerSession.ts & protocol.ts: bảo mật debug, trễ >250ms, ?relay=1, 1-byte
// ============================================================================
if (RUN_FAST) {
  check('NET-force-relay-query', shouldForceRelay('?relay=1') === true && shouldForceRelay('?foo=bar') === false);
  check('NET-shared-labor-2p', computeOnlineSharedLaborZone(['ut_ren', 'ti_sao']) === 'xuong');

  for (const v of [0, 1, 2, 3] as const) {
    check(`NET-voice-byte-${v}`, decodeVoiceLevelByte(encodeVoiceLevelByte(v)[0]) === v);
    const ce = decodeSafeCeilingByte(encodeSafeCeilingByte(v, ((3 - v) as 0 | 1 | 2 | 3))[0]);
    check(`NET-ceiling-byte-${v}`, ce.safeRaw === v && ce.safeShown === 3 - v);
  }

  let rejected = false;
  const host = new PeerSession({
    signalingUrl: 'ws://127.0.0.1:8787',
    playerId: 'p-host',
    playerName: 'Út Rèn',
    events: {
      onSecurityReject: () => {
        rejected = true;
      },
    },
  });
  // Dựng hostSession nội bộ để kiểm tra handleValidatedGuestCommand
  const params = makeOnlineParams();
  const sim = new SimSession(params);
  (host as unknown as { hostSession: SimSession }).hostSession = sim;

  const debugAccepted = host.handleValidatedGuestCommand(
    { peerId: 'p-guest' },
    { type: 'debug', seq: 1, tick: 1, playerId: 'p-guest', op: { kind: 'skip_phase' } }
  );
  check('NET-reject-guest-debug', !debugAccepted && rejected && sim.state.phase === 'rollcall_morning');

  // Lệnh input trễ > 250 ms (6 ticks = 300 ms) -> bỏ vector di chuyển, giữ interact
  for (let i = 0; i < 10; i++) sim.stepOnce();
  const lateAccepted = host.handleValidatedGuestCommand(
    { peerId: 'p-guest' },
    {
      type: 'input',
      seq: 2,
      tick: 1,
      playerId: 'p-guest',
      input: { moveX: 1, moveY: 0, sneak: false, run: true, interact: true },
    }
  );
  sim.stepOnce();
  check(
    'NET-late-input-drops-move',
    lateAccepted &&
      sim.state.players['p-guest'].input.moveX === 0 &&
      sim.state.players['p-guest'].input.moveY === 0 &&
      sim.state.players['p-guest'].input.interact === true
  );
  host.destroy();
}

// ============================================================================
// 4. T-018: validateGuestCommand — ca âm (lỗi audit 2026-12-08 §4.1) + từng quy tắc
// ============================================================================
if (RUN_FAST) {
  const params: NewGameParams = {
    seed: 2026,
    mainActor: 'ut_ren',
    levelId: 'm1',
    mode: 'online',
    earsOn: true,
    players: [
      { id: 'p-host', name: 'Út Rèn', actorId: 'ut_ren' },
      { id: 'p-guest', name: 'Tí Sáo', actorId: 'ti_sao' },
      { id: 'p-hai', name: 'Hai Lò', actorId: 'hai_lo' },
    ],
  };
  const baseState = new SimSession(params).state;
  const G = 'p-guest';
  const ctxG: GuestCommandContext = { peerId: G, state: baseState };
  let seqN = 0;
  /** Lệnh thô (không kiểu) như JSON khách gửi lên. */
  const raw = (fields: Record<string, unknown>, peer = G): Record<string, unknown> => ({
    seq: ++seqN,
    tick: baseState.tick + 1,
    playerId: peer,
    ...fields,
  });
  const rejects = (name: string, cmd: unknown, code?: string, ctx: GuestCommandContext = ctxG): void => {
    let v: ReturnType<typeof validateGuestCommand> | null = null;
    let threw = '';
    try {
      v = validateGuestCommand(cmd, ctx);
    } catch (e) {
      threw = String(e);
    }
    check(
      name,
      !threw && v !== null && !v.ok && (code === undefined || v.code === code),
      threw ? `ném lỗi: ${threw}` : JSON.stringify(v)
    );
  };
  const accepts = (name: string, cmd: unknown, ctx: GuestCommandContext = ctxG): Command | null => {
    const v = validateGuestCommand(cmd, ctx);
    check(name, v.ok, JSON.stringify(v));
    return v.ok ? v.command : null;
  };
  const okInput = { moveX: 1, moveY: 0, sneak: false, run: false, interact: false };

  // ---- Lỗi tái hiện trong audit ----
  rejects('T018-bug-moveX-5', raw({ type: 'input', input: { ...okInput, moveX: 5 } }), 'bad_field');
  rejects('T018-bug-moveX-1e6', raw({ type: 'input', input: { ...okInput, moveX: 1e6 } }), 'bad_field');
  rejects('T018-moveY-0.5', raw({ type: 'input', input: { ...okInput, moveY: 0.5 } }), 'bad_field');
  rejects('T018-moveX-string', raw({ type: 'input', input: { ...okInput, moveX: '1' } }), 'bad_field');
  rejects('T018-moveX-NaN', raw({ type: 'input', input: { ...okInput, moveX: NaN } }), 'bad_field');
  rejects('T018-input-sneak-not-bool', raw({ type: 'input', input: { ...okInput, sneak: 1 } }), 'bad_field');
  rejects('T018-input-missing', raw({ type: 'input' }), 'bad_field');
  rejects('T018-bug-whisper-number', raw({ type: 'whisper_text', text: 42 }), 'bad_field');
  rejects('T018-bug-whisper-object', raw({ type: 'whisper_text', text: { trim: 1 } }), 'bad_field');
  rejects('T018-whisper-too-long', raw({ type: 'whisper_text', text: 'a'.repeat(61) }), 'bad_field');
  rejects('T018-whisper-control-char', raw({ type: 'whisper_text', text: 'a\u0000b' }), 'bad_field');
  rejects('T018-bug-guest-set-ears-on', raw({ type: 'set_ears_on', earsOn: false }), 'host_only');
  rejects('T018-guest-debug', raw({ type: 'debug', op: { kind: 'skip_phase' } }), 'host_only');
  rejects('T018-bug-confront-not-hai-lo', raw({ type: 'confront_choice', choice: 'confess' }), 'not_your_actor');
  accepts('T018-confront-by-hai-lo', raw({ type: 'confront_choice', choice: 'confess' }, 'p-hai'), {
    peerId: 'p-hai',
    state: baseState,
  });
  rejects('T018-voice-level-7', raw({ type: 'voice_level', level: 7 }), 'bad_field');
  rejects('T018-voice-level-1.5', raw({ type: 'voice_level', level: 1.5 }), 'bad_field');
  rejects('T018-seq-string', { ...raw({ type: 'skill' }), seq: '9' }, 'malformed');
  rejects('T018-seq-zero', { ...raw({ type: 'skill' }), seq: 0 }, 'malformed');
  rejects('T018-tick-far-future', { ...raw({ type: 'skill' }), tick: 1e9 }, 'bad_tick');
  rejects('T018-tick-fraction', { ...raw({ type: 'skill' }), tick: 1.5 }, 'bad_tick');

  // ---- Khung & quyền ----
  for (const junk of [null, undefined, 42, 'input', [], [1, 2], true]) {
    rejects(`T018-malformed-${JSON.stringify(junk) ?? 'undefined'}`, junk, 'malformed');
  }
  rejects('T018-no-type', raw({}), 'malformed');
  rejects('T018-unknown-kind', raw({ type: 'give_all_items' }), 'unknown_kind');
  rejects('T018-unknown-kind-proto', raw({ type: '__proto__' }), 'unknown_kind');
  rejects('T018-spoofed-player', raw({ type: 'skill' }, 'p-host'), 'spoofed_player');
  rejects('T018-no-slot', raw({ type: 'skill' }, 'p-stranger'), 'no_slot', { peerId: 'p-stranger', state: baseState });
  {
    const st = cloneState(baseState);
    st.players[G].lastSeq = 50;
    rejects('T018-stale-seq', { ...raw({ type: 'skill' }), seq: 50 }, 'stale', { peerId: G, state: st });
  }
  // hai_lo_choice: chỉ người được giao modal Hai Lò
  {
    const st = cloneState(baseState);
    st.haiLoPrivate.ownerPlayerId = 'p-hai';
    st.haiLoPrivate.modalOpen = true;
    rejects('T018-hai-lo-choice-not-owner', raw({ type: 'hai_lo_choice', choice: 'khai' }), 'not_your_actor', { peerId: G, state: st });
    accepts('T018-hai-lo-choice-owner', raw({ type: 'hai_lo_choice', choice: 'im' }, 'p-hai'), { peerId: 'p-hai', state: st });
    rejects('T018-hai-lo-choice-bad-enum', raw({ type: 'hai_lo_choice', choice: 'yes' }, 'p-hai'), 'bad_field', {
      peerId: 'p-hai',
      state: st,
    });
  }
  // Kỹ năng riêng Thầy Khải
  {
    rejects('T018-khai-explain-not-khai', raw({ type: 'khai_explain', targetActorId: 'hai_lo' }), 'not_your_actor');
    rejects('T018-khai-write-not-khai', raw({ type: 'khai_write', doc: 'letter' }), 'not_your_actor');
    rejects('T018-plant-rumor-not-khai', raw({ type: 'plant_fake_rumor', suspectId: 'tu_keo' }), 'not_your_actor');
    const st = cloneState(baseState);
    st.players[G].actorId = 'thay_khai';
    const ctxK: GuestCommandContext = { peerId: G, state: st };
    accepts('T018-khai-explain-khai', raw({ type: 'khai_explain', targetActorId: 'hai_lo' }), ctxK);
    accepts('T018-khai-write-khai', raw({ type: 'khai_write', doc: 'fake_pass' }), ctxK);
    accepts('T018-plant-rumor-khai', raw({ type: 'plant_fake_rumor', suspectId: 'nam_cuoi' }), ctxK);
    rejects('T018-khai-write-bad-doc', raw({ type: 'khai_write', doc: 'passport' }), 'bad_field', ctxK);
  }
  // Khách không cầm nhân vật: không được hành động thay ai
  {
    const st = cloneState(baseState);
    st.players[G].actorId = null;
    const ctxNone: GuestCommandContext = { peerId: G, state: st };
    rejects('T018-no-actor-skill', raw({ type: 'skill' }), 'not_your_actor', ctxNone);
    rejects('T018-no-actor-whisper', raw({ type: 'whisper_text', text: 'hi' }), 'not_your_actor', ctxNone);
    rejects('T018-no-actor-h1-vote', raw({ type: 'h1_vote', choice: 'a' }), 'not_your_actor', ctxNone);
    accepts('T018-no-actor-skip-phase-ok', raw({ type: 'skip_phase' }), ctxNone);
    accepts('T018-no-actor-input-ok', raw({ type: 'input', input: okInput }), ctxNone);
  }

  // ---- Kiểu + miền từng trường ----
  rejects('T018-switch-proto', raw({ type: 'switch_actor', actorId: '__proto__' }), 'bad_field');
  rejects('T018-switch-unknown', raw({ type: 'switch_actor', actorId: 'cai_hua' }), 'bad_field');
  rejects('T018-give-target-proto', raw({ type: 'give_item', targetActorId: 'constructor' }), 'bad_field');
  rejects('T018-give-bag-neg', raw({ type: 'give_item', targetActorId: 'hai_lo', bagIndex: -1 }), 'bad_field');
  rejects('T018-give-story-bad', raw({ type: 'handoff_bars', targetActorId: 'hai_lo', storyItemId: 'gold' }), 'bad_field');
  rejects('T018-stash-bad-id', raw({ type: 'stash_op', stashId: 'kho_bac', op: 'put' }), 'bad_field');
  rejects('T018-stash-bad-op', raw({ type: 'stash_op', stashId: 'buong_nam', op: 'steal' }), 'bad_field');
  rejects('T018-stash-index-huge', raw({ type: 'stash_op', stashId: 'buong_nam', op: 'take', stashIndex: 1e9 }), 'bad_field');
  rejects('T018-cook-bad', raw({ type: 'kitchen_cook', product: 'pho' }), 'bad_field');
  rejects('T018-unwrap-missing', raw({ type: 'unwrap_banh_tet' }), 'bad_field');
  rejects('T018-herb-index-float', raw({ type: 'place_herb_pot', bagIndex: 0.5 }), 'bad_field');
  rejects('T018-knock-duration-inf', raw({ type: 'knock_tap', durationMs: Infinity }), 'bad_field');
  rejects('T018-knock-duration-neg', raw({ type: 'knock_tap', durationMs: -5 }), 'bad_field');
  rejects('T018-knock-word-unknown', raw({ type: 'knock_tap', quickWord: 'Xin chào' }), 'bad_field');
  rejects('T018-knock-word-number', raw({ type: 'knock_tap', quickWord: 7 }), 'bad_field');
  rejects('T018-pair-talk-bad', raw({ type: 'pair_talk', targetActorId: 1 }), 'bad_field');
  rejects('T018-h3-swap-2', raw({ type: 'h3_swap', dir: 2 }), 'bad_field');
  rejects('T018-h3-vote-d', raw({ type: 'h3_vote', choice: 'd' }), 'bad_field');
  rejects('T018-h3-vote-suspect', raw({ type: 'h3_vote', choice: 'a', suspectId: 'cai_hua' }), 'bad_field');
  rejects('T018-h1-vote-bad', raw({ type: 'h1_vote', choice: 'z' }), 'bad_field');
  rejects('T018-h5-vote-c', raw({ type: 'h5_vote', choice: 'c' }), 'bad_field');
  rejects('T018-w1-brick-neg', raw({ type: 'w1_guess_brick', brickIndex: -2 }), 'bad_field');
  rejects('T018-w4-spot-str', raw({ type: 'w4_guess_spot', spotIndex: '2' }), 'bad_field');
  rejects('T018-confront-bad-enum', raw({ type: 'confront_choice', choice: 'maybe' }, 'p-hai'), 'bad_field', {
    peerId: 'p-hai',
    state: baseState,
  });
  rejects('T018-bay-than-bad', raw({ type: 'bay_than_action', op: 'bribe' }), 'bad_field');
  rejects('T018-ping-kind-bad', raw({ type: 'send_ping', kind: 'nuke', x: 10, y: 10 }), 'bad_field');
  rejects('T018-ping-x-1e9', raw({ type: 'send_ping', kind: 'guard', x: 1e9, y: 10 }), 'bad_field');
  rejects('T018-ping-y-NaN', raw({ type: 'send_ping', kind: 'guard', x: 10, y: NaN }), 'bad_field');
  rejects('T018-mute-not-bool', raw({ type: 'toggle_mute', muted: 'true' }), 'bad_field');
  // T-039 (D10): nhả Q — `cancel` chỉ nhận boolean.
  rejects('T039-skill-release-cancel-not-bool', raw({ type: 'skill_release', cancel: 'yes' }), 'bad_field');

  // ---- Ca dương: mọi loại lệnh hợp lệ của khách đều qua (không chặn nhầm), trường giữ nguyên ----
  const stAll = cloneState(baseState);
  const validByKind: Record<Exclude<Command['type'], 'debug' | 'set_ears_on'>, Record<string, unknown>> = {
    input: { input: okInput },
    switch_actor: { actorId: 'hai_lo' },
    ai_order: {},
    skill: {},
    skill_release: { cancel: true },
    skip_phase: {},
    give_item: { targetActorId: 'hai_lo', bagIndex: 0 },
    handoff_bars: { targetActorId: 'hai_lo', storyItemId: 'ledger_1' },
    stash_op: { stashId: 'buong_nam', op: 'put', bagIndex: 1, stashIndex: 2 },
    kitchen_cook: { product: 'banh_tet', hideBagIndex: 0, hideStoryItemId: 'p5_note' },
    unwrap_banh_tet: { bagIndex: 0 },
    place_herb_pot: { bagIndex: 0 },
    knock_tap: { durationMs: 120, quickWord: 'Không' },
    knock_flush: {},
    knock_press: {},
    knock_cancel: {},
    w3_start: {},
    pair_talk: { targetActorId: 'ut_ren' },
    hai_lo_choice: { choice: 'khai' },
    h3_swap: { dir: -1 },
    h3_vote: { choice: 'a', suspectId: 'do_luong' },
    h1_vote: { choice: 'c' },
    h5_vote: { choice: 'b' },
    khai_explain: { targetActorId: 'ti_sao' },
    khai_write: { doc: 'letter' },
    plant_fake_rumor: { suspectId: 'tu_keo' },
    w1_guess_brick: { brickIndex: 2 },
    w4_guess_spot: { spotIndex: 2 },
    confront_start: {},
    confront_choice: { choice: 'deny' },
    bay_than_action: { op: 'show_pass' },
    request_clinic_visit: {},
    voice_level: { level: 3 },
    whisper_text: { text: 'Cẩn thận lính tuần' },
    send_ping: { kind: 'gather', x: 40, y: 40 },
    toggle_mute: { muted: true },
  };
  for (const [kind, fields] of Object.entries(validByKind)) {
    // Đặt người gửi vào đúng vai cho các lệnh riêng nhân vật.
    stAll.players[G].actorId =
      kind.startsWith('khai_') || kind === 'plant_fake_rumor' ? 'thay_khai' : kind === 'confront_choice' ? 'hai_lo' : 'ti_sao';
    stAll.haiLoPrivate.ownerPlayerId = kind === 'hai_lo_choice' ? G : null;
    const out = accepts(`T018-valid-${kind}`, raw({ type: kind, ...fields }), { peerId: G, state: stAll });
    if (out) {
      const rest: Record<string, unknown> = { ...(out as unknown as Record<string, unknown>) };
      delete rest.seq;
      delete rest.tick;
      delete rest.playerId;
      delete rest.type;
      check(`T018-valid-${kind}-fields-preserved`, JSON.stringify(rest) === JSON.stringify(fields), JSON.stringify(rest));
    }
  }
  // Trường thừa bị bỏ, không giữ tham chiếu đối tượng của khách
  {
    const evilInput = { ...okInput, __extra: 'x' };
    const out = accepts('T018-strip-extra', { ...raw({ type: 'input', input: evilInput }), hack: true });
    check(
      'T018-strip-extra-fields',
      !!out && !('hack' in out) && out.type === 'input' && !('__extra' in out.input) && out.input !== (evilInput as unknown),
      JSON.stringify(out)
    );
  }
}

// ============================================================================
// 5. T-018: tích hợp PeerSession — lệnh độc không vào bản ghi, không treo host, log gộp
// ============================================================================
if (RUN_FAST) {
  let fakeNow = 1_000_000;
  const rejectsSeen: string[] = [];
  const origWarn = console.warn;
  let warnCount = 0;
  console.warn = () => {
    warnCount++;
  };
  const host = new PeerSession({
    signalingUrl: 'ws://127.0.0.1:8787',
    playerId: 'p-host',
    playerName: 'Út Rèn',
    now: () => fakeNow,
    events: { onSecurityReject: (info) => rejectsSeen.push(info.reason) },
  });
  const params: NewGameParams = {
    seed: 77,
    mainActor: 'ut_ren',
    levelId: 'm1',
    mode: 'online',
    earsOn: true,
    players: [
      { id: 'p-host', name: 'Út Rèn', actorId: 'ut_ren' },
      { id: 'p-guest', name: 'Tí Sáo', actorId: 'ti_sao' },
      { id: 'p-hai', name: 'Hai Lò', actorId: 'hai_lo' },
    ],
  };
  const sim = new SimSession(params);
  (host as unknown as { hostSession: SimSession }).hostSession = sim;
  const send = (peer: string, cmd: unknown): boolean => host.handleValidatedGuestCommand({ peerId: peer }, cmd);
  let gSeq = 0;
  const gcmd = (fields: Record<string, unknown>, peer = 'p-guest'): Record<string, unknown> => ({
    seq: ++gSeq,
    tick: sim.state.tick + 1,
    playerId: peer,
    ...fields,
  });

  // whisper_text không phải chuỗi: bị chặn, tick chạy tiếp không ném lỗi, bản ghi phát lại khớp
  const accWhisper = send('p-guest', gcmd({ type: 'whisper_text', text: 12345 }));
  let threw = '';
  try {
    for (let i = 0; i < 5; i++) sim.stepOnce();
  } catch (e) {
    threw = String(e);
  }
  const rec = sim.getRecording();
  check(
    'T018-int-whisper-nonstring-not-recorded',
    !accWhisper && !threw && !rec.commands.some((c) => c.type === 'whisper_text'),
    threw
  );
  check('T018-int-replay-still-matches', replayRecording(rec).matches);

  // moveX = 1e6 / 5: bị chặn, tick không treo, ô input giữ nguyên
  const accHuge = send('p-guest', gcmd({ type: 'input', input: { moveX: 1e6, moveY: 0, sneak: false, run: true, interact: false } }));
  const accFive = send('p-guest', gcmd({ type: 'input', input: { moveX: 5, moveY: 0, sneak: false, run: false, interact: false } }));
  const t0 = Date.now();
  sim.stepOnce();
  const dt = Date.now() - t0;
  check(
    'T018-int-move-hack-rejected',
    !accHuge && !accFive && sim.state.players['p-guest'].input.moveX === 0 && dt < 1000,
    `dt=${dt}`
  );

  // set_ears_on từ khách giữa trận: không đổi
  const earsBefore = sim.state.earsOn;
  const accEars = send('p-guest', gcmd({ type: 'set_ears_on', earsOn: !earsBefore }));
  sim.stepOnce();
  check('T018-int-ears-unchanged', !accEars && sim.state.earsOn === earsBefore);

  // confront_choice: Tí Sáo không chọn thay Hai Lò được; người cầm Hai Lò thì được
  sim.state.confrontation.active = true;
  sim.state.confrontation.branch = 'A';
  const accTiSao = send('p-guest', gcmd({ type: 'confront_choice', choice: 'confess' }));
  sim.stepOnce();
  const stillOpen = sim.state.confrontation.active && !sim.state.flags.bep_thu_nhan;
  const accHai = send('p-hai', { seq: 1, tick: sim.state.tick + 1, playerId: 'p-hai', type: 'confront_choice', choice: 'confess' });
  sim.stepOnce();
  check(
    'T018-int-confront-only-hai-lo',
    !accTiSao && stillOpen && accHai && sim.state.flags.bep_thu_nhan === true,
    `ti=${accTiSao} open=${stillOpen} hai=${accHai} flag=${sim.state.flags.bep_thu_nhan}`
  );

  // JSON rác trên kênh rel (null / số / cmd null) không làm host ném lỗi
  let relThrew = '';
  try {
    const h = host as unknown as { handleGuestRelJson: (c: unknown, m: unknown) => void };
    h.handleGuestRelJson({ peerId: 'p-guest', name: 'x' }, null);
    h.handleGuestRelJson({ peerId: 'p-guest', name: 'x' }, 5);
    h.handleGuestRelJson({ peerId: 'p-guest', name: 'x' }, { type: 'cmd', command: null });
  } catch (e) {
    relThrew = String(e);
  }
  check('T018-int-rel-junk-no-throw', relThrew === '', relThrew);

  // Log từ chối được gộp: 50 lệnh độc trong 1 cửa sổ -> chỉ 1 lần báo; cửa sổ sau báo kèm số bị nuốt
  fakeNow += 10_000;
  rejectsSeen.length = 0;
  warnCount = 0;
  for (let i = 0; i < 50; i++) send('p-guest', gcmd({ type: 'voice_level', level: 99 }));
  const inWindow = rejectsSeen.length;
  const warnsInWindow = warnCount;
  fakeNow += NET_CONFIG.GUEST_REJECT_LOG_INTERVAL_MS;
  send('p-guest', gcmd({ type: 'voice_level', level: 99 }));
  check(
    'T018-int-reject-log-rate-limited',
    inWindow === 1 && warnsInWindow === 1 && rejectsSeen.length === 2 && rejectsSeen[1].includes('+49'),
    `inWindow=${inWindow} warns=${warnsInWindow} seen=${JSON.stringify(rejectsSeen)}`
  );

  // Giới hạn tốc độ: 300 lệnh hợp lệ cùng một thời điểm -> chỉ nhận tối đa BURST; 1 s sau nạp lại
  fakeNow += 10_000;
  let accepted = 0;
  for (let i = 0; i < 300; i++) {
    if (send('p-hai', { seq: 100 + i, tick: sim.state.tick + 1, playerId: 'p-hai', type: 'skip_phase' })) accepted++;
  }
  fakeNow += 1000;
  const afterRefill = send('p-hai', { seq: 1000, tick: sim.state.tick + 1, playerId: 'p-hai', type: 'toggle_mute', muted: false });
  check(
    'T018-int-rate-limit',
    accepted === NET_CONFIG.GUEST_CMD_RATE_BURST && afterRefill,
    `accepted=${accepted} refill=${afterRefill}`
  );

  // Hàng đợi host không phình: lệnh hẹn tick quá xa bị chặn
  const queueLen = (): number => (sim as unknown as { queue: unknown[] }).queue.length;
  const qBefore = queueLen();
  send('p-guest', { ...gcmd({ type: 'skill' }), tick: sim.state.tick + 1_000_000 });
  check('T018-int-far-tick-not-queued', queueLen() === qBefore);

  console.warn = origWarn;
  host.destroy();
}

// ============================================================================
// 6. T-028: chia mảnh tin `rel` lớn (stage_save ~18 KB > MAX_DC_BYTES)
// ============================================================================
if (RUN_FAST) {
  const maxDc = NET_CONFIG.MAX_DC_BYTES;
  const allFit = (packets: string[]): boolean => packets.every((p) => utf8ByteLength(p) <= maxDc);
  const noThrow = (fn: () => void): string => {
    try {
      fn();
      return '';
    } catch (e) {
      return String(e);
    }
  };

  // stage_save thật của ván online 4 người
  const st = createM1InitialState({
    seed: 2028,
    mainActor: 'ut_ren',
    levelId: 'm1',
    mode: 'online',
    earsOn: true,
    players: [
      { id: 'p-host', name: 'Út Rèn', actorId: 'ut_ren' },
      { id: 'p-guest', name: 'Tí Sáo', actorId: 'ti_sao' },
      { id: 'p-hai', name: 'Hai Lò', actorId: 'hai_lo' },
      { id: 'p-khai', name: 'Thầy Khải', actorId: 'thay_khai' },
    ],
  });
  // Giữa ván nhật ký dài ra (đo thật ~18 KB) — mô phỏng bằng 30 dòng nhật ký tiếng Việt
  for (let i = 0; i < 30; i++) {
    st.logs.push({ tick: i * 20, clockText: '05:3' + (i % 10), tag: 'story', message: `Lính tuần đi ngang buồng giam số ${i}, Út Rèn nín thở.` });
  }
  const stageMsg = { type: 'stage_save', phase: st.phase, day: st.day, state: cloneState(st) };
  const stageJson = JSON.stringify(stageMsg);
  const stageBytes = utf8ByteLength(stageJson);
  console.log(`T-028: stage_save = ${stageBytes} B UTF-8 (MAX_DC_BYTES ${maxDc})`);
  check('T028-stage-save-is-oversized', stageBytes > maxDc, `bytes=${stageBytes}`);
  check('T028-utf8-length', utf8ByteLength('aệ😀') === 1 + 3 + 4 && utf8ByteLength('é') === 2);

  const stagePackets = splitRelMessage(stageJson, 7);
  check('T028-stage-save-split', stagePackets.length >= 2, `n=${stagePackets.length}`);
  check('T028-stage-save-chunks-fit', allFit(stagePackets), stagePackets.map(utf8ByteLength).join(','));
  {
    const r = new ChunkReassembler({ now: () => 0 });
    let out: string | null = null;
    let pendingSeen = 0;
    for (const p of stagePackets) {
      const fed = r.feed(p);
      if (fed.kind === 'complete') out = fed.json;
      else if (fed.kind === 'pending') pendingSeen++;
    }
    check(
      'T028-stage-save-reassembled-intact',
      out === stageJson && pendingSeen === stagePackets.length - 1 && r.pendingCount === 0,
      `same=${out === stageJson} pending=${pendingSeen}`
    );
  }

  // Tin nhỏ gửi nguyên (tương thích ngược), reassembler trả nguyên
  {
    const small = JSON.stringify({ type: 'pong_rtt', t: 1 });
    const pk = splitRelMessage(small, 1);
    const fed = new ChunkReassembler({ now: () => 0 }).feed(small);
    check('T028-small-passthrough', pk.length === 1 && pk[0] === small && fed.kind === 'complete' && fed.json === small);
  }

  // Tiếng Việt + emoji (cặp surrogate) không bị cắt hỏng, mỗi mảnh vẫn < MAX_DC_BYTES
  {
    const text = 'Tết đến rồi 🧧 bánh tét nhân đậu xanh — '.repeat(1500);
    const json = JSON.stringify({ type: 'stage_save', note: text });
    const pk = splitRelMessage(json, 9);
    const r = new ChunkReassembler({ now: () => 0 });
    let out: string | null = null;
    for (const p of pk) {
      const fed = r.feed(p);
      if (fed.kind === 'complete') out = fed.json;
    }
    check('T028-unicode-roundtrip', pk.length >= 2 && allFit(pk) && out === json, `n=${pk.length} same=${out === json}`);
  }

  // Producer: ~10K ký tự tiếng Việt có dấu (> 16 KB UTF-8) phải chia mảnh theo BYTE, mọi gói < 16 KB
  {
    const viLine = 'Ước vượt ngục đêm ba mươi; ở đợ, chở ghệ, nhớ mẹ: ữộặẫờồ ẵẳẻẽ—lửa bếp hồng tỏa ấm. ';
    let note = '';
    while (note.length < 10_000) note += viLine;
    note = note.slice(0, 10_000);
    const json = JSON.stringify({ type: 'stage_save', note });
    const bytes = utf8ByteLength(json);
    const pk = splitRelMessage(json, 11);
    const r = new ChunkReassembler({ now: () => 0 });
    let out: string | null = null;
    for (const p of pk) {
      const fed = r.feed(p);
      if (fed.kind === 'complete') out = fed.json;
    }
    const sizes = pk.map(utf8ByteLength);
    check(
      'T028-vi-10k-chars-chunked-by-bytes',
      json.length < 10_100 && bytes > maxDc && pk.length >= 2 && sizes.every((b) => b < maxDc) && out === json,
      `chars=${json.length} bytes=${bytes} sizes=${sizes.join(',')} same=${out === json}`
    );
    // Đúng ngưỡng: tin ≤ MAX_DC_BYTES byte gửi nguyên, hơn 1 byte thì chia
    const atCap = JSON.stringify({ p: 'a'.repeat(maxDc - 8) });
    const overCap = JSON.stringify({ p: 'a'.repeat(maxDc - 9) + 'ệ' });
    check(
      'T028-byte-threshold-edge',
      utf8ByteLength(atCap) === maxDc && splitRelMessage(atCap, 1).length === 1 &&
        utf8ByteLength(overCap) === maxDc + 2 && splitRelMessage(overCap, 1).length === 2,
      `${utf8ByteLength(atCap)} ${utf8ByteLength(overCap)}`
    );
  }

  // Tin vượt giới hạn tổng: bên gửi không gửi
  check('T028-sender-refuses-huge', splitRelMessage('x'.repeat(NET_CONFIG.CHUNK_MAX_TOTAL_CHARS + 1), 1).length === 0);

  // Mảnh hỏng / độc: bị từ chối, không ném lỗi, không giữ bộ nhớ
  {
    const r = new ChunkReassembler({ now: () => 0 });
    const P = '\u0001C|';
    const big = 'y'.repeat(NET_CONFIG.CHUNK_PAYLOAD_BYTES + 1);
    const cases: Array<[string, string]> = [
      ['no-header', `${P}abc`],
      ['nan-id', `${P}x|0|2|{}`],
      ['neg-index', `${P}1|-1|2|{}`],
      ['float-count', `${P}1|0|2.5|{}`],
      ['count-1', `${P}1|0|1|{}`],
      ['count-huge', `${P}1|0|${NET_CONFIG.CHUNK_MAX_COUNT + 1}|{}`],
      ['index-ge-count', `${P}1|3|3|{}`],
      ['chunk-too-big', `${P}1|0|2|${big}`],
      ['unknown-id', `${P}42|1|2|{}`],
      ['huge-number', `${P}99999999999999999999|0|2|{}`],
    ];
    let threw = '';
    const verdicts: string[] = [];
    for (const [name, pkt] of cases) {
      threw += noThrow(() => {
        const fed = r.feed(pkt);
        verdicts.push(`${name}:${fed.kind}`);
      });
    }
    check(
      'T028-malformed-rejected',
      threw === '' && verdicts.every((v) => v.endsWith(':rejected')) && r.pendingCount === 0,
      `${threw} ${verdicts.join(' ')} pending=${r.pendingCount}`
    );

    // Sai thứ tự: bỏ cả tin
    r.feed(`${P}5|0|3|{"a":`);
    const ooo = r.feed(`${P}5|2|3|1}`);
    check('T028-out-of-order-rejected', ooo.kind === 'rejected' && r.pendingCount === 0);

    // Đổi count giữa chừng: bỏ
    r.feed(`${P}6|0|3|{"a":`);
    const cc = r.feed(`${P}6|1|4|1`);
    check('T028-count-mismatch-rejected', cc.kind === 'rejected' && r.pendingCount === 0);

    // Sau mọi mảnh rác, tin hợp lệ vẫn ghép được
    let out: string | null = null;
    for (const p of stagePackets) {
      const fed = r.feed(p);
      if (fed.kind === 'complete') out = fed.json;
    }
    check('T028-valid-after-junk', out === stageJson);
  }

  // Giới hạn tổng ký tự bên nhận (khách gửi tin khổng lồ cho chủ phòng)
  {
    const r = new ChunkReassembler({ now: () => 0, maxTotalChars: NET_CONFIG.CHUNK_MAX_TOTAL_CHARS_FROM_GUEST });
    const huge = JSON.stringify({ type: 'cmd', pad: 'z'.repeat(NET_CONFIG.CHUNK_MAX_TOTAL_CHARS_FROM_GUEST * 2) });
    const pk = splitRelMessage(huge, 3);
    const kinds = pk.map((p) => r.feed(p).kind);
    check(
      'T028-total-cap-rejected',
      pk.length > 1 && kinds.includes('rejected') && !kinds.includes('complete') && r.pendingCount === 0,
      kinds.join(',')
    );
  }

  // Giới hạn số tin ghép dở + hết hạn
  {
    let t = 0;
    const r = new ChunkReassembler({ now: () => t });
    const P = '\u0001C|';
    for (let id = 1; id <= NET_CONFIG.CHUNK_MAX_PENDING; id++) r.feed(`${P}${id}|0|2|{"a":`);
    const over = r.feed(`${P}100|0|2|{"a":`);
    check(
      'T028-max-pending',
      over.kind === 'rejected' && r.pendingCount === NET_CONFIG.CHUNK_MAX_PENDING,
      `${over.kind} pending=${r.pendingCount}`
    );
    t += NET_CONFIG.CHUNK_REASSEMBLY_TIMEOUT_MS + 1;
    const fresh = r.feed(`${P}101|0|2|{"a":`);
    const late = r.feed(`${P}1|1|2|1}`);
    check(
      'T028-timeout-expires',
      fresh.kind === 'pending' && late.kind === 'rejected' && r.pendingCount === 1,
      `${fresh.kind} ${late.kind} pending=${r.pendingCount}`
    );
  }

  // Tích hợp PeerSession: chủ phòng gửi stage_save qua kênh rel giả -> khách ghép & lưu nguyên vẹn
  {
    const host = new PeerSession({ signalingUrl: 'ws://127.0.0.1:8787', playerId: 'p-host', playerName: 'Út Rèn' });
    const guest = new PeerSession({ signalingUrl: 'ws://127.0.0.1:8787', playerId: 'p-guest', playerName: 'Tí Sáo' });
    (host as unknown as { role: string }).role = 'host';
    (guest as unknown as { role: string }).role = 'guest';
    const wire: string[] = [];
    const fakeDc = { readyState: 'open', send: (d: string) => wire.push(d) };
    const hostConn = { peerId: 'p-guest', name: 'Tí Sáo', relDc: fakeDc };
    const guestConn = { peerId: 'p-host', name: 'Út Rèn' };
    let threw = '';
    threw += noThrow(() =>
      (host as unknown as { sendRelToGuest: (c: unknown, m: unknown) => void }).sendRelToGuest(hostConn, stageMsg)
    );
    const g = guest as unknown as {
      handleIncomingRelMessage: (c: unknown, d: unknown) => void;
      lastStageSave: { phase: string; day: number; state: unknown } | null;
    };
    for (const p of wire) threw += noThrow(() => g.handleIncomingRelMessage(guestConn, p));
    const got = g.lastStageSave;
    check(
      'T028-int-stage-save-delivered',
      threw === '' &&
        wire.length >= 2 &&
        allFit(wire) &&
        got !== null &&
        got.phase === st.phase &&
        JSON.stringify(got.state) === JSON.stringify(stageMsg.state),
      `threw=${threw} packets=${wire.length} got=${got !== null}`
    );

    // Mảnh rác gửi tới chủ phòng không làm host ném lỗi
    const h = host as unknown as { handleIncomingRelMessage: (c: unknown, d: unknown) => void };
    const hc = { peerId: 'p-guest', name: 'Tí Sáo' };
    let junkThrew = '';
    for (const junk of ['\u0001C|', '\u0001C|1|0|2|', '\u0001C|1|1|2|}', '\u0001C|a|b|c|d', '\u0001']) {
      junkThrew += noThrow(() => h.handleIncomingRelMessage(hc, junk));
    }
    check('T028-int-junk-chunks-no-throw', junkThrew === '', junkThrew);
    host.destroy();
    guest.destroy();
  }
}

// ============================================================================
// T-045 #2, #12: phép thử không phụ thuộc (bí mật trên mạng) — src/net/secrecyTests.ts
// ============================================================================
{
  const before = passed + failed;
  const t0 = wallClockMs();
  try {
    if (RUN_FAST) secrecy.run(check);
    else secrecy.runLong(check);
  } catch (err) {
    check('suite-secrecyTests', false, `ném lỗi: ${String(err)}`);
  }
  console.log(`  [secrecyTests.ts${RUN_FAST ? '' : ' (dài)'}] ${secrecy.title} — ${passed + failed - before} ca, ${((wallClockMs() - t0) / 1000).toFixed(1)} s`);
}

if (RUN_FAST) await (await import('./audioMeshTests')).runAudioMeshTests(check); // T-029 lưới âm thanh (tech-lead)

const netWallMs = wallClockMs() - startWallMs;
const netCpuMs = cpuTimeMs() - startCpuMs;
console.log(
  `net:test${RUN_FAST ? '' : ' --shard long'} kết thúc — ĐẠT ${passed}/${passed + failed}, THẤT BẠI ${failed} ` +
    `(${(netWallMs / 1000).toFixed(1)} s thật, ${(netCpuMs / 1000).toFixed(1)} s CPU)`
);
console.log(
  `##SHARD ${JSON.stringify({ shard: SHARD ?? 'net', passed, failed, failedNames, wallMs: Math.round(netWallMs), cpuMs: Math.round(netCpuMs) })}`
);
if (failed > 0) throw new Error(`net:test có ${failed} kiểm thử thất bại: ${failedNames.slice(0, 10).join(', ')}`);
