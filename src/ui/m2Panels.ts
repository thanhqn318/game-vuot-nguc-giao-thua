import Phaser from 'phaser';
import { CHARACTERS } from '../data/characters';
import { FULL_DOCK_SPOTS } from '../data/levelsFull';
import { DAY30_MONTAGE_SEC } from '../data/schedule';
import { CONFRONT_STORY, DAY30_MONTAGE_LINES, H1_STORY, H5_STORY, SUSPECT_INFO } from '../data/storyFull';
import { findZoneAtPx, getLevel, tileCenterPx } from '../sim/level';
import { SimSession } from '../sim/session';
import { controllerOf } from '../sim/state';
import { ActorId, GameState, PlayerId, SuspectId } from '../sim/types';
import { createVnText } from './bitmapFont';

interface BtnEntry {
  bg: Phaser.GameObjects.Rectangle;
  txt: Phaser.GameObjects.BitmapText;
}

function makeBtn(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  color: number,
  textColor: number,
  onClick: () => void,
  depth = 55
): BtnEntry {
  const bg = scene.add
    .rectangle(x, y, w, h, color, 0.96)
    .setStrokeStyle(1, 0xf2e8d0)
    .setInteractive({ useHandCursor: true })
    .setDepth(depth)
    .setVisible(false);
  const txt = createVnText(scene, x, y - 8, label, textColor)
    .setOrigin(0.5, 0)
    .setDepth(depth + 1)
    .setVisible(false);
  bg.on('pointerdown', () => onClick());
  return { bg, txt };
}

function setBtn(btn: BtnEntry, vis: boolean, label?: string): void {
  btn.bg.setVisible(vis);
  btn.txt.setVisible(vis);
  if (label !== undefined) btn.txt.setText(label);
}

const SUSPECT_LIST: readonly SuspectId[] = ['tu_keo', 'do_luong', 'nam_cuoi'];

/**
 * Giao diện mở rộng cho bản Đầy đủ (M2):
 * - Hội ý H1 (Ngày 27), nhánh H3 (b: vạch mặt 3 nghi phạm), H5 (Đêm 30), Đối chất (Ngày 29).
 * - Ngày 30 nghỉ Tết montage, kỹ năng Thầy Khải, Bảy Thận, Xin khám Trạm xá 14:00, W1 (8 gạch) & W4 (6 gốc cây).
 * Chỉ dùng ký tự có trong font-vn-18.json (không dùng <, >, mũi tên).
 */
export class M2Panels {
  private sessionRef: SimSession | null = null;
  private localPlayerId: PlayerId = 'local';
  private activePicker: 'none' | 'khai_write' | 'fake_rumor' | 'w1' | 'w4' = 'none';

  // H1 & H5 Council box
  private councilBg: Phaser.GameObjects.Rectangle;
  private councilTitle: Phaser.GameObjects.BitmapText;
  private councilBody: Phaser.GameObjects.BitmapText;
  private councilBtns: BtnEntry[] = [];

  // H3 option b) 3 suspect buttons
  private h3SubButtons: BtnEntry[] = [];

  // Day 29 Confrontation box
  private confrontBg: Phaser.GameObjects.Rectangle;
  private confrontTitle: Phaser.GameObjects.BitmapText;
  private confrontBody: Phaser.GameObjects.BitmapText;
  private confrontBtnConfess: BtnEntry;
  private confrontBtnDeny: BtnEntry;

  // Day 30 Montage strip
  private montageBg: Phaser.GameObjects.Rectangle;
  private montageText: Phaser.GameObjects.BitmapText;

  // Dynamic M2 context strip + sub-picker buttons
  private ctxBtns: Array<{ entry: BtnEntry; onClick: () => void }> = [];
  private ctxHandlers: Array<() => void> = [];
  private pickerBg: Phaser.GameObjects.Rectangle;
  private pickerBtns: Array<{ entry: BtnEntry; onClick: () => void }> = [];
  private pickerHandlers: Array<() => void> = [];

  constructor(scene: Phaser.Scene) {
    // 1. Council box (H1 / H5)
    this.councilBg = scene.add
      .rectangle(480, 154, 680, 152, 0x14101a, 0.96)
      .setStrokeStyle(2, 0xf0b838)
      .setDepth(54)
      .setVisible(false);
    this.councilTitle = createVnText(scene, 156, 86, '', 0xffd35c, 648).setDepth(55).setVisible(false);
    this.councilBody = createVnText(scene, 156, 108, '', 0xf2e8d0, 648).setDepth(55).setVisible(false);
    const cx = [258, 480, 702];
    for (let i = 0; i < 3; i++) {
      const idx = i;
      this.councilBtns.push(
        makeBtn(scene, cx[i], 208, 206, 24, '', 0x2c3a48, 0xf2e8d0, () => {
          this.handleCouncilClick(idx);
        })
      );
    }

    // 2. H3 full option b) 3 suspect picks under T006 H3 panel
    SUSPECT_LIST.forEach((sid, idx) => {
      const x = 270 + idx * 210;
      this.h3SubButtons.push(
        makeBtn(scene, x, 238, 198, 22, `b) Vạch ${SUSPECT_INFO[sid].name}`, 0x3b2d4a, 0xffd35c, () => {
          this.sessionRef?.enqueue({
            type: 'h3_vote',
            playerId: this.localPlayerId,
            choice: 'b',
            suspectId: sid,
          });
        })
      );
    });

    // 3. Day 29 Confrontation
    this.confrontBg = scene.add
      .rectangle(480, 166, 620, 134, 0x14101a, 0.96)
      .setStrokeStyle(2, 0xf0b838)
      .setDepth(54)
      .setVisible(false);
    this.confrontTitle = createVnText(scene, 186, 106, '', 0xffd35c, 588).setDepth(55).setVisible(false);
    this.confrontBody = createVnText(scene, 186, 128, '', 0xf2e8d0, 588).setDepth(55).setVisible(false);
    this.confrontBtnConfess = makeBtn(scene, 370, 210, 210, 24, 'Thú nhận (hẹn 1:00)', 0xb6472c, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'confront_choice', playerId: this.localPlayerId, choice: 'confess' });
    });
    this.confrontBtnDeny = makeBtn(scene, 590, 210, 210, 24, 'Giữ im lặng', 0x2c3a48, 0xf2e8d0, () => {
      this.sessionRef?.enqueue({ type: 'confront_choice', playerId: this.localPlayerId, choice: 'deny' });
    });

    // 4. Day 30 montage card
    this.montageBg = scene.add
      .rectangle(480, 132, 680, 44, 0x1b2a4a, 0.94)
      .setStrokeStyle(1, 0xf0b838)
      .setDepth(50)
      .setVisible(false);
    this.montageText = createVnText(scene, 480, 122, '', 0xfff6d8, 650)
      .setOrigin(0.5, 0)
      .setDepth(51)
      .setVisible(false);

    // 5. Context strip & picker row
    this.pickerBg = scene.add
      .rectangle(480, 404, 620, 32, 0x14101a, 0.95)
      .setStrokeStyle(1, 0xf0b838)
      .setDepth(52)
      .setVisible(false);

    for (let i = 0; i < 4; i++) {
      const idx = i;
      this.ctxHandlers.push(() => undefined);
      const entry = makeBtn(scene, 200 + i * 186, 434, 178, 22, '', 0x2c3a48, 0xffd35c, () => {
        this.ctxHandlers[idx]?.();
      }, 52);
      this.ctxBtns.push({ entry, onClick: () => this.ctxHandlers[idx]?.() });
    }

    for (let i = 0; i < 8; i++) {
      const idx = i;
      this.pickerHandlers.push(() => undefined);
      const entry = makeBtn(scene, 210 + i * 76, 404, 70, 22, '', 0x2e2836, 0xf2e8d0, () => {
        this.pickerHandlers[idx]?.();
      }, 54);
      this.pickerBtns.push({ entry, onClick: () => this.pickerHandlers[idx]?.() });
    }
  }

  private councilMode: 'none' | 'h1' | 'h5' = 'none';

  private handleCouncilClick(idx: number): void {
    if (!this.sessionRef) return;
    if (this.councilMode === 'h1') {
      const ch = (['a', 'b', 'c'] as const)[idx];
      if (ch) this.sessionRef.enqueue({ type: 'h1_vote', playerId: this.localPlayerId, choice: ch });
    } else if (this.councilMode === 'h5') {
      const ch = (['a', 'b'] as const)[idx];
      if (ch) this.sessionRef.enqueue({ type: 'h5_vote', playerId: this.localPlayerId, choice: ch });
    }
  }

  public update(session: SimSession, localId: PlayerId, state: GameState): void {
    this.sessionRef = session;
    this.localPlayerId = localId;

    if (state.isM1) {
      this.hideAll();
      return;
    }

    const activeId = state.players[localId]?.actorId ?? null;
    const active = activeId ? state.actors[activeId] : null;

    // 1. H1 / H5 Council
    if (state.h1State.active) {
      this.councilMode = 'h1';
      const secLeft = Math.ceil(state.h1State.phaseTimerMs / 1000);
      const myVote = activeId ? state.h1State.votes[activeId] : undefined;
      const leans = (['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren'] as ActorId[])
        .filter((id) => controllerOf(state, id) === null && !state.actors[id].inCellar)
        .map((id) => `${CHARACTERS[id].name}:${H1_STORY.aiLeans[id].toUpperCase()}`)
        .join(' · ');
      this.councilBg.setVisible(true);
      this.councilTitle.setVisible(true).setText(`${H1_STORY.title} (${secLeft} s)`);
      this.councilBody
        .setVisible(true)
        .setText(
          `${H1_STORY.options.map((o) => o.label).join('\n')}\nÝ kiến: ${leans} · Phiếu bạn: ${myVote ? myVote.toUpperCase() : 'Chưa'}`
        );
      setBtn(this.councilBtns[0], true, 'a) Tin giả');
      setBtn(this.councilBtns[1], true, 'b) Giấu kín');
      setBtn(this.councilBtns[2], true, 'c) Bác sĩ Marchand');
    } else if (state.h5State.active) {
      this.councilMode = 'h5';
      const secLeft = Math.ceil(state.h5State.phaseTimerMs / 1000);
      const myVote = activeId ? state.h5State.votes[activeId] : undefined;
      this.councilBg.setVisible(true);
      this.councilTitle.setVisible(true).setText(`${H5_STORY.title} (${secLeft} s)`);
      this.councilBody
        .setVisible(true)
        .setText(
          `${H5_STORY.options.map((o) => o.label).join('\n')}\nPhiếu bạn: ${myVote ? myVote.toUpperCase() : 'Chưa'}`
        );
      setBtn(this.councilBtns[0], true, 'a) Chờ đủ người');
      setBtn(this.councilBtns[1], true, 'b) Đi trước');
      setBtn(this.councilBtns[2], false);
    } else {
      this.councilMode = 'none';
      this.councilBg.setVisible(false);
      this.councilTitle.setVisible(false);
      this.councilBody.setVisible(false);
      this.councilBtns.forEach((b) => setBtn(b, false));
    }

    // 2. H3 option b) 3 suspects
    const showH3Sub =
      state.h3State.active && (state.h3State.phase === 'intro' || state.h3State.phase === 'deliberate');
    this.h3SubButtons.forEach((b) => setBtn(b, showH3Sub));

    // 3. Day 29 Confrontation
    if (state.confrontation.active && state.confrontation.branch === 'A') {
      this.confrontBg.setVisible(true);
      this.confrontTitle.setVisible(true).setText(CONFRONT_STORY.title);
      this.confrontBody.setVisible(true).setText(CONFRONT_STORY.branchAPrompt);
      setBtn(this.confrontBtnConfess, true);
      setBtn(this.confrontBtnDeny, true);
    } else {
      this.confrontBg.setVisible(false);
      this.confrontTitle.setVisible(false);
      this.confrontBody.setVisible(false);
      setBtn(this.confrontBtnConfess, false);
      setBtn(this.confrontBtnDeny, false);
    }

    // 4. Day 30 Montage subtitle
    if (state.phase === 'day30_montage') {
      const idx = Math.min(
        DAY30_MONTAGE_LINES.length - 1,
        Math.floor((state.phaseElapsedMs / 1000) / (DAY30_MONTAGE_SEC / DAY30_MONTAGE_LINES.length))
      );
      this.montageBg.setVisible(true);
      this.montageText.setVisible(true).setText(DAY30_MONTAGE_LINES[idx]);
    } else {
      this.montageBg.setVisible(false);
      this.montageText.setVisible(false);
    }

    // 5. Quick context M2 buttons
    const actions: Array<{ label: string; handler: () => void }> = [];
    if (active && !active.inCellar && !active.caughtNight30 && !active.busyActionId) {
      // Khai skills
      if (active.id === 'thay_khai') {
        if (!state.khaiExplainUsedToday) {
          const mate = Object.values(state.actors).find(
            (m) => m.id !== 'thay_khai' && !m.inCellar && m.suspicion > 0 && Math.hypot(m.x - active.x, m.y - active.y) <= 48
          );
          if (mate) {
            actions.push({
              label: `Giải thích (${CHARACTERS[mate.id].name})`,
              handler: () => session.enqueue({ type: 'khai_explain', playerId: localId, targetActorId: mate.id }),
            });
          }
        }
        const zId = findZoneAtPx(getLevel(state.levelId), active.x, active.y)?.id;
        if (zId === 'buong_nam' || zId === 'nha_an') {
          actions.push({
            label: this.activePicker === 'khai_write' ? 'Đóng bảng viết' : 'Khải: Đọc và viết',
            handler: () => {
              this.activePicker = this.activePicker === 'khai_write' ? 'none' : 'khai_write';
            },
          });
        }
        if (state.flags.thu_tin_gia && !state.flags.chi_diem_lo && state.day <= 28) {
          const nearSus = state.enemies.find(
            (e) => e.kind === 'suspect' && Math.hypot(e.x - active.x, e.y - active.y) <= 36
          );
          if (nearSus?.suspectId) {
            const sid = nearSus.suspectId;
            actions.push({
              label: `Rải tin giả: ${SUSPECT_INFO[sid].name}`,
              handler: () => session.enqueue({ type: 'plant_fake_rumor', playerId: localId, suspectId: sid }),
            });
          }
        }
      }

      // Xin khám Trạm xá (14:00-15:00 ngày 28/29)
      if (
        state.day >= 28 &&
        state.day <= 29 &&
        state.phase === 'work_afternoon' &&
        state.clockMinutes >= 14 * 60 &&
        state.clockMinutes < 15 * 60 &&
        !state.clinicPassActorToday
      ) {
        actions.push({
          label: 'Xin khám Trạm xá (14h)',
          handler: () => session.enqueue({ type: 'request_clinic_visit', playerId: localId }),
        });
      }

      // Đối chất Ngày 29 >= 19:00
      if (
        state.day === 29 &&
        state.phase === 'evening' &&
        state.clockMinutes >= 19 * 60 &&
        !state.confrontation.triggered
      ) {
        const canConf =
          (state.flags.bep_khai && (state.actors.hai_lo.ganBo >= 60 || (state.signFishSeen && state.signWallSeen))) ||
          (!state.flags.bep_khai && state.actors.hai_lo.ganBo >= 60);
        if (canConf) {
          actions.push({
            label: 'Đối chất Hai Lò',
            handler: () => session.enqueue({ type: 'confront_start', playerId: localId }),
          });
        }
      }

      // Bảy Thận
      const bt = state.enemies.find((e) => e.kind === 'bay_than');
      if (bt && Math.hypot(bt.x - active.x, bt.y - active.y) <= 48) {
        if (active.storyItems.includes('medicine') && !state.flags.giup_bay_than) {
          actions.push({
            label: 'Đưa thuốc Bảy Thận',
            handler: () => session.enqueue({ type: 'bay_than_action', playerId: localId, op: 'give_medicine' }),
          });
        } else if (
          state.flags.giup_bay_than &&
          active.bag.some((it, i) => it === 'banh_tet' && active.bagPayloads[i] === 'p5_note')
        ) {
          actions.push({
            label: 'Gửi P5 dự phòng',
            handler: () => session.enqueue({ type: 'bay_than_action', playerId: localId, op: 'give_p5_backup' }),
          });
        }
      }

      // W1: gạch chân tường buồng nam (11,20)
      const wallPt = tileCenterPx({ x: 11, y: 20 });
      if (!state.w1Solved && Math.hypot(active.x - wallPt.x, active.y - wallPt.y) <= 48) {
        actions.push({
          label: this.activePicker === 'w1' ? 'Đóng gạch W1' : 'W1: Chọn gạch (1-8)',
          handler: () => {
            this.activePicker = this.activePicker === 'w1' ? 'none' : 'w1';
          },
        });
      }

      // W4: 6 gốc phi lao bãi lạch
      if (!state.w4Solved && (state.puzzlesSolved.P5 || state.w4UnlockedAtNight29)) {
        actions.push({
          label: this.activePicker === 'w4' ? 'Đóng W4' : 'W4: 6 gốc cây',
          handler: () => {
            this.activePicker = this.activePicker === 'w4' ? 'none' : 'w4';
          },
        });
      }
    } else {
      this.activePicker = 'none';
    }

    const totalCtx = Math.min(actions.length, this.ctxBtns.length);
    const centerCtx = 340;
    const startX = centerCtx - ((totalCtx - 1) * 186) / 2;
    this.ctxBtns.forEach((b, i) => {
      if (i < totalCtx) {
        this.ctxHandlers[i] = actions[i].handler;
        b.entry.bg.setPosition(startX + i * 186, 434);
        b.entry.txt.setPosition(startX + i * 186, 426);
        setBtn(b.entry, true, actions[i].label);
      } else {
        setBtn(b.entry, false);
      }
    });

    // 6. Picker bar (khai_write / w1 / w4)
    const pickerItems: Array<{ label: string; handler: () => void }> = [];
    if (this.activePicker === 'khai_write') {
      pickerItems.push(
        {
          label: 'Viết thư mạ',
          handler: () => {
            session.enqueue({ type: 'khai_write', playerId: localId, doc: 'letter' });
            this.activePicker = 'none';
          },
        },
        {
          label: 'Soạn thư P5',
          handler: () => {
            session.enqueue({ type: 'khai_write', playerId: localId, doc: 'p5_note' });
            this.activePicker = 'none';
          },
        },
        {
          label: 'Thông hành giả',
          handler: () => {
            session.enqueue({ type: 'khai_write', playerId: localId, doc: 'fake_pass' });
            this.activePicker = 'none';
          },
        }
      );
    } else if (this.activePicker === 'w1') {
      for (let g = 0; g < 8; g++) {
        const brickIndex = g;
        pickerItems.push({
          label: `Gạch ${g + 1}`,
          handler: () => {
            session.enqueue({ type: 'w1_guess_brick', playerId: localId, brickIndex });
          },
        });
      }
    } else if (this.activePicker === 'w4') {
      FULL_DOCK_SPOTS.forEach((sp) => {
        pickerItems.push({
          label: `Cây ${sp.index + 1}`,
          handler: () => {
            session.enqueue({ type: 'w4_guess_spot', playerId: localId, spotIndex: sp.index });
          },
        });
      });
    }

    if (pickerItems.length > 0) {
      const spanW = pickerItems.length > 4 ? 76 : 140;
      const btnW = pickerItems.length > 4 ? 70 : 128;
      const pCenter = pickerItems.length > 4 ? 360 : 340;
      const pStart = pCenter - ((pickerItems.length - 1) * spanW) / 2;
      this.pickerBg.setVisible(true).setPosition(pCenter, 404).setSize(pickerItems.length * spanW + 18, 32);
      this.pickerBtns.forEach((pb, i) => {
        if (i < pickerItems.length) {
          this.pickerHandlers[i] = pickerItems[i].handler;
          pb.entry.bg.setSize(btnW, 22).setPosition(pStart + i * spanW, 404);
          pb.entry.txt.setPosition(pStart + i * spanW, 396);
          setBtn(pb.entry, true, pickerItems[i].label);
        } else {
          setBtn(pb.entry, false);
        }
      });
    } else {
      this.pickerBg.setVisible(false);
      this.pickerBtns.forEach((pb) => setBtn(pb.entry, false));
    }
  }

  private hideAll(): void {
    this.councilBg.setVisible(false);
    this.councilTitle.setVisible(false);
    this.councilBody.setVisible(false);
    this.councilBtns.forEach((b) => setBtn(b, false));
    this.h3SubButtons.forEach((b) => setBtn(b, false));
    this.confrontBg.setVisible(false);
    this.confrontTitle.setVisible(false);
    this.confrontBody.setVisible(false);
    setBtn(this.confrontBtnConfess, false);
    setBtn(this.confrontBtnDeny, false);
    this.montageBg.setVisible(false);
    this.montageText.setVisible(false);
    this.pickerBg.setVisible(false);
    this.ctxBtns.forEach((b) => setBtn(b.entry, false));
    this.pickerBtns.forEach((b) => setBtn(b.entry, false));
  }
}
