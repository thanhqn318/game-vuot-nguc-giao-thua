import Phaser from 'phaser';
import { AI_RULES } from '../data/ai';
import { ACTOR_ORDER, CHARACTERS } from '../data/characters';
import { DAILY_LIMITS, INTERACT_RULES, ITEMS } from '../data/items';
import { NIGHT30_M1 } from '../data/night30';
import { DAY_SCHEDULE, DAY30_MONTAGE_SEC, formatClock, ROLLCALL_RULES, SAFE_ZONE_SPOTS } from '../data/schedule';
import { loadSettings } from '../data/settings';
import { MIC_HUD_TEXT, VOICE_PARAMS } from '../data/voice';
import { getLevel, tileCenterPx } from '../sim/level';
import { getNight30MaskLevel, getNight30MatchWarning, isNight30Quiet } from '../sim/night30';
import { getFullNight30MaskLevel, getFullNight30MatchWarning } from '../sim/night30Full';
import { SimSession } from '../sim/session';
import { controllerOf } from '../sim/state';
import { effectivePlayerVoiceLevel } from '../sim/stealth';
import { canStartPairTalk, findBarHandoffTarget } from '../sim/storyEvents';
import { ActorId, CommandDraft, GameState, PingKind, PlayerId } from '../sim/types';
import { getActorZone, getPhaseRemainingSec } from '../sim/zones';
import { PeerSession } from '../net';
import { createVnText } from '../ui/bitmapFont';
import { M2Panels } from '../ui/m2Panels';
import { M3NotebookModal, M3PrivacyModal, M3SaveSlotsModal, M3SettingsModal } from '../ui/m3Modals';
import { T006Panels } from '../ui/t006Panels';
import { ProximityVoice, VoiceModule } from '../voice';
import { shouldShowSoloMicPrompt } from '../voice/micConsent';
import {
  REGISTRY_APPLY_SETTINGS,
  REGISTRY_KNOCK_PANEL,
  REGISTRY_LOCAL_PLAYER,
  REGISTRY_NOTEBOOK_PANEL,
  REGISTRY_PEER_SESSION,
  REGISTRY_SELECTED_PING,
  REGISTRY_SESSION,
  REGISTRY_SOLO_PAUSE,
  REGISTRY_STAGE_SNAPSHOT,
  REGISTRY_VOICE_MODULE,
  REGISTRY_WHISPER_OPEN,
} from './WorldScene';

interface PortraitSlotUi {
  box: Phaser.GameObjects.Rectangle;
  spr: Phaser.GameObjects.Sprite;
  portrait: Phaser.GameObjects.Sprite;
  num: Phaser.GameObjects.BitmapText;
  status: Phaser.GameObjects.BitmapText;
  searchLamp: Phaser.GameObjects.Arc;
}

/**
 * Lớp UI 960×540 (camera zoom 1). Chỉ ĐỌC session.state — gửi thao tác qua SimSession.enqueue().
 */
export class UiScene extends Phaser.Scene {
  private clockText!: Phaser.GameObjects.BitmapText;
  private zoneText!: Phaser.GameObjects.BitmapText;
  private zoneBg!: Phaser.GameObjects.Rectangle;
  private zoneIcon!: Phaser.GameObjects.Sprite;
  private lastZoneKind: 'valid' | 'suspicious' | 'forbidden' | null = null;
  private zoneFlashMs = 0;
  private rollcallBg!: Phaser.GameObjects.Rectangle;
  private rollcallBanner!: Phaser.GameObjects.BitmapText;
  private readyText!: Phaser.GameObjects.BitmapText;
  private gong1!: Phaser.GameObjects.Rectangle;
  private gong2!: Phaser.GameObjects.Rectangle;
  private oilLampSprite!: Phaser.GameObjects.Sprite;
  private lampRingSprite!: Phaser.GameObjects.Sprite;
  private maskBadgeSprite!: Phaser.GameObjects.Sprite;
  private lampStatusLabel!: Phaser.GameObjects.BitmapText;
  private prevLampStatus: 1 | 2 | 3 | 4 = 1;
  private lampRedFlashMs = 0;
  private micBg!: Phaser.GameObjects.Rectangle;
  private micFill!: Phaser.GameObjects.Rectangle;
  private micLabel!: Phaser.GameObjects.BitmapText;
  /** T-019: đồng thuận trước khi getUserMedia, lời nhắc bật mic (chơi đơn), thông báo lỗi mic. */
  private micPrivacyModal!: M3PrivacyModal;
  private micPromptContainer!: Phaser.GameObjects.Container;
  private micPromptMs = 0;
  private micNoticeText!: Phaser.GameObjects.BitmapText;
  private micNoticeBg!: Phaser.GameObjects.Rectangle;
  private micNoticeMs = 0;
  private lastReportedMicError: string | null = null;
  private pausedForMicConsent = false;
  private muteBtnBg!: Phaser.GameObjects.Rectangle;
  private muteBtnText!: Phaser.GameObjects.BitmapText;
  private earsBtnBg!: Phaser.GameObjects.Rectangle;
  private earsBtnText!: Phaser.GameObjects.BitmapText;
  private whisperBtnBg!: Phaser.GameObjects.Rectangle;
  private pingBtns: Array<{ kind: PingKind; bg: Phaser.GameObjects.Rectangle; text: Phaser.GameObjects.BitmapText }> = [];
  private whisperInputEl: HTMLInputElement | null = null;
  private bagText!: Phaser.GameObjects.BitmapText;
  private actionHintText!: Phaser.GameObjects.BitmapText;
  private actionBtnBg!: Phaser.GameObjects.Rectangle;
  private actionBtnText!: Phaser.GameObjects.BitmapText;
  private actionHandler: (() => void) | null = null;
  private talkBtnBg!: Phaser.GameObjects.Rectangle;
  private talkBtnText!: Phaser.GameObjects.BitmapText;
  private talkHandler: (() => void) | null = null;
  private t006Panels!: T006Panels;
  private m2Panels!: M2Panels;
  private m3SettingsModal!: M3SettingsModal;
  private m3SaveModal!: M3SaveSlotsModal;
  private m3NotebookModal!: M3NotebookModal;
  private audioCueText!: Phaser.GameObjects.BitmapText;
  private portraitSlots: Partial<Record<ActorId, PortraitSlotUi>> = {};
  private pauseBtnBg!: Phaser.GameObjects.Rectangle;
  private pauseBtnText!: Phaser.GameObjects.BitmapText;
  private peerMuteBtnBg!: Phaser.GameObjects.Rectangle;
  private peerMuteBtnText!: Phaser.GameObjects.BitmapText;
  private peersLocalMuted = false;
  private onlineOverlay!: Phaser.GameObjects.Container;
  private overlayTitleText!: Phaser.GameObjects.BitmapText;
  private overlayInfoText!: Phaser.GameObjects.BitmapText;
  private overlayResumeBtn!: Phaser.GameObjects.Rectangle;
  private overlayClaimBtn!: Phaser.GameObjects.Rectangle;
  private overlayClaimText!: Phaser.GameObjects.BitmapText;
  private audioResumeBanner!: Phaser.GameObjects.Rectangle;
  private audioResumeText!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('UiScene');
  }

  private getPeerSession(): PeerSession | undefined {
    return this.registry.get(REGISTRY_PEER_SESSION) as PeerSession | undefined;
  }

  private getCurrentState(): GameState | null {
    const ps = this.getPeerSession();
    if (ps) return ps.getLocalState() ?? (this.registry.get(REGISTRY_SESSION) as SimSession | undefined)?.state ?? null;
    return (this.registry.get(REGISTRY_SESSION) as SimSession | undefined)?.state ?? null;
  }

  private enqueueCmd(draft: CommandDraft): void {
    const ps = this.getPeerSession();
    if (ps) {
      ps.sendCommand(draft);
      return;
    }
    const session = this.registry.get(REGISTRY_SESSION) as SimSession | undefined;
    session?.enqueue(draft);
  }

  private getCmdTarget(state: GameState): SimSession | null {
    const ps = this.getPeerSession();
    if (ps) {
      return {
        state,
        enqueue: (d: CommandDraft) => ps.sendCommand(d),
      } as unknown as SimSession;
    }
    return (this.registry.get(REGISTRY_SESSION) as SimSession | undefined) ?? null;
  }

  public create(): void {
    this.portraitSlots = {};
    this.actionHandler = null;
    this.lastZoneKind = null;
    this.zoneFlashMs = 0;
    this.prevLampStatus = 1;
    this.lampRedFlashMs = 0;
    this.pingBtns = [];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroyWhisperDomInput());

    // Top center: Clock + Phase + Zone indicator (với ui-zone-icons x2) + 2 Cảnh giác gongs
    this.add.rectangle(480, 26, 520, 38, 0xf2e8d0, 0.94).setStrokeStyle(1, 0x14101a);
    this.clockText = createVnText(this, 232, 12, '', 0x14101a);

    this.zoneBg = this.add.rectangle(480, 56, 420, 24, 0xf2e8d0, 0.94).setStrokeStyle(1, 0x14101a);
    this.zoneIcon = this.add.sprite(288, 56, 'ui-zone-icons', 0).setScale(2);
    this.zoneText = createVnText(this, 492, 47, '', 0x14101a).setOrigin(0.5, 0);

    this.rollcallBg = this.add.rectangle(480, 82, 420, 20, 0x14101a, 0.88).setStrokeStyle(1, 0xe23b2b).setVisible(false);
    this.rollcallBanner = createVnText(this, 480, 74, '', 0xffd35c).setOrigin(0.5, 0).setVisible(false);
    this.readyText = createVnText(this, 944, 14, '', 0xf2e8d0).setOrigin(1, 0).setVisible(false);

    this.gong1 = this.add.rectangle(708, 26, 12, 12, 0x2e2836).setStrokeStyle(1, 0x14101a);
    this.gong2 = this.add.rectangle(726, 26, 12, 12, 0x2e2836).setStrokeStyle(1, 0x14101a);

    const waitToggle = this.add
      .rectangle(782, 22, 76, 22, 0x2c3a48, 0.94)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    createVnText(this, 782, 14, '[T] Đợi', 0xffd35c).setOrigin(0.5, 0);
    waitToggle.on('pointerdown', () => {
      const localId = this.registry.get(REGISTRY_LOCAL_PLAYER) as PlayerId | undefined;
      const ps = this.getPeerSession();
      if (ps) {
        ps.toggleWaitReady();
      } else if (localId) {
        this.enqueueCmd({ type: 'skip_phase', playerId: localId });
      }
    });

    this.pauseBtnBg = this.add
      .rectangle(866, 22, 86, 22, 0x2e2836, 0.94)
      .setStrokeStyle(1, 0x63c7d6)
      .setInteractive({ useHandCursor: true })
      .setVisible(true);
    this.pauseBtnText = createVnText(this, 866, 14, '[Esc] Nghỉ', 0x63c7d6).setOrigin(0.5, 0).setVisible(true);
    this.pauseBtnBg.on('pointerdown', () => {
      const ps = this.getPeerSession();
      if (!ps) {
        this.registry.set(REGISTRY_SOLO_PAUSE, !Boolean(this.registry.get(REGISTRY_SOLO_PAUSE)));
        return;
      }
      if (ps.currentPauseState.status === 'paused') ps.requestResume();
      else ps.requestPause();
    });

    // Dải nền chân HUD che khe 518..540 không lộ sprite thế giới phía dưới
    this.add.rectangle(480, 529, 960, 24, 0x14101a, 0.96).setDepth(-1);

    // Bottom left: 4 portraits 1–4
    ACTOR_ORDER.forEach((id, idx) => {
      const cfg = CHARACTERS[id];
      const px = 44 + idx * 58;
      const py = 492;
      const box = this.add.rectangle(px, py, 48, 48, 0x2e2836).setStrokeStyle(2, cfg.keyColorHex);
      const spr = this.add.sprite(px, py + 12, `spr-${id}`, 0).setScale(1.4).setOrigin(0.5, 1);
      const portrait = this.add.sprite(px, py, 'ui-portraits', idx).setVisible(false);
      const num = createVnText(this, px - 20, py - 21, `${idx + 1}`, 0xf2e8d0);
      const status = createVnText(this, px, py + 24, '', 0xf2e8d0).setOrigin(0.5, 0);
      const searchLamp = this.add.circle(px + 18, py - 18, 4, 0xffd35c).setStrokeStyle(1, 0xe23b2b).setVisible(false);
      this.portraitSlots[id] = { box, spr, portrait, num, status, searchLamp };
    });

    // Oil lamp + lamp-ring (phóng đúng ×2) + ui-mask-badge (tỉ lệ 1:1) [T-003c]
    this.add.rectangle(342, 493, 178, 54, 0x2e2836, 0.94).setStrokeStyle(1, 0xf2e8d0);
    this.lampRingSprite = this.add.sprite(308, 493, 'ui-lamp-ring', 1).setScale(2);
    this.oilLampSprite = this.add.sprite(308, 493, 'ui-oil-lamp', 0).setScale(2);
    this.maskBadgeSprite = this.add.sprite(396, 486, 'ui-mask-badge', 0).setScale(1).setVisible(false);
    this.lampStatusLabel = createVnText(this, 396, 502, '', 0xf2e8d0).setOrigin(0.5, 0);

    // MicMeter + Mute [M] + Thư thả [P] + Thì thầm [C] + 4 nút Ping [Z] (T-010)
    this.add.rectangle(528, 493, 186, 54, 0x1b2a4a, 0.94).setStrokeStyle(1, 0xf2e8d0);
    this.micBg = this.add
      .rectangle(480, 479, 80, 10, 0x14101a)
      .setStrokeStyle(1, 0x716a73)
      .setInteractive({ useHandCursor: true });
    this.micFill = this.add.rectangle(442, 479, 2, 8, 0xffd35c).setOrigin(0, 0.5);
    this.micLabel = createVnText(this, 442, 468, 'Mic', 0xf2e8d0);
    this.micBg.on('pointerdown', () => this.requestMicFromHud());

    this.muteBtnBg = this.add
      .rectangle(544, 477, 42, 16, 0x2e2836)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    this.muteBtnText = createVnText(this, 544, 470, 'Mic [M]', 0xf2e8d0).setOrigin(0.5, 0);
    this.muteBtnBg.on('pointerdown', () => {
      const st = this.getCurrentState();
      const localId = this.registry.get(REGISTRY_LOCAL_PLAYER) as PlayerId | undefined;
      if (!st || !localId) return;
      const muted = Boolean(st.players[localId]?.mutedUntilPhaseEnd);
      this.enqueueCmd({ type: 'toggle_mute', playerId: localId, muted: !muted });
    });

    this.earsBtnBg = this.add
      .rectangle(594, 477, 48, 16, 0x2c3a48)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    this.earsBtnText = createVnText(this, 594, 470, 'Tai:Bật', 0xf2e8d0).setOrigin(0.5, 0);
    this.earsBtnBg.on('pointerdown', () => {
      const st = this.getCurrentState();
      const localId = this.registry.get(REGISTRY_LOCAL_PLAYER) as PlayerId | undefined;
      if (!st || !localId) return;
      this.enqueueCmd({ type: 'set_ears_on', playerId: localId, earsOn: !st.earsOn });
    });

    this.peerMuteBtnBg = this.add
      .rectangle(866, 46, 78, 22, 0x2e2836, 0.94)
      .setStrokeStyle(1, 0x63c7d6)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.peerMuteBtnText = createVnText(this, 866, 38, 'Nghe:Bật', 0x63c7d6).setOrigin(0.5, 0).setVisible(false);
    this.peerMuteBtnBg.on('pointerdown', () => {
      const st = this.getCurrentState();
      const localId = this.registry.get(REGISTRY_LOCAL_PLAYER) as PlayerId | undefined;
      const voice = this.registry.get(REGISTRY_VOICE_MODULE) as VoiceModule | undefined;
      if (!st || !localId || !(voice instanceof ProximityVoice)) return;
      this.peersLocalMuted = !this.peersLocalMuted;
      for (const pid of Object.keys(st.players)) {
        if (pid !== localId) voice.setPeerLocalMute(pid, this.peersLocalMuted);
      }
      this.peerMuteBtnText.setText(this.peersLocalMuted ? 'Nghe:Tắt' : 'Nghe:Bật').setTint(this.peersLocalMuted ? 0xe23b2b : 0x63c7d6);
    });

    this.whisperBtnBg = this.add
      .rectangle(478, 505, 76, 18, 0x2e2836)
      .setStrokeStyle(1, 0xf0b838)
      .setInteractive({ useHandCursor: true });
    createVnText(this, 478, 497, 'Thầm [C]', 0xffd35c).setOrigin(0.5, 0);
    this.whisperBtnBg.on('pointerdown', () => this.openWhisperDomInput());

    const pingDefs: Array<{ kind: PingKind; short: string }> = [
      { kind: 'attention', short: '!' },
      { kind: 'guard', short: 'L' },
      { kind: 'gather', short: 'T' },
      { kind: 'act_now', short: 'Đ' },
    ];
    pingDefs.forEach((pd, i) => {
      const px = 532 + i * 24;
      const bg = this.add
        .rectangle(px, 505, 20, 18, 0x2c3a48)
        .setStrokeStyle(1, 0x63c7d6)
        .setInteractive({ useHandCursor: true });
      const text = createVnText(this, px, 497, pd.short, 0x63c7d6).setOrigin(0.5, 0);
      bg.on('pointerdown', () => {
        const curArmed = this.registry.get(REGISTRY_SELECTED_PING) as PingKind | null;
        if (curArmed === pd.kind) {
          const st = this.getCurrentState();
          const localId = this.registry.get(REGISTRY_LOCAL_PLAYER) as PlayerId | undefined;
          const aid = localId ? st?.players[localId]?.actorId : null;
          const a = aid ? st?.actors[aid] : null;
          if (st && localId && a) {
            this.enqueueCmd({ type: 'send_ping', playerId: localId, kind: pd.kind, x: a.x, y: a.y });
          }
          this.registry.set(REGISTRY_SELECTED_PING, null);
        } else {
          this.registry.set(REGISTRY_SELECTED_PING, pd.kind);
        }
      });
      this.pingBtns.push({ kind: pd.kind, bg, text });
    });

    // Bottom right: Bag (với nhãn bọc lá chuối/giấy báo [Lá]) + quick action button
    this.add.rectangle(792, 493, 328, 54, 0xf2e8d0, 0.94).setStrokeStyle(1, 0x14101a);
    this.bagText = createVnText(this, 634, 474, '', 0x14101a);
    this.actionHintText = createVnText(this, 634, 498, '1-4 Đổi · T Đợi · R AI · E Giữ · Q Chiêu · K Gõ · B Sổ · Shift Rón', 0x4b4553);

    this.actionBtnBg = this.add
      .rectangle(806, 456, 260, 24, 0x2c3a48, 0.95)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.actionBtnText = createVnText(this, 806, 447, '', 0xffd35c).setOrigin(0.5, 0).setVisible(false);
    this.actionBtnBg.on('pointerdown', () => {
      this.actionHandler?.();
    });

    this.talkBtnBg = this.add
      .rectangle(806, 428, 260, 22, 0x3b4d3e, 0.95)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.talkBtnText = createVnText(this, 806, 420, '', 0xf2e8d0).setOrigin(0.5, 0).setVisible(false);
    this.talkBtnBg.on('pointerdown', () => {
      this.talkHandler?.();
    });

    const knockToggle = this.add
      .rectangle(58, 22, 92, 22, 0x2e2836, 0.94)
      .setStrokeStyle(1, 0xf0b838)
      .setInteractive({ useHandCursor: true });
    createVnText(this, 58, 14, '[K] Bàn gõ', 0xf0b838).setOrigin(0.5, 0);
    knockToggle.on('pointerdown', () => {
      this.registry.set(REGISTRY_KNOCK_PANEL, !Boolean(this.registry.get(REGISTRY_KNOCK_PANEL)));
    });

    const noteToggle = this.add
      .rectangle(154, 22, 84, 22, 0x2e2836, 0.94)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    createVnText(this, 154, 14, '[B] Sổ', 0xf2e8d0).setOrigin(0.5, 0);
    noteToggle.on('pointerdown', () => {
      this.registry.set(REGISTRY_NOTEBOOK_PANEL, !Boolean(this.registry.get(REGISTRY_NOTEBOOK_PANEL)));
    });

    this.t006Panels = new T006Panels(this);
    this.m2Panels = new M2Panels(this);
    this.m3SettingsModal = new M3SettingsModal(this, {
      onApplied: () => {
        (this.registry.get(REGISTRY_APPLY_SETTINGS) as (() => void) | undefined)?.();
      },
    });
    this.m3SaveModal = new M3SaveSlotsModal(this, {
      onLoadRecord: () => undefined,
    });
    this.m3NotebookModal = new M3NotebookModal(this, {
      onClose: () => {
        this.registry.set(REGISTRY_NOTEBOOK_PANEL, false);
      },
    });
    this.audioCueText = createVnText(this, 18, 444, '', 0x63c7d6, 460).setDepth(52).setVisible(false);

    // Banner bật lại âm thanh nếu WebAudio bị trình duyệt tạm treo (M1b)
    this.audioResumeBanner = this.add
      .rectangle(866, 70, 146, 22, 0x6b2c2c, 0.96)
      .setStrokeStyle(1, 0xffd35c)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.audioResumeText = createVnText(this, 866, 62, 'Bật lại âm thanh', 0xffd35c).setOrigin(0.5, 0).setVisible(false);
    this.audioResumeBanner.on('pointerdown', () => {
      const voice = this.registry.get(REGISTRY_VOICE_MODULE) as VoiceModule | undefined;
      if (voice instanceof ProximityVoice) {
        void voice.resumeAudio();
      }
    });

    // Bảng Tạm nghỉ / Cài đặt / Lưu ô / Chuyển chủ phòng (Solo & Online M3)
    const ovBg = this.add.rectangle(480, 270, 560, 214, 0x14101a, 0.96).setStrokeStyle(2, 0xf0b838);
    this.overlayTitleText = createVnText(this, 480, 182, 'Tạm nghỉ', 0xffd35c).setOrigin(0.5, 0);
    this.overlayInfoText = createVnText(this, 480, 208, '', 0xf2e8d0, 520).setOrigin(0.5, 0);
    this.overlayResumeBtn = this.add
      .rectangle(300, 270, 146, 28, 0x3b4d3e)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    const resumeLbl = createVnText(this, 300, 262, 'Tiếp tục', 0xf2e8d0).setOrigin(0.5, 0);
    this.overlayResumeBtn.on('pointerdown', () => {
      const ps = this.getPeerSession();
      if (ps) ps.requestResume();
      else this.registry.set(REGISTRY_SOLO_PAUSE, false);
    });

    const settingsBtn = this.add
      .rectangle(480, 270, 174, 28, 0x2c3a48)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    const settingsLbl = createVnText(this, 480, 262, 'Cài đặt (3 tab)', 0xf2e8d0).setOrigin(0.5, 0);
    settingsBtn.on('pointerdown', () => {
      this.m3SettingsModal.open('audio');
    });

    const saveStageBtn = this.add
      .rectangle(660, 270, 154, 28, 0x2e2836)
      .setStrokeStyle(1, 0xffd35c)
      .setInteractive({ useHandCursor: true });
    const saveStageLbl = createVnText(this, 660, 262, 'Lưu sang ô khác', 0xffd35c).setOrigin(0.5, 0);
    saveStageBtn.on('pointerdown', () => {
      const snap = (this.registry.get(REGISTRY_STAGE_SNAPSHOT) as GameState | undefined) ?? this.getCurrentState();
      this.m3SaveModal.open('save_stage', snap);
    });

    this.overlayClaimBtn = this.add
      .rectangle(360, 326, 170, 28, 0x2c3a48)
      .setStrokeStyle(1, 0xffd35c)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.overlayClaimText = createVnText(this, 360, 318, 'Làm chủ phòng', 0xffd35c).setOrigin(0.5, 0).setVisible(false);
    this.overlayClaimBtn.on('pointerdown', () => {
      this.getPeerSession()?.claimHost();
    });

    const exitBtn = this.add
      .rectangle(580, 326, 170, 28, 0x6b2c2c)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    const exitLbl = createVnText(this, 580, 318, 'Thoát về Tiêu đề', 0xf2e8d0).setOrigin(0.5, 0);
    exitBtn.on('pointerdown', () => {
      this.registry.set(REGISTRY_SOLO_PAUSE, false);
      this.getPeerSession()?.destroy();
      this.registry.set(REGISTRY_PEER_SESSION, null);
      this.scene.stop('WorldScene');
      this.scene.stop('UiScene');
      this.scene.start('TitleScene');
    });

    this.onlineOverlay = this.add
      .container(0, 0, [
        ovBg,
        this.overlayTitleText,
        this.overlayInfoText,
        this.overlayResumeBtn,
        resumeLbl,
        settingsBtn,
        settingsLbl,
        saveStageBtn,
        saveStageLbl,
        this.overlayClaimBtn,
        this.overlayClaimText,
        exitBtn,
        exitLbl,
      ])
      .setDepth(120)
      .setVisible(false);

    this.buildMicConsentUi();
  }

  /* ---------------------------------------------------------------- T-019 Mic */

  private buildMicConsentUi(): void {
    this.micPromptMs = 0;
    this.micNoticeMs = 0;
    this.lastReportedMicError = null;
    this.pausedForMicConsent = false;
    this.micPrivacyModal = new M3PrivacyModal(this);

    // T-030 Q2: thông báo mic có nền tối, đặt trên dải HUD; vị trí/kích thước tính lại theo số dòng khi hiện.
    this.micNoticeBg = this.add.rectangle(480, 440, 10, 10, 0x14101a, 0.92).setStrokeStyle(1, 0xffd35c).setDepth(52).setVisible(false);
    this.micNoticeText = createVnText(this, 200, 438, '', 0xffd35c, MIC_HUD_TEXT.noticeMaxWidth).setDepth(53).setVisible(false);

    const promptBg = this.add.rectangle(560, 424, 520, 50, 0x14101a, 0.95).setStrokeStyle(1, 0xffd35c);
    const promptTxt = createVnText(this, 312, 403, MIC_HUD_TEXT.promptLine, 0xf2e8d0, 500);
    const acceptBg = this.add
      .rectangle(640, 436, 96, 18, 0x3b4d3e)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true });
    const acceptTxt = createVnText(this, 640, 428, MIC_HUD_TEXT.promptAccept, 0xfff6d8).setOrigin(0.5, 0);
    const laterBg = this.add
      .rectangle(756, 436, 96, 18, 0x2e2836)
      .setStrokeStyle(1, 0x716a73)
      .setInteractive({ useHandCursor: true });
    const laterTxt = createVnText(this, 756, 428, MIC_HUD_TEXT.promptLater, 0xcdc4b8).setOrigin(0.5, 0);
    acceptBg.on('pointerdown', () => {
      this.hideMicPrompt();
      this.requestMicFromHud();
    });
    laterBg.on('pointerdown', () => {
      this.hideMicPrompt();
      this.showMicNotice(MIC_HUD_TEXT.later);
    });
    this.micPromptContainer = this.add
      .container(0, 0, [promptBg, promptTxt, acceptBg, acceptTxt, laterBg, laterTxt])
      .setDepth(54)
      .setVisible(false);

    // Lời nhắc nhẹ khi chơi đơn với cài đặt mới (chưa từng đồng ý/từ chối mic). KHÔNG tự xin quyền.
    const voice = this.registry.get(REGISTRY_VOICE_MODULE) as VoiceModule | undefined;
    const prefs = voice?.telemetry?.().prefs;
    if (shouldShowSoloMicPrompt({
      online: Boolean(this.getPeerSession()),
      metersMic: Boolean(voice?.metersMic),
      consentAccepted: loadSettings().micConsentAccepted,
      noMicMode: Boolean(prefs?.noMicMode),
    })) {
      this.micPromptContainer.setVisible(true);
      this.micPromptMs = MIC_HUD_TEXT.promptAutoHideMs;
    }
  }

  private hideMicPrompt(): void {
    this.micPromptMs = 0;
    this.micPromptContainer?.setVisible(false);
  }

  private showMicNotice(text: string): void {
    this.micNoticeText.setText(text).setVisible(true);
    const b = this.micNoticeText.getTextBounds(true).local;
    const w = Math.ceil(b.width);
    const h = Math.ceil(b.height);
    const pad = MIC_HUD_TEXT.noticePad;
    const tx = Math.round(480 - w / 2);
    const ty = Math.round(MIC_HUD_TEXT.noticeBottomY - pad - h);
    this.micNoticeText.setPosition(tx, ty);
    this.micNoticeBg.setPosition(480, ty + h / 2).setSize(w + pad * 2, h + pad * 2).setVisible(true);
    this.micNoticeMs = MIC_HUD_TEXT.noticeMs;
  }

  /** Thanh Mic / nút "Bật mic": luôn qua đồng thuận trước khi trình duyệt xin quyền micro. */
  private requestMicFromHud(): void {
    const voice = this.registry.get(REGISTRY_VOICE_MODULE) as VoiceModule | undefined;
    if (!voice) return;
    this.hideMicPrompt();
    if (!voice.metersMic) {
      this.showMicNotice(MIC_HUD_TEXT.tierNoMic);
      return;
    }
    if (this.micPrivacyModal.visible) return;
    if (!loadSettings().micConsentAccepted) {
      if (!this.getPeerSession() && !this.registry.get(REGISTRY_SOLO_PAUSE)) {
        this.registry.set(REGISTRY_SOLO_PAUSE, true);
        this.pausedForMicConsent = true;
      }
      this.micPrivacyModal.openConsent((accepted) => {
        if (this.pausedForMicConsent) {
          this.registry.set(REGISTRY_SOLO_PAUSE, false);
          this.pausedForMicConsent = false;
        }
        if (accepted) {
          voice.updatePrefs?.({ noMicMode: false });
          void this.startMicAndReport(voice);
        } else {
          voice.updatePrefs?.({ noMicMode: true });
          this.showMicNotice(MIC_HUD_TEXT.declined);
        }
      });
      return;
    }
    voice.updatePrefs?.({ noMicMode: false });
    void this.startMicAndReport(voice);
  }

  private async startMicAndReport(voice: VoiceModule): Promise<void> {
    await voice.start();
    if (!this.sys.isActive()) return;
    const tel = voice.telemetry?.();
    if (tel?.error) {
      this.lastReportedMicError = tel.error;
      this.showMicNotice(`${MIC_HUD_TEXT.deniedPrefix}: ${tel.error} ${MIC_HUD_TEXT.deniedSuffix}`);
    } else if (tel?.active) {
      this.showMicNotice(MIC_HUD_TEXT.enabled);
    }
  }

  private openWhisperDomInput(): void {
    this.registry.set(REGISTRY_WHISPER_OPEN, true);
    if (this.whisperInputEl) {
      this.whisperInputEl.focus();
      return;
    }
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = VOICE_PARAMS.text.maxChars;
    input.placeholder = 'Thì thầm (tối đa 60 ký tự, Enter gửi, Esc đóng)...';
    Object.assign(input.style, {
      position: 'fixed',
      left: '50%',
      bottom: '70px',
      transform: 'translateX(-50%)',
      width: '360px',
      padding: '6px 10px',
      fontSize: '14px',
      background: '#14101a',
      color: '#f2e8d0',
      border: '2px solid #f0b838',
      zIndex: '1000',
      outline: 'none',
    });
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        const text = input.value.trim();
        const st = this.getCurrentState();
        const localId = this.registry.get(REGISTRY_LOCAL_PLAYER) as PlayerId | undefined;
        if (text && st && localId) {
          this.enqueueCmd({ type: 'whisper_text', playerId: localId, text });
        }
        this.destroyWhisperDomInput();
      } else if (ev.key === 'Escape') {
        this.destroyWhisperDomInput();
      }
    });
    document.body.appendChild(input);
    this.whisperInputEl = input;
    input.focus();
  }

  private destroyWhisperDomInput(): void {
    this.registry.set(REGISTRY_WHISPER_OPEN, false);
    if (this.whisperInputEl) {
      this.whisperInputEl.remove();
      this.whisperInputEl = null;
    }
  }

  public override update(time: number, delta: number): void {
    const state = this.getCurrentState();
    const localId = this.registry.get(REGISTRY_LOCAL_PLAYER) as PlayerId | undefined;
    const session = state ? this.getCmdTarget(state) : null;
    if (!state || !session || !localId) return;
    const ps = this.getPeerSession();
    const voiceMod = this.registry.get(REGISTRY_VOICE_MODULE) as VoiceModule | undefined;

    // T-019: lời nhắc bật mic & thông báo mic tự ẩn (dùng delta thật, không phụ thuộc tạm nghỉ).
    if (this.micPromptMs > 0) {
      this.micPromptMs -= delta;
      if (this.micPromptMs <= 0) this.hideMicPrompt();
    }
    if (this.micNoticeMs > 0) {
      this.micNoticeMs -= delta;
      if (this.micNoticeMs <= 0) {
        this.micNoticeText.setVisible(false);
        this.micNoticeBg.setVisible(false);
      }
    }

    const isOnline = Boolean(ps);
    this.pauseBtnBg.setVisible(true);
    this.pauseBtnText.setVisible(true);
    const hasProxVoice = isOnline && voiceMod instanceof ProximityVoice;
    this.peerMuteBtnBg.setVisible(hasProxVoice);
    this.peerMuteBtnText.setVisible(hasProxVoice);

    const ctxSuspended = voiceMod instanceof ProximityVoice && voiceMod.audioState() === 'suspended';
    this.audioResumeBanner.setVisible(ctxSuspended);
    this.audioResumeText.setVisible(ctxSuspended);

    if (ps) {
      const pause = ps.currentPauseState;
      const canClaim = ps.isHostMigrationClaimable;
      const showOverlay = pause.status === 'paused' || canClaim;
      this.onlineOverlay.setVisible(showOverlay);
      if (showOverlay) {
        const sec = Math.ceil((pause.countdownMs ?? 0) / 1000);
        this.overlayTitleText.setText(canClaim ? 'Mất kết nối chủ phòng' : 'Trò chơi đang tạm nghỉ');
        this.overlayInfoText.setText(
          canClaim
            ? 'Có thể nhận làm chủ phòng từ bản lưu màn gần nhất'
            : pause.reason === 'host_hidden'
              ? 'Chủ phòng vừa chuyển tab — tạm nghỉ an toàn'
              : sec > 0
                ? `Còn ${sec} s · Tiếp tục khi mọi người sẵn sàng`
                : 'Nhấn Tiếp tục hoặc Esc để chơi tiếp'
        );
        this.overlayClaimBtn.setVisible(canClaim);
        this.overlayClaimText.setVisible(canClaim);
      }
    } else {
      const soloPaused = Boolean(this.registry.get(REGISTRY_SOLO_PAUSE));
      this.onlineOverlay.setVisible(soloPaused);
      if (soloPaused) {
        this.overlayTitleText.setText('TẠM NGHỈ (CHƠI ĐƠN)');
        this.overlayInfoText.setText('Chỉnh Cài đặt, lưu đầu giai đoạn sang ô khác hoặc bấm Esc để chơi tiếp.');
        this.overlayClaimBtn.setVisible(false);
        this.overlayClaimText.setVisible(false);
      }
    }

    const localPlayer = state.players[localId];
    const activeId = localPlayer?.actorId;
    if (!activeId) return;

    if (Boolean(this.registry.get(REGISTRY_WHISPER_OPEN)) && !this.whisperInputEl) {
      this.openWhisperDomInput();
    }

    const phaseLabel =
      state.phase === 'night30_m1'
        ? 'Đêm 30 (90 s)'
        : state.phase === 'night30'
          ? 'Đêm 30 Tết'
          : state.phase === 'day30_montage'
            ? 'Ngày 30 (Nghỉ Tết)'
            : DAY_SCHEDULE.find((p) => p.id === state.phase)?.label ?? state.phase;

    this.clockText.setText(`${state.day} tháng Chạp · ${formatClock(state.clockMinutes)} · ${phaseLabel}`);

    const active = state.actors[activeId];
    const zone = getActorZone(state, active.x, active.y, activeId);
    const zoneLabel = zone.kind === 'valid' ? 'Hợp lệ' : zone.kind === 'suspicious' ? 'Khả nghi' : 'Cấm';
    if (this.lastZoneKind !== null && this.lastZoneKind !== zone.kind) {
      this.zoneFlashMs = 300;
    }
    this.lastZoneKind = zone.kind;
    if (this.zoneFlashMs > 0) this.zoneFlashMs = Math.max(0, this.zoneFlashMs - delta);

    this.zoneIcon.setFrame(zone.kind === 'valid' ? 0 : zone.kind === 'suspicious' ? 1 : 2);
    if (state.phase === 'night30_m1') {
      const n30Sec = Math.floor(state.phaseElapsedMs / 1000);
      const cutLabel = state.night30BarsLifted >= 1 ? 'Đã mở' : state.night30BarsCut >= 1 ? 'Đã đứt' : 'Chưa đứt';
      this.zoneText.setText(
        `Đêm 30 (${n30Sec}/90 s) · Song: ${cutLabel} · Thoát: ${state.night30EscapedActors.length} người`
      );
    } else if (state.phase === 'night30') {
      const cutLabel = `${state.night30BarsCut}/2 cắt · ${state.night30BarsLifted}/2 nhấc`;
      const timeStr =
        state.night30Phase === 'alarm'
          ? `0:14 còn ${Math.ceil(state.night30AlarmCountdownMs / 1000)} s`
          : `${Math.floor(state.phaseElapsedMs / 1000)}/585 s`;
      this.zoneText.setText(
        `Đêm 30 (${timeStr}) · Song: ${cutLabel} · Thoát: ${state.night30EscapedActors.length}/4`
      );
    } else if (state.phase === 'day30_montage') {
      const remMontage = Math.max(0, Math.ceil(DAY30_MONTAGE_SEC - state.phaseElapsedMs / 1000));
      this.zoneText.setText(`Ngày 30 · Chờ Đêm 30 (${remMontage} s · [T] Đợi qua nhanh)`);
    } else {
      this.zoneText.setText(`Khu của bạn: ${zone.zoneName} · ${zoneLabel}`);
    }
    const zoneFlashBlink = this.zoneFlashMs > 0 && Math.floor(this.zoneFlashMs / 150) % 2 === 1;
    this.zoneBg.setFillStyle(
      zoneFlashBlink ? 0x14101a : zone.kind === 'valid' ? 0xf2e8d0 : zone.kind === 'suspicious' ? 0xffd35c : 0xe23b2b,
      0.94
    );
    this.zoneText.setTint(zoneFlashBlink || zone.kind === 'forbidden' ? 0xf2e8d0 : 0x14101a);

    // 15 s cảnh báo điểm danh chiều + hướng về Sân trong hoặc Đêm 30
    const remSec = getPhaseRemainingSec(state);
    const yardPx = tileCenterPx(SAFE_ZONE_SPOTS.san_trong);
    const dxYard = yardPx.x - active.x;
    const dyYard = yardPx.y - active.y;
    const yardDir =
      zone.zoneName === 'Sân trong'
        ? ''
        : Math.abs(dxYard) >= Math.abs(dyYard)
          ? dxYard < 0
            ? ' (Trái)'
            : ' (Phải)'
          : dyYard < 0
            ? ' (Lên)'
            : ' (Xuống)';
    if (state.phase === 'night30_m1') {
      const nSec = state.phaseElapsedMs / 1000;
      if (isNight30Quiet(state)) {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText(`${NIGHT30_M1.quietBannerText} Cúng Giao thừa (không điều khiển)`);
      } else if (state.night30AlertBannerMs > 0) {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText(NIGHT30_M1.alarmSpeedMsg);
      } else if (getNight30MatchWarning(nSec)) {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText('Sắp nổ pháo! Chuẩn bị dũa song (E)');
      } else if (getNight30MaskLevel(nSec) > 0) {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText(`PHÁO NỔ (che -${getNight30MaskLevel(nSec)}) — Dũa được!`);
      } else {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText('Trời im — ĐỪNG DŨA (quá 300 ms sẽ lộ)');
      }
    } else if (state.phase === 'night30') {
      const maskLv = getFullNight30MaskLevel(state);
      if (state.night30Phase === 'quiet_newyear' || state.night30Phase === 'h5_wait') {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText('23:50–0:00 Giao thừa yên lặng — không thao tác');
      } else if (state.night30AlertBannerMs > 0 || state.night30Phase === 'alarm') {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText('BÁO ĐỘNG ĐÊM 30 — Đồng hồ nhảy tới 0:14 (Còn 60 s)!');
      } else if (state.night30Phase === 'sparse') {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText('0:10–0:15 Pháo thưa — KHÔNG che tiếng dũa N3!');
      } else if (getFullNight30MatchWarning(state)) {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText('Sắp nổ chùm pháo! Chuẩn bị dũa song (E)');
      } else if (maskLv > 0) {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText(`PHÁO NỔ (che -${maskLv}) — Dũa song được!`);
      } else {
        this.rollcallBg.setVisible(true);
        this.rollcallBanner.setVisible(true).setText('Trời im — ĐỪNG DŨA (quá 300 ms sẽ lộ)');
      }
    } else if (state.phase === 'work_afternoon' && remSec <= ROLLCALL_RULES.warnLeadSec) {
      this.rollcallBg.setVisible(true);
      this.rollcallBanner
        .setVisible(true)
        .setText(`Điểm danh sau ${Math.ceil(remSec)} s — im lặng — Sân trong${yardDir}`);
    } else if (state.phase === 'rollcall_morning' || state.phase === 'rollcall_afternoon') {
      this.rollcallBg.setVisible(true);
      this.rollcallBanner.setVisible(true).setText(`ĐIỂM DANH — IM LẶNG — Sân trong${yardDir}`);
    } else {
      this.rollcallBg.setVisible(false);
      this.rollcallBanner.setVisible(false);
    }

    // Online Sẵn sàng
    if (state.mode === 'online') {
      const notReady = Object.values(state.players)
        .filter((p) => !p.ready)
        .map((p) => p.name);
      this.readyText.setVisible(notReady.length < Object.keys(state.players).length).setText(`Chưa đợi: ${notReady.join(', ')}`);
    } else {
      this.readyText.setVisible(false);
    }

    this.gong1.setFillStyle(state.canhGiac >= 1 ? 0xffd35c : 0x2e2836);
    this.gong2.setFillStyle(state.canhGiac >= 2 ? 0xe23b2b : 0x2e2836);

    ACTOR_ORDER.forEach((id, idx) => {
      const slot = this.portraitSlots[id];
      if (!slot) return;
      const actor = state.actors[id];
      const playable = state.playableActors.includes(id);
      const isSelf = id === activeId;

      const boxSize = isSelf ? 48 : 24;
      slot.box.setSize(boxSize, boxSize);
      slot.box.setFillStyle(playable ? 0x2e2836 : 0x1b1822);
      slot.box.setAlpha(playable ? 1 : 0.65);

      slot.spr.setVisible(!isSelf).setScale(isSelf ? 1.4 : 0.75);
      slot.spr.setPosition(slot.box.x, slot.box.y + (isSelf ? 12 : 7));
      slot.spr.setAlpha(playable ? 1 : 0.55);
      slot.portrait.setVisible(isSelf).setAlpha(playable ? 1 : 0.55);

      slot.num.setPosition(slot.box.x - boxSize / 2 + 1, slot.box.y - boxSize / 2 + (isSelf ? 1 : -10));
      slot.num.setText(`${idx + 1}`);

      const statusStr = actor.inCellar
        ? 'Hầm'
        : !playable
          ? AI_RULES.labels.aiOnly
          : isSelf
            ? AI_RULES.labels.self
            : actor.aiMode === 'follow'
              ? AI_RULES.labels.follow
              : actor.aiMode === 'wait'
                ? AI_RULES.labels.wait
                : AI_RULES.labels.schedule;
      slot.status.setText(statusStr);
      slot.status.setTint(actor.inCellar ? 0xe23b2b : isSelf ? 0xffd35c : !playable ? 0xcdc4b8 : 0xf2e8d0);
      slot.searchLamp.setPosition(slot.box.x + boxSize / 2 - 4, slot.box.y - boxSize / 2 + 4).setVisible(actor.searchLampActive);
    });

    // Đèn dầu + vòng trần an toàn ×2 + ui-mask-badge ×1 (4 trạng thái GDD C4 / art-style.md §7)
    const voiceLv = localPlayer ? effectivePlayerVoiceLevel(localPlayer) : 0;
    const speakLv = Math.max(voiceLv, active.textWhisperMs > 0 ? 1 : 0);
    const fireworksOn =
      (state.phase === 'night30_m1' || state.phase === 'night30') &&
      active.maskReduction >= VOICE_PARAMS.ceiling.maxShownFireworks;

    let lampStatus: 1 | 2 | 3 | 4 = 1;
    if (state.earsOn && speakLv > active.safeRaw) lampStatus = 3;
    else if (fireworksOn && active.safeRaw >= 3) lampStatus = 4;
    else if (speakLv > active.safeCeiling && speakLv <= active.safeRaw) lampStatus = 2;

    if (lampStatus === 3 && this.prevLampStatus !== 3) this.lampRedFlashMs = 300;
    this.prevLampStatus = lampStatus;
    if (this.lampRedFlashMs > 0) this.lampRedFlashMs = Math.max(0, this.lampRedFlashMs - delta);

    const sway = Math.floor(time / 220) % 2;
    let lampFrame = 0;
    let lampTint = 0xffffff;
    let ringFrame = 0;

    if (lampStatus === 3) {
      lampFrame = speakLv === 1 ? (sway ? 12 : 11) : speakLv === 2 ? (sway ? 10 : 9) : sway ? 14 : 13;
      const flashOff = this.lampRedFlashMs > 0 && Math.floor(this.lampRedFlashMs / 75) % 2 === 1;
      ringFrame = flashOff ? 4 : 3;
    } else if (lampStatus === 4) {
      lampFrame =
        speakLv === 0 ? 0 : speakLv === 1 ? (sway ? 4 : 1) : speakLv === 2 ? (sway ? 5 : 2) : sway ? 8 : 7;
      ringFrame = Math.floor(time / 250) % 2 === 1 ? 7 : 6;
    } else if (lampStatus === 2) {
      lampFrame =
        speakLv >= 3 ? (sway ? 8 : 7) : speakLv === 2 ? (sway ? 5 : 2) : sway ? 4 : 1;
      if (speakLv < 3) lampTint = 0xffd35c;
      ringFrame = 5;
    } else {
      lampFrame =
        speakLv === 0 ? 0 : speakLv === 1 ? (sway ? 4 : 1) : speakLv === 2 ? (sway ? 5 : 2) : sway ? 6 : 3;
      ringFrame = active.safeCeiling >= 3 ? 8 : active.safeCeiling;
    }

    this.oilLampSprite.setFrame(lampFrame).setTint(lampTint);
    this.lampRingSprite.setFrame(ringFrame);

    if (active.maskReduction > 0) {
      this.maskBadgeSprite.setVisible(true).setFrame(Math.min(2, active.maskReduction - 1));
    } else {
      this.maskBadgeSprite.setVisible(false);
    }
    this.lampStatusLabel
      .setText(
        lampStatus === 4
          ? 'Pháo liền'
          : lampStatus === 3
            ? 'Vượt trần!'
            : !state.earsOn
              ? 'Thư thả'
              : `Trần V${active.safeCeiling}`
      )
      .setTint(lampStatus === 3 ? 0xe23b2b : lampStatus === 4 || lampStatus === 2 ? 0xffd35c : 0xf2e8d0);

    // MicMeter + Mute + Thư thả + Ping toolbar
    const voice = this.registry.get(REGISTRY_VOICE_MODULE) as VoiceModule | undefined;
    const tel = voice?.telemetry?.();
    const dbNorm = tel ? Math.max(0, Math.min(1, (tel.dbfs + 70) / 60)) : 0;
    this.micFill.setSize(Math.max(2, Math.round(dbNorm * 76)), 8);
    this.micFill.setFillStyle(
      localPlayer?.mutedUntilPhaseEnd ? 0x716a73 : voiceLv >= 3 ? 0xe23b2b : voiceLv >= 1 ? 0xffd35c : 0x63c7d6
    );
    const micBlocked = Boolean(tel?.error) && !tel?.active && !tel?.prefs.noMicMode;
    const micStateStr = localPlayer?.mutedUntilPhaseEnd
      ? 'Đã tắt'
      : tel?.prefs.noMicMode
        ? MIC_HUD_TEXT.labelNoMic
        : tel?.active
          ? `V${voiceLv}`
          : micBlocked
            ? MIC_HUD_TEXT.labelBlocked
            : MIC_HUD_TEXT.labelOff;
    this.micLabel.setText(micStateStr).setTint(micBlocked ? 0xe23b2b : 0xf2e8d0);
    this.micBg.setStrokeStyle(1, micBlocked ? 0xe23b2b : 0x716a73);
    // L7: lỗi mic từ lần tự bật lúc vào màn (đã đồng thuận từ trước) cũng phải báo rõ, một lần.
    if (tel?.error && tel.error !== this.lastReportedMicError) {
      this.lastReportedMicError = tel.error;
      this.showMicNotice(`${MIC_HUD_TEXT.deniedPrefix}: ${tel.error} ${MIC_HUD_TEXT.deniedSuffix}`);
    }

    this.muteBtnBg.setFillStyle(localPlayer?.mutedUntilPhaseEnd ? 0xe23b2b : 0x2e2836);
    this.muteBtnText.setText(localPlayer?.mutedUntilPhaseEnd ? 'Khóa M' : 'Mic [M]');

    this.earsBtnBg.setFillStyle(state.earsOn ? 0x2c3a48 : 0x3b4d3e);
    this.earsBtnText.setText(state.earsOn ? 'Tai:Bật' : 'Thư thả');

    const armedPing = this.registry.get(REGISTRY_SELECTED_PING) as PingKind | null;
    for (const pb of this.pingBtns) {
      pb.bg.setFillStyle(armedPing === pb.kind ? 0xffd35c : 0x2c3a48);
      pb.text.setTint(armedPing === pb.kind ? 0x14101a : 0x63c7d6);
    }

    // Túi đồ (đồ cấm bọc lá chuối/giấy báo [Lá])
    const parts = active.bag.map((id, i) => {
      const def = ITEMS[id];
      const pl = active.bagPayloads[i];
      const wrap = def.contraband ? '[Lá] ' : '';
      const inside = pl ? ` (${pl === 'p5_note' ? 'Thư' : ITEMS[pl].name})` : '';
      return `${wrap}${def.name}${inside}`;
    });
    this.bagText.setText(`Túi (${CHARACTERS[activeId].name}): ${parts.length > 0 ? parts.join(' · ') : 'Trống'}`);
    void this.actionHintText;

    // Nút ngữ cảnh nhanh (Đặt nồi lá / Bếp / Chuyền qua song / Trao gần <= 16 px / Bóc bánh)
    this.actionHandler = null;
    this.actionBtnBg.setFillStyle(0x2c3a48, 0.95);
    this.actionBtnText.setTint(0xffd35c);
    const potIdx = active.bag.indexOf('herb_pot');
    const banhIdx = active.bag.indexOf('banh_tet');
    const barTarget = findBarHandoffTarget(state, active);
    const nearbyMate = ACTOR_ORDER.find(
      (oid) =>
        oid !== activeId &&
        !state.actors[oid].inCellar &&
        controllerOf(state, oid) === null &&
        Math.hypot(state.actors[oid].x - active.x, state.actors[oid].y - active.y) <= INTERACT_RULES.giveDirectRangePx
    );

    const stove = getLevel(state.levelId).interactables.find((i) => i.id === 'kitchen_stove');
    const atStove =
      activeId === 'hai_lo' &&
      stove !== undefined &&
      Math.hypot(tileCenterPx(stove.at).x - active.x, tileCenterPx(stove.at).y - active.y) <=
        INTERACT_RULES.interactRadiusPx;

    if (potIdx !== -1 && !active.busyActionId) {
      this.actionBtnBg.setVisible(true);
      this.actionBtnText.setVisible(true).setText('[Nhấp] Đặt nồi nước lá tại đây');
      this.actionHandler = () =>
        session.enqueue({ type: 'place_herb_pot', playerId: localId, bagIndex: potIdx });
    } else if (atStove && !active.busyActionId) {
      if (active.storyItems.includes('p5_note') && state.dailyCrafted.banh_tet < DAILY_LIMITS.banh_tet && active.bag.length < 2) {
        this.actionBtnBg.setVisible(true);
        this.actionBtnText.setVisible(true).setText('[Nhấp] Nấu Bánh tét giấu thư (20 s)');
        this.actionHandler = () =>
          session.enqueue({ type: 'kitchen_cook', playerId: localId, product: 'banh_tet', hideStoryItemId: 'p5_note' });
      } else if (state.dailyCrafted.herb_pot < DAILY_LIMITS.herb_pot && active.bag.length < 2) {
        this.actionBtnBg.setVisible(true);
        this.actionBtnText.setVisible(true).setText('[Nhấp] Nấu Nồi nước lá (20 s)');
        this.actionHandler = () =>
          session.enqueue({ type: 'kitchen_cook', playerId: localId, product: 'herb_pot' });
      } else {
        this.actionBtnBg.setVisible(false);
        this.actionBtnText.setVisible(false);
      }
    } else if (barTarget && (active.bag.length > 0 || active.storyItems.length > 0) && !active.busyActionId) {
      const hasBag = active.bag.length > 0;
      const firstId = hasBag ? active.bag[0] : null;
      const heavy = firstId ? ITEMS[firstId].heavy : false;
      const full = hasBag && barTarget.bag.length >= CHARACTERS[barTarget.id].bagCapacity;
      const blocked = heavy || full;
      this.actionBtnBg.setVisible(true).setFillStyle(blocked ? 0x4b4553 : 0x2c3a48, 0.95);
      this.actionBtnText
        .setVisible(true)
        .setTint(blocked ? 0xc4cfc8 : 0xffd35c)
        .setText(
          heavy
            ? `Đồ nặng không qua song (${ITEMS[firstId!].name})`
            : full
              ? `Túi đầy (${CHARACTERS[barTarget.id].name})`
              : `[Nhấp] Chuyền ${firstId ? ITEMS[firstId].name : 'Thư'} qua song: ${CHARACTERS[barTarget.id].name}`
        );
      if (!blocked) {
        this.actionHandler = () =>
          session.enqueue(
            hasBag
              ? { type: 'handoff_bars', playerId: localId, targetActorId: barTarget.id, bagIndex: 0 }
              : { type: 'handoff_bars', playerId: localId, targetActorId: barTarget.id, storyItemId: active.storyItems[0] }
          );
      }
    } else if (nearbyMate && active.bag.length > 0 && !active.busyActionId) {
      const firstItem = ITEMS[active.bag[0]].name;
      this.actionBtnBg.setVisible(true);
      this.actionBtnText.setVisible(true).setText(`[Nhấp] Trao ${firstItem}: ${CHARACTERS[nearbyMate].name}`);
      this.actionHandler = () =>
        session.enqueue({ type: 'give_item', playerId: localId, targetActorId: nearbyMate, bagIndex: 0 });
    } else if (banhIdx !== -1 && !active.busyActionId && active.bagPayloads[banhIdx] !== 'p5_note') {
      this.actionBtnBg.setVisible(true);
      this.actionBtnText.setVisible(true).setText('[Nhấp] Bóc bánh tét (2 s)');
      this.actionHandler = () =>
        session.enqueue({ type: 'unwrap_banh_tet', playerId: localId, bagIndex: banhIdx });
    } else {
      this.actionBtnBg.setVisible(false);
      this.actionBtnText.setVisible(false);
    }

    // Nút Trò chuyện theo cặp (giờ cơm / tối, cảnh báo tai mờ nếu nghi phạm trong 3 ô)
    this.talkHandler = null;
    const talkMate = ACTOR_ORDER.map((id) => state.actors[id]).find(
      (cand) => cand.id !== activeId && canStartPairTalk(state, active, cand).ok
    );
    if (talkMate && !active.busyActionId && !state.h3State.active && !state.haiLoPrivate.modalOpen) {
      const check = canStartPairTalk(state, active, talkMate);
      this.talkBtnBg.setVisible(true).setFillStyle(check.suspectNear ? 0x6b4b2c : 0x3b4d3e, 0.95);
      this.talkBtnText
        .setVisible(true)
        .setTint(check.suspectNear ? 0xffd35c : 0xf2e8d0)
        .setText(
          check.suspectNear
            ? `Có người đứng gần — Trò chuyện: ${CHARACTERS[talkMate.id].name}`
            : `[Nhấp] Trò chuyện: ${CHARACTERS[talkMate.id].name}`
        );
      this.talkHandler = () =>
        session.enqueue({ type: 'pair_talk', playerId: localId, targetActorId: talkMate.id });
    } else {
      this.talkBtnBg.setVisible(false);
      this.talkBtnText.setVisible(false);
    }

    const knockOpen = Boolean(this.registry.get(REGISTRY_KNOCK_PANEL));
    const notebookOpen = Boolean(this.registry.get(REGISTRY_NOTEBOOK_PANEL));
    this.t006Panels.update(session, localId, state, knockOpen, false);
    if (notebookOpen && !this.m3NotebookModal.visible) {
      this.m3NotebookModal.open(state, localId);
    } else if (!notebookOpen && this.m3NotebookModal.visible) {
      this.m3NotebookModal.close();
    } else if (notebookOpen) {
      this.m3NotebookModal.syncState(state, localId);
    }
    this.m2Panels.update(session, localId, state);

    // Phụ đề trực quan (Chỉ báo âm thanh trực quan — GDD §5.8.10)
    if (loadSettings().visualAudioCue) {
      const cues: string[] = [];
      if (state.phase === 'rollcall_morning' || state.phase === 'rollcall_afternoon') {
        cues.push('Kẻng điểm danh');
      }
      if ((state.phase === 'night30' && getFullNight30MaskLevel(state) > 0) || (state.phase === 'night30_m1' && getNight30MaskLevel(state.phaseElapsedMs / 1000) > 0)) {
        cues.push('Pháo nổ');
      }
      if (state.knockState.recentWords.length > 0) {
        const lastW = state.knockState.recentWords[state.knockState.recentWords.length - 1];
        if (state.tick - lastW.tick < 60) {
          cues.push(`Gõ: ${lastW.words.map((w) => (state.wordsLearned.includes(w) ? w : '?')).join(' ')}`);
        }
      }
      if (cues.length > 0) {
        this.audioCueText.setVisible(true).setText(`[Âm thanh] ${cues.join(' · ')}`);
      } else {
        this.audioCueText.setVisible(false);
      }
    } else {
      this.audioCueText.setVisible(false);
    }
  }
}

