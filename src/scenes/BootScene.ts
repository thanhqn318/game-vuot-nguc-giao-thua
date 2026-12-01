import Phaser from 'phaser';
import { registerVnBitmapFont } from '../ui/bitmapFont';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public preload(): void {
    this.load.image('font-vn-18-tex', 'assets/ui/font-vn-18.png');
    this.load.json('font-vn-18-meta', 'assets/ui/font-vn-18.json');

    // Spritesheets (16x24 x 4 frames)
    const chars = ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren', 'guard', 'suspect'];
    for (const c of chars) {
      this.load.spritesheet(`spr-${c}`, `assets/sprites/${c}.png`, {
        frameWidth: 16,
        frameHeight: 24,
      });
    }

    // Tiles & UI
    this.load.spritesheet('tiles-prison', 'assets/tiles/prison.png', {
      frameWidth: 16,
      frameHeight: 16,
    });
    this.load.spritesheet('ui-oil-lamp', 'assets/ui/oil-lamp.png', {
      frameWidth: 16,
      frameHeight: 24,
    });

    // Audio
    this.load.audio('sfx-gong', 'assets/audio/sfx-gong.wav');
    this.load.audio('sfx-ping', 'assets/audio/sfx-ping.wav');
    this.load.audio('sfx-alert', 'assets/audio/sfx-alert.wav');
  }

  public create(): void {
    registerVnBitmapFont(this);

    const chars = ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren', 'guard', 'suspect'];
    for (const c of chars) {
      if (!this.anims.exists(`${c}-idle`)) {
        this.anims.create({
          key: `${c}-idle`,
          frames: this.anims.generateFrameNumbers(`spr-${c}`, { start: 0, end: 1 }),
          frameRate: 3,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`${c}-walk`)) {
        this.anims.create({
          key: `${c}-walk`,
          frames: this.anims.generateFrameNumbers(`spr-${c}`, { start: 2, end: 3 }),
          frameRate: 8,
          repeat: -1,
        });
      }
    }

    this.scene.start('TitleScene');
  }
}
