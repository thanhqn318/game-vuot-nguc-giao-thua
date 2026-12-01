import Phaser from 'phaser';
import { SimSession } from '../sim/session';
import { createVnText } from '../ui/bitmapFont';
import { REGISTRY_SESSION } from './WorldScene';

export class EndingScene extends Phaser.Scene {
  constructor() {
    super('EndingScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x14101a);

    this.add.rectangle(480, 270, 740, 400, 0x1b2a4a, 0.95).setStrokeStyle(2, 0xf2e8d0);
    createVnText(this, 480, 100, 'MÀN "SỰ THẬT" MINI (M1a)', 0xffd35c).setOrigin(0.5, 0);

    const st = (this.registry.get(REGISTRY_SESSION) as SimSession | undefined)?.state;
    const lines = st
      ? [
          `Nhân vật chính: ${st.mainActor} · Ngày ${st.day} · Cảnh giác: ${st.canhGiac}`,
          `Hai Lò ở cảnh riêng: ${
            st.privateDialogHaiLo === 'khai' ? 'Đã khai' : st.privateDialogHaiLo === 'im' ? 'Im lặng' : 'Chưa diễn ra'
          }`,
          `Kẻ chỉ điểm cố định (M1): ${st.chiDiemId} (${st.flags.chi_diem_lo ? 'Đã lộ' : 'Chưa lộ'})`,
          `Từ gõ đã học: ${st.wordsLearned.join(' · ')}`,
          `Bấm Enter hoặc nhấp để quay lại màn Tiêu đề`,
        ]
      : ['Bấm Enter để quay lại màn Tiêu đề'];

    lines.forEach((line, i) => {
      createVnText(this, 160, 168 + i * 32, line, 0xf2e8d0);
    });

    this.input.keyboard!.once('keydown-ENTER', () => this.scene.start('TitleScene'));
    this.input.once('pointerdown', () => this.scene.start('TitleScene'));
  }
}
