import { SimSession } from '../sim/session';
import { cloneState, createM1InitialState, NewGameParams } from '../sim/state';
import { HeldInput } from '../sim/types';
import {
  applySnapshotToLocalState,
  buildPrivatePlayerInfo,
  buildPublicSnapshot,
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
} from './index';

let passed = 0;
let failed = 0;

function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
  } else {
    failed++;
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
{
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
{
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
{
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

console.log(`net:test kết thúc — ĐẠT ${passed}/${passed + failed}, THẤT BẠI ${failed}`);
if (failed > 0) throw new Error(`net:test có ${failed} kiểm thử thất bại.`);
