import Phaser from 'phaser';
import { KNOCK_AUDIO } from '../data/knockInput';
import { NIGHT30_FULL } from '../data/night30';
import { KNOCK_RULES } from '../data/puzzles';
import { ROLLCALL_RULES } from '../data/schedule';
import { loadSettings } from '../data/settings';
import { getRustleTick } from '../sim/full/informer';
import { buildKnockPlayback } from '../sim/knockSchedule';
import { canHearKnockEntry } from '../sim/storyEvents';
import { ActorId, GameState } from '../sim/types';
import { findZoneAtPx, getLevel } from '../sim/level';
import { getPhaseRemainingSec, isSoundMaskActive } from '../sim/zones';
import { LOCAL_PLAYER } from '../sim/state';

/**
 * Bộ điều phối âm thanh M1 (nối toàn bộ 33 WAV từ T-003b theo `docs/AUDIO.md`).
 * Chỉ đọc GameState, không thay đổi logic mô phỏng.
 */
export class AudioDirector {
  private bgmDay: Phaser.Sound.BaseSound | null = null;
  private bgmNight: Phaser.Sound.BaseSound | null = null;
  private wavesLoop: Phaser.Sound.BaseSound | null = null;
  private forgeLoop: Phaser.Sound.BaseSound | null = null;
  private canteenLoop: Phaser.Sound.BaseSound | null = null;
  private fileLoop: Phaser.Sound.BaseSound | null = null;
  private fcContinuousLoop: Phaser.Sound.BaseSound | null = null;
  private fcSparseLoop: Phaser.Sound.BaseSound | null = null;
  private alarmLoop: Phaser.Sound.BaseSound | null = null;

  private lastPhase = '';
  private rollcallWarned = false;
  private lastKnockTick = -1;
  private lastRustleTick = -1;
  private lastAlertMs = -1000;
  private hammerTimerMs = 0;
  private prevCluesCount = 0;
  private prevTotalSuspicion = 0;
  private prevPauseUids = new Set<string>();
  /** T-039: lính đang nằm vì Vật ngã (phát `sfx-takedown` một lần lúc ngã). */
  private prevDownedUids = new Set<string>();
  private lastUncoveredFlash = 0;
  private lastPingIdSeen = 0;
  private loudBurstMs = 0;
  private lastGameAudioDbfs = -40;
  private knockTapQueue: Array<{ delayMs: number; key: string; volume: number; detune: number }> = [];
  private n30FiredEvents = new Set<string>();
  /** T-030: tiếng gõ tường đang ngân (để tắt dần khi tiếng gõ sau bắt đầu, không chồng tiếng). */
  private knockVoice: Phaser.Sound.BaseSound | null = null;

  constructor(private scene: Phaser.Scene, initState: GameState) {
    this.lastPhase = initState.phase;
    this.prevCluesCount = initState.cluesRead.length;
    this.lastRustleTick = getRustleTick(initState) ?? -1;
    this.prevTotalSuspicion = Object.values(initState.actors).reduce((s, a) => s + a.suspicion, 0);
    if (initState.knockState.recentWords.length > 0) {
      this.lastKnockTick = initState.knockState.recentWords[initState.knockState.recentWords.length - 1].tick;
    }
  }

  private playOne(key: string, cfg?: Phaser.Types.Sound.SoundConfig): void {
    if (!this.scene.cache.audio.exists(key)) return;
    const s = loadSettings();
    const sfxScale = s.masterVolume * s.sfxVolume;
    const vol = (cfg?.volume ?? 1) * sfxScale;
    if (vol <= 0.001) return;
    this.scene.sound.play(key, { ...cfg, volume: vol });
  }

  /**
   * T-030: phát một tiếng gõ tường. Tiếng gõ trước còn ngân (vd đuôi ~0,24 s của `knock_cellar` ở nhịp bước
   * 150–220 ms) thì tắt dần trong `KNOCK_AUDIO.prevVoiceFadeMs` thay vì để chồng lên nhau. Chỉ âm thanh.
   */
  private playKnockTap(key: string, volume: number, detune: number): void {
    if (!this.scene.cache.audio.exists(key)) return;
    const s = loadSettings();
    const vol = volume * s.masterVolume * s.sfxVolume;
    if (vol <= 0.001) return;
    this.fadeOutKnockVoice();
    const snd = this.scene.sound.add(key, { volume: vol, detune });
    snd.once(Phaser.Sound.Events.COMPLETE, () => {
      if (this.knockVoice === snd) this.knockVoice = null;
      snd.destroy();
    });
    snd.play();
    this.knockVoice = snd;
  }

  private fadeOutKnockVoice(): void {
    const prev = this.knockVoice;
    this.knockVoice = null;
    if (!prev) return;
    prev.removeAllListeners(Phaser.Sound.Events.COMPLETE);
    if (!prev.isPlaying) {
      prev.destroy();
      return;
    }
    this.scene.tweens.add({
      targets: prev,
      volume: 0,
      duration: KNOCK_AUDIO.prevVoiceFadeMs,
      onComplete: () => {
        prev.stop();
        prev.destroy();
      },
    });
  }

  private ensureLoop(
    current: Phaser.Sound.BaseSound | null,
    key: string,
    shouldPlay: boolean,
    volume: number
  ): Phaser.Sound.BaseSound | null {
    if (!this.scene.cache.audio.exists(key)) return current;
    const s = loadSettings();
    const scale = key.startsWith('bgm-') ? s.masterVolume * s.bgmVolume : s.masterVolume * s.sfxVolume;
    const scaledVol = volume * scale;
    if (shouldPlay && scaledVol > 0.001) {
      if (!current) {
        const snd = this.scene.sound.add(key, { loop: true, volume: scaledVol });
        snd.play();
        return snd;
      }
      if (!current.isPlaying) current.play();
      (current as Phaser.Sound.WebAudioSound).setVolume?.(scaledVol);
      return current;
    }
    if (current && current.isPlaying) current.stop();
    return current;
  }

  public currentGameAudioDbfs(): number {
    return this.lastGameAudioDbfs;
  }

  public update(state: GameState, deltaMs: number, knockOpen: boolean): void {
    if (this.loudBurstMs > 0) this.loudBurstMs = Math.max(0, this.loudBurstMs - deltaMs);
    if (state.pings.length > 0) {
      const latestPing = state.pings[state.pings.length - 1];
      if (latestPing.id > this.lastPingIdSeen) {
        this.lastPingIdSeen = latestPing.id;
        this.playOne('sfx-ping', { volume: 0.9 });
      }
    }
    const level = getLevel(state.levelId);
    const localActorId: ActorId | null = state.players[LOCAL_PLAYER]?.actorId ?? null;
    const localActor = localActorId ? state.actors[localActorId] : null;
    const isNight = state.phase === 'night30_m1' || state.phase === 'night30';

    // 1. Nhạc ban ngày (hạ 0 khi điểm danh / haiLoPrivate / H1 / H3 / H5 / Đối chất; hạ 0.3 khi mở bàn gõ / lò rèn / ngày 30)
    const isRollcall = state.phase === 'rollcall_morning' || state.phase === 'rollcall_afternoon';
    const inForgeMask = localActor
      ? level.soundMasks.some((m) => m.id === 'mask_forge' && isSoundMaskActive(state, m))
      : false;
    const dayMute =
      isRollcall ||
      state.haiLoPrivate.modalOpen ||
      state.h1State.active ||
      state.h3State.active ||
      state.h5State.active ||
      state.confrontation.active;
    const dayVol = dayMute
      ? 0
      : knockOpen || inForgeMask || state.phase === 'day30_montage'
        ? 0.3
        : 0.6;
    this.bgmDay = this.ensureLoop(this.bgmDay, 'bgm-day28', !isNight, dayVol);

    // 2. Kẻng đổi giai đoạn & báo điểm danh 15 s
    if (state.phase !== this.lastPhase) {
      this.lastPhase = state.phase;
      this.rollcallWarned = false;
      if (!isNight) {
        const k = state.phase === 'meal' ? 'sfx-gong_meal' : 'sfx-gong';
        this.playOne(k, { volume: state.phase === 'meal' ? 0.9 : 0.45 });
      }
    }
    if (
      state.phase === 'work_afternoon' &&
      !this.rollcallWarned &&
      getPhaseRemainingSec(state) <= ROLLCALL_RULES.warnLeadSec
    ) {
      this.rollcallWarned = true;
      this.playOne('sfx-gong_rollcall', { volume: 1.0 });
    }

    // 3. Nền che tiếng ban ngày (lò rèn & nhà ăn)
    const forgeDef = level.soundMasks.find((m) => m.id === 'mask_forge');
    const diningDef = level.soundMasks.find((m) => m.id === 'mask_dining');
    const forgeOn = !isNight && Boolean(forgeDef && isSoundMaskActive(state, forgeDef));
    const diningOn = !isNight && Boolean(diningDef && isSoundMaskActive(state, diningDef));
    let forgeVol = 0;
    if (forgeOn && forgeDef && localActor) {
      const c = { x: forgeDef.at.x * 16 + 8, y: forgeDef.at.y * 16 + 8 };
      const tilesDist = Math.hypot(localActor.x - c.x, localActor.y - c.y) / 16;
      forgeVol = tilesDist <= 5 ? 0.7 : Math.max(0, 0.7 * (1 - (tilesDist - 5) / 5));
    }
    const inDining = localActor ? findZoneAtPx(level, localActor.x, localActor.y)?.id === 'nha_an' : false;
    this.forgeLoop = this.ensureLoop(this.forgeLoop, 'sfx-forge_loop', forgeVol > 0.02, forgeVol);
    this.canteenLoop = this.ensureLoop(this.canteenLoop, 'sfx-canteen_loop', diningOn && inDining, 0.7);

    // 4. Hành động thế giới (búa R3, dũa, bát đũa, cảnh báo lính ?, !, xột xoạt, gõ tường)
    if (state.actors.ut_ren?.busyActionId === 'craft_R3') {
      this.hammerTimerMs -= deltaMs;
      if (this.hammerTimerMs <= 0) {
        this.hammerTimerMs = 600;
        this.playOne('sfx-hammer', { volume: 0.9, detune: Math.round((Math.random() * 2 - 1) * 50) });
      }
    } else {
      this.hammerTimerMs = 0;
    }

    const filingNow = Object.values(state.actors).some((a) => a.busyActionId === 'file_bars');
    this.fileLoop = this.ensureLoop(this.fileLoop, 'sfx-file_loop', filingNow, 0.9);
    if (state.night30FileUncoveredFlashMs > 0 && this.lastUncoveredFlash <= 0) {
      this.playOne('sfx-file', { volume: 1.0, rate: 0.96 + Math.random() * 0.08 });
    }
    this.lastUncoveredFlash = state.night30FileUncoveredFlashMs;

    if (state.cluesRead.length > this.prevCluesCount) {
      if (state.cluesRead.includes('clue_1')) {
        this.playOne('sfx-dishes', { volume: 0.95, detune: Math.round((Math.random() * 2 - 1) * 100) });
      }
      this.prevCluesCount = state.cluesRead.length;
    }

    const totalSus = Object.values(state.actors).reduce((s, a) => s + a.suspicion, 0);
    const nowMs = this.scene.time.now;
    if (totalSus > this.prevTotalSuspicion && nowMs - this.lastAlertMs > 300) {
      this.lastAlertMs = nowMs;
      this.playOne('sfx-alert', { volume: 1.0 });
    }
    this.prevTotalSuspicion = totalSus;

    const curPauseUids = new Set(state.enemies.filter((e) => e.alertState === 'pause').map((e) => e.uid));
    for (const uid of curPauseUids) {
      if (!this.prevPauseUids.has(uid)) {
        this.playOne('sfx-guard_question', { volume: 0.75, detune: Math.round((Math.random() * 2 - 1) * 40) });
        break;
      }
    }
    this.prevPauseUids = curPauseUids;

    const curDownedUids = new Set(state.enemies.filter((e) => e.alertState === 'downed').map((e) => e.uid));
    for (const uid of curDownedUids) {
      if (!this.prevDownedUids.has(uid)) {
        this.playOne('sfx-takedown', { volume: 1.0 });
        break;
      }
    }
    this.prevDownedUids = curDownedUids;

    if (this.knockTapQueue.length > 0) {
      const nextQueue: typeof this.knockTapQueue = [];
      for (const item of this.knockTapQueue) {
        item.delayMs -= deltaMs;
        if (item.delayMs <= 0) {
          this.playKnockTap(item.key, item.volume, item.detune);
        } else {
          nextQueue.push(item);
        }
      }
      this.knockTapQueue = nextQueue;
    }

    const recent = state.knockState.recentWords;
    if (recent.length > 0) {
      const latest = recent[recent.length - 1];
      if (latest.tick !== this.lastKnockTick) {
        // T-024: phát lần lượt MỌI lượt gõ mới (Ông Cả gõ 2–3 câu cùng tick), theo nhịp riêng nếu có (nhịp bước).
        const fresh = recent.filter(
          (e) => e.tick > this.lastKnockTick && (!localActor || canHearKnockEntry(state, e, localActor.x, localActor.y))
        );
        this.lastKnockTick = latest.tick;
        for (const tap of buildKnockPlayback(fresh)) {
          const key = `sfx-knock_${tap.entry.audioKey}${tap.long ? '_long' : ''}`;
          const detune = Math.round((Math.random() * 2 - 1) * KNOCK_RULES.detuneMaxCents);
          const volume = tap.entry.sender === 'ong_ca' ? 0.65 : 0.85;
          if (tap.offsetMs === 0) {
            this.playKnockTap(key, volume, detune);
          } else {
            this.knockTapQueue.push({ delayMs: tap.offsetMs, key, volume, detune });
          }
        }
      }
    }

    // T-045 #8: sự kiện "xột xoạt" (máy khách nhận tick qua snapshot, không nhận thanh ẩn).
    const rustleTick = getRustleTick(state);
    if (rustleTick !== null && rustleTick !== this.lastRustleTick) {
      this.lastRustleTick = rustleTick;
      this.playOne('sfx-rustle', { volume: 0.9, detune: Math.round((Math.random() * 2 - 1) * 100) });
    }

    // 5. Dòng thời gian âm thanh Đêm 30 (`night30_m1` 90 s hoặc `night30` đầy đủ 585 s)
    if (isNight) {
      const sec = state.phaseElapsedMs / 1000;
      const isFull = state.phase === 'night30';
      const isQuiet = isFull
        ? state.night30Phase === 'quiet_newyear' || state.night30Phase === 'h5_wait'
        : sec >= 30 && sec < 35;
      const isContinuous = isFull
        ? state.night30Phase === 'continuous'
        : sec >= 35 && sec < 85;
      const isSparse = isFull
        ? state.night30Phase === 'sparse'
        : sec >= 85 && sec < 90;
      const nightMusicOn = isFull ? !isQuiet && !isSparse : sec < 30 || (sec >= 35 && sec < 85);
      const nightVol = isQuiet ? 0 : isContinuous ? 0.25 : 0.55;
      this.bgmNight = this.ensureLoop(this.bgmNight, 'bgm-night30', nightMusicOn && !isQuiet, nightVol);
      this.wavesLoop = this.ensureLoop(this.wavesLoop, 'sfx-waves_loop', true, 0.35);

      const triggerAt = (id: string, targetSec: number, fn: () => void) => {
        if (sec >= targetSec && !this.n30FiredEvents.has(id)) {
          this.n30FiredEvents.add(id);
          fn();
        }
      };

      if (isFull) {
        NIGHT30_FULL.firecrackers.forEach((fc, idx) => {
          triggerAt(`fmatch_${idx}`, Math.max(0, fc.startSec - fc.warnLeadSec), () =>
            this.playOne('sfx-match', { volume: 1.0 })
          );
          if (fc.maskLevel === 1) {
            triggerAt(`ffc_${idx}`, fc.startSec, () =>
              this.playOne('sfx-firecracker_string', { volume: 1.0 })
            );
          }
        });
      } else {
        triggerAt('match1', 4, () => this.playOne('sfx-match', { volume: 1.0 }));
        triggerAt('fc1', 6, () => this.playOne('sfx-firecracker_string', { volume: 1.0 }));
        triggerAt('match2', 16, () => this.playOne('sfx-match', { volume: 1.0 }));
        triggerAt('fc2', 18, () => this.playOne('sfx-firecracker_string', { volume: 1.0 }));
        triggerAt('match3', 33, () => this.playOne('sfx-match', { volume: 1.0 }));
      }

      this.fcContinuousLoop = this.ensureLoop(
        this.fcContinuousLoop,
        'sfx-firecracker_continuous',
        isContinuous,
        1.0
      );
      this.fcSparseLoop = this.ensureLoop(this.fcSparseLoop, 'sfx-firecracker_sparse', isSparse, 0.8);
      if (isSparse) {
        triggerAt(`pop_${Math.floor(sec / 1.5)}`, Math.floor(sec / 1.5) * 1.5, () =>
          this.playOne('sfx-firecracker', { volume: 0.75, detune: Math.round((Math.random() * 2 - 1) * 150) })
        );
      }
      this.alarmLoop = this.ensureLoop(
        this.alarmLoop,
        'sfx-gong_alarm',
        state.night30Outcome === 'alarm' || state.canhGiac >= 2,
        0.9
      );
      if (isContinuous || state.night30Outcome === 'alarm' || state.canhGiac >= 2) {
        this.loudBurstMs = Math.max(this.loudBurstMs, 150);
      }
    } else {
      this.bgmNight = this.ensureLoop(this.bgmNight, 'bgm-night30', false, 0);
      this.wavesLoop = this.ensureLoop(this.wavesLoop, 'sfx-waves_loop', false, 0);
      this.fcContinuousLoop = this.ensureLoop(this.fcContinuousLoop, 'sfx-firecracker_continuous', false, 0);
      this.fcSparseLoop = this.ensureLoop(this.fcSparseLoop, 'sfx-firecracker_sparse', false, 0);
      this.alarmLoop = this.ensureLoop(this.alarmLoop, 'sfx-gong_alarm', false, 0);
      this.n30FiredEvents.clear();
    }
    this.lastGameAudioDbfs = this.loudBurstMs > 0 || state.canhGiac >= 2 ? -8 : -28;
  }

  public destroy(): void {
    const loops = [
      this.bgmDay,
      this.bgmNight,
      this.wavesLoop,
      this.forgeLoop,
      this.canteenLoop,
      this.fileLoop,
      this.fcContinuousLoop,
      this.fcSparseLoop,
      this.alarmLoop,
    ];
    for (const s of loops) {
      if (s) s.stop();
    }
    if (this.knockVoice) {
      this.knockVoice.stop();
      this.knockVoice.destroy();
      this.knockVoice = null;
    }
  }
}
