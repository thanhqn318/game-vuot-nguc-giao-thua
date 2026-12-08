import { VOICE_PARAMS } from '../data/voice';
import { countObstaclesOnRay, findZoneAtPx, getLevel, RayObstacles, TILE } from '../sim/level';
import { effectivePlayerVoiceLevel } from '../sim/stealth';
import { ActorId, GameState, PlayerId, Vec2, VoiceLevel } from '../sim/types';
import { getMaskReductionAt } from '../sim/zones';

export type ProximityMuteReason =
  | 'self'
  | 'paused'
  | 'local_mute'
  | 'no_actor'
  | 'hai_lo_private'
  | 'caught_night30'
  | 'speaker_muted'
  | 'cellar'
  | 'stone_walls'
  | 'obstacle_db'
  | 'distance';

export interface ProximityComputeOptions {
  /** Ngưỡng nói thường N (dBFS) đã hiệu chỉnh của người nói. Mặc định `VOICE_PARAMS.calib.defaultsDbfs.N`. */
  speakerNDbfs?: number;
  /** Ghi đè mức V0..V3 của người nói (nếu không truyền sẽ đọc từ `state.players[speakerPlayerId]`). */
  speakerVoiceLevel?: VoiceLevel;
  /** Trò chơi đang Tạm nghỉ (Esc). */
  paused?: boolean;
  /** Người nghe bấm "Tắt tiếng [tên]" cục bộ với người nói này. */
  localMuted?: boolean;
  /** Vòng Hội ý H1/H5 (3 ô) đang bật (H3 không có vòng). */
  meetingH1H5Active?: boolean;
  /** Nhân vật mà người nghe đang theo dõi camera khi bị bắt Đêm 30. */
  listenerSpectateActorId?: ActorId | null;
  /** Kênh ngoài lề phòng chờ (nghe 100%, bỏ qua suy hao khoảng cách/vật cản). */
  externalCallLobby?: boolean;
}

export interface ProximityAudioParams {
  muted: boolean;
  muteReason: ProximityMuteReason | null;
  dTiles: number;
  dxTiles: number;
  obstacles: RayObstacles;
  distDb: number;
  wallDb: number;
  fireworksOn: boolean;
  fireworksPenaltyDb: number;
  normDb: number;
  normGain: number;
  proxDb: number;
  proxGain: number;
  lowpassHz: number;
  pan: number;
  effectiveSpeakerPos: Vec2 | null;
  effectiveListenerPos: Vec2 | null;
  /** Đạt ngưỡng nghe rõ `>= -12 dB` phía người nghe (dùng cho sáng chân dung & số đo ván 2 người). */
  audibleAtMinus12Db: boolean;
}

const ZERO_OBSTACLES: RayObstacles = { stone: 0, bars: 0, wood: 0 };
const CLEAR_LOWPASS_HZ = 20000;
const H1_H5_RING_TILES = 3;

export function dbToGain(db: number): number {
  if (!Number.isFinite(db)) return 0;
  return Math.pow(10, db / 20);
}

export function gainToDb(gain: number): number {
  if (gain <= 1e-6) return -Infinity;
  return 20 * Math.log10(gain);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Cảnh riêng Hai Lò 17:30 đang khóa mic & tai của chính `originalOwner.hai_lo` (25 s). */
export function isHaiLoPrivateSilenced(state: GameState, playerId: PlayerId): boolean {
  const hp = state.haiLoPrivate;
  if (!hp.triggered) return false;
  if (!hp.modalOpen && hp.bannerRemainingMs <= 0) return false;
  const owner = state.originalOwner.hai_lo ?? hp.ownerPlayerId;
  return owner !== null && owner === playerId;
}

/** Đang trong khoảng pháo nổ liền Đêm 30 (tầm nới 20 ô + phạt V1/V2 ngoài 3 ô). */
export function isContinuousFireworksActive(state: GameState): boolean {
  if (state.phase !== 'night30_m1') return false;
  return getMaskReductionAt(state, 0, 0) >= VOICE_PARAMS.ceiling.maxShownFireworks;
}

/** Kiểm tra máy cục bộ có phải tắt đường gửi giọng (track.enabled = false, V0) không. */
export function isLocalTransmissionBlocked(
  state: GameState,
  localPlayerId: PlayerId,
  opts?: Pick<ProximityComputeOptions, 'paused' | 'externalCallLobby'>
): boolean {
  if (opts?.paused) return true;
  if (opts?.externalCallLobby) return false;
  if (isHaiLoPrivateSilenced(state, localPlayerId)) return true;
  const player = state.players[localPlayerId];
  if (!player) return true;
  if (player.mutedUntilPhaseEnd) return true;
  if (!player.actorId) return true;
  const actor = state.actors[player.actorId];
  if (!actor || actor.caughtNight30) return true;
  return false;
}

/** Kiểm tra máy cục bộ có phải tắt đường nghe toàn bộ (`masterVoiceGain = 0`) không. */
export function isLocalReceivingBlocked(
  state: GameState,
  localPlayerId: PlayerId,
  opts?: Pick<ProximityComputeOptions, 'paused' | 'externalCallLobby'>
): boolean {
  if (opts?.paused) return true;
  if (opts?.externalCallLobby) return false;
  return isHaiLoPrivateSilenced(state, localPlayerId);
}

function mutedResult(
  reason: ProximityMuteReason,
  opts: Partial<ProximityAudioParams> = {}
): ProximityAudioParams {
  return {
    muted: true,
    muteReason: reason,
    dTiles: opts.dTiles ?? 0,
    dxTiles: opts.dxTiles ?? 0,
    obstacles: opts.obstacles ?? { ...ZERO_OBSTACLES },
    distDb: opts.distDb ?? -Infinity,
    wallDb: opts.wallDb ?? 0,
    fireworksOn: opts.fireworksOn ?? false,
    fireworksPenaltyDb: opts.fireworksPenaltyDb ?? 0,
    normDb: opts.normDb ?? 0,
    normGain: opts.normGain ?? 1,
    proxDb: -Infinity,
    proxGain: 0,
    lowpassHz: opts.lowpassHz ?? CLEAR_LOWPASS_HZ,
    pan: opts.pan ?? 0,
    effectiveSpeakerPos: opts.effectiveSpeakerPos ?? null,
    effectiveListenerPos: opts.effectiveListenerPos ?? null,
    audibleAtMinus12Db: false,
  };
}

function resolveListenerActor(
  state: GameState,
  listenerPlayerId: PlayerId,
  spectateActorId?: ActorId | null
) {
  const listenerPlayer = state.players[listenerPlayerId];
  const ownActor = listenerPlayer?.actorId ? state.actors[listenerPlayer.actorId] : undefined;
  if (ownActor && !ownActor.caughtNight30) return ownActor;

  // Bị bắt Đêm 30: nghe từ vị trí camera đồng đội đang xem
  if (spectateActorId) {
    const spec = state.actors[spectateActorId];
    if (spec && !spec.caughtNight30) return spec;
  }
  if (ownActor?.caughtNight30) {
    for (const p of Object.values(state.players)) {
      if (p.id === listenerPlayerId || !p.actorId) continue;
      const candidate = state.actors[p.actorId];
      if (candidate && !candidate.caughtNight30) return candidate;
    }
    for (const candidate of Object.values(state.actors)) {
      if (!candidate.caughtNight30) return candidate;
    }
    return ownActor;
  }
  return undefined;
}

/**
 * Hàm thuần tính tham số âm thanh khoảng cách + vật cản + chuẩn hóa + trạng thái đặc biệt
 * cho cặp `(speakerPlayerId → listenerPlayerId)` theo `VOICE_PARAMS` và GDD §5.8.4 / §5.8.8.
 */
export function computeProximityAudioParams(
  state: GameState,
  speakerPlayerId: PlayerId,
  listenerPlayerId: PlayerId,
  opts: ProximityComputeOptions = {}
): ProximityAudioParams {
  if (speakerPlayerId === listenerPlayerId) return mutedResult('self');
  if (opts.paused) return mutedResult('paused');
  if (opts.localMuted) return mutedResult('local_mute');

  const speakerPlayer = state.players[speakerPlayerId];
  const speakerActor = speakerPlayer?.actorId ? state.actors[speakerPlayer.actorId] : undefined;
  const listenerActor = resolveListenerActor(state, listenerPlayerId, opts.listenerSpectateActorId);

  if (!speakerPlayer || !speakerActor || !listenerActor) {
    return mutedResult('no_actor');
  }

  const speakerPos: Vec2 = { x: speakerActor.x, y: speakerActor.y };
  const listenerPos: Vec2 = { x: listenerActor.x, y: listenerActor.y };
  const dxTiles = (speakerPos.x - listenerPos.x) / TILE;
  const dTiles = Math.hypot(speakerPos.x - listenerPos.x, speakerPos.y - listenerPos.y) / TILE;
  const pan = clamp(dxTiles / VOICE_PARAMS.prox.muteTiles, -1, 1) * VOICE_PARAMS.prox.panMax;

  const speakerLevel: VoiceLevel = opts.speakerVoiceLevel ?? effectivePlayerVoiceLevel(speakerPlayer);
  const speakerNDbfs = opts.speakerNDbfs ?? VOICE_PARAMS.calib.defaultsDbfs.N;
  const rawNormDb = VOICE_PARAMS.prox.normTargetDbfs - speakerNDbfs;
  const clampedNormDb = clamp(rawNormDb, -VOICE_PARAMS.prox.normClampDb, VOICE_PARAMS.prox.normClampDb);
  const v1BoostDb = speakerLevel === 1 ? VOICE_PARAMS.prox.v1BoostDb : 0;
  const normDb = clampedNormDb + v1BoostDb;
  const normGain = dbToGain(normDb);

  if (opts.externalCallLobby) {
    return {
      muted: false,
      muteReason: null,
      dTiles,
      dxTiles,
      obstacles: { ...ZERO_OBSTACLES },
      distDb: 0,
      wallDb: 0,
      fireworksOn: false,
      fireworksPenaltyDb: 0,
      normDb,
      normGain,
      proxDb: 0,
      proxGain: 1,
      lowpassHz: CLEAR_LOWPASS_HZ,
      pan: 0,
      effectiveSpeakerPos: speakerPos,
      effectiveListenerPos: listenerPos,
      audibleAtMinus12Db: true,
    };
  }

  if (isHaiLoPrivateSilenced(state, speakerPlayerId) || isHaiLoPrivateSilenced(state, listenerPlayerId)) {
    return mutedResult('hai_lo_private', {
      dTiles,
      dxTiles,
      normDb,
      normGain,
      pan,
      effectiveSpeakerPos: speakerPos,
      effectiveListenerPos: listenerPos,
    });
  }

  if (speakerActor.caughtNight30) {
    return mutedResult('caught_night30', {
      dTiles,
      dxTiles,
      normDb,
      normGain,
      pan,
      effectiveSpeakerPos: speakerPos,
      effectiveListenerPos: listenerPos,
    });
  }

  if (speakerPlayer.mutedUntilPhaseEnd) {
    return mutedResult('speaker_muted', {
      dTiles,
      dxTiles,
      normDb,
      normGain,
      pan,
      effectiveSpeakerPos: speakerPos,
      effectiveListenerPos: listenerPos,
    });
  }

  const level = getLevel(state.levelId);
  const fireworksOn = isContinuousFireworksActive(state);
  const speakerCellar = speakerActor.inCellar;
  const listenerCellar = listenerActor.inCellar;

  // Biệt giam hầm: chỉ nghe qua 1 tường đá chung sang Buồng nam (mượn AI thì vị trí là AI ngoài hầm nên inCellar=false)
  let obstacles: RayObstacles;
  if (speakerCellar !== listenerCellar) {
    const otherPos = speakerCellar ? listenerPos : speakerPos;
    const otherZone = findZoneAtPx(level, otherPos.x, otherPos.y);
    if (otherZone?.id !== 'buong_nam') {
      return mutedResult('cellar', {
        dTiles,
        dxTiles,
        fireworksOn,
        normDb,
        normGain,
        pan,
        effectiveSpeakerPos: speakerPos,
        effectiveListenerPos: listenerPos,
      });
    }
    obstacles = { stone: 1, bars: 0, wood: 0 };
  } else {
    obstacles = countObstaclesOnRay(level, state, speakerPos.x, speakerPos.y, listenerPos.x, listenerPos.y);
  }

  // Hội ý H1 / H5 (vòng 3 ô): nghe 0 dB, bỏ qua suy hao khoảng cách/vật cản. H3 không có vòng.
  const inH1H5Ring =
    Boolean(opts.meetingH1H5Active) &&
    !state.h3Active &&
    !state.h3State.active &&
    !speakerCellar &&
    !listenerCellar &&
    dTiles <= H1_H5_RING_TILES;

  if (inH1H5Ring) {
    return {
      muted: false,
      muteReason: null,
      dTiles,
      dxTiles,
      obstacles,
      distDb: 0,
      wallDb: 0,
      fireworksOn,
      fireworksPenaltyDb: 0,
      normDb,
      normGain,
      proxDb: 0,
      proxGain: 1,
      lowpassHz: CLEAR_LOWPASS_HZ,
      pan,
      effectiveSpeakerPos: speakerPos,
      effectiveListenerPos: listenerPos,
      audibleAtMinus12Db: true,
    };
  }

  if (obstacles.stone >= VOICE_PARAMS.obstacle.muteStoneWalls) {
    return mutedResult('stone_walls', {
      dTiles,
      dxTiles,
      obstacles,
      fireworksOn,
      normDb,
      normGain,
      lowpassHz: VOICE_PARAMS.obstacle.stone.lowpassHz,
      pan,
      effectiveSpeakerPos: speakerPos,
      effectiveListenerPos: listenerPos,
    });
  }

  const wallDb =
    obstacles.stone * VOICE_PARAMS.obstacle.stone.db +
    obstacles.bars * VOICE_PARAMS.obstacle.bars.db +
    obstacles.wood * VOICE_PARAMS.obstacle.wood.db;

  let lowpassHz = CLEAR_LOWPASS_HZ;
  if (obstacles.stone >= 1) lowpassHz = Math.min(lowpassHz, VOICE_PARAMS.obstacle.stone.lowpassHz);
  if (obstacles.bars >= 1) lowpassHz = Math.min(lowpassHz, VOICE_PARAMS.obstacle.bars.lowpassHz);
  if (obstacles.wood >= 1) lowpassHz = Math.min(lowpassHz, VOICE_PARAMS.obstacle.wood.lowpassHz);

  if (Math.abs(wallDb) >= VOICE_PARAMS.obstacle.muteDb) {
    return mutedResult('obstacle_db', {
      dTiles,
      dxTiles,
      obstacles,
      wallDb,
      fireworksOn,
      normDb,
      normGain,
      lowpassHz,
      pan,
      effectiveSpeakerPos: speakerPos,
      effectiveListenerPos: listenerPos,
    });
  }

  const maxRange = fireworksOn ? VOICE_PARAMS.prox.fireworksTiles : VOICE_PARAMS.prox.muteTiles;
  if (dTiles > maxRange) {
    return mutedResult('distance', {
      dTiles,
      dxTiles,
      obstacles,
      wallDb,
      fireworksOn,
      normDb,
      normGain,
      lowpassHz,
      pan,
      effectiveSpeakerPos: speakerPos,
      effectiveListenerPos: listenerPos,
    });
  }

  let distGain = 1;
  let distDb = 0;
  if (dTiles > VOICE_PARAMS.prox.fullTiles) {
    if (fireworksOn || dTiles <= VOICE_PARAMS.prox.fadeStart) {
      distDb = -VOICE_PARAMS.prox.dropPerDoublingDb * Math.log2(dTiles / VOICE_PARAMS.prox.fullTiles);
      distGain = dbToGain(distDb);
    } else {
      const fadeStartDb =
        -VOICE_PARAMS.prox.dropPerDoublingDb *
        Math.log2(VOICE_PARAMS.prox.fadeStart / VOICE_PARAMS.prox.fullTiles);
      const fadeStartGain = dbToGain(fadeStartDb);
      const span = Math.max(1e-6, VOICE_PARAMS.prox.muteTiles - VOICE_PARAMS.prox.fadeStart);
      const t = (dTiles - VOICE_PARAMS.prox.fadeStart) / span;
      distGain = fadeStartGain * Math.max(0, 1 - t);
      distDb = gainToDb(distGain);
    }
  }

  let fireworksPenaltyDb = 0;
  if (fireworksOn && dTiles > VOICE_PARAMS.fireworks.nearTiles) {
    if (speakerLevel >= 3) fireworksPenaltyDb = 0;
    else if (speakerLevel === 2) fireworksPenaltyDb = VOICE_PARAMS.fireworks.v2Db;
    else fireworksPenaltyDb = VOICE_PARAMS.fireworks.v1Db;
  }

  const proxGain = distGain * dbToGain(wallDb) * dbToGain(fireworksPenaltyDb);
  if (proxGain <= 1e-6) {
    return mutedResult('distance', {
      dTiles,
      dxTiles,
      obstacles,
      distDb,
      wallDb,
      fireworksOn,
      fireworksPenaltyDb,
      normDb,
      normGain,
      lowpassHz,
      pan,
      effectiveSpeakerPos: speakerPos,
      effectiveListenerPos: listenerPos,
    });
  }

  const proxDb = gainToDb(proxGain);
  return {
    muted: false,
    muteReason: null,
    dTiles,
    dxTiles,
    obstacles,
    distDb,
    wallDb,
    fireworksOn,
    fireworksPenaltyDb,
    normDb,
    normGain,
    proxDb,
    proxGain,
    lowpassHz,
    pan,
    effectiveSpeakerPos: speakerPos,
    effectiveListenerPos: listenerPos,
    audibleAtMinus12Db: proxDb >= -12 - 1e-6,
  };
}
