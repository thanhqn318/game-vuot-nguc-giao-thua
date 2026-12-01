import Phaser from 'phaser';
import { BUILD_CONFIG } from '../config';
import { ACTOR_ORDER } from '../data/characters';
import { ENEMY_STATS } from '../data/enemies';
import { TILE_DEFS } from '../data/tiles';
import { installDebugHook } from '../systems/debug';
import { KeyboardInput, sameInput } from '../systems/keyboardInput';
import { getLevel, levelSizePx, TILE, tileCenterPx } from '../sim/level';
import { Recording, SimSession } from '../sim/session';
import { LOCAL_PLAYER, soloParams } from '../sim/state';
import { ActorId, HeldInput, VoiceLevel } from '../sim/types';
import { createVoiceModule, VoiceModule } from '../voice';

/** Khóa registry để UiScene / EndingScene đọc phiên đang chạy. */
export const REGISTRY_SESSION = 'session';
export const REGISTRY_LOCAL_PLAYER = 'localPlayerId';

/** Sprite 16×24 neo đáy; actor.y là tâm hitbox chân 10×6 → đáy sprite thấp hơn 3 px. */
const SPRITE_FOOT_OFFSET = 3;

export interface WorldInitData {
  mainActor?: ActorId;
  seed?: number;
  /** Xem lại bản ghi (debug): bỏ qua bàn phím, nạp toàn bộ lệnh vào hàng đợi. */
  replay?: Recording;
}

interface ActorVisual {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  suspicionBg: Phaser.GameObjects.Rectangle;
  suspicionFill: Phaser.GameObjects.Rectangle;
  prevX: number;
  prevY: number;
}

interface EnemyVisual {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Ellipse;
  cone: Phaser.GameObjects.Graphics;
}

/**
 * Lớp thế giới 480×270 (camera zoom 2 trên canvas 960×540).
 * Scene KHÔNG sửa GameState: đọc bàn phím → gửi lệnh vào SimSession → vẽ lại từ session.state.
 */
export class WorldScene extends Phaser.Scene {
  private session!: SimSession;
  private keyboard!: KeyboardInput;
  private voice!: VoiceModule;
  private replaying = false;
  private lastSentInput: HeldInput | null = null;
  private lastVoiceLevel: VoiceLevel = 0;
  private lastPhase = '';
  private followed: ActorId | null = null;

  private actorVisuals: Partial<Record<ActorId, ActorVisual>> = {};
  private enemyVisuals = new Map<string, EnemyVisual>();
  private activeMarker!: Phaser.GameObjects.Rectangle;
  private maskGraphics!: Phaser.GameObjects.Graphics;
  private interactCornerMarker!: Phaser.GameObjects.Graphics;

  constructor() {
    super('WorldScene');
  }

  public create(data?: WorldInitData): void {
    this.replaying = Boolean(data?.replay);
    const params = data?.replay?.params ?? soloParams(data?.mainActor, data?.seed);
    this.session = new SimSession(params);
    if (data?.replay) {
      for (const cmd of data.replay.commands) this.session.receive(cmd);
    }
    this.registry.set(REGISTRY_SESSION, this.session);
    this.registry.set(REGISTRY_LOCAL_PLAYER, LOCAL_PLAYER);

    this.voice = createVoiceModule(BUILD_CONFIG.voiceTier);
    this.lastSentInput = null;
    this.lastVoiceLevel = 0;
    this.lastPhase = this.session.state.phase;
    this.followed = null;
    this.actorVisuals = {};
    this.enemyVisuals.clear();

    const level = getLevel(this.session.state.levelId);
    const size = levelSizePx(level);
    const cam = this.cameras.main;
    cam.setZoom(2);
    cam.setBounds(0, 0, size.w, size.h);
    cam.setRoundPixels(true);
    cam.setBackgroundColor(0x14101a);

    this.buildTilemap();
    this.maskGraphics = this.add.graphics().setDepth(4);
    this.interactCornerMarker = this.add.graphics().setDepth(15);
    this.createActorsVisual();
    this.createEnemiesVisual();
    this.keyboard = new KeyboardInput(this);

    installDebugHook({
      session: () => this.session,
      restart: (opts) => {
        this.scene.stop('UiScene');
        this.scene.restart(opts);
      },
    });

    if (!this.scene.isActive('UiScene')) {
      this.scene.launch('UiScene');
    }
  }

  /** Tilemap Phaser dựng từ lưới ký tự (src/data/levels*.ts). */
  private buildTilemap(): void {
    const level = getLevel(this.session.state.levelId);
    const data = level.grid.map((row) => [...row].map((ch) => TILE_DEFS[ch].frame));
    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const tileset = map.addTilesetImage('tiles-prison', 'tiles-prison', TILE, TILE, 0, 0);
    if (tileset) map.createLayer(0, tileset, 0, 0)?.setDepth(1);

    // Đồ tương tác (tạm dùng khung 7 "thùng/bàn" — pixel-artist thay sprite riêng ở T-003).
    for (const item of level.interactables) {
      const p = tileCenterPx(item.at);
      this.add.image(p.x, p.y, 'tiles-prison', 7).setDepth(5);
    }
  }

  private createActorsVisual(): void {
    this.activeMarker = this.add.rectangle(0, 0, 14, 5, 0x63c7d6, 0.5).setDepth(9);
    for (const id of ACTOR_ORDER) {
      const a = this.session.state.actors[id];
      const shadow = this.add.ellipse(a.x, a.y, 11, 3, 0x14101a, 0.35).setDepth(10);
      const sprite = this.add.sprite(a.x, a.y, `spr-${id}`, 0).setOrigin(0.5, 1).setDepth(12);
      sprite.play(`${id}-idle`);
      const suspicionBg = this.add.rectangle(a.x, a.y - 26, 16, 2, 0x14101a).setDepth(20);
      const suspicionFill = this.add.rectangle(a.x - 8, a.y - 26, 0, 2, 0xffd35c).setOrigin(0, 0.5).setDepth(21);
      this.actorVisuals[id] = { sprite, shadow, suspicionBg, suspicionFill, prevX: a.x, prevY: a.y };
    }
  }

  private createEnemiesVisual(): void {
    for (const enemy of this.session.state.enemies) {
      const cone = this.add.graphics().setDepth(6);
      const shadow = this.add.ellipse(enemy.x, enemy.y, 11, 3, 0x14101a, 0.35).setDepth(10);
      const tex = enemy.kind === 'suspect' ? 'suspect' : 'guard';
      const sprite = this.add.sprite(enemy.x, enemy.y, `spr-${tex}`, 0).setOrigin(0.5, 1).setDepth(11);
      sprite.play(`${tex}-idle`);
      this.enemyVisuals.set(enemy.uid, { sprite, shadow, cone });
    }
  }

  /** Nhân vật mà máy này đang cầm. */
  private localActor(): ActorId | null {
    return this.session.state.players[LOCAL_PLAYER]?.actorId ?? null;
  }

  private readInputIntoCommands(): void {
    if (this.replaying) return;
    const s = this.session;
    const acts = this.keyboard.actions();
    if (acts.switchTo) s.enqueue({ type: 'switch_actor', playerId: LOCAL_PLAYER, actorId: acts.switchTo });
    if (acts.wait) s.enqueue({ type: 'skip_phase', playerId: LOCAL_PLAYER });
    if (acts.skill) s.enqueue({ type: 'skill', playerId: LOCAL_PLAYER });

    // Chỉ gửi khi phím giữ thay đổi (host giữ bản cuối, áp mỗi tick).
    const held = this.keyboard.held();
    if (!this.lastSentInput || !sameInput(held, this.lastSentInput)) {
      s.enqueue({ type: 'input', playerId: LOCAL_PLAYER, input: held });
      this.lastSentInput = held;
    }

    const level = this.voice.currentLevel();
    if (level !== this.lastVoiceLevel) {
      s.enqueue({ type: 'voice_level', playerId: LOCAL_PLAYER, level });
      this.lastVoiceLevel = level;
    }

    if (acts.debugEnd && BUILD_CONFIG.debug) this.goToEnding();
  }

  private goToEnding(): void {
    this.scene.stop('UiScene');
    this.scene.start('EndingScene');
  }

  public override update(_time: number, delta: number): void {
    this.readInputIntoCommands();
    this.session.update(delta);
    const state = this.session.state;

    if (state.night30Finished) {
      this.goToEnding();
      return;
    }

    if (state.phase !== this.lastPhase) {
      this.lastPhase = state.phase;
      if (this.cache.audio.exists('sfx-gong')) this.sound.play('sfx-gong', { volume: 0.45 });
    }

    this.renderState();
  }

  private renderState(): void {
    const state = this.session.state;
    const level = getLevel(state.levelId);

    // Camera bám nhân vật máy này đang cầm. (T-004: vùng chết 32×24, chuyển mượt 150 ms — GDD 5.1.)
    const mine = this.localActor();
    if (mine && mine !== this.followed) {
      const vis = this.actorVisuals[mine];
      if (vis) {
        this.cameras.main.startFollow(vis.sprite, true, 0.18, 0.18);
        this.cameras.main.setDeadzone(32, 24);
      }
      this.followed = mine;
    }

    this.maskGraphics.clear();
    for (const m of level.soundMasks) {
      if (!m.activePhases.includes(state.phase)) continue;
      const c = tileCenterPx(m.at);
      const r = m.radiusTiles * TILE;
      this.maskGraphics.fillStyle(0xf0b838, 0.14);
      this.maskGraphics.fillCircle(c.x, c.y, r);
      this.maskGraphics.lineStyle(1, 0xf0b838, 0.5);
      this.maskGraphics.strokeCircle(c.x, c.y, r);
    }

    for (const id of ACTOR_ORDER) {
      const a = state.actors[id];
      const vis = this.actorVisuals[id];
      if (!vis) continue;
      const rx = Math.round(a.x);
      const ry = Math.round(a.y + SPRITE_FOOT_OFFSET);
      const moving = Math.abs(a.x - vis.prevX) > 0.05 || Math.abs(a.y - vis.prevY) > 0.05;
      vis.prevX = a.x;
      vis.prevY = a.y;
      vis.sprite.setPosition(rx, ry);
      vis.shadow.setPosition(rx, ry);
      vis.sprite.setFlipX(a.dir === 'left');
      vis.sprite.play(moving ? `${id}-walk` : `${id}-idle`, true);

      const showSus = a.suspicion > 0;
      vis.suspicionBg.setVisible(showSus).setPosition(rx, ry - 27);
      vis.suspicionFill
        .setVisible(showSus)
        .setPosition(rx - 8, ry - 27)
        .setFillStyle(a.suspicion >= 70 ? 0xe23b2b : 0xffd35c);
      vis.suspicionFill.width = Math.round((16 * a.suspicion) / 100);
    }

    this.interactCornerMarker.clear();
    if (mine) {
      const cur = state.actors[mine];
      this.activeMarker.setVisible(true).setPosition(Math.round(cur.x), Math.round(cur.y + SPRITE_FOOT_OFFSET));
      for (const item of level.interactables) {
        const p = tileCenterPx(item.at);
        if (Math.hypot(cur.x - p.x, cur.y - p.y) <= 22) {
          this.interactCornerMarker.lineStyle(1, 0xf2e8d0, 1);
          this.interactCornerMarker.strokeRect(p.x - 10, p.y - 10, 20, 20);
          break;
        }
      }
    } else {
      this.activeMarker.setVisible(false);
    }

    for (const enemy of state.enemies) {
      const vis = this.enemyVisuals.get(enemy.uid);
      if (!vis) continue;
      const rx = Math.round(enemy.x);
      const ry = Math.round(enemy.y + SPRITE_FOOT_OFFSET);
      vis.sprite.setPosition(rx, ry);
      vis.shadow.setPosition(rx, ry);
      const tex = enemy.kind === 'suspect' ? 'suspect' : 'guard';
      vis.sprite.play(enemy.kind === 'guard_post' ? `${tex}-idle` : `${tex}-walk`, true);

      const cfg = ENEMY_STATS[enemy.kind];
      vis.cone.clear();
      if (cfg.visionRangePx > 0) {
        const halfRad = Phaser.Math.DegToRad(cfg.visionAngleDeg / 2);
        const baseRad = Phaser.Math.DegToRad(enemy.angleDeg);
        vis.cone.fillStyle(enemy.alertState === 'chase' ? 0xe23b2b : 0xfff6d8, 0.24);
        vis.cone.beginPath();
        vis.cone.moveTo(rx, ry - 8);
        vis.cone.arc(rx, ry - 8, cfg.visionRangePx, baseRad - halfRad, baseRad + halfRad);
        vis.cone.closePath();
        vis.cone.fillPath();
      }
    }
  }
}
