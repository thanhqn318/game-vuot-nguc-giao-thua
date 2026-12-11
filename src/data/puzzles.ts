// Đã rà 12+ (kiểm tra độ phù hợp 12+ và chuẩn ký tự font-vn-18.json, không dùng <, >, mũi tên)

export interface KnockWord {
  word: string;
  pattern: string; // '.' short (<200ms), '-' long (>=350ms)
  unlockedAt: 'W2' | 'W3' | 'hai_lo_27' | 'ut_28';
}

export const KNOCK_WORDS: KnockWord[] = [
  { word: 'Có', pattern: '..', unlockedAt: 'W2' },
  { word: 'Không', pattern: '--', unlockedAt: 'W2' },
  { word: 'Đi', pattern: '.-', unlockedAt: 'W2' },
  { word: 'Đợi', pattern: '-.', unlockedAt: 'W2' },
  { word: 'Giờ', pattern: '-.-', unlockedAt: 'W3' },
  { word: 'Đêm', pattern: '---', unlockedAt: 'W3' },
  { word: 'Lính', pattern: '-..', unlockedAt: 'W3' },
  { word: 'Mái', pattern: '--.', unlockedAt: 'W3' },
  { word: 'Ai', pattern: '...', unlockedAt: 'ut_28' },
  { word: 'Đâu', pattern: '..-', unlockedAt: 'ut_28' },
  { word: 'Đồ', pattern: '.-.', unlockedAt: 'hai_lo_27' },
  { word: 'Bếp', pattern: '.--', unlockedAt: 'hai_lo_27' },
];

export const KNOCK_TIMING = {
  shortMaxMs: 200,
  longMinMs: 350,
  wordBreakMs: 700,
  sentenceBreakMs: 1500,
};

export const W3_CONFIRM_SEQUENCE = ['Lính', 'Không', 'Mái'] as const;

export const KNOCK_RULES = {
  hearStoneWallsMax: 1,
  ongCaAudioKey: 'cellar' as const,
  detuneMaxCents: 25,
  recentHistoryMax: 10,
} as const;

// Đã rà 12+
/** Kịch bản W3 lúc 20:00 tối 28 tại góc gõ buồng nam (story §10.4, GDD §5.5). */
export const W3_STORY = {
  unlockMinutes: 20 * 60, // 1200
  unlockedWords: ['Giờ', 'Đêm', 'Lính', 'Mái'] as const,
  part1Frames: [
    'Ông Cả: (gõ) Giờ · [12 tiếng đều] · Đêm. "Mười hai giờ đêm."',
    'Ông Cả: (gõ) Lính · Đi · Mái. "Lính trên mái đi xuống uống rượu mừng."',
    'Ông Cả: (gõ) Lính · Không · Mái. "Đổi gác chậm. Mái trống chừng mười phút."',
    'Ông Cả: "Tui không có chữ cho đèn. Coi chừng cái đèn pha. Gõ lại câu xác nhận đi."',
  ],
  part2Frames: [
    'Ông Cả: (gõ) Có. "Đi được thì đi. Đừng gõ chào tui. Tui nghe bước là biết."',
    'Ông Cả: (gõ) Ai · Đi · Đêm. "Có người đi ngang hầm ban đêm, lên văn phòng."',
    'Ông Cả: "Tui không thấy mặt. Tui nghe bước — ba nhịp ngắn, nhanh, liền nhau."',
    'Ông Cả: "Bước người kéo xe. Tui nghe hoài ngoài chợ. Ban ngày để ý coi ai đi như rứa."',
  ],
  /**
   * Manh mối 2: nhịp bước Ông Cả gõ lại sau câu xác nhận — khoảng cách (ms) sau mỗi tiếng gõ.
   * T-024: được đọc bởi `tryAdvanceW3Confirm` (gắn vào lượt gõ) và `buildKnockPlayback` (phát âm thanh).
   * T-030 G1 (GDD §5.5 "Nhịp bước"): Tư Kéo = 2 chu kỳ × 3 bước NGẮN (chỉ dùng mẫu ngắn), cách 180 ms
   * (nhanh hơn mọi từ — từ dùng 300 ms — nhưng mẫu ngắn tắt ~120 ms nên vẫn đếm được từng bước, không dính),
   * nghỉ 450 ms giữa 2 chu kỳ (= 2,5 × 180; < 700 ms ngắt từ → nghe là MỘT cụm). 6 tiếng: không trùng từ nào.
   */
  footstepTapDurationsMs: [180, 180, 450, 180, 180] as const,
  footstepPattern: '......',
  footstepLabel: 'nhịp bước ···  ··· (bước ngắn, nhanh, dồn)',
  /** T-024: bảng gõ hiện lần lượt 4 câu part1Frames, mỗi câu (ms); bấm vào chữ để sang câu sau. */
  subtitleFrameMs: 5000,
} as const;

/**
 * T-024 / T-030: nhịp phát lại tiếng gõ (ms, khởi phát → khởi phát) khi không có `tapGapsMs` riêng (GDD §5.5).
 * Mẫu âm: ngắn tắt ~120 ms (cellar 0,24 s kể cả vang), dài còn nghe tới ~440–480 ms (cellar 0,56 s).
 */
export const KNOCK_PLAYBACK = {
  /** Sau tiếng NGẮN: 300 ms → ~120–180 ms im lặng, hai tiếng tách rời. */
  shortGapMs: 300,
  /** Sau tiếng DÀI: 650 ms → tiếng ngân dài tắt hẳn (kể cả cellar 0,56 s) trước tiếng sau. Phải < wordBreakMs 700. */
  longGapMs: 650,
  /**
   * T-030 Q1: khoảng khởi phát giữa tiếng cuối của một từ và tiếng đầu của từ sau (trong cùng một câu,
   * `rawPattern` tách từ bằng dấu cách). Phải ≥ `KNOCK_TIMING.wordBreakMs`; ≈ 1,85 × longGapMs để nghe rõ là hết từ
   * (sau tiếng dài vẫn còn ~640 ms im lặng). Phải < `KNOCK_TIMING.sentenceBreakMs`.
   */
  wordGapMs: 1200,
  /**
   * T-030 Q1: khoảng khởi phát giữa hai câu — giữa hai lượt gõ liền nhau trong cùng một tick (vd Ông Cả gõ
   * 2–3 câu một lúc) hoặc dấu `/` trong `rawPattern`. Phải ≥ `KNOCK_TIMING.sentenceBreakMs`; = 2 × wordGapMs.
   */
  sentenceGapMs: 2400,
} as const;

// Đã rà 12+
/** Sự kiện Dạy gõ ngoài W2/W3 (GDD §5.5, story §7.1.c, §11). */
export const TEACH_KNOCK_EVENTS = {
  hai_lo_27: {
    id: 'hai_lo_27',
    teacher: 'Chú Hai Lò',
    location: 'Góc gõ buồng nam (tối 27)',
    unlockedWords: ['Bếp', 'Đồ'] as const,
    frames: [
      'Hai Lò: Ông Cả dạy bốn chữ. Tau thêm hai. Chữ của tau. (gõ · — —) "Bếp".',
      'Hai Lò: Ngắn, dài, ngắn là "Đồ". Có đồ thì gõ, đừng nói.',
      'Tí: Bếp với đồ. Chú dạy toàn chữ ăn được.',
    ],
  },
  ut_28: {
    id: 'ut_28',
    teacher: 'Út Rèn',
    location: 'Xưởng rèn (12:00-14:00 ngày 28)',
    unlockedWords: ['Ai', 'Đâu'] as const,
    frames: [
      'Tí: Chị dạy con gõ "Ai" với.',
      'Út: Ba tiếng ngắn. Như mình hỏi "ai đó, ai đó, ai đó".',
      'Út: Thêm một tiếng dài ở cuối (· · —) là "Đâu". Hỏi chỗ nào thì gõ.',
    ],
  },
} as const;

// Đã rà 12+
/** W1 — Vè người tù cũ trên tường buồng nam (story §10.1, §5, GDD §5.5). */
export const W1_STORY = {
  id: 'W1',
  title: 'Vè người tù cũ',
  earliestDay: 27,
  rewardItem: 'ledger_1',
  coverNote: 'Những người không về ăn Tết. — T.M.',
  verseLines: [
    'Tháng Chạp ai ở lại đây,',
    'Coi con không nước, vảy đầy trên vôi.',
    'Theo miệng nó, đếm ba hồi,',
    'Gạch nằm sát đất, ai ngồi lay ra.',
    'Trong đó cuốn sổ chưa nhòa,',
    'Ghi tên những người chết xa quê nhà.',
  ],
  answerHint: 'Tìm hình con cá khắc trên tường buồng nam; theo hướng miệng cá đếm 3 viên gạch sát nền.',
  hints: [
    'Con chi có vảy mà không cần nước?',
    'Tìm hình con cá khắc trên tường buồng nam.',
    'Miệng cá quay về đâu? Đếm ba viên gạch theo hướng đó, hàng dưới cùng.',
  ],
} as const;

// Đã rà 12+
/** W2 — Học mã gõ với Ông Cả Sóng ở hầm (story §10.3, GDD §5.5). */
export const W2_STORY = {
  id: 'W2',
  title: 'Học mã gõ',
  earliestDay: 27,
  unlockedWords: ['Có', 'Không', 'Đi', 'Đợi'] as const,
  expectedQuizAnswer: 'Đợi',
  frames: [
    'Ông Cả: (gõ · ·) Hai tiếng ngắn là "Có". Gõ lại tui nghe.',
    'Ông Cả: Được. Hai tiếng dài, chậm, là "Không". Gõ lại.',
    'Ông Cả: Ngắn rồi dài là "Đi". Gõ lại.',
    'Ông Cả: Dài rồi ngắn là "Đợi". Ngược với Đi. Gõ lại.',
    'Ông Cả: Giờ tui hỏi. Lính còn đứng ngoài hành lang. (gõ · —) "Đi?"',
    'Ông Cả: (gõ · ·) "Có." Giỏi. Tường đá không nghe được người. Nhưng nghe được tay.',
  ],
} as const;

// Đã rà 12+
/** W4 — Đố chữ của ngư dân trong bánh tét trả về sáng 29 (story §10.6, GDD §5.5). */
export const W4_STORY = {
  id: 'W4',
  title: 'Đố chữ của ngư dân',
  earliestDay: 29,
  unlockMinutes: 6 * 60, // 360
  verseLines: [
    'Mình tròn như cái nong phơi,',
    'Không đinh không ván mà bơi giữa dòng.',
    'Đêm ni tui nằm úp lòng,',
    'Phi lao cụt ngọn, phía không có đèn.',
    'Từ miếu đếm đủ ba phen,',
    'Ai mà đoán trúng thì quen đường về.',
  ],
  answerSummary: 'Cái thúng chai nằm úp dưới gốc phi lao cụt ngọn thứ ba tính từ miếu, phía khuất đèn pha.',
  correctSpotId: 'phi_lao_cut_3_khuat_den',
  spotLabels: [
    'Gốc phi lao cụt ngọn thứ 1 gần miếu',
    'Gốc phi lao cụt ngọn thứ 2 phía sáng đèn',
    'Gốc phi lao cụt ngọn thứ 3 phía khuất đèn pha',
    'Gốc phi lao cao gần mép nước',
    'Bụi dứa dại sau miếu nhỏ',
    'Gốc bàng già cạnh bến ghe',
  ],
  hints: [
    'Thứ chi tròn, nổi được, mà không đóng bằng ván?',
    'Trên bãi lạch có một cái miếu nhỏ và mấy cây phi lao.',
    'Đếm cây phi lao cụt ngọn từ miếu. Cây thứ ba. Phía tối.',
  ],
  backupNote: 'Bảy Thận mang mảnh giấy trong bánh tét về buồng lúc 21:00 ngày 29.',
} as const;

// Đã rà 12+
/** 2 câu đố gõ trong hầm biệt giam với Ông Cả Sóng (story §10.5, GDD §5.5). */
export const CELLAR_RIDDLES = {
  riddle1: {
    id: 'cellar_1',
    title: 'Người tù giỏi',
    answerWord: 'Đợi',
    frames: [
      'Ông Cả: (qua tường) Ai bên đó? … Mi hả. Tui đố một câu. Gõ mà trả lời.',
      'Ông Cả: Người tù giỏi nhất là người giỏi làm chi nhất?',
      'Ông Cả: (gõ · ·) "Có." Mười năm trong ni, tui học được mỗi chữ đó.',
    ],
    hints: [
      'Ông Cả ở hầm lâu nhất. Ông làm chi suốt ngày?',
      'Một trong bốn chữ đầu ông dạy.',
      'Dài rồi ngắn. Ngược với Đi.',
    ],
  },
  riddle2: {
    id: 'cellar_2',
    title: 'Khói lên',
    answerWord: 'Bếp',
    frames: [
      'Ông Cả: (gõ · · —) "Đâu?" — Lần ni tui hỏi chỗ. Trả lời bằng tay.',
      'Ông Cả: Chỗ mô trong lao, khói lên là cả buồng biết sắp có cơm?',
      'Ông Cả: (gõ · ·) "Có." Chú Hai dạy mi chữ đó hả. Người tốt.',
    ],
    hints: [
      'Ai nấu cơm cho cả lao?',
      'Chú Hai Lò dạy chữ này tối 27.',
      'Ngắn, dài, dài.',
    ],
  },
  wrongReply: 'Ông Cả: (gõ — —) "Không." Nghĩ lại rồi gõ lại đi.',
  rewards: {
    chiDiemLo: 'Ông Cả: "Hắn đi rồi. Ngủ đi, mai còn sức."',
    bothCluesFound: 'Ông Cả: "Mi biết đủ rồi. Giờ chỉ còn dám nói hay không."',
    clue1Lead: 'Ông Cả: Hồi chiều lính lục đồ một người ngoài hành lang. Tui nghe nó đọc.',
    clue1BySuspect: {
      tu_keo: 'Ông Cả: "Giấy nhà xe. Miễn tiền thuê xe cho vợ hắn. Theo lời thầy Cai."',
      do_luong: 'Ông Cả: "Tờ giấy hồng điều chép tên buồng nam. Chữ thảo. Ai trong lao viết thảo?"',
      nam_cuoi: 'Ông Cả: "Tờ giấy Cai ký: mùng hai Tết cho vợ con hắn vô thăm. Hắn mới có con."',
    },
  },
} as const;

export interface MainPuzzleText {
  id: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'P7' | 'P8' | 'P9' | 'P10';
  title: string;
  earliestDay: 27 | 28 | 29;
  roles: string;
  summary: string;
  lines: readonly string[];
  extraText?: Record<string, string>;
}

// Đã rà 12+
/** Dữ liệu lời mô tả, vè/thơ và thoại ngắn cho 10 câu đố chính P1–P10 (GDD §5.5, story §5, §7, §10.2). */
export const MAIN_PUZZLES: Record<MainPuzzleText['id'], MainPuzzleText> = {
  // Đã rà 12+
  P1: {
    id: 'P1',
    title: 'Dây thép kho xưởng',
    earliestDay: 27,
    roles: 'Tí Sáo và Chú Hai Lò',
    summary: 'Hai Lò đẩy thùng che ô thoáng kho xưởng, Tí Sáo chui vào lấy dây thép rồi chui ra.',
    lines: [
      'Hai Lò: "Thùng ni nặng, để chú đẩy che ô thoáng."',
      'Tí: "Có dây thép rồi. Giấu mau."',
    ],
  },
  // Đã rà 12+
  P2: {
    id: 'P2',
    title: 'Đá mài và cái dũa',
    earliestDay: 27,
    roles: 'Út Rèn và Thầy Khải',
    summary: 'Khải giữ chân gác bàn rèn 12 giây, Út Rèn lấy đá mài và rèn thành dũa với dây thép.',
    lines: [
      'Khải: "Để tôi nói chuyện với anh lính cho."',
      'Út: "Đủ răng rồi. Cất kỹ cái dũa."',
    ],
  },
  // Đã rà 12+
  P3: {
    id: 'P3',
    title: 'Khuôn sáp văn phòng',
    earliestDay: 28,
    roles: 'Chú Hai Lò và Tí Sáo',
    summary: '10:00-11:00 văn phòng trống: Hai Lò đặt nồi nước lá che gác hành lang, Tí chui ô thoáng ấn khuôn sáp.',
    lines: [
      'Hai Lò: "Nước lá bốc hơi rồi. Chui vô văn phòng đi mi."',
      'Tí: "In dấu chìa vô sáp rồi!"',
    ],
  },
  // Đã rà 12+
  P4: {
    id: 'P4',
    title: 'Chìa xưởng giờ búa',
    earliestDay: 28,
    roles: 'Út Rèn',
    summary: 'Trong giờ búa 12:00-14:00, Út Rèn dùng khuôn sáp và sắt vụn đúc chìa xưởng.',
    lines: [
      'Út: "Búa nện át tiếng rồi. Giữ lửa cho tui."',
      'Út: "Chìa xưởng đây. Thử khớp ngàm rồi."',
    ],
  },
  // Đã rà 12+
  P5: {
    id: 'P5',
    title: 'Bánh tét gửi Chín Lưới',
    earliestDay: 28,
    roles: 'Thầy Khải và Chú Hai Lò',
    summary: 'Khải soạn thư mật, Hai Lò gói vào bánh tét, gửi ra cho chú Chín Lưới ở buổi thăm 9:00-10:00.',
    lines: [
      'Hai Lò: (nhỏ) "Cái bánh tét có buộc dây đỏ… đưa cho thằng Chín Lưới. Đừng hỏi."',
      'O Lài: "Ừ. Tui không hỏi."',
    ],
    extraText: {
      notePoem: [
        'Ba mươi không có trăng soi,',
        'Giờ con chuột chạy, ra coi bãi bồi.',
        'Một mâm mà bốn người ngồi,',
        'Chú ơi nhớ úp thúng xuôi mé cồn.',
      ].join('\n'),
    },
  },
  // Đã rà 12+
  P6: {
    id: 'P6',
    title: 'Dây móc tường biển',
    earliestDay: 29,
    roles: 'Út Rèn và đồng đội',
    summary: 'Lấy dây phơi ở sân trong lúc giờ cơm hoặc tắm giặt, ghép với sắt vụn ở lò rèn thành dây móc.',
    lines: [
      'Út: "Dây phơi với sắt vụn. Buộc chắc mới xuống tường biển được."',
      'Út: "Dây móc xong rồi. Hơi nặng tay đó."',
    ],
  },
  // Đã rà 12+
  P7: {
    id: 'P7',
    title: 'Sổ Chạp phần 2 ở trạm xá',
    earliestDay: 28,
    roles: 'Tí Sáo (đêm) hoặc người đi khám (nếu tin bác sĩ Marchand)',
    summary: 'Lấy hộp thuốc cũ của bác sĩ Marchand dưới gầm giường trạm xá để thu hồi Sổ Chạp phần 2.',
    lines: [
      'Tí: "Hộp thuốc dưới gầm giường… Đây rồi, sổ ông Tám."',
      'Marchand: "Tôi giữ cái sổ đó. Một năm rồi. Tôi không biết… làm gì. Cầm đi."',
    ],
  },
  // Đã rà 12+
  P8: {
    id: 'P8',
    title: 'Sổ Chạp phần 3 trong tủ văn phòng',
    earliestDay: 29,
    roles: 'Út Rèn và Thầy Khải',
    summary: 'Vào văn phòng lúc trống thư ký hoặc Khải giữ chân thư ký, che gác hành lang, Út mở khóa ngăn dưới tủ.',
    lines: [
      'Khải: "Ngăn dưới cùng. Đừng đụng hai ngăn trên mất giờ."',
    ],
    extraText: {
      drawerTop: 'Sổ khẩu phần. Gạo ghi đủ. Bát thì không đủ.',
      drawerMiddle: 'Giấy tờ thuế, tiền lẻ. Không có sổ.',
      drawerBottom: 'Một xấp giấy chép tay. Nét chữ ông Tám.',
    },
  },
  // Đã rà 12+
  P9: {
    id: 'P9',
    title: 'Gói thuốc cho mạ Bảy Thận',
    earliestDay: 28,
    roles: 'Tí Sáo hoặc đồng đội',
    summary: 'Lấy thuốc ho ở trạm xá (hoặc từ bác sĩ Marchand) trao cho Bảy Thận khi không có lính khác thấy, trước 21:00 ngày 29.',
    lines: [
      'Tí / Khải: "Anh Thận. Thuốc ho. Của ông bác sĩ. Cho mạ anh."',
      'Bảy Thận: "Thuốc nớ… mạ tui uống được thiệt hả?"',
      'Bảy Thận: "Đêm ba mươi tui gác cổng phụ. Tui… hay ngó ra biển lắm."',
      'Bảy Thận: "Ngó lâu lắm. Không thấy chi sau lưng hết."',
    ],
    extraText: {
      backupP5Line: 'Bảy Thận: "Có chi nhắn ra xóm chài, đưa tui."',
    },
  },
  // Đã rà 12+
  P10: {
    id: 'P10',
    title: 'Con dấu khoai và giấy thông hành giả',
    earliestDay: 29,
    roles: 'Út Rèn và Thầy Khải',
    summary: 'Út xem tờ yết thị có dấu, khắc con dấu khoai ở nhà ăn rồi Khải đóng lên giấy bản thành giấy thông hành giả.',
    lines: [
      'Út: "Dấu tròn của Tòa Sứ. Nhớ nét rồi."',
      'Út: "Khoai luộc khắc cũng sắc ra trò."',
      'Khải: "Giấy thông hành giả. Đủ qua mắt chỗ tối."',
    ],
  },
};

