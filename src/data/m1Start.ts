import { ActorId, ItemId, SuspectId } from '../sim/types';

export interface M1StartConfig {
  levelId: string;
  day: 28;
  startMinutes: number; // 5:30 = 330
  mainActor: ActorId;
  onlineSecondActor: ActorId;
  playableActors: ActorId[];
  fixedSuspect: SuspectId;
  ganBo: Record<ActorId, number>;
  suspicion: Record<ActorId, number>;
  wordsLearned: string[];
  stashBuongNam: ItemId[];
  canhGiac: 0 | 1 | 2;
  ignoreH1bReportBlock: boolean;
  /** Câu đố coi như đã giải trước ngày 28 (W1, W2, P1, P2 của ngày 27). */
  puzzlesSolved: Record<string, boolean>;
}

/**
 * B1: Explicit starting state for M1 Vertical Slice ("Ngày 28 Tết").
 * Matches docs/GDD.md v1.1 §13.
 */
export const M1_START: M1StartConfig = {
  levelId: 'm1',
  day: 28,
  startMinutes: 5 * 60 + 30,
  mainActor: 'ut_ren',
  onlineSecondActor: 'ti_sao',
  playableActors: ['ti_sao', 'hai_lo', 'ut_ren'],
  fixedSuspect: 'tu_keo',
  ganBo: {
    ti_sao: 45,
    hai_lo: 45,
    thay_khai: 45,
    ut_ren: 45,
  },
  suspicion: {
    ti_sao: 0,
    hai_lo: 0,
    thay_khai: 5,
    ut_ren: 0,
  },
  wordsLearned: ['Có', 'Không', 'Đi', 'Đợi', 'Bếp', 'Đồ'],
  stashBuongNam: ['file'],
  canhGiac: 0,
  ignoreH1bReportBlock: true,
  puzzlesSolved: { W1: true, W2: true, P1: true, P2: true },
};

/** T-030 G4: nhãn chế độ ở màn Tiêu đề — số nhân vật lấy từ `playableActors` (chơi đơn đổi được 3 người). */
export const M1_MODE_LABEL = `Lát cắt M1a (Ngày ${M1_START.day} · ${M1_START.playableActors.length} nhân vật)`;
