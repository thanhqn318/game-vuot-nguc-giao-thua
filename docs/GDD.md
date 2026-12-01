# Vượt Ngục Giao Thừa — Nhà lao Cửa Lạch · GDD v1.1

> Người viết: `game-designer` · Ngày: 2026-12-01 · slug: `vuot-nguc-giao-thua`
> **v1.1 = đã sửa theo `studio/reviews/gdd-vuot-nguc-giao-thua.md` (B1–B6 + một số mục không chặn).** Danh sách thay đổi kèm số mục: cuối tài liệu, mục **"Sửa sau duyệt v1"**.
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
| Kỹ năng | Q | X | |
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
- **Chơi đơn**: giao diện rút gọn. **Online**: chỉ làm máy khách (không làm chủ phòng), giọng tùy chọn, nhãn "thử nghiệm". iOS không cam kết ở v1.
- Cần ảo trái (kéo nhẹ < 50% = rón rén, kéo hết + giữ 300 ms = chạy) · nút **Làm** · nút **Tài** · biểu tượng túi (ghép bằng chạm–chạm, không kéo) · chân dung (chạm = đổi, giữ = Theo/Chờ) · chạm 2 lần vào thế giới = ping · nút đồng hồ · nút **Mic: chạm bật/tắt** · nút **Chữ**.
- Không có vòng lệnh, không có câu nhanh dạng vòng (câu nhanh là danh sách khi giữ nút Chữ [M2]).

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
| Tí | **Chui** | Qua ô thoáng, lỗ rào, khe ≤ 12 px. Chui mất 1000 ms. Chỉ Tí | 1 |
| Tí | **Huýt sáo** (Q) | Mọi lính trong 6 ô quay mặt về điểm huýt 4000 ms; **lính gần nhất** trong 6 ô đi xem điểm huýt (60 px/s, nhìn 3000 ms). Hồi 8000 ms. Kéo được cả kẻ chỉ điểm. Không bị hồi "Đi xem do giọng" (5.8.3) chặn. Hơn mồi bằng giọng ở 3 chỗ: Tí đứng khuất vẫn huýt được, lính nhìn **điểm huýt** chứ không nhìn Tí, kéo được nghi phạm | 2 tại chỗ Tí (luôn gây phản ứng) |
| Hai Lò | **Bếp** | Hợp lệ ở bếp + kho bếp trong giờ lao động mọi ngày; hành lang văn phòng 10:00–11:00 (đưa trà) | — |
| Hai Lò | **Nấu** | Ở bếp, 20 000 ms mỗi món (4.4). Trong lúc nấu, bếp là vùng che −1 | 1 |
| Hai Lò | **Đẩy thùng** | Thùng 16×16, đẩy 32 px/s. Thùng nằm yên chỗ mới đến khi bị đẩy lại (**trạng thái kéo dài**). Chặn tầm nhìn như tường | 1 |
| Hai Lò | **Nhấc song** | Nhấc thanh song đã dũa đứt: 3000 ms. Chỉ Hai Lò | 1 |
| Hai Lò | **Vật ngã** (Q, chỉ đêm 30) | Sau lưng lính ≤ 16 px → lính nằm 30 000 ms. **Bật `co_nguoi_bi_thuong`** (mất KT1). Không dùng được với Cai Hứa | 2 |
| Khải | **Ăn nói** (Q) | Đứng ≤ 24 px của một lính/thư ký/kẻ chỉ điểm: người đó đứng nói chuyện, **không nhìn, không nghe**, đến khi Khải rời > 32 px hoặc hết 12 000 ms (Cai Hứa: 6000 ms). Hồi 10 000 ms. Khải và người bị giữ chân **không tính là khả nghi** trong lúc nói | 0 |
| Khải | **Giải thích giúp** | −30 Nghi ngờ cho 1 nhân vật trong 48 px. 1 lần/ngày | 0 |
| Khải | **Đọc & viết** | Viết thư cho mạ Tí 5000 ms; giấy thông hành giả 8000 ms (4.3); soạn thư mật P5 5000 ms. Viết ở bàn trong buồng hoặc bàn nhà ăn | 0 |
| Khải | **Gợi ý** | Đứng ≤ 48 px câu đố chữ → mở ngay gợi ý bậc 1 | — |
| Khải | **Thuyết phục** | Ở Hội ý, ngưỡng để AI theo phương án Khải dẫn: 50 (người khác 60) | — |
| Út | **Rèn & ghép** | Làm công thức ⚒ ở lò rèn (4.3) | 2 (giờ búa: che) |
| Út | **Mở khóa** | Khóa thường 4000 ms, khóa sắt 8000 ms, cộng dồn | 1 |
| Út | **Dũa song** | Chỉ Út. 30 000 ms dũa cộng dồn mỗi thanh | **3** |
| Út | **Leo** | Tường thấp, mái ≤ 24 px có điểm bám: 1500 ms | 1 |

**Hành động chung:** trao đồ cho nhân vật ≤ 16 px: 1000 ms · cất/lấy ở chỗ giấu: 1500 ms · bóc bánh tét: 2000 ms · nhặt đồ: 500 ms · ấn khuôn sáp: 3000 ms · Trò chuyện (7.1): cảnh thoại 8–12 s, cùng ở ≤ 32 px.

### 4.3. Mục tiêu bí mật (thẻ bí mật — chỉ hiện trên máy người cầm ban đầu)

| Nhân vật | Thẻ | Luật | Cờ |
|---|---|---|---|
| Tí | **Thư cho mạ** (story §2.1) | Bắt đầu ván với vật *thư chưa viết*. Người viết: Khải, hoặc Tí nếu có `day_chu`. Đưa: (a) cho người nhà ở buổi thăm 9:00–10:00 ngày 28 (công khai, ai đứng ≤ 5 ô cũng thấy dòng "Tí đưa một lá thư"), hoặc (b) đêm 30 Tí chui lỗ rào phía chợ (đi vòng ~60 s). Lời thẻ: story §2.1 AI cầm Tí **không** tự làm | `nho_gui_tin` |
| Hai Lò | **Lời đe dọa** | 17:30 ngày 28, cảnh riêng 25 s. Chọn **Khai** hoặc **Im lặng** (7.4). AI cầm: khai nếu `gan_bo[hai_lo] < 50` lúc đó | `bep_khai` |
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
| N1 | — | 2 | 2 | — | M1 |
| N2 | 4 | 6 | 5 | — | M1 |
| N3 | 10 | 10 | 10 | — | M1 |
| V1 | 1 | 1 | 1,5 [M2] | 2 [M2] | M1 (M1: Cai Hứa, nghi phạm dùng cột lính tuần) |
| V2 | 3 | 3 | 4 [M2] | 4 [M2] | như trên |
| V3 | 8 | 8 | 10 [M2] | 8 [M2] | như trên |

Hệ số nhân tầm (nhân dồn): giờ ngủ ×1,5 (đêm 21:00–4:30 ngày 27–29, và đêm 30 từ 23:55 đến 0:00) · song sắt/cửa sắt trên đường thẳng ×0,5 · cửa gỗ ×0,75 [M2] · tường đá (đếm theo **bức tường**, 5.8.4): **N1, N2, V1, V2 không qua; N3, V3 ×0,25 qua đúng 1 bức; ≥ 2 bức thì không qua**. Vùng che (5.8.5) hạ mức **giọng** tại chỗ người nói; tiếng động hành động không bị vùng che hạ, trừ hai trường hợp: pháo (tràng lẻ, pháo liền) che N3 của dũa (6.3), và lò rèn giờ búa che tiếng rèn (5.3). Huýt sáo dùng tầm riêng 6 ô ở 4.2, không theo cột N2.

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
| 18:30–21:00 | Tối trong buồng | 64 s | Buồng của mình | Gõ tường, ghép đồ, Trò chuyện, sự kiện truyện |
| 21:00–4:30 | Đêm (tùy chọn) | tối đa 60 s | **Không đâu** ngoài buồng | Ngày 27 khóa. Giờ ngủ: tầm nghe lính ×1,5 |

**Tốc đồng hồ theo giai đoạn** (ghi thành cột `secPerHour` trong `schedule.ts`; không suy ra "28 s/giờ cho mọi giai đoạn"): lao động 28 s/giờ · giờ cơm 45 s/giờ · tắm giặt 26 s/giờ · tối 25,6 s/giờ · đêm 28–29: 60 s cho cả đêm (dừng sớm khi mọi nhân vật đã ở buồng và người chơi bấm Đợi). Một ngày = 485 s.

**Luật điểm danh tự động:** kẻng điểm danh báo trước 15 s (tiếng kẻng + mũi tên + HUD "Điểm danh — im lặng"). Nhân vật đang ở nơi hợp lệ thì có mặt. Ở nơi khả nghi hoặc cấm → **vắng**: Nghi ngờ +50, Cảnh giác +1.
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
| 28 | 9:00–10:00 | Buổi thăm mang cơm Tết (P5, thư Tí) | Phòng thăm ở cổng chính: mỗi nhân vật được đi 1 lần, ≤ 15 s |
| 28–29 | 10:00–11:00 | Văn phòng trống (thư ký đi họp); Hai Lò đưa trà | Hai Lò: hành lang VP |
| 28–29 | 14:00–15:00 | Giờ khám ở trạm xá: **1 nhân vật mỗi ngày** xin đi (chọn bằng tương tác ở cổng trạm xá) | Trạm xá |
| 28 | 11:00 | Manh mối giờ cơm (mảnh giấy dưới bát) | Nhà ăn |
| 28 | 17:30 | Cảnh riêng Hai Lò (25 s) | — |
| 28 | 19:00 | Khám buồng lớn: cả lao ra sân → **H3** | Sân trong |
| 28 | 20:00 | W3 gõ tường với hầm (manh mối 2) | Buồng nam, góc gõ |
| 29 | 6:00 | Bánh tét trả về ở cổng bếp (W4), nếu P5 xong | Hai Lò ở bếp |
| 29 | 11:00 | Dấu hiệu 1 (nếu `bep_khai`) | Nhà ăn |
| 29 | 12:00 | Dấu hiệu 2: lính tuần sân sau thêm điểm dừng chân tường biển (nếu `bep_khai`) | — |
| 29 | 19:00 | Đối chất (nếu mở, 7.4) | Buồng nam |
| 30 | ngày | Hoạt cảnh 40 s (dọn Tết, tắm nước lá, lính rủ nhau nhậu) | — |

**Không câu đố nào bị khóa vĩnh viễn vì trễ giờ** trước đêm 30: cột "Ngày" ở bảng câu đố là ngày **sớm nhất**. Ngoại lệ có ngày cố định (buổi thăm) đều có phương án dự phòng (5.5).

### 5.3. Nghi ngờ, Cảnh giác, khám, biệt giam

**Nghi ngờ cá nhân** (0–100, thanh 16×2 px trên đầu, chỉ hiện khi > 0):

| Sự kiện | Thay đổi |
|---|---|
| Bị lính thấy ở nơi khả nghi | +15 ngay, +10/s khi còn trong tầm nhìn |
| Bị thấy ở nơi cấm | +40, bị dẫn về nơi hợp lệ gần nhất (hoạt cảnh 3 s) |
| **Bắt quả tang** việc cấm (chui, mở khóa, dũa, ấn khuôn, rèn đồ cấm ngoài giờ búa, ghép đồ cấm, bóc bánh tét, trao đồ cấm) | +30, việc bị ngắt (tiến độ cộng dồn giữ lại) |
| Vắng điểm danh | +50 |
| Bị khám thấy đồ cấm | +30, đồ bị tịch thu |
| Kẻ chỉ điểm báo cáo | +30 |
| Nói V2 / V3 lúc phải im (online): điểm danh, khám người (mọi chỗ); **H3 khi Cai Hứa nghe được** (5.8.3) | +15 / +25, tối đa 1 lần mỗi 5 s mỗi người. Không nhân ×1,5 của Cai Hứa |
| Giọng ở mọi lúc khác | **0 trực tiếp** — chỉ qua "lính thấy" (5.8.3) |
| Mỗi sáng 5:30 | −25 (Khải −15) |
| Khải giải thích giúp | −30 |
| Hai Lò chọn Im lặng (sáng 29) | +30 |

- **Chạm 100 → biệt giam:** đến hết giai đoạn hiện tại **và** giai đoạn kế tiếp. Túi bị thu (đồ cấm mất, đồ thường trả lại khi ra); chỗ giấu giữ nguyên. Ra với Nghi ngờ 50. Vật cốt truyện không bị thu.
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
| `scrap_iron` | Sắt vụn | Đống sắt ở xưởng | 1/ngày | | |
| `workshop_key` | **Chìa xưởng** ⚒ | R3 | — | Có | |
| `clothesline` | Dây phơi | Sân trong: giờ cơm hoặc 17:30–18:30 | 2 | | |
| `grapple` | **Dây móc** ⚒ | R4 | — | Có | Có |
| `paper` | Giấy bản | Văn phòng (bàn thư ký) hoặc trạm xá | 2 | | |
| `potato_stamp` | Con dấu khoai | Út khắc ở nhà ăn (xem dưới) | — | Có | |
| `fake_pass` | **Giấy thông hành giả** | R5 | — | Có | |

- Mọi nguyên liệu có **ít nhất 1 bản dự phòng**: bị tịch thu thì làm lại được **nếu còn giờ lò rèn**.
- **Luật chống kẹt cho dũa ("dũa cùn"):** dũa là đồ duy nhất mà mọi đường ra đều cần. Nếu lúc hoạt cảnh ngày 30 nhóm không còn `file` nào (túi, chỗ giấu, bánh tét), hoạt cảnh có thêm dòng *"Út mài lại một cái dũa từ sắt vụn."* và Út vào đêm 30 với **`file_dull`** (dũa cùn): dũa song **45 000 ms** mỗi thanh thay vì 30 000. Bảng kế hoạch lúc 21:00 ngày 29 ghi rõ: *"Không còn dũa. Đêm 30 sẽ dùng dũa cùn (chậm hơn)."* Cái giá là thời gian dưới pháo, không phải kẹt ván. M1 dùng cùng luật (mục 13).
- **Con dấu khoai:** Út phải đã **xem tờ yết thị có dấu** ở bảng tin sân trong (giữ E 2000 ms, trạng thái `seen_stamp` của Út), rồi ở giờ cơm ngày 28 hoặc 29 tương tác bát khoai luộc trên bàn ăn, giữ E 4000 ms. Không tiêu đồ nào.

**Vật cốt truyện:** `ledger_1`, `ledger_2`, `ledger_3` (Sổ Chạp phần 1–3) · `letter` (Thư cho mạ: chưa viết / đã viết) · `medicine` (gói thuốc của Bảy Thận).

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
| W2 | 27 tối | Ông Cả (ở hầm, chung tường với góc gõ buồng nam) dạy 4 từ Có, Không, Đi, Đợi; người chơi gõ lại từng từ rồi trả lời 1 câu hỏi (story §10.3). Sai: Ông Cả gõ lại | Ai cũng | Mở bàn gõ + 4 từ | Hướng dẫn |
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
- **Đường B** (Út): mở khóa buồng nữ (khóa sắt 8000 ms) → leo mái → cửa sổ song sắt buồng nam (nghe và nói được với người bên trong qua song). Về như trên. **[Đề xuất cắt — chờ chủ dự án]** (critic: đường B ban đêm ngày 28–29; đêm 30 vẫn giữ đường mái của Út). Chưa cắt.

**Dự phòng:** lỡ P5 → có `giup_bay_than` trước 17:00 ngày 29 thì đưa bánh tét có thư cho Bảy Thận trước 21:00 ngày 29 → P5 xong, W4 nhận ở buồng lúc 21:00. Lỡ cả hai → đêm 30 Tí chui lỗ rào phía chợ tìm thúng (~60 s đi vòng). **[Lỗ rào phía chợ: Đề xuất cắt — chờ chủ dự án]** (critic: thay bằng "thúng luôn tới; thiếu P5 thì thúng không đánh dấu và rời sớm 0:14"). Chưa cắt. Không có W4 → thúng không đánh dấu, phải tìm trong 6 điểm dưới đèn pha.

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

- Mọi từ là chuỗi 2–3 nhịp duy nhất, không từ nào là tiền tố gây nhầm khi đã **ngắt từ**: một từ kết thúc khi ngừng gõ ≥ 700 ms; ngừng ≥ 1500 ms = hết câu. Chuỗi không khớp từ nào: hiện "?" (không phạt).
- **Số** (giờ): chuỗi nhịp ngắn đều, cách nhau 250–450 ms, đếm số tiếng (1–12); chỉ dùng trong W3 và câu chuyện, người chơi không cần gõ số.
- Từ chưa học: người chơi gõ được, máy người nhận hiện "?" nếu chính họ chưa học từ đó (bảng mã theo **người chơi**, chơi đơn dùng chung).
- **Ai học được từ nào:**
  - Từ do **Ông Cả dạy qua tường** (W2, W3): **mọi người chơi đang ở trong ván** lúc câu đố giải xong.
  - Từ do **nhân vật dạy** (sự kiện **Dạy gõ**, dưới): người chơi đang điều khiển người học.
  - Mỗi nhân vật cũng lưu danh sách từ đã học. **Người vào giữa chừng** nhận: từ W2/W3 đã mở + từ đã ghi trên nhân vật họ nhận.
- **Sự kiện Dạy gõ** (dữ liệu ở `puzzles.ts` → `teach`). Đây **không phải Trò chuyện**: không tốn lượt Trò chuyện, không +gắn bó, không bị Nghe lỏm cộng +20.
  - **Hai Lò dạy "Bếp", "Đồ"**: tối 27 sau W2, ở góc gõ buồng nam, cảnh tự động 8 s (story §7.1). Người học: mọi nhân vật đang ở buồng nam.
  - **Út dạy "Ai", "Đâu"**: 12:00–14:00 ngày 28 ở xưởng. Út và người học đứng ≤ 2 ô, người học giữ E 4000 ms (hành động hợp lệ, N0). Người học: nhân vật bất kỳ (trong story là Tí). Mỗi nhân vật học một lần; muốn thêm người học thì lặp lại với nhân vật khác trong cùng khung giờ.
- Mỗi nhân vật có âm sắc gõ riêng (gỗ, đá, sắt, bát). Gõ xử lý trên máy người gõ rồi gửi cả cụm. Phụ đề dạng *Lính · Không · Mái*. Gõ tường là **kênh duy nhất xuyên buồng**.

### 5.6. Kẻ chỉ điểm

- Đầu ván chọn ngẫu nhiên (seed) `chi_diem_id` ∈ {`tu_keo`, `do_luong`, `nam_cuoi`} (Tư Kéo, Ông Đồ Lương, Năm Cười — lý lịch, dáng đi, manh mối, câu thoại: story §4). **Dáng đi** của mỗi người là hoạt ảnh + nhịp bước chân riêng, phải khớp nhịp Ông Cả gõ ở manh mối 2 (story §10.5). Ba nghi phạm là tù, dùng AI lính tuần nhưng không bắt người, cùng hoạt cảnh "nghiêng tai".
- Mỗi nghi phạm 2 manh mối viết sẵn; trong ván chỉ bộ của kẻ thật xuất hiện, ở 2 chỗ cố định: **manh mối 1** mảnh giấy dưới bát (nhà ăn, giờ cơm 28), **manh mối 2** trong W3. Câu đố gõ ở hầm biệt giam cho lại manh mối còn thiếu.
- **Báo cáo:** thấy việc cấm hoặc thấy mang đồ cấm (trao, cất) → sau 20 000 ms đi báo: người bị thấy +30 Nghi ngờ, Cảnh giác +1, và bị khám 17:00. Chặn được nếu trong 20 s đó Khải giữ chân hắn hoặc Tí huýt sáo kéo hắn đi (bộ đếm hủy).
- **Nghe lỏm** (online, 5.8.6): thanh ẩn → `lo_ke_hoach`.
- **Bật `chi_diem_lo`:** (1) **Bẫy tin giả** (cần `thu_tin_gia`): ngày 28 trước 19:00, Khải Trò chuyện riêng với từng nghi phạm (4000 ms, ≤ 24 px), mỗi người nghe một chỗ giấu giả cố định: Tư Kéo → **chum nước nhà ăn**, Ông Đồ Lương → **bao trấu kho bếp**, Năm Cười → **xà nhà xưởng** (story §7.2.b). Nếu kẻ thật đã nghe → 19:00 lính lục đúng chỗ đó → bật ngay. (2) H3 = b chọn đúng (cần ≥ 1 manh mối **của nhóm**: một manh mối tính là "đã đọc" khi bất kỳ nhân vật nào đã đọc nó; dòng "Cái dáng đi này…" đã hiện trên máy người cầm Út cũng tính là 1 manh mối). (3) Út nhận ra (4.3) rồi nhóm vạch mặt ở H3.
- `chi_diem_lo` bật → hắn bị chuyển đi, biến mất khỏi ngày 29 và đêm 30; thanh Nghe lỏm dừng.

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
| **H3** | 19:00 ngày 28, hàng 13 người ở sân (cách 1 ô; vị trí theo seed: hai nhân vật người chơi không đứng kề nhau quá 1 cặp; ≥ 3 người chơi thì có ≥ 1 cặp cách ≥ 4 ô; 8 s đầu mỗi người đổi chỗ 1 lần với ô kề). Cai Hứa đi dọc hàng 40 px/s cầm bọc thuốc lào lậu: "Không ai nhận thì cả buồng mất cơm Tết." | **a) Một người nhận** (người chọn a có `gan_bo` cao nhất; chơi đơn: nhân vật chính) → biệt giam lao động sáng 29, +15 gắn bó · **b) Vạch mặt [1 trong 3]** (cần ≥ 1 manh mối) → đúng: `chi_diem_lo`; sai: Cảnh giác +1, người đề xuất −15 · **c) Im lặng** → Cảnh giác +1, cả nhóm −5 | Tí c · Hai Lò a · Khải b nếu có ≥ 1 manh mối, không thì c · Út a |
| **H5** | 23:55 đêm 30, **chỉ khi** có nhân vật chưa ở trong 3 ô của cửa sổ buồng nam (trong hoặc ngoài song) và chưa bị bắt. Không có pháo (sau 23:50): phải thì thầm. Người ở xa bỏ phiếu mù | **a) Chờ** → `cho_nhau`: các nhân vật ở điểm hẹn **không tương tác được với song** đến khi người muộn vào vòng 3 ô hoặc đã 60 s thực sau H5 · **b) Đi trước** → không khóa; người muộn tự đi | Tí a · Hai Lò a · Khải b · Út a |

- Nếu bẫy tin giả đã làm lộ hắn trước H3, phương án b hiện "Đã rõ" và chắc chắn đúng.
- Bàn bạc tự do ngoài Hội ý: nhóm tự hẹn ở chỗ che tiếng (lò rèn giờ búa, bếp đỏ lửa, bàn ăn). Không phải Hội ý, không có phiếu.

### 5.8. Giọng nói — "Thì thầm trong lao" (chỉ online)

Ba phần: **(i) luật một trang**, **(ii) bảng tham số** (`voice.ts`), **(iii) phụ lục trường hợp biên**. Lập luận thiết kế đầy đủ: concept 6b. Đánh dấu **[M1]** = có trong lát cắt dọc; **[M2]/[M3]** = sau.

#### 5.8.1. Luật một trang
1. **[M1]** Giọng bạn đi qua game, nghe to/nhỏ theo **khoảng cách giữa hai nhân vật**. Tường đá nuốt gần hết: **khác buồng chỉ còn tiếng ù**. Muốn nói xuyên buồng thì gõ tường.
2. **[M1]** Game đo **độ to thật** của giọng bạn ra 4 mức: **V0 Im · V1 Thì thầm · V2 Nói thường · V3 To**. Đèn dầu cạnh chân dung cho thấy mức hiện tại. Chỉ con số 0–3 này được gửi cho chủ phòng; không ghi âm.
3. **[M1]** **Trước khi nói, nhìn đèn dầu:** vòng ngoài sáng tới nấc nào thì nói tới mức đó an toàn ngay chỗ này. Vùng che tiếng có viền nhìn thấy được và nhãn "che −1/−2". Giữ H để xem "tai" của lính.
4. **[M1]** **Giọng là tiếng động.** Lính nghe thì khựng, quay mặt về phía bạn, nghe đủ lâu thì đi tới xem. **Chỉ bị phạt nếu lính thấy điều sai** (bạn ở chỗ khả nghi, đang làm việc cấm). Tiếng cười to lần đầu mỗi giai đoạn chỉ làm lính giật mình "!". **Giọng không bao giờ tăng Cảnh giác.**
5. **[M1]** **Lúc phải im:** điểm danh và khám người. Nói thường bị +15, nói to +25 Nghi ngờ.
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
| V3 | ≥ N + 8 dB | ngọn bùng đỏ |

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

- **Đi xem:** rời lộ trình, đi 60 px/s tới vị trí người nói lúc nghe, nhìn quanh 3000 ms (nón quét ±90°), về lộ trình. Thấy điều sai → phạt theo 5.3. Không thấy gì → 0; nếu ≥ 2 tù đứng trong 1 ô của nhau ngoài vùng che và ngoài giờ cơm: quát "Tản ra!" và **đứng canh tại chỗ 10 000 ms**.
- **Giờ ngủ trong buồng:** lính đi tới cửa buồng, rọi đèn 3000 ms; thấy điều sai (đang ghép đồ, chỗ giấu đang mở, nhân vật ở ngoài buồng) → phạt.
- **Đêm 30:** nghe V2+ → **chạy 85 px/s tới chính nhân vật người nói**, bám vị trí hiện tại 5000 ms; chạm mới bắt. Luật "V3 đầu tiên chỉ !" không áp dụng.
- **Cai Hứa:** như lính; Nghi ngờ do thấy ×1,5.
- **Điểm danh/khám người:** V1: 0 · V2: "Im!" +15 · V3: +25; tối đa 1 lần mỗi 5000 ms mỗi người.
- Cảnh truyện, cảnh riêng, lúc lật phiếu: giọng không tính.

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
| | `night30.chaseSpeed` · `night30.trackMs` | 85 px/s · 5000 |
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

### 5.9. Online, chơi đơn, AI

#### 5.9.1. Mô hình
- Phòng bằng **mã 5 ký tự** (bảng 31 ký tự, bỏ 0/O/1/I), tối đa 4 người, chủ phòng **duyệt** người vào. Không ghép trận công khai.
- **Chủ phòng giữ trạng thái**: mô phỏng 20 Hz; máy khách gửi lệnh có số tick; ảnh chụp trạng thái 15 Hz; dữ liệu đi hình sao qua chủ phòng; giọng đi lưới đầy đủ (4 người = 6 kết nối). TURN từ M1. Chi tiết: TECH.md.
- Chủ phòng phải là máy tính. Điện thoại chỉ làm máy khách [M2].
- Chơi đơn dùng chung đường "lệnh → mô phỏng" với kết nối giả trong bộ nhớ.
- Không pha nào đòi phản xạ < 200 ms. Lệnh tới chủ phòng ≤ 150 ms là chơi tốt.

#### 5.9.2. Thông tin riêng
Chủ phòng chỉ gửi cho mỗi máy phần riêng của người đó: thẻ bí mật, lựa chọn ở cảnh riêng, dòng "Cái dáng đi này…", chỗ giấu phần 3. Cảnh riêng nhìn từ ngoài giống hệt nhau (dòng công khai cố định 25 s dù chọn gì). Chủ phòng và bản lưu về kỹ thuật chứa mọi bí mật — chấp nhận với nhóm bạn, ghi trong TECH.md.

#### 5.9.3. Mượn nhân vật & vào/ra
- Người chơi đổi (1–4) sang nhân vật đang do AI giữ; ai cầm trước được trước. Đổi về → nhân vật trở lại AI. Người mượn không thấy thẻ bí mật, không chọn ở cảnh riêng.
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
- Chọn **nhân vật chính** lúc bắt đầu; thẻ và cảnh riêng của nhân vật đó là của người chơi. Đổi sang 3 nhân vật kia bất cứ lúc nào (1–4). Không mic. Ping chỉ dùng cho "Làm ngay".

#### 5.9.7. AI tối thiểu

| Trạng thái | Khi nào | Hành vi |
|---|---|---|
| **Theo lịch** | Ban ngày, mặc định | Đi theo đường ray vẽ sẵn mỗi ngày (điểm danh → khu làm → nhà ăn → sân → buồng). Không bao giờ tăng Nghi ngờ. Không tự nhặt đồ |
| **Theo** | Ban đêm mặc định; hoặc phím R | Đi theo vệt bước của người dẫn (hàng đợi vị trí, trễ 20 px). Người dẫn rón rén → AI rón rén. **AI không bị phát hiện chừng nào người dẫn chưa bị phát hiện.** Hành lang hẹp: người chơi đi xuyên AI |
| **Chờ** | Phím R | Đứng yên; nếu có ô bóng tối đánh dấu trong 3 ô thì vào đó. AI đang Chờ ở nơi khả nghi/cấm **có thể bị thấy** |
| **Làm ngay** | Ping lên điểm tương tác khi AI ≤ 24 px và có kỹ năng phù hợp | Làm ngay tại chỗ |

- Không A\*, không làm việc từ xa, không tự nhặt đồ. Mục tiêu bí mật: chỉ Hai Lò (7.4).
- **Luật thiết kế:** không câu đố nào đòi hai nhân vật thao tác chính xác trong cùng một giây; mọi yểm trợ là trạng thái kéo dài ≥ 8000 ms.

---

## 6. Kẻ địch & đỉnh điểm

### 6.1. Bảng chỉ số

| id | Đối thủ | Tuần / đuổi (px/s) | Nón nhìn | Nghe tiếng động | Khi chạm / thấy | Có từ |
|---|---|---|---|---|---|---|
| `guard_patrol` | Lính khố xanh tuần | 40 / 85 | 72 px, 70° (đêm 48 px) | Mức ≥ 2 trong 64 px; mức 3 trong 160 px | Ngày: phạt theo 5.3. Đêm 30: bắt. Mất dấu 5000 ms thì bỏ đuổi | M1 |
| `guard_post` | Gác đứng (gác kho, hành lang, bàn rèn, trạm xá, phòng thăm) | đứng; xoay 90° mỗi 4000 ms | 96 px, 50° | Mức ≥ 1 trong 96 px | Như lính tuần; rời chỗ tối đa 6 ô khi đi xem | M1 |
| `clerk` | Thư ký văn phòng | đứng ở bàn | 64 px, 90°; nhìn bàn 80% thời gian, ngẩng lên 1000 ms mỗi 5000 ms | Mức ≥ 1 trong 64 px | Thấy trong văn phòng → nơi cấm (+40) | M2 (M1: văn phòng trống cố định) |
| `searchlight` | Đèn pha tháp canh (đêm 30) | quét 30°/s (Cảnh giác 2: 40°/s) | vệt 24 × 160 px | — | Cảnh giác +1 (tối đa 1 lần mỗi 10 s); lính tuần gần nhất chạy tới chỗ bị chiếu | M2 (M1 không có) |
| `cai_hua` | Cai Hứa (đêm 30; ban ngày chỉ cảnh truyện và H3) | 45 / 90 | 96 px, 70°; đèn bán kính 40 px | Mức ≥ 1 trong 80 px | Bắt ngay. Khải giữ chân tối đa 6000 ms. Không bị Vật ngã | M2 (M1: chỉ ở H3) |
| `suspect` ×3 | Nghi phạm (một là kẻ chỉ điểm) | 40 / — | 72 px, 70° (chỉ để "thấy" việc cấm) | — | Không bắt; kẻ thật báo cáo sau 20 s | M1: 1 nghi phạm cố định |
| `bay_than` | Bảy Thận (lính tuần sân 28–29; gác cổng phụ đêm 30) | như lính tuần | như lính tuần | như lính tuần | Như lính; đêm 30 ở cổng phụ: có `giup_bay_than` + giấy thông hành → ngoảnh mặt | M2 |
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
| K4 Mái – tường biển – bãi lạch – cổng phụ | — | — | — | Đèn pha, 1 tuần chân tường biển, 1 tuần bãi lạch, Bảy Thận ở cổng phụ, **Cai Hứa** từ 23:00 (lộ trình sân trong → xưởng → tường biển, vòng 90 s). Kẻ chỉ điểm báo (nếu `!chi_diem_lo`): +1 tuần bãi lạch lúc 0:05 (23:40 nếu `lo_ke_hoach`) |

### 6.3. Đỉnh điểm: Đêm 30 (21:00 → 0:15)

| Giờ truyện | Thời gian thực | Tốc đồng hồ | Diễn biến |
|---|---|---|---|
| 21:00–23:50 | 340 s | 2 s/phút | **17 tràng pháo lẻ**: tràng n bắt đầu ở giây 12 + 20n (n = 0…16), dài 4 s; HUD báo trước 2 s (tiếng diêm xòe). Út mở khóa buồng nữ (8000 ms), leo mái tới cửa sổ buồng nam. Dũa được trong tràng pháo |
| 23:50–23:55 | 10 s | — | Cúng Giao thừa trong buồng: lặng, không điều khiển. HUD: "Lặng." Mic vẫn mở |
| 23:55 | — | dừng | **H5** nếu đủ điều kiện (5.7) |
| 23:55–0:00 | 10 s | 2 s/phút | Không pháo, giờ ngủ |
| 0:00–0:10 | 150 s | 15 s/phút | **Pháo nổ liền**: che tiếng mức 3 liên tục; lính không nghe giọng. Dũa nốt, Hai Lò nhấc song, ra sân, chìa xưởng (1000 ms) → thang trong xưởng → mái xưởng → tường biển; hoặc sân sau → cổng phụ |
| 0:10–0:15 | 75 s | 15 s/phút | Pháo thưa (giọng −1 [M2]). Móc dây móc (2000 ms), mỗi người xuống 3000 ms → bãi lạch dưới đèn pha → thúng (lên 2000 ms). **Thúng rời đúng 0:15** |

- **Song sắt:** 2 thanh × 30 000 ms dũa cộng dồn; Hai Lò nhấc mỗi thanh 3000 ms. Cần cả 2 thanh để ra.
- **Dũa ngoài tiếng che:** có 300 ms ân hạn (thanh tiến độ khựng, đèn nháy đỏ); quá 300 ms → Cảnh giác +1 (tối đa 1 lần mỗi 20 s), lính gần nhất đi xem.
- **Báo động** (Cảnh giác lên 2 trong đêm 30): đồng hồ nhảy tới 0:14 và đứng đó 60 s thực; ai chưa lên thúng khi hết 60 s thì bị bắt; thúng rời.
- **Bị bắt:** lính/Cai Hứa chạm → rời đêm 30, vật cốt truyện mang theo mất.
- **Hai đường ra** (chọn bằng cách đi): **mái** (cần chìa xưởng + dây móc) hoặc **cổng phụ** (cần `giup_bay_than` + `fake_pass`; Khải hoặc người mang giấy trình 3000 ms). Ai đi qua ngưỡng ra đầu tiên (đỉnh mái xưởng / cổng phụ) quyết định `duong_ra`.
- **Phục kích (KT5):** nếu `bep_khai && !bep_thu_nhan`, Cai Hứa đứng ở chân tường biển từ 0:00. `duong_ra == mai` → nhân vật đầu tiên xuống dây móc kích hoạt cảnh phục kích → mọi người bị bắt → KT5. `duong_ra == cong_phu` → không phục kích; ai sau đó vẫn đi mái sẽ gặp Cai Hứa đứng đó (bị bắt từng người nếu bị chạm).
- **Thư cho mạ (đêm 30):** Tí chui lỗ rào phía chợ ở góc sân sau → đi vòng 60 s → đưa thư → quay lại bãi lạch.

---

## 7. Cấu trúc màn & tiến trình

### 7.1. Bốn khu (mỗi khu 2–3 màn hình; `level-designer` chốt bản đồ)

| Khu | Gồm | Kích thước gợi ý | Dùng khi | Kết nối & tường chung |
|---|---|---|---|---|
| **K1** | Buồng nam, hành lang buồng, sân trong, sân sau, hầm biệt giam, phòng thăm ở cổng chính, bảng tin | 60 × 34 ô | 27–30 | Hầm chung tường với góc gõ buồng nam. Ô thoáng buồng nam → sân sau (Tí). Cửa sổ song buồng nam nhìn ra mái thấp |
| **K2** | Xưởng rèn (lò rèn, bàn rèn, đống sắt, kho xưởng), nhà ăn, buồng nữ | 60 × 34 ô | 27–30 | Xưởng ↔ nhà ăn: cửa rộng mở ban ngày (≤ 12 ô qua cửa → nghe được). Buồng nữ có mái nối sang mái buồng nam (Út) |
| **K3** | Bếp, kho bếp, hành lang VP, văn phòng (3 tủ), trạm xá | 45 × 34 ô | 27–29 | Bếp ↔ nhà ăn qua ô phát cơm (song sắt). Ô thoáng trên cửa văn phòng (Tí) |
| **K4** | Mái xưởng, tường biển, tháp canh, bãi lạch (miếu nhỏ + 6 gốc cây = 6 điểm giấu thúng), cổng phụ, lỗ rào phía chợ | 90 × 34 ô | Chỉ đêm 30 | Mái xưởng qua thang trong xưởng (chìa xưởng) |

Phòng chờ: bản đồ riêng nhỏ (1 buồng + sân, ~30 × 17 ô).

**Ghi chú cho `level-designer` (bắt buộc, từ story):**
- **Hầm biệt giam:** ≥ 2 ô hầm cạnh nhau (Ông Cả ở một ô từ chiều 27; người chơi bị biệt giam ở ô kia), và **một ô hầm chung tường đá với góc gõ buồng nam** (W2, W3, gõ với đồng đội).
- **3 chỗ giấu giả** cho bẫy tin giả, nhìn thấy được và lính lục được bằng hoạt cảnh: **chum nước** ở nhà ăn (K2), **bao trấu** ở kho bếp (K3), **xà nhà** ở xưởng (K2). Không trùng với chỗ giấu thật.
- **Bãi lạch (W4):** 1 **miếu nhỏ** + **6 gốc cây** là 6 điểm chọn, trong đó ≥ 4 cây phi lao và ≥ 3 cây **cụt ngọn** nhìn rõ ở 16 px; cây phi lao cụt ngọn thứ 3 tính từ miếu nằm **phía khuất đèn pha** (thúng thật). *Phi lao trên bãi cát miền Trung 193x: cần kiểm chứng; nếu sai đổi cây theo story §10.6, giữ nguyên luật đếm.*
- **W1:** hình con cá khắc trên tường buồng nam, miệng quay một hướng rõ; viên gạch đúng ở hàng sát nền, thứ 3 theo hướng miệng cá (story §10.1).
- Xưởng ↔ nhà ăn qua cửa ≤ 12 ô (ván 2 người nghe được nhau).

### 7.2. Tiến trình theo ngày

| Phần | Nội dung | Mảnh/kỹ năng mới | Thời lượng |
|---|---|---|---|
| Mở đầu | Bị giải vào lao, tiếng gõ đầu tiên | — | 1,5 phút |
| **Ngày 27** (hướng dẫn) | Thì thầm (Ông Cả Sóng), P1, P2, **H1**, Ông Cả bị giải xuống hầm, W1, W2 | Đổi nhân vật, yểm trợ kéo dài, gõ tường 4 từ, Hội ý | 8–10 phút |
| **Ngày 28** | Buổi thăm P5, P3, P4, P9/P7 (nếu đi đêm), Hai Lò bị gọi, **H3**, W3 | Nồi nước lá, bánh tét, giờ búa, đường đêm A/B, kẻ chỉ điểm | 9–11 phút |
| **Ngày 29** | W4, P6, P7, P8, P9, P10, đối chất | Văn phòng, cổng phụ | 9–11 phút |
| Ngày 30 | Hoạt cảnh | — | 0,7 phút |
| **Đêm 30** | Dũa theo pháo, H5, đường ra, thúng | Pháo, đèn pha, Cai Hứa | ~10 phút |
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
| `bep_khai` 🔒 | bool | Cảnh riêng 17:30 ngày 28: người cầm Hai Lò chọn Khai; AI: `gan_bo[hai_lo] < 50` | 2 dấu hiệu ngày 29, đối chất, đêm 30, **KT5**, "Sự thật" | Cai Hứa phục ở chân tường biển |
| `bep_thu_nhan` | bool | Đối chất 19:00 ngày 29, `bep_khai` = true, Hai Lò chọn Thú nhận (AI luôn thú nhận) | Đêm 30, **KT5** | Hai Lò báo Cai Hứa giờ giả 1:00 → không phục kích |
| `nho_gui_tin` 🔒 | bool | Thư (đã viết) đến tay o Lài ở buổi thăm 28 hoặc mạ Tí (đêm 30, lỗ rào chợ) | Cảnh kết | Mạ Tí trên ghe ở bến (kết có người lên thúng) |
| `day_chu` 🔒 | bool | Trò chuyện Khải↔Tí ở 3 ngày khác nhau (27, 28, 29) | Thư cho mạ, cảnh kết KT1 | Tí tự viết thư; trong KT1 Tí đọc to những cái tên |
| `lo_ke_hoach` | bool | Thanh Nghe lỏm đạt 100 (1 lần/ván) | Tối cùng ngày, đêm 30, "Sự thật" | Tịch thu 1 đồ cấm tối đó; kẻ chỉ điểm báo sớm 23:40 nếu `!chi_diem_lo`. Không đổi Cảnh giác |
| `cho_nhau` | bool | H5 = a | Đêm 30, câu thoại kết | Khóa tương tác song đến khi người muộn tới (≤ 60 s) |
| `co_nguoi_bi_thuong` | bool | Hai Lò dùng Vật ngã | **KT1**, câu thoại KT2 | Mất kết thúc thật |
| `duong_ra` | enum `none` / `mai` / `cong_phu` | Nhân vật đầu tiên qua ngưỡng ra | **KT5** | Phục kích chỉ ở `mai` |

🔒 = thuộc mục tiêu bí mật, chỉ lộ ở "Sự thật".

**Số:** `canh_giac` (0–2) · `gan_bo[4]` (0–100) · `so_phan_so` (0–3: số phần Sổ Chạp do người **đã lên thúng** mang theo, tính lúc 0:15).
**Biến cấu hình ván:** `chi_diem_id`, `seed`, `mode` (solo/online), `ears_on` (Lính nghe được).
**Tính lúc kết:** `so_nguoi_len_thung` (0–4).

### 7.4. Hai Lò — kịch bản phản bội (bi kịch, không đùa)
- **27 tối:** câu thoại báo trước (lo thuế rượu).
- **28, 17:30, cảnh riêng 25 s:** Cai Hứa nói nhỏ, nhắc tên vợ, hai con. Không nhạc. Online: mic người cầm Hai Lò cắt tại máy, họ không nghe ai. Chọn **Khai** / **Im lặng**. Lời khai luôn là đường mái.
- **Khai → 2 dấu hiệu công khai ngày 29:** (1) 11:00 bát Hai Lò có thêm khúc cá, ông không ăn (tương tác bát: "Ông để nguyên, không đụng đũa."); (2) từ 12:00 lính tuần sân sau thêm điểm dừng ở chân tường biển.
- **Im lặng →** sáng 29 Hai Lò +30 Nghi ngờ; tối 29 một câu thoại nặng nề.
- **Đối chất 19:00–21:00 ngày 29** (lời: story §7.3.a). Hành động "Hỏi chuyện chú Hai Lò" ở buồng nam (ai cũng bấm được, Hai Lò phải đang ở buồng nam, mở cảnh chung; lính hành lang đi ngang mỗi 20 s → khung thoại tạm dừng, phải thì thầm; Út dự được nếu ở cửa sổ song qua đường B). Một lần mỗi ván. **Điều kiện mở, chính xác:**
  - **Nhánh A** (Hai Lò đã khai): `bep_khai && (gan_bo[hai_lo] ≥ 60 || (sign_fish_seen && sign_wall_seen))`. `sign_fish_seen` = có nhân vật bất kỳ tương tác với bát cá hoặc ping vào nó trong giờ cơm 29; `sign_wall_seen` = có nhân vật tương tác với lính đứng ở chân tường biển hoặc ping vào lính đó từ 12:00 ngày 29. Lựa chọn: **Thú nhận** (`bep_thu_nhan`, −20) hoặc **Chối**; AI luôn Thú nhận.
  - **Nhánh B** (Hai Lò không khai): `!bep_khai && gan_bo[hai_lo] ≥ 60`. Khi không khai thì không có dấu hiệu nào, nên nhánh B **chỉ** mở bằng gắn bó. Khung mở dùng câu thay thế ("Chiều qua hắn gọi anh lên. Hắn hỏi chi?", story §7.3.a ghi chú). Kết quả: Hai Lò −10.
  - Hai cờ dấu hiệu là trạng thái tiến độ, không tính vào 12 cờ.
- Lựa chọn khai của người chơi **luôn có hậu quả**; gắn bó chỉ mở cơ hội ngăn.

### 7.5. Bốn kết thúc (xét từ trên xuống; khi thúng rời 0:15 hoặc khi mọi nhân vật đã bị bắt / đã lên thúng)

| Thứ tự | # | Tên | Điều kiện chính xác |
|---|---|---|---|
| 1 | **KT5** (bi kịch) | "Kẻng sớm" | `bep_khai && !bep_thu_nhan && duong_ra == mai` (kích hoạt ngay lúc phục kích) |
| 2 | **KT4** (xấu) | "Tường đá" | `so_nguoi_len_thung == 0` |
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
- **Mục tiêu cân bằng (đo ở M3):** lần đầu ≥ 70% nhóm thoát được ít nhất 1 người (KT2 hoặc KT1); KT1 lần đầu ≤ 15%; trung bình mỗi ngày ≤ 1 lần biệt giam cho cả nhóm.

---

## 9. UI / HUD

Khung 480×270. Phông pixel tiếng Việt có dấu đầy đủ (art-style chốt).
- **Ràng buộc cho `tech-lead` và `pixel-artist`:** dấu tiếng Việt chồng tầng (ễ, ặ, ỗ, Ấ…) cần **chiều cao dòng ≥ 9 px** ở độ phân giải nội 480×270 (chữ thường không dấu ≥ 5 px, cộng dấu chồng hai tầng phía trên và dấu nặng phía dưới không đè dòng kề). Mọi giới hạn độ dài chữ trong story (khung thoại ≤ 2 dòng, ≤ 80 ký tự; bong bóng đêm 30 ≤ 40 ký tự) giả định mức này. Phông và kích thước phải được kiểm bằng một trang thử chứa đủ 134 ký tự có dấu trước M1.

| Phần tử | Vị trí | Nội dung | Mốc |
|---|---|---|---|
| Đồng hồ & ngày | Trên giữa | "28 tháng Chạp · 10:40 · Lao động sáng"; mũi tên + đếm ngược 15 s trước kẻng | M1 |
| Cảnh giác | Cạnh đồng hồ | 2 ô chuông (rỗng/đầy) | M1 |
| Thanh Che tiếng | Dưới đồng hồ (chỉ đêm 30 và khi đang dũa) | Sáng khi có tiếng che; tiếng diêm xòe báo trước 2 s | M1 |
| Chân dung 4 nhân vật | Góc dưới trái | 48×48 (thu nhỏ 24×24 khi không điều khiển), số phím, biểu tượng người cầm/AI, trạng thái Theo/Chờ, sáng khi đồng đội nghe được bạn, viền gợn khi đang nói | M1 |
| **Đèn dầu giọng** | Cạnh chân dung đang điều khiển | Ngọn V0–V3 + **vòng ngoài 3 nấc trần an toàn** + nhãn "che −n" | M1 (online) |
| Biểu tượng mic | Cạnh tên mỗi người chơi | tắt / bật / đang nói / Không mic | M1 (online) |
| Thanh Nghi ngờ | Trên đầu nhân vật | 16×2 px, hiện khi > 0 | M1 |
| Đèn khám | Trên đầu nhân vật | Hiện 60 s trước 17:00 | M1 |
| Túi | Góc dưới phải | 1–2 ô; đồ cấm bọc lá chuối/giấy báo | M1 |
| Bảng kế hoạch (Tab) | Toàn màn | Mảnh đã có / còn thiếu, đường ra khả thi, Sổ Chạp, ghép đồ, bảng mã gõ đã học, bản đồ (lộ trình gác nếu W3, vị trí thúng nếu W4) | M1 (rút gọn) |
| Thẻ bí mật | Trong bảng kế hoạch, tab riêng | Chỉ máy người cầm ban đầu | M1 |
| Thanh tiến độ hành động | Trên đầu nhân vật | Vòng tròn, ghi "cộng dồn" nếu giữ tiến độ | M1 |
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

- **Âm thanh (script):** kẻng (điểm danh, cơm, báo động); 4 âm sắc gõ; dũa; pháo lẻ (4 s), pháo liền nhiều lớp, pháo thưa; tiếng diêm xòe báo trước; nền che tiếng (búa rèn, bát đũa, lửa bếp); "cạch" ping; "xột xoạt" nghe lỏm; kẻng ngắn thử vọng; sóng lạch; nhạc sáo tổng hợp ăn nhịp tiếng gõ.
- **Art (script):** hệ ghép thân/đầu/áo ~14 bộ sprite (4 hướng × đi 4 khung + rón rén 2 + kỹ năng 2); chân dung 48×48 × 3 biểu cảm; đèn dầu 4 ngọn + vòng 3 nấc; biểu tượng tai, "…/?/!"; viền vùng che (tàn lửa, hơi, bát đũa, khói); bọc lá chuối/giấy báo; bảng màu ~24 màu, 3 bậc Tết; ban đêm lớp tối + vòng sáng đèn.

---

## 12. Phạm vi — Không làm trong v1

- Bối cảnh hiện đại "Bốn Người Bị Oan".
- KT6 "Lửa và tro", nhánh trả thù của Út.
- Ngày 25–26; chuyển trại; chó gác; đường cống; khu giặt, khu vườn.
- Biến thể vị trí đồ theo seed; phương án Hội ý ẩn lần 2+; Sổ tay đầy đủ (lý lịch, câu đố đã giải).
- 12 đồ, 5 công thức, 3 món đã cắt (concept mục 13); tiền tệ, đổi chác, chỉ tiêu lao động.
- Hội ý H2, H4 dạng bỏ phiếu.
- Nhiều người một máy, chia màn hình, Steam Remote Play, ghép trận công khai, chuyển chủ phòng liền mạch.
- Điện thoại làm chủ phòng; cam kết iOS.
- Giọng: nhận dạng nội dung lời nói (loại vĩnh viễn), bộ lọc đổi giọng, thì thầm qua ống nước, kênh ngoài lề lúc tạm nghỉ, "tật" nghe lỏm của tai mắt.
- Lồng tiếng, trình tạo đố chữ ngẫu nhiên, đồ trang trí, đổi phím trước M3.

---

## 13. Mốc M1–M3

### M1 — Lát cắt dọc "Ngày 28 Tết"
**Nội dung:** K1 + K2 + hành lang VP và văn phòng của K3. Tí, Hai Lò, Út đủ kỹ năng; Khải chỉ AI Theo lịch + phiếu bầu. Trạng thái đầu = đã xong ngày 27 (có dũa trong chỗ giấu, 4 từ gõ). Một ngày 28 đầy đủ (~8 phút) có nút "Đợi". P3, P4, W3. Cảnh riêng Hai Lò. H3 rút gọn (a, c), xếp hàng, Cai Hứa đi dọc hàng. Một nghi phạm cố định làm kẻ chỉ điểm (thử Nghe lỏm, `lo_ke_hoach`). Lính tuần + gác đứng. Kết lát cắt: 90 s đêm 30 rút gọn (dũa 1 thanh, pháo lẻ + 60 s pháo liền), "Sự thật" mini, kênh ngoài lề mở lại. Online 2 máy: phòng bằng mã, AI thế chỗ khi rớt, mượn nhân vật, ping, tạm nghỉ. Art & âm thanh thật cho kẻng, gõ 3 âm sắc, pháo, dũa, búa rèn, bát đũa.
**Giọng:** **M1a = bậc B** (mic đo mức, giọng qua Discord) → **M1b = bậc A** với tập con [M1] ở 5.8. Bộ thử mic giả. **Producer chốt lịch người thật trước khi M1 bắt đầu.**

**Tiêu chí hoàn thành (QA):**
1. Chơi đơn 5:30 → hết đêm 30 rút gọn không kẹt. P3, P4, W3 giải được chỉ bằng đổi nhân vật.
2. Online 2 máy: tạo phòng, vào bằng mã, mỗi máy camera riêng; hai nhân vật ở hai khu cùng lúc không lỗi hiển thị.
3. Cảnh riêng Hai Lò không hiện trên máy kia; máy kia thấy dòng công khai đúng 25 s dù chọn gì.
4. Rút mạng máy khách 10 s → nhân vật về AI; vào lại → lấy lại nhân vật và thẻ bí mật.
5. "Đợi" chỉ tua khi cả hai Sẵn sàng.
6. Khám 17:00 chọn đúng người Nghi ngờ cao nhất (≥ 30); đèn báo hiện trước 60 s.
7. Dũa ngoài pháo > 300 ms → Cảnh giác +1, chỉ máy người dũa hiện thông báo riêng. Dũa trong pháo → không tăng.
8. Một ngày đo 7,5–9 phút thực khi chơi bình thường.
9. Hiệu chỉnh 3 bước ≤ 20 s; bỏ qua dùng mặc định; kéo độ nhạy +4 dB → F/W/N +4 dB.
10. Khu hợp lệ, cách lính 1 ô, thì thầm 5 s → "…", lính quay mặt, Nghi ngờ +0. Cách 2 ô → không phản ứng.
11. Cách 2 ô nói thường: 1 s đầu "?"; tổng 3 s trong 10 s → lính đi xem 3 s; khu hợp lệ không làm gì → +0; khu khả nghi → +15 rồi +10/s.
12. V3 lần đầu trong giai đoạn → chỉ "!"; lần hai → đi xem. Không lần nào giọng tăng Cảnh giác.
13. Trần an toàn: cách lính 2 ô chỗ trống → vòng sáng tới V1; vào vùng lò rèn giờ búa → tới V2 + "che −2"; nói vượt trần → ngọn đỏ ngay.
14. Hai buồng cách 1 tường đá: người nghe đoán đúng ≤ 1/5 từ nhưng nghe tiếng ù; cách 2 tường: câm.
15. Vùng lò rèn giờ búa, nói thường 10 s, lính cách 2 ô → không phản ứng.
16. Báo nhầm: quạt/TV nền −45 dBFS, im 60 s → 0 lần V1; gõ phím 60 s → V1 ≤ 2 lần, 0 lần V2.
17. Từ chối mic → Không mic, chơi hết lát cắt bằng chữ thì thầm + ping; chữ thì thầm cạnh lính → "…" như V1.
18. Cảnh riêng: người cầm Hai Lò đếm 1–25, máy kia không nghe số nào; không có gói âm thanh nào rời máy họ trong 25 s.
19. Không gói âm thanh nào tới máy chủ báo hiệu; kênh `rel` tới chủ phòng chỉ chở mức 0–3 (1 byte) và trần an toàn (1 byte).
20. Loa ngoài cả 2 máy: bước kẻng phát hiện vọng, bắt buộc Nhấn để nói; 5 phút chơi → ≤ 1 lần lên mức do vọng.
21. Trễ miệng–tai ≤ 400 ms mạng nhà, vẫn đạt khi ép TURN.
22. Pháo liền: V3 cạnh lính → không phản ứng; cách 10 ô trên mái vẫn nghe V3. Đêm 30 ngoài pháo: V2 cách lính 3 ô → lính chạy tới nhân vật người nói và bám theo.
23. Giới hạn: tệp "hét tối đa" từ máy A → đỉnh đầu ra giọng ở máy B ≤ −3 dBFS.
24. Bấm M → mức tính thêm 1000 ms; không bật lại trong giai đoạn; giai đoạn sau bật được.
25. Ván 2 người: lịch đặt hai nhân vật chung khu cả 2 buổi; log "% thời gian nghe được nhau" có ghi.
26. Bậc B (tắt cờ giọng): chạy hết lát cắt, lính vẫn nghe mức mic, ping hiện cho mọi người.
27. Tiêu chí 10, 11, 12, 15, 16, 18, 19, 22, 23, 24 chạy tự động bằng bộ thử mic giả.
28. `npm run build` qua.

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
**Nội dung:** đủ ngày 27–29 + đêm 30; 4 khu; 10 câu đố + 4 đố chữ/gõ; Khải đủ kỹ năng; kẻ chỉ điểm xoay vòng 3 × 2 manh mối; H1, H3 đủ 3 phương án, H5; đèn pha, Cai Hứa, thư ký, Bảy Thận, cổng phụ; 4 kết thúc + "Sự thật" đủ; online 3–4 người; điện thoại (chơi đơn rút gọn + máy khách online thử nghiệm). Giọng: bảng Cai Hứa & nghi phạm, cửa gỗ, bếp & pháo thưa, chữ nói, 8 câu nhanh, đề nghị Không mic, chỉ báo trực quan, preset "Cả phòng dùng chữ", phòng chờ có lò rèn; bước thì thầm và luật "chụm đầu" chỉ nếu số liệu M1 cần.
**Tiêu chí hoàn thành:**
1. Chơi đơn trọn ván 40–55 phút, đạt được cả 4 kết thúc bằng các đường đã thiết kế (QA có kịch bản cho từng kết thúc).
2. Mỗi câu đố hợp tác giải được bằng đổi nhân vật; mỗi nguyên liệu có bản dự phòng (thử: bị tịch thu → làm lại được).
3. Bẫy tin giả, H3 đúng/sai, Út nhận ra: mỗi đường bật/không bật `chi_diem_lo` đúng bảng 7.3 với cả 3 `chi_diem_id`.
4. Mỗi cờ trong 7.3 bật đúng điều kiện và được đọc đúng chỗ (QA đối chiếu từng hàng).
5. Đêm 30: 17 tràng pháo đúng lịch; báo động nhảy 0:14 + 60 s; phục kích chỉ ở `duong_ra == mai`.
6. Online 4 người: 2 người rớt và vào lại, chủ phòng rời → "Làm chủ phòng" tải điểm lưu giai đoạn, mất ≤ 140 s.
7. Ván 4 người thật: người biệt giam gõ được với góc gõ buồng nam và nghe tiếng ù.
8. Điện thoại Android Chrome: chơi đơn hết ngày 27; vào phòng online làm máy khách, mic chạm bật/tắt.
9. `npm run build` qua; 60 fps trên laptop yếu tham chiếu (TECH chốt máy).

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
4. **(chủ dự án)** Điện thoại là máy khách online chính thức của v1 hay chỉ "thử nghiệm"? Có mốc cứng ra mắt trước Tết không?
5. **(chủ dự án)** Tài khoản Cloudflare/VPS: ai đứng tên, ai trả phí (ước 0–6 USD/tháng).
6. **(chủ dự án)** Kênh bán và mô hình "chỉ chủ phòng mua"; bản web miễn phí dừng sau H3 ngày 28.
7. **(narrative-writer)** `story.md` đã có phần lớn. Còn: câu thứ 2 cho câu đố gõ ở hầm (GDD cần 2 câu); lời quát "Tản ra!" và câu lính khi rọi đèn vào buồng; câu mẫu hiệu chỉnh mic; lời lính rơm ở phòng chờ. **Sửa cho khớp GDD:** story §8 ghi H5 "giữa hai tràng" — GDD chốt H5 lúc 23:55 **không có pháo** (tràng lẻ cuối kết thúc trước 23:50). Kiểm chứng còn mở: xem story §13.
8. **(level-designer)** Các ghi chú bắt buộc ở 7.1.
9. **(design-critic)** Luật "Tản ra! + đứng canh 10 s" (thay cho cộng Nghi ngờ khi thì thầm cạnh lính) có đủ căng không, hay cần thêm hình phạt nhẹ? Đề xuất của designer: đo ở M1 (V2, V4) rồi mới quyết.
