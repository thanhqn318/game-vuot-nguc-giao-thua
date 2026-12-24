// Single source of truth for every audio key: recipe, loop flag, target peak level.
// docs/AUDIO.md mirrors this table (keys, files, durations, usage, volume, pitch variation).
import * as S from './sfx.mjs';
import * as M from './music.mjs';
import * as S2 from './sfxM2.mjs';
import * as M2 from './musicM2.mjs';

/**
 * key      Phaser key == file name (public/assets/audio/<key>.wav)
 * loop     true => seamless loop: no edge fades, exact length, boundary-continuity checked
 * peakDb   normalisation target (dBFS). SFX ~ -3, beds quieter, music -12 so it never covers SFX.
 * fadeOutMs  release fade for one-shots
 * maxSec   one-shot length limit for verify (default 4.5 s): only the bell and the 5 s cutscene sting exceed it
 * m2       true => added in M2 (T-055). Entries without it are the M1 set, pinned by golden-m1.json
 */
export const AUDIO = [
  // kẻng
  { key: 'sfx-gong', render: S.gong, peakDb: -3, fadeOutMs: 250 },
  { key: 'sfx-gong_rollcall', render: S.gongRollcall, peakDb: -3, fadeOutMs: 400 },
  { key: 'sfx-gong_meal', render: S.gongMeal, peakDb: -3, fadeOutMs: 350 },
  { key: 'sfx-gong_alarm', render: S.gongAlarm, peakDb: -3, loop: true },
  { key: 'sfx-gong_test', render: S.gongTest, peakDb: -3, fadeOutMs: 300 },
  // wall knocks — short (< 200 ms press) / long (>= 350 ms press)
  { key: 'sfx-knock_wood', render: S.knockShort('wood', 1), peakDb: -3, fadeOutMs: 15 },
  { key: 'sfx-knock_wood_long', render: S.knockLong('wood', 2), peakDb: -3, fadeOutMs: 40 },
  { key: 'sfx-knock_stone', render: S.knockShort('stone', 3), peakDb: -3, fadeOutMs: 15 },
  { key: 'sfx-knock_stone_long', render: S.knockLong('stone', 4), peakDb: -3, fadeOutMs: 40 },
  { key: 'sfx-knock_iron', render: S.knockShort('iron', 5), peakDb: -3, fadeOutMs: 15 },
  { key: 'sfx-knock_iron_long', render: S.knockLong('iron', 6), peakDb: -3, fadeOutMs: 60 },
  { key: 'sfx-knock_bowl', render: S.knockShort('bowl', 7), peakDb: -3, fadeOutMs: 15 },
  { key: 'sfx-knock_bowl_long', render: S.knockLong('bowl', 8), peakDb: -3, fadeOutMs: 60 },
  { key: 'sfx-knock_cellar', render: S.knockCellar(false), peakDb: -5, fadeOutMs: 30 },
  { key: 'sfx-knock_cellar_long', render: S.knockCellar(true), peakDb: -5, fadeOutMs: 60 },
  // dũa
  { key: 'sfx-file', render: S.file, peakDb: -3, fadeOutMs: 20 },
  { key: 'sfx-file_loop', render: S.fileLoop, peakDb: -3, loop: true },
  // pháo
  { key: 'sfx-match', render: S.match, peakDb: -3, fadeOutMs: 80 },
  { key: 'sfx-firecracker', render: S.firecracker, peakDb: -3, fadeOutMs: 60 },
  { key: 'sfx-firecracker_string', render: S.firecrackerString, peakDb: -3, fadeOutMs: 150 },
  { key: 'sfx-firecracker_continuous', render: S.firecrackerContinuous, peakDb: -3, loop: true },
  { key: 'sfx-firecracker_sparse', render: S.firecrackerSparse, peakDb: -4, loop: true },
  // nền che tiếng
  { key: 'sfx-hammer', render: S.hammer, peakDb: -3, fadeOutMs: 80 },
  { key: 'sfx-forge_loop', render: S.forgeLoop, peakDb: -5, loop: true },
  { key: 'sfx-dishes', render: S.dishes, peakDb: -3, fadeOutMs: 60 },
  { key: 'sfx-canteen_loop', render: S.canteenLoop, peakDb: -5, loop: true },
  // UI / lính
  { key: 'sfx-ping', render: S.ping, peakDb: -3, fadeOutMs: 10 },
  { key: 'sfx-alert', render: S.alert, peakDb: -3, fadeOutMs: 30 },
  { key: 'sfx-guard_question', render: S.guardQuestion, peakDb: -8, fadeOutMs: 20 },
  { key: 'sfx-rustle', render: S.rustle, peakDb: -6, fadeOutMs: 20 },
  // không khí
  { key: 'sfx-waves_loop', render: S.waves, peakDb: -8, loop: true },
  // nhạc
  { key: 'bgm-day28', render: M.bgmDay28, peakDb: -12, loop: true },
  { key: 'bgm-night30', render: M.bgmNight30, peakDb: -12, loop: true },

  // ---------------------------------------------------------------- M2 (T-055). m2: true => not in the M1 golden set.
  // đêm 28–29: lính rọi đèn buồng (D15), không khí buồng ban đêm
  { m2: true, key: 'sfx-guard_steps', render: S2.guardSteps, peakDb: -4, fadeOutMs: 150 },
  { m2: true, key: 'sfx-lamp_sweep', render: S2.lampSweep, peakDb: -4, fadeOutMs: 120 },
  { m2: true, key: 'sfx-night_cell_loop', render: S2.nightCellLoop, peakDb: -9, loop: true },
  // ngày: bếp đỏ lửa, trạm xá, lục chỗ giấu giả, bánh tét, huýt sáo
  { m2: true, key: 'sfx-kitchen_fire_loop', render: S2.kitchenFireLoop, peakDb: -5, loop: true },
  { m2: true, key: 'sfx-infirmary_loop', render: S2.infirmaryLoop, peakDb: -9, loop: true },
  { m2: true, key: 'sfx-medicine', render: S2.medicine, peakDb: -4, fadeOutMs: 40 },
  { m2: true, key: 'sfx-rummage_jar', render: S2.rummageJar, peakDb: -4, fadeOutMs: 120 },
  { m2: true, key: 'sfx-rummage_sack', render: S2.rummageSack, peakDb: -4, fadeOutMs: 120 },
  { m2: true, key: 'sfx-rummage_beam', render: S2.rummageBeam, peakDb: -4, fadeOutMs: 120 },
  { m2: true, key: 'sfx-unwrap_banh', render: S2.unwrapBanh, peakDb: -4, fadeOutMs: 60 },
  { m2: true, key: 'sfx-whistle', render: S2.whistle, peakDb: -8, fadeOutMs: 30 },
  // đêm 30: K4, song, khóa, cổng, dây, thúng
  { m2: true, key: 'sfx-searchlight_loop', render: S2.searchlightLoop, peakDb: -12, loop: true },
  { m2: true, key: 'sfx-wind_roof_loop', render: S2.windRoofLoop, peakDb: -8, loop: true },
  { m2: true, key: 'sfx-lockpick_loop', render: S2.lockpickLoop, peakDb: -6, loop: true },
  { m2: true, key: 'sfx-unlock', render: S2.unlock, peakDb: -3, fadeOutMs: 40 },
  { m2: true, key: 'sfx-lift_bar_loop', render: S2.liftBarLoop, peakDb: -5, loop: true },
  { m2: true, key: 'sfx-lift_bar_done', render: S2.liftBarDone, peakDb: -3, fadeOutMs: 80 },
  { m2: true, key: 'sfx-climb', render: S2.climb, peakDb: -5, fadeOutMs: 60 },
  { m2: true, key: 'sfx-takedown', render: S2.takedown, peakDb: -4, fadeOutMs: 80 },
  { m2: true, key: 'sfx-gate_open', render: S2.gateOpen, peakDb: -3, fadeOutMs: 150 },
  { m2: true, key: 'sfx-gate_close', render: S2.gateClose, peakDb: -3, fadeOutMs: 120 },
  { m2: true, key: 'sfx-grapple', render: S2.grapple, peakDb: -3, fadeOutMs: 120 },
  { m2: true, key: 'sfx-rope_descend', render: S2.ropeDescend, peakDb: -4, fadeOutMs: 120 },
  { m2: true, key: 'sfx-oars_loop', render: S2.oarsLoop, peakDb: -6, loop: true },
  { m2: true, key: 'sfx-coracle_board', render: S2.coracleBoard, peakDb: -4, fadeOutMs: 120 },
  { m2: true, key: 'sfx-lapping_loop', render: S2.lappingLoop, peakDb: -9, loop: true },
  { m2: true, key: 'sfx-cai_hua_steps_loop', render: S2.caiHuaStepsLoop, peakDb: -6, loop: true },
  // Lặng. / stings
  { m2: true, key: 'sfx-temple_bell', render: S2.templeBell, peakDb: -5, fadeOutMs: 1500, maxSec: 7.5 },
  { m2: true, key: 'sfx-sting_ambush', render: S2.stingAmbush, peakDb: -3, fadeOutMs: 400 },
  { m2: true, key: 'sfx-sting_boat_gone', render: S2.stingBoatGone, peakDb: -4, fadeOutMs: 500, maxSec: 5 },
  // nhạc M2
  { m2: true, key: 'bgm-day27', render: M2.bgmDay27, peakDb: -12, loop: true },
  { m2: true, key: 'bgm-day29', render: M2.bgmDay29, peakDb: -12, loop: true },
  { m2: true, key: 'bgm-night30_late', render: M2.bgmNight30Late, peakDb: -12, loop: true },
  { m2: true, key: 'bgm-ending', render: M2.bgmEnding, peakDb: -12, loop: true },
];

/**
 * Suggested load groups (written to public/assets/audio/manifest.json for the code to use; see AUDIO.md
 * "Dung lượng"). Everything not listed is 'boot' (needed from the title screen through day 29).
 * 'night30' can be loaded in the background during the 40 s day-30 montage; 'ending' during night 30.
 * The M1 build loads all 33 M1 keys in BootScene; moving them is the programmers' / tech-lead's call.
 */
const NIGHT30_KEYS = [
  'bgm-night30', 'bgm-night30_late', 'sfx-match', 'sfx-firecracker', 'sfx-firecracker_string',
  'sfx-firecracker_continuous', 'sfx-firecracker_sparse', 'sfx-waves_loop', 'sfx-searchlight_loop',
  'sfx-wind_roof_loop', 'sfx-lift_bar_loop', 'sfx-lift_bar_done', 'sfx-takedown', 'sfx-gate_open',
  'sfx-gate_close', 'sfx-grapple', 'sfx-rope_descend', 'sfx-oars_loop', 'sfx-coracle_board',
  'sfx-lapping_loop', 'sfx-cai_hua_steps_loop', 'sfx-temple_bell', 'sfx-sting_ambush', 'sfx-sting_boat_gone',
];
const ENDING_KEYS = ['bgm-ending'];
export const loadGroupOf = (key) => (NIGHT30_KEYS.includes(key) ? 'night30' : ENDING_KEYS.includes(key) ? 'ending' : 'boot');
