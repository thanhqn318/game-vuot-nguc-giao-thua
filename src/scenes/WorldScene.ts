import Phaser from 'phaser';
import { BUILD_CONFIG } from '../config';
import { CAMERA_RULES } from '../data/camera';
import { ACTOR_ORDER, RUN_RULES } from '../data/characters';
import { ENEMY_STATS } from '../data/enemies';
import { FULL_DOCK_SPOTS } from '../data/levelsFull';
import { loadSettings } from '../data/settings';
import { SUSPICION } from '../data/suspicion';
import { TILE_DEFS } from '../data/tiles';
import { W3_STORY } from '../data/puzzles';
import { findNearestInteractable, getInteractPrompt } from '../sim/interact';
import { isAtKnockSpot } from '../sim/storyEvents';
import { getLevel, levelSizePx, pxToTile, TILE, tileCenterPx, tileCharAt, tileDefAt } from '../sim/level';
import { EndingTruthPayload, PeerSession } from '../net';
import { Recording, SimSession } from '../sim/session';
import { cloneState, fullParams, LOCAL_PLAYER, soloParams } from '../sim/state';
import { ActorId, CommandDraft, EnemyState, GameState, HeldInput, PhaseId, PingKind, PlayerId, VoiceLevel } from '../sim/types';
import { castSightRay, enemyVisionRangePx, hasLineOfSight } from '../sim/vision';
import { isSoundMaskActive } from '../sim/zones';
import { AudioDirector } from '../systems/audioDirector';
import { installDebugHook } from '../systems/debug';
import { KeyboardInput, sameInput } from '../systems/keyboardInput';
import { getActiveSaveSlot, SaveSlotIndex, setActiveSaveSlot, writeSaveSlot } from '../systems/storage';
import { createVnText } from '../ui/bitmapFont';
import { createVoiceModule, isLocalTransmissionBlocked, loadEarsOnPref, loadVoicePrefs, ProximityVoice, VoiceModule } from '../voice';

export const REGISTRY_SESSION = 'session';
export const REGISTRY_PEER_SESSION = 'peerSession';
export const REGISTRY_ENDING_TRUTH = 'endingTruth';
export const REGISTRY_LOCAL_PLAYER = 'localPlayerId';
export const REGISTRY_KNOCK_PANEL = 'knockPanelOpen';
export const REGISTRY_NOTEBOOK_PANEL = 'notebookPanelOpen';
export const REGISTRY_VOICE_MODULE = 'voiceModule';
export const REGISTRY_WHISPER_OPEN = 'whisperOpen';
export const REGISTRY_SELECTED_PING = 'selectedPingKind';
export const REGISTRY_SOLO_PAUSE = 'soloPauseOpen';
export const REGISTRY_STAGE_SNAPSHOT = 'stageSnapshot';
export const REGISTRY_APPLY_SETTINGS = 'applySettingsFn';

const SPRITE_FOOT_OFFSET = 3;
const VIEW_W = 480;
const VIEW_H = 270;

export interface WorldInitData {
  mainActor?: ActorId;
  seed?: number;
  levelId?: string;
  earsOn?: boolean;
  replay?: Recording;
  peerSession?: PeerSession;
  savedState?: GameState;
  saveSlot?: SaveSlotIndex;
}

interface ActorVisual {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  suspicionBg: Phaser.GameObjects.Rectangle;
  suspicionFill: Phaser.GameObjects.Rectangle;
  searchLamp: Phaser.GameObjects.Arc;
  progressBg: Phaser.GameObjects.Rectangle;
  progressFill: Phaser.GameObjects.Rectangle;
  progressTag: Phaser.GameObjects.BitmapText;
  bubbleText: Phaser.GameObjects.BitmapText;
  prevX: number;
  prevY: number;
}

interface EnemyVisual {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  cone: Phaser.GameObjects.Graphics;
  bubbleText: Phaser.GameObjects.BitmapText;
  prevX: number;
  prevY: number;
}

/**
 * Lớp thế giới 480×270 (camera zoom 2 trên canvas 960×540).
 * Scene KHÔNG sửa GameState: đọc bàn phím → gửi lệnh vào SimSession → vẽ lại từ session.state.
 */
export class WorldScene extends Phaser.Scene {
  private session!: SimSession;
  private peerSession: PeerSession | null = null;
  private attachedLocalAudioStream: MediaStream | null = null;
  private spatialTimerMs = 0;
  private keyboard!: KeyboardInput;
  private voice!: VoiceModule;
  private audio!: AudioDirector;
  private replaying = false;
  private lastSentInput: HeldInput | null = null;
  private requireInteractRelease = false;
  /** T-030: phím gõ (E / tay cầm A) khung trước — bắt cạnh bấm xuống. */
  private prevKnockKeyHeld = false;
  /** T-030: `this.time.now` lúc bấm xuống để gõ; −1 = không đang giữ để gõ. */
  private knockPressAt = -1;
  /** T-031: nhân vật đang giữ E để gõ — đổi nhân vật giữa chừng thì hủy cú giữ. */
  private knockPressActor: ActorId | null = null;
  private lastVoiceLevel: VoiceLevel = 0;
  private followed: ActorId | null = null;
  private activeSaveSlot: SaveSlotIndex = 1;
  private stageSavedPhase: PhaseId | null = null;
  private stageSnapshot: GameState | null = null;
  private night30Checkpoint: GameState | undefined = undefined;

  private camScrollX = 0;
  private camScrollY = 0;
  private camStartX = 0;
  private camStartY = 0;
  private switching = false;
  private switchElapsedMs = 0;

  private tileSprites = new Map<string, Phaser.GameObjects.Image>();
  private lastTileFrames = new Map<string, number>();
  private actorVisuals: Partial<Record<ActorId, ActorVisual>> = {};
  private enemyVisuals = new Map<string, EnemyVisual>();
  private crateSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private activeMarker!: Phaser.GameObjects.Rectangle;
  private staminaBg!: Phaser.GameObjects.Rectangle;
  private staminaFill!: Phaser.GameObjects.Rectangle;
  private maskGraphics!: Phaser.GameObjects.Graphics;
  private pingGraphics!: Phaser.GameObjects.Graphics;
  private pingLabels: Phaser.GameObjects.BitmapText[] = [];
  private interactCornerMarker!: Phaser.GameObjects.Graphics;
  private interactPromptBg!: Phaser.GameObjects.Rectangle;
  private interactPromptText!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('WorldScene');
  }

  public create(data?: WorldInitData): void {
    this.replaying = Boolean(data?.replay);
    this.peerSession = data?.peerSession ?? null;
    this.attachedLocalAudioStream = null;
    this.spatialTimerMs = 0;
    this.activeSaveSlot = data?.saveSlot ?? getActiveSaveSlot();
    setActiveSaveSlot(this.activeSaveSlot);
    const params =
      data?.replay?.params ??
      (data?.levelId === 'full'
        ? fullParams(data?.mainActor, data?.seed, data?.earsOn ?? loadEarsOnPref())
        : soloParams(data?.mainActor, data?.seed, data?.levelId, data?.earsOn ?? loadEarsOnPref()));
    this.session = this.peerSession?.getHostSimSession() ?? new SimSession(params, data?.savedState);
    if (data?.replay) {
      for (const cmd of data.replay.commands) this.session.receive(cmd);
    }
    this.voice = createVoiceModule(BUILD_CONFIG.voiceTier);
    const m3Settings = loadSettings();
    this.voice.updatePrefs?.({ pttEnabled: m3Settings.pttEnabled, sensitivityDb: m3Settings.micGainDb });
    if (this.voice instanceof ProximityVoice && 'context' in this.sound && this.sound.context instanceof AudioContext) {
      this.voice.setAudioContext(this.sound.context);
    }
    if (this.voice.metersMic && !loadVoicePrefs().noMicMode && m3Settings.micConsentAccepted) {
      void this.voice.start().then(() => {
        if (this.peerSession && this.voice instanceof ProximityVoice) {
          const st = this.voice.getLocalStream();
          if (st) {
            this.attachedLocalAudioStream = st;
            this.peerSession.attachLocalAudioStream(st);
          }
        }
      });
    }
    if (this.peerSession) {
      if (this.voice instanceof ProximityVoice) {
        for (const [peerId, stream] of this.peerSession.getRemoteAudioStreams()) {
          this.voice.attachRemoteStream(peerId, stream);
        }
      }
      this.peerSession.updateEvents({
        onRemoteAudioStream: ({ peerId, stream }) => {
          if (this.voice instanceof ProximityVoice) {
            this.voice.attachRemoteStream(peerId, stream);
          }
        },
        onPeerPresence: ({ peerId, status }) => {
          if (status === 'disconnected' && this.voice instanceof ProximityVoice) {
            this.voice.detachRemoteStream(peerId);
          }
        },
        onEndingTruth: (truth: EndingTruthPayload) => {
          this.registry.set(REGISTRY_ENDING_TRUTH, truth);
          this.goToEnding();
        },
        onHostMigrated: () => {
          const migrated = this.peerSession?.getHostSimSession();
          if (migrated) {
            this.session = migrated;
            this.registry.set(REGISTRY_SESSION, this.session);
          }
        },
      });
    }
    this.registry.set(REGISTRY_SESSION, this.peerSession?.currentRole === 'guest' ? null : this.session);
    this.registry.set(REGISTRY_PEER_SESSION, this.peerSession);
    this.registry.set(REGISTRY_ENDING_TRUTH, null);
    this.registry.set(REGISTRY_LOCAL_PLAYER, this.localPlayerId());
    this.registry.set(REGISTRY_KNOCK_PANEL, false);
    this.registry.set(REGISTRY_NOTEBOOK_PANEL, false);
    this.registry.set(REGISTRY_VOICE_MODULE, this.voice);
    this.registry.set(REGISTRY_WHISPER_OPEN, false);
    this.registry.set(REGISTRY_SELECTED_PING, null);
    this.registry.set(REGISTRY_SOLO_PAUSE, false);

    const initState = this.currentState();
    this.stageSavedPhase = initState.phase;
    this.stageSnapshot = cloneState(initState);
    this.night30Checkpoint =
      initState.phase === 'night30' || initState.phase === 'night30_m1' ? cloneState(initState) : undefined;
    this.registry.set(REGISTRY_STAGE_SNAPSHOT, this.stageSnapshot);
    if (!this.replaying && this.peerSession?.currentRole !== 'guest') {
      writeSaveSlot(this.activeSaveSlot, this.stageSnapshot, this.night30Checkpoint);
    }
    this.audio = new AudioDirector(this, initState);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.audio?.destroy();
      this.voice?.stop();
    });
    this.lastSentInput = null;
    this.requireInteractRelease = false;
    this.prevKnockKeyHeld = false;
    this.knockPressAt = -1;
    this.knockPressActor = null;
    this.lastVoiceLevel = 0;
    this.followed = null;
    this.switching = false;
    this.switchElapsedMs = 0;
    this.tileSprites.clear();
    this.lastTileFrames.clear();
    this.actorVisuals = {};
    this.enemyVisuals.clear();
    this.crateSprites.clear();

    const level = getLevel(initState.levelId);
    const size = levelSizePx(level);
    const cam = this.cameras.main;
    cam.setZoom(2);
    cam.setRoundPixels(true);
    cam.setBackgroundColor(0x14101a);

    this.buildTilemap();
    this.maskGraphics = this.add.graphics().setDepth(4);
    this.pingGraphics = this.add.graphics().setDepth(27);
    this.pingLabels = [];
    this.interactCornerMarker = this.add.graphics().setDepth(15);
    this.interactPromptBg = this.add
      .rectangle(0, 0, 80, 12, 0x14101a, 0.86)
      .setStrokeStyle(0.5, 0xf2e8d0)
      .setOrigin(0.5, 1)
      .setDepth(25)
      .setVisible(false);
    this.interactPromptText = createVnText(this, 0, 0, '', 0xffd35c)
      .setOrigin(0.5, 1)
      .setScale(0.5)
      .setDepth(26)
      .setVisible(false);

    this.createActorsVisual();
    for (const enemy of initState.enemies) this.createOneEnemyVisual(enemy);
    this.keyboard = new KeyboardInput(this);
    this.registry.set(REGISTRY_APPLY_SETTINGS, () => {
      const s = loadSettings();
      this.keyboard.applyBindings(s.keyBindings);
      this.voice?.updatePrefs?.({ pttEnabled: s.pttEnabled, sensitivityDb: s.micGainDb });
    });

    const initActor = this.localActor();
    if (initActor) {
      const a = initState.actors[initActor];
      this.camScrollX = this.clampScroll(a.x - VIEW_W / 2, size.w, VIEW_W);
      this.camScrollY = this.clampScroll(a.y - VIEW_H / 2, size.h, VIEW_H);
      this.followed = initActor;
      cam.centerOn(Math.round(this.camScrollX) + VIEW_W / 2, Math.round(this.camScrollY) + VIEW_H / 2);
    }

    installDebugHook({
      isActive: () => this.sys.isActive(),
      session: () => this.peerSession?.getHostSimSession() ?? this.session,
      voice: () => this.voice,
      cameraState: () => {
        this.syncCameraStep(0);
        return {
          scrollX: Math.round(this.camScrollX),
          scrollY: Math.round(this.camScrollY),
          switching: this.switching,
        };
      },
      restart: (opts) => {
        if (this.scene.isActive('TitleScene')) this.scene.stop('TitleScene');
        if (this.scene.isActive('LobbyScene')) this.scene.stop('LobbyScene');
        if (this.scene.isActive('EndingScene')) this.scene.stop('EndingScene');
        this.scene.stop('UiScene');
        this.scene.start('WorldScene', opts);
      },
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.replaying) return;
      const selectedPing = this.registry.get(REGISTRY_SELECTED_PING) as PingKind | null;
      if (!selectedPing) return;
      const wp = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      this.sendCmd({ type: 'send_ping', playerId: this.localPlayerId(), kind: selectedPing, x: wp.x, y: wp.y });
      this.registry.set(REGISTRY_SELECTED_PING, null);
    });

    this.scene.launch('UiScene');
    this.renderState();
  }

  private clampScroll(val: number, mapSpan: number, viewSpan: number): number {
    if (mapSpan <= viewSpan) return (mapSpan - viewSpan) / 2;
    return Math.max(0, Math.min(mapSpan - viewSpan, val));
  }

  private localPlayerId(): PlayerId {
    return this.peerSession ? this.peerSession.myPlayerId : LOCAL_PLAYER;
  }

  private currentState(): GameState {
    if (this.peerSession) {
      return this.peerSession.getLocalState() ?? this.session.state;
    }
    return this.session.state;
  }

  private sendCmd(draft: CommandDraft): void {
    if (this.peerSession) {
      this.peerSession.sendCommand(draft);
    } else {
      this.session.enqueue(draft);
    }
  }

  private buildTilemap(): void {
    const state = this.currentState();
    const level = getLevel(state.levelId);
    const h = level.grid.length;
    const w = level.grid[0].length;
    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const ch = tileCharAt(level, state, tx, ty);
        const def = TILE_DEFS[ch];
        if (!def) continue;
        const k = `${tx},${ty}`;
        const spr = this.add
          .image(tx * TILE + TILE / 2, ty * TILE + TILE / 2, 'tiles-prison', def.frame)
          .setDepth(1);
        this.tileSprites.set(k, spr);
        this.lastTileFrames.set(k, def.frame);
      }
    }
    for (const [id, c] of Object.entries(state.cratePositions)) {
      const spr = this.add.sprite(c.x, c.y, 'tiles-prison', 7).setDepth(8);
      this.crateSprites.set(id, spr);
    }
  }

  private createActorsVisual(): void {
    const state = this.currentState();
    this.activeMarker = this.add.rectangle(0, 0, 12, 6, 0xffd35c, 0.35).setDepth(5).setOrigin(0.5, 1);
    this.staminaBg = this.add.rectangle(0, 0, 12, 1, 0x14101a, 0.85).setDepth(21).setOrigin(0, 0).setVisible(false);
    this.staminaFill = this.add.rectangle(0, 0, 12, 1, 0xf2e8d0, 1).setDepth(22).setOrigin(0, 0).setVisible(false);

    for (const id of ACTOR_ORDER) {
      const a = state.actors[id];
      const ry = a.y + SPRITE_FOOT_OFFSET;
      const shadow = this.add.ellipse(a.x, ry - 1, 10, 4, 0x14101a, 0.45).setDepth(6);
      const sprite = this.add.sprite(a.x, ry, `spr-${id}`, 0).setOrigin(0.5, 1).setDepth(10);
      this.playIfExists(sprite, `${id}-idle_down`);
      const suspicionBg = this.add.rectangle(a.x, ry - 27, 16, 2, 0x14101a).setDepth(20).setVisible(false);
      const suspicionFill = this.add
        .rectangle(a.x - 8, ry - 27, 0, 2, 0xffd35c)
        .setDepth(21)
        .setOrigin(0, 0.5)
        .setVisible(false);
      const searchLamp = this.add.circle(a.x, ry - 32, 3, 0xffd35c).setDepth(22).setStrokeStyle(1, 0x14101a).setVisible(false);
      const progressBg = this.add.rectangle(a.x, ry - 31, 16, 2, 0x14101a).setDepth(22).setVisible(false);
      const progressFill = this.add
        .rectangle(a.x - 8, ry - 31, 0, 2, 0xf2e8d0)
        .setDepth(23)
        .setOrigin(0, 0.5)
        .setVisible(false);
      const progressTag = createVnText(this, a.x, ry - 35, '', 0xffd35c)
        .setOrigin(0.5, 1)
        .setScale(0.45)
        .setDepth(24)
        .setVisible(false);
      const bubbleText = createVnText(this, a.x, ry - 38, '', 0xf2e8d0)
        .setOrigin(0.5, 1)
        .setScale(0.5)
        .setDepth(25)
        .setVisible(false);
      this.actorVisuals[id] = {
        sprite,
        shadow,
        suspicionBg,
        suspicionFill,
        searchLamp,
        progressBg,
        progressFill,
        progressTag,
        bubbleText,
        prevX: a.x,
        prevY: a.y,
      };
    }
  }

  private enemyTexKey(enemy: EnemyState): string {
    if (enemy.kind === 'cai_hua') return 'cai_hua';
    if (enemy.kind === 'bay_than') return 'bay_than';
    if (enemy.kind === 'suspect') {
      if (enemy.suspectId === 'do_luong') return 'suspect_b';
      if (enemy.suspectId === 'nam_cuoi') return 'suspect_c';
      return 'suspect';
    }
    return 'guard';
  }

  private createOneEnemyVisual(enemy: EnemyState): void {
    const tex = this.enemyTexKey(enemy);
    const ry = enemy.y + SPRITE_FOOT_OFFSET;
    const cone = this.add.graphics().setDepth(3);
    const shadow = this.add.ellipse(enemy.x, ry - 1, 10, 4, 0x14101a, 0.45).setDepth(6);
    const sprite = this.add.sprite(enemy.x, ry, `spr-${tex}`, 0).setOrigin(0.5, 1).setDepth(11);
    const bubbleText = createVnText(this, enemy.x, ry - 30, '', 0xffd35c)
      .setOrigin(0.5, 1)
      .setScale(0.5)
      .setDepth(26)
      .setVisible(false);
    this.playIfExists(sprite, `${tex}-idle_down`);
    this.enemyVisuals.set(enemy.uid, { sprite, shadow, cone, bubbleText, prevX: enemy.x, prevY: enemy.y });
  }

  private syncDynamicEnemyVisuals(): void {
    const enemies = this.currentState().enemies;
    const liveUids = new Set(enemies.map((e) => e.uid));
    for (const [uid, vis] of this.enemyVisuals.entries()) {
      if (!liveUids.has(uid)) {
        vis.cone.destroy();
        vis.shadow.destroy();
        vis.sprite.destroy();
        vis.bubbleText.destroy();
        this.enemyVisuals.delete(uid);
      }
    }
    for (const enemy of enemies) {
      if (!this.enemyVisuals.has(enemy.uid)) {
        this.createOneEnemyVisual(enemy);
      }
    }
  }

  private playIfExists(sprite: Phaser.GameObjects.Sprite, key: string): void {
    if (this.anims.exists(key)) sprite.play(key, true);
  }

  private localActor(): ActorId | null {
    return this.currentState().players[this.localPlayerId()]?.actorId ?? null;
  }

  /** Nút A tay cầm đầu tiên (GDD §3.1: A = Tương tác / gõ). */
  private padAHeld(): boolean {
    const pad = this.input.gamepad?.pad1;
    return Boolean(pad && pad.A);
  }

  /**
   * T-030: gõ tường bằng E / tay cầm A (GDD §3.1, §5.5).
   * - Đứng ở góc gõ (tương tác gần nhất là dấu gõ), bàn gõ đang đóng: nhấn E = mở bàn gõ
   *   (từ 20:00, W3 chưa xong: đồng thời bắt đầu W3 với Ông Cả).
   * - Bàn gõ đang mở và đứng ở góc gõ: mỗi lần bấm E là một tiếng gõ — bấm xuống gửi `knock_press`, nhả gửi
   *   `knock_tap` kèm thời lượng giữ (giống nút "Giữ để gõ"). E không gây tương tác nào khác lúc này.
   */
  private handleKnockKeys(state: GameState, heldIn: HeldInput): HeldInput {
    const pid = this.localPlayerId();
    const padA = this.padAHeld();
    let held = padA && !heldIn.interact ? { ...heldIn, interact: true } : heldIn;
    const keyHeld = held.interact;
    const justDown = keyHeld && !this.prevKnockKeyHeld;
    this.prevKnockKeyHeld = keyHeld;

    const aid = this.localActor();
    const actor = aid ? state.actors[aid] : null;
    const atKnock = Boolean(actor && isAtKnockSpot(state, actor));
    const boardOpen = Boolean(this.registry.get(REGISTRY_KNOCK_PANEL));

    // T-031: đang giữ mà rời góc gõ / đóng bàn / đổi nhân vật → HỦY cú giữ (không ghi tiếng gõ, sim chạy lại
    // đồng hồ ngắt từ ngay). Phím vẫn đang giữ thì phải nhả ra mới tương tác tiếp, tránh E lỡ tay mở thứ khác.
    if (this.knockPressAt >= 0 && (!boardOpen || !atKnock || aid !== this.knockPressActor)) {
      this.cancelKnockKey();
      if (keyHeld) this.requireInteractRelease = true;
    }

    if (boardOpen && atKnock) {
      if (justDown && this.knockPressAt < 0) {
        this.knockPressAt = this.time.now;
        this.knockPressActor = aid;
        this.sendCmd({ type: 'knock_press', playerId: pid });
      } else if (!keyHeld && this.knockPressAt >= 0) {
        this.releaseKnockKey();
      }
      return { ...held, interact: false };
    }

    if (!boardOpen && justDown && actor && findNearestInteractable(state, actor)?.kind === 'knock') {
      this.registry.set(REGISTRY_KNOCK_PANEL, true);
      if (state.clockMinutes >= W3_STORY.unlockMinutes && !state.puzzlesSolved.W3) {
        this.sendCmd({ type: 'w3_start', playerId: pid });
      }
      // Cú nhấn này chỉ để mở bàn; phải nhả E rồi bấm lại mới gõ / tương tác.
      this.requireInteractRelease = true;
      held = { ...held, interact: false };
    }
    return held;
  }

  private releaseKnockKey(): void {
    const dur = Math.max(0, Math.round(this.time.now - this.knockPressAt));
    this.knockPressAt = -1;
    this.knockPressActor = null;
    this.sendCmd({ type: 'knock_tap', playerId: this.localPlayerId(), durationMs: dur });
  }

  /** T-031: bỏ cú giữ E đang dở (rời góc, đóng bàn, mở chat, tạm dừng, đổi nhân vật) — không ghi tiếng gõ. */
  private cancelKnockKey(): void {
    if (this.knockPressAt < 0) return;
    this.knockPressAt = -1;
    this.knockPressActor = null;
    this.sendCmd({ type: 'knock_cancel', playerId: this.localPlayerId() });
  }

  private readInputIntoCommands(deltaMs: number): void {
    if (this.replaying) return;
    const whisperOpen = Boolean(this.registry.get(REGISTRY_WHISPER_OPEN));
    this.keyboard.setBlocked(whisperOpen);
    // T-031: mở ô chat khi đang giữ E gõ → hủy cú giữ (bàn phím bị khóa nên sẽ không thấy lệnh nhả thật).
    if (whisperOpen && this.knockPressAt >= 0) {
      this.cancelKnockKey();
      this.prevKnockKeyHeld = false;
    }

    const pid = this.localPlayerId();
    const state = this.currentState();
    const acts = this.keyboard.actions();
    let held = this.keyboard.held();

    if (acts.pause) {
      if (this.peerSession) {
        if (this.peerSession.currentPauseState.status === 'paused') {
          this.peerSession.requestResume();
        } else {
          this.peerSession.requestPause();
        }
      } else {
        this.registry.set(REGISTRY_SOLO_PAUSE, !Boolean(this.registry.get(REGISTRY_SOLO_PAUSE)));
      }
    }

    const pausedOnline = this.peerSession?.currentPauseState.status === 'paused';
    const pausedSolo = !this.peerSession && Boolean(this.registry.get(REGISTRY_SOLO_PAUSE));
    if (pausedOnline || pausedSolo) {
      // T-031: tạm dừng khi đang giữ E gõ → hủy cú giữ; sau khi tiếp tục phải nhả E rồi bấm lại.
      if (this.knockPressAt >= 0) {
        this.cancelKnockKey();
        this.requireInteractRelease = true;
      }
      return;
    }

    if (acts.switchTo) {
      if (held.interact) this.requireInteractRelease = true;
      // T-031: hủy cú giữ của nhân vật cũ TRƯỚC lệnh đổi, để lệnh nhả không bị tính cho nhân vật mới.
      this.cancelKnockKey();
      this.sendCmd({ type: 'switch_actor', playerId: pid, actorId: acts.switchTo });
    }
    if (acts.aiOrder) this.sendCmd({ type: 'ai_order', playerId: pid });
    if (acts.wait) {
      if (this.peerSession) {
        this.peerSession.toggleWaitReady();
      } else {
        this.sendCmd({ type: 'skip_phase', playerId: pid });
      }
    }
    if (acts.skill) this.sendCmd({ type: 'skill', playerId: pid });
    if (acts.knock) {
      this.registry.set(REGISTRY_KNOCK_PANEL, !Boolean(this.registry.get(REGISTRY_KNOCK_PANEL)));
    }
    if (acts.notebook) {
      this.registry.set(REGISTRY_NOTEBOOK_PANEL, !Boolean(this.registry.get(REGISTRY_NOTEBOOK_PANEL)));
    }
    if (acts.mute) {
      const muted = Boolean(state.players[pid]?.mutedUntilPhaseEnd);
      this.sendCmd({ type: 'toggle_mute', playerId: pid, muted: !muted });
    }
    if (acts.whisperOpen) {
      this.registry.set(REGISTRY_WHISPER_OPEN, true);
    }
    if (acts.pingQuick) {
      const aid = this.localActor();
      const a = aid ? state.actors[aid] : null;
      if (a) {
        this.sendCmd({ type: 'send_ping', playerId: pid, kind: 'attention', x: a.x, y: a.y });
      }
    }
    if (acts.chillToggle) {
      this.sendCmd({ type: 'set_ears_on', playerId: pid, earsOn: !state.earsOn });
    }

    held = this.handleKnockKeys(state, held);

    if (this.requireInteractRelease) {
      if (!held.interact) this.requireInteractRelease = false;
      else held = { ...held, interact: false };
    }

    if (!this.lastSentInput || !sameInput(held, this.lastSentInput)) {
      this.sendCmd({ type: 'input', playerId: pid, input: held });
      this.lastSentInput = held;
    }

    this.voice.tick?.(deltaMs, {
      pttHeld: this.keyboard.pttHeld(),
      gameAudioDbfs: this.audio.currentGameAudioDbfs(),
    });
    const level = this.voice.currentLevel();
    if (level !== this.lastVoiceLevel) {
      if (this.peerSession) {
        this.peerSession.setLocalVoiceLevel(level);
      }
      this.sendCmd({ type: 'voice_level', playerId: pid, level });
      this.lastVoiceLevel = level;
    }

    if (acts.debugEnd && BUILD_CONFIG.debug) this.goToEnding();
  }

  private goToEnding(): void {
    this.audio?.destroy();
    this.voice?.stop();
    this.scene.stop('UiScene');
    this.scene.start('EndingScene');
  }

  public override update(_time: number, delta: number): void {
    this.readInputIntoCommands(delta);

    if (this.peerSession) {
      if (this.voice instanceof ProximityVoice) {
        const localStream = this.voice.getLocalStream();
        if (localStream && localStream !== this.attachedLocalAudioStream) {
          this.attachedLocalAudioStream = localStream;
          this.peerSession.attachLocalAudioStream(localStream);
        }
      }
      const paused = this.peerSession.currentPauseState.status === 'paused';
      if (!paused) {
        if (this.peerSession.currentRole === 'host') {
          this.peerSession.stepHostFrame(delta);
        } else if (this.peerSession.currentRole === 'guest') {
          this.peerSession.predictor.stepVisual(delta);
        }
      }
    } else {
      if (!this.registry.get(REGISTRY_SOLO_PAUSE)) {
        this.session.update(delta);
      }
    }

    const state = this.currentState();
    if (!this.replaying && this.peerSession?.currentRole !== 'guest' && state.phase !== this.stageSavedPhase) {
      this.stageSavedPhase = state.phase;
      this.stageSnapshot = cloneState(state);
      if ((state.phase === 'night30' || state.phase === 'night30_m1') && !this.night30Checkpoint) {
        this.night30Checkpoint = cloneState(state);
      }
      this.registry.set(REGISTRY_STAGE_SNAPSHOT, this.stageSnapshot);
      writeSaveSlot(this.activeSaveSlot, this.stageSnapshot, this.night30Checkpoint);
    }
    if (state.night30Finished) {
      if (!this.replaying && this.peerSession?.currentRole !== 'guest') {
        writeSaveSlot(this.activeSaveSlot, cloneState(state), this.night30Checkpoint);
      }
      if (this.peerSession?.currentRole === 'host') {
        const truth = this.peerSession.broadcastEndingTruth();
        if (truth) this.registry.set(REGISTRY_ENDING_TRUTH, truth);
        this.goToEnding();
        return;
      }
      if (!this.peerSession) {
        this.goToEnding();
        return;
      }
    }

    if (this.peerSession && this.voice instanceof ProximityVoice) {
      this.spatialTimerMs += delta;
      if (this.spatialTimerMs >= 66) {
        this.spatialTimerMs = 0;
        const pid = this.localPlayerId();
        const paused = this.peerSession.currentPauseState.status === 'paused';
        this.voice.setPaused(paused);
        this.voice.setLocalTransmissionBlocked(paused || isLocalTransmissionBlocked(state, pid));
        this.voice.updateSpatial(state, pid);
      }
    }

    this.audio.update(state, delta, Boolean(this.registry.get(REGISTRY_KNOCK_PANEL)));

    this.syncCameraStep(delta);
    this.renderState();
  }

  private syncCameraStep(deltaMs: number): void {
    const state = this.currentState();
    const level = getLevel(state.levelId);
    const size = levelSizePx(level);
    const mine = this.localActor();
    if (!mine) return;
    const rawTarget = state.actors[mine];
    if (!rawTarget) return;
    const predPos = this.peerSession?.currentRole === 'guest' ? this.peerSession.predictor.currentDisplayPos : null;
    const target = predPos ? { x: predPos.x, y: predPos.y } : rawTarget;

    if (mine !== this.followed) {
      this.followed = mine;
      this.switching = true;
      this.switchElapsedMs = 0;
      this.camStartX = this.camScrollX;
      this.camStartY = this.camScrollY;
    }

    if (this.switching) {
      this.switchElapsedMs = Math.min(CAMERA_RULES.switchMs, this.switchElapsedMs + deltaMs);
      const t = this.switchElapsedMs / CAMERA_RULES.switchMs;
      const ease = 0.5 * (1 - Math.cos(Math.PI * t));
      const destX = this.clampScroll(target.x - VIEW_W / 2, size.w, VIEW_W);
      const destY = this.clampScroll(target.y - VIEW_H / 2, size.h, VIEW_H);
      this.camScrollX = this.camStartX + (destX - this.camStartX) * ease;
      this.camScrollY = this.camStartY + (destY - this.camStartY) * ease;
      if (this.switchElapsedMs >= CAMERA_RULES.switchMs) {
        this.switching = false;
        this.camScrollX = destX;
        this.camScrollY = destY;
      }
    } else {
      const halfDzW = CAMERA_RULES.deadzoneW / 2;
      const halfDzH = CAMERA_RULES.deadzoneH / 2;
      const cx = this.camScrollX + VIEW_W / 2;
      const cy = this.camScrollY + VIEW_H / 2;
      if (target.x < cx - halfDzW) this.camScrollX -= cx - halfDzW - target.x;
      else if (target.x > cx + halfDzW) this.camScrollX += target.x - (cx + halfDzW);
      if (target.y < cy - halfDzH) this.camScrollY -= cy - halfDzH - target.y;
      else if (target.y > cy + halfDzH) this.camScrollY += target.y - (cy + halfDzH);

      this.camScrollX = this.clampScroll(this.camScrollX, size.w, VIEW_W);
      this.camScrollY = this.clampScroll(this.camScrollY, size.h, VIEW_H);
    }

    this.cameras.main.centerOn(Math.round(this.camScrollX) + VIEW_W / 2, Math.round(this.camScrollY) + VIEW_H / 2);
  }

  private renderState(): void {
    const state = this.currentState();
    const level = getLevel(state.levelId);

    // Đồng bộ ô thay đổi (M1_TILE_SCHEDULE / mở khóa 'I')
    for (const [k, spr] of this.tileSprites.entries()) {
      const [txs, tys] = k.split(',');
      const ch = tileCharAt(level, state, Number(txs), Number(tys));
      const frame = TILE_DEFS[ch]?.frame ?? 0;
      if (this.lastTileFrames.get(k) !== frame) {
        spr.setFrame(frame);
        this.lastTileFrames.set(k, frame);
      }
    }

    this.syncDynamicEnemyVisuals();

    for (const [id, c] of Object.entries(state.cratePositions)) {
      this.crateSprites.get(id)?.setPosition(Math.round(c.x), Math.round(c.y));
    }

    // Vùng che tiếng (sọc chéo + viền đứt cho người mù màu) + Hơi nồi nước lá + Vòng khóe mắt
    this.maskGraphics.clear();
    for (const m of level.soundMasks) {
      if (!isSoundMaskActive(state, m)) continue;
      if (m.id === 'mask_dining') {
        const nz = level.zones.find((z) => z.id === 'nha_an');
        if (nz) {
          const rx0 = nz.rect.x * TILE;
          const ry0 = nz.rect.y * TILE;
          const rw = nz.rect.w * TILE;
          const rh = nz.rect.h * TILE;
          this.maskGraphics.fillStyle(0xf0b838, 0.12);
          this.maskGraphics.fillRect(rx0, ry0, rw, rh);
          this.maskGraphics.lineStyle(1, 0xf0b838, 0.35);
          for (let s = 8; s < rw + rh; s += 12) {
            const x1 = rx0 + Math.max(0, s - rh);
            const y1 = ry0 + Math.min(rh, s);
            const x2 = rx0 + Math.min(rw, s);
            const y2 = ry0 + Math.max(0, s - rw);
            this.maskGraphics.lineBetween(x1, y1, x2, y2);
          }
          this.maskGraphics.lineStyle(1, 0xf0b838, 0.55);
          this.maskGraphics.strokeRect(rx0, ry0, rw, rh);
          continue;
        }
      }
      const c = tileCenterPx(m.at);
      const r = m.radiusTiles * TILE;
      this.maskGraphics.fillStyle(0xf0b838, 0.14);
      this.maskGraphics.fillCircle(c.x, c.y, r);
      this.maskGraphics.lineStyle(1, 0xf0b838, 0.35);
      for (let d = -r + 6; d <= r - 6; d += 10) {
        const span = Math.sqrt(Math.max(0, r * r - d * d));
        this.maskGraphics.lineBetween(c.x - span * 0.7 + d * 0.3, c.y + span * 0.7 + d * 0.3, c.x + span * 0.7 + d * 0.3, c.y - span * 0.7 + d * 0.3);
      }
      this.maskGraphics.lineStyle(1, 0xf0b838, 0.55);
      for (let deg = 0; deg < 360; deg += 18) {
        const a1 = (deg * Math.PI) / 180;
        const a2 = ((deg + 9) * Math.PI) / 180;
        this.maskGraphics.lineBetween(c.x + Math.cos(a1) * r, c.y + Math.sin(a1) * r, c.x + Math.cos(a2) * r, c.y + Math.sin(a2) * r);
      }
    }

    for (const pot of state.herbPotsActive) {
      this.maskGraphics.fillStyle(0xc4cfc8, 0.25);
      this.maskGraphics.fillCircle(pot.x, pot.y, SUSPICION.herbPotRadiusPx);
      this.maskGraphics.lineStyle(1, 0xf2e8d0, 0.6);
      this.maskGraphics.strokeCircle(pot.x, pot.y, SUSPICION.herbPotRadiusPx);
    }

    const m3Opts = loadSettings();

    // Đèn pha K4 trong Đêm 30 đầy đủ
    if (m3Opts.showVisionCones && state.phase === 'night30' && state.searchlights.length > 0) {
      const slCfg = ENEMY_STATS.searchlight;
      const halfCone = slCfg.visionAngleDeg / 2;
      for (const sl of state.searchlights) {
        const exposing = Object.values(sl.exposureByActor).some((ms) => (ms ?? 0) > 80);
        const pts: { x: number; y: number }[] = [{ x: sl.x, y: sl.y }];
        for (let a = -halfCone; a <= halfCone; a += 2) {
          const rad = Phaser.Math.DegToRad(sl.angleDeg + a);
          pts.push(castSightRay(state, sl.x, sl.y, rad, slCfg.visionRangePx));
        }
        const slColor = exposing ? 0xe23b2b : 0xffd35c;
        this.maskGraphics.fillStyle(slColor, exposing ? 0.34 : 0.2);
        this.maskGraphics.fillPoints(pts, true);
        this.maskGraphics.fillStyle(0xfff6d8, 0.8);
        this.maskGraphics.fillCircle(sl.x, sl.y, 4);
      }
    }

    // Dấu gốc cây W4 có thúng thật khi đã giải/được báo sớm
    if (!state.isM1 && state.w4Solved) {
      const spot = FULL_DOCK_SPOTS[state.coracleSpotIndex];
      if (spot) {
        const spPx = tileCenterPx(spot.at);
        this.maskGraphics.lineStyle(1, 0xffd35c, 0.9);
        this.maskGraphics.strokeCircle(spPx.x, spPx.y, 10 + (Math.floor(Date.now() / 220) % 2) * 2);
      }
    }

    const periphR = SUSPICION.peripheralTiles * TILE;
    for (const enemy of state.enemies) {
      if (!m3Opts.showVisionCones || enemy.kind !== 'guard_post') continue;
      const away = enemy.alertState === 'investigate' || enemy.returning;
      let checkPt = enemy.guardPoint;
      const gpTile = pxToTile(enemy.guardPoint.x, enemy.guardPoint.y);
      if (tileDefAt(level, state, gpTile.x, gpTile.y).crawl) {
        let bestD = Infinity;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = gpTile.x + dx;
          const ny = gpTile.y + dy;
          if (tileDefAt(level, state, nx, ny).blocksSight) continue;
          const c = tileCenterPx({ x: nx, y: ny });
          const d = Math.hypot(c.x - enemy.x, c.y - enemy.y);
          if (d < bestD) {
            bestD = d;
            checkPt = c;
          }
        }
      }
      const blocked = !hasLineOfSight(state, enemy.x, enemy.y, checkPt.x, checkPt.y);
      const dotted = !away && !blocked;
      this.maskGraphics.fillStyle(dotted ? 0xf0b838 : 0x716a73, dotted ? 0.65 : 0.35);
      const stepDeg = dotted ? 12 : 24;
      for (let deg = 0; deg < 360; deg += stepDeg) {
        const rad = (deg * Math.PI) / 180;
        const px = Math.round(enemy.guardPoint.x + Math.cos(rad) * periphR);
        const py = Math.round(enemy.guardPoint.y + Math.sin(rad) * periphR);
        this.maskGraphics.fillRect(px, py, dotted ? 1 : 2, 1);
      }
    }

    const mine = this.localActor();
    const isGuest = this.peerSession?.currentRole === 'guest';
    const predPos = isGuest ? this.peerSession!.predictor.currentDisplayPos : null;
    const interp = isGuest ? this.peerSession!.interpolator.sample(Date.now(), mine ?? undefined) : null;

    for (const id of ACTOR_ORDER) {
      const a = state.actors[id];
      const vis = this.actorVisuals[id];
      if (!vis) continue;
      const iPose = interp?.actors[id];
      const ax = id === mine && predPos ? predPos.x : (iPose?.x ?? a.x);
      const ay = id === mine && predPos ? predPos.y : (iPose?.y ?? a.y);
      const adir = id === mine ? a.dir : (iPose?.dir ?? a.dir);
      const rx = Math.round(ax);
      const ry = Math.round(ay + SPRITE_FOOT_OFFSET);
      const moving = Math.abs(ax - vis.prevX) > 0.05 || Math.abs(ay - vis.prevY) > 0.05;
      vis.prevX = ax;
      vis.prevY = ay;
      vis.sprite.setPosition(rx, ry).setAlpha(a.escort ? 0.6 : 1);
      vis.shadow.setPosition(rx, ry - 1);

      const suffix = adir === 'up' ? 'up' : adir === 'down' ? 'down' : 'side';
      vis.sprite.setFlipX(adir === 'left');
      const pose = a.crawl || a.sneaking ? 'sneak' : moving ? 'walk' : 'idle';
      const animKey = this.anims.exists(`${id}-${pose}_${suffix}`)
        ? `${id}-${pose}_${suffix}`
        : `${id}-${moving ? 'walk' : 'idle'}_${suffix}`;
      this.playIfExists(vis.sprite, animKey);

      const showSus = a.suspicion > 0;
      vis.suspicionBg.setVisible(showSus).setPosition(rx, ry - 27);
      vis.suspicionFill
        .setVisible(showSus)
        .setPosition(rx - 8, ry - 27)
        .setFillStyle(a.suspicion >= 70 ? 0xe23b2b : 0xffd35c);
      vis.suspicionFill.width = Math.round((16 * a.suspicion) / 100);

      vis.searchLamp.setVisible(a.searchLampActive).setPosition(rx, ry - 32);

      const showProg = a.busyActionId !== null && a.busyTargetMs > 0;
      const isFileFail = a.busyActionId === 'file_bars' && state.night30FileUncoveredFlashMs > 0;
      vis.progressBg.setVisible(showProg).setPosition(rx, ry - 31);
      vis.progressFill
        .setVisible(showProg)
        .setPosition(rx - 8, ry - 31)
        .setFillStyle(isFileFail ? 0xe23b2b : 0xf0b838)
        .setSize(showProg ? Math.max(1, Math.round((16 * a.busyProgressMs) / a.busyTargetMs)) : 0, 2);
      if (showProg && a.busyActionId === 'unlock') {
        vis.progressTag.setVisible(true).setPosition(rx, ry - 35).setText('cộng dồn');
      } else if (showProg && a.busyActionId === 'file_bars') {
        vis.progressTag.setVisible(true).setPosition(rx, ry - 35).setText(isFileFail ? 'ngoài pháo!' : 'dũa song');
      } else {
        vis.progressTag.setVisible(false);
      }

      if (a.bubble) {
        vis.bubbleText.setVisible(true).setPosition(rx, ry - (showProg ? 42 : 34)).setText(a.bubble.text);
      } else {
        vis.bubbleText.setVisible(false);
      }
    }

    this.interactCornerMarker.clear();
    this.interactPromptBg.setVisible(false);
    this.interactPromptText.setVisible(false);
    if (mine) {
      const baseCur = state.actors[mine];
      const cur = predPos ? { ...baseCur, x: predPos.x, y: predPos.y } : baseCur;
      const cx = Math.round(cur.x);
      const cy = Math.round(cur.y + SPRITE_FOOT_OFFSET);
      this.activeMarker.setVisible(true).setPosition(cx, cy);

      const showStamina = cur.runStaminaMs < RUN_RULES.maxStaminaMs || cur.runCooldownMs > 0;
      if (showStamina) {
        const sx = cx - 6;
        const sy = cy + 2;
        const locked = cur.runCooldownMs > 0;
        const w = locked ? 12 : Math.max(1, Math.round((12 * cur.runStaminaMs) / RUN_RULES.maxStaminaMs));
        this.staminaBg.setVisible(true).setPosition(sx, sy);
        this.staminaFill
          .setVisible(true)
          .setPosition(sx, sy)
          .setSize(w, 1)
          .setFillStyle(locked ? 0x716a73 : 0xf2e8d0);
      } else {
        this.staminaBg.setVisible(false);
        this.staminaFill.setVisible(false);
      }

      const prompt = getInteractPrompt(state, cur, {
        knockBoardOpen: Boolean(this.registry.get(REGISTRY_KNOCK_PANEL)),
      });
      if (prompt) {
        this.interactCornerMarker.lineStyle(1, 0xf2e8d0, 1);
        this.interactCornerMarker.strokeRect(prompt.x - prompt.w / 2, prompt.y - prompt.h / 2, prompt.w, prompt.h);
        this.interactPromptText.setVisible(true).setPosition(prompt.x, prompt.y - 12).setText(prompt.label);
        this.interactPromptBg
          .setVisible(true)
          .setPosition(prompt.x, prompt.y - 11)
          .setSize(Math.max(24, this.interactPromptText.width * 0.5 + 6), 11);
      }
    } else {
      this.activeMarker.setVisible(false);
      this.staminaBg.setVisible(false);
      this.staminaFill.setVisible(false);
    }

    for (const enemy of state.enemies) {
      const vis = this.enemyVisuals.get(enemy.uid);
      if (!vis) continue;
      const ie = interp?.enemies[enemy.uid];
      const ex = ie?.x ?? enemy.x;
      const ey = ie?.y ?? enemy.y;
      const eAngle = ie?.angleDeg ?? enemy.angleDeg;
      const rx = Math.round(ex);
      const ry = Math.round(ey + SPRITE_FOOT_OFFSET);
      const moving = Math.abs(ex - vis.prevX) > 0.05 || Math.abs(ey - vis.prevY) > 0.05;
      vis.prevX = ex;
      vis.prevY = ey;
      vis.sprite.setPosition(rx, ry);
      vis.shadow.setPosition(rx, ry - 1);
      if (enemy.bubble) {
        vis.bubbleText.setVisible(true).setPosition(rx, ry - 27).setText(enemy.bubble.text);
      } else {
        vis.bubbleText.setVisible(false);
      }

      const deg = ((eAngle % 360) + 360) % 360;
      const eSuffix = deg >= 45 && deg < 135 ? 'down' : deg >= 225 && deg < 315 ? 'up' : 'side';
      vis.sprite.setFlipX(deg >= 135 && deg < 225);
      const tex = this.enemyTexKey(enemy);
      if (enemy.kind === 'suspect' && !moving && (enemy.alertState === 'pause' || state.eavesdropMeter > 50) && this.anims.exists(`${tex}-listen`)) {
        this.playIfExists(vis.sprite, `${tex}-listen`);
      } else {
        this.playIfExists(vis.sprite, `${tex}-${moving ? 'walk' : 'idle'}_${eSuffix}`);
      }

      const cfg = ENEMY_STATS[enemy.kind];
      const range = enemyVisionRangePx(state, enemy);
      vis.cone.clear();
      if (m3Opts.showVisionCones && range > 0 && cfg.visionAngleDeg > 0) {
        const halfDeg = cfg.visionAngleDeg / 2;
        const pts: { x: number; y: number }[] = [{ x: ex, y: ey }];
        for (let a = -halfDeg; a <= halfDeg; a += 2) {
          const rad = Phaser.Math.DegToRad(eAngle + a);
          pts.push(castSightRay(state, ex, ey, rad, range));
        }
        if ((halfDeg * 2) % 2 !== 0) {
          const rad = Phaser.Math.DegToRad(eAngle + halfDeg);
          pts.push(castSightRay(state, ex, ey, rad, range));
        }

        const isChase = enemy.alertState === 'chase';
        const color = isChase ? 0xe23b2b : enemy.alertState === 'suspicious' ? 0xffd35c : 0xfff6d8;
        vis.cone.fillStyle(color, isChase ? 0.28 : 0.22);
        vis.cone.fillPoints(pts, true);

        vis.cone.fillStyle(color, 0.55);
        for (let i = 1; i < pts.length; i += 2) {
          vis.cone.fillRect(Math.round(pts[i].x), Math.round(pts[i].y), 1, 1);
        }
      }

      if (m3Opts.visualAudioCue && enemy.alertState === 'investigate' && enemy.investigateTarget) {
        const dx = enemy.investigateTarget.x - ex;
        const dy = enemy.investigateTarget.y - ey;
        const len = Math.hypot(dx, dy);
        if (len > 4) {
          const ux = dx / len;
          const uy = dy / len;
          this.maskGraphics.lineStyle(1, 0xffd35c, 0.85);
          this.maskGraphics.lineBetween(ex, ey - 10, ex + ux * 16, ey - 10 + uy * 16);
        }
      }
    }

    if (m3Opts.visualAudioCue) {
      for (const slot of Object.values(state.players)) {
        if (!slot.actorId || slot.voiceLevel <= 0 || slot.mutedUntilPhaseEnd) continue;
        const sp = state.actors[slot.actorId];
        if (!sp) continue;
        for (let w = 1; w <= slot.voiceLevel; w++) {
          this.maskGraphics.lineStyle(1, 0x63c7d6, 0.85);
          this.maskGraphics.strokeCircle(sp.x, sp.y - 24, 3 + w * 3);
        }
      }
    }

    this.pingGraphics.clear();
    const pingTextMap: Record<PingKind, string> = {
      attention: 'Chú ý',
      guard: 'Lính!',
      gather: 'Tập trung',
      act_now: 'Làm ngay',
    };
    while (this.pingLabels.length < state.pings.length) {
      const lbl = createVnText(this, 0, 0, '', 0x63c7d6).setOrigin(0.5, 1).setScale(0.5).setDepth(28);
      this.pingLabels.push(lbl);
    }
    this.pingLabels.forEach((lbl, idx) => {
      const p = state.pings[idx];
      if (!p) {
        lbl.setVisible(false);
        return;
      }
      const r = 6 + (Math.floor(p.remainingMs / 180) % 2) * 2;
      this.pingGraphics.lineStyle(1, 0x63c7d6, 0.95);
      this.pingGraphics.strokePoints(
        [
          { x: p.x, y: p.y - r },
          { x: p.x + r, y: p.y },
          { x: p.x, y: p.y + r },
          { x: p.x - r, y: p.y },
        ],
        true
      );
      lbl.setVisible(true).setPosition(Math.round(p.x), Math.round(p.y - r - 2)).setText(pingTextMap[p.kind]);
    });
  }
}
