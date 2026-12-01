import Phaser from 'phaser';
import { ACTOR_ORDER, CHARACTERS } from '../data/characters';
import { DAY_SCHEDULE, formatClock } from '../data/schedule';
import { SimSession } from '../sim/session';
import { getActorZone } from '../sim/stealth';
import { ActorId, PlayerId } from '../sim/types';
import { createVnText } from '../ui/bitmapFont';
import { REGISTRY_LOCAL_PLAYER, REGISTRY_SESSION } from './WorldScene';

/**
 * Lớp UI 960×540 (camera zoom 1). Chỉ ĐỌC session.state (qua registry) — không sửa trạng thái.
 * Vị trí HUD theo GDD §9 / art-style. Widget lớn (bảng Tab, bàn gõ, Hội ý) nên tách vào src/ui/.
 */

export class UiScene extends Phaser.Scene {
  private clockText!: Phaser.GameObjects.BitmapText;
  private zoneText!: Phaser.GameObjects.BitmapText;
  private zoneBg!: Phaser.GameObjects.Rectangle;
  private gong1!: Phaser.GameObjects.Rectangle;
  private gong2!: Phaser.GameObjects.Rectangle;
  private oilLampSprite!: Phaser.GameObjects.Sprite;
  private ceilingBars: Phaser.GameObjects.Rectangle[] = [];
  private maskBadge!: Phaser.GameObjects.BitmapText;
  private bagText!: Phaser.GameObjects.BitmapText;
  private portraitContainers: Partial<Record<ActorId, Phaser.GameObjects.Container>> = {};

  constructor() {
    super('UiScene');
  }

  public create(): void {
    // Top center: Clock + Phase + Zone indicator (B6) + 2 Cảnh giác gongs
    this.add.rectangle(480, 26, 520, 38, 0xf2e8d0, 0.94).setStrokeStyle(1, 0x14101a);
    this.clockText = createVnText(this, 232, 12, '', 0x14101a);

    this.zoneBg = this.add.rectangle(480, 56, 380, 22, 0xf2e8d0, 0.94).setStrokeStyle(1, 0x14101a);
    this.zoneText = createVnText(this, 480, 47, '', 0x14101a).setOrigin(0.5, 0);

    // 2 Cảnh giác gongs top right of clock panel
    this.gong1 = this.add.rectangle(708, 26, 12, 12, 0x2e2836).setStrokeStyle(1, 0x14101a);
    this.gong2 = this.add.rectangle(726, 26, 12, 12, 0x2e2836).setStrokeStyle(1, 0x14101a);

    // Bottom left: 4 portraits using real 16x24 sprites inside 48x48 paper frames
    ACTOR_ORDER.forEach((id, idx) => {
      const cfg = CHARACTERS[id];
      const px = 44 + idx * 58;
      const py = 496;
      const box = this.add.rectangle(0, 0, 48, 48, 0x2e2836).setStrokeStyle(2, cfg.keyColorHex);
      const spr = this.add.sprite(0, 14, `spr-${id}`, 0).setScale(1.5).setOrigin(0.5, 1);
      const num = createVnText(this, -19, -20, `${idx + 1}`, 0xf2e8d0);
      const container = this.add.container(px, py, [box, spr, num]);
      this.portraitContainers[id] = container;
    });

    // Oil lamp & 3-step safe ceiling outer ring + "che -n" label (B6)
    this.add.rectangle(316, 496, 114, 48, 0xf2e8d0, 0.94).setStrokeStyle(1, 0x14101a);
    this.oilLampSprite = this.add.sprite(280, 496, 'ui-oil-lamp', 1).setScale(1.6);

    // 3-step outer bars representing safeCeiling 0/1/2
    for (let i = 0; i < 3; i++) {
      const bar = this.add
        .rectangle(306 + i * 10, 496 - i * 4, 7, 10 + i * 4, 0x716a73)
        .setStrokeStyle(1, 0x14101a);
      this.ceilingBars.push(bar);
    }
    this.maskBadge = createVnText(this, 338, 486, '', 0xb07a1e);

    // Bottom right: Bag + controls hint
    this.add.rectangle(804, 496, 304, 48, 0xf2e8d0, 0.94).setStrokeStyle(1, 0x14101a);
    this.bagText = createVnText(this, 662, 476, '', 0x14101a);
    createVnText(this, 662, 496, '1–4 Đổi · Shift Rón · T Đợi · F2 Kết', 0x4b4553);
  }

  public override update(): void {
    const session = this.registry.get(REGISTRY_SESSION) as SimSession | undefined;
    const localId = this.registry.get(REGISTRY_LOCAL_PLAYER) as PlayerId | undefined;
    if (!session || !localId) return;
    const state = session.state;
    const activeId = state.players[localId]?.actorId;
    if (!activeId) return;

    const phaseLabel =
      state.phase === 'night30_m1'
        ? 'Đêm 30 (90 s)'
        : DAY_SCHEDULE.find((p) => p.id === state.phase)?.label ?? state.phase;

    this.clockText.setText(`${state.day} tháng Chạp · ${formatClock(state.clockMinutes)} · ${phaseLabel}`);

    const active = state.actors[activeId];
    const zone = getActorZone(state, active.x, active.y, activeId);
    const zoneLabel = zone.kind === 'valid' ? 'Hợp lệ' : zone.kind === 'suspicious' ? 'Khả nghi' : 'Cấm';
    this.zoneText.setText(`Khu của bạn: ${zone.zoneName} · ${zoneLabel}`);
    this.zoneBg.setFillStyle(
      zone.kind === 'valid' ? 0xf2e8d0 : zone.kind === 'suspicious' ? 0xffd35c : 0xe23b2b,
      0.94
    );
    this.zoneText.setTint(zone.kind === 'forbidden' ? 0xf2e8d0 : 0x14101a);

    this.gong1.setFillStyle(state.canhGiac >= 1 ? 0xffd35c : 0x2e2836);
    this.gong2.setFillStyle(state.canhGiac >= 2 ? 0xe23b2b : 0x2e2836);

    ACTOR_ORDER.forEach((id) => {
      const container = this.portraitContainers[id];
      if (!container) return;
      container.setScale(id === activeId ? 1.0 : 0.72);
    });

    // Update oil lamp safeCeiling bars (0=must be quiet, 1=V1 safe, 2=V2 safe)
    this.oilLampSprite.setFrame(active.safeCeiling);
    this.ceilingBars.forEach((bar, idx) => {
      if (active.safeCeiling === 0) {
        bar.setFillStyle(0x4b4553);
      } else if (idx < active.safeCeiling) {
        bar.setFillStyle(idx === 0 ? 0xf2e8d0 : 0xffd35c);
      } else {
        bar.setFillStyle(0x4b4553);
      }
    });
    this.maskBadge.setText(active.maskReduction > 0 ? `che −${active.maskReduction}` : `V${active.safeCeiling}`);

    const bagStr = active.bag.length > 0 ? active.bag.join(', ') : 'Trống';
    this.bagText.setText(`Túi (${CHARACTERS[activeId].name}): ${bagStr}`);
  }
}
