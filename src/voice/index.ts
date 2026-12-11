import { VoiceTier } from '../config';
import { VOICE_PARAMS } from '../data/voice';
import { VoiceLevel } from '../sim/types';
import {
  loadVoicePrefs,
  MicLevelProcessor,
  saveVoicePrefs,
  VoicePrefs,
} from './micMeter';
import { MicBackend, ProximityVoice } from './proximityVoice';
import { describeMicError } from './micConsent';

export { finalizeThreeStepCalibration, loadVoicePrefs, saveVoicePrefs, loadEarsOnPref, saveEarsOnPref } from './micMeter';
export type { VoicePrefs } from './micMeter';
export {
  computeProximityAudioParams,
  dbToGain,
  gainToDb,
  isContinuousFireworksActive,
  isHaiLoPrivateSilenced,
  isLocalReceivingBlocked,
  isLocalTransmissionBlocked,
} from './proximity';
export type { ProximityAudioParams, ProximityComputeOptions, ProximityMuteReason } from './proximity';
export { ProximityVoice } from './proximityVoice';
export { describeMicError, shouldShowSoloMicPrompt } from './micConsent';
export type { AudioCtxState, MicBackend } from './proximityVoice';

export interface MicTelemetry {
  active: boolean;
  hasMicStream: boolean;
  dbfs: number;
  bandRatio: number;
  level: VoiceLevel;
  prefs: VoicePrefs;
  pttHeld: boolean;
  error: string | null;
}

export interface VoiceModule {
  readonly tier: VoiceTier;
  /** Có đo mic để lính nghe không. */
  readonly metersMic: boolean;
  /** Có truyền giọng trong game không. */
  readonly proximityVoice: boolean;
  /** Mở mic (phải gọi trong sự kiện bấm của người dùng). */
  start(): Promise<void>;
  stop(): void;
  /** Bậc giọng hiện tại của máy này (0–3). */
  currentLevel(): VoiceLevel;
  /** Cập nhật mỗi khung hình (tích hợp game audio level / phím PTT). */
  tick?(dtMs: number, opts?: { pttHeld?: boolean; gameAudioDbfs?: number }): void;
  /** Đọc thông số hiển thị MicMeter trên HUD / Modal hiệu chỉnh. */
  telemetry?(): MicTelemetry;
  /** Đổi cấu hình cục bộ (độ nhạy, PTT, không mic, ngưỡng F/W/N). */
  updatePrefs?(patch: Partial<VoicePrefs>): void;
  /** Tiêm dBFS giả lập (QA/dev). Truyền null để trả về mic thật. */
  setMockDbfs?(dbfs: number | null, bandRatio?: number): void;
  /** Đọc 1 mẫu RMS + bandRatio từ mic đang mở (dùng cho hiệu chỉnh 3 bước). */
  sampleInstant?(): { dbfs: number; bandRatio: number };
}

class NoVoice implements VoiceModule {
  readonly metersMic = false;
  readonly proximityVoice = false;
  constructor(readonly tier: VoiceTier) {}
  async start(): Promise<void> {}
  stop(): void {}
  currentLevel(): VoiceLevel {
    return 0;
  }
}

/**
 * Bậc B (T-010): getUserMedia (autoGainControl:false) → thông dải 300–3400 Hz → RMS mỗi 25 ms → VAD → V0..V3.
 * Không gửi âm thanh ra mạng (GDD §5.8.15).
 */
export class MicMeter implements VoiceModule, MicBackend {
  readonly metersMic = true;
  readonly proximityVoice = false;

  private prefs: VoicePrefs;
  private processor: MicLevelProcessor;
  private ctx: AudioContext | null = null;
  private ownsCtx = true;
  private stream: MediaStream | null = null;
  private srcNode: MediaStreamAudioSourceNode | null = null;
  private hpNode: BiquadFilterNode | null = null;
  private lpNode: BiquadFilterNode | null = null;
  private rawAnalyser: AnalyserNode | null = null;
  private bandAnalyser: AnalyserNode | null = null;
  private rawBuf: Float32Array<ArrayBuffer> | null = null;
  private bandBuf: Float32Array<ArrayBuffer> | null = null;
  private accumMs = 0;
  private active = false;
  private pttHeld = false;
  private lastBandRatio = 1;
  private mockDbfs: number | null = null;
  private mockBandRatio = 0.85;
  private error: string | null = null;

  constructor(readonly tier: VoiceTier = 'B') {
    this.prefs = loadVoicePrefs();
    this.processor = new MicLevelProcessor(this.prefs);
  }

  getAudioContext(): AudioContext | null {
    return this.ctx;
  }

  setAudioContext(ctx: AudioContext): void {
    if (this.ctx === ctx) return;
    if (this.ctx && this.ownsCtx) {
      void this.ctx.close();
    }
    this.ctx = ctx;
    this.ownsCtx = false;
  }

  getStream(): MediaStream | null {
    return this.stream;
  }

  setTrackEnabled(enabled: boolean): void {
    if (!this.stream) return;
    for (const t of this.stream.getAudioTracks()) {
      t.enabled = enabled;
    }
  }

  async start(): Promise<void> {
    if (this.prefs.noMicMode) {
      this.active = false;
      return;
    }
    if (this.stream && this.ctx && this.srcNode) {
      if ((this.ctx.state as string) === 'suspended') await this.ctx.resume();
      this.active = true;
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.error = 'trình duyệt không hỗ trợ micro.';
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          autoGainControl: false,
          noiseSuppression: true,
          echoCancellation: true,
          channelCount: 1,
        },
      });
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();
        this.ownsCtx = true;
      } else if ((this.ctx.state as string) === 'suspended') {
        await this.ctx.resume();
      }
      this.srcNode = this.ctx.createMediaStreamSource(this.stream);

      this.hpNode = this.ctx.createBiquadFilter();
      this.hpNode.type = 'highpass';
      this.hpNode.frequency.value = VOICE_PARAMS.meter.bandHz[0];

      this.lpNode = this.ctx.createBiquadFilter();
      this.lpNode.type = 'lowpass';
      this.lpNode.frequency.value = VOICE_PARAMS.meter.bandHz[1];

      this.rawAnalyser = this.ctx.createAnalyser();
      this.rawAnalyser.fftSize = 1024;
      this.bandAnalyser = this.ctx.createAnalyser();
      this.bandAnalyser.fftSize = 1024;

      this.srcNode.connect(this.rawAnalyser);
      this.srcNode.connect(this.hpNode);
      this.hpNode.connect(this.lpNode);
      this.lpNode.connect(this.bandAnalyser);

      this.rawBuf = new Float32Array(new ArrayBuffer(this.rawAnalyser.fftSize * 4));
      this.bandBuf = new Float32Array(new ArrayBuffer(this.bandAnalyser.fftSize * 4));
      this.active = true;
      this.error = null;
    } catch (err) {
      this.error = describeMicError(err);
      this.active = false;
    }
  }

  stop(): void {
    this.active = false;
    this.processor.reset();
    try {
      this.srcNode?.disconnect();
      this.hpNode?.disconnect();
      this.lpNode?.disconnect();
      this.rawAnalyser?.disconnect();
      this.bandAnalyser?.disconnect();
    } catch {
      // ignore disconnect errors
    }
    this.srcNode = null;
    this.hpNode = null;
    this.lpNode = null;
    if (this.stream) {
      for (const t of this.stream.getTracks()) t.stop();
      this.stream = null;
    }
    if (this.ctx) {
      if (this.ownsCtx) void this.ctx.close();
      this.ctx = null;
    }
    this.ownsCtx = true;
    this.rawAnalyser = null;
    this.bandAnalyser = null;
  }

  sampleInstant(): { dbfs: number; bandRatio: number } {
    if (this.mockDbfs !== null) {
      return { dbfs: this.mockDbfs, bandRatio: this.mockBandRatio };
    }
    if (!this.rawAnalyser || !this.bandAnalyser || !this.rawBuf || !this.bandBuf) {
      return { dbfs: -90, bandRatio: 0 };
    }
    this.rawAnalyser.getFloatTimeDomainData(this.rawBuf);
    this.bandAnalyser.getFloatTimeDomainData(this.bandBuf);

    let sumRaw = 0;
    for (let i = 0; i < this.rawBuf.length; i++) sumRaw += this.rawBuf[i] * this.rawBuf[i];
    let sumBand = 0;
    for (let i = 0; i < this.bandBuf.length; i++) sumBand += this.bandBuf[i] * this.bandBuf[i];

    const rmsBand = Math.sqrt(sumBand / this.bandBuf.length);
    const dbfs = rmsBand > 1e-6 ? Math.max(-90, 20 * Math.log10(rmsBand)) : -90;
    const bandRatio = sumRaw > 1e-9 ? Math.min(1, sumBand / sumRaw) : 0;
    return { dbfs, bandRatio };
  }

  tick(dtMs: number, opts?: { pttHeld?: boolean; gameAudioDbfs?: number }): void {
    this.pttHeld = Boolean(opts?.pttHeld);
    this.accumMs += dtMs;
    const frameMs = VOICE_PARAMS.meter.frameMs;
    while (this.accumMs >= frameMs) {
      this.accumMs -= frameMs;
      if (this.mockDbfs === null && !this.active) {
        this.processor.step(-90, 0, frameMs, opts?.gameAudioDbfs ?? -90, this.pttHeld);
        continue;
      }
      const { dbfs, bandRatio } = this.sampleInstant();
      this.lastBandRatio = bandRatio;
      this.processor.step(dbfs, bandRatio, frameMs, opts?.gameAudioDbfs ?? -90, this.pttHeld);
    }
  }

  currentLevel(): VoiceLevel {
    return this.processor.current;
  }

  updatePrefs(patch: Partial<VoicePrefs>): void {
    this.prefs = { ...this.prefs, ...patch };
    this.processor.prefs = this.prefs;
    saveVoicePrefs(this.prefs);
  }

  setMockDbfs(dbfs: number | null, bandRatio = 0.85): void {
    this.mockDbfs = dbfs;
    this.mockBandRatio = bandRatio;
  }

  telemetry(): MicTelemetry {
    return {
      active: this.active || this.mockDbfs !== null,
      hasMicStream: Boolean(this.stream),
      dbfs: this.processor.smoothedDbfs,
      bandRatio: this.lastBandRatio,
      level: this.processor.current,
      prefs: { ...this.prefs },
      pttHeld: this.pttHeld,
      error: this.error,
    };
  }
}

export function createVoiceModule(tier: VoiceTier): VoiceModule {
  switch (tier) {
    case 'A':
      return new ProximityVoice(new MicMeter('A'));
    case 'B':
      return new MicMeter('B');
    case 'C':
    default:
      return new NoVoice('C');
  }
}
