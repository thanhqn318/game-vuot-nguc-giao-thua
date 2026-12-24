// Đã rà 12+ (không dùng <, >, mũi tên để tương thích font-vn-18.json)
import { ActorId, SuspectId } from '../sim/types';
import { W3_STORY } from './puzzles';
import type { StoryDialogueLine } from './storyM1';

/**
 * Quy ước chữ của file này (T-056, story.md §0):
 * - Khung thoại ≤ 80 ký tự, ≤ 2 dòng. Bong bóng đêm 30 ≤ 40 ký tự (story §8). Chỉ dùng ký tự có trong `font-vn-18`.
 * - Khung cảnh dạng `{ speaker, text }`. `speaker: ''` = dòng kể (chú thích cảnh): hiện như chữ dẫn, không có tên người nói.
 * - `[...]` trong chuỗi là chỗ code điền vào, KHÔNG để lọt ra màn hình:
 *   `[tên]` tên gọi (xem CALL_NAMES / TRUTH_SCREEN_FULL.shortNames), `[chỗ]`, `[đồ]`, `[n]` số, `[ngày]`, `[nơi]`,
 *   `[số]` số đếm bằng chữ (một, hai, ba), `[người đi]`, `[người ở lại]` danh sách tên ngắn nối bằng ", " và " và ".
 *   Chỗ điền đứng đầu câu thì viết hoa chữ cái đầu.
 * - Chuỗi theo nghi phạm / theo nhân vật được ghép sẵn (không cần điền tên) khi làm được.
 */

/**
 * T-044: MỘT nguồn cho mọi chữ và nhịp bước của 3 nghi phạm (story §4, §10.4, §10.5, §13; GDD §5.5 "Nhịp bước").
 * Mọi chuỗi ≤ 80 ký tự, đã rà 12+, không có ký tự ngoài phông.
 * - Chuỗi "bong bóng" (hiện trên đầu nhân vật): không có tiền tố tên người nói.
 * - Chuỗi hiện ở bảng/khung thoại (H3, Ông Cả): có tiền tố tên người nói.
 * - `tu_keo` đọc thẳng nhịp, nhãn và 2 khung lời Ông Cả từ `W3_STORY` (M1) để giữ nguyên từng byte, nên 4 replay vàng M1 giữ hash.
 * - T-056 thêm 8 trường cuối (D3, D17, đêm 30, bẫy tin giả, "Sự thật"). Chưa nối vào code.
 */
export interface SuspectInfo {
  /** Tên hiển thị (giữ nguyên: đã nằm trong log/meetingLogs của sim). */
  name: string;
  /** Nghề + lý do vào tù công khai (Bảng kế hoạch, tab nghi phạm). */
  publicNote: string;
  /** Động cơ nếu là kẻ chỉ điểm, bản đủ ý (story §4). */
  motive: string;
  /** Động cơ một câu cho màn "Sự thật" (story §13). */
  truthMotive: string;
  /** Mô tả ngắn nhịp bước, chữ thường. */
  rhythmDesc: string;
  /** Mẫu nhịp bước cho `rawPattern`: '.' ngắn, '-' dài (phát bằng mẫu dài `knock_cellar_long`, D1). */
  footstepPattern: string;
  /** Khoảng (ms) SAU mỗi tiếng, n - 1 phần tử, đúng bảng GDD §5.5. Đưa vào `tapGapsMs`. */
  tapDurationsMs: readonly number[];
  /** Nhãn phụ đề khi Ông Cả gõ nhịp bước (thay cho "?"). */
  footstepLabel: string;
  /** Manh mối 1 — mảnh giấy dưới bát, giờ cơm 28. Chỉ có bản này (đã bỏ `clue1BySuspect`). */
  clue1Text: string;
  /** Manh mối 2 — dòng ghi vào Bảng kế hoạch sau W3. */
  clue2Text: string;
  /**
   * W3 phần 2: 2 khung lời Ông Cả quanh nhịp bước. [0] trước khi gõ nhịp, [1] sau cùng.
   * Đứng sau `W3_STORY.part2Frames[0..1]` (Có…, Ai · Đi · Đêm…). Tư Kéo = đúng `part2Frames[2..3]` của M1.
   */
  ongCaGaitFrames: readonly [string, string];
  /** [M2] Khung chen giữa ongCaGaitFrames[0] và [1], ngay sau khi phát nhịp bước: dạy "bước chân không phải chữ" (story §10.4.a). */
  ongCaNotAWordFrame: string;
  /** Ông Cả kể lại manh mối 1 ở hầm biệt giam (story §10.5, khung 6). Đi sau `CELLAR_RIDDLES.rewards.clue1Lead`. */
  ongCaClue1Line: string;
  /** Dòng của Út khi nhận ra (chỉ trên máy của Út, D4). */
  utWalkText: string;
  /** H3 vạch ĐÚNG: lời nhân vật vạch mặt. */
  h3AccuseText: string;
  /** H3 vạch SAI: lời nhân vật vạch mặt (người này vô tội). */
  h3WrongAccuseText: string;
  /** H3 vạch đúng: câu thú nhận của kẻ chỉ điểm. */
  h3GuiltyReply: string;
  /** H3 vạch sai: câu của người bị oan. */
  h3InnocentReply: string;
  /** Bong bóng của người VÔ TỘI sau khi kẻ thật lộ (`chi_diem_lo`). */
  afterRevealLine: string;
  /** Bong bóng khi bị Khải Ăn nói giữ chân: [bắt đầu, kết thúc]. */
  stalledLines: readonly [string, string];
  /** Bong bóng khi nghe bẫy tin giả (`thu_tin_gia`, 7.2.b). Giống nhau dù vô tội hay là kẻ thật. */
  fakeTipReply: string;
  /** Bong bóng thường ngày, dùng chung cả khi vô tội lẫn khi là kẻ thật: [cửa miệng, đời thường, đáng ngờ vô hại]. */
  idleLines: readonly [string, string, string];
  /** D3: dòng khi kẻ thật rời lộ trình đi báo. Chỉ hiện trên máy có hắn trong khung camera lúc hắn bắt đầu đi. */
  reportWalkText: string;
  /** D17: hoạt cảnh 3 s sau lật phiếu H3 khi `chi_diem_lo` (rồi hắn rời bản đồ). */
  ledAwayText: string;
  /** Đêm 30, 23:40 (`lo_ke_hoach && !chi_diem_lo`), story §4.4. ≤ 40 ký tự. Sau đó: NPC_LINES_M2.guardNight30.reinforce. */
  night30EarlyReportText: string;
  /** Đêm 30, 0:05 (`!chi_diem_lo`, chưa báo lúc 23:40), story §4.4. ≤ 40 ký tự. Sau đó: NPC_LINES_M2.guardNight30.reinforce. */
  night30AlarmRunText: string;
  /** Bẫy tin giả (story §7.2.b): câu Khải kể riêng cho người này (giữ E 4000 ms). */
  khaiFakeTipLine: string;
  /** 19:00 ngày 28: lính hô khi lục đúng chỗ giả của người này, rồi FAKE_TIP_STORY.guardSearchEmpty. */
  guardSearchShout: string;
  /** Màn "Sự thật" (story §13): "Kẻ chỉ điểm là [tên]. [động cơ]." ghép sẵn. */
  truthRevealLine: string;
  /** Màn "Sự thật" (story §13): dòng Bến Than, theo vai của người này năm ngoái (story §4). */
  truthBenThanLine: string;
}

export const SUSPECT_INFO: Record<SuspectId, SuspectInfo> = {
  tu_keo: {
    name: 'Tư Kéo',
    publicNote: 'Phu kéo xe. Bị bắt vì đánh nhau với chủ nhà xe quỵt tiền.',
    motive: 'Vợ thuê lại xe kéo nuôi con. Cai Hứa xóa nợ thuê xe tháng Chạp nếu Tư báo tin.',
    truthMotive: 'Cai Hứa xóa nợ thuê xe cho vợ hắn.',
    rhythmDesc: 'hai chặp, ba bước dồn nhanh',
    // M1: đọc thẳng W3_STORY ('......', 180/180/450/180/180, nhãn cũ). Không đổi byte nào.
    footstepPattern: W3_STORY.footstepPattern,
    tapDurationsMs: W3_STORY.footstepTapDurationsMs,
    footstepLabel: W3_STORY.footstepLabel,
    clue1Text: 'Biên nhận nhà xe: miễn tiền thuê tháng Chạp cho vợ Tư. Theo lời thầy Cai.',
    clue2Text: 'Hai chặp, ba bước dồn nhanh. "Bước người kéo xe, tui nghe hoài ngoài chợ."',
    ongCaGaitFrames: [W3_STORY.part2Frames[2], W3_STORY.part2Frames[3]],
    ongCaNotAWordFrame: 'Ông Cả: "Nghe như chữ Ai gõ vội. Mà liền một hơi, là chân người đó."',
    ongCaClue1Line: 'Ông Cả: "Giấy nhà xe. Miễn tiền thuê xe cho vợ hắn. Theo lời thầy Cai."',
    utWalkText: 'Cái dáng đi này… Tư Kéo.',
    h3AccuseText: 'Không phải tụi tui. Người hay lên văn phòng đêm là Tư Kéo.',
    h3WrongAccuseText: 'Người hay lảng vảng lên văn phòng đêm là Tư Kéo.',
    h3GuiltyReply: 'Tư Kéo: "Vợ con tui… cũng phải ăn Tết chớ."',
    h3InnocentReply: 'Tư Kéo: "Tui đánh người thì có. Bán người thì không. Nhớ đó."',
    afterRevealLine: 'Té ra là hắn. Làm hại anh em mình nhìn nhau dè chừng.',
    stalledLines: ['Thầy giáo muốn hỏi chi? Tui mỏi chân lắm rồi.', 'Thôi, tui đi chỗ khác.'],
    fakeTipReply: 'Rứa hả? Chỗ đó… tui không rành đâu, thầy giữ kỹ nghe.',
    idleLines: [
      'Đời phu xe, chạy hoài mà không tới đâu.',
      'Cơm lao ngày mô cũng nguội. Kéo xe ngoài chợ còn ấm người hơn.',
      'Tui đi lên văn phòng xin thêm chăn. Lạnh quá.',
    ],
    reportWalkText: 'Tư Kéo đi về phía văn phòng.',
    ledAwayText: 'Lính dẫn Tư Kéo đi.',
    night30EarlyReportText: 'Tư Kéo trở dậy, đi về phía văn phòng.',
    night30AlarmRunText: 'Tư Kéo chạy ra sân, la lên.',
    khaiFakeTipLine: 'Anh em giấu cái dũa dưới chum nước nhà ăn. Đừng nói ai hè.',
    guardSearchShout: 'Lục chum nước!',
    truthRevealLine: 'Kẻ chỉ điểm là Tư Kéo. Cai Hứa xóa nợ thuê xe cho vợ hắn.',
    truthBenThanLine: 'Năm ngoái, chính hắn dẫn lính đi tắt vào làng Bến Than.',
  },
  do_luong: {
    name: 'Ông Đồ Lương',
    publicNote: 'Thầy đồ già. Viết câu đối Tết, bị khép tội "xúc phạm nhà nước".',
    motive: 'Ho lâu ngày, sợ chết trong lao. Cai Hứa hứa thả ông về trước rằm tháng Giêng.',
    truthMotive: 'Ông chỉ muốn được chết ở nhà.',
    rhythmDesc: 'chân-gậy, nghỉ lâu, chân-gậy',
    // GDD §5.5: `·· ··` — 4 tiếng ngắn, cặp chân-gậy cách 150 ms, nghỉ 520 ms.
    footstepPattern: '....',
    tapDurationsMs: [150, 520, 150],
    footstepLabel: 'nhịp bước: chân-gậy · nghỉ lâu · chân-gậy',
    clue1Text: 'Giấy hồng điều cắt dở. Mặt sau chép tên mấy người buồng nam, nét chữ thảo.',
    clue2Text: 'Chân-gậy, nghỉ lâu, chân-gậy. "Một bước chân, một tiếng gậy. Người già như tui."',
    ongCaGaitFrames: [
      'Ông Cả: "Tui không thấy mặt. Tui nghe bước — chân-gậy, nghỉ lâu, chân-gậy."',
      'Ông Cả: "Một bước chân, một tiếng gậy. Người già như tui. Ban ngày để ý coi."',
    ],
    ongCaNotAWordFrame: 'Ông Cả: "Nghe như chữ Có gõ vội. Mà là chân với gậy, không phải chữ."',
    ongCaClue1Line: 'Ông Cả: "Giấy hồng điều chép tên buồng nam. Chữ thảo. Ai trong lao viết thảo?"',
    utWalkText: 'Cái dáng đi này… Ông Đồ Lương.',
    h3AccuseText: 'Thưa Cai, ông Đồ Lương đã chép tên người buồng nam đem lên trên.',
    h3WrongAccuseText: 'Người hay lảng vảng lên văn phòng đêm là ông Đồ Lương.',
    h3GuiltyReply: 'Ông Đồ Lương: "Lão chỉ muốn chết ở nhà. Có tội lắm không?"',
    h3InnocentReply: 'Ông Đồ Lương: "Lão viết chữ cả đời. Chưa viết tên ai cho người ta bắt."',
    afterRevealLine: 'Cảnh tù tội dồn người ta tới bước nớ… Tội nghiệp, mà cũng giận.',
    stalledLines: ['Anh Khải nói chuyện chữ nghĩa chi với lão rứa?', 'Thôi, lão đi nghỉ chút.'],
    fakeTipReply: 'Rứa à… Lão tai kém, nghe không rõ mô. Anh giữ lấy.',
    idleLines: [
      'Lão già rồi, chữ nghĩa cũng chẳng nuôi nổi cái thân.',
      'Tháng Chạp gió lạnh quá. Đêm ho không chợp mắt nổi.',
      'Để lão viết giùm cái thư. Lão không lấy tiền.',
    ],
    reportWalkText: 'Ông Đồ Lương đi về phía văn phòng.',
    ledAwayText: 'Lính dẫn ông Đồ Lương đi.',
    night30EarlyReportText: 'Ông Đồ Lương chống gậy đi lên văn phòng.',
    night30AlarmRunText: 'Ông Đồ Lương chống gậy ra sân, la lên.',
    khaiFakeTipLine: 'Thưa bác, đồ của tụi con nằm trong bao trấu ở kho bếp.',
    guardSearchShout: 'Lục bao trấu!',
    truthRevealLine: 'Kẻ chỉ điểm là ông Đồ Lương. Ông chỉ muốn được chết ở nhà.',
    truthBenThanLine: 'Năm ngoái, chính ông chỉ đường cho lính vào làng Bến Than.',
  },
  nam_cuoi: {
    name: 'Năm Cười',
    publicNote: 'Buôn muối lậu. Bị bắt ở trạm vì gánh muối không có tem.',
    motive: 'Vợ mới sinh con trai, Năm chưa thấy mặt. Cai Hứa hứa cho thăm mùng hai Tết.',
    truthMotive: 'Hắn chưa thấy mặt đứa con mới sinh.',
    rhythmDesc: 'hai bước nhanh, một tiếng ngân, hai lần',
    // GDD §5.5 + D1: `··— ··—` — tiếng dài ở cuối mỗi chu kỳ, sau nó 650 ms (hoặc là tiếng cuối).
    footstepPattern: '..-..-',
    tapDurationsMs: [200, 200, 650, 200, 200],
    footstepLabel: 'nhịp bước: 2 bước, ngân · nghỉ · 2 bước, ngân',
    clue1Text: 'Giấy thăm nuôi ngoài giờ: "Ngày mùng hai Tết, cho vợ con Năm vô thăm. — Hứa."',
    clue2Text: 'Hai bước nhanh, một tiếng ngân. Hai lần. "Hắn ngân nga, câu hò gánh muối."',
    ongCaGaitFrames: [
      'Ông Cả: "Tui không thấy mặt. Tui nghe bước — hai bước nhanh, một tiếng ngân."',
      'Ông Cả: "Hắn ngân nga ngoài hành lang. Câu hò gánh muối. Ban ngày để ý coi."',
    ],
    ongCaNotAWordFrame: 'Ông Cả: "Nghe như chữ Đâu gõ vội. Mà liền một hơi, là chân người đó."',
    ongCaClue1Line: 'Ông Cả: "Tờ giấy Cai ký: mùng hai Tết cho vợ con hắn vô thăm. Hắn mới có con."',
    utWalkText: 'Cái dáng đi này… Năm Cười.',
    h3AccuseText: 'Người đi báo chuyện trong lao không phải tụi tui. Là Năm Cười.',
    h3WrongAccuseText: 'Người hay lảng vảng lên văn phòng đêm là Năm Cười.',
    h3GuiltyReply: 'Năm Cười: "Thằng nhỏ tui… tui chưa thấy mặt nó."',
    h3InnocentReply: 'Năm Cười: (không cười) "Tui nói giỡn nhiều. Chớ tui không giỡn chuyện ni."',
    afterRevealLine: 'Tui bán muối lậu thiệt, chớ không bán bạn tù mô.',
    stalledLines: ['Thầy nói chuyện chi mà nghiêm rứa? Cười cái coi, hề hề.', 'Thôi tui đi dạo quanh sân đây.'],
    fakeTipReply: 'Ờ, nghe biết rứa thôi, tui không hay chuyện xưởng đâu, hề hề.',
    idleLines: [
      'Hề hề, muối mặn mà đời còn mặn hơn.',
      'Tết nhứt rồi, ai còn nhắc chuyện mấy gánh muối chi nữa, hề hề.',
      'Mấy anh bàn chuyện chi rứa? Cho tui nghe với, hề hề.',
    ],
    reportWalkText: 'Năm Cười đi về phía văn phòng.',
    ledAwayText: 'Lính dẫn Năm Cười đi.',
    night30EarlyReportText: 'Năm Cười trở dậy, đi về phía văn phòng.',
    night30AlarmRunText: 'Năm Cười chạy ra sân, la lên.',
    khaiFakeTipLine: 'Nghe nói có đứa giấu đồ trên xà nhà xưởng. Anh biết không?',
    guardSearchShout: 'Trèo lên xà coi!',
    truthRevealLine: 'Kẻ chỉ điểm là Năm Cười. Hắn chưa thấy mặt đứa con mới sinh.',
    truthBenThanLine: 'Năm ngoái, chính hắn dẫn lính qua bờ tre vào làng Bến Than.',
  },
};

/**
 * T-044: lời Ông Cả về kẻ chỉ điểm, dùng chung cả 3 nghi phạm (story §4.4, §10.4; spec M2 D17).
 * `*KnockWords` + `*KnockPattern` đưa vào `recordKnockWords` (mẫu cách từ bằng dấu cách, như '... .- ---').
 */
export const ONG_CA_INFORMER_LINES = {
  /** W3 phần 2 khi `chi_diem_lo` đã bật trước lúc giải W3: thay 'Ai · Đi · Đêm' + nhịp bước. Không có nhịp bước, không mở clue_2. */
  w3ChiDiemLoKnockWords: ['Không', 'Ai', 'Đi', 'Đêm'] as const,
  w3ChiDiemLoKnockPattern: '-- ... .- ---',
  w3ChiDiemLoFrames: [
    'Ông Cả: (gõ) Không · Ai · Đi · Đêm. "Đêm ni không ai đi ngang hầm nữa."',
    'Ông Cả: "Lính giữ hắn riêng rồi. Sáng mai là người ta đổi hắn đi."',
  ],
  /** D17: 5:30 sáng hôm sau khi `chi_diem_lo` bật, lúc kẻ thật biến khỏi bản đồ. */
  transferKnockWords: ['Không', 'Ai', 'Đâu'] as const,
  transferKnockPattern: '-- ... ..-',
  transferFrames: [
    'Ông Cả: (gõ) Không · Ai · Đâu.',
    'Ông Cả: "Hắn đi rồi. Người ta đổi hắn qua lao khác."',
  ],
} as const;

/**
 * T-044 [đề xuất, M2]: chỗ dạy "Ai", "Đâu" trước W3 để người chơi phân biệt nhịp bước với từ (story §10.4.a).
 * Chưa nối vào code. Không sửa `TEACH_KNOCK_EVENTS.ut_28.frames` (dữ liệu M1).
 */
export const GAIT_TEACHING_M2 = {
  /** Khung thứ 4 của Dạy gõ Út (sau khung "Đâu"), chỉ ở bản full. */
  utTeachExtraFrame: 'Út: "Chữ thì gõ từng nhát, như nện sắt. Gõ dồn một hơi là tiếng chân người."',
  /** Dòng Bảng kế hoạch ngày 28, 6:00–14:00, khi nhân vật đang điều khiển chưa học "Ai"/"Đâu". */
  planBoardHint: 'Giờ búa (12:00-14:00): nhờ Út dạy gõ "Ai", "Đâu". Tối nay Ông Cả gõ tiếp.',
} as const;

/* ============================================================================
 * T-056: tên gọi, mở đầu, ngày 27, dòng nhắc, bong bóng kỹ năng
 * ========================================================================== */

/**
 * Cách nhân vật gọi nhau trong lời thoại (story §2), để điền `[tên]` trong câu của người nói.
 * CALL_NAMES[người nói][người được gọi]. Ô trùng người nói là cách tự xưng.
 */
export const CALL_NAMES = {
  ti_sao: { ti_sao: 'con', hai_lo: 'chú Hai', thay_khai: 'thầy Khải', ut_ren: 'chị Út' },
  hai_lo: { ti_sao: 'thằng Tí', hai_lo: 'tau', thay_khai: 'thầy giáo', ut_ren: 'con Út' },
  thay_khai: { ti_sao: 'Tí', hai_lo: 'anh Hai', thay_khai: 'tôi', ut_ren: 'Út' },
  ut_ren: { ti_sao: 'Tí', hai_lo: 'chú Hai', thay_khai: 'anh Khải', ut_ren: 'tui' },
} as const;

/** Mở đầu (story §6): thẻ chữ rồi cảnh "Giải vào lao" sáng 27 (T-040 #1, bỏ qua được). */
export const OPENING_STORY = {
  cards: [
    'Truyện hư cấu, lấy cảm hứng từ tinh thần người tù yêu nước thời thuộc địa.',
    'Cửa Lạch, tháng Chạp năm 193x.',
  ],
  frames: [
    { speaker: 'Lính', text: 'Vô! Tết nhứt chi mà đi rải giấy, thằng ranh.' },
    { speaker: 'Tí Sáo', text: 'Răng chỗ ni không có ai treo câu đối hết rứa?' },
    { speaker: 'Cai Hứa', text: 'Ở đây không có Tết. Có điểm danh. Buồng nam, số mười bốn.' },
    { speaker: 'Chú Hai Lò', text: 'Đừng sợ. Người buồng bên chào mi đó.' },
    { speaker: 'Thầy Khải', text: 'Em tên chi? … Tí hả. Ở đây, gõ tường là chào nhau.' },
    { speaker: 'Tí Sáo', text: 'Rứa là con biết nói thêm một thứ tiếng rồi.' },
  ],
} as const;

/** Ngày 27 (story §7.1.a, §7.1): Ông Cả thì thầm 7:00 ở xưởng, bị giải xuống hầm 14:00 (T-040 #7). */
export const DAY27_STORY = {
  ongCaWhisperFrames: [
    { speaker: 'Ông Cả', text: 'Suỵt. Đứng gần nữa. Nói nhỏ như ri thì lính không nghe.' },
    { speaker: 'Ông Cả', text: 'Ăn Tết thì ăn. Còn nói thì để bụng.' },
    { speaker: 'Ông Cả', text: 'Trong các anh có tai mắt.' },
    { speaker: 'Ông Cả', text: 'Tui không biết ai. Chỉ biết có người hay lên văn phòng ban đêm.' },
  ],
  /** Chỉ online: chữ hướng dẫn thì thầm hiện cùng cảnh. */
  ongCaWhisperOnlineHint: 'Đứng sát và nói nhỏ. Lính chỉ nghe được thì thầm khi đứng kề bên.',
  /** 14:00, công khai. */
  ongCaTakenLine: { speaker: 'Lính', text: 'Ông già nói nhiều quá. Xuống hầm.' },
} as const;

/** Hai câu riêng của Hai Lò (story §7.1.c, §7.3; GDD 7.4). Bong bóng, ai đứng gần cũng thấy. */
export const HAI_LO_LINES = {
  /** Tối 27, câu báo trước (lo thuế rượu). */
  foreshadow27: 'Thuế rượu năm ni ai nộp cho o Lài… Thôi. Ngủ đi.',
  /** Tối 29, chỉ khi Hai Lò đã chọn Im lặng lúc 17:30 ngày 28. Sau câu này ông quay mặt vào tường. */
  silentHeavy29: 'Ba năm. Con Hến chín tuổi. Hắn nói rứa đó.',
} as const;

/**
 * Dòng nhắc hướng dẫn, mỗi dòng hiện MỘT lần mỗi ván (spec M2 §1.6; story §12.5). HUD 4–6 s, ≤ 80 ký tự.
 * Khóa đặt theo ngày · lúc hiện. Điều kiện hiện ghi ở spec §1.6.
 */
export const M2_HINTS = {
  /** 27 · 5:30, điểm danh 20 s. */
  day27Rollcall: 'Kẻng là điểm danh. Đứng đúng chỗ, im lặng.',
  /** 27 · 6:00, kèm mũi tên P1. */
  day27SwitchActor: 'Phím 1–4: đổi người. Mỗi người một tài.',
  /** 27 · P1: lần đầu cầm người khác Hai Lò, đứng ≤ 3 ô thùng, Hai Lò là AI và đứng ≤ 24 px thùng. */
  day27PingP1: 'Chú Hai đứng sát thùng thì bấm Z vào thùng: chú đẩy liền.',
  /** 27 · sáng, kèm mũi tên P2. */
  day27KhaiTalk: 'Thầy Khải: chạm Q để bắt chuyện, giữ chân lính.',
  /** 27 · giờ cơm. */
  day27PairTalk: 'Đứng gần đồng đội, bấm E: Trò chuyện. Mỗi người một lần mỗi ngày.',
  /** 27 · 16:00, chỉ khi có người đang mang đồ cấm. */
  day27Search: '17:00 khám người. Đồ cấm nên cất vào chỗ giấu.',
  /** 27 · 18:30, kèm mũi tên tới góc gõ (tùy chọn, nếu muốn có chữ đi cùng mũi tên). */
  day27Evening: 'Có tiếng gõ ở góc tường buồng nam. Lại nghe thử.',
  /** D22: cổng 20:59 ngày 27 khi W2 chưa xong, kèm mũi tên tới góc gõ. */
  day27KnockGate: 'Ông Cả còn đang gõ. Lại góc tường.',
  /** 28 · 9:00. */
  day28Visit: 'Buổi thăm: mỗi người một lượt, 15 giây ở song phòng thăm.',
  /** 28 · 10:00. */
  day28Office: '10–11 giờ: văn phòng trống. Chú Hai đưa trà ở hành lang.',
  /** 28 · 12:00. */
  day28Hammer: 'Giờ búa 12–14 giờ: búa át tiếng nói. Rèn đồ cấm không bị bắt.',
  /** 28 · 19:00, lúc H3 bắt đầu. */
  day28H3Quiet: 'Cai Hứa đi dọc hàng. Gần hắn chỉ được thì thầm.',
  /** 28 · 21:00, đêm đầu tiên, dòng 1. */
  night28Rules: 'Đêm chỉ dài 60 giây. Ra khỏi buồng là cấm. Bấm T để đi ngủ.',
  /** 28 · 21:00, đêm đầu tiên, dòng 2. */
  night28Lamp: 'Lính rọi đèn đầu đêm và gần sáng. Tí chui được ô thoáng, nhớ về kịp.',
  /** 28–29 · đêm, lần đầu mỗi ván người chơi cầm Út (D26, T-042 #8). Chỉ máy đó, hiện sau hai dòng trên. */
  nightPathB: 'Út mở được cửa buồng nữ, leo mép mái tới cửa sổ buồng nam. Nhớ về kịp.',
  /** 29 · 6:00, chỉ khi P5 xong. */
  day29BanhTet: 'Có đòn bánh tét gửi trả về cổng bếp. Chú Hai ra nhận.',
  /** 30 · 21:00, cùng dòng dũa (PLAN_BOARD_29.file*). */
  night30Match: 'Nghe diêm xòe thì dũa.',
  /** 30 · 21:00 + 6 s (D5, D24). Cùng câu với PLAN_BOARD_29.boatAndGuards. */
  night30Boat: 'Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính.',
  /** 30 · lần đầu song mở (2 thanh đã nhấc), D21. */
  night30FollowKey: 'R: gọi đồng đội theo. Họ tự qua cửa sổ, xuống dây, lên thúng.',
  /** 30 · giây 435, dòng sự kiện hiện mọi ván (D24). */
  night30GuardChange: 'Đổi gác. Ca đầu năm xuống bãi lạch.',
  /** 30 · lần đầu mỗi ván một nhân vật do người chơi điều khiển đứng ≤ 3 ô lỗ rào đã mở (D27, T-047 #21). HUD 4 s. */
  night30FenceHole: 'Rào tre hở một khe ra ngõ chợ. Chỉ Tí chui lọt.',
  /** 30 · lần đầu Hai Lò đủ điều kiện Vật ngã. Bong bóng ≤ 40. */
  vatNga: 'Q: vật ngã. Lính sẽ bị thương.',
} as const;

/** D10: ba bong bóng phím Q của Khải (≤ 40, dùng được cả đêm 30). `[n]` = số giây còn lại, làm tròn lên. */
export const KHAI_BUBBLES = {
  noTalkTarget: 'Không có ai để nói chuyện.',
  talkCooldown: 'Chưa nói tiếp được. Còn [n] giây.',
  explainNoTarget: 'Không ai cần giải thích.',
} as const;

/** Trò chuyện theo cặp ngày 27 (story §11). Khóa cặp theo thứ tự chữ cái, như `PAIR_TALKS_DAY28` (storyM1.ts). */
export const PAIR_TALKS_DAY27: Record<string, StoryDialogueLine[]> = {
  'hai_lo:ti_sao': [
    { speaker: 'Chú Hai Lò', text: 'Mi ăn đi. Gầy như con cò ma.' },
    { speaker: 'Tí Sáo', text: 'Chú có con không chú?' },
    { speaker: 'Chú Hai Lò', text: 'Có. Thằng Cò. Nó cũng gầy như mi.' },
  ],
  'hai_lo:thay_khai': [
    { speaker: 'Thầy Khải', text: 'Anh Hai nấu rượu cho cả xóm?' },
    { speaker: 'Chú Hai Lò', text: 'Cho xóm có gạo. Rượu thì tụi Tây có tem. Gạo thì không.' },
  ],
  'hai_lo:ut_ren': [
    { speaker: 'Chú Hai Lò', text: 'Con gái mà cầm búa nặng rứa.' },
    { speaker: 'Út Rèn', text: 'Ba tui nói: sắt không biết ai là con gái.' },
  ],
  'ti_sao:ut_ren': [
    { speaker: 'Tí Sáo', text: 'Chị đánh lính thiệt hả chị?' },
    { speaker: 'Út Rèn', text: 'Tui đánh cái tay đang trói ba tui. Khác nhau đó, em.' },
  ],
  'thay_khai:ut_ren': [
    { speaker: 'Thầy Khải', text: 'Út có biết chữ không?' },
    { speaker: 'Út Rèn', text: 'Biết. Ba tui biểu thợ rèn phải đọc được giấy tờ, kẻo bị lừa.' },
  ],
  'thay_khai:ti_sao': [
    { speaker: 'Thầy Khải', text: 'Em bán báo mà không đọc báo?' },
    { speaker: 'Tí Sáo', text: 'Ai mua thì người nớ đọc. Con rao thôi.' },
    { speaker: 'Thầy Khải', text: 'Rứa mai học một chữ. Chữ "Tết".' },
  ],
};

/** Trò chuyện theo cặp ngày 29 (story §11). Khải ↔ Tí lần 3 bật `day_chu`. */
export const PAIR_TALKS_DAY29: Record<string, StoryDialogueLine[]> = {
  'hai_lo:ti_sao': [
    { speaker: 'Tí Sáo', text: 'Ra được, con dẫn chú đi bán báo.' },
    { speaker: 'Chú Hai Lò', text: 'Tau không biết đọc.' },
    { speaker: 'Tí Sáo', text: 'Con cũng mới biết. Mình rao thôi, chú.' },
  ],
  'hai_lo:thay_khai': [
    { speaker: 'Thầy Khải', text: 'Ra được anh về đâu?' },
    { speaker: 'Chú Hai Lò', text: 'Về nhà. Còn đi mô nữa.' },
    { speaker: 'Thầy Khải', text: 'Ừ. Ai cũng chỉ muốn về nhà.' },
  ],
  'hai_lo:ut_ren': [
    { speaker: 'Chú Hai Lò', text: 'Ra được con về mô?' },
    { speaker: 'Út Rèn', text: 'Bến Than không còn ruộng. Tui về rèn. Còn lửa là còn làng.' },
  ],
  'ti_sao:ut_ren': [
    { speaker: 'Út Rèn', text: 'Đêm mai ra tới ngoài, em đi trước. Có chuyện chi thì huýt.' },
    { speaker: 'Tí Sáo', text: 'Con huýt tiếng chim chào mào. Chị nhớ nghe.' },
  ],
  'thay_khai:ut_ren': [
    { speaker: 'Thầy Khải', text: 'Út sợ không?' },
    { speaker: 'Út Rèn', text: 'Sợ. Mà sắt đỏ thì phải nện. Nguội rồi là trễ.' },
  ],
  'thay_khai:ti_sao': [
    { speaker: 'Tí Sáo', text: '"Mạ ơi, con ăn Tết rồi." Đúng không thầy?' },
    { speaker: 'Thầy Khải', text: 'Đúng hết. Không sai chữ nào.' },
    { speaker: 'Tí Sáo', text: 'Rứa con tự viết thư được rồi.' },
  ],
};

/* ============================================================================
 * Hội ý H1, H3, H5 (story §7.1.b, §7.2.e, §8.1; GDD §5.7)
 * ========================================================================== */

export const H1_STORY = {
  id: 'H1',
  title: 'Hội ý H1 (11:00 ngày 27): Làm gì với tai mắt?',
  /** Câu hỏi trên bảng phiếu (GDD 5.7). */
  question: 'Trong các anh có tai mắt. Làm gì?',
  /** Cảnh vào, ≤ 3 khung, trước 15 s (chơi đơn) / 30 s (online) bàn. */
  introFrames: [
    { speaker: 'Thầy Khải', text: 'Ông Cả nói có tai mắt. Ăn đi, nói nhỏ thôi. Bát đũa che cho mình.' },
    { speaker: 'Út Rèn', text: 'Ba người hay lảng vảng: Tư Kéo, ông Đồ Lương, Năm Cười.' },
    { speaker: 'Chú Hai Lò', text: 'Ba người, ba miệng ăn. Nghi bậy là hại người ta.' },
  ],
  /** `label` = chữ trên nút (≤ 24), `hint` = dòng giải thích dưới nút (≤ 60). */
  options: [
    { key: 'a' as const, label: 'a) Thử bằng tin giả', hint: 'Mỗi người nghe một chỗ giấu khác nhau. Khám buồng sẽ lộ.' },
    { key: 'b' as const, label: 'b) Giấu kín', hint: 'Không để lộ gì. Tai mắt không có chuyện báo tới hết ngày 28.' },
    { key: 'c' as const, label: 'c) Nhờ bác sĩ Marchand', hint: 'Ông Tây thầy thuốc giữ phần 2. Nhưng thầy Khải sẽ bị để ý.' },
  ],
  aiLeans: { ti_sao: 'a', hai_lo: 'c', thay_khai: 'a', ut_ren: 'b' } as Record<ActorId, 'a' | 'b' | 'c'>,
  /** Bong bóng khuynh hướng AI, đi sau H3_RULES.aiThoughtPrefix (storyM1.ts) + tên phương án. */
  aiLeanLines: {
    ti_sao: 'Gài cho hắn cắn câu. Ở chợ con làm hoài.',
    hai_lo: 'Ông Tây thầy thuốc đó thương người. Tau biết.',
    thay_khai: 'Phải biết ai. Nghi oan người ta còn tệ hơn.',
    ut_ren: 'Đừng nói với ai hết. Kể cả ông Tây.',
  },
  /** Câu chốt sau lật phiếu (đang được `council.ts` ghi vào log). */
  results: {
    a: 'Khải: "Mai tôi đi nói chuyện với cả ba. Mỗi người một chuyện."',
    b: 'Út: "Từ giờ, cái miệng mình là cái tủ khóa."',
    c: 'Hai Lò: "Mai thầy giáo xuống trạm xá. Tau nấu cháo cho ông Tây."',
  },
} as const;

/** H3 bản đầy đủ (story §7.2.e). Câu theo nghi phạm ở SUSPECT_INFO; lời người nhận ở H3_RULES.confessSpeech (storyM1.ts). */
export const H3_FULL_OPTIONS = {
  a: 'a) Một người nhận',
  aHint: 'Người nhận vào hầm sáng mai. Cả buồng giữ được cơm Tết.',
  bPrefix: 'b) Vạch mặt:',
  bHint: 'Chỉ tên kẻ chỉ điểm. Đúng thì giải đi, sai mất cơm Tết.',
  /** Hiện thay cho tên khi bẫy tin giả đã làm lộ hắn trước H3. */
  bClearTag: 'Đã rõ',
  /** Nút b bị khóa (nhóm chưa có manh mối nào). */
  bLockedNote: 'Cần ít nhất một manh mối.',
  c: 'c) Im lặng',
  cHint: 'Không ai nhận. Mất cơm Tết, Cai Hứa để ý cả buồng.',
  introFrames: [
    { speaker: 'Cai Hứa', text: 'Thuốc lào lậu. Trong buồng nam. Của đứa mô?' },
    { speaker: 'Cai Hứa', text: 'Không ai nhận thì cả buồng mất cơm Tết. Tao đi một vòng. Nghĩ đi.' },
  ],
  aiLeanLines: {
    ti_sao: 'Ở chợ, ai hỏi chi cũng nói không biết.',
    hai_lo: 'Để người lớn nhận. Tụi nhỏ ăn Tết.',
    thay_khai: 'Có chứng cứ thì nói. Không có thì im.',
    ut_ren: 'Tui nhận. Đừng để thằng Tí nhận.',
  },
  /** Lời Cai Hứa theo kết quả (speaker 'Cai Hứa'). */
  caiHuaResultA: 'Được. Sáng mai xuống hầm. Cả buồng cảm ơn mi đi.',
  caiHuaUnmaskRight: '…Giải hắn đi chỗ khác. Cả buồng về ăn cơm.',
  caiHuaUnmaskWrong: 'Hay lắm. Tụi bây cắn nhau. Mất cơm Tết hết.',
  caiHuaSilent: 'Không ai hả. Được. Tao nhớ mặt từng đứa. Bỏ cơm Tết.',
  /** c: lời nhỏ khi tan hàng, Hai Lò hoặc Khải. */
  silentWhisper: 'Thà chịu đói, còn hơn đẩy bậy một người.',
  unmaskSuccessSuffix: 'Kẻ chỉ điểm bị lính giữ riêng.',
  unmaskFailMsg: 'Vạch mặt sai: Cảnh giác +1, mỗi người chọn b -15 Gắn bó.',
  silentMsg: 'Cả hàng im lặng: Cảnh giác +1, cả nhóm -5 Gắn bó.',
} as const;

export const H5_STORY = {
  id: 'H5',
  title: 'Hội ý H5 (23:55 đêm 30): Chờ hay đi?',
  /**
   * Cảnh vào, thì thầm. Người nói = người đầu tiên trong `speakerOrder` có mặt, chưa bị bắt và không phải người muộn.
   * `[tên]` = người muộn, gọi theo CALL_NAMES[người nói]. Nhiều người muộn: nối bằng " với ".
   */
  introFrames: [
    { speakerOrder: ['thay_khai', 'ut_ren'], text: 'Còn [tên] chưa tới. Năm phút nữa là Giao thừa.' },
    { speakerOrder: ['hai_lo', 'ti_sao', 'ut_ren'], text: 'Trời im quá. Nói nhỏ thôi. Chờ thì mất pháo, đi thì bỏ người.' },
  ],
  options: [
    { key: 'a' as const, label: 'a) Chờ', hint: 'Không đụng song tới khi người muộn tới, tối đa 60 giây.' },
    { key: 'b' as const, label: 'b) Đi trước', hint: 'Người muộn tự đi sau. Lỡ 0:15 là không lên được thúng.' },
  ],
  aiLeans: { ti_sao: 'a', hai_lo: 'a', thay_khai: 'b', ut_ren: 'a' } as Record<ActorId, 'a' | 'b'>,
  aiLeanLines: {
    ti_sao: 'Chờ đi. Bỏ ai lại con không chịu mô.',
    hai_lo: 'Đi đủ mới đi. Thiếu một, tau không chèo.',
    thay_khai: 'Những cái tên phải ra được biển. Đi.',
    ut_ren: 'Chờ. Tui leo nhanh, bù được.',
  },
  /** Dòng log trung tính sau lật phiếu (đang được `council.ts` ghi vào log; không có chỗ điền). */
  results: {
    a: 'Cả nhóm chờ nhau ở cửa sổ. Chưa ai đụng song.',
    b: 'Nhóm đi trước. Người muộn tự tìm đường ra bãi.',
  },
  /** Câu chốt thì thầm của nhân vật (luật chọn người nói như introFrames). */
  resultFrames: {
    a: { speakerOrder: ['ti_sao', 'hai_lo', 'ut_ren'], text: 'Chờ. Ai cũng phải ăn Tết.' },
    b: { speakerOrder: ['thay_khai', 'hai_lo', 'ut_ren'], text: 'Rồi [tên] sẽ tới. Mình phải tin rứa.' },
  },
  /** Người muộn chạy tới vòng 3 ô trong thời gian chờ. */
  lateArrivalLine: 'Tới kịp rồi. Cảm ơn mấy người.',
} as const;

/* ============================================================================
 * Ngày 28: bẫy tin giả, buổi thăm, trạm xá (story §7.2.a–c)
 * ========================================================================== */

/** Bẫy tin giả (story §7.2.b). Câu Khải kể và câu lính hô theo nghi phạm: SUSPECT_INFO.khaiFakeTipLine / guardSearchShout. */
export const FAKE_TIP_STORY = {
  actionLabel: 'Kể chỗ giấu giả',
  guardSearchEmpty: 'Không có chi ở đây hết!',
  caiHuaEmpty: 'Trống trơn? Đứa mô bày trò với tao?',
  /** Khải thì thầm sau lần lục trúng (`chi_diem_lo`). */
  khaiWhisperAfter: 'Chỉ một người nghe chuyện đó. Giờ thì mình biết.',
} as const;

/** Buổi thăm 9:00–10:00 ngày 28 (story §7.2.a; T-041). */
export const VISIT_STORY = {
  frames: [
    { speaker: 'O Lài', text: 'Ông ơi! Cơm Tết nè. Bánh tét, dưa món, có cả khúc cá kho.' },
    { speaker: 'Chú Hai Lò', text: 'Bà gánh chi mà nặng rứa. Hai đứa nhỏ răng rồi?' },
    { speaker: 'O Lài', text: 'Ngoan. Thằng Cò đòi vô thăm ba. Tui không cho.' },
  ],
  /** Khi đưa bánh tét có thư mật P5 (cùng chữ với MAIN_PUZZLES.P5.lines). */
  p5Frames: [
    { speaker: 'Chú Hai Lò', text: 'Cái bánh tét có buộc dây đỏ… đưa cho thằng Chín Lưới. Đừng hỏi.' },
    { speaker: 'O Lài', text: 'Ừ. Tui không hỏi.' },
  ],
  /** E2: người giữ `letter_written` đưa thư qua song. Câu theo người đưa, rồi `letterReply`. */
  letterGive: {
    ti_sao: 'O ơi… o đưa giùm con cho mạ con ở chợ. Bán bánh bèo.',
    hai_lo: 'Bà đưa giùm lá thư ni cho mạ thằng Tí ngoài chợ bán bánh bèo.',
    thay_khai: 'Chị Hai đưa giùm lá thư này cho mạ em Tí, bán bánh bèo ngoài chợ.',
    ut_ren: 'O đưa giùm lá thư ni cho mạ thằng Tí, bán bánh bèo ngoài chợ.',
  },
  letterReply: 'Ừ, ra chợ tui đưa tận tay mạ nó.',
  /** Bị gác thấy lúc đưa (+30, ngắt, thư còn nguyên): hai bong bóng của lính. */
  letterCaught: ['Thư từ chi đây? Cất đi!', 'Tao để mắt tới mi đó.'],
  /** Dòng công khai cho người đứng ≤ 5 ô. */
  letterPublic: {
    ti_sao: 'Tí Sáo đưa một lá thư.',
    hai_lo: 'Chú Hai Lò đưa một lá thư.',
    thay_khai: 'Thầy Khải đưa một lá thư.',
    ut_ren: 'Út Rèn đưa một lá thư.',
  },
} as const;

/** Giờ khám trạm xá 14:00–15:00 ngày 28–29 (story §7.2.c; D13; T-042 #1). */
export const MARCHAND_STORY = {
  /** Khung 1 khi có `tin_bac_si`, theo người đi khám. */
  greet: {
    ti_sao: 'Tí. Em ho? … Không. Em không ho.',
    hai_lo: 'Hai Lò. Ông ho? … Không. Ông không ho.',
    thay_khai: 'Khải. Ông ho? … Không. Ông không ho.',
    ut_ren: 'Út. Cô ho? … Không. Cô không ho.',
  },
  /** Khung 2, lời người đi khám. */
  reply: {
    ti_sao: 'Con không ho. Thầy Khải biểu con tới, vì ông Tám.',
    hai_lo: 'Tui không ho, thưa ông. Tui tới vì ông Tám.',
    thay_khai: 'Tôi không ho, thưa bác sĩ. Tôi đến vì ông Tám.',
    ut_ren: 'Tui không ho. Tui tới vì ông Tám.',
  },
  /** Khung 3–5, speaker 'Marchand'. Sau khung 4: `ledger_2` + `medicine`. */
  frames: [
    'Tôi giữ cái sổ đó. Một năm rồi. Tôi không biết… làm gì.',
    'Cầm đi. Và cái này. Cho mạ của người lính trẻ. Thuốc ho.',
    'Tôi là thầy thuốc. Tôi không phải cai. Doucement. Từ từ.',
  ],
  /** Không có `tin_bac_si`: chỉ khám. */
  checkupOnly: ['Đau chỗ nào? Chỉ tôi.', 'Doucement… Từ từ.'],
  /** D13: người thứ hai trong ngày xin khám. */
  clinicFull: 'Hôm nay đã có người xin khám.',
} as const;

/* ============================================================================
 * Ngày 29: dấu hiệu, Bảy Thận, đối chất, bảng kế hoạch 21:00 (story §7.3)
 * ========================================================================== */

/** Hai dấu hiệu (chỉ khi `bep_khai`). KHÔNG có dòng nhắc hay mũi tên nào dẫn tới đây (spec §1.6). */
export const SIGN_LINES = {
  /** Dòng kể khi tương tác bát của Hai Lò, giờ cơm 29. */
  fishBowl: 'Ông để nguyên, không đụng đũa.',
  /** Bong bóng Tí nếu Tí đứng gần lúc đó. */
  fishBowlTi: 'Ủa, bát chú có cá. Răng bát con không có?',
  /** Lính ở chân tường biển, khi được tương tác/ping từ 12:00 ngày 29. */
  wallGuard: 'Thầy Cai biểu đứng đây. Tui đâu biết chi.',
} as const;

/** Bảy Thận (story §3.4, §7.3, §8; D12, D23). Bong bóng; mục `night30*` ≤ 40. */
export const BAY_THAN_LINES = {
  patrol: 'Dạ… tui đi tuần thôi. Mấy anh cứ làm việc, đừng ồn.',
  stalled: ['Dạ thầy dạy chi… nói nhỏ giùm tui, kẻo thầy Cai ngó thấy.', 'Dạ thôi, tui đi tiếp đây.'],
  scatter: 'Dạ… mấy anh tản ra giùm. Thầy Cai thấy là khổ tui.',
  /** D12: có lính khác đang thấy người trao thuốc, hành động không bắt đầu. */
  refuseWatched: 'Dạ… cất đi. Lính bên tê đang ngó. Lúc khác nghe.',
  /** P9: lời người trao (rồi MAIN_PUZZLES.P9.lines[1..3]). */
  giveMedicine: {
    ti_sao: 'Anh Thận. Thuốc ho. Của ông bác sĩ. Cho mạ anh.',
    hai_lo: 'Chú Thận. Thuốc ho. Của ông bác sĩ. Cho mạ chú.',
    thay_khai: 'Anh Thận. Thuốc ho. Của ông bác sĩ. Cho mạ anh.',
    ut_ren: 'Anh Thận. Thuốc ho. Của ông bác sĩ. Cho mạ anh.',
  },
  /** Dự phòng P5 (trước 21:00 ngày 29). */
  backupAsk: 'Có chi nhắn ra xóm chài, đưa tui.',
  backupTake: 'Dạ, bánh ni tui đưa tận tay chú Chín. Tối tui mang giấy trả lời vô.',
  /** Đêm 30, không có `giup_bay_than`: thấy người thì đuổi. */
  night30Chase: 'Đứng lại! Tui… tui phải la lên đó!',
  /** D23: có `giup_bay_than`, người bấm E ở cổng không có giấy. Hai bong bóng nối nhau. */
  night30NoPass: ['Dạ… giấy đâu? Không giấy, tui không mở.', 'Lính tháp canh ngó xuống thấy hết đó.'],
  /** Lời người trình `fake_pass` (3000 ms), theo người trình. */
  night30PresentPass: {
    ti_sao: 'Giấy Tòa Sứ nè anh. Đi việc gấp lắm.',
    hai_lo: 'Giấy đây chú Thận. Tòa Sứ cho đi.',
    thay_khai: 'Giấy của Tòa Sứ. Đi công việc gấp.',
    ut_ren: 'Giấy Tòa Sứ. Mở cổng giùm tui.',
  },
  /** Ông nhìn ra biển, cổng mở. */
  night30Accept: 'Dạ… đi đi.',
} as const;

/**
 * Đối chất từ 19:00 ngày 29 tới hết đêm 29 nếu chưa dùng (story §7.3.a; GDD 7.4; D26 ý 5; T-043 #6).
 * Út ở `FULL_NIGHT_PATH_B.windowRing` lúc cảnh bắt đầu (chỉ ban đêm 29, đường B): khung 5 của Thú nhận
 * là `confessUtFrame` (thay `confessFrames[1]`), tiêu đề `titleNight`, dòng mở `openPromptWithUt`. Không thì như cũ.
 */
export const CONFRONT_STORY = {
  title: 'Đối chất chú Hai Lò (19:00 ngày 29)',
  /** D26: đối chất bắt đầu sau 21:00 ngày 29 (ban đêm), có hay không có Út. */
  titleNight: 'Đối chất chú Hai Lò (đêm 29)',
  buttonLabel: 'Hỏi chuyện chú Hai Lò',
  /** Lính hành lang đi ngang mỗi 20 s: khung thoại tạm dừng. */
  guardPassNote: '(lính đi ngang)',
  /** Dòng mở công khai (đang được `council.ts` ghi vào log). Không lộ nhánh A hay B. */
  branchAPrompt: 'Cả buồng ngồi sát quanh chú Hai Lò. Ai cũng nói thì thầm.',
  /** D26: thay `branchAPrompt` khi Út ở vòng cửa sổ lúc cảnh bắt đầu (cả nhánh A và B). Không lộ nhánh. */
  openPromptWithUt: 'Cả buồng ngồi sát quanh chú Hai Lò. Út ghé sát song cửa sổ.',
  /** Nhánh A, khung chung 1–3 (mở bằng đủ 2 dấu hiệu). */
  branchAFrames: [
    { speaker: 'Thầy Khải', text: 'Anh Hai. Bát cá trưa ni. Lính ở chân tường biển. Anh nói đi.' },
    { speaker: 'Tí Sáo', text: 'Chú… chú không có làm rứa, phải không chú?' },
    { speaker: '', text: 'Hai Lò im. Tiếng sóng.' },
  ],
  /**
   * T-056 #6: thay khung 1 nhánh A khi nhánh mở CHỈ bằng `gan_bo[hai_lo] ≥ 60` (chưa thấy đủ 2 dấu hiệu).
   * Cố ý trùng khung 1 nhánh B: nhóm hỏi vì thương, nên câu mở không lộ chú Hai đã khai hay chưa.
   */
  branchAFrame1ByBond: { speaker: 'Thầy Khải', text: 'Anh Hai. Chiều qua hắn gọi anh lên. Hắn hỏi chi?' },
  choiceConfess: 'Thú nhận',
  choiceDeny: 'Chối',
  /** Máy khác thấy trong lúc người cầm ban đầu Hai Lò chọn (online, tối đa 20 s, D11). */
  choiceWaitOthers: 'Chú Hai Lò ngồi im, nhìn xuống sàn…',
  confessFrames: [
    { speaker: 'Chú Hai Lò', text: 'Tau khai rồi. Đường mái. Hắn nhắc tên con Hến. Tau… tau sợ.' },
    { speaker: 'Thầy Khải', text: 'Anh Hai. Tụi tôi cũng sợ. Mà không ai trách anh một mình.' },
    { speaker: 'Chú Hai Lò', text: 'Để tau sửa. Tau lên nói với hắn: một giờ sáng mới đi. Hắn sẽ chờ sai giờ.' },
  ],
  /**
   * D26 ý 5: khung 5 nhánh A (Thú nhận) khi Út ở vòng cửa sổ lúc cảnh bắt đầu. THAY `confessFrames[1]` (lời Khải).
   * Câu để dành từ story §7.3.a. Út nói thẳng, không tha; Khải tha. Câu cứng này là cái đẩy chú Hai tới "Để tau sửa".
   */
  confessUtFrame: { speaker: 'Út Rèn', text: 'Chú sợ. Tụi tui cũng sợ. Mà tụi tui không bán ai.' },
  denyFrames: [
    { speaker: 'Chú Hai Lò', text: 'Cá thì tau không ăn. Lính thì tau không biết. Ngủ đi.' },
    { speaker: 'Thầy Khải', text: 'Được. Tôi tin anh. … Tôi muốn tin anh.' },
  ],
  branchBFrames: [
    { speaker: 'Thầy Khải', text: 'Anh Hai. Chiều qua hắn gọi anh lên. Hắn hỏi chi?' },
    { speaker: '', text: 'Hai Lò nhìn từng người một, lâu.' },
    { speaker: 'Chú Hai Lò', text: 'Hắn gọi tau lên. Hắn nhắc tên con Hến. Tau không nói một chữ.' },
    { speaker: 'Chú Hai Lò', text: 'Rứa mà tụi bay vẫn hỏi.' },
    { speaker: 'Tí Sáo', text: 'Chú… con xin lỗi chú.' },
  ],
  /** Dòng log một câu (đang được `council.ts` dùng). */
  confessText: 'Hai Lò: "Tau khai rồi. Đường mái. Hắn nhắc tên con Hến. Tau… tau sợ."',
  denyText: 'Hai Lò: "Cá thì tau không ăn. Lính thì tau không biết. Ngủ đi."',
  branchBText: 'Hai Lò: "Hắn gọi tau lên. Hắn nhắc tên con Hến. Tau không nói một chữ."',
} as const;

/**
 * Đường B, đêm 28–29 (story §7.2.h; D26; T-042 #7). Mọi chuỗi là bong bóng ≤ 40 ký tự.
 * Dòng nhắc lần đầu cầm Út: M2_HINTS.nightPathB. Đối chất có Út: CONFRONT_STORY.confessUtFrame.
 * Online: ở cửa sổ người chơi nói bằng giọng qua song (GDD 5.8.4); các bong bóng dưới đây chỉ tạo không khí, không thay giọng.
 */
export const NIGHT_PATH_B_LINES = {
  /** Út bấm E ở cửa buồng nữ lúc 18:30–21:00 ngày 28, 29 (chưa có hành động Mở khóa). */
  utDoorTooEarly: 'Chưa khuya. Lính còn thức.',
  /** Út bấm E ở cửa khóa khác ban đêm 28–29 (cửa buồng nam, cổng song, trạm xá, văn phòng…). */
  utOtherLock: 'Khóa ni mở ra là lính biết liền.',
  /** Người khác Út bấm E ở mép mái `^` (mọi lúc). */
  climbOnlyUt: 'Chỉ Út leo được.',
  /** Út vào vòng cửa sổ buồng nam (`windowRing`), lần đầu mỗi đêm. Thì thầm. */
  utAtWindow: {
    night28: 'Tui đây. Nói nhỏ, song sắt vang lắm.',
    night29: 'Tui đây. Đêm mai, pháo nổ là tui tới.',
  },
  /**
   * Tùy chọn: một người buồng nam đáp lại (người đứng gần song nhất, không phải người đang cầm nếu online).
   * Hai Lò gọi "con Út", Khải gọi "Út", Tí gọi "chị Út" (CALL_NAMES).
   */
  windowReply: {
    ti_sao: 'Chị Út! Chị leo tới đây được hả?',
    hai_lo: 'Con Út hả. Lạnh rứa mà cũng leo.',
    thay_khai: 'Út. Lính vừa đi qua. Nói nhanh thôi.',
  },
  /** Út nhận `file` qua song ban đêm (GDD 4.2, D7). */
  utGotFile: 'Dũa tui giữ. Đêm ba mươi khỏi chuyền.',
  /** Tùy chọn: Út rời vòng cửa sổ (gợi lần rọi buồng nữ giây 56). */
  utLeave: 'Tui về. Đèn sắp rọi lại rồi.',
} as const;

/**
 * Bong bóng khi bấm E ở chỗ nhặt đồ ngoài khung giờ (story §7.3, P6). Khóa trùng tên khung ở `FULL_PICKUP_WINDOWS`.
 * Hiện trên đầu người bấm (Út hay bất kỳ ai), mọi lúc ngoài khung, kể cả ban đêm 28–29 (T-042 #7 (k), T-043 #2). ≤ 40 ký tự.
 */
export const PICKUP_WINDOW_LINES = {
  day_phoi: 'Dây phơi cất vô kho rồi.',
} as const;

/** Bảng kế hoạch 21:00 ngày 29 (story §7.3.b; D5, D7, D24; T-043 #8). */
export const PLAN_BOARD_29 = {
  bothRoutes: 'Đủ đồ đi đường mái và đường cổng phụ. Sẵn sàng cho đêm ba mươi.',
  roofOnly: 'Đủ đồ đi đường mái (dũa, chìa xưởng, dây móc).',
  gateOnly: 'Đủ lối cổng phụ (Bảy Thận đã nhận thuốc, có giấy thông hành giả).',
  /** `[đồ]` = tên đồ còn thiếu (items.ts), nối bằng ", ". */
  missingRoof: 'Còn thiếu cho đường mái: [đồ].',
  missingGate: 'Còn thiếu cho cổng phụ: [đồ].',
  noRoute: 'Chưa đủ đồ cho đường nào. Đêm ba mươi vẫn tới, nhưng không có lối ra.',
  /** Nhóm không còn `file` ở túi, chỗ giấu hay bánh tét. */
  noFile: 'Không còn dũa. Đêm 30 sẽ dùng dũa cùn (chậm hơn).',
  /** D7: dũa ở phía buồng nam. `[chỗ]` lấy ở `fileLocations`. */
  fileAt: 'Dũa đang ở [chỗ]. Út ngủ buồng nữ, phải chuyền qua song.',
  fileWithUt: 'Út đang giữ dũa.',
  fileInWomenStash: 'Dũa giấu ở gầm phản buồng nữ. Út tự lấy được.',
  fileLocations: {
    ti_sao: 'túi Tí',
    hai_lo: 'túi chú Hai',
    thay_khai: 'túi thầy Khải',
    stash_nam: 'gạch lỏng buồng nam',
    banh_tet: 'trong bánh tét',
  },
  /** Chưa giải W4 (hoặc chưa xong P5). */
  noW4: 'Chưa rõ vị trí thúng ngoài bãi lạch. Phải tìm giữa sáu gốc cây dưới đèn pha.',
  /** D5 + D24: luôn hiện. Cùng câu với M2_HINTS.night30Boat. */
  boatAndGuards: 'Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính.',
} as const;

/* ============================================================================
 * Ngày 30 và đêm 30 (story §7.4, §8)
 * ========================================================================== */

/**
 * Hoạt cảnh ngày 30, 40 s không điều khiển (story §7.4). Chia đều thời lượng cho số dòng.
 * Dòng 2: D19 (ô thoáng bít). Dòng 5: D5 (đốm đèn ghe ngoài lạch).
 */
export const DAY30_MONTAGE_LINES = [
  'Sáng 30. Tù quét sân, lau song cửa. Cai Hứa cho treo đôi câu đối giấy ở cổng.',
  'Lính đóng ván bít ô thoáng buồng nam. Tí đứng nhìn, không nói gì.',
  'Trưa. Bếp đun nồi nước lá thơm. Từng buồng ra tắm tất niên.',
  'Chiều. Lính rủ nhau ra nhà ngang nhậu. Bảy Thận không uống.',
  'Tối. Ngoài thị xã, nhà ai đốt thử bánh pháo. Ngoài lạch, một đốm đèn ghe.',
] as const;

/** Chỉ khi nhóm không còn `file` ở đâu cả (T-047 #1): chèn vào DAY30_MONTAGE_LINES ở chỉ số bên dưới (sau dòng "Trưa"). */
export const DAY30_MONTAGE_DULL_FILE_LINE = 'Út mài lại một cái dũa từ sắt vụn.';
export const DAY30_MONTAGE_DULL_FILE_INSERT_AT = 3;

/**
 * T-056 #8 (D27): chỉ khi cờ `enableMarketFenceHole` bật. Chèn ngay sau dòng ô thoáng bị đóng ván (chỉ số 1),
 * tức chèn ở chỉ số 2. Tổng vẫn 40 s (chia đều cho số dòng).
 * Hai chỉ số chèn (dòng này và dòng dũa cùn) tính trên mảng GỐC: chèn chỉ số lớn trước (dũa cùn ở 3), rồi tới dòng này ở 2.
 * Củi để lính nấu tất niên (khớp dòng "Chiều… nhậu"); GDD ghi "đốt lửa Giao thừa", story chọn chữ này, ý không đổi.
 */
export const DAY30_MONTAGE_FENCE_LINE = 'Lính khiêng đống củi góc sân đi nấu tất niên. Rào tre hở một khe.';
export const DAY30_MONTAGE_FENCE_INSERT_AT = 2;

/**
 * Đêm 30 bản đầy đủ (story §8; D5, D19, D20, D23, D24). Mọi bong bóng ≤ 40 ký tự.
 * HUD đầu đêm: M2_HINTS.night30Match + dòng dũa (PLAN_BOARD_29.file*), rồi M2_HINTS.night30Boat.
 */
export const NIGHT30_FULL_LINES = {
  /** D5: bấm E ở gốc thúng trước giây 360. Bong bóng. */
  boatNotYet: 'Chưa có thúng. Giao thừa mới chèo vô.',
  /** T-047 #14: kiểm gốc sai (không có W4). */
  stumpEmpty: 'Chỉ có cát và vỏ ốc.',
  /** D19: Tí bấm E ở ô thoáng buồng nam đêm 30. */
  ventBoarded: 'Ô thoáng bị đóng ván.',
  /** D5: hoạt cảnh 5 s báo động trước giây 360 (HUD), rồi bong bóng Hai Lò. */
  preMidnightAlarm: 'Kẻng báo động. Đèn ghe ngoài lạch tắt.',
  preMidnightAlarmHaiLo: 'Đèn ghe tắt. Chín nó không vô nữa.',
  /** Báo động từ giây 360 (thúng còn chờ). */
  postMidnightAlarmHaiLo: 'Chạy! Thúng không chờ ai đâu!',
  /** Phục kích (Cai Hứa), từ 0:00. Khung 1 KT5 dài hơn ở ENDING_SCENES.KT5. */
  ambush: 'Đúng giờ ghê. Chú Hai không sai chữ nào.',
  /** D20 (a): phục kích trước 0:00. */
  ambushEarly: 'Sớm hơn giờ chú Hai nói. Mà đúng đường.',
  /** Vật ngã: bong bóng Hai Lò khi vật được; khi nhắm vào Cai Hứa. */
  vatNgaDone: 'Xin lỗi chú em. Nằm đó một chút.',
  vatNgaCaiHua: 'Không vật được Cai Hứa.',
  /** Bong bóng theo nhịp đêm (story §8, bảng). */
  bubbles: {
    utStart: 'Bến Than. Tui đi đây.',
    utAtWindow: 'Tui tới rồi. Dũa khi pháo nổ.',
    haiLoMatch: 'Nghe diêm xòe thì dũa.',
    tiFiling: 'Đùng! Đùng! Dũa đi chị!',
    utOneBar: 'Một thanh rồi.',
    utNoCover: 'Khoan. Chưa có pháo.',
    haiLoCaiHua: 'Đèn bão. Cai Hứa ra rồi.',
    khaiLastSingle: 'Hết pháo lẻ. Đừng dũa nữa.',
    tiWaiting: 'Còn năm phút. Lâu dữ rứa.',
    utHush: 'Suỵt.',
    /** 0:00, lần đầu được nói to. Câu của Út chỉ dùng khi đường ra chưa phải cổng phụ. */
    midnight: {
      ti_sao: 'CHÚC MỪNG NĂM MỚI!!',
      hai_lo: 'GIAO THỪA RỒI! NHẤC NÈ!',
      thay_khai: 'SỔ CÓ ĐỦ CHƯA? KIỂM LẠI!',
      ut_ren: 'LÊN MÁI! LÊN!',
    },
    tiSea: 'Con thấy biển rồi!',
    haiLoSparse: 'Nhỏ thôi. Đèn quay lại kìa.',
    chinLuoi: 'Lên đi. Nước ròng rồi.',
  },
  /**
   * Bản cũ của cảnh lỗ rào (một câu Tí, một câu mạ). Đã thay bằng FENCE_HOLE_STORY (D27, T-056 #8);
   * hai câu này vẫn nằm nguyên trong bản mới (`scene.opening.letter`, `motherLeave`). Giữ tới khi code chuyển, rồi bỏ.
   */
  fenceLetter: {
    ti_sao: 'Mạ! Thư nè. Đốt giấy dưới chum đi!',
    mother: 'Đi! Mạ ra bến chờ con.',
  },
} as const;

/**
 * Lỗ rào phía chợ, đêm 30 (story §8.2; D27; T-047 #17, #21). Bong bóng ≤ 40, khung cảnh ≤ 80.
 * HUD lần đầu đứng gần lỗ rào: M2_HINTS.night30FenceHole. Hoạt cảnh ngày 30: DAY30_MONTAGE_FENCE_LINE.
 */
export const FENCE_HOLE_STORY = {
  /**
   * Tùy chọn, ngày 28–29: lần đầu mỗi ván Tí đứng ≤ 2 ô đoạn rào tre sau đống củi (chân tường nam sân trong). Bong bóng Tí.
   * Gieo trước: ngoài rào là chợ. Không nói tới lỗ hở (ngày 27–29 chưa có).
   */
  tiDayForeshadow: 'Chợ Tết ngay sau rào. Gần rứa mà xa.',
  /** Đêm 30: Tí lần đầu đứng ≤ 3 ô lỗ rào đã mở, cùng lúc HUD. Bong bóng Tí. */
  tiNear: 'Ngõ chợ… Chỗ mạ ngồi bán bánh bèo.',
  /** Tùy chọn: người khác Tí bấm E ở ô lỗ rào. */
  notTi: 'Khe hẹp quá. Chỉ Tí chui lọt.',
  /**
   * Mạ đứng cuối ngõ, mặt hướng về nhà lao (art: tay cầm nén nhang). Bong bóng lặp khi Tí ở trong ngõ mà chưa gặp.
   * Cho người chơi biết vì sao mạ ở đó: Giao thừa, mạ ra đứng chỗ gần con nhất.
   */
  motherIdle: 'Tết rồi. Trong nớ con có ăn chi không…',
  /**
   * Cảnh gặp mạ, chỉ trên máy đang cầm Tí. Thời lượng theo chữ (GDD v2.1 §6.3), không cố định:
   * mỗi khung đứng max(1500 ms, số ký tự × 60 ms) rồi tự sang; người cầm Tí bấm E sang sớm, tối thiểu 800 ms mỗi khung.
   * Ghép khung: opening[v], reply[v], rồi `boatHint` NẾU thúng chưa đánh dấu, rồi `farewell`. 3 hoặc 4 khung.
   * Biến thể v, xét theo thứ tự:
   *   'alreadySent'       — đã có `nho_gui_tin` từ buổi thăm (nguồn `buoi_tham`). Cờ không đổi.
   *   'letterSelfWritten' — Tí đang giữ `letter_written` và có `day_chu`. Thư rời túi.
   *   'letter'            — Tí đang giữ `letter_written`, chưa có `day_chu`. Thư rời túi.
   *   'noLetter'          — còn lại (chưa viết thư, hoặc thư không ở trong túi Tí).
   * Hết cảnh, lúc mạ rời ngõ: bong bóng `motherLeave` trên đầu mạ.
   */
  scene: {
    opening: {
      alreadySent: { speaker: 'Tí Sáo', text: 'Mạ! Thư tới tay mạ chưa?' },
      letterSelfWritten: { speaker: 'Tí Sáo', text: 'Mạ! Thư con tự viết. Đốt giấy dưới chum!' },
      letter: { speaker: 'Tí Sáo', text: 'Mạ! Thư nè. Đốt giấy dưới chum đi!' },
      noLetter: { speaker: 'Tí Sáo', text: 'Mạ! Đốt xấp giấy dưới chum gạo đi!' },
    },
    reply: {
      alreadySent: { speaker: 'Mạ Tí', text: 'Tới rồi, mạ đốt rồi. Con gầy quá…' },
      letterSelfWritten: { speaker: 'Mạ Tí', text: 'Con mạ biết viết rồi… Mạ đốt liền.' },
      letter: { speaker: 'Mạ Tí', text: 'Giấy chi… Ừ, mạ đốt liền.' },
      noLetter: { speaker: 'Mạ Tí', text: 'Giấy chi… Ừ, mạ đốt liền.' },
    },
    /** Chỉ khi thúng chưa đánh dấu (chưa W4). Khớp đáp án W4 (story §10.6): phi lao cụt ngọn thứ ba tính từ miếu. */
    boatHint: { speaker: 'Mạ Tí', text: 'Chú Chín dặn: thúng úp dưới phi lao cụt thứ ba.' },
    /** Mọi biến thể. Lý do ngõ chợ không phải lối ra: đầu ngõ có đồn lính gác đêm Giao thừa. */
    farewell: { speaker: 'Mạ Tí', text: 'Đầu ngõ có lính. Đi đường biển với chú Chín!' },
  },
  /** Bong bóng mạ lúc rời ngõ, sau cảnh. Cùng câu với NIGHT30_FULL_LINES.fenceLetter.mother. */
  motherLeave: 'Đi! Mạ ra bến chờ con.',
} as const;

/** Câu của Cai Hứa, thư ký, lính đêm 30 (story §3.1, §3.2.a, §3.8, §8). Mục `night30*` và `guardNight30` ≤ 40. */
export const NPC_LINES_M2 = {
  caiHua: {
    hearVoice: ['Ồn ào chi đó? Tưởng tao điếc hả?', 'Đứng yên đó. Tao tới coi.'],
    caught: 'Khá lắm. Đi theo tao lên văn phòng.',
    searchFound: 'Giấu giỏi lắm. Lên bảng tên mà nhịn cơm.',
    stalled: ['Thầy Khải nói nhanh lên. Tôi không rảnh.', 'Đủ rồi. Về chỗ làm việc đi.'],
    scatter: 'Tản ra. Tao nhớ mặt đứa mô đứng với đứa mô.',
    night30Spot: 'Tết nhứt mà không ngủ hả?',
    night30Chase: 'Đứng yên. Tao thấy mi rồi.',
    night30Stalled: 'Thầy giáo. Thầy tưởng tao như lính hả?',
  },
  clerk: {
    mutter: ['Ba trăm sáu mươi lăm ngày… sổ gạo vẫn lệch hai đấu.', 'Giấy Tòa Sứ gửi xuống nhiều quá.'],
    hearVoice: ['Im! Đang biên sổ.', 'Suỵt! Văn phòng chớ chợ mô.'],
    caught: ['Ai cho vô đây? Lính đâu, dẫn nó về chỗ!', 'Đứng lại! Sổ sách của quan trên đó!'],
    stalled: ['Thầy muốn hỏi đơn từ chi thì đứng ngoài cửa mà nói.', 'Thôi, tui còn phải chốt sổ cuối năm.'],
  },
  guardNight30: {
    hearVoice: ['Ê! Đứng lại!', 'Ai nói đó? Đứng yên!'],
    caught: 'Bắt được một đứa! Kẻng!',
    alarm: 'Kẻng! Kẻng! Ra bãi hết!',
    /** Sau dòng kẻ chỉ điểm báo (23:40 / 0:05). */
    reinforce: 'Thêm người xuống bãi!',
  },
} as const;

/** Rọi đèn buồng đêm 28–29 (story §3.8.b; D15; T-038 #6). Bong bóng của gác hành lang buồng. */
export const LAMP_SWEEP_LINES = {
  nothing: ['Ngủ hết rồi hả. Ngủ đi.', 'Đứa mô còn thức thì nhắm mắt lại.', '…Lạnh muốn chết.'],
  nothingWomen: 'Mấy o ngủ đi. Thức khuya chi cho mệt.',
  crafting: 'Cái chi trong tay mi đó? Đưa đây!',
  stashOpen: 'Gạch chi mà lòi ra rứa? Để tao coi.',
  stashOpenWomen: 'Gầm phản có chi đó?',
  emptyBed: 'Thiếu một đứa! Nó đi mô rồi?',
  /**
   * T-063: bắt gặp đang chui ô thoáng trong lúc rọi (`catchInSweep`, kind 'crawl'; hiện code chỉ hiện "!").
   * `crawlOut`: ô bắt đầu chui (`crawl.origX/Y`) nằm trong buồng đang rọi, tức đang chui RA.
   * `crawlIn`: ô bắt đầu chui nằm ngoài buồng, tức đang chui VÔ (đi đêm về). Không phân biệt được thì dùng `crawlOut`.
   */
  crawlOut: 'Chui mô đó? Ô thoáng chớ phải cửa mô!',
  crawlIn: 'Đi chơi Tết sớm rứa hả? Đứng yên đó!',
  /**
   * T-056 #8 (D26, tùy chọn): kind 'forbidden' ở buồng nữ khi việc cấm đang làm là Mở khóa cửa buồng nữ (đường B).
   * Việc cấm khác, hoặc không cài, thì giữ `crafting` như cũ.
   */
  craftingWomen: 'O làm chi ở cửa đó? Về phản nằm!',
} as const;

/** Kẻ chỉ điểm: các dòng KHÔNG nêu tên (D3). Dòng có tên: SUSPECT_INFO.reportWalkText. */
export const INFORMER_PUBLIC_LINES = {
  /** Trên máy người bị báo. */
  reportedYou: 'Bạn vừa làm Cảnh giác +1: bị báo cáo.',
  /** Dòng "có kẻ đi báo" cho mọi máy khác. */
  reportedPublic: 'Có kẻ đi báo. Cảnh giác +1.',
  /** Khải Ăn nói hoặc Tí huýt sáo cắt ngang trong 20 s. */
  reportCut: 'Có kẻ định đi báo, nhưng bị cắt ngang.',
  /** Phụ đề tiếng Nghe lỏm. */
  eavesdropRustle: '(xột xoạt)',
} as const;

/* ============================================================================
 * Kết thúc (story §9) và màn "Sự thật" (story §13)
 * ========================================================================== */

/** Dòng đầu màn kết (EndingScene đang dùng title, subtitle, epilogue). */
export const ENDING_M2_STORIES = {
  KT1: {
    title: 'KT1 — Pháo hoa ngoài cửa biển',
    subtitle: 'Cả bốn người đã ra tới biển cùng ba phần Sổ Chạp.',
    epilogue: 'Thúng ra giữa lạch, pháo cuối tắt sau lưng. Ghe chú Chín thắp một ngọn đèn.',
  },
  KT2_four: {
    title: 'KT2 — Tết đầu tiên',
    subtitle: 'Cả bốn người đã thoát khỏi nhà lao, nhưng vẫn còn điều dang dở.',
    epilogue: 'Trên ghe cá, rạng sáng mùng một. Đòn bánh tét đã nguội.',
  },
  KT2_partial: {
    title: 'KT2 — Người ở lại',
    subtitle: 'Có người đã ra tới biển. Có người vẫn còn sau tường đá.',
    epilogue: 'Hầm biệt giam. Từ hầm bên, Ông Cả gõ: Ai · Đi? Người ở lại gõ: Đi. Có.',
  },
  KT4: {
    title: 'KT4 — Tường đá',
    subtitle: 'Không ai lên được thúng trong đêm Giao thừa.',
    epilogue: 'Bốn hầm, bốn bức tường. Tí gõ: Đi? Cả bốn cùng gõ: Đợi.',
  },
  KT5: {
    title: 'KT5 — Kẻng sớm',
    subtitle: 'Cuộc vượt ngục dừng lại ở chân tường biển.',
    epilogue: 'Đèn bão giơ cao. Cai Hứa đứng chờ đúng chỗ chú Hai đã khai.',
  },
} as const;

/**
 * Cảnh kết đầy đủ (story §9), mỗi cảnh ≤ 6 khung, rồi thẻ kết (chữ nền đen, mỗi dòng một câu). T-048.
 * Khung thay theo cờ dùng chỉ số từ 0, THAY khung cùng chỉ số, không thêm khung.
 */
export const ENDING_SCENES = {
  KT1: {
    frames: [
      { speaker: 'Chú Hai Lò', text: 'Chèo nhẹ thôi. Nước ròng đưa mình ra, khỏi gắng.' },
      { speaker: 'Út Rèn', text: 'Đèn pha quay vô trong rồi. Không ai thấy mình nữa.' },
      { speaker: 'Thầy Khải', text: 'Tí. Cầm lấy. Đọc cho họ nghe một lần, ở đất ni.' },
      { speaker: 'Tí Sáo', text: 'Trần… Văn… Lựu. Ba mươi hai tuổi. Chài lưới.' },
      { speaker: 'Tí Sáo', text: 'Ông Tám Mực. Thợ sắp chữ. Mất ngày hai mươi ba tháng Chạp.' },
      { speaker: 'Chú Hai Lò', text: 'Mùa ni cá về. Tau biết.' },
    ],
    /**
     * Thứ tự áp: noDayChu, choNhau, bepThuNhan, nhoGuiTin.
     * Trùng chỉ số 5: bepThuNhan thắng. Khi đó câu của mạ Tí dời sang chỉ số 1 nếu không có choNhau;
     * có choNhau thì mạ Tí chỉ có trong ảnh cuối, không thoại.
     */
    noDayChu: {
      2: { speaker: 'Thầy Khải', text: 'Để tôi đọc. Cho họ nghe một lần, ở đất ni.' },
      3: { speaker: 'Thầy Khải', text: 'Trần Văn Lựu. Ba mươi hai tuổi. Chài lưới.' },
      4: { speaker: 'Tí Sáo', text: 'Thầy đọc chậm thôi. Con muốn nhớ hết.' },
    },
    choNhau: { 1: { speaker: 'Út Rèn', text: 'Đi đủ bốn người. Rứa là Tết.' } },
    /** Hai Lò im lặng chèo, Út đặt tay lên vai ông (ảnh). */
    bepThuNhan: { 5: { speaker: 'Út Rèn', text: 'Chèo đi chú. Về tới nhà rồi tính.' } },
    nhoGuiTin: { speaker: 'Mạ Tí', text: 'Thằng ni! Tết nhứt mà đi mô cho mạ chờ?' },
    cards: {
      always: [
        'Mùa xuân năm ấy, Sổ Chạp đủ ba phần được in trên tờ Lạch Xuân.',
        'Cai Hứa bị cách chức. Những người ở lại không bị trả thù.',
      ],
      tinBacSi: 'Bác sĩ Marchand xin về nước. Ông giữ một tờ báo trong hành lý.',
      giupBayThan: 'Mạ của Bảy Thận qua được mùa đông.',
      /** H3 = a, theo người đã nhận. */
      h3Confessor: {
        ti_sao: 'Tí Sáo đã nhận tội thay cả buồng. Không ai quên.',
        hai_lo: 'Chú Hai Lò đã nhận tội thay cả buồng. Không ai quên.',
        thay_khai: 'Thầy Khải đã nhận tội thay cả buồng. Không ai quên.',
        ut_ren: 'Út Rèn đã nhận tội thay cả buồng. Không ai quên.',
      },
      /** Út đã nhận ra kẻ chỉ điểm và H3 vạch đúng (story §2.4). */
      utNoRevenge: 'Út không trả thù. Cô để cuốn sổ làm việc đó.',
    },
  },
  KT2_four: {
    frames: [
      { speaker: 'Chú Hai Lò', text: 'Bánh tét nguội rồi. Ăn đi. Tết thì phải ăn bánh.' },
      { speaker: 'Tí Sáo', text: 'Bánh ngon hơn trong lao. Răng rứa hè?' },
      { speaker: 'Út Rèn', text: 'Vì ngoài ni có gió.' },
      { speaker: 'Thầy Khải', text: 'Những cái tên vẫn còn trong đó.' },
      { speaker: '', text: '' },
      { speaker: 'Tí Sáo', text: 'Năm sau mình vô lấy hè?' },
    ],
    /** Chỉ số khung lấy câu theo lý do chưa đạt KT1 (khung rỗng ở trên). */
    reasonSlot: 4,
    /** Lấy lý do đầu tiên khớp theo thứ tự: sổ, chỉ điểm, bị thương. */
    reasons: {
      ledgerNone: { speaker: 'Thầy Khải', text: 'Không trang nào ra được. Thì mình nhớ lấy tên mà kể lại.' },
      ledgerOne: { speaker: 'Thầy Khải', text: 'Mình mang ra được một phần sổ. Hai phần kia còn chờ.' },
      ledgerTwo: { speaker: 'Thầy Khải', text: 'Mình mang ra được hai phần sổ. Phần kia còn chờ.' },
      informer: { speaker: 'Út Rèn', text: 'Hắn còn trong đó. Người ở lại sẽ khổ.' },
      injured: { speaker: 'Chú Hai Lò', text: 'Cái thằng lính đó… nó cũng có mạ.' },
    },
  },
  KT2_partial: {
    frames: [
      { speaker: '', text: 'Người ở lại ngồi dựa tường. Tiếng sóng rất xa.' },
      { speaker: '', text: '' },
      { speaker: '', text: 'Từ hầm bên, Ông Cả gõ: Ai · Đi?' },
      { speaker: '', text: 'Người ở lại gõ trả lời: Đi. Có.' },
      { speaker: 'Ông Cả', text: 'Rứa là được rồi. Ngủ đi con.' },
    ],
    /** Chỉ số khung lấy câu của người ở lại. Nhiều người ở lại: mỗi người một khung, tối đa 2; người thứ ba chỉ gõ. */
    stayerSlot: 1,
    stayerLines: {
      ti_sao: 'Mấy người đi được là con vui rồi. Thiệt đó.',
      hai_lo: 'Tau ở lại cũng được. Ba tháng nữa tau về.',
      thay_khai: 'Còn một đứa nhỏ trong lao chưa biết chữ. Việc của tôi.',
      ut_ren: 'Tui chờ được. Sắt nguội lâu lắm mới gãy.',
    },
    /** Thay câu của Hai Lò khi `bep_khai`. */
    haiLoKhaiLine: 'Đáng đời tau.',
  },
  /** Thẻ kết dùng chung cho cả hai biến thể KT2. */
  KT2_cards: {
    /** `[người đi]` = tên ngắn (TRUTH_SCREEN_FULL.shortNames) của người đã lên thúng; 4 người thì "cả bốn người". `[số]` = một, hai, ba. */
    ledgersOut: 'Ở ngoài, [người đi] mang theo [số] phần Sổ Chạp.',
    noLedger: 'Ở ngoài, [người đi] ra tới biển, chưa mang được trang sổ nào.',
    nhoGuiTin: 'Dưới chum gạo nhà Tí, xấp giấy đã thành tro. Mạ Tí đứng chờ ở bến.',
    tinBacSi: 'Bác sĩ Marchand nhìn ra cửa biển từ hiên trạm xá, không nói gì.',
    giupBayThan: 'Mạ của Bảy Thận qua được mùa đông.',
    /** H3 = a: dùng ENDING_SCENES.KT1.cards.h3Confessor. */
  },
  KT4: {
    frames: [
      { speaker: '', text: 'Kẻng báo động. Rồi im.' },
      { speaker: '', text: 'Hầm 1. Tí gõ: Ai?' },
      { speaker: '', text: 'Hầm 2. Hai Lò gõ: Có. Hầm 3. Út gõ: Có. Hầm 4. Khải gõ: Có.' },
      { speaker: '', text: 'Tí gõ: Đi?' },
      { speaker: '', text: 'Cả bốn gõ cùng lúc: Đợi.' },
      { speaker: 'Ông Cả', text: 'Năm sau còn Giao thừa. Tết thì năm mô cũng tới.' },
    ],
    /** Thay khung 0 khi ván KT4 không có báo động (hết 0:15 mà chưa ai lên thúng). */
    frame0NoAlarm: { speaker: '', text: 'Pháo tắt. Ngoài lạch, thúng đã đi. Rồi im.' },
    cards: {
      ledgerStill: 'Sổ Chạp vẫn nằm sau viên gạch dưới hình con cá.',
      ledgerTaken: 'Phần Sổ Chạp mang theo đã bị tịch thu.',
      nhoGuiTin: 'Ở chợ Cửa Lạch, mạ Tí đã đốt xấp giấy dưới chum gạo.',
      h3Confessor: {
        ti_sao: 'Trong buồng giam, người ta vẫn nhắc Tí Sáo đã chịu thay cả buồng.',
        hai_lo: 'Trong buồng giam, người ta vẫn nhắc chú Hai Lò đã chịu thay cả buồng.',
        thay_khai: 'Trong buồng giam, người ta vẫn nhắc thầy Khải đã chịu thay cả buồng.',
        ut_ren: 'Trong buồng giam, người ta vẫn nhắc Út Rèn đã chịu thay cả buồng.',
      },
    },
  },
  KT5: {
    /** Cảnh 1, chân tường biển. Không nhạc. */
    scene1: [
      { speaker: 'Cai Hứa', text: 'Đúng giờ ghê. Chú Hai nói không sai một chữ.' },
      { speaker: '', text: 'Cả nhóm quay nhìn Hai Lò.' },
      { speaker: 'Tí Sáo', text: 'Chú…' },
      { speaker: '', text: 'Cai Hứa lấy Sổ Chạp, ném vào đống lửa đốt vàng mã.' },
      { speaker: 'Thầy Khải', text: 'Trần Văn Lựu. Lê Thị Gái. Phan Văn Mót…' },
      { speaker: 'Cai Hứa', text: 'Đọc đi. Đọc cho lửa nó nghe.' },
    ],
    /** D20 (a): thay khung 0 khi phục kích xảy ra trước giây 360. */
    scene1Frame0Early: { speaker: 'Cai Hứa', text: 'Tụi bây ra sớm hả? Sớm hơn giờ chú Hai nói. Mà đúng đường.' },
    /** Thay khung 3 khi nhóm không mang phần Sổ Chạp nào. */
    scene1Frame3NoLedger: { speaker: '', text: 'Cai Hứa lục từng người. Không thấy sổ. Lửa vàng mã vẫn cháy.' },
    /** Cảnh 2, sau Tết, nhà Hai Lò. */
    scene2: [
      { speaker: '', text: 'Sau Tết. Nhà Hai Lò, xóm chài. O Lài đưa nén nhang.' },
      { speaker: 'O Lài', text: 'Ông về rồi. Thắp cho ông bà một nén đi.' },
      { speaker: '', text: 'Hai Lò cầm nhang. Tay không đưa lên được.' },
      { speaker: 'Thằng Cò', text: 'Ba ơi, răng ba không thắp?' },
      { speaker: '', text: 'Không có câu trả lời.' },
    ],
    cards: [
      'Hai Lò được rút án. Vợ con ông bình yên.',
      'Khải chép lại được mười một cái tên, bằng trí nhớ.',
      'Út nhìn chú Hai rất lâu. Rồi quay đi.',
    ],
  },
} as const;

/**
 * Màn "Sự thật" (story §13; T-048 #4). Thứ tự: mở đầu, Hai Lò, Tí, Khải, Út, Bảy Thận & Marchand,
 * kẻ chỉ điểm (SUSPECT_INFO.truthRevealLine, truthBenThanLine), Nghe lỏm, nhật ký Hội ý, điều kiện KT1 còn thiếu.
 */
export const TRUTH_SCREEN_FULL = {
  /** Tên ngắn dùng để điền `[người đi]`, `[người ở lại]`, `[tên]` trong lời kể. Viết hoa chữ đầu nếu đứng đầu câu. */
  shortNames: { ti_sao: 'Tí', hai_lo: 'chú Hai Lò', thay_khai: 'thầy Khải', ut_ren: 'Út' },
  openers: {
    KT1: 'Cả bốn người đã ra tới biển cùng ba phần Sổ Chạp.',
    KT2_four: 'Cả bốn người đã thoát khỏi nhà lao, nhưng vẫn còn điều dang dở.',
    /** `[số]` viết hoa: Một, Hai, Ba. */
    KT2_partial: '[số] người đã ra tới biển. [người ở lại] vẫn còn sau tường đá.',
    KT4: 'Không ai lên được thúng trong đêm Giao thừa.',
    KT5: 'Cuộc vượt ngục dừng lại ở chân tường biển.',
  },
  haiLo: {
    khaiThuNhan: 'Chú Hai Lò đã khai, vì vợ con. Rồi chú thú nhận, và báo cho Cai Hứa giờ giả.',
    khaiCongPhu: 'Chú Hai Lò khai đường mái, vì vợ con. Nhóm lại đi cổng phụ. Chú chưa từng kể.',
    khaiMai: 'Chú Hai Lò đã khai, vì vợ con. Cai Hứa đứng chờ đúng chỗ.',
    /** `bep_khai && !bep_thu_nhan && duong_ra == 'none'`. */
    khaiNoExit: 'Chú Hai Lò đã khai đường mái, vì vợ con. Không ai kịp ra tới đó.',
    im: 'Cai Hứa nhắc tên vợ con chú Hai Lò. Chú không nói một chữ.',
    vatNga: 'Trên đường ra, chú Hai Lò đã vật ngã một người lính gác.',
  },
  ti: {
    /** Nguồn `buoi_tham` (thư qua o Lài), có / không `day_chu`. */
    nhoGuiTinDayChu: 'Tí Sáo đã tự viết thư cho mạ. Xấp giấy dưới chum gạo đã được đốt.',
    nhoGuiTin: 'Tí Sáo đã gửi được thư cho mạ, nhờ thầy Khải viết giùm.',
    /** T-056 #8 (D27). Nguồn `lo_rao`: Tí gặp mạ ở ngõ chợ, không mang thư theo. */
    loRao: 'Đêm Giao thừa, Tí Sáo chui rào ra chợ, tự nói với mạ. Không cần thư.',
    /** Nguồn `lo_rao`, Tí trao thư lúc gặp, có `day_chu`. */
    loRaoLetterDayChu: 'Đêm Giao thừa, Tí Sáo chui rào ra chợ, trao tận tay mạ lá thư tự viết.',
    /** Nguồn `lo_rao`, Tí trao thư lúc gặp, chưa `day_chu`. */
    loRaoLetter: 'Đêm Giao thừa, Tí Sáo chui rào ra chợ, trao mạ lá thư thầy Khải viết giùm.',
    /** Thêm một dòng SAU nhoGuiTin / nhoGuiTinDayChu khi nguồn là `buoi_tham` mà đêm 30 Tí vẫn ra gặp mạ. */
    metMotherToo: 'Đêm Giao thừa, Tí Sáo còn chui rào ra chợ, gặp mạ thêm một lần.',
    notSent: 'Thư cho mạ của Tí Sáo chưa bao giờ ra khỏi nhà lao.',
  },
  khai: {
    toldDrawer: 'Thầy Khải đã nói ra chỗ giấu phần 3 của Sổ Chạp.',
    keptDrawer: 'Thầy Khải giữ kín chỗ giấu phần 3 đến cùng.',
    dayChu: 'Thầy Khải đã giữ lời hứa với ông Tám: một đứa nhỏ trong lao đã biết chữ.',
  },
  ut: {
    /** `[ngày]` = 27, 28 hoặc 29. "Nói ra đúng lúc" = H3 vạch đúng. */
    recognizedSpoke: 'Út đã nhận ra kẻ chỉ điểm ngày [ngày], và nói ra đúng lúc.',
    recognizedSilent: 'Út đã nhận ra kẻ chỉ điểm từ ngày [ngày] nhưng không nói.',
    notRecognized: 'Út chưa từng đứng đủ gần người đã dẫn lính vào Bến Than.',
    /** T-056 #8 (D26): thêm một dòng SAU dòng Út ở trên, nếu Út dự đối chất từ cửa sổ (đêm 29). */
    confrontFromWindow: 'Đêm 29, Út leo mái tới song cửa sổ, cùng cả buồng hỏi chuyện chú Hai Lò.',
  },
  bayThanMarchand: {
    giupBayThan: 'Gói thuốc ho giúp mạ Bảy Thận qua cơn nguy. Đêm đó, anh lính trẻ ngó ra biển.',
    noBayThan: 'Bảy Thận vẫn giữ đúng lệnh gác cổng phụ suốt đêm Giao thừa.',
    tinBacSi: 'Bác sĩ Marchand đã trao lại hộp thuốc cũ của ông Tám.',
  },
  /** `lo_ke_hoach`: `[nơi]` = tên khu (vd "nhà ăn"), `[ngày]` = 27–29. */
  eavesdrop: 'Hắn đã nghe lỏm cả nhóm bàn ở [nơi], ngày [ngày].',
  /** Nhật ký Hội ý (3 dòng + đối chất nếu có). `[tên]` = tên đầy đủ (CHARACTERS hoặc SUSPECT_INFO.name). */
  councilLog: {
    h1: {
      a: 'Ngày 27 (Tai mắt): Thử tin giả.',
      b: 'Ngày 27 (Tai mắt): Giấu kín.',
      c: 'Ngày 27 (Tai mắt): Nhờ bác sĩ Marchand.',
    },
    h3: {
      a: 'Ngày 28 (Thuốc lào lậu): [tên] nhận tội thay buồng.',
      bRight: 'Ngày 28 (Thuốc lào lậu): Vạch mặt [tên]. Đúng người.',
      bWrong: 'Ngày 28 (Thuốc lào lậu): Vạch mặt [tên]. Sai người.',
      c: 'Ngày 28 (Thuốc lào lậu): Cả buồng im lặng.',
    },
    h5: {
      a: 'Đêm 30 (Cửa sổ): Chờ nhau cùng đi.',
      b: 'Đêm 30 (Cửa sổ): Đi trước ra bãi.',
    },
    confront: {
      confess: 'Ngày 29 (Đối chất): Chú Hai Lò thú nhận.',
      deny: 'Ngày 29 (Đối chất): Chú Hai Lò chối.',
      branchB: 'Ngày 29 (Đối chất): Chú Hai Lò không khai. Cả nhóm đã hỏi oan.',
    },
  },
  /** Chỉ hiện các mục thật sự thiếu, nối bằng `kt1MissingSeparator` sau `kt1MissingPrefix`. `[n]` = 1, 2, 3. */
  kt1MissingPrefix: 'Còn thiếu: ',
  kt1MissingSeparator: ' · ',
  kt1Missing: {
    ledger: 'Sổ Chạp phần [n]',
    informer: 'Kẻ chỉ điểm chưa lộ',
    injured: 'Có người bị thương',
    stayed: 'Có người ở lại',
  },
} as const;
