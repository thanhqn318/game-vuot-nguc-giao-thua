// Đã rà 12+ (không dùng <, >, mũi tên để tương thích font-vn-18.json)
import { ActorId, SuspectId } from '../sim/types';

export const SUSPECT_INFO: Record<
  SuspectId,
  {
    name: string;
    publicNote: string;
    rhythmDesc: string;
    tapDurationsMs: readonly number[];
    clue1Text: string;
    clue2Text: string;
    utWalkText: string;
    h3AccuseText: string;
    h3InnocentReply: string;
    truthMotive: string;
  }
> = {
  tu_keo: {
    name: 'Tư Kéo',
    publicNote: 'Phu kéo xe mướn ngoài chợ, hay lảng vảng quanh nhà ăn.',
    rhythmDesc: '3 nhịp ngắn, nhanh, liền nhau',
    tapDurationsMs: [90, 90, 90],
    clue1Text: 'Biên nhận nhà xe Phước Thạnh — miễn tiền thuê tháng Chạp cho vợ Tư. Theo lời thầy Cai.',
    clue2Text: 'Ông Cả gõ 3 nhịp ngắn, nhanh, liền nhau: "Bước người kéo xe. Tui nghe hoài ngoài chợ."',
    utWalkText: 'Cái dáng đi này… Tư Kéo.',
    h3AccuseText: 'Không phải chúng tui. Thằng Tư Kéo nhận giấy nhà xe của Cai Hứa hồi đầu tháng.',
    h3InnocentReply: 'Tư Kéo: "Tui nghèo thiệt, nhưng tui không bán anh em!"',
    truthMotive: 'Cai Hứa hứa trừ nợ thuê xe cho vợ Tư nếu chỉ điểm đúng lúc.',
  },
  do_luong: {
    name: 'Ông Đồ Lương',
    publicNote: 'Thầy đồ già chống gậy gỗ, hay chép chữ thuê ở hành lang.',
    rhythmDesc: '1 nhịp dài, 1 nhịp ngắn, nghỉ, lặp lại',
    tapDurationsMs: [380, 90],
    clue1Text: 'Giấy miễn sưu và tráp mực đỏ đóng dấu Phủ cho con trai ông Đồ Lương.',
    clue2Text: 'Ông Cả gõ 1 dài, 1 ngắn, nghỉ, lặp lại: "Tiếng gậy gỗ gõ nhịp trên nền đá trước cửa VP."',
    utWalkText: 'Cái dáng chống gậy này… Ông Đồ Lương.',
    h3AccuseText: 'Không phải tụi tui. Ông Đồ Lương giữ tráp chữ của phủ sứ trong bọc áo.',
    h3InnocentReply: 'Ông Đồ Lương: "Già rồi mà còn bị hàm oan. Thật đau lòng!"',
    truthMotive: 'Cai Hứa dọa rút giấy miễn sưu của con trai ông ở quê.',
  },
  nam_cuoi: {
    name: 'Năm Cười',
    publicNote: 'Tay buôn vặt lệch vai phải, hay cười khà dưới nhà bếp.',
    rhythmDesc: 'ngắn, ngắn, dài đều nhịp',
    tapDurationsMs: [100, 100, 380],
    clue1Text: 'Tờ phiếu lĩnh đường phèn và giấy bảo kê gánh hàng chợ Đồng Ba cho bà Năm.',
    clue2Text: 'Ông Cả gõ ngắn, ngắn, dài đều nhịp: "Vừa đi vừa huýt khẽ, vai phải quẹt vách hầm."',
    utWalkText: 'Cái vai lệch bên phải kia… Năm Cười.',
    h3AccuseText: 'Không phải tụi tui. Tên Năm Cười nhận phiếu bảo kê gánh hàng ngoài chợ.',
    h3InnocentReply: 'Năm Cười: "Tui buôn bán thật, chớ chưa từng hại bạn tù bao giờ!"',
    truthMotive: 'Cai Hứa hứa giữ chỗ bán cho vợ Năm ngoài chợ Đồng Ba.',
  },
};

export const H1_STORY = {
  id: 'H1',
  title: 'Hội ý H1 (11:00 Ngày 27): Làm gì với tai mắt?',
  options: [
    { key: 'a' as const, label: 'a) Thử bằng tin giả (Khải rải chỗ giấu giả ngày 28)' },
    { key: 'b' as const, label: 'b) Giấu kín (kẻ chỉ điểm tạm im tới hết ngày 28)' },
    { key: 'c' as const, label: 'c) Nhờ bác sĩ Marchand (giờ khám nhận Sổ Chạp 2 + Thuốc, Khải +20 Nghi ngờ)' },
  ],
  aiLeans: { ti_sao: 'a', hai_lo: 'c', thay_khai: 'a', ut_ren: 'b' } as Record<ActorId, 'a' | 'b' | 'c'>,
  results: {
    a: 'Thầy Khải: "Ngày mai tui sẽ thử từng tên bằng một chỗ giấu giả."',
    b: 'Út Rèn: "Tạm giữ kín hết. Đừng cho ai đoán mình biết gì."',
    c: 'Hai Lò: "Nhờ bác sĩ Marchand ở trạm xá. Tui giữ chân phụ cho thầy."',
  },
} as const;

export const H3_FULL_OPTIONS = {
  a: 'a) Một người nhận hết (biệt giam sáng 29, +15 Gắn bó)',
  bPrefix: 'b) Vạch mặt:',
  c: 'c) Tất cả im lặng (Cảnh giác +1, cả nhóm -5 Gắn bó)',
  unmaskSuccessSuffix: 'Lính áp giải kẻ chỉ điểm đi nơi khác!',
  unmaskFailMsg: 'Vạch mặt sai! Cảnh giác +1, người bỏ phiếu mất -15 Gắn bó.',
  silentMsg: 'Cả hàng im lặng. Cai Hứa nổi giận (+1 Cảnh giác, -5 Gắn bó).',
} as const;

export const H5_STORY = {
  id: 'H5',
  title: 'Hội ý H5 (23:55 Đêm 30): Chờ hay đi?',
  options: [
    { key: 'a' as const, label: 'a) Chờ nhau ở cửa sổ (khóa song sắt tới khi vào vòng 3 ô hoặc 60 s)' },
    { key: 'b' as const, label: 'b) Đi trước (mở song ngay, người muộn tự đuổi theo)' },
  ],
  aiLeans: { ti_sao: 'a', hai_lo: 'a', thay_khai: 'b', ut_ren: 'a' } as Record<ActorId, 'a' | 'b'>,
  results: {
    a: 'Nhóm quyết định chờ đủ người mới bật song thoát.',
    b: 'Nhóm quyết định bật song mở đường trước, người muộn chạy theo sau.',
  },
} as const;

export const CONFRONT_STORY = {
  title: 'Đối chất Chú Hai Lò (19:00 Ngày 29)',
  guardPassNote: '(Lính đi ngang — tạm dừng)',
  branchAPrompt: 'Nhóm hỏi chú Hai Lò về bát cá và vệt gác chân tường biển.',
  confessText: 'Hai Lò: "Tui khai đường mái… Nhưng tui chỉ giờ giả là một giờ sáng! Lính chưa ra kịp đâu."',
  denyText: 'Hai Lò: "Đừng hỏi nữa. Tui không bán anh em!"',
  branchBText: 'Hai Lò: "Tui không nói gì với Cai Hứa hết! Tụi bây nghi oan cho tau!" (-10 Gắn bó)',
} as const;

export const DAY30_MONTAGE_LINES = [
  'Ngày Ba mươi Tết. Không gọi lao động.',
  'Sân giữa dọn nước trà, bánh tét phát mỗi buồng hai đòn.',
  'Ai cũng im hơn mọi ngày. Hai Lò ngồi lau cái nồi đồng.',
  'Ngoài cổng chính treo câu đối giấy đỏ: "Xuân an khang — Ngục nghiêm minh."',
] as const;

export const ENDING_M2_STORIES = {
  KT1: {
    title: 'KT1 — Pháo hoa ngoài cửa biển (Kết thúc thật)',
    subtitle: 'Bốn người, ba phần Sổ Chạp, kẻ chỉ điểm đã lộ — không ai bị thương.',
    epilogue: 'Thúng gỗ tách khỏi bãi lạch lúc pháo ngoài cửa biển vẫn còn sáng trời đêm mùng một.',
  },
  KT2_four: {
    title: 'KT2 — Tết đầu tiên',
    subtitle: 'Cả bốn người đã ra khỏi tường đá, nhưng vẫn còn điều chưa trọn.',
    epilogue: 'Sóng ngoài lạch lạnh, nhưng cả bốn nắm chặt tay nhau trong bóng đêm.',
  },
  KT2_partial: {
    title: 'KT2 — Người ở lại',
    subtitle: 'Không phải ai cũng kịp lên thúng trước giờ pháo tàn.',
    epilogue: 'Trong buồng giam trống, hai tiếng gõ khẽ vang lên từ góc hầm: "Đi. Có."',
  },
  KT4: {
    title: 'KT4 — Tường đá',
    subtitle: 'Không ai lên được thúng trước lúc rạng mùng một.',
    epilogue: 'Cả bốn bị đưa xuống hầm biệt giam. Qua bức tường đá lạnh: "Ai? — Có — Đi? — Đợi."',
  },
  KT5: {
    title: 'KT5 — Kẻng sớm',
    subtitle: 'Cai Hứa đứng sẵn dưới chân tường biển từ nửa đêm.',
    epilogue: 'Chân dây móc vừa chạm cát, tiếng kẻng sớm đã vang khắp trại. Không một phát pháo nào che nổi.',
  },
} as const;
