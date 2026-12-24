import Phaser from 'phaser';
import { CHARACTERS } from '../data/characters';
import { ENDING_M2_STORIES, SUSPECT_INFO } from '../data/storyFull';
import { TRUTH_SCREEN_M1 } from '../data/storyM1';
import { EndingTruthPayload, PeerSession } from '../net';
import { countEscapedLedgers, evaluateFullEnding } from '../sim/night30Full';
import { SimSession } from '../sim/session';
import { recordNotebookProgress } from '../systems/storage';
import { createVnText } from '../ui/bitmapFont';
import { REGISTRY_ENDING_TRUTH, REGISTRY_PEER_SESSION, REGISTRY_SESSION } from './WorldScene';

/**
 * Màn "Sự thật" (hỗ trợ cả M1a/M1b mini lẫn bản Đầy đủ M2 KT1/KT2/KT4/KT5).
 * Không dùng <, >, mũi tên trong text (font-vn-18.json).
 */
export class EndingScene extends Phaser.Scene {
  private wavesSfx: Phaser.Sound.BaseSound | null = null;

  constructor() {
    super('EndingScene');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor(0x14101a);
    if (this.cache.audio.exists('sfx-waves_loop')) {
      this.wavesSfx = this.sound.add('sfx-waves_loop', { loop: true, volume: 0.35 });
      this.wavesSfx.play();
    }
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.wavesSfx) this.wavesSfx.stop();
    });

    this.add.rectangle(480, 270, 820, 456, 0x1b1822, 0.96).setStrokeStyle(2, 0xf2e8d0);

    const peerSession = this.registry.get(REGISTRY_PEER_SESSION) as PeerSession | undefined;
    const netTruth = this.registry.get(REGISTRY_ENDING_TRUTH) as EndingTruthPayload | undefined;
    const rawState = (this.registry.get(REGISTRY_SESSION) as SimSession | undefined)?.state ?? peerSession?.getLocalState() ?? undefined;
    const st = rawState && netTruth
      ? {
          ...rawState,
          chiDiemId: netTruth.chiDiemId,
          privateDialogHaiLo: netTruth.privateDialogHaiLo,
          flags: { ...netTruth.flags },
          h3Confessor: netTruth.h3Confessor,
          night30Outcome: netTruth.night30Outcome,
          night30EscapedActors: [...netTruth.night30EscapedActors],
          endingId: netTruth.endingId ?? rawState.endingId,
          eavesdropMeter: netTruth.eavesdropMeter ?? rawState.eavesdropMeter,
        }
      : rawState;

    const isFull = Boolean(st && !st.isM1);
    const fullEnding = st && isFull
      ? (st.endingId !== 'none' ? st.endingId : evaluateFullEnding(st))
      : 'none';

    if (st) {
      const endingTag = isFull
        ? fullEnding === 'KT1'
          ? 'KT1'
          : fullEnding === 'KT2'
            ? (st.night30EscapedActors.length >= 4 ? 'KT2_4' : 'KT2_stay')
            : fullEnding === 'KT5'
              ? 'KT5'
              : 'KT4'
        : st.night30Outcome === 'success'
          ? (st.night30EscapedActors.length >= 4 ? 'KT2_4' : 'KT2_stay')
          : 'KT4';
      recordNotebookProgress(st, endingTag);
    }

    const title = isFull
      ? fullEnding === 'KT1'
        ? ENDING_M2_STORIES.KT1.title
        : fullEnding === 'KT2'
          ? (st!.night30EscapedActors.length >= 4 ? ENDING_M2_STORIES.KT2_four.title : ENDING_M2_STORIES.KT2_partial.title)
          : fullEnding === 'KT5'
            ? ENDING_M2_STORIES.KT5.title
            : ENDING_M2_STORIES.KT4.title
      : st?.night30Outcome === 'success'
        ? 'THOÁT ĐÊM 30 THÀNH CÔNG — MÀN "SỰ THẬT" MINI'
        : st?.night30Outcome === 'alarm'
          ? 'BÁO ĐỘNG ĐÊM 30 — MÀN "SỰ THẬT" MINI'
          : st?.night30Outcome === 'timeout'
            ? 'HẾT GIỜ PHÁO ĐÊM 30 — MÀN "SỰ THẬT" MINI'
            : 'MÀN "SỰ THẬT" MINI (M1a)';

    const titleColor = isFull
      ? fullEnding === 'KT1'
        ? 0x9bd17b
        : fullEnding === 'KT2'
          ? 0xffd35c
          : 0xe23b2b
      : st?.night30Outcome === 'success'
        ? 0x9bd17b
        : st?.night30Outcome === 'alarm'
          ? 0xe23b2b
          : 0xffd35c;

    createVnText(this, 480, 62, title, titleColor, 760).setOrigin(0.5, 0);

    const buildM1Lines = (): string[] => {
      if (!st) return ['Không có dữ liệu ván chơi.', 'Bấm Enter hoặc nhấp để quay lại màn Tiêu đề.'];

      const escapedNames =
        st.night30EscapedActors.length > 0
          ? st.night30EscapedActors.map((id) => CHARACTERS[id].name).join(', ')
          : 'Chưa ai qua cửa sổ';
      const usedDull = st.actors.ut_ren.bag.includes('file_dull');
      const haiLoLine = st.flags.bep_khai ? TRUTH_SCREEN_M1.haiLoKhai : TRUTH_SCREEN_M1.haiLoIm;
      const tiLine = st.puzzlesSolved.P5 ? TRUTH_SCREEN_M1.tiGuiThu : TRUTH_SCREEN_M1.tiChuaGui;
      const utLine = st.utRecognizedSuspect ? TRUTH_SCREEN_M1.utNhanRa : TRUTH_SCREEN_M1.utChuaNhan;
      const eavLine = st.flags.lo_ke_hoach ? TRUTH_SCREEN_M1.ngheLomLo : TRUTH_SCREEN_M1.ngheLomAnToan;

      const missing: string[] = [];
      if (!st.puzzlesSolved.P3) missing.push('P3 (Khuôn sáp)');
      if (!st.puzzlesSolved.P4) missing.push('P4 (Chìa xưởng)');
      if (!st.puzzlesSolved.P5) missing.push('P5 (Thư bánh tét)');
      if (!st.puzzlesSolved.W3) missing.push('W3 (Gõ lộ trình)');
      const planLine =
        missing.length === 0
          ? 'Kế hoạch ngày 28: Đủ hết các mảnh M1 (P3, P4, P5, W3).'
          : `Mảnh chưa làm ở ngày 28: ${missing.join(', ')}.`;

      const h3Summary =
        st.h3Choice === 'a' && st.h3Confessor
          ? `Hội ý H3: ${CHARACTERS[st.h3Confessor].name} nhận tội thay cả buồng.`
          : st.h3Choice === 'c'
            ? 'Hội ý H3: Im lặng (Đêm 30 thêm gác T1).'
            : 'Hội ý H3: Chưa diễn ra.';

      return [
        `Người cầm chính: ${CHARACTERS[st.mainActor]?.name ?? st.mainActor} · Qua cửa sổ: ${escapedNames} · Dũa: ${usedDull ? 'Dũa cùn (40 s)' : 'Dũa thường (30 s)'}`,
        haiLoLine,
        tiLine,
        utLine,
        TRUTH_SCREEN_M1.chiDiemLo,
        eavLine,
        `${h3Summary} ${planLine}`,
        `Từ gõ đã học (${st.wordsLearned.length}/12): ${st.wordsLearned.join(' · ')}`,
      ];
    };

    const buildM2Lines = (): string[] => {
      if (!st) return [];
      const storyCard =
        fullEnding === 'KT1'
          ? ENDING_M2_STORIES.KT1
          : fullEnding === 'KT2'
            ? (st.night30EscapedActors.length >= 4 ? ENDING_M2_STORIES.KT2_four : ENDING_M2_STORIES.KT2_partial)
            : fullEnding === 'KT5'
              ? ENDING_M2_STORIES.KT5
              : ENDING_M2_STORIES.KT4;
      const escapedNames =
        st.night30EscapedActors.length > 0
          ? st.night30EscapedActors.map((id) => CHARACTERS[id].name).join(', ')
          : 'Không ai';
      const ledgers = countEscapedLedgers(st);
      const sus = SUSPECT_INFO[st.chiDiemId];
      const chiDiemLine = st.flags.chi_diem_lo
        ? `Kẻ chỉ điểm thật là ${sus.name} (đã vạch mặt kịp) — Động cơ: ${sus.truthMotive}`
        : `Kẻ chỉ điểm thật là ${sus.name} (chưa lộ: đã báo thêm lính K4!) — ${sus.truthMotive}`;

      const haiLoLine = !st.flags.bep_khai
        ? 'Hai Lò 17:30: Giữ im lặng trước Cai Hứa dù bị ép.'
        : st.flags.bep_thu_nhan
          ? 'Hai Lò 17:30: Khai đường mái nhưng đã thú nhận lúc đối chất (giờ giả 1:00).'
          : 'Hai Lò 17:30: Khai đường mái với Cai Hứa mà không nói ra!';

      const councilLine = `H1: ${st.h1State.winningChoice.toUpperCase()} · H3: ${st.h3Choice.toUpperCase()} · H5: ${st.h5State.winningChoice.toUpperCase()} · Nghe lỏm: ${Math.round(st.eavesdropMeter)}% (${st.flags.lo_ke_hoach ? 'Đã lộ' : 'An toàn'})`;

      const puzzleTags = (['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10'] as const).map(
        (k) => `${k}:${st.puzzlesSolved[k] ? 'Xong' : '-'}`
      );
      const wTags = `W1:${st.w1Solved ? 'Xong' : '-'} W2:${st.cellarRiddlesSolved >= 2 ? 'Xong' : `${st.cellarRiddlesSolved}/2`} W3:${st.puzzlesSolved.W3 ? 'Xong' : '-'} W4:${st.w4Solved ? 'Xong' : '-'}`;

      const kt1Missing: string[] = [];
      if (st.night30EscapedActors.length < 4) kt1Missing.push(`đủ 4 người thoát (${st.night30EscapedActors.length}/4)`);
      if (ledgers < 3) kt1Missing.push(`3 phần Sổ Chạp (${ledgers}/3)`);
      if (!st.flags.chi_diem_lo) kt1Missing.push('lộ kẻ chỉ điểm');
      if (st.flags.co_nguoi_bi_thuong) kt1Missing.push('không ai bị thương');

      const totalPlayers = Object.keys(st.players).length;
      const voiceActivePlayers = Object.values(st.players).filter((p) => p.totalVoiceActiveTicks > 0).length;

      return [
        `${storyCard.subtitle} ${storyCard.epilogue}`,
        `Lên thúng (${st.night30EscapedActors.length}/4): ${escapedNames} · Sổ Chạp mang ra: ${ledgers}/3`,
        chiDiemLine,
        haiLoLine,
        councilLine,
        `${puzzleTags.slice(0, 5).join(' · ')} | ${puzzleTags.slice(5).join(' · ')}`,
        `${wTags} · Từ gõ: ${st.wordsLearned.length}/12 · Ván này: ${voiceActivePlayers}/${totalPlayers} người nói bằng giọng trong game.`,
        kt1Missing.length === 0 ? 'Đủ toàn bộ điều kiện Kết thúc thật KT1!' : `Còn thiếu cho KT1: ${kt1Missing.join(', ')}.`,
      ];
    };

    const lines = isFull ? buildM2Lines() : buildM1Lines();
    lines.forEach((line, i) => {
      const obj = createVnText(this, 102, 100 + i * 42, line, i === 0 && isFull ? 0xffd35c : 0xf2e8d0, 756).setAlpha(i === 0 ? 1 : 0);
      if (i > 0) {
        this.time.delayedCall(i * 420, () => {
          if (obj.scene) obj.setAlpha(1);
        });
      }
    });

    createVnText(this, 480, 466, 'Bấm Enter hoặc nhấp chuột để quay lại Tiêu đề', 0xc4cfc8).setOrigin(0.5, 0);

    const goBack = () => {
      if (this.wavesSfx) this.wavesSfx.stop();
      peerSession?.destroy();
      this.registry.set(REGISTRY_PEER_SESSION, undefined);
      this.registry.set(REGISTRY_ENDING_TRUTH, undefined);
      this.scene.start('TitleScene');
    };
    this.input.keyboard!.once('keydown-ENTER', goBack);
    this.input.once('pointerdown', goBack);
  }
}
