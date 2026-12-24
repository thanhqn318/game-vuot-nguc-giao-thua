# Vượt Ngục Giao Thừa — Nhà lao Cửa Lạch · GDD v2.3

> Người viết: `game-designer` · Ngày: 2026-12-01 (cập nhật 2026-12-02) · slug: `vuot-nguc-giao-thua`
> **v1.1 = đã sửa theo `studio/reviews/gdd-vuot-nguc-giao-thua.md` (B1–B6 + một số mục không chặn). v1.2 = sửa đợt 2: rà lại B1–B6, vá "huýt sáo miễn phí", luật "Tản ra", số đo T1–T5, đánh dấu 3 đề xuất cắt. v1.3 = sửa đợt 3: C1–C4 của bản duyệt mục 8 + ghi chú art từ Producer. v1.4 = sửa đợt 4: điều kiện D1 (khóe mắt gác đứng), bổ sung từ spec T-004, chốt âm gõ tường, trả lời 3 câu hỏi level-designer. v1.5 = sửa đợt 5 (`game-designer`): chốt & đóng 6 mục không chặn trước M2 ở §14 mục 9 (a–f). v1.6 = sửa đợt 6 (T-023): R1, E1–E4 của bản duyệt mục 12. v1.7 = sửa đợt 8: làm rõ điều kiện KT5 (§7.5) khi rà spec M2. v1.8 = sửa đợt 9: theo bản duyệt spec M2 (review mục 14): thúng chỉ vào lúc 0:00, ca biên phục kích, rọi đèn đêm 28–29, W2 dừng đồng hồ. v1.9 = sửa đợt 10: theo review mục 15: đổi gác 0:05 (thưởng cho dũa trong pháo lẻ), luật AI Theo khớp T-004, công thức báo động sau 0:00, đèn pha nón 18°, Cai Hứa vòng 31 s, "hết câu" gõ tường tính chung. v2.0 = sửa đợt 11: quyết định chủ dự án 2026-12-24 (giữ đường B đêm 28–29 và lỗ rào phía chợ, làm ở M2; cắt điện thoại làm máy khách online), đồng bộ chữ với T-056. v2.1 = sửa đợt 12: theo review mục 16 (người theo làm xong thao tác dở khi người dẫn bị bắt; vùng đêm của Út và khung 45 s; mạ chỉ trên máy cầm Tí; replay vàng không phụ thuộc đường B, lỗ rào) và chữ T-056 #8 (thời lượng cảnh gặp mạ, "nấu tất niên"). v2.2 = sửa đợt 13: theo review mục 17 (nghi phạm vắng mặt ban đêm 28–29; giấu `nho_gui_tin`, thư và thao tác gặp mạ của Tí với máy khác). v2.3 = sửa đợt 14: theo QA T-036a, T-038, T-039 (lùa về buồng 18:30, độ dài ngày, chạm 100 → hầm từ mọi nguồn, AI Theo lịch đi trạm, phím R 3 bước ban ngày).** Danh sách thay đổi kèm số mục: cuối tài liệu, mục **15**.
> Nguồn: `studio/pitches/owner-vuot-nguc-final.md` (bản chốt khái niệm, đã áp phản biện giọng nói — mục 15.2) · `studio/reviews/owner-vuot-nguc.md` · `studio/reviews/owner-vuot-nguc-voice.md` · `studio/tech/voice-netcode-feasibility.md`.
> **Tài liệu này là nguồn sự thật cho cả đội.** Chỗ nào khác với bản khái niệm thì theo GDD.
> Tài liệu song song (không viết ở đây): `docs/story.md` (`narrative-writer`: thế giới, lời thoại, 3 nghi phạm Tư Kéo / Ông Đồ Lương / Năm Cười, manh mối, đố chữ, khuynh hướng AI, kết thúc, "Sự thật"), `docs/art-style.md` (`pixel-artist`), `docs/TECH.md` (`tech-lead`). GDD chỉ dẫn chiếu tới `story.md` (ghi "story §x"), không chép lời.
> Đánh dấu **(cần kiểm chứng)** ở mọi dữ kiện lịch sử / kỹ thuật chưa chắc chắn. Đánh dấu **[M1] / [M2] / [M3]** ở tính năng theo mốc; không đánh dấu nghĩa là có từ M1.

## 0. Quy ước

- **1 ô = 16 px.** Độ phân giải nội (thế giới game) 480×270 (30 × 16,9 ô). **Chữ** vẽ trên lớp UI riêng 960×540 (mục 9). Phóng cả hai lớp theo bội chẵn của 480×270: ×2 (960×540) hoặc ×4 (1920×1080); không dùng ×3 (mục 9). Nhân vật sprite 16×24, hitbox chân 10×6 px.
- **Mọi tầm nghe/tầm tiếng tính bằng ô:** khoảng cách Euclid giữa tâm hitbox chân hai bên, chia 16. "Trong n ô" = khoảng cách ≤ n.
- **Thời gian thực** ghi bằng ms hoặc s. **Giờ truyện** ghi dạng 17:30. Mô phỏng chạy tick cố định 20 Hz (TECH chốt).
- **Mọi con số** nằm trong file dữ liệu dưới `src/data/` để designer chỉnh không đụng code. Tên file đề xuất (TECH.md chốt đường dẫn): `characters.ts`, `items.ts`, `recipes.ts`, `puzzles.ts`, `schedule.ts`, `suspicion.ts`, `enemies.ts`, `night30.ts`, `council.ts` (Hội ý), `flags.ts`, `endings.ts`, `voice.ts`.
- Tên định danh trong code: tiếng Anh hoặc `snake_case` ASCII (cờ giữ tên tiếng Việt không dấu như bản khái niệm). Văn bản trong game: tiếng Việt.
- "Người chơi" = con người. "Nhân vật" = 1 trong 4 tù nhân. "AI" = nhân vật không có người cầm.

---

## 1. Tầm nhìn & trụ cột thiết kế

**Câu chốt:** Bốn người tù ở một nhà lao ven biển miền Trung năm 193x có đúng một đêm Giao thừa — khi tiếng pháo đủ dày để che tiếng dũa song sắt — để thoát ra biển, mang theo cuốn Sổ Chạp ghi tên những người đã chết trong lao. Họ bàn kế hoạch bằng giọng thì thầm thật (lính nghe được), bằng tiếng gõ tường và những câu đố chỉ người Việt mới hiểu.

**Thể loại:** phiêu lưu – giải đố hợp tác – lén lút nhẹ, nhìn từ trên xuống 3/4. 1 người (đổi qua lại 4 nhân vật — **thiết kế gốc**) hoặc 2–4 người online, mỗi người một máy, có giọng nói trong game theo khoảng cách.
**Một lượt:** ngày 27, 28, 29 tháng Chạp + đêm 30. **40–55 phút** lần đầu, 35–45 phút các lần sau. 4 kết thúc. Kẻ chỉ điểm đổi người mỗi ván.
**Tông:** ấm, kiêu hãnh, có lúc lặng. Hài thuộc về đời sống trong lao; phản bội là bi kịch có lý do. Bối cảnh, nhân vật, sự kiện đều hư cấu (chi tiết: concept mục 1; lời thoại: `docs/story.md`).

### 1.1. Ba trụ cột (mọi tính năng phải phục vụ ít nhất một)
1. **Mỗi người một mảnh** — bốn vai bất đối xứng; câu đố nào cũng là "xếp đúng người vào đúng chỗ, đúng lúc". Không ai thoát một mình.
2. **Bí mật có thật** — mỗi người chơi giữ thông tin/lựa chọn riêng trên màn hình **và trong tai** mình. Nói gì, nói ở đâu, ai đứng đủ gần để nghe là một quyết định.
3. **Tết là đồng hồ** — Giao thừa là hạn chót, là tấm màn che tiếng dũa và tiếng người, là nỗi nhớ nhà. Văn hóa nằm trong cơ chế.

| Tính năng | Trụ cột |
|---|---|
| 4 vai, câu đố hợp tác, đổi nhân vật | 1 |
| Thẻ bí mật, cảnh riêng cắt mic, kẻ chỉ điểm, Hội ý lật phiếu | 2 |
| Giọng theo khoảng cách, lính nghe giọng, gõ tường | 1, 2 |
| Lịch 3 ngày, pháo che tiếng, bánh tét giấu đồ, nồi nước lá, đố chữ | 3 |
| Nghi ngờ/Cảnh giác, lén lút | 1 (tạo áp lực cho việc phối hợp) |

### 1.2. Khoảng cách với game nhà tù cùng thể loại
Không chỉ tiêu lao động, không tiền tệ/đổi chác, không ghép đồ kiểu "cày" (12 đồ, 5 công thức, mỗi công thức là một mảnh kế hoạch), khám người theo luật đoán được, đồ cấm bọc lá chuối/giấy báo (không viền đỏ). Tiền cảnh trailer: gõ tường, lật phiếu, dũa song theo nhịp pháo. Giọng nói: cái riêng là **tổ hợp** (văn hóa quyết định lúc được nói to + gõ tường là kênh duy nhất xuyên buồng + cảnh riêng cắt mic + giải đố hợp tác có hạn chót), không phải bản thân việc "đối thủ nghe mic". Chi tiết: concept mục 8.

---

## 2. Vòng chơi cốt lõi

### 2.1. Vòng 30 giây
Giờ lao động ở xưởng → Hai Lò đứng sát Tí, thì thầm "lính quay lưng thì chui" → lính đi ngang, cả hai im bặt (đèn dầu báo trần an toàn chỉ còn V1) → lính quay lưng → Hai Lò đẩy thùng che ô thoáng → Tí chui vào kho lấy dây thép → giấu trong bọc lá chuối → kẻng cơm → ngồi chung bàn với Út (bát đũa che tiếng), chuyền dây thép dưới gầm bàn, bàn chuyện tối nay.
Chơi đơn: phần thì thầm thay bằng đổi nhân vật (phím 1–4).
**Vì sao vui:** phút nào cũng có câu hỏi "ai đi, ai yểm trợ, giấu ở đâu, nói ở đâu?"; phần thưởng là qua mặt hệ thống bằng chuẩn bị, không bằng phản xạ.

### 2.2. Vòng một ngày (~8 phút thực)
Điểm danh tự động → lao động sáng (làm 1–2 mảnh kế hoạch) → giờ cơm (trao đồ, bàn bạc, Hội ý nếu có) → lao động chiều → khám người 17:00 (giấu đồ trước) → tối (sân tắm giặt, buồng, gõ tường, ghép đồ, sự kiện truyện) → đêm tùy chọn (đường bí mật).

### 2.3. Vòng cả lượt
3 ngày gom mảnh kế hoạch + Sổ Chạp + nghi ngờ nhau → đêm 30 thực hiện kế hoạch theo nhịp pháo → kết thúc + màn "Sự thật" lật mọi bí mật + danh sách điều kiện KT1 còn thiếu → muốn chơi lại (kẻ chỉ điểm khác, vai khác).

---

## 3. Điều khiển

### 3.1. Bàn phím & tay cầm (PC — nền tảng chính)

| Hành động | Bàn phím | Tay cầm (bố trí chuẩn) | Ghi chú |
|---|---|---|---|
| Di chuyển | WASD / mũi tên | Cần trái | 8 hướng |
| Rón rén | Giữ Shift | Giữ LT | Tốc ×0,5, tiếng N0 (5.1) |
| Chạy | Giữ Space | Giữ RT | Tối đa 2000 ms, hồi 3000 ms, tiếng N2 |
| Tương tác (giữ sát tường có dấu = mở bàn gõ) | E (nhấn/giữ) | A | Hành động có thời gian: giữ nút, thả là hủy, tiến độ giữ lại nếu ghi "cộng dồn" |
| Kỹ năng | Q | X | Khải có hai kỹ năng Q: **chạm** (nhả < 300 ms) = Ăn nói; **giữ 800 ms** = Giải thích giúp (nhả trước 800 ms là hủy, không tốn lượt). Ăn nói đang hồi thì chạm Q không làm gì *(sửa đợt 9)* |
| Túi / ghép / bảng kế hoạch | Tab | Y | |
| Ping | Z hoặc chuột giữa | RB | 4 biểu tượng: Đây · Lính · Đồ · Đi (giữ để chọn) |
| Đổi nhân vật | 1–4 | LB (vòng) / D-pad | Tức thì |
| AI Theo / Chờ | R | B | Cho nhân vật AI gần nhất trong 5 ô |
| Đợi đến sự kiện sau | T | Select/View | Online: bấm = Sẵn sàng |
| Nhấn để nói (tùy chọn) | Giữ V | — | Mặc định PC là mic mở |
| Bật/tắt mic (Không mic) | M | Menu tạm nghỉ | Khóa đến hết giai đoạn (5.8) |
| Hiện "tai" lính | Giữ H | Giữ L3 | |
| Hiện nón nhìn | Cài đặt (mặc định bật) | Cài đặt | |
| Chữ thì thầm | Enter | — | Nhân vật đứng yên khi gõ |
| Chữ nói [M2] | Shift+Enter | — | |
| Câu nhanh (vòng 8 câu) [M2] | Giữ C + chuột | Nhấn R3, chọn bằng cần phải | |
| Tạm nghỉ | Esc | Start/Menu | Online: "xin tạm nghỉ" (5.9.4) |

- Gõ tường: bàn gõ mở khi giữ E ở ô tường có dấu gõ. Gõ ngắn = nhấn < 200 ms, gõ dài = giữ ≥ 350 ms (200–349 ms: bỏ qua, nhấp đỏ). Tay cầm: A.
- Đổi phím: có ở M3.

### 3.2. Điện thoại [M2]
- **Chỉ chơi đơn**, giao diện rút gọn. iOS không cam kết ở v1.
- *(Sửa đợt 11: chủ dự án cắt 2026-12-24.)* Điện thoại **không** làm máy khách online ở v1 (critic mục 4: phải làm cùng lúc giao diện chạm, giọng trên di động, 4G/CGNAT). Thiết bị chỉ có màn cảm ứng bấm tạo hoặc vào phòng → *"Bản điện thoại hiện chỉ chơi đơn."* Laptop có màn cảm ứng vẫn vào phòng bình thường. Để sau v1 (§12).
- Cần ảo trái (kéo nhẹ < 50% = rón rén, kéo hết + giữ 300 ms = chạy) · nút **Làm** · nút **Tài** · biểu tượng túi (ghép bằng chạm–chạm, không kéo) · chân dung (chạm = đổi, giữ = Theo/Chờ) · chạm 2 lần vào thế giới = ping (dùng cho "Làm ngay") · nút đồng hồ. *(Sửa đợt 11)* Bỏ nút Mic và nút Chữ: cả hai chỉ có nghĩa khi online; chơi đơn là Không mic (5.9.6).
- Không có vòng lệnh, không có câu nhanh.

---

## 4. Nhân vật chính

### 4.1. Chỉ số

| id | Tên | Tuổi | Đi | Rón rén | Chạy | Túi | Nghi ngờ đầu | Giảm mỗi sáng | Leo | Mang đồ nặng |
|---|---|---|---|---|---|---|---|---|---|---|
| `ti_sao` | Tí Sáo | 15 | 72 px/s | 36 | 110 | 1 ô | 0 | −25 | Không | **Không** |
| `hai_lo` | Chú Hai Lò | 48 | 58 | 29 | 90 | 2 | 0 | −25 | **Không** | Có |
| `thay_khai` | Thầy Khải | 34 | 64 | 32 | 100 | 2 | **20** | **−15** | Không | Có |
| `ut_ren` | Út Rèn | 22 | 64 | 32 | 100 | 2 | 0 | −25 | Có (1500 ms) | Có |

- Tất cả: `gan_bo` khởi đầu 40. Ban đêm Út ngủ ở buồng nữ, 3 người kia ở buồng nam.
- Tên vai nội bộ (Nhỏ Nhanh / Bếp Khỏe / Người Chữ / Thợ) **không bao giờ** xuất hiện trong game.

### 4.2. Kỹ năng

Cột **Tiếng**: số n = mức tiếng động hành động **Nn** ở bảng người nghe 5.1 (0 = N0).

| Nhân vật | Kỹ năng | Luật & số liệu | Tiếng |
|---|---|---|---|
| Tí | **Chui** | Qua ô thoáng, lỗ rào (chỉ mở ở đêm 30, 6.3), khe ≤ 12 px. Chui mất 1000 ms. Chỉ Tí | 1 |
| Tí | **Huýt sáo** (Q) | Mọi lính trong 6 ô quay mặt về điểm huýt 4000 ms; **lính gần nhất** trong 6 ô đi xem điểm huýt (60 px/s, nhìn 3000 ms). Hồi 8000 ms. Kéo được cả kẻ chỉ điểm. Không bị hồi "Đi xem do giọng" (20 000 ms mỗi lính, 5.8.3) chặn. Hơn mồi bằng giọng ở 4 chỗ (bảng so sánh ở 5.8.3): **kéo được gác đứng rời chỗ** (giọng thì không), hồi 8 s thay vì 20 s, Tí đứng khuất vẫn huýt được, kéo được nghi phạm. *(Sửa đợt 3)* **Điểm huýt = ô Tí đứng lúc bấm Q** (không chọn điểm khác). Lính quay mặt và đi tới **ô đó**, không bám theo Tí; Tí có thời gian lính đi tới (60 px/s, tối đa 6 ô ≈ 1,6 s) để rời đi trước khi lính tới và quét ±90°. "Đứng khuất" nghĩa là Tí huýt từ chỗ ngoài nón nhìn (sau thùng, góc tường), vì Huýt sáo không cần lính thấy Tí. **Vật cản:** tầm 6 ô nhân hệ số của 5.1 như N2: **không qua tường đá**, qua song sắt/cửa sắt ×0,5 (3 ô), giờ ngủ ×1,5 | 2 tại chỗ Tí (luôn gây phản ứng) |
| Hai Lò | **Bếp** | Hợp lệ ở bếp + kho bếp trong giờ lao động mọi ngày; hành lang văn phòng 10:00–11:00 **chỉ ngày 28–29 (đưa trà)**. Ngày 27 Hai Lò không đưa trà: hành lang VP là nơi khả nghi với ông như mọi người (sửa đợt 6, E4) | — |
| Hai Lò | **Nấu** | Ở bếp, 20 000 ms mỗi món (4.4). Trong lúc nấu, bếp là vùng che −1 | 1 |
| Hai Lò | **Đẩy thùng** | Thùng 16×16, đẩy 32 px/s. Thùng nằm yên chỗ mới đến khi bị đẩy lại (**trạng thái kéo dài**). Chặn tầm nhìn như tường | 1 |
| Hai Lò | **Nhấc song** | Nhấc thanh song đã dũa đứt: 3000 ms. Chỉ Hai Lò | 1 |
| Hai Lò | **Vật ngã** (Q, chỉ đêm 30) | Sau lưng lính ≤ 16 px → lính nằm 30 000 ms. **Bật `co_nguoi_bi_thuong`** (mất KT1). Không dùng được với Cai Hứa | 2 |
| Khải | **Ăn nói** (Q) | Đứng ≤ 24 px của một lính/thư ký/kẻ chỉ điểm: người đó đứng nói chuyện, **không nhìn, không nghe**, đến khi Khải rời > 32 px hoặc hết 12 000 ms (Cai Hứa: 6000 ms). Hồi 10 000 ms. Khải và người bị giữ chân **không tính là khả nghi** trong lúc nói | 0 |
| Khải | **Giải thích giúp** | −30 Nghi ngờ cho 1 nhân vật trong 48 px. 1 lần/ngày | 0 |
| Khải | **Đọc & viết** | Viết thư cho mạ Tí 5000 ms; giấy thông hành giả 8000 ms (4.3); soạn thư mật P5 5000 ms. Viết ở bàn trong buồng nam hoặc **bàn góc** nhà ăn (*sửa đợt 14*: chỉ một chỗ ở nhà ăn) | 0 |
| Khải | **Gợi ý** | Đứng ≤ 48 px câu đố chữ → mở ngay gợi ý bậc 1 | — |
| Khải | **Thuyết phục** | Ở Hội ý, ngưỡng để AI theo phương án Khải dẫn: 50 (người khác 60) | — |
| Út | **Rèn & ghép** | Làm công thức ⚒ ở lò rèn (4.3) | 2 (giờ búa: che) |
| Út | **Mở khóa** | Khóa thường 4000 ms, khóa sắt 8000 ms, cộng dồn | 1 |
| Út | **Dũa song** | Chỉ Út. 30 000 ms dũa cộng dồn mỗi thanh | **3** |
| Út | **Leo** | Tường thấp, mái ≤ 24 px có điểm bám: 1500 ms. *(Sửa đợt 11)* **Mép mái có chỗ bám** (ô `^`, 7.1) giữa hành lang buồng và mái thấp ngoài buồng nam: với mọi người và mọi lính là tường; Út đứng sát, quay mặt vào, giữ E 1500 ms → sang ô đối diện bên kia. Thả là hủy. Không là việc cấm. Dùng cho đường B (5.5) và đêm 30 | 1 |

**Hành động chung:** trao đồ cho nhân vật ≤ 16 px: 1000 ms · cất/lấy ở chỗ giấu: 1500 ms · bóc bánh tét: 2000 ms · nhặt đồ: 500 ms · ấn khuôn sáp: 3000 ms · Trò chuyện (7.1): cảnh thoại 8–12 s, cùng ở ≤ 32 px.

**Trao đồ qua song sắt** *(sửa đợt 3, C1; dùng cho cả M1 và bản đầy đủ)*:
- **Ở đâu:** mọi ô **song sắt / cửa sắt** (cửa sổ song buồng nam, cửa sắt buồng, ô phát cơm bếp ↔ nhà ăn, cổng song sân). Không qua tường đá, không qua cửa gỗ đóng.
- **Điều kiện:** hai nhân vật đứng **hai bên** cùng một đoạn song, mỗi người có hitbox chân chạm mép ô song (≤ 8 px từ tâm hitbox chân tới mép ô), khoảng cách tâm–tâm **≤ 32 px**, tia Bresenham giữa hai người chỉ đi qua **1 đoạn song** (5.8.4). Luật ≤ 16 px của trao thường không áp dụng ở đây (song dày 1 ô nên không bao giờ đạt 16 px).
- **Ai:** nhân vật bất kỳ trao cho nhân vật bất kỳ (người cầm hoặc AI; AI chỉ trao khi được ping "Làm ngay"). Người nhận không cần bấm gì. Không trao được khi một trong hai đang ở cảnh truyện, Hội ý, biệt giam hoặc đang làm hành động khác.
- **Thời gian & tiếng:** giữ E **1500 ms** (chậm hơn trao thường 500 ms vì phải luồn tay qua song); tiếng **N1**. Thả nút = hủy, đồ vẫn ở người trao.
- **Giới hạn:** chỉ đồ **không nặng** (không qua: `whetstone`, `grapple`, `herb_pot`); `banh_tet` qua được (1 ô, không nặng). Vật cốt truyện qua được. Người nhận phải còn ô túi trống (Tí: 1 ô), không thì nút xám, ghi "Túi đầy". Mỗi lần 1 đồ.
- **Luật cấm:** trao đồ cấm qua song là "trao đồ cấm" ở danh sách bắt quả tang (5.3), như trao thường. Kẻ chỉ điểm thấy → báo cáo như thường.
- Song đã bị nhấc (đêm 30) thì ô cửa sổ là lối đi; trao bình thường theo luật ≤ 16 px.

### 4.3. Mục tiêu bí mật (thẻ bí mật — chỉ hiện trên máy người cầm ban đầu)

| Nhân vật | Thẻ | Luật | Cờ |
|---|---|---|---|
| Tí | **Thư cho mạ** (story §2.1) | Bắt đầu ván với vật *thư chưa viết*. Người viết: Khải, hoặc Tí nếu có `day_chu`. Đưa: (a) cho người nhà ở buổi thăm 9:00–10:00 ngày 28 (**bất kỳ thành viên nào** đứng ở ô song phòng thăm đều đưa được nếu giữ thư đã viết; công khai với người đứng ≤ 5 ô *"Tí đưa một lá thư"*; thư là đồ cấm nên lính/gác phòng thăm thấy hành động đưa qua song → **bắt quả tang `+30` Nghi ngờ + ngắt**, 5.3; **thư không bị tịch thu**, vẫn ở túi người đưa, đưa lại được nếu lượt thăm còn giờ hoặc ở lượt của thành viên khác; thư giấu trong `banh_tet` thì đi theo luật đưa `banh_tet` hợp lệ), hoặc (b) *(sửa đợt 11: chủ dự án giữ lỗ rào)* đêm 30, sau khi song đã nhấc, Tí chui lỗ rào phía chợ ở chân tường nam sân trong, ra ngõ chợ **gặp mạ tận mặt** (giữ E 2000 ms; cảnh dài theo lời, ≈ 6–10 s, bấm E để sang nhanh; *sửa đợt 12*): **không cần thư đã viết**; đang giữ thư thì đưa luôn. Rồi chui về đúng lỗ đó (6.3). Mạ chỉ hiện trên máy đang cầm Tí, nên mục tiêu này không lộ qua mạng (6.3). *(Sửa đợt 13)* `nho_gui_tin` và lá thư khi đang ở túi Tí cũng chỉ gửi tới máy người cầm ban đầu Tí và máy đang cầm Tí, tới màn "Sự thật" (như `bep_khai` của Hai Lò). Lời trên thẻ: story §2.1. Khi AI cầm Tí, AI **không** tự làm mục tiêu này | `nho_gui_tin` |
| Hai Lò | **Lời đe dọa** | 17:30 ngày 28, cảnh riêng 25 s. Chọn **Khai** hoặc **Im lặng** (7.4). AI cầm: khai nếu `gan_bo[hai_lo] < 50` lúc đó (ngưỡng là hằng số dữ liệu `aiConfessBelow`, đòn bẩy cân bằng ở §8) | `bep_khai` |
| Khải | **Dạy chữ** | Thẻ cho biết **ngăn** (ngăn dưới) của tủ văn phòng chứa Sổ Chạp phần 3 (P8) — chỉ Khải biết, chia sẻ hay không tùy người chơi. Hứa dạy Tí đọc: 3 lần Trò chuyện Khải↔Tí ở 3 ngày khác nhau | `day_chu` |
| Út | **Dáng đi quen** | Lần đầu Út đứng ≤ 32 px kẻ chỉ điểm thật, **chỉ máy Út** hiện *"Cái dáng đi này…"* + tên người đó. Nói ra hay giữ lại tùy cô. Không có nhánh trả thù ở v1 | — (ghi nhật ký) |

Chơi đơn: chỉ thẻ của **nhân vật chính** (chọn lúc bắt đầu) là của người chơi. Online: thẻ gắn với người cầm ban đầu; người mượn không thấy thẻ, không chọn được ở cảnh riêng.

### 4.4. Tính cách khi AI cầm
Tí: liều, tò mò. Hai Lò: thận trọng, phản đối phương án có người bị thương; **AI duy nhất tự làm mục tiêu bí mật** (kịch bản 7.4). Khải: nguyên tắc. Út: quyết liệt, bảo vệ Tí. Khuynh hướng phiếu ở 5.7 (lấy theo story §2); lời bong bóng ở story §2.

### 4.5. Ràng buộc tôn trọng
Không cảnh bạo lực nào với Tí, kể cả ngoài khung hình (bị bắt: dẫn đi, màn hình mờ). Không ai bị giết. Kết thúc thật đòi không ai bị thương.

---

## 5. Hệ thống

### 5.1. Di chuyển, tầm nhìn, tiếng động

**Hai loại tiếng, một bảng người nghe.** Tiếng động hành động ghi **N0–N3**, giọng ghi **V0–V3** (5.8.3). Cả hai tính bằng **ô** và dùng chung bảng dưới đây. Đây là **bảng người nghe duy nhất** của game (`enemies.ts` → `ears`); mọi bảng khác dẫn chiếu về đây.

- **N0** rón rén, đứng yên, mọi hành động "0".
- **N1** đi thường, mở khóa, đẩy thùng, leo, chui, nhấc song, nấu.
- **N2** chạy, huýt sáo, va đồ, rèn ngoài giờ búa, Vật ngã.
- **N3** dũa sắt.

Độ to tăng dần: **N0 = V0 < V1 < N1 < V2 < N2 < V3 < N3**.

**Bảng người nghe (ô, chỗ trống, ban ngày; "—" = không nghe)**

| Nguồn | Lính tuần | Gác đứng, thư ký, lính rơm | Cai Hứa | Nghi phạm (cả 3) | Mốc |
|---|---|---|---|---|---|
| N1 | 2 | 2 | 2 | — | M1 |
| N2 | 4 | 6 | 5 | — | M1 |
| N3 | 10 | 10 | 10 | — | M1 |
| V1 | 1 | 1 | 1,5 [M2] | 2 [M2] | M1 (M1: Cai Hứa, nghi phạm dùng cột lính tuần) |
| V2 | 3 | 3 | 4 [M2] | 4 [M2] | như trên |
| V3 | 8 | 8 | 10 [M2] | 8 [M2] | như trên |

Hệ số nhân tầm (nhân dồn): giờ ngủ ×1,5 (đêm 21:00–4:30 ngày 27–29, và đêm 30 từ 23:55 đến 0:00) · song sắt/cửa sắt trên đường thẳng ×0,5 · cửa gỗ ×0,75 [M2] · tường đá (đếm theo **bức tường**, 5.8.4): **N1, N2, V1, V2 không qua; N3, V3 ×0,25 qua đúng 1 bức; ≥ 2 bức thì không qua**. Vùng che (5.8.5) hạ mức **giọng** tại chỗ người nói; tiếng động hành động không bị vùng che hạ, trừ hai trường hợp: pháo (tràng lẻ, pháo liền) che N3 của dũa (6.3), và lò rèn giờ búa che tiếng rèn (5.3). Huýt sáo dùng tầm riêng 6 ô ở 4.2 thay cho cột N2, nhưng **chịu hệ số vật cản như N2** (không qua tường đá; song ×0,5; giờ ngủ ×1,5) *(sửa đợt 3)*.
- *(Sửa đợt 2)* Lính tuần nghe N1 trong 2 ô (bản v1.1 ghi "—", trái với thứ tự độ to V1 < N1 ở trên và làm Rón rén vô nghĩa khi đi ngang lính tuần ban đêm). Ban ngày ở nơi hợp lệ vẫn 0 phản ứng (luật dưới), nên không thành "con quay".
- **Giọng với gác đứng/thư ký:** họ **không bao giờ rời chỗ vì giọng** (5.8.3, "Giới hạn mồi bằng giọng"). Cột gác đứng ở các hàng V chỉ dùng cho phản ứng tại chỗ.

**Tiếng động hành động nào gây phản ứng** (giọng có luật riêng ở 5.8.3):
- Chỉ tiếng của **nhân vật chính** (người cầm hoặc AI). Tiếng của 13 tù nền, nghi phạm, lính: **không bao giờ** gây phản ứng.
- Và chỉ khi có ít nhất một điều sau: (a) hành động đang làm là **việc cấm** (danh sách "bắt quả tang" ở 5.3); (b) nhân vật đang ở **nơi khả nghi hoặc cấm**; (c) là ban đêm (21:00–4:30, đêm 30).
- **Ngoại lệ:** Huýt sáo **luôn** gây phản ứng (đó là công dụng của nó).
- Ví dụ: Út đi thường trong xưởng giờ lao động (khu của Út) → 0 phản ứng. Út chạy trong xưởng → 0. Tí đi thường trong xưởng khi khu của Tí là sân → gác đứng trong 2 ô quay mặt.

**Phản ứng:** N1 → quay mặt về phía tiếng 1500 ms. N2, N3 → **Đi xem** (5.8.3, dùng chung). Gác đứng khi Đi xem rời chỗ tối đa 6 ô.

**Phát hiện bằng mắt:** trong nón nhìn và có đường nhìn thẳng (tường, thùng, hơi nước chặn). Nửa gần của nón: thấy sau 300 ms; nửa xa: 600 ms. Hơi nước nồi nước lá chặn đường nhìn. Bóng tối ban đêm: tầm nhìn lính còn 48 px trừ trong vòng sáng đèn.

**Camera:** mỗi người chơi một camera bám nhân vật đang điều khiển, vùng chết 32×24 px, chuyển mượt 150 ms khi đổi nhân vật. Không chia màn hình.

### 5.2. Lịch ngày & khu hợp lệ

**Giai đoạn một ngày (27–29):**

| Giờ truyện | Giai đoạn | Thời gian thực | Hợp lệ | Ghi chú |
|---|---|---|---|---|
| 5:30 | Điểm danh sáng | tự động 4 s (ngày 27: 20 s hướng dẫn) | — | Báo trước 15 s. **Phải im** (5.8) |
| 6:00–11:00 | Lao động sáng | 140 s (28 s/giờ) | Khu được phân | |
| 11:00–12:00 | Giờ cơm | 45 s | Nhà ăn, sân trong | Nhà ăn che tiếng −1 |
| 12:00–17:00 | Lao động chiều | 140 s | Khu được phân | 12:00–14:00 = **giờ búa** (lò rèn che −2) |
| 17:00 | Điểm danh chiều + khám người | tự động 6 s | — | **Phải im** |
| 17:30–18:30 | Tắm giặt ở sân | 26 s | Sân trong (cả tù nam và nữ) | Lấy dây phơi được |
| 18:30–21:00 | Tối trong buồng | 64 s | Buồng của mình | Gõ tường, ghép đồ, Trò chuyện, sự kiện truyện. **18:30 lùa về buồng** (luật dưới bảng, *sửa đợt 14*) |
| 21:00–4:30 | Đêm (tùy chọn) | tối đa 60 s | **Không đâu** ngoài buồng | Ngày 27 khóa. Giờ ngủ: tầm nghe lính ×1,5. Đường A (Tí) và đường B (Út), 5.5 |

**Tốc đồng hồ theo giai đoạn** (ghi thành cột `secPerHour` trong `schedule.ts`; không suy ra "28 s/giờ cho mọi giai đoạn"): lao động 28 s/giờ · giờ cơm 45 s/giờ · tắm giặt 26 s/giờ · tối 25,6 s/giờ · đêm 28–29: 60 s cho cả đêm (dừng sớm khi mọi nhân vật đã ở buồng và người chơi bấm Đợi). *(Sửa đợt 14: câu cũ "Một ngày = 485 s" mơ hồ.)* Ban ngày 5:30 → 21:00 = 4 + 140 + 45 + 140 + 6 + 26 + 64 = **425 s**. Ngày 28, 29 = 425 + 60 s đêm = **485 s** (nếu đêm chạy hết). Ngày 27 = 425 + 16 s điểm danh dài hơn, không có đêm = **441 s**. Không tính lúc đồng hồ truyện dừng (Hội ý, cảnh riêng, đối chất, bài W2, Dạy gõ).

**Lùa về buồng lúc 18:30** *(sửa đợt 14, quyết định Producer; đối xứng với 5:30 đưa mọi người ra sân điểm danh)*:
- Đúng 18:30, cửa buồng khóa, và **cả bốn nhân vật** được đưa về chỗ nằm trong buồng của mình (Tí, Hai Lò, Khải → buồng nam; Út → buồng nữ), bất kể ai đang cầm hay AI đang ở chế độ nào (Theo lịch, Theo, Chờ). **Chỉ người đang ở hầm** (biệt giam) ở lại hầm.
- Màn hình tối nhanh 500 ms rồi sáng lại ở trong buồng, kèm một dòng HUD 4 s (ý: *"18:30. Lính lùa về buồng, khóa cửa."*, chữ chốt ở T-056). Không có hoạt cảnh dài, không tính là bị bắt, không phạt.
- **Việc đang làm dở** (giữ E: nhặt, ghép, rèn, chui, mở khóa, trao đồ, viết…) bị hủy như khi thả phím: việc cộng dồn (khóa sắt, dũa) giữ tiến độ, việc khác về 0. Không tính bắt quả tang. Cảnh Trò chuyện đang chạy thì dừng, **không tốn lượt** (tối nói tiếp trong buồng được). Người đang bị lính dẫn về thì việc dẫn kết thúc ở buồng.
- **Đồ trong túi** đi theo người, kể cả đồ cấm. 18:30 không khám túi (khám người là lúc 17:00); ở Cảnh giác 2 vẫn có khám buồng 18:30 theo 5.3, chỉ lục chỗ giấu. Nồi nước lá hay đồ đang đặt dưới đất thì ở nguyên chỗ.
- Mọi AI vào buồng ở chế độ Theo lịch (ngồi ở chỗ nằm); 21:00 về Chờ như cũ (R1).
- Không đụng các sự kiện quanh đó:
  - Cảnh riêng Hai Lò 17:30 dừng đồng hồ nên luôn xong trước 18:30.
  - Khám người 17:00 xong trước.
  - W1, W2 và Dạy gõ ngày 27 bắt đầu từ 18:30 trong buồng nam, nên lùa về là đúng chỗ (Út ở buồng nữ không học "Bếp", "Đồ" như luật cũ).
  - H3 lúc 19:00 ngày 28 vẫn lùa cả lao ra sân rồi về buồng như cũ.
- Lý do: trước đây người đang cầm (và AI đang Chờ/Theo) bị khóa ngoài buồng, phải đứng ngoài cả tối, lên 100 Nghi ngờ, mất W1/W2, có khi vào hầm. Không có lựa chọn thú vị nào trong việc "nhớ về trước 18:30".
- Chỉ bản `full`. Lát cắt M1 giữ nguyên, vì H3 lúc 19:00 đã đưa mọi người về.

**Luật điểm danh tự động:** kẻng điểm danh báo trước 15 s (tiếng kẻng + mũi tên + HUD "Điểm danh — im lặng"). Nhân vật đang ở nơi hợp lệ thì có mặt. Ở nơi khả nghi hoặc cấm → **vắng**: Nghi ngờ +50, Cảnh giác +1. *(Sửa đợt 14)* Cảnh giác tăng **tối đa +1 mỗi lần điểm danh**, dù vắng mấy người (đúng chữ "có người vắng" ở 5.3). Người đang bị lính dẫn về buồng lúc hết đêm tính là đã ở buồng (không vắng; lần bị thấy đã phạt +40 rồi).
**Đợi đến sự kiện sau (T):** tua tới giai đoạn sau hoặc sự kiện có giờ tiếp theo trong ngày (bảng 5.2.2). Chơi đơn: tua ngay. Online: cần mọi người chơi Sẵn sàng; AI luôn sẵn sàng. Không tua qua điểm danh mà không xử lý điểm danh.

**5.2.1. Phân khu lao động (chơi đơn, 3–4 người)**

| Nhân vật | Ngày 27 sáng / chiều | Ngày 28 sáng / chiều | Ngày 29 sáng / chiều |
|---|---|---|---|
| Tí | Xưởng / Sân | Sân / Xưởng | Xưởng / Sân |
| Hai Lò | Xưởng / Bếp | Bếp / Bếp | Bếp / Bếp |
| Khải | Xưởng / Sân | Hành lang VP / Hành lang VP | Hành lang VP / Xưởng |
| Út | Xưởng / Xưởng | Xưởng / Xưởng | Xưởng / Xưởng |

- Sáng 27 cả bốn ở xưởng (bài hướng dẫn).
- **Ván 2 người** (5.9.6): hai nhân vật do người chơi cầm ban đầu được phân **chung khu cả hai buổi**, lấy khu của người đứng trước theo thứ tự ưu tiên xưởng > bếp > sân > hành lang VP. Khu gốc vẫn hợp lệ.
- **Nơi khả nghi:** mọi khu trong giờ lao động không phải khu của mình (trừ ngoại lệ có giờ ở bảng dưới).
- **Nơi cấm:** văn phòng, trạm xá (trừ giờ khám), kho xưởng, tháp canh, buồng khác giới, mọi nơi ngoài buồng ban đêm, mái.

**5.2.2. Sự kiện có giờ**

| Ngày | Giờ | Sự kiện | Ai hợp lệ ở đâu |
|---|---|---|---|
| 27 | 7:00 | **Ông Cả Sóng** (tù già) thì thầm *"Trong các anh có tai mắt"* (bài thì thầm, story §7.1.a) | Xưởng |
| 27 | 11:00 | **H1** ở bàn góc nhà ăn | Nhà ăn |
| 27 | 14:00 | Ông Cả bị giải xuống hầm (công khai, theo kịch bản: dấu hiệu đầu tiên "tai mắt có thật"; không đổi số liệu nào) | — |
| 27 | 18:30 | W1 (vè trên tường buồng nam); W2 (Ông Cả gõ từ hầm qua góc gõ buồng nam); sự kiện **Dạy gõ** của Hai Lò: "Bếp", "Đồ" (5.5, không tốn lượt Trò chuyện) | Buồng |
| 28 | 12:00–14:00 | Sự kiện **Dạy gõ** của Út: "Ai", "Đâu" (5.5, không tốn lượt Trò chuyện) | Xưởng |
| 28 | 9:00–10:00 | Buổi thăm mang cơm Tết (P5, thư Tí) | Phòng thăm ở cổng chính: mỗi nhân vật được đi 1 lần, ≤ 15 s. **Bất kỳ thành viên nào** ở ô song phòng thăm đều **đưa** được cho người nhà (`banh_tet` hợp lệ không bị phạt; đưa `letter_written`/đồ cấm qua song bị lính thấy → bắt quả tang `+30` Nghi ngờ + ngắt, **không tịch thu**: đồ vẫn ở túi người đưa, tiến độ giữ lại, đưa lại được trong ≤ 15 s còn lại của lượt hoặc ở lượt người khác). Buổi thăm **chỉ có chiều đưa** (tù → người nhà): không có gì để nhận qua song; đáp lại của P5 là bánh tét trả về 6:00 ngày 29 ở cổng bếp (W4) |
| 28–29 | 10:00–11:00 | Hai Lò đưa trà (**chỉ ngày 28–29**, khớp 4.2); văn phòng trống (thư ký đi họp). Ngày 27 không có sự kiện này (ngày hướng dẫn; Hai Lò ở xưởng theo 5.2.1), nên P3 sớm nhất là ngày 28 | Hai Lò: hành lang VP |
| 28–29 | 14:00–15:00 | Giờ khám ở trạm xá: **1 nhân vật mỗi ngày** xin đi (chọn bằng tương tác ở cổng trạm xá) | Trạm xá |
| 28 | 11:00 | Manh mối giờ cơm (mảnh giấy dưới bát) | Nhà ăn |
| 28 | 17:30 | Cảnh riêng Hai Lò (25 s) | — |
| 28 | 19:00 | Khám buồng lớn: cả lao ra sân → **H3** | Sân trong |
| 28 | 20:00 | W3 gõ tường với hầm (manh mối 2) | Buồng nam, góc gõ |
| 29 | 6:00 | Bánh tét trả về ở cổng bếp (W4), nếu P5 xong | Hai Lò ở bếp |
| 29 | 11:00 | Dấu hiệu 1 (nếu `bep_khai`) | Nhà ăn |
| 29 | 12:00 | Dấu hiệu 2: lính tuần sân sau thêm điểm dừng chân tường biển (nếu `bep_khai`) | — |
| 29 | 19:00 → hết đêm 29 | Đối chất (nếu mở, 7.4). Mở từ 19:00; chưa dùng thì còn tới hết đêm 29, để Út dự được từ cửa sổ qua đường B *(sửa đợt 11)* | Buồng nam (ban đêm: cả Út ở ngoài song cửa sổ) |
| 30 | ngày | Hoạt cảnh 40 s (dọn Tết, tắm nước lá, lính rủ nhau nhậu) | — |

**Không câu đố nào bị khóa vĩnh viễn vì trễ giờ** trước đêm 30: cột "Ngày" ở bảng câu đố là ngày **sớm nhất**. Ngoại lệ có ngày cố định (buổi thăm) đều có phương án dự phòng (5.5).

### 5.3. Nghi ngờ, Cảnh giác, khám, biệt giam

**Nghi ngờ cá nhân** (0–100, thanh 16×2 px trên đầu, chỉ hiện khi > 0):

| Sự kiện | Thay đổi |
|---|---|
| Bị lính thấy ở nơi khả nghi | +15 ngay, +10/s khi còn trong tầm nhìn |
| Bị thấy ở nơi cấm | +40, bị dẫn về nơi hợp lệ gần nhất (hoạt cảnh 3 s) |
| **Bắt quả tang** việc cấm (chui, mở khóa, dũa, ấn khuôn, rèn đồ cấm ngoài giờ búa, ghép đồ cấm, bóc bánh tét, trao đồ cấm — gồm cả đưa thư/đồ cấm qua song ở buổi thăm) | +30, việc bị ngắt (tiến độ cộng dồn giữ lại). **Không tịch thu đồ** (tịch thu chỉ xảy ra khi bị khám, dòng dưới) |
| Vắng điểm danh | +50 |
| Bị khám thấy đồ cấm | +30, đồ bị tịch thu |
| Kẻ chỉ điểm báo cáo | +30 |
| Nói V2 / V3 lúc phải im (online): điểm danh, khám người (mọi chỗ); **H3 khi Cai Hứa nghe được** (5.8.3) | +15 / +25, tối đa 1 lần mỗi 5 s mỗi người. Không nhân ×1,5 của Cai Hứa |
| Giọng ở mọi lúc khác | **0 trực tiếp** — chỉ qua "lính thấy" (5.8.3) |
| Mỗi sáng 5:30 | −25 (Khải −15) |
| Khải giải thích giúp | −30 |
| Hai Lò chọn Im lặng (sáng 29) | +30 |

- **Chạm 100 → biệt giam:** *(sửa đợt 14: xác nhận)* **từ bất kỳ nguồn nào**, kể cả +15 rồi +10/s khi bị thấy ở nơi khả nghi; cả bản M1 lẫn `full`. Đúng tick chạm 100: hoạt cảnh dẫn đi 3 s, rồi vào hầm. Chơi đơn: người chơi chuyển sang nhân vật tự do kế tiếp. Biệt giam đến hết giai đoạn hiện tại **và** giai đoạn kế tiếp. Túi bị thu (đồ cấm mất, đồ thường trả lại khi ra); chỗ giấu giữ nguyên. Ra với Nghi ngờ 50. Vật cốt truyện không bị thu.
- **Ở hầm:** Ông Cả Sóng ở ô hầm bên (từ chiều 27). Câu đố gõ với ông (2 câu, mỗi lần biệt giam gặp câu chưa giải; giải được → 1 manh mối kẻ chỉ điểm còn thiếu, story §10.5). Hầm chung tường với **góc gõ buồng nam**: gõ với đồng đội bằng bảng mã, nghe tiếng ù giọng trong buồng. Online: được mượn nhân vật AI (5.9.5).
- **Rèn trong giờ búa:** lính không phân biệt được rèn đồ cấm với rèn thường → không bị bắt quả tang. Ngoài giờ búa thì bị.

**Cảnh giác toàn lao** (`canh_giac`, 0–2):
- **+1 khi:** dính đèn pha · có người vắng điểm danh · kẻ chỉ điểm báo cáo · dũa ngoài tiếng che · H3 = c (im lặng) · H3 = b sai.
- **Giọng nói không bao giờ tăng Cảnh giác.**
- **Báo riêng:** Cảnh giác +1 do một nhân vật gây ra → chỉ máy người cầm nhân vật đó hiện *"Bạn vừa làm Cảnh giác +1: [lý do]"* (4 s). Máy khác: *"Cảnh giác lên [n]"*. Do cả nhóm (Hội ý) → mọi máy: *"Cả nhóm: Cảnh giác +1 ([lý do])"*.
- **Mỗi sáng −1** nếu hôm trước không có lần tăng nào.
- **Mức 1:** thêm lính tăng cường **T1**, mọi lính tuần +10% tốc độ. **Mức 2:** thêm **T1 + T2**, +20% tốc độ; **khám buồng mỗi tối 18:30**: tịch thu đồ cấm **cất vào gần nhất** ở mỗi chỗ giấu (trừ đồ trong bánh tét); đèn pha quay 40°/s.
- **Lộ trình tăng cường (vẽ sẵn, `level-designer`, 7.1).** Lính tăng cường vào từ cửa khu gần nhất 5 s sau khi Cảnh giác tăng. Mỗi đầu giai đoạn, lính đổi sang lộ trình của giai đoạn đó. Khi Cảnh giác giảm thì rời đi ở đầu giai đoạn sau.

| Giai đoạn | T1 (mức ≥ 1) | T2 (mức 2) |
|---|---|---|
| Lao động sáng/chiều | Vòng xưởng `R_T1_xuong` | Vòng hành lang K3, bếp ↔ hành lang VP `R_T2_k3` |
| Giờ cơm | Vòng nhà ăn `R_T1_nhaan` | Vòng sân trong `R_T2_san` |
| Tắm giặt | Vòng sân trong `R_T1_san` | Vòng hành lang buồng `R_T2_hlbuong` |
| Tối, đêm 28–29 | Vòng hành lang buồng `R_T1_hlbuong` | Vòng sân sau `R_T2_sansau` |
| Đêm 30 | Vòng sân trong `R_T1_dem30` (Cảnh giác ≤ 1 đầu đêm, nên T2 chỉ xuất hiện khi báo động) | — |
- **Đầu đêm 30:** `canh_giac = min(canh_giac, 1)`.

**Khám người 17:00 (theo luật):** khám (a) người có Nghi ngờ cao nhất nếu ≥ 30 (hòa: tất cả người hòa), (b) mọi người bị kẻ chỉ điểm thấy mang đồ cấm trong ngày. Biểu tượng đèn trên đầu người sẽ bị khám hiện **60 s thực trước kẻng**. Bánh tét qua được khám.
**Khám buồng lớn 19:00 ngày 28:** lính lục **chỗ giấu giả** nếu có bẫy tin giả (5.6); ngoài ra chỉ tịch thu nếu Cảnh giác ≥ 1 (1 đồ cấm cất gần nhất mỗi chỗ giấu).
**Không có chuyển trại. Không ai bị loại khỏi ván.**

### 5.4. Đồ, chỗ giấu, công thức, món nấu

**Sức chứa:** túi 2 ô (Tí 1). Chỗ giấu buồng nam 4 ô (viên gạch lỏng), buồng nữ 2 ô (gầm phản). Đồ cấm hiện bọc lá chuối/giấy báo. Đồ **nặng**: Tí không mang được.
**Vật cốt truyện** không chiếm ô túi, không bị khám (khâu trong gấu áo), trao tay được (1000 ms); mất khi người mang bị bắt đêm 30.

**12 đồ**

| id | Đồ | Lấy ở đâu | Số lượng | Cấm | Nặng |
|---|---|---|---|---|---|
| `wire` | Dây thép | Kho xưởng (P1) | 2 | Có | |
| `whetstone` | Đá mài | Bàn rèn ở xưởng (P2) | 2 | | Có |
| `file` | **Dũa** ⚒ | R1 | — | Có | |
| `wax` | Sáp nến | Kho bếp, Hai Lò, giờ lao động | 1/ngày | | |
| `wax_mold` | **Khuôn sáp** | R2 | — | Có | |
| `scrap_iron` | Sắt vụn | Đống sắt ở xưởng (cộng 1 bó dự phòng bí mật ở góc tây-bắc sân sau, chỉ Tí chui `vent_nam` lấy được) | 1/ngày (+1 bí mật) | | |
| `workshop_key` | **Chìa xưởng** ⚒ | R3 | — | Có | |
| `clothesline` | Dây phơi | Sân trong: giờ cơm hoặc 17:30–18:30 | 2 | | |
| `grapple` | **Dây móc** ⚒ | R4 | — | Có | Có |
| `paper` | Giấy bản | Văn phòng (bàn thư ký) hoặc trạm xá | 2 | | |
| `potato_stamp` | Con dấu khoai | Út khắc ở nhà ăn (xem dưới) | — | Có | |
| `fake_pass` | **Giấy thông hành giả** | R5 | — | Có | |

- Mọi nguyên liệu có **ít nhất 1 bản dự phòng**: bị tịch thu thì làm lại được **nếu còn giờ lò rèn**.
- **Luật chống kẹt cho dũa ("dũa cùn"):** dũa là đồ duy nhất mà mọi đường ra đều cần. Nếu lúc hoạt cảnh ngày 30 nhóm không còn `file` nào (túi, chỗ giấu, bánh tét), hoạt cảnh có thêm dòng *"Út mài lại một cái dũa từ sắt vụn."* và Út vào đêm 30 với **`file_dull`** (dũa cùn): dũa song **45 000 ms** mỗi thanh thay vì 30 000. Bảng kế hoạch lúc 21:00 ngày 29 ghi rõ: *"Không còn dũa. Đêm 30 sẽ dùng dũa cùn (chậm hơn)."* Cái giá là thời gian dưới pháo, không phải kẹt ván. M1 dùng cùng luật (mục 13).
- **Con dấu khoai:** Út phải đã **xem tờ yết thị có dấu** ở bảng tin sân trong (giữ E 2000 ms, trạng thái `seen_stamp` của Út), rồi ở giờ cơm ngày 28 hoặc 29 tương tác bát khoai luộc trên bàn ăn, giữ E 4000 ms. Không tiêu đồ nào.

**Vật cốt truyện:** `ledger_1`, `ledger_2`, `ledger_3` (Sổ Chạp phần 1–3) · `letter` (Thư cho mạ: chưa viết / đã viết) · `medicine` (gói thuốc của Bảy Thận) · `p5_note` (thư mật P5 do Khải soạn, 5000 ms; bỏ vào bánh tét khi Hai Lò nấu).

**5 công thức**

| id | Kết quả | Nguyên liệu | Ai | Ở đâu / khi nào | Thời gian |
|---|---|---|---|---|---|
| R1 | Dũa | `wire` + `whetstone` | Út | Lò rèn | 8000 ms |
| R2 | Khuôn sáp | `wax` + ấn vào chìa thật trên móc chìa văn phòng | Ai cũng | Văn phòng | 3000 ms |
| R3 | Chìa xưởng | `wax_mold` + `scrap_iron` | Út | Lò rèn, **chỉ giờ búa 12:00–14:00** | 10 000 ms |
| R4 | Dây móc | `clothesline` + `scrap_iron` | Út | Lò rèn | 8000 ms |
| R5 | Giấy thông hành giả | `paper` + `potato_stamp` | Khải | Bàn trong buồng / nhà ăn | 8000 ms |

**2 món nấu** (Hai Lò, ở bếp, 20 000 ms mỗi món)

| id | Món | Luật | Giới hạn |
|---|---|---|---|
| `banh_tet` | Bánh tét giấu đồ | Chứa 1 đồ (hoặc thư mật P5). Chiếm 1 ô. Qua được khám người và khám buồng. Bóc 2000 ms | 2 cái/ngày |
| `herb_pot` | Nồi nước lá | Đặt xuống (1000 ms): hơi nước bán kính 40 px trong 8000 ms, chặn đường nhìn. Dùng 1 lần. Nặng | 1 nồi/ngày |

### 5.5. Câu đố: 10 chính + 4 đố chữ / gõ tường

| Mã | Ngày sớm nhất | Câu đố & luật | Vai | Kết quả | Nhóm |
|---|---|---|---|---|---|
| W1 | 27 tối | Vè 4 câu khắc trên tường buồng nam chỉ 1 trong 8 viên gạch. Chọn sai: không phạt | Ai cũng (Khải +gợi ý) | `ledger_1` | Cho KT1 |
| W2 | 27 tối | Ông Cả (ở hầm, chung tường với góc gõ buồng nam) dạy 4 từ Có, Không, Đi, Đợi; người chơi gõ lại từng từ rồi trả lời 1 câu hỏi (story §10.3). Sai: Ông Cả gõ lại. *(Sửa đợt 9)* **Đồng hồ truyện dừng** trong suốt bài W2 và cảnh Dạy gõ Hai Lò (tối chỉ có 64 s). W2 là **cổng** của ngày 27: tới 20:59 mà chưa xong thì đồng hồ giữ ở 20:59 cho tới khi xong. *(Sửa đợt 10)* Online: đồng hồ chỉ dừng khi bài W2 có thao tác trong 10 s gần nhất | Ai cũng | Mở bàn gõ + 4 từ | Hướng dẫn |
| P1 | 27 | Ô thoáng 12 px vào kho xưởng nằm trong nón của gác kho (xoay 90° mỗi 4000 ms). Hai Lò đẩy thùng che ô thoáng → Tí chui, lấy dây thép (500 ms), chui ra | Tí + Hai Lò | `wire` | Bắt buộc |
| P2 | 27 | Đá mài trên bàn rèn có lính đứng (gác đứng). Khải giữ chân lính 12 s → Út lấy đá mài → R1 (cần `wire`) | Út + Khải | `file` | Bắt buộc |
| P3 | 28 | 10:00–11:00: Hai Lò đặt nồi nước lá ở hành lang VP (che gác hành lang 8 s) → Tí (mang `wax`) chui ô thoáng trên cửa văn phòng → R2 → chui ra | Hai Lò + Tí | `wax_mold` | Bắt buộc |
| P4 | 28 | R3 trong giờ búa (cần `wax_mold`, `scrap_iron`) | Út | `workshop_key` | Bắt buộc |
| P5 | 28 | Khải soạn thư mật (5000 ms) → Hai Lò nấu bánh tét có thư → bất kỳ ai đưa cho người nhà ở buổi thăm 9:00–10:00 | Khải + Hai Lò | Thúng được chuẩn bị; mở W4 | Bắt buộc (có dự phòng) |
| W3 | 28, 20:00 | Gõ với Ông Cả ở hầm (story §10.4): nghe giờ đổi gác, gõ lại câu xác nhận *Lính · Không · Mái* (sai thì gõ lại) | Ai cũng | Lộ trình gác đêm 30 hiện trên bản đồ + 4 từ (Giờ, Đêm, Lính, Mái) + **manh mối 2** (nhịp bước chân, story §4, §10.5) | Tùy chọn (dễ thở) |
| W4 | 29, 6:00 | Bóc bánh tét trả về → đố chữ của ngư dân (story §10.6) → chọn trên bản đồ bãi lạch **1 trong 6 điểm** (6 gốc cây quanh miếu nhỏ); đúng = gốc phi lao cụt ngọn thứ 3 tính từ miếu, phía khuất đèn pha. Sai: không phạt | Ai cũng (Khải +gợi ý) | Vị trí thúng đánh dấu | Tùy chọn (dễ thở) |
| P6 | 29 | Lấy dây phơi → R4 | Út + 1 người | `grapple` | Bắt buộc (đường mái) |
| P7 | 28 đêm | Sổ Chạp phần 2 dưới gầm giường trạm xá. (a) Tí đi đêm qua đường A, chui cửa sổ trạm xá (gác đứng trước trạm xá) hoặc (b) có `tin_bac_si`: ai đi giờ khám 14:00–15:00 được Marchand đưa | Tí | `ledger_2` | Cho KT1 |
| P8 | 29 (28 được) | Sổ Chạp phần 3 ở 1 trong 3 ngăn tủ văn phòng (mỗi ngăn khóa sắt 8000 ms). Chỉ Khải biết là ngăn dưới; không biết thì thử từng ngăn. Cần: văn phòng không có thư ký (10:00–11:00 hoặc Khải giữ chân thư ký 12 s) + gác hành lang bị che (nồi nước lá / huýt sáo) | Út + Khải | `ledger_3` | Cho KT1 |
| P9 | 28 | Thuốc: Tí lấy ở tủ thuốc trạm xá (đêm, đường A) hoặc Marchand đưa (`tin_bac_si`, giờ khám). Trao cho Bảy Thận (lính tuần sân 28–29) khi không lính khác nhìn thấy, **trước 21:00 ngày 29** | Tí / bất kỳ | `giup_bay_than` | Tùy chọn (cổng phụ) |
| P10 | 29 | Út làm con dấu khoai → Khải làm R5 (cần `paper`) | Út + Khải | `fake_pass` | Tùy chọn (cổng phụ) |

**Đường bí mật ban đêm (28, 29; 21:00–4:30, tối đa 60 s thực):**
- **Đường A** (Tí): ô thoáng buồng nam → sân sau → trạm xá (cửa sổ). Về trước 4:30 hoặc trước khi hết 60 s; không về kịp → vắng điểm danh.
- **Đường B** (Út) *(sửa đợt 11: chủ dự án giữ 2026-12-24; luật đầy đủ ở spec M2 D26)*:
  - Đêm 28, 29, Út trong buồng nữ mở khóa cửa sắt của buồng (khóa sắt 8000 ms, cộng dồn, việc cấm) → lẻn dọc hành lang buồng → leo **mép mái có chỗ bám** (ô `^`, 1500 ms, 4.2) → mái thấp → ngoài cửa sổ song buồng nam. Ở đó: nói qua song (5.8.4), trao đồ qua song (4.2), dự đối chất ở đêm 29 (7.4).
  - Đêm 28–29, Mở khóa của Út **chỉ** áp cho cửa buồng nữ (danh sách dữ liệu). Mọi cửa khóa khác không có hành động. Lý do: chặn mở tủ văn phòng (P8) lúc đêm.
  - **Vùng đêm của Út** *(sửa đợt 12)*: buồng nữ, hành lang buồng, mái thấp, sân trong. Ban đêm 28–29 hai cửa gỗ sân → xưởng (40,18) và sân → nhà ăn (40,28) đóng (dữ liệu lịch ô, giống khóa buồng; đêm 30 không áp). Dây phơi chỉ lấy được trong khung giờ dữ liệu (giờ cơm, 17:30–18:30 ngày 29), ban đêm không bao giờ. Vì vậy ban đêm Út không rèn, không nhặt đồ của ngày được; đường B chỉ là "Út tới với ba người". Trong vùng vẫn được: xem bảng tin, trao đồ và nói qua mọi ô song (4.2). *(Sửa đợt 13)* Ba nghi phạm vắng mặt ở pha đêm 28–29 (ngủ trong buồng, 5.6), nên lộ trình của họ không vướng hai cửa đóng.
  - Cửa đã mở giữ không khóa tới hết đêm, không bị phạt riêng; hết đêm thì cửa theo lịch thường. Út bị thấy ngoài buồng → +40, dẫn về buồng nữ, cửa khóa lại.
  - *(Sửa đợt 12.)* **Qua ô cửa vào buồng trước giây 56** (lần rọi buồng nữ thứ hai, 5.8.3). Khung đi của Út: giây 11 → 56 (**45 s**, bằng đường A); khứ hồi đi thường ≈ 19 s. Đi qua ô cửa buồng nữ (ra hoặc vào) trong lúc đang rọi buồng nữ → +30, như chui ô thoáng lúc rọi; không tính thêm giường trống ở lần rọi đó. Còn ở ngoài lúc hết lần rọi → giường trống, vắng điểm danh như đường A. Cảnh giác ≥ 1 thêm lính T1 tuần hành lang buồng ban đêm (5.3), nên đường B khó hơn hẳn.
  - Để làm gì: từ 18:30 tới 5:30 song cửa sổ là chỗ duy nhất Út nói được với ba người buồng nam (trụ 2); Mở khóa và Leo có việc thật trước đêm 30 (trụ 1); tập trước chuỗi việc của Út ở đêm 30 với cái giá là Nghi ngờ, không phải thua.

**Dự phòng:** lỡ P5 → có `giup_bay_than` trước 17:00 ngày 29 thì đưa bánh tét có thư cho Bảy Thận trước 21:00 ngày 29 → P5 xong, W4 nhận ở buồng lúc 21:00. Lỡ cả hai → thúng **vẫn vào** gốc đúng lúc 0:00, không đánh dấu, rời 0:15 (6.3). *(Sửa đợt 11)* Đêm 30 Tí có thể chui lỗ rào phía chợ gặp mạ; mạ chỉ chỗ thúng (đánh dấu như W4). Lỗ rào không quyết định thúng có tới hay không. Không có W4 và không gặp mạ → phải tìm trong 6 điểm dưới đèn pha.

**Thiếu mảnh khi vào đêm 30:** tối 29 lúc 21:00, bảng kế hoạch (Tab) hiện rõ mảnh còn thiếu và đường nào còn khả thi. Đường mái cần `file` + `workshop_key` + `grapple`. Đường cổng phụ cần `file` + `giup_bay_than` + `fake_pass`. Thiếu cả hai bộ → đêm 30 vẫn chơi, nhưng không thoát được (KT4) trừ khi có đủ bộ.

**Gợi ý:** mọi đố chữ có 3 bậc gợi ý miễn phí, mở sau 60 s, 120 s, 180 s kể từ lần đầu mở câu đố; Khải ≤ 48 px → bậc 1 mở ngay. Không có trạng thái thua trong đố chữ.
**Rà 12+:** mọi đố chữ, vè, nói lái qua một lượt rà riêng.

**Mã gõ tường** (chốt, lấy theo đề xuất story §10.3; · = ngắn < 200 ms, — = dài ≥ 350 ms; mã tự chế, không Morse):

| Từ | Mã | Mở ở |
|---|---|---|
| Có | · · | W2 |
| Không | — — | W2 |
| Đi | · — | W2 |
| Đợi | — · | W2 |
| Giờ | — · — | W3 |
| Đêm | — — — | W3 |
| Lính | — · · | W3 |
| Mái | — — · | W3 |
| Ai | · · · | Út dạy, giờ búa 28 |
| Đâu | · · — | Út dạy, giờ búa 28 |
| Đồ | · — · | Hai Lò dạy, tối 27 |
| Bếp | · — — | Hai Lò dạy, tối 27 |

- **Trạng thái nhấn gõ theo từng nhân vật:** thời điểm bắt đầu giữ, chuỗi nhịp đang gõ và đồng hồ ngắt từ lưu **riêng cho mỗi nhân vật** (mỗi máy/người chơi điều khiển). Online, hai người gõ cùng lúc không cắt, không trộn nhịp của nhau. Nút **Chốt từ** chỉ chốt từ đang chờ của chính người bấm *(sửa đợt 10)*. **Hết câu** tính chung: câu đóng khi **không ai** gõ ≥ 1500 ms. Luật này chỉ đổi dấu "/" trên bàn gõ, không đổi luật nào khác *(sửa đợt 10, QA T-032 G1; khớp code hiện tại)*.
- Mọi từ là chuỗi 2–3 nhịp duy nhất, không từ nào là tiền tố gây nhầm khi đã **ngắt từ**: một từ kết thúc khi ngừng gõ ≥ 700 ms; ngừng ≥ 1500 ms = hết câu. Chuỗi không khớp từ nào: hiện "?" (không phạt).
- **Nhịp phát lại** (Ông Cả, phát lại cụm gõ; `KNOCK_PLAYBACK`, tính khởi phát → khởi phát). Mẫu âm (AUDIO.md): ngắn tắt ~120 ms (cellar 0,24 s), dài ngân ~440–480 ms (cellar 0,56 s).

  | Khoảng | ms | Vì sao |
  |---|---|---|
  | Sau tiếng ngắn (trong từ) | **300** | ~120–180 ms im giữa hai tiếng, tách rời rõ |
  | Sau tiếng dài (trong từ) | **650** | tiếng ngân tắt hẳn trước tiếng sau; < 700 nên vẫn cùng từ |
  | Giữa hai từ | **1200** | ≈ 1,85 × 650; sau tiếng dài vẫn còn ~640 ms im; > 700, < 1500 |
  | Giữa hai câu | **2400** | = 2 × ngắt từ; ≥ 1500 |

  Ngắn/dài nghe ra bằng **hai dấu hiệu cùng lúc**: độ dài tiếng (mẫu dài ngân, mẫu ngắn tắt) và khoảng chờ sau nó (650 so với 300). Từ dài nhất ("Đêm" — — —) phát trong ~1,9 s. Khi người chơi bắt chước: giữ ngắn ~100 ms rồi nhả, gõ tiếp sau ~200 ms (nhả → nhả ~300); giữ dài ~400 ms, nghỉ ~200 ms (nhả → nhả ~600–650) — khớp ngưỡng nhập < 200 / ≥ 350 / ngắt từ 700 / hết câu 1500 (không đổi).
- **Nhịp bước (manh mối 2, W3 phần 2)** — không phải từ, phải nghe khác hẳn 12 từ. Luật: **4–6 tiếng** (từ chỉ có 2–3 nhịp), gồm **2 chu kỳ bước lặp lại**; bước trong chu kỳ cách **150–220 ms** (nhanh hơn mọi từ, 300 ms, nhưng ≥ 150 ms vì mẫu ngắn tắt ~120 ms — không dính thành một tiếng); nghỉ giữa 2 chu kỳ **450–650 ms** (≥ 2 × khoảng bước, < 700 ms ngắt từ, nên nghe là một cụm liền, không thành hai từ). Sau tiếng **dài** luôn chờ ≥ 650 ms (tiếng ngân phải tắt), nên tiếng dài chỉ được đứng **cuối chu kỳ**. Phụ đề là nhãn nhịp, không hiện "?". Âm sắc `sfx-knock_cellar`. Dữ liệu: `W3_STORY.footstepPattern` + `footstepTapDurationsMs` (khoảng cách sau mỗi tiếng, ms).

  | Nghi phạm | Dáng đi (story §4) | Mẫu | Khoảng cách (ms) | Vì sao không nhầm |
  |---|---|---|---|---|
  | Tư Kéo (**đã cài, M1**) | bước ngắn, nhanh, chúi tới như kéo xe | `··· ···` | 180, 180, **450**, 180, 180 | 6 tiếng, chỉ mẫu ngắn; 180 ms nhanh hơn mọi từ (300 ms) — nghe như chạy lúp xúp, khác hẳn "Ai" (· · · ở 300 ms) gõ ngay trước đó |
  | Ông Đồ Lương [M2] | chân trước, gậy sau, nhịp lệch | `·· ··` | 150, **520**, 150 | 4 tiếng, chỉ mẫu ngắn; cặp chân-gậy dính sát rồi nghỉ dài — lệch nhịp; không phải "Có" (· · ở 300 ms). Story ghi "dài, ngắn" (= "Đợi") → `narrative-writer` sửa lời tả thành "chân-gậy, nghỉ" |
  | Năm Cười [M2] | bước đều, ngân nga như câu hò | `··— ··—` | 200, 200, **650**, 200, 200 | 6 tiếng; tiếng dài cuối mỗi chu kỳ là "ngân"; hai bước ngắn 200 ms nhanh hơn từ — không phải "Đâu" (3 nhịp, 300 ms) |

  Kiểm tra: phát W3 phần 2, nghe "Ai · Đi · Đêm" rồi nhịp bước — người nghe phân biệt được nhịp bước không phải một từ đã học (sim: `T024-W3-footstep-rhythm-used` so 6 tiếng, 5 khoảng cách).
- **Số** (giờ): chuỗi nhịp ngắn đều, cách nhau 250–450 ms, đếm số tiếng (1–12); chỉ dùng trong W3 và câu chuyện, người chơi không cần gõ số.
- Từ chưa học: người chơi gõ được, máy người nhận hiện "?" nếu chính họ chưa học từ đó (bảng mã theo **người chơi**, chơi đơn dùng chung).
- **Ai học được từ nào:**
  - Từ do **Ông Cả dạy qua tường** (W2, W3): **mọi người chơi đang ở trong ván** lúc câu đố giải xong.
  - Từ do **nhân vật dạy** (sự kiện **Dạy gõ**, dưới): người chơi đang điều khiển người học.
  - Mỗi nhân vật cũng lưu danh sách từ đã học. **Người vào giữa chừng** nhận: từ W2/W3 đã mở + từ đã ghi trên nhân vật họ nhận.
- **Sự kiện Dạy gõ** (dữ liệu ở `puzzles.ts` → `teach`). Đây **không phải Trò chuyện**: không tốn lượt Trò chuyện, không +gắn bó, không bị Nghe lỏm cộng +20.
  - **Hai Lò dạy "Bếp", "Đồ"**: tối 27 sau W2, ở góc gõ buồng nam, cảnh tự động 8 s (story §7.1). Người học: mọi nhân vật đang ở buồng nam.
  - **Út dạy "Ai", "Đâu"**: 12:00–14:00 ngày 28 ở xưởng. Út và người học đứng ≤ 2 ô, người học giữ E 4000 ms (hành động hợp lệ, N0). Người học: nhân vật bất kỳ (trong story là Tí). Mỗi nhân vật học một lần; muốn thêm người học thì lặp lại với nhân vật khác trong cùng khung giờ.
- **Âm sắc gõ tường (chốt, sửa đợt 4):** Tí = gỗ (`sfx-knock_wood`, ván giường) · Hai Lò = bát sành (`sfx-knock_bowl`) · Khải = đá (`sfx-knock_stone`) · Út = sắt (`sfx-knock_iron`) · Ông Cả = hầm (`sfx-knock_cellar`, đá nghe qua tường). Gõ xử lý trên máy người gõ rồi gửi cả cụm. Phụ đề dạng *Lính · Không · Mái*. Gõ tường là **kênh duy nhất xuyên buồng**.

### 5.6. Kẻ chỉ điểm

- Đầu ván chọn ngẫu nhiên (seed) `chi_diem_id` ∈ {`tu_keo`, `do_luong`, `nam_cuoi`} (Tư Kéo, Ông Đồ Lương, Năm Cười — lý lịch, dáng đi, manh mối, câu thoại: story §4). **Dáng đi** của mỗi người là hoạt ảnh + nhịp bước chân riêng, phải khớp nhịp Ông Cả gõ ở manh mối 2 (story §10.5). Ba nghi phạm là tù, dùng AI lính tuần nhưng không bắt người, cùng hoạt cảnh "nghiêng tai".
- Mỗi nghi phạm 2 manh mối viết sẵn; trong ván chỉ bộ của kẻ thật xuất hiện, ở 2 chỗ cố định: **manh mối 1** mảnh giấy dưới bát (nhà ăn, giờ cơm 28), **manh mối 2** trong W3. Câu đố gõ ở hầm biệt giam cho lại manh mối còn thiếu.
- **Báo cáo:** thấy việc cấm hoặc thấy mang đồ cấm (trao, cất) → sau 20 000 ms đi báo: người bị thấy +30 Nghi ngờ, Cảnh giác +1, và bị khám 17:00. Chặn được nếu trong 20 s đó Khải giữ chân hắn hoặc Tí huýt sáo kéo hắn đi (bộ đếm hủy).
- **Nghe lỏm** (online, 5.8.6): thanh ẩn → `lo_ke_hoach`.
- **Bật `chi_diem_lo`:** (1) **Bẫy tin giả** (cần `thu_tin_gia`): ngày 28 trước 19:00, Khải Trò chuyện riêng với từng nghi phạm (4000 ms, ≤ 24 px), mỗi người nghe một chỗ giấu giả cố định: Tư Kéo → **chum nước nhà ăn**, Ông Đồ Lương → **bao trấu kho bếp**, Năm Cười → **xà nhà xưởng** (story §7.2.b). Nếu kẻ thật đã nghe → 19:00 lính lục đúng chỗ đó → bật ngay. (2) H3 = b chọn đúng (cần ≥ 1 manh mối **của nhóm**: một manh mối tính là "đã đọc" khi bất kỳ nhân vật nào đã đọc nó; dòng "Cái dáng đi này…" đã hiện trên máy người cầm Út cũng tính là 1 manh mối; *(sửa đợt 9)* dòng *"[Tên] đi về phía văn phòng."* khi hắn đi báo, đã hiện trên một máy, cũng tính là 1 manh mối). (3) Út nhận ra (4.3) rồi nhóm vạch mặt ở H3.
- `chi_diem_lo` bật → hắn thôi báo cáo và thôi nghe lỏm ngay; hết lật phiếu H3 thì lính dẫn hắn đi giữ riêng (rời bản đồ); 5:30 sáng 29 hắn bị chuyển đi (Ông Cả gõ *Không · Ai · Đâu*). Hắn không có mặt ở ngày 29 và đêm 30. *(Sửa đợt 9, spec M2 D17.)*
- *(Sửa đợt 13.)* **Ban đêm (21:00–5:30) ba nghi phạm ngủ trong buồng, không có trên bản đồ**, ở đêm 28–29 như ở đêm 30 và đêm M1: không đi tuần, không nghe, không thấy, không tính trần an toàn, Út không nhận ra được. 5:30 họ hiện lại ở đầu lộ trình (trừ kẻ đã lộ). Báo cáo đang đếm dở lúc 21:00 thì tính luôn lúc đó (hắn kịp báo trước giờ tắt đèn); lúc ấy cả nhóm đã khóa trong buồng, không ai chặn được. Lý do: nghi phạm là tù; và hai cửa sân đóng ban đêm (5.5) sẽ chặn lộ trình của họ.

### 5.7. Gắn bó & Hội ý

**Gắn bó** `gan_bo[x]` (0–100, đầu 40): một số mỗi nhân vật, dùng hai chiều (nhóm tin x / x gắn với nhóm).

| Sự kiện | Thay đổi |
|---|---|
| Trò chuyện (giờ cơm hoặc tối; mỗi cặp 1 lần/ngày, mỗi nhân vật tối đa 1 lần/ngày) | Cả hai +5 |
| Che chở (giải thích giúp; huýt sáo / giữ chân lính đang nhìn người đang bị +Nghi ngờ) | Người giúp +10 |
| Nhận tội ở H3 | +15 |
| Khiến người khác vào biệt giam (bị kẻ chỉ điểm báo vì mình trao đồ) | −10 |
| Vạch mặt sai ở H3 | **Mỗi nhân vật đã bỏ phiếu b** −15 (phiếu kín, nên "người đề xuất" = mọi người chọn b) |
| H3 = c (im lặng) | **Cả nhóm −5** (mọi nhân vật có mặt ở H3) |
| Bị đối chất oan | Hai Lò −10 |
| Thú nhận đã khai | Hai Lò −20 |

**Luật chung Hội ý:**
- Bàn: chơi đơn 15 s (hiện khuynh hướng AI) · online 30 s bằng giọng trong game. Chỗ cố định; bắt đầu khi mọi nhân vật người chơi vào **vòng Hội ý** (bán kính 3 ô) hoặc sau 20 s chờ. Trong vòng: nghe nhau 100%. **H3 không có vòng.**
- **Đồng hồ truyện dừng** từ lúc tới giờ của Hội ý, **kể cả 20 s chờ**, đến hết hoạt cảnh lật phiếu. Pháo (theo đồng hồ truyện) cũng dừng. Lính vẫn đi tuần và vẫn nghe.
- **Ai bỏ phiếu:** mỗi nhân vật **có mặt** 1 phiếu. Người chơi bỏ phiếu cho nhân vật mình đang điều khiển (cầm hoặc mượn); nhân vật có mặt không người điều khiển → phiếu AI. Nhân vật **đang biệt giam** (kể cả biệt giam từ trước 19:00 ngày 28) hoặc **đã bị bắt** (đêm 30): không có mặt, không bỏ phiếu, không được chọn làm người nhận tội. Người chơi có nhân vật vắng mặt mà không mượn nhân vật nào thì xem lật phiếu, không bỏ phiếu. Chơi đơn: người chơi bỏ phiếu cho nhân vật chính; nhân vật chính vắng → cho nhân vật có mặt có `gan_bo` cao nhất (hòa: luật phá hòa).
- Chọn kín trên máy mình → lật cùng lúc (hoạt cảnh 2 s). **Phương án nhiều phiếu nhất thắng** (không cần quá nửa).
- **Luật phá hòa chung** (dùng cho mọi chỗ "hòa" trong 5.7: phương án, tên bị vạch mặt, người nhận tội, người dẫn): (1) bên có nhân vật `gan_bo` cao nhất; (2) vẫn hòa → **bốc que diêm** ngắn, ngẫu nhiên theo seed (`rng(seed, "tie", mã sự kiện)`), có hoạt cảnh 1 s. Đầu ván `gan_bo` của ai cũng bằng nhau, nên bước (2) sẽ xảy ra thường xuyên. Đó là chủ ý.
- **Phiếu AI (vận động phiếu):** trùng khuynh hướng với phương án của người dẫn → theo. Không trùng → theo nếu `gan_bo[người dẫn] ≥ 60` (Khải dẫn: ≥ 50); không thì theo khuynh hướng mình. Người dẫn: chơi đơn = nhân vật đang bỏ phiếu thay người chơi (thường là nhân vật chính); online = phương án nhiều người chơi chọn nhất, người dẫn là nhân vật người chơi có `gan_bo` cao nhất trong số người chọn phương án đó (hòa: luật phá hòa). AI hiện bong bóng xưng theo nhân vật: Tí *"Con nghiêng về…"* · Hai Lò *"Tau nghiêng về…"* · Khải *"Tôi nghiêng về…"* · Út *"Tui nghiêng về…"* (story §12), và chữ "theo bạn" khi bị thuyết phục.
- Kết quả ghi vào **nhật ký Hội ý** (3 dòng) — màn "Sự thật" và câu thoại kết đọc từ đây.

| # | Thời điểm & chỗ | Phương án → hậu quả | Khuynh hướng AI mặc định |
|---|---|---|---|
| **H1** | 11:00 ngày 27, bàn góc nhà ăn (che −1). "Trong các anh có tai mắt. Làm gì?" | **a) Thử bằng tin giả** → `thu_tin_gia` · **b) Giấu kín** → từ sau H1 đến hết ngày 28 kẻ chỉ điểm **không báo cáo** (Nghe lỏm vẫn chạy) · **c) Nhờ bác sĩ Marchand** → `tin_bac_si`, Khải Nghi ngờ +20 | Tí a · Hai Lò c · Khải a · Út b |
| **H3** | 19:00 ngày 28, hàng 13 người ở sân (cách 1 ô; vị trí theo seed sao cho **mọi cặp** nhân vật người chơi cách nhau ≥ 3 ô; 8 s đầu mỗi người đổi chỗ 1 lần với ô kề, nên hai người cùng đổi về phía nhau thì gần nhất còn 1 ô). Cai Hứa đi dọc hàng 40 px/s cầm bọc thuốc lào lậu: "Không ai nhận thì cả buồng mất cơm Tết." | **a) Một người nhận** (trong số nhân vật đã bỏ phiếu a: chơi đơn ưu tiên nhân vật chính **nếu nhân vật chính đã chọn a**; còn lại người có `gan_bo` cao nhất; hòa: luật phá hòa) → biệt giam lao động sáng 29, +15 gắn bó · **b) Vạch mặt [1 trong 3]** (cần ≥ 1 manh mối của nhóm; nếu nhiều người chọn b chỉ các nghi phạm khác nhau thì chọn nghi phạm có nhiều phiếu b nhất; hòa: theo người bỏ phiếu b có `gan_bo` cao nhất, rồi bốc que diêm) → đúng: `chi_diem_lo`; sai: Cảnh giác +1, mọi người bỏ phiếu b −15 · **c) Im lặng** → Cảnh giác +1, cả nhóm −5 | Tí c · Hai Lò a · Khải b nếu nhóm đã đọc **manh mối 1 hoặc 2** (chọn nghi phạm manh mối chỉ tới), không thì c. Dòng của Út và dòng "đi về phía văn phòng" mở được phương án b nhưng AI Khải không dựa vào chúng, vì nói ra hay không là việc của người đã thấy (4.3) *(sửa đợt 9)* · Út a |
| **H5** | 23:55 đêm 30, **chỉ khi** có nhân vật chưa ở trong 3 ô của cửa sổ buồng nam (trong hoặc ngoài song) và chưa bị bắt. Không có pháo (sau 23:50): phải thì thầm. Người ở xa bỏ phiếu mù | **a) Chờ** → `cho_nhau`: các nhân vật ở điểm hẹn **không tương tác được với song** đến khi người muộn vào vòng 3 ô hoặc đã 60 s thực sau H5 · **b) Đi trước** → không khóa; người muộn tự đi | Tí a · Hai Lò a · Khải b · Út a |

- Nếu bẫy tin giả đã làm lộ hắn trước H3, phương án b hiện "Đã rõ" và chắc chắn đúng.
- **H1 chơi đơn (chốt §14 mục 9f, sửa đợt 6):** lúc 11:00 ngày 27 `gan_bo[người dẫn]` **thường là 40** (giá trị đầu ván; Trò chuyện chỉ có từ giờ cơm nên chưa dùng được), thấp hơn ngưỡng thuyết phục 50 (Khải dẫn) / 60 (người khác), nên gần như không AI nào bị thuyết phục: AI trùng khuynh hướng với phương án người dẫn thì theo, không thì giữ khuynh hướng riêng. **Ngoại lệ:** Che chở (+10 cho người giúp) làm được trong lao động sáng 27, nên nếu Khải là người dẫn và đã Che chở 1 lần thì `gan_bo[thay_khai] = 50`, đủ ngưỡng Khải dẫn, và AI **sẽ** đổi phiếu (Tí dẫn thì cần 2 lần Che chở bằng huýt sáo để đạt 60; Hai Lò và Út không có kỹ năng Che chở nên ở H1 luôn là 40). Đó là phần thưởng có chủ ý. Nhãn **"theo bạn"** ở đây chỉ là chữ trên bong bóng phiếu của AI khi bị thuyết phục (dòng "Phiếu AI" ở trên), **không liên quan** tới chế độ di chuyển `Theo` của AI (bảng 5.9.7).
- Bàn bạc tự do ngoài Hội ý: nhóm tự hẹn ở chỗ che tiếng (lò rèn giờ búa, bếp đỏ lửa, bàn ăn). Không phải Hội ý, không có phiếu.

### 5.8. Giọng nói — "Thì thầm trong lao" (chỉ online)

Ba phần: **(i) luật một trang**, **(ii) bảng tham số** (`voice.ts`), **(iii) phụ lục trường hợp biên**. Lập luận thiết kế đầy đủ: concept 6b. Đánh dấu **[M1]** = có trong lát cắt dọc; **[M2]/[M3]** = sau.

#### 5.8.1. Luật một trang
1. **[M1]** Giọng bạn đi qua game, nghe to/nhỏ theo **khoảng cách giữa hai nhân vật**. Tường đá nuốt gần hết: **khác buồng chỉ còn tiếng ù**. Muốn nói xuyên buồng thì gõ tường.
2. **[M1]** Game đo **độ to thật** của giọng bạn ra 4 mức: **V0 Im · V1 Thì thầm · V2 Nói thường · V3 To**. Đèn dầu cạnh chân dung cho thấy mức hiện tại. Chỉ con số 0–3 này được gửi cho chủ phòng; không ghi âm.
3. **[M1]** **Trước khi nói, nhìn đèn dầu:** vòng ngoài sáng tới nấc nào thì nói tới mức đó an toàn ngay chỗ này. Vùng che tiếng có viền nhìn thấy được và nhãn "che −1/−2". Giữ H để xem "tai" của lính.
4. **[M1]** **Giọng là tiếng động.** Lính nghe thì khựng, quay mặt về phía bạn, nghe đủ lâu thì đi tới xem. **Chỉ bị phạt nếu lính thấy điều sai** (bạn ở chỗ khả nghi, đang làm việc cấm). Tiếng cười to lần đầu mỗi giai đoạn chỉ làm lính giật mình "!". **Giọng không bao giờ tăng Cảnh giác.**
5. **[M1]** **Lúc phải im:** điểm danh, khám người, và H3 khi Cai Hứa nghe được. Nói thường bị +15, nói to +25 Nghi ngờ.
6. **[M1]** Lò rèn giờ búa, nhà ăn giờ cơm, pháo đêm 30 che tiếng. **[M2]** Bếp đỏ lửa, pháo thưa.
7. **[M1]** **Pháo nổ liền 0:00–0:10 đêm 30:** lính không nghe được giọng nào — lần đầu cả nhóm được hét, và phải hét mới nghe nhau qua tiếng nổ.
8. **[M1]** **Cảnh riêng cắt mic:** khi Hai Lò bị gọi lên văn phòng, mic người đó tắt và họ không nghe ai.
9. **[M1]** Tai mắt nghe lỏm **cuộc trò chuyện** (≥ 2 người) → có thể lộ kế hoạch.
10. **[M1]** Không mic / ngại nói: chữ thì thầm và ping. **[M2]** Chữ nói, 8 câu nhanh.
11. **[M1]** Chủ phòng tắt được "Lính nghe được" (chế độ **Thư thả**): giọng vẫn theo khoảng cách, lính không nghe.

#### 5.8.2. Thiết bị & hiệu chỉnh
- Tai nghe: khuyến nghị mạnh. PC: **mặc định mic mở**; Nhấn để nói là tùy chọn. Điện thoại [M2]: nút Mic chạm bật/tắt.
- Ràng buộc mic: `autoGainControl: false`, `echoCancellation: true`, `noiseSuppression: true`, `channelCount: 1`. Thanh "Độ nhạy mic" (gain cố định, −12…+12 dB).
- **Hiệu chỉnh [M1] 3 bước** (≤ 20 s, bỏ qua được): im lặng 3 s → **F** (trung vị dBFS) · nói thường câu mẫu 3 s → **N** (phân vị 80) · kẻng 2 s ra loa → **E**. W = N − 12 dB. **[M2]** bước thì thầm đo **W** (phân vị 80) nếu số liệu M1 cho thấy cần; khi đó N − W < 6 dB → làm lại 1 lần, vẫn lỗi → W = N − 12.
- F > −40 dBFS → "Phòng hơi ồn", gợi ý Nhấn để nói hoặc Thư thả. E − F > 10 dB → "Hãy đeo tai nghe", không đeo thì **bắt buộc Nhấn để nói**.
- Bỏ qua → F = −55, W = −38, N = −26 dBFS. Lưu theo thiết bị.
- Kéo "Độ nhạy mic" Δ dB → F, W, N cùng dịch Δ. Nói thường lệch N > 6 dB suốt 30 s nói → gợi ý hiệu chỉnh lại ở lần tạm nghỉ tới.
- Màn hiệu chỉnh ghi: "Ngồi đúng tư thế bạn sẽ chơi."

#### 5.8.3. Mức giọng & phản ứng của lính

**Phân mức (máy người nói):** RMS mỗi 25 ms qua băng 300–3400 Hz; đường bao lên 40 ms, xuống 400 ms. Là giọng khi: mức ≥ max(F + 8, W − 4) **và** ≥ 60% năng lượng trong băng giọng **và** liên tục ≥ 200 ms.

| Mức | Khoảng | Đèn dầu |
|---|---|---|
| V0 | dưới ngưỡng giọng | tắt |
| V1 | ngưỡng giọng → (W + N)/2 | ngọn nhỏ |
| V2 | (W + N)/2 → N + 8 | ngọn vừa |
| V3 | ≥ N + 8 dB | ngọn bùng |

*(Sửa đợt 3, C4)* Kích thước ngọn chỉ báo **mức**; **màu** ngọn chỉ báo **an toàn** theo công thức trần ở cuối 5.8.3 (thường / `maiGold` / `tetRed`). Không mức nào mặc định là đỏ.

Lên mức khi giữ ≥ 200 ms (V3: ≥ 400 ms); xuống sau 600 ms. **Không có ngưỡng dBFS tuyệt đối.** Khi máy này đang phát giọng đồng đội ≥ −12 dB: ngưỡng V2, V3 +6 dB (hết phát 300 ms thì trả).

**Tầm nghe (ô, chỗ trống, ban ngày):**

| Người nghe | V1 | V2 | V3 | Mốc |
|---|---|---|---|---|
| Lính tuần, gác đứng, thư ký, lính rơm | 1 | 3 | 8 | [M1] |
| Cai Hứa | 1,5 | 4 | 10 | [M2] |
| Nghi phạm (cả 3, cùng bảng) | 2 | 4 | 8 | [M2]; M1 dùng bảng lính |

Hệ số: giờ ngủ ×1,5 · cửa gỗ ×0,75 [M2] · song sắt/cửa sắt ×0,5 · tường đá: V1, V2 không qua; V3 ×0,25. Vùng che hạ mức tại chỗ **người nói** (5.8.5).

**Phản ứng (giọng = tiếng động):**

| Lính nghe | Phản ứng |
|---|---|
| V1 | Khựng 1000 ms, "…", quay mặt về người nói 1500 ms |
| V2 | "?", quay mặt 1000 ms (ân hạn). Cùng lính nghe cùng người cộng dồn ≥ 3000 ms trong 10 000 ms → **Đi xem** |
| V3 | Lần V3 **đầu tiên của mỗi người trong mỗi giai đoạn**: chỉ "!" + quay mặt 1500 ms. Từ lần thứ hai: "!" + **Đi xem** ngay |

- **Đi xem:** rời lộ trình, đi 60 px/s tới vị trí người nói lúc nghe, nhìn quanh 3000 ms (nón quét ±90°), về lộ trình. Thấy điều sai → phạt theo 5.3. Không thấy gì → 0, rồi xét "Tản ra".
- **"Tản ra!" — điều kiện chính xác** (xét một lần, lúc hết 3000 ms nhìn quanh của một lần Đi xem không thấy điều sai):
  - Có **≥ 2 nhân vật chính** (người cầm hoặc AI) đứng **≤ 2 ô** của nhau (khoảng cách tâm hitbox chân, mục 0; cùng giá trị `prox.fullTiles`, vì trong 2 ô hai người nghe nhau 0 dB). **Tù nền và nghi phạm không tính**, kể cả khi đứng sát.
  - Ít nhất một người trong cặp đó ở trong **3 ô** quanh điểm Đi xem **hoặc** trong nón nhìn của lính.
  - Người trong cặp **không** đứng trong vùng che (5.8.5) đang bật, và **không** phải giờ cơm. Cảnh truyện, Hội ý, lúc phải im: không xét.
  - Đủ cả ba → lính quát "Tản ra!" (lời: story §3.8.a) và **đứng canh tại chỗ 10 000 ms** (`react.disperseHoldMs`), nón nhìn hướng vào tâm nhóm. Trong 10 s đó lính nhìn và nghe bình thường (thấy điều sai → phạt). Không cộng Nghi ngờ (trừ khi bật luật tùy chọn 5.8.17).
  - Một lính chỉ quát một lần mỗi lần Đi xem; đang đứng canh thì không Đi xem lần mới.
- **Giới hạn "mồi bằng giọng"** (vá lỗ "huýt sáo miễn phí", critic 3.2; luôn bật):
  1. **Chỉ lính tuần (và Cai Hứa [M2]) Đi xem vì giọng.** Gác đứng, thư ký, nghi phạm nghe giọng chỉ phản ứng tại chỗ: V1 như bảng; V2 "?" + quay mặt 1000 ms; V3 "!" + quay mặt 1500 ms. Chỗ mà lính tuần sẽ Đi xem (V2 cộng dồn đủ, V3 lần 2+), gác đứng thay bằng quát *"Im!"* + quay mặt về người nói 1500 ms, **không rời chỗ**. Gác đứng vẫn rời chỗ (≤ 6 ô) vì tiếng động N2/N3 (5.1) và vì Huýt sáo.
  2. **Hồi "Đi xem do giọng" theo từng lính: 20 000 ms** (`react.voiceInvestigateCooldownMs`), tính từ lúc lính về lại lộ trình (hoặc hết đứng canh) sau một lần Đi xem do giọng **không thấy điều sai**. Trong thời gian hồi, giọng của bất kỳ ai tới lính đó chỉ gây phản ứng tại chỗ như gác đứng ở ý 1. Hồi này **không** áp dụng cho: Huýt sáo, tiếng động hành động, đêm 30 (luật đuổi riêng), lúc phải im. Bộ đếm "V3 đầu tiên" vẫn tính riêng từng người như cũ.
  3. **Lý do.** P1, P2, P3, P8 đều xoay quanh **gác đứng** (gác kho, gác bàn rèn, gác hành lang VP). Nếu một tiếng hét V3 (8 ô, không hồi, không tốn gì ở khu hợp lệ) kéo được gác hành lang thì nồi nước lá ở P3/P8 và Huýt sáo của Tí đều thừa, mất trụ 1 "Mỗi người một mảnh". Ngược lại, mồi **lính tuần** bằng giọng là chiến thuật hợp tác hay ("tao làm mồi", critic 3.3) nên giữ, nhưng thưa và lộ hơn Tí. Không dùng Nghi ngờ làm cái giá (giữ nguyên tắc "giọng không phạt trực tiếp", V4 "cười là vui").

  | | Huýt sáo (chỉ Tí) | Mồi bằng giọng (ai cũng) |
  |---|---|---|
  | Kéo gác đứng rời chỗ | Có (≤ 6 ô) | **Không** |
  | Tần suất trên một lính | 1 lần / 8 s | V3 đầu tiên mỗi giai đoạn chỉ "!"; sau đó tối đa 1 lần / 20 s |
  | Lính nhìn vào | Điểm huýt (Tí đứng khuất được) | Chính chỗ người nói (người nói phải đứng lộ, ở khu hợp lệ) |
  | Kéo nghi phạm (chặn báo cáo 20 s) | Có | Không |
  | Cái giá | Hồi 8 s | Người mồi bị nhìn 3 s, có thể bị "Tản ra!" + đứng canh 10 s; nếu bật luật tùy chọn "đứng canh người nói" thì bị canh 10 s |
  | Mở "cửa sổ" ở điểm canh của gác đứng | Có (gác rời chỗ) | **Không** (khóe mắt, ý 5 dưới) |

  4. **Hồi quay mặt vì giọng** *(sửa đợt 3, C3; luôn bật)*. Áp dụng cho **mọi** người nghe giọng có phản ứng tại chỗ: gác đứng, thư ký, nghi phạm, lính rơm, và lính tuần khi phản ứng tại chỗ (V1, V2 ân hạn, V3 lần đầu, trong hồi 20 s). Sau mỗi lần một người nghe **khựng hoặc quay mặt vì giọng** (V1, V2, V3, "Im!"), người đó vào hồi **8000 ms** (`react.postTurnCooldownMs`), tính từ lúc **hết** quay mặt. Trong thời gian hồi, giọng của **bất kỳ ai** tới người đó chỉ hiện bong bóng ("…" / "?" / "!"), **không khựng, nón nhìn không xoay**; gác đứng tiếp tục lịch xoay 90° mỗi 4000 ms như không có gì. Hết quay mặt, nón trở về đúng hướng mà lịch xoay đang ở.
     - **Vẫn chạy trong hồi:** bộ đếm V2 "3000 ms trong 10 000 ms" và đếm "V3 lần 2" của lính tuần (nên Đi xem vẫn xảy ra đúng luật, và Đi xem không bị hồi 8 s chặn); phạt "lúc phải im" (+15/+25); luật đuổi đêm 30; quát "Im!" của gác đứng (chỉ bong bóng, không quay).
     - **Không bị hồi này chặn:** Huýt sáo, tiếng động hành động N1–N3.
  5. **Khóe mắt của gác đứng** *(sửa đợt 4, D1)*. Mỗi gác đứng có một **điểm canh** (`guardPoint` trong `enemies.ts`: ô thoáng kho xưởng ở P1, bàn rèn ở P2, ô thoáng VP ở P3/P8, cửa trạm xá, cửa sắt buồng nam ở đêm M1). Gác đứng **luôn** thấy mọi **việc cấm đang diễn ra** (không chỉ lúc bắt đầu) trong `react.peripheralTiles = 2` ô quanh `guardPoint`, khi có đường nhìn thẳng từ gác tới đó (thùng, hơi nồi nước lá, tường vẫn chặn), **bất kể hướng nón** (dù đang xoay theo lịch hay quay vì giọng). Dùng thời gian phát hiện mức nửa gần của nón (**300 ms**). Bốn cách tắt: đường nhìn bị chặn, Ăn nói của Khải ("không nhìn, không nghe"), gác rời chỗ (Huýt sáo, N2/N3), hoặc gác bị Vật ngã. Hiện vòng chấm mờ bán kính 2 ô quanh mỗi `guardPoint` (chuyển sang nét đứt khi bị chặn nhìn hoặc khi gác rời chỗ, `art-style.md` §5.1) để người chơi thấy rõ vùng canh, tránh phạt oan. Có khóe mắt, quay mặt vì giọng không mở được cửa sổ ở điểm canh, chỉ còn tác dụng nhìn người nói (người nói ở chỗ khả nghi thì bị thấy). Khải Ăn nói và Huýt sáo **không** bị khóe mắt.
- **Giờ ngủ trong buồng (đêm 28–29):** gác hành lang buồng rọi đèn vào từng buồng, mỗi lần 3000 ms, theo lịch cố định trong dữ liệu (`schedule.ts` → `nightLampSweep`): buồng nam ở giây **4** và **52** của đêm, buồng nữ ở giây **8** và **56**. Đêm kết thúc sớm thì lần rọi chưa tới không xảy ra. Thấy điều sai thì phạt *(số thêm ở sửa đợt 9)*:
  - Đang ghép đồ, chỗ giấu đang mở, hoặc việc cấm trong buồng (kể cả chui ô thoáng vào lại) → +30 (bắt quả tang).
  - **Nhân vật ở ngoài buồng (giường trống):** lúc hết 3000 ms rọi, nhân vật thuộc buồng đó không ở trong buồng và không ở hầm → người vắng +40 (bằng "bị thấy ở nơi cấm"). Tối đa 1 lần mỗi người mỗi đêm, không tăng Cảnh giác. Về kịp trong đêm thì 5:30 không tính vắng điểm danh; không về kịp thì vẫn tính (5.2). *(Sửa đợt 10)* Người đã bị thấy chui (ra hoặc vào) trong một lần rọi chỉ nhận +30, **không** bị tính thêm giường trống ở chính lần rọi đó (không phạt +70).
  - Lý do lịch: cửa sổ giữa hai lần rọi buồng nam là 45 s (giây 7 → 52), đủ cho đường A (≤ 38 s nhanh nhất) nhưng không thừa. *(Sửa đợt 12, thay số của đợt 11)* Buồng nữ: từ lúc hết lần rọi thứ nhất (giây 11) tới lúc **bắt đầu** lần thứ hai (giây 56) là 45 s, đủ cho đường B (khứ hồi đi thường ≤ 30 s, kể cả mở khóa 8 s). Trong 3000 ms rọi một buồng, đi qua ô cửa của buồng đó (ra hoặc vào) → +30 (ô cửa canh lúc rọi ở dữ liệu; hiện chỉ cửa buồng nữ, vì cửa buồng nam không mở được ban đêm); đã bị +30 thì không tính thêm giường trống ở lần rọi đó. Ngày 27 không có đêm; **đêm 30 không rọi** (lính nhậu tất niên).
- **Đêm 30:** **lính tuần (và Cai Hứa)** nghe V2+ → **chạy tới chính nhân vật người nói** (lính 85 px/s, Cai Hứa 90 px/s theo 6.1; *sửa đợt 9*), bám vị trí hiện tại 5000 ms; chạm mới bắt. Luật "V3 đầu tiên chỉ !" không áp dụng. *(Sửa đợt 3)* Gác đứng đêm 30 vẫn theo giới hạn 1 (không rời chỗ vì giọng): quát "Im!" + quay mặt. Người nói ở chỗ lính không tới được (trên mái, trong buồng khóa; lính không leo, không qua cửa khóa, 6.1) → lính chạy tới ô đi được gần nhất, nhìn hết 5000 ms rồi về; không bắt, không Cảnh giác.
- **Cai Hứa:** như lính; Nghi ngờ do thấy ×1,5.
- **Điểm danh/khám người/H3:** điểm danh và khám người áp dụng luật "lúc phải im" mọi chỗ: V1: 0 · V2: "Im!" +15 · V3: +25 (tối đa 1 lần mỗi 5000 ms mỗi người, không nhân ×1,5). **H3:** là buổi khám buồng nên **khi Cai Hứa ở trong tầm nghe** (M1 dùng bảng lính cho Cai Hứa) cũng áp dụng luật "lúc phải im" (+15 V2 / +25 V3, tối đa 1 lần mỗi 5000 ms mỗi người).
- Cảnh truyện, cảnh riêng, lúc lật phiếu (2 s): giọng không tính.

**Công thức trần an toàn (`safeCeiling`, chủ phòng tính, gửi chủ phòng → máy khách 5 Hz + khi đổi):**
- Ký hiệu: `che(s)` = mức hạ của vùng che mạnh nhất tại chỗ người nói `s` (5.8.5, 0 nếu không có). `Leff(L) = max(V0, L − che(s))`. `an_toàn(L)` đúng khi với **mọi** người nghe `h` đang có mặt (lính tuần, gác đứng, thư ký, Cai Hứa, **mọi nghi phạm có mặt**; M1: theo bảng lính): `Leff(L) = V0` **hoặc** `khoảng_cách(s, h) > tầm_h(Leff(L)) × hệ_số(giờ ngủ, song, cửa, tường) + ceiling.marginTiles`.
- *(Sửa đợt 3, C4: tách trần thật và trần hiển thị.)* Hai bước:
  1. **Trần thật** `safeRaw = max L ∈ {V0, V1, V2, V3}` thỏa `an_toàn(L)` (xét **cả V3**), theo các trường hợp dưới.
  2. **Trần hiển thị** `safeShown = min(safeRaw, capShown)`. `capShown` lấy **khóa đầu tiên khớp** theo thứ tự (khóa riêng thắng khóa chung, không lấy min giữa các khóa):
     1. Pháo nổ liền 0:00–0:10 đêm 30 → `ceiling.maxShownFireworks` (3).
     2. Người nói đứng trong vùng che mạnh nhất `che(s) ≥ 2` → `ceiling.maxShownStrongMask` (mặc định 2). Khóa này **thay** `ceiling.maxShown`, không bị nó kẹp lại; đặt 3 là mở V3 ở lò rèn.
     3. Mọi lúc khác → `ceiling.maxShown` (2).
  - Chủ phòng gửi **cả hai** giá trị trong 1 byte (`safeRaw` 2 bit + `safeShown` 2 bit), vẫn đúng tiêu chí 19.
  - **Trạng thái đèn** (khớp 4 trạng thái ở art-style §7 và `docs/preview/m1-hud.png`). Máy khách tính mỗi khung từ `L` = mức hiện tại của **chính người nói** (máy mình), `safeRaw`, `safeShown` (nhận từ chủ phòng) và cờ `fireworks` (pháo nổ liền đang chạy). Xét **từ trên xuống, trạng thái đầu tiên đúng thắng** (nguy > pháo > vàng > thường):
    | # | Trạng thái | Điều kiện chính xác | Ngọn | Vòng ngoài |
    |---|---|---|---|---|
    | 3 | **Nguy thật** | `L > safeRaw` | `tetRed` | 3 cung đỏ, nháy 2 × 150 ms rồi giữ |
    | 4 | **Pháo nổ liền** | `fireworks` (khi đó `safeRaw = safeShown = V3`, nên không bao giờ rơi vào 3) | theo mức; V3 tô `maiGold` | 3 cung + cung V3, nhãn "Pháo liền — nói được" |
    | 2 | **Vượt trần hiển thị nhưng vẫn an toàn** (`maiGold`) | `safeShown < L ≤ safeRaw` | `maiGold` | 3 cung đứt đoạn `maiGold` |
    | 1 | **Bình thường** | `L ≤ safeShown` | màu thường | sáng tới `safeShown` |
  - **"Vẫn an toàn" nghĩa là đúng `an_toàn(L)` ở trên:** với mọi người nghe đang có mặt, `Leff(L) = V0` hoặc khoảng cách > tầm × hệ số + `ceiling.marginTiles`. Nói cách khác, **không người nghe nào sẽ phản ứng** với mức `L` ở chỗ này; ngoại lệ duy nhất là "…" của V1 ở khu hợp lệ ban ngày, được tính là vô hại. Hai hệ quả code cần biết: (i) do biên 0,5 ô, đỏ có thể bật sớm khi lính còn cách tầm thật ≤ 0,5 ô (thận trọng, chấp nhận); (ii) ở khu hợp lệ ban ngày V1 luôn tính an toàn (5.8.3 trên), nên thì thầm cạnh lính không đỏ dù lính hiện "…". Với giá trị mặc định, trạng thái 2 chỉ xảy ra khi `capShown` kẹp (`safeRaw = V3 > safeShown = V2`, ví dụ cười to ở lò rèn giờ búa).
  - Vì vậy đỏ **chỉ** hiện khi sẽ có phản ứng thật (giữ lời hứa lý do 4 bên dưới).
- Các trường hợp tính `safeRaw`:
  - **Khu hợp lệ, ngoài lúc phải im, ban ngày:** V1 chỉ làm lính khựng vô hại, nên **V1 luôn tính là an toàn** (trần ≥ V1). Xét `L = V2`, rồi `L = V3`.
  - **Nơi khả nghi/cấm, hoặc ban đêm (giờ ngủ, đêm 30 ngoài pháo liền):** xét từ `L = V1` tới `V3`; có thể ra V0.
  - **Điểm danh, khám người:** luật "lúc phải im" áp dụng mọi chỗ bất kể khoảng cách → `safeRaw = V1` cố định (V2 là bị phạt thật → đỏ).
  - **Đêm M1 giây `0–35` khi `H3 = a`:** toàn bộ zone `buong_nam` áp dụng "lúc phải im" bất kể khoảng cách và tường (phạt bảng lính V2 +15 / V3 +25) → trong `buong_nam`, `safeRaw = V1` cố định.
  - **H3:** chỉ xét người nghe là Cai Hứa (M1: bảng lính) và lính có mặt; V1 luôn an toàn; `L = V2`, `V3` an toàn khi mọi người nghe đó ngoài tầm theo công thức.
  - **Pháo nổ liền 0:00–0:10 đêm 30:** `safeRaw = V3` (lính không nghe giọng), `capShown = 3` → `safeShown = V3`, nhãn "Pháo liền — nói được". Với giá trị mặc định, **đây là trường hợp duy nhất trần hiển thị = V3**.
  - Tên `safeCeiling` ở các mục khác (tiêu chí 13, 19, 33) = `safeShown` khi nói về vòng ngoài đèn.
- `ceiling.marginTiles = 0,5` ô: biên an toàn cho lính đang đi tới (lính tuần 40 px/s = 2,5 ô/s; trần cập nhật mỗi 200 ms, lên mức V3 cần 400 ms).
- **Nhà ăn & nghi phạm (trả lời critic B4):** nghi phạm [M2] nghe V2 trong 4 ô; nhà ăn che −1 → `Leff(V2) = V1` → tầm nghi phạm 2 ô (+0,5 biên). Vậy trong nhà ăn trần vẫn là V2 khi mọi nghi phạm cách > 2,5 ô; "nhà ăn che −1" giữ ý nghĩa. Level designer kiểm lại bằng bản đồ M2 (chỗ ngồi nghi phạm không phủ kín bàn ăn).
- **Chặn trần hiển thị ở V2 ngoài pháo liền (`safeShown ∈ {0, 1, 2}`; `safeRaw` vẫn tới V3) — quyết định giữ (sửa đợt 2, critic đồng ý ở bản duyệt 8.2), lý do:**
  1. Theo đúng công thức, ở lò rèn giờ búa (che −2) V3 hạ thành V1, lính cách 2 ô **có thể** cho trần V3. Ta vẫn chặn ở V2 vì **V3 là mức duy nhất có hậu quả bậc thang** (lần 2 mỗi giai đoạn → Đi xem ngay, 8 ô): sai số của trần (lính đi vào vùng, vùng che tắt lúc 14:00, người khác nhập vùng) làm một lần báo "V3 an toàn" sai đắt hơn nhiều so với báo "V2 an toàn" sai.
  2. Người chơi **không mất gì** khi trần dừng ở V2: hai người trong 2 ô đã nghe nhau 0 dB ở V2; V3 chỉ cần khi ở xa, mà ở xa thì nên dùng gõ tường, ping, hoặc lại gần (trụ 2: "ai đứng đủ gần").
  3. **Giữ "hét" cho đúng một khoảnh khắc**: pháo nổ liền là lần đầu cả nhóm được hét (luật 7, tiêu chí vui (g), V8). Nếu đèn đã "cho phép hét" ở lò rèn mỗi ngày, đỉnh đó mất độ hiếm.
  4. Chặn ở hiển thị **không** đổi luật: nói V3 trong vùng che vẫn chỉ bị nghe theo `Leff`, nên ai lỡ cười to ở lò rèn vẫn an toàn như công thức nói. Đèn chỉ "khuyên thận trọng", không nói dối theo hướng nguy hiểm. *(Sửa đợt 3)* Lúc đó ngọn hiện **`maiGold`** (vượt mức khuyên, vẫn an toàn), **không đỏ**, để người chơi không học rằng "đỏ cũng chẳng sao".
  5. Đổi lại nếu số liệu M1 cho thấy người chơi **không tin đèn** (phỏng vấn T5 / V3 "oan" do đèn báo thấp quá): đặt `ceiling.maxShownStrongMask = 3` (trần hiển thị tối đa khi đứng trong vùng che −2; mặc định 2). Vì `safeRaw` đã tính tới V3 và khóa này thắng `ceiling.maxShown` (thứ tự ở trên), **chỉ đổi dữ liệu, không đổi code**.

#### 5.8.4. Người chơi nghe nhau
| Khoảng cách | Âm lượng |
|---|---|
| ≤ 2 ô | 0 dB |
| 2–12 ô | −6 dB mỗi lần gấp đôi khoảng cách (4 ô −6, 8 ô −12) |
| 12–14 ô | giảm dần về câm |
| > 14 ô | câm |

| Vật cản (dò thẳng trên lưới ô, cộng dồn) | Suy hao | Lọc thông thấp | Mốc |
|---|---|---|---|
| Song sắt / cửa sắt | −10 dB | 1500 Hz | [M1] |
| Tường đá | −30 dB | 400 Hz (tiếng ù) | [M1] |
| Cửa gỗ | −6 dB | 3000 Hz | [M2] |
| ≥ 2 tường đá hoặc tổng ≥ 36 dB | câm | — | [M1] |

- **Cách đếm "tường đá" (B5, dùng chung cho giọng, tiếng động 5.1, ping):** dò tia Bresenham từ ô người nói tới ô người nghe. Một **bức tường** = một đoạn **các ô tường đá liên tiếp** trên tia; dày 1 ô hay 3 ô đều tính **1 bức**. Hai đoạn tường cách nhau bởi ≥ 1 ô không phải tường → 2 bức. Song sắt/cửa đếm theo cùng cách (mỗi đoạn liên tiếp = 1). TECH.md theo luật này, **không** dùng "×0,5 mỗi ô" của bản nghiên cứu.
- Để hành vi dễ đoán, `level-designer` vẫn vẽ mọi tường ngăn giữa hai phòng (nhất là góc gõ buồng nam ↔ hầm) **dày đúng 1 ô va chạm**; phần tường cao 2 ô ở góc 3/4 chỉ là hình vẽ (7.1).

- Lệch trái/phải theo dx, tối đa 60%. Cập nhật 15 Hz, đổi mượt 100 ms. Bước qua mép cửa có thể nhảy tới 30 dB — chấp nhận, mượt 100 ms.
- Chuẩn hóa: hệ số đưa N người nói về −26 dBFS, kẹp ±12 dB. V1 +6 dB phía người nghe.
- **Giới hạn âm lượng phía người nghe [M1, bắt buộc]:** nén 12:1 từ −18 dBFS, tấn công 3 ms, nhả 250 ms, **trần đỉnh −3 dBFS**.
- Giọng phát từ **nhân vật đang điều khiển** (kể cả nhân vật mượn); đổi nhân vật → giọng chuyển theo trong 100 ms; nhân vật trả AI thì im.
- Chân dung đồng đội sáng khi họ nghe được bạn (≥ −12 dB phía họ); viền gợn sóng khi họ nói và bạn nghe được.
- **[M2, chỉ nếu thử thấy cần]** Trong vùng che, người nghe cách > 2 ô bị −12 dB thêm ("phải chụm đầu").

#### 5.8.5. Vùng che tiếng (hạ mức tới tai lính & tai mắt)

| Nguồn | Khi nào | Bán kính | Hạ mức | Mốc |
|---|---|---|---|---|
| Lò rèn | Giờ búa 12:00–14:00, và khi Út đang rèn | 5 ô | −2 | [M1] |
| Nhà ăn | Giờ cơm | cả phòng | −1 | [M1] |
| Tràng pháo lẻ | 4 s mỗi tràng, đêm 30 21:00–23:50 | cả khu | −1 | [M1] |
| Pháo nổ liền | 0:00–0:10 đêm 30 | toàn bản đồ | −3 | [M1] |
| Bếp đỏ lửa | 10:00–11:30, 15:30–17:00, và khi Hai Lò nấu | 4 ô | −1 | [M2] |
| Pháo thưa | 0:10–0:15 | toàn bản đồ | −1 | [M2] |

- Không cộng dồn; lấy vùng mạnh nhất tại chỗ người nói. Vùng hiện viền động (tàn lửa / bát đũa / khói pháo / hơi bếp); đứng trong vùng hiện nhãn "che −n" cạnh đèn. Vùng tắt thì không có viền.
- Lịch pháo theo đồng hồ truyện (dừng trong Hội ý).
- Pháo liền, phía người nghe: > 3 ô thì V1 −24 dB, V2 −12 dB, V3 giữ nguyên; tầm nghe giữa người chơi nới lên 20 ô.
- **Nói được không có nghĩa là đứng đó được:** luật khu hợp lệ vẫn áp dụng.

#### 5.8.6. Nghe lỏm → `lo_ke_hoach`
- Kẻ chỉ điểm thật có thanh Nghe lỏm ẩn 0–100; mỗi sáng −10.
- Chỉ tăng khi có **cuộc trò chuyện**: ≥ 2 nhân vật người chơi đã nói (V ≥ 1, tính cả chữ) trong 5000 ms gần nhất và đứng trong 8 ô của nhau.
- Mỗi giây hắn nghe được người đang trò chuyện (sau khi hạ mức do vùng che): V1 +4, V2 +10, V3 +20 (M1: tầm theo bảng lính).
- Cảnh Trò chuyện kịch bản trong 3 ô của hắn: **+20** (cả chơi đơn và Thư thả). Nút Trò chuyện hiện tai mờ "Có người đứng gần" khi có nghi phạm trong 3 ô.
- **Điềm báo:** thanh > 50 → mỗi lần hắn nghe thêm, cả 3 nghi phạm trong 8 ô của người nói phát "xột xoạt" + nghiêng tai.
- Đầy 100 → `lo_ke_hoach` (1 lần/ván): tối đó lính khám buồng nam, tịch thu 1 đồ cấm ở chỗ giấu (ưu tiên ⚒; không lấy đồ trong bánh tét); đêm 30 nếu `!chi_diem_lo`, hắn đi báo từ 23:40. **Không tăng Cảnh giác.**

#### 5.8.7. Kênh thay thế & chế độ Không mic

| Kênh | Tầm tới đồng đội | Lính/tai mắt nghe như | Cái giá | Hồi | Mốc |
|---|---|---|---|---|---|
| Giọng | 5.8.4 | Mức thật | Có thể lỡ to | — | [M1] |
| Chữ thì thầm (≤ 60 ký tự) | 2 ô, bị tường cản | V1 trong 1000 ms + 50 ms/ký tự | Đứng yên lúc gõ | 1500 ms | [M1] |
| Ping | ≤ 16 ô, không qua tường đá | V0 | 4 biểu tượng | 2000 ms | [M1] |
| Chữ nói | 6 ô | V2, cùng thời lượng | Đứng yên | 1500 ms | [M2] |
| Câu nhanh (8 câu) | 3 ô | V1 trong 800 ms | Câu cố định | 1500 ms | [M2] |

- Không có mic / từ chối quyền / tự tắt → **Không mic**: vẫn nghe người khác, nói bằng kênh còn lại.
- **Tắt mic (M) giữa ván:** mức vẫn tính thêm 1000 ms; khóa Không mic đến hết giai đoạn hiện tại. Bị chuyển do bỏ phiếu: khóa hết ván.
- **Nhấn để nói:** không giữ nút = không truyền giọng **và** mức = V0. Ghi trung thực trong cài đặt: "An toàn hơn về luật, nhưng mất sự tự nhiên."
- Bong bóng chữ 4 s, chỉ hiện trên máy trong tầm; nhật ký chữ chỉ ghi điều bạn nhận được.

#### 5.8.8. Bí mật, phá đám, các trạng thái đặc biệt
- **Cảnh riêng:** mic người đó tắt tại máy (không gửi gói âm thanh), họ không nghe ai. Người khác thấy dòng công khai cố định 25 s.
- **Phá đám:** hậu quả dồn về người nói (lính tới xem người đó; đêm 30 chạy tới nhân vật đó). **Tắt tiếng [tên]** trên máy mình (lính vẫn nghe). **Đề nghị chuyển [tên] sang Không mic** (menu tạm nghỉ): phòng 3 người cần 2/2 người còn lại; phòng 4 người cần ≥ 2/3; **phòng 2 người không có bỏ phiếu**.
- **Biệt giam:** giọng chỉ tới Ông Cả ở ô hầm bên; nghe tiếng ù từ buồng nam qua tường chung; gõ tường với góc gõ buồng nam. Mượn nhân vật AI thì nói từ nhân vật đó.
- **Hội ý:** không mở giọng toàn phòng. Vòng Hội ý 3 ô (H1, H5) nghe 100%; H3 không vòng.
- **Bị bắt đêm 30:** không nói được; nghe theo vị trí đồng đội mình đang xem; vẫn ping cho đúng người đó.
- **Tạm nghỉ:** giọng tắt hẳn; 3 câu chữ: Chờ mình chút · Mình quay lại rồi · Tiếp thôi.
- **Kênh ngoài lề** (nghe 100%, lính không nghe, có ô chữ chung): chỉ ở phòng chờ và màn "Sự thật".

#### 5.8.9. Phòng chờ chơi được & rời Discord
- Phòng chờ = 1 buồng + 1 khoảng sân **[M1 tối giản]** (+ lò rèn nhóm được [M2]); không lính thật; có **lính rơm** nghe đúng bảng, hiện "…/?/!" và vòng tai, không phạt.
- Thứ tự: kênh ngoài lề → màn đồng ý bật mic [M3; M1 dùng hộp thoại quyền của trình duyệt + 1 dòng giải thích] → hiệu chỉnh → **sân thử** (gợi ý ≥ 60 s) → màn nhắc "Trong lao, tường có tai. Hãy rời Discord/Zalo bây giờ…" → mỗi người bấm "Đã rời gọi ngoài" → vào trận (kênh ngoài lề đóng).
- Cài đặt phòng (chủ phòng): **Lính nghe được** (mặc định Bật) · preset **"Cả phòng dùng chữ"** (Thư thả + nhắc dùng chữ/ping) [M2].

#### 5.8.10. Tiếp cận [M2]
Tùy chọn **"Chỉ báo âm thanh trực quan"**: sóng 1–3 vạch trên đầu đồng đội đang nói mà bạn nghe được; sóng mờ ở mép màn hình cho tiếng ù qua tường; mũi tên từ bong bóng "…/?/!" tới người bị nghe; phụ đề ngắn cho kẻng, pháo, tiếng gõ ("Gõ: Đợi"). Trang cửa hàng ghi: chơi online thiết kế quanh giọng nói, có chế độ chữ và chỉ báo trực quan.

#### 5.8.11. Ván 2 người: ở bên nhau
- Lịch phân khu 2 người (5.2.1). **Mục tiêu: hai người chơi trong tầm nghe nhau (≥ −12 dB) ≥ 60% thời gian ngoài cảnh truyện.** Máy chủ phòng ghi số liệu này mỗi ván vào log cục bộ (không gửi đi).
- Dưới 60% khi thử: nới tầm nghe giữa người chơi 14 → 20 ô, thêm chỗ che tiếng, rồi mới tính khác.

#### 5.8.12. Bậc lùi & thứ tự dựng
| Bậc | Giọng | Lính nghe mic | Dùng khi |
|---|---|---|---|
| **A** | Trong game theo khoảng cách | Có (Thư thả tắt được) | Spike giọng đạt — mặc định v1 |
| **B** | Discord/Zalo | Có (mic chỉ đo mức) | Phần nghe nhau / chống vọng thất bại |
| **C** | Discord/Zalo | Không | Cả hai thất bại |

- Một cờ cấu hình bản build. Bậc B/C: Hội ý bàn 15 s qua gọi ngoài; ping hiện cho mọi người, không giới hạn tường; cảnh riêng chỉ còn màn hình riêng; Nghe lỏm chỉ qua cảnh Trò chuyện (bậc B thêm: "cuộc trò chuyện" = ≥ 2 người cùng ≥ V1 trong 5 s).
- **Dựng bậc B trước (M1a), bậc A sau (M1b).**

#### 5.8.13. Bảng tham số (`voice.ts`, giá trị khởi điểm — chỉnh theo dữ liệu thử)

| Nhóm | Khóa | Giá trị |
|---|---|---|
| Hiệu chỉnh | `calib.silenceMs` / `speakMs` / `echoMs` | 3000 / 3000 / 2000 |
| | `calib.defaults` (F, W, N) | −55 / −38 / −26 dBFS |
| | `calib.noisyRoomF` · `calib.echoDelta` · `calib.wFromN` | −40 dBFS · 10 dB · −12 dB |
| Đo | `meter.frameMs` · `bandHz` · `attackMs` · `releaseMs` | 25 · 300–3400 · 40 · 400 |
| | `vad.bandRatio` · `vad.minMs` · `vad.minAboveFloorDb` · `vad.belowWDb` | 0,6 · 200 · 8 · 4 |
| | `floor.windowMs` · `floor.capDb` | 5000 · M1: không trần (ghi log); M3: +6 |
| Mức | `level.upMs` · `level.upMsV3` · `level.downMs` · `level.v3AboveNDb` | 200 · 400 · 600 · 8 |
| | `duck.thresholdDb` · `duck.raiseDb` · `duck.releaseMs` | −12 · 6 · 300 |
| Gửi | `net.levelHz` · `net.safeCeilingMs` | 5 (và khi đổi) · 200 |
| Nghe nhau | `prox.fullTiles` · `prox.dropPerDoublingDb` · `prox.fadeStart` · `prox.muteTiles` · `prox.fireworksTiles` | 2 · 6 · 12 · 14 · 20 |
| | `prox.panMax` · `prox.smoothMs` · `prox.updateHz` · `prox.v1BoostDb` · `prox.normTargetDbfs` · `prox.normClampDb` | 0,6 · 100 · 15 · 6 · −26 · 12 |
| Giới hạn | `limiter.thresholdDb` · `ratio` · `attackMs` · `releaseMs` · `ceilingDbfs` | −18 · 12 · 3 · 250 · −3 |
| Vật cản | `obstacle.bars` · `obstacle.stone` · `obstacle.wood` · `obstacle.muteDb` | (−10, 1500) · (−30, 400) · (−6, 3000) [M2] · 36 |
| Tầm nghe | `ears.guard` · `ears.caiHua` · `ears.suspect` | (1, 3, 8) · (1,5, 4, 10) · (2, 4, 8) ô |
| | `ears.sleepMul` · `ears.woodMul` · `ears.barsMul` · `ears.stoneV3Mul` | 1,5 · 0,75 · 0,5 · 0,25 |
| Phản ứng | `react.v1PauseMs` · `react.turnMs` · `react.v2GraceMs` · `react.v2AccumMs` / `windowMs` | 1000 · 1500 · 1000 · 3000 / 10 000 |
| | `react.investigateSpeed` · `react.lookMs` · `react.disperseHoldMs` · `react.firstV3AlertOnly` | 60 px/s · 3000 · 10 000 · true |
| Mồi bằng giọng | `react.postInvestigatesVoice` · `react.voiceInvestigateCooldownMs` | false (gác đứng, thư ký, nghi phạm không rời chỗ vì giọng) · 20 000 (mỗi lính) |
| | `react.postTurnCooldownMs` · `react.peripheralTiles` *(sửa đợt 3)* | 8000 (mỗi người nghe, tính từ lúc hết quay mặt) · 2 (khóe mắt quanh `guardPoint`) |
| Trần an toàn | `ceiling.marginTiles` · `ceiling.maxShown` · `ceiling.maxShownStrongMask` · `ceiling.maxShownFireworks` | 0,5 · 2 · 2 · 3. `safeRaw` tính trên V0–V3; `capShown` = khóa đầu tiên khớp theo thứ tự Fireworks → StrongMask (`che ≥ 2`) → maxShown (5.8.3) |
| Đèn dầu *(sửa đợt 3)* | `lamp.colorOk` · `lamp.colorOverShown` · `lamp.colorUnsafe` | màu thường (art-style) · `maiGold` · `tetRed` |
| Tản ra | `disperse.tiles` · `disperse.minMain` · `disperse.mainOnly` · `disperse.nearInvestigateTiles` | 2 (= `prox.fullTiles`) · 2 · true (tù nền, nghi phạm không tính) · 3 |
| Luật tùy chọn (5.8.17) | `rules.disperseIsOrder` · `disperse.orderWindowMs` · `disperse.orderMinTiles` · `disperse.orderPenalty` | **false** · 3000 · > 2 ô · +15 Nghi ngờ |
| | `rules.watchSpeaker` · `watch.holdMs` | **false** · 10 000 |
| Số đo (5.8.17) | `metrics.nearGuardTiles` · `metrics.ninDropMs` · `metrics.ninHoldMs` · `metrics.lureWindowMs` · `metrics.lureAloneTiles` | 3 · 1500 · 1000 · 10 000 · 2 |
| | `night30.chaseSpeed` · `night30.chaseSpeedCaiHua` *(sửa đợt 10)* · `night30.trackMs` | 85 px/s · 90 px/s (= 6.1) · 5000 |
| Lúc phải im | `rollcall.v2` · `rollcall.v3` · `rollcall.cooldownMs` | +15 · +25 · 5000 |
| Pháo liền (nghe) | `fw.nearTiles` · `fw.v1Db` · `fw.v2Db` | 3 · −24 · −12 |
| Nghe lỏm | `eaves.windowMs` · `eaves.rangeTiles` · `eaves.rate` · `eaves.scripted` · `eaves.scriptedRange` · `eaves.morning` · `eaves.hintAt` | 5000 · 8 · (4, 10, 20)/s · +20 · 3 · −10 · 50 |
| Chữ | `text.whisperTiles` · `text.maxChars` · `text.baseMs` · `text.perCharMs` · `text.cooldownMs` · `text.bubbleMs` | 2 · 60 · 1000 · 50 · 1500 · 4000 |
| Ping | `ping.tiles` · `ping.cooldownMs` | 16 · 2000 |
| Tắt mic | `mute.tailMs` · `mute.lockUntil` | 1000 · "phase_end" |
| 2 người | `duo.targetShare` · `duo.fallbackTiles` | 0,6 · 20 |

#### 5.8.14. Phụ lục trường hợp biên (đã chốt)
1. H3 không có vòng Hội ý; vị trí hàng theo seed (5.7).
2. Pháo theo đồng hồ truyện; đồng hồ dừng trong Hội ý; H5 lúc 23:55 không có pháo.
3. Nhấn để nói chặn cả truyền giọng lẫn tính mức.
4. Tắt mic: tính thêm 1000 ms, khóa đến hết giai đoạn.
5. Nâng ngưỡng 6 dB khi đang phát giọng đồng đội (5.8.3).
6. Kéo độ nhạy mic: F/W/N dịch theo.
7. Phòng 2 người không bỏ phiếu Không mic.
8. Bộ đếm "3 s trong 10 s" theo từng cặp (lính, người nói).
9. Âm lượng nhảy ở mép cửa: chấp nhận, mượt 100 ms.
10. Trần an toàn tính với cả 3 nghi phạm (không lộ kẻ thật).
11. Hai người cùng nói cạnh một lính: mỗi người bộ đếm riêng; V3 "đầu tiên" tính riêng mỗi người.
12. Người mượn nhân vật đang ở cảnh riêng của nhân vật gốc khác: cảnh riêng chỉ cắt mic **người cầm ban đầu** của nhân vật có cảnh; nếu nhân vật đó đang do AI giữ thì không cắt mic ai.
13. Rớt mạng giữa lúc đang nói: chủ phòng coi mức = V0 sau 400 ms không nhận gói.
14. Chế độ Thư thả: lính bỏ qua giọng, chữ, câu nhanh; vẫn nghe tiếng động hành động; điểm danh không phạt giọng.
15. Máy khách gửi sai mức (gian lận): chấp nhận với nhóm bạn; biểu tượng mic cạnh tên là biện pháp xã hội.

#### 5.8.15. Riêng tư (đưa nguyên văn vào trang Quyền riêng tư [M3] và TECH.md)
Không ghi âm, không lưu, không gửi giọng tới máy chủ nào; không nhận dạng tiếng nói. Luật chỉ dùng một con số 0–3 tính trên máy bạn. Giọng đi P2P qua WebRTC, mã hóa DTLS-SRTP; TURN chỉ chuyển gói đã mã hóa. P2P lộ IP công cộng giữa bạn cùng phòng; có tùy chọn "chỉ qua máy chuyển tiếp". Mic chỉ mở trong phòng, biểu tượng mic luôn hiện. *Pháp lý NĐ 13/2023/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân: cần kiểm chứng; hỏi chuyên gia trước khi bán.*

#### 5.8.16. Bộ thử mic giả cho QA [M1]
- Chrome chạy với thiết bị giả + tệp WAV thay mic (`--use-fake-device-for-media-stream --use-file-for-fake-audio-capture=<tệp>`; **cú pháp ở bản hiện hành: cần kiểm chứng**).
- Tệp WAV sinh bằng script trong dự án: im lặng 60 s; quạt (ồn hồng −45 dBFS); gõ phím (xung 30–60 ms, 8/s); "thì thầm" / "nói" / "cười" tổng hợp (ồn lọc 300–3400 Hz, điều biên 4–6 Hz, mức W / N / N + 12 dB); "hét tối đa" (−1 dBFS). *Giọng tổng hợp có qua VAD không: cần kiểm chứng; nếu không, chủ dự án thu một bộ tệp thật một lần.*
- Hai tab / Playwright, mỗi tab một tệp → kiểm tự động các tiêu chí đo được (mục 13).

#### 5.8.17. "Tản ra" có đủ căng không: số đo T1–T5 & hai luật tùy chọn (mặc định TẮT)

**Hai luật tùy chọn** (khóa trong `voice.ts`, mặc định `false`; chỉ bật theo quy tắc quyết định dưới, **không** bật thử tùy hứng):
- **`rules.disperseIsOrder` — "Tản ra là mệnh lệnh".** Sau khi lính quát "Tản ra!", trong **3000 ms** mọi nhân vật chính bị quát phải cách mọi nhân vật chính khác trong nhóm **> 2 ô**. Ai chưa tản ra lúc hết 3000 ms (và đang trong nón nhìn hoặc trong 3 ô của lính) bị tính là **"lính thấy điều sai"**: **+15 Nghi ngờ**, một lần mỗi lần quát. Không tăng Cảnh giác. Không áp dụng cho nhân vật đang trong cảnh truyện.
- **`rules.watchSpeaker` — "đứng canh người nói".** Khi lính tuần Đi xem **vì giọng** mà không thấy điều sai, lính đứng canh **10 000 ms** với nón nhìn **bám theo người nói** (cập nhật mỗi tick), dù có "Tản ra" hay không. Nếu cùng lúc có "Tản ra" thì chỉ một lần đứng canh 10 s, nón bám người nói. Hồi 20 s (5.8.3) tính từ lúc hết đứng canh.

**Log chủ phòng** (cục bộ, không gửi đi; bật trong mọi bản thử M1a/M1b): mỗi sự kiện ghi `tick`, `phase`, `lượt`, chế độ (Lính nghe được / Thư thả), id lính, id người nói, mức V, khoảng cách tới lính, cờ "trong vùng che". Các sự kiện: `voice_investigate_start/end`, `disperse_shout`, `disperse_hold_end`, `forbidden_action_start`, mức V mỗi 200 ms của mỗi người.

**Số đo.** "Lượt" = một lần chơi ngày 28 của một nhóm (mỗi nhóm chơi 3 lượt, 13). T1–T4 chỉ tính trên các lượt bật **Lính nghe được**; "lượt đầu / lượt cuối" = lượt Lính nghe được đầu tiên / cuối cùng của nhóm. Một số đo **trượt** khi trượt ở **≥ 2/3 số nhóm**.

| # | Đo gì | Cách tính chính xác từ log | Trượt khi |
|---|---|---|---|
| T1 | Phớt lờ "Tản ra" | Với mỗi `disperse_shout`: trong 10 000 ms đứng canh, có nhân vật chính nào nói ≥ V2 khi đang trong `metrics.nearGuardTiles` = 3 ô của lính đó không. Tỷ lệ = số lần "có" / số lần quát | ≥ 50% ở lượt cuối |
| T2 | Độ dốc nói gần lính | Thời gian nói ≥ V2 khi có lính (bất kỳ) trong 3 ô ÷ tổng thời gian có lính trong 3 ô, tính cho mỗi người rồi lấy trung bình nhóm. So lượt cuối với lượt đầu | Lượt cuối ≥ 1,5 × lượt đầu |
| T3 | Số lần "nín" | Một lần "nín" = người nói đang ≥ V2, rồi trong `metrics.ninDropMs` = 1500 ms sau khi (một lính vào 3 ô **hoặc** lính phát "?"/"!" về phía họ) mức tụt xuống ≤ V1 và giữ ≤ V1 ít nhất `metrics.ninHoldMs` = 1000 ms. Đếm mỗi người mỗi lượt | < 3 lần ở lượt cuối (ở ít nhất 1 trong 2 người) |
| T4 | Mồi bằng giọng | Một lần "mồi" = `voice_investigate_start` mà lúc đó người nói **không** có nhân vật chính nào khác trong `metrics.lureAloneTiles` = 2 ô, **và** trong `metrics.lureWindowMs` = 10 000 ms sau đó có `forbidden_action_start` của nhân vật chính khác. Đếm mỗi lượt | > 2 lần trong một lượt (ở bất kỳ lượt nào) |
| T5 | Cảm nhận | Phỏng vấn sau lượt cuối: "Khi lính quát 'Tản ra', bạn thấy: lo / buồn cười / chẳng sao?" (mỗi người một câu; nhóm "chẳng sao" khi cả hai chọn "chẳng sao") | ≥ 2/3 nhóm "chẳng sao" |

**Quy tắc bật luật** (designer quyết sau mỗi vòng thử, ghi vào nhật ký thay đổi `voice.ts`):
1. **V4 (cười là vui) trượt → không bật gì.** Lúc đó game đang phạt quá nặng, xử lý theo quy tắc V3/V4 ở 13.
2. **T4 trượt** (V4 đạt) → bật `rules.watchSpeaker` trước (vá chỗ khai thác, nhẹ nhất).
3. **T1, T2 hoặc T3 trượt** (V4 đạt) → bật `rules.disperseIsOrder`. T5 trượt một mình (T1–T3 đạt) → không bật, chỉ ghi nhận (lời nói khác hành vi; hành vi thắng). Nếu cùng vòng T4 cũng trượt: bật `watchSpeaker` ở vòng này, `disperseIsOrder` chỉ bật ở vòng sau nếu đo lại vẫn trượt.
4. **Mỗi vòng thử chỉ đổi một biến.** Không bật luật tùy chọn trong cùng vòng đang A/B "Lính nghe được / Thư thả"; vòng có luật mới thì mọi lượt đều bật Lính nghe được.
5. Bật luật rồi mà V4 tụt xuống trượt → tắt lại luật vừa bật.

### 5.9. Online, chơi đơn, AI

#### 5.9.1. Mô hình
- Phòng bằng **mã 5 ký tự** (bảng 31 ký tự, bỏ 0/O/1/I), tối đa 4 người, chủ phòng **duyệt** người vào. Không ghép trận công khai.
- **Chủ phòng giữ trạng thái**: mô phỏng 20 Hz; máy khách gửi lệnh có số tick; ảnh chụp trạng thái 15 Hz; dữ liệu đi hình sao qua chủ phòng; giọng đi lưới đầy đủ (4 người = 6 kết nối). TURN từ M1. Chi tiết: TECH.md.
- Chủ phòng và máy khách đều phải là máy tính. *(Sửa đợt 11)* Điện thoại không vào online ở v1 (chủ dự án cắt 2026-12-24, 3.2, §12).
- Chơi đơn dùng chung đường "lệnh → mô phỏng" với kết nối giả trong bộ nhớ.
- Không pha nào đòi phản xạ < 200 ms. Lệnh tới chủ phòng ≤ 150 ms là chơi tốt.

#### 5.9.2. Thông tin riêng
Chủ phòng chỉ gửi cho mỗi máy phần riêng của người đó: thẻ bí mật, lựa chọn ở cảnh riêng, dòng "Cái dáng đi này…", chỗ giấu phần 3. Cảnh riêng nhìn từ ngoài giống hệt nhau (dòng công khai cố định 25 s dù chọn gì). Chủ phòng và bản lưu về kỹ thuật chứa mọi bí mật — chấp nhận với nhóm bạn, ghi trong TECH.md.

#### 5.9.3. Mượn nhân vật & vào/ra
- Người chơi đổi (1–4) sang nhân vật đang do AI giữ; ai cầm trước được trước. Đổi về → nhân vật trở lại AI. **Nhân vật vừa bị người chơi rời chuyển sang AI Chờ tại chỗ** *(sửa đợt 4, theo spec T-004)* để giữ nguyên vị trí bố trí người chơi vừa dựng. *(Sửa đợt 14, bản `full`)* Ban ngày, AI đang Chờ tự về Theo lịch ở đầu giai đoạn kế tiếp (5.9.7). Người mượn không thấy thẻ bí mật, không chọn ở cảnh riêng.
- Vào giữa chừng: nhập mã → chọn nhân vật AI → nhận ngay.
- Rớt mạng: 10 s → nhân vật về AI (ngày: Theo lịch; đêm: Chờ). Vào lại cùng mã + cùng thiết bị (mã người chơi lưu trên máy) → lấy lại nhân vật và thẻ.
- Chủ phòng rời: mô phỏng dừng, chờ 60 s. Quá 60 s: một người bấm "Làm chủ phòng" → tải **điểm lưu giai đoạn** gần nhất (mất tối đa 1 giai đoạn ≤ 140 s). Giữ mã phòng nếu TECH làm được, không thì mã mới. Không chuyển chủ phòng liền mạch.

#### 5.9.4. Thời gian chung
- Không tạm dừng tức thì: Esc → "[Tên] xin tạm nghỉ" → dừng sau 2 s; ai cũng tiếp tục được, đếm ngược 3 s. Tab chủ phòng bị ẩn → "Chủ phòng tạm vắng" (dừng như tạm nghỉ).
- Hội thoại, cảnh riêng không dừng thế giới người khác; nhân vật đang trong cảnh được miễn bị phát hiện đến hết cảnh.
- "Đợi đến sự kiện sau" cần mọi người chơi Sẵn sàng; HUD hiện ai chưa.

#### 5.9.5. Biệt giam & bị bắt (online)
- Biệt giam: mượn được nhân vật AI; không mượn thì ở hầm (câu đố gõ, gõ với buồng nam).
- Bị bắt đêm 30: mượn nhân vật AI còn tự do; hết nhân vật AI → xem camera một đồng đội (Tab/LB đổi người xem), ping được, không nói được.

#### 5.9.6. Chơi đơn
- Chọn **nhân vật chính** lúc bắt đầu; thẻ và cảnh riêng của nhân vật đó là của người chơi. Đổi sang 3 nhân vật kia bất cứ lúc nào (1–4). Không mic. Ping chỉ dùng cho "Làm ngay". Chế độ di chuyển của AI theo bảng 5.9.7 (nguồn duy nhất); người chơi điều phối bằng **R (Theo/Chờ)** hoặc **đổi người (1–4)**.

#### 5.9.7. AI tối thiểu

| Trạng thái | Khi nào | Hành vi |
|---|---|---|
| **Theo lịch** | Ban ngày, mặc định. *(Sửa đợt 14, bản `full`)* Cũng là chế độ mà AI đang Chờ tự về lúc đầu mỗi giai đoạn ban ngày; và là bước thứ ba của phím R ban ngày | Đi tới **trạm** của mình trong khu được phân của giai đoạn (5.2.1; giờ cơm: chỗ ngồi ở nhà ăn; tắm giặt: sân trong; tối: chỗ nằm), rồi làm việc ở đó: đi qua lại giữa 2 điểm của trạm, chơi hoạt ảnh việc của khu (quét, gõ búa, khuấy nồi, lau sàn, ăn, giặt). Đường tới trạm tính một lần bằng tìm đường trên lưới tới điểm cố định. Không bao giờ tăng Nghi ngờ, không bị bắt, không nhặt đồ, không tương tác, không giải câu đố, không tới chỗ chỉ dành cho sự kiện. Chi tiết: spec M2 T-066 |
| **Theo** | Chỉ khi người chơi bấm R (ngày hoặc đêm). AI **không tự vào** chế độ này | Đi theo vệt bước của người dẫn (hàng đợi vị trí, trễ 20 px). Người dẫn rón rén → AI rón rén. **AI không bị phát hiện chừng nào người dẫn chưa bị phát hiện.** Hành lang hẹp: người chơi đi xuyên AI. *(Sửa đợt 9)* AI tự làm các thao tác **đi qua** mà người dẫn vừa làm trên vệt bước: qua cửa sổ đã nhấc song (1000 ms), xuống dây móc (3000 ms), lên thúng (2000 ms); qua cổng phụ đang mở chỉ là đi bộ theo vệt; mỗi ô thao tác một người một lúc. AI **không** tự làm thao tác "mở" (mở khóa, dũa, nhấc song, móc dây, trình giấy, chìa). Khớp với luật Theo cũ: xem 5 điểm dưới bảng *(sửa đợt 10)* |
| **Chờ** | **Ban đêm mặc định** (đầu mỗi đêm 21:00 ngày 28–29 và đầu đêm 30, mọi AI về Chờ tại chỗ trong buồng); khi vừa bị người chơi rời (5.9.3); hoặc phím R | Đứng yên; nếu có ô bóng tối đánh dấu trong 3 ô thì vào đó. AI đang Chờ ở nơi khả nghi/cấm **có thể bị thấy** |
| **Làm ngay** | Ping lên điểm tương tác khi AI ≤ 24 px và có kỹ năng phù hợp | Làm ngay tại chỗ. Bản đầy đủ: làm xong thì về đúng chế độ trước khi được ping *(sửa đợt 10)* |

- **Theo và Làm ngay ở bản đầy đủ (chủ yếu đêm 30): khớp với luật Theo cũ (T-004 §8.2)** *(sửa đợt 10; đêm M1 giữ luật cũ; chi tiết và ca kiểm ở spec M2 D21, T-047b #19)*. Luật cũ giữ nguyên, trừ các điểm sau:
  1. Đứng chờ lượt ở ô thao tác (một người một lúc), ở ô đang bị khóa `cho_nhau`, hoặc trước cổng đã đóng **không** tính là kẹt, và không có giới hạn thời gian.
  2. Người dẫn **lên thúng** → hàng Theo không về Chờ mà **đi nốt vệt**, làm nốt thao tác đi qua và lên thúng. Từ lúc đó họ bị xét phát hiện như AI Chờ. Đổi sang một người trong hàng chỉ đưa người đó ra khỏi hàng. Chơi đơn: người chơi chưa cầm ai cho tới khi bấm 1–4.
  3. Người dẫn **bị bắt** → người theo về Chờ tại chỗ (luật cũ), vì cuối vệt là tên lính vừa bắt người dẫn. *(Sửa đợt 12, 13)* Người theo đang **làm dở** một thao tác đi qua (qua cửa sổ, xuống dây) thì làm xong rồi mới Chờ, ở ô đích của thao tác. Trong lúc làm nốt, người đó bị xét phát hiện như AI Chờ. Người đang chờ lượt (chưa bắt đầu) thì Chờ tại chỗ. Lên thúng không rơi vào luật này: người theo chỉ bắt đầu lên sau khi người dẫn đã lên xong (luật 2). Người dẫn hủy một thao tác trước khi xong thì điểm đi qua đó bị xóa khỏi vệt; người theo không tự làm thao tác người dẫn đã bỏ.
  4. Làm xong "Làm ngay" → AI về đúng chế độ trước khi được ping (Theo giữ chỗ cũ trong hàng, hoặc Chờ). Trong lúc làm, AI bị xét như Chờ.
  5. Cổng phụ đóng trước khi người theo qua → người theo đứng chờ trước cổng; trình giấy lại thì đi tiếp.
- **Vì sao ban đêm mặc định Chờ, không phải Theo** (sửa đợt 6, R1): đầu đêm mọi nhân vật ở buồng, là nơi hợp lệ, nên Chờ không gây Nghi ngờ. Nếu mặc định Theo, cả đoàn sẽ tự kéo theo người chơi ra nơi cấm. Ngoài ra Theo cần một người dẫn đang được cầm, mà đổi người thì người theo về Chờ (T-004 §8). Gọi ai đi cùng là quyết định của người chơi (R), đúng trụ 1. Khớp code hiện tại (`wait`).
- Không A\* để AI tự chọn đích, không làm việc từ xa, không tự nhặt đồ. Mục tiêu bí mật: chỉ Hai Lò (7.4). *(Sửa đợt 14)* Ngoại lệ có giới hạn: đường tới trạm của Theo lịch là tìm đường trên lưới tới một điểm cố định trong dữ liệu, tính một lần khi vào chế độ hoặc đổi giai đoạn. AI vẫn không tự quyết đi đâu.
- *(Sửa đợt 14, bản `full`)* **Phím R ban ngày có 3 bước** với một AI ở gần: Theo lịch → Theo → Chờ → Theo lịch (bong bóng "Theo" / "Chờ" / "Về việc"). Ban đêm chỉ Theo ↔ Chờ như cũ. Lý do: người chơi dùng xong một đồng đội (đẩy thùng, đứng canh) thì trả họ về việc bằng một phím, không phải đổi sang cầm rồi tự dắt về.
- **Luật thiết kế:** không câu đố nào đòi hai nhân vật thao tác chính xác trong cùng một giây; mọi yểm trợ là trạng thái kéo dài ≥ 8000 ms.

---

## 6. Kẻ địch & đỉnh điểm

### 6.1. Bảng chỉ số

| id | Đối thủ | Tuần / đuổi (px/s) | Nón nhìn | Nghe tiếng động | Khi chạm / thấy | Có từ |
|---|---|---|---|---|---|---|
| `guard_patrol` | Lính khố xanh tuần | 40 / 85 | 72 px, 70° (đêm 48 px) | Theo bảng người nghe 5.1, cột "Lính tuần" (N1 2 ô, N2 4, N3 10). Đi xem vì giọng, có hồi 20 s (5.8.3) | Ngày: phạt theo 5.3. Đêm 30: bắt. Mất dấu 5000 ms thì bỏ đuổi | M1 |
| `guard_post` | Gác đứng (gác kho, hành lang, bàn rèn, trạm xá, phòng thăm) | đứng; xoay 90° mỗi 4000 ms (hoặc `postAngles`) | 96 px, 50° | Theo 5.1, cột "Gác đứng" (N1 2 ô, N2 6, N3 10). **Không rời chỗ vì giọng** (5.8.3); quay mặt vì giọng có hồi 8000 ms và **luôn giữ khóe mắt 2 ô quanh `guardPoint` bất kể hướng nón** (phát hiện 300 ms, có vòng chấm hiển thị, 5.8.3 ý 4–5) | Như lính tuần; rời chỗ tối đa 6 ô khi đi xem vì N2/N3 hoặc Huýt sáo | M1 |
| `clerk` | Thư ký văn phòng | đứng ở bàn | 64 px, 90°; nhìn bàn 80% thời gian, ngẩng lên 1000 ms mỗi 5000 ms | Theo 5.1, cột "Gác đứng" (cùng bảng). Không rời chỗ vì giọng | Thấy trong văn phòng → nơi cấm (+40) | M2 (M1: văn phòng trống cố định) |
| `searchlight` | Đèn pha tháp canh (đêm 30) | quét 30°/s (Cảnh giác 2: 40°/s) | **nón 18°, tầm 160 px** *(sửa đợt 10; bản trước ghi "vệt 24 × 160 px")*: người đứng yên bị chiếu ≈ 0,6 s ở mọi khoảng cách, nên phải nấp | — | Cảnh giác +1 (tối đa 1 lần mỗi 10 s); lính tuần gần nhất chạy tới chỗ bị chiếu | M2 (M1 không có) |
| `cai_hua` | Cai Hứa (đêm 30; ban ngày chỉ cảnh truyện và H3) | 45 / 90 | 96 px, 70°; đèn bán kính 40 px | Theo 5.1, cột "Cai Hứa" (N1 2 ô, N2 5, N3 10; giọng [M2]) | Bắt ngay. Khải giữ chân tối đa 6000 ms. Không bị Vật ngã | M2 (M1: chỉ ở H3) |
| `suspect` ×3 | Nghi phạm (một là kẻ chỉ điểm) | 40 / — | 72 px, 70° (chỉ để "thấy" việc cấm) | — | Không bắt; kẻ thật báo cáo sau 20 s | M1: 1 nghi phạm cố định |
| `bay_than` | Bảy Thận (lính tuần sân 28–29; gác cổng phụ đêm 30) | như lính tuần; đêm 30 là **gác đứng** ở cổng phụ (hướng theo `postAngles`) | như lính tuần | như lính tuần | Như lính. Đêm 30: không có `giup_bay_than` → gác bình thường. **Có `giup_bay_than` → không đuổi, không bắt, không tăng Cảnh giác** ("ngó ra biển"); cổng chỉ mở khi có người trình giấy thông hành 3000 ms → ngoảnh mặt, cổng mở 8000 ms *(sửa đợt 9: luật cũ bắt người mang giấy trước khi trình xong, nên đường cổng phụ không đi được)* | M2 |
| `scarecrow` | Lính rơm (phòng chờ) | đứng | — | Giọng theo bảng lính | Không phạt | M1 |

- Lộ trình tuần cố định, học được; mỗi điểm dừng 15% lệch hướng nhìn ngẫu nhiên (seed). Nón nhìn bán trong suốt, rìa chấm.
- Lính khi Đi xem không rời khu quá 10 ô; khi đuổi ban đêm không qua cửa khóa.
- Đã cắt: chó gác.

### 6.2. Số đối thủ theo ngày (Cảnh giác 0; mỗi mức +1 lính tuần như 5.3)

| Khu | Ngày 27 | Ngày 28 | Ngày 29 | Đêm 30 |
|---|---|---|---|---|
| K1 Buồng + sân + hầm | 1 tuần (sân), 1 gác hành lang buồng | + Bảy Thận tuần sân, + gác phòng thăm (9–10) | Như 28 (+ điểm dừng tường biển nếu `bep_khai`) | 1 tuần sân trong, 1 gác hành lang buồng |
| K2 Xưởng + nhà ăn + buồng nữ | 1 tuần, 1 gác kho, 1 gác bàn rèn | Như 27 | Như 27 | 1 tuần quanh xưởng (cửa khóa) |
| K3 Bếp – kho – VP – trạm xá | 1 gác hành lang VP | + thư ký, + gác trạm xá | + 1 tuần hành lang K3 | — (khóa, không vào) |
| K4 Mái – tường biển – bãi lạch – cổng phụ | — | — | — | Đèn pha, 1 tuần chân tường biển, 1 tuần bãi lạch, Bảy Thận ở cổng phụ, **Cai Hứa** từ 23:00 (lộ trình sân trong → xưởng → quanh chân thang → sân, **vòng ≈ 31 s**; không tới tường biển vì lính không qua cửa khóa; chỗ phục kích do luật đặt lúc 0:00; *sửa đợt 10*). **Đổi gác 0:05, mọi ván: +1 tuần bãi lạch** (6.3, *sửa đợt 10*). Kẻ chỉ điểm báo (nếu `!chi_diem_lo`): thêm 1 tuần bãi lạch nữa lúc 0:05 (23:40 nếu `lo_ke_hoach`) |

### 6.3. Đỉnh điểm: Đêm 30 (21:00 → 0:15)

| Giờ truyện | Thời gian thực | Tốc đồng hồ | Diễn biến |
|---|---|---|---|
| 21:00–23:50 | 340 s | 2 s/phút | **17 tràng pháo lẻ**: tràng n bắt đầu ở giây 12 + 20n (n = 0…16), dài 4 s; HUD báo trước 2 s (tiếng diêm xòe). Út mở khóa buồng nữ (8000 ms), tới cửa sổ buồng nam bằng mép mái có chỗ bám (leo 1500 ms, *sửa đợt 11*) hoặc qua sân và chỗ tụt. Dũa được trong tràng pháo. **Bãi lạch chưa có thúng**; ngoài lạch có một đốm đèn ghe *(sửa đợt 9)* |
| 23:50–23:55 | 10 s | — | Cúng Giao thừa trong buồng: lặng, không điều khiển. HUD: "Lặng." Mic vẫn mở |
| 23:55 | — | dừng | **H5** nếu đủ điều kiện (5.7) |
| 23:55–0:00 | 10 s | 2 s/phút | Không pháo, giờ ngủ |
| 0:00–0:10 | 150 s | 15 s/phút | **Pháo nổ liền**: che tiếng mức 3 liên tục; lính không nghe giọng. **0:00: thúng của Chín Lưới vào gốc đúng** (tiếng chèo nằm dưới pháo; *sửa đợt 9*). **0:05 (giây 435): đổi gác**, +1 lính tuần bãi lạch (*sửa đợt 10*, xem dưới). Dũa nốt, Hai Lò nhấc song, ra sân (Tí có thể chui lỗ rào ra ngõ chợ gặp mạ, xem dưới; *sửa đợt 11*), chìa xưởng (1000 ms) → thang trong xưởng → mái xưởng → tường biển; hoặc sân sau → cổng phụ |
| 0:10–0:15 | 75 s | 15 s/phút | Pháo thưa (giọng −1 [M2]). Móc dây móc (2000 ms), mỗi người xuống 3000 ms → bãi lạch dưới đèn pha → thúng (lên 2000 ms). **Thúng rời đúng 0:15** |

- **Song sắt:** 2 thanh × 30 000 ms dũa cộng dồn; Hai Lò nhấc mỗi thanh 3000 ms. Cần cả 2 thanh để ra.
- **Lối ra khỏi buồng nam chỉ là cửa sổ song** *(sửa đợt 9)*: ô thoáng buồng nam **bị bít** suốt đêm 30 (*"Ô thoáng bị đóng ván."*), cửa sắt buồng nam không mở khóa được. Cổng song sân trong ↔ sân sau vẫn mở khóa được (Út, khóa sắt), vì đường cổng phụ đi qua nó. Lý do: trước khi bít, Tí ra ô thoáng → cổng phụ → thúng chỉ mất ≈ 13 s, bỏ qua song; đỉnh đêm 30 là cả buồng cùng dũa theo pháo rồi cùng ra một cửa (trụ 1, trụ 3).
- **Dũa ngoài tiếng che:** có 300 ms ân hạn (thanh tiến độ khựng, đèn nháy đỏ); quá 300 ms → Cảnh giác +1 (tối đa 1 lần mỗi 20 s), lính gần nhất đi xem.
- **Thúng** *(sửa đợt 9)*: Chín Lưới chèo thúng vào gốc đúng **lúc 0:00** (giây 360 của đêm) và rời **đúng 0:15** (giây 585). Trước 0:00 bãi lạch không có thúng; bấm E ở gốc → *"Chưa có thúng. Giao thừa mới chèo vô."* (chữ chốt ở T-056, *sửa đợt 11*). Hư cấu: thư mật P5 hẹn giờ Tý (story §5.1). Có W4, hoặc mạ Tí đã chỉ chỗ (lỗ rào, dưới) → gốc được đánh dấu. Lên thúng 2000 ms. HUD đầu đêm 30 và bảng kế hoạch 21:00 ngày 29 đều có dòng *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."* (*sửa đợt 10*). Số: `night30.boatArriveSec = 360`, `night30.boatLeaveSec = 585`.
- **Báo động** (Cảnh giác lên 2 trong đêm 30, từ bất kỳ nguồn nào) *(viết lại ở sửa đợt 9)*:
  - **Trước 0:00** (kể cả lúc "Lặng.", H5 và 23:55–0:00): ngư dân nghe kẻng, tắt đèn, không vào. Hoạt cảnh 5 s không điều khiển (kẻng, đốm đèn ghe tắt, dòng *"Kẻng báo động. Đèn ghe ngoài lạch tắt."*) → kết thúc ván → **KT4** (chưa ai lên được thúng).
  - **Từ 0:00** *(công thức viết lại ở sửa đợt 10)*: gọi `t` là giây đêm lúc báo động, không cộng thời gian H5. Thúng chờ `min(alarmBoatWaitSec, boatLeaveSec − t)` giây thực, với `alarmBoatWaitSec = 60`, `boatLeaveSec = 585`. Nếu `t < 570` (trước 0:14), đồng hồ hiển thị nhảy tới 0:14 rồi chạy tới 0:15 đúng lúc hết thời gian chờ. Thúng không bao giờ ở lại quá giây 585. Ví dụ: 0:03 → chờ 60 s; 0:13 → 30 s; 0:14:30 → 7,5 s. Hết giờ, ai chưa lên thúng bị bắt; thúng rời. Người đã tới gần bãi vẫn có thể lên thúng để đạt KT2.
  - **Chủ ý thiết kế:** báo động trước Giao thừa là KT4, nên sức ép giữ nhịp pháo lẻ là thật. Bản v1.6 (sửa đợt 6, E3) muốn KT4 "tự xảy ra" bằng một ràng buộc quãng đường > 60 s; ràng buộc đó **không đạt được** trên bản đồ 80×39 (T-033 đo: cả nhóm qua mái ≈ 26 s, nhỏ nhất 12,9 s), và nhóm giỏi còn có thể ra trước Giao thừa, bỏ qua pháo liền. Nay luật là một trường dữ liệu, diễn bằng hư cấu, có dấu hiệu nhìn thấy được. **Bỏ ràng buộc "> 60 s"** cho `level-designer`; thay bằng **cận trên**: từ ô ngoài cửa sổ buồng nam (song đã nhấc) tới thúng, mỗi nhân vật mỗi đường, ở tốc độ nhanh nhất hợp lệ cộng thao tác, **≤ 60 s** (để nhóm dũa cùn chỉ trong pháo liền vẫn kịp; cách đo ở spec M2 D5).
- **Đổi gác 0:05: phần thưởng cho việc dũa trong pháo lẻ** *(sửa đợt 10, review mục 15.3; chi tiết và bảng ngân sách ở spec M2 D24)*.
  - **Luật.** Mọi ván, ở giây đêm 435 (0:05; `night30.guardChangeSec`), thêm 1 lính tuần bãi lạch, kèm dòng sự kiện *"Đổi gác. Ca đầu năm xuống bãi lạch."* (chữ chốt ở T-056). Mốc tính theo giây đêm, không theo đồng hồ hiển thị. Lính do kẻ chỉ điểm báo vẫn là lính thêm. Bảng kế hoạch 21:00 ngày 29 và HUD đầu đêm báo trước: *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."*
  - **Vì sao.** Thúng chỉ vào lúc 0:00, nên nếu không có mốc này thì làm hết mọi việc sau 0:00 vẫn dư ≈ 120 s. Dũa trong 17 tràng lẻ khi đó chỉ còn rủi ro (lệch nhịp → báo động → KT4). Cách chơi tối ưu sẽ là ngồi yên 6 phút, mất khoảnh khắc "dũa song theo nhịp pháo" (trụ 3), và H5 "chờ nhau" không còn giá.
  - **Kết quả.** Mỗi giây dũa trong pháo lẻ làm nhóm xuống bãi sớm 1 giây.
    - Chờ hết tới 0:00 thì song mở ở giây 426 (dũa mới). Người đầu tiên xuống bãi sớm nhất ở giây 439, nên **luôn** gặp đổi gác.
    - Dũa trước 1 thanh (8 tràng): nhóm chơi bình thường xuống bãi gần hết trước 0:05.
    - Dũa trước 2 thanh (cả 15 tràng, không được lỡ tràng nào): cả nhóm qua bãi khi chỉ có 1 lính.
    - Đổi lại, mỗi tràng là một lần phải dừng đúng nhịp. Vào đêm ở Cảnh giác 1 thì lần lệch đầu tiên là báo động.
  - **Quyết định sinh ra:** dũa bao nhiêu tràng trước 0:00, tùy Cảnh giác mang vào đêm và độ chắc tay. Mọi lựa chọn vẫn kịp lên thúng trước 0:15. Cái giá của việc chờ là thêm một lính trên bãi, không phải thua chắc.
  - **Đòn bẩy** (chỉ đổi dữ liệu): KT4 vượt 10% vì người chơi cố dũa sớm → dời đổi gác 0:07 (giây 465). Người chơi vẫn chọn ngồi chờ → dời sớm hơn, 0:04 (giây 420).
- **Bị bắt:** lính/Cai Hứa chạm → rời đêm 30, vật cốt truyện mang theo mất.
- **Hai đường ra** (chọn bằng cách đi): **mái** (cần chìa xưởng + dây móc) hoặc **cổng phụ** (cần `giup_bay_than` + `fake_pass`; Khải hoặc người mang giấy trình 3000 ms). Ai đi qua ngưỡng ra đầu tiên (đỉnh mái xưởng / cổng phụ) quyết định `duong_ra`.
- **Phục kích (KT5):** nếu `bep_khai && !bep_thu_nhan`, Cai Hứa đứng ở chân tường biển từ 0:00. `duong_ra == mai` → nhân vật đầu tiên **xuống xong** dây móc kích hoạt cảnh phục kích → mọi người **chưa lên thúng** bị bắt → KT5 (xem 7.5). `duong_ra == cong_phu` → không phục kích; ai sau đó vẫn đi mái sẽ gặp Cai Hứa đứng đó (bị bắt từng người nếu bị chạm). **Ca biên** *(sửa đợt 9)*:
  - **Xuống dây trước 0:00:** vẫn phục kích. Phục kích xét theo cờ và sự kiện "xuống xong dây", **không** theo vị trí hay giờ của Cai Hứa (lính đã nằm phục từ chập tối vì lời khai là đường mái; Cai Hứa đứng lộ từ 0:00 chỉ là dấu hiệu). Nếu không thì xuống sớm sẽ né được hậu quả của lời khai, trái 7.4.
  - **Đã có người lên thúng** (qua cổng phụ, từ 0:00) khi phục kích xảy ra: người đã lên không bị bắt; mọi người còn lại bị bắt; ván kết thúc; kết thúc là **KT2 "Người ở lại"**, không phải KT5 (7.5).
- **Lỗ rào phía chợ** *(sửa đợt 11: chủ dự án giữ 2026-12-24; luật đầy đủ ở spec M2 D27)*:
  - **Ở đâu.** Chân tường nam sân trong có một đoạn rào tre. Ngày 27–29 chỗ hở bị đống củi che (là tường). Hoạt cảnh ngày 30: lính khiêng củi đi nấu tất niên, rào lộ một khe (*sửa đợt 12*, chữ chốt của writer: *"Lính khiêng đống củi góc sân đi nấu tất niên. Rào tre hở một khe."*). Đêm 30 khe là ô thoáng: chỉ Tí chui (1000 ms, việc cấm); lính không qua. Ô thoáng buồng nam bị đóng ván, lỗ rào hở ra: Tí mất một lối, được một lối.
  - **Ngoài rào là ngõ chợ cụt**: không lính, không đèn pha, không thông ra bãi lạch hay đâu khác. Cuối ngõ mạ Tí đứng chờ. Tí giữ E 2000 ms → cảnh gặp mạ 3 hoặc 4 khung (thế giới vẫn chạy; Tí được miễn phát hiện trong cảnh).
    - *(Sửa đợt 12.)* **Thời lượng cảnh:** mỗi khung tự sang sau `max(1500 ms, số ký tự × 60 ms)` (≈ 17 ký tự/s); người cầm Tí bấm E để sang sớm, tối thiểu 800 ms mỗi khung. Với lời hiện tại: 3 khung ≈ 6–7 s, 4 khung (có khung chỉ thúng) ≈ 9–10 s. Nghe hết lời mạ hay bấm qua cho nhanh là lựa chọn của người cầm Tí. Bản trước cố định 6 s, quá nhanh cho bản 4 khung (≈ 25 ký tự/s).
    - *(Sửa đợt 12.)* **Mạ chỉ hiện trên máy đang cầm Tí.** Mạ không thuộc trạng thái chung gửi cho mọi máy; chỉ máy đang cầm Tí nhận trạng thái "đã gặp" và vẽ mạ, bong bóng, cảnh. Máy khác thấy ngõ trống (đạo cụ và âm nền vẫn có), chỉ thấy Tí chui rào nếu Tí trong khung camera, và thấy dấu thúng khi thúng được đánh dấu. *(Sửa đợt 13)* Máy khác cũng không nhận `nho_gui_tin`, lá thư khi đang ở túi Tí, và thao tác của Tí lúc gặp mạ (với họ, Tí chỉ đứng yên). Máy đang cầm Tí nhận đủ trạng thái cảnh (biến thể, khung đang chiếu) để vẽ, kể cả khi là máy khách. Đổi người cầm Tí thì phần riêng này chuyển theo. Chơi đơn: mạ luôn hiện. Lý do: mục tiêu bí mật của Tí (4.3) không được lộ qua gói tin hay bằng mắt (từ sân trong, khung hình máy khác thấy ngõ).
    - Hết cảnh:
    - `nho_gui_tin` bật nếu chưa có. **Không cần thư đã viết**: gặp tận mặt thì nói được; đang giữ thư thì đưa luôn.
    - Thúng chưa đánh dấu → mạ chỉ chỗ (*"chú Chín dặn"*), đánh dấu như W4.
    - Mạ rời ngõ. Mỗi ván một lần.
  - **Không phải lối ra.** Tí chui về đúng lỗ đó rồi đi mái hoặc cổng phụ như mọi người. Vì vậy `duong_ra`, cận trên đường thoát và 7.5 không đổi. Tí còn ở ngõ lúc 0:15 = chưa lên thúng. Báo động trước 0:00 vẫn là KT4 dù Tí ở đâu.
  - **Giá.** Lỗ rào nằm trên lối tuần của lính sân (và gần lối Cai Hứa từ 23:00). Đường vòng dài hơn đường thẳng sân → cửa xưởng 25–40 s ở tốc nhanh nhất hợp lệ (tính cả cảnh 4 khung dài nhất, không bấm qua; *sửa đợt 12*). *(Sửa đợt 13: câu cũ "Tí gần như chắc xuống bãi sau 0:05" nói quá.)* Nhóm dũa trước 0:00 ít hơn khoảng 1 thanh thì Tí đi đường vòng gần như chắc xuống bãi sau đổi gác 0:05; nhóm đã dũa ≥ 13 tràng trong pháo lẻ thì Tí nghe hết cảnh vẫn xuống bãi trước 0:05. Dũa sớm cũng là mua thời gian cho mạ. Không phải thua chắc: kể cả nhóm dũa cùn chỉ trong pháo liền, Tí vẫn kịp nếu chạy tốt (cận ≤ 100 s từ ngoài cửa sổ tới thúng). Quyết định của người cầm Tí: gặp mạ, hay giữ an toàn cho cả nhóm (trụ 2, trụ 3).

---

## 7. Cấu trúc màn & tiến trình

### 7.1. Bốn khu (mỗi khu 2–3 màn hình; `level-designer` chốt bản đồ)

| Khu | Gồm | Kích thước gợi ý | Dùng khi | Kết nối & tường chung |
|---|---|---|---|---|
| **K1** | Buồng nam, hành lang buồng, sân trong, sân sau, hầm biệt giam, phòng thăm ở cổng chính, bảng tin | 60 × 34 ô | 27–30 | Hầm chung tường với góc gõ buồng nam. Ô thoáng buồng nam → sân sau (Tí; **bít ở đêm 30**, 6.3, sửa đợt 9). Cửa sổ song buồng nam nhìn ra mái thấp. *(Sửa đợt 11)* **Mép mái có chỗ bám** (ô `^`) giữa hành lang buồng và mái thấp: chỉ Út leo qua (đường B, đêm 30). **Lỗ rào phía chợ** ở chân tường nam sân trong (chỉ mở ở đêm 30) → **ngõ chợ** cụt ở dải trống ngoài tường nam |
| **K2** | Xưởng rèn (lò rèn, bàn rèn, đống sắt, kho xưởng), nhà ăn, buồng nữ | 60 × 34 ô | 27–30 | Xưởng ↔ nhà ăn: cửa rộng mở ban ngày (≤ 12 ô qua cửa → nghe được). Buồng nữ → hành lang buồng → mép mái có chỗ bám → mái thấp ngoài buồng nam (Út; *sửa đợt 11*) |
| **K3** | Bếp, kho bếp, hành lang VP, văn phòng (3 tủ), trạm xá | 45 × 34 ô | 27–29 | Bếp ↔ nhà ăn qua ô phát cơm (song sắt). Ô thoáng trên cửa văn phòng (Tí) |
| **K4** | Mái xưởng, tường biển, tháp canh, bãi lạch (miếu nhỏ + 6 gốc cây = 6 điểm giấu thúng), cổng phụ | 90 × 34 ô | Chỉ đêm 30 | Mái xưởng qua thang trong xưởng (chìa xưởng). *(Sửa đợt 11)* Lỗ rào chuyển về K1 (tường nam sân trong); ngõ chợ không thông ra bãi lạch |

Phòng chờ: bản đồ riêng nhỏ (1 buồng + sân, ~30 × 17 ô).

**Ghi chú cho `level-designer` (bắt buộc, từ story):**
- **Hầm biệt giam:** ≥ 2 ô hầm cạnh nhau (Ông Cả ở một ô từ chiều 27; người chơi bị biệt giam ở ô kia), và **một ô hầm chung tường đá với góc gõ buồng nam** (W2, W3, gõ với đồng đội).
- **3 chỗ giấu giả** cho bẫy tin giả, nhìn thấy được và lính lục được bằng hoạt cảnh: **chum nước** ở nhà ăn (K2), **bao trấu** ở kho bếp (K3), **xà nhà** ở xưởng (K2). Không trùng với chỗ giấu thật.
- **Bãi lạch (W4):** 1 **miếu nhỏ** + **6 gốc cây** là 6 điểm chọn, trong đó ≥ 4 cây phi lao và ≥ 3 cây **cụt ngọn** nhìn rõ ở 16 px; cây phi lao cụt ngọn thứ 3 tính từ miếu nằm **phía khuất đèn pha** (thúng thật). *Phi lao trên bãi cát miền Trung 193x: cần kiểm chứng; nếu sai đổi cây theo story §10.6, giữ nguyên luật đếm.*
- **W1:** hình con cá khắc trên tường buồng nam, miệng quay một hướng rõ; viên gạch đúng ở hàng sát nền, thứ 3 theo hướng miệng cá (story §10.1).
- Xưởng ↔ nhà ăn qua cửa ≤ 12 ô (ván 2 người nghe được nhau).
- **Tường đá (B5):** mọi tường ngăn giữa hai phòng dày đúng **1 ô va chạm**; game đếm tường theo **bức** (đoạn ô tường liên tiếp trên tia), luật ở 5.8.4.
- **Lộ trình tăng cường Cảnh giác 1–2** (`R_T1_*`, `R_T2_*`, bảng 5.3): vẽ sẵn cho từng giai đoạn.
- **Dấu hiệu 2 (`sign_wall_seen`):** điểm dừng của lính ở chân tường biển phải **nhìn thấy được và ping được từ một khu hợp lệ ban ngày** (ví dụ từ sân trong qua cổng song), nếu không cờ gần như không bao giờ bật (critic 2.1).
- **Đường B** *(sửa đợt 11)*: ba ô mép mái có chỗ bám (`^`, ô `mai_noi_1..3` đã dành sẵn) giữa hành lang buồng và mái thấp. Khứ hồi của Út (giường buồng nữ → mở khóa cửa buồng nữ → leo → ngoài cửa sổ buồng nam → về) đi thường **≤ 30 s**. Không lộ trình lính nào qua ô `^`. *(Sửa đợt 12)* Ban đêm 28–29 cửa (40,18) và (40,28) đóng; từ buồng nữ, Út chỉ tới được buồng nữ, hành lang buồng, mái thấp, sân trong (kiểm tự động); không lộ trình đêm 28–29 nào đi qua hai cửa đó. Số đo và tiêu chí: spec M2 T-036b #22, #23.
- **Lỗ rào và ngõ chợ** *(sửa đợt 11)*: dời ô lỗ rào dành sẵn từ góc tây sân sau về chân tường nam sân trong (ngoài ô đó lưới 80×39 không còn chỗ). Ngõ chợ vẽ trong dải trống phía nam (hàng 34–38, cột 36–79), **cụt**: chỉ ra vào qua lỗ rào. Đường vòng dài hơn đường thẳng sân → cửa xưởng 25–40 s. *(Sửa đợt 12)* Cửa sổ an toàn ≥ 8 s ở ô đứng chui, đo với ba trường hợp thật: lính sân (Cảnh giác 0); lính sân + Cai Hứa (ván không phục kích); lính sân + T1 (Cảnh giác 1). Có một ô bóng tối trong 3 ô quanh ô đứng chui, để người theo Tí bị dừng ở rào vào chỗ khuất. Số đo và tiêu chí: spec M2 T-036b #22, #24.

### 7.2. Tiến trình theo ngày

| Phần | Nội dung | Mảnh/kỹ năng mới | Thời lượng |
|---|---|---|---|
| Mở đầu | Bị giải vào lao, tiếng gõ đầu tiên | — | 1,5 phút |
| **Ngày 27** (hướng dẫn) | Thì thầm (Ông Cả Sóng), P1, P2, **H1**, Ông Cả bị giải xuống hầm, W1, W2 | Đổi nhân vật, yểm trợ kéo dài, gõ tường 4 từ, Hội ý | 8–10 phút |
| **Ngày 28** | Buổi thăm P5, P3, P4, P9/P7 (nếu đi đêm), Hai Lò bị gọi, **H3**, W3 | Nồi nước lá, bánh tét, giờ búa, đường đêm A (Tí) và B (Út; *sửa đợt 11*), kẻ chỉ điểm | 9–11 phút |
| **Ngày 29** | W4, P6, P7, P8, P9, P10, đối chất (tối, hoặc đêm 29 có Út ở cửa sổ; *sửa đợt 11*) | Văn phòng, cổng phụ | 9–11 phút |
| Ngày 30 | Hoạt cảnh | — | 0,7 phút |
| **Đêm 30** | Dũa theo pháo, H5, đường ra, thúng; lỗ rào gặp mạ (Tí, tùy chọn; *sửa đợt 11*) | Pháo, đèn pha, Cai Hứa | ~10 phút |
| Kết | Kết thúc + "Sự thật" | — | 2 phút |

Màu Tết 3 bậc: xám đá (27) → điểm đỏ, vàng (28–29) → đỏ pháo, vàng mai (đêm 30). Chi tiết: `docs/art-style.md`.

### 7.3. Cờ trạng thái (12) + số

**Không phải cờ** (trạng thái tiến độ riêng, không giới hạn số lượng): trạng thái từng câu đố (`puzzle[P1…W4]`), đồ ở đâu, `seen_stamp`, manh mối đã đọc, Trò chuyện đã dùng, thanh Nghe lỏm, nhật ký Hội ý, thanh Nghi ngờ. Tất cả phải tuần tự hóa được (lưu game, chuyển chủ phòng).

| Cờ | Kiểu | Ai bật (điều kiện chính xác) | Ai đọc | Đổi gì |
|---|---|---|---|---|
| `thu_tin_gia` | bool | H1 = a | Ngày 28 (bẫy tin giả) | Mở hành động "Kể chỗ giấu giả" của Khải với 3 nghi phạm |
| `tin_bac_si` | bool | H1 = c | P7, P9, cảnh kết | Marchand đưa `ledger_2` + `medicine` ở giờ khám; ảnh cuối có Marchand |
| `chi_diem_lo` | bool | Bẫy tin giả trúng kẻ thật lúc 19:00 ngày 28 · H3 = b đúng | Ngày 29, đêm 30, Nghe lỏm, **KT1** | Kẻ chỉ điểm biến mất; không báo động 0:05; Nghe lỏm dừng |
| `giup_bay_than` | bool | P9: `medicine` trao cho Bảy Thận trước 21:00 ngày 29 | Cổng phụ, dự phòng P5, cảnh kết | Mở đường cổng phụ; Bảy Thận ở cảnh kết |
| `bep_khai` 🔒 | bool | Cảnh riêng 17:30 ngày 28: người cầm Hai Lò chọn Khai; AI: `gan_bo[hai_lo] < aiConfessBelow` (mặc định 50, §8) | 2 dấu hiệu ngày 29, đối chất, đêm 30, **KT5**, "Sự thật" | Cai Hứa phục ở chân tường biển |
| `bep_thu_nhan` | bool | Đối chất (từ 19:00 ngày 29, tới hết đêm 29 nếu chưa dùng), `bep_khai` = true, Hai Lò chọn Thú nhận (AI luôn thú nhận) | Đêm 30, **KT5** | Hai Lò báo Cai Hứa giờ giả 1:00 → không phục kích |
| `nho_gui_tin` 🔒 | bool | Thư (đã viết) đến tay o Lài ở buổi thăm 28, **hoặc** Tí gặp mạ ở ngõ chợ qua lỗ rào đêm 30 (không cần thư; *sửa đợt 11*). Ghi nguồn (`buoi_tham` / `lo_rao`) | Cảnh kết, "Sự thật" (nguồn) | Mạ Tí trên ghe ở bến (kết có người lên thúng). Cảnh kết như nhau dù nguồn nào |
| `day_chu` 🔒 | bool | Trò chuyện Khải↔Tí ở 3 ngày khác nhau (27, 28, 29) | Thư cho mạ, cảnh kết KT1 | Tí tự viết thư; trong KT1 Tí đọc to những cái tên |
| `lo_ke_hoach` | bool | Thanh Nghe lỏm đạt 100 (1 lần/ván) | Tối cùng ngày, đêm 30, "Sự thật" | Tịch thu 1 đồ cấm tối đó; kẻ chỉ điểm báo sớm 23:40 nếu `!chi_diem_lo`. Không đổi Cảnh giác |
| `cho_nhau` | bool | H5 = a | Đêm 30, câu thoại kết | Khóa tương tác song đến khi người muộn tới (≤ 60 s) |
| `co_nguoi_bi_thuong` | bool | Hai Lò dùng Vật ngã | **KT1**, câu thoại KT2 | Mất kết thúc thật |
| `duong_ra` | enum `none` / `mai` / `cong_phu` | Nhân vật đầu tiên qua ngưỡng ra | **KT5** | Phục kích chỉ ở `mai` |

🔒 = thuộc mục tiêu bí mật, chỉ lộ ở "Sự thật".

**Số:** `canh_giac` (0–2) · `gan_bo[4]` (0–100) · `so_phan_so` (0–3: số phần Sổ Chạp do người **đã lên thúng** mang theo, **tính lúc kết**, khớp 7.5).
**Biến cấu hình ván:** `chi_diem_id`, `seed`, `mode` (solo/online), `ears_on` (Lính nghe được).
**Tính lúc kết:** `so_nguoi_len_thung` (0–4).

### 7.4. Hai Lò — kịch bản phản bội (bi kịch, không đùa)
- **27 tối:** câu thoại báo trước (lo thuế rượu).
- **28, 17:30, cảnh riêng 25 s:** Cai Hứa nói nhỏ, nhắc tên vợ, hai con. Không nhạc. Online: mic người cầm Hai Lò cắt tại máy, họ không nghe ai. Chọn **Khai** / **Im lặng**. Lời khai luôn là đường mái. *(Sửa đợt 14)* Online: 25 s hết mà người cầm ban đầu Hai Lò chưa chọn → tính như AI (khai nếu `gan_bo[hai_lo] < aiConfessBelow`); người đó đang rớt mạng → AI chọn ngay (như đối chất, D11). Chơi đơn không đếm giờ (đồng hồ truyện đang dừng, như tạm nghỉ).
- **Khai → 2 dấu hiệu công khai ngày 29:** (1) 11:00 bát Hai Lò có thêm khúc cá, ông không ăn (tương tác bát: "Ông để nguyên, không đụng đũa."); (2) từ 12:00 lính tuần sân sau thêm điểm dừng ở chân tường biển.
- **Im lặng →** sáng 29 Hai Lò +30 Nghi ngờ; tối 29 một câu thoại nặng nề.
- **Đối chất từ 19:00 ngày 29, tới hết đêm 29 nếu chưa dùng** (lời: story §7.3.a). Hành động "Hỏi chuyện chú Hai Lò" ở buồng nam (ai cũng bấm được, Hai Lò phải đang ở buồng nam, mở cảnh chung; lính hành lang đi ngang mỗi 20 s → khung thoại tạm dừng, phải thì thầm). Một lần mỗi ván.
  - *(Sửa đợt 11: chủ dự án giữ đường B; giải mâu thuẫn lịch ghi ở sửa đợt 9 bằng cách mở đối chất tới hết đêm 29; spec M2 D26 ý 5.)* **Út dự được** nếu đối chất làm ban đêm 29 và Út đứng trong vòng 3 ô quanh ô song cửa sổ buồng nam, phía ngoài song (đã ra bằng đường B, 5.5). Ban đêm: Út ở đó cũng bấm được nút; mọi nhân vật buồng nam không biệt giam phải đang ở trong buồng (Tí không đang đi đường A). Út có mặt lúc cảnh bắt đầu → khung 5 nhánh A là lời Út (story §7.3.a); không thì lời Khải. Nhánh B không đổi.
  - Đối chất ban đêm dừng đồng hồ truyện như lúc tối: giây đêm (lịch rọi đèn, trần 60 s) đứng yên trong cảnh; nhân vật trong cảnh miễn phát hiện tới hết cảnh (5.9.4).
  - Quyết định sinh ra: hỏi chú Hai ngay tối 29 (an toàn), hay chờ khuya để Út cùng nghe (tốn phần đêm 29, gánh rủi ro rọi đèn, và khi chơi đơn còn tranh 60 s với đường A).
  - **Điều kiện mở, chính xác:**
    - **Nhánh A** (Hai Lò đã khai): `bep_khai && (gan_bo[hai_lo] ≥ 60 || (sign_fish_seen && sign_wall_seen))`. `sign_fish_seen` = có nhân vật bất kỳ tương tác với bát cá hoặc ping vào nó trong giờ cơm 29; `sign_wall_seen` = có nhân vật tương tác với lính đứng ở chân tường biển hoặc ping vào lính đó từ 12:00 ngày 29. Lựa chọn: **Thú nhận** (`bep_thu_nhan`, −20) hoặc **Chối**; AI luôn Thú nhận. Chỉ người cầm ban đầu Hai Lò được chọn (chơi đơn: chỉ khi nhân vật chính là Hai Lò). *(Sửa đợt 9)* Online: người đó có **20 s** để chọn; hết giờ, hoặc đang rớt mạng lúc tới khung chọn → tính như AI (Thú nhận). Chơi đơn không đếm giờ.
    - **Nhánh B** (Hai Lò không khai): `!bep_khai && gan_bo[hai_lo] ≥ 60`. Khi không khai thì không có dấu hiệu nào, nên nhánh B **chỉ** mở bằng gắn bó. Khung mở dùng câu thay thế ("Chiều qua hắn gọi anh lên. Hắn hỏi chi?", story §7.3.a ghi chú). Kết quả: Hai Lò −10.
    - Hai cờ dấu hiệu là trạng thái tiến độ, không tính vào 12 cờ.
- Lựa chọn khai của người chơi **luôn có hậu quả**; gắn bó chỉ mở cơ hội ngăn.

### 7.5. Bốn kết thúc (xét từ trên xuống; khi thúng rời 0:15, khi hết hoạt cảnh báo động trước 0:00, ngay sau phục kích, hoặc khi mọi nhân vật đã bị bắt / đã lên thúng)

| Thứ tự | # | Tên | Điều kiện chính xác |
|---|---|---|---|
| 1 | **KT5** (bi kịch) | "Kẻng sớm" | `bep_khai && !bep_thu_nhan && duong_ra == mai` **và cảnh phục kích đã kích hoạt** (6.3: nhân vật đầu tiên xuống xong dây móc, trước hay sau 0:00 đều tính) **và lúc phục kích chưa ai lên thúng** *(sửa đợt 9)*. Xét ngay lúc phục kích. Nếu tới lúc xét kết mà chưa ai xuống dây móc thì **không** có KT5, xét tiếp các dòng dưới *(sửa đợt 8)*. Phục kích khi đã có người lên thúng → người còn lại bị bắt, xét tiếp (ra KT2 "Người ở lại"), vì cảnh KT5 giả định cả nhóm có mặt |
| 2 | **KT4** (xấu) | "Tường đá" | `so_nguoi_len_thung == 0`. Báo động trước 0:00 **luôn** dẫn tới đây, vì thúng chưa vào bãi (6.3, sửa đợt 9) |
| 3 | **KT1** (thật) | "Pháo hoa ngoài cửa biển" | `so_nguoi_len_thung == 4 && so_phan_so == 3 && chi_diem_lo && !co_nguoi_bi_thuong` |
| 4 | **KT2** (buồn–đẹp) | "Ai lên thuyền" | Mọi trường hợp còn lại. Biến thể **4 người** (câu riêng cho từng điều thiếu: sổ / chỉ điểm / bị thương) và **1–3 người** ("Người ở lại": gõ *Đi. Có.*) |

- Cờ chỉ đổi cảnh kết (mỗi cờ 1 câu thoại hoặc 1 nhân vật trong ảnh cuối): `nho_gui_tin`, `day_chu`, `tin_bac_si`, `giup_bay_than`, `cho_nhau`, kết quả H3 (nhật ký).
- Nội dung từng kết thúc: concept 7.8; lời: `docs/story.md`.

**Màn "Sự thật"** (sau mọi kết thúc, tông trầm): lần lượt từng nhân vật kèm lý do (Hai Lò khai vì vợ con / Tí gửi được thư / Khải giữ kín chỗ giấu / Út nhận ra kẻ chỉ điểm từ ngày x nhưng không nói…) · danh tính kẻ chỉ điểm · dòng nghe lỏm nếu `lo_ke_hoach` · **danh sách điều kiện KT1 còn thiếu** · online: kênh ngoài lề mở lại · [M3] dòng "Ván này: x/y người nói bằng giọng trong game".

### 7.6. Chơi lại
Kẻ chỉ điểm đổi mỗi ván; đổi nhân vật chính / đổi vai giữa các bạn; Sổ tay người tù lưu kết thúc đã đạt (kèm chế độ: đơn/online/Thư thả).

---

## 8. Đường cong độ khó

| Giai đoạn | Áp lực mới | Số liệu |
|---|---|---|
| Ngày 27 | Học: đổi nhân vật, yểm trợ, giấu đồ, thì thầm, gõ tường | 2 tuần + 3 gác; điểm danh 20 s có hướng dẫn; P1/P2 có mũi tên gợi ý lần đầu; không đêm |
| Ngày 28 | Lịch dày (thăm 9:00, VP trống 10:00, giờ búa 12:00), cảnh riêng, H3 có Cai Hứa, kẻ chỉ điểm bắt đầu báo cáo | +2 đối thủ (Bảy Thận, thư ký) [+ gác phòng thăm]; khám buồng lớn; Nghe lỏm hoạt động |
| Ngày 29 | Nhiều việc tùy chọn cạnh tranh thời gian; văn phòng (nơi cấm); dấu hiệu phản bội | +1 tuần K3; Cảnh giác tồn từ ngày 28 nếu có |
| Đêm 30 | Nhịp pháo, đèn pha, Cai Hứa, hạn chót cứng | Cảnh giác reset về ≤ 1; 6–8 đối thủ ở K4; bắt khi chạm |

- **Van an toàn:** điểm danh tự động; không khóa câu đố vì trễ giờ; mọi nguyên liệu có dự phòng; gợi ý miễn phí; Cảnh giác tự giảm mỗi sáng; giọng không tăng Cảnh giác; V3 đầu tiên chỉ "!".
- **Mục tiêu cân bằng (đo ở M3, sửa đợt 6 E1; ba số cộng lại không quá 100%):** lần chơi đầu **≥ 70%** nhóm thoát được ít nhất 1 người (KT2 hoặc KT1); **KT5 ~15–20%** (lần chơi đơn đầu); **KT4 ≤ 10%**; KT1 lần đầu ≤ 15% (nằm trong phần ≥ 70%). KT5 giữ ở mức này để tạo cao trào bi kịch và động lực chơi lại nhánh đối chất/cổng phụ, nhưng không lấn phần thoát. Trung bình mỗi ngày ≤ 1 lần biệt giam cho cả nhóm.
  - **Vì sao KT5 dễ vượt mục tiêu nếu không chỉnh:** KT5 = `bep_khai && !bep_thu_nhan && duong_ra == mai`. AI Hai Lò khai khi `gan_bo[hai_lo] < 50` lúc 17:30 ngày 28, mà đầu ván là 40. Muốn Hai Lò đạt 50 trước 17:30 ngày 28 thì cần **đủ 2 lần** Trò chuyện với Hai Lò (giờ cơm/tối 27 và giờ cơm 28, +5 mỗi lần; mỗi nhân vật tối đa 1 lần/ngày). Hai Lò không có kỹ năng Che chở nào, còn Nhận tội ở H3 (+15) thì tới sau 17:30. Người chơi đơn không cầm Hai Lò và không chủ ý làm việc này thì `bep_khai` gần như chắc chắn bật. Khi đó KT5 chỉ còn bị chặn bởi đối chất (cần `gan_bo[hai_lo] ≥ 60` hoặc thấy cả 2 dấu hiệu) hoặc đi cổng phụ.
  - **Đòn bẩy chỉnh, theo thứ tự thử** (đo bằng sim chơi đơn theo seed trước M3; mỗi lần chỉ đổi một đòn bẩy): (1) ngưỡng khai của AI Hai Lò `aiConfessBelow` (mặc định 50; hạ 45 thì 1 lần Trò chuyện là đủ giữ ông im lặng); (2) độ dễ thấy 2 dấu hiệu ngày 29 (bát cá đặt ở bàn nhân vật chính; điểm dừng chân tường biển nằm trên đường ray lịch của AI) để mở đối chất nhánh A; (3) câu báo trước tối 27 (7.4) rõ hơn. **Không** đổi luật KT5 ở 7.5. Nếu KT4 > 10% thì chỉnh ngưỡng báo động/dũa đêm 30, không chỉnh KT5.
  - **KT4 sau sửa đợt 9–10** *(review mục 15.3)*: luật thúng chỉ vào lúc 0:00 biến một phần kết KT2 cũ thành KT4. Đó là Út tự thoát trước 0:00, và nhóm đã dũa xong mà bị báo động trước 0:00. Đổi gác 0:05 lại khuyến khích dũa trong pháo lẻ, nên số lần báo động trước 0:00 có thể tăng. QA M2 (spec T-059 #3) tách KT4 theo nguồn. Vượt 10% thì thử theo thứ tự: (1) dời đổi gác sang 0:07; (2) ngưỡng báo động hoặc ân hạn dũa ngoài tiếng che. Không đổi luật thúng.

---

## 9. UI / HUD

Khung thế giới 480×270. **Mọi chữ** (HUD, khung thoại, bong bóng chữ, tên trên ping, bàn gõ, Hội ý) vẽ trên **lớp UI 960×540** bằng phông `"Mực 18"` (`font-vn-18`, art-style chốt): dòng cao **18 px trên lớp UI = 9 px nội**. Chữ gắn với thế giới (bong bóng, tên ping) đặt theo tọa độ thế giới × 2 trên lớp UI. Biểu tượng "…/?/!", tai, ping là **sprite ở lớp thế giới**, không phải chữ. Phóng cả hai lớp theo bội chẵn (×2, ×4); không ×3 (mục 0).
- **Ràng buộc cho `tech-lead` và `pixel-artist`:** dấu tiếng Việt chồng tầng (ễ, ặ, ỗ, Ấ…) cần **chiều cao dòng ≥ 9 px** ở độ phân giải nội 480×270 (= 18 px lớp UI; chữ thường không dấu ≥ 5 px nội, cộng dấu chồng hai tầng phía trên và dấu nặng phía dưới không đè dòng kề). Mọi giới hạn độ dài chữ trong story (khung thoại ≤ 2 dòng, ≤ 80 ký tự; bong bóng đêm 30 ≤ 40 ký tự) giả định mức này. Trang thử 134 ký tự có dấu là **tiêu chí của T-001** (không để tới M1).

| Phần tử | Vị trí | Nội dung | Mốc |
|---|---|---|---|
| Đồng hồ & ngày | Trên giữa | "28 tháng Chạp · 10:40 · Lao động sáng"; mũi tên + đếm ngược 15 s trước kẻng | M1 |
| **Chỉ báo khu** | Cạnh đồng hồ | "Khu của bạn: [Tên khu] · Hợp lệ / Khả nghi / Cấm". **Biểu tượng + chữ + màu** (hình mang nghĩa, màu là lớp thứ ba, an toàn cho người mù màu): **tròn + dấu tích** = Hợp lệ (nền `paper`) · **tam giác + "!"** = Khả nghi (nền `maiGold`) · **bát giác + "X"** = Cấm (nền `tetRed`). Đổi trạng thái: ô nháy 2 × 150 ms. Cùng biểu tượng trên bản đồ (Tab) | M1 |
| Cảnh giác | Cạnh đồng hồ | 2 ô kẻng nhỏ (rỗng/đầy) | M1 |
| Thanh Che tiếng | Dưới đồng hồ (chỉ đêm 30 và khi đang dũa) | Sáng khi có tiếng che; tiếng diêm xòe báo trước 2 s | M1 |
| Chân dung 4 nhân vật | Góc dưới trái | 48×48 (thu nhỏ 24×24 khi không điều khiển), số phím, biểu tượng người cầm/AI, trạng thái Theo/Chờ, sáng khi đồng đội nghe được bạn, viền gợn khi đang nói | M1 |
| **Đèn dầu giọng** | Cạnh chân dung đang điều khiển | Ngọn V0–V3 (cỡ = mức) + **vòng ngoài sáng tới `safeShown`** + nhãn "che −n". 4 trạng thái, ưu tiên **nguy (`tetRed`) > pháo liền ("Pháo liền — nói được", có cung V3) > vượt mức khuyên (`maiGold`) > thường**; điều kiện chính xác ở 5.8.3 | M1 (online) |
| Biểu tượng mic | Cạnh tên mỗi người chơi | tắt / bật / đang nói / Không mic | M1 (online) |
| Thanh Nghi ngờ | Trên đầu nhân vật | 16×2 px, hiện khi > 0 | M1 |
| Đèn khám | Trên đầu nhân vật | Hiện 60 s trước 17:00 | M1 |
| Túi | Góc dưới phải | 1–2 ô; đồ cấm bọc lá chuối/giấy báo | M1 |
| Bảng kế hoạch (Tab) | Toàn màn | Mảnh đã có / còn thiếu, đường ra khả thi, Sổ Chạp, ghép đồ, bảng mã gõ đã học, bản đồ (lộ trình gác nếu W3, vị trí thúng nếu W4) | M1 (rút gọn) |
| Thẻ bí mật | Trong bảng kế hoạch, tab riêng | Chỉ máy người cầm ban đầu | M1 |
| Thanh tiến độ hành động | Trên đầu nhân vật | Vòng tròn, ghi "cộng dồn" nếu giữ tiến độ | M1 |
| **Vạch thể lực chạy** *(sửa đợt 4)* | Dưới chân nhân vật đang cầm | Vạch `12×1 px`, chỉ hiện khi thể lực `< 2000 ms` hoặc đang khóa `3000 ms` (`paper` khi còn thể lực, xám khi khóa) | M1 |
| Nón nhìn | Thế giới | Bán trong suốt, rìa chấm | M1 |
| Tai lính (giữ H) | Thế giới | Vòng chấm tầm V2 | M1 (online) |
| Phản ứng lính | Trên đầu lính | "…" / "?" / "!" / tai | M1 |
| Ping | Thế giới + mép màn | Biểu tượng + tên + "cạch"; mũi tên mép khi ngoài khung | M1 |
| Bong bóng chữ & nhật ký chữ | Thế giới / góc trên trái | 4 s; nhật ký mở bằng giữ Enter | M1 |
| Thông báo riêng | Giữa dưới | "Bạn vừa làm Cảnh giác +1: …", dòng "Cái dáng đi này…" | M1 |
| Danh sách Sẵn sàng | Góc trên phải | Ai chưa bấm "Đợi" | M1 (online) |
| Bàn gõ tường | Giữa | Bảng 12 từ (từ chưa học hiện "?"), dải nhịp vừa gõ | M1 |
| Hội ý | Toàn màn | Câu hỏi, phương án, đếm 30 s/15 s, khuynh hướng AI, lật phiếu 2 s | M1 |
| Đố chữ | Toàn màn | Câu đố, ô trả lời/chọn, 3 bậc gợi ý có đếm giờ | M1 |
| Chỉ báo trực quan | Thế giới + mép | 5.8.10 | M2 |
| Menu tạm nghỉ | Toàn màn | Tiếp tục · Cài đặt · Tắt tiếng [tên] · Đề nghị Không mic · 3 câu chữ · Thoát | M1 |
| Menu chính, Sổ tay, Ghi chú lịch sử, Quyền riêng tư | — | | M3 |

---

## 10. Lưu game

- **Điểm lưu tự động** ở đầu mỗi giai đoạn (điểm danh sáng, lao động sáng, giờ cơm, lao động chiều, điểm danh chiều, tắm giặt, tối, đêm) và ở **21:00 đêm 30**. Không lưu tay. Không lưu giữa giai đoạn.
- Nội dung: toàn bộ trạng thái mô phỏng (thuần dữ liệu): nhân vật, đồ, chỗ giấu, cờ, số, trạng thái câu đố, nhật ký Hội ý, Nghe lỏm, seed, `chi_diem_id`, người cầm ban đầu của từng nhân vật.
- **Chơi đơn:** 3 ô lưu trên máy (localStorage/IndexedDB do TECH chốt). Tiếp tục = điểm lưu gần nhất.
- **Online:** chủ phòng lưu và gửi bản sao cho mọi máy khách ở mỗi điểm lưu. Buổi sau ai cũng làm chủ phòng tiếp được; thiếu người thì AI cầm. Lưu theo **nhân vật**, không theo người chơi.
- **Sau một kết thúc:** có "Chơi lại từ 21:00 đêm 30" (dùng điểm lưu đêm 30). Kết thúc đã đạt vẫn được ghi vào Sổ tay.
- Bị bắt / thất bại trong ván **không** cho tải lại giữa chừng (kết thúc là một phần câu chuyện).
- Cài đặt và hiệu chỉnh mic lưu riêng theo thiết bị.
- Bản lưu chứa bí mật của mọi người (ghi rõ trong TECH.md).
- Lưu game đầy đủ có ở **M3**; M1 chỉ cần điểm lưu giai đoạn trong bộ nhớ để chuyển chủ phòng.

---

## 11. Yêu cầu âm thanh & art có tính cơ chế (chi tiết phong cách ở `docs/art-style.md`)

- **Âm thanh (script):** kẻng (điểm danh, cơm, báo động); 5 âm sắc gõ chốt cho từng nhân vật (Tí gỗ, Hai Lò bát sành, Khải đá, Út sắt, Ông Cả hầm — 5.5); dũa; pháo lẻ (4 s), pháo liền nhiều lớp, pháo thưa; tiếng diêm xòe báo trước; nền che tiếng (búa rèn, bát đũa, lửa bếp); "cạch" ping; "xột xoạt" nghe lỏm; kẻng ngắn thử vọng; sóng lạch; nhạc sáo tổng hợp ăn nhịp tiếng gõ. *(Sửa đợt 11)* Út leo mép mái; nền ngõ chợ đêm Giao thừa; một câu sáo ngắn cho cảnh gặp mạ.
- **Hướng sprite (sửa đợt 3, khớp art-style):** sprite nhân vật có **3 hướng vẽ: xuống, lên, ngang** (hướng ngang lật gương cho trái/phải), không phải 4 hướng vẽ riêng. Di chuyển vẫn 8 hướng (3.1): hướng chéo dùng sprite ngang. **Hoạt ảnh kỹ năng ở M1 chỉ vẽ 1 hướng:** Tí "chui" và Hai Lò "đẩy" ở hướng ngang, Út "dũa" ở hướng xuống (đứng trước song); dùng kỹ năng theo hướng khác thì nhân vật quay về hướng đã vẽ trong lúc làm. Các kỹ năng còn lại (Hai Lò "nhấc", Tí "huýt sáo", Út "mở khóa", "leo") **ở M1 dùng khung idle + thanh tiến độ**, có art riêng ở **M2**. Không ảnh hưởng luật.
- **Art (script):** hệ ghép thân/đầu/áo ~14 bộ sprite (3 hướng xuống/lên/ngang + lật gương: idle 2 + đi 4 + rón rén 2 + kỹ năng 3 khung); chân dung 48×48 × 3 biểu cảm; đèn dầu 4 ngọn × 3 màu (thường / `maiGold` / `tetRed`) + vòng ngoài trạng thái {0, 1, 2, 3} (3 = pháo liền, hoặc lò rèn nếu mở `maxShownStrongMask`) + nhãn `che −n` + nhãn "Pháo liền — nói được" (sửa đợt 3, C4; `pixel-artist` cập nhật art-style); biểu tượng tai, "…/?/!"; viền vùng che (tàn lửa, hơi, bát đũa, khói); bọc lá chuối/giấy báo; bảng màu **32 màu**, 3 bậc Tết; ban đêm lớp tối + vòng sáng đèn. *(Sửa đợt 11)* Ô mép mái có chỗ bám (nhìn ra được là leo được, khác tường thường); đoạn rào tre ở tường nam sân trong với đống củi (ngày 27–29) và khe hở (đêm 30); ngõ chợ đêm Giao thừa (lồng đèn, sạp, xác pháo); mạ Tí (sprite đứng + chân dung 48×48).
---

## 12. Phạm vi — Không làm trong v1

- Bối cảnh hiện đại "Bốn Người Bị Oan".
- KT6 "Lửa và tro", nhánh trả thù của Út.
- Ngày 25–26; chuyển trại; chó gác; đường cống; khu giặt, khu vườn.
- Biến thể vị trí đồ theo seed; phương án Hội ý ẩn lần 2+; Sổ tay đầy đủ (lý lịch, câu đố đã giải).
- Mọi đồ, công thức, món nấu **ngoài** bộ giữ lại cho v1 (12 đồ, 5 công thức, 2 món ở 5.4); danh sách đã cắt: concept mục 13. Tiền tệ, đổi chác, chỉ tiêu lao động.
- ~~Chờ chủ dự án quyết (đề xuất cắt của critic, mục 4)~~ *(sửa đợt 11: chủ dự án quyết 2026-12-24)*: đường B ban đêm ngày 28–29 và lỗ rào phía chợ **giữ**, làm ở M2 (5.5, 6.3, 7.1, 7.4); điện thoại làm máy khách online **cắt** (dòng dưới).
- Hội ý H2, H4 dạng bỏ phiếu.
- Nhiều người một máy, chia màn hình, Steam Remote Play, ghép trận công khai, chuyển chủ phòng liền mạch.
- Điện thoại làm chủ phòng; **điện thoại làm máy khách online** (cắt 2026-12-24, 3.2; để sau v1, cần spec riêng: giọng trên di động, 4G/CGNAT, nút Mic chạm); cam kết iOS.
- Giọng: nhận dạng nội dung lời nói (loại vĩnh viễn), bộ lọc đổi giọng, thì thầm qua ống nước, kênh ngoài lề lúc tạm nghỉ, "tật" nghe lỏm của tai mắt.
- Lồng tiếng, trình tạo đố chữ ngẫu nhiên, đồ trang trí, đổi phím trước M3.

---

## 13. Mốc M1–M3

### M1 — Lát cắt dọc "Ngày 28 Tết" (chia 2 cổng: M1a → M1b)
- **M1a (nền tảng + giọng bậc B):** chơi đơn + online 2 máy + giọng bậc B (mic đo mức + Discord). Kết thúc M1a bằng đợt critic chấm tiêu chí vui `(a), (c), (d), (e), V1, V2, T1–T5`. Nếu `(a)` hoặc `V1` trượt ở M1a → **không làm M1b**, quay lại sửa thiết kế.
- **M1b (giọng bậc A):** bật voice proximity WebRTC trong game theo bảng `[M1]` ở 5.8, đo đủ V1–V10 và T1–T5 trước khi mở M2.

**Nội dung M1:** K1 + K2 + K3 trừ trạm xá (bếp và kho bếp cần cho P3/P5: nồi nước lá, sáp, bánh tét; hành lang VP và văn phòng cho P3; trạm xá đóng, không có giờ khám trạm xá; **không** có đêm 28 — sau tối 28 chuyển thẳng sang Đêm 30 rút gọn). Tí, Hai Lò, Út đủ kỹ năng; Khải chỉ AI theo lịch + phiếu bầu. *(Sửa đợt 3)* **Mượn Khải ở M1 online:** di chuyển (đi, rón rén, chạy), giọng/chữ/ping, **hành động chung** (4.2: nhặt, trao, trao qua song, cất/lấy, bóc bánh tét, Trò chuyện) và bỏ phiếu H3. **Không** có kỹ năng nào của Khải (Ăn nói, Giải thích giúp, Đọc & viết, Gợi ý, Thuyết phục): nút Q xám, ghi "Chưa có trong bản thử". Một ngày 28 đầy đủ (~8 phút, có buổi thăm 9:00–10:00 làm P5, P3, P4, W3, nút "Đợi"). Cảnh riêng Hai Lò 17:30. H3 rút gọn (a, c; bỏ b vì M1 chỉ có 1 nghi phạm; khuynh hướng AI Khải "b" quy về c), xếp hàng, Cai Hứa đi dọc hàng (áp dụng luật "lúc phải im" theo bảng lính). *(Sửa đợt 3)* **Hậu quả H3 trong M1** (M1 không có ngày 29, nên "biệt giam lao động sáng 29" và các thay đổi gắn bó không có tác dụng; thay bằng hậu quả ở đêm M1 để a và c đều có giá):
  - **a) Một người nhận** → người nhận tội **bị giữ ở hầm tới 23:50**: vắng mặt giây 0–35 của `night30_m1` (cả 2 tràng lẻ), xuất hiện ở vị trí đầu đêm của mình lúc giây 35. Trong 35 s đó gác hành lang `g_m1_hl` đứng **sát cửa buồng nam** (0 ô thay vì 2) và **áp dụng luật "lúc phải im" cho cả zone `buong_nam` bất kể khoảng cách và tường** (V2 +15 / V3 +25, bảng lính; trong `buong_nam`, `safeRaw = V1` — sửa đợt 4b theo critic 10.3), nên người trong buồng phải im. Nếu người nhận là Út: mất 8 s tràng lẻ, chỉ còn pháo liền (dũa thường 34/50 s, dũa cùn 44/50 s: vẫn kịp nhưng hết chỗ sai). Nếu là Tí hoặc Hai Lò: giá nhỏ hơn, chủ yếu là mất người trong buồng 30 s đầu. Critic lưu ý khi chấm (d).
  - **c) Im lặng** → Cảnh giác +1 → đêm M1 bắt đầu ở **mức 1**: thêm `g_m1_t1`, và **một** lần dũa lệch nhịp là báo động (kết thúc "Báo động"). Đầu đêm, HUD hiện 4 s: *"Cảnh giác 1 — dũa lệch nhịp pháo một lần là lộ."*
  - Vậy a đổi **thời gian và người**, c đổi **biên sai**. Không phương án nào luôn trội.

1 nghi phạm cố định (Tư Kéo) làm kẻ chỉ điểm — manh mối 1 xuất hiện dưới bát giờ cơm 11:00 để thử đọc manh mối + Nghe lỏm (`lo_ke_hoach`). Lính tuần + gác đứng. Kết lát cắt: **90 s đêm 30 rút gọn** (`night30_m1`), "Sự thật" mini, kênh ngoài lề mở lại. Online 2 máy: phòng bằng mã, AI thế chỗ khi rớt, mượn nhân vật, ping, tạm nghỉ. Art & âm thanh thật cho kẻng, gõ 3 âm sắc, pháo, dũa, búa rèn, bát đũa.

**Bảng trạng thái đầu `m1_start` (đặt trong `src/data/m1Start.ts`):**
- `gan_bo`: `{ ti_sao: 45, hai_lo: 45, thay_khai: 45, ut_ren: 45 }` (đủ 1 lần Trò chuyện với Hai Lò là lên 50 để người chơi kiểm được cả Hai Lò Khai lẫn Im lặng).
- `H1`: đã chọn **b** (giấu kín), nhưng **M1 bỏ qua hiệu ứng tắt báo cáo của H1=b** để kẻ chỉ điểm vẫn báo cáo và Nghe lỏm vẫn chạy được trong ngày 28.
- `wordsLearned`: **6 từ** — 4 từ W2 (`Có`, `Không`, `Đi`, `Đợi`) + 2 từ Hai Lò dạy tối 27 (`Bếp`, `Đồ`). Hai người chơi online đều có sẵn 6 từ này lúc vào M1.
- `flags`: `ledger_1 = true` (đã giải W1), `ong_ca_in_cellar = true`, `canh_giac = 0`.
- `suspicion`: `{ ti_sao: 0, hai_lo: 0, thay_khai: 5, ut_ren: 0 }`.
- `bags`: rỗng; `stash.buong_nam = ['file']`; kho bếp có `wax` (1/ngày, cho P3), đống sắt ở xưởng có `scrap_iron` (1/ngày, cho P4) + 1 bó `scrap_iron` bí mật dự phòng ở góc tây-bắc sân sau `(2,1)` (chỉ Tí chui `vent_nam` lấy được; sửa đợt 4).
- `story_items`: Hai Lò mang sẵn `p5_note` (Khải đã soạn tối 27), vì M1 Khải chỉ là AI theo lịch và không viết được trước 9:00. P5 trong M1 = Hai Lò nấu bánh tét có thư → bất kỳ ai đưa ở buổi thăm.
- `night`: song cửa sổ buồng nam M1 chỉ còn **1 thanh** phải dũa (thanh kia coi như đã dũa từ trước, không hiện thanh tiến độ).
- `suspects`: chỉ đặt 1 nghi phạm (`tu_keo`) tuần nhà ăn/sân; trần an toàn M1 tính với nghi phạm này.
- **Online 2 máy lúc vào ván:** người 1 (chủ phòng) cầm `ut_ren`, người 2 cầm `ti_sao`; `hai_lo` và `thay_khai` do AI giữ và mượn được. Phân khu theo luật ván 2 người (5.2.1): ngày 28 Tí (Sân/Xưởng) và Út (Xưởng/Xưởng) → **cả hai ở Xưởng cả hai buổi**; Sân vẫn hợp lệ cho Tí buổi sáng. **Chơi đơn M1:** nhân vật chính chọn trong Tí, Hai Lò, Út (Khải không chọn được).
- **Đêm 30 rút gọn (`night30_m1`, 90 s thực).** Bắt đầu: Út đã ở **ngoài** cửa sổ song buồng nam (trên mái thấp), Tí, Hai Lò và Khải (AI, Chờ) ở trong buồng; `canh_giac = min(canh_giac, 1)`.
  - **Dũa tới tay Út (sửa đợt 3, C1), xét lúc bắt đầu đêm, theo thứ tự:**
    1. Có `file` ở bất kỳ đâu nhóm giữ được (túi Tí/Hai Lò/Khải, chỗ giấu buồng nam hoặc buồng nữ, trong `banh_tet` của nhóm) → **chuyển ngay vào túi Út** (lấy ra khỏi bánh tét nếu cần), dòng HUD *"Cái dũa đã được chuyền sang cho Út trước giờ khóa buồng."* (hoặc *"Chú Hai Lò đã chuyền cái dũa qua song từ chập tối."* nếu giữ ở K1/túi anh em, *"Cái dũa đã được đưa ra từ chỗ giấu."* nếu lấy từ chỗ giấu buồng nữ). Nếu túi Út đầy, đồ ở ô thứ hai của Út chuyển về chỗ giấu buồng nữ (không mất).
    2. Không còn `file` nào → Út cầm `file_dull` (luật dũa cùn 5.4, kiểm lúc bắt đầu đêm thay cho hoạt cảnh ngày 30).
    - Đây là lưới an toàn riêng cho M1 (M1 không có tối 29 để người chơi tự chuyền). Luật **trao đồ qua song** (4.2) vẫn bật trong đêm M1: ví dụ Tí chuyền `workshop_key` ra cho Út qua song.
  - **Đối thủ trong `night30_m1` (sửa đợt 3, C2).** Chỉ tải **K1** (mái thấp thuộc K1, 7.1); không K2, K3, K4. Không đèn pha, không Cai Hứa, không nghi phạm (Tư Kéo ngủ trong buồng, không có AI). Lấy theo cột Đêm 30 của bảng 6.2 cho K1:
    | id | Loại | Vị trí / lộ trình | Ghi chú |
    |---|---|---|---|
    | `g_m1_san` | `guard_patrol` | Lộ trình `R_dem30_m1_san`: vòng sân trong, 40 px/s, một vòng ~37,6 s (94 ô); điểm gần cửa sổ buồng nam nhất cách ô cửa sổ **6 ô** (không tường giữa), điểm xa nhất ~27,5 ô *(sửa đợt 4 khớp `m1-k1-k3.md`)* | Nghe N3 dũa trong 10 ô và V2+ (luật đuổi đêm 30). Là "lính gần nhất" đi xem khi dũa ngoài tiếng che |
    | `g_m1_hl` | `guard_post` | Đứng ở hành lang buồng, trước cửa sắt buồng nam, cách cửa 2 ô; xoay 90° mỗi 4000 ms dọc hành lang; `guardPoint` = cửa sắt buồng nam | Không rời chỗ vì giọng (5.8.3). Giọng trong buồng tới gác qua cửa sắt ×0,5 |
    | `g_m1_t1` | `guard_patrol` (T1) | **Chỉ khi** `canh_giac = 1` lúc bắt đầu: lộ trình `R_T1_dem30` = vòng sân trong ngược chiều `g_m1_san`, lệch nửa vòng, có mặt ngay từ giây 0 (không chờ 5 s), tốc +10% | Như `g_m1_san` |
    - **Không ai nhìn thấy mái thấp:** `level-designer` đặt mái thấp sao cho mọi ô mái cách mọi ô đi được của lính **≥ 4 ô** (> tầm nhìn đêm 48 px) hoặc bị tường che. Lính không leo. Vì vậy ở đêm M1, Út trên mái chỉ bị đe dọa qua **tiếng** (dũa lệch nhịp → Cảnh giác +1 theo 6.3; giọng V2+ → lính tuần chạy tới ô đi được gần nhất dưới mái, nhìn 5000 ms, không bắt được, 5.8.3). Nguy cơ thật của đêm M1 là **báo động** (Cảnh giác lên 2).
    - Lính tuần **không** vào buồng (cửa khóa). Tí/Hai Lò nói V2+ trong buồng: lính tuần chạy tới ô hành lang gần nhất, gác hành lang quát "Im!"; không bắt.
  - `0–30 s` (23:40–23:50, **3 s/phút** truyện): tràng pháo lẻ 1 ở giây `6–10`, tràng 2 ở giây `18–22`, mỗi tràng báo trước 2 s (giây 4, giây 16). Dũa trong tràng pháo được tính cộng dồn.
  - `30–35 s` (23:50–23:55, 1 s/phút): cúng Giao thừa, `"Lặng."`, không điều khiển. Giây 35 đồng hồ nhảy 23:55 → 0:00 (M1 bỏ H5 và 5 phút chờ).
  - `35–85 s` (0:00–0:10, 5 s/phút): **pháo nổ liền 50 s** (che N3 và giọng như 6.3) — Út dũa nốt thanh song (tổng `30 000 ms`, hoặc **`40 000 ms`** với `file_dull` ở M1, khóa `night30.m1FileDullMs`; bản đầy đủ giữ 45 000 ms), Hai Lò nhấc (`3000 ms`), ra qua cửa sổ lên mái.
  - `85–90 s` (0:10–0:15, 1 s/phút): pháo thưa, không có K4. Lát cắt **thành công** khi thanh song đã được nhấc và ≥ 1 nhân vật **ở trong buồng** (Tí hoặc Hai Lò) đã qua cửa sổ. Qua cửa sổ đã nhấc song: ai cũng đi được, 1000 ms, không cần Leo (Leo chỉ áp dụng cho điểm bám; luật này dùng cả cho đêm 30 bản đầy đủ). Giây 90 (hoặc sớm hơn khi cả Tí và Hai Lò đã qua cửa sổ) → màn **"Sự thật" mini** (lựa chọn của Hai Lò, trạng thái P3/P4/P5/W3/dũa, thành công hay không). *(Sửa đợt 3, ghi cho critic khi chấm (a))* P3, P4, W3 **không đổi gì** trong đêm M1 (không có K4, không cần chìa xưởng hay lộ trình gác); chúng chỉ hiện trong "Sự thật" mini. Chấp nhận cho lát cắt.
  - Ngân sách che tiếng *(sửa đợt 3)*: 8 s tràng lẻ + 50 s pháo liền = 58 s. Trường hợp gắt nhất (dũa cùn, bỏ lỡ cả hai tràng lẻ, chỉ dùng pháo liền): 40 s dũa + 3 s nhấc + 1 s qua cửa sổ = **44 s trong 50 s → dư 6 s** cho đổi nhân vật/đi tới song (v1.2: 49/50 s, gần như không dư). Dũa thường: 34/50 s, dư 16 s. Lý do hạ 45 → 40 s chỉ ở M1: bản đầy đủ có 17 tràng lẻ (340 s) nên 45 s không gắt; M1 chỉ có 2 tràng. Nếu M1a đo thấy vẫn gắt (> 1/3 người chơi đơn hết giờ khi dùng dũa cùn) → hạ tiếp `night30.m1FileDullMs` xuống 35 000. Dũa ngoài tiếng che theo luật 6.3; **báo động** (Cảnh giác lên 2) → chuyển ngay sang "Sự thật" mini, ghi "Báo động".
- **Luật chống kẹt M1 (không bao giờ kẹt cứng):**
  - Mất dũa ở ngày 28 (do `lo_ke_hoach` hoặc khám 19:00): áp dụng đúng luật **"dũa cùn"** (`file_dull`, ở M1 `40 000 ms`, vừa trong 50 s pháo liền với 6 s dư, chưa kể 8 s tràng lẻ).
  - Lỡ khung P3 (10:00–11:00): đêm 30 rút gọn vẫn chạy tới giây 90 và kết thúc bằng màn **"Sự thật" mini** kèm danh sách mảnh còn thiếu (`wax_mold` / `workshop_key`), không treo ván.

**Giọng:** **M1a = bậc B** → **M1b = bậc A** với tập con [M1] ở 5.8. Bộ thử mic giả. **Producer chốt lịch người thật trước khi M1b bắt đầu.**

**Tiêu chí hoàn thành (QA):**
1. Chơi đơn 5:30 → hết đêm 30 rút gọn không kẹt (kể cả khi cố tình mất dũa hoặc bỏ lỡ P3). P3, P4, W3 giải được chỉ bằng đổi nhân vật (dùng kịch bản lời giải ghi sẵn).
2. Online 2 máy: tạo phòng, vào bằng mã, mỗi máy camera riêng; hai nhân vật ở hai khu cùng lúc không lỗi hiển thị.
3. Cảnh riêng Hai Lò không hiện trên máy kia; máy kia thấy dòng công khai đúng 25 s dù chọn gì; lựa chọn hiện đúng ở "Sự thật" mini.
4. Rút mạng máy khách 10 s → nhân vật về AI; vào lại → lấy lại nhân vật và thẻ bí mật.
5. "Đợi" chỉ tua khi cả hai Sẵn sàng.
6. Khám 17:00 chọn đúng người Nghi ngờ cao nhất (≥ 30); đèn báo hiện trước 60 s.
7. Dũa ngoài pháo > 300 ms → Cảnh giác +1, chỉ máy người dũa hiện thông báo riêng. Dũa trong pháo → không tăng.
8. (8a) Đồng hồ từng giai đoạn khớp `schedule.ts` ±1 s (tự động); (8b) người thử chơi bình thường đo 7,5–9 phút (người thật).
9. Hiệu chỉnh 3 bước ≤ 20 s; bỏ qua dùng mặc định; kéo độ nhạy +4 dB → F/W/N +4 dB.
10. Khu hợp lệ (HUD hiện đúng "Hợp lệ"), cách lính 1 ô, thì thầm 5 s → "…", lính quay mặt, Nghi ngờ +0. Cách 2 ô → không phản ứng.
11. Khu khả nghi/hợp lệ (HUD đổi màu đúng), cách **lính tuần** 2 ô nói thường: 1 s đầu "?"; tổng 3 s trong 10 s → lính đi xem 3 s; khu hợp lệ không làm gì → +0; khu khả nghi → +15 rồi +10/s.
12. V3 lần đầu trong giai đoạn → chỉ "!"; lần hai → lính tuần đi xem. Không lần nào giọng tăng Cảnh giác.
13. Trần an toàn *(sửa đợt 3)*: cách lính 2 ô chỗ trống → vòng sáng tới V1; nói V2 ở đó → ngọn `tetRed` trong ≤ 200 ms và lính phản ứng. Vào vùng lò rèn giờ búa (lính cách 2 ô) → vòng sáng **tối đa V2** + "che −2"; nói V3 ở đó → ngọn **`maiGold`** (không đỏ) và lính **không** phản ứng (dev log: `safeRaw = 3`, `safeShown = 2`). Đặt `ceiling.maxShownStrongMask = 3` trong bản dev → cùng chỗ đó vòng sáng tới V3, nói V3 → ngọn màu thường; không đổi code.
14. Hai buồng cách 1 tường đá: đo được suy hao ≥ 30 dB và lọc 400 Hz (tự động), người nghe đoán đúng ≤ 1/5 từ (người thật); cách 2 tường: câm.
15. Vùng lò rèn giờ búa, nói thường 10 s, lính cách 2 ô → không phản ứng.
16. Báo nhầm: quạt/TV nền −45 dBFS, im 60 s → 0 lần V1; gõ phím 60 s → V1 ≤ 2 lần, 0 lần V2.
17. Từ chối mic → Không mic, chơi hết lát cắt bằng chữ thì thầm (tầm 2 ô) + ping (không xuyên tường đá); chữ thì thầm cạnh lính → "…" như V1.
18. Cảnh riêng: người cầm Hai Lò đếm 1–25, máy kia không nghe số nào; không có gói âm thanh nào rời máy họ trong 25 s.
19. Không gói âm thanh nào tới máy chủ báo hiệu; kênh `rel` chở mức 0–3 (1 byte) **từ máy khách tới chủ phòng** và trần an toàn (1 byte) **từ chủ phòng tới máy khách**.
20. Loa ngoài cả 2 máy: bước kẻng phát hiện vọng, bắt buộc Nhấn để nói; 5 phút chơi → ≤ 1 lần lên mức do vọng.
21. Trễ miệng–tai ≤ 400 ms mạng nhà, vẫn đạt khi ép TURN.
22. Pháo liền: V3 cạnh lính → không phản ứng; cách 10 ô trên mái vẫn nghe V3. Đêm 30 ngoài pháo: V2 cách lính 3 ô → lính chạy tới nhân vật người nói và bám theo.
23. Giới hạn: tệp "hét tối đa" từ máy A → đỉnh đầu ra giọng ở máy B ≤ −3 dBFS.
24. Bấm M → mức tính thêm 1000 ms; không bật lại trong giai đoạn; giai đoạn sau bật được.
25. Ván 2 người: lịch đặt hai nhân vật chung khu cả 2 buổi; log "% thời gian nghe được nhau" có ghi.
26. Bậc B (M1a, tắt cờ giọng): chạy hết lát cắt, lính vẫn nghe mức mic, ping hiện cho mọi người.
27. Tiêu chí tự động bằng bộ thử mic giả + móc gỡ rối dev (`T-001` cung cấp): 10, 11, 12, 13, 15, 16, 18, 19, 22, 23, 24, 30, 31, 32, 33, 34, 35, 36.
28. `npm run build` qua.
29. **Bổ sung M1 (theo duyệt GDD):** H3 áp dụng luật im trước mặt Cai Hứa + lật phiếu 2 s · Nghe lỏm tăng đúng tốc độ, > 50 hiện "xột xoạt", `lo_ke_hoach` tịch thu đúng ưu tiên không tăng Cảnh giác · Thư thả bỏ qua giọng nhưng vẫn nghe tiếng động hành động · Phòng chờ có lính rơm, nút "Đã rời gọi ngoài", kênh ngoài lề đóng/mở đúng lúc · Luật "Tản ra" + đứng canh 10 s kích hoạt đúng điều kiện (xem 30).
30. **"Tản ra" (5.8.3):** sau một lần Đi xem không thấy gì, (a) Tí và Út đứng cách nhau 1,8 ô ở sân, ngoài vùng che → lính quát và đứng canh 10 000 ms; (b) cách nhau 2,3 ô → không quát; (c) Tí đứng sát 2 tù nền, không nhân vật chính nào khác trong 2 ô → không quát; (d) cùng tình huống (a) nhưng trong giờ cơm hoặc trong vùng lò rèn giờ búa → không quát.
31. **Mồi bằng giọng (5.8.3):** (a) V3 lần 2 cạnh gác hành lang VP → gác quát "Im!", quay mặt 1500 ms, **không rời chỗ**; (b) V3 lần 2 cạnh lính tuần → Đi xem; không thấy gì → trong 20 000 ms sau khi lính về lộ trình, V3 của bất kỳ ai tới lính đó chỉ gây "!" + quay mặt; (c) trong thời gian hồi đó Tí huýt sáo → lính vẫn đi xem điểm huýt.
32. **Luật tùy chọn:** với `voice.ts` mặc định, `rules.disperseIsOrder = false` và `rules.watchSpeaker = false`; bật từng khóa trong bản dev → hành vi đúng 5.8.17 (đứng sát sau 3 s quát → +15; nón lính bám người nói 10 s). Log chủ phòng có đủ trường ở 5.8.17.
33. **Trần an toàn:** điểm danh → trần V1 bất kể khoảng cách (nói V2 → `tetRed` + "Im!" +15); pháo liền đêm 30 → trần V3 + nhãn "Pháo liền — nói được", nói V3 cạnh lính → ngọn không đỏ (trạng thái pháo liền); mọi lúc khác với `voice.ts` mặc định trần hiển thị ≤ V2.
34. **Hồi quay mặt vì giọng & khóe mắt gác đứng (5.8.3 ý 4–5, sửa đợt 3–4):** (a) Hai Lò ở hành lang VP 10:00–11:00 (HUD "Hợp lệ"), cách gác hành lang 1 ô, thì thầm liên tục 20 s → gác quay mặt về Hai Lò **tối đa 3 lần**, hai lần quay liên tiếp cách nhau **≥ 9500 ms** (1500 ms quay + 8000 ms hồi); giữa các lần chỉ hiện "…", nón theo lịch xoay 90°/4000 ms. (b) Lặp lại (a), trong một lần gác đang quay về Hai Lò, Tí bắt đầu chui ô thoáng VP → bị thấy sau 300 ms (khóe mắt, +30 bắt quả tang). (c) Cùng tình huống, Hai Lò đặt nồi nước lá chặn đường nhìn → Tí chui không bị thấy. (d) Trong thời gian hồi 8 s, Tí huýt sáo trong 6 ô → gác vẫn quay/đi xem điểm huýt. (e) *(D1)* Gác hành lang VP đang xoay theo lịch, nón nhìn quay xa ô thoáng VP, không ai nói gì, Tí bắt đầu chui → bị thấy sau 300 ms (+30 bắt quả tang); vòng chấm 2 ô quanh `guardPoint` hiện trên thế giới, chuyển nét đứt khi có nồi nước lá che.
35. **Trao qua song (4.2, sửa đợt 3):** Tí trong buồng nam, Út ngoài cửa sổ song, đứng sát song hai bên → trao `file` 1500 ms thành công; trao `whetstone` (nặng) → nút xám; túi Út đầy → nút xám "Túi đầy"; thả E giữa chừng → đồ còn ở Tí. Lính tuần thấy lúc trao đồ cấm → +30.
36. **Đêm M1 (sửa đợt 3):** (a) `file` để ở chỗ giấu buồng nam lúc hết ngày 28 → giây 0 đêm M1 `file` ở túi Út; (b) không còn `file` nào → Út có `file_dull`, dũa 40 000 ms; dũa cùn chỉ trong pháo liền vẫn thành công nếu Hai Lò nhấc ngay; (c) Cảnh giác 0 lúc vào đêm → đúng 2 lính (`g_m1_san`, `g_m1_hl`); Cảnh giác 1 → thêm `g_m1_t1` từ giây 0 và hiện dòng cảnh báo; (d) Út đứng trên mái suốt 90 s, không dũa lệch nhịp → không lính nào thấy Út; (e) H3 = a với Út nhận → Út xuất hiện ở mái lúc giây 35.

**Tiêu chí vui (critic chấm, người thật):** (a) người chơi đơn muốn chơi tiếp ngày 29 · (b) hai người nói chuyện liên tục khi gần, tự hẹn ở chỗ che tiếng khi tách, cười khi một người bị bắt · (c) ≥ 1 khoảnh khắc "à ra thế" từ gõ tường · (d) người cầm Hai Lò thấy nặng lòng · (e) ≥ 1 lần tự hạ giọng không cần nhắc · (f) tiếng cười bị lính nghe thấy là chuyện vui, không thấy bị phạt oan · (g) nhắc tới đoạn hét trong pháo liền · (h) không ai đòi quay lại Discord.

**Bài thử giọng với người thật** (≥ 3 nhóm 2 người: tai nghe tốt + phòng yên / mic laptop + quạt hoặc TV / ≥ 1 người chưa từng chơi co-op có giọng; mỗi nhóm chơi ngày 28 ba lần; A/B "Lính nghe được" vs Thư thả, đảo thứ tự):

| # | Chứng minh | Ngưỡng đạt |
|---|---|---|
| V1 | Lính nghe làm game vui hơn | ≥ 2/3 nhóm chọn "Lính nghe được" cho lần sau |
| V2 | Tự hạ giọng | ≥ 3 lần "nín" mỗi lượt, ở cả hai người |
| V3 | Không oan | Báo nhầm ≤ 2 lần/10 phút; mỗi người kể ≤ 1 lần "oan" |
| V4 | Cười là vui | 0 lần trách nhau nghiêm túc |
| V5 | Không cô đơn | ≥ 60% thời gian trong tầm nghe; ≥ 2 lần tự hẹn mỗi ngày |
| V6 | Không mệt ở lượt 3 | Tỷ lệ dùng chữ, số lần tắt mic không tăng rõ; không ai tự bật Thư thả |
| V7 | Cảnh riêng có sức nặng | Người cầm Hai Lò thấy cô đơn/nặng lòng; người kia lo về khoảng lặng |
| V8 | Pháo liền là đỉnh | ≥ 2/3 nhóm tự nhắc đoạn hét hoặc đoạn nín |
| V9 | Không quay về Discord | 0 nhóm |
| V10 | An toàn tai | 0 lần "chói tai" |

**Quy tắc quyết định:** (a) trượt → làm lại nhịp ngày trước khi thêm nội dung. V1 hoặc V5 trượt → không thêm nội dung giọng; sửa phản hồi / tầm nghe / lịch phân khu rồi thử lại. V3, V4, (e), (f) hoặc (h) trượt → lần lượt: (1) ân hạn 2 s, V3 = N + 10 dB, "V3 chỉ !" cho 2 lần đầu mỗi giai đoạn; (2) thêm chỗ che tiếng; (3) Thư thả mặc định; (4) lùi bậc B. Không bỏ cơ chế khi chưa thử đủ 4 bước.

### M2 — Nội dung
**Nội dung:** đủ ngày 27–29 + đêm 30; 4 khu; 10 câu đố + 4 đố chữ/gõ; Khải đủ kỹ năng; kẻ chỉ điểm xoay vòng 3 × 2 manh mối; H1, H3 đủ 3 phương án, H5; đèn pha, Cai Hứa, thư ký, Bảy Thận, cổng phụ; 4 kết thúc + "Sự thật" đủ; online 3–4 người; điện thoại **chỉ chơi đơn** rút gọn (máy khách online đã cắt 2026-12-24, 3.2, §12). *(Sửa đợt 11)* Đường B đêm 28–29 (Út, mép mái có chỗ bám, đối chất có Út ở đêm 29) và lỗ rào đêm 30 (Tí gặp mạ ở ngõ chợ): chủ dự án giữ, làm ở M2. Giọng: bảng Cai Hứa & nghi phạm, cửa gỗ, bếp & pháo thưa, 8 câu nhanh, đề nghị Không mic, chỉ báo trực quan; bước thì thầm và luật "chụm đầu" chỉ nếu số liệu M1 cần. *(Sửa đợt 9, theo review 14.7)* **Chữ nói, preset "Cả phòng dùng chữ", phòng chờ có lò rèn** chỉ làm ở M2 nếu T-012 đợt 2 cho thấy cần; không thì chuyển M3, không tính là thiếu.
**Tiêu chí hoàn thành:**
1. Chơi đơn trọn ván 40–55 phút, đạt được cả 4 kết thúc bằng các đường đã thiết kế (QA có kịch bản cho từng kết thúc).
2. Mỗi câu đố hợp tác giải được bằng đổi nhân vật; mỗi nguyên liệu có bản dự phòng (thử: bị tịch thu → làm lại được).
3. Bẫy tin giả, H3 đúng/sai, Út nhận ra: mỗi đường bật/không bật `chi_diem_lo` đúng bảng 7.3 với cả 3 `chi_diem_id`.
4. Mỗi cờ trong 7.3 bật đúng điều kiện và được đọc đúng chỗ (QA đối chiếu từng hàng).
5. Đêm 30: 17 tràng pháo đúng lịch; báo động trước 0:00 → hoạt cảnh 5 s rồi KT4; báo động từ 0:00 → nhảy 0:14, thúng chờ `min(60, 585 − t)` giây (6.3); thúng vào 0:00, rời 0:15; đổi gác 0:05; phục kích chỉ ở `duong_ra == mai` *(sửa đợt 10)*.
6. Online 4 người: 2 người rớt và vào lại, chủ phòng rời → "Làm chủ phòng" tải điểm lưu giai đoạn, mất ≤ 140 s.
7. Ván 4 người thật: người biệt giam gõ được với góc gõ buồng nam và nghe tiếng ù.
8. Điện thoại Android Chrome: chơi đơn hết ngày 27. *(Sửa đợt 11: vế online đã cắt; bấm tạo hoặc vào phòng trên điện thoại → "Bản điện thoại hiện chỉ chơi đơn.")*
9. `npm run build` qua; 60 fps trên laptop yếu tham chiếu (TECH chốt máy).
10. *(Sửa đợt 11; sửa đợt 12)* Đường B (đêm 28 hoặc 29) và lỗ rào (đêm 30) chơi được bằng input thật, trong replay vàng **hoặc** trong ca bắt đầu từ điểm lưu của replay vàng (chỉ lệnh người chơi). Đối chất làm ở đêm 29 có Út ở cửa sổ ra đúng lời Út ở khung 5. Gặp mạ bật `nho_gui_tin` và đánh dấu thúng khi thúng chưa đánh dấu. 5 replay kết thúc **không** phụ thuộc hai tính năng: tắt từng cờ thì 5 replay vẫn ra đúng kết thúc (chỉ hash có thể đổi). Mỗi tính năng có công tắc khẩn: tắt cờ thì ván vẫn chạy trọn.

### M3 — Hoàn thiện
**Nội dung:** menu chính, cài đặt (âm lượng, độ nhạy mic, Nhấn để nói, chỉ báo trực quan, nón nhìn, đổi phím), lưu game đầy đủ (3 ô, chơi lại đêm 30), Sổ tay người tù, Ghi chú lịch sử (nguồn do `narrative-writer` kiểm chứng), trang Quyền riêng tư + màn đồng ý bật mic, dòng "x/y người nói bằng giọng", cân bằng (gồm ngưỡng giọng theo dữ liệu, trần nền ồn +6 dB), hiệu ứng, rà nội dung 12+.
**Tiêu chí hoàn thành:**
1. Đóng trình duyệt giữa ván, mở lại → tiếp tục từ điểm lưu giai đoạn gần nhất (đơn và online).
2. Mục tiêu cân bằng ở mục 8 đạt trên ≥ 5 lượt thử của người chưa chơi.
3. Màn đồng ý bật mic xuất hiện trước lần đầu mở mic; từ chối → Không mic.
4. Trang Quyền riêng tư có nguyên văn 5.8.15.
5. Mọi đố chữ, vè có dấu "đã rà 12+" trong `puzzles.ts`.
6. Không lỗi chặn ván trong 3 lượt chơi trọn liên tiếp của QA; `npm run build` qua.

---

## 14. Câu hỏi mở

1. **(Producer)** Lịch người thật cho bài thử giọng M1: ai, khi nào — phải chốt trước M1.
2. **(tech-lead)** Cú pháp cờ mic giả Chrome hiện hành; giọng tổng hợp có qua VAD không; có giữ được mã phòng khi đổi chủ phòng không; nơi lưu (localStorage hay IndexedDB).
3. **(tech-lead)** Kết quả spike giọng (AEC qua Web Audio, `autoGainControl: false`, lọc ồn nuốt thì thầm, chi phí dò tường) → quyết định M1b có làm được bậc A không.
4. ~~**(chủ dự án)** Ba đề xuất cắt của critic (mục 4 bản duyệt): (a) đường B ban đêm ngày 28–29; (b) lỗ rào phía chợ; (c) điện thoại làm máy khách online ở M2.~~ **Đã quyết (chủ dự án, 2026-12-24):** giữ (a) và (b), làm ở M2; cắt (c) khỏi M2 và v1. Luật ở spec M2 D26–D28, GDD sửa đợt 11. Còn mở: có mốc cứng ra mắt trước Tết không?
5. **(chủ dự án)** Tài khoản Cloudflare/VPS: ai đứng tên, ai trả phí (ước 0–6 USD/tháng).
6. **(chủ dự án)** Kênh bán và mô hình "chỉ chủ phòng mua"; bản web miễn phí dừng sau H3 ngày 28.
7. **(narrative-writer)** Chỉ còn một việc nhỏ: story §3.8.a ghi điều kiện "Tản ra" là "≥ 2 tù đứng trong 1 ô của nhau"; sửa theo 5.8.3 mới (≥ 2 **nhân vật chính** trong **≤ 2 ô**). *(Sửa đợt 11)* Chủ dự án giữ đường B: dùng lại nhánh "Út từ cửa sổ" ở khung 5 story §7.3.a, bỏ ghi chú "M2 luôn dùng câu này"; viết lời mới cho lỗ rào và đường B (spec M2 T-056 #8). Kiểm chứng lịch sử còn mở: story §14.
8. **(level-designer)** Các ghi chú bắt buộc ở 7.1, kèm bản đồ K1–K3 cho M1 và lộ trình tăng cường Cảnh giác 1–2. *(Sửa đợt 3)* Thêm cho đêm M1: lộ trình `R_dem30_m1_san` (điểm gần cửa sổ buồng nam 6 ô), vị trí `g_m1_hl` (cách cửa sắt buồng nam 2 ô), mái thấp cách mọi ô đi được của lính ≥ 4 ô; `guardPoint` của từng gác đứng (5.8.3 ý 5).
9. ~~**(game-designer, mở, phải xong trước M2; critic 8.5)** Sáu mục không chặn còn lại~~ — **Đã đóng (v1.5, chốt trước M2):**
   - ~~(a) Tỷ lệ KT5 mong muốn khi chơi đơn lần đầu:~~ **KT5 ~15–20%, KT4 ≤ 10%, thoát ≥ 70%**, kèm đòn bẩy `aiConfessBelow` (sửa đợt 6 E1, §8).
   - ~~(b) 7.3 `so_phan_so`:~~ chốt **"tính lúc kết"** khớp 7.5 (§7.3).
   - ~~(c) Báo động trước nửa đêm ≈ KT4:~~ ~~**không phải luật cứng**, KT4 tự xảy ra; ràng buộc quãng đường > 60 s cho `level-designer` (sửa đợt 6 E3, §6.3, §7.5).~~ *(Thay ở sửa đợt 9: ràng buộc quãng đường không đạt được; thúng chỉ vào lúc 0:00, nên báo động trước 0:00 là KT4, §6.3.)*
   - ~~(d) Đưa thư ở buổi thăm:~~ **bất kỳ thành viên nào** ở ô song phòng thăm đều **đưa** được (buổi thăm chỉ có chiều đưa); lính thấy hành động đưa `letter_written`/đồ cấm qua song → **bắt quả tang `+30` Nghi ngờ + ngắt, không tịch thu**; `banh_tet` hợp lệ không phạt (sửa đợt 6 E2, §4.3, §5.2.2, §5.3).
   - ~~(e) Hai Lò ở hành lang VP:~~ chốt **chỉ ngày 28–29**; ngày 27 không đưa trà, P3 sớm nhất ngày 28 (sửa đợt 6 E4, §4.2, §5.2.2).
   - ~~(f) Ghi chú H1 chơi đơn:~~ `gan_bo[người dẫn]` ở H1 **thường là 40**, nên gần như không AI nào bị thuyết phục (ngoại lệ: Khải đã Che chở → 50). Nhãn phiếu "theo bạn" tách khỏi chế độ di chuyển; ban đêm AI mặc định **Chờ** (sửa đợt 6 R1, §5.7, §5.9.6, §5.9.7).
- ~~`(pixel-artist, sửa đợt 3)` Đèn dầu:~~ đã đóng ở đợt 4 (`art-style.md` §7 dòng 214–230 đã khớp 4 trạng thái và bỏ ví dụ sai ở trạng thái 2).

**Đã đóng (sửa đợt 2):**
- ~~Lời còn thiếu trong story~~ (câu đố gõ thứ 2 ở hầm: story §10.5 "Khói lên"; "Tản ra!": §3.8.a; rọi đèn: §3.8.b; câu mẫu hiệu chỉnh: §12.2; lính rơm: §12.2.a). ~~H5 "giữa hai tràng"~~: story §8 đã sửa thành 23:55 không pháo, khớp 6.3.
- ~~Xưng hô bong bóng khuynh hướng AI~~ (story §16.5): designer xác nhận Tí "Con" · Hai Lò "Tau" · Khải "Tôi" · Út "Tui", đã ghi ở 5.7.
- ~~(design-critic) "Tản ra" có đủ căng không~~: critic đã trả lời (bản duyệt 3.3). Chốt ở 5.8.3 (điều kiện) và 5.8.17 (hai luật tùy chọn mặc định tắt, số đo T1–T5, quy tắc bật).

---

## 15. Sửa sau duyệt v1 (`studio/reviews/gdd-vuot-nguc-giao-thua.md`)

- **B1 (`§13`):** thêm bảng trạng thái đầu `m1_start` (đầy đủ `gan_bo`, H1=b bỏ qua khóa báo cáo, 6 từ gõ, túi/chỗ giấu, 1 nghi phạm, online 2 máy), dòng thời gian riêng 90 s cho `night30_m1`, chốt nội dung ngày 28 trong M1, luật chống kẹt (`file_dull` + kết thúc "Sự thật" mini khi lỡ P3), và tách chính thức cổng **M1a → M1b**.
- **B2 (`§5.3, §5.7, §5.8.3`):** H3 áp dụng luật "lúc phải im" khi Cai Hứa trong tầm nghe (M1 dùng bảng lính), vá 5 lỗ phiếu (nhiều phiếu nhất, vắng khi biệt giam/bị bắt, đồng hồ dừng khi 20 s chờ, mọi người bỏ phiếu b −15, luật phá hòa theo gắn bó + bốc que diêm theo seed, sửa câu xếp chỗ H3, bổ sung H3 c −5 vào bảng gắn bó).
- **B3 (`§5.1, §5.3`):** hợp nhất thang tiếng động hành động `N0–N3` và giọng `V0–V3` thành một bảng người nghe duy nhất theo **ô** (`enemies.ts → ears`); tù nền và hành động hợp lệ không gây phản ứng; thêm bảng lộ trình tăng cường T1/T2 cho Cảnh giác 1–2.
- **B4 (`§5.8.3, §13`):** thêm công thức `safeCeiling`, làm rõ V1 ở khu hợp lệ không kéo tụt trần, chặn trần hiển thị ở V2 trên đèn dầu, sửa tiêu chí 13 và chiều truyền byte của tiêu chí 19.
- **B5 (`§5.1`):** chốt đếm tường đá theo **bức tường** liên tiếp trên tia (không đếm mỗi ô), thống nhất TECH.md theo GDD.
- **B6 (`§0, §9, §11`):** chốt lớp UI ×2 (`960×540`) với ô chữ cao 18 px (`9 px` nội, phóng chẵn ×2/×4), thêm chỉ báo **`Khu của bạn`** trên HUD cạnh đồng hồ, đồng bộ bảng màu **32 màu**, ngân sách hoạt ảnh và đính chính §12.

### Sửa đợt 2 (Claude)

**Rà lại B1–B6 của v1.1: phần lớn đúng, đã sửa các chỗ sau.**
- **B1 (§13):**
  - Đồng hồ `night30_m1` ghi "0,4 giờ/s" là sai: 15 s sẽ thành 6 giờ truyện. Chốt lại theo từng đoạn: 3 s/phút (23:40–23:50), 1 s/phút (Lặng 23:50–23:55, rồi nhảy 0:00), 5 s/phút (pháo liền), 1 s/phút (0:10–0:15). Lặng chuyển về 23:50–23:55 cho khớp 6.3 và story §8.
  - Thêm cho đêm M1: vị trí đầu đêm (Út ngoài song, Tí và Hai Lò trong buồng); song chỉ còn 1 thanh phải dũa; dũa trong tràng lẻ được cộng dồn (ngân sách 58 s ≥ 48 s); điều kiện thành công; báo động → "Sự thật" mini; luật "qua cửa sổ đã nhấc song không cần Leo"; kiểm dũa cùn lúc bắt đầu đêm.
  - Bản v1.1 cắt bếp khỏi M1 ("hành lang VP và văn phòng của K3"), trong khi P3 cần nồi nước lá và sáp, P5 cần bánh tét. Sửa: K3 trừ trạm xá.
  - P5 cần Khải soạn thư, nhưng M1 Khải chỉ là AI. Thêm vật cốt truyện `p5_note` (5.4) và cho Hai Lò mang sẵn trong `m1_start`.
  - Phân công online ghi "Xưởng hoặc theo bảng tùy chế độ" (mơ hồ). Chốt theo luật ván 2 người: cả hai ở Xưởng. Chơi đơn M1 chọn nhân vật chính trong Tí / Hai Lò / Út.
  - Khuynh hướng "b" của AI Khải ở H3 M1 quy về c.
- **B2 (§5.7):**
  - Câu xếp chỗ "luôn có ≥ 1 cặp cách ≥ 3 ô" quá yếu khi có 3–4 người. Sửa thành **mọi cặp** cách ≥ 3 ô.
  - Người nhận tội ở H3 a khi chơi đơn: chỉ ưu tiên nhân vật chính nếu nhân vật chính đã chọn a. Trước đó có thể bắt nhân vật chính nhận tội dù đã bỏ phiếu c.
- **B3 (§5.1, §6.1):**
  - Bảng 6.1 vẫn giữ tầm nghe cũ theo px. Gác đứng N1 96 px mâu thuẫn với 2 ô mới, Cai Hứa 80 px cũng vậy. Đã quy về bảng `ears` 5.1.
  - Lính tuần N1 đổi "—" → 2 ô cho khớp thứ tự độ to V1 < N1. Rón rén vì vậy có tác dụng với lính tuần ban đêm.
- **B4 (§5.8.3):**
  - Viết lại công thức có ký hiệu `Leff`. "Lúc phải im… thường tối đa V1" không đo được, nên chốt: điểm danh và khám → trần V1 cố định; H3 → tính theo Cai Hứa.
  - Có ngoại lệ pháo liền (trần V3) nhưng v1.1 lại ghi `safeCeiling ∈ {0,1,2}`, tự mâu thuẫn. Nay ghi rõ đó là ngoại lệ duy nhất.
  - Thêm biên `ceiling.marginTiles = 0,5`. Trả lời câu hỏi "nhà ăn và nghi phạm".
  - Luật 5.8.1 #5 thêm H3.
  - Thêm tiêu chí 33.
- **B5 (§5.8.4, §7.1):**
  - v1.1 ở 5.1 dẫn chiếu "đếm theo bức tường, 5.8.4", nhưng 5.8.4 không có định nghĩa. Đã viết định nghĩa (đoạn ô tường liên tiếp trên tia Bresenham = 1 bức) vào 5.8.4.
  - Thêm ghi chú "tường 1 ô va chạm" cho level designer ở 7.1.
- **B6 (§9, §11, §12):**
  - §9 chưa nói lớp chữ 960×540, phông "Mực 18", và chữ gắn thế giới nằm ở lớp nào. Đã bổ sung.
  - Trang thử 134 ký tự chuyển thành tiêu chí của **T-001** (critic yêu cầu, v1.1 vẫn ghi "trước M1").
  - "Đính chính §12" bị đặt nhầm ở §11 và câu gây hiểu lầm ở §12 vẫn còn. Đã viết lại câu ở §12 và xóa dòng đính chính.
- **Cũng sửa:** câu thẻ của Tí ở 4.3 (critic 2.4). Thêm vào 7.1 ghi chú điểm nhìn dấu hiệu 2 và lộ trình tăng cường.

**Mục bị sót, đã làm:**
- **(a) Tản ra (5.8.3):** điều kiện chính xác: ≥ 2 **nhân vật chính** trong **≤ 2 ô** (= `prox.fullTiles`); tù nền và nghi phạm không tính; gần điểm Đi xem hoặc trong nón nhìn; ngoài vùng che; ngoài giờ cơm. Thêm tiêu chí 30.
- **(b) "Huýt sáo miễn phí" (5.8.3, 4.2, 6.1):** luôn bật hai giới hạn.
  - (1) Gác đứng, thư ký, nghi phạm **không rời chỗ vì giọng**, chỉ quát "Im!" và quay mặt 1500 ms.
  - (2) Hồi "Đi xem do giọng" **20 s mỗi lính**.
  - Lý do: P1, P2, P3, P8 dựa vào gác đứng. Một tiếng hét không được thay nồi nước lá hay Huýt sáo (trụ 1).
  - Mồi lính tuần bằng giọng vẫn còn, là chiến thuật hợp tác, nhưng thưa hơn và lộ người. Bảng so sánh với Huýt sáo nằm ở 5.8.3.
  - Không dùng Nghi ngờ làm cái giá, để giữ "giọng không phạt trực tiếp".
  - Câu "hồi Đi xem do giọng" mà v1.1 đã dẫn ở 4.2 trước đây không có định nghĩa, nay đã có. Thêm tiêu chí 31.
- **(c) `voice.ts` (5.8.13) + mục mới 5.8.17:**
  - Thêm các khóa: `rules.disperseIsOrder = false`, `rules.watchSpeaker = false` kèm tham số; các khóa Tản ra, trần, mồi giọng, số đo.
  - 5.8.17 định nghĩa hai luật tùy chọn, trường log của chủ phòng, cách tính chính xác T1–T5 (lượt, ngưỡng, "trượt" = ≥ 2/3 nhóm) và quy tắc bật: V4 trượt thì không bật gì; T4 trượt thì bật `watchSpeaker` trước; T1–T3 trượt thì bật `disperseIsOrder`; mỗi vòng đổi một biến. Thêm tiêu chí 32.
- **(d) Xưng hô bong bóng Hội ý:** v1.1 đã đúng (5.7: Con / Tau / Tôi / Tui, khớp story §12.2.b). Giữ nguyên, đóng câu hỏi story §16.5.
- **(e) Đánh dấu [Đề xuất cắt — chờ chủ dự án]:**
  - Đường B (5.5 đã có, thêm ở 7.2, 7.4).
  - Lỗ rào phía chợ (5.5 đã có, thêm ở 4.3, 6.3, 7.1, 7.3).
  - Điện thoại làm máy khách online (3.2, 5.9.1, M2 nội dung + tiêu chí 8).
  - Tổng hợp ở §12 và câu hỏi 14.4.
- **(f) §14:** đóng câu 7 cũ (lời đã có trong story), câu 9 (critic đã trả lời), và xưng hô. Câu 4 gộp thành quyết định 3 đề xuất cắt. Câu 7 mới chỉ còn việc sửa story §3.8.a theo điều kiện Tản ra mới.

**Quyết định B4 (trần hiển thị) — bản đợt 2, giữ nguyên ở đợt 3:** **giữ chặn ở V2**, chỉ pháo liền mới hiện V3. Lý do đầy đủ ở 5.8.3, gồm 5 ý: V3 là mức duy nhất có hậu quả bậc thang nên báo sai rất đắt; người chơi không mất gì vì V2 đã đủ để nói với người trong 2 ô; giữ tiếng hét cho riêng pháo liền; chặn ở hiển thị không đổi luật; và có khóa `ceiling.maxShownStrongMask` để mở lại nếu số liệu cho thấy người chơi không tin đèn.

### Sửa đợt 3 (theo bản duyệt mục 8, C1–C4, và ghi chú art của Producer)

Số dòng tính theo file sau khi sửa (v1.3). Mọi đoạn mới đều có nhãn "(sửa đợt 3)" để tìm nhanh.

- **Đầu tài liệu:** dòng 1 (v1.2 → v1.3), dòng 4 (thêm câu "v1.3 = sửa đợt 3").
- **C1, trao đồ qua song + dũa tới tay Út:**
  - Dòng 137–144 (4.2, mới): luật **Trao đồ qua song sắt**. Ở mọi ô song/cửa sắt; hai bên chạm mép song, tâm–tâm ≤ 32 px, đúng 1 đoạn song; giữ E 1500 ms; tiếng N1; ai cũng trao, AI chỉ khi ping; đồ nặng không qua, `banh_tet` và vật cốt truyện qua được; người nhận cần ô trống; trao đồ cấm = bắt quả tang. Dùng cho cả M1 và bản đầy đủ.
  - Dòng 1055: đêm M1 thêm Khải (AI, Chờ) trong buồng, "mái thấp".
  - Dòng 1056–1059 (mới): **chuyển `file` tự động vào túi Út** đầu `night30_m1` nếu nhóm còn `file` ở bất kỳ đâu (kể cả trong bánh tét); túi Út đầy thì đồ thứ hai về chỗ giấu buồng nữ; không còn thì `file_dull`. Luật trao qua song vẫn bật trong đêm M1.
  - Dòng 1114: tiêu chí QA mới **35** (trao qua song). Dòng 1115 (36a, 36b): kiểm chuyển dũa và dũa cùn.
- **C2, đối thủ đêm M1:**
  - Dòng 1060–1067 (mới): chỉ tải K1, mái thấp thuộc K1; không đèn pha, Cai Hứa, nghi phạm. Bảng 3 lính: `g_m1_san` (tuần sân trong, gần cửa sổ nhất 6 ô), `g_m1_hl` (gác hành lang, cách cửa sắt buồng nam 2 ô, `guardPoint` = cửa sắt), `g_m1_t1` (chỉ khi Cảnh giác 1, có mặt từ giây 0, +10% tốc). **Không ai nhìn thấy mái thấp** (mọi ô mái cách ô đi được của lính ≥ 4 ô > 48 px); mối đe dọa trên mái chỉ qua tiếng; lính không vào buồng khóa.
  - Dòng 537 (5.8.3, Đêm 30): luật đuổi chỉ cho lính tuần và Cai Hứa; gác đứng vẫn "Im!" tại chỗ; người nói ở chỗ không tới được (mái, buồng khóa) → lính tới ô gần nhất, nhìn 5000 ms, không bắt, không Cảnh giác.
  - Dòng 1115 (36c, 36d): tiêu chí số lính và "không ai thấy Út trên mái". Dòng 1170: việc cho `level-designer`.
- **C3, hồi quay mặt vì giọng + huýt sáo:**
  - Dòng 532–534 (5.8.3 ý 4, mới): `react.postTurnCooldownMs = 8000` cho **mọi** người nghe có phản ứng tại chỗ (gác đứng, thư ký, nghi phạm, lính rơm, lính tuần khi phản ứng tại chỗ). Trong hồi: chỉ bong bóng, không khựng, nón không xoay, gác đứng giữ lịch xoay. Bộ đếm Đi xem, phạt lúc phải im, luật đuổi đêm 30 vẫn chạy; Huýt sáo và tiếng động không bị chặn.
  - Dòng 535 (5.8.3 ý 5, mới): **khóe mắt** của gác đứng, 2 ô quanh `guardPoint` (`react.peripheralTiles = 2`). Lý do: hồi 8 s vẫn để lại một lần quay 1500 ms mỗi 9,5 s, đủ cho Tí chui 1000 ms, nên chỉ có hồi thì lỗ P3 (critic 8.3) chưa kín. Khải Ăn nói và Huýt sáo không bị khóe mắt.
  - Dòng 530: bảng so sánh Huýt sáo / giọng thêm hàng "Mở cửa sổ ở điểm canh".
  - Dòng 693: `voice.ts` thêm `react.postTurnCooldownMs`, `react.peripheralTiles`. Dòng 810 (6.1 `guard_post`): dẫn chiếu hồi + khóe mắt.
  - Dòng 1113: tiêu chí QA mới **34** (thì thầm liên tục cạnh gác hành lang VP → tối đa 3 lần quay trong 20 s, cách nhau ≥ 9500 ms; Tí chui lúc gác quay vẫn bị thấy; nồi nước lá thì không; huýt sáo không bị hồi chặn). Dòng 1106: thêm 13 và 34 vào danh sách tự động.
  - Dòng 119 (4.2): **điểm huýt = ô Tí đứng lúc bấm Q**. Lính đi tới ô đó, không bám Tí; Tí có ~1,6 s để rời đi. Huýt sáo **không qua tường đá**, song ×0,5, giờ ngủ ×1,5. Dòng 189 (5.1): câu tương ứng.
- **C4, trần thật / trần hiển thị / màu đèn:**
  - Dòng 544–550 (5.8.3, viết lại): `safeRaw` tính trên **V0–V3**; `safeShown = min(safeRaw, capShown)`; `capShown` lấy **khóa đầu tiên khớp**: `maxShownFireworks` → `maxShownStrongMask` (khi `che ≥ 2`, thay hẳn `maxShown`) → `maxShown`. Gửi cả hai trong 1 byte (2 + 2 bit).
  - Dòng 551–559 (mới): bảng **4 trạng thái đèn** với điều kiện chính xác, ưu tiên nguy > pháo liền > vàng mai > thường (khớp art-style §7). Định nghĩa "vượt trần hiển thị nhưng vẫn an toàn" = `safeShown < L ≤ safeRaw` = `an_toàn(L)` đúng = không người nghe nào phản ứng (ngoại lệ "…" V1 khu hợp lệ). Ghi rõ biên 0,5 ô làm đỏ bật sớm (chủ ý thận trọng).
  - Dòng 560–566: các trường hợp tính `safeRaw` (xét tới V3; điểm danh `safeRaw = V1`; pháo liền `safeRaw = safeShown = V3`); `safeCeiling` ở chỗ khác = `safeShown`.
  - Dòng 569, 573: tiêu đề lý do chặn V2 đổi thành `safeShown`; lý do 4 thêm "ngọn `maiGold`, không đỏ"; lý do 5 ghi vì sao chỉ đổi dữ liệu.
  - Dòng 487–489: bảng mức V bỏ "ngọn bùng đỏ"; màu ngọn theo trạng thái an toàn.
  - Dòng 694–695: `voice.ts` hàng Trần an toàn ghi thứ tự khóa; hàng mới `lamp.*`.
  - Dòng 970 (§9) và 1012 (§11): đèn dầu 4 trạng thái, vòng ngoài {0, 1, 2, 3}.
  - Dòng 1092: tiêu chí **13** viết lại (V3 ở lò rèn → `maiGold`, lính không phản ứng; V2 cách lính 2 ô chỗ trống → `tetRed`; bật `maxShownStrongMask = 3` không đổi code). Dòng 1112: tiêu chí **33** thêm màu.
  - Dòng 1178: ghi chú cho `pixel-artist` (một dòng art-style còn ghi "V3 ngọn bùng đỏ").
- **Ghi chú art từ Producer:**
  - Dòng 966 (§9): chỉ báo khu dùng **hình + chữ + màu** (tròn tích / tam giác "!" / bát giác "X").
  - Dòng 1011 (§11, mới): sprite **3 hướng vẽ** (xuống, lên, ngang lật gương); chéo dùng ngang. Hoạt ảnh kỹ năng M1 vẽ 1 hướng (Tí chui, Hai Lò đẩy: ngang; Út dũa: xuống); nhấc, huýt sáo, mở khóa, leo ở M1 dùng idle + thanh tiến độ, art ở M2. GDD chưa từng ghi "4 hướng" cho sprite (3.1 "8 hướng" là di chuyển); nay ghi rõ để khỏi hiểu nhầm.
- **Không chặn, đã làm cho M1:**
  - Dòng 1070, 1072, 1074: dũa cùn ở M1 = **40 000 ms** (`night30.m1FileDullMs`), trường hợp gắt nhất 44/50 s, dư 6 s; ngưỡng hạ tiếp 35 000 nếu M1a đo > 1/3 hết giờ. Bản đầy đủ giữ 45 000.
  - Dòng 1037–1040: **hậu quả H3 trong M1**. a → người nhận tội ở hầm tới giây 35 của đêm M1, gác hành lang đứng sát cửa buồng nam 35 s đầu; c → đêm bắt đầu ở Cảnh giác 1 (thêm `g_m1_t1`, một lần dũa lệch nhịp là báo động) kèm cảnh báo HUD. a đổi thời gian/người, c đổi biên sai.
  - Dòng 1037: **mượn Khải ở M1** = di chuyển, giọng/chữ/ping, hành động chung, bỏ phiếu; không kỹ năng nào.
  - Dòng 1071: ghi cho critic: P3, P4, W3 không đổi gì trong đêm M1.
  - Dòng 1115 (36e): kiểm H3 = a với Út.
- **Còn mở, đã đưa vào §14:** §14 mục 9 (dòng 1177–1183 ở v1.6) là sáu mục trước M2 (KT5 khi chơi đơn, `so_phan_so` "lúc kết", báo động trước nửa đêm ≈ KT4, đưa thư ở buổi thăm, Hai Lò ở hành lang VP, H1 khi chơi đơn).

### Sửa đợt 4 (theo điều kiện D1 của bản duyệt mục 9, spec T-004, T-003b, và câu hỏi T-002)

- **D1 (khóe mắt gác đứng, `5.8.3 ý 5`, `6.1`, `13 #34e`, `art-style.md §5.1`):** bỏ điều kiện "trong lúc gác quay mặt vì giọng"; gác đứng luôn thấy mọi việc cấm đang diễn ra trong `react.peripheralTiles = 2` ô quanh `guardPoint` khi có đường nhìn thẳng, **bất kể hướng nón**, thời gian phát hiện **300 ms** (nửa gần); hiện vòng chấm mờ 2 ô quanh `guardPoint` (nét đứt khi bị chặn hoặc gác rời chỗ). Bổ sung tiêu chí **34e** và đưa `35, 36` vào tiêu chí tự động **27** (critic 9.3).
- **Từ spec T-004 (`5.9.3`, `§9`):** ghi rõ nhân vật vừa bị người chơi rời chuyển sang AI **Chờ** tại chỗ; thêm **Vạch thể lực chạy** (`12×1 px` dưới chân nhân vật đang cầm, chỉ hiện khi `< 2000 ms` hoặc đang khóa).
- **Từ T-003b (`5.5`, `§11`):** chốt âm sắc gõ tường: Tí = gỗ (`sfx-knock_wood`), Hai Lò = bát sành (`sfx-knock_bowl`), Khải = đá (`sfx-knock_stone`), Út = sắt (`sfx-knock_iron`), Ông Cả = hầm (`sfx-knock_cellar`).
- **Trả lời 3 câu hỏi của `level-designer` (`5.4`, `§13`):**
  - (a) Chốt bí mật `+1 scrap_iron` dự phòng ở góc tây-bắc sân sau `(2,1)` (chỉ Tí chui `vent_nam` lấy được).
  - (b) Chốt thông số `g_m1_san`: gần cửa sổ nhất `6 ô`, vòng `37,6 s` (94 ô), xa nhất `27,5 ô` (khớp `m1-k1-k3.md`).
  - (c) Chốt khi `H3 = a` trong 35 s đầu đêm M1: `g_m1_hl` đứng sát cửa buồng nam và áp dụng luật "lúc phải im" với buồng nam (V2 +15 / V3 +25).

### Sửa đợt 5 (`game-designer`, v1.5 — chốt 6 mục không chặn trước M2 ở §14 mục 9)

- **(a) Tỷ lệ KT5 chơi đơn lần đầu (`§8`):** ~~chốt kỳ vọng ~25–35%~~ *(thay ở đợt 6, E1)*, đường chính vẫn qua được không kẹt cứng nhờ đối chất ngày 29 hoặc cổng phụ.
- **(b) `so_phan_so` (`§7.3`):** đổi `"tính lúc 0:15"` thành **`"tính lúc kết"`** để khớp §7.5.
- **(c) Báo động trước nửa đêm ≈ KT4 (`§6.3`, `§7.5`):** ghi rõ đây là **chủ ý thiết kế** (áp lực giữ nhịp pháo lẻ trước 0:00). *(Làm rõ ở đợt 6, E3: không phải luật cứng.)*
- **(d) Đưa thư ở buổi thăm (`§4.3`, `§5.2.2`, `§5.3`):** chốt bất kỳ thành viên nào đứng ở ô song phòng thăm đều ~~đưa/nhận~~ đưa được; lính thấy hành động đưa `letter_written`/đồ cấm qua song → bắt quả tang `+30` Nghi ngờ + ngắt (`banh_tet` hợp lệ không phạt). *(Bổ sung ở đợt 6, E2: không tịch thu.)*
- **(e) Hai Lò ở hành lang VP (`§4.2`, `§5.2.2`):** ~~chốt "Mọi ngày (27–29)" khớp §4.2~~ *(thay ở đợt 6, E4: chỉ 28–29)* (ngày 28–29 thư ký đi họp nên văn phòng trống).
- **(f) Ghi chú H1 chơi đơn (`§5.7`, `§5.9.6`):** ở H1 ~~`gan_bo = 40`~~ `gan_bo` thường là 40 (< 50/60) nên AI gần như không đổi phiếu "theo bạn"; ~~ngoài Hội ý, nhân vật AI không bao giờ tự bật chế độ `Theo` bạn~~ *(hoàn lại ở đợt 6, R1: câu tự mâu thuẫn, gộp nhầm nhãn phiếu với chế độ di chuyển)*, người chơi chủ động điều phối bằng **R (Theo/Chờ)** hoặc **đổi người (1–4)**.

### Sửa đợt 6 (`game-designer`, v1.6, T-023 — theo bản duyệt mục 12: R1, E1–E4)

Số dòng là số dòng ở v1.6.
- **R1 (hoàn lại "AI không bao giờ tự Theo"):**
  - Dòng 450 (§5.7): viết lại ghi chú H1. `gan_bo[người dẫn]` **thường là 40**, nên gần như không AI nào bị thuyết phục. Ngoại lệ: Khải dẫn và đã Che chở 1 lần trong sáng 27 thì được 50, đủ ngưỡng, AI sẽ đổi phiếu. Tí cần 2 lần Che chở; Hai Lò và Út luôn là 40. Nhãn "theo bạn" chỉ là chữ trên bong bóng phiếu, **tách khỏi** chế độ di chuyển `Theo`. Bỏ câu "AI không bao giờ tự bật chế độ `Theo`".
  - Dòng 789 (§5.9.6): bỏ câu tự mâu thuẫn. Chế độ AI chỉ ghi ở **một nguồn** là bảng 5.9.7.
  - Dòng 796–797 (bảng 5.9.7): **chốt ban đêm mặc định `Chờ`** (khớp code `wait`). `Theo` chỉ bật khi người chơi bấm R. `Chờ` là mặc định đầu mỗi đêm và khi nhân vật vừa bị người chơi rời. Dòng 800: lý do (đầu đêm ở buồng là nơi hợp lệ; Theo mặc định sẽ kéo cả đoàn ra nơi cấm; trụ 1).
  - Dòng 1183 (§14 mục 9f) và 1314 (§15 đợt 5 mục f): gạch phần sai, dẫn về đợt 6.
- **E1 (mục tiêu cân bằng cộng lại được):**
  - Dòng 957–959 (§8): **KT5 ~15–20%, KT4 ≤ 10%, thoát ≥ 70%** (KT1 ≤ 15% nằm trong phần thoát). Đã phân tích vì sao KT5 dễ vượt: AI Hai Lò cần đủ 2 lần Trò chuyện trước 17:30 ngày 28 mới không khai. Đã liệt kê ba đòn bẩy theo thứ tự thử: `aiConfessBelow` 50 → 45, độ dễ thấy 2 dấu hiệu, câu báo trước tối 27. Không đổi luật KT5.
  - Dòng 151 (§4.3), 902 (§7.3): ngưỡng khai của AI gọi tên là hằng số dữ liệu `aiConfessBelow` (mặc định 50).
  - Dòng 1178 (§14 mục 9a): cập nhật số.
- **E2 (bị thấy khi đưa thư):**
  - Dòng 150 (§4.3), 248 (§5.2.2): +30 Nghi ngờ, ngắt, giữ tiến độ, **không tịch thu**. Thư vẫn ở túi người đưa, đưa lại được trong lượt còn giờ hoặc ở lượt người khác. Thư giấu trong `banh_tet` đi theo luật `banh_tet` hợp lệ (hệ quả của luật có sẵn, không thêm luật). Buổi thăm **chỉ có chiều đưa**; bỏ chữ "nhận" (đáp lại của P5 là W4, 6:00 ngày 29 ở cổng bếp).
  - Dòng 271 (§5.3): bắt quả tang **không tịch thu đồ**; tịch thu chỉ xảy ra khi bị khám.
  - Dòng 1181 (§14 mục 9d), 1312: cập nhật.
- **E3 (báo động trước 0:00):** dòng 847 (§6.3): **không cài luật cứng**, KT4 tự xảy ra. Thêm ràng buộc cho `level-designer`: từ vị trí đầu đêm 30 của bất kỳ ai, đường ngắn nhất tới thúng (kể cả thao tác bắt buộc, không tính dũa, ở tốc độ chạy) phải mất **> 60 s**. Dòng 933 (§7.5 KT4): đổi chữ "gồm" thành "thường dẫn tới, không phải luật cứng". Dòng 1180, 1311: cập nhật.
- **E4 (Hai Lò ở hành lang VP):** dòng 120 (§4.2), 249 (§5.2.2): hợp lệ **chỉ ngày 28–29**. Ngày 27 không đưa trà (Hai Lò ở xưởng theo 5.2.1), nên P3 sớm nhất vẫn là ngày 28, khớp bảng câu đố dòng 359 và 6.2 (ngày 27 không có thư ký). Dòng 1182, 1313: cập nhật.
- **Dẫn chiếu:** dòng 1295 (§15 đợt 3) "dòng 1171–1177" đổi thành "§14 mục 9". Tiêu đề và dòng 4: lên v1.6.
- **Không đổi:** luật M1a, T-012, ba đề xuất cắt (vẫn chờ chủ dự án). Lệch xưng hô/H2–H4/§14 lịch sử trong `story.md` là việc của `narrative-writer` (R2, XS).

### Sửa đợt 7 (`game-designer`, T-030 G1 — QA `docs/qa/T-017-T-024.md`)
- **G1 (nhịp bước trùng từ "Ai"):** §5.5 thêm mục **Nhịp bước**: luật 4–6 tiếng, 2 chu kỳ (số ms hiện hành: xem dòng dưới và bảng §5.5). Tư Kéo đổi từ `···` (= "Ai") thành `··· ···` 180/180/450/180/180 (`puzzles.ts` `W3_STORY`; số cũ đợt này đã thay ở dòng dưới). Nhịp của Đồ Lương (story "dài, ngắn" = "Đợi") và Năm Cười ("ngắn, ngắn, dài" = "Đâu") cũng trùng từ → đã chốt nhịp mới cho M2.
- **Nghe được bằng tai (T-012/T-030):** khoảng 90/220 ms trong từ ngắn hơn tiếng ngân mẫu dài (~0,48 s) nên chồng tiếng. `KNOCK_PLAYBACK` đổi 90/220/900/1800 → **300/650/1200/2400** (bảng "Nhịp phát lại" ở §5.5). Nhịp bước Tư Kéo 60/60/240/60/60 → **180/180/450/180/180**; luật nhịp bước: bước 150–220 ms, nghỉ chu kỳ 450–650 ms, tiếng dài chỉ ở cuối chu kỳ; Đồ Lương [M2] → `·· ··` 150/520/150, Năm Cười [M2] → `··— ··—` 200/200/650/200/200. Ngưỡng nhập của người chơi (`KNOCK_TIMING`) không đổi.
- **Dọn số cũ + gõ theo nhân vật:** dòng G1 bỏ số nhịp cũ (chỉ còn 180/180/450/180/180; số cũ chỉ còn ở dòng lịch sử "đổi … →" ngay trên); §5.5 thêm luật trạng thái nhấn gõ lưu riêng từng nhân vật (cho online).

### Sửa đợt 8 (`game-designer`, v1.7 — khi rà spec M2 `docs/design/M2-noi-dung-day-du.md`)
- **KT5 (§7.5, bảng kết thúc, dòng 1):** §6.3 nói KT5 xảy ra **vì** cảnh phục kích (người đầu tiên xuống dây móc), còn dòng KT5 ở §7.5 chỉ ghi công thức cờ. Đọc từ trên xuống lúc 0:15, công thức vẫn đúng khi `duong_ra == mai` mà không ai xuống dây (ví dụ một người lên đỉnh mái xưởng rồi cả nhóm quay ra cổng phụ) → ra KT5 dù không có phục kích. Hai mục mâu thuẫn ở ca biên này. Chốt theo §6.3: KT5 **chỉ** khi cảnh phục kích đã kích hoạt; không có phục kích thì xét tiếp KT4/KT1/KT2. Không đổi luật nào khác. Spec M2 quyết định D8.
- Không đổi số liệu, không đổi ba đề xuất cắt (vẫn chờ chủ dự án).

### Sửa đợt 9 (`game-designer`, v1.8 — theo bản duyệt spec M2, `studio/reviews/gdd-vuot-nguc-giao-thua.md` mục 14)
Spec M2 tương ứng: `docs/design/M2-noi-dung-day-du.md` D5, D10, D11, D15, D17–D23, Phụ lục B.
- **E3 → thúng chỉ vào lúc 0:00 (§6.3, §7.1, §7.5, §14 mục 9c; phương án (A) của review 14.3).**
  - *Vì sao:* ràng buộc "> 60 s từ vị trí đầu đêm tới thúng" của sửa đợt 6 không đạt được. Lưới 80×39 đã khóa; T-033 đo thật (không tính dũa): cả nhóm qua mái ≈ 26 s, Út ≈ 30–34 s, nhỏ nhất 12,9 s. Muốn > 60 s phải thêm ≈ 235 ô đường. Ngoài ra, với thúng có sẵn từ 21:00, nhóm giỏi dũa xong trong 17 tràng lẻ (68 s che) có thể ra trước Giao thừa, bỏ qua pháo liền (trụ 3).
  - *Luật mới:* thúng vào gốc đúng lúc 0:00, rời 0:15. Báo động trước 0:00 → ngư dân không vào, hoạt cảnh 5 s, KT4. Báo động từ 0:00 → nhảy 0:14, thúng chờ `min(60 s, thời gian còn tới 0:15)` (sửa luôn ca báo động sau 0:14 từng kéo dài thêm thời gian).
  - Bỏ ràng buộc "> 60 s" cho `level-designer`; thay bằng cận trên ≤ 60 s từ ô ngoài cửa sổ (song đã nhấc) tới thúng.
  - Cái mất: "nhóm giỏi ra sớm vẫn lên thúng được" chỉ còn đúng sau 0:00. Cái được: luật đọc được, chặn thoát trước Giao thừa, có thêm lựa chọn "chờ trong buồng hay ra bãi chờ sẵn".
- **Ô thoáng buồng nam bít ở đêm 30; cửa buồng nam không mở khóa được ở đêm 30 (§6.3, §7.1).** Trước đó Tí ra ô thoáng → cổng phụ → thúng ≈ 13 s, bỏ qua song.
- **Ca biên phục kích (§6.3, §7.5 dòng KT5).** Xuống dây trước 0:00 vẫn phục kích (xét theo cờ, không theo vị trí Cai Hứa). Phục kích khi đã có người lên thúng: người đã lên thoát; người còn lại bị bắt; kết thúc là KT2 "Người ở lại", không phải KT5. Tiêu đề §7.5 thêm các thời điểm xét kết.
- **Rọi đèn đêm 28–29 (§5.8.3).** Giữ luật "nhân vật ở ngoài buồng → phạt" (spec bản trước đã lỡ bỏ). Thêm số: lịch rọi giây 4/52 (buồng nam), 8/56 (buồng nữ), mỗi lần 3000 ms; giường trống +40, tối đa 1 lần mỗi người mỗi đêm, không tăng Cảnh giác; đêm 30 không rọi. Cửa sổ 45 s cho đường A. Cũng ở §5.8.3: tốc độ chạy đêm 30 của Cai Hứa ghi 90 px/s cho khớp bảng 6.1 (trước ghi chung 85).
- **W2 dừng đồng hồ và là cổng ngày 27 (§5.5 dòng W2).** Tối chỉ có 64 s cho W1, W2, Dạy gõ, Trò chuyện; `engine.ts` không dừng đồng hồ khi gõ.
- **Phím Q của Khải (§3.1):** chạm = Ăn nói, giữ 800 ms = Giải thích giúp; bỏ bẫy bấm nhầm mất lượt Giải thích giúp.
- **Đối chất online (§7.4):** người cầm ban đầu Hai Lò có 20 s; hết giờ hoặc rớt mạng → AI (Thú nhận). Thêm ghi chú mâu thuẫn lịch giữa đối chất (19:00–21:00) và đường B (ban đêm), để spec "khi bật" giải.
- **Manh mối và AI Khải (§5.6, §5.7 H3):** dòng "[Tên] đi về phía văn phòng." đã hiện trên một máy tính là 1 manh mối của nhóm. AI Khải ở H3 chỉ dựa vào manh mối 1/2. `chi_diem_lo`: kẻ lộ bị dẫn đi sau H3, chuyển đi 5:30 sáng 29.
- **AI Theo tự "đi qua" (§5.9.7):** qua cửa sổ, xuống dây, qua cổng phụ đang mở, lên thúng theo người dẫn. Không tự làm thao tác "mở". Lý do: chơi đơn đạt được KT1 mà không phải đổi nhân vật 4 lần ở 75 s pháo thưa.
- **Bảy Thận đêm 30 (§6.1):** gác đứng; có `giup_bay_than` thì không đuổi, không bắt; cổng chỉ mở khi trình giấy. Luật cũ khiến người mang giấy bị bắt trước khi trình xong.
- **Phạm vi M2 (§13 M2):** chữ nói, preset "Cả phòng dùng chữ", lò rèn phòng chờ chỉ làm ở M2 nếu T-012 đợt 2 cần (review 14.7).
- **Không đổi:** trụ cột, mục tiêu cân bằng §8, luật KT1/KT2, ba đề xuất cắt (vẫn chờ chủ dự án), mọi luật M1 (4 replay M1 giữ hash).

### Sửa đợt 10 (`game-designer`, v1.9 — theo bản đọc lại spec M2, `studio/reviews/gdd-vuot-nguc-giao-thua.md` mục 15)
Spec M2 tương ứng: `docs/design/M2-noi-dung-day-du.md` D5, D15, D21, D22, D24, D25, Phụ lục B.4.
- **C1: đổi gác 0:05 (§6.2, §6.3, §8).**
  - *Vì sao:* thúng chỉ vào lúc 0:00 (sửa đợt 9), và quỹ 225 s sau 0:00 dư xa. Vì vậy dũa trong 17 tràng lẻ chỉ còn rủi ro (báo động → KT4) mà không có lợi. Cách chơi tối ưu thành "ngồi yên 6 phút", mất cảnh dũa theo nhịp pháo (trụ 3), và H5 "chờ nhau" không còn giá.
  - *Luật:* mọi ván, ở giây đêm 435 (0:05), thêm 1 lính tuần bãi lạch. Lính kẻ chỉ điểm báo vẫn là lính thêm. Câu báo trước ở bảng kế hoạch và HUD đầu đêm.
  - *Kết quả* (bảng ngân sách ở spec D24): mỗi giây dũa trước 0:00 = xuống bãi sớm 1 s. Chờ hết tới 0:00 thì luôn gặp đổi gác. Dũa trước 1 thanh thì nhóm thường qua gần hết trước 0:05. Mọi lựa chọn vẫn kịp thúng.
  - Chọn phương án (α) của critic. Không rút giờ thúng rời (giữ 75 s pháo thưa), không đổi số dũa của M1, không chuyển Cai Hứa (tránh luật có nhánh theo `bep_khai`).
- **Báo động sau 0:00 thành công thức (§6.3, §13 M2 tiêu chí 5).** Thúng chờ `min(alarmBoatWaitSec, boatLeaveSec − t)`, `t` là giây đêm không tính H5. Đồng hồ hiển thị nhảy 0:14 chỉ khi `t < 570`. Sửa ví dụ sai ở spec: 0:14:30 → 7,5 s, không phải 30 s. Tiêu chí 5 của M2 bỏ cụm "nhảy 0:14 + 60 s" (đã sai từ sửa đợt 9).
- **AI Theo ở đêm 30 khớp luật Theo cũ của T-004 (§5.9.7).** Có 5 luật: chờ lượt không phải kẹt; người dẫn lên thúng → hàng đi nốt vệt; người dẫn bị bắt → Chờ; Làm ngay xong → về chế độ cũ; cổng đóng → đứng chờ. Ở ý "người dẫn bị bắt", designer giữ luật cũ, khác đề nghị của critic, vì cuối vệt là tên lính vừa bắt người dẫn.
- **Đèn pha: nón 18°, tầm 160 px (§6.1).** Khớp dữ liệu và phép tính chỗ nấp của level-designer. Vệt 24 px sẽ chỉ chiếu 0,29 s ở đầu tầm (dưới ngưỡng 300 ms), tạo dải an toàn miễn phí.
- **Cai Hứa: vòng ≈ 31 s, không tới tường biển (§6.2).** Nhận theo bản đồ, vì 80×39 không đủ chỗ cho vòng 90 s, và thêm điểm dừng thì phải đổi code. Chủ ý: từ 23:00, mái thấp và chân thang bị soi thường hơn.
- **Rọi đèn (§5.8.3):** đã bị thấy chui trong một lần rọi thì không tính thêm giường trống ở chính lần rọi đó.
- **Gõ tường (§5.5):** nút "Chốt từ" chỉ chốt từ của người bấm. "Hết câu" tính chung (không ai gõ ≥ 1500 ms). Đã chọn cách đơn giản, khớp code hiện tại (`storyEvents.ts:443, 470–477`), **không phải sửa code**. Chỉ dấu "/" trên bàn gõ bị ảnh hưởng (QA T-032 G1, T-061).
- **W2 online (§5.5):** đồng hồ chỉ dừng khi bài có thao tác trong 10 s gần nhất, để một người mở bài rồi bỏ đó không dừng cả phòng mãi.
- **§5.8.13:** thêm `night30.chaseSpeedCaiHua = 90`. **§14 câu 4:** hạn chót quyết ba đề xuất cắt theo việc (trước T-047, T-042, T-053), thay "trước M2".
- **Không đổi:** trụ cột, luật thúng 0:00, luật KT1/KT2/KT5, số dũa và lịch pháo, mục tiêu §8, ba đề xuất cắt, mọi luật M1 (4 replay M1 giữ hash).

### Sửa đợt 11 (`game-designer`, v2.0 — quyết định chủ dự án 2026-12-24)
Spec M2 tương ứng: `docs/design/M2-noi-dung-day-du.md` §1.3, D2, D26, D27, D28, Phụ lục B.5.
- **Quyết định:** giữ đường B ban đêm 28–29 và lỗ rào phía chợ, làm ở M2; cắt điện thoại làm máy khách online khỏi M2 và v1. Bỏ mọi nhãn "[Đề xuất cắt — chờ chủ dự án]" ở phần luật (§3.2, §4.3, §5.5, §5.9.1, §6.3, §7.1–§7.4, §12, §13 M2, §14). Các dòng lịch sử của §15 giữ nguyên.
- **Đường B (§4.2 Leo, §5.2, §5.5, §5.8.3, §7.1, §7.2):**
  - Đêm 28–29, Út mở khóa cửa buồng nữ (khóa sắt 8000 ms, việc cấm). Ban đêm 28–29 Mở khóa **chỉ** áp cho cửa buồng nữ.
  - Thêm **mép mái có chỗ bám** (ô `^`, ba ô dành sẵn giữa hành lang buồng và mái thấp): như tường với mọi người và mọi lính; Út giữ E 1500 ms để leo sang bên kia. Ô có mọi lúc, kể cả đêm 30 (khớp câu gốc 6.3 "Út … leo mái tới cửa sổ").
  - Út tới ngoài cửa sổ buồng nam: nói qua song, trao đồ qua song, dự đối chất ở đêm 29. Về trước lần rọi buồng nữ giây 56. Khung đi 48 s; khứ hồi đi thường ≤ 30 s (cận cho bản đồ).
  - *Vì sao giữ có ích:* từ 18:30 tới 5:30 song cửa sổ là chỗ duy nhất Út nói được với ba người buồng nam (trụ 2, chống cô lập người cầm Út khi online); Mở khóa và Leo có việc thật trước đêm 30 (trụ 1); tập trước chuỗi việc của Út ở đêm 30 với cái giá là Nghi ngờ.
  - *Vì sao chỉ cửa buồng nữ:* đường B là "Út tới với ba người", không phải "cả lao ra đêm"; chặn mở tủ văn phòng (P8) lúc đêm, vốn là quyết định giờ giấc của ngày 29.
- **Đối chất (§5.2.2, §7.3, §7.4):** giải mâu thuẫn lịch ghi ở sửa đợt 9 bằng phương án mở đối chất **tới hết đêm 29** nếu chưa dùng. Út ở vòng 3 ô ngoài song cửa sổ lúc cảnh bắt đầu → khung 5 nhánh A là lời Út. Ban đêm: mọi người buồng nam không biệt giam phải ở trong buồng; giây đêm đứng yên trong cảnh. Bản spec trước nghiêng phương án bỏ nhánh Út; nay chọn ngược lại vì đường B là tính năng thật, cần một chỗ chạm mạch truyện chính.
- **Lỗ rào (§4.2 Chui, §4.3, §5.5, §6.3, §7.1, §7.3):**
  - Dời về **chân tường nam sân trong** (vị trí cũ ở mép tây lưới không còn chỗ cho vùng ngoài rào). Ngày 27–29 bị đống củi che; đêm 30 thành ô thoáng, chỉ Tí chui.
  - Ngoài rào là **ngõ chợ cụt**, vẽ trong dải trống phía nam của lưới 80×39 (không đổi kích thước). **Không phải lối ra**: `duong_ra`, cận trên đường thoát và §7.5 không đổi.
  - Gặp mạ (giữ E 2000 ms, cảnh 6 s, chỉ máy cầm Tí) → `nho_gui_tin` **không cần thư đã viết**; thúng chưa đánh dấu thì mạ chỉ chỗ (như W4). Mỗi ván một lần.
  - **Luật thúng khi lỡ P5 giữ nguyên** (thúng vẫn vào, không đánh dấu): lỗ rào chỉ quyết định đánh dấu, không quyết định thúng có tới. Lý do: không biến một lần Tí bị chạm ở sân thành KT4 chắc.
  - Giá: đường vòng dài hơn đường thẳng 25–40 s, lỗ rào nằm trên lối tuần lính sân, nên Tí gần như chắc xuống bãi sau đổi gác 0:05; kể cả nhóm dũa cùn vẫn kịp nếu chạy tốt (≤ 100 s từ ngoài cửa sổ tới thúng).
- **Điện thoại online cắt (§3.2, §5.9.1, §12, §13 M2 tiêu chí 8):** điện thoại chỉ chơi đơn; thiết bị chỉ cảm ứng bị chặn vào phòng. Bỏ nút Mic và nút Chữ khỏi giao diện điện thoại.
- **§13 M2:** nội dung thêm đường B và lỗ rào; tiêu chí 8 chỉ còn vế chơi đơn; thêm **tiêu chí 10** (đường B, lỗ rào, đối chất có Út trong replay vàng; công tắc khẩn).
- **Đồng bộ chữ với T-056 (story §8, §12.5):** §6.3 dùng *"Chưa có thúng. Giao thừa mới chèo vô."*, *"Kẻng báo động. Đèn ghe ngoài lạch tắt."*, *"Đổi gác. Ca đầu năm xuống bãi lạch."* Các dòng nhắc khác (H3 *"Cai Hứa đi dọc hàng. Gần hắn chỉ được thì thầm."*, giờ búa *"Giờ búa 12–14 giờ: búa át tiếng nói. Rèn đồ cấm không bị bắt."*, Bảy Thận *"Dạ… giấy đâu? Không giấy, tui không mở."*) nằm ở spec §1.6, D23. Từ nay chữ hiển thị lệch nhau thì story thắng.
- **§14:** câu 4 đã đóng; câu 7 đổi theo quyết định giữ đường B.
- **Không đổi:** trụ cột, luật thúng 0:00, đổi gác 0:05, luật KT1/KT2/KT4/KT5, lịch rọi đèn, số dũa và lịch pháo, mục tiêu §8, mọi luật M1 (4 replay M1 giữ hash; bản đồ M1 không có ô `^`, không có lỗ rào).

### Sửa đợt 12 (`game-designer`, v2.1 — theo bản đọc lại `studio/reviews/gdd-vuot-nguc-giao-thua.md` mục 16, và chữ T-056 #8)
Spec M2 tương ứng: `docs/design/M2-noi-dung-day-du.md` D15, D21, D25, D26, D27, T-035 #4b, T-036b #23–#25, T-042 #7, T-045 #2, T-047a/b/c, T-058 #1, #9, #10, §4, Phụ lục B.6.
- **D21, người dẫn bị bắt (§5.9.7 luật 3).** Người theo đang làm dở thao tác đi qua (cửa sổ, dây, thúng) thì làm xong rồi mới Chờ ở ô đích; lên thúng xong là đã lên thúng. Lý do: hủy khi đang lưng chừng dây là vô nghĩa. Trong lúc làm nốt bị xét như AI Chờ.
- **D26-a, vùng đêm của Út (§5.5, §7.1).** Luật cũ chỉ chặn *mở khóa*, nên khi đã ra khỏi buồng, Út đi được tới xưởng và rèn dây móc ban đêm (≈ 36 s), bỏ qua khung giờ chật nhất của ngày 29. Sửa bằng dữ liệu, không thêm code: ban đêm 28–29 cửa sân → xưởng (40,18) và sân → nhà ăn (40,28) đóng; dây phơi chỉ lấy theo khung giờ dữ liệu (giờ cơm, 17:30–18:30 ngày 29). Vùng đêm của Út: buồng nữ, hành lang buồng, mái thấp, sân trong. Chọn cửa thay vì "lò tắt", vì hai cửa chặn cùng lúc lò, bàn rèn, sắt vụn, kho bếp, bát khoai, và người chơi nhìn thấy được. Bỏ câu lý do sai "không phải cả lao ra đêm" ở ý "chỉ cửa buồng nữ".
- **D26-b, khung của Út (§5.5, §5.8.3).** Chốt một khung: **giây 11 → 56 (45 s)**, bằng đường A; bỏ "11 → 59 (48 s)". Đi qua ô cửa buồng đang bị rọi (ra hoặc vào) → +30, như chui ô thoáng; không tính thêm giường trống ở lần rọi đó. Trước đây bước vào lúc giây 57 là thoát dù gác đang rọi đúng cửa đó.
- **D27-a, mạ (§4.3, §6.3).** Mạ chỉ hiện trên máy đang cầm Tí, không thuộc trạng thái chung gửi mọi máy. Nếu không, mục tiêu bí mật của Tí lộ qua gói tin và bằng mắt (máy khác ở sân trong thấy ngõ).
- **Thời lượng cảnh gặp mạ (§4.3, §6.3; câu hỏi của writer).** Bỏ 6 s cố định (bản 4 khung ≈ 25 ký tự/s, quá nhanh). Mỗi khung `max(1500 ms, ký tự × 60 ms)`, bấm E sang sớm (tối thiểu 800 ms mỗi khung): 3 khung ≈ 6–7 s, 4 khung ≈ 9–10 s. Cận thời gian của đường vòng (25–40 s, ≤ 100 s) giữ số, đo với bản dài nhất. Cái giá thêm rơi đúng vào lúc đường vòng có ích nhất, và người cầm Tí tự chọn nghe hết hay bấm qua (trụ 2).
- **Chữ (§6.3):** củi đi "nấu tất niên" thay "đốt lửa Giao thừa" (khớp dòng lính nhậu chiều 30). Hoạt cảnh ngày 30 có thể tới 7 dòng (≈ 5,7 s mỗi dòng): chấp nhận, dòng dài nhất ≈ 14 ký tự/s.
- **P-a, replay vàng (§13 M2 tiêu chí 10).** 5 replay kết thúc không dùng đường B và lỗ rào; hai tính năng chứng minh bằng ca từ điểm lưu của replay vàng. Lý do: nếu replay vàng phụ thuộc hai tính năng, công tắc khẩn (tắt cờ) buộc ghi lại 3 replay dài đúng lúc QA tổng và làm tiêu chí 1–4 tạm mất bằng chứng. Ô `^` và lỗ rào giống hệt tường khi cờ tắt, nên tắt cờ không đổi kết thúc của 5 replay.
- **Nên sửa (spec):** ghi thật rằng ở đêm 30 đường mép mái trội hẳn đường sân khi cờ bật (đường sân là dự phòng khi cờ tắt); cửa sổ an toàn ở lỗ rào đo với lính sân, Cai Hứa, T1 (§7.1); một ô bóng tối cạnh rào (§7.1); ước lại phạm vi (≈ 2–3 việc M) và tách T-047 thành T-047a / T-047b / T-047c.
- **Không đổi:** trụ cột, luật thúng 0:00, đổi gác 0:05, luật KT1/KT2/KT4/KT5, lịch rọi đèn (giây 4/52, 8/56), giường trống +40, số dũa và lịch pháo, mục tiêu §8, `duong_ra`, mọi luật M1 (4 replay M1 giữ hash). Không đổi tiêu chí T-038, T-039.

### Sửa đợt 13 (`game-designer`, v2.2 — theo bản đọc lại `studio/reviews/gdd-vuot-nguc-giao-thua.md` mục 17)
Spec M2 tương ứng: `docs/design/M2-noi-dung-day-du.md` D21, D26 ý 2b, D27 ý 4, 8, T-035 #4b, T-036b #23, #24, T-042 #7, T-045 #12, T-047b, T-047c, T-050, Phụ lục B.7.
- **F1, nghi phạm ban đêm (§5.5, §5.6).** Ba nghi phạm vắng mặt ở pha đêm 28–29 (ngủ trong buồng), như đêm 30 và đêm M1; 5:30 hiện lại ở đầu lộ trình. Lý do: đợt 12 đóng hai cửa sân ban đêm, mà lộ trình nghi phạm Tư Kéo đi qua cửa nhà ăn. Cắt lộ trình thì cắt cả ban ngày (lộ trình không có đoạn riêng cho đêm), làm nhà ăn giờ cơm vắng nghi phạm ở 2/3 số ván. Nay lộ trình giữ nguyên. Báo cáo đang đếm dở lúc 21:00 thì tính luôn. Bỏ câu "không thêm code" của đợt 12: cần một nhánh nhỏ lúc vào và ra pha đêm.
- **F2, bí mật của Tí (§4.3, §6.3).** Ngoài mạ, máy không cầm Tí cũng không nhận `nho_gui_tin` (như `bep_khai`), lá thư khi đang ở túi Tí, và thao tác gặp mạ (với họ, Tí đứng yên). Không có ba chỗ này thì việc gặp mạ vẫn lộ qua gói tin. Máy đang cầm Tí nhận đủ trạng thái cảnh để vẽ, kể cả khi là máy khách.
- **F3, F4 (chỉ ở spec):** bốn hằng số của cảnh gặp mạ do việc công cụ đo (T-035) thêm để phép đo dùng đúng số; sửa hai vòng lặp phụ thuộc giữa các việc và ghi một ngoại lệ đọc cờ.
- **D21 (§5.9.7 luật 3):** bỏ vế "lên thúng" (không xảy ra: người theo chỉ lên thúng sau khi người dẫn đã lên); thêm luật người dẫn hủy thao tác thì điểm đi qua bị xóa khỏi vệt.
- **Câu nói quá (§6.3):** "Tí gần như chắc xuống bãi sau 0:05" chỉ đúng với nhóm dũa sớm ít; nhóm đã dũa ≥ 13 tràng thì Tí nghe hết lời mạ vẫn xuống bãi trước 0:05.
- **Story:** câu H3 *"Người hay lên văn phòng đêm là [Tên]"* không mâu thuẫn với F1 (H3 lúc 19:00 ngày 28, trước mọi đêm trong game; câu nói về các đêm trước ván). Không cần sửa story.
- **Không đổi:** mọi luật và số khác của đợt 12; luật thúng, đổi gác, KT1/KT2/KT4/KT5, lịch rọi; mọi luật M1 (4 replay M1 giữ hash). Không đổi tiêu chí T-038, T-039.

### Sửa đợt 14 (`game-designer`, v2.3 — theo QA `docs/qa/T-036a.md`, `T-038.md`, `T-039.md` và quyết định Producer 2026-12-24)
Spec M2 tương ứng: `docs/design/M2-noi-dung-day-du.md` T-038 #12, #14–#16, T-039 (ghi chú sau QA), T-040 #4, T-042 #2, T-043 #1, T-050 #11, T-054 #8, T-056 #9, **T-066** (mới), Phụ lục B.8.
- **Lùa về buồng 18:30 (§5.2; quyết định Producer).** Cả bốn nhân vật về chỗ nằm lúc cửa khóa, bất kể ai đang cầm hay AI ở chế độ nào; trừ người ở hầm. Màn tối 500 ms và một dòng HUD. Việc dở bị hủy như thả phím (việc cộng dồn giữ tiến độ), Trò chuyện dở không tốn lượt, đồ trong túi kể cả đồ cấm đi theo người và không bị khám. Lý do: trước đây người đang cầm bị khóa ngoài, đứng ngoài cả tối, có khi vào hầm. Đối xứng với 5:30. Đã đối chiếu: H3, W1/W2, khám 17:00, cảnh riêng Hai Lò đều không đụng. Chỉ bản `full`.
- **Độ dài ngày (§5.2).** Ban ngày 425 s; ngày 28, 29 = 485 s (gồm đêm 60 s); ngày 27 = 441 s. Câu cũ "Một ngày = 485 s" mơ hồ, spec đã ghi sai thành "485 s không tính đêm".
- **Chạm 100 → biệt giam từ mọi nguồn (§5.3).** Xác nhận luật cũ, gồm cả +10/s khi bị thấy ở nơi khả nghi (code từ M1 chỉ kẹp ở 100). Sửa ở cả M1 và `full`.
- **AI Theo lịch (§5.9.3, §5.9.7).** Đi tới trạm của mình trong khu được phân, làm việc ở đó (qua lại 2 điểm, hoạt ảnh việc), không bao giờ gây hậu quả hay giải câu đố. Đường tới trạm tính bằng tìm đường lưới tới điểm cố định (ngoại lệ có giới hạn của "không A\*"). AI đang Chờ ban ngày tự về Theo lịch ở đầu giai đoạn sau. Phím R ban ngày có 3 bước: Theo lịch → Theo → Chờ → Theo lịch. Lý do: trước đây không việc nào làm phần này, AI đứng yên ở sân cả ngày; người chơi cần biết đồng đội ở đâu để xếp người (trụ 1). Chỉ bản `full`; lát cắt M1 không làm ở M2 (giữ 4 replay vàng M1 và bản thử T-012 đóng băng).
- **Điểm danh (§5.2):** Cảnh giác tối đa +1 mỗi lần điểm danh; người đang bị dẫn về lúc hết đêm tính là đã ở buồng.
- **Cảnh riêng Hai Lò online (§7.4):** hết 25 s chưa chọn → AI; rớt mạng → AI ngay; chơi đơn không đếm giờ.
- **Bàn viết (§4.2):** ở nhà ăn chỉ bàn góc.
- **Không đổi:** trụ cột, mọi luật đêm 28–30, luật thúng, KT1/KT2/KT4/KT5, mục tiêu §8, mọi luật M1 trừ "chạm 100 → hầm".
