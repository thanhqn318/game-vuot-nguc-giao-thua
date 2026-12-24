// Đã rà 12+ (không dùng <, >, mũi tên)
import { DAY_SCHEDULE, formatClock } from '../data/schedule';
import { cloneState, SCHEMA_VERSION } from '../sim/state';
import { ActorId, GameState } from '../sim/types';

export const SAVE_KEY_PREFIX = 'vngt.save.';
export const ACTIVE_SLOT_KEY = 'vngt.activeSlot';
export const PROFILE_KEY = 'vngt.profile';
export const PROFILE_VERSION = 1;

export type SaveSlotIndex = 1 | 2 | 3;

export interface SaveSlotSummary {
  day: 27 | 28 | 29 | 30;
  clockText: string;
  phaseLabel: string;
  mainActor: ActorId;
  mode: 'solo' | 'online';
  canhGiac: 0 | 1 | 2;
  savedAtIso: string;
  hasNight30Checkpoint?: boolean;
  finished?: boolean;
}

export interface SaveSlotRecord {
  schemaVersion: number;
  slot: SaveSlotIndex;
  summary: SaveSlotSummary;
  payload: GameState;
  night30Checkpoint?: GameState;
}

export type SaveSlotInspectResult =
  | { status: 'empty'; slot: SaveSlotIndex }
  | { status: 'ok'; slot: SaveSlotIndex; record: SaveSlotRecord }
  | { status: 'incompatible'; slot: SaveSlotIndex; foundVersion: number; summary?: SaveSlotSummary }
  | { status: 'corrupted'; slot: SaveSlotIndex };

export interface NotebookMetaData {
  version: number;
  unlockedEndings: Array<{
    endingId: 'KT1' | 'KT2_4' | 'KT2_stay' | 'KT4' | 'KT5';
    mode: 'solo' | 'online';
    chill: boolean;
  }>;
  solvedPuzzles: string[];
  learnedWords: string[];
  seenSuspectClues: string[];
}

export function saveKeyForSlot(slot: SaveSlotIndex): string {
  return `${SAVE_KEY_PREFIX}${slot}`;
}

export function getActiveSaveSlot(): SaveSlotIndex {
  try {
    if (typeof localStorage === 'undefined') return 1;
    const raw = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
    return raw === 2 || raw === 3 ? raw : 1;
  } catch {
    return 1;
  }
}

export function setActiveSaveSlot(slot: SaveSlotIndex): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
  } catch {
    // ignore
  }
}

export function buildSaveSummary(state: GameState, hasNight30Checkpoint: boolean): SaveSlotSummary {
  const phaseLabel =
    state.phase === 'night30' || state.phase === 'night30_m1'
      ? 'Đêm 30 Tết'
      : state.phase === 'day30_montage'
        ? 'Ngày 30 Tết'
        : DAY_SCHEDULE.find((p) => p.id === state.phase)?.label ?? state.phase;
  return {
    day: state.day,
    clockText: formatClock(state.clockMinutes),
    phaseLabel,
    mainActor: state.mainActor,
    mode: state.mode,
    canhGiac: state.canhGiac,
    savedAtIso: new Date().toISOString(),
    hasNight30Checkpoint,
    finished: state.night30Finished,
  };
}

function hasValidSavePayload(payload: unknown): payload is GameState {
  if (!payload || typeof payload !== 'object') return false;
  const p = payload as Partial<GameState>;
  return (
    typeof p.day === 'number' &&
    typeof p.phase === 'string' &&
    typeof p.actors === 'object' &&
    p.actors !== null &&
    typeof p.flags === 'object' &&
    p.flags !== null
  );
}

export function inspectSaveSlot(slot: SaveSlotIndex): SaveSlotInspectResult {
  try {
    if (typeof localStorage === 'undefined') return { status: 'empty', slot };
    const raw = localStorage.getItem(saveKeyForSlot(slot));
    if (!raw) return { status: 'empty', slot };
    const parsed = JSON.parse(raw) as Partial<SaveSlotRecord> | null;
    if (!parsed || typeof parsed !== 'object') return { status: 'corrupted', slot };
    if (parsed.schemaVersion !== SCHEMA_VERSION) {
      const foundVersion = Number.isFinite(Number(parsed.schemaVersion)) ? Number(parsed.schemaVersion) : 0;
      return {
        status: 'incompatible',
        slot,
        foundVersion,
        summary: parsed.summary,
      };
    }
    if (!hasValidSavePayload(parsed.payload)) return { status: 'corrupted', slot };
    return {
      status: 'ok',
      slot,
      record: parsed as SaveSlotRecord,
    };
  } catch {
    return { status: 'corrupted', slot };
  }
}

export function inspectAllSaveSlots(): SaveSlotInspectResult[] {
  return [inspectSaveSlot(1), inspectSaveSlot(2), inspectSaveSlot(3)];
}

export function getMostRecentValidSlot(): (SaveSlotInspectResult & { status: 'ok' }) | null {
  const all = inspectAllSaveSlots().filter((r): r is SaveSlotInspectResult & { status: 'ok' } => r.status === 'ok');
  if (all.length === 0) return null;
  all.sort((a, b) => (b.record.summary.savedAtIso ?? '').localeCompare(a.record.summary.savedAtIso ?? ''));
  return all[0];
}

function writeRecordSafe(slot: SaveSlotIndex, record: SaveSlotRecord): { ok: true } | { ok: false; error: string } {
  try {
    if (typeof localStorage === 'undefined') return { ok: false, error: 'Trình duyệt không hỗ trợ bộ nhớ cục bộ.' };
    localStorage.setItem(saveKeyForSlot(slot), JSON.stringify(record));
    return { ok: true };
  } catch {
    try {
      const trimmed: SaveSlotRecord = {
        ...record,
        payload: {
          ...record.payload,
          logs: record.payload.logs.slice(-20),
        },
        night30Checkpoint: record.night30Checkpoint
          ? {
              ...record.night30Checkpoint,
              logs: record.night30Checkpoint.logs.slice(-20),
            }
          : undefined,
      };
      localStorage.setItem(saveKeyForSlot(slot), JSON.stringify(trimmed));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Bộ nhớ trình duyệt đầy, không thể lưu.' };
    }
  }
}

export function writeSaveSlot(
  slot: SaveSlotIndex,
  stageSnapshot: GameState,
  night30Checkpoint?: GameState
): { ok: true; record: SaveSlotRecord } | { ok: false; error: string } {
  const existing = inspectSaveSlot(slot);
  const prevN30 =
    night30Checkpoint !== undefined
      ? cloneState(night30Checkpoint)
      : existing.status === 'ok'
        ? existing.record.night30Checkpoint
        : undefined;
  const payload = cloneState(stageSnapshot);
  const record: SaveSlotRecord = {
    schemaVersion: SCHEMA_VERSION,
    slot,
    summary: buildSaveSummary(payload, Boolean(prevN30)),
    payload,
    night30Checkpoint: prevN30,
  };
  const res = writeRecordSafe(slot, record);
  if (!res.ok) return res;
  return { ok: true, record };
}

export function copySaveSlot(
  fromSlot: SaveSlotIndex,
  toSlot: SaveSlotIndex
): { ok: true; record: SaveSlotRecord } | { ok: false; error: string } {
  const src = inspectSaveSlot(fromSlot);
  if (src.status !== 'ok') return { ok: false, error: 'Ô nguồn không hợp lệ.' };
  const record: SaveSlotRecord = {
    ...src.record,
    slot: toSlot,
    summary: { ...src.record.summary, savedAtIso: new Date().toISOString() },
  };
  const res = writeRecordSafe(toSlot, record);
  if (!res.ok) return res;
  return { ok: true, record };
}

export function deleteSaveSlot(slot: SaveSlotIndex): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(saveKeyForSlot(slot));
  } catch {
    // ignore
  }
}

export function defaultNotebookProfile(): NotebookMetaData {
  return {
    version: PROFILE_VERSION,
    unlockedEndings: [],
    solvedPuzzles: [],
    learnedWords: [],
    seenSuspectClues: [],
  };
}

export function loadNotebookProfile(): NotebookMetaData {
  const def = defaultNotebookProfile();
  try {
    if (typeof localStorage === 'undefined') return def;
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<NotebookMetaData>;
    if (!parsed || typeof parsed !== 'object') return def;
    return {
      version: PROFILE_VERSION,
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      solvedPuzzles: Array.isArray(parsed.solvedPuzzles) ? parsed.solvedPuzzles : [],
      learnedWords: Array.isArray(parsed.learnedWords) ? parsed.learnedWords : [],
      seenSuspectClues: Array.isArray(parsed.seenSuspectClues) ? parsed.seenSuspectClues : [],
    };
  } catch {
    return def;
  }
}

export function saveNotebookProfile(meta: NotebookMetaData): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PROFILE_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export function recordNotebookProgress(
  state: GameState,
  endingTag?: 'KT1' | 'KT2_4' | 'KT2_stay' | 'KT4' | 'KT5'
): NotebookMetaData {
  const meta = loadNotebookProfile();
  const puzzleSet = new Set(meta.solvedPuzzles);
  for (const [k, ok] of Object.entries(state.puzzlesSolved)) {
    if (ok) puzzleSet.add(k);
  }
  if (state.w1Solved) puzzleSet.add('W1');
  if (state.w4Solved) puzzleSet.add('W4');
  if (state.cellarRiddlesSolved >= 1) puzzleSet.add('cellar_1');
  if (state.cellarRiddlesSolved >= 2) puzzleSet.add('cellar_2');
  meta.solvedPuzzles = [...puzzleSet];

  const wordSet = new Set(meta.learnedWords);
  for (const w of state.wordsLearned) wordSet.add(w);
  meta.learnedWords = [...wordSet];

  const clueSet = new Set(meta.seenSuspectClues);
  // T-045: bản full có 3 kẻ chỉ điểm → ghi manh mối kèm mã người (`clue_1:do_luong`), không ghi `ut_walk_*`, `w4_unlocked`.
  for (const c of state.cluesRead) {
    if (state.isM1) clueSet.add(c);
    else if (c === 'clue_1' || c === 'clue_2') clueSet.add(`${c}:${state.chiDiemId}`);
  }
  if (state.flags.chi_diem_lo) clueSet.add(`suspect_${state.chiDiemId}`);
  meta.seenSuspectClues = [...clueSet];

  if (endingTag) {
    const chill = !state.earsOn;
    const dup = meta.unlockedEndings.some(
      (e) => e.endingId === endingTag && e.mode === state.mode && e.chill === chill
    );
    if (!dup) {
      meta.unlockedEndings.push({ endingId: endingTag, mode: state.mode, chill });
    }
  }
  saveNotebookProfile(meta);
  return meta;
}
