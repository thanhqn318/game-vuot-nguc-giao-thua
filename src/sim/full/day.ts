import { CHARACTERS } from '../../data/characters';
import { findZoneAtPx, getLevel } from '../level';
import { LogFn } from '../interact';
import { clampSuspicion } from '../zones';
import { ActorId, GameState } from '../types';
import { stepCouncilTimers, stepDay29Signs } from './council';
import { stepFakeRumorTrap } from './informer';
import { stepW4Backup } from './puzzles';

/**
 * Bản đầy đủ — nhịp NGÀY: sang ngày mới (5:30) và bước logic M2 mỗi tick (điều phối các hệ thống khác).
 * Tách từ `m2Features.ts` (T-035 #7) — KHÔNG đổi hành vi: thân hàm giữ nguyên chữ, thứ tự gọi mỗi tick giữ nguyên.
 */

/** Chuyển sang ngày mới trong chế độ M2 đầy đủ. */
export function onNewDayStartFull(state: GameState, newDay: 28 | 29 | 30, log?: LogFn): void {
  state.day = newDay;
  state.dailyPickups = {};
  state.dailyCrafted = { herb_pot: 0, banh_tet: 0 };
  state.talkedPairsToday = [];
  state.talkedActorsToday = [];
  state.khaiExplainUsedToday = false;
  state.clinicPassActorToday = null;

  for (const v of Object.values(state.visitRoom)) {
    v.used = false;
    v.active = false;
    v.elapsedMs = 0;
  }

  // 5:30: trừ nghi ngờ mỗi người (-25, Khải -15) & Nghe lỏm -10
  for (const id of Object.keys(state.actors) as ActorId[]) {
    const a = state.actors[id];
    const drop = id === 'thay_khai' ? 15 : 25;
    a.suspicion = Math.max(0, a.suspicion - drop);
    a.flaggedForSearchToday = false;
    a.searchLampActive = false;
    a.forbiddenPenaltyGiven = false;
  }
  state.eavesdropMeter = Math.max(0, state.eavesdropMeter - 10);

  // Nếu kẻ chỉ điểm đã lộ → chuyển trại sáng hôm sau
  if (state.flags.chi_diem_lo) {
    state.enemies = state.enemies.filter((e) => !(e.kind === 'suspect' && e.suspectId === state.chiDiemId));
  }

  log?.(state, 'day', `Sáng ${newDay} tháng Chạp (5:30).`);
}

/** Bước logic đặc trưng M2 mỗi tick (H1, H5, bẫy tin giả, Dấu hiệu 1/2, rọi đèn đêm). Thứ tự 1→6 như bản gốc. */
export function stepM2Features(state: GameState, dtMs: number, log?: LogFn): void {
  if (state.isM1) return;
  stepCouncilTimers(state, dtMs, log); // 1–2
  stepFakeRumorTrap(state, log); // 3
  stepDay29Signs(state, log); // 4
  stepW4Backup(state, log); // 5
  stepNightLampCheck(state, dtMs, log); // 6
}

function stepNightLampCheck(state: GameState, dtMs: number, log?: LogFn): void {
  // 6. Rọi đèn cửa buồng ban đêm (21:00–4:30 ngày 28–29)
  if (state.phase === 'night') {
    const prevBucket = Math.floor(Math.max(0, state.phaseElapsedMs - dtMs) / 20000);
    const curBucket = Math.floor(state.phaseElapsedMs / 20000);
    if (curBucket > prevBucket && state.phaseElapsedMs > 1000) {
      const level = getLevel(state.levelId);
      for (const a of Object.values(state.actors)) {
        if (a.inCellar) continue;
        const zoneId = findZoneAtPx(level, a.x, a.y)?.id;
        const ownDorm = a.id === 'ut_ren' ? 'buong_nu' : 'buong_nam';
        if (zoneId !== ownDorm && (a.busyActionId || a.crawl)) {
          a.suspicion = clampSuspicion(a.suspicion + 30);
          a.bubble = { text: 'Bị đèn pin rọi!', remainingMs: 2500 };
          log?.(state, 'night', `Rọi đèn đêm thấy ${CHARACTERS[a.id].name} làm việc cấm (+30 Nghi ngờ).`);
        }
      }
    }
  }
}
