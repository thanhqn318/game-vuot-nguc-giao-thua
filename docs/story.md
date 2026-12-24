# Vượt Ngục Giao Thừa — Nhà lao Cửa Lạch · Story bible

> Người viết: `narrative-writer`. Nguồn: `CLAUDE.md`, `studio/pitches/owner-vuot-nguc-final.md` (gọi tắt "concept").
> Đã khớp với `docs/GDD.md` v1.5 (§3.8.a, giờ, cờ, tên gọi, mã gõ, kết thúc, chốt M2 ở GDD §14 mục 9). Chỗ nào lệch thì **GDD đúng**, báo writer sửa.
> Mọi chỗ còn ghi **[đề xuất]** là đề xuất chưa được designer chốt.
> Mọi chỗ ghi **[Mới bổ sung]** hoặc **[Chuẩn hóa M2/M3]** là phần hoàn thiện phục vụ trực tiếp M2 và M3.
> Mọi dữ kiện lịch sử chưa chắc đều ghi **(cần kiểm chứng)**. Danh sách gộp cho đội ở mục 14.2.
> **[T-056, 2026-12-23]** Đã đồng bộ lời M2 với `docs/GDD.md` v1.9 và spec M2 (`docs/design/M2-noi-dung-day-du.md`, D3–D25, §1.6).
> **[T-056 #8 + T-063, 2026-12-24]** Đã khớp `docs/GDD.md` v2.0 (sửa đợt 11) và spec M2 D26, D27: chủ dự án **giữ** đường B đêm 28–29
> và lỗ rào phía chợ đêm 30. Mục đổi: §3.8.b, §3.9 (mới), §7.2, §7.2.h (mới), §7.3, §7.3.a, §7.4, §8, §8.2 (mới), §12.5, §13, §14.2.
> Chữ trong game nằm ở `src/data/storyFull.ts` (M2), `src/data/storyM1.ts` (M1), `src/data/puzzles.ts` (đố chữ). Tên khóa ghi trong `[ ]` ở từng mục.
>
> **Quy ước khung thoại:** mỗi khung ≤ 2 dòng, ≤ 80 ký tự. Mỗi cảnh ≤ 6 khung.
> Chữ trong `( )` là chỉ dẫn sân khấu, không hiện ra. `[biến]` là chỗ game điền vào.
> **Quy ước `BitmapText` (`font-vn-18`, 12+):** mọi chuỗi hiển thị trong game (thoại, bảng kế hoạch, đố chữ, nút, thẻ kết, Sự thật, Ghi chú lịch sử) dùng tiếng Việt có dấu tự nhiên, **không dùng `<`, `>`, `→`**.
> `TECH.md` chưa có. Mọi giới hạn ký tự ở đây giả định font pixel có dấu tiếng Việt chồng tầng
> (ví dụ "ễ", "ặ", "ỗ"): cần cao ≥ 9 px mỗi dòng ở độ phân giải 480×270. `tech-lead` và `pixel-artist` cần xác nhận.

---

## 1. Thế giới & giọng điệu

### 1.1. Một đoạn
Tháng Chạp năm 193x. **Cửa Lạch** là một thị xã nhỏ ven biển miền Trung (hư cấu, không gắn với tỉnh nào).
Ở đó có một cửa lạch nông, một xóm chài, một cái chợ, và một nhà lao tỉnh xây bằng đá ong và đá biển.
Ba mặt nhà lao là tường. Mặt thứ tư là tường biển, nhìn xuống bãi lạch, có tháp canh đèn pha.
Trong lao có người bị bắt vì nấu rượu, buôn muối, đánh nhau. Có người bị bắt vì viết báo, rải truyền đơn.
Ai cũng muốn được về ăn Tết. Không ai được về.

Năm ngoái, một người tù tên **Tám Mực** (thợ sắp chữ) chết trong lao vào tháng Chạp. Trước khi chết, ông ghi tên
những người tù đã chết ở đây, những cái chết mà giấy tờ ghi là "bệnh", vào một cuốn sổ nhỏ. Tù gọi nó là **Sổ Chạp**.
Ông chia cuốn sổ làm ba phần để không bị mất hết một lần. Năm nay, bốn người tù muốn mang nó ra biển.

### 1.2. Giọng điệu
- **Ấm, kiêu hãnh, có lúc lặng.** Yêu nước bằng việc làm nhỏ: dạy chữ, chia cơm, giữ một cái tên.
- **Người trước, khẩu hiệu sau.** Không ai trong game nói câu cổ động dài. Lý tưởng hiện ra qua lựa chọn.
- **Hài là hài đời sống**: điếu thuốc lào, nồi cơm Tết, Tí lém, chú Hai càu nhàu. Không bao giờ hài ở cảnh phản bội.
- **Bi kịch có lý do.** Kẻ chỉ điểm và Hai Lò (nếu khai) đều là người bị dồn vào đường cùng, không phải quỷ dữ.
- **Không tôn vinh bạo lực.** Không ai bị giết. Lính bị lừa, bị giữ chân, bị làm ngơ. Đánh ngã lính (Vật ngã) là
  một lựa chọn được kể lại bằng giọng tiếc nuối, không bằng giọng hả hê.
- **Phía Pháp và phía cai lính không biếm họa.** Delorme lạnh vì mệt mỏi; Marchand tử tế; Cai Hứa tàn nhẫn vì tham
  và vì sợ mất chỗ; Bảy Thận là lính nghèo. Ác ở đây là cái **hệ thống** làm người ta ác.

### 1.3. Giọng miền Trung — quy tắc chung
- Dùng **từ vựng** miền Trung, không viết **lệch chính tả** để nhại âm (không "dzậy", "hổng", "zìa").
  Người chơi khắp nơi phải đọc trôi.
- Từ dùng được: *răng* (sao), *rứa* (thế), *ri* (thế này), *mô* (đâu), *tê* (kia), *ni* (này), *nớ* (ấy),
  *chi* (gì), *mạ* (mẹ), *o* (cô), *tau/mi/bay* (tao/mày/chúng mày, thân mật), *hỉ* (nhỉ), *hè* (nhé, nhỉ), *rứa hỉ*.
- **Mật độ:** tối đa 1–2 từ địa phương mỗi khung. Câu nào khó đoán nghĩa thì ngữ cảnh phải tự giải nghĩa.
- **Mỗi người một mức:** Tí và Hai Lò đậm nhất. Út vừa. Khải gần như phổ thông (người có học thời đó, nói chữ nghĩa),
  nhưng vẫn lẫn một chữ "rứa", "mô" khi xúc động.
- Không gán giọng một tỉnh cụ thể. Bộ từ trên dùng chung ở nhiều vùng Bắc Trung Bộ và Trung Trung Bộ
  **(cần kiểm chứng: độ phổ biến của từng từ ở mỗi vùng, đặc biệt "tau/mi" và "hè")**.
- **Tiếng Pháp:** chỉ Delorme và Marchand nói, mỗi lần tối đa một cụm ngắn, đúng ngữ pháp, và câu sau hoặc
  ngữ cảnh phải làm rõ nghĩa. Không ai nói kiểu "bồi" để gây cười.

---

## 2. Bốn nhân vật chính

> Mỗi nhân vật: lý lịch · vì sao vào tù · cách nói · thẻ bí mật (chữ hiện trong game) · khuynh hướng AI ở Hội ý · cung truyện theo kết thúc.

### 2.1. Tí Sáo — 15 tuổi
**Lý lịch.** Con một, cha đi ghe mất ngoài biển năm Tí lên bảy. Mạ bán bánh bèo ở chợ Cửa Lạch.
Tí bán báo dạo, thuộc mặt cả chợ, huýt sáo bắt chước được tiếng chim chào mào, tiếng còi lính.
Không biết chữ: bán báo mà không đọc được tờ báo mình bán. Đó là điều Tí xấu hổ nhất, và không nói với ai.

**Vì sao vào tù.** Có người nhờ Tí kẹp một xấp giấy vào giữa báo, rải ở chợ. Tí không đọc được giấy viết gì,
nhưng đoán được. Bị bắt ngày 26 tháng Chạp, giải vào lao sáng 27 (cảnh mở đầu). Phần giấy còn lại Tí giấu
dưới chum gạo ở nhà. Mạ không biết.

**Cách nói.** Nhanh, lém, câu ngắn, hay hỏi ngược. Xưng "con" với Hai Lò, Khải; "em" với Út; "tui" khi cãi.
Đậm giọng chợ: *răng, rứa, mô, chi*. Hay rao như bán báo khi hồi hộp.
> *"Báo đây, báo đây! … À không, quen miệng."*
> *"Răng thầy biết? Thầy đọc trong sách hả?"*

**Thẻ bí mật — "Thư cho mạ"** (hiện trong game, ≤ 4 dòng):
> Dưới chum gạo nhà mình còn một xấp giấy. Mạ không biết.
> Phải nhắn mạ đốt đi trước khi lính tới. Mà Tí không biết viết.
> Nhờ thầy Khải, hay tự học cho kịp? Đưa thư qua buổi thăm, hay tự chui ra chợ?
> Nếu lộ, Cai Hứa sẽ tìm tới mạ.

Tên vật phẩm trong game (đã chốt, GDD 5.4): **"Thư cho mạ"** — trạng thái *chưa viết* / *đã viết*.

**Khuynh hướng AI ở Hội ý:**
| Hội ý | Nghiêng về | Bong bóng *"Con nghiêng về…"* |
|---|---|---|
| H1 | a) Thử tin giả | *"Gài cho hắn cắn câu. Ở chợ con làm hoài."* |
| H3 | c) Im lặng | *"Ở chợ, ai hỏi chi cũng nói không biết."* |
| H5 | a) Chờ | *"Chờ đi. Bỏ ai lại con không chịu mô."* |

**Cung truyện theo kết thúc:**
- **KT1:** có `day_chu` → Tí tự đọc to những cái tên trong Sổ Chạp. Lần đầu Tí đọc được một trang giấy.
  Có `nho_gui_tin` → mạ đã đốt xấp giấy, đang ngồi trên ghe chờ con.
- **KT2:** Tí ra được nhưng biết những cái tên còn kẹt lại. Câu hỏi của Tí: *"Năm sau mình vô lấy hè?"*
- **KT4:** Tí ở hầm, gõ "Đợi". Lần đầu Tí kiên nhẫn.
- **KT5:** Tí bị dẫn đi, màn hình mờ. Không có cảnh bạo lực nào với Tí (ràng buộc tôn trọng trong concept & GDD §4.5).
  Không thêm thẻ kết chưa kiểm chứng về việc tha tù vị thành niên (giữ 3 thẻ kết chuẩn ở §9.4; xem ghi chú §14.2).

### 2.2. Chú Hai Lò — 48 tuổi
**Lý lịch.** Người xóm chài Cửa Lạch. Năm ngoái mùa cá mất trắng, xóm đói. Hai Lò nấu rượu gạo bán lén để cả xóm
có gạo qua tháng Giêng. Bị bắt vì rượu không có tem của sở Thương chính **(cần kiểm chứng: cơ quan quản lý độc quyền
rượu thời đó và cách gọi dân gian "sở Đoan" / "Thương chính")**. Án một năm. Còn ba tháng là mãn hạn.
Vợ là **o Lài**, hai con: **thằng Cò** (9 tuổi) và **con Hến** (6 tuổi).
Trong lao được giao làm bếp vì nấu ăn khéo.

**Cách nói.** Chậm, ít chữ, giọng khàn khói. Xưng "tau", gọi "mi" với Tí (thương), "thầy giáo" với Khải, "con Út" với Út.
Càu nhàu nhưng làm trước khi nói. Hay nói về thời tiết, con nước, nồi niêu — vì không quen nói chuyện lòng.
> *"Gió chướng rồi. Mai lạnh, đứa mô ho thì lại bếp."*
> *"Nói ít thôi. Ăn đi đã."*

**Thẻ bí mật — "Lời đe dọa"** (hiện trong game):
> Ba tháng nữa là chú về. O Lài một mình nuôi hai đứa nhỏ.
> Cai Hứa biết tên vợ con chú. Hắn sẽ gọi chú lên, sớm thôi.
> Khai hay không là việc của chú. Không ai hỏi chú điều này ngoài chú.

**Khuynh hướng AI:**
| Hội ý | Nghiêng về | Bong bóng |
|---|---|---|
| H1 | c) Nhờ bác sĩ Marchand | *"Ông Tây thầy thuốc đó thương người. Tau biết."* |
| H3 | a) Một người nhận | *"Để người lớn nhận. Tụi nhỏ ăn Tết."* |
| H5 | a) Chờ | *"Đi đủ mới đi. Thiếu một, tau không chèo."* (rút cho vừa 40 ký tự đêm 30) |

**Cung truyện theo kết thúc:**
- **Không khai, KT1:** Hai Lò chèo thúng. Câu cuối: *"Mùa ni cá về. Tau biết."*
- **Khai rồi thú nhận (`bep_thu_nhan`), KT1/KT2:** vẫn chèo, nhưng không nói gì suốt chặng. Ai đó (người có `gan_bo`
  cao nhất) đặt tay lên vai ông. Chuộc lỗi không xóa lỗi, nhưng nhóm vẫn đi cùng ông.
- **Khai, không thú nhận, đi cổng phụ (thoát KT5):** ông biết mình đã cứu nhóm khỏi chính lời khai của mình.
  Màn "Sự thật" nói rõ điều đó.
- **KT4:** ở hầm, ông là người gõ "Đợi" đầu tiên.
- **KT5:** ông được thả sau Tết, về làng, vợ con bình yên, không thắp nổi nén nhang. Bi kịch trọn vẹn, không đùa.

### 2.3. Thầy Khải — 34 tuổi
**Lý lịch.** Thầy giáo học ở trường làng **(cần kiểm chứng: chức danh "giáo học" cho giáo viên tiểu học thời đó)**.
Ban đêm dạy chữ cho người xóm chài. Viết bài ký tên giả cho một tờ báo ở kinh thành, kể chuyện dân bị thúc sưu thuế
giữa mùa đói. Bị bắt sáu tháng trước.
Ở trong lao, Khải quen Tám Mực trước khi ông mất. Lần bị gọi lên văn phòng hỏi cung, Khải thấy Cai Hứa
khóa một xấp giấy chép tay vào ngăn dưới của cái tủ ba ngăn. Khải nhận ra nét chữ của Tám Mực: đó là phần 3 Sổ Chạp.

**Cách nói.** Rõ, mạch lạc, có chữ nghĩa nhưng không lên lớp. Dùng ví von dân gian nhiều hơn chữ Hán.
Gọi Hai Lò "anh Hai", Út "Út", Tí "em". Hỏi nhiều hơn khẳng định. Khi xúc động, lộ giọng quê: "rứa", "mô".
> *"Người ta nhớ một cái tên lâu hơn nhớ một con số."*
> *"Em đọc chữ này thử. Không đúng cũng không sao."*

**Thẻ bí mật — "Dạy chữ"** (hiện trong game):
> Tủ văn phòng có ba ngăn khóa. Phần 3 Sổ Chạp nằm ở ngăn dưới.
> Chỉ anh biết điều này. Nói cho ai, nói ở đâu, là việc của anh.
> Anh từng hứa với ông Tám: dạy chữ cho một đứa nhỏ trong lao.
> Thằng Tí mới vô sáng nay.

**Khuynh hướng AI:**
| Hội ý | Nghiêng về | Bong bóng |
|---|---|---|
| H1 | a) Thử tin giả | *"Phải biết ai. Nghi oan người ta còn tệ hơn."* |
| H3 | b) Vạch mặt (nếu có ≥ 1 manh mối), không thì c) | *"Có chứng cứ thì nói. Không có thì im."* |
| H5 | b) Đi trước | *"Những cái tên phải ra được biển. Đi."* |

**Cung truyện theo kết thúc:**
- **KT1:** đưa Sổ cho Tí đọc. Khải im lặng nghe học trò mình đọc những cái tên.
- **KT2:** nhìn về nhà lao: *"Những cái tên vẫn còn trong đó."*
- **KT4:** gõ "Đợi" và nghĩ về những gì chưa dạy kịp.
- **KT5:** Sổ Chạp bị đốt trước mặt Khải. Thẻ kết: *"Khải chép lại được mười một cái tên, bằng trí nhớ."*
  (một tia hy vọng nhỏ, không xóa bi kịch).

### 2.4. Út Rèn — 22 tuổi
**Lý lịch.** Con gái út nhà rèn ở **làng Bến Than** (hư cấu). Lò rèn của cha là chỗ làng tụ tập.
Năm ngoái, chánh tổng đem lính về cưỡng thu ruộng công của làng. Đêm trước đó có một người lạ dẫn lính
đi tắt qua bờ tre vào làng. Út chỉ thấy **cái lưng và dáng đi** của hắn dưới ánh đuốc.
Sáng hôm sau, Út cầm búa đánh trả tên lính đang trói cha. Bị bắt, án ba năm.

**Vì sao làm chung xưởng.** Nhà lao tỉnh ít tù nữ. Cai Hứa thấy tay nghề cô, cho làm ở xưởng rèn chung để sửa
khóa, rèn bản lề cho nhà lao (và ăn bớt tiền công thợ ngoài) **(cần kiểm chứng: tù nam và nữ làm chung xưởng)**.
Tối về buồng nữ.

**Cách nói.** Ngắn, thẳng, ít đùa. Xưng "tui", gọi Khải "anh Khải", Hai Lò "chú", Tí "Tí" hoặc "em".
Hay dùng chữ nghề rèn: *nguội, đỏ lửa, tôi, nện*. Nói ít nên mỗi câu đều nặng.
> *"Sắt nguội thì uốn không được. Phải chờ đỏ."*
> *"Tui không cần ai thương. Cần cái dũa."*

**Thẻ bí mật — "Dáng đi quen"** (hiện trong game):
> Đêm làng Bến Than mất ruộng, có một người dẫn lính vào làng.
> Út không thấy mặt hắn. Út nhớ cái lưng, cái dáng đi.
> Hắn đang ở trong nhà lao này. Út sẽ nhận ra, khi đứng đủ gần.
> Nói ra lúc nào, nói với ai, hay giữ lại — tùy Út.

**Dòng riêng khi nhận ra** (chỉ trên máy của Út):
> *"Cái dáng đi này… [tên nghi phạm]."*

**Khuynh hướng AI:**
| Hội ý | Nghiêng về | Bong bóng |
|---|---|---|
| H1 | b) Giấu kín | *"Đừng nói với ai hết. Kể cả ông Tây."* |
| H3 | a) Một người nhận | *"Tui nhận. Đừng để thằng Tí nhận."* |
| H5 | a) Chờ | *"Chờ. Tui leo nhanh, bù được."* |

**Cung truyện theo kết thúc:**
- **KT1:** Út nhìn đèn pha quay vào trong, lần đầu thả lỏng vai. Nếu Út đã nhận ra kẻ chỉ điểm và nhóm vạch mặt được
  ở H3: thẻ kết *"Út không trả thù. Cô để cuốn sổ làm việc đó."*
- **KT2:** Út ngồi mũi ghe, nhìn về Bến Than.
- **KT4:** Út ở hầm sát vách Tí, gõ "Đợi" hai lần — một lần cho Tí.
- **KT5:** không nói một lời khi bị giải đi. Thẻ kết: *"Út nhìn chú Hai rất lâu. Rồi quay đi."*

---

## 3. Nhân vật phụ

### 3.1. Cai Hứa — phản diện gần
Khoảng 45 tuổi. Cai lính khố xanh coi nhà lao **(cần kiểm chứng: lính coi ngục ở nhà lao tỉnh Trung Kỳ là lính khố xanh hay lính lệ;
cấp "cai" tương đương caporal)**. Ăn bớt khẩu phần tù, khai tử tù đói là "bệnh". Sổ Chạp là thứ có thể làm hắn mất chức.
Sợ nhất: bị chuyển đi trước khi kịp mua ruộng ở quê.

**Cách nói.** Hai giọng. **Trước đám đông:** quát ngắn, cộc, xưng "tao", gọi "tụi bây".
**Riêng tư:** nhỏ nhẹ, xưng "tôi", gọi "chú", nhắc tên người thân của đối phương. Giọng riêng tư đáng sợ hơn.
> Đám đông: *"Đứng thẳng! Đứa mô nhúc nhích, nhịn cơm Tết."*
> Riêng: *"Chú Hai ngồi đi. Tôi không hỏi chuyện rượu đâu."*

**[Mới bổ sung] Thoại tuần tra & giữ chân của Cai Hứa (M2):**
- Nghe V2/V3 khi đi tuần: *"Ồn ào chi đó? Tưởng tao điếc hả?"* · *"Đứng yên đó. Tao tới coi."*
- Thấy nơi cấm / bắt quả tang: *"Khá lắm. Đi theo tao lên văn phòng."*
- Khám thấy đồ cấm: *"Giấu giỏi lắm. Lên bảng tên mà nhịn cơm."*
- Bị Khải giữ chân (6000 ms, bắt đầu / kết thúc): *"Thầy Khải nói nhanh lên. Tôi không rảnh."* · *"Đủ rồi. Về chỗ làm việc đi."*
- Khi lục chỗ giấu giả không thấy gì (bẫy tin giả của nhóm trúng hoặc lệch): *"Trống trơn? Đứa mô bày trò với tao?"*

### 3.2. Chánh ngục Delorme (Pháp)
Ngoài 50. Sắp chuyển công tác. Chỉ muốn yên ổn qua Tết. Xuất hiện 2–3 lần, chủ yếu qua thoại với Cai Hứa.
**Cách nói:** ngắn, mệt, nói tiếng Việt lơ lớ vài chữ, còn lại tiếng Pháp (có phụ đề).
> *"Pas d'histoires avant le Têt, Hứa."* (phụ đề: *Đừng để xảy ra chuyện gì trước Tết, Hứa.*)
> *"Tốt. Tốt."*
**(cần kiểm chứng: chức danh Pháp tương ứng "chánh ngục" ở nhà lao tỉnh: *gardien-chef*, *régisseur*…; và việc một người Pháp
trực tiếp coi nhà lao tỉnh ở Trung Kỳ — có thể nhà lao tỉnh thuộc quyền quan Án sát người Việt, Pháp chỉ giám sát qua Tòa Công sứ.
Nếu đúng như vậy, cân nhắc đổi Delorme thành viên chức Tòa Công sứ đến kiểm tra cuối năm.)**

### 3.2.a. Thư ký văn phòng (`clerk` [M2]) [Mới bổ sung]
Khoảng 35 tuổi, người làm giấy tờ sổ sách tại văn phòng nhà lao (có mặt ngày 28–29, trừ giờ đi họp 10:00–11:00). Cẩn thận, máy móc, sợ sai sổ nên hay gắt khi bị làm phiền, không rời bàn khi nghe giọng (chỉ ngẩng lên nhìn hoặc quát tại chỗ).
**Cách nói:** khô khan, hay nhắc tới sổ sách, mực giấy; xưng "tui", gọi tù "mi" hoặc "anh/chị".
- Lẩm bẩm lúc làm việc: *"Ba trăm sáu mươi lăm ngày… sổ gạo vẫn lệch hai đấu."* · *"Giấy Tòa Sứ gửi xuống nhiều quá."*
- Nghe giọng từ hành lang (tới mức Đi xem, khớp bảng 3.8): *"Im! Đang biên sổ."* · *"Suỵt! Văn phòng chớ chợ mô."*
- Thấy tù nhân lẻn vào văn phòng (nơi cấm): *"Ai cho vô đây? Lính đâu, dẫn nó về chỗ!"* · *"Đứng lại! Sổ sách của quan trên đó!"*
- Bị Khải giữ chân (12 s, bắt đầu / kết thúc): *"Thầy muốn hỏi đơn từ chi thì đứng ngoài cửa mà nói."* · *"Thôi, tui còn phải chốt sổ cuối năm."*

### 3.3. Bác sĩ Marchand (Pháp)
Khoảng 30, bác sĩ nhà thương tỉnh, mỗi tuần vào trạm xá lao một lần. Tử tế, bất lực, xấu hổ vì bất lực.
Ông giữ phần 2 Sổ Chạp: tìm thấy trong áo ông Tám Mực lúc ông mất ở trạm xá, bỏ vào một hộp thuốc cũ
dưới gầm giường trạm xá, không biết làm gì (GDD P7: Tí lấy ban đêm, hoặc Marchand đưa nếu `tin_bac_si`).
**Cách nói:** tiếng Việt chậm, sai thanh nhẹ (chỉ thể hiện bằng câu ngắn, từ đơn giản — **không** viết sai chính tả),
thỉnh thoảng một chữ Pháp.
> *"Ông đau chỗ nào? Chỉ tôi."*
> *"Doucement… Từ từ."*
> *"Tôi là thầy thuốc. Tôi không phải… cai."*

### 3.4. Lính khố xanh Bảy Thận
24 tuổi, con nhà nghèo ở làng bên. Đi lính vì sưu. Mạ ốm ho ra máu. Tuần sân ngày 28–29, gác cổng phụ đêm 30.
**Cách nói:** lí nhí, "dạ" đầu câu với cả tù lẫn cai. Không bao giờ nhìn thẳng.
> *"Dạ… tui không thấy chi hết."*
> *"Thuốc nớ… mạ tui uống được thiệt hả?"*

**[Mới bổ sung] Thoại Bảy Thận theo tình huống (M2)** `[BAY_THAN_LINES]`:
- Tuần sân ngày 28–29 (tương tác khi chưa có thuốc): *"Dạ… tui đi tuần thôi. Mấy anh cứ làm việc, đừng ồn."*
- Bị Khải giữ chân ban ngày: *"Dạ thầy dạy chi… nói nhỏ giùm tui, kẻo thầy Cai ngó thấy."* · *"Dạ thôi, tui đi tiếp đây."*
- **[T-056, D12]** Trao thuốc P9 khi có lính khác đang thấy người trao (hành động không bắt đầu): *"Dạ… cất đi. Lính bên tê đang ngó. Lúc khác nghe."*
- Đêm 30 ở cổng phụ, **chưa** `giup_bay_than` (gác thường, thấy thì đuổi): *"Đứng lại! Tui… tui phải la lên đó!"*
- **[T-056, D23]** Đêm 30 ở cổng phụ, **đã** `giup_bay_than`, người bấm E **không có** `fake_pass` (hai bong bóng nối nhau):
  *"Dạ… giấy đâu? Không giấy, tui không mở."* · *"Lính tháp canh ngó xuống thấy hết đó."*
- (Hai câu đêm 30 cũ dài hơn 40 ký tự, đã thay bằng hai mục trên. Khi có cả `giup_bay_than` và `fake_pass`, hoặc nhận thuốc P9 / bánh tét dự phòng P5: xem §7.3 và §8.)

### 3.5. Ông Cả Sóng — tù già, người ở hầm
Ngoài 60. Ngư dân cũ, tù chính trị lâu năm, mắt kém. Thuộc mã gõ của lao. Là **"tù già"** thì thầm câu cảnh báo
lúc 7:00 sáng 27 ở xưởng **và** là **người tù ở hầm** dạy gõ (W2), báo giờ đổi gác + manh mối 2 (W3), và ra 2 câu đố gõ
cho người bị biệt giam (10.5). (Đã chốt gộp một NPC — GDD 5.2.2.)
**Vì sao vào hầm:** 14:00 ngày 27, kẻ chỉ điểm báo việc ông nói chuyện với người mới. Ông bị giải xuống hầm (công khai).
Đây là dấu hiệu đầu tiên cho người chơi rằng "tai mắt" là có thật. Ô hầm của ông **chung tường đá với góc gõ buồng nam**.
**Cách nói:** chậm, như kể chuyện biển. Thì thầm, không bao giờ nói to.
> *"Ăn Tết thì ăn. Còn nói thì để bụng."*

### 3.6. O Lài — vợ Hai Lò, người mang cơm Tết (ngày 28)
Gánh cơm Tết vào thăm chồng, và mang giúp cơm cho mấy người tù không ai thăm. Là đường ra duy nhất cho thư và lời nhắn.
Mang bánh tét có tin nhắn ra cho chú **Chín Lưới** (ngư dân, bạn của Hai Lò).
**Cách nói:** tất bật, vui để chồng yên tâm.
> *"Hai đứa nhỏ ngoan. Thằng Cò đòi vô thăm ba. Tui không cho."*

### 3.7. Chú Chín Lưới — ngư dân (không xuất hiện trực tiếp đến cảnh kết)
Chỉ "nói" qua câu đố W4 trong chiếc bánh tét được trả lại. Hiện ra ở cảnh kết trên chiếc ghe ngoài cửa lạch.
> *"Lên đi. Nước ròng rồi."*

### 3.8. Lính & tiếng quát
| Tình huống | Câu (chọn ngẫu nhiên) |
|---|---|
| Điểm danh, nghe V2 ("Im!") | *"Im!"* · *"Đứa mô nói đó?"* · *"Câm hết. Điểm danh."* |
| Nghe V1 (khựng lại) | *"…"* |
| Nghe V2 (quay về phía tiếng) | *"Hử?"* · *"Ai đó?"* |
| Nghe V3, lần đầu trong giai đoạn (chỉ "!") | *"Hử?!"* · *"Cười chi đó?"* |
| Nghe V3 từ lần hai (Đi xem; chỉ lính tuần, Cai Hứa [M2]) | *"Đứa mô la đó? Tao tới coi."* |
| Gác đứng nghe giọng tới mức Đi xem (quát, quay mặt 1500 ms, **không rời chỗ**); cũng dùng cho lính tuần đang trong hồi 20 s | *"Im!"* · *"Im coi! Tao nghe hết đó."* · *"Ồn chi rứa? Im!"* |
| Thư ký nghe giọng tới mức Đi xem (như gác đứng, không rời bàn) | *"Im! Đang biên sổ."* · *"Suỵt! Văn phòng chớ chợ mô."* |
| Nghi phạm nghe giọng tới mức Đi xem (tù, không quát; quay mặt 1500 ms) | *"Suỵt… nói nhỏ thôi."* · *"Ồn rứa, lính nghe chừ."* |
| Đi xem, không thấy gì, về lộ trình | *"…Gió."* · *"Tai tao nghe lộn."* |
| Đêm 30, nghe V2+ (chạy tới) | *"Ê! Đứng lại!"* · *"Ai nói đó? Đứng yên!"* |
| Thấy ở nơi khả nghi | *"Mi làm chi ở đây? Về chỗ!"* |
| Bắt ở nơi cấm | *"Đi. Lên gặp thầy Cai."* |
| Khám người thấy đồ cấm | *"Cái chi đây? Tịch thu."* |
| Khám bánh tét (không thấy) | *"Bánh Tết hả. Thôi, đi."* |
| Bị Khải giữ chân | *"Thầy nói chi mà dài rứa…"* (bắt đầu) · *"Thôi, tui đi tuần."* (kết thúc) |
| Bị Tí huýt sáo kéo đi | *"Chim chi kêu đêm rứa?"* |
| Đêm 30, bắt | *"Bắt được một đứa! Kẻng!"* |
| Bị Hai Lò vật ngã | (tiếng ngã, không thoại; bong bóng Hai Lò: *"Xin lỗi chú em."*) |
| Báo động đêm 30 (Cảnh giác lên 2) | *"Kẻng! Kẻng! Ra bãi hết!"* |

**3.8.a — "Tản ra!"** (GDD 5.8.3: xét một lần khi hết 3 s nhìn quanh của một lần Đi xem không thấy gì;
có **≥ 2 nhân vật chính** đứng **≤ 2 ô** của nhau, ít nhất một người trong 3 ô quanh điểm Đi xem **hoặc**
trong nón nhìn của lính; không ai trong vùng che, không phải giờ cơm; không xét trong cảnh truyện, Hội ý,
lúc phải im. Tù nền và nghi phạm **không** tính. Lính quát rồi **đứng canh tại chỗ 10 s**, nhìn vào tâm nhóm.)

Ghi chú dùng:
- Người quát thường là lính tuần hoặc Cai Hứa (Đi xem vì giọng). Gác đứng chỉ quát "Tản ra!" sau lần Đi xem vì
  tiếng động N2/N3 hoặc Huýt sáo; nghe giọng thì gác đứng chỉ quát "Im!" (bảng 3.8), không có "Tản ra!".
- Thư ký và nghi phạm không bao giờ quát "Tản ra!".
- Một lần Đi xem chỉ một câu; đang đứng canh không quát thêm.

Chọn câu theo "tâm trạng" của lính:

| Tâm trạng (điều kiện gợi ý) | Câu |
|---|---|
| Cộc — mặc định, `canh_giac` = 0 | *"Tản ra! Chụm đầu chi đó? Đứa mô về chỗ đứa nấy."* |
| Mệt — ngày 29–30, hoặc chọn ngẫu nhiên khi `canh_giac` = 0 | *"Tản ra, tản ra… Tết nhứt đừng bắt tui đứng canh."* |
| Đùa — giờ tắm giặt 17:30–18:30 | *"Tản ra coi. Muốn tụm thì đợi ra Giêng mà tụm."* |
| Nghi — `canh_giac` ≥ 1 | *"Tản ra! Tao đứng đây. Thì thầm nữa là biết tay."* |
| Riêng Bảy Thận (mọi lúc) | *"Dạ… mấy anh tản ra giùm. Thầy Cai thấy là khổ tui."* |
| Riêng Cai Hứa [M2] | *"Tản ra. Tao nhớ mặt đứa mô đứng với đứa mô."* |

Hết 10 s đứng canh, lính đi tiếp, bong bóng tùy chọn: *"Rứa đó."*

**3.8.b — Rọi đèn vào buồng ban đêm** (giờ ngủ 21:00–4:30, lính tới cửa buồng rọi đèn 3 s; GDD 5.8.3).

| Kết quả | Câu (chọn ngẫu nhiên) |
|---|---|
| Không thấy gì | *"Ngủ hết rồi hả. Ngủ đi."* · *"Đứa mô còn thức thì nhắm mắt lại."* · *"(ngáp) …Lạnh muốn chết."* |
| Không thấy gì, buồng nữ | *"Mấy o ngủ đi. Thức khuya chi cho mệt."* |
| Đang ghép đồ | *"Cái chi trong tay mi đó? Đưa đây!"* |
| **[T-056 #8, D26]** Đang mở khóa cửa buồng nữ (Út, đường B) | *"O làm chi ở cửa đó? Về phản nằm!"* `[craftingWomen]` (tùy chọn; không cài thì dùng câu "ghép đồ") |
| Chỗ giấu đang mở | *"Gạch chi mà lòi ra rứa? Để tao coi."* · *"Gầm phản có chi đó?"* (buồng nữ) |
| **[T-063]** Đang chui ô thoáng **ra** (ô bắt đầu chui ở trong buồng) | *"Chui mô đó? Ô thoáng chớ phải cửa mô!"* `[crawlOut]` |
| **[T-063]** Đang chui ô thoáng **vô** (đi đêm về) | *"Đi chơi Tết sớm rứa hả? Đứng yên đó!"* `[crawlIn]` |
| Nhân vật ở ngoài buồng | *"Thiếu một đứa! Nó đi mô rồi?"* |

Dữ liệu: `LAMP_SWEEP_LINES` (storyFull.ts). Bong bóng của gác hành lang, ≤ 40 ký tự. Chui ô thoáng không phân biệt được chiều thì dùng `crawlOut`.
Hài đời sống, không hả hê: lính bắt được đứa nhỏ chui ô thoáng thì châm một câu, rồi mới bắt (+30).

### 3.9. Mạ Tí — người bán bánh bèo (đêm 30, ngõ chợ) [T-056 #8, D27]
Khoảng 35 tuổi, góa chồng (chồng đi ghe mất ngoài biển, §2.1). Bán bánh bèo ở chợ Cửa Lạch, chỗ ngồi quen gần ngõ sau nhà lao.
Không biết Tí giấu giấy dưới chum gạo. Quen chú Chín Lưới (người xóm chài gặp nhau hằng ngày ở chợ cá). Chiều 30, chú Chín ghé sạp,
dặn nhỏ: đêm nay chú vô lạch, thúng úp dưới gốc phi lao cụt thứ ba; pháo tắt thì ra bến mà chờ. Nên mạ chỉ được chỗ thúng.
**Đêm Giao thừa:** trước khi ra bến, mạ ra đứng cuối ngõ chợ, chỗ gần nhà lao nhất, tay cầm nén nhang, mặt hướng về phía con.
Mạ không biết rào có khe. Đó là lý do mạ ở đó; không cần ai hẹn. *(Art: một bóng người đứng yên, đốm đỏ đầu nhang.)*
**Cách nói:** giọng chợ, nhanh, thương mà không ủy mị. Xưng "mạ", gọi Tí "con", "mi", "thằng ni" (khi trách yêu). Không hỏi han dài,
vì biết con không có thời gian: nghe một câu là làm, như o Lài *"Ừ. Tui không hỏi."*.
> *"Giấy chi… Ừ, mạ đốt liền."*
> *"Đi! Mạ ra bến chờ con."*
Xuất hiện ở: §8.2 (cảnh gặp ở ngõ chợ), §9.1 KT1 (trên ghe, `nho_gui_tin`), thẻ kết KT2/KT4.

---

## 4. Ba nghi phạm chỉ điểm

> Đầu ván game chọn 1 trong 3 (`chi_diem_id`). Mỗi người có **lý do vào tù công khai**, **động cơ nếu là kẻ chỉ điểm**,
> **dáng đi riêng** (dùng cho dòng của Út và manh mối gõ), và **2 manh mối**: **manh mối 1** mảnh giấy dưới bát (nhà ăn,
> giờ cơm 28) và **manh mối 2** nhịp bước Ông Cả gõ trong W3 (20:00 ngày 28). Câu đố gõ ở hầm biệt giam trả lại manh mối còn thiếu (10.5).
> Ai cũng có một câu nói "đáng ngờ vô hại" để người chơi không đoán được qua thoại thường.
> Khi bị vạch mặt **sai**, người bị oan có một câu thoại trầm. Khi bị vạch **đúng**, kẻ chỉ điểm có một câu thú nhận ngắn.
>
> **[Chuẩn hóa M2 — T-044] Một nguồn dữ liệu:** mọi chữ và nhịp bước dưới đây nằm ở `src/data/storyFull.ts` → `SUSPECT_INFO`
> (tên trường ghi trong ngoặc vuông, ví dụ `[clue1Text]`). Câu Ông Cả chung cho cả ba: `ONG_CA_INFORMER_LINES`.
> Mục `tu_keo` đọc thẳng nhịp, nhãn và lời Ông Cả từ `W3_STORY` (bản M1) nên M1 giữ nguyên từng chữ.
> Nhịp bước: `·` ngắn, `—` dài (mẫu `knock_cellar_long`). Khoảng ghi là ms **sau** mỗi tiếng (n − 1 số), đúng bảng GDD §5.5.

### 4.1. Tư Kéo — phu kéo xe, 30 tuổi
- **Vào tù công khai:** đánh nhau với chủ nhà xe vì bị quỵt tiền.
- **Động cơ nếu là chỉ điểm:** vợ thuê lại chiếc xe kéo để nuôi con. Cai Hứa xóa nợ thuê xe tháng Chạp nếu Tư báo tin.
  Năm ngoái, chánh tổng thuê Tư kéo xe, rồi bắt Tư dẫn lính đi tắt vào Bến Than.
- **Dáng đi:** bước ngắn, nhanh, dồn từng chặp, hơi chúi người tới trước, như đang kéo xe. Nhịp bước (GDD 5.5): `··· ···`.
  - Số liệu: 6 tiếng ngắn, khoảng **180, 180, 450, 180, 180** ms `[footstepPattern '......', tapDurationsMs]`.
  - Nhãn phụ đề (M1, giữ nguyên): *nhịp bước: 3 bước · nghỉ · 3 bước (dồn nhanh)* `[footstepLabel]`.
- **Giọng & thoại chung (dùng cả khi vô tội lẫn khi là `chi_diem`, để không lộ sớm)** `[idleLines]`:
  - Cửa miệng: *"Đời phu xe, chạy hoài mà không tới đâu."*
  - Đời thường (giờ cơm / sân): *"Cơm lao ngày mô cũng nguội. Kéo xe ngoài chợ còn ấm người hơn."*
  - Câu đáng ngờ vô hại: *"Tui đi lên văn phòng xin thêm chăn. Lạnh quá."*
  - Nghe bẫy tin giả (`thu_tin_gia`): *"Rứa hả? Chỗ đó… tui không rành đâu, thầy giữ kỹ nghe."*
  - Bị Khải giữ chân (*Ăn nói*): *"Thầy giáo muốn hỏi chi? Tui mỏi chân lắm rồi."* · *"Thôi, tui đi chỗ khác."*
- **Khi vô tội [Mới bổ sung]:**
  - Bị vạch sai (H3): *"Tui đánh người thì có. Bán người thì không. Nhớ đó."*
  - Sau khi kẻ chỉ điểm thật lộ (`chi_diem_lo`, ngày 29): *"Té ra là hắn. Làm hại anh em mình nhìn nhau dè chừng."*
- **Khi là `chi_diem`:**
  - Manh mối 1 (dưới bát): mảnh biên nhận nhàu của nhà xe Phước Thạnh (tên in trên đầu giấy, chỉ để vẽ).
    Chữ trong game `[clue1Text]`: *"Biên nhận nhà xe: miễn tiền thuê tháng Chạp cho vợ Tư. Theo lời thầy Cai."*
  - Manh mối 2 (gõ ở hầm): Ông Cả gõ *Ai · Đi · Đêm* rồi gõ lại tiếng bước chân: **hai chặp, mỗi chặp ba tiếng ngắn dồn rất nhanh** (`··· ···`).
    Khung lời trong game (W3 phần 2, thứ tự ở §10.4):
    - Trước khi gõ nhịp `[ongCaGaitFrames[0]]`: *"Tui không thấy mặt. Tui nghe bước — hai chặp, ba bước dồn nhanh."*
    - Ngay sau nhịp, **chỉ bản M2** `[ongCaNotAWordFrame]`: *"Nghe như chữ Ai gõ vội. Mà liền một hơi, là chân người đó."*
    - Câu riêng `[ongCaGaitFrames[1]]`: *"Bước người kéo xe, nghe hoài ngoài chợ. Ban ngày coi ai đi như rứa."*
    - Bảng kế hoạch `[clue2Text]`: *Hai chặp, ba bước dồn nhanh. "Bước người kéo xe, tui nghe hoài ngoài chợ."*
  - Bị vạch đúng (H3) `[h3GuiltyReply]`: *"Vợ con tui… cũng phải ăn Tết chớ."*

### 4.2. Ông Đồ Lương — thầy đồ già, 67 tuổi
- **Vào tù công khai:** viết câu đối Tết cho chợ, có câu bị cho là "xúc phạm nhà nước".
- **Động cơ nếu là chỉ điểm:** ho lâu ngày, sợ chết trong lao. Cai Hứa hứa thả ông về trước rằm tháng Giêng.
  Năm ngoái, ông viết giấy tờ cho chánh tổng, và chỉ đường vào Bến Than để được trả công.
- **Dáng đi:** chống gậy, bước chân phải rồi gậy chạm đất liền sau — hai tiếng dính sát — rồi dừng lâu lấy hơi; nhịp lệch.
  Nhịp bước (GDD 5.5): `·· ··` (chân-gậy, nghỉ, chân-gậy).
  - Số liệu: 4 tiếng ngắn, khoảng **150, 520, 150** ms `[footstepPattern '....', tapDurationsMs]`.
  - Nhãn phụ đề: *nhịp bước: chân-gậy · nghỉ lâu · chân-gậy* `[footstepLabel]`.
- **Giọng & thoại chung (dùng cả khi vô tội lẫn khi là `chi_diem`)** `[idleLines]`:
  - Cửa miệng: *"Lão già rồi, chữ nghĩa cũng chẳng nuôi nổi cái thân."*
  - Đời thường: *"Tháng Chạp gió lạnh quá. Đêm ho không chợp mắt nổi."*
  - Câu đáng ngờ vô hại: *"Để lão viết giùm cái thư. Lão không lấy tiền."*
  - Nghe bẫy tin giả (`thu_tin_gia`): *"Rứa à… Lão tai kém, nghe không rõ mô. Anh giữ lấy."*
  - Bị Khải giữ chân (*Ăn nói*): *"Anh Khải nói chuyện chữ nghĩa chi với lão rứa?"* · *"Thôi, lão đi nghỉ chút."*
- **Khi vô tội [Mới bổ sung]:**
  - Bị vạch sai (H3): *"Lão viết chữ cả đời. Chưa viết tên ai cho người ta bắt."*
  - Sau khi kẻ chỉ điểm thật lộ (`chi_diem_lo`, ngày 29): *"Cảnh tù tội dồn người ta tới bước nớ… Tội nghiệp, mà cũng giận."*
- **Khi là `chi_diem`:**
  - Manh mối 1 (dưới bát): mảnh giấy hồng điều cắt dở, mặt sau chép tên mấy người buồng nam bằng **nét chữ thảo** — trong lao
    chỉ ông Đồ viết kiểu chữ này (người chơi tự nối với nghề thầy đồ; chữ trong game không nêu tên).
    Chữ trong game `[clue1Text]`: *"Giấy hồng điều cắt dở. Mặt sau chép tên mấy người buồng nam, nét chữ thảo."*
  - Manh mối 2 (gõ ở hầm): *Ai · Đi · Đêm*, rồi **chân-gậy — nghỉ lâu — chân-gậy**: hai cặp tiếng ngắn dính sát, chỗ nghỉ giữa dài hơn hẳn (`·· ··`).
    Khung lời trong game (W3 phần 2, thứ tự ở §10.4):
    - Trước khi gõ nhịp `[ongCaGaitFrames[0]]`: *"Tui không thấy mặt. Tui nghe bước — chân-gậy, nghỉ lâu, chân-gậy."*
    - Ngay sau nhịp `[ongCaNotAWordFrame]`: *"Nghe như chữ Có gõ vội. Mà là chân với gậy, không phải chữ."*
    - Câu riêng `[ongCaGaitFrames[1]]`: *"Một bước chân, một tiếng gậy. Người già như tui. Ban ngày để ý coi."*
    - Bảng kế hoạch `[clue2Text]`: *Chân-gậy, nghỉ lâu, chân-gậy. "Một bước chân, một tiếng gậy. Người già như tui."*
  - Bị vạch đúng (H3) `[h3GuiltyReply]`: *"Lão chỉ muốn chết ở nhà. Có tội lắm không?"*

### 4.3. Năm Cười — buôn muối lậu, 35 tuổi
- **Vào tù công khai:** gánh muối không có tem, bị bắt ở trạm **(cần kiểm chứng: độc quyền muối và mức phạt thời đó)**.
- **Động cơ nếu là chỉ điểm:** vợ vừa sinh con trai, Năm chưa thấy mặt. Cai Hứa hứa cho thăm nuôi riêng mùng hai Tết.
  Năm ngoái, Năm gánh muối lậu qua Bến Than, quen đường bờ tre. Lính bắt được, Năm phải dẫn đường để được tha.
- **Dáng đi:** lệch vai phải (quen gánh nặng), bước đều, vừa đi vừa ngân nga — hai bước nhẹ, một bước nhún đòn gánh, lặp lại.
  Nhịp bước (GDD 5.5, quyết định D1 của spec M2 — giữ tiếng dài): `··— ··—`.
  - Số liệu: 6 tiếng, khoảng **200, 200, 650, 200, 200** ms `[footstepPattern '..-..-', tapDurationsMs]`.
    Tiếng dài (tiếng thứ 3 và thứ 6) là "tiếng ngân", đứng cuối mỗi chu kỳ, phát bằng `knock_cellar_long`; sau nó chờ 650 ms hoặc hết.
  - Nhãn phụ đề: *nhịp bước: 2 bước, ngân · nghỉ · 2 bước, ngân* `[footstepLabel]`.
  - **Lưu ý:** mỗi chu kỳ nghe giống chữ *Đâu* (`· · —`) gõ vội. Người chơi cần nghe *Đâu* ở nhịp thường **trước** W3 — xem §10.4.a.
- **Giọng & thoại chung (dùng cả khi vô tội lẫn khi là `chi_diem`)** `[idleLines]`:
  - Cửa miệng: *"Hề hề, muối mặn mà đời còn mặn hơn."*
  - Đời thường: *"Tết nhứt rồi, ai còn nhắc chuyện mấy gánh muối chi nữa, hề hề."*
  - Câu đáng ngờ vô hại: *"Mấy anh bàn chuyện chi rứa? Cho tui nghe với, hề hề."*
  - Nghe bẫy tin giả (`thu_tin_gia`): *"Ờ, nghe biết rứa thôi, tui không hay chuyện xưởng đâu, hề hề."*
  - Bị Khải giữ chân (*Ăn nói*): *"Thầy nói chuyện chi mà nghiêm rứa? Cười cái coi, hề hề."* · *"Thôi tui đi dạo quanh sân đây."*
- **Khi vô tội [Mới bổ sung]:**
  - Bị vạch sai (H3): (không cười) *"Tui nói giỡn nhiều. Chớ tui không giỡn chuyện ni."*
  - Sau khi kẻ chỉ điểm thật lộ (`chi_diem_lo`, ngày 29): (không cười) *"Tui bán muối lậu thiệt, chớ không bán bạn tù mô."*
    (Bong bóng trong game bỏ chỉ dẫn "(không cười)"; việc thiếu "hề hề" đã đủ nói.)
- **Khi là `chi_diem`:**
  - Manh mối 1 (dưới bát) `[clue1Text]`: *Giấy thăm nuôi ngoài giờ: "Ngày mùng hai Tết, cho vợ con Năm vô thăm. — Hứa."*
  - Manh mối 2 (gõ ở hầm): *Ai · Đi · Đêm*, rồi **hai bước nhanh, một tiếng ngân — nghỉ — hai bước nhanh, một tiếng ngân**, như hai câu hò nối nhau (`··— ··—`).
    Khung lời trong game (W3 phần 2, thứ tự ở §10.4):
    - Trước khi gõ nhịp `[ongCaGaitFrames[0]]`: *"Tui không thấy mặt. Tui nghe bước — hai bước nhanh, một tiếng ngân."*
    - Ngay sau nhịp `[ongCaNotAWordFrame]`: *"Nghe như chữ Đâu gõ vội. Mà liền một hơi, là chân người đó."*
    - Câu riêng `[ongCaGaitFrames[1]]`: *"Hắn ngân nga ngoài hành lang. Câu hò gánh muối. Ban ngày để ý coi."*
    - Bảng kế hoạch `[clue2Text]`: *Hai bước nhanh, một tiếng ngân. Hai lần. "Hắn ngân nga, câu hò gánh muối."*
  - Bị vạch đúng (H3) `[h3GuiltyReply]`: *"Thằng nhỏ tui… tui chưa thấy mặt nó."*

### 4.4. Câu chung
- **Khi nghe lỏm** (hoạt cảnh chung cả 3): khựng lại, nghiêng tai, không thoại.
- **Khi đi báo** (D3: chỉ hiện trên máy có hắn trong khung camera): *"[Tên] đi về phía văn phòng."* `[reportWalkText]`
  Mọi dòng khác về báo cáo **không nêu tên** `[INFORMER_PUBLIC_LINES]`: người bị báo thấy *"Bạn vừa làm Cảnh giác +1: bị báo cáo."*;
  máy khác thấy *"Có kẻ đi báo. Cảnh giác +1."*; bị Khải hoặc Tí cắt ngang: *"Có kẻ định đi báo, nhưng bị cắt ngang."*
- **Bị dẫn đi sau H3** (D17, hoạt cảnh 3 s): *"Lính dẫn [Tên] đi."* `[ledAwayText]` (Đồ Lương: *"Lính dẫn ông Đồ Lương đi."*)
- **Khi bị chuyển đi (`chi_diem_lo`)**: theo D17 của spec M2, lúc **5:30 sáng hôm sau** (kẻ thật biến khỏi bản đồ), Ông Cả gõ: *Không · Ai · Đâu* — rồi thì thầm qua tường:
  *"Hắn đi rồi. Người ta đổi hắn qua lao khác."* `[ONG_CA_INFORMER_LINES.transferFrames]`
- **Từ lúc lộ tới 5:30** hắn bị lính giữ riêng (thôi báo, thôi nghe lỏm). Nếu W3 giải trong khoảng này, Ông Cả gõ câu ở §10.4 (nhánh `chi_diem_lo`).
- **Câu trong H3** (lời người vạch mặt `[h3AccuseText]` / `[h3WrongAccuseText]`, câu bị vạch đúng/sai) lấy ở §7.2.e và mục 4.1–4.3.
- **Đêm 30 nếu `!chi_diem_lo` [Mới bổ sung]** (≤ 40 ký tự, ghép sẵn theo người):
  - Lúc 23:40 (`lo_ke_hoach`): *"[Tên] trở dậy, đi về phía văn phòng."* `[night30EarlyReportText]`
    (Đồ Lương: *"Ông Đồ Lương chống gậy đi lên văn phòng."*, vì bản chung dài 43 ký tự.)
  - Lúc 0:05 (chưa báo trước đó): *"[Tên] chạy ra sân, la lên."* `[night30AlarmRunText]` (Đồ Lương: *"Ông Đồ Lương chống gậy ra sân, la lên."*)
    · **LÍNH:** *"Thêm người xuống bãi!"*
- **Bẫy tin giả** (§7.2.b): câu Khải kể `[khaiFakeTipLine]`, lính hô khi lục `[guardSearchShout]`.
- **Màn "Sự thật"** (§13): `[truthRevealLine]` ghép sẵn *"Kẻ chỉ điểm là [tên]. [động cơ]."*; `[truthBenThanLine]` theo vai năm ngoái:
  Tư Kéo *"…dẫn lính đi tắt vào làng Bến Than."* · Đồ Lương *"…chính ông chỉ đường cho lính…"* · Năm Cười *"…dẫn lính qua bờ tre…"*.

---

## 5. Sổ Chạp & những cái tên

- **Phần 1:** giấu trong buồng nam, sau viên gạch dưới hình con cá ông Tám khắc trên tường (W1).
- **Phần 2:** trong hộp thuốc cũ của bác sĩ Marchand, dưới gầm giường trạm xá (P7).
- **Phần 3:** ở 1 trong 3 ngăn tủ văn phòng, mỗi ngăn khóa sắt (P8). Đúng là ngăn dưới — chỉ Khải biết.
  Chữ khi mở ngăn (Út mở khóa xong):
  - Ngăn trên: *"Sổ khẩu phần. Gạo ghi đủ. Bát thì không đủ."*
  - Ngăn giữa: *"Giấy tờ thuế, tiền lẻ. Không có sổ."*
  - Ngăn dưới: *"Một xấp giấy chép tay. Nét chữ ông Tám."* → `ledger_3`
- **Bìa sổ** (khi nhặt phần 1): *"Những người không về ăn Tết. — T.M."*
- **Mẫu tên** (hư cấu hoàn toàn, dùng ở KT1; viết thêm khi cần, không dùng họ tên người thật):
  - *"Trần Văn Lựu, ba mươi hai tuổi, chài lưới. Ghi: bệnh."*
  - *"Lê Thị Gái, mười chín tuổi, bán muối. Ghi: bệnh."*
  - *"Phan Văn Mót, năm mươi tuổi, làm ruộng. Ghi: bệnh."*
  - *"Ông Tám Mực, thợ sắp chữ. Mất ngày hai mươi ba tháng Chạp."*
- "Ghi: bệnh" lặp lại là có chủ đích: người chơi tự hiểu.

### 5.1. Tên & mô tả vật phẩm (UI Túi & Bảng kế hoạch) [Mới bổ sung]
> Toàn bộ chuỗi dưới đây phục vụ tooltip Túi, Bảng kế hoạch (Tab) và thông báo nhặt đồ (M2/M3). Không dùng `<`, `>`, `→`.

**12 đồ chính + dũa cùn (khớp `src/data/items.ts`):**
| id | Tên trong game | Phân loại | Mô tả ngắn (≤ 60 ký tự) |
|---|---|---|---|
| `wire` | Dây thép | Cấm | Cuộn thép cứng lấy từ kho xưởng. Dùng làm thân dũa. |
| `whetstone` | Đá mài | Thường, nặng | Đá nhám ở bàn rèn. Tí không vác nổi. |
| `file` | Dũa | Cấm | Dũa sắt Út rèn. Cần để cắt song sắt đêm ba mươi. |
| `file_dull` | Dũa cùn | Cấm | Dũa mài vội từ sắt vụn. Cắt song chậm hơn thường. |
| `wax` | Sáp nến | Thường | Cục sáp mềm lấy ở kho bếp. |
| `wax_mold` | Khuôn sáp | Cấm | Khuôn in dấu chìa xưởng. Đem tới lò rèn trong giờ búa. |
| `scrap_iron` | Sắt vụn | Thường | Mảnh sắt bỏ ở xưởng. Đúc chìa hoặc buộc dây móc. |
| `workshop_key` | Chìa xưởng | Cấm | Chìa giả mở cửa xưởng lên mái đêm ba mươi. |
| `clothesline` | Dây phơi | Thường | Đoạn dây thừng phơi áo ở sân trong. |
| `grapple` | Dây móc | Cấm, nặng | Dây thừng buộc móc sắt để tụt xuống chân tường biển. |
| `paper` | Giấy bản | Thường | Tờ giấy trắng đóng dấu Tòa Sứ lấy ở văn phòng. |
| `potato_stamp` | Con dấu khoai | Cấm | Miếng khoai luộc Út khắc hình con dấu tròn. |
| `fake_pass` | Giấy thông hành giả | Cấm | Giấy do Khải viết, đóng dấu khoai. Qua cổng phụ đêm 30. |

**2 món nấu (Hai Lò):**
| id | Tên trong game | Phân loại | Mô tả ngắn (≤ 60 ký tự) |
|---|---|---|---|
| `banh_tet` | Bánh tét | Thường | Đòn bánh tét có thể giấu một đồ hoặc thư mật bên trong. |
| `herb_pot` | Nồi nước lá | Thường, nặng | Đặt xuống bốc hơi che mắt lính tám giây. |

**6 vật cốt truyện (không chiếm ô túi, không bị khám):**
| id | Tên trong game | Mô tả ngắn (≤ 60 ký tự) |
|---|---|---|
| `ledger_1` | Sổ Chạp (phần 1) | Trang đầu sổ ông Tám giấu sau gạch hình con cá. |
| `ledger_2` | Sổ Chạp (phần 2) | Xấp giấy trong hộp thuốc cũ của bác sĩ Marchand. |
| `ledger_3` | Sổ Chạp (phần 3) | Phần cuối sổ ông Tám giấu ở ngăn dưới tủ văn phòng. |
| `letter` | Thư cho mạ (chưa viết / đã viết) | Nhắn mạ đốt xấp giấy dưới chum gạo trước khi lính tới. |
| `medicine` | Gói thuốc ho | Thuốc ho của bác sĩ Marchand gửi cho mạ Bảy Thận. |
| `p5_note` | Thư mật gửi Chín Lưới | Bài thơ chúc Tết hẹn giờ Tý và thúng chai ngoài bãi. |

---

## 6. Mở đầu

### 6.1. Thẻ mở đầu (chữ, không khung thoại) `[OPENING_STORY]`
> *Truyện hư cấu, lấy cảm hứng từ tinh thần người tù yêu nước thời thuộc địa.* (T-056: rút từ 84 xuống 74 ký tự, giữ ý.)
>
> *Cửa Lạch, tháng Chạp năm 193x.*

### 6.2. Cảnh "Giải vào lao" (sáng 27, Tí)
1. (Cổng sắt mở. Tiếng sóng. Lính đẩy Tí vào sân.)
   **LÍNH:** Vô! Tết nhứt chi mà đi rải giấy, thằng ranh.
2. **TÍ:** (nhìn quanh) Răng chỗ ni không có ai treo câu đối hết rứa?
3. **CAI HỨA:** Ở đây không có Tết. Có điểm danh. Buồng nam, số mười bốn.
4. (Cửa buồng đóng. Tối. Tiếng gõ trên tường: cộc… cộc-cộc.)
   **HAI LÒ:** Đừng sợ. Người buồng bên chào mi đó.
5. **KHẢI:** Em tên chi? … Tí hả. Ở đây, gõ tường là chào nhau.
6. **TÍ:** (gõ thử một cái, cười) Rứa là con biết nói thêm một thứ tiếng rồi.

---

## 7. Dàn ý theo ngày

### 7.0. Tổng hợp 10 câu đố chính (P1–P10): mô tả, vật phẩm, gợi ý Khải [Mới bổ sung]
> Phục vụ Bảng kế hoạch (Tab), nhật ký mục tiêu và lời **Gợi ý của Khải** khi người chơi hỏi hướng làm hoặc đứng gần (khớp `src/data/puzzles.ts` và GDD §5.5). Không dùng `<`, `>`, `→`.
> Cột "Mô tả trong Bảng kế hoạch" = `MAIN_PUZZLES[Px].summary` (T-056 thay bản dài hơn 80 ký tự cũ).

| Mã | Tên & ngày sớm nhất | Vật phẩm liên quan | Mô tả trong Bảng kế hoạch (≤ 80 ký tự) | Gợi ý của Khải (≤ 80 ký tự) |
|---|---|---|---|---|
| **P1** | Dây thép kho xưởng (27) | `wire` (Dây thép) | Hai Lò đẩy thùng che ô thoáng, Tí chui vào kho lấy dây thép. | *"Ô thoáng kho thấp lắm. Chỉ Tí chui qua được khi lính quay lưng."* |
| **P2** | Đá mài và cái dũa (27) | `whetstone` (Đá mài), `file` (Dũa) | Khải giữ chân gác bàn rèn 12 giây để Út lấy đá mài, rèn dũa. | *"Để tôi đứng nói chuyện với gác bàn rèn. Út tranh thủ lấy đá mài."* |
| **P3** | Khuôn sáp văn phòng (28) | `wax` (Sáp nến), `herb_pot` (Nồi nước lá), `wax_mold` (Khuôn sáp) | 10:00–11:00 văn phòng trống: Hai Lò che gác, Tí chui ấn khuôn sáp. | *"Mười giờ thư ký đi họp. Đợi hơi nước lá che mắt gác rồi Tí chui vô."* |
| **P4** | Chìa xưởng giờ búa (28) | `wax_mold`, `scrap_iron` (Sắt vụn), `workshop_key` (Chìa xưởng) | Trong giờ búa 12:00–14:00, Út đúc chìa xưởng từ khuôn sáp và sắt vụn. | *"Phải đợi từ mười hai giờ tới hai giờ chiều. Tiếng búa mới che được."* |
| **P5** | Bánh tét gửi Chín Lưới (28) | `p5_note` (Thư mật), `banh_tet` (Bánh tét) | Khải viết thư mật, Hai Lò gói bánh tét, gửi ra buổi thăm 9:00–10:00. | *"Tôi viết câu chúc Tết hẹn giờ Tý. Hai Lò gói vô bánh tét gửi o Lài."* |
| **P6** | Dây móc tường biển (29) | `clothesline` (Dây phơi), `scrap_iron`, `grapple` (Dây móc) | Lấy dây phơi ở sân trong, ghép sắt vụn ở lò rèn thành dây móc. | *"Tường biển cao lắm. Cần dây phơi ở sân với sắt vụn buộc thành móc."* |
| **P7** | Sổ Chạp phần 2 (28 đêm / khám) | `ledger_2` (Sổ Chạp phần 2) | Lấy hộp thuốc dưới gầm giường trạm xá (đi đêm hoặc nhờ Marchand). | *"Phần hai ở trạm xá. Tí chui ban đêm, hoặc đợi bác sĩ nếu nhóm đã tin ông."* |
| **P8** | Sổ Chạp phần 3 (29) | `ledger_3` (Sổ Chạp phần 3) | Vào văn phòng lúc vắng thư ký, che gác, Út mở khóa tủ ba ngăn. *(T-056: bỏ chữ "ngăn dưới", đó là bí mật của Khải, spec §1.6.)* | *"Tủ văn phòng ba ngăn. Chỉ ngăn dưới cùng có sổ của ông Tám."* |
| **P9** | Gói thuốc cho mạ Bảy Thận (28) | `medicine` (Gói thuốc ho) | Đưa thuốc ho cho Bảy Thận lúc không lính nào ngó, trước 21:00 ngày 29. | *"Mạ Bảy Thận ho nặng. Gói thuốc đó mở được lối cổng phụ đêm ba mươi."* |
| **P10** | Con dấu khoai & thông hành giả (29) | `potato_stamp`, `paper`, `fake_pass` | Út xem yết thị, khắc dấu khoai ở nhà ăn; Khải viết giấy thông hành giả. | *"Út nhìn kỹ dấu Tòa Sứ ở bảng tin rồi khắc khoai. Tôi viết phần chữ."* |

---

### 7.1. Ngày 27 tháng Chạp — "Tai mắt" (xám đá)
**Mục đích:** hướng dẫn, gặp nhau, biết có kẻ chỉ điểm, tìm phần 1 Sổ Chạp, chọn cách đối phó (H1).

| Giờ | Cảnh | Ghi chú |
|---|---|---|
| 5:30 | Điểm danh đầu tiên (20 s hướng dẫn) | Lính: *"Điểm danh — im lặng."* |
| 6:00 | Lao động sáng (cả bốn ở xưởng). P1 dây thép (Tí + Hai Lò), P2 dũa (Út + Khải) — làm trong ngày | |
| 7:00 | **Ông Cả Sóng thì thầm** ở xưởng (hướng dẫn thì thầm) | 7.1.a |
| 11:00 | **H1** ở bàn góc nhà ăn | 7.1.b |
| 14:00 | Ông Cả bị giải xuống hầm (công khai) | Lính: *"Ông già nói nhiều quá. Xuống hầm."* |
| 17:30 | Tắm giặt ở sân | |
| 18:30 | Tối buồng. **W1** vè trên tường buồng nam → phần 1. **W2** học gõ với Ông Cả ở hầm. Hai Lò dạy "Bếp", "Đồ". Trò chuyện Khải ↔ Tí 1. Câu báo trước của Hai Lò | 7.1.c, 10.1, 10.3 |

**Lời ngắn P1, P2 (bong bóng gợi ý & hoàn thành ở xưởng, ≤ 80 ký tự):**
- **P1 (dây thép — Tí + Hai Lò):**
  - **HAI LÒ:** *"Thùng ni nặng, để chú đẩy che ô thoáng."*
  - **TÍ:** *"Có dây thép rồi. Giấu mau."*
- **P2 (đá mài & dũa — Khải + Út):**
  - **KHẢI:** *"Để tôi nói chuyện với anh lính cho."*
  - **ÚT:** *"Đủ răng rồi. Cất kỹ cái dũa."*

**7.1.a — Ông Cả Sóng thì thầm (7:00 sáng 27, ở xưởng).** Đồng thời là bài hướng dẫn thì thầm.
1. **ÔNG CẢ:** (ghé sát) Suỵt. Đứng gần nữa. Nói nhỏ như ri thì lính không nghe.
2. **ÔNG CẢ:** Ăn Tết thì ăn. Còn nói thì để bụng.
3. **ÔNG CẢ:** Trong các anh có tai mắt.
4. **ÔNG CẢ:** Tui không biết ai. Chỉ biết có người hay lên văn phòng ban đêm.
- Online: chữ hướng dẫn *"Đứng sát và nói nhỏ. Lính chỉ nghe được thì thầm khi đứng kề bên."*
- **Câu thì thầm cốt lõi (theo yêu cầu concept):** *"Trong các anh có tai mắt."*

**7.1.b — H1 "Làm gì với tai mắt?" (giờ cơm trưa 27, bàn góc nhà ăn).**
Cảnh vào (≤ 3 khung, sau đó mở 30 s bàn / 15 s chơi đơn):
1. **KHẢI:** Ông Cả nói có tai mắt. Ăn đi, nói nhỏ thôi. Bát đũa che cho mình.
2. **ÚT:** Ba người hay lảng vảng: Tư Kéo, ông Đồ Lương, Năm Cười.
3. **HAI LÒ:** Ba người, ba miệng ăn. Nghi bậy là hại người ta.

Phiếu (chữ trên nút, ≤ 40 ký tự + 1 dòng giải thích):
- **a) Thử bằng tin giả** — *Mỗi người nghe một chỗ giấu khác nhau. Khám buồng sẽ lộ.*
- **b) Giấu kín** — *Không ai nói gì với ai. Tự tìm manh mối.*
- **c) Nhờ bác sĩ Marchand** — *Ông Tây thầy thuốc giữ phần 2. Nhưng thầy Khải sẽ bị để ý.*

Câu chốt sau khi lật phiếu:
- a: **KHẢI:** *"Mai tôi đi nói chuyện với cả ba. Mỗi người một chuyện."*
- b: **ÚT:** *"Từ giờ, cái miệng mình là cái tủ khóa."*
- c: **HAI LÒ:** *"Mai thầy giáo xuống trạm xá. Tau nấu cháo cho ông Tây."*
- *(Ghi chú chơi đơn, khớp GDD v1.6 §5.7: ở H1, `gan_bo[người dẫn]` **thường là 40**, dưới ngưỡng thuyết phục 50/60, nên AI gần như luôn giữ khuynh hướng mặc định. Ngoại lệ: Khải dẫn và đã Che chở 1 lần trong sáng 27 thì lên 50, đủ ngưỡng, AI đổi phiếu theo. Tí cần 2 lần Che chở mới đạt; Hai Lò và Út luôn là 40 ở H1. Nhãn "theo bạn" chỉ là chữ trên bong bóng phiếu, không phải chế độ di chuyển `Theo`.)*

**7.1.c — Tối 27.**
- **W1** (mục 10.1), **W2** (mục 10.3).
- **Hai Lò dạy "Bếp", "Đồ"** (sau W2, ở góc gõ buồng nam; mở 2 từ trong bảng mã):
  1. **HAI LÒ:** Ông Cả dạy bốn chữ. Tau thêm hai. Chữ của tau. (gõ · — —) "Bếp".
  2. **HAI LÒ:** Ngắn, dài, ngắn là "Đồ". Có đồ thì gõ, đừng nói.
  3. **TÍ:** Bếp với đồ. Chú dạy toàn chữ ăn được.
- **Câu báo trước của Hai Lò** (bong bóng, ai đứng gần cũng thấy):
  > **HAI LÒ:** *"Thuế rượu năm ni ai nộp cho o Lài… Thôi. Ngủ đi."*

### 7.2. Ngày 28 tháng Chạp — "Cơm Tết" (có điểm đỏ, vàng)
**Mục đích:** buổi thăm (P5), làm khuôn sáp và chìa, Hai Lò bị gọi lên, khám buồng lớn và H3.

| Giờ | Cảnh |
|---|---|
| 9:00–10:00 | **Buổi thăm: o Lài mang cơm Tết** ở phòng thăm cổng chính (7.2.a). P5: bánh tét có tin nhắn đi ra. Thư cho mạ của Tí (tùy) |
| 10:00–11:00 | Văn phòng trống (thư ký đi họp), Hai Lò đưa trà. P3 khuôn sáp |
| 11:00 | Giờ cơm. **Manh mối 1** dưới bát |
| 12:00–14:00 | Giờ búa: P4 chìa xưởng. Út dạy "Ai", "Đâu" (Trò chuyện Út ↔ Tí) |
| 14:00–15:00 | Giờ khám trạm xá (1 người). Nếu `tin_bac_si`: Marchand (7.2.c) |
| bất kỳ, trước 19:00 | Nếu `thu_tin_gia`: Khải nói chuyện riêng với 3 nghi phạm (7.2.b) |
| 17:30 | **Cảnh riêng: Hai Lò bị gọi lên văn phòng** (7.2.d) — người khác thấy *"Chú Hai Lò bị gọi lên văn phòng"* 25 s |
| 19:00 | **Khám buồng lớn, xếp hàng ở sân — H3** (7.2.e). Lính lục chỗ giấu giả nếu có bẫy |
| 20:00 | **W3** gõ với hầm + manh mối 2 (10.4). Trò chuyện Khải ↔ Tí 2 |
| 21:00 | Đêm (≤ 60 s): đường A (Tí → trạm xá, P7/P9) và đường B (Út mở cửa buồng nữ, leo mép mái tới cửa sổ buồng nam; nói và trao đồ qua song, 7.2.h). Chơi đơn: hai đường tranh nhau 60 s |

Út có thể nhận ra kẻ chỉ điểm **bất cứ lúc nào** (lần đầu đứng ≤ 32 px kẻ thật) — xem 7.2.f.

**Lời ngắn P3, P4 (bong bóng ở hành lang VP & lò rèn, ≤ 80 ký tự):**
- **P3 (khuôn sáp — Hai Lò + Tí):**
  - **HAI LÒ:** *"Nước lá bốc hơi rồi. Chui vô văn phòng đi mi."*
  - **TÍ:** *"In dấu chìa vô sáp rồi!"*
- **P4 (chìa xưởng — Út, giờ búa 12:00–14:00):**
  - **ÚT:** *"Búa nện át tiếng rồi. Giữ lửa cho tui."*
  - **ÚT:** *"Chìa xưởng đây. Thử khớp ngàm rồi."*

**7.2.a — Buổi thăm (o Lài).**
1. **O LÀI:** Ông ơi! Cơm Tết nè. Bánh tét, dưa món, có cả khúc cá kho.
2. **HAI LÒ:** Bà gánh chi mà nặng rứa. Hai đứa nhỏ răng rồi?
3. **O LÀI:** Ngoan. Thằng Cò đòi vô thăm ba. Tui không cho.
4. **HAI LÒ:** (nhỏ) Cái bánh tét có buộc dây đỏ… đưa cho thằng Chín Lưới. Đừng hỏi.
5. **O LÀI:** (nhìn chồng một lúc) Ừ. Tui không hỏi.
6. **Đưa thư cho mạ (`letter_written`, khớp GDD v1.5 §4.3/§5.2.2 — bất kỳ thành viên nào ở ô song đều đưa được):**
   - **TÍ:** *"O ơi… o đưa giùm con cho mạ con ở chợ. Bán bánh bèo."*
   - **HAI LÒ:** *"Bà đưa giùm lá thư ni cho mạ thằng Tí ngoài chợ bán bánh bèo."*
   - **[T-056] KHẢI:** *"Chị Hai đưa giùm lá thư này cho mạ em Tí, bán bánh bèo ngoài chợ."* · **ÚT:** *"O đưa giùm lá thư ni cho mạ thằng Tí, bán bánh bèo ngoài chợ."*
     (Khải gọi Hai Lò "anh Hai" nên gọi vợ ông "chị Hai"; Út gọi "o". Chỉ chồng mới gọi o Lài là "bà".)
   - **O LÀI:** *"Ừ, ra chợ tui đưa tận tay mạ nó."* (T-056: "bà ấy" đổi thành "mạ nó", đúng giọng.)
   - Dữ liệu: `[VISIT_STORY]` (cảnh, `p5Frames`, `letterGive`, `letterReply`, `letterCaught`, `letterPublic`).
- Khi đưa thư qua song (đồ cấm), nếu lính đứng gần nhìn thấy → bắt quả tang (+30 Nghi ngờ, ngắt; **thư không bị tịch thu**, vẫn nằm trong túi, tiến độ giữ lại, đưa lại được khi gác quay đi): **LÍNH:** *"Thư từ chi đây? Cất đi!"* rồi *"Tao để mắt tới mi đó."* (người đứng ≤ 5 ô vẫn thấy dòng công khai *"Tí đưa một lá thư"*; đổi tên theo người đưa).

**7.2.b — Bẫy tin giả (chỉ khi `thu_tin_gia`).** Khải nói riêng với từng người một câu khác (4 s, ≤ 24 px). Chỗ giấu giả đã chốt (GDD 5.6).
- Với **Tư Kéo:** *"Anh em giấu cái dũa dưới chum nước nhà ăn. Đừng nói ai hè."*
- Với **ông Đồ Lương:** *"Thưa bác, đồ của tụi con nằm trong bao trấu ở kho bếp."*
- Với **Năm Cười:** *"Nghe nói có đứa giấu đồ trên xà nhà xưởng. Anh biết không?"*
- 19:00 (khám buồng lớn), khi lính lục đúng chỗ giả của kẻ thật:
  - **LÍNH:** *"Lục chum nước!"* / *"Lục bao trấu!"* / *"Trèo lên xà coi!"* (rồi: *"Không có chi ở đây hết!"*) → `chi_diem_lo`.
  - **CAI HỨA:** *"Trống trơn? Đứa mô bày trò với tao?"*
  - Thì thầm của Khải sau đó: *"Chỉ một người nghe chuyện đó. Giờ thì mình biết."*
  - Dữ liệu: câu Khải kể `SUSPECT_INFO[id].khaiFakeTipLine`, câu lính hô `guardSearchShout`, phần chung `[FAKE_TIP_STORY]`.

**7.2.c — Marchand (chỉ khi `tin_bac_si`, giờ khám 14:00–15:00 ngày 28 hoặc 29).**
Ai đi giờ khám cũng nhận được (GDD P7, P9). `[Tên]` = tên người đi khám.
1. **MARCHAND:** [Tên]. Ông ho? … Không. Ông không ho.
2. **(người đi khám — chọn theo nhân vật)**
   KHẢI: *"Tôi không ho, thưa bác sĩ. Tôi đến vì ông Tám."* · TÍ: *"Con không ho. Thầy Khải biểu con tới, vì ông Tám."*
   HAI LÒ: *"Tui không ho, thưa ông. Tui tới vì ông Tám."* · ÚT: *"Tui không ho. Tui tới vì ông Tám."*
3. **MARCHAND:** (im lâu) Tôi giữ cái sổ đó. Một năm rồi. Tôi không biết… làm gì.
4. **MARCHAND:** Cầm đi. Và cái này. Cho mạ của người lính trẻ. Thuốc ho.
5. **MARCHAND:** Tôi là thầy thuốc. Tôi không phải cai. Doucement. Từ từ.
→ `ledger_2` + `medicine`. (Với Tí, Út, khung 1 đổi "Ông" thành "Em"/"Cô" và "ông" thành "em"/"cô".)
- Không có `tin_bac_si`, chỉ khám: **MARCHAND:** *"Đau chỗ nào? Chỉ tôi."* · *"Doucement… Từ từ."*
- **[T-056, D13]** Người thứ hai trong ngày xin khám: *"Hôm nay đã có người xin khám."*
- Dữ liệu: `[MARCHAND_STORY]` (`greet`, `reply` theo người đi khám; `frames` khung 3–5).

**7.2.d — Cảnh riêng "Văn phòng" (17:30 ngày 28, chỉ người cầm Hai Lò).** [Chuẩn hóa M2/M3]
*(Ghi chú thiết kế: đây là cảnh thoại, **không có phiếu**. Hội ý bỏ phiếu cũ ở mốc này đã bị cắt (GDD §12); không gắn mã Hội ý cho cảnh này.)*
Không nhạc. Chỉ tiếng gõ tường xa xa. Cai Hứa nói nhỏ. Người chơi khác thấy dòng công khai 25 s: *"Chú Hai Lò đang bị gọi lên văn phòng nói chuyện riêng…"*.
1. **CAI HỨA:** Chú Hai ngồi đi. Tôi không hỏi chuyện rượu đâu.
2. **CAI HỨA:** Sáng ni tôi thấy o Lài. Gánh nặng quá. Con Hến lớn rồi hỉ. Sáu tuổi?
3. **CAI HỨA:** Ba tháng nữa chú về. Hoặc ba năm nữa. Tùy cái miệng chú.
4. **CAI HỨA:** Mấy người trong buồng định làm chi đêm ba mươi? Đi đường mô?
5. **CAI HỨA:** Chú nói, tôi rút án. Chú về ăn Tết, ngay mùng một.
6. (Lựa chọn hiện ra. Không đếm giờ.)

Hai nút:
- **Khai** — *"Đường mái. Ra tường biển. Lúc pháo nổ."* → `bep_khai`
  Câu Cai Hứa: *"Rứa là chú thương vợ con. Về buồng đi. Đừng để ai thấy mặt chú buồn."*
- **Im lặng** — *(Hai Lò nhìn xuống sàn, không nói gì.)*
  Câu Cai Hứa: *"Chú nghĩ lại đi. Tết còn dài, mà ba năm còn dài hơn."*

**7.2.e — H3 "Ai chịu?" (19:00 ngày 28, xếp hàng ở sân).** [Chuẩn hóa M2/M3]
Cảnh vào:
1. **CAI HỨA:** (giơ bọc lá) Thuốc lào lậu. Trong buồng nam. Của đứa mô?
2. **CAI HỨA:** Không ai nhận thì cả buồng mất cơm Tết. Tao đi một vòng. Nghĩ đi.
3. (Hắn bắt đầu đi dọc hàng. Bàn thì thầm 30 s online / 15 s chơi đơn. H3 không có vòng Hội ý.)

Phiếu (tiêu đề ≤ 24 ký tự, giải thích ≤ 60 ký tự):
- **a) Một người nhận** — *Người nhận vào hầm sáng mai. Cả buồng giữ được cơm Tết.*
- **b) Vạch mặt…** — *Chỉ tên kẻ chỉ điểm. Đúng thì giải đi, sai mất cơm Tết.* *(chọn 1 trong 3: Tư Kéo · Ông Đồ Lương · Năm Cười; cần ít nhất một manh mối của nhóm; nút hiện "Đã rõ" nếu bẫy tin giả đã lộ)*
- **c) Im lặng** — *Không ai nhận. Mất cơm Tết, Cai Hứa để ý cả buồng.*

Kết quả từng phương án (lời nhân vật + lời Cai Hứa + hậu quả):
- **Phương án a (Một người nhận, +15 gắn bó, người nhận vào hầm sáng 29):**
  - Lời người nhận: **Tí:** *"Của con. Con hút thử."* · **Hai Lò:** *"Của tau. Ba chục năm rồi, bỏ không được."* · **Khải:** *"Của tôi."* · **Út:** *"Của tui. Ai cấm đàn bà hút thuốc lào?"*
  - **CAI HỨA:** *"Được. Sáng mai xuống hầm. Cả buồng cảm ơn mi đi."*
- **Phương án b — Vạch mặt đúng (`chi_diem_lo`, kẻ chỉ điểm bị chuyển đi):**
  - Lời nhân vật vạch mặt (người bỏ phiếu b có `gan_bo` cao nhất, hoặc người cầm chính):
    - Vạch **Tư Kéo:** *"Không phải tụi tui. Người hay lên văn phòng đêm là Tư Kéo."*
    - Vạch **Ông Đồ Lương:** *"Thưa Cai, ông Đồ Lương đã chép tên người buồng nam đem lên trên."*
    - Vạch **Năm Cười:** *"Người đi báo chuyện trong lao không phải tụi tui. Là Năm Cười."*
  - Kẻ bị vạch nói câu "bị vạch đúng" (mục 4).
  - **CAI HỨA:** (im lặng một lúc, hạ bọc thuốc) *"…Giải hắn đi chỗ khác. Cả buồng về ăn cơm."*
- **Phương án b — Vạch mặt sai (Cảnh giác +1, người bỏ phiếu b −15 gắn bó, mất cơm Tết):**
  - Lời nhân vật vạch mặt: *"Người hay lảng vảng lên văn phòng đêm là [Tên nghi phạm]."*
  - Người bị oan nói câu "bị vạch sai" (mục 4).
  - **CAI HỨA:** *"Hay lắm. Tụi bây cắn nhau. Mất cơm Tết hết."*
- **Phương án c (Im lặng, Cảnh giác +1, cả nhóm −5 gắn bó, mất cơm Tết):**
  - (Cả hàng cúi đầu, không ai lên tiếng.)
  - **CAI HỨA:** *"Không ai hả. Được. Tao nhớ mặt từng đứa. Bỏ cơm Tết."*
  - Lời nhỏ khi tan hàng (**HAI LÒ / KHẢI**): *"Thà chịu đói, còn hơn đẩy bậy một người."*
- Dữ liệu bản đầy đủ: `[H3_FULL_OPTIONS]` (nút, dòng giải thích, câu Cai Hứa, khuynh hướng AI, nhãn "Đã rõ"); lời người nhận dùng
  chung `H3_RULES.confessSpeech` của M1. Dòng nhắc lúc H3 bắt đầu: *"Cai Hứa đi dọc hàng. Gần hắn chỉ được thì thầm."* (§12.5).
- Vạch đúng, sau lật phiếu: hoạt cảnh *"Lính dẫn [Tên] đi."* (D17, §4.4).

**7.2.f — Út nhận ra (bất cứ lúc nào, lần đầu Út đứng ≤ 32 px kẻ chỉ điểm thật).** Chỉ trên máy Út, chữ hiện chậm, không khung thoại:
> *"Cái dáng đi này… [tên]."*

**7.2.g — Dạy gõ của Út: "Ai", "Đâu" (12:00–14:00 ngày 28, xưởng rèn) [Mới bổ sung, khớp `src/data/puzzles.ts`].**
*(Không phải Trò chuyện, không tốn lượt Trò chuyện; người học đứng ≤ 2 ô cạnh Út và giữ E 4000 ms.)*
1. **TÍ** *(hoặc Khải / Hai Lò)*: *"Chị dạy con gõ 'Ai' với."* · *(Khải/Hai Lò: "Út chỉ lại tui hai chữ 'Ai', 'Đâu' với.")*
2. **ÚT:** *"Ba tiếng ngắn. Như mình hỏi 'ai đó, ai đó, ai đó'."* (gõ `· · ·`)
3. **ÚT:** *"Thêm một tiếng dài ở cuối là 'Đâu'. Hỏi chỗ nào thì gõ."* (gõ `· · —`)
4. **[M2, đề xuất — §10.4.a] ÚT:** *"Chữ thì gõ từng nhát, như nện sắt. Gõ dồn một hơi là tiếng chân người."*
   (Đây là chỗ duy nhất dạy *Ai*, *Đâu* trước W3; khung 4 chuẩn bị cho người chơi nhận ra nhịp bước, nhất là của Năm Cười.)

**7.2.h — Đường B: Út tới cửa sổ buồng nam (đêm 28 và 29, 21:00 → hết đêm) [T-056 #8, D26; khớp GDD v2.0 §5.5].**
*Vì sao có cảnh này:* từ 18:30 tới 5:30 Út bị tách khỏi ba người buồng nam, chỉ còn tiếng gõ ù qua đá. Song cửa sổ là chỗ duy nhất
Út nói được với họ ban đêm. Mỗi lần ra là đánh cược với lịch rọi đèn (buồng nữ rọi ở giây 8 và giây 56). Đêm 30 Út phải làm lại
đúng chuỗi này dưới tiếng pháo, nên đây cũng là đêm tập.

Chuỗi: Út giữ E ở cửa sắt buồng nữ (mở khóa 8 s, việc cấm) → lẻn dọc hành lang → leo mép mái có chỗ bám (1,5 s) → mái thấp →
ngoài song cửa sổ buồng nam. Ở đó: nói qua song (online bằng giọng, thì thầm), trao đồ qua song, và ở đêm 29 dự đối chất (7.3.a).

Bong bóng (≤ 40 ký tự) `[NIGHT_PATH_B_LINES]`:
- Út bấm E ở cửa buồng nữ lúc 18:30–21:00: **ÚT:** *"Chưa khuya. Lính còn thức."* `[utDoorTooEarly]`
- Út bấm E ở cửa khóa khác ban đêm (cửa buồng nam, cổng song, trạm xá, văn phòng): **ÚT:** *"Khóa ni mở ra là lính biết liền."* `[utOtherLock]`
  (Lý do trong truyện cho luật "chỉ cửa buồng nữ": đường B là Út tới với ba người, không phải cả lao ra đêm.)
- Người khác bấm E ở mép mái: *"Chỉ Út leo được."* `[climbOnlyUt]`
- Út tới cửa sổ (thì thầm qua song) `[utAtWindow]`:
  - Đêm 28: **ÚT:** *"Tui đây. Nói nhỏ, song sắt vang lắm."* (chữ nghề rèn, và nhắc luật thì thầm)
  - Đêm 29: **ÚT:** *"Tui đây. Đêm mai, pháo nổ là tui tới."* (bàn trước cho đêm 30)
- Người trong buồng đáp (tùy chọn, người đứng gần song nhất) `[windowReply]`:
  **TÍ:** *"Chị Út! Chị leo tới đây được hả?"* · **HAI LÒ:** *"Con Út hả. Lạnh rứa mà cũng leo."* · **KHẢI:** *"Út. Lính vừa đi qua. Nói nhanh thôi."*
- Út nhận dũa qua song (D7): **ÚT:** *"Dũa tui giữ. Đêm ba mươi khỏi chuyền."* `[utGotFile]`
- Út rời cửa sổ (tùy chọn): **ÚT:** *"Tui về. Đèn sắp rọi lại rồi."* `[utLeave]`
- Bị bắt quả tang lúc đang mở khóa trong lần rọi buồng nữ: §3.8.b `[craftingWomen]`.
- Dòng nhắc lần đầu cầm Út ban đêm (HUD, một lần mỗi ván): *"Út mở được cửa buồng nữ, leo mép mái tới cửa sổ buồng nam. Nhớ về kịp."*
  `[M2_HINTS.nightPathB]` (§12.5).

### 7.3. Ngày 29 tháng Chạp — "Đối chất" (đỏ, vàng nhiều hơn)
**Mục đích:** những mảnh cuối (W4, P6–P10), dấu hiệu của Hai Lò, Bảy Thận, đối chất.

| Giờ | Cảnh |
|---|---|
| 5:30 | Nếu Hai Lò chọn Im lặng hôm qua: Hai Lò +30 Nghi ngờ (không thoại) |
| 6:00 | Bánh tét trả về ở cổng bếp (nếu P5 xong) → **W4**. Nếu H3 = a: người nhận tội ở hầm cả buổi sáng (câu đố gõ 10.5) |
| 10:00–11:00 | Văn phòng trống: P8 phần 3 |
| 11:00 | Nếu `bep_khai`: **dấu hiệu 1** — bát của Hai Lò có thêm khúc cá |
| từ 12:00 | Nếu `bep_khai`: **dấu hiệu 2** — lính tuần sân sau thêm điểm dừng ở chân tường biển |
| cả ngày | P6 dây móc, P7 phần 2 (giờ khám nếu `tin_bac_si`), P9 thuốc cho Bảy Thận (trước 21:00), P10 giấy thông hành |
| 19:00 → hết đêm 29 | **Đối chất** (nếu đủ điều kiện; chưa dùng thì còn tới hết đêm 29, D26). Trò chuyện Khải ↔ Tí 3 → `day_chu`. Nếu Hai Lò im lặng: câu nặng nề về gia đình |
| 21:00 | Bảng kế hoạch hiện mảnh còn thiếu. Nếu dự phòng P5 qua Bảy Thận: W4 nhận ở buồng. Đêm: đường A, đường B (7.2.h): Út nhận dũa qua song, hoặc dự đối chất từ cửa sổ nếu tối chưa hỏi |

**Dấu hiệu 1** (tương tác với bát): *"Ông để nguyên, không đụng đũa."*
Bong bóng Tí nếu đứng gần: *"Ủa, bát chú có cá. Răng bát con không có?"*
**Dấu hiệu 2** (tương tác với lính ở chân tường biển): **LÍNH:** *"Thầy Cai biểu đứng đây. Tui đâu biết chi."*

**Bảy Thận (P9, khớp GDD §5.5 & `src/data/puzzles.ts`).**
1. **BẢY THẬN:** Dạ… đứa mô đó? Về buồng đi, tui không báo.
2. **NGƯỜI TRAO (`Tí` / `Khải` / `Út` / `Hai Lò`):**
   - **TÍ / KHẢI / ÚT:** *"Anh Thận. Thuốc ho. Của ông bác sĩ. Cho mạ anh."*
   - **HAI LÒ:** *"Chú Thận. Thuốc ho. Của ông bác sĩ. Cho mạ chú."*
3. **BẢY THẬN:** (cầm, run tay) Thuốc nớ… mạ tui uống được thiệt hả?
4. **BẢY THẬN:** Đêm ba mươi tui gác cổng phụ. Tui… hay ngó ra biển lắm.
5. **BẢY THẬN:** Ngó lâu lắm. Không thấy chi sau lưng hết.
→ `giup_bay_than`.
- **[T-056, D12]** Có lính khác đang thấy người trao: hành động không bắt đầu, **BẢY THẬN:** *"Dạ… cất đi. Lính bên tê đang ngó. Lúc khác nghe."*
- *(Dự phòng P5 nếu lỡ buổi thăm 28, nhận trước 21:00 ngày 29)* **BẢY THẬN:** *"Có chi nhắn ra xóm chài, đưa tui."*
  - Khi đưa bánh tét có thư mật cho Bảy Thận: **BẢY THẬN:** *"Dạ, bánh ni tui đưa tận tay chú Chín. Tối tui mang giấy trả lời vô."*
    (T-056: rút từ 87 xuống 67 ký tự.)

**Lời ngắn P6, P7, P8, P10 (≤ 80 ký tự):**
- **P6 (dây móc — Út + 1 người):**
  - **ÚT:** *"Dây phơi với sắt vụn. Buộc chắc mới xuống tường biển được."*
  - **ÚT:** *"Dây móc xong rồi. Hơi nặng tay đó."*
  - **[T-056 #8, GDD v2.1]** Bấm E ở dây phơi ngoài khung giờ (chỉ ngày 29, giờ cơm 11:00–12:00 và 17:30–18:30; kể cả ban đêm 28–29),
    bong bóng trên đầu người bấm (Út hay bất kỳ ai): *"Dây phơi cất vô kho rồi."* `[PICKUP_WINDOW_LINES.day_phoi]`
- **P7 (trạm xá ban đêm, nếu Tí đi đường A):**
  - **TÍ:** *"Hộp thuốc dưới gầm giường… Đây rồi, sổ ông Tám."*
- **P8 (tủ văn phòng — Khải + Út):**
  - **KHẢI:** *"Ngăn dưới cùng. Đừng đụng hai ngăn trên mất giờ."* (3 dòng mở ngăn ở mục 5)
- **P10 (con dấu khoai & giấy thông hành giả — Út + Khải):**
  - **ÚT:** (xem yết thị) *"Dấu tròn của Tòa Sứ. Nhớ nét rồi."*
  - **ÚT:** (khắc khoai) *"Khoai luộc khắc cũng sắc ra trò."*
  - **KHẢI:** (viết xong) *"Giấy thông hành giả. Đủ qua mắt chỗ tối."*

**Câu nặng nề tối 29 nếu Hai Lò im lặng** (bong bóng, nói với ai đứng gần) `[HAI_LO_LINES.silentHeavy29]`:
> **HAI LÒ:** *"Ba năm. Con Hến chín tuổi. Hắn nói rứa đó."* (rồi quay mặt vào tường)

**7.3.a — "Trước đêm ba mươi" (1/3): Đối chất (từ 19:00 tối 29 tới hết đêm 29, buồng nam, thì thầm).** [Chuẩn hóa M2/M3; T-056 #8, D26]
*(Ghi chú thiết kế: chuỗi "Trước đêm ba mươi" chỉ là tên gom ba cảnh, **không có phiếu**: Đối chất 19:00, Bảng kế hoạch 21:00, Hoạt cảnh ngày 30; sau đó là phút Lặng 23:50. Hội ý bỏ phiếu cũ ở mốc này đã bị cắt (GDD §12); không gắn mã Hội ý.)*
Điều kiện chính xác ở GDD 7.4: **Nhánh A** `bep_khai && (gan_bo[hai_lo] ≥ 60 || cả 2 dấu hiệu đã có người ping/tương tác)`;
**Nhánh B** `!bep_khai && gan_bo[hai_lo] ≥ 60`. Một lần mỗi ván. Nút: **"Hỏi chuyện chú Hai Lò"**.
Mở từ 19:00; chưa dùng thì còn tới hết đêm 29 (D26 ý 5). Ban đêm, nút hiện cho người trong buồng nam, hoặc cho Út khi Út đứng
ngoài song cửa sổ (đường B, 7.2.h); mọi người buồng nam không biệt giam phải đang ở trong buồng (khung 2 là lời Tí).
Lính hành lang đi ngang mỗi 20 s: khi lính tới, khung thoại tạm dừng, chữ *"(lính đi ngang)"*.

*Quyết định cho người chơi (vì sao có bản đêm):* hỏi chú Hai ngay tối 29 cho an toàn, hay chờ khuya để Út leo tới cùng nghe.

*Dữ liệu:* `[CONFRONT_STORY]`. Dòng mở công khai (không lộ nhánh): *"Cả buồng ngồi sát quanh chú Hai Lò. Ai cũng nói thì thầm."*
Lính đi ngang: *"(lính đi ngang)"*. Nút: **"Thú nhận"** / **"Chối"**. Máy khác thấy trong lúc chờ chọn (online ≤ 20 s, D11):
*"Chú Hai Lò ngồi im, nhìn xuống sàn…"*
**[D26] Bản đêm:** tiêu đề *"Đối chất chú Hai Lò (đêm 29)"* `[titleNight]`. Út ở cửa sổ lúc cảnh bắt đầu thì dòng mở công khai đổi thành
*"Cả buồng ngồi sát quanh chú Hai Lò. Út ghé sát song cửa sổ."* `[openPromptWithUt]` (cả nhánh A và B, vẫn không lộ nhánh).

*Nhánh A — Hai Lò đã khai.* Khung chung:
1. **KHẢI:** (thì thầm) Anh Hai. Bát cá trưa ni. Lính ở chân tường biển. Anh nói đi.
   *(T-056: "sáng ni" đổi thành "trưa ni", vì bát cá có lúc 11:00.)*
   **[T-056 #6] Câu thay khung 1** khi nhánh A mở **chỉ** bằng `gan_bo[hai_lo] ≥ 60` (chưa thấy đủ 2 dấu hiệu) `[branchAFrame1ByBond]`:
   **KHẢI:** (thì thầm) Anh Hai. Chiều qua hắn gọi anh lên. Hắn hỏi chi?
   *(Cố ý trùng khung 1 nhánh B. Nhóm hỏi vì thương chứ không vì chứng cứ, nên câu mở không được lộ chú Hai đã khai hay chưa.
   Khung 2 của Tí vẫn khớp: Tí buột miệng nói nỗi sợ của mình. Một dấu hiệu đã thấy cũng dùng câu này.)*
2. **TÍ:** Chú… chú không có làm rứa, phải không chú?
3. (Hai Lò im. Tiếng sóng.)

Lựa chọn của người cầm Hai Lò (AI bị hỏi thì luôn Thú nhận):
- **Thú nhận** → `bep_thu_nhan`
  4. **HAI LÒ:** Tau khai rồi. Đường mái. Hắn nhắc tên con Hến. Tau… tau sợ.
  5. **KHẢI:** Anh Hai. Tụi tôi cũng sợ. Mà không ai trách anh một mình.
     **[D26] Út ở cửa sổ lúc cảnh bắt đầu** (đêm 29, đường B) → khung 5 thay bằng `[confessUtFrame]`:
     **ÚT:** (qua song) Chú sợ. Tụi tui cũng sợ. Mà tụi tui không bán ai.
     *(Hai câu, hai người: Khải tha, Út không tha. Út mất làng vì một kẻ dẫn đường, nên câu của Út cứng; chính câu cứng đó đẩy
     chú Hai tới khung 6 "Để tau sửa". Cung của Út khép ở KT1: Út đặt tay lên vai chú, "Chèo đi chú. Về tới nhà rồi tính." §9.1.)*
  6. **HAI LÒ:** Để tau sửa. Tau lên nói với hắn: một giờ sáng mới đi. Hắn sẽ chờ sai giờ.
- **Chối**
  4. **HAI LÒ:** Cá thì tau không ăn. Lính thì tau không biết. Ngủ đi.
  5. **KHẢI:** (lâu) Được. Tôi tin anh. … Tôi muốn tin anh.
  (Không đổi cờ. Nhóm vẫn có thể chọn đi cổng phụ để tránh phục kích.)
  *(Có Út ở cửa sổ: Chối và nhánh B giữ nguyên lời, theo spec D26. Út im ngoài song; người chơi cầm Út nói gì qua giọng là việc của họ.)*

*Nhánh B — Hai Lò không khai* (chỉ mở bằng gắn bó; không có dấu hiệu nào).
1. **KHẢI:** (thì thầm) Anh Hai. Chiều qua hắn gọi anh lên. Hắn hỏi chi?
2. **HAI LÒ:** (nhìn từng người một, lâu)
3. **HAI LÒ:** Hắn gọi tau lên. Hắn nhắc tên con Hến. Tau không nói một chữ.
4. **HAI LÒ:** Rứa mà tụi bay vẫn hỏi.
5. **TÍ:** Chú… con xin lỗi chú.
→ `gan_bo[hai_lo] −10`.

**7.3.b — "Trước đêm ba mươi" (2/3): Tổng kết Bảng kế hoạch lúc 21:00 ngày 29 [Mới bổ sung, khớp GDD §5.4–§5.5].**
*(Các dòng chữ hiện trên Bảng kế hoạch (Tab) tối 29 để nhóm kiểm lại đồ trước đêm 30; không dùng `<`, `>`, `→`.)*
- **Đủ cả hai đường:** *"Đủ đồ đi đường mái và đường cổng phụ. Sẵn sàng cho đêm ba mươi."*
- **Chỉ đủ đường mái:** *"Đủ đồ đi đường mái (dũa, chìa xưởng, dây móc)."*
- **Chỉ đủ đường cổng phụ:** *"Đủ lối cổng phụ (Bảy Thận đã nhận thuốc, có giấy thông hành giả)."*
- **Thiếu một hoặc nhiều mảnh của một đường:** *"Còn thiếu cho đường mái: [tên mảnh]. · Còn thiếu cho cổng phụ: [tên mảnh]."*
- **Thiếu cả hai đường:** *"Chưa đủ đồ cho đường nào. Đêm ba mươi vẫn tới, nhưng không có lối ra."*
- **Không còn dũa (`file`) nào trong túi, chỗ giấu hay bánh tét:** *"Không còn dũa. Đêm 30 sẽ dùng dũa cùn (chậm hơn)."*
- **[T-056, D7] Còn dũa** (một dòng, chọn theo chỗ dũa đang nằm):
  - Ở phía buồng nam: *"Dũa đang ở [chỗ]. Út ngủ buồng nữ, phải chuyền qua song."*
    `[chỗ]`: *túi Tí* · *túi chú Hai* · *túi thầy Khải* · *gạch lỏng buồng nam* · *trong bánh tét*.
  - Út đang giữ: *"Út đang giữ dũa."* · Ở gầm phản buồng nữ: *"Dũa giấu ở gầm phản buồng nữ. Út tự lấy được."*
- **Chưa làm W4 (hoặc chưa xong P5):** *"Chưa rõ vị trí thúng ngoài bãi lạch. Phải tìm giữa sáu gốc cây dưới đèn pha."*
- **[T-056, D5 + D24] Luôn hiện:** *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."*
- Dữ liệu: `[PLAN_BOARD_29]`. Hai dòng "còn thiếu" tách riêng: *"Còn thiếu cho đường mái: [đồ]."* · *"Còn thiếu cho cổng phụ: [đồ]."*

### 7.4. "Trước đêm ba mươi" (3/3): Ngày 30 — hoạt cảnh ban ngày (40 s, không điều khiển)
Chữ chạy dưới màn hình, mỗi dòng 6–8 s `[DAY30_MONTAGE_LINES]`:
1. *Sáng 30. Tù quét sân, lau song cửa. Cai Hứa cho treo đôi câu đối giấy ở cổng.*
2. **[T-056, D19]** *Lính đóng ván bít ô thoáng buồng nam. Tí đứng nhìn, không nói gì.*
   (Báo trước cho người chơi: đêm nay Tí không chui ô thoáng được. Tí lém mà im là đủ nặng.)
   - **[T-056 #8, D27] Dòng chèn ngay sau** (chỉ khi cờ lỗ rào bật) `[DAY30_MONTAGE_FENCE_LINE]`, chỉ số `[DAY30_MONTAGE_FENCE_INSERT_AT]` = 2:
     *Lính khiêng đống củi góc sân đi nấu tất niên. Rào tre hở một khe.*
     (Tí mất một lối, được một lối. Dòng trước Tí đứng nhìn, dòng này cho người chơi thấy cái Tí nhìn thấy. GDD ghi "đốt lửa Giao thừa";
     story chọn "nấu tất niên" vì khớp dòng 5 lính nhậu chiều 30 và là chuyện có thật ở mọi nhà ngày 30; ý luật không đổi.)
     Hai chỉ số chèn tính trên mảng gốc: chèn dòng dũa cùn (3) trước, rồi dòng này (2). Đủ cả hai thì 7 dòng, mỗi dòng ≈ 5,7 s.
3. *Trưa. Bếp đun nồi nước lá thơm. Từng buồng ra tắm tất niên.*
4. *(Nếu nhóm không còn `file` nào, khớp GDD §5.4)* *Út mài lại một cái dũa từ sắt vụn.*
   `[DAY30_MONTAGE_DULL_FILE_LINE]`, chèn ở chỉ số `[DAY30_MONTAGE_DULL_FILE_INSERT_AT]` = 3.
5. *Chiều. Lính rủ nhau ra nhà ngang nhậu. Bảy Thận không uống.* (Cũng giải thích vì sao đêm 30 không rọi đèn.)
6. **[T-056, D5]** *Tối. Ngoài thị xã, nhà ai đốt thử bánh pháo. Ngoài lạch, một đốm đèn ghe.*
   (Đốm đèn ghe là dấu hiệu nhìn thấy được của luật thúng vào lúc 0:00; báo động trước 0:00 thì nó tắt.)
*(Sau hoạt cảnh, chuyển sang Đêm 30 lúc 21:00; phần 4 của giai đoạn giao thời là 10 giây Cúng Giao thừa 23:50–23:55 "Lặng." ngay trước H5.)*
**[đề xuất]** Câu đối giấy ở cổng (hư cấu, do Ông Đồ Lương viết nếu ông chưa bị chuyển đi; nếu đã đi thì cổng để trống):
*"Xuân về cửa lạch thuyền chờ gió / Tết đến tường cao én đợi trời."* (người chơi tinh ý sẽ đọc ra ẩn ý)

---

## 8. Đêm 30 — đỉnh điểm (21:00 → 0:15)

Nhịp gắn với pháo, **đúng lịch GDD 6.3** (21:00–23:50 đồng hồ 2 s thực/phút truyện; 0:00–0:15 là 15 s/phút).
Mọi câu dưới đây là **bong bóng** (không dừng game), ≤ 40 ký tự để đọc kịp khi đang chạy.

| Giờ truyện | Nhịp pháo | Diễn biến & câu |
|---|---|---|
| 21:00 | **Chưa có pháo** (tràng đầu ở 21:06) | HUD: *"Nghe diêm xòe thì dũa."* + dòng dũa (§7.3.b, D7); 6 s sau: *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."* (D5, D24). Út mở khóa buồng nữ (8 s, phải rón rén). **ÚT** (một mình): *"Bến Than. Tui đi đây."* |
| 21:06–23:48 | **17 tràng pháo lẻ**: mỗi 10 phút truyện (20 s thực) một tràng, dài 2 phút truyện (4 s thực); tiếng diêm xòe báo trước 2 s. Tràng cuối 23:46–23:48 | Út tới cửa sổ buồng nam: leo mép mái như đêm 28–29 (7.2.h), hoặc qua sân và chỗ tụt (D26). **ÚT** (thì thầm qua song): *"Tui tới rồi. Dũa khi pháo nổ."* · **HAI LÒ:** *"Nghe diêm xòe thì dũa."* |
| (trong tràng) | Pháo lẻ (che −1) | Bong bóng ngẫu nhiên khi dũa đúng nhịp: **TÍ:** *"Đùng! Đùng! Dũa đi chị!"* · **ÚT:** *"Một thanh rồi."* |
| (khoảng lặng giữa các tràng lẻ, 21:00–23:48) | Im | Nếu dũa ngoài tiếng che (đèn nháy đỏ): **ÚT:** *"Khoan. Chưa có pháo."* |
| 23:00 | Pháo lẻ | Cai Hứa bắt đầu đi tuần (sân trong, cửa xưởng, chân thang, về sân; vòng ≈ 31 s, D25). **HAI LÒ:** *"Đèn bão. Cai Hứa ra rồi."* |
| 23:40 | (nếu `lo_ke_hoach` và chưa `chi_diem_lo`) | *"[Tên kẻ chỉ điểm] trở dậy, đi về phía văn phòng."* · **LÍNH:** *"Thêm người xuống bãi!"* (+1 tuần bãi lạch) |
| 23:48 | Tràng lẻ cuối tắt | **KHẢI:** *"Hết pháo lẻ. Đừng dũa nữa."* |
| 23:50–23:55 | **Không pháo** | **Cúng Giao thừa trong buồng, 10 s thực, không điều khiển.** HUD chỉ hiện: *"Lặng."* Mic vẫn mở, không ai có thoại. Tiếng chuông chùa xa **(cần kiểm chứng: có chùa trong thị xã; chuông giao thừa là phong tục có thật)** |
| 23:55 | **Không pháo**, đồng hồ dừng | **H5** (8.1) **chỉ khi** có nhân vật chưa ở trong 3 ô cửa sổ buồng nam (trong hoặc ngoài song) và chưa bị bắt. Giờ ngủ, không gì che: **phải thì thầm** |
| 23:55–0:00 | **Không pháo**, giờ ngủ (10 s thực) | Chờ. **TÍ:** *"Còn năm phút. Lâu dữ rứa."* · **ÚT:** *"Suỵt."* |
| 0:00 | **Pháo nổ liền** | Lần đầu được nói to. **HAI LÒ:** *"GIAO THỪA RỒI! NHẤC NÈ!"* · **TÍ:** *"CHÚC MỪNG NĂM MỚI!!"* · **ÚT:** *"LÊN MÁI! LÊN!"* · **KHẢI:** *"SỔ CÓ ĐỦ CHƯA? KIỂM LẠI!"* |
| 0:00–0:10 | Pháo liền (150 s thực) | Dũa nốt, Hai Lò nhấc song, ra sân. Đường mái: chìa xưởng → thang → mái xưởng → tường biển. Đường cổng phụ: sân sau → cổng phụ. Tí có thể chui lỗ rào ở chân tường nam sân trong ra ngõ chợ gặp mạ, rồi chui về (§8.2). **TÍ:** *"Con thấy biển rồi!"* |
| 0:05 | Pháo liền | **[T-056, D24] Mọi ván:** dòng sự kiện *"Đổi gác. Ca đầu năm xuống bãi lạch."* (+1 tuần bãi lạch; khớp W3 "Lính · Đi · Mái": ca cũ nhậu tới Giao thừa). Rồi (nếu chưa `chi_diem_lo` và chưa báo lúc 23:40) *"[Tên] chạy ra sân, la lên."* **LÍNH:** *"Thêm người xuống bãi!"* |
| 0:10–0:15 | Pháo thưa (75 s thực) | Móc dây móc, xuống bãi lạch dưới đèn pha. Lại phải nói nhỏ. **HAI LÒ:** *"Nhỏ thôi. Đèn quay lại kìa."* |
| 0:15 | Pháo tắt | Thúng rời đúng giờ. **CHÍN LƯỚI** (nếu có người lên): *"Lên đi. Nước ròng rồi."* |

**[T-056] Dòng đêm 30 mới** `[NIGHT30_FULL_LINES]`, `[M2_HINTS]` (mọi bong bóng ≤ 40 ký tự):
- **D5, bấm E ở gốc thúng trước 0:00:** *"Chưa có thúng. Giao thừa mới chèo vô."*
  (Câu ý của GDD *"Chưa có thúng. Ngư dân vào lúc Giao thừa."* dài 41 ký tự, quá giới hạn bong bóng.)
- Kiểm gốc sai khi không có W4: *"Chỉ có cát và vỏ ốc."*
- **D19, Tí bấm E ở ô thoáng buồng nam:** *"Ô thoáng bị đóng ván."*
- **D21, lần đầu song mở (2 thanh đã nhấc), HUD:** *"R: gọi đồng đội theo. Họ tự qua cửa sổ, xuống dây, lên thúng."*
- **Vật ngã**, lần đầu Hai Lò đủ điều kiện: *"Q: vật ngã. Lính sẽ bị thương."* · nhắm Cai Hứa: *"Không vật được Cai Hứa."*
- **[T-056 #8, D27] Lỗ rào**, lần đầu một nhân vật do người chơi điều khiển đứng ≤ 3 ô lỗ rào đã mở, HUD 4 s:
  *"Rào tre hở một khe ra ngõ chợ. Chỉ Tí chui lọt."* `[M2_HINTS.night30FenceHole]`. Các câu khác của lỗ rào ở §8.2.

**Báo động** (Cảnh giác lên 2 trong đêm 30):
- **Trước 0:00** (D5; hoạt cảnh 5 s, chưa có thúng, luôn ra KT4): HUD *"Kẻng báo động. Đèn ghe ngoài lạch tắt."*
  · **LÍNH:** *"Kẻng! Kẻng! Ra bãi hết!"* · **HAI LÒ:** *"Đèn ghe tắt. Chín nó không vô nữa."*
- **Từ 0:00** (đồng hồ nhảy tới 0:14, thúng chờ tối đa 60 s thực, rồi rời):
  **LÍNH:** *"Kẻng! Kẻng! Ra bãi hết!"* · **HAI LÒ:** *"Chạy! Thúng không chờ ai đâu!"*

**Lỗ rào phía chợ, Tí gặp mạ** (D27, cờ bật mặc định): xem **§8.2**. Bản cũ hai câu ở mục này đã gộp vào cảnh mới.

**Cai Hứa đêm 30** (bong bóng khi xuất hiện, đèn bão trên tay):
- *"Tết nhứt mà không ngủ hả?"* (phát hiện)
- *"Đứng yên. Tao thấy mi rồi."* (đuổi)
- bị Khải giữ chân: *"Thầy giáo. Thầy tưởng tao như lính hả?"*

**Đường cổng phụ** (khi `giup_bay_than` + giấy thông hành; D23: ai giữ `fake_pass` cũng trình được, 3000 ms):
- Người trình `[BAY_THAN_LINES.night30PresentPass]`: **KHẢI:** *"Giấy của Tòa Sứ. Đi công việc gấp."* · **TÍ:** *"Giấy Tòa Sứ nè anh. Đi việc gấp lắm."* ·
  **HAI LÒ:** *"Giấy đây chú Thận. Tòa Sứ cho đi."* · **ÚT:** *"Giấy Tòa Sứ. Mở cổng giùm tui."*
- **BẢY THẬN:** (nhìn ra biển) *"Dạ… đi đi."*
- **[T-056, D23]** Có `giup_bay_than` mà người bấm E không có giấy: *"Dạ… giấy đâu? Không giấy, tui không mở."* · *"Lính tháp canh ngó xuống thấy hết đó."*
- Không có `giup_bay_than` (gác thường): *"Đứng lại! Tui… tui phải la lên đó!"*

**Phục kích KT5** (đường mái, `bep_khai && !bep_thu_nhan`) — diễn ra ngay trong lúc chơi, ở chân tường biển. Bong bóng ≤ 40:
- Từ 0:00: **CAI HỨA:** *"Đúng giờ ghê. Chú Hai không sai chữ nào."* (bản đủ ở khung 1 KT5, §9.4)
- **[T-056, D20 (a)] Trước 0:00** (lính nằm phục từ chập tối): **CAI HỨA:** *"Sớm hơn giờ chú Hai nói. Mà đúng đường."*

**Hai Lò vật ngã lính** (bong bóng): *"Xin lỗi chú em. Nằm đó một chút."* → `co_nguoi_bi_thuong`.

### 8.1. H5 "Chờ hay đi?" (23:55, điểm hẹn = trong 3 ô cửa sổ song buồng nam) [Chuẩn hóa M2/M3]
Ngay sau cúng Giao thừa ("Lặng."). **Không có pháo** (tràng lẻ cuối tắt lúc 23:48), giờ ngủ: cả cảnh là **thì thầm**.
Đồng hồ truyện dừng trong lúc bàn; lính vẫn tuần và vẫn nghe (tầm nghe ×1,5). Người ở xa (ngoài vòng 3 ô) bỏ phiếu mù.
Cảnh vào (khung 1 dùng **KHẢI**, nếu Khải là người đến muộn hoặc đã bị bắt thì đổi sang **ÚT**; khung 2 dùng **HAI LÒ**, nếu Hai Lò là người vắng thì đổi sang **TÍ** hoặc **ÚT**):
1. **KHẢI** *(dự phòng: **ÚT**)*: (thì thầm) Còn [tên] chưa tới. Năm phút nữa là Giao thừa.
2. **HAI LÒ** *(dự phòng: **TÍ** / **ÚT**)*: (thì thầm) Trời im quá. Nói nhỏ thôi. Chờ thì mất pháo, đi thì bỏ người.

Phiếu `[H5_STORY.options]` (T-056: bỏ "≤" vì phông không có; dòng giải thích không chứa chỗ điền):
- **a) Chờ** — *Không đụng song tới khi người muộn tới, tối đa 60 giây.*
- **b) Đi trước** — *Người muộn tự đi sau. Lỡ 0:15 là không lên được thúng.*

Câu chốt (thì thầm) `[H5_STORY.resultFrames]`; `[tên]` gọi theo người nói (`CALL_NAMES`):
- **a (`cho_nhau`):** **TÍ** *(nếu Tí vắng: **HAI LÒ / ÚT**)*: *"Chờ. Ai cũng phải ăn Tết."*
- **b:** **KHẢI** *(nếu Khải vắng: **HAI LÒ / ÚT**)*: *"Rồi [tên] sẽ tới. Mình phải tin rứa."* (thêm "Rồi" để chỗ điền không đứng đầu câu)
- Dòng log trung tính `[H5_STORY.results]`: a *"Cả nhóm chờ nhau ở cửa sổ. Chưa ai đụng song."* · b *"Nhóm đi trước. Người muộn tự tìm đường ra bãi."*
- *(Khi người đến muộn chạy tới vòng 3 ô cửa sổ trong thời gian chờ ≤ 60 s):* **[NGƯỜI TỚI MUỘN]:** *"Tới kịp rồi. Cảm ơn mấy người."*

### 8.2. Lỗ rào phía chợ: Tí gặp mạ (đêm 30) [T-056 #8, D27; khớp GDD v2.1 §6.3]
**Luật tóm tắt (GDD đúng nếu lệch):** chân tường nam sân trong có đoạn rào tre. Ngày 27–29 chỗ hở bị đống củi che. Chiều 30 lính
khiêng củi đi (hoạt cảnh §7.4), đêm 30 khe thành ô thoáng: chỉ Tí chui (1 s, việc cấm). Ngoài rào là **ngõ chợ cụt**, không lính,
không đèn pha. Cuối ngõ mạ Tí đứng chờ. Tí giữ E 2 s → cảnh gặp mạ (thời lượng theo chữ, xem cuối mục), chỉ trên máy người cầm Tí;
thế giới vẫn chạy. Hết cảnh:
`nho_gui_tin` bật nếu chưa có (**không cần thư**; Tí đang giữ thư thì đưa luôn), thúng chưa đánh dấu thì được đánh dấu, mạ rời ngõ.
Ngõ không phải lối ra: Tí chui về rồi đi mái hoặc cổng phụ như mọi người. Giá: đường vòng 25–40 s, Tí gần như chắc xuống bãi sau 0:05.

**Vì sao nó đứng được về cảm xúc, kể cả khi không có thư.** Cả tuyến "Thư cho mạ" là chuyện bức tường: Tí không biết chữ, không ra
được, nên phải nhờ chữ của người khác, tay của người khác. Đêm Giao thừa, bức tường hở một khe, và Tí không cần chữ nữa: đứng trước
mặt mạ mà nói. Không có thư thì cảnh còn trần trụi hơn. Có thư thì có thêm một nhịp: thư Tí **tự viết** (`day_chu`) là lần đầu mạ thấy
con mình biết chữ. Cảnh cố ý ngắn, chỉ đủ ba câu: Tí đang chạy, mạ biết vậy, nên mạ nghe một câu là làm, rồi đuổi con đi.
Lý do Tí quay lại lao (ngõ cụt) nằm trong lời mạ: đầu ngõ có đồn lính, đi đường biển với chú Chín.

**Câu quanh lỗ rào** `[FENCE_HOLE_STORY]` (bong bóng ≤ 40):
- *(Tùy chọn, gieo trước, ngày 28–29)* Tí lần đầu đứng gần đoạn rào sau đống củi: **TÍ:** *"Chợ Tết ngay sau rào. Gần rứa mà xa."* `[tiDayForeshadow]`
- Đêm 30, Tí lần đầu đứng ≤ 3 ô lỗ rào đã mở (cùng lúc HUD §8): **TÍ:** *"Ngõ chợ… Chỗ mạ ngồi bán bánh bèo."* `[tiNear]`
- *(Tùy chọn)* Người khác bấm E ở lỗ rào: *"Khe hẹp quá. Chỉ Tí chui lọt."* `[notTi]`
- Mạ đứng cuối ngõ, lặp khi Tí trong ngõ mà chưa gặp: **MẠ TÍ:** *"Tết rồi. Trong nớ con có ăn chi không…"* `[motherIdle]`
  (Người chơi hiểu vì sao mạ ở đó: Giao thừa, mạ ra đứng chỗ gần con nhất. Không ai hẹn.)

**Cảnh gặp mạ** `[FENCE_HOLE_STORY.scene]`. Ghép: khung Tí + khung mạ + (khung thúng nếu thúng chưa đánh dấu) + khung dặn. 3 hoặc 4 khung.

| Biến thể (xét theo thứ tự) | Khung 1 — TÍ `[opening]` | Khung 2 — MẠ TÍ `[reply]` |
|---|---|---|
| (iii) `alreadySent`: mạ đã nhận thư qua o Lài (nguồn `buoi_tham`) | *"Mạ! Thư tới tay mạ chưa?"* | *"Tới rồi, mạ đốt rồi. Con gầy quá…"* |
| (i) `letterSelfWritten`: Tí giữ thư đã viết, có `day_chu` | *"Mạ! Thư con tự viết. Đốt giấy dưới chum!"* | *"Con mạ biết viết rồi… Mạ đốt liền."* |
| (i) `letter`: Tí giữ thư đã viết (thầy Khải viết giùm) | *"Mạ! Thư nè. Đốt giấy dưới chum đi!"* | *"Giấy chi… Ừ, mạ đốt liền."* |
| (ii) `noLetter`: không có thư trong túi | *"Mạ! Đốt xấp giấy dưới chum gạo đi!"* | *"Giấy chi… Ừ, mạ đốt liền."* |

- **(iv) Khung thúng**, chỉ khi thúng chưa đánh dấu `[boatHint]`: **MẠ TÍ:** *"Chú Chín dặn: thúng úp dưới phi lao cụt thứ ba."*
  (Khớp đáp án W4 §10.6; chữ "úp" vọng câu thơ "Đêm ni tui nằm úp lòng". Dấu thúng hiện trên Tab và trong thế giới như giải W4.)
- **Khung dặn**, mọi biến thể `[farewell]`: **MẠ TÍ:** *"Đầu ngõ có lính. Đi đường biển với chú Chín!"*
- Hết cảnh, mạ rời ngõ, bong bóng `[motherLeave]`: **MẠ TÍ:** *"Đi! Mạ ra bến chờ con."* (nối với KT1: mạ trên ghe, *"Thằng ni! Tết nhứt
  mà đi mô cho mạ chờ?"*; KT2: *"Mạ Tí đứng chờ ở bến."*)
- Mỗi ván một lần; bấm E lần sau không có gì. Cảnh kết của `nho_gui_tin` như nhau dù nguồn nào; chỉ "Sự thật" phân biệt (§13).

**Thời lượng cảnh (GDD v2.1 §6.3, sửa đợt 12; không còn 6 s cố định).** Mỗi khung đứng `max(1500 ms, số ký tự × 60 ms)` rồi tự sang
khung sau; người cầm Tí bấm E để sang sớm, nhưng mỗi khung phải đứng ít nhất 800 ms. Với lời hiện tại: 3 khung khoảng 6,2–7,1 s,
4 khung (có khung thúng) khoảng 9,0–10,0 s. Nghe hết lời mạ hay bấm qua cho nhanh là lựa chọn của người cầm Tí. Dấu thúng trên bản đồ
và bong bóng `motherLeave` nhắc lại ý chính, nên người bấm qua vẫn không mất thông tin.

---

## 9. Bốn kết thúc

> Điều kiện & thứ tự xét theo GDD 7.5: **KT5** (`bep_khai && !bep_thu_nhan && duong_ra == mai`) → **KT4** (0 người lên thúng)
> → **KT1** (4 người, đủ 3 phần sổ, `chi_diem_lo`, không ai bị thương) → **KT2** (mọi trường hợp còn lại).
> Mỗi kết thúc: cảnh ≤ 6 khung + thẻ kết (chữ nền đen, mỗi dòng 1 câu).
> Câu thay theo cờ ghi ở cuối mỗi cảnh, dùng để **thay** một khung cùng số, không cộng thêm (giữ ≤ 6).

### 9.1. KT1 — "Pháo hoa ngoài cửa biển" (kết thúc thật)
(Thúng ra giữa lạch. Tràng pháo cuối tắt sau lưng. Ghe của Chín Lưới thắp một ngọn đèn.)
1. **HAI LÒ:** Chèo nhẹ thôi. Nước ròng đưa mình ra, khỏi gắng.
2. **ÚT:** Đèn pha quay vô trong rồi. Không ai thấy mình nữa.
3. **KHẢI:** Tí. Cầm lấy. Đọc cho họ nghe một lần, ở đất ni.
4. **TÍ:** (đọc chậm, từng chữ) Trần… Văn… Lựu. Ba mươi hai tuổi. Chài lưới.
5. **TÍ:** Ông Tám Mực. Thợ sắp chữ. Mất ngày hai mươi ba tháng Chạp.
6. **HAI LÒ:** Mùa ni cá về. Tau biết.

Thay theo cờ (dữ liệu `[ENDING_SCENES.KT1]`, chỉ số từ 0):
- Không `day_chu` → khung 3–5: **KHẢI** đọc, khung 5 đổi thành **TÍ:** *"Thầy đọc chậm thôi. Con muốn nhớ hết."*
  Viết ra đủ (T-056): 3. **KHẢI:** *"Để tôi đọc. Cho họ nghe một lần, ở đất ni."* · 4. **KHẢI:** *"Trần Văn Lựu. Ba mươi hai tuổi. Chài lưới."*
- `nho_gui_tin` → khung 6: **MẠ TÍ** (trên ghe): *"Thằng ni! Tết nhứt mà đi mô cho mạ chờ?"*
- `bep_thu_nhan` → khung 6: **HAI LÒ** im lặng chèo; **ÚT** đặt tay lên vai ông: *"Chèo đi chú. Về tới nhà rồi tính."*
- `cho_nhau` → khung 2: **ÚT:** *"Đi đủ bốn người. Rứa là Tết."*
- Trùng khung 6: `bep_thu_nhan` thắng; khi đó `nho_gui_tin` lấy khung 2 (nếu không có `cho_nhau`), không thì mạ Tí
  chỉ có mặt trong ảnh cuối trên ghe, không thoại.

Thẻ kết (chuỗi hiện trong game, không dấu ngoặc giải thích):
- *Mùa xuân năm ấy, Sổ Chạp đủ ba phần được in trên tờ Lạch Xuân.*
- *Cai Hứa bị cách chức. Những người ở lại không bị trả thù.*
- `tin_bac_si`: *Bác sĩ Marchand xin về nước. Ông giữ một tờ báo trong hành lý.*
- `giup_bay_than`: *Mạ của Bảy Thận qua được mùa đông.*
- H3 = a (đọc nhật ký): *[Tên] đã nhận tội thay cả buồng. Không ai quên.*
- Út đã nhận ra kẻ chỉ điểm và H3 vạch đúng (§2.4): *Út không trả thù. Cô để cuốn sổ làm việc đó.*

Dòng đầu màn kết `[ENDING_M2_STORIES]` (tên kết, một câu tóm tắt, một hình ảnh): KT1 *"Thúng ra giữa lạch, pháo cuối tắt sau lưng.
Ghe chú Chín thắp một ngọn đèn."* (T-056 thay bản cũ tự chế "thúng gỗ"; thúng chai không có gỗ.)

### 9.2. KT2 — "Ai lên thuyền" [Chuẩn hóa M2/M3]

**Biến thể 4 người — "Tết đầu tiên".** (Trên ghe cá. Rạng sáng mùng một.)
1. **HAI LÒ:** Bánh tét nguội rồi. Ăn đi. Tết thì phải ăn bánh.
2. **TÍ:** Bánh ngon hơn trong lao. Răng rứa hè?
3. **ÚT:** Vì ngoài ni có gió.
4. **KHẢI:** (nhìn về nhà lao) Những cái tên vẫn còn trong đó.
5. **[câu thay theo lý do, bên dưới]**
6. **TÍ:** Năm sau mình vô lấy hè?
*(Nếu `bep_thu_nhan` và khung 5 không phải lý do bị thương, có thể đổi ánh nhìn hoặc giữ khung 6 của Tí; `nho_gui_tin`: Mạ Tí có mặt trong ảnh cuối trên ghe.)*

Khung 5 theo lý do chưa đạt KT1 (lấy lý do đầu tiên khớp) `[ENDING_SCENES.KT2_four.reasons]`:
- Thiếu Sổ Chạp (T-056: nói đúng số phần, và bản 0 phần không lặp khung 4):
  1 phần: **KHẢI:** *"Mình mang ra được một phần sổ. Hai phần kia còn chờ."* ·
  2 phần: *"Mình mang ra được hai phần sổ. Phần kia còn chờ."* ·
  0 phần: *"Không trang nào ra được. Thì mình nhớ lấy tên mà kể lại."*
- Chỉ điểm chưa lộ: **ÚT:** *"Hắn còn trong đó. Người ở lại sẽ khổ."*
- Có người bị thương: **HAI LÒ:** *"Cái thằng lính đó… nó cũng có mạ."*

**Biến thể 1–3 người — "Người ở lại".** (Hầm biệt giam. Ngoài xa pháo đã tắt.)
1. (Người ở lại ngồi dựa tường. Tiếng sóng rất xa.)
2. **[NGƯỜI Ở LẠI]:** [câu riêng, bên dưới]
3. (Từ hầm bên, Ông Cả gõ: *Ai · Đi?*)
4. (Người ở lại gõ trả lời: *Đi. Có.*)
5. **ÔNG CẢ:** (qua tường, rất nhỏ) Rứa là được rồi. Ngủ đi con.

Câu riêng của người ở lại:
- **Tí:** *"Mấy người đi được là con vui rồi. Thiệt đó."*
- **Hai Lò:** *"Tau ở lại cũng được. Ba tháng nữa tau về."* (nếu đã khai: *"Đáng đời tau."*)
- **Khải:** *"Còn một đứa nhỏ trong lao chưa biết chữ. Việc của tôi."*
- **Út:** *"Tui chờ được. Sắt nguội lâu lắm mới gãy."*
(Nhiều người ở lại: mỗi người một khung 2, tối đa 2 khung; người thứ ba chỉ gõ.)

Thẻ kết KT2 (khớp GDD §7.5):
- `so_phan_so > 0`: *Ở ngoài, [những người đã đi] mang theo [số] phần Sổ Chạp.*
- `so_phan_so == 0`: *Ở ngoài, [những người đã đi] ra tới biển, chưa mang được trang sổ nào.*
  (T-056: rút gọn để 3 tên ngắn vẫn ≤ 80 ký tự. `[những người đã đi]` dùng tên ngắn: Tí, chú Hai Lò, thầy Khải, Út; đủ 4 thì "cả bốn người".)
- `nho_gui_tin`: *Dưới chum gạo nhà Tí, xấp giấy đã thành tro. Mạ Tí đứng chờ ở bến.*
- `tin_bac_si`: *Bác sĩ Marchand nhìn ra cửa biển từ hiên trạm xá, không nói gì.*
- `giup_bay_than`: *Mạ của Bảy Thận qua được mùa đông.*
- H3 = a (đọc nhật ký): *[Tên] đã nhận tội thay cả buồng. Không ai quên.*

### 9.3. KT4 — "Tường đá" [Chuẩn hóa M2/M3]
(Báo động át tiếng pháo. Bốn hầm, bốn bức tường.)
1. (Kẻng báo động. Rồi im.)
2. (Hầm 1. Tí gõ: *Ai?*)
3. (Hầm 2. Hai Lò gõ: *Có.* — Hầm 3. Út gõ: *Có.* — Hầm 4. Khải gõ: *Có.*)
4. (Tí gõ: *Đi?*)
5. (Cả bốn gõ cùng lúc: *Đợi.*)
6. **ÔNG CẢ:** (qua tường) Năm sau còn Giao thừa. Tết thì năm mô cũng tới.

**[T-056]** KT4 không do báo động (hết 0:15 mà chưa ai lên thúng): khung 1 thay bằng *"Pháo tắt. Ngoài lạch, thúng đã đi. Rồi im."*
`[ENDING_SCENES.KT4.frame0NoAlarm]`

Thẻ kết KT4:
- *Sổ Chạp vẫn nằm sau viên gạch dưới hình con cá.* (nếu phần 1 chưa bị lấy) / *Phần Sổ Chạp mang theo đã bị tịch thu.* (nếu đã lấy)
- `nho_gui_tin`: *Ở chợ Cửa Lạch, mạ Tí đã đốt xấp giấy dưới chum gạo.*
- H3 = a: *Trong buồng giam, người ta vẫn nhắc [Tên] đã chịu thay cả buồng.* (ghép sẵn theo người nhận)

### 9.4. KT5 — "Kẻng sớm"
Không nhạc. Không hài. Hai cảnh ngắn.

**Cảnh 1 — Chân tường biển.**
1. **CAI HỨA:** (đèn bão giơ cao) Đúng giờ ghê. Chú Hai nói không sai một chữ.
2. (Cả nhóm quay nhìn Hai Lò.)
3. **TÍ:** Chú…
4. (Cai Hứa lấy Sổ Chạp, ném vào đống lửa đốt vàng mã.) *(T-056: bỏ "đầu năm", vì phục kích có thể xảy ra trước 0:00.)*
5. **KHẢI:** (nhìn lửa) Trần Văn Lựu. Lê Thị Gái. Phan Văn Mót…
6. **CAI HỨA:** Đọc đi. Đọc cho lửa nó nghe.

Câu thay `[ENDING_SCENES.KT5]`:
- **[T-056, D20 (a)] Phục kích trước 0:00** → khung 1: **CAI HỨA:** *"Tụi bây ra sớm hả? Sớm hơn giờ chú Hai nói. Mà đúng đường."*
  (Cai Hứa đứng lộ từ 0:00 chỉ là dấu hiệu; lính đã nằm phục từ chập tối vì lời khai là đường mái. Câu nhấn: sai giờ, nhưng đúng đường.)
- Nhóm không mang phần Sổ Chạp nào → khung 4: *(Cai Hứa lục từng người. Không thấy sổ. Lửa vàng mã vẫn cháy.)*
  Khung 5–6 giữ nguyên: Khải đọc tên bằng trí nhớ, "Đọc cho lửa nó nghe" vẫn khớp.

**Cảnh 2 — Sau Tết. Nhà Hai Lò, xóm chài.**
1. (Hai Lò đứng trước bàn thờ. O Lài đưa nén nhang.)
2. **O LÀI:** Ông về rồi. Thắp cho ông bà một nén đi.
3. (Hai Lò cầm nhang. Tay không đưa lên được.)
4. **THẰNG CÒ:** Ba ơi, răng ba không thắp?
5. (Màn hình tối dần.) Dòng kể: *Không có câu trả lời.*

Thẻ kết:
- *Hai Lò được rút án. Vợ con ông bình yên.*
- *Khải chép lại được mười một cái tên, bằng trí nhớ.*
- *Út nhìn chú Hai rất lâu. Rồi quay đi.*

---

## 10. Đố chữ & gõ tường

> Tất cả là **sáng tác mới**, dùng thể lục bát/vè dân gian. Không chép ca dao có sẵn.
> Mỗi câu có 3 bậc gợi ý (mở sau 60 / 120 / 180 s; Khải đứng gần thì mở ngay bậc 1).
> Đã rà: không có từ tục, không nói lái. **Cần một lượt rà 12+ độc lập.**

### 10.1. W1 — "Vè người tù cũ" (ngày 27, hướng dẫn) → Sổ Chạp phần 1
Khắc trên tường buồng nam, cạnh một hình con cá nhỏ:
> *Tháng Chạp ai ở lại đây,*
> *Coi con không nước, vảy đầy trên vôi.*
> *Theo miệng nó, đếm ba hồi,*
> *Gạch nằm sát đất, ai ngồi lay ra.*
> *Trong đó cuốn sổ chưa nhòa,*
> *Ghi tên những người chết xa quê nhà.*

**Đáp án:** con cá khắc trên tường vôi → đi theo hướng miệng cá, đếm 3 viên gạch → viên ở hàng sát nền, lay ra được.
**Gợi ý:** (1) *"Con chi có vảy mà không cần nước?"* (2) *"Tìm hình con cá khắc trên tường buồng nam."* (3) *"Miệng cá quay về đâu? Đếm ba viên gạch theo hướng đó, hàng dưới cùng."*
**Câu dẫn của Khải (khi đứng ≤ 48 px mở ngay bậc 1):** *"Đọc kỹ câu vè này. Ông Tám giấu thứ gì đó sau viên gạch."*
**Ghi chú level-designer:** con cá phải nhìn thấy được nhưng không nổi bật; miệng quay sang một hướng rõ ràng.

### 10.2. Lời nhắn của Khải trong bánh tét (P5, gửi Chín Lưới) — không phải câu đố cho người chơi
Khải viết, người chơi đọc được khi cầm bánh. Lính đọc thì chỉ thấy câu chúc Tết.
> *Ba mươi không có trăng soi,*
> *Giờ con chuột chạy, ra coi bãi bồi.*
> *Một mâm mà bốn người ngồi,*
> *Chú ơi nhớ úp thúng xuôi mé cồn.*

**Nghĩa:** đêm 30 (cuối tháng âm lịch, không trăng), giờ Tý (23 giờ – 1 giờ), ra bãi bồi; một thúng cho bốn người; úp thúng sẵn gần cồn.
**Ghi chú:** đêm 30 âm lịch không có trăng là đúng thiên văn. Năm tháng Chạp thiếu (29 ngày) thì Giao thừa rơi vào đêm 29;
game giả định tháng đủ — "đêm ba mươi" cũng là cách nói chung chỉ đêm Giao thừa.

### 10.3. W2 — Học mã gõ (tối 27, với Ông Cả ở hầm) → 4 từ đầu

**Bảng mã 12 từ — đã chốt (GDD 5.5)** (· = ngắn < 200 ms, — = dài ≥ 350 ms; ngừng ≥ 700 ms = hết từ, ≥ 1500 ms = hết câu).
Có cặp đối xứng cho dễ nhớ:

| Từ | Mã | Mở ở | Mẹo nhớ |
|---|---|---|---|
| Có | · · | W2 | gật hai cái |
| Không | — — | W2 | lắc hai cái, chậm |
| Đi | · — | W2 | bước ngắn rồi bước dài |
| Đợi | — · | W2 | ngược của Đi |
| Giờ | — · — | W3 | |
| Đêm | — — — | W3 | dài nhất, như đêm |
| Lính | — · · | W3 | |
| Mái | — — · | W3 | |
| Ai | · · · | Út dạy, giờ búa 28 | ba tiếng hỏi |
| Đâu | · · — | Út dạy, giờ búa 28 | |
| Đồ | · — · | Hai Lò dạy, tối 27 | |
| Bếp | · — — | Hai Lò dạy, tối 27 | |
Con số (giờ): gõ đều nhịp vừa, đếm số tiếng. Ông Cả giải thích ở W3.

Kịch bản W2 (18:30 tối 27, góc gõ buồng nam; khung thoại xen tiếng gõ). Người chơi **gõ lại từng từ** rồi trả lời 1 câu hỏi.
Gõ sai bất kỳ bước nào: Ông Cả gõ lại từ đó, không phạt — **ÔNG CẢ:** *(gõ — —)* *"Không. Nghe lại nhịp rồi gõ theo tui."*
1. (Tiếng gõ từ hầm: · ·) **ÔNG CẢ:** (qua tường, ù ù) Hai tiếng ngắn là "Có". Gõ lại tui nghe.
2. (Người chơi gõ · ·) **ÔNG CẢ:** Được. Hai tiếng dài, chậm, là "Không". Gõ lại.
3. (— —) **ÔNG CẢ:** Ngắn rồi dài là "Đi". Gõ lại.
4. (· —) **ÔNG CẢ:** Dài rồi ngắn là "Đợi". Ngược với Đi. Gõ lại.
5. (— ·) **ÔNG CẢ:** Giờ tui hỏi. Lính còn đứng ngoài hành lang. (gõ · —) *Đi?*
   (Người chơi phải trả lời *Đợi*.)
6. **ÔNG CẢ:** (gõ · ·) *Có.* Tường đá không nghe được người. Nhưng nghe được tay.
   *(T-056: bỏ "Giỏi." để chuỗi có tiền tố "Ông Cả: (gõ · ·)" trong `W2_STORY.frames` còn ≤ 80 ký tự. Tiếng gõ "Có" đã là lời khen.)*

**[T-056, D22] Cổng tối 27:** tới 20:59 mà W2 chưa xong, đồng hồ giữ ở 20:59, HUD: *"Ông Cả còn đang gõ. Lại góc tường."* `[M2_HINTS.day27KnockGate]`

### 10.4. W3 — Gõ với hầm (20:00 tối 28, góc gõ buồng nam) → lộ trình gác đêm 30 + 4 từ + manh mối 2 [Chuẩn hóa M2/M3]
1. **ÔNG CẢ:** (gõ) *Giờ* (rồi 12 tiếng đều) *Đêm.* — Tiếng đều là số. Mười hai giờ đêm.
2. (gõ) *Lính · Đi · Mái.* — Lính trên mái đi xuống uống rượu mừng.
3. (gõ) *Lính · Không · Mái.* — Đổi gác chậm. Mái trống chừng mười phút.
4. (gõ) *Đèn* — (không có từ này) **ÔNG CẢ:** Tui không có chữ cho đèn. Coi chừng cái đèn pha.
   *(Dữ liệu `W3_STORY.part1Frames[3]` thêm "Gõ lại câu xác nhận đi." nên bỏ "cái" cho vừa 80 ký tự. Chỉ giao diện đọc chuỗi này.)*
5. (Người chơi gõ lại câu 2–3 để xác nhận: *Lính · Không · Mái*. Gõ sai: *"Chưa đúng. Gõ lại ba tiếng: Lính, Không, Mái."*)
6. **ÔNG CẢ:** *Có.* Đi được thì đi. Đừng gõ chào tui. Tui nghe bước là biết.
→ Lộ trình gác đêm 30 hiện trên bản đồ. Ông Cả cũng dạy 4 từ: Giờ, Đêm, Lính, Mái.
4 từ còn lại (Ai, Đâu, Đồ, Bếp) mở trong thoại: Hai Lò dạy "Bếp", "Đồ" (ngày 27 tối); Út dạy "Ai", "Đâu" (giờ búa ngày 28, chỉ qua thoại, Út đã học từ tù nữ).

**W3, phần 2 — Manh mối 2** (chạy ngay sau khung 6 ở trên; cảnh riêng, ≤ 6 khung) [Chuẩn hóa M2 — T-044]:
- **Nếu `!chi_diem_lo`** — mọi khung đọc theo **kẻ thật** (`chi_diem_id`), không bao giờ cố định Tư Kéo:
  1. **ÔNG CẢ:** (gõ) *Ai · Đi · Đêm.* — Có người đi ngang hầm ban đêm, lên văn phòng. `[W3_STORY.part2Frames[1]]`
  2. **ÔNG CẢ:** Tui không thấy mặt. Tui nghe bước — [mô tả]. `[SUSPECT_INFO[id].ongCaGaitFrames[0]]`
  3. (Ông Cả gõ lại nhịp bước của kẻ thật: `footstepPattern` + `tapDurationsMs`; phụ đề = `footstepLabel`.)
  4. **[M2]** **ÔNG CẢ:** Nghe như chữ [Ai / Có / Đâu] gõ vội… `[ongCaNotAWordFrame]` — dạy "bước chân không phải chữ" (§10.4.a).
  5. **ÔNG CẢ:** [câu riêng của nghi phạm] + "Ban ngày…" `[ongCaGaitFrames[1]]`.

  | Kẻ thật | Khung 2 | Khung 4 [M2] | Khung 5 |
  |---|---|---|---|
  | Tư Kéo (M1 giữ nguyên) | *"Tui không thấy mặt. Tui nghe bước — hai chặp, ba bước dồn nhanh."* | *"Nghe như chữ Ai gõ vội. Mà liền một hơi, là chân người đó."* | *"Bước người kéo xe, nghe hoài ngoài chợ. Ban ngày coi ai đi như rứa."* |
  | Ông Đồ Lương | *"Tui không thấy mặt. Tui nghe bước — chân-gậy, nghỉ lâu, chân-gậy."* | *"Nghe như chữ Có gõ vội. Mà là chân với gậy, không phải chữ."* | *"Một bước chân, một tiếng gậy. Người già như tui. Ban ngày để ý coi."* |
  | Năm Cười | *"Tui không thấy mặt. Tui nghe bước — hai bước nhanh, một tiếng ngân."* | *"Nghe như chữ Đâu gõ vội. Mà liền một hơi, là chân người đó."* | *"Hắn ngân nga ngoài hành lang. Câu hò gánh muối. Ban ngày để ý coi."* |

  (Bản M1 chỉ có Tư Kéo và không có khung 4; giữ nguyên để 4 replay vàng M1 không đổi.)
- **Nếu `chi_diem_lo == true`** (lộ ở H3 hoặc bẫy tin giả lúc 19:00 ngày 28, trước khi giải W3) `[ONG_CA_INFORMER_LINES.w3ChiDiemLo*]`:
  1. **ÔNG CẢ:** (gõ) *Không · Ai · Đi · Đêm.* "Đêm ni không ai đi ngang hầm nữa."
  2. **ÔNG CẢ:** "Lính giữ hắn riêng rồi. Sáng mai là người ta đổi hắn đi."
  - Câu gõ *Không · Ai · Đi · Đêm* cố ý soi gương *Ai · Đi · Đêm* của nhánh thường. Câu cũ *Không · Ai · Đâu* để dành cho lúc 5:30 (D17, §4.4).
  - Câu cũ "Hắn bị giải đi lúc tối rồi" đã đổi: theo D17, hắn còn trong lao tới 5:30 sáng hôm sau.
  - **[đề xuất]** Nhánh này không gõ nhịp bước, không mở manh mối 2 (kẻ thật đã lộ). Designer chốt.
→ Bảng kế hoạch ghi: *"Manh mối 2 (Nhịp bước W3): [mô tả ngắn]."* `[clue2Text]` Người chơi so với dáng đi 3 nghi phạm ban ngày.
  [mô tả ngắn] theo `chi_diem_id`: Tư Kéo *"Hai chặp, ba bước dồn nhanh."* · Ông Đồ Lương *"Chân-gậy, nghỉ lâu, chân-gậy."* ·
  Năm Cười *"Hai bước nhanh, một tiếng ngân. Hai lần."*
**Ghi chú cho sound/level:** tiếng bước chân 3 nghi phạm ngoài đời phải khớp với nhịp ông Cả gõ.

#### 10.4.a — Nhịp bước nghe giống một từ gõ vội: phải học từ trước [Mới bổ sung — T-044]
**Vấn đề.** Mỗi nhịp bước là một từ đã học, gõ nhanh hai lần: Tư Kéo ≈ *Ai* (`···`), Đồ Lương ≈ *Có* (`··`), Năm Cười ≈ *Đâu* (`··—`).
GDD §5.5 tách bước khỏi từ bằng hai điều: bước nhanh hơn (150–220 ms, từ là 300 ms) và không có chỗ ngắt từ (nghỉ < 700 ms).
**Năm Cười dễ nhầm nhất:** tiếng ngân ở cuối khớp đúng hình chữ *Đâu*, mà câu gõ ngay trước lại là *Ai · Đi · Đêm*.
Tai người chơi dễ ghép thành *"Ai đi đêm? Đâu? Đâu?"*, tưởng Ông Cả đang hỏi chứ không phải gõ lại bước chân.

**Điều kiện.** Người chơi phải đã nghe *Ai* và *Đâu* ở nhịp thường **trước** W3 thì mới có cái để so. Hai chữ này chỉ dạy ở
**Dạy gõ của Út** (12:00–14:00 ngày 28, xưởng). Lịch đã đúng thứ tự (trước W3 lúc 20:00), nhưng việc học là tùy chọn và chỉ mở trong giờ búa.
Lỡ giờ búa thì không còn chỗ nào dạy *Ai*, *Đâu*, mà *Ai* lại nằm ngay trong câu *Ai · Đi · Đêm* của W3.

**Dạy ở đâu** (đề xuất, theo thứ tự ưu tiên):
1. **Dạy gõ của Út (đã có, §7.2.g).** Thêm khung 4, chỉ ở bản full, sau khung "Đâu"
   `[GAIT_TEACHING_M2.utTeachExtraFrame]`:
   **ÚT:** *"Chữ thì gõ từng nhát, như nện sắt. Gõ dồn một hơi là tiếng chân người."*
   Câu dùng chữ nghề rèn của Út và dạy luật "chữ gõ thong thả, bước chân gõ dồn" trước khi người chơi gặp nhịp bước.
   Giữ nguyên 3 khung M1 (`TEACH_KNOCK_EVENTS.ut_28`).
2. **Bảng kế hoạch ngày 28, 6:00–14:00**, khi nhân vật đang điều khiển chưa học *Ai*/*Đâu* `[GAIT_TEACHING_M2.planBoardHint]`:
   *"Giờ búa (12:00-14:00): nhờ Út dạy gõ "Ai", "Đâu". Tối nay Ông Cả gõ tiếp."*
3. **Ngay trong W3 phần 2.** Khung 2 ("Tui nghe bước") báo trước. Khung 4 `[ongCaNotAWordFrame]` gọi tên chữ dễ nhầm rồi gỡ ra.
   Khung 4 cũng là lưới an toàn cho người lỡ giờ búa: chưa biết *Đâu* vẫn hiểu "gõ dồn một hơi là chân người".
4. **Phụ đề** nhịp bước luôn bắt đầu bằng "nhịp bước:", không bao giờ hiện *Đâu* hay "?".

**Cho QA (T-044 #6):** người nghe học *Ai*, *Đâu* trước buổi thử. Phát *Đâu* ở nhịp thường một lần, rồi mới phát nhịp Năm Cười.

### 10.5. Đối đáp & câu đố gõ ở hầm biệt giam (2 câu) → manh mối còn thiếu [Chuẩn hóa M2/M3]
Mỗi lần một nhân vật bị biệt giam (do Nghi ngờ chạm 100 hoặc nhận tội `H3 = a` sáng 29), gặp **câu chưa giải** kế tiếp (câu 1 rồi câu 2).
- **Lời chào khi vừa vào hầm (chọn theo lý do vào hầm):**
  - Vào vì nhận tội `H3 = a` (sáng 29): **ÔNG CẢ:** *"Mi nhận giùm cả buồng hả? Ngồi xuống góc ni, ấm hơn chút."*
  - Vào vì Nghi ngờ chạm 100: **ÔNG CẢ:** *"Bị tụi nó đẩy xuống đây hả? Thở đều đi. Nghe tui gõ nè."*
- Ông Cả hỏi thì thầm qua tường, người chơi **trả lời bằng tiếng gõ** (1 từ trong bảng mã).
- **Khi gõ sai:** **ÔNG CẢ:** *(gõ — —)* *"Không." Nghĩ lại rồi gõ lại đi.* (không phạt).
3 bậc gợi ý như mọi đố chữ (60 / 120 / 180 s). Bậc 3 luôn cho mã, nên câu giải được cả khi người chơi chưa học từ đó.

**Câu 1 — "Người tù giỏi"** (đáp án *Đợi* — ·)
1. **ÔNG CẢ:** (qua tường) Ai bên đó? … Mi hả. Tui đố một câu. Gõ mà trả lời.
2. **ÔNG CẢ:** Người tù giỏi nhất là người giỏi làm chi nhất?
3. (Người chơi gõ.)
4. **ÔNG CẢ:** (gõ · ·) *Có.* Mười năm trong ni, tui học được mỗi chữ đó.
5–6. → **Phần thưởng** (bên dưới).
Gợi ý: (1) *"Ông Cả ở hầm lâu nhất. Ông làm chi suốt ngày?"* (2) *"Một trong bốn chữ đầu ông dạy."* (3) *"Dài rồi ngắn. Ngược với Đi."*

**Câu 2 — "Khói lên"** (đáp án *Bếp* · — —)
1. **ÔNG CẢ:** (gõ · · —) *Đâu?* — Lần ni tui hỏi chỗ. Trả lời bằng tay.
2. **ÔNG CẢ:** Chỗ mô trong lao, khói lên là cả buồng biết sắp có cơm?
3. (Người chơi gõ.)
4. **ÔNG CẢ:** (gõ · ·) *Có.* Chú Hai dạy mi chữ đó hả. Người tốt.
5–6. → **Phần thưởng** (bên dưới).
Gợi ý: (1) *"Ai nấu cơm cho cả lao?"* (2) *"Chú Hai Lò dạy chữ này tối 27."* (3) *"Ngắn, dài, dài."*

**Phần thưởng** (chọn hàng đầu tiên khớp; tối đa 2 khung):
- `chi_diem_lo` đã bật: **ÔNG CẢ:** *"Hắn đi rồi. Ngủ đi, mai còn sức."*
- Chưa có manh mối 2 (chưa làm W3): phát nguyên cảnh "W3, phần 2" (5 khung) như một cảnh nối tiếp, không dùng khung 5–6.
- Chưa có manh mối 1 (chưa đọc mảnh giấy dưới bát):
  5. **ÔNG CẢ:** Hồi chiều lính lục đồ một người ngoài hành lang. Tui nghe nó đọc.
  6. theo `chi_diem_id` `[SUSPECT_INFO[id].ongCaClue1Line]` (T-044 đã bỏ bản trùng `CELLAR_RIDDLES.rewards.clue1BySuspect`):
     Tư Kéo: *"Giấy nhà xe. Miễn tiền thuê xe cho vợ hắn. Theo lời thầy Cai."*
     Ông Đồ Lương: *"Giấy hồng điều chép tên buồng nam. Chữ thảo. Ai trong lao viết thảo?"*
     Năm Cười: *"Tờ giấy Cai ký: mùng hai Tết cho vợ con hắn vô thăm. Hắn mới có con."*
- "Chưa có manh mối 2" ở trên: phát cảnh W3 phần 2 **theo kẻ thật** (§10.4, bảng), không phát bản Tư Kéo của M1.
- Có đủ 2 manh mối: **ÔNG CẢ:** *"Mi biết đủ rồi. Giờ chỉ còn dám nói hay không."*
- **Lời đáp ngắn của nhân vật khi nhận xong tin trong hầm:** **TÍ:** *"Con nhớ rồi, ông Cả."* · **HAI LÒ / KHẢI / ÚT:** *"Tui nhớ rồi. Cảm ơn ông Cả."*

### 10.6. W4 — "Đố chữ của ngư dân" (sáng 29, trong bánh tét trả về) → vị trí thúng [Chuẩn hóa M2/M3]
> *Mình tròn như cái nong phơi,*
> *Không đinh không ván mà bơi giữa dòng.*
> *Đêm ni tui nằm úp lòng,*
> *Phi lao cụt ngọn, phía không có đèn.*
> *Từ miếu đếm đủ ba phen,*
> *Ai mà đoán trúng thì quen đường về.*

**6 nhãn vị trí chọn trên bản đồ bãi lạch (khớp `src/data/puzzles.ts`):**
1. `Gốc phi lao cụt ngọn thứ 1 gần miếu`
2. `Gốc phi lao cụt ngọn thứ 2 phía sáng đèn`
3. `Gốc phi lao cụt ngọn thứ 3 phía khuất đèn pha` *(đáp án đúng)*
4. `Gốc phi lao cao gần mép nước`
5. `Bụi dứa dại sau miếu nhỏ`
6. `Gốc bàng già cạnh bến ghe`

**Phản hồi khi chọn điểm trên bản đồ:**
- Chọn sai (không phạt): *"Chỗ ni không khớp với câu thơ của chú Chín. Đếm lại từ cái miếu coi."*
- Chọn đúng: *"Đúng chỗ rồi. Thúng chai úp dưới gốc phi lao cụt ngọn thứ ba, phía khuất đèn pha."*
**Đáp án:** **cái thúng chai** (tròn như nong, đan tre trét dầu rái, không đinh không ván), nằm úp dưới **cây phi lao cụt ngọn thứ ba
tính từ cái miếu nhỏ** trên bãi, **ở phía khuất đèn pha**.
**Gợi ý:** (1) *"Thứ chi tròn, nổi được, mà không đóng bằng ván?"* (2) *"Trên bãi lạch có một cái miếu nhỏ và mấy cây phi lao."*
(3) *"Đếm cây phi lao cụt ngọn từ miếu. Cây thứ ba. Phía tối."*
**Câu dẫn của Khải (khi đứng ≤ 48 px mở ngay bậc 1):** *"Đọc kỹ hai câu cuối. Chú Chín chỉ chỗ giấu thúng trên bãi lạch đó."*
**Ghi chú level-designer:** bãi cần ≥ 4 cây phi lao, trong đó ≥ 3 cây cụt ngọn, và một miếu nhỏ. **(cần kiểm chứng: phi lao đã phổ biến
trên bãi cát miền Trung thập niên 1930 chưa; nếu chưa, đổi thành "cây dương" hoặc "bụi muống biển")**.

### 10.7. Tiếng gõ khi đọc trong menu (phụ đề)
Mỗi lần gõ, phụ đề hiện chữ ở dạng *nghiêng, cách nhau bằng dấu chấm giữa*: *Lính · Không · Mái*.

---

## 11. Trò chuyện theo cặp (giờ cơm hoặc tối, mỗi ngày một đoạn)

> 6 cặp × 3 đoạn. Mỗi đoạn 2–3 khung. Cả hai +5 gắn bó. Đề tài: Tết, nhà, nghề. Khải ↔ Tí ba đoạn bật `day_chu`.
> Dữ liệu: ngày 27 `[PAIR_TALKS_DAY27]`, ngày 29 `[PAIR_TALKS_DAY29]` (storyFull.ts); ngày 28 `PAIR_TALKS_DAY28` (storyM1.ts).

### Khải ↔ Tí (dạy chữ)
- **27:** **KHẢI:** Em bán báo mà không đọc báo? **TÍ:** Ai mua thì người nớ đọc. Con rao thôi. **KHẢI:** Rứa mai học một chữ. Chữ "Tết".
- **28:** **KHẢI:** (vạch xuống đất) Chữ này là "mạ". **TÍ:** Hai cái móc với cái mũ. Dễ ợt. **KHẢI:** Viết thêm chữ "con" là thành thư.
- **29:** **TÍ:** (vạch chậm) "Mạ ơi, con ăn Tết rồi." Đúng không thầy? **KHẢI:** Đúng hết. Không sai chữ nào. **TÍ:** Rứa con tự viết thư được rồi.
  → `day_chu`. Thư cho mạ chuyển sang "Tí tự viết".

### Hai Lò ↔ Tí
- **27:** **HAI LÒ:** Mi ăn đi. Gầy như con cò ma. **TÍ:** Chú có con không chú? **HAI LÒ:** Có. Thằng Cò. Nó cũng gầy như mi.
- **28:** **TÍ:** Bánh tét o Lài gói ngon thiệt. **HAI LÒ:** Ba mươi năm nay, Tết nào cũng một nồi. Năm ni nấu thiếu tau.
- **29:** **TÍ:** Ra được, con dẫn chú đi bán báo. **HAI LÒ:** Tau không biết đọc. **TÍ:** Con cũng mới biết. Mình rao thôi, chú.

### Hai Lò ↔ Khải
- **27:** **KHẢI:** Anh Hai nấu rượu cho cả xóm? **HAI LÒ:** Cho xóm có gạo. Rượu thì tụi Tây có tem. Gạo thì không.
- **28:** **HAI LÒ:** Thầy giáo viết chi mà bị bắt? **KHẢI:** Viết chuyện xóm anh mất mùa mà vẫn phải nộp sưu. **HAI LÒ:** …Rứa thì viết đúng.
- **29:** **KHẢI:** Ra được anh về đâu? **HAI LÒ:** Về nhà. Còn đi mô nữa. **KHẢI:** Ừ. Ai cũng chỉ muốn về nhà.

### Hai Lò ↔ Út
- **27:** **HAI LÒ:** Con gái mà cầm búa nặng rứa. **ÚT:** Ba tui nói: sắt không biết ai là con gái.
- **28:** **ÚT:** Chú, nồi nước lá nấu xong thì để chỗ tui một nồi. **HAI LÒ:** Để làm chi? **ÚT:** Tắm. Tết mà chú.
- **29:** **HAI LÒ:** Ra được con về mô? **ÚT:** Bến Than không còn ruộng. Tui về rèn. Còn lửa là còn làng.

### Út ↔ Tí
- **27:** **TÍ:** Chị đánh lính thiệt hả chị? **ÚT:** Tui đánh cái tay đang trói ba tui. Khác nhau đó, em.
- **28:** **TÍ:** Chị dạy con gõ "Ai" với. **ÚT:** Ba tiếng ngắn. Như mình hỏi "ai đó, ai đó, ai đó".
- **29:** **ÚT:** Đêm mai ra tới ngoài, em đi trước. Có chuyện chi thì huýt. **TÍ:** Con huýt tiếng chim chào mào. Chị nhớ nghe.
  *(T-056: "em chui trước" đổi, vì đêm 30 ô thoáng bị bít, D19.)*

### Út ↔ Khải
- **27:** **KHẢI:** Út có biết chữ không? **ÚT:** Biết. Ba tui biểu thợ rèn phải đọc được giấy tờ, kẻo bị lừa.
- **28:** **ÚT:** Anh Khải viết báo. Báo có cứu được làng tui không? **KHẢI:** Không. Nhưng người ta sẽ biết. Biết là bắt đầu.
- **29:** **KHẢI:** Út sợ không? **ÚT:** Sợ. Mà sắt đỏ thì phải nện. Nguội rồi là trễ.

---

## 12. Văn bản giao diện ngắn

### 12.1. 8 câu nhanh (vòng câu nhanh, ≤ 14 ký tự mỗi câu)
| # | Concept | Câu trong game | Nghĩa |
|---|---|---|---|
| 1 | Đợi đã | **Khoan, đợi chút** | |
| 2 | Đi thôi | **Đi, mau lên** | |
| 3 | Lính! | **Lính tê!** | Lính kia! |
| 4 | Lại đây | **Lại đây ni** | Lại đây này |
| 5 | Có đồ | **Có đồ rồi** | |
| 6 | Giấu đi | **Giấu đi, mau!** | |
| 7 | Được | **Rứa là được** | Thế là được |
| 8 | Không được | **Không được mô** | Không được đâu |

### 12.2. Màn hiệu chỉnh mic (GDD 5.8.2 — M1: 3 bước ≤ 20 s, bỏ qua được)
Tiêu đề: *"Thử giọng"* · Dòng dưới: *"Ngồi đúng tư thế bạn sẽ chơi."* · Nút: *"Bỏ qua"* · *"Làm lại"*

| Bước | Chữ trên màn hình | Thời lượng |
|---|---|---|
| 1 · Im lặng (đo F) | *"Im lặng một chút. Đang nghe tiếng phòng bạn…"* | 3 s |
| 2 · Nói thường (đo N) | *"Đọc câu này, giọng bình thường như nói với bạn ngồi cạnh:"* | 3 s |
| | Câu mẫu: **"Mai là hai mươi chín Tết rồi, ở nhà gói bánh chưa hè?"** | |
| 3 · Thử vọng (đo E) | *"Đừng nói. Nghe tiếng kẻng…"* (kẻng 2 s ra loa) | 2 s |
| [M2] Thì thầm (đo W) | *"Giờ thì thầm, như sợ lính nghe:"* — câu mẫu **"Đêm ni pháo nổ thì đi. Nhớ nghe chưa?"** | 3 s |

- Câu nói thường dài 14 tiếng (~3 s khi nói tự nhiên); câu thì thầm 9 tiếng (thì thầm chậm hơn, ~3 s). Designer đo lại.
- Kết quả: *"Xong. Đèn dầu cạnh chân dung sẽ cho bạn biết mình đang nói to cỡ nào."*
- F quá ồn: *"Phòng hơi ồn. Thử Nhấn để nói (giữ V), hoặc nhờ chủ phòng bật Thư thả."*
- Phát hiện vọng: *"Loa đang lọt vào mic. Hãy đeo tai nghe — không thì game bật Nhấn để nói."*
- Bước thì thầm cần làm lại [M2]: *"Thì thầm nhỏ hơn chút nữa nghe. Thử lại một lần."*

### 12.2.a. Lính rơm ở sân phòng chờ (GDD 5.8.9 — nghe đúng bảng lính, hiện "…/?/!" và vòng tai, không phạt)
Bong bóng của lính rơm (giọng vui, "lính" tự giới thiệu). Mỗi câu hiện 1 lần mỗi người, trừ câu phản ứng.

| Khi | Câu |
|---|---|
| Tấm bảng trên ngực | *"Lính rơm. Tai thính, mắt mù. Đánh không đau."* |
| Người chơi tới gần lần đầu | *"Tui là lính rơm. Tui không bắt ai. Tui chỉ nghe."* |
| Đứng yên 3 s cạnh lính rơm | *"Lại sát đây, thì thầm thử coi. Nhìn đèn dầu cạnh mặt bạn."* |
| Nghe V1 (cách ≤ 1 ô) — "…" | *"…Nghe chi đó mà không rõ. Đúng rồi, thì thầm là rứa."* |
| Thì thầm cách 2 ô, không nghe | *"Cách hai bước là tui điếc. Thì thầm an toàn chỗ ni."* |
| Nghe V2 — "?" | *"Hử? Ai nói đó? Nói thường thì cách ba bước tui còn nghe."* |
| V2 cộng dồn 3 s trong 10 s | *"Nói thường lâu quá là lính thật đi tới coi đó nghe."* |
| V3 lần đầu — "!" | *"Hết hồn! Lần đầu la, lính chỉ giật mình thôi."* |
| V3 lần hai | *"Lần nữa là lính thật đi tới liền. Cách tám bước cũng nghe."* |
| Hai người đứng sát nhau, nói | *"Tản ra! … Giỡn thôi. Lính thật sẽ đứng canh mười giây."* |
| Nhắc giữ H | *"Giữ H để thấy tai tui. Vòng chấm là chỗ tui nghe nói thường."* |
| Ở lò rèn phòng chờ [M2] | *"Đứng bên lò rèn đỏ lửa thì nói thường cũng được. Tui nghe như gió."* |
| Sau ≥ 60 s ở sân thử | *"Được rồi đó. Vô lao rồi, lính không hiền như tui đâu."* |

### 12.2.b. Bong bóng khuynh hướng AI ở Hội ý
GDD 5.7 ghi chung "Tôi nghiêng về…". Đề xuất xưng theo nhân vật: Tí *"Con nghiêng về…"* · Hai Lò *"Tau nghiêng về…"* ·
Khải *"Tôi nghiêng về…"* · Út *"Tui nghiêng về…"*. Khi bị thuyết phục: chữ *"theo bạn"* (giữ nguyên GDD).

### 12.3. Câu ở phòng chờ & tạm nghỉ
- Màn nhắc rời gọi ngoài (giữ nguyên ý concept): *"Trong lao, tường có tai. Hãy rời Discord/Zalo bây giờ — game đã lo phần nghe nhau, và bí mật của bạn chỉ giữ được nếu bạn không nói ở ngoài."*
- 3 câu tạm nghỉ: *Chờ mình chút · Mình quay lại rồi · Tiếp thôi* (giữ nguyên, giọng trung tính vì là ngoài lề).
- HUD điểm danh: *"Điểm danh — im lặng."* · Cúng Giao thừa: *"Lặng."*

### 12.4. Dòng "Ván này"
*"Ván này: [x]/[y] người nói bằng giọng trong game."*

### 12.5. Dòng nhắc hướng dẫn M2 [T-056] `[M2_HINTS]`
Chốt chữ cho bảng spec M2 §1.6. Mỗi dòng hiện **một lần mỗi ván**, HUD 4–6 s, ≤ 80 ký tự. Giọng người dẫn: trung tính, ngắn, dễ hiểu
cho người chưa chơi; chỉ lẫn một chữ địa phương khi tự rõ nghĩa ("liền", "ngó").

| Khi | Khóa | Chữ |
|---|---|---|
| 27 · 5:30 | `day27Rollcall` | *Kẻng là điểm danh. Đứng đúng chỗ, im lặng.* |
| 27 · 6:00 | `day27SwitchActor` | *Phím 1–4: đổi người. Mỗi người một tài.* |
| 27 · P1 (Hai Lò là AI, đứng sát thùng) | `day27PingP1` | *Chú Hai đứng sát thùng thì bấm Z vào thùng: chú đẩy liền.* |
| 27 · sáng | `day27KhaiTalk` | *Thầy Khải: chạm Q để bắt chuyện, giữ chân lính.* |
| 27 · giờ cơm | `day27PairTalk` | *Đứng gần đồng đội, bấm E: Trò chuyện. Mỗi người một lần mỗi ngày.* |
| 27 · 16:00 (có người mang đồ cấm) | `day27Search` | *17:00 khám người. Đồ cấm nên cất vào chỗ giấu.* |
| 27 · 18:30 (tùy chọn, đi cùng mũi tên) | `day27Evening` | *Có tiếng gõ ở góc tường buồng nam. Lại nghe thử.* |
| 27 · 20:59, W2 chưa xong (D22) | `day27KnockGate` | *Ông Cả còn đang gõ. Lại góc tường.* |
| 28 · 9:00 | `day28Visit` | *Buổi thăm: mỗi người một lượt, 15 giây ở song phòng thăm.* |
| 28 · 10:00 | `day28Office` | *10–11 giờ: văn phòng trống. Chú Hai đưa trà ở hành lang.* |
| 28 · 12:00 | `day28Hammer` | *Giờ búa 12–14 giờ: búa át tiếng nói. Rèn đồ cấm không bị bắt.* |
| 28 · 19:00, H3 bắt đầu | `day28H3Quiet` | *Cai Hứa đi dọc hàng. Gần hắn chỉ được thì thầm.* |
| 28 · 21:00, dòng 1 | `night28Rules` | *Đêm chỉ dài 60 giây. Ra khỏi buồng là cấm. Bấm T để đi ngủ.* |
| 28 · 21:00, dòng 2 | `night28Lamp` | *Lính rọi đèn đầu đêm và gần sáng. Tí chui được ô thoáng, nhớ về kịp.* |
| 28–29 · đêm, lần đầu cầm Út (D26), sau hai dòng trên | `nightPathB` | *Út mở được cửa buồng nữ, leo mép mái tới cửa sổ buồng nam. Nhớ về kịp.* |
| 29 · 6:00 (P5 xong) | `day29BanhTet` | *Có đòn bánh tét gửi trả về cổng bếp. Chú Hai ra nhận.* |
| 30 · 21:00 | `night30Match` | *Nghe diêm xòe thì dũa.* (kèm dòng dũa §7.3.b) |
| 30 · 21:00 + 6 s (D5, D24) | `night30Boat` | *Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính.* |
| 30 · lần đầu song mở (D21) | `night30FollowKey` | *R: gọi đồng đội theo. Họ tự qua cửa sổ, xuống dây, lên thúng.* |
| 30 · giây 435 (D24, mọi ván) | `night30GuardChange` | *Đổi gác. Ca đầu năm xuống bãi lạch.* |
| 30 · lần đầu đứng ≤ 3 ô lỗ rào đã mở (D27) | `night30FenceHole` | *Rào tre hở một khe ra ngõ chợ. Chỉ Tí chui lọt.* |
| 30 · Hai Lò đủ điều kiện Vật ngã | `vatNga` | *Q: vật ngã. Lính sẽ bị thương.* (bong bóng) |

Khác với ý của designer, có chủ đích:
- H3: *"Ai nói to là bị phạt"* sai luật (nói thường gần Cai Hứa cũng bị +15). Câu mới nói đúng chỗ an toàn: thì thầm.
- Giờ búa: *"tiếng búa át tiếng"* lặp chữ và mơ hồ; câu mới nói rõ là át **tiếng nói**, kèm giờ.
- Đêm đầu: *"Tối đa 60 giây"* đổi thành *"Đêm chỉ dài 60 giây"* (người chơi hiểu ngay là đêm hết nhanh, không phải giới hạn ra ngoài).
- Đổi gác: *"Ca mới"* thành *"Ca đầu năm"*, khớp hư cấu D24 (ca cũ nhậu tới Giao thừa) và không lệch W3 khung 3.
- Không có dòng nhắc nào cho 2 dấu hiệu ngày 29, ngăn dưới của Khải, Nghe lỏm (spec §1.6, "cố ý không giải thích").
- **[T-056 #8]** Đường B: thêm *"Nhớ về kịp."* cho cân với dòng của Tí ngay trên (cùng luật rọi đèn). Lỗ rào: giữ nguyên ý designer.
- Cũng không có dòng nhắc cho đối chất ban đêm có Út và cho việc mạ chỉ chỗ thúng (spec §1.6). Bong bóng *"Ngõ chợ… Chỗ mạ ngồi
  bán bánh bèo."* của Tí (§8.2) chỉ gợi chuyện mạ, không nói mạ có ở đó hay chỉ được thúng.

**Bong bóng phím Q của Khải (D10)** `[KHAI_BUBBLES]`: *"Không có ai để nói chuyện."* · *"Chưa nói tiếp được. Còn [n] giây."* · *"Không ai cần giải thích."*

---

## 13. Màn "Sự thật" [Chuẩn hóa M2/M3]

Tông trầm, chữ trắng trên nền đá, mỗi dòng hiện cách nhau 2 s. Thứ tự: Tóm tắt kết cục - Hai Lò - Tí - Khải - Út - Bảy Thận & Marchand - Kẻ chỉ điểm - Nghe lỏm - Nhật ký Hội ý - Điều kiện KT1 còn thiếu. Không dùng `<`, `>`, `→`.

**Dòng mở đầu theo kết cục (`KT1 / KT2 / KT4 / KT5`):**
- **KT1:** *"Cả bốn người đã ra tới biển cùng ba phần Sổ Chạp."*
- **KT2 (4 người):** *"Cả bốn người đã thoát khỏi nhà lao, nhưng vẫn còn điều dang dở."*
- **KT2 (1–3 người):** *"[Số] người đã ra tới biển. [Những người ở lại] vẫn còn sau tường đá."*
- **KT4:** *"Không ai lên được thúng trong đêm Giao thừa."*
- **KT5:** *"Cuộc vượt ngục dừng lại ở chân tường biển."*

**Hai Lò**
- `bep_khai && bep_thu_nhan`: *"Chú Hai Lò đã khai, vì vợ con. Rồi chú thú nhận, và báo cho Cai Hứa giờ giả."*
- `bep_khai && !bep_thu_nhan && duong_ra == cong_phu`: *"Chú Hai Lò khai đường mái, vì vợ con. Nhóm lại đi cổng phụ. Chú chưa từng kể."*
  (T-056: rút từ 88 xuống 78 ký tự.)
- `bep_khai && !bep_thu_nhan && duong_ra == mai`: *"Chú Hai Lò đã khai, vì vợ con. Cai Hứa đứng chờ đúng chỗ."*
- **[T-056]** `bep_khai && !bep_thu_nhan && duong_ra == none` (chưa ai ra tới ngưỡng): *"Chú Hai Lò đã khai đường mái, vì vợ con. Không ai kịp ra tới đó."*
- `!bep_khai`: *"Cai Hứa nhắc tên vợ con chú Hai Lò. Chú không nói một chữ."*
- `co_nguoi_bi_thuong`: *"Trên đường ra, chú Hai Lò đã vật ngã một người lính gác."*

**Tí Sáo** (T-056 #8: chọn theo nguồn `nho_gui_tin`, D27)
- Nguồn `buoi_tham` (thư qua o Lài), `day_chu`: *"Tí Sáo đã tự viết thư cho mạ. Xấp giấy dưới chum gạo đã được đốt."* `[ti.nhoGuiTinDayChu]`
- Nguồn `buoi_tham`, `!day_chu`: *"Tí Sáo đã gửi được thư cho mạ, nhờ thầy Khải viết giùm."* `[ti.nhoGuiTin]`
  - Nguồn `buoi_tham` mà đêm 30 Tí vẫn ra gặp mạ: thêm dòng *"Đêm Giao thừa, Tí Sáo còn chui rào ra chợ, gặp mạ thêm một lần."* `[ti.metMotherToo]`
- Nguồn `lo_rao`, không mang thư: *"Đêm Giao thừa, Tí Sáo chui rào ra chợ, tự nói với mạ. Không cần thư."* `[ti.loRao]`
- Nguồn `lo_rao`, trao thư, `day_chu`: *"Đêm Giao thừa, Tí Sáo chui rào ra chợ, trao tận tay mạ lá thư tự viết."* `[ti.loRaoLetterDayChu]`
- Nguồn `lo_rao`, trao thư, `!day_chu`: *"Đêm Giao thừa, Tí Sáo chui rào ra chợ, trao mạ lá thư thầy Khải viết giùm."* `[ti.loRaoLetter]`
- `!nho_gui_tin`: *"Thư cho mạ của Tí Sáo chưa bao giờ ra khỏi nhà lao."* `[ti.notSent]`

**Thầy Khải**
- Đã nói chỗ phần 3 (đánh dấu khi có người khác ngoài Khải mở **ngăn dưới trước** hai ngăn kia, hoặc Khải đứng ≤ 48 px lúc mở): *"Thầy Khải đã nói ra chỗ giấu phần 3 của Sổ Chạp."*
- Không nói: *"Thầy Khải giữ kín chỗ giấu phần 3 đến cùng."*
- `day_chu`: *"Thầy Khải đã giữ lời hứa với ông Tám: một đứa nhỏ trong lao đã biết chữ."*

**Út Rèn**
- Nhận ra và đã vạch mặt đúng: *"Út đã nhận ra kẻ chỉ điểm ngày [x], và nói ra đúng lúc."*
- Nhận ra, không nói: *"Út đã nhận ra kẻ chỉ điểm từ ngày [x] nhưng không nói."*
- Chưa nhận ra: *"Út chưa từng đứng đủ gần người đã dẫn lính vào Bến Than."*
- **[T-056 #8, D26]** Thêm một dòng sau dòng trên nếu Út dự đối chất từ cửa sổ:
  *"Đêm 29, Út leo mái tới song cửa sổ, cùng cả buồng hỏi chuyện chú Hai Lò."* `[ut.confrontFromWindow]`
  (Một dòng riêng thay vì "một vế", vì ghép vào dòng nhận ra sẽ quá 80 ký tự.)

**Bảy Thận & Bác sĩ Marchand**
- `giup_bay_than`: *"Gói thuốc ho giúp mạ Bảy Thận qua cơn nguy. Đêm đó, anh lính trẻ ngó ra biển."* (T-056: rút từ 83 xuống 79 ký tự.)
- `!giup_bay_than`: *"Bảy Thận vẫn giữ đúng lệnh gác cổng phụ suốt đêm Giao thừa."*
- `tin_bac_si`: *"Bác sĩ Marchand đã trao lại hộp thuốc cũ của ông Tám."*

**Kẻ chỉ điểm**
- *"Kẻ chỉ điểm là [tên]. [động cơ một câu]."* — ví dụ:
  Tư Kéo: *"Cai Hứa xóa nợ thuê xe cho vợ hắn."* · Ông Đồ Lương: *"Ông chỉ muốn được chết ở nhà."* · Năm Cười: *"Hắn chưa thấy mặt đứa con mới sinh."*
  (Ghép sẵn ở `SUSPECT_INFO[id].truthRevealLine`.)
- *"Năm ngoái, chính hắn dẫn lính vào làng Bến Than."* → T-056 viết theo vai từng người `[truthBenThanLine]` (§4.4).
- `lo_ke_hoach`: *"Hắn đã nghe lỏm cả nhóm bàn ở [nơi], ngày [x]."*

**Nhật ký Hội ý (3 dòng tóm tắt lựa chọn, khớp GDD §5.7):**
- **H1:** *"Ngày 27 (Tai mắt): [Thử tin giả / Giấu kín / Nhờ bác sĩ Marchand]."*
- **H3:** *"Ngày 28 (Thuốc lào lậu): [[Tên] nhận tội thay buồng / Vạch mặt [Tên] / Cả buồng im lặng]."*
- **H5** *(nếu xảy ra lúc 23:55)*: *"Đêm 30 (Cửa sổ): [Chờ nhau cùng đi / Đi trước ra bãi]."*

- **[T-056] Đối chất** *(nếu xảy ra)*: *"Ngày 29 (Đối chất): Chú Hai Lò thú nhận."* / *"…: Chú Hai Lò chối."* / *"…: Chú Hai Lò không khai. Cả nhóm đã hỏi oan."*
- H3 b tách đúng/sai: *"Vạch mặt [Tên]. Đúng người."* / *"Vạch mặt [Tên]. Sai người."*

**Điều kiện KT1 còn thiếu** (chỉ hiện các mục thiếu; không dùng `<`, `>`, `→`): *"Còn thiếu: Sổ Chạp phần [n] · Kẻ chỉ điểm chưa lộ · Có người bị thương · Có người ở lại."*

Dữ liệu cả mục: `[TRUTH_SCREEN_FULL]` (storyFull.ts); dòng mở đầu KT2 1–3 người: *"[Số] người đã ra tới biển. [Người ở lại] vẫn còn sau tường đá."*
dùng tên ngắn `shortNames` (Tí, chú Hai Lò, thầy Khải, Út).

---

## 14. Ghi chú lịch sử (trang trong menu M3) [Chuẩn hóa M2/M3]

> **Trạng thái: NHÁP, CHƯA KIỂM CHỨNG.** Chưa có người hiểu sử nào đọc và xác nhận trang này.
> **Không** được phát hành bản nào có trang này cho tới khi người hiểu sử ký duyệt (cổng trước M2/phát hành).
> Mọi câu nêu sự thật lịch sử, phong tục hay địa danh có thật đều mang dấu **(cần kiểm chứng)** cho tới khi được xác nhận.
> Khi nhúng vào UI ở bản thử: phải kèm dòng nháp (`HISTORY_DRAFT_NOTE`), hoặc ẩn trang như code đang làm (T-017).
> Văn ở `14.1` là **bản đề xuất** (đã biên tập lại ở đợt v1.5); dấu "(cần kiểm chứng)" chỉ được gỡ từng câu một, sau khi có xác nhận.

### 14.1. Nội dung trang — bản đề xuất (nháp, chưa kiểm chứng)

*Bản nháp. Chưa được kiểm chứng.*

**Câu chuyện này là hư cấu.**
Nhà lao Cửa Lạch, thị xã Cửa Lạch, làng Bến Than, tờ báo "Lạch Xuân" và toàn bộ nhân vật — Tí Sáo, Hai Lò, thầy Khải, Út Rèn, Cai Hứa, Delorme, Marchand, Bảy Thận, Ông Cả Sóng, Tám Mực, Tư Kéo, Ông Đồ Lương, Năm Cười — đều do chúng tôi sáng tác. Không ai trong số họ là người có thật. Cuốn Sổ Chạp và những cái tên trong đó cũng là hư cấu.

**Điều chúng tôi lấy cảm hứng.**
- Thời Pháp thuộc, nhiều người Việt Nam bị giam trong các nhà lao vì hoạt động yêu nước, viết báo, rải truyền đơn **(cần kiểm chứng)**; bên cạnh họ có cả những người dân nghèo bị bắt vì nấu rượu, buôn muối ngoài quy định độc quyền của chính quyền thuộc địa **(cần kiểm chứng)**.
- Trong một số nhà tù thời kỳ này, tù nhân đã dạy chữ cho nhau, chép sách, làm báo viết tay **(cần kiểm chứng)**.
- Việc gõ tường để liên lạc giữa các buồng giam từng xuất hiện ở nhiều nhà tù trên thế giới **(cần kiểm chứng)**. Bộ mã gõ 12 từ trong trò chơi là sáng tác riêng để người chơi dễ học và phối hợp, không lấy từ bất kỳ hệ thống mật mã có thật nào.
- Ký ức Tết trong lao: gánh cơm Tết, đòn bánh tét người nhà gửi vào **(cần kiểm chứng: việc người nhà được gửi đồ Tết vào nhà lao tỉnh thời đó)**, và khoảnh khắc lặng lẽ hướng về quê nhà lúc Giao thừa.

**Điều chúng tôi cố ý không làm.**
- Không tái hiện bất kỳ cuộc vượt ngục có thật nào. Trò chơi cũng không dùng lối thoát qua đường cống.
- Không bôi nhọ người thật, không gán tội cho dân tộc nào. Mỗi nhân vật — dù là người tù, người lính, thầy thuốc hay cai ngục — đều được khắc họa như một con người trong hoàn cảnh riêng của mình.
- Không tô vẽ bạo lực. Không có cái chết nào diễn ra trong quá trình chơi.

**Vì sao là đêm Giao thừa.**
Vì Giao thừa là lúc người Việt hướng về gia đình nhiều nhất. Và vì trong câu chuyện này, tiếng pháo Giao thừa đủ lớn để che đi tiếng dũa sắt trên song cửa.

### 14.2. Ghi chú nội bộ cho đội (không hiện trong game)
- **"Khám" hay "nhà lao":** "khám" (khám đường, Khám Lớn) thiên về Nam Kỳ; ở Trung Kỳ có vẻ quen gọi "nhà lao" (ví dụ cách gọi
  nhà lao Thừa Phủ ở Huế) **(cần kiểm chứng)**. Trong game: dùng **"nhà lao"**, **"lao"** trong lời thoại. **Không dùng "khám"**
  cho đến khi có xác nhận. "Khám" chỉ dùng như động từ (khám người, khám buồng).
- **Bánh tét hay bánh chưng:** dùng **bánh tét** (tròn dài, dễ bóc ra giấu đồ). Ở miền Trung ngày nay bánh tét phổ biến từ Huế trở vào,
  Huế có cả hai **(cần kiểm chứng cho thập niên 1930 và theo vùng)**.
- **Tắm nước lá tất niên:** phong tục tắm nước lá mùi chủ yếu ở miền Bắc **(cần kiểm chứng ở miền Trung)**. Đề xuất gọi trung tính
  **"nồi nước lá thơm"** (lá bưởi, sả, hương nhu), không ghi "lá mùi".
- **Chức danh:** "chánh ngục" (Pháp: *gardien-chef*? *régisseur*?), "cai" (*caporal*), "lính khố xanh" (*garde indigène*),
  "đội" (*sergent*), "Tòa Sứ / Tòa Công sứ" (*résidence*) **(cần kiểm chứng tất cả; và việc nhà lao tỉnh ở Trung Kỳ do quan Nam triều
  hay người Pháp trực tiếp coi)**.
- **Lính coi ngục:** khố xanh hay lính lệ **(cần kiểm chứng)**.
- **Tù nam và nữ làm chung xưởng** **(cần kiểm chứng)**. Nếu không hợp lý, lý do thay thế: Út được gọi sang xưởng vì là thợ duy nhất
  biết rèn khóa, luôn có lính kèm.
- **Từ lóng chỉ người chỉ điểm:** game dùng "tai mắt", "chỉ điểm". Không dùng "ăng-ten" cho đến khi kiểm chứng có dùng từ thập niên 1930
  **(cần kiểm chứng)**.
- **Tên "Cửa Lạch":** kiểm tra không trùng địa danh có nhà lao thật **(cần kiểm chứng)**.
- **Tên "Lạch Xuân" (báo hư cấu):** kiểm tra không trùng tên báo có thật thời đó **(cần kiểm chứng)**.
- **Gọi tên theo thứ (Hai, Ba, Năm, Bảy…):** phổ biến ở Nam Bộ và Nam Trung Bộ; vùng Huế trở ra quen gọi "Cả" cho con đầu
  **(cần kiểm chứng)**. Nếu bối cảnh nghiêng Bắc Trung Bộ, cân nhắc đổi "Hai Lò".
- **Đèn pha tháp canh** ở nhà lao tỉnh thập niên 1930 (điện ở thị xã nhỏ) **(cần kiểm chứng; có thể đổi thành đèn măng-sông xoay
  hoặc đèn hải đăng gần đó)**.
- **Phi lao trên bãi cát** thập niên 1930 **(cần kiểm chứng)**.
- **Mốc 193x:** nếu là 1930–31 (thời Xô viết Nghệ Tĩnh) thì đàn áp rất khắc nghiệt; nếu 1936–39 (báo chí công khai cởi mở hơn) thì
  chuyện Khải viết báo bị bắt hợp lý hơn **(cần kiểm chứng; đề xuất để "193x", không nêu năm)**.
- **Tha tù vị thành niên sau Tết** (thẻ kết KT5 của Tí) **(cần kiểm chứng; nếu không chắc thì bỏ dòng này)**.
- **Các khẳng định mới thêm ở v1.5 trong `14.1`** (chưa ai xác nhận, đã gỡ hoặc đổi khung ở trang):
  "biến nhà tù thành trường học" như cách gọi được lịch sử ghi nhận **(cần kiểm chứng)**; tiếng pháo Giao thừa
  "trong bối cảnh thập niên 1930" **(cần kiểm chứng)**; vế "không dùng đường cống để tách biệt với sự kiện có thật" **(cần kiểm chứng)**.
  - Ý "dạy chữ cho nhau": cụm "biến nhà tù thành trường học" đã bỏ khỏi trang; chỉ đưa lại khi người hiểu sử xác nhận và chỉ ra nguồn.
  - Ý "không dùng đường cống": đã bỏ vế "để tách biệt với các sự kiện lịch sử có thật" vì nó ngầm khẳng định một sự kiện có thật chưa kiểm chứng.
  - Ý "Vì sao là đêm Giao thừa": đã đổi về khung hư cấu ("trong câu chuyện này"). Nếu muốn nêu tục đốt pháo Giao thừa thời đó thì phải ghi **(cần kiểm chứng)**.
- **Mục "Đọc thêm" đã tạm bỏ khỏi `14.1`:** bản v1.5 từng tự thêm một danh sách di tích nhà tù có thật vào trang; đã gỡ.
  Chỉ thêm lại mục này (và đặt sau "Vì sao là đêm Giao thừa") khi có nguồn đã được duyệt.
- **Nguồn "Đọc thêm":** quy tắc là **không đưa nguồn, tên sách, tên di tích hay nhà tù có thật nào lên trang trước khi có người hiểu sử đọc và xác nhận**.
  Gợi ý chờ duyệt (không hiện trong game): các khu di tích nhà tù như Hỏa Lò, Côn Đảo, Sơn La, Thừa Phủ **(cần kiểm chứng
  từng tên, và có nên nêu tên nhà tù có thật cạnh một game vượt ngục hay không)**.

**Lịch sử đối chiếu & rà nội dung (biên kịch):**
- **§3.8.a ("Tản ra!"):** Đã đối chiếu khớp `docs/GDD.md` v1.5 §5.8.3 (`≥ 2 nhân vật chính` đứng `≤ 2 ô` của nhau; tù nền và nghi phạm không tính; đứng canh 10 s).
- **Rà 12+ & font `font-vn-18`:** Toàn bộ vè, đố chữ (W1–W4, 2 câu hầm, P5), vật phẩm (§5.1), thoại Hội ý H1, H3, H5 và các cảnh sự kiện (cảnh "Văn phòng", chuỗi "Trước đêm ba mươi"), P1–P10, 4 kết thúc và Màn "Sự thật" trong `docs/story.md`, `src/data/puzzles.ts`, `src/data/storyM1.ts` đã rà phù hợp 12+ (không từ tục, không nói lái, không bạo lực phản cảm) và không dùng `<`, `>`, `→` trong các chuỗi hiển thị lên `BitmapText`.
- **Hoàn thiện M2 & M3 (đợt đối chiếu GDD v1.5):**
  - Bổ sung thoại đầy đủ cho **Cai Hứa** (§3.1), **Thư ký văn phòng** (§3.2.a), **Bảy Thận** (§3.4, §7.3), và **3 nghi phạm xoay vòng** ở cả hai trạng thái vô tội vs `chi_diem` (§4.1–§4.4).
  - Bổ sung bảng **tên & mô tả vật phẩm** 12 đồ + dũa cùn + 2 món nấu + 6 vật cốt truyện (§5.1) và bảng **tổng hợp P1–P10 kèm gợi ý Khải** (§7.0).
  - Chuẩn hóa **H1** (§7.1.b), cảnh riêng "Văn phòng" của Hai Lò 17:30 (§7.2.d), **H3** đủ 3 phương án A/B/C + lời nhân vật + kết quả (§7.2.e), chuỗi cảnh "Trước đêm ba mươi" 29–30 (§7.3.a, §7.3.b, §7.4; không có phiếu), **H5** kèm thoại dự phòng khi có người vắng (§8.1), và **đối đáp + câu đố hầm** (§10.5).
  - Bổ sung nhãn 6 điểm bãi lạch W4 (§10.6), nhánh `chi_diem_lo` ở W3 (§10.4), dạy gõ Út (§7.2.g), đầy đủ thẻ kết KT1/KT2/KT4/KT5 (§9), Màn "Sự thật" (§13), và biên tập lại văn **§14.1 Ghi chú lịch sử** thành bản đề xuất (vẫn **nháp, chưa kiểm chứng**; chưa được nhúng vào bản phát hành).
- **Kiểm chứng lịch sử (§14.2):** Các mục ghi **(cần kiểm chứng)** giữ nguyên ở danh sách nội bộ để đội nhờ người hiểu sử đọc lại trước khi phát hành.
- **T-044 (2026-12-23) — dữ liệu 3 nghi phạm:** §4.1–§4.4, §7.2.g, §10.4 (bảng khung W3 theo kẻ thật, nhánh `chi_diem_lo` mới,
  §10.4.a dạy từ trước nhịp bước), §10.5 (câu Ông Cả kể manh mối 1). Nhịp bước khớp GDD §5.5 và D1. Đồng bộ với
  `src/data/storyFull.ts` (`SUSPECT_INFO`, `ONG_CA_INFORMER_LINES`, `GAIT_TEACHING_M2`). Sửa giọng: "Đạp xe" → "Kéo xe" (Tư Kéo),
  "Mùa chạp" → "Tháng Chạp", "Thế à" → "Rứa à" (Đồ Lương), "Tết nhất" → "Tết nhứt" (Năm Cười).
- **T-056 (2026-12-23) — lời và chữ M2:** đồng bộ `src/data/storyFull.ts` với story (thay chữ Gemini tự chế ở H1, H5, đối chất,
  hoạt cảnh ngày 30, kết thúc). Bảng khóa dữ liệu mới:
  - Mở đầu §6 `OPENING_STORY` · ngày 27 §7.1.a `DAY27_STORY` · Hai Lò tối 27/29 `HAI_LO_LINES` · tên gọi nhau `CALL_NAMES`.
  - Dòng nhắc §12.5 `M2_HINTS` · Khải D10 `KHAI_BUBBLES` · Trò chuyện §11 `PAIR_TALKS_DAY27`, `PAIR_TALKS_DAY29`.
  - Hội ý `H1_STORY`, `H3_FULL_OPTIONS`, `H5_STORY` (nút ≤ 24 + dòng giải thích ≤ 60, khuynh hướng AI, cảnh vào, câu chốt).
  - Ngày 28 `FAKE_TIP_STORY`, `VISIT_STORY`, `MARCHAND_STORY` · ngày 29 `SIGN_LINES`, `BAY_THAN_LINES`, `CONFRONT_STORY`, `PLAN_BOARD_29`.
  - Ngày/đêm 30 `DAY30_MONTAGE_LINES` (+ `DAY30_MONTAGE_DULL_FILE_LINE`), `NIGHT30_FULL_LINES`, `NPC_LINES_M2` (Cai Hứa §3.1,
    thư ký §3.2.a, lính đêm 30 §3.8), `LAMP_SWEEP_LINES` (§3.8.b), `INFORMER_PUBLIC_LINES` (§4.4).
  - Kết thúc `ENDING_M2_STORIES` (dòng đầu), `ENDING_SCENES` (đủ khung + câu thay theo cờ + thẻ kết) · "Sự thật" `TRUTH_SCREEN_FULL`.
  - `SUSPECT_INFO` thêm 8 trường: `reportWalkText` (D3), `ledAwayText` (D17), `night30EarlyReportText`, `night30AlarmRunText`,
    `khaiFakeTipLine`, `guardSearchShout`, `truthRevealLine`, `truthBenThanLine`. Mục cũ của `tu_keo` không đổi byte nào.
  - Câu mới theo spec §14/§15: đối chất khung 1 câu thay; phục kích trước 0:00; D5, D19, D22, D23, D24; ba dòng ping P1, phím R, đổi gác.
  - Rút cho vừa 80 ký tự: `STORY_CLUES.clue_1` (86 → 74, M1, chỉ giao diện đọc), `W3_STORY.part1Frames[3]` (82 → 78, M1, chỉ giao diện),
    `W2_STORY.frames[5]` (81 → 75), `W1_STORY.answerHint`, `W4_STORY.answerSummary`, 10 `MAIN_PUZZLES[Px].summary` (lấy theo §7.0).
  - Sửa nội dung: P8 trên bảng kế hoạch không còn lộ "ngăn dưới"; "bát cá sáng ni" → "trưa ni"; Út ↔ Tí ngày 29 không còn "chui"
    (D19); KT5 bỏ "đầu năm"; H5 bỏ ký tự "≤" trong chữ hiển thị (phông không có).
  - Sót critic 13.3 #1 (§7.1.b "thường là 40…, xem GDD 5.7"): đã đúng từ trước, không phải sửa.
- **T-063 (2026-12-24):** `LAMP_SWEEP_LINES.crawlOut`, `crawlIn` (lính rọi đèn thấy chui ô thoáng, §3.8.b; trước đó code chỉ hiện "!").
  `HAI_LO_PRIVATE_SCENE.khaiReplyFrames`, `imReplyFrames` (storyM1.ts): tách hai chuỗi M1 100 và 101 ký tự thành 2 khung, cùng chữ;
  chuỗi cũ `khaiReply`, `imReply` giữ nguyên tới khi giao diện chuyển. Chỉ giao diện đọc, không đổi hash replay M1.
- **T-056 #8 (2026-12-24) — đường B và lỗ rào (chủ dự án giữ; GDD v2.0, spec D26, D27):**
  - Đường B §7.2.h `NIGHT_PATH_B_LINES`; dòng nhắc `M2_HINTS.nightPathB`; rọi đèn bắt Út mở khóa `LAMP_SWEEP_LINES.craftingWomen` (tùy chọn).
  - Đối chất §7.3.a: `CONFRONT_STORY.confessUtFrame` (câu để dành của Út, khung 5 nhánh A), `titleNight`, `openPromptWithUt`;
    bỏ ghi chú "M2 luôn dùng câu này".
  - Lỗ rào §8.2 `FENCE_HOLE_STORY` (4 biến thể cảnh gặp mạ + khung thúng + khung dặn; câu quanh rào); dòng nhắc `M2_HINTS.night30FenceHole`;
    hoạt cảnh ngày 30 `DAY30_MONTAGE_FENCE_LINE` + `DAY30_MONTAGE_FENCE_INSERT_AT`. `NIGHT30_FULL_LINES.fenceLetter` giữ tạm, đánh dấu cũ.
  - "Sự thật" §13: `TRUTH_SCREEN_FULL.ti.loRao`, `loRaoLetter`, `loRaoLetterDayChu`, `metMotherToo`; `ut.confrontFromWindow`.
  - Nhân vật mới có lời: Mạ Tí §3.9. Chữ đổi so với GDD: củi để "nấu tất niên" thay "đốt lửa Giao thừa" (§7.4).

---

## 15. Kiểm tra độ dài chữ

- Mọi khung thoại trong file này ≤ 80 ký tự (tính cả dấu). Bong bóng đêm 30 ≤ 40 ký tự. Câu nhanh ≤ 14 ký tự.
- Trong dữ liệu, giới hạn 80 tính **cả tiền tố tên người nói** khi chuỗi có tiền tố (ví dụ `Ông Cả: "…"`). Thơ, vè ghép bằng `\n`
  (`MAIN_PUZZLES.P5.extraText.notePoem`) tính theo từng dòng. Chỗ điền `[…]` tính theo giá trị dài nhất sẽ điền vào.
- Nút phiếu Hội ý: tiêu đề ≤ 24 ký tự, dòng giải thích ≤ 60 ký tự.
- Khi `TECH.md` chốt font và khung thoại, cần chạy một script đếm ký tự trên file dữ liệu thoại (`tech-lead` hoặc `qa-tester`).
- Tên dài nhất: "Ông Đồ Lương" (12 ký tự) — kiểm tra vừa ô tên trên khung thoại và ô phiếu H3.

## 16. Việc còn dở & câu hỏi cho Producer
1. ~~Chưa có `TECH.md`~~ — đã có: thoại ở `src/data/story*.ts`, đố chữ ở `src/data/puzzles.ts` (TECH §4). T-056 đã chuyển phần M2.
2. Slug: đã dùng `vuot-nguc-giao-thua` (theo GDD).
3. ~~Gộp Ông Cả Sóng~~ — đã chốt (GDD 5.2.2). ~~Bảng mã 12 từ~~ — đã chốt (GDD 5.5). ~~3 chỗ giấu giả~~ — đã chốt (GDD 5.6).
   ~~Điều kiện nhánh B đối chất~~ — đã chốt (GDD 7.4). ~~Xưng hô bong bóng khuynh hướng AI (12.2.b)~~ — đã chốt (GDD 5.7, phiếu AI).
4. Bố cục bãi lạch cho W4 (miếu + 6 gốc cây) và 3 ngăn tủ văn phòng — `level-designer` (GDD 7.1).
5. Cần người hiểu sử đọc mục 14.1 và toàn bộ danh sách kiểm chứng ở mục 14.2 trước khi phát hành (thêm nguồn đọc thêm cụ thể nếu cần).
