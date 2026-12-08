import { VoiceTier } from '../config';
import { loadSettings } from '../data/settings';
import { VOICE_PARAMS } from '../data/voice';
import { GameState, PlayerId, VoiceLevel } from '../sim/types';
import { MicTelemetry, VoiceModule } from './index';
import { VoicePrefs } from './micMeter';
import {
  computeProximityAudioParams,
  dbToGain,
  isLocalReceivingBlocked,
  isLocalTransmissionBlocked,
  ProximityAudioParams,
  ProximityComputeOptions,
} from './proximity';

export interface MicBackend extends VoiceModule {
  getAudioContext(): AudioContext | null;
  setAudioContext(ctx: AudioContext): void;
  getStream(): MediaStream | null;
  setTrackEnabled(enabled: boolean): void;
  telemetry(): MicTelemetry;
}

interface RemotePeerGraph {
  peerId: PlayerId;
  stream: MediaStream;
  audioEl: HTMLAudioElement | null;
  source: MediaStreamAudioSourceNode;
  normGain: GainNode;
  lowpass: BiquadFilterNode;
  proxGain: GainNode;
  panner: StereoPannerNode;
  compressor: DynamicsCompressorNode;
}

export type AudioCtxState = AudioContextState | 'interrupted';

const CEILING_CURVE_SAMPLES = 2049;

/**
 * Tạo bảng WaveShaper đối xứng kẹp cứng biên độ tại `<= ceilingLinear` (-3 dBFS),
 * tuyến tính 100% dưới ngưỡng để không biến dạng giọng thường.
 */
function buildCeilingCurve(ceilingLinear: number): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(CEILING_CURVE_SAMPLES * 4));
  const mid = (CEILING_CURVE_SAMPLES - 1) / 2;
  for (let i = 0; i < CEILING_CURVE_SAMPLES; i++) {
    const x = (i - mid) / mid;
    if (x > ceilingLinear) curve[i] = ceilingLinear;
    else if (x < -ceilingLinear) curve[i] = -ceilingLinear;
    else curve[i] = x;
  }
  return curve;
}

/**
 * Bậc A (T-011): Bọc `MicMeter` đo giọng cho lính + xử lý âm thanh WebRTC full-mesh
 * theo khoảng cách, vật cản qua `countObstaclesOnRay`, pan, nén -18 dBFS 12:1 và trần <= -3 dBFS.
 */
export class ProximityVoice implements VoiceModule {
  readonly tier: VoiceTier;
  readonly metersMic: boolean;
  readonly proximityVoice = true;

  private ctx: AudioContext | null = null;
  private ownsCtx = false;
  private outputNode: AudioNode | null = null;
  private ceilingLimiter: WaveShaperNode | null = null;
  private masterVoiceGain: GainNode | null = null;
  private stateChangeHandler: (() => void) | null = null;
  private stateListeners = new Set<(state: AudioCtxState) => void>();

  private peers = new Map<PlayerId, RemotePeerGraph>();
  private pendingStreams = new Map<PlayerId, MediaStream>();
  private localMutedPeers = new Set<PlayerId>();
  private peerCalibrationN = new Map<PlayerId, number>();
  private lastParams = new Map<PlayerId, ProximityAudioParams>();

  private extraOutboundTracks = new Set<MediaStreamTrack>();
  private manualTransmissionBlocked = false;
  private stateTransmissionBlocked = false;
  private paused = false;

  private lastSpatial: {
    state: GameState;
    localPlayerId: PlayerId;
    opts?: ProximityComputeOptions;
  } | null = null;
  private spatialAccumMs = 0;

  constructor(private readonly mic: MicBackend) {
    this.tier = mic.tier;
    this.metersMic = mic.metersMic;
  }

  /** Chia sẻ chung một AudioContext (ví dụ `Phaser.Sound.WebAudioSoundManager.context`). */
  setAudioContext(ctx: AudioContext, destination?: AudioNode): void {
    if (this.ctx === ctx) {
      if (destination) this.outputNode = destination;
      return;
    }
    this.teardownBus();
    this.ctx = ctx;
    this.ownsCtx = false;
    this.outputNode = destination ?? ctx.destination;
    this.mic.setAudioContext(ctx);
    this.ensureBus();
    this.flushPendingStreams();
  }

  getAudioContext(): AudioContext | null {
    return this.ctx ?? this.mic.getAudioContext();
  }

  audioState(): AudioCtxState | null {
    const ctx = this.getAudioContext();
    return ctx ? (ctx.state as AudioCtxState) : null;
  }

  onAudioStateChange(listener: (state: AudioCtxState) => void): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  async resumeAudio(): Promise<void> {
    const ctx = this.getAudioContext();
    if (!ctx) return;
    if ((ctx.state as string) === 'suspended' || (ctx.state as string) === 'interrupted') {
      try {
        await ctx.resume();
      } catch {
        // Sẽ thử lại khi người dùng bấm nút "Bật lại âm thanh"
      }
    }
  }

  async start(): Promise<void> {
    if (this.ctx) {
      this.mic.setAudioContext(this.ctx);
    }
    await this.mic.start();
    const micCtx = this.mic.getAudioContext();
    if (!this.ctx && micCtx) {
      this.ctx = micCtx;
      this.ownsCtx = false; // MicMeter quản lý vòng đời ctx này
      this.outputNode = micCtx.destination;
    }
    this.ensureBus();
    await this.resumeAudio();
    this.flushPendingStreams();
    this.applyTransmissionBlockToTracks();
  }

  stop(): void {
    for (const peerId of [...this.peers.keys()]) {
      this.detachRemoteStream(peerId);
    }
    this.pendingStreams.clear();
    this.lastParams.clear();
    this.extraOutboundTracks.clear();
    this.lastSpatial = null;
    this.spatialAccumMs = 0;
    this.manualTransmissionBlocked = false;
    this.stateTransmissionBlocked = false;
    this.paused = false;

    this.teardownBus();
    if (this.ctx && this.ownsCtx) {
      void this.ctx.close();
    }
    this.ctx = null;
    this.ownsCtx = false;
    this.outputNode = null;
    this.mic.stop();
  }

  currentLevel(): VoiceLevel {
    if (this.isTransmissionBlocked()) return 0;
    return this.mic.currentLevel();
  }

  tick(dtMs: number, opts?: { pttHeld?: boolean; gameAudioDbfs?: number }): void {
    this.mic.tick?.(dtMs, opts);
    if (!this.lastSpatial) return;
    const intervalMs = 1000 / VOICE_PARAMS.prox.updateHz;
    this.spatialAccumMs += dtMs;
    if (this.spatialAccumMs >= intervalMs) {
      this.spatialAccumMs %= intervalMs;
      this.applySpatial(this.lastSpatial.state, this.lastSpatial.localPlayerId, this.lastSpatial.opts);
    }
  }

  telemetry(): MicTelemetry {
    const t = this.mic.telemetry();
    return {
      ...t,
      level: this.isTransmissionBlocked() ? 0 : t.level,
    };
  }

  updatePrefs(patch: Partial<VoicePrefs>): void {
    this.mic.updatePrefs?.(patch);
  }

  setMockDbfs(dbfs: number | null, bandRatio?: number): void {
    this.mic.setMockDbfs?.(dbfs, bandRatio);
  }

  sampleInstant(): { dbfs: number; bandRatio: number } {
    return this.mic.sampleInstant?.() ?? { dbfs: -90, bandRatio: 0 };
  }

  getLocalStream(): MediaStream | null {
    return this.mic.getStream();
  }

  /** Đăng ký thêm track WebRTC outbound (nếu caller clone stream) để cắt cứng khi blocked. */
  registerOutboundTrack(track: MediaStreamTrack): void {
    this.extraOutboundTracks.add(track);
    track.enabled = !this.isTransmissionBlocked();
  }

  unregisterOutboundTrack(track: MediaStreamTrack): void {
    this.extraOutboundTracks.delete(track);
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.lastSpatial) {
      this.applySpatial(this.lastSpatial.state, this.lastSpatial.localPlayerId, {
        ...this.lastSpatial.opts,
        paused,
      });
    } else {
      this.applyTransmissionBlockToTracks();
      this.setMasterGain(paused ? 0 : 1);
    }
  }

  setPeerCalibrationN(peerId: PlayerId, nDbfs: number): void {
    this.peerCalibrationN.set(peerId, nDbfs);
  }

  attachRemoteStream(peerId: PlayerId, stream: MediaStream): void {
    const existing = this.peers.get(peerId);
    if (existing && existing.stream === stream) return;
    if (existing) this.detachRemoteStream(peerId);

    const ctx = this.ensureAudioContext();
    if (!ctx) {
      this.pendingStreams.set(peerId, stream);
      return;
    }
    this.ensureBus();
    this.connectRemotePeer(peerId, stream, ctx);
  }

  detachRemoteStream(peerId: PlayerId): void {
    this.pendingStreams.delete(peerId);
    this.lastParams.delete(peerId);
    const peer = this.peers.get(peerId);
    if (!peer) return;
    this.peers.delete(peerId);

    try {
      peer.source.disconnect();
      peer.normGain.disconnect();
      peer.lowpass.disconnect();
      peer.proxGain.disconnect();
      peer.panner.disconnect();
      peer.compressor.disconnect();
    } catch {
      // ignore disconnect errors on torn-down context
    }

    if (peer.audioEl) {
      peer.audioEl.pause();
      peer.audioEl.srcObject = null;
      peer.audioEl.remove();
    }
  }

  setPeerLocalMute(peerId: PlayerId, muted: boolean): void {
    if (muted) this.localMutedPeers.add(peerId);
    else this.localMutedPeers.delete(peerId);

    const peer = this.peers.get(peerId);
    if (peer && this.ctx) {
      const targetGain = muted ? 0 : (this.lastParams.get(peerId)?.proxGain ?? 1);
      this.smoothParam(peer.proxGain.gain, targetGain);
    }
  }

  setLocalTransmissionBlocked(blocked: boolean): void {
    this.manualTransmissionBlocked = blocked;
    this.applyTransmissionBlockToTracks();
  }

  isTransmissionBlocked(): boolean {
    return this.manualTransmissionBlocked || this.stateTransmissionBlocked || this.paused;
  }

  updateSpatial(
    state: GameState,
    localPlayerId: PlayerId,
    opts?: ProximityComputeOptions
  ): void {
    this.lastSpatial = { state, localPlayerId, opts };
    this.spatialAccumMs = 0;
    this.applySpatial(state, localPlayerId, opts);
  }

  getPeerAudioParams(peerId: PlayerId): ProximityAudioParams | undefined {
    return this.lastParams.get(peerId);
  }

  isPeerAudibleAtMinus12Db(peerId: PlayerId): boolean {
    return Boolean(this.lastParams.get(peerId)?.audibleAtMinus12Db);
  }

  private applySpatial(
    state: GameState,
    localPlayerId: PlayerId,
    opts?: ProximityComputeOptions
  ): void {
    const mergedOpts: ProximityComputeOptions = {
      ...opts,
      paused: opts?.paused ?? this.paused,
    };

    this.stateTransmissionBlocked = isLocalTransmissionBlocked(state, localPlayerId, mergedOpts);
    this.applyTransmissionBlockToTracks();

    const receivingBlocked = isLocalReceivingBlocked(state, localPlayerId, mergedOpts);
    this.setMasterGain(receivingBlocked ? 0 : 1);

    const peerIds = new Set<PlayerId>([...this.peers.keys(), ...this.pendingStreams.keys()]);
    for (const peerId of peerIds) {
      const params = computeProximityAudioParams(state, peerId, localPlayerId, {
        ...mergedOpts,
        localMuted: this.localMutedPeers.has(peerId),
        speakerNDbfs: this.peerCalibrationN.get(peerId),
      });
      this.lastParams.set(peerId, params);

      const peer = this.peers.get(peerId);
      if (!peer || !this.ctx) continue;

      this.smoothParam(peer.normGain.gain, params.normGain);
      this.smoothParam(peer.lowpass.frequency, params.lowpassHz);
      this.smoothParam(peer.proxGain.gain, receivingBlocked ? 0 : params.proxGain);
      this.smoothParam(peer.panner.pan, params.pan);
    }
  }

  private applyTransmissionBlockToTracks(): void {
    const enabled = !this.isTransmissionBlocked();
    this.mic.setTrackEnabled(enabled);
    for (const track of this.extraOutboundTracks) {
      track.enabled = enabled;
    }
  }

  private ensureAudioContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const micCtx = this.mic.getAudioContext();
    if (micCtx) {
      this.ctx = micCtx;
      this.ownsCtx = false;
      this.outputNode = micCtx.destination;
      return this.ctx;
    }
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    this.ctx = new AudioCtx();
    this.ownsCtx = true;
    this.outputNode = this.ctx.destination;
    this.mic.setAudioContext(this.ctx);
    return this.ctx;
  }

  private ensureBus(): void {
    if (!this.ctx || this.ceilingLimiter) return;
    const dest = this.outputNode ?? this.ctx.destination;

    this.ceilingLimiter = this.ctx.createWaveShaper();
    this.ceilingLimiter.oversample = 'none';
    this.ceilingLimiter.curve = buildCeilingCurve(dbToGain(VOICE_PARAMS.limiter.ceilingDbfs));

    this.masterVoiceGain = this.ctx.createGain();
    this.masterVoiceGain.gain.value = this.paused ? 0 : 1;

    this.ceilingLimiter.connect(this.masterVoiceGain);
    this.masterVoiceGain.connect(dest);

    this.stateChangeHandler = () => {
      const s = this.audioState();
      if (!s) return;
      for (const listener of this.stateListeners) listener(s);
    };
    this.ctx.addEventListener('statechange', this.stateChangeHandler);
  }

  private teardownBus(): void {
    if (this.ctx && this.stateChangeHandler) {
      this.ctx.removeEventListener('statechange', this.stateChangeHandler);
    }
    this.stateChangeHandler = null;
    try {
      this.ceilingLimiter?.disconnect();
      this.masterVoiceGain?.disconnect();
    } catch {
      // ignore
    }
    this.ceilingLimiter = null;
    this.masterVoiceGain = null;
  }

  private flushPendingStreams(): void {
    if (!this.ctx || this.pendingStreams.size === 0) return;
    this.ensureBus();
    for (const [peerId, stream] of this.pendingStreams.entries()) {
      this.connectRemotePeer(peerId, stream, this.ctx);
    }
    this.pendingStreams.clear();
  }

  private connectRemotePeer(peerId: PlayerId, stream: MediaStream, ctx: AudioContext): void {
    if (!this.ceilingLimiter) return;

    // Giữ <audio muted autoplay playsInline> ẩn để Chromium luôn giải mã WebRTC MediaStream
    let audioEl: HTMLAudioElement | null = null;
    if (typeof document !== 'undefined') {
      audioEl = document.createElement('audio');
      audioEl.muted = true;
      audioEl.autoplay = true;
      (audioEl as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      audioEl.setAttribute('playsinline', '');
      audioEl.style.display = 'none';
      audioEl.srcObject = stream;
      if (document.body) document.body.appendChild(audioEl);
      void audioEl.play().catch(() => {
        // Autoplay có thể đợi tương tác; đồ thị Web Audio sẽ phát khi resume()
      });
    }

    const source = ctx.createMediaStreamSource(stream);
    const normGain = ctx.createGain();
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 20000;

    const proxGain = ctx.createGain();
    proxGain.gain.value = this.localMutedPeers.has(peerId) ? 0 : 1;

    const panner = ctx.createStereoPanner();
    panner.pan.value = 0;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = VOICE_PARAMS.limiter.thresholdDb;
    compressor.knee.value = 0;
    compressor.ratio.value = VOICE_PARAMS.limiter.ratio;
    compressor.attack.value = VOICE_PARAMS.limiter.attackMs / 1000;
    compressor.release.value = VOICE_PARAMS.limiter.releaseMs / 1000;

    source.connect(normGain);
    normGain.connect(lowpass);
    lowpass.connect(proxGain);
    proxGain.connect(panner);
    panner.connect(compressor);
    compressor.connect(this.ceilingLimiter);

    this.peers.set(peerId, {
      peerId,
      stream,
      audioEl,
      source,
      normGain,
      lowpass,
      proxGain,
      panner,
      compressor,
    });

    if (this.lastSpatial) {
      this.applySpatial(this.lastSpatial.state, this.lastSpatial.localPlayerId, this.lastSpatial.opts);
    }
  }

  private setMasterGain(value: number): void {
    if (!this.masterVoiceGain || !this.ctx) return;
    const s = loadSettings();
    const scaled = value * s.masterVolume * s.voiceVolume;
    const now = this.ctx.currentTime;
    this.masterVoiceGain.gain.setTargetAtTime(scaled, now, 0.015);
  }

  private smoothParam(param: AudioParam, value: number): void {
    if (!this.ctx) return;
    const tau = VOICE_PARAMS.prox.smoothMs / 2000; // 100 ms -> 0.05 s
    param.setTargetAtTime(value, this.ctx.currentTime, tau);
  }
}
