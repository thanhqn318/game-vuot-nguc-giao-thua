// Single source of truth for every audio key: recipe, loop flag, target peak level.
// docs/AUDIO.md mirrors this table (keys, files, durations, usage, volume, pitch variation).
import * as S from './sfx.mjs';
import * as M from './music.mjs';

/**
 * key      Phaser key == file name (public/assets/audio/<key>.wav)
 * loop     true => seamless loop: no edge fades, exact length, boundary-continuity checked
 * peakDb   normalisation target (dBFS). SFX ~ -3, beds quieter, music -12 so it never covers SFX.
 * fadeOutMs  release fade for one-shots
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
];
