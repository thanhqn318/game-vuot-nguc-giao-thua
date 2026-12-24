import { ActorId } from '../sim/types';

export interface StoryDialogueLine {
  speaker: string;
  text: string;
}

/** Nội dung các manh mối M1 trong Sổ kế hoạch (story §4.1, §7.2.f, §10.4). */
export const STORY_CLUES: Record<string, { title: string; text: string }> = {
  clue_1: {
    title: 'Manh mối 1 (Bát cơm nhà ăn)',
    // T-056 #7: 86 → 74 ký tự, trùng từng chữ SUSPECT_INFO.tu_keo.clue1Text (tên nhà xe chỉ còn trên hình vẽ).
    // Chỉ UI đọc chuỗi này (t006Panels, m3Modals); sim chỉ lưu mã 'clue_1', nên không đổi hash replay M1.
    text: 'Biên nhận nhà xe: miễn tiền thuê tháng Chạp cho vợ Tư. Theo lời thầy Cai.',
  },
  clue_2: {
    title: 'Manh mối 2 (Nhịp bước W3)',
    text: 'Hai chặp, ba bước dồn nhanh. "Bước người kéo xe, tui nghe hoài ngoài chợ."',
  },
  ut_walk_tu_keo: {
    title: 'Quan sát của Út Rèn',
    text: 'Cái dáng đi này… Tư Kéo.',
  },
};

/** 6 cặp Trò chuyện ngày 28 (story §11, GDD §5.7): mỗi cặp 1 lần/ngày, mỗi nhân vật tối đa 1 lần/ngày. */
export const PAIR_TALKS_DAY28: Record<string, StoryDialogueLine[]> = {
  'hai_lo:ti_sao': [
    { speaker: 'Tí Sáo', text: 'Bánh tét o Lài gói ngon thiệt.' },
    { speaker: 'Chú Hai Lò', text: 'Ba mươi năm nay, Tết nào cũng một nồi. Năm ni nấu thiếu tau.' },
  ],
  'hai_lo:thay_khai': [
    { speaker: 'Chú Hai Lò', text: 'Thầy giáo viết chi mà bị bắt?' },
    { speaker: 'Thầy Khải', text: 'Viết chuyện xóm anh mất mùa mà vẫn phải nộp sưu.' },
    { speaker: 'Chú Hai Lò', text: '…Rứa thì viết đúng.' },
  ],
  'hai_lo:ut_ren': [
    { speaker: 'Út Rèn', text: 'Chú, nồi nước lá nấu xong thì để chỗ tui một nồi.' },
    { speaker: 'Chú Hai Lò', text: 'Để làm chi?' },
    { speaker: 'Út Rèn', text: 'Tắm. Tết mà chú.' },
  ],
  'ti_sao:ut_ren': [
    { speaker: 'Tí Sáo', text: 'Chị dạy con gõ "Ai" với.' },
    { speaker: 'Út Rèn', text: 'Ba tiếng ngắn. Như mình hỏi "ai đó, ai đó, ai đó".' },
  ],
  'thay_khai:ut_ren': [
    { speaker: 'Út Rèn', text: 'Anh Khải viết báo. Báo có cứu được làng tui không?' },
    { speaker: 'Thầy Khải', text: 'Không. Nhưng người ta sẽ biết. Biết là bắt đầu.' },
  ],
  'thay_khai:ti_sao': [
    { speaker: 'Thầy Khải', text: '(vạch xuống đất) Chữ này là "mạ".' },
    { speaker: 'Tí Sáo', text: 'Hai cái móc với cái mũ. Dễ ợt.' },
    { speaker: 'Thầy Khải', text: 'Viết thêm chữ "con" là thành thư.' },
  ],
};

export const PAIR_TALK_RULES = {
  ganBoGain: 5,
  displayMs: 9000,
  nearbyWarningText: 'Có người đứng gần',
  nearbyBlockedLog: 'Tư Kéo đang đứng gần cuộc trò chuyện (+20 Nghe lỏm).',
} as const;

/** Cảnh riêng Hai Lò 17:30 (story §7.2.d, GDD §7.4). */
export const HAI_LO_PRIVATE_SCENE = {
  triggerMinutes: 17 * 60 + 30, // 1050 (bath)
  publicBannerMs: 25000,
  publicBannerText: 'Chú Hai Lò đang bị gọi lên văn phòng nói chuyện riêng…',
  aiConfessBelowGanBo: 50,
  frames: [
    'CAI HỨA: Chú Hai ngồi đi. Tôi không hỏi chuyện rượu đâu.',
    'CAI HỨA: Sáng ni tôi thấy o Lài. Gánh nặng quá. Con Hến lớn rồi hỉ. Sáu tuổi?',
    'CAI HỨA: Ba tháng nữa chú về. Hoặc ba năm nữa. Tùy cái miệng chú.',
    'CAI HỨA: Mấy người trong buồng định làm chi đêm ba mươi? Đi đường mô?',
    'CAI HỨA: Chú nói, tôi rút án. Chú về ăn Tết, ngay mùng một.',
  ],
  khaiReply: 'HAI LÒ: "Đường mái. Ra tường biển. Lúc pháo nổ." — CAI HỨA: "Rứa là chú thương vợ con. Về buồng đi."',
  imReply: 'HAI LÒ: (nhìn xuống sàn, không nói) — CAI HỨA: "Chú nghĩ lại đi. Tết còn dài, mà ba năm còn dài hơn."',
  /**
   * T-063: `khaiReply`, `imReply` dài hơn 80 ký tự (100, 101). Bản tách 2 khung, cùng chữ, cùng ý,
   * cùng dạng tiền tố "TÊN: " như `frames` (bỏ ngoặc kép). Giao diện chuyển sang hai mảng này rồi mới bỏ hai chuỗi cũ.
   * Chỉ giao diện đọc (t006Panels), không ảnh hưởng hash replay M1.
   */
  khaiReplyFrames: [
    'HAI LÒ: Đường mái. Ra tường biển. Lúc pháo nổ.',
    'CAI HỨA: Rứa là chú thương vợ con. Về buồng đi.',
  ],
  imReplyFrames: [
    'HAI LÒ: (nhìn xuống sàn, không nói)',
    'CAI HỨA: Chú nghĩ lại đi. Tết còn dài, mà ba năm còn dài hơn.',
  ],
} as const;

/** Hội ý H3 rút gọn lúc 19:00 tối 28 (GDD §5.7, §13 M1, story §7.2.e). */
/**
 * T-024 (critic GDD 9.3): ngưỡng đo H3 ở M1a. Nếu số ván chọn a mà người nhận KHÔNG phải Út
 * vượt tỉ lệ này → cho phương án a một cái giá không phụ thuộc người nhận trước M2.
 */
export const H3_METRIC_RULES = {
  aNonUtShareMax: 0.7,
  /** Người nhận mà phương án a "có giá thật" (critic 9.3). */
  costlyConfessor: 'ut_ren' as const,
};

export const H3_RULES = {
  triggerMinutes: 19 * 60, // 1140
  minActorGapTiles: 3,
  introMs: 3000,
  swapWindowMs: 8000,
  deliberateSoloMs: 15000,
  deliberateOnlineMs: 30000,
  tiebreakMs: 1000,
  revealMs: 2000,
  confessGanBoGain: 15,
  imGanBoPenalty: -5,
  defaultInclination: {
    ti_sao: 'c',
    hai_lo: 'a',
    thay_khai: 'c', // GDD §13: M1 không có b nên khuynh hướng b quy về c
    ut_ren: 'a',
  } as Record<ActorId, 'a' | 'c'>,
  persuadeThreshold: {
    thay_khai: 50,
    ti_sao: 60,
    hai_lo: 60,
    ut_ren: 60,
  } as Record<ActorId, number>,
  caiHuaPrompt: 'CAI HỨA: Thuốc lào lậu trong buồng nam. Không ai nhận thì cả buồng mất cơm Tết.',
  aiThoughtPrefix: {
    ti_sao: 'Con nghiêng về ',
    hai_lo: 'Tau nghiêng về ',
    thay_khai: 'Tôi nghiêng về ',
    ut_ren: 'Tui nghiêng về ',
  } as Record<ActorId, string>,
  confessSpeech: {
    ti_sao: 'Tí: "Của con. Con hút thử."',
    hai_lo: 'Hai Lò: "Của tau. Ba chục năm rồi, bỏ không được."',
    thay_khai: 'Khải: "Của tôi."',
    ut_ren: 'Út: "Của tui. Ai cấm đàn bà hút thuốc lào?"',
  } as Record<ActorId, string>,
  caiHuaResultA: 'CAI HỨA: "Được. Sáng mai xuống hầm. Cả buồng cảm ơn mi đi."',
  caiHuaResultC: 'CAI HỨA: "Không ai hả. Được. Tao nhớ mặt từng đứa."',
} as const;

/** Mẫu dòng cho Màn "Sự thật" mini (T-007, story §13). */
export const TRUTH_SCREEN_M1 = {
  suspectNames: {
    tu_keo: 'Tư Kéo',
    do_luong: 'Ông Đồ Lương',
    nam_cuoi: 'Năm Cười',
  },
  haiLoKhai: 'Chú Hai Lò: Đã khai đường mái với Cai Hứa vì lo cho vợ con.',
  haiLoIm: 'Chú Hai Lò: Cai Hứa nhắc tên vợ con, chú không nói một chữ.',
  tiGuiThu: 'Tí Sáo: Đã gửi thư mật qua bánh tét ở buổi thăm 9:00.',
  tiChuaGui: 'Tí Sáo: Lá thư mật chưa gửi đi được trong buổi thăm.',
  utNhanRa: 'Út Rèn: Đã nhận ra dáng đi kéo xe của Tư Kéo.',
  utChuaNhan: 'Út Rèn: Chưa đứng đủ gần để nhận ra Tư Kéo.',
  chiDiemLo: 'Kẻ chỉ điểm là Tư Kéo — năm ngoái hắn đã dẫn lính vào Bến Than.',
  ngheLomLo: 'Nhóm đã để Tư Kéo nghe lỏm đủ 100% kế hoạch và lục chỗ giấu.',
  ngheLomAnToan: 'Tư Kéo chưa gom đủ chứng cứ nghe lỏm kế hoạch.',
} as const;
