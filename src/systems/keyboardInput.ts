import Phaser from 'phaser';
import { ActorId, HeldInput } from '../sim/types';

/**
 * Đọc bàn phím → HeldInput (phím đang giữ) + hành động nhấn một lần.
 * Bố trí phím theo GDD 3.1. Đổi phím [M3]: sửa bảng KEYS dưới đây.
 * Tay cầm / cảm ứng [M2]: viết lớp tương tự trả về cùng kiểu.
 */
const KEYS = {
  up: ['W', 'UP'],
  down: ['S', 'DOWN'],
  left: ['A', 'LEFT'],
  right: ['D', 'RIGHT'],
  sneak: ['SHIFT'],
  run: ['SPACE'],
  interact: ['E'],
  skill: ['Q'],
  wait: ['T'],
  actor1: ['ONE'],
  actor2: ['TWO'],
  actor3: ['THREE'],
  actor4: ['FOUR'],
  debugEnd: ['F2'],
} as const;

type Action = keyof typeof KEYS;

export interface FrameActions {
  switchTo: ActorId | null;
  skill: boolean;
  wait: boolean;
  debugEnd: boolean;
}

export class KeyboardInput {
  private keys: Record<Action, Phaser.Input.Keyboard.Key[]>;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    this.keys = {} as Record<Action, Phaser.Input.Keyboard.Key[]>;
    for (const action of Object.keys(KEYS) as Action[]) {
      this.keys[action] = KEYS[action].map((code) => kb.addKey(Phaser.Input.Keyboard.KeyCodes[code]));
    }
  }

  private down(a: Action): boolean {
    return this.keys[a].some((k) => k.isDown);
  }

  private justDown(a: Action): boolean {
    return this.keys[a].some((k) => Phaser.Input.Keyboard.JustDown(k));
  }

  held(): HeldInput {
    const moveX = this.down('left') ? -1 : this.down('right') ? 1 : 0;
    const moveY = this.down('up') ? -1 : this.down('down') ? 1 : 0;
    return {
      moveX,
      moveY,
      sneak: this.down('sneak'),
      run: this.down('run'),
      interact: this.down('interact'),
    };
  }

  actions(): FrameActions {
    let switchTo: ActorId | null = null;
    if (this.justDown('actor1')) switchTo = 'ti_sao';
    if (this.justDown('actor2')) switchTo = 'hai_lo';
    if (this.justDown('actor3')) switchTo = 'thay_khai';
    if (this.justDown('actor4')) switchTo = 'ut_ren';
    return {
      switchTo,
      skill: this.justDown('skill'),
      wait: this.justDown('wait'),
      debugEnd: this.justDown('debugEnd'),
    };
  }
}

export function sameInput(a: HeldInput, b: HeldInput): boolean {
  return (
    a.moveX === b.moveX && a.moveY === b.moveY && a.sneak === b.sneak && a.run === b.run && a.interact === b.interact
  );
}
