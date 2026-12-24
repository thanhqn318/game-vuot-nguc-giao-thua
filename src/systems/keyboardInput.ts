import Phaser from 'phaser';
import { DEFAULT_KEY_BINDINGS, loadSettings, RebindableAction } from '../data/settings';
import { ActorId, HeldInput } from '../sim/types';

/**
 * Đọc bàn phím → HeldInput (phím đang giữ) + hành động nhấn một lần.
 * Bố trí phím theo GDD 3.1. Đổi phím [M3]: sửa hoặc gọi applyBindings().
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
  aiOrder: ['R'],
  wait: ['T'],
  actor1: ['ONE'],
  actor2: ['TWO'],
  actor3: ['THREE'],
  actor4: ['FOUR'],
  knock: ['K'],
  notebook: ['B'],
  ptt: ['V'],
  mute: ['M'],
  whisperOpen: ['C'],
  pingQuick: ['Z'],
  chillToggle: ['P'],
  pause: ['ESC'],
  debugEnd: ['F2'],
} as const;

type Action = keyof typeof KEYS;

const DIR_FALLBACK: Partial<Record<Action, string>> = {
  up: 'UP',
  down: 'DOWN',
  left: 'LEFT',
  right: 'RIGHT',
};

export interface FrameActions {
  switchTo: ActorId | null;
  skill: boolean;
  /** T-039 (D10): vừa nhả Q (Khải: chạm = Ăn nói, giữ 800 ms = Giải thích giúp). */
  skillUp: boolean;
  aiOrder: boolean;
  wait: boolean;
  knock: boolean;
  notebook: boolean;
  mute: boolean;
  whisperOpen: boolean;
  pingQuick: boolean;
  chillToggle: boolean;
  pause: boolean;
  debugEnd: boolean;
}

export class KeyboardInput {
  private keys: Record<Action, Phaser.Input.Keyboard.Key[]>;
  private blocked = false;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.keys = {} as Record<Action, Phaser.Input.Keyboard.Key[]>;
    this.applyBindings(loadSettings().keyBindings);
  }

  public applyBindings(bindings: Record<RebindableAction, string>): void {
    const kb = this.scene.input.keyboard;
    if (!kb) return;
    for (const list of Object.values(this.keys)) {
      if (!list) continue;
      for (const k of list) {
        kb.removeKey(k, true);
      }
    }
    const used = new Set<string>(Object.values(bindings).map((v) => v.toUpperCase()));
    const KeyCodes = Phaser.Input.Keyboard.KeyCodes as Record<string, number>;
    for (const action of Object.keys(KEYS) as Action[]) {
      const codes: string[] = [];
      if (action === 'debugEnd') {
        codes.push('F2');
      } else {
        const primary = (bindings[action as RebindableAction] ?? DEFAULT_KEY_BINDINGS[action as RebindableAction]).toUpperCase();
        codes.push(primary);
        const fb = DIR_FALLBACK[action];
        if (fb && !used.has(fb) && primary !== fb) codes.push(fb);
      }
      this.keys[action] = codes
        .map((c) => KeyCodes[c])
        .filter((n): n is number => typeof n === 'number')
        .map((n) => kb.addKey(n));
    }
  }

  setBlocked(blocked: boolean): void {
    this.blocked = blocked;
    if (this.scene.input.keyboard) {
      this.scene.input.keyboard.enabled = !blocked;
    }
  }

  private down(a: Action): boolean {
    if (this.blocked) return false;
    return this.keys[a].some((k) => k.isDown);
  }

  private justDown(a: Action): boolean {
    if (this.blocked) return false;
    return this.keys[a].some((k) => Phaser.Input.Keyboard.JustDown(k));
  }

  private justUp(a: Action): boolean {
    if (this.blocked) return false;
    return this.keys[a].some((k) => Phaser.Input.Keyboard.JustUp(k));
  }

  pttHeld(): boolean {
    return this.down('ptt');
  }

  held(): HeldInput {
    const left = this.down('left');
    const right = this.down('right');
    const up = this.down('up');
    const down = this.down('down');
    const moveX = (left === right ? 0 : left ? -1 : 1) as -1 | 0 | 1;
    const moveY = (up === down ? 0 : up ? -1 : 1) as -1 | 0 | 1;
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
      skillUp: this.justUp('skill'),
      aiOrder: this.justDown('aiOrder'),
      wait: this.justDown('wait'),
      knock: this.justDown('knock'),
      notebook: this.justDown('notebook'),
      mute: this.justDown('mute'),
      whisperOpen: this.justDown('whisperOpen'),
      pingQuick: this.justDown('pingQuick'),
      chillToggle: this.justDown('chillToggle'),
      pause: this.justDown('pause'),
      debugEnd: this.justDown('debugEnd'),
    };
  }
}

export function sameInput(a: HeldInput, b: HeldInput): boolean {
  return (
    a.moveX === b.moveX && a.moveY === b.moveY && a.sneak === b.sneak && a.run === b.run && a.interact === b.interact
  );
}
