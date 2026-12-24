import Phaser from 'phaser';
import { registerVnBitmapFont } from '../ui/bitmapFont';

interface AnimsJsonEntry {
  texture: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  anims: Record<string, { start: number; end: number }>;
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  public preload(): void {
    this.load.image('font-vn-18-tex', 'assets/ui/font-vn-18.png');
    this.load.json('font-vn-18-meta', 'assets/ui/font-vn-18.json');
    this.load.json('anims-meta', 'assets/sprites/anims.json');
    this.load.json('anims-extra-meta', 'assets/sprites/anims-extra.json');

    const chars = [
      'ti_sao',
      'hai_lo',
      'thay_khai',
      'ut_ren',
      'guard',
      'suspect',
      'cai_hua',
      'bay_than',
      'suspect_b',
      'suspect_c',
      'bg_prisoner',
    ];
    for (const c of chars) {
      this.load.spritesheet(`spr-${c}`, `assets/sprites/${c}.png`, {
        frameWidth: 16,
        frameHeight: 24,
      });
    }
    this.load.spritesheet('spr-items', 'assets/sprites/items.png', {
      frameWidth: 16,
      frameHeight: 16,
    });
    this.load.spritesheet('vfx-forge-spark', 'assets/vfx/forge-spark.png', {
      frameWidth: 16,
      frameHeight: 16,
    });

    // Tiles & UI
    this.load.spritesheet('tiles-prison', 'assets/tiles/prison.png', {
      frameWidth: 16,
      frameHeight: 16,
    });
    this.load.spritesheet('ui-oil-lamp', 'assets/ui/oil-lamp.png', {
      frameWidth: 16,
      frameHeight: 24,
    });
    this.load.spritesheet('ui-lamp-ring', 'assets/ui/lamp-ring.png', {
      frameWidth: 52,
      frameHeight: 24,
    });
    this.load.spritesheet('ui-mask-badge', 'assets/ui/mask-badge.png', {
      frameWidth: 60,
      frameHeight: 22,
    });
    this.load.spritesheet('ui-zone-icons', 'assets/ui/zone-icons.png', {
      frameWidth: 10,
      frameHeight: 10,
    });
    this.load.spritesheet('ui-portraits', 'assets/ui/portraits.png', {
      frameWidth: 48,
      frameHeight: 48,
    });

    // Audio (đầy đủ 33 file WAV từ T-003b — docs/AUDIO.md)
    const audioKeys = [
      'bgm-day28',
      'bgm-night30',
      'sfx-gong',
      'sfx-gong_rollcall',
      'sfx-gong_meal',
      'sfx-gong_alarm',
      'sfx-gong_test',
      'sfx-ping',
      'sfx-alert',
      'sfx-guard_question',
      'sfx-rustle',
      'sfx-dishes',
      'sfx-file',
      'sfx-file_loop',
      'sfx-hammer',
      'sfx-forge_loop',
      'sfx-canteen_loop',
      'sfx-waves_loop',
      'sfx-match',
      'sfx-firecracker',
      'sfx-firecracker_string',
      'sfx-firecracker_continuous',
      'sfx-firecracker_sparse',
      'sfx-knock_wood',
      'sfx-knock_wood_long',
      'sfx-knock_bowl',
      'sfx-knock_bowl_long',
      'sfx-knock_stone',
      'sfx-knock_stone_long',
      'sfx-knock_iron',
      'sfx-knock_iron_long',
      'sfx-knock_cellar',
      'sfx-knock_cellar_long',
      // T-039: Vật ngã (docs/AUDIO.md)
      'sfx-takedown',
    ];
    for (const key of audioKeys) {
      this.load.audio(key, `assets/audio/${key}.wav`);
    }
  }

  public create(): void {
    registerVnBitmapFont(this);

    // T-003c: tạo toàn bộ hoạt ảnh 3 hướng (xuống/lên/ngang) + rón rén + kỹ năng từ anims.json & anims-extra.json
    const metaSources = [
      this.cache.json.get('anims-meta') as Record<string, AnimsJsonEntry> | undefined,
      this.cache.json.get('anims-extra-meta') as Record<string, AnimsJsonEntry> | undefined,
    ];
    for (const meta of metaSources) {
      if (!meta) continue;
      for (const [charKey, entry] of Object.entries(meta)) {
        for (const [animName, range] of Object.entries(entry.anims)) {
          const fullKey = `${charKey}-${animName}`;
          if (this.anims.exists(fullKey)) continue;
          const loop =
            animName.startsWith('idle_') ||
            animName.startsWith('walk_') ||
            animName.startsWith('sneak_') ||
            animName === 'listen';
          this.anims.create({
            key: fullKey,
            frames: this.anims.generateFrameNumbers(entry.texture, { start: range.start, end: range.end }),
            frameRate: animName.startsWith('walk_') ? 8 : 4,
            repeat: loop ? -1 : 0,
          });
        }
      }
    }

    this.scene.start('TitleScene');
  }
}
