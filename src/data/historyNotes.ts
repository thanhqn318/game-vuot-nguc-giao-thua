// Đã rà 12+ (trích trực tiếp từ docs/story.md §14.1, không dùng <, >, mũi tên)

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
      '- Thời Pháp thuộc, nhiều người Việt Nam bị giam trong các nhà lao vì hoạt động yêu nước, viết báo, rải truyền đơn, bên cạnh những người dân nghèo bị bắt vì nấu rượu, buôn muối ngoài quy định độc quyền của chính quyền thuộc địa.',
      '- Trong nhiều nhà tù thời kỳ này, các tù nhân yêu nước đã chia nhau cái chữ, dạy học, chép sách, làm báo viết tay — truyền thống được lịch sử nhắc tới với tên gọi "biến nhà tù thành trường học".',
      '- Việc gõ tường để liên lạc qua buồng giam từng xuất hiện ở nhiều nhà tù trên thế giới. Bộ mã gõ 12 từ trong trò chơi là sáng tác riêng để người chơi dễ học và phối hợp, không lấy từ bất kỳ hệ thống mật mã có thật nào.',
      '- Ký ức Tết trong lao: những gánh cơm Tết, đòn bánh tét người nhà gửi vào, và khoảnh khắc lặng lẽ hướng về quê nhà lúc Giao thừa.',
    ],
  },
  {
    heading: 'Điều chúng tôi cố ý không làm.',
    paragraphs: [
      '- Không tái hiện bất kỳ cuộc vượt ngục có thật nào. Trò chơi cũng chủ động không dùng đường cống thoát ra ngoài để giữ sự tách biệt rõ ràng với các sự kiện lịch sử có thật.',
      '- Không bôi nhọ người thật, không gán tội cho dân tộc nào. Mỗi nhân vật — dù là người tù, người lính, thầy thuốc hay cai ngục — đều được khắc họa như một con người trong hoàn cảnh riêng của mình.',
      '- Không tô vẽ bạo lực. Không có cái chết nào diễn ra trong quá trình chơi.',
    ],
  },
  {
    heading: 'Vì sao là đêm Giao thừa.',
    paragraphs: [
      'Vì Giao thừa là lúc người Việt hướng về gia đình nhiều nhất. Và vì trong bối cảnh thập niên 1930, tiếng pháo đêm Giao thừa đủ lớn để che đi tiếng dũa sắt trên song cửa.',
    ],
  },
  {
    heading: 'Đọc thêm.',
    paragraphs: [
      'Nếu bạn muốn tìm hiểu thêm về lịch sử các nhà tù thời thuộc địa và đời sống tinh thần của những người tù yêu nước Việt Nam đầu thế kỷ XX, có thể tham khảo các khu di tích lịch sử nhà tù (như Hỏa Lò, Côn Đảo, Sơn La, Thừa Phủ) cùng các công trình nghiên cứu, tư liệu trưng bày và hồi ký được lưu giữ tại bảo tàng.',
    ],
  },
];

export const HISTORY_DRAFT_NOTE =
  '[Bản nháp chờ kiểm chứng sử: 23 mục kiểm chứng nội bộ ở story.md mục 14.2 đang chờ người hiểu sử rà soát trước phát hành.]';
