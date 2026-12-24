import Phaser from 'phaser';
import { CHARACTERS } from '../data/characters';
import { KNOCK_HINTS } from '../data/knockInput';
import { KNOCK_WORDS, W3_CONFIRM_SEQUENCE, W3_STORY } from '../data/puzzles';
import { H3_RULES, HAI_LO_PRIVATE_SCENE, PAIR_TALK_RULES } from '../data/storyM1';
import { INFORMER_UI_TEXT } from '../data/suspicion';
import { getInformerView } from '../sim/full/informer';
import { SimSession } from '../sim/session';
import { controllerOf } from '../sim/state';
import { w3SubtitleIndex } from '../sim/knockSchedule';
import { canHearKnockEntry } from '../sim/storyEvents';
import { ActorId, GameState, PlayerId } from '../sim/types';
import { createVnText } from './bitmapFont';
import { informerClueLines, utClueLine } from './clueText';

/** Còn bỏ phiếu H3 được (phiếu còn kín). */
function canVoteNow(phase: GameState['h3State']['phase']): boolean {
  return phase === 'intro' || phase === 'deliberate';
}

interface BtnEntry {
  bg: Phaser.GameObjects.Rectangle;
  txt: Phaser.GameObjects.BitmapText;
  onClick: () => void;
}

/** T-030 Q3: bố cục dọc bàn gõ (px, khung 960×540). Đáy bảng tối đa ≈ 462, trên dải HUD 466. */
const KNOCK_BOARD_LAYOUT = {
  panelTop: 115,
  textTop: 146,
  textGap: 6,
  /** Mép trên lưới nút từ: mặc định 217 (như cũ), dời xuống khi chữ dài, không quá `gridTopMax`. */
  gridTopMin: 217,
  gridTopMax: 294,
  cols: 3,
  rowStep: 28,
  btnH: 22,
  /** Từ tâm hàng nút từ cuối tới tâm hàng điều khiển. */
  ctrlGap: 50,
  bottomPad: 12,
} as const;

/**
 * T-045: dải dòng HUD của hệ kẻ chỉ điểm (dòng riêng từng máy và dòng công khai). Nằm dưới chân nhân vật ở giữa màn hình,
 * trên khung Trò chuyện (y 348) — không đè bảng Hội ý (y 74–250).
 */
const NOTICE_LAYOUT = { x: 480, y: 308, padX: 10, padY: 5, maxWidth: 560 } as const;

function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  color: number,
  textColor: number,
  onClick: () => void
): BtnEntry {
  const bg = scene.add
    .rectangle(x, y, w, h, color, 0.96)
    .setStrokeStyle(1, 0xf2e8d0)
    .setInteractive({ useHandCursor: true })
    .setDepth(55);
  const txt = createVnText(scene, x, y - 8, label, textColor).setOrigin(0.5, 0).setDepth(56);
  bg.on('pointerdown', () => onClick());
  return { bg, txt, onClick };
}

/**
 * Các bảng phụ T-006 (Hội thoại cặp, Cảnh riêng Hai Lò 17:30, Hội ý H3, Bàn gõ 12 từ, Sổ manh mối).
 * Chỉ sử dụng ký tự có trong `font-vn-18.json` (không dùng `→`, `<`, `>`).
 */
export class T006Panels {
  private sessionRef: SimSession | null = null;
  private localPlayerId: PlayerId = 'local';

  // Pair talk card
  private pairBg: Phaser.GameObjects.Rectangle;
  private pairText: Phaser.GameObjects.BitmapText;

  // Hai Lo 17:30 modal & public banner
  private haiLoBannerBg: Phaser.GameObjects.Rectangle;
  private haiLoBannerText: Phaser.GameObjects.BitmapText;
  private haiLoModalBg: Phaser.GameObjects.Rectangle;
  private haiLoModalText: Phaser.GameObjects.BitmapText;
  private haiLoBtnKhai: BtnEntry;
  private haiLoBtnIm: BtnEntry;

  // H3 meeting overlay
  private h3Bg: Phaser.GameObjects.Rectangle;
  private h3Title: Phaser.GameObjects.BitmapText;
  private h3Body: Phaser.GameObjects.BitmapText;
  private h3BtnSwapLeft: BtnEntry;
  private h3BtnSwapRight: BtnEntry;
  private h3BtnVoteA: BtnEntry;
  private h3BtnVoteC: BtnEntry;

  // Knock board overlay (12 words)
  private knockGroup: Phaser.GameObjects.GameObject[] = [];
  private knockBg: Phaser.GameObjects.Rectangle;
  private knockTitle: Phaser.GameObjects.BitmapText;
  private knockSubText: Phaser.GameObjects.BitmapText;
  private knockTapStartMs = 0;
  private knockWordButtons: Array<{ word: string; btn: BtnEntry }> = [];
  private knockW3Btn: BtnEntry;
  /** T-030 Q3: hàng nút điều khiển (giữ để gõ / chốt từ / W3) — dời xuống theo chiều cao phụ đề. */
  private knockHoldBtn: Phaser.GameObjects.Rectangle;
  private knockHoldTxt: Phaser.GameObjects.BitmapText;
  private knockFlushBtn: BtnEntry;
  private knockLayoutTop = -1;
  /** T-024: phụ đề W3 phần 1 — hiện lần lượt đủ 4 câu part1Frames (tự sang câu, bấm chữ để sang nhanh). */
  private sceneRef: Phaser.Scene;
  private w3SubStartMs = -1;
  private w3SubManual = 0;
  /** T-045 #3: khung lời W3 phần 2 (theo kẻ thật) đang chiếu lần lượt; -1 = chưa. */
  private w3Part2StartMs = -1;

  // T-045: dòng HUD của hệ kẻ chỉ điểm
  private noticeBg: Phaser.GameObjects.Rectangle;
  private noticeText: Phaser.GameObjects.BitmapText;

  // Notebook / Clues overlay
  private noteBg: Phaser.GameObjects.Rectangle;
  private noteText: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene) {
    this.sceneRef = scene;
    this.noticeBg = scene.add
      .rectangle(NOTICE_LAYOUT.x, NOTICE_LAYOUT.y, 10, 10, 0x14101a, 0.92)
      .setStrokeStyle(1, 0xffd35c)
      .setDepth(57)
      .setVisible(false);
    this.noticeText = createVnText(scene, NOTICE_LAYOUT.x, NOTICE_LAYOUT.y, '', 0xffd35c, NOTICE_LAYOUT.maxWidth)
      .setOrigin(0.5, 0)
      .setDepth(58)
      .setVisible(false);

    // 1. Pair talk
    this.pairBg = scene.add
      .rectangle(480, 385, 560, 74, 0x14101a, 0.94)
      .setStrokeStyle(1, 0xffd35c)
      .setDepth(50)
      .setVisible(false);
    this.pairText = createVnText(scene, 212, 355, '', 0xf2e8d0, 536).setDepth(51).setVisible(false);

    // 2. Hai Lo 17:30 banner + modal
    this.haiLoBannerBg = scene.add
      .rectangle(480, 108, 520, 22, 0x14101a, 0.9)
      .setStrokeStyle(1, 0xf0b838)
      .setDepth(48)
      .setVisible(false);
    this.haiLoBannerText = createVnText(scene, 480, 100, '', 0xf0b838)
      .setOrigin(0.5, 0)
      .setDepth(49)
      .setVisible(false);

    this.haiLoModalBg = scene.add
      .rectangle(480, 260, 620, 220, 0x14101a, 0.96)
      .setStrokeStyle(2, 0xf0b838)
      .setDepth(54)
      .setVisible(false);
    this.haiLoModalText = createVnText(scene, 186, 165, '', 0xf2e8d0, 592).setDepth(55).setVisible(false);
    this.haiLoBtnKhai = makeButton(scene, 370, 342, 180, 24, 'Khai đường mái', 0xb6472c, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'hai_lo_choice', playerId: this.localPlayerId, choice: 'khai' });
    });
    this.haiLoBtnIm = makeButton(scene, 590, 342, 180, 24, 'Im lặng', 0x2c3a48, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'hai_lo_choice', playerId: this.localPlayerId, choice: 'im' });
    });

    // 3. H3 meeting overlay
    this.h3Bg = scene.add
      .rectangle(480, 148, 660, 148, 0x14101a, 0.95)
      .setStrokeStyle(2, 0xf0b838)
      .setDepth(54)
      .setVisible(false);
    this.h3Title = createVnText(scene, 164, 82, '', 0xffd35c, 632).setDepth(55).setVisible(false);
    this.h3Body = createVnText(scene, 164, 102, '', 0xf2e8d0, 632).setDepth(55).setVisible(false);
    this.h3BtnSwapLeft = makeButton(scene, 240, 200, 120, 22, 'Đổi trái', 0x2e2836, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'h3_swap', playerId: this.localPlayerId, dir: -1 });
    });
    this.h3BtnSwapRight = makeButton(scene, 370, 200, 120, 22, 'Đổi phải', 0x2e2836, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'h3_swap', playerId: this.localPlayerId, dir: 1 });
    });
    this.h3BtnVoteA = makeButton(scene, 540, 200, 130, 22, 'a) Nhận tội', 0x4c6b53, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'h3_vote', playerId: this.localPlayerId, choice: 'a' });
    });
    this.h3BtnVoteC = makeButton(scene, 690, 200, 130, 22, 'c) Im lặng', 0x8f3424, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'h3_vote', playerId: this.localPlayerId, choice: 'c' });
    });

    // 4. Knock board (12 words)
    this.knockBg = scene.add
      .rectangle(778, 250, 340, 270, 0x14101a, 0.95)
      .setStrokeStyle(1, 0xf0b838)
      .setDepth(54)
      .setVisible(false);
    this.knockTitle = createVnText(scene, 618, 124, 'Bàn gõ tường (12 từ) — [K] đóng', 0xffd35c)
      .setDepth(55)
      .setVisible(false);
    this.knockSubText = createVnText(scene, 618, 146, '', 0xf2e8d0, 316).setDepth(55).setVisible(false);
    this.knockSubText.setInteractive({ useHandCursor: true });
    this.knockSubText.on('pointerdown', () => {
      if (this.w3SubStartMs >= 0 || this.w3Part2StartMs >= 0) this.w3SubManual += 1;
    });

    const holdBtn = scene.add
      .rectangle(700, 362, 146, 22, 0x3b4d3e, 0.96)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true })
      .setDepth(55);
    const holdTxt = createVnText(scene, 700, 354, 'Giữ để gõ (. / —)', 0xf2e8d0).setOrigin(0.5, 0).setDepth(56);
    holdBtn.on('pointerdown', () => {
      this.knockTapStartMs = Date.now();
      // T-030: báo sim đang giữ phím → không ngắt từ giữa lúc giữ (ngắt từ chỉ tính im lặng).
      this.sessionRef?.enqueue({ type: 'knock_press', playerId: this.localPlayerId });
    });
    const release = (): void => {
      if (this.knockTapStartMs > 0) {
        const dur = Date.now() - this.knockTapStartMs;
        this.knockTapStartMs = 0;
        this.sessionRef?.enqueue({ type: 'knock_tap', playerId: this.localPlayerId, durationMs: dur });
      }
    };
    holdBtn.on('pointerup', release);
    // Nhả ngón ra ngoài nút / ngoài canvas vẫn tính là nhả (không để sim tưởng còn giữ).
    // InputPlugin tự gỡ listener khi scene shutdown.
    scene.input.on('pointerup', release);
    scene.input.on('pointerupoutside', release);
    const flushBtn = makeButton(scene, 822, 362, 82, 22, 'Chốt từ', 0x2c3a48, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'knock_flush', playerId: this.localPlayerId });
    });
    this.knockW3Btn = makeButton(scene, 902, 362, 68, 22, 'W3 20h', 0xb6472c, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'w3_start', playerId: this.localPlayerId });
    });

    this.knockGroup = [this.knockBg, this.knockTitle, this.knockSubText, holdBtn, holdTxt, flushBtn.bg, flushBtn.txt];
    this.knockHoldBtn = holdBtn;
    this.knockHoldTxt = holdTxt;
    this.knockFlushBtn = flushBtn;

    KNOCK_WORDS.forEach((kw, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = 668 + col * 110;
      const by = 228 + row * 28;
      const btn = makeButton(scene, bx, by, 102, 22, `${kw.word} ${kw.pattern}`, 0x2e2836, 0xf2e8d0, () => {
        this.sessionRef?.enqueue({ type: 'knock_tap', playerId: this.localPlayerId, quickWord: kw.word });
      });
      this.knockWordButtons.push({ word: kw.word, btn });
    });

    // 5. Notebook overlay
    this.noteBg = scene.add
      .rectangle(236, 250, 440, 280, 0x14101a, 0.95)
      .setStrokeStyle(1, 0xf2e8d0)
      .setDepth(54)
      .setVisible(false);
    this.noteText = createVnText(scene, 28, 120, '', 0xf2e8d0, 412).setDepth(55).setVisible(false);
  }

  /**
   * T-030 Q3: lưới nút từ luôn nằm DƯỚI khung chữ (phụ đề W3 + "Xác nhận…" + 2 dòng gõ gần đây);
   * hàng nút điều khiển và nền bảng dời theo. Chỉ đặt lại khi mép trên lưới đổi.
   */
  private layoutKnockBoard(textH: number): void {
    const L = KNOCK_BOARD_LAYOUT;
    const gridTop = Math.min(L.gridTopMax, Math.max(L.gridTopMin, L.textTop + textH + L.textGap));
    if (gridTop === this.knockLayoutTop) return;
    this.knockLayoutTop = gridTop;
    const row0 = gridTop + L.btnH / 2;
    const placeBtn = (b: BtnEntry, y: number) => {
      b.bg.setPosition(b.bg.x, y);
      b.txt.setPosition(b.txt.x, y - 8);
    };
    this.knockWordButtons.forEach((wb, idx) => placeBtn(wb.btn, row0 + Math.floor(idx / L.cols) * L.rowStep));
    const rows = Math.ceil(this.knockWordButtons.length / L.cols);
    const ctrlY = row0 + (rows - 1) * L.rowStep + L.ctrlGap;
    this.knockHoldBtn.setPosition(this.knockHoldBtn.x, ctrlY);
    this.knockHoldTxt.setPosition(this.knockHoldTxt.x, ctrlY - 8);
    placeBtn(this.knockFlushBtn, ctrlY);
    placeBtn(this.knockW3Btn, ctrlY);
    const h = ctrlY + L.btnH / 2 + L.bottomPad - L.panelTop;
    this.knockBg.setSize(this.knockBg.width, h).setPosition(this.knockBg.x, L.panelTop + h / 2);
  }

  /** T-045: dòng HUD đang hiện cho RIÊNG máy này (hàng đợi và thời gian do sim giữ). */
  private updateNotice(state: GameState, localId: PlayerId): void {
    const text = getInformerView(state, localId).notice;
    this.noticeBg.setVisible(Boolean(text));
    this.noticeText.setVisible(Boolean(text));
    if (!text || this.noticeText.text === text) return;
    this.noticeText.setText(text);
    const b = this.noticeText.getTextBounds(true).local;
    const w = 2 * Math.ceil(b.width / 2) + NOTICE_LAYOUT.padX * 2;
    const h = 2 * Math.ceil(b.height / 2) + NOTICE_LAYOUT.padY * 2;
    this.noticeText.setPosition(NOTICE_LAYOUT.x, NOTICE_LAYOUT.y);
    this.noticeBg.setSize(w, h).setPosition(NOTICE_LAYOUT.x, NOTICE_LAYOUT.y - NOTICE_LAYOUT.padY + h / 2);
  }

  private setBtnVisible(btn: BtnEntry, vis: boolean): void {
    btn.bg.setVisible(vis);
    btn.txt.setVisible(vis);
  }

  public update(
    session: SimSession,
    localId: PlayerId,
    state: GameState,
    knockOpen: boolean,
    notebookOpen: boolean
  ): void {
    this.sessionRef = session;
    this.localPlayerId = localId;
    this.updateNotice(state, localId);

    // 1. Pair talk
    const pt = state.activePairTalk;
    if (pt) {
      const linesText = pt.lines.map((l) => `${l.speaker}: ${l.text}`).join('\n');
      // T-045: bản full chỉ nói "Có người đứng gần" — nói bị nghe lỏm hay không là lộ người đứng gần có phải kẻ thật.
      const nearby = state.isM1 ? 'Bị nghe lỏm +20!' : PAIR_TALK_RULES.nearbyWarningText;
      const warn = pt.eavesdropped ? ` [${nearby}]` : ' [Gắn bó +5]';
      this.pairBg.setVisible(true);
      this.pairText.setVisible(true).setText(`${linesText}\n${warn}`);
    } else {
      this.pairBg.setVisible(false);
      this.pairText.setVisible(false);
    }

    // 2. Hai Lo 17:30 private modal + reply + public 25 s banner
    const hp = state.haiLoPrivate;
    const isHaiLoOwner = hp.modalOpen && hp.ownerPlayerId === localId;
    const isHaiLoReply = !hp.modalOpen && hp.ownerPlayerId === localId && hp.choice !== 'none' && hp.bannerRemainingMs > 21000;
    if (isHaiLoOwner) {
      const body = [
        'Cảnh riêng (17:30) — Văn phòng Cai Hứa',
        ...HAI_LO_PRIVATE_SCENE.frames,
      ].join('\n');
      this.haiLoModalBg.setVisible(true);
      this.haiLoModalText.setVisible(true).setText(body);
      this.setBtnVisible(this.haiLoBtnKhai, true);
      this.setBtnVisible(this.haiLoBtnIm, true);
    } else if (isHaiLoReply) {
      const replyLine = hp.choice === 'khai' ? HAI_LO_PRIVATE_SCENE.khaiReply : HAI_LO_PRIVATE_SCENE.imReply;
      this.haiLoModalBg.setVisible(true);
      this.haiLoModalText.setVisible(true).setText(`Cảnh riêng (17:30)\n${replyLine}`);
      this.setBtnVisible(this.haiLoBtnKhai, false);
      this.setBtnVisible(this.haiLoBtnIm, false);
    } else {
      this.haiLoModalBg.setVisible(false);
      this.haiLoModalText.setVisible(false);
      this.setBtnVisible(this.haiLoBtnKhai, false);
      this.setBtnVisible(this.haiLoBtnIm, false);
    }

    const showHaiLoBanner = hp.bannerRemainingMs > 0 && !isHaiLoOwner;
    this.haiLoBannerBg.setVisible(showHaiLoBanner);
    this.haiLoBannerText
      .setVisible(showHaiLoBanner)
      .setText(`${HAI_LO_PRIVATE_SCENE.publicBannerText} (${Math.ceil(hp.bannerRemainingMs / 1000)} s)`);

    // 3. H3 19:00 overlay
    const h3 = state.h3State;
    if (h3.active) {
      const secLeft = Math.ceil(h3.phaseTimerMs / 1000);
      const swapSec = Math.max(0, Math.ceil((H3_RULES.swapWindowMs - h3.elapsedMs) / 1000));
      const myActor = state.players[localId]?.actorId;
      const myVote = myActor ? h3.votes[myActor] : undefined;
      this.h3Bg.setVisible(true);
      this.h3Title
        .setVisible(true)
        .setText(`Hội ý H3 (19:00) · ${h3.phase} (${secLeft} s) · Đổi chỗ còn ${swapSec} s`);

      const bubbles = (Object.keys(state.actors) as ActorId[])
        .filter((id) => !state.actors[id].inCellar && controllerOf(state, id) === null)
        .map((id) => {
          const v = h3.aiVotes[id]?.choice ?? H3_RULES.defaultInclination[id];
          return `${H3_RULES.aiThoughtPrefix[id]}${v === 'a' ? 'a) Nhận' : 'c) Im'}`;
        })
        .join(' · ');

      const mySlotText = myActor ? `Vị trí hàng: ô ${h3.lineSlots[myActor] + 1}/13` : '';
      const myVoteText = myVote ? `Phiếu bạn: ${myVote.toUpperCase()}` : 'Chưa bỏ phiếu (chọn a hoặc c)';
      const winText =
        h3.winningChoice !== 'none'
          ? `Kết quả: ${h3.winningChoice.toUpperCase()}${h3.tieBrokenByMatch ? ' (bốc que diêm)' : ''}`
          : h3.phase === 'tiebreak'
            ? 'Hòa phiếu: bốc que diêm…'
            : bubbles;
      // T-045 #2 (c): online chỉ cho biết ai ĐÃ chọn, không nói chọn gì (máy khách nhận `votedActors`, chủ phòng tự tính).
      const votedIds = h3.votedActors ?? (Object.keys(h3.votes) as ActorId[]);
      const votedText =
        state.mode === 'online' && canVoteNow(h3.phase) && votedIds.length > 0
          ? ` · Đã chọn: ${votedIds.map((id) => CHARACTERS[id].name).join(', ')}`
          : '';
      this.h3Body
        .setVisible(true)
        .setText(`${H3_RULES.caiHuaPrompt}\n${winText}\n${mySlotText} · ${myVoteText}${votedText}`);

      const canSwap = myActor && !h3.swapUsed[myActor] && swapSec > 0;
      this.setBtnVisible(this.h3BtnSwapLeft, Boolean(canSwap));
      this.setBtnVisible(this.h3BtnSwapRight, Boolean(canSwap));
      const canVote = canVoteNow(h3.phase);
      this.setBtnVisible(this.h3BtnVoteA, canVote);
      this.setBtnVisible(this.h3BtnVoteC, canVote);
    } else {
      this.h3Bg.setVisible(false);
      this.h3Title.setVisible(false);
      this.h3Body.setVisible(false);
      this.setBtnVisible(this.h3BtnSwapLeft, false);
      this.setBtnVisible(this.h3BtnSwapRight, false);
      this.setBtnVisible(this.h3BtnVoteA, false);
      this.setBtnVisible(this.h3BtnVoteC, false);
    }

    // 4. Knock board (12 words + W3)
    const activeId = state.players[localId]?.actorId;
    const active = activeId ? state.actors[activeId] : null;
    for (const o of this.knockGroup) (o as Phaser.GameObjects.Rectangle).setVisible(knockOpen);
    if (!knockOpen && this.knockTapStartMs > 0) {
      // T-031: bàn đóng khi đang giữ nút "Giữ để gõ" → hủy cú giữ, không ghi tiếng gõ.
      this.knockTapStartMs = 0;
      this.sessionRef?.enqueue({ type: 'knock_cancel', playerId: this.localPlayerId });
    }
    if (knockOpen) {
      // T-032: chỉ hiện nhịp đang gõ dở của nhân vật mình (bộ đệm riêng từng người; `by` vắng = bản lưu cũ).
      let buf = '';
      for (const t of state.knockState.taps) if (t.by === undefined || t.by === activeId) buf += t.kind;
      if (buf === '') buf = '—';
      const inPart1 = state.knockState.w3Stage === 'part1_waiting_confirm';
      if (inPart1 && this.w3SubStartMs < 0) {
        this.w3SubStartMs = this.sceneRef.time.now;
        this.w3SubManual = 0;
      } else if (!inPart1) {
        this.w3SubStartMs = -1;
      }
      const frameCount = W3_STORY.part1Frames.length;
      const frameIdx = inPart1
        ? w3SubtitleIndex(this.sceneRef.time.now - this.w3SubStartMs, this.w3SubManual, frameCount, W3_STORY.subtitleFrameMs)
        : 0;
      // T-045 #3: bản full chiếu lần lượt các khung của KẺ THẬT (chỉ máy nghe được có khung); M1 giữ hai khung cố định.
      const part2 = !inPart1 && !state.isM1 && state.puzzlesSolved.W3 ? getInformerView(state, localId).w3Frames : undefined;
      if (part2 && this.w3Part2StartMs < 0) {
        this.w3Part2StartMs = this.sceneRef.time.now;
        this.w3SubManual = 0;
      } else if (!part2) {
        this.w3Part2StartMs = -1;
      }
      const part2Idx = part2
        ? w3SubtitleIndex(this.sceneRef.time.now - this.w3Part2StartMs, this.w3SubManual, part2.length, W3_STORY.subtitleFrameMs)
        : 0;
      const w3Hint =
        inPart1
          ? `(${frameIdx + 1}/${frameCount}, bấm để sang câu) ${W3_STORY.part1Frames[frameIdx]}\nXác nhận ${W3_CONFIRM_SEQUENCE.join(' · ')} (${state.knockState.confirmBuffer.join(' · ') || '…'})`
          : part2
            ? `(${part2Idx + 1}/${part2.length}, bấm để sang câu) ${part2[part2Idx]}`
          : state.puzzlesSolved.W3 && state.isM1
            ? `${W3_STORY.part2Frames[2]} ${W3_STORY.part2Frames[3]}`
            : state.clockMinutes >= W3_STORY.unlockMinutes && state.knockState.w3Stage === 'not_started'
              ? KNOCK_HINTS.boardW3Ready
              : KNOCK_HINTS.boardDefault;

      const lastLines = state.knockState.recentWords
        .slice(-2)
        .map((e) => {
          const heard = !active || canHearKnockEntry(state, e, active.x, active.y);
          if (!heard) return '… (cách từ 2 tường đá, không nghe)';
          if (e.label) return `${e.sender === 'ong_ca' ? 'Ông Cả' : CHARACTERS[e.sender].name}: ${e.label}`;
          const shown = e.words.map((w) => (state.wordsLearned.includes(w) ? w : '?')).join(' · ');
          const name = e.sender === 'ong_ca' ? 'Ông Cả' : CHARACTERS[e.sender].name;
          return `${name}: ${shown}${e.sentenceEnd ? ' /' : ''}`;
        })
        .join('\n');

      this.knockSubText.setText(`Nhịp: ${buf} · ${w3Hint}\n${lastLines}`);
      this.layoutKnockBoard(Math.ceil(this.knockSubText.getTextBounds(true).local.height));
      const isW3Confirm = state.knockState.w3Stage === 'part1_waiting_confirm';
      for (const wb of this.knockWordButtons) {
        const learned = state.wordsLearned.includes(wb.word);
        const w3Echo = isW3Confirm && (W3_CONFIRM_SEQUENCE as readonly string[]).includes(wb.word);
        const def = KNOCK_WORDS.find((k) => k.word === wb.word)!;
        wb.btn.bg.setFillStyle(w3Echo ? 0x5c4220 : learned ? 0x2e2836 : 0x1b1822, 0.96);
        wb.btn.txt.setText(learned || w3Echo ? `${wb.word} ${def.pattern}` : `? ${def.pattern}`);
        wb.btn.txt.setTint(w3Echo ? 0xffd35c : learned ? 0xf2e8d0 : 0x716a73);
        this.setBtnVisible(wb.btn, true);
      }
      this.setBtnVisible(this.knockW3Btn, state.clockMinutes >= W3_STORY.unlockMinutes && !state.puzzlesSolved.W3);
    } else {
      for (const wb of this.knockWordButtons) this.setBtnVisible(wb.btn, false);
      this.setBtnVisible(this.knockW3Btn, false);
    }

    // 5. Notebook / Clues
    this.noteBg.setVisible(notebookOpen);
    this.noteText.setVisible(notebookOpen);
    if (notebookOpen) {
      const status = `P3:${state.puzzlesSolved.P3 ? 'Xong' : '-'} · P4:${state.puzzlesSolved.P4 ? 'Xong' : '-'} · P5:${state.puzzlesSolved.P5 ? 'Xong' : '-'} · W3:${state.puzzlesSolved.W3 ? 'Xong' : '-'}`;
      const agenda = 'Việc hôm nay: 9h Thăm (P5) · 10h VP (P3) · 11h Cơm (Manh mối) · 12-14h Rèn (P4) · 20h Gõ (W3)';
      const clues = informerClueLines(state, localId);
      const utLine = utClueLine(state, localId);
      if (utLine) clues.push(`${INFORMER_UI_TEXT.utClueTitle}: ${utLine}`);
      const clueLines = clues.length > 0 ? clues.map((c) => `- ${c}`).join('\n') : `- ${INFORMER_UI_TEXT.noClue}`;
      const logs = state.meetingLogs.length > 0 ? state.meetingLogs.join('\n') : 'Chưa họp H3.';
      this.noteText.setText(
        `Sổ kế hoạch [B] · Từ gõ: ${state.wordsLearned.length}/12\n${agenda}\n${status}\nManh mối:\n${clueLines}\nHội ý:\n${logs}`
      );
      const needH = Math.max(260, Math.round(this.noteText.height + 24));
      this.noteBg.setSize(440, needH).setPosition(236, 110 + needH / 2);
    }
  }
}
