// Đã rà 12+ (không dùng <, >, mũi tên để tương thích font-vn-18.json)
import Phaser from 'phaser';
import { CHARACTERS } from '../data/characters';
import { HISTORY_DRAFT_NOTE, HISTORY_NOTES_BLOCKS } from '../data/historyNotes';
import { FULL_FAKE_HIDING_SPOTS } from '../data/levelsFull';
import { CELLAR_RIDDLES, KNOCK_WORDS, MAIN_PUZZLES, W1_STORY, W4_STORY } from '../data/puzzles';
import {
  applyMicGainDeltaToStorage,
  clampManualThresholds,
  loadMicCalib,
  loadSettings,
  PRIVACY_CONSENT_VERBATIM,
  PTT_SAFETY_NOTE,
  REBINDABLE_ACTION_LABELS,
  REBINDABLE_ACTION_ORDER,
  RebindableAction,
  rebindSettingKey,
  resetSettingsTab,
  saveMicCalib,
  saveSettings,
  SettingsData,
} from '../data/settings';
import { SUSPECT_INFO } from '../data/storyFull';
import { STORY_CLUES } from '../data/storyM1';
import { controllerOf } from '../sim/state';
import { GameState, PlayerId, SuspectId } from '../sim/types';
import {
  copySaveSlot,
  deleteSaveSlot,
  inspectAllSaveSlots,
  loadNotebookProfile,
  SaveSlotIndex,
  SaveSlotInspectResult,
  writeSaveSlot,
} from '../systems/storage';
import { loadVoicePrefs, saveVoicePrefs } from '../voice/micMeter';
import { createVnText } from './bitmapFont';

interface BtnObj {
  bg: Phaser.GameObjects.Rectangle;
  txt: Phaser.GameObjects.BitmapText;
  onClick: () => void;
}

function addBtn(
  parent: Phaser.GameObjects.Container,
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  fill: number,
  textColor: number,
  onClick: () => void
): BtnObj {
  const bg = scene.add.rectangle(x, y, w, h, fill, 0.96).setStrokeStyle(1, 0xf2e8d0).setInteractive({ useHandCursor: true });
  const txt = createVnText(scene, x, y - 8, label, textColor).setOrigin(0.5, 0);
  bg.on('pointerdown', () => onClick());
  parent.add([bg, txt]);
  return { bg, txt, onClick };
}

function setBtnEnabled(btn: BtnObj, enabled: boolean, fillEnabled: number): void {
  btn.bg.setFillStyle(enabled ? fillEnabled : 0x26222c, 0.96);
  btn.txt.setTint(enabled ? 0xf2e8d0 : 0x716a73);
  if (enabled) btn.bg.setInteractive({ useHandCursor: true });
  else btn.bg.disableInteractive();
}

function phaserKeyToName(ev: KeyboardEvent): string {
  const k = ev.key.toUpperCase();
  if (k === ' ') return 'SPACE';
  if (k === 'ESCAPE') return 'ESC';
  if (k === 'CONTROL') return 'CTRL';
  if (k === 'ARROWUP') return 'UP';
  if (k === 'ARROWDOWN') return 'DOWN';
  if (k === 'ARROWLEFT') return 'LEFT';
  if (k === 'ARROWRIGHT') return 'RIGHT';
  const digitMap: Record<string, string> = {
    '1': 'ONE',
    '2': 'TWO',
    '3': 'THREE',
    '4': 'FOUR',
    '5': 'FIVE',
    '6': 'SIX',
    '7': 'SEVEN',
    '8': 'EIGHT',
    '9': 'NINE',
    '0': 'ZERO',
  };
  if (digitMap[k]) return digitMap[k];
  return k;
}

/* ============================================================================
 * 1. Modal Cài đặt 3 Tab (Âm thanh & Giọng · Hiển thị & Trợ năng · Điều khiển)
 * ==========================================================================*/
export class M3SettingsModal {
  public readonly container: Phaser.GameObjects.Container;
  private tab: 'audio' | 'display' | 'controls' = 'audio';
  private settings: SettingsData = loadSettings();
  private listeningAction: RebindableAction | null = null;
  private statusNotice = '';
  private tabBtns: Array<{ id: 'audio' | 'display' | 'controls'; btn: BtnObj }> = [];
  private bodyGroup: Phaser.GameObjects.Container;
  private noticeText: Phaser.GameObjects.BitmapText;
  private keyListener: ((ev: KeyboardEvent) => void) | null = null;

  constructor(
    private scene: Phaser.Scene,
    private opts: {
      onApplied?: (settings: SettingsData) => void;
      onOpenCalibration?: () => void;
      onClose?: () => void;
    }
  ) {
    this.container = scene.add.container(0, 0).setDepth(145).setVisible(false);
    const dim = scene.add.rectangle(480, 270, 960, 540, 0x0b0910, 0.78).setInteractive();
    const panel = scene.add.rectangle(480, 270, 840, 466, 0x1b2a4a, 0.98).setStrokeStyle(2, 0xf2e8d0);
    const title = createVnText(scene, 480, 52, 'CÀI ĐẶT TRÒ CHƠI', 0xffd35c).setOrigin(0.5, 0);
    this.container.add([dim, panel, title]);

    const tabs: Array<{ id: 'audio' | 'display' | 'controls'; label: string; x: number }> = [
      { id: 'audio', label: '1. Âm thanh & Giọng', x: 220 },
      { id: 'display', label: '2. Hiển thị & Trợ năng', x: 480 },
      { id: 'controls', label: '3. Điều khiển', x: 740 },
    ];
    for (const t of tabs) {
      const btn = addBtn(this.container, scene, t.x, 86, 240, 26, t.label, 0x2c3a48, 0xf2e8d0, () => {
        this.listeningAction = null;
        this.tab = t.id;
        this.statusNotice = '';
        this.refresh();
      });
      this.tabBtns.push({ id: t.id, btn });
    }

    this.bodyGroup = scene.add.container(0, 0);
    this.container.add(this.bodyGroup);

    this.noticeText = createVnText(scene, 480, 434, '', 0xffd35c, 780).setOrigin(0.5, 0);
    this.container.add(this.noticeText);

    addBtn(this.container, scene, 240, 472, 230, 30, 'Khôi phục mặc định (Tab)', 0x6b2c2c, 0xf2e8d0, () => {
      this.listeningAction = null;
      this.settings = resetSettingsTab(this.settings, this.tab);
      this.statusNotice = 'Đã đặt lại mặc định tab hiện tại.';
      this.opts.onApplied?.(this.settings);
      this.refresh();
    });

    addBtn(this.container, scene, 680, 472, 230, 30, 'Áp dụng & Đóng', 0x3b4d3e, 0xf2e8d0, () => {
      this.close();
    });

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.detachKeyListener());
  }

  public get visible(): boolean {
    return this.container.visible;
  }

  public open(initialTab: 'audio' | 'display' | 'controls' = 'audio'): void {
    this.settings = loadSettings();
    this.tab = initialTab;
    this.listeningAction = null;
    this.statusNotice = '';
    this.container.setVisible(true);
    this.attachKeyListener();
    this.refresh();
  }

  public close(): void {
    this.listeningAction = null;
    this.detachKeyListener();
    saveSettings(this.settings);
    this.container.setVisible(false);
    this.opts.onApplied?.(this.settings);
    this.opts.onClose?.();
  }

  private attachKeyListener(): void {
    this.detachKeyListener();
    this.keyListener = (ev: KeyboardEvent) => {
      if (!this.container.visible || this.tab !== 'controls' || !this.listeningAction) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.key === 'Escape') {
        this.listeningAction = null;
        this.statusNotice = 'Đã hủy gán phím.';
        this.refresh();
        return;
      }
      const keyName = phaserKeyToName(ev);
      const res = rebindSettingKey(this.settings, this.listeningAction, keyName);
      if (res.ok) {
        this.statusNotice = res.swappedWith
          ? `Đã đổi chỗ với ${REBINDABLE_ACTION_LABELS[res.swappedWith]}.`
          : `Đã gán ${REBINDABLE_ACTION_LABELS[this.listeningAction]} = ${res.key}.`;
        this.listeningAction = null;
        this.opts.onApplied?.(this.settings);
      } else {
        this.statusNotice = res.reason;
      }
      this.refresh();
    };
    window.addEventListener('keydown', this.keyListener, true);
  }

  private detachKeyListener(): void {
    if (this.keyListener) {
      window.removeEventListener('keydown', this.keyListener, true);
      this.keyListener = null;
    }
  }

  private refresh(): void {
    for (const tb of this.tabBtns) {
      const act = tb.id === this.tab;
      tb.btn.bg.setFillStyle(act ? 0xb6472c : 0x2c3a48);
      tb.btn.txt.setTint(act ? 0xffd35c : 0xf2e8d0);
    }

    this.bodyGroup.removeAll(true);
    this.noticeText.setText(this.statusNotice);

    if (this.tab === 'audio') {
      const cal = loadMicCalib();
      const rows: Array<{
        label: string;
        val: string;
        onMinus: () => void;
        onPlus: () => void;
      }> = [
        {
          label: 'Âm lượng Tổng',
          val: `${Math.round(this.settings.masterVolume * 100)}%`,
          onMinus: () => {
            this.settings.masterVolume = Math.max(0, Math.round((this.settings.masterVolume - 0.05) * 100) / 100);
            saveSettings(this.settings);
            this.opts.onApplied?.(this.settings);
          },
          onPlus: () => {
            this.settings.masterVolume = Math.min(1, Math.round((this.settings.masterVolume + 0.05) * 100) / 100);
            saveSettings(this.settings);
            this.opts.onApplied?.(this.settings);
          },
        },
        {
          label: 'Nhạc nền (BGM)',
          val: `${Math.round(this.settings.bgmVolume * 100)}%`,
          onMinus: () => {
            this.settings.bgmVolume = Math.max(0, Math.round((this.settings.bgmVolume - 0.05) * 100) / 100);
            saveSettings(this.settings);
            this.opts.onApplied?.(this.settings);
          },
          onPlus: () => {
            this.settings.bgmVolume = Math.min(1, Math.round((this.settings.bgmVolume + 0.05) * 100) / 100);
            saveSettings(this.settings);
            this.opts.onApplied?.(this.settings);
          },
        },
        {
          label: 'Hiệu ứng (SFX)',
          val: `${Math.round(this.settings.sfxVolume * 100)}%`,
          onMinus: () => {
            this.settings.sfxVolume = Math.max(0, Math.round((this.settings.sfxVolume - 0.05) * 100) / 100);
            saveSettings(this.settings);
            this.opts.onApplied?.(this.settings);
          },
          onPlus: () => {
            this.settings.sfxVolume = Math.min(1, Math.round((this.settings.sfxVolume + 0.05) * 100) / 100);
            saveSettings(this.settings);
            this.opts.onApplied?.(this.settings);
          },
        },
        {
          label: 'Giọng đồng đội',
          val: `${Math.round(this.settings.voiceVolume * 100)}%`,
          onMinus: () => {
            this.settings.voiceVolume = Math.max(0, Math.round((this.settings.voiceVolume - 0.05) * 100) / 100);
            saveSettings(this.settings);
            this.opts.onApplied?.(this.settings);
          },
          onPlus: () => {
            this.settings.voiceVolume = Math.min(1, Math.round((this.settings.voiceVolume + 0.05) * 100) / 100);
            saveSettings(this.settings);
            this.opts.onApplied?.(this.settings);
          },
        },
        {
          label: 'Độ nhạy micro',
          val: `${this.settings.micGainDb >= 0 ? '+' : ''}${this.settings.micGainDb} dB`,
          onMinus: () => {
            const prev = this.settings.micGainDb;
            const next = Math.max(-12, prev - 2);
            this.settings.micGainDb = next;
            saveSettings(this.settings);
            applyMicGainDeltaToStorage(prev, next);
            this.opts.onApplied?.(this.settings);
          },
          onPlus: () => {
            const prev = this.settings.micGainDb;
            const next = Math.min(12, prev + 2);
            this.settings.micGainDb = next;
            saveSettings(this.settings);
            applyMicGainDeltaToStorage(prev, next);
            this.opts.onApplied?.(this.settings);
          },
        },
      ];

      rows.forEach((r, idx) => {
        const y = 132 + idx * 34;
        this.bodyGroup.add(createVnText(this.scene, 110, y - 8, `${r.label}: ${r.val}`, 0xf2e8d0));
        addBtn(this.bodyGroup, this.scene, 470, y, 42, 24, '-', 0x2e2836, 0xf2e8d0, () => {
          r.onMinus();
          this.refresh();
        });
        addBtn(this.bodyGroup, this.scene, 524, y, 42, 24, '+', 0x2e2836, 0xf2e8d0, () => {
          r.onPlus();
          this.refresh();
        });
      });

      // Cột phải: PTT + hiệu chỉnh F/W/N tay
      addBtn(
        this.bodyGroup,
        this.scene,
        710,
        136,
        290,
        28,
        `Nhấn để nói (${this.settings.keyBindings.ptt}): ${this.settings.pttEnabled ? 'BẬT' : 'TẮT'}`,
        this.settings.pttEnabled ? 0x3b4d3e : 0x2c3a48,
        0xffd35c,
        () => {
          this.settings.pttEnabled = !this.settings.pttEnabled;
          saveSettings(this.settings);
          const vp = loadVoicePrefs();
          vp.pttEnabled = this.settings.pttEnabled;
          saveVoicePrefs(vp);
          this.opts.onApplied?.(this.settings);
          this.refresh();
        }
      );
      this.bodyGroup.add(createVnText(this.scene, 710, 160, PTT_SAFETY_NOTE, 0xcdc4b8, 290).setOrigin(0.5, 0));

      const thInfo = createVnText(
        this.scene,
        566,
        204,
        `Ngưỡng Mic dBFS:\nF (Nền im): ${cal.floorDbfs}\nW (Thì thầm): ${cal.whisperDbfs}\nN (Nói thường): ${cal.normalDbfs}`,
        0xf2e8d0,
        300
      );
      this.bodyGroup.add(thInfo);

      const nudgeCal = (df: number, dw: number, dn: number) => {
        const clamped = clampManualThresholds(cal.floorDbfs + df, cal.whisperDbfs + dw, cal.normalDbfs + dn);
        saveMicCalib({
          ...cal,
          floorDbfs: clamped.F,
          whisperDbfs: clamped.W,
          normalDbfs: clamped.N,
        });
        const vp = loadVoicePrefs();
        vp.F = clamped.F;
        vp.W = clamped.W;
        vp.N = clamped.N;
        saveVoicePrefs(vp);
        this.opts.onApplied?.(this.settings);
        this.refresh();
      };
      addBtn(this.bodyGroup, this.scene, 636, 304, 86, 22, 'F -2', 0x2e2836, 0xf2e8d0, () => nudgeCal(-2, 0, 0));
      addBtn(this.bodyGroup, this.scene, 732, 304, 86, 22, 'F +2', 0x2e2836, 0xf2e8d0, () => nudgeCal(2, 0, 0));
      addBtn(this.bodyGroup, this.scene, 636, 332, 86, 22, 'W -2', 0x2e2836, 0xf2e8d0, () => nudgeCal(0, -2, 0));
      addBtn(this.bodyGroup, this.scene, 732, 332, 86, 22, 'W +2', 0x2e2836, 0xf2e8d0, () => nudgeCal(0, 2, 0));
      addBtn(this.bodyGroup, this.scene, 636, 360, 86, 22, 'N -2', 0x2e2836, 0xf2e8d0, () => nudgeCal(0, 0, -2));
      addBtn(this.bodyGroup, this.scene, 732, 360, 86, 22, 'N +2', 0x2e2836, 0xf2e8d0, () => nudgeCal(0, 0, 2));

      if (this.opts.onOpenCalibration) {
        addBtn(this.bodyGroup, this.scene, 700, 398, 260, 26, 'Mở Hiệu chỉnh Micro 3 bước', 0xb6472c, 0xfff6d8, () => {
          this.close();
          this.opts.onOpenCalibration?.();
        });
      }
    } else if (this.tab === 'display') {
      const items: Array<{ label: string; desc: string; val: boolean; toggle: () => void }> = [
        {
          label: 'Chỉ báo âm thanh trực quan',
          desc: 'Hiện sóng đồng đội nói, vệt tiếng qua tường, mũi tên lính & phụ đề tiếng.',
          val: this.settings.visualAudioCue,
          toggle: () => {
            this.settings.visualAudioCue = !this.settings.visualAudioCue;
          },
        },
        {
          label: 'Hiện nón tầm nhìn cảnh báo',
          desc: 'Hiện nón nhìn lính gác, vòng khóe mắt 2 ô và vệt đèn pha K4.',
          val: this.settings.showVisionCones,
          toggle: () => {
            this.settings.showVisionCones = !this.settings.showVisionCones;
          },
        },
        {
          label: 'Chỉ qua máy chuyển tiếp (che IP P2P)',
          desc: 'Đặt iceTransportPolicy: relay khi kết nối WebRTC Online.',
          val: this.settings.forceTurnRelay,
          toggle: () => {
            this.settings.forceTurnRelay = !this.settings.forceTurnRelay;
          },
        },
      ];
      items.forEach((it, idx) => {
        const y = 148 + idx * 82;
        this.bodyGroup.add(createVnText(this.scene, 110, y - 14, it.label, 0xffd35c));
        this.bodyGroup.add(createVnText(this.scene, 110, y + 8, it.desc, 0xcdc4b8, 520));
        addBtn(
          this.bodyGroup,
          this.scene,
          756,
          y + 4,
          150,
          30,
          it.val ? 'BẬT' : 'TẮT',
          it.val ? 0x3b4d3e : 0x2e2836,
          0xf2e8d0,
          () => {
            it.toggle();
            saveSettings(this.settings);
            this.opts.onApplied?.(this.settings);
            this.refresh();
          }
        );
      });
    } else {
      // Tab Điều khiển: 22 nút chia 2 cột
      const half = Math.ceil(REBINDABLE_ACTION_ORDER.length / 2);
      REBINDABLE_ACTION_ORDER.forEach((act, idx) => {
        const col = idx < half ? 0 : 1;
        const row = idx % half;
        const baseX = col === 0 ? 104 : 496;
        const y = 130 + row * 26;
        const isListening = this.listeningAction === act;
        this.bodyGroup.add(createVnText(this.scene, baseX, y - 8, REBINDABLE_ACTION_LABELS[act], 0xf2e8d0));
        addBtn(
          this.bodyGroup,
          this.scene,
          baseX + 278,
          y,
          144,
          21,
          isListening ? 'Nhấn phím…' : this.settings.keyBindings[act],
          isListening ? 0xb6472c : 0x2e2836,
          isListening ? 0xfff6d8 : 0xffd35c,
          () => {
            this.listeningAction = act;
            this.statusNotice = 'Nhấn phím mới (Esc để hủy). Không dùng TAB, ENTER, F1..F12.';
            this.refresh();
          }
        );
      });
    }
  }
}

/* ============================================================================
 * 2. Modal Quản lý 3 Ô Lưu (vngt.save.1..3 + SCHEMA_VERSION check)
 * ==========================================================================*/
export class M3SaveSlotsModal {
  public readonly container: Phaser.GameObjects.Container;
  private bodyGroup: Phaser.GameObjects.Container;
  private noticeText: Phaser.GameObjects.BitmapText;
  private modalMode: 'load' | 'save_stage' = 'load';
  private stageSnapshotToSave: GameState | null = null;
  private notice = '';

  constructor(
    private scene: Phaser.Scene,
    private opts: {
      onLoadRecord: (slot: SaveSlotIndex, state: GameState, fromNight30Checkpoint: boolean) => void;
      onClose?: () => void;
    }
  ) {
    this.container = scene.add.container(0, 0).setDepth(145).setVisible(false);
    const dim = scene.add.rectangle(480, 270, 960, 540, 0x0b0910, 0.78).setInteractive();
    const panel = scene.add.rectangle(480, 270, 840, 440, 0x1b2a4a, 0.98).setStrokeStyle(2, 0xf2e8d0);
    const title = createVnText(scene, 480, 64, 'QUẢN LÝ 3 Ô LƯU (MỖI ĐẦU GIAI ĐOẠN)', 0xffd35c).setOrigin(0.5, 0);
    this.container.add([dim, panel, title]);

    this.bodyGroup = scene.add.container(0, 0);
    this.container.add(this.bodyGroup);

    this.noticeText = createVnText(scene, 480, 412, '', 0xffd35c, 780).setOrigin(0.5, 0);
    this.container.add(this.noticeText);

    addBtn(this.container, scene, 480, 452, 180, 30, 'Đóng', 0x2c3a48, 0xf2e8d0, () => {
      this.close();
    });
  }

  public get visible(): boolean {
    return this.container.visible;
  }

  public open(mode: 'load' | 'save_stage' = 'load', stageState: GameState | null = null): void {
    this.modalMode = mode;
    this.stageSnapshotToSave = stageState;
    this.notice =
      mode === 'save_stage'
        ? 'Chọn ô 1..3 để lưu điểm đầu giai đoạn gần nhất (không lưu giữa chừng khi bị đuổi).'
        : '';
    this.container.setVisible(true);
    this.refresh();
  }

  public close(): void {
    this.container.setVisible(false);
    this.opts.onClose?.();
  }

  private refresh(): void {
    this.bodyGroup.removeAll(true);
    this.noticeText.setText(this.notice);
    const results: SaveSlotInspectResult[] = inspectAllSaveSlots();

    results.forEach((res, idx) => {
      const y = 148 + idx * 92;
      const box = this.scene.add.rectangle(480, y, 780, 80, 0x14101a, 0.92).setStrokeStyle(1, 0xf2e8d0);
      this.bodyGroup.add(box);

      if (res.status === 'empty') {
        this.bodyGroup.add(createVnText(this.scene, 110, y - 16, `Ô ${res.slot} · Trống`, 0x9d959a));
        if (this.modalMode === 'save_stage' && this.stageSnapshotToSave) {
          addBtn(this.bodyGroup, this.scene, 740, y, 190, 28, 'Lưu điểm đầu màn vào đây', 0x3b4d3e, 0xf2e8d0, () => {
            const wr = writeSaveSlot(res.slot, this.stageSnapshotToSave!);
            this.notice = wr.ok ? `Đã lưu đầu giai đoạn vào Ô ${res.slot}.` : wr.error;
            this.refresh();
          });
        }
      } else if (res.status === 'corrupted') {
        this.bodyGroup.add(createVnText(this.scene, 110, y - 24, `Ô ${res.slot} · Dữ liệu lỗi`, 0xe23b2b));
        this.bodyGroup.add(createVnText(this.scene, 110, y + 2, 'Chuỗi lưu hỏng — khóa tải để tránh lỗi.', 0xcdc4b8));
        const loadDis = addBtn(this.bodyGroup, this.scene, 540, y, 100, 26, 'Tải', 0x26222c, 0x716a73, () => undefined);
        setBtnEnabled(loadDis, false, 0x26222c);
        addBtn(this.bodyGroup, this.scene, 780, y, 100, 26, 'Xóa ô', 0x6b2c2c, 0xf2e8d0, () => {
          deleteSaveSlot(res.slot);
          this.notice = `Đã xóa dữ liệu lỗi ở Ô ${res.slot}.`;
          this.refresh();
        });
      } else if (res.status === 'incompatible') {
        const sum = res.summary
          ? `Ngày ${res.summary.day} · ${CHARACTERS[res.summary.mainActor]?.name ?? ''}`
          : '';
        this.bodyGroup.add(
          createVnText(this.scene, 110, y - 24, `Ô ${res.slot} · Bản lưu cũ (v${res.foundVersion}) ${sum}`, 0xffd35c)
        );
        this.bodyGroup.add(
          createVnText(this.scene, 110, y + 2, 'Lệch SCHEMA_VERSION — không nạp bừa, chỉ cho xóa.', 0xcdc4b8)
        );
        const loadDis = addBtn(this.bodyGroup, this.scene, 540, y, 100, 26, 'Tải', 0x26222c, 0x716a73, () => undefined);
        setBtnEnabled(loadDis, false, 0x26222c);
        addBtn(this.bodyGroup, this.scene, 780, y, 100, 26, 'Xóa ô', 0x6b2c2c, 0xf2e8d0, () => {
          deleteSaveSlot(res.slot);
          this.notice = `Đã xóa bản lưu cũ ở Ô ${res.slot}.`;
          this.refresh();
        });
      } else {
        const sm = res.record.summary;
        const actorName = CHARACTERS[sm.mainActor]?.name ?? sm.mainActor;
        const modeTxt = sm.mode === 'online' ? 'Online' : 'Đơn';
        const line1 = `Ô ${res.slot} · Ngày ${sm.day} · ${sm.clockText} · ${sm.phaseLabel} · ${actorName} (${modeTxt})`;
        const line2 = `Cảnh giác: ${sm.canhGiac}${sm.finished ? ' · Đã kết thúc ván' : ''}${sm.hasNight30Checkpoint ? ' · Có mốc 21:00 Đêm 30' : ''}`;
        this.bodyGroup.add(createVnText(this.scene, 110, y - 24, line1, 0xf2e8d0, 470));
        this.bodyGroup.add(createVnText(this.scene, 110, y + 4, line2, 0xcdc4b8, 470));

        if (this.modalMode === 'save_stage' && this.stageSnapshotToSave) {
          addBtn(this.bodyGroup, this.scene, 740, y, 190, 28, 'Ghi đè đầu giai đoạn', 0xb6472c, 0xfff6d8, () => {
            const wr = writeSaveSlot(res.slot, this.stageSnapshotToSave!);
            this.notice = wr.ok ? `Đã ghi đè Ô ${res.slot}.` : wr.error;
            this.refresh();
          });
        } else {
          if (!sm.finished) {
            addBtn(this.bodyGroup, this.scene, 534, y - 16, 110, 24, 'Tải ván', 0x3b4d3e, 0xf2e8d0, () => {
              this.close();
              this.opts.onLoadRecord(res.slot, res.record.payload, false);
            });
          }
          if (res.record.night30Checkpoint) {
            addBtn(this.bodyGroup, this.scene, 666, y - 16, 140, 24, 'Lại 21h Đêm 30', 0x2c3a48, 0xffd35c, () => {
              this.close();
              this.opts.onLoadRecord(res.slot, res.record.night30Checkpoint!, true);
            });
          }
          addBtn(this.bodyGroup, this.scene, 580, y + 18, 128, 22, 'Chép sang ô khác', 0x2e2836, 0xf2e8d0, () => {
            const target = ([1, 2, 3] as SaveSlotIndex[]).find((s) => s !== res.slot && results[s - 1].status === 'empty')
              ?? (res.slot === 3 ? 1 : ((res.slot + 1) as SaveSlotIndex));
            const cp = copySaveSlot(res.slot, target);
            this.notice = cp.ok ? `Đã sao chép Ô ${res.slot} sang Ô ${target}.` : cp.error;
            this.refresh();
          });
          addBtn(this.bodyGroup, this.scene, 780, y + 18, 100, 22, 'Xóa ô', 0x6b2c2c, 0xf2e8d0, () => {
            deleteSaveSlot(res.slot);
            this.notice = `Đã xóa Ô ${res.slot}.`;
            this.refresh();
          });
        }
      }
    });
  }
}

/* ============================================================================
 * 3. Sổ tay Tù nhân 5 Tab (Mở trong game [B] hoặc ngoài Title)
 * ==========================================================================*/
export class M3NotebookModal {
  public readonly container: Phaser.GameObjects.Container;
  private tabIdx = 0;
  private tabBtns: BtnObj[] = [];
  private bodyText: Phaser.GameObjects.BitmapText;
  private activeState: GameState | null = null;
  private activeLocalId: PlayerId = 'local';

  constructor(
    private scene: Phaser.Scene,
    private opts?: { onClose?: () => void }
  ) {
    this.container = scene.add.container(0, 0).setDepth(144).setVisible(false);
    const dim = scene.add.rectangle(480, 270, 960, 540, 0x0b0910, 0.72).setInteractive();
    const bg = scene.add.rectangle(480, 270, 840, 444, 0x14101a, 0.98).setStrokeStyle(2, 0xf2e8d0);
    const title = createVnText(scene, 480, 62, 'SỔ TAY TÙ NHÂN', 0xffd35c).setOrigin(0.5, 0);
    this.container.add([dim, bg, title]);

    const labels = ['1. Sự kiện', '2. Câu đố', '3. Mã gõ', '4. Nghi phạm', '5. Kết cục'];
    labels.forEach((lbl, i) => {
      const btn = addBtn(this.container, scene, 152 + i * 164, 96, 154, 24, lbl, 0x2c3a48, 0xf2e8d0, () => {
        this.tabIdx = i;
        this.refresh();
      });
      this.tabBtns.push(btn);
    });

    this.bodyText = createVnText(this.scene, 88, 130, '', 0xf2e8d0, 784);
    this.container.add(this.bodyText);

    addBtn(this.container, scene, 480, 464, 160, 28, 'Đóng [B / Esc]', 0x6b2c2c, 0xf2e8d0, () => {
      this.close();
    });
  }

  public get visible(): boolean {
    return this.container.visible;
  }

  public open(state: GameState | null = null, localId: PlayerId = 'local'): void {
    this.activeState = state;
    this.activeLocalId = localId;
    this.container.setVisible(true);
    this.refresh();
  }

  public syncState(state: GameState | null, localId: PlayerId): void {
    this.activeState = state;
    this.activeLocalId = localId;
    if (this.container.visible) this.refresh();
  }

  public close(): void {
    this.container.setVisible(false);
    this.opts?.onClose?.();
  }

  private refresh(): void {
    this.tabBtns.forEach((b, i) => {
      b.bg.setFillStyle(i === this.tabIdx ? 0xb6472c : 0x2c3a48);
      b.txt.setTint(i === this.tabIdx ? 0xffd35c : 0xf2e8d0);
    });

    const st = this.activeState;
    const meta = loadNotebookProfile();

    if (this.tabIdx === 0) {
      if (!st) {
        this.bodyText.setText(
          'Hồ sơ tổng hợp ngoài trận:\n- Vào ván chơi để xem nhật ký Hội ý H1/H3/H5, Đối chất và Trò chuyện cặp đang diễn ra.\n- Chuyển qua các tab Câu đố, Mã gõ, Nghi phạm và Kết cục để xem tiến độ đã mở khóa.'
        );
        return;
      }
      const logs = st.meetingLogs.length > 0 ? st.meetingLogs.slice(-6).join('\n') : '- Chưa có biên bản hội ý.';
      const signs = `Dấu hiệu Hai Lò 29: Bát cá (${st.signFishSeen ? 'Đã thấy' : 'Chưa'}) · Đo tường (${st.signWallSeen ? 'Đã thấy' : 'Chưa'})`;
      const talks =
        st.talkedPairsToday.length > 0 ? st.talkedPairsToday.join(', ') : 'Chưa trò chuyện theo cặp hôm nay';
      this.bodyText.setText(
        `Ngày ${st.day} tháng Chạp · Nghe lỏm: ${Math.round(st.eavesdropMeter)}%\nH1: ${st.h1State.winningChoice.toUpperCase()} · H3: ${st.h3Choice.toUpperCase()} · H5: ${st.h5State.winningChoice.toUpperCase()}\n${signs}\nTrò chuyện hôm nay: ${talks}\nNhật ký:\n${logs}`
      );
    } else if (this.tabIdx === 1) {
      const doneList = Object.entries(MAIN_PUZZLES).map(([pid, info]) => {
        const solved = st ? Boolean(st.puzzlesSolved[pid as keyof GameState['puzzlesSolved']]) : meta.solvedPuzzles.includes(pid);
        const status = st?.puzzlesDone[pid] === 'backup' ? 'Dự phòng' : solved ? 'Hoàn thành' : 'Chưa';
        return `${pid} (${info.roles}) [${status}]: ${info.summary}`;
      });
      this.bodyText.setText(doneList.slice(0, 10).join('\n'));
    } else if (this.tabIdx === 2) {
      const learned = st ? st.wordsLearned : meta.learnedWords;
      const wordStr = KNOCK_WORDS.map((kw) =>
        learned.includes(kw.word) ? `${kw.word} (${kw.pattern})` : '? (' + kw.pattern + ')'
      ).join(' · ');
      const w1 = st?.w1Solved || meta.solvedPuzzles.includes('W1') ? W1_STORY.coverNote : 'Chưa tìm thấy gạch';
      const w4 = st?.w4Solved || meta.solvedPuzzles.includes('W4') ? W4_STORY.answerSummary : 'Chưa giải vè thúng';
      const c1 = (st ? st.cellarRiddlesSolved >= 1 : meta.solvedPuzzles.includes('cellar_1')) ? CELLAR_RIDDLES.riddle1.answerWord : '?';
      const c2 = (st ? st.cellarRiddlesSolved >= 2 : meta.solvedPuzzles.includes('cellar_2')) ? CELLAR_RIDDLES.riddle2.answerWord : '?';
      this.bodyText.setText(
        `12 từ gõ tường (${learned.length}/12):\n${wordStr}\n\nW1: ${w1}\nW2 & Câu hầm: ${c1} / ${c2}\nW3 20h: Đêm 30 đổi gác và nhận diện bước chân\nW4: ${w4}`
      );
    } else if (this.tabIdx === 3) {
      const suspLines = (['tu_keo', 'do_luong', 'nam_cuoi'] as SuspectId[]).map((sid) => {
        const s = SUSPECT_INFO[sid];
        const planted = st?.fakeCluePlantedTo[sid]
          ? ` [Đã rải tin giả: ${FULL_FAKE_HIDING_SPOTS[sid].placeLabel}]`
          : '';
        return `- ${s.name}: ${s.publicNote}${planted}`;
      });
      const clues = st ? st.cluesRead : meta.seenSuspectClues;
      const clueLines =
        clues.length > 0
          ? clues.map((c) => STORY_CLUES[c]?.text ?? c).join('\n')
          : 'Chưa mở manh mối riêng (không lộ kẻ chỉ điểm trước khi vạch mặt).';
      const isUtOwner = !st || st.mode === 'solo' || controllerOf(st, 'ut_ren') === this.activeLocalId;
      const utNote =
        st && st.utRecognizedSuspect && isUtOwner
          ? `\nGhi chú Út Rèn: ${SUSPECT_INFO[st.chiDiemId]?.utWalkText ?? ''}`
          : '';
      this.bodyText.setText(`${suspLines.join('\n')}\n\nManh mối thu thập:\n${clueLines}${utNote}`);
    } else {
      const cards: Array<{ id: 'KT1' | 'KT2_4' | 'KT2_stay' | 'KT4' | 'KT5'; name: string }> = [
        { id: 'KT1', name: 'KT1 — Pháo hoa ngoài cửa biển (Kết thúc thật)' },
        { id: 'KT2_4', name: 'KT2 — Tết đầu tiên (Đủ 4 người)' },
        { id: 'KT2_stay', name: 'KT2 — Người ở lại' },
        { id: 'KT4', name: 'KT4 — Tường đá' },
        { id: 'KT5', name: 'KT5 — Kẻng sớm' },
      ];
      const out = cards.map((c) => {
        const hits = meta.unlockedEndings.filter((e) => e.endingId === c.id);
        const tag =
          hits.length > 0
            ? `[ĐÃ MỞ: ${hits.map((h) => `${h.mode === 'online' ? 'Online' : 'Đơn'}${h.chill ? ' Thư thả' : ''}`).join(', ')}]`
            : '[Chưa đạt]';
        return `${c.name} ${tag}`;
      });
      this.bodyText.setText(`Kết cục đã đạt (${meta.unlockedEndings.length} lượt):\n\n${out.join('\n\n')}`);
    }
  }
}

/* ============================================================================
 * 4. Trang "Ghi chú lịch sử" (story.md §14.1, hỗ trợ cuộn)
 * ==========================================================================*/
export class M3HistoryModal {
  public readonly container: Phaser.GameObjects.Container;
  private textObj: Phaser.GameObjects.BitmapText;
  private scrollY = 0;
  private maxScroll = 0;

  constructor(
    scene: Phaser.Scene,
    private opts?: { onClose?: () => void }
  ) {
    this.container = scene.add.container(0, 0).setDepth(145).setVisible(false);
    const dim = scene.add.rectangle(480, 270, 960, 540, 0x0b0910, 0.85).setInteractive();
    const bg = scene.add.rectangle(480, 270, 840, 456, 0x14101a, 0.98).setStrokeStyle(2, 0xf2e8d0);
    const title = createVnText(scene, 480, 56, 'GHI CHÚ LỊCH SỬ (NHÀ LAO CỬA LẠCH)', 0xffd35c).setOrigin(0.5, 0);

    const fullText = [
      ...HISTORY_NOTES_BLOCKS.map((b) => `${b.heading}\n${b.paragraphs.join('\n')}`),
      HISTORY_DRAFT_NOTE,
    ].join('\n\n');

    this.textObj = createVnText(scene, 96, 94, fullText, 0xf2e8d0, 768);
    const maskGfx = scene.make.graphics({ x: 0, y: 0 });
    maskGfx.fillStyle(0xffffff).fillRect(84, 88, 792, 344);
    this.textObj.setMask(maskGfx.createGeometryMask());

    this.container.add([dim, bg, title, this.textObj]);

    addBtn(this.container, scene, 260, 464, 120, 26, 'Cuộn lên', 0x2c3a48, 0xf2e8d0, () => this.scrollBy(-90));
    addBtn(this.container, scene, 400, 464, 120, 26, 'Cuộn xuống', 0x2c3a48, 0xf2e8d0, () => this.scrollBy(90));
    addBtn(this.container, scene, 680, 464, 160, 28, 'Đóng', 0x6b2c2c, 0xf2e8d0, () => this.close());

    scene.input.on('wheel', (_p: unknown, _gos: unknown, _dx: number, dy: number) => {
      if (this.container.visible) this.scrollBy(dy > 0 ? 48 : -48);
    });
  }

  public get visible(): boolean {
    return this.container.visible;
  }

  public open(): void {
    this.scrollY = 0;
    this.maxScroll = Math.max(0, Math.round(this.textObj.height - 332));
    this.textObj.y = 94;
    this.container.setVisible(true);
  }

  public close(): void {
    this.container.setVisible(false);
    this.opts?.onClose?.();
  }

  private scrollBy(delta: number): void {
    this.scrollY = Math.max(0, Math.min(this.maxScroll, this.scrollY + delta));
    this.textObj.y = 94 - this.scrollY;
  }
}

/* ============================================================================
 * 5. Modal & Trang Quyền riêng tư & Micro (Nguyên văn GDD §5.8.15)
 * ==========================================================================*/
export class M3PrivacyModal {
  public readonly container: Phaser.GameObjects.Container;
  private relayBtn: BtnObj;
  private primaryBtn: BtnObj;
  private secondaryBtn: BtnObj;
  private statusText: Phaser.GameObjects.BitmapText;
  private settings: SettingsData = loadSettings();
  private gateMode: 'view' | 'consent' = 'view';
  private onDecision: ((accepted: boolean) => void) | null = null;

  constructor(
    scene: Phaser.Scene,
    private opts?: { onChanged?: (settings: SettingsData) => void; onClose?: () => void }
  ) {
    this.container = scene.add.container(0, 0).setDepth(148).setVisible(false);
    const dim = scene.add.rectangle(480, 270, 960, 540, 0x0b0910, 0.85).setInteractive();
    const bg = scene.add.rectangle(480, 270, 820, 420, 0x14101a, 0.98).setStrokeStyle(2, 0xf0b838);
    const title = createVnText(scene, 480, 82, 'QUYỀN RIÊNG TƯ & MICRO', 0xffd35c).setOrigin(0.5, 0);
    const verbatim = createVnText(scene, 106, 126, PRIVACY_CONSENT_VERBATIM, 0xf2e8d0, 748);
    this.statusText = createVnText(scene, 480, 286, '', 0x63c7d6, 748).setOrigin(0.5, 0);

    this.container.add([dim, bg, title, verbatim, this.statusText]);

    this.relayBtn = addBtn(this.container, scene, 480, 344, 620, 28, '', 0x2c3a48, 0xf2e8d0, () => {
      this.settings.forceTurnRelay = !this.settings.forceTurnRelay;
      saveSettings(this.settings);
      this.opts?.onChanged?.(this.settings);
      this.refresh();
    });

    this.primaryBtn = addBtn(this.container, scene, 326, 412, 280, 34, '', 0x3b4d3e, 0xfff6d8, () => {
      if (this.gateMode === 'consent') {
        this.settings.micConsentAccepted = true;
        saveSettings(this.settings);
        const vp = loadVoicePrefs();
        vp.noMicMode = false;
        saveVoicePrefs(vp);
        const cb = this.onDecision;
        this.onDecision = null;
        this.container.setVisible(false);
        this.opts?.onChanged?.(this.settings);
        cb?.(true);
      } else {
        this.settings.micConsentAccepted = !this.settings.micConsentAccepted;
        saveSettings(this.settings);
        this.opts?.onChanged?.(this.settings);
        this.refresh();
      }
    });

    this.secondaryBtn = addBtn(this.container, scene, 636, 412, 280, 34, '', 0x6b2c2c, 0xf2e8d0, () => {
      if (this.gateMode === 'consent') {
        this.settings.micConsentAccepted = false;
        saveSettings(this.settings);
        const vp = loadVoicePrefs();
        vp.noMicMode = true;
        saveVoicePrefs(vp);
        const cb = this.onDecision;
        this.onDecision = null;
        this.container.setVisible(false);
        this.opts?.onChanged?.(this.settings);
        cb?.(false);
      } else {
        this.close();
      }
    });
  }

  public get visible(): boolean {
    return this.container.visible;
  }

  public openConsent(onDecision: (accepted: boolean) => void): void {
    this.gateMode = 'consent';
    this.onDecision = onDecision;
    this.settings = loadSettings();
    this.container.setVisible(true);
    this.refresh();
  }

  public openView(): void {
    this.gateMode = 'view';
    this.onDecision = null;
    this.settings = loadSettings();
    this.container.setVisible(true);
    this.refresh();
  }

  public close(): void {
    this.container.setVisible(false);
    this.opts?.onClose?.();
  }

  private refresh(): void {
    this.relayBtn.bg.setFillStyle(this.settings.forceTurnRelay ? 0x3b4d3e : 0x2c3a48);
    this.relayBtn.txt.setText(
      `Chỉ qua máy chuyển tiếp (che IP P2P): ${this.settings.forceTurnRelay ? 'ĐANG BẬT' : 'Tắt'}`
    );
    if (this.gateMode === 'consent') {
      this.statusText.setText('Cần xác nhận trước khi trình duyệt xin quyền Micro.');
      this.primaryBtn.bg.setFillStyle(0x3b4d3e);
      this.primaryBtn.txt.setText('Đồng ý & Bật Micro');
      this.secondaryBtn.bg.setFillStyle(0x6b2c2c);
      this.secondaryBtn.txt.setText('Từ chối — Chơi Không mic');
    } else {
      this.statusText.setText(
        this.settings.micConsentAccepted
          ? 'Trạng thái: Đã đồng thuận mở Micro trong phòng chơi.'
          : 'Trạng thái: Chưa đồng thuận mở Micro (đang ở chế độ Không mic / hỏi trước khi bật).'
      );
      this.primaryBtn.bg.setFillStyle(this.settings.micConsentAccepted ? 0x6b2c2c : 0x3b4d3e);
      this.primaryBtn.txt.setText(
        this.settings.micConsentAccepted ? 'Thu hồi đồng thuận Micro' : 'Đồng ý mở Micro'
      );
      this.secondaryBtn.bg.setFillStyle(0x2c3a48);
      this.secondaryBtn.txt.setText('Đóng');
    }
  }
}
