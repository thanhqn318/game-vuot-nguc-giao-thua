import { VOICE_PARAMS } from '../data/voice';
import { VoiceLevel } from '../sim/types';

export interface VoicePrefs {
  F: number;
  W: number;
  N: number;
  sensitivityDb: number;
  pttEnabled: boolean;
  pttKeyDown?: boolean;
  noMicMode: boolean;
  calibrated: boolean;
  noisyRoomWarn: boolean;
  echoForcePtt: boolean;
}

const PREFS_KEY = 'vngt_voice_calib_v1';
const MIC_CALIB_KEY = 'vngt.micCalib';
const EARS_KEY = 'vngt_ears_on_v1';

export function defaultVoicePrefs(): VoicePrefs {
  return {
    F: VOICE_PARAMS.calib.defaultsDbfs.F,
    W: VOICE_PARAMS.calib.defaultsDbfs.W,
    N: VOICE_PARAMS.calib.defaultsDbfs.N,
    sensitivityDb: 0,
    pttEnabled: false,
    noMicMode: false,
    calibrated: false,
    noisyRoomWarn: false,
    echoForcePtt: false,
  };
}

export function loadVoicePrefs(): VoicePrefs {
  const base = defaultVoicePrefs();
  try {
    if (typeof localStorage === 'undefined') return base;
    const raw = localStorage.getItem(PREFS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<VoicePrefs>) : {};
    const calRaw = localStorage.getItem(MIC_CALIB_KEY);
    const cal = calRaw ? (JSON.parse(calRaw) as Partial<{ floorDbfs: number; whisperDbfs: number; normalDbfs: number; pttForcedByEcho: boolean }>) : {};
    return {
      ...base,
      ...parsed,
      F: Number.isFinite(Number(cal.floorDbfs)) ? Number(cal.floorDbfs) : (parsed.F ?? base.F),
      W: Number.isFinite(Number(cal.whisperDbfs)) ? Number(cal.whisperDbfs) : (parsed.W ?? base.W),
      N: Number.isFinite(Number(cal.normalDbfs)) ? Number(cal.normalDbfs) : (parsed.N ?? base.N),
      pttEnabled: parsed.pttEnabled ?? Boolean(cal.pttForcedByEcho),
      sensitivityDb: Math.max(-12, Math.min(12, Number(parsed.sensitivityDb ?? 0) || 0)),
    };
  } catch {
    return base;
  }
}

export function saveVoicePrefs(prefs: VoicePrefs): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const toSave: VoicePrefs = { ...prefs, pttKeyDown: undefined };
    localStorage.setItem(PREFS_KEY, JSON.stringify(toSave));
    localStorage.setItem(
      MIC_CALIB_KEY,
      JSON.stringify({
        floorDbfs: toSave.F,
        whisperDbfs: toSave.W,
        normalDbfs: toSave.N,
        echoDeltaDb: toSave.echoForcePtt ? VOICE_PARAMS.calib.echoDeltaDb + 1 : 0,
        pttForcedByEcho: toSave.echoForcePtt,
        calibratedAtIso: toSave.calibrated ? new Date().toISOString() : null,
      })
    );
  } catch {
    // ignore storage restrictions
  }
}

export function loadEarsOnPref(): boolean {
  try {
    if (typeof localStorage === 'undefined') return true;
    const v = localStorage.getItem(EARS_KEY);
    return v === null ? true : v !== 'false';
  } catch {
    return true;
  }
}

export function saveEarsOnPref(earsOn: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(EARS_KEY, String(earsOn));
  } catch {
    // ignore
  }
}

/**
 * Bộ xử lý dBFS -> VAD -> bậc V0..V3 thuần TS (không chạm WebAudio/DOM),
 * dùng cả trong `MicMeter` thật lẫn kiểm thử tự động / tiêm mock QA.
 */
export class MicLevelProcessor {
  private envDb = -90;
  private liveFloorDb: number;
  private speechMs = 0;
  private duckHoldMs = 0;
  private level: VoiceLevel = 0;
  private pendingTarget: VoiceLevel | null = null;
  private pendingMs = 0;

  constructor(public prefs: VoicePrefs) {
    this.liveFloorDb = prefs.F;
  }

  get smoothedDbfs(): number {
    return this.envDb;
  }

  get effectiveFloorDbfs(): number {
    return this.liveFloorDb;
  }

  get current(): VoiceLevel {
    return this.level;
  }

  reset(): void {
    this.envDb = -90;
    this.liveFloorDb = this.prefs.F;
    this.speechMs = 0;
    this.duckHoldMs = 0;
    this.level = 0;
    this.pendingTarget = null;
    this.pendingMs = 0;
  }

  step(rawDbfs: number, bandRatio: number, dtMs: number, gameAudioDbfs = -90, pttHeld = false): VoiceLevel {
    if (this.prefs.noMicMode || (this.prefs.pttEnabled && !pttHeld)) {
      this.speechMs = 0;
      this.pendingTarget = null;
      this.pendingMs = 0;
      this.level = 0;
      this.envDb = Math.max(-90, rawDbfs);
      return 0;
    }

    const clamped = Math.max(-90, Math.min(0, rawDbfs));
    const tau = clamped > this.envDb ? VOICE_PARAMS.meter.attackMs : VOICE_PARAMS.meter.releaseMs;
    const alpha = Math.min(1, dtMs / Math.max(1, tau));
    this.envDb = this.envDb < -89 ? clamped : this.envDb + (clamped - this.envDb) * alpha;

    if (gameAudioDbfs >= VOICE_PARAMS.duck.thresholdDb) {
      this.duckHoldMs = VOICE_PARAMS.duck.releaseMs;
    } else if (this.duckHoldMs > 0) {
      this.duckHoldMs = Math.max(0, this.duckHoldMs - dtMs);
    }
    const duckRaise = this.duckHoldMs > 0 ? VOICE_PARAMS.duck.raiseDb : 0;

    const isBandVoice = bandRatio >= VOICE_PARAMS.vad.bandRatio;
    const capDb = VOICE_PARAMS.floor.capDb;
    if (this.level === 0 && !isBandVoice && capDb !== null) {
      const floorAlpha = Math.min(1, dtMs / Math.max(1, VOICE_PARAMS.floor.windowMs));
      this.liveFloorDb = this.liveFloorDb + (this.envDb - this.liveFloorDb) * floorAlpha;
      this.liveFloorDb = Math.max(this.prefs.F, Math.min(this.prefs.F + capDb, this.liveFloorDb));
    } else if (this.liveFloorDb < this.prefs.F || (capDb !== null && this.liveFloorDb > this.prefs.F + capDb)) {
      this.liveFloorDb = Math.max(this.prefs.F, capDb !== null ? Math.min(this.prefs.F + capDb, this.liveFloorDb) : this.prefs.F);
    }

    // Tăng độ nhạy (+) hạ ngưỡng để dễ bắt tiếng nhỏ; giảm độ nhạy (-) nâng ngưỡng.
    const F = (capDb !== null ? this.liveFloorDb : this.prefs.F) - this.prefs.sensitivityDb;
    const W = this.prefs.W - this.prefs.sensitivityDb;
    const N = this.prefs.N - this.prefs.sensitivityDb;

    const vadMinDb = Math.max(F + VOICE_PARAMS.vad.minAboveFloorDb, W - VOICE_PARAMS.vad.belowWDb);

    if (this.envDb >= vadMinDb && isBandVoice) {
      this.speechMs = Math.min(5000, this.speechMs + dtMs);
    } else {
      this.speechMs = 0;
    }

    let desired: VoiceLevel = 0;
    if (this.speechMs >= VOICE_PARAMS.vad.minMs) {
      const wThres = W + duckRaise;
      const v3Thres = N + VOICE_PARAMS.level.v3AboveNDb + duckRaise;
      if (this.envDb >= v3Thres) desired = 3;
      else if (this.envDb >= wThres) desired = 2;
      else desired = 1;
    }

    if (desired === this.level) {
      this.pendingTarget = null;
      this.pendingMs = 0;
      return this.level;
    }

    if (this.pendingTarget !== desired) {
      this.pendingTarget = desired;
      this.pendingMs = dtMs;
    } else {
      this.pendingMs += dtMs;
    }

    const needMs =
      desired > this.level
        ? desired === 3
          ? VOICE_PARAMS.level.upMsV3
          : VOICE_PARAMS.level.upMs
        : VOICE_PARAMS.level.downMs;

    if (this.pendingMs >= needMs) {
      this.level = desired;
      this.pendingTarget = null;
      this.pendingMs = 0;
    }

    return this.level;
  }
}

export function medianNumber(nums: number[]): number {
  if (nums.length === 0) return -55;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function finalizeThreeStepCalibration(
  silenceSamples: number[],
  speakSamples: number[],
  echoSamples: number[],
  sensitivityDb = 0
): VoicePrefs {
  const F = silenceSamples.length > 0 ? medianNumber(silenceSamples) : VOICE_PARAMS.calib.defaultsDbfs.F;
  const N = speakSamples.length > 0 ? medianNumber(speakSamples) : VOICE_PARAMS.calib.defaultsDbfs.N;
  const W = Math.max(F + 4, N + VOICE_PARAMS.calib.wFromNDb);
  const E = echoSamples.length > 0 ? medianNumber(echoSamples) : F;
  const noisyRoomWarn = F > VOICE_PARAMS.calib.noisyRoomF;
  const echoForcePtt = E - F > VOICE_PARAMS.calib.echoDeltaDb;
  const base = defaultVoicePrefs();
  return {
    ...base,
    F: Math.round(F * 10) / 10,
    W: Math.round(W * 10) / 10,
    N: Math.round(N * 10) / 10,
    sensitivityDb: Math.max(-12, Math.min(12, sensitivityDb)),
    pttEnabled: echoForcePtt,
    noMicMode: false,
    calibrated: true,
    noisyRoomWarn,
    echoForcePtt,
  };
}
