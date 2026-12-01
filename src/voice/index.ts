import { VoiceTier } from '../config';
import { VoiceLevel } from '../sim/types';

/**
 * Mô-đun giọng — chọn bằng MỘT cờ build (BUILD_CONFIG.voiceTier, GDD 5.8.12).
 * Phần còn lại của game chỉ thấy interface này; sim chỉ nhận con số 0–3 qua lệnh `voice_level`.
 *
 * Kế hoạch cài (docs/TECH.md §9):
 *  - Bậc B (T-010): MicMeter — getUserMedia (autoGainControl:false) → AnalyserNode RMS → dBFS → VAD → bậc 0–3.
 *  - Bậc A (T-011): MicMeter + ProximityVoice (WebRTC full-mesh, BiquadFilter/Gain/StereoPanner theo snapshot).
 *  - Bậc C: NoVoice (không mở mic).
 * Không mô-đun nào gửi âm thanh tới máy chủ (GDD 5.8.15).
 */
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

export function createVoiceModule(tier: VoiceTier): VoiceModule {
  switch (tier) {
    case 'A':
      // TODO(T-011): return new ProximityVoice(new MicMeter(VOICE_PARAMS), …)
      return new NoVoice('A');
    case 'B':
      // TODO(T-010): return new MicMeter(VOICE_PARAMS)
      return new NoVoice('B');
    case 'C':
    default:
      return new NoVoice('C');
  }
}
