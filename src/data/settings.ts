// Đã rà 12+ (không dùng <, >, mũi tên để tương thích font-vn-18.json)
import { VOICE_PARAMS } from './voice';

export const SETTINGS_VERSION = 1;
export const SETTINGS_STORAGE_KEY = 'vngt.settings';
export const MIC_CALIB_STORAGE_KEY = 'vngt.micCalib';

export type RebindableAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'sneak'
  | 'run'
  | 'interact'
  | 'skill'
  | 'aiOrder'
  | 'wait'
  | 'actor1'
  | 'actor2'
  | 'actor3'
  | 'actor4'
  | 'knock'
  | 'notebook'
  | 'ptt'
  | 'mute'
  | 'whisperOpen'
  | 'pingQuick'
  | 'chillToggle'
  | 'pause';

export const REBINDABLE_ACTION_ORDER: readonly RebindableAction[] = [
  'up',
  'down',
  'left',
  'right',
  'sneak',
  'run',
  'interact',
  'skill',
  'aiOrder',
  'wait',
  'actor1',
  'actor2',
  'actor3',
  'actor4',
  'knock',
  'notebook',
  'ptt',
  'mute',
  'whisperOpen',
  'pingQuick',
  'chillToggle',
  'pause',
];

export const REBINDABLE_ACTION_LABELS: Record<RebindableAction, string> = {
  up: 'Đi lên',
  down: 'Đi xuống',
  left: 'Qua trái',
  right: 'Qua phải',
  sneak: 'Rón rén',
  run: 'Chạy nhanh',
  interact: 'Tương tác',
  skill: 'Kỹ năng riêng',
  aiOrder: 'Ra lệnh AI',
  wait: 'Đợi qua mốc',
  actor1: 'Đổi Tí Sáo',
  actor2: 'Đổi Hai Lò',
  actor3: 'Đổi Thầy Khải',
  actor4: 'Đổi Út Rèn',
  knock: 'Bàn gõ tường',
  notebook: 'Sổ tay tù nhân',
  ptt: 'Nhấn để nói',
  mute: 'Tắt mic',
  whisperOpen: 'Mở khung thì thầm',
  pingQuick: 'Ping chú ý',
  chillToggle: 'Đổi chế độ Tai lính',
  pause: 'Tạm nghỉ',
};

export const DEFAULT_KEY_BINDINGS: Record<RebindableAction, string> = {
  up: 'W',
  down: 'S',
  left: 'A',
  right: 'D',
  sneak: 'SHIFT',
  run: 'SPACE',
  interact: 'E',
  skill: 'Q',
  aiOrder: 'R',
  wait: 'T',
  actor1: 'ONE',
  actor2: 'TWO',
  actor3: 'THREE',
  actor4: 'FOUR',
  knock: 'K',
  notebook: 'B',
  ptt: 'V',
  mute: 'M',
  whisperOpen: 'C',
  pingQuick: 'Z',
  chillToggle: 'P',
  pause: 'ESC',
};

export const FORBIDDEN_REBIND_KEYS = new Set<string>([
  'TAB',
  'ENTER',
  'F1',
  'F2',
  'F3',
  'F4',
  'F5',
  'F6',
  'F7',
  'F8',
  'F9',
  'F10',
  'F11',
  'F12',
]);

export interface SettingsData {
  version: number;
  masterVolume: number;
  bgmVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  micGainDb: number;
  pttEnabled: boolean;
  visualAudioCue: boolean;
  showVisionCones: boolean;
  forceTurnRelay: boolean;
  micConsentAccepted: boolean;
  keyBindings: Record<RebindableAction, string>;
}

export interface MicCalibData {
  floorDbfs: number;
  whisperDbfs: number;
  normalDbfs: number;
  echoDeltaDb: number;
  pttForcedByEcho: boolean;
  calibratedAtIso: string | null;
}

/** Nguyên văn 100% nội dung Quyền riêng tư & Micro theo GDD §5.8.15. */
export const PRIVACY_CONSENT_VERBATIM =
  'Không ghi âm, không lưu, không gửi giọng tới máy chủ nào; không nhận dạng tiếng nói. Luật chỉ dùng một con số 0–3 tính trên máy bạn. Giọng đi P2P qua WebRTC, mã hóa DTLS-SRTP; TURN chỉ chuyển gói đã mã hóa. P2P lộ IP công cộng giữa bạn cùng phòng; có tùy chọn "chỉ qua máy chuyển tiếp". Mic chỉ mở trong phòng, biểu tượng mic luôn hiện. Pháp lý NĐ 13/2023/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân: cần kiểm chứng; hỏi chuyên gia trước khi bán.';

export const PTT_SAFETY_NOTE = 'An toàn hơn về luật, nhưng mất sự tự nhiên.';

export function defaultSettings(): SettingsData {
  return {
    version: SETTINGS_VERSION,
    masterVolume: 0.85,
    bgmVolume: 0.7,
    sfxVolume: 0.85,
    voiceVolume: 1.0,
    micGainDb: 0,
    pttEnabled: false,
    visualAudioCue: false,
    showVisionCones: true,
    forceTurnRelay: false,
    micConsentAccepted: false,
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
  };
}

export function defaultMicCalib(): MicCalibData {
  return {
    floorDbfs: VOICE_PARAMS.calib.defaultsDbfs.F,
    whisperDbfs: VOICE_PARAMS.calib.defaultsDbfs.W,
    normalDbfs: VOICE_PARAMS.calib.defaultsDbfs.N,
    echoDeltaDb: 0,
    pttForcedByEcho: false,
    calibratedAtIso: null,
  };
}

function clampUnit(n: unknown, fallback: number): number {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1, Math.round(num * 100) / 100));
}

export function loadSettings(): SettingsData {
  const def = defaultSettings();
  try {
    if (typeof localStorage === 'undefined') return def;
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<SettingsData>;
    const bindings: Record<RebindableAction, string> = { ...DEFAULT_KEY_BINDINGS };
    if (parsed.keyBindings && typeof parsed.keyBindings === 'object') {
      for (const act of REBINDABLE_ACTION_ORDER) {
        const val = parsed.keyBindings[act];
        if (typeof val === 'string' && val.trim() && !FORBIDDEN_REBIND_KEYS.has(val.trim().toUpperCase())) {
          bindings[act] = val.trim().toUpperCase();
        }
      }
    }
    return {
      version: SETTINGS_VERSION,
      masterVolume: clampUnit(parsed.masterVolume, def.masterVolume),
      bgmVolume: clampUnit(parsed.bgmVolume, def.bgmVolume),
      sfxVolume: clampUnit(parsed.sfxVolume, def.sfxVolume),
      voiceVolume: clampUnit(parsed.voiceVolume, def.voiceVolume),
      micGainDb: Math.max(-12, Math.min(12, Math.round(Number(parsed.micGainDb ?? 0) || 0))),
      pttEnabled: Boolean(parsed.pttEnabled),
      visualAudioCue: Boolean(parsed.visualAudioCue),
      showVisionCones: parsed.showVisionCones !== false,
      forceTurnRelay: Boolean(parsed.forceTurnRelay),
      micConsentAccepted: Boolean(parsed.micConsentAccepted),
      keyBindings: bindings,
    };
  } catch {
    return def;
  }
}

export function saveSettings(settings: SettingsData): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({
        ...settings,
        version: SETTINGS_VERSION,
      })
    );
  } catch {
    // ignore storage quota errors on small settings object
  }
}

export function loadMicCalib(): MicCalibData {
  const def = defaultMicCalib();
  try {
    if (typeof localStorage === 'undefined') return def;
    const raw = localStorage.getItem(MIC_CALIB_STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<MicCalibData>;
    const F = Number.isFinite(Number(p.floorDbfs)) ? Number(p.floorDbfs) : def.floorDbfs;
    const W = Number.isFinite(Number(p.whisperDbfs)) ? Number(p.whisperDbfs) : def.whisperDbfs;
    const N = Number.isFinite(Number(p.normalDbfs)) ? Number(p.normalDbfs) : def.normalDbfs;
    const valid = validateManualThresholds(F, W, N);
    return {
      floorDbfs: valid ? F : def.floorDbfs,
      whisperDbfs: valid ? W : def.whisperDbfs,
      normalDbfs: valid ? N : def.normalDbfs,
      echoDeltaDb: Number.isFinite(Number(p.echoDeltaDb)) ? Number(p.echoDeltaDb) : 0,
      pttForcedByEcho: Boolean(p.pttForcedByEcho),
      calibratedAtIso: typeof p.calibratedAtIso === 'string' ? p.calibratedAtIso : null,
    };
  } catch {
    return def;
  }
}

export function saveMicCalib(calib: MicCalibData): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(MIC_CALIB_STORAGE_KEY, JSON.stringify(calib));
  } catch {
    // ignore
  }
}

export function validateManualThresholds(F: number, W: number, N: number): boolean {
  return Number.isFinite(F) && Number.isFinite(W) && Number.isFinite(N) && F < W - 4 && W <= N - 6;
}

export function clampManualThresholds(F: number, W: number, N: number): { F: number; W: number; N: number } {
  const f = Math.max(-85, Math.min(-15, Math.round(F)));
  const n = Math.max(f + 12, Math.min(-4, Math.round(N)));
  const w = Math.max(f + 5, Math.min(n - 6, Math.round(W)));
  return { F: f, W: w, N: n };
}

export function rebindSettingKey(
  settings: SettingsData,
  action: RebindableAction,
  rawKey: string
): { ok: true; swappedWith: RebindableAction | null; key: string } | { ok: false; reason: string } {
  const key = rawKey.trim().toUpperCase();
  if (!key) return { ok: false, reason: 'Phím không hợp lệ.' };
  if (FORBIDDEN_REBIND_KEYS.has(key)) {
    return { ok: false, reason: `Không thể gán phím cố định (${key}).` };
  }
  const prevKey = settings.keyBindings[action];
  let swappedWith: RebindableAction | null = null;
  for (const other of REBINDABLE_ACTION_ORDER) {
    if (other !== action && settings.keyBindings[other] === key) {
      settings.keyBindings[other] = prevKey;
      swappedWith = other;
      break;
    }
  }
  settings.keyBindings[action] = key;
  saveSettings(settings);
  return { ok: true, swappedWith, key };
}

export function resetSettingsTab(
  settings: SettingsData,
  tab: 'audio' | 'display' | 'controls'
): SettingsData {
  const def = defaultSettings();
  const next: SettingsData = {
    ...settings,
    keyBindings: { ...settings.keyBindings },
  };
  if (tab === 'audio') {
    next.masterVolume = def.masterVolume;
    next.bgmVolume = def.bgmVolume;
    next.sfxVolume = def.sfxVolume;
    next.voiceVolume = def.voiceVolume;
    next.micGainDb = def.micGainDb;
    next.pttEnabled = def.pttEnabled;
  } else if (tab === 'display') {
    next.visualAudioCue = def.visualAudioCue;
    next.showVisionCones = def.showVisionCones;
    next.forceTurnRelay = def.forceTurnRelay;
  } else {
    next.keyBindings = { ...DEFAULT_KEY_BINDINGS };
  }
  saveSettings(next);
  return next;
}

/**
 * Khi kéo Độ nhạy mic thêm deltaDb, dịch cùng chiều F, W, N trong vngt.micCalib & vngt_voice_calib_v1 (GDD §5.8.2).
 */
export function applyMicGainDeltaToStorage(prevGainDb: number, nextGainDb: number): MicCalibData {
  const delta = nextGainDb - prevGainDb;
  const cal = loadMicCalib();
  if (delta !== 0) {
    cal.floorDbfs = Math.round((cal.floorDbfs + delta) * 10) / 10;
    cal.whisperDbfs = Math.round((cal.whisperDbfs + delta) * 10) / 10;
    cal.normalDbfs = Math.round((cal.normalDbfs + delta) * 10) / 10;
    saveMicCalib(cal);
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem('vngt_voice_calib_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          parsed.F = cal.floorDbfs;
          parsed.W = cal.whisperDbfs;
          parsed.N = cal.normalDbfs;
          parsed.sensitivityDb = nextGainDb;
          localStorage.setItem('vngt_voice_calib_v1', JSON.stringify(parsed));
        }
      }
    } catch {
      // ignore
    }
  }
  return cal;
}
