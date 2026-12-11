import Phaser from 'phaser';
import { CHARACTERS } from '../data/characters';
import { KNOCK_WORDS, W3_CONFIRM_SEQUENCE, W3_STORY } from '../data/puzzles';
import { H3_RULES, HAI_LO_PRIVATE_SCENE, STORY_CLUES } from '../data/storyM1';
import { SimSession } from '../sim/session';
import { controllerOf } from '../sim/state';
import { w3SubtitleIndex } from '../sim/knockSchedule';
import { canHearKnockEntry } from '../sim/storyEvents';
import { ActorId, GameState, PlayerId } from '../sim/types';
import { createVnText } from './bitmapFont';

interface BtnEntry {
  bg: Phaser.GameObjects.Rectangle;
  txt: Phaser.GameObjects.BitmapText;
  onClick: () => void;
}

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
  /** T-024: phụ đề W3 phần 1 — hiện lần lượt đủ 4 câu part1Frames (tự sang câu, bấm chữ để sang nhanh). */
  private sceneRef: Phaser.Scene;
  private w3SubStartMs = -1;
  private w3SubManual = 0;

  // Notebook / Clues overlay
  private noteBg: Phaser.GameObjects.Rectangle;
  private noteText: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene) {
    this.sceneRef = scene;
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
      if (this.w3SubStartMs >= 0) this.w3SubManual += 1;
    });

    const holdBtn = scene.add
      .rectangle(700, 362, 146, 22, 0x3b4d3e, 0.96)
      .setStrokeStyle(1, 0xf2e8d0)
      .setInteractive({ useHandCursor: true })
      .setDepth(55);
    const holdTxt = createVnText(scene, 700, 354, 'Giữ để gõ (. / —)', 0xf2e8d0).setOrigin(0.5, 0).setDepth(56);
    holdBtn.on('pointerdown', () => {
      this.knockTapStartMs = Date.now();
    });
    holdBtn.on('pointerup', () => {
      if (this.knockTapStartMs > 0) {
        const dur = Date.now() - this.knockTapStartMs;
        this.knockTapStartMs = 0;
        this.sessionRef?.enqueue({ type: 'knock_tap', playerId: this.localPlayerId, durationMs: dur });
      }
    });
    const flushBtn = makeButton(scene, 822, 362, 82, 22, 'Chốt từ', 0x2c3a48, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'knock_flush', playerId: this.localPlayerId });
    });
    this.knockW3Btn = makeButton(scene, 902, 362, 68, 22, 'W3 20h', 0xb6472c, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'w3_start', playerId: this.localPlayerId });
    });

    this.knockGroup = [this.knockBg, this.knockTitle, this.knockSubText, holdBtn, holdTxt, flushBtn.bg, flushBtn.txt];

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

    // 1. Pair talk
    const pt = state.activePairTalk;
    if (pt) {
      const linesText = pt.lines.map((l) => `${l.speaker}: ${l.text}`).join('\n');
      const warn = pt.eavesdropped ? ' [Bị nghe lỏm +20!]' : ' [Gắn bó +5]';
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
          : bubbles;
      this.h3Body.setVisible(true).setText(`${H3_RULES.caiHuaPrompt}\n${winText}\n${mySlotText} · ${myVoteText}`);

      const canSwap = myActor && !h3.swapUsed[myActor] && swapSec > 0;
      this.setBtnVisible(this.h3BtnSwapLeft, Boolean(canSwap));
      this.setBtnVisible(this.h3BtnSwapRight, Boolean(canSwap));
      const canVote = h3.phase === 'intro' || h3.phase === 'deliberate';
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
    if (knockOpen) {
      const buf = state.knockState.taps.map((t) => t.kind).join('') || '—';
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
      const w3Hint =
        inPart1
          ? `(${frameIdx + 1}/${frameCount}, bấm để sang câu) ${W3_STORY.part1Frames[frameIdx]}\nXác nhận ${W3_CONFIRM_SEQUENCE.join(' · ')} (${state.knockState.confirmBuffer.join(' · ') || '…'})`
          : state.puzzlesSolved.W3
            ? `${W3_STORY.part2Frames[2]} ${W3_STORY.part2Frames[3]}`
            : state.clockMinutes >= W3_STORY.unlockMinutes
              ? 'Bấm W3 20h hoặc E ở góc gõ để nghe Ông Cả.'
              : 'Nhấn từ đã học hoặc giữ để gõ (. / —).';

      const lastLines = state.knockState.recentWords
        .slice(-2)
        .map((e) => {
          const heard = !active || canHearKnockEntry(state, e, active.x, active.y);
          if (!heard) return '… (cách từ 2 tường đá, không nghe)';
          if (e.label) return `${e.sender === 'ong_ca' ? 'Ông Cả' : CHARACTERS[e.sender].name}: ${e.label}`;
          const shown = e.words.map((w) => (state.wordsLearned.includes(w) ? w : '?')).join(' · ');
          const name = e.sender === 'ong_ca' ? 'Ông Cả' : CHARACTERS[e.sender].name;
          return `${name}: ${shown}`;
        })
        .join('\n');

      this.knockSubText.setText(`Nhịp: ${buf} · ${w3Hint}\n${lastLines}`);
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
      const clueLines =
        state.cluesRead.length > 0
          ? state.cluesRead.map((id) => `- ${STORY_CLUES[id]?.text ?? id}`).join('\n')
          : '- Chưa có manh mối nào.';
      const logs = state.meetingLogs.length > 0 ? state.meetingLogs.join('\n') : 'Chưa họp H3.';
      this.noteText.setText(
        `Sổ kế hoạch [B] · Từ gõ: ${state.wordsLearned.length}/12\n${agenda}\n${status} · Nghe lỏm: ${Math.round(state.eavesdropMeter)}%\nManh mối:\n${clueLines}\nHội ý:\n${logs}`
      );
      const needH = Math.max(260, Math.round(this.noteText.height + 24));
      this.noteBg.setSize(440, needH).setPosition(236, 110 + needH / 2);
    }
  }
}
