import Phaser from 'phaser';
import { ACTOR_ORDER, CHARACTERS } from '../data/characters';
import { ActorId } from '../sim/types';
import { createVnText } from '../ui/bitmapFont';

export class TitleScene extends Phaser.Scene {
  private selectedActor: ActorId = 'ut_ren';
  private fontTestContainer!: Phaser.GameObjects.Container;
  private menuContainer!: Phaser.GameObjects.Container;
  private actorLabels: Partial<Record<ActorId, Phaser.GameObjects.BitmapText>> = {};

  constructor() {
    super('TitleScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x14101a);
    this.buildMainMenu();
    this.buildFontTestPage();

    const kb = this.input.keyboard!;
    kb.on('keydown-F', () => {
      const showTest = !this.fontTestContainer.visible;
      this.fontTestContainer.setVisible(showTest);
      this.menuContainer.setVisible(!showTest);
    });

    kb.on('keydown-ENTER', () => {
      if (this.menuContainer.visible) {
        this.startM1a();
      }
    });

    kb.on('keydown-ONE', () => this.selectActor('ti_sao'));
    kb.on('keydown-TWO', () => this.selectActor('hai_lo'));
    kb.on('keydown-THREE', () => this.selectActor('thay_khai'));
    kb.on('keydown-FOUR', () => this.selectActor('ut_ren'));
  }

  private selectActor(id: ActorId): void {
    this.selectedActor = id;
    ACTOR_ORDER.forEach((aid) => {
      const lbl = this.actorLabels[aid];
      if (!lbl) return;
      lbl.setTint(aid === id ? 0xffd35c : 0xcdc4b8);
    });
  }

  private startM1a(): void {
    this.scene.start('WorldScene', { mainActor: this.selectedActor });
  }

  private buildMainMenu(): void {
    this.menuContainer = this.add.container(0, 0);

    // Paper frame in "Mực & Đèn dầu" style
    const frame = this.add.rectangle(480, 270, 760, 440, 0x1b2a4a, 0.92).setStrokeStyle(2, 0xf2e8d0);
    const title = createVnText(this, 480, 78, 'VƯỢT NGỤC GIAO THỪA', 0xffd35c).setOrigin(0.5, 0);
    const sub = createVnText(
      this,
      480,
      106,
      'Nhà lao Cửa Lạch · Bản dựng khung M1a (Ngày 28 Tết)',
      0xf2e8d0
    ).setOrigin(0.5, 0);

    const pickTitle = createVnText(
      this,
      480,
      166,
      'Chọn nhân vật chính (bấm 1–4 hoặc nhấp chuột):',
      0xcdc4b8
    ).setOrigin(0.5, 0);

    this.menuContainer.add([frame, title, sub, pickTitle]);

    ACTOR_ORDER.forEach((id, idx) => {
      const cfg = CHARACTERS[id];
      const bx = 220 + idx * 172;
      const by = 248;
      const card = this.add
        .rectangle(bx, by, 152, 92, 0x2e2836)
        .setStrokeStyle(2, cfg.keyColorHex)
        .setInteractive({ useHandCursor: true });
      const lbl = createVnText(this, bx, by - 26, `${idx + 1}. ${cfg.name}`, 0xcdc4b8).setOrigin(0.5, 0);
      const role = createVnText(this, bx, by + 2, cfg.skillName, 0x9d959a, 140).setOrigin(0.5, 0);
      card.on('pointerdown', () => this.selectActor(id));
      this.actorLabels[id] = lbl;
      this.menuContainer.add([card, lbl, role]);
    });
    this.selectActor(this.selectedActor);

    const startBtn = this.add
      .rectangle(480, 366, 300, 44, 0xb6472c)
      .setStrokeStyle(2, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    const startText = createVnText(this, 480, 357, 'Vào Ngày 28 Tết (Enter)', 0xfff6d8).setOrigin(0.5, 0);
    startBtn.on('pointerdown', () => this.startM1a());

    const testBtn = this.add
      .rectangle(480, 428, 380, 34, 0x2c3a48)
      .setStrokeStyle(1, 0x716a73)
      .setInteractive({ useHandCursor: true });
    const testText = createVnText(
      this,
      480,
      419,
      '[F] Trang thử phông Mực 18 (134 ký tự có dấu)',
      0xf2e8d0
    ).setOrigin(0.5, 0);
    testBtn.on('pointerdown', () => {
      this.menuContainer.setVisible(false);
      this.fontTestContainer.setVisible(true);
    });

    this.menuContainer.add([startBtn, startText, testBtn, testText]);
  }

  private buildFontTestPage(): void {
    this.fontTestContainer = this.add.container(0, 0).setVisible(false);

    const bg = this.add.rectangle(480, 270, 920, 500, 0xf2e8d0).setStrokeStyle(2, 0x14101a);
    const header = createVnText(
      this,
      40,
      34,
      'T-001 · Kiểm thử phông "Mực 18" (134 ký tự tiếng Việt có dấu trên lớp UI 960×540)',
      0x14101a
    );

    const lines = [
      'a à á ả ã ạ  ă ằ ắ ẳ ẵ ặ  â ầ ấ ẩ ẫ ậ  đ Đ',
      'e è é ẻ ẽ ẹ  ê ề ế ể ễ ệ  i ì í ỉ ĩ ị',
      'o ò ó ỏ õ ọ  ô ồ ố ổ ỗ ộ  ơ ờ ớ ở ỡ ợ',
      'u ù ú ủ ũ ụ  ư ừ ứ ử ữ ự  y ỳ ý ỷ ỹ ỵ',
      'Á Â Ă Đ Ê Ô Ơ Ư · Ễ Ặ Ộ Ữ Ẫ Ằ Ấ Ẩ Ỗ Ồ Ớ Ợ Ử Ự Ỹ Ỵ',
      '28 tháng Chạp · 10:40 · Lao động sáng · Khu của bạn: Xưởng · Hợp lệ',
      'Ông Cả gõ: Có · Không · Đi · Đợi · Giờ · Đêm · Lính · Mái · Ai · Đâu · Đồ · Bếp',
      'Thì thầm: "Lính quay lưng thì chui." — Chú Hai Lò (che −2)',
      'Bạn vừa làm Cảnh giác +1: bị thấy ở nơi cấm.',
    ];

    this.fontTestContainer.add([bg, header]);
    lines.forEach((line, idx) => {
      this.fontTestContainer.add(createVnText(this, 40, 74 + idx * 28, line, 0x14101a));
    });

    const darkBox = this.add.rectangle(480, 398, 860, 88, 0x2e2836).setStrokeStyle(1, 0x14101a);
    const darkLine1 = createVnText(
      this,
      64,
      366,
      'Đêm 30. Pháo nổ liền — nói được, nhưng đừng đứng sai chỗ.',
      0xf2e8d0
    );
    const darkLine2 = createVnText(
      this,
      64,
      392,
      'Út Rèn ping: Cửa sổ buồng nam · Tí Sáo đang nói',
      0x63c7d6
    );
    const darkLine3 = createVnText(
      this,
      64,
      418,
      'CẢNH GIÁC 2 — BÁO ĐỘNG! Mọi người về buồng ngay.',
      0xe23b2b
    );

    const closeBtn = this.add
      .rectangle(480, 480, 240, 32, 0x2c3a48)
      .setStrokeStyle(1, 0x14101a)
      .setInteractive({ useHandCursor: true });
    const closeText = createVnText(this, 480, 471, '[F] Quay lại màn chính', 0xf2e8d0).setOrigin(0.5, 0);
    closeBtn.on('pointerdown', () => {
      this.fontTestContainer.setVisible(false);
      this.menuContainer.setVisible(true);
    });

    this.fontTestContainer.add([darkBox, darkLine1, darkLine2, darkLine3, closeBtn, closeText]);
  }
}
