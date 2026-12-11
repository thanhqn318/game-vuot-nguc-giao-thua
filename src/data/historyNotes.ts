// Đã rà 12+ (đồng bộ docs/story.md §14.1 bản NHÁP v1.5 sửa, bỏ ghi chú nội bộ trong ngoặc vuông; không dùng <, >, mũi tên)

export interface HistoryBlock {
  heading: string;
  paragraphs: readonly string[];
}

export const HISTORY_NOTES_BLOCKS: readonly HistoryBlock[] = [
  {
    heading: 'Câu chuyện này là hư cấu.',
    paragraphs: [
      'Nhà lao Cửa Lạch, thị xã Cửa Lạch, làng Bến Than, tờ báo "Lạch Xuân" và toàn bộ nhân vật — Tí Sáo, Hai Lò, thầy Khải, Út Rèn, Cai Hứa, Delorme, Marchand, Bảy Thận, Ông Cả Sóng, Tám Mực, Tư Kéo, Ông Đồ Lương, Năm Cười — đều do chúng tôi sáng tác. Không ai trong số họ là người có thật. Cuốn Sổ Chạp và những cái tên trong đó cũng là hư cấu.',
    ],
  },
  {
    heading: 'Điều chúng tôi lấy cảm hứng.',
    paragraphs: [
      '- Thời Pháp thuộc, nhiều người Việt Nam bị giam trong các nhà lao vì hoạt động yêu nước, viết báo, rải truyền đơn (cần kiểm chứng); bên cạnh họ có cả những người dân nghèo bị bắt vì nấu rượu, buôn muối ngoài quy định độc quyền của chính quyền thuộc địa (cần kiểm chứng).',
      '- Trong một số nhà tù thời kỳ này, tù nhân đã dạy chữ cho nhau, chép sách, làm báo viết tay (cần kiểm chứng).',
      '- Việc gõ tường để liên lạc giữa các buồng giam từng xuất hiện ở nhiều nhà tù trên thế giới (cần kiểm chứng). Bộ mã gõ 12 từ trong trò chơi là sáng tác riêng để người chơi dễ học và phối hợp, không lấy từ bất kỳ hệ thống mật mã có thật nào.',
      '- Ký ức Tết trong lao: gánh cơm Tết, đòn bánh tét người nhà gửi vào (cần kiểm chứng: việc người nhà được gửi đồ Tết vào nhà lao tỉnh thời đó), và khoảnh khắc lặng lẽ hướng về quê nhà lúc Giao thừa.',
    ],
  },
  {
    heading: 'Điều chúng tôi cố ý không làm.',
    paragraphs: [
      '- Không tái hiện bất kỳ cuộc vượt ngục có thật nào. Trò chơi cũng không dùng lối thoát qua đường cống.',
      '- Không bôi nhọ người thật, không gán tội cho dân tộc nào. Mỗi nhân vật — dù là người tù, người lính, thầy thuốc hay cai ngục — đều được khắc họa như một con người trong hoàn cảnh riêng của mình.',
      '- Không tô vẽ bạo lực. Không có cái chết nào diễn ra trong quá trình chơi.',
    ],
  },
  {
    heading: 'Vì sao là đêm Giao thừa.',
    paragraphs: [
      'Vì Giao thừa là lúc người Việt hướng về gia đình nhiều nhất. Và vì trong câu chuyện này, tiếng pháo Giao thừa đủ lớn để che đi tiếng dũa sắt trên song cửa.',
    ],
  },
];

export const HISTORY_DRAFT_NOTE =
  '[Bản nháp. Chưa được kiểm chứng. Các câu có dấu (cần kiểm chứng) đang chờ người hiểu sử rà soát trước khi phát hành.]';
