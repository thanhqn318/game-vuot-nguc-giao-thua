// Đã rà 12+ (không dùng <, >, mũi tên để tương thích font-vn-18.json)
import Phaser from 'phaser';
import { BUILD_CONFIG } from '../config';
import { ACTOR_ORDER, CHARACTERS } from '../data/characters';
import { M1_START } from '../data/m1Start';
import { loadSettings, saveSettings, SettingsData } from '../data/settings';
import { VOICE_PARAMS } from '../data/voice';
import { ActorId, GameState } from '../sim/types';
import {
  getActiveSaveSlot,
  getMostRecentValidSlot,
  SaveSlotIndex,
  setActiveSaveSlot,
} from '../systems/storage';
import { createVnText } from '../ui/bitmapFont';
import {
  M3HistoryModal,
  M3NotebookModal,
  M3PrivacyModal,
  M3SaveSlotsModal,
  M3SettingsModal,
} from '../ui/m3Modals';
import {
  finalizeThreeStepCalibration,
  loadEarsOnPref,
  loadVoicePrefs,
  MicMeter,
  saveEarsOnPref,
  saveVoicePrefs,
  VoicePrefs,
} from '../voice/index';

export class TitleScene extends Phaser.Scene {
  private selectedMode: 'full' | 'm1' = 'm1';
  private selectedActor: ActorId = M1_START.mainActor;
  private selectedSaveSlot: SaveSlotIndex = getActiveSaveSlot();
  private earsOn = loadEarsOnPref();
  private voicePrefs: VoicePrefs = loadVoicePrefs();
  private fontTestContainer!: Phaser.GameObjects.Container;
  private menuContainer!: Phaser.GameObjects.Container;
  private calibContainer!: Phaser.GameObjects.Container;
  private settingsModal!: M3SettingsModal;
  private saveSlotsModal!: M3SaveSlotsModal;
  private notebookModal!: M3NotebookModal;
  private historyModal!: M3HistoryModal;
  private privacyModal!: M3PrivacyModal;

  private actorCards: Partial<Record<ActorId, Phaser.GameObjects.Rectangle>> = {};
  private actorLabels: Partial<Record<ActorId, Phaser.GameObjects.BitmapText>> = {};
  private actorRoles: Partial<Record<ActorId, Phaser.GameObjects.BitmapText>> = {};
  private subTitleText!: Phaser.GameObjects.BitmapText;
  private modeToggleBg!: Phaser.GameObjects.Rectangle;
  private modeToggleText!: Phaser.GameObjects.BitmapText;
  private continueBtnBg!: Phaser.GameObjects.Rectangle;
  private continueBtnText!: Phaser.GameObjects.BitmapText;
  private slotToggleBg!: Phaser.GameObjects.Rectangle;
  private slotToggleText!: Phaser.GameObjects.BitmapText;
  private startBtnText!: Phaser.GameObjects.BitmapText;
  private earsBtnText!: Phaser.GameObjects.BitmapText;
  private earsBtnBg!: Phaser.GameObjects.Rectangle;
  private micBtnText!: Phaser.GameObjects.BitmapText;
  private calibStatusText!: Phaser.GameObjects.BitmapText;
  private calibDetailText!: Phaser.GameObjects.BitmapText;
  private calibMeterFill!: Phaser.GameObjects.Rectangle;
  private calibStep: 'idle' | 'silence' | 'speak' | 'echo' | 'done' = 'idle';
  private calibTimerMs = 0;
  private calibSamples: { silence: number[]; speak: number[]; echo: number[] } = {
    silence: [],
    speak: [],
    echo: [],
  };
  private calibMic: MicMeter | null = null;
  private calibAccumMs = 0;

  constructor() {
    super('TitleScene');
  }

  private isAnyOverlayOpen(): boolean {
    return Boolean(
      this.calibContainer?.visible ||
        this.fontTestContainer?.visible ||
        this.settingsModal?.visible ||
        this.saveSlotsModal?.visible ||
        this.notebookModal?.visible ||
        this.historyModal?.visible ||
        this.privacyModal?.visible
    );
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x14101a);
    this.earsOn = loadEarsOnPref();
    this.voicePrefs = loadVoicePrefs();
    this.selectedSaveSlot = getActiveSaveSlot();
    this.calibStep = 'idle';
    // T-017: mặc định lát cắt M1; bản M2 "Đầy đủ" chỉ mở bằng cờ dev (BUILD_CONFIG.m2Unlocked).
    this.selectedMode = 'm1';
    if (!this.isActorPlayableInMode(this.selectedActor)) this.selectedActor = M1_START.mainActor;

    this.buildMainMenu();
    this.buildFontTestPage();
    this.buildCalibrationModal();

    this.settingsModal = new M3SettingsModal(this, {
      onApplied: () => {
        this.voicePrefs = loadVoicePrefs();
        this.refreshMenuVoiceLabels();
      },
      onOpenCalibration: () => {
        this.openCalibrationWithConsent();
      },
    });
    this.saveSlotsModal = new M3SaveSlotsModal(this, {
      onLoadRecord: (slot, state) => {
        this.launchLoadedState(slot, state);
      },
      onClose: () => {
        this.refreshContinueButton();
      },
    });
    this.notebookModal = new M3NotebookModal(this);
    this.historyModal = new M3HistoryModal(this);
    this.privacyModal = new M3PrivacyModal(this, {
      onChanged: () => {
        this.voicePrefs = loadVoicePrefs();
        this.refreshMenuVoiceLabels();
      },
    });
    this.refreshContinueButton();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.calibMic?.stop();
      this.calibMic = null;
    });

    const kb = this.input.keyboard!;
    kb.on('keydown-F', () => {
      if (this.settingsModal.visible || this.saveSlotsModal.visible || this.notebookModal.visible || this.historyModal.visible || this.privacyModal.visible || this.calibContainer.visible) {
        return;
      }
      if (!BUILD_CONFIG.debug && !this.fontTestContainer.visible) return;
      const showTest = !this.fontTestContainer.visible;
      this.fontTestContainer.setVisible(showTest);
      this.menuContainer.setVisible(!showTest);
    });

    kb.on('keydown-ENTER', () => {
      if (this.menuContainer.visible && !this.isAnyOverlayOpen()) {
        this.startNewSolo();
      }
    });
    kb.on('keydown-O', () => {
      if (this.menuContainer.visible && !this.isAnyOverlayOpen()) {
        this.openOnlineWithConsent();
      }
    });
    kb.on('keydown-M', () => {
      if (!BUILD_CONFIG.m2Unlocked) return;
      if (this.menuContainer.visible && !this.isAnyOverlayOpen()) {
        this.toggleGameMode();
      }
    });
    kb.on('keydown-B', () => {
      if (this.menuContainer.visible && !this.isAnyOverlayOpen()) {
        this.notebookModal.open(null, 'local');
      } else if (this.notebookModal.visible) {
        this.notebookModal.close();
      }
    });
    kb.on('keydown-ESC', () => {
      if (this.settingsModal.visible) this.settingsModal.close();
      else if (this.saveSlotsModal.visible) this.saveSlotsModal.close();
      else if (this.notebookModal.visible) this.notebookModal.close();
      else if (this.historyModal.visible) this.historyModal.close();
      else if (this.privacyModal.visible) this.privacyModal.close();
    });

    kb.on('keydown-ONE', () => !this.isAnyOverlayOpen() && this.selectActor('ti_sao'));
    kb.on('keydown-TWO', () => !this.isAnyOverlayOpen() && this.selectActor('hai_lo'));
    kb.on('keydown-THREE', () => !this.isAnyOverlayOpen() && this.selectActor('thay_khai'));
    kb.on('keydown-FOUR', () => !this.isAnyOverlayOpen() && this.selectActor('ut_ren'));
  }

  private launchLoadedState(slot: SaveSlotIndex, state: GameState): void {
    // T-017: bản lưu của bản nháp M2 chỉ mở được khi bật cờ dev.
    if (state.levelId === 'full' && !BUILD_CONFIG.m2Unlocked) {
      this.continueBtnText?.setTint(0xe23b2b).setText('Bản lưu này thuộc bản thử M2 (đang khóa).');
      return;
    }
    this.calibMic?.stop();
    this.calibMic = null;
    setActiveSaveSlot(slot);
    if (state.mode === 'online') {
      this.scene.start('LobbyScene', { loadedState: state, saveSlot: slot });
    } else {
      this.scene.start('WorldScene', {
        mainActor: state.mainActor,
        levelId: state.levelId,
        earsOn: state.earsOn,
        savedState: state,
        saveSlot: slot,
      });
    }
  }

  private openOnlineWithConsent(): void {
    const s = loadSettings();
    if (!s.micConsentAccepted) {
      this.privacyModal.openConsent(() => {
        this.calibMic?.stop();
        this.calibMic = null;
        this.scene.start('LobbyScene');
      });
      return;
    }
    this.calibMic?.stop();
    this.calibMic = null;
    this.scene.start('LobbyScene');
  }

  private openCalibrationWithConsent(): void {
    const s = loadSettings();
    if (!s.micConsentAccepted) {
      this.privacyModal.openConsent((accepted) => {
        if (accepted) {
          this.menuContainer.setVisible(false);
          this.calibContainer.setVisible(true);
          this.refreshCalibModal();
        }
      });
      return;
    }
    this.menuContainer.setVisible(false);
    this.calibContainer.setVisible(true);
    this.refreshCalibModal();
  }

  private isActorPlayableInMode(id: ActorId): boolean {
    return this.selectedMode === 'full' || M1_START.playableActors.includes(id);
  }

  private toggleGameMode(): void {
    if (!BUILD_CONFIG.m2Unlocked) return;
    this.selectedMode = this.selectedMode === 'full' ? 'm1' : 'full';
    if (!this.isActorPlayableInMode(this.selectedActor)) {
      this.selectedActor = M1_START.mainActor;
    }
    this.refreshModeCards();
  }

  private refreshModeCards(): void {
    if (this.subTitleText) {
      this.subTitleText.setText(
        this.selectedMode === 'full'
          ? 'Nhà lao Cửa Lạch · Bản Đầy đủ (Ngày 27 – Đêm 30 Tết)'
          : 'Nhà lao Cửa Lạch · Lát cắt M1a (Ngày 28 Tết)'
      );
    }
    if (this.modeToggleBg && this.modeToggleText) {
      this.modeToggleBg.setFillStyle(this.selectedMode === 'full' ? 0x3b4d3e : 0x2c3a48);
      this.modeToggleText.setText(
        this.selectedMode === 'full'
          ? '[M] Chế độ: Đầy đủ (27–Đêm 30 · 4 nhân vật)'
          : BUILD_CONFIG.m2Unlocked
            ? '[M] Chế độ: Lát cắt M1a (Ngày 28 · 2 nhân vật)'
            : 'Chế độ: Lát cắt M1a (Ngày 28 · 2 nhân vật)'
      );
    }
    if (this.startBtnText) {
      this.startBtnText.setText(
        this.selectedMode === 'full' ? 'Chơi đơn mới (Enter)' : 'Chơi M1a Ngày 28 (Enter)'
      );
    }
    ACTOR_ORDER.forEach((id) => {
      const cfg = CHARACTERS[id];
      const playable = this.isActorPlayableInMode(id);
      const card = this.actorCards[id];
      const role = this.actorRoles[id];
      if (card) {
        card.setFillStyle(playable ? 0x2e2836 : 0x1b1822);
        card.setStrokeStyle(2, playable ? cfg.keyColorHex : 0x4b4553);
      }
      if (role) {
        role.setText(playable ? cfg.skillName : 'Chỉ AI ở bản M1');
      }
    });
    this.selectActor(this.selectedActor);
  }

  private selectActor(id: ActorId): void {
    if (!this.isActorPlayableInMode(id)) return;
    this.selectedActor = id;
    ACTOR_ORDER.forEach((aid) => {
      const lbl = this.actorLabels[aid];
      if (!lbl) return;
      if (!this.isActorPlayableInMode(aid)) {
        lbl.setTint(0x716a73);
      } else {
        lbl.setTint(aid === id ? 0xffd35c : 0xcdc4b8);
      }
    });
  }

  private startNewSolo(): void {
    this.calibMic?.stop();
    this.calibMic = null;
    setActiveSaveSlot(this.selectedSaveSlot);
    this.scene.start('WorldScene', {
      mainActor: this.selectedActor,
      levelId: this.selectedMode,
      earsOn: this.earsOn,
      saveSlot: this.selectedSaveSlot,
    });
  }

  private refreshContinueButton(): void {
    const latest = getMostRecentValidSlot();
    if (!this.continueBtnBg || !this.continueBtnText) return;
    const lockedM2 = latest?.record.payload?.levelId === 'full' && !BUILD_CONFIG.m2Unlocked;
    if (latest && lockedM2) {
      this.continueBtnBg.setFillStyle(0x26222c).disableInteractive();
      this.continueBtnText.setTint(0x716a73).setText(`Tiếp tục (Ô ${latest.slot}): bản thử M2 đang khóa`);
    } else if (latest && !latest.record.summary.finished) {
      const s = latest.record.summary;
      const actorName = CHARACTERS[s.mainActor]?.name ?? s.mainActor;
      this.continueBtnBg.setFillStyle(0x3b4d3e).setInteractive({ useHandCursor: true });
      this.continueBtnText.setTint(0xffd35c).setText(`Tiếp tục (Ô ${latest.slot}): Ngày ${s.day} · ${s.clockText} · ${actorName}`);
    } else if (latest?.record.night30Checkpoint) {
      this.continueBtnBg.setFillStyle(0x3b4d3e).setInteractive({ useHandCursor: true });
      this.continueBtnText.setTint(0xffd35c).setText(`Tiếp tục (Ô ${latest.slot}): Chơi lại từ 21:00 Đêm 30`);
    } else {
      this.continueBtnBg.setFillStyle(0x26222c).disableInteractive();
      this.continueBtnText.setTint(0x716a73).setText('Tiếp tục (Chưa có bản lưu hợp lệ)');
    }
    this.slotToggleText?.setText(`Lưu vào Ô ${this.selectedSaveSlot}`);
  }

  private buildMainMenu(): void {
    this.menuContainer = this.add.container(0, 0);

    const frame = this.add.rectangle(480, 270, 820, 476, 0x1b2a4a, 0.94).setStrokeStyle(2, 0xf2e8d0);
    const title = createVnText(this, 480, 44, 'VƯỢT NGỤC GIAO THỪA', 0xffd35c).setOrigin(0.5, 0);
    this.subTitleText = createVnText(this, 480, 70, '', 0xf2e8d0).setOrigin(0.5, 0);

    this.continueBtnBg = this.add
      .rectangle(480, 108, 620, 30, 0x3b4d3e)
      .setStrokeStyle(2, 0xf0b838)
      .setInteractive({ useHandCursor: true });
    this.continueBtnText = createVnText(this, 480, 100, '', 0xffd35c).setOrigin(0.5, 0);
    this.continueBtnBg.on('pointerdown', () => {
      const latest = getMostRecentValidSlot();
      if (!latest) return;
      if (!latest.record.summary.finished) {
        this.launchLoadedState(latest.slot, latest.record.payload);
      } else if (latest.record.night30Checkpoint) {
        this.launchLoadedState(latest.slot, latest.record.night30Checkpoint);
      }
    });

    this.modeToggleBg = this.add
      .rectangle(390, 144, 440, 26, 0x3b4d3e)
      .setStrokeStyle(1, 0xf0b838)
      .setInteractive({ useHandCursor: true });
    this.modeToggleText = createVnText(this, 390, 136, '', 0xffd35c).setOrigin(0.5, 0);
    this.modeToggleBg.on('pointerdown', () => this.toggleGameMode());
    if (!BUILD_CONFIG.m2Unlocked) {
      // T-017: không cho đổi chế độ — nút chỉ còn là nhãn cho biết đang chơi lát cắt M1a.
      this.modeToggleBg.disableInteractive().setStrokeStyle(1, 0x4b4553);
    }

    this.slotToggleBg = this.add
      .rectangle(700, 144, 160, 26, 0x2c3a48)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    this.slotToggleText = createVnText(this, 700, 136, '', 0xf2e8d0).setOrigin(0.5, 0);
    this.slotToggleBg.on('pointerdown', () => {
      this.selectedSaveSlot = this.selectedSaveSlot === 3 ? 1 : ((this.selectedSaveSlot + 1) as SaveSlotIndex);
      setActiveSaveSlot(this.selectedSaveSlot);
      this.refreshContinueButton();
    });

    const pickTitle = createVnText(
      this,
      480,
      166,
      'Chọn nhân vật chính (bấm 1–4 hoặc nhấp chuột):',
      0xcdc4b8
    ).setOrigin(0.5, 0);

    this.menuContainer.add([
      frame,
      title,
      this.subTitleText,
      this.continueBtnBg,
      this.continueBtnText,
      this.modeToggleBg,
      this.modeToggleText,
      this.slotToggleBg,
      this.slotToggleText,
      pickTitle,
    ]);

    ACTOR_ORDER.forEach((id, idx) => {
      const cfg = CHARACTERS[id];
      const bx = 204 + idx * 184;
      const by = 236;
      const card = this.add
        .rectangle(bx, by, 164, 86, 0x2e2836)
        .setStrokeStyle(2, cfg.keyColorHex)
        .setInteractive({ useHandCursor: true });
      const lbl = createVnText(this, bx, by - 24, `${idx + 1}. ${cfg.name}`, 0xcdc4b8).setOrigin(0.5, 0);
      const role = createVnText(this, bx, by + 4, cfg.skillName, 0x9d959a, 152).setOrigin(0.5, 0);
      card.on('pointerdown', () => this.selectActor(id));
      this.actorCards[id] = card;
      this.actorLabels[id] = lbl;
      this.actorRoles[id] = role;
      this.menuContainer.add([card, lbl, role]);
    });

    const startBtn = this.add
      .rectangle(328, 316, 286, 38, 0xb6472c)
      .setStrokeStyle(2, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    this.startBtnText = createVnText(this, 328, 307, '', 0xfff6d8).setOrigin(0.5, 0);
    startBtn.on('pointerdown', () => this.startNewSolo());

    const onlineBtn = this.add
      .rectangle(632, 316, 286, 38, 0x3b4d3e)
      .setStrokeStyle(2, 0x63c7d6)
      .setInteractive({ useHandCursor: true });
    const onlineText = createVnText(this, 632, 307, 'Chơi Online [O]', 0xf2e8d0).setOrigin(0.5, 0);
    onlineBtn.on('pointerdown', () => this.openOnlineWithConsent());

    this.earsBtnBg = this.add
      .rectangle(328, 364, 286, 30, this.earsOn ? 0x2c3a48 : 0x3b4d3e)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    this.earsBtnText = createVnText(this, 328, 356, '', 0xf2e8d0).setOrigin(0.5, 0);
    this.earsBtnBg.on('pointerdown', () => {
      this.earsOn = !this.earsOn;
      saveEarsOnPref(this.earsOn);
      this.refreshMenuVoiceLabels();
    });

    const micBtn = this.add
      .rectangle(632, 364, 286, 30, 0x2c3a48)
      .setStrokeStyle(1, 0xf0b838)
      .setInteractive({ useHandCursor: true });
    this.micBtnText = createVnText(this, 632, 356, '', 0xffd35c).setOrigin(0.5, 0);
    micBtn.on('pointerdown', () => this.openCalibrationWithConsent());

    const m3Btns: Array<{ x: number; y: number; w: number; label: string; onClick: () => void }> = [
      { x: 196, y: 410, w: 184, label: 'Tải ván lưu (3 ô)', onClick: () => this.saveSlotsModal.open('load') },
      { x: 386, y: 410, w: 184, label: 'Sổ tay tù nhân [B]', onClick: () => this.notebookModal.open(null, 'local') },
      { x: 766, y: 410, w: 184, label: 'Cài đặt', onClick: () => this.settingsModal.open('audio') },
      { x: 328, y: 452, w: 286, label: 'Quyền riêng tư & Micro', onClick: () => this.privacyModal.openView() },
    ];
    // T-017: "Ghi chú lịch sử" chưa được kiểm chứng sử liệu — ẩn khỏi bản thử, chỉ hiện khi bật cờ dev M2.
    if (BUILD_CONFIG.m2Unlocked) {
      m3Btns.push({ x: 576, y: 410, w: 184, label: 'Ghi chú lịch sử (nháp)', onClick: () => this.historyModal.open() });
    }
    if (BUILD_CONFIG.debug) {
      m3Btns.push({
        x: 632,
        y: 452,
        w: 286,
        label: '[F] Thử phông 134 ký tự',
        onClick: () => {
          this.menuContainer.setVisible(false);
          this.fontTestContainer.setVisible(true);
        },
      });
    }

    this.menuContainer.add([startBtn, this.startBtnText, onlineBtn, onlineText, this.earsBtnBg, this.earsBtnText, micBtn, this.micBtnText]);
    for (const b of m3Btns) {
      const r = this.add.rectangle(b.x, b.y, b.w, 28, 0x2e2836).setStrokeStyle(1, 0xf2e8d0).setInteractive({ useHandCursor: true });
      const t = createVnText(this, b.x, b.y - 8, b.label, 0xf2e8d0).setOrigin(0.5, 0);
      r.on('pointerdown', b.onClick);
      this.menuContainer.add([r, t]);
    }

    this.refreshModeCards();
    this.refreshMenuVoiceLabels();
  }

  private refreshMenuVoiceLabels(): void {
    this.earsBtnBg.setFillStyle(this.earsOn ? 0x2c3a48 : 0x3b4d3e);
    this.earsBtnText.setText(this.earsOn ? 'Tai lính: Bật (Nghiêm túc)' : 'Tai lính: Tắt (Thư thả)');
    const micTag = this.voicePrefs.noMicMode
      ? 'Không mic'
      : this.voicePrefs.pttEnabled
        ? 'Mic: Giữ V'
        : this.voicePrefs.calibrated
          ? 'Mic: Đã chỉnh'
          : 'Mic: Mặc định';
    this.micBtnText.setText(`Hiệu chỉnh mic 3 bước · ${micTag}`);
  }

  private buildCalibrationModal(): void {
    this.calibContainer = this.add.container(0, 0).setVisible(false);
    const bg = this.add.rectangle(480, 270, 740, 420, 0x1b2a4a, 0.96).setStrokeStyle(2, 0xf2e8d0);
    const title = createVnText(this, 480, 78, 'Hiệu chỉnh Micro Bậc B (3 bước)', 0xffd35c).setOrigin(0.5, 0);
    this.calibStatusText = createVnText(this, 480, 114, '', 0xf2e8d0, 680).setOrigin(0.5, 0);
    this.calibDetailText = createVnText(this, 480, 152, '', 0xcdc4b8, 680).setOrigin(0.5, 0);

    const meterBg = this.add.rectangle(480, 226, 480, 18, 0x14101a).setStrokeStyle(1, 0xf2e8d0);
    this.calibMeterFill = this.add.rectangle(242, 226, 4, 14, 0xffd35c).setOrigin(0, 0.5);

    const makeBtn = (x: number, y: number, w: number, label: string, fill: number, onClick: () => void) => {
      const r = this.add.rectangle(x, y, w, 34, fill).setStrokeStyle(1, 0xf2e8d0).setInteractive({ useHandCursor: true });
      const t = createVnText(this, x, y - 8, label, 0xf2e8d0).setOrigin(0.5, 0);
      r.on('pointerdown', onClick);
      return [r, t] as const;
    };

    const [startCalR, startCalT] = makeBtn(295, 278, 320, 'Bắt đầu 3 bước (Im · Nói · Kẻng)', 0xb6472c, () => {
      void this.beginThreeStepCalibration();
    });
    const [skipCalR, skipCalT] = makeBtn(645, 278, 280, 'Bỏ qua (Dùng mặc định)', 0x2c3a48, () => {
      const def = finalizeThreeStepCalibration([], [], [], this.voicePrefs.sensitivityDb);
      this.voicePrefs = { ...def, noMicMode: false, calibrated: false };
      saveVoicePrefs(this.voicePrefs);
      this.calibStep = 'done';
      this.refreshCalibModal();
    });

    const [sensMinusR, sensMinusT] = makeBtn(220, 326, 150, 'Độ nhạy -2 dB', 0x2e2836, () => {
      this.voicePrefs.sensitivityDb = Math.max(-12, this.voicePrefs.sensitivityDb - 2);
      saveVoicePrefs(this.voicePrefs);
      this.refreshCalibModal();
    });
    const [sensPlusR, sensPlusT] = makeBtn(380, 326, 150, 'Độ nhạy +2 dB', 0x2e2836, () => {
      this.voicePrefs.sensitivityDb = Math.min(12, this.voicePrefs.sensitivityDb + 2);
      saveVoicePrefs(this.voicePrefs);
      this.refreshCalibModal();
    });
    const [pttR, pttT] = makeBtn(555, 326, 175, 'Bật/Tắt Giữ nói (V)', 0x2c3a48, () => {
      this.voicePrefs.pttEnabled = !this.voicePrefs.pttEnabled;
      saveVoicePrefs(this.voicePrefs);
      const s: SettingsData = loadSettings();
      s.pttEnabled = this.voicePrefs.pttEnabled;
      saveSettings(s);
      this.refreshCalibModal();
    });
    const [noMicR, noMicT] = makeBtn(740, 326, 175, 'Không mic (Chỉ chữ)', 0x3b4d3e, () => {
      this.voicePrefs.noMicMode = !this.voicePrefs.noMicMode;
      saveVoicePrefs(this.voicePrefs);
      this.refreshCalibModal();
    });

    const [closeR, closeT] = makeBtn(480, 428, 220, 'Lưu và Quay lại', 0x2c3a48, () => {
      this.calibMic?.stop();
      this.calibMic = null;
      this.calibStep = 'idle';
      this.calibContainer.setVisible(false);
      this.menuContainer.setVisible(true);
      this.refreshMenuVoiceLabels();
    });

    this.calibContainer.add([
      bg,
      title,
      this.calibStatusText,
      this.calibDetailText,
      meterBg,
      this.calibMeterFill,
      startCalR,
      startCalT,
      skipCalR,
      skipCalT,
      sensMinusR,
      sensMinusT,
      sensPlusR,
      sensPlusT,
      pttR,
      pttT,
      noMicR,
      noMicT,
      closeR,
      closeT,
    ]);
  }

  private async beginThreeStepCalibration(): Promise<void> {
    if (!loadSettings().micConsentAccepted) {
      this.privacyModal.openConsent((accepted) => {
        if (accepted) void this.beginThreeStepCalibration();
      });
      return;
    }
    if (!this.calibMic) this.calibMic = new MicMeter('B');
    this.calibMic.updatePrefs({ noMicMode: false });
    await this.calibMic.start();
    const tel = this.calibMic.telemetry();
    if (tel.error) {
      this.calibStatusText.setText(`Lỗi mic: ${tel.error} — có thể chọn Không mic.`);
      return;
    }
    this.calibSamples = { silence: [], speak: [], echo: [] };
    this.calibStep = 'silence';
    this.calibTimerMs = VOICE_PARAMS.calib.silenceMs;
    this.refreshCalibModal();
  }

  private refreshCalibModal(): void {
    const p = this.voicePrefs;
    const stepMsg =
      this.calibStep === 'silence'
        ? `Bước 1/3: Giữ IM LẶNG (${Math.ceil(this.calibTimerMs / 1000)} s)`
        : this.calibStep === 'speak'
          ? `Bước 2/3: NÓI BÌNH THƯỜNG một câu (${Math.ceil(this.calibTimerMs / 1000)} s)`
          : this.calibStep === 'echo'
            ? `Bước 3/3: Kiểm tra hồi âm kẻng (${Math.ceil(this.calibTimerMs / 1000)} s)`
            : 'Sẵn sàng hiệu chỉnh (tổng 8 s, tối đa 20 s).';

    this.calibStatusText.setText(stepMsg);
    const warns: string[] = [];
    if (p.noisyRoomWarn) warns.push('Phòng hơi ồn (nền mạnh) — khuyên Giữ V hoặc Không mic');
    if (p.echoForcePtt) warns.push('Hồi âm loa lớn — đã bật Giữ nói [V]');
    const warnLine = warns.length > 0 ? `\nCảnh báo: ${warns.join(' · ')}` : '';
    this.calibDetailText.setText(
      `Ngưỡng F:${p.F} · W:${p.W} · N:${p.N} dBFS · Độ nhạy: ${p.sensitivityDb >= 0 ? `+${p.sensitivityDb}` : p.sensitivityDb} dB\nChế độ: ${p.noMicMode ? 'Không mic (Thì thầm + Ping)' : p.pttEnabled ? 'Giữ phím [V] để nói' : 'Tự động (VAD)'}${warnLine}`
    );
  }

  public override update(_time: number, delta: number): void {
    if (!this.calibContainer?.visible || !this.calibMic) return;
    if (this.calibStep === 'idle' || this.calibStep === 'done') return;

    this.calibAccumMs += delta;
    while (this.calibAccumMs >= VOICE_PARAMS.meter.frameMs) {
      this.calibAccumMs -= VOICE_PARAMS.meter.frameMs;
      const sample = this.calibMic.sampleInstant();
      const norm = Math.max(0, Math.min(1, (sample.dbfs + 70) / 60));
      this.calibMeterFill.setSize(Math.max(4, Math.round(norm * 476)), 14);
      if (this.calibStep === 'silence') this.calibSamples.silence.push(sample.dbfs);
      else if (this.calibStep === 'speak') this.calibSamples.speak.push(sample.dbfs);
      else if (this.calibStep === 'echo') this.calibSamples.echo.push(sample.dbfs);
    }

    this.calibTimerMs = Math.max(0, this.calibTimerMs - delta);
    if (this.calibTimerMs <= 0) {
      if (this.calibStep === 'silence') {
        this.calibStep = 'speak';
        this.calibTimerMs = VOICE_PARAMS.calib.speakMs;
      } else if (this.calibStep === 'speak') {
        this.calibStep = 'echo';
        this.calibTimerMs = VOICE_PARAMS.calib.echoMs;
        if (this.cache.audio.exists('sfx-gong_test')) this.sound.play('sfx-gong_test', { volume: 0.75 });
      } else if (this.calibStep === 'echo') {
        this.calibStep = 'done';
        this.voicePrefs = finalizeThreeStepCalibration(
          this.calibSamples.silence,
          this.calibSamples.speak,
          this.calibSamples.echo,
          this.voicePrefs.sensitivityDb
        );
        saveVoicePrefs(this.voicePrefs);
        this.calibMic?.stop();
      }
    }
    this.refreshCalibModal();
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
      'a à á ả ã ạ  ă ằ ắ ẳ ẵ ặ  â ầ ấ ẩ ẫ ậ  đ',
      'e è é ẻ ẽ ẹ  ê ề ế ể ễ ệ  i ì í ỉ ĩ ị',
      'o ò ó ỏ õ ọ  ô ồ ố ổ ỗ ộ  ơ ờ ớ ở ỡ ợ',
      'u ù ú ủ ũ ụ  ư ừ ứ ử ữ ự  y ỳ ý ỷ ỹ ỵ',
      'A À Á Ả Ã Ạ  Ă Ằ Ắ Ẳ Ẵ Ặ  Â Ầ Ấ Ẩ Ẫ Ậ  Đ',
      'E È É Ẻ Ẽ Ẹ  Ê Ề Ế Ể Ễ Ệ  I Ì Í Ỉ Ĩ Ị',
      'O Ò Ó Ỏ Õ Ọ  Ô Ồ Ố Ổ Ỗ Ộ  Ơ Ờ Ớ Ở Ỡ Ợ',
      'U Ù Ú Ủ Ũ Ụ  Ư Ừ Ứ Ử Ữ Ự  Y Ỳ Ý Ỷ Ỹ Ỵ',
      '28 tháng Chạp · 10:40 · Lao động sáng · Khu của bạn: Xưởng · Hợp lệ',
      'Ông Cả gõ: Có · Không · Đi · Đợi · Giờ · Đêm · Lính · Mái · Ai · Đâu · Đồ · Bếp',
      'Thì thầm: "Lính quay lưng thì chui." — Chú Hai Lò (che −2)',
    ];

    this.fontTestContainer.add([bg, header]);
    lines.forEach((line, idx) => {
      this.fontTestContainer.add(createVnText(this, 40, 68 + idx * 24, line, 0x14101a));
    });

    const darkBox = this.add.rectangle(480, 398, 860, 88, 0x2e2836).setStrokeStyle(1, 0x14101a);
    const darkLine1 = createVnText(this, 64, 366, 'Đêm 30. Pháo nổ liền — nói được, nhưng đừng đứng sai chỗ.', 0xf2e8d0);
    const darkLine2 = createVnText(this, 64, 392, 'Út Rèn ping: Cửa sổ buồng nam · Tí Sáo đang nói', 0x63c7d6);
    const darkLine3 = createVnText(this, 64, 418, 'CẢNH GIÁC 2 — BÁO ĐỘNG! Mọi người về buồng ngay.', 0xe23b2b);

    const closeBtn = this.add.rectangle(480, 480, 240, 32, 0x2c3a48).setStrokeStyle(1, 0x14101a).setInteractive({ useHandCursor: true });
    const closeText = createVnText(this, 480, 471, '[F] Quay lại màn chính', 0xf2e8d0).setOrigin(0.5, 0);
    closeBtn.on('pointerdown', () => {
      this.fontTestContainer.setVisible(false);
      this.menuContainer.setVisible(true);
    });

    this.fontTestContainer.add([darkBox, darkLine1, darkLine2, darkLine3, closeBtn, closeText]);
  }
}
