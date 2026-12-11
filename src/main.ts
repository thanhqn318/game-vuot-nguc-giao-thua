import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { EndingScene } from './scenes/EndingScene';
import { LobbyScene } from './scenes/LobbyScene';
import { TitleScene } from './scenes/TitleScene';
import { UiScene } from './scenes/UiScene';
import { WorldScene } from './scenes/WorldScene';

/**
 * Một canvas 960×540 (= 2 × 480×270).
 * - Lớp thế giới (WorldScene): camera zoom 2 → khung nhìn 480×270 px thế giới, mỗi px nghệ thuật = 2×2 px canvas.
 * - Lớp UI (UiScene): camera zoom 1 → vẽ 1:1 ở 960×540 (phông font-vn-18 dòng 18 px).
 * Phóng toàn canvas theo BỘI NGUYÊN (×1 = thế giới ×2, ×2 = thế giới ×4 / 1920×1080) — GDD §0 cấm ×3 thế giới.
 * Màn hình nhỏ hơn 960×540 (điện thoại, M2): lùi về FIT, chấp nhận phóng lẻ.
 */
export const GAME_W = 960;
export const GAME_H = 540;

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#14101a',
  pixelArt: true,
  // T-030: tay cầm (nút A = tương tác / gõ tường, GDD §3.1).
  input: { gamepad: true },
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, TitleScene, LobbyScene, WorldScene, UiScene, EndingScene],
};

const game = new Phaser.Game(config);

function applyIntegerScale(): void {
  const z = Math.floor(Math.min(window.innerWidth / GAME_W, window.innerHeight / GAME_H));
  if (z >= 1) {
    game.scale.scaleMode = Phaser.Scale.NONE;
    game.scale.setZoom(z);
  } else {
    game.scale.scaleMode = Phaser.Scale.FIT;
    game.scale.setZoom(1);
  }
  game.scale.refresh();
}

game.events.once(Phaser.Core.Events.READY, applyIntegerScale);
window.addEventListener('resize', applyIntegerScale);
