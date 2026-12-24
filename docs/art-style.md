# Phong cách hình ảnh — Vượt Ngục Giao Thừa · Nhà lao Cửa Lạch

> Người viết: `pixel-artist`. Tên phong cách: **"Mực & Đèn dầu"**.
> Nguồn: `studio/pitches/owner-vuot-nguc-final.md` (mục 1, 2, 5, 6b, 9).
> Bản mẫu chứng minh phong cách: `docs/preview/style-sample.png` (×4), sinh bằng `scripts/art/style-sample.mjs`.
> Mọi asset sinh bằng script Node thuần (`scripts/art/png.mjs`, không dùng thư viện npm).

---

## 1. Tinh thần

- **Đá xám, gỗ nâu, sắt chàm, giấy dó** là nền. Màu ấm chỉ đến từ **lửa** (đèn dầu, bếp, lò rèn) và **Tết** (đỏ pháo, vàng mai).
- Tết **lớn dần qua từng ngày**: ngày 27 gần như không có đỏ → ngày 28–29 có vài điểm đỏ, vàng (câu đối, cành mai, bánh tét) → đêm 30 đỏ pháo, vàng mai, hồng pháo hoa rực rỡ.
- Không biếm họa. Lính, Cai Hứa, người Pháp được vẽ như người thường. Cái ác nằm ở tư thế và ánh đèn, không ở mặt quỷ.
- **Đọc được trước, đẹp sau.** Trên điện thoại 6 inch phải biết ngay: ai là mình, ai là bạn, ai là lính, lính đang nhìn đâu, chỗ nào nói được.

---

## 2. Độ phân giải, lưới, camera

| Hạng mục | Chốt | Ghi chú |
|---|---|---|
| Độ phân giải nội | **480 × 270** | Phóng chẵn theo lớp UI: **×2 = 960×540**, **×4 = 1920×1080** (không dùng ×3 để giữ nguyên pixel chữ) |
| Tile | **16 × 16** | Khớp đơn vị "ô" của concept (tầm nghe tính bằng ô 16 px) |
| Tầm nhìn màn hình | 30 × ~17 ô | |
| Nhân vật | **16 × 24**, gốc neo ở giữa đáy (8, 23) | Hitbox 10×6 ở chân (concept 2) |
| Lính, Cai Hứa | 16 × 24 (nón dấu được phép tràn ra hết 16 px chiều ngang) | |
| Chân dung | 48 × 48 | 3 biểu cảm |
| Vật phẩm (icon) | 16 × 16 | Trong túi và trên nền đất |
| Phối cảnh | Nhìn xuống 3/4 | Tường hiện mặt đứng cao 2 ô (32 px) cộng gờ trên |

**Vì sao chọn 480×270 mà không chọn 320×180:**
- Game là lén lút. Người chơi phải **thấy lính trước khi lính thấy mình**:
  - nón nhìn của gác đứng dài 96 px (6 ô);
  - tầm nghe V3 của lính là 8 ô (128 px), của Cai Hứa là 10 ô (160 px);
  - nón đèn pha dài 160 px.
- Ở 320×180, tính từ nhân vật đứng giữa màn hình, chiều dọc chỉ còn khoảng 5,6 ô mỗi phía. Khi đó vòng tiếng V3 (8 ô) **tràn khỏi màn hình**, và lính đứng ở mép tầm nghe sẽ vô hình. Ở 480×270, khoảng nhìn là ±15 ô ngang và ±8,4 ô dọc: vừa đủ để thấy vòng tiếng lớn nhất và một khúc lộ trình tuần.
- Trên điện thoại Full HD xoay ngang, 480×270 phóng **đúng ×4**. Nhân vật cao 96 px vật lý (khoảng 6 mm trên màn 6 inch): đủ để đọc hình bóng.
- Máy 720p phóng ×2 và để viền đen, hoặc phóng không nguyên (nearest-neighbor) nếu người chơi tắt tùy chọn "Điểm ảnh chuẩn". Việc này do `tech-lead` quyết.
- Mỗi khu có 2–3 màn hình (concept 9), nên mỗi khu khoảng 60–90 × 17–34 ô. Bản đồ nhỏ, vẽ được bằng tay.

**Camera:**
- Bám nhân vật đang điều khiển, có vùng chết **32×24 px**, chuyển mượt **150 ms** khi đổi nhân vật (1–4) (đồng bộ GDD §5.1).
- Không ra khỏi biên khu. Tọa độ camera luôn **làm tròn về số nguyên** để không rung pixel. Chơi online: mỗi máy một camera riêng.
- Không zoom trong lúc chơi. Riêng hoạt cảnh có thể zoom ×2 bằng cách phóng nguyên lần.

**Chữ tiếng Việt (chốt B6 — phông `"Mực 18"`):**
- Vẽ chữ giao diện trên **lớp UI riêng ở ×2 (960×540)** bằng phông bitmap tự sinh `public/assets/ui/font-vn-18.png` + `.json` (script `scripts/art/font-vn.mjs`, kiểm thử qua `scripts/art/font-test.mjs` — đủ 134 ký tự có dấu).
- Chiều cao dòng **18 px ở lớp UI 960×540** (= **9 px** kích thước nội 480×270, khớp GDD §9). Khi phóng lên 1920×1080, lớp UI phóng đúng ×2 nên không méo pixel.
- Chữ gắn thế giới (bong bóng thoại, `"…/?/!"`, tên trên ping) cũng vẽ lên lớp UI ×2 (quy đổi tọa độ thế giới × 2, làm tròn nguyên) để dấu chồng không bị mất nét.

---

## 3. Bảng màu "Mực & Đèn dầu" — 32 màu

Mã nguồn: `scripts/art/palette.mjs`. Mọi asset **chỉ** dùng các màu dưới đây; lớp sáng/tối được tính lúc chạy.

| # | Khóa | Hex | Vai trò |
|---|---|---|---|
| 1 | ink | `#14101a` | Viền, mực chữ, tóc rất tối |
| 2 | shadow | `#2e2836` | Bóng sâu, tóc, áo the của Khải, lòng buồng sau song |
| 3 | stoneDark | `#4b4553` | Mạch vữa, mặt tường khuất, highlight trên áo đen |
| 4 | stone | `#716a73` | Đá tường, mạch sàn |
| 5 | stoneLight | `#9d959a` | Mặt sàn đá |
| 6 | plaster | `#cdc4b8` | Vữa, gờ tường, giấy bóng, quần trắng |
| 7 | paper | `#f2e8d0` | Giấy dó (UI), khăn, highlight sáng nhất, **dấu góc tương tác** |
| 8 | woodDark | `#3e2617` | Khe ván, gỗ tối |
| 9 | wood | `#6e4325` | Gỗ, tạp dề da |
| 10 | woodLight | `#a56b3c` | Thớ gỗ sáng |
| 11 | ironDark | `#2c3a48` | Song sắt, khóa, sắt tối |
| 12 | iron | `#5d7385` | Sắt sáng |
| 13 | skinDark | `#7c4a32` | Da bóng, miệng, bàn tay |
| 14 | skin | `#c08156` | Da |
| 15 | skinLight | `#e7b48a` | Da sáng |
| 16 | garb | `#5c6272` | Áo tù (xám chàm bạc màu) |
| 17 | garbLight | `#8a90a0` | Áo tù sáng, quần đùi Tí |
| 18 | tiDark | `#b07a1e` | Vàng nghệ tối, đồng thau, dầu hỏa |
| 19 | tiYellow | `#f0b838` | **Màu khóa của Tí Sáo**, ánh đèn dầu, vùng che tiếng |
| 20 | brickDark | `#7a2e22` | Gạch đỏ tối |
| 21 | brick | `#b6472c` | **Màu khóa của Út Rèn** (khăn gạch) |
| 22 | khakiDark | `#6b6034` | Kaki lính tối, xà cạp |
| 23 | khaki | `#a39456` | Kaki lính |
| 24 | sash | `#2f4d96` | **Khố xanh**: dấu nhận diện lính. Không ai khác được mặc |
| 25 | tetRed | `#e23b2b` | Đỏ Tết: pháo, câu đối, ngọn đèn khi **nguy thật**, báo động, con dấu |
| 26 | maiGold | `#ffd35c` | Vàng mai, lửa, núm nón dấu |
| 27 | flame | `#fff6d8` | Lõi lửa, chớp pháo, nón nhìn |
| 28 | leafDark | `#3f6a4a` | Lá chuối tối (gói đồ cấm), rêu |
| 29 | leaf | `#7fa35a` | Lá chuối, cây |
| 30 | night | `#1b2a4a` | Màu phủ đêm, nước lạch |
| 31 | ping | `#63c7d6` | **Chỉ dùng cho đồng đội**: ping, viền chân dung, mũi tên chỉ bạn |
| 32 | fwPink | `#d45aa8` | Pháo hoa, **chỉ đêm 30** |

### 3.1. Luật dùng màu
- **Đỏ Tết (#25) là gia vị**, không được làm nền:
  - ngày 27: không dùng (trừ ngọn đèn lúc nguy thật và báo động);
  - ngày 28–29: ≤ 3 điểm đỏ trên một màn hình;
  - đêm 30: dùng thoải mái.
- **Khố xanh (#24) chỉ dành cho lính.** Thấy dải xanh ở bụng là thấy nguy.
- **Ping (#31) chỉ dành cho đồng đội.** Không asset trang trí nào được có màu cyan.
- **Paper (#7) ở dạng dấu góc** chỉ dành cho thứ tương tác được.
- Đồ cấm **không viền đỏ** (luật của concept). Đồ cấm được **gói lá chuối (#28/#29) hoặc giấy báo (#6/#7)**.

### 3.2. Biến thể ánh sáng (không vẽ lại asset)
Asset chỉ vẽ một lần, ở ánh sáng ban ngày trung tính. Các biến thể là **lớp phủ** lúc chạy, rẻ trên máy yếu:

| Lúc | Cách làm | Thông số gợi ý |
|---|---|---|
| Ngày 27 | Giảm bão hòa cả thế giới 15%. Không đạo cụ Tết | — |
| Ngày 28–29 | Bão hòa bình thường. Bật lớp **đạo cụ Tết** (câu đối, mai, bánh tét) | — |
| Chiều (17:00–17:30) | Phủ nhân (multiply) màu cam | `#f0a070`, 20% |
| Tối trong buồng / đêm | Lớp tối nhân theo kênh, cộng các **vòng sáng đèn** (nội suy, chia 4 bậc cho ra chất pixel) | Môi trường ×(0.40, 0.44, 0.64) |
| Đêm: nhân vật | **Lớp nhân vật được sáng hơn môi trường** để giữ hình bóng | ×(0.70, 0.72, 0.88), thêm viền sáng 1 px ở mép trên-trái (ánh trăng) |
| Pháo lẻ | Chớp cộng (additive) toàn màn hình 2 khung | maiGold 12% |
| Pháo nổ liền | Chớp luân phiên đỏ / vàng / hồng mỗi 300–600 ms. Trời K4 có pháo hoa | 15–25% |
| Đèn pha | Nón sáng 18° vẽ lên lớp sáng (không bị lớp tối nuốt) | flame 27–46% |
| Ngõ chợ đêm 30 | Lớp tối ấm hơn trong lao + vòng sáng ba lồng đèn ~68 px | Môi trường ×(0.60, 0.51, 0.47), nhân vật ×(0.86, 0.76, 0.72) |

Lớp UI (nón nhìn, vòng tiếng, vùng che tiếng, dấu góc, bong bóng) vẽ **sau** lớp tối, nên **không bao giờ bị tối đi**.

---

## 4. Ánh sáng, viền, đổ bóng

- **Hướng sáng:** từ trên-trái. Highlight ở mặt trên và cạnh trái; bóng ở dưới và bên phải.
- **Bóng đất:** hình bầu dục 11×3 px, màu ink 35%, nằm dưới chân mọi nhân vật và đạo cụ đứng.
- **Viền (outline):**

| Nhóm | Viền |
|---|---|
| Nhân vật, lính, NPC | Viền ink 1 px kín, kể cả giữa hai chân |
| Đồ tương tác, vật phẩm | Viền ink 1 px |
| Tile nền, tường, trang trí | **Không viền ink.** Tách khối bằng màu tối cùng tông (mạch vữa, khe ván) |
| Cửa, song sắt, thùng (vật cản tương tác) | Viền ink ở cạnh dưới và cạnh ngoài |

- Hệ quả: **thứ gì có viền đen thì là "vật"** (người, đồ, cửa). Không viền thì là nền. Đây là luật đọc nhanh số 1.
- Trong khối 16×24, **mặt** luôn được để da sáng, mắt là 2 pixel ink. Không vẽ chi tiết nhỏ hơn 1 px "đáng kể" (kính của Khải là ví dụ khó, xem mục 11).

---

## 5. Luật đọc nhanh: nguy hiểm, tương tác, trang trí

| Loại | Nhận ra bằng | Không bao giờ |
|---|---|---|
| **Nguy hiểm**: lính, Cai Hứa, đèn pha | Nón dấu rộng (hình bóng). Khố xanh. **Nón nhìn** màu flame trong mờ, viền chấm. Biểu tượng ? / ! / … trên đầu | Lính không đứng trong bóng tối mà không có nón nhìn hiện |
| **Tương tác được** | Viền ink. Khi trong tầm: **4 dấu góc giấy** (paper) nhấp nháy 2 khung, cộng một chữ nút ("E") | Trang trí không bao giờ có dấu góc |
| **Đồ cấm** | Gói lá chuối hoặc giấy báo, có dây buộc | Không viền đỏ |
| **Trang trí** | Không viền, tương phản thấp, không lấp lánh | Không dùng ping cyan, khố xanh hay dấu góc |
| **Đồng đội** | Màu khóa riêng (mục 6). Ping cyan | |

### 5.1. Lớp chỉ báo (vẽ bằng code, không cần sprite)

| Chỉ báo | Hình | Màu / trạng thái |
|---|---|---|
| **Nón nhìn** | Quạt (concept 5: 72 px / 70°, đêm 48 px; gác đứng 96 px / 50°). Lõi mờ dần ra ngoài, viền chấm 1 px | Bình thường: flame 25–30%. Nghi ngờ "?": viền maiGold. Đuổi "!": lõi tetRed 30%, viền liền. Bật/tắt được |
| **Vòng tiếng (giọng V2/V3, tiếng động)** | Vòng **chấm** (3 px một chấm), elip 0.75 theo phối cảnh, sống 600 ms, mở rộng 0 → bán kính trong 150 ms | Paper. V3 thêm một vòng trong dày/đậm hơn 2 px màu `flame`/`maiGold`, không dùng `tetRed` (đỏ chỉ dành cho nguy thật theo quyết định Producer) |
| **Vòng khóe mắt gác đứng (`guardPoint`)** | Vòng **chấm mờ** bán kính **2 ô (32 px)** quanh `guardPoint` | `flame`/`paper` mờ (cùng kiểu rìa chấm của nón nhìn); chuyển sang **nét đứt** khi đường nhìn tới điểm canh bị chặn (thùng, hơi nồi) hoặc khi gác rời chỗ |
| **Tai lính** | Bong bóng 9×12 hình cái tai, đuôi chỉ xuống đầu lính | Paper và ink. Hiện khi lính nằm trong vòng tiếng |
| **Vùng che tiếng** (lò rèn, bếp, nhà ăn, pháo) | Elip **sọc chéo thưa** cộng **viền gợn sóng đứt nét** | tiYellow 35%. Sọc và gợn sóng giúp người mù màu vẫn nhận ra (đọc bằng hoa văn, không bằng màu) |
| **Khu hợp lệ / khả nghi / cấm** (GDD §9 "Chỉ báo khu") | Ô chữ cạnh đồng hồ trên HUD: **biểu tượng + chữ**, `"Khu của bạn: [Tên khu] · Hợp lệ / Khả nghi / Cấm"`. Biểu tượng `ui-zone-icons` (10×10, vẽ ×2): **tròn + dấu tích** = hợp lệ · **tam giác + "!"** = khả nghi · **bát giác + "X"** = cấm. Cũng hiện trên bản đồ (Tab). Không vẽ lên sàn | Nền ô: `paper` / `maiGold` / `tetRed` (chữ ink, riêng "Cấm" chữ paper). **An toàn cho người mù màu:** hình biểu tượng và chữ trạng thái mang nghĩa; màu chỉ là lớp thứ ba (đã thử ảnh xám + mô phỏng mù đỏ–lục trong `docs/preview/m1-hud.png`). Đổi trạng thái: ô nháy 2 lần (2 × 150 ms) |
| **Đèn pha** | **Nón 18°, tầm 160 px** (GDD §6.1, D25), đỉnh ở kính đèn, đầu nón rộng ≈ 50 px. Hai mép và cung cuối chấm. Texture `vfx-searchlight-cone` hoặc vẽ bằng code | flame, 4 bậc 46 → 27% từ gần ra xa, trên lớp sáng |
| **Đèn bão của Cai Hứa** | Vòng tròn bán kính **40 px**, 4 bậc, viền chấm (`vfx-lantern-glow`) | maiGold → tiYellow → tiDark, 46 → 20% |
| **Ping** | Hình thoi 4 khung, chữ tên người ping | ping cyan |
| **Đèn "sẽ bị khám"** | Đèn bão nhỏ 8×10 trên đầu | maiGold |

---

## 6. Bốn nhân vật: hình bóng và màu khóa

Ba lớp nhận diện chồng nhau: **(1) đồ đội đầu, (2) khổ người, (3) màu khóa và độ sáng**. Bỏ màu đi (ảnh xám ở hàng 2 của preview) vẫn phân biệt được bằng (1) và (2).

| Nhân vật | Đồ đội đầu (hình bóng) | Khổ người | Màu khóa | Độ sáng khi xem ảnh xám | Chi tiết riêng |
|---|---|---|---|---|---|
| **Tí Sáo** (15) | **Mũ lưỡi trai** vàng nghệ, vành chìa rộng | **Thấp nhất**, đầu bắt đầu ở hàng 5. Quần đùi, chân trần | **Vàng nghệ** `#f0b838` (mũ, khăn cổ) | Sáng vừa | Khăn quàng vàng, sau này có xấp báo kẹp nách |
| **Chú Hai Lò** (48) | **Khăn quấn đầu** trắng ngà, phẳng | **Rộng nhất**, 16 px, tay trần to | **Trắng ngà** `#f2e8d0` (khăn, yếm bếp) | Sáng nhất | Ria mép, cánh tay để trần |
| **Thầy Khải** (34) | **Tóc rẽ ngôi** đen, không đội gì | **Cao nhất, gầy**, áo dài chấm gối | **Đen áo the** `#2e2836` cộng cổ áo trắng | Tối nhất | Kính tròn, quần trắng |
| **Út Rèn** (22) | **Búi tóc cao** cộng **khăn đỏ gạch** buộc trán | Vừa, có bím tóc bên phải | **Đỏ gạch** `#b6472c` (khăn); tạp dề da nâu | Tối vừa | Búa rèn bên tay phải, bím tóc |

- Bốn màu khóa nằm ở **bốn vùng sáng khác nhau** (sáng nhất, sáng vừa, tối vừa, tối nhất) và hai nhóm sắc (ấm vàng/trắng, so với đỏ/đen). Vì vậy chúng tách được cả với người mù đỏ–lục và mù vàng–lam.
- **Màu khóa còn lặp lại trên giao diện:** khung chân dung, ngọn đèn dầu mức giọng, tên trong thoại, âm sắc gõ tường (gỗ, đá, sắt, bát). Thấy màu là biết ai.
- Áo tù chung `garb`: nhân vật chính chỉ khác nhau ở đầu và lớp áo ngoài. Nhờ vậy bộ ghép thân/đầu/áo (concept 9) dùng chung được.
- **Khi mượn nhân vật AI (online):** nhân vật đang có người cầm có chấm ping cyan 2×2 trên đầu. Nhân vật do AI cầm thì không có.

### 6.1. Phe quản lý và nghi phạm

| Ai | Hình bóng | Màu | Ghi chú |
|---|---|---|---|
| **Lính khố xanh** (tuần, gác đứng) | **Nón dấu**: nón chóp bẹt rộng 16 px, núm đồng | Áo kaki, **khố xanh** ở bụng, xà cạp | Mặt luôn trong bóng vành nón (hàng da tối). Gác đứng: cùng thân, thêm súng dựng bên cạnh (đạo cụ) |
| **Bảy Thận** | Nón dấu như lính, gầy hơn, mặt cúi, khố xanh có miếng vá. **Ngày: áo tơi lá cuộn đeo sau lưng. Đêm 30: mặc áo tơi** | Kaki, khố xanh; áo tơi tiDark / woodLight | Vẫn phải đọc ra là "lính", vì là thử thách ở cổng phụ. Áo tơi cho người chơi tìm được anh giữa các lính khác (P9), kể cả ảnh xám |
| **Cai Hứa** | Mũ kê-pi cứng (khác nón dấu), vai rộng, tay cầm roi mây. Đêm 30: thêm đèn bão (vùng sáng bán kính 40 px) | Kaki tối, khố xanh viền vàng, ria | Lính cấp cao nhất. Vùng sáng đèn của y đi theo y |
| **Bác sĩ Marchand** | Mũ cát vành rộng, **túi da** ở tay | Áo vest trắng, cà vạt tối, không khố xanh, không chữ thập đỏ | Không phải mối nguy, nên không có màu nguy |
| **Chánh ngục Delorme** | Kê-pi trắng, đứng thẳng | Đồng phục sẫm | Chỉ có chân dung và 1 sprite đứng |
| **Thư ký** | **Khăn đóng** bẹt, rộng hơn đầu; ngồi sau bàn giấy | Áo dài nâu, cổ tay trắng | Tối vừa khi xem xám; không lẫn với Khải (tối nhất, không khăn) |
| **Ông Cả Sóng** | Tóc bạc búi, râu bạc, **mắt nhắm** (mắt kém); hay ngồi xếp bằng | Áo tù `garb` | Đồ Lương cũng râu bạc nhưng khăn đen và có gậy |
| **Mạ Tí** | Tóc búi thấp, **nón lá đeo sau lưng**, tay cầm nén nhang có đốm đỏ | Áo cánh nâu, quần đen, khăn cổ `tiDark` cùng mảnh vải với khăn của Tí | Vẽ như một người bán hàng vừa dọn sạp, không ủy mị |
| **3 nghi phạm** | Mỗi người một hình bóng riêng: (a) Tư Kéo gầy cao, khăn vắt vai, quần xắn; (b) Ông Đồ Lương lưng còng, râu bạc, khăn xếp đen, **chống gậy**; (c) Năm Cười đầu trọc, vai to, nụ cười hở răng. Dáng đi: mục 13.1 | Áo tù `garb`, **không màu khóa** | Cùng hoạt cảnh "khựng lại, nghiêng tai" (2 khung, giống hệt nhau về thời lượng) để không lộ ai thật |
| Tù nền (2–3 biến thể) | Thân ghép, đầu đổi | `garb` | Đứng, ngồi, ăn |

---

## 7. Giao diện

- **Chất liệu:**
  - **giấy dó** `paper` cho khung, viền **mực** ink 1 px;
  - mép giấy răng cưa nhẹ ở góc;
  - con dấu đỏ dùng cho xác nhận ("Sẵn sàng", lật phiếu).
- **Đỏ Tết trên UI chỉ ở 5 chỗ** (chỉ giữ mức hiếm để làm cảnh báo):
  - ngọn đèn và vòng ngoài khi nói vượt trần **thật sự nguy** (không dùng cho trường hợp vượt trần hiển thị mà vẫn an toàn — trường hợp đó là vàng mai);
  - báo động / Cảnh giác 2;
  - thanh Nghi ngờ khi ≥ 70;
  - con dấu & nhãn "Cấm" trên chỉ báo khu;
  - đồng hồ đêm 30.
- **Đèn dầu mức giọng** (đèn Hoa Kỳ 12×18, đã có trong preview), cạnh chân dung:

| Mức | Đèn |
|---|---|
| V0 Im | Tắt, bóng đèn trong suốt |
| V1 Thì thầm | Ngọn nhỏ 2 px |
| V2 Nói thường | Ngọn vừa, lõi flame |
| V3 To | Ngọn bùng to chạm nóc bóng đèn (vàng như V1–V2) |

  - Mỗi mức V1–V3 có 2 khung lay lửa.
  - **Màu ngọn không gắn với mức** (GDD §5.8.3, sửa đợt 3, C4): kích thước ngọn = mức; màu ngọn = trạng thái an toàn (thường / `maiGold` / `tetRed`). **Không mức nào mặc định đỏ**: V3 chỉ đỏ ở trạng thái 3 "Nguy thật" (khung 13–14).
  - **Đọc bằng chiều cao ngọn lửa**, không chỉ bằng màu.
  - **Vòng ngoài 3 nấc trần an toàn** (`ui-lamp-ring`, khung 52×24, đặt chồng lên đèn, đèn nằm ở x = 18 trong khung): 3 cặp cung "sóng âm" hai bên đèn, từ trong ra ngoài = **V0 (im) · V1 (thì thầm) · V2 (nói thường)**. Số nấc sáng = `safeCeiling + 1`:
    - `safeCeiling = 0` → 1 nấc trong sáng: chỉ im lặng là an toàn;
    - `= 1` → 2 nấc: thì thầm được;
    - `= 2` → 3 nấc: nói thường được (trần hiển thị tối đa là V2, GDD §5.8.3; không có nấc V3, trừ trạng thái 4 "pháo liền" bên dưới).
    - `= 3` → 4 nấc: **chỉ khi bật `ceiling.maxShownStrongMask = 3`** (bản dev; ca kiểm thử "Trần an toàn" của GDD). Dùng khung 8: 4 cung liền `tiYellow`, cung V3 **không có tia pháo** (tia pháo chỉ dành cho trạng thái 4). Đã vẽ sẵn.
    - Nấc **sáng** = cung liền 2 px `tiYellow` có viền ink. Nấc **tắt** = cung **chấm** 1 px `stone` (ô trống). Đọc bằng **số cung liền và độ dài cung**, không cần màu.
  - **Bốn trạng thái của đèn + vòng** (ảnh duyệt `docs/preview/m1-hud.png`, có bản xám + mù đỏ–lục):

| Trạng thái | Khi nào | Ngọn (`ui-oil-lamp`) | Vòng (`ui-lamp-ring`) | Đọc không cần màu |
|---|---|---|---|---|
| **1. Bình thường** | Mức nói ≤ trần | Ngọn theo mức V0–V3 (vàng; V3 = khung 3/6), lay 2 khung | Khung 0/1/2 = trần V0/V1/V2 (khung 8 = trần V3 nếu `maxShownStrongMask = 3`) (1/2/3 cung liền `tiYellow`) | Số cung liền |
| **2. Vượt trần hiển thị nhưng vẫn an toàn** | Nói cao hơn trần đang hiện (vd. V3 khi trần bị chặn ở V2) | Ngọn theo mức thật, tô **vàng mai** (V3 vàng: khung 7–8), **không đỏ** | Khung 5: 3 cung **đứt đoạn** `maiGold` (xích ink) | Cung đứt đoạn = "cẩn thận", không phải "nguy" |
| **3. Nguy thật** | Có người nghe (lính, gác, Cai Hứa, nghi phạm) nghe tới mức đang nói | Ngọn tô **`tetRed`** (V3 đỏ: 13–14; V2 đỏ: 9–10; V1 đỏ: 11–12) | Khung 3 (3 cung đỏ liền) ↔ khung 4 (tắt), nháy 2 × 150 ms rồi giữ khung 3 đến khi hạ giọng | Vòng nhấp nháy + ngọn bùng |
| **4. Pháo nổ liền** (0:00–0:10 đêm 30, bảng chỉ dẫn "Pháo liền — nói được") | V3 được tính là an toàn | Ngọn theo mức thật, V3 tô vàng mai (7–8) | Khung 6 ↔ 7 (4 fps): 3 cung liền + **cung thứ 4 (V3)** sọc `fwPink`/`tetRed` + tia pháo `flame` lấp lánh | Có 4 cung + tia pháo (cung V3 sọc hồng/đỏ chỉ ở trạng thái này; cung V3 vàng trơn khung 8 chỉ khi `maxShownStrongMask = 3`) |

  - Ưu tiên khi nhiều điều kiện cùng đúng: 3 (nguy) > 4 (pháo) > 2 (vàng) > 1.
  - **Nhãn vùng che tiếng** (`ui-mask-badge`, vẽ sẵn ở tỉ lệ lớp UI, 60×22, **không phóng**): **`che −1`** / **`che −2`** chữ `tiYellow` trên nền `ink`, có ô sọc chéo bên trái (cùng hoa văn vùng che trên sàn). Đặt ngay bên phải vòng ngoài, chỉ hiện khi nhân vật đang đứng trong vùng che đang bật.
  - **Tỉ lệ:** đèn và vòng là art nội (480×270) nên trên lớp UI 960×540 phải phóng **đúng ×2** (không ×1,6 hay số lẻ).
- **Chân dung 48×48:**
  - khung giấy có dải màu khóa ở cạnh dưới;
  - **sáng lên** khi đồng đội đang nghe được bạn;
  - **viền gợn sóng màu ping** khi họ đang nói.
- **Thanh Nghi ngờ** trên đầu nhân vật: **16×2 px** (khớp GDD §5.3), ink nền, đầy dần bằng maiGold, đến ≥ 70 thì chuyển sang tetRed **và** có vạch ink 1 px ở mốc 70 + nháy chậm 1 Hz (để người mù đỏ–lục vẫn thấy mốc nguy, không chỉ dựa vào màu).
- **Cảnh giác 0–2:** hai chiếc kẻng nhỏ ở góc, kẻng sáng là mức đang bật.
- **Thanh "Che tiếng":** dải sọc chéo tiYellow (cùng hoa văn với vùng che tiếng trên sàn).
- **Đồng hồ:** nén nhang cháy dần. Đêm 30 thì thay bằng tràng pháo đếm ngược.
- **Thẻ bí mật:** mảnh giấy gấp đôi, lật mở ra. Chữ mực. Chỉ hiện trên máy người chơi đó.
- **Hội ý:** phiếu giấy; lật phiếu thì đóng dấu đỏ.

### 7.1. Phông chữ "Mực 18" (chốt B6)

- **Một phương án duy nhất:** mọi chữ (HUD, thoại, bong bóng, "…/?/!", tên trên ping) vẽ trên **lớp UI 960×540** bằng phông bitmap `font-vn-18` (`public/assets/ui/font-vn-18.png` + `.json`, sinh bởi `scripts/art/font-vn.mjs`, trang thử `scripts/art/font-test.mjs`).
- **Ô dòng 18 px** ở lớp UI = **9 px nội** (đúng ràng buộc GDD §9). Phân tầng trong ô 18 px:
  - hàng 0–4: dấu tầng 2 của chữ hoa (thanh trên mũ/trăng: `Ễ, Ặ, Ẫ`);
  - hàng 5–7: dấu tầng 1 chữ thường; chữ hoa cao 9 hàng (6–14), chữ thường x-height 7 hàng (8–14);
  - hàng 16: dấu nặng; hàng 15–17: phần đuôi (`g, p, y`). Dấu nặng và đuôi không chạm dòng kề.
- Chữ thường rộng 5 px, giãn 1 px, dấu cách 3 px → khoảng **50–60 ký tự / 320 px**. Câu thoại 80 ký tự vừa 2 dòng trong khung rộng ~440 px UI.
- Trang thử `docs/preview/font-test*.png`: đủ **134 ký tự có dấu** (67 thường + 67 hoa) + câu mẫu HUD/thoại trên nền giấy và nền đêm. Đã kiểm tra ở 1:1 (960×540): đọc rõ `ễ, ặ, ộ, ữ, Ấ, Ẵ` và dấu nặng.
- **Chữ gắn thế giới** (bong bóng, tên ping): quy tọa độ thế giới × 2 rồi làm tròn nguyên, vẽ trên lớp UI.
- **Phóng:** chỉ ×1 trên lớp UI (lớp UI tự phóng ×2 lên 1920×1080). Không dùng ×3 / tỉ lệ lẻ.
- Atlas màu trắng `#ffffff` (ngoại lệ duy nhất của bảng màu) để tô màu lúc chạy: ink trên giấy, paper trên đêm, `tiYellow`/màu khóa cho tên.
- **Ký hiệu thêm (T-054):** `↔` (U+2194, rộng 9 px, cao 5 hàng quanh hàng 11, nét 1 px như `-` và `+`), cho nhãn kiểu *"song bếp ↔ nhà ăn"* (QA T-032 G3). Glyph thêm sau được xếp **cuối** atlas (`LATE_GLYPHS` trong `font-vn.mjs`) để vị trí glyph cũ không đổi. Các mũi tên khác (`→ ← ↑ ↓`) và `#` **chưa có**: lời thoại vẫn không dùng.

---

## 8. Ngân sách hoạt ảnh

Hướng vẽ: **xuống, lên, ngang** (ngang lật gương cho trái/phải). Tốc độ khung tính theo khung/giây.

| Bộ | Hoạt ảnh | Khung × hướng | fps | Ghi chú "nảy" |
|---|---|---|---|---|
| **Nhân vật chính** (×4) | idle | 2 × 3 | 3 | Thở, nhô 1 px |
| | đi | 4 × 3 | 8 | Đầu nhún 1 px ở khung 2 và 4 |
| | rón rén | 2 × 3 | 4 | Hạ thấp 1 px, tay co |
| | chạy | dùng lại "đi" ở 12 fps, thêm bụi | — | |
| | kỹ năng | 3 (chuẩn bị → làm → giữ); M1 vẽ 1 hướng (xem mục 11) | 6 | Tí: huýt sáo (tay lên miệng) / chui (cúi). Hai Lò: đẩy, nhấc. Khải: nói (tay mở). Út: dũa (lặp 2 khung), mở khóa, leo |
| | tương tác / gõ tường | 2 | 6 | Gõ: khung "giơ tay" là khung chuẩn bị |
| | bị bắt / bị dẫn đi | 2 | 4 | Tí: chỉ bị dẫn đi, mờ dần (concept 2.1) |
| | nói (khi có giọng) | 2 khung miệng, chèn lên mặt | theo mức giọng | |
| **Lính** (tuần, gác đứng, Bảy Thận) | idle 2×3 · đi 4×3 · chạy 4×3 · "?" quay đầu 2 · "!" giật mình 2 (khung chuẩn bị) | | 8 / 12 | |
| **Cai Hứa** | như lính, cộng quất roi 3 khung (không đánh trúng ai, chỉ đe) | | | |
| **Nghi phạm** (×3) | idle 2×3 · đi 7 / 4 / 7 khung ×3 hướng (Tư Kéo / Đồ Lương / Năm Cười) · **nghiêng tai 2** | | theo ms từng khung | Riêng nghiêng tai: thời lượng giống hệt nhau giữa 3 người. Nhịp đi: mục 13.1 |
| **NPC thoại** | idle 2 (một hướng) | | | |
| **Đạo cụ động** | lò rèn 4 · bếp lửa 4 · nồi nước lá hơi 6 · đèn dầu lay 2 · nước lạch 4 · thúng nhấp nhô 2 · song sắt 4 trạng thái dũa | | | |
| **Hiệu ứng** | tia lửa dũa 3 · bụi chân 3 · hơi nước 6 · pháo lẻ trên trời 6 · pháo hoa 3 kiểu × 6 · ping 4 · dấu góc 2 | | | |

---

## 9. Danh sách asset v1 (ước lượng theo phạm vi concept)

| Nhóm | Nội dung | Kích thước | Ước lượng |
|---|---|---|---|
| Nhân vật chính | 4 bộ × ~36 khung | 16×24 | ~144 khung |
| Lính, Bảy Thận, Cai Hứa | 3 bộ × ~34 khung (Bảy Thận chủ yếu đổi bảng màu, ghép thân) | 16×24 | ~100 khung |
| Nghi phạm | 3 bộ × ~20 khung | 16×24 | ~60 khung |
| NPC thoại và tù nền | Marchand, Delorme, người mang cơm, tù ở hầm, 3 tù nền × ~4–8 khung | 16×24 | ~40 khung |
| **Tổng khung nhân vật** | ghép thân/đầu/áo bằng script để giảm vẽ tay | | **~340 khung**, khoảng 14 sheet |
| Chân dung | 4 chính × 3 biểu cảm, 9 NPC × 2–3 | 48×48 | ~38 |
| Tileset chung | sàn đá, sàn đất, tường (mặt + gờ + góc), cửa gỗ, cửa sắt, song sắt, bậc, bóng | 16×16 | ~60 tile |
| K1 Buồng nam, sân, hầm | phản, viên gạch lỏng, chậu, chiếu, giếng, dây phơi, cột điểm danh, kẻng | 16×16 + đạo cụ | ~45 tile + 10 đạo cụ |
| K2 Xưởng rèn, nhà ăn, buồng nữ | lò rèn (động), đe, thùng, ô thoáng, bàn ăn dài, bát đũa, gầm phản | | ~45 tile + 12 đạo cụ |
| K3 Bếp, kho, văn phòng, trạm xá | bếp (động), nồi, tủ khóa, bàn giấy, giường bệnh, tủ thuốc, cửa sổ chui | | ~55 tile + 14 đạo cụ |
| K4 Mái xưởng, tường biển, bãi lạch, cổng phụ | ngói, máng, điểm bám, tháp đèn pha, cát, đá, nước (động), thúng, cổng | | ~60 tile + 8 đạo cụ |
| Đạo cụ Tết (3 bậc) | câu đối, cành mai, bánh tét, mâm cúng Giao thừa, nhang, pháo dây | 16×16 → 16×32 | ~12 |
| Vật phẩm | 12 đồ + 5 vật cốt truyện + bánh tét + nồi nước lá, mỗi thứ có bản "gói lá / giấy báo" nếu là đồ cấm | 16×16 | ~26 icon |
| Hiệu ứng | xem mục 8 | 8–48 px | ~15 sheet |
| UI | đèn dầu V0–V3 (+lay), khung chân dung, mic 4 trạng thái, thanh Nghi ngờ, kẻng Cảnh giác, nhang/pháo đồng hồ, ô túi, khung thoại, thẻ bí mật, phiếu Hội ý, con dấu, bảng mã gõ, nút cảm ứng (cần ảo, Làm, Tài, Chữ, Mic) | | ~40 mảnh |
| Phông chữ bitmap tiếng Việt `"Mực 18"` | xem mục 7.1 | ô dòng 18 px ở lớp UI 960×540 (= 9 px nội) | 1 (đã có) |
| Màn hình | tiêu đề, 4 kết thúc + "Sự thật", ghi chú lịch sử | 480×270 | ~6 tranh pixel |

**Tổng ước lượng:**
- ~340 khung nhân vật;
- ~265 tile;
- ~45 đạo cụ;
- ~38 chân dung;
- ~26 icon;
- ~15 sheet hiệu ứng;
- ~40 mảnh UI;
- 6 tranh.

Gom lại thành **khoảng 70–90 file PNG**. Tất cả sinh bằng script; nhân vật dùng hệ ghép.

**Ưu tiên cho M1** (lát cắt "Ngày 28"):
- Tí, Hai Lò, Út đủ bộ; Khải chỉ có idle và đi;
- lính tuần, gác đứng, 1 nghi phạm;
- tileset chung, K1, K2;
- hành lang và văn phòng K3;
- đèn dầu mức giọng, vùng che tiếng, nón nhìn, vòng tiếng;
- ~10 icon vật phẩm.

---

## 10. Quy ước file (gợi ý, `tech-lead` chốt khi dựng khung)

- `public/assets/sprites/<ten>.png`: sheet nằm ngang, các khung cùng kích thước, nền trong suốt. Thứ tự: theo hướng (xuống, lên, ngang), trong mỗi hướng theo hoạt ảnh.
- `public/assets/tiles/<khu>.png`: lưới 16×16.
- `public/assets/ui/…`, `public/assets/fx/…`, `public/assets/portraits/…`.
- Mỗi asset được ghi vào `docs/ASSETS.md`: file, kích thước khung, số khung, thứ tự hoạt ảnh, key texture.

---

## 11. Bản mẫu hiện tại: điểm còn yếu (thành thật)

Xem `docs/preview/style-sample.png` (×4) và `docs/preview/style-chars-x8.png` (×8).

| Điểm | Đánh giá | Hướng sửa |
|---|---|---|
| **Bốn nhân vật** | Phân biệt được ngay, cả bản màu, bản xám, trên sàn sáng lẫn trong đêm | — |
| **Kính của Khải** | Ở 1× không đọc ra là kính, chỉ thấy hàng mắt đậm | Thử kính 2 px trắng có viền, hoặc chấp nhận và để kính sống ở chân dung 48×48 |
| **Búa của Út** | Hơi nhỏ, dễ nhìn thành "cái móc" | Làm đầu búa ngang 3 px |
| **Tí và Út** | Khổ người gần bằng nhau; phân biệt chủ yếu nhờ đồ đội đầu | Tí nên thấp thêm 1 px, chân gầy hơn |
| **Sàn đá** | Ban đêm vẫn hơi rối mắt sau lớp tối | Giảm mạch, hoặc thêm biến thể "sàn đất nện" cho sân |
| **Tường** | Mới có mặt đứng, chưa có gờ trên, góc và tường bên (3/4) | Làm khi vẽ tileset chung |
| **Vòng sáng đèn** | Ổn, nhưng viền bậc sáng hơi tròn đều | Thêm nhiễu 1 bậc |
| **Sheet M1** (`scripts/art/m1-chars.mjs`) | Đã có 3 hướng × idle 2 / đi 4 cho 6 bộ; rón rén 2×3 + kỹ năng 3 cho Tí, Hai Lò, Út; lính "?" 2 + "!" 2; Tư Kéo nghiêng tai 2. Khung đi/rón rén sinh bằng phép biến đổi (nhấc chân, nhún thân) nên chuyển động còn cứng: tay chưa đánh | Vẽ tay khung đi cho 4 nhân vật chính ở M2; thêm tay đánh 1 px |
| **Kỹ năng M1** | Tí "chui" và Hai Lò "đẩy" vẽ ở hướng ngang (hành động luôn diễn ra sang bên); Út "dũa" ở hướng xuống (đứng trước song). Tay đẩy của Hai Lò ở 1× hơi giống khối | Thêm khung "nhấc", "huýt sáo", "mở khóa", "leo" ở M2 |
| **Chưa vẽ** | Cai Hứa, Bảy Thận, 2 nghi phạm còn lại, tù nền, chân dung 48×48, icon vật phẩm, đạo cụ động (lò rèn, bếp), hiệu ứng | — |

---

## 12. M2 — K4 bãi lạch, tường biển, mái (T-054)

Script: `scripts/art/m2-tiles.mjs` (dữ liệu) + `scripts/art/generate-m2-tiles.mjs` (ghi + ảnh duyệt `docs/preview/m2-tiles.png`). Khung và cách nối dây: `docs/ASSETS.md`, mục "Khung M2 của `tiles-prison`".

### 12.1. Màu theo vùng

| Vùng | Màu | Vì sao |
|---|---|---|
| Cát bãi lạch | `plaster` nền, hạt `stoneLight`, vài hạt `stone`; gợn gió `stoneLight` | Vùng sáng nhất game: lính kaki (tối hơn, có viền ink) và bóng cây tối nổi rõ. **Không** dùng `khaki` cho cát (sẽ nuốt lính) |
| Cát ướt mép nước | dải `stone` + mép `stoneLight` ở cạnh trên | Nối với bọt sóng, báo "đây là mép nước" |
| Nước lạch | `night` nền, ngọn sóng `iron`, chân sóng `ironDark`, 1 điểm lấp lánh `stoneLight`; bọt `plaster`/`stoneLight` | Ăn với lớp tối đêm 30. **Không** dùng `ping` (cyan chỉ cho đồng đội) |
| Mái ngói (mái thấp, mái xưởng) | ngói vảy `stone` / `stoneDark` / `shadow`, gờ sáng `stoneLight`, vài chấm rêu `leafDark` | "Ngói rêu phong". Giữ **xám**, không đỏ: Út (khăn `brick`) là người leo mái, mái đỏ làm mất màu khóa của chị. Tối và có vân rõ hơn sàn đá → biết ngay "đang ở trên mái" |
| Miếu nhỏ | mái ngói `brickDark`/`brick`, bờ nóc + đầu đao `plaster`, ngọc `tiDark`; tường `stoneLight` (tối hơn cát một bậc), cột gỗ, bàn thờ, 1 nén nhang cháy `maiGold` (1 px) | Mốc để đếm cây (W4) → phải là khối nổi nhất bãi. Mái đỏ ở đây không vướng Út (miếu là ô đặc) |
| Bàng già | tán `brickDark` + `tiDark` + `woodLight`, còn ít `leafDark` | Lá bàng đỏ mùa đông (đúng tháng Chạp). Không dùng `tetRed` |

### 12.2. Viền

- Cây, miếu, mô đá, trụ cổng, chòi gác, mái, cát, nước: **không viền ink** (nền). Tách khối bằng `woodDark` (thân cây), `leafDark` (lá), `stone`/`stoneDark` (đá).
- **Có viền ink:** bệ đèn pha (phần đèn — nguồn nguy), vòng sắt móc dây ở (45,8) (tương tác), thúng chai (tương tác). Ô thoáng **đóng ván** không còn tương tác → ván gỗ che khung ink cũ, không dấu góc.

### 12.3. Sáu điểm W4 đọc được ở 16 px

- Mỗi cây vẽ cao: **cụt ngọn**, dứa dại, bàng = 2 ô; **phi lao cao** = 3 ô (khung tile + khung overlay cho ô phía trên). Như vậy cây cao hơn người (24 px) và "cao" khác "cụt" ngay bằng hình bóng.
- **Phi lao cụt ngọn:** thân trần `woodDark`/`woodLight`/`wood` 4 px kéo lên tới ngọn, đầu gãy là 2 gai tối + khe gỗ tươi `tiDark`, 2–3 chùm lá rủ treo trên cành ngắn. Ba biến thể A/B/C chỉ khác chỗ gãy và chùm lá; **không cây nào được nổi hơn** (đáp án là #3).
- **Phi lao cao:** khối lá nhọn liền từ ngọn xuống gốc, tầng lá rủ, sáng bên trái.
- **Dứa dại:** bụi thấp, lá dải nhọn tỏa hình quạt, rễ chống, quả `tiDark`/`woodLight` ở giữa.
- **Bàng:** ba tầng tán bằng trên cành ngang, lá đỏ nâu, gốc to có rễ.
- Đã thử ở ảnh xám và dưới lớp tối đêm 30 (`m2-tiles.png`, cột phải): 4 dáng vẫn khác nhau.

### 12.4. Còn yếu (thành thật)

| Điểm | Đánh giá | Hướng sửa |
|---|---|---|
| Chòi gác `C` | Bảy Thận đứng **trước** chòi (sprite che gần hết chòi); đọc là "lính đứng ở cổng", chưa thật "ở trong chòi" | Nếu cần: thêm khung mái chòi vẽ đè lên đầu người (depth trên nhân vật) ở ô (31,7), thay trụ cổng |
| Bãi cát rộng | 45 × 6 ô cát khá trống, nhìn đơn điệu khi chạy dài | Phần 2 của T-054: rác biển, lưới phơi, vỏ sò, dấu chân (trang trí, không viền) — giữ thưa để không nhiễu với lính |
| Đèn pha | Kính tĩnh (luôn vẽ hướng về người xem); hướng quét do vệt sáng lúc chạy thể hiện | Chấp nhận. Có thể thêm khung đầu đèn xoay 4 hướng nếu critic thấy khó đọc |
| Nước | Mới có 2 kiểu (biển, sóng vỗ); chưa có cát–nước theo góc | Bản đồ hiện chỉ có mép nước thẳng nên chưa cần |

---

## 13. M2 — nhân vật, hoạt ảnh, đạo cụ (T-054 phần 2)

Script: `generate-m2-chars.mjs`, `generate-m2-props.mjs`. Khung và cách nối dây: `docs/ASSETS.md`, mục "Nhân vật M2" và "Ô, đạo cụ, hiệu ứng M2". Ảnh duyệt: `docs/preview/m2-characters.png`, `m2-props.png`, `m2-ngo-cho.png`, `m2-mep-mai.png`.

### 13.1. Dáng đi là manh mối
- Tiếng chạm đất rơi **đúng khung** có bàn chân (hoặc gậy) chạm đất, theo bảng nhịp T-044. Người chơi nhìn dáng đi rồi nhớ tới nhịp Ông Cả gõ, nên lệch nhịp là hỏng câu đố.
- Khoảng nghỉ có một bước **lướt không tiếng**, vì mô phỏng vẫn trượt người đều 40 px/s.
- Không nghi phạm nào được có dấu hiệu "đáng ngờ" riêng. Nghiêng tai dùng chung hàm vẽ và chung thời lượng.

### 13.2. Vật ngã không bạo lực (GDD §4.5)
Hai Lò ôm từ sau, đỡ người lính xuống từ từ, rồi cúi đầu tay để trước ngực. Lính nằm **nón úp mặt, bụng phập phồng** như người ngủ, sau đó ngồi dậy xoa đầu. Không cú đánh, không sao, không máu.

### 13.3. Viền ở ngõ chợ và rào
Sạp, đống củi, rào chắn, lồng đèn, mặt nhà: viền `woodDark` / `brickDark` (nền). Bốn nhóm sạp theo nhãn của level-designer: gánh củi và gánh bánh bèo của mạ · lá dong, lạt giang · câu đối, tranh Tết · cúc vạn thọ, cành mai. Bóng người xa (cả nhà sau cửa sổ sáng, lính trong đồn) là hình ngược sáng `shadow`, không viền, không khố xanh, để không bị nhầm với lính thật. **Viền ink** chỉ ở thứ dùng được: khe rào, thang, cửa mái, cọc bám mép mái, cá và gạch W1.

### 13.4. Màu Tết ba bậc
| Bậc | Ngày | Đỏ |
|---|---|---|
| 1 | 27 | Không có. Cành mai trụi lá, vệt hồ câu đối cũ, lá chuối chưa gói |
| 2 | 28–29 | Tối đa 3 điểm: một dải giấy đỏ, một dấu đỏ trên phong pháo |
| 3 | đêm 30 | Đôi câu đối, dây pháo, xác pháo, mai nở, nhang trên bàn cúng |

- Chum, bếp lò, chậu mai dùng nâu và lam, **không** dùng `brick`: ở cỡ thật nó đọc ra đỏ.
- Đốm nhang của mạ và trên bàn cúng là đỏ Tết.
- Nét chữ trên câu đối chỉ gợi hình, không phải chữ thật, để không vô tình viết sai chữ Hán / Nôm.
- Bàn cúng chỉ có bát nhang, đèn, bánh tét, giấy đỏ: đơn sơ, nghiêm trang, không đùa.

### 13.5. Alpha
Mọi sheet chỉ có điểm ảnh đục hoặc trong hẳn. Ngoại lệ là hai **lớp sáng** `vfx-searchlight-cone` và `vfx-lantern-glow` (màu vẫn trong bảng 32).

### 13.6. Còn yếu (thành thật)
| Điểm | Đánh giá | Hướng sửa |
|---|---|---|
| Út mở khóa nhìn từ lưng (`pick_up`) | Chỉ thấy khuỷu tay và đầu nghiêng, khó hiểu nếu không có thanh tiến độ | Ưu tiên `pick_side`; hoặc thêm bóng ổ khóa bên cạnh |
| Nghi phạm trượt chân lúc nghỉ | Mô phỏng đi đều nên Đồ Lương và Năm Cười hơi trôi trong khoảng nghỉ dài | Nếu cần: lệch hình 1–3 px theo khung ở lớp vẽ, không đụng sim |
| Xuống dây | Hình đi **lên** trên màn hình (bãi ở phía bắc) nên có thể đọc thành leo lên | Thêm bóng đất to dần, hoặc tiếng dây tuột (`sfx-rope_descend`) |
| Khải viết | Ngòi bút chỉ vài điểm ảnh, ở 1× đọc bằng tờ giấy sáng là chính | Chấp nhận |
| Lồng đèn trong ngõ | Treo lơ lửng giữa đường, chưa có dây hay cọc đỡ | Nếu critic thấy lạ: thêm dây chăng từ mái nhà sang dãy sạp |
| Mép mái ban đêm | Cọc tre tối đi, còn đọc nhờ khối đen của gạch sứt và rễ | Khi Út đứng gần, dấu góc giấy sẽ gánh phần còn lại |
| Đi nhìn thẳng / lưng của NPC | Vẫn là phép nhấc chân kiểu M1, tay chưa đánh | Chỉ sửa nếu critic thấy cứng |
