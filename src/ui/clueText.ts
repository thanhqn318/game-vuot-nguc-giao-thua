import { SUSPECT_INFO } from '../data/storyFull';
import { STORY_CLUES } from '../data/storyM1';
import { INFORMER_UI_TEXT } from '../data/suspicion';
import { getInformerView } from '../sim/full/informer';
import { GameState, PlayerId, SuspectId } from '../sim/types';

/** T-045 #11: chữ manh mối về kẻ chỉ điểm cho sổ tay — không dính Phaser để `sim:test` kiểm được. */

/**
 * T-045 (D3, D4): các dòng manh mối về kẻ chỉ điểm mà máy này được thấy — sổ tay (m3Modals) và sổ T-006 dùng chung.
 * Bản full đọc `getInformerView` (theo kẻ thật, theo máy); M1 giữ bảng `STORY_CLUES` cũ (kẻ cố định), dòng của Út hiện riêng.
 */
export function informerClueLines(state: GameState, localId: PlayerId): string[] {
  if (state.isM1) {
    return state.cluesRead.filter((id) => !id.startsWith('ut_walk_')).map((id) => STORY_CLUES[id]?.text ?? id);
  }
  const v = getInformerView(state, localId);
  const out: string[] = [];
  for (const [id, text] of [
    ['clue_1', v.clue1Text],
    ['clue_2', v.clue2Text],
  ] as const) {
    if (text) out.push(`${STORY_CLUES[id].title}: ${text}`);
    else if (state.cluesRead.includes(id)) out.push(`${STORY_CLUES[id].title}: ${INFORMER_UI_TEXT.clueKnownByOther}`);
  }
  if (v.walkText) out.push(`${INFORMER_UI_TEXT.walkClueTitle}: ${v.walkText}`);
  return out;
}

/** Dòng "Cái dáng đi này…" — chỉ có trên máy người cầm ban đầu Út (D4). `null` = máy này không có. */
export function utClueLine(state: GameState, localId: PlayerId): string | null {
  if (!state.isM1) return getInformerView(state, localId).utText ?? null;
  if (!state.utRecognizedSuspect || (state.mode === 'online' && state.originalOwner.ut_ren !== localId)) return null;
  return state.cluesRead.filter((id) => id.startsWith('ut_walk_')).map((id) => STORY_CLUES[id]?.text ?? '')[0] ?? null;
}

/** Hồ sơ ngoài ván: mã `clue_1`/`clue_2` (M1) hoặc `clue_1:<nghi phạm>` (bản full, ghi lúc hết ván — đã biết hắn là ai). */
export function profileClueLines(keys: readonly string[]): string[] {
  const out: string[] = [];
  for (const key of keys) {
    const [clue, sid] = key.split(':');
    const info = sid ? SUSPECT_INFO[sid as SuspectId] : undefined;
    if (clue === 'clue_1' || clue === 'clue_2') {
      const text = info ? (clue === 'clue_1' ? info.clue1Text : info.clue2Text) : STORY_CLUES[clue].text;
      out.push(info ? `${info.name}: ${text}` : text);
    }
  }
  return out;
}
