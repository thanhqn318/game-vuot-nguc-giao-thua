import Phaser from 'phaser';
import { BUILD_CONFIG } from '../config';
import { earsRangeTiles } from '../data/enemies';
import {
  getOrCreatePlayerId,
  LobbySyncState,
  PeerSession,
  shouldForceRelay,
} from '../net';
import { loadSettings } from '../data/settings';
import { DEVICE_TEXT } from '../data/device';
import { detectTouchOnlyDevice } from '../systems/deviceCaps';
import { TILE } from '../sim/level';
import { VoiceLevel } from '../sim/types';
import { createVnText } from '../ui/bitmapFont';
import { M3PrivacyModal } from '../ui/m3Modals';
import { createVoiceModule, loadEarsOnPref, VoiceModule } from '../voice';

function resolveSignalingUrl(): string {
  if (typeof window !== 'undefined') {
    const q = new URLSearchParams(window.location.search).get('ws');
    if (q && q.trim()) return q.trim();
  }
  const envUrl = import.meta.env.VITE_SIGNALING_URL;
  return envUrl && envUrl.trim() ? envUrl.trim() : 'ws://127.0.0.1:8787';
}

/**
 * Phòng chờ Online M1b (T-009 §2.5, GDD §5.8.9):
 * - Tạo / vào phòng 5 ký tự, duyệt người vào, log NAT (`?relay=1` TURN).
 * - Sân thử mini với Lính rơm (`scarecrow`, giữ H hiện vòng tai V2 = 3 ô, không phạt nghi ngờ).
 * - Kênh ngoài lề + nút bắt buộc `"Đã rời gọi ngoài"` cho 100% người chơi trước khi mở `Bắt đầu trận`.
 * - T-037 #3 (D28): thiết bị CHỈ cảm ứng (`pointer: coarse` và không có `any-pointer: fine`) không tạo/vào phòng được,
 *   không điều kiện, không đọc cờ nào. Laptop màn cảm ứng vẫn vào được.
 */
export class LobbyScene extends Phaser.Scene {
  private peerSession: PeerSession | null = null;
  private voice!: VoiceModule;
  private lobbyState: LobbySyncState | null = null;
  private pendingRequests: Array<{ playerId: string; name: string }> = [];
  private leftExternal = false;
  private statusMsg = 'Sẵn sàng tạo phòng hoặc nhập mã 5 ký tự để vào phòng.';
  private roomInputEl: HTMLInputElement | null = null;
  private chatInputEl: HTMLInputElement | null = null;
  private sideChatLines: string[] = [];
  private startingMatch = false;

  // Test Lính rơm cục bộ trong phòng chờ
  private scarecrowSprite!: Phaser.GameObjects.Sprite;
  private scarecrowBubble!: Phaser.GameObjects.BitmapText;
  private playerDemoSprite!: Phaser.GameObjects.Sprite;
  private earCircleGfx!: Phaser.GameObjects.Graphics;
  private oilLampDemo!: Phaser.GameObjects.Sprite;
  private ringDemo!: Phaser.GameObjects.Sprite;
  private scarecrowTurnCdMs = 0;
  private scarecrowBubbleMs = 0;
  private keyH!: Phaser.Input.Keyboard.Key;
  private cursors!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };

  private lobbyLevelId: 'full' | 'm1' = 'm1'; // T-017: M2 chỉ mở bằng cờ dev
  private infoText!: Phaser.GameObjects.BitmapText;
  private reqText!: Phaser.GameObjects.BitmapText;
  private chatText!: Phaser.GameObjects.BitmapText;
  private extBtnBg!: Phaser.GameObjects.Rectangle;
  private extBtnTxt!: Phaser.GameObjects.BitmapText;
  private startBtnBg!: Phaser.GameObjects.Rectangle;
  private startBtnTxt!: Phaser.GameObjects.BitmapText;
  private earsBtnBg!: Phaser.GameObjects.Rectangle;
  private earsBtnTxt!: Phaser.GameObjects.BitmapText;
  private modeBtnBg!: Phaser.GameObjects.Rectangle;
  private modeBtnTxt!: Phaser.GameObjects.BitmapText;
  private privacyModal!: M3PrivacyModal;

  constructor() {
    super('LobbyScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x14101a);
    this.startingMatch = false;
    this.leftExternal = false;
    this.pendingRequests = [];
    this.sideChatLines = [];
    this.lobbyState = null;
    if (detectTouchOnlyDevice()) this.statusMsg = DEVICE_TEXT.touchOnlyOnlineBlocked;

    this.voice = createVoiceModule(BUILD_CONFIG.voiceTier);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.destroyInputs();
      if (!this.startingMatch) {
        this.peerSession?.destroy();
        this.peerSession = null;
      }
      this.voice?.stop();
    });

    // Header
    this.add.rectangle(480, 270, 900, 496, 0x1b2a4a, 0.94).setStrokeStyle(2, 0xf2e8d0);
    createVnText(this, 480, 34, 'PHÒNG CHỜ ONLINE (2–4 Người · Gắn giọng WebRTC)', 0xffd35c).setOrigin(0.5, 0);

    const backBtn = this.add.rectangle(104, 42, 124, 28, 0x2e2836).setStrokeStyle(1, 0xf2e8d0).setInteractive({ useHandCursor: true });
    createVnText(this, 104, 34, 'Quay lại', 0xf2e8d0).setOrigin(0.5, 0);
    backBtn.on('pointerdown', () => this.scene.start('TitleScene'));

    this.modeBtnBg = this.add.rectangle(816, 42, 224, 28, 0x3b4d3e).setStrokeStyle(1, 0xf0b838).setInteractive({ useHandCursor: true });
    this.modeBtnTxt = createVnText(this, 816, 34, 'Chế độ: Đầy đủ M2', 0xffd35c).setOrigin(0.5, 0);
    this.modeBtnBg.on('pointerdown', () => {
      if (!BUILD_CONFIG.m2Unlocked) return;
      this.lobbyLevelId = this.lobbyLevelId === 'full' ? 'm1' : 'full';
      this.refreshUi();
    });

    // Left column: Phòng, Duyệt, Danh sách, Rời gọi ngoài
    this.add.rectangle(256, 268, 412, 376, 0x14101a, 0.85).setStrokeStyle(1, 0xf2e8d0);

    const createBtn = this.add.rectangle(154, 102, 176, 32, 0xb6472c).setStrokeStyle(1, 0xf2e8d0).setInteractive({ useHandCursor: true });
    createVnText(this, 154, 94, 'Tạo phòng mới', 0xfff6d8).setOrigin(0.5, 0);
    createBtn.on('pointerdown', () => this.handleCreateRoom());

    const joinBtn = this.add.rectangle(360, 102, 176, 32, 0x2c3a48).setStrokeStyle(1, 0xf0b838).setInteractive({ useHandCursor: true });
    createVnText(this, 360, 94, 'Vào bằng mã', 0xffd35c).setOrigin(0.5, 0);
    joinBtn.on('pointerdown', () => this.handleJoinRoom());

    this.infoText = createVnText(this, 64, 154, '', 0xf2e8d0, 384);
    this.reqText = createVnText(this, 64, 282, '', 0xffd35c, 384);

    const approveBtn = this.add.rectangle(154, 336, 170, 26, 0x3b4d3e).setStrokeStyle(1, 0xf2e8d0).setInteractive({ useHandCursor: true });
    createVnText(this, 154, 328, 'Nhận người xin vào', 0xf2e8d0).setOrigin(0.5, 0);
    approveBtn.on('pointerdown', () => {
      const req = this.pendingRequests.shift();
      if (req && this.peerSession) this.peerSession.approveJoin(req.playerId, true);
      this.refreshUi();
    });

    const rejectBtn = this.add.rectangle(356, 336, 170, 26, 0x6b2828).setStrokeStyle(1, 0xf2e8d0).setInteractive({ useHandCursor: true });
    createVnText(this, 356, 328, 'Từ chối', 0xf2e8d0).setOrigin(0.5, 0);
    rejectBtn.on('pointerdown', () => {
      const req = this.pendingRequests.shift();
      if (req && this.peerSession) this.peerSession.approveJoin(req.playerId, false);
      this.refreshUi();
    });

    createVnText(
      this,
      64,
      362,
      '"Trong lao, tường có tai. Hãy rời Discord/Zalo ngay..."',
      0xf0b838,
      384
    );

    this.extBtnBg = this.add.rectangle(154, 418, 176, 32, 0x2e2836).setStrokeStyle(1, 0xf2e8d0).setInteractive({ useHandCursor: true });
    this.extBtnTxt = createVnText(this, 154, 410, 'Đã rời gọi ngoài', 0xf2e8d0).setOrigin(0.5, 0);
    this.extBtnBg.on('pointerdown', () => {
      this.leftExternal = !this.leftExternal;
      this.peerSession?.setLeftExternalCall(this.leftExternal);
      this.refreshUi();
    });

    this.earsBtnBg = this.add.rectangle(356, 418, 176, 32, 0x2c3a48).setStrokeStyle(1, 0xf2e8d0).setInteractive({ useHandCursor: true });
    this.earsBtnTxt = createVnText(this, 356, 410, 'Tai lính: Bật', 0xf2e8d0).setOrigin(0.5, 0);
    this.earsBtnBg.on('pointerdown', () => {
      const cur = this.lobbyState?.earsOn ?? loadEarsOnPref();
      this.peerSession?.setEarsOn(!cur);
      this.refreshUi();
    });

    this.startBtnBg = this.add.rectangle(256, 480, 340, 38, 0x4b4553).setStrokeStyle(2, 0xf2e8d0).setInteractive({ useHandCursor: true });
    this.startBtnTxt = createVnText(this, 256, 471, 'Bắt đầu trận (chờ đủ người rời gọi ngoài)', 0xf2e8d0).setOrigin(0.5, 0);
    this.startBtnBg.on('pointerdown', () => {
      if (!this.peerSession || this.peerSession.currentRole !== 'host') return;
      if (!this.lobbyState?.canStartMatch) {
        this.statusMsg = 'Cần tất cả người chơi bấm "Đã rời gọi ngoài" trước!';
        this.refreshUi();
        return;
      }
      this.peerSession.startMatch({ levelId: this.lobbyLevelId });
    });

    // Right column: Sân thử với Lính rơm + Đèn dầu + Kênh ngoài lề
    this.add.rectangle(692, 212, 416, 264, 0x2e2836, 0.92).setStrokeStyle(1, 0xf2e8d0);
    createVnText(this, 692, 88, 'Sân thử giọng · Lính rơm (WASD đi · Giữ H hiện vòng 3 ô)', 0xffd35c).setOrigin(0.5, 0);
    this.earCircleGfx = this.add.graphics();
    this.scarecrowSprite = this.add.sprite(748, 212, 'spr-guard', 0).setScale(2).setTint(0xd9b36c);
    this.scarecrowBubble = createVnText(this, 748, 174, '', 0xffd35c).setOrigin(0.5, 1).setVisible(false);
    this.playerDemoSprite = this.add.sprite(632, 212, 'spr-ut_ren', 0).setScale(2);

    this.ringDemo = this.add.sprite(552, 304, 'ui-lamp-ring', 1).setScale(2);
    this.oilLampDemo = this.add.sprite(552, 304, 'ui-oil-lamp', 0).setScale(2);
    const micStartBtn = this.add.rectangle(692, 304, 152, 28, 0x2c3a48).setStrokeStyle(1, 0xf0b838).setInteractive({ useHandCursor: true });
    createVnText(this, 692, 296, 'Bật Mic thử', 0xffd35c).setOrigin(0.5, 0);
    micStartBtn.on('pointerdown', () => {
      if (!loadSettings().micConsentAccepted) {
        this.privacyModal.openConsent((accepted) => {
          if (accepted) void this.voice.start();
        });
        return;
      }
      void this.voice.start();
    });

    this.privacyModal = new M3PrivacyModal(this);

    this.add.rectangle(692, 430, 416, 152, 0x14101a, 0.85).setStrokeStyle(1, 0x716a73);
    createVnText(this, 496, 362, 'Kênh ngoài lề (đóng hẳn khi vào trận):', 0xcdc4b8);
    this.chatText = createVnText(this, 496, 384, '— Nhắn ở khung dưới để thử liên lạc —', 0xf2e8d0, 392);

    this.keyH = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.H);
    this.cursors = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    this.createDomInputs();
    this.refreshUi();
  }

  private ensurePeerSession(): PeerSession {
    if (this.peerSession) return this.peerSession;
    const playerId = getOrCreatePlayerId();
    const ps = new PeerSession({
      signalingUrl: resolveSignalingUrl(),
      playerId,
      playerName: `Tù_${playerId.slice(0, 4)}`,
      forceRelay: shouldForceRelay(undefined, loadSettings().forceTurnRelay),
      events: {
        onRoomCreated: ({ roomCode }) => {
          this.statusMsg = `Đã tạo phòng ${roomCode}. Gửi mã cho đồng đội.`;
          if (this.roomInputEl) this.roomInputEl.value = roomCode;
          this.refreshUi();
        },
        onJoined: ({ roomCode, reconnected }) => {
          this.statusMsg = reconnected ? `Đã vào lại phòng ${roomCode}!` : `Đã vào phòng ${roomCode}.`;
          this.refreshUi();
        },
        onJoinRequest: (req) => {
          this.pendingRequests.push({ playerId: req.playerId, name: req.name });
          this.statusMsg = `${req.name} xin vào phòng!`;
          this.refreshUi();
        },
        onJoinRejected: (reason) => {
          this.statusMsg = `Bị từ chối: ${reason}`;
          this.refreshUi();
        },
        onLobbyChanged: (lobby) => {
          this.lobbyState = lobby;
          this.refreshUi();
        },
        onMatchStarted: () => {
          if (this.startingMatch) return;
          this.startingMatch = true;
          this.destroyInputs();
          this.scene.start('WorldScene', { peerSession: this.peerSession ?? undefined });
        },
        onError: (_code, msg) => {
          this.statusMsg = `Lỗi mạng: ${msg}`;
          this.refreshUi();
        },
      },
    });
    this.peerSession = ps;
    return ps;
  }

  /**
   * T-037 #3 (D28): điện thoại chỉ chơi đơn. Chặn TRƯỚC khi tạo PeerSession (không mở WebSocket báo hiệu, không xin mic).
   * Trả `true` nếu đã chặn.
   */
  private blockTouchOnlyOnline(): boolean {
    if (!detectTouchOnlyDevice()) return false;
    this.statusMsg = DEVICE_TEXT.touchOnlyOnlineBlocked;
    this.cameras.main.shake(120, 0.003);
    this.refreshUi();
    return true;
  }

  private handleCreateRoom(): void {
    if (this.blockTouchOnlyOnline()) return;
    const ps = this.ensurePeerSession();
    void ps.createRoom(loadEarsOnPref()).catch((err) => {
      this.statusMsg = `Không nối được máy chủ báo hiệu (${err instanceof Error ? err.message : String(err)}).`;
      this.refreshUi();
    });
  }

  private handleJoinRoom(): void {
    if (this.blockTouchOnlyOnline()) return;
    const code = (this.roomInputEl?.value ?? '').trim().toUpperCase();
    if (code.length !== 5) {
      this.statusMsg = 'Nhập đủ 5 ký tự mã phòng trước khi vào.';
      this.refreshUi();
      return;
    }
    const ps = this.ensurePeerSession();
    void ps.joinRoom(code).catch((err) => {
      this.statusMsg = `Không vào được phòng ${code} (${err instanceof Error ? err.message : String(err)}).`;
      this.refreshUi();
    });
  }

  private createDomInputs(): void {
    const room = document.createElement('input');
    room.type = 'text';
    room.maxLength = 5;
    room.placeholder = 'Mã 5 ký tự';
    Object.assign(room.style, {
      position: 'fixed',
      left: '24%',
      top: '122px',
      transform: 'translateX(-50%)',
      width: '140px',
      padding: '4px 8px',
      background: '#14101a',
      color: '#ffd35c',
      border: '1px solid #f2e8d0',
      textTransform: 'uppercase',
      fontSize: '14px',
      zIndex: '1000',
    });
    document.body.appendChild(room);
    this.roomInputEl = room;

    const chat = document.createElement('input');
    chat.type = 'text';
    chat.maxLength = 80;
    chat.placeholder = 'Kênh ngoài lề (Enter gửi)...';
    Object.assign(chat.style, {
      position: 'fixed',
      width: '360px',
      padding: '4px 8px',
      background: '#14101a',
      color: '#f2e8d0',
      border: '1px solid #716a73',
      fontSize: '13px',
      zIndex: '1000',
    });
    chat.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && chat.value.trim()) {
        this.sideChatLines.push(`Bạn: ${chat.value.trim()}`);
        if (this.sideChatLines.length > 4) this.sideChatLines.shift();
        chat.value = '';
        this.refreshUi();
      }
    });
    document.body.appendChild(chat);
    this.chatInputEl = chat;
    this.syncDomPositions();
  }

  private syncDomPositions(): void {
    const canvas = this.game.canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = rect.width / 960;
    const sy = rect.height / 540;
    if (this.roomInputEl) {
      this.roomInputEl.style.left = `${Math.round(rect.left + 150 * sx)}px`;
      this.roomInputEl.style.top = `${Math.round(rect.top + 124 * sy)}px`;
      this.roomInputEl.style.transform = 'none';
      this.roomInputEl.style.width = `${Math.max(110, Math.round(212 * sx))}px`;
    }
    if (this.chatInputEl) {
      this.chatInputEl.style.left = `${Math.round(rect.left + 498 * sx)}px`;
      this.chatInputEl.style.top = `${Math.round(rect.top + 472 * sy)}px`;
      this.chatInputEl.style.bottom = 'auto';
      this.chatInputEl.style.transform = 'none';
      this.chatInputEl.style.width = `${Math.max(200, Math.round(388 * sx))}px`;
    }
  }

  private destroyInputs(): void {
    this.roomInputEl?.remove();
    this.roomInputEl = null;
    this.chatInputEl?.remove();
    this.chatInputEl = null;
  }

  private refreshUi(): void {
    const lb = this.lobbyState;
    const peerLines = lb
      ? lb.peers.map((p) => `- ${p.name}${p.isHost ? ' [Chủ]' : ''} · ${p.leftExternalCall ? 'Đã rời gọi' : 'Còn gọi ngoài'}`)
      : ['- Chưa vào phòng nào.'];
    const roomLine = lb?.roomCode ? `Mã phòng: ${lb.roomCode}` : 'Mã phòng: —';
    const turnLine = shouldForceRelay() ? ' (TURN bắt buộc)' : '';
    this.infoText.setText(`${roomLine}${turnLine}\n${this.statusMsg}\nThành viên:\n${peerLines.join('\n')}`);

    this.reqText.setText(
      this.pendingRequests.length > 0
        ? `Xin vào: ${this.pendingRequests[0].name} (còn ${this.pendingRequests.length})`
        : 'Không có yêu cầu vào phòng.'
    );

    this.extBtnBg.setFillStyle(this.leftExternal ? 0x3b4d3e : 0x2e2836);
    this.extBtnTxt.setText(this.leftExternal ? 'Đã rời gọi ngoài [Xong]' : 'Xác nhận rời gọi ngoài');
    this.earsBtnTxt.setText(lb?.earsOn === false ? 'Tai lính: Thư thả' : 'Tai lính: Bật');
    this.modeBtnBg.setFillStyle(this.lobbyLevelId === 'full' ? 0x3b4d3e : 0x2c3a48);
    this.modeBtnTxt.setText(this.lobbyLevelId === 'full' ? 'Chế độ: Đầy đủ M2' : 'Chế độ: M1b (Ngày 28)');

    const canStart = this.peerSession?.currentRole === 'host' && Boolean(lb?.canStartMatch);
    this.startBtnBg.setFillStyle(canStart ? 0xb6472c : 0x4b4553);
    this.startBtnTxt.setText(
      canStart
        ? this.lobbyLevelId === 'full'
          ? 'Bắt đầu trận M2 (27–Đêm 30)'
          : 'Bắt đầu trận M1b'
        : 'Cần tất cả bấm Đã rời gọi ngoài'
    );

    if (this.sideChatLines.length > 0) {
      this.chatText.setText(this.sideChatLines.join('\n'));
    }
  }

  public override update(_time: number, delta: number): void {
    this.syncDomPositions();
    const typing = document.activeElement === this.roomInputEl || document.activeElement === this.chatInputEl;
    if (!typing) {
      const spd = 90 * (delta / 1000);
      if (this.cursors.A.isDown) this.playerDemoSprite.x = Math.max(500, this.playerDemoSprite.x - spd);
      if (this.cursors.D.isDown) this.playerDemoSprite.x = Math.min(880, this.playerDemoSprite.x + spd);
      if (this.cursors.W.isDown) this.playerDemoSprite.y = Math.max(116, this.playerDemoSprite.y - spd);
      if (this.cursors.S.isDown) this.playerDemoSprite.y = Math.min(280, this.playerDemoSprite.y + spd);
    }

    this.earCircleGfx.clear();
    if (!typing && this.keyH.isDown) {
      const rPx = earsRangeTiles('guard_post', 'V', 2, true) * TILE * 2;
      this.earCircleGfx.lineStyle(1, 0xf0b838, 0.75);
      this.earCircleGfx.strokeCircle(this.scarecrowSprite.x, this.scarecrowSprite.y, rPx);
    }

    this.voice.tick?.(delta, { pttHeld: true });
    const lv: VoiceLevel = this.voice.currentLevel();
    this.oilLampDemo.setFrame(lv === 0 ? 0 : lv);
    this.ringDemo.setFrame(1);

    if (this.scarecrowTurnCdMs > 0) this.scarecrowTurnCdMs = Math.max(0, this.scarecrowTurnCdMs - delta);
    if (this.scarecrowBubbleMs > 0) {
      this.scarecrowBubbleMs = Math.max(0, this.scarecrowBubbleMs - delta);
      if (this.scarecrowBubbleMs === 0) this.scarecrowBubble.setVisible(false);
    }
    if (lv > 0) {
      const dTiles = Math.hypot(this.playerDemoSprite.x - this.scarecrowSprite.x, this.playerDemoSprite.y - this.scarecrowSprite.y) / (TILE * 2);
      const heardRange = earsRangeTiles('scarecrow', 'V', lv, true);
      if (dTiles <= heardRange) {
        this.scarecrowBubble.setVisible(true).setText(lv === 1 ? '…' : lv === 2 ? '?' : '!');
        this.scarecrowBubbleMs = 1500;
        if (this.scarecrowTurnCdMs <= 0) {
          this.scarecrowTurnCdMs = 8000;
          this.scarecrowSprite.setFlipX(this.playerDemoSprite.x < this.scarecrowSprite.x);
        }
      }
    }
  }
}
