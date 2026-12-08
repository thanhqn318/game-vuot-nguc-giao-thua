# Spec T-008 — Kiểm thử QA M1a & Cổng vui M1a (Chơi đơn + Giọng bậc B)

> Người viết: `game-designer` · Ngày: 2026-12-02  
> Nguồn đối chiếu: `docs/GDD.md` v1.5 §5.8, §5.9, §13 (bảng tiêu chí M1a & cổng vui) · `docs/BACKLOG.md` · `docs/TECH.md` §8–9 · `src/data/voice.ts`, `src/data/schedule.ts`, `src/data/m1Start.ts`, `src/data/levelsM1.ts`.  
> Người thực thi: `qa-tester` (`docs/qa/T-008.md`) → `design-critic` (`studio/reviews/vuot-nguc-giao-thua-M1a.md`).

---

## 1. Mục tiêu & Ranh giới cổng M1a

**T-008 là cổng quyết định có mở M1b/M2 hay không.** Trước khi dựng mạng online 2 máy và giọng bậc A (T-009, T-011), bản build M1a (`VITE_VOICE_TIER=B`, mặc định) phải vượt qua:
1. **Cổng kỹ thuật (`qa-tester`):** Đạt toàn bộ tiêu chí chơi đơn & giọng bậc B thuộc M1a trong GDD §13: **`1, 3, 6, 7, 8a, 9–13, 15–17, 22, 24, 27–36`**.
2. **Cổng vui (`design-critic`):** Chấm 4 tiêu chí vui chơi đơn & bậc B **`(a), (c), (d), (e)`** trên bản chơi thật.

**Ngoài phạm vi M1a (chuyển sang M1b T-009 / T-011 / T-012):**
- Các tiêu chí cần kết nối WebRTC 2 máy thật / signaling / TURN (`2, 4, 5, 18, 19, 25`). *(Lưu ý: phần logic state nền của `3` và `29` vẫn kiểm ở M1a bằng mô phỏng/multi-slot cục bộ; phần đồng bộ qua mạng kiểm lại ở T-009).*
- Các tiêu chí cần WebRTC `ProximityVoice` bậc A & phần cứng đa người thật (`14, 20, 21, 23`, vế "cách 10 ô trên mái vẫn nghe V3" của `22`, `8b`, và `V1–V10`, `T1–T5` đầy đủ ở T-012).
- **Quy tắc dừng cổng (GDD §13):** Nếu tiêu chí vui **`(a)` trượt** ở M1a → **KHÔNG mở M1b**; quay lại sửa nhịp ngày/thiết kế rồi thử lại.

---

## 2. Kịch bản lời giải chuẩn M1a (QA chạy tiêu chí `1` & `8a`)

> Phục vụ `qa-tester` chạy tay hoặc phát lại input theo seed (`npm run sim:test` / Playwright) để xác nhận toàn bộ lát cắt M1 không kẹt và mọi câu đố giải được chỉ bằng đổi nhân vật (`1–4`) + R (Theo/Chờ) + ping "Làm ngay".

### 2.1. Tuyến chính (từ `m1_start`, 5:30 ngày 28 → hết `night30_m1`)
1. **5:30 (`rollcall_morning`, 4 s):** Đứng yên, không mở mic ≥ V2 (`safeRaw = 1`).
2. **6:00–10:00 (`work_morning`):**
   - Bấm `2` chọn **Hai Lò** (Bếp, `(58,20)`): lấy `banh_tet` có nhét `p5_note` (hoặc nấu `banh_tet` `20 000 ms` + nhét `p5_note`; lấy `wax` ở kho bếp `(63,17)` nếu cần). Chuẩn bị `herb_pot` (`20 000 ms`, có thể nấu sẵn trong giờ lao động sáng).
   - `9:00–10:00` (Buổi thăm, `VISIT_ROOM`): cho một nhân vật (vd. Hai Lò hoặc Tí) vào **Phòng thăm** `(29,28)` giữ `E` đưa `banh_tet` (chứa `p5_note`) qua `bars_tham` (`≤ 15 s`, không phạt vì `banh_tet` hợp lệ) → hoàn thành **P5**.
3. **10:00–11:00 (`work_morning`, VP trống):**
   - Cho **Hai Lò** (hợp lệ ở hành lang VP 10:00–11:00 mọi ngày 27–29) cầm `herb_pot` tới `(64,12)` đặt nồi nước lá (hơi che bán kính `40 px` chặn đường nhìn + khóe mắt của gác hành lang VP `g_k3_vp`).
   - Bấm `1` chọn **Tí** (đang cầm `wax`, hoặc trao tay `wax` từ Hai Lò trước đó): chui ô thoáng vào `van_phong` (`1000 ms`), giữ `E` ở bàn để ấn khuôn **R2** → nhận `wax_mold`, chui ra → hoàn thành **P3**.
4. **11:00–12:00 (`meal`, 45 s):**
   - Vào **Nhà ăn** (`che -1`). Tương tác `bat_manh_moi` `(46,18)` đọc **Manh mối 1** (`clue_1`).
   - Có thể thực hiện 1 lượt **Trò chuyện** `Hai Lò ↔ Tí` (hoặc `Hai Lò ↔ Út`) tại bàn ăn (chỉ khi `tu_keo` không đứng trong `3 ô`, tránh `+20` Nghe lỏm) → `gan_bo` của Hai Lò tăng `45 → 50` (thử được nhánh Im lặng) hoặc giữ `45` (thử nhánh Khai).
5. **12:00–14:00 (`work_afternoon` — giờ búa, lò rèn `che -2`):**
   - Bấm `3` chọn **Út** ở xưởng rèn: lấy `scrap_iron` tại `scrap_pile` `(42,13)` (hoặc bó dự phòng ở góc tây-bắc sân sau `(2,1)` qua `vent_nam` bằng Tí nếu thiếu); đứng tại `forge_main` `(43,7)` có `wax_mold + scrap_iron` → rèn **R3** trong giờ búa (lính không bắt quả tang) → nhận `workshop_key` → hoàn thành **P4**.
   - *(Tùy chọn Dạy gõ)*: đứng cùng Tí `≤ 2 ô` ở xưởng, cho Tí giữ `E` `4000 ms` mở từ `"Ai"`, `"Đâu"`.
6. **17:00 (`rollcall_afternoon`, 6 s):** Đứng tại khu hợp lệ, giữ mic im (`≤ V1`). Kiểm tra người có Nghi ngờ `≥ 30` (nếu có) hiện đèn trước `60 s`.
7. **17:30 (`bath` — Cảnh riêng Hai Lò 25 s):** Chọn **Khai** (`bep_khai = true`) hoặc **Im lặng** (`false`), hoặc để AI Hai Lò tự quyết theo `ganBo < 50`.
8. **19:00 (`evening` — H3 rút gọn):** Bỏ phiếu `a` (Nhận tội) hoặc `c` (Im lặng).
9. **20:00 (`evening` — W3 tại `knock_nam` `(5,9)`):** Bấm tương tác góc gõ buồng nam, nghe Ông Cả gõ, xác nhận cụm **`Lính · Không · Mái`** (bằng gõ nhịp `.`/`-` hoặc bấm nút bàn gõ) → hoàn thành **W3**, mở `clue_2` + 4 từ mới.
10. **21:00 → `night30_m1` (90 s):**
    - Kiểm tra `file` (nếu còn ở `stash_nam` hoặc túi/bánh tét) tự động chuyển sang túi Út ở `(16,9)`.
    - Út dũa song tại `bars_nam` `(15,9)` trong 2 tràng pháo lẻ (`6–10 s`, `18–22 s`) và pháo liền (`35–85 s`) đủ `30 000 ms` (`40 000 ms` nếu `file_dull`).
    - Bấm `2` chọn **Hai Lò** (bên trong buồng): nhấc song `3000 ms` → qua cửa sổ `1000 ms` lên `(16,9)` (có thể đưa nốt Tí qua `1000 ms`) → `'success'` → màn **"Sự thật" mini**.

### 2.2. Tuyến chống kẹt bắt buộc (kiểm tiêu chí `1`)
- **Ca chống kẹt A (mất dũa ngày 28):** Để Nghe lỏm đạt `100` (`lo_ke_hoach`) hoặc bị khám 17:00 thu mất `file` trong ngày 28 → đầu `night30_m1` Út nhận `file_dull` (`40 000 ms`). Chỉ dũa trong `35–85 s` (50 s pháo liền): `40 s` dũa + `3 s` nhấc + `1 s` qua cửa sổ = `44 s ≤ 50 s` → vẫn thoát thành công, không kẹt.
- **Ca chống kẹt B (bỏ lỡ P3 khung 10:00–11:00):** Bấm `T` (Đợi) bỏ qua khung VP trống → game tiếp tục tới hết ngày 28 và chạy trọn `night30_m1`, kết thúc ở **"Sự thật" mini** với danh sách mảnh còn thiếu ghi rõ thiếu `wax_mold` / `workshop_key`, **không treo ván**.

---

## 3. Bảng kiểm thử kỹ thuật M1a (`qa-tester`)

Quy ước: `[TĐ]` = tự động qua `npm run sim:test`, script Node/Playwright + bộ thử mic giả + `window.__VNGT_DEBUG__`; `[NG]` = kiểm mắt ảnh chụp / thao tác tay trên trình duyệt với mic giả hoặc mic thật.

| Tiêu chí GDD §13 | Loại | Đầu vào / Thao tác kiểm thử | Kết quả đạt (Pass) |
|---|---|---|---|
| **1** (Lát cắt không kẹt & P3/P4/W3) | `[TĐ]` + `[NG]` | Chạy đủ 3 kịch bản: (a) Tuyến chính §2.1 từ `5:30` → `EndingScene`; (b) Ca chống kẹt A (`file_dull`); (c) Ca chống kẹt B (bỏ lỡ P3). Dùng đổi nhân vật `1–4` + `R` (không nối mạng). | Cả 3 kịch bản đi tới `EndingScene` ("Sự thật" mini), không treo/lỗi soft-lock; P3, P4, W3 giải được bằng đổi nhân vật; ca `file_dull` đạt `night30Outcome === 'success'`; ca lỡ P3 hiện đúng mảnh thiếu. |
| **3** (Cảnh riêng Hai Lò 17:30) | `[TĐ]` + `[NG]` | (a) Chơi đơn `mainActor = 'hai_lo'` tới `17:30`: mở modal chọn 25 s, không nhạc; (b) `mainActor = 'ut_ren'` với `hai_lo.ganBo = 45` (< 50) vs `50` (>= 50): kiểm tra `haiLoPrivate.modalOpen = false`, chỉ hiện banner công khai `25 000 ms`, AI chọn `Khai` / `Im lặng` tương ứng và ghi đúng vào "Sự thật" mini. *(Phần 2 máy thật kiểm lại ở T-009).* | Modal riêng chỉ mở đúng cho `ownerPlayerId` (chơi đơn là khi cầm chính Hai Lò); AI tự quyết đúng ngưỡng `50`; dòng công khai giữ đúng `25 s` dù chọn gì; "Sự thật" mini hiện đúng lựa chọn. |
| **6** (Khám 17:00 & đèn báo 60 s) | `[TĐ]` | Đặt `ti_sao.suspicion = 35`, `ut_ren.suspicion = 35` (hòa ≥ 30) và `hai_lo.suspicion = 20` nhưng bị Tư Kéo gắn `flaggedForSearchToday = true`. | Đúng `60 s` thực trước 17:00, `searchLampActive = true` hiện trên đầu đúng những người sẽ bị khám; lúc 17:00 khám cả Tí, Út (hòa cao nhất) và Hai Lò (bị chỉ điểm); thu đồ cấm (`+30` mỗi món), bỏ qua `banh_tet`. |
| **7** (Dũa ngoài pháo & báo riêng) | `[TĐ]` | Trong `night30_m1`: (a) Út giữ `E` dũa trong tràng pháo (`maskLevel >= 1`) `2000 ms`; (b) Út giữ `E` dũa ngoài pháo `350 ms` (`> 300 ms`). | (a) Tiến độ tăng, `canhGiac` giữ nguyên; (b) sau `300 ms` thanh nháy đỏ khựng, `canhGiac +1`, lính `g_m1_san` đi xem `(15,9)` (kẹp ngoài mái), banner riêng `"Bạn vừa làm Cảnh giác +1: ..."` hiện đúng `4 s` cho máy người dũa; hồi `20 000 ms`. |
| **8a** (Đồng hồ khớp `schedule.ts` ±1 s) | `[TĐ]` | Chạy không bấm `Đợi` qua tất cả 7 giai đoạn `DAY_SCHEDULE` + 4 đoạn `night30_m1`, đo thời gian thực chuyển giai đoạn. | Từng giai đoạn khớp `4 / 140 / 45 / 140 / 6 / 26 / 64 s` và `30 / 5 / 50 / 5 s` với sai số `≤ ±1 s`. |
| **9** (Hiệu chỉnh mic 3 bước & độ nhạy) | `[TĐ]` + `[NG]` | Trên UI hiệu chỉnh (`TitleScene`): (a) chạy đủ 3 bước (`3 s` im + `3 s` nói + `2 s` kẻng); (b) bấm `Bỏ qua`; (c) kéo thanh Độ nhạy `+4 dB`. | (a) Hoàn tất `≤ 20 s`, lưu `F/W/N` vào `localStorage`; (b) nạp đúng mặc định `F = −55, W = −38, N = −26 dBFS`; (c) `F, W, N` cùng dịch đúng `+4 dB`. |
| **10** (Khu hợp lệ + V1 cách 1 ô vs 2 ô) | `[TĐ]` | Trong khu hợp lệ (HUD tròn tích `"Hợp lệ"`): (a) đứng cách lính `1 ô` (không tường), phát `V1` `5 s`; (b) đứng cách `2 ô`, phát `V1` `5 s`. | (a) Lính hiện `"…"`, khựng `1000 ms`, quay mặt `1500 ms` (sau đó vào hồi quay mặt `8000 ms`), Nghi ngờ `+0`; (b) không phản ứng (`earsRangeTiles(..., 'V', 1) = 1`). |
| **11** (V2 cộng dồn 3 s/10 s & khu khả nghi) | `[TĐ]` | Cách `guard_patrol` `2 ô`, phát `V2`: (a) `1 s` đầu ở khu hợp lệ; (b) cộng dồn `≥ 3 s` trong `10 s` ở khu hợp lệ; (c) lặp lại ở khu khả nghi (HUD tam giác `"!"`). | (a) Lính hiện `"?"`, quay `1000 ms`; (b) lính Đi xem `3000 ms`, không phạt → `+0` Nghi ngờ; (c) thấy ở khu khả nghi → `+15` ngay và `+10/s` khi còn trong nón nhìn. |
| **12** (V3 lần 1 vs lần 2 & Cảnh giác +0) | `[TĐ]` | Trong một giai đoạn, đứng trong `8 ô` lính tuần, phát `V3` lần 1 (`≥ 400 ms`), chờ hết quay mặt + hồi, phát `V3` lần 2. | Lần 1: chỉ `"!"` + quay mặt `1500 ms` (không Đi xem); lần 2: `"!"` + Đi xem ngay; `canhGiac` không tăng trong cả hai lần. |
| **13** (Trần an toàn & 4 trạng thái đèn dầu) | `[TĐ]` + `[NG]` | (a) Chỗ trống cách lính `2 ô`: kiểm `safeCeiling`, phát `V2`; (b) Vào lò rèn giờ búa (`che −2`), lính cách `2 ô`: kiểm `safeRaw/safeShown`, phát `V3`; (c) Trong bản dev đặt `VOICE_PARAMS.ceiling.maxShownStrongMask = 3` (chỉ sửa data khi test hoặc mock config, không đổi code logic) rồi phát `V3`. | (a) Vòng sáng tới `V1`; nói `V2` → ngọn `tetRed` trong `≤ 200 ms` + lính phản ứng; (b) Vòng sáng tối đa `V2` + badge `"che −2"`; nói `V3` → ngọn `maiGold` (không đỏ) + lính không phản ứng (`safeRaw = 3, safeShown = 2`); (c) vòng sáng tới `V3`, nói `V3` → ngọn màu thường. |
| **15** (Lò rèn giờ búa che V2) | `[TĐ]` | Đứng trong vùng `mask_forge` giờ búa `12:00–14:00` (che `−2`), lính cách `2 ô`, phát `V2` liên tục `10 s`. | Lính hoàn toàn không phản ứng (`Leff = max(0, 2 − 2) = 0`), Nghi ngờ `+0`. |
| **16** (Báo nhầm quạt & gõ phím 60 s) | `[TĐ]` | Đưa 2 tệp WAV từ bộ thử mic giả qua `MicLevelProcessor` / Chrome fake mic: (a) ồn hồng quạt/TV `−45 dBFS` trong `60 s`; (b) xung gõ phím (`30–60 ms`, `8/s`) trong `60 s`. | (a) `0` lần lên `V1`; (b) `V1 ≤ 2` lần và `0` lần lên `V2`. |
| **17** (Từ chối mic → Không mic) | `[TĐ]` + `[NG]` | Chọn `Không mic` (từ chối quyền mic): gửi chữ thì thầm (`≤ 60` ký tự) cạnh lính (`1 ô`) và sau tường đá; gửi 4 loại Ping trong `16 ô` thoáng vs qua tường đá. | Chơi hết lát cắt bình thường; chữ thì thầm tầm `2 ô` (bị tường đá cản), cạnh lính hiện `"…"` như `V1` (`1000 + 50×n` ms, hồi `1500 ms`); Ping bị tường đá chặn báo `"Tường đá chặn ping!"`, chỗ thoáng hiện tối đa `16 ô` (`V0`, hồi `2000 ms`). |
| **22** *(phần M1a)* (Pháo liền & Đuổi đêm 30) | `[TĐ]` | Trong `night30_m1`: (a) giây `35–85` (pháo liền `che = 3`), phát `V3` cạnh `g_m1_san`; (b) ngoài pháo (`0–30 s`), phát `V3` từ mái `(16,9)` hoặc `V2` ở khoảng cách `≤ 3 ô` tới `g_m1_san` *(trên `levelsM1.ts`, `mai_thap` rộng 3 cột `_` nên ô sân gần `(16,9)` nhất là `(20,9)` cách `4 ô`)*. *(Vế nghe nhau 10 ô giữa 2 người kiểm ở T-011).* | (a) Ngọn đèn trạng thái 4 (`"Pháo liền — nói được"`), `g_m1_san` không phản ứng; (b) `g_m1_san` chạy `85 px/s` tới ô sân gần người nói nhất trong `5000 ms`, không lên mái bắt được, `canhGiac` giữ nguyên. |
| **24** (Tắt mic `M`, đuôi 1 s & khóa giai đoạn) | `[TĐ]` | Đang giữ `V2`, bấm `M` tắt mic; thử bật lại trong cùng giai đoạn; chuyển sang giai đoạn sau và bật lại. | Mức `V2` giữ thêm đúng `1000 ms` (`muteTailMs`) rồi về `V0`; khóa Không mic (`mutedUntilPhaseEnd = true`) suốt giai đoạn đó; sang giai đoạn tiếp theo mở lại được. |
| **27** (Bộ tự động sim + mock mic + debug hook) | `[TĐ]` | Chạy `npm run sim:test` và suite Playwright/Puppeteer với bộ WAV giả + `window.__VNGT_DEBUG__`. | Toàn bộ ca tự động trong danh sách (`10, 11, 12, 13, 15, 16, 22[M1a], 24, 30–36`) đạt `100%`, `replay().matches === true`. |
| **28** (Build sạch & tài sản) | `[TĐ]` | Chạy `npm run build` và kiểm tra runtime trình duyệt (`console`, `network`). | `tsc && vite build` exit `0`; `0` console warn/error, `0` HTTP `404`. |
| **29** *(phần M1a)* (H3 luật im, Nghe lỏm, Thư thả) | `[TĐ]` | (a) H3 nói `V2`/`V3` khi `cai_hua_h3` trong tầm nghe → phạt `+15 / +25` (hồi `5 s`), lật phiếu `2 s`; (b) `eavesdropMeter` tăng đúng `(4, 10, 20)/s` & `+20` Trò chuyện gần `3 ô`, `> 50` hiện `"xột xoạt"`, đạt `100` → `lo_ke_hoach` tịch thu `1` đồ cấm ưu tiên công cụ (bỏ `banh_tet`), `canhGiac +0`; (c) bật **Thư thả** (`earsOn = false`) → nói `V3` cạnh lính không phản ứng, nhưng chạy `N2` / dũa `N3` lính vẫn nghe. | Tất cả nhánh (a), (b), (c) khớp chính xác GDD §5.3, §5.8.6, §5.8.14 #14; phần Phòng chờ mạng + kênh ngoài lề kiểm tiếp ở T-009. |
| **30** (`"Tản ra!"` — 4 nhánh a–d) | `[TĐ]` | Sau 1 lần Đi xem vì giọng không thấy gì: (a) Tí & Út cách `1,8 ô` ở sân ngoài che; (b) cách `2,3 ô`; (c) Tí sát `2` tù nền, không nhân vật chính nào khác trong `2 ô`; (d) lặp lại (a) trong giờ cơm hoặc lò rèn giờ búa. | (a) Quát `"Tản ra!"` + đứng canh `10 000 ms`; (b), (c), (d) không quát. |
| **31** (Mồi bằng giọng & hồi 20 s) | `[TĐ]` | (a) Phát `V3` lần 2 cạnh `g_k3_vp` (gác đứng); (b) phát `V3` lần 2 cạnh `guard_patrol` → Đi xem không thấy gì → về lộ trình → phát `V3` lại trong `< 20 000 ms`; (c) trong `20 s` hồi đó Tí bấm `Q` huýt sáo trong `6 ô`. | (a) Quát `"Im!"`, quay `1500 ms`, **không rời chỗ**; (b) trong `20 s` hồi chỉ `"!"` + quay mặt, không Đi xem; (c) Tí huýt sáo vẫn kéo được lính đó đi xem. |
| **32** (Luật tùy chọn & `MetricsLog`) | `[TĐ]` | (a) Kiểm `VOICE_PARAMS.rules` mặc định đều `false`; (b) bật `disperseIsOrder = true` → đứng `< 2 ô` quá `3000 ms` sau `"Tản ra!"`; (c) bật `watchSpeaker = true` → Đi xem không thấy gì, di chuyển quanh lính trong `10 000 ms`. | (b) `+15` Nghi ngờ (1 lần/quát), `canhGiac +0`; (c) lính đứng canh `10 000 ms` với nón xoay bám người nói; `getMetrics()` đủ `6` loại sự kiện (`voice_investigate_start/end`, `disperse_shout`, `disperse_hold_end`, `forbidden_action_start`, `voice_level_sample`). |
| **33** (Trần an toàn theo bối cảnh) | `[TĐ]` | Kiểm ở: (a) `rollcall_morning` (nói `V2`); (b) `night30_m1` pháo liền `35–85 s` (nói `V3` cạnh lính); (c) mọi pha khác với config mặc định. | (a) `safeRaw = 1` bất kể khoảng cách, `V2` → `tetRed` + `"Im!"` `+15`; (b) `safeRaw = safeShown = 3`, nhãn `"Pháo liền — nói được"`, không đỏ; (c) `safeShown <= 2`. |
| **34** (Hồi quay mặt 8 s & khóe mắt gác đứng a–e) | `[TĐ]` + `[NG]` | (a) Hai Lò ở hành lang VP `10:00–11:00`, cách `g_k3_vp` `1 ô`, thì thầm liên tục `20 s`; (b) lặp lại (a), khi `g_k3_vp` đang quay về Hai Lò, Tí chui ô thoáng VP; (c) đặt `herb_pot` che nhìn rồi Tí chui; (d) trong hồi `8 s`, Tí huýt sáo trong `6 ô`; (e) không ai nói, nón `g_k3_vp` quay xa ô thoáng, Tí chui. | (a) Quay mặt tối đa `3` lần, cách nhau `≥ 9500 ms`; (b) & (e) Tí bị thấy sau `300 ms` (`+30` bắt quả tang); (c) Tí chui không bị thấy; (d) gác vẫn rời chỗ/quay vì huýt sáo; vòng chấm `2 ô` quanh `guardPoint` hiện rõ và chuyển nét đứt khi bị che/rời chỗ. |
| **35** (Trao qua song sắt C1) | `[TĐ]` | Tí & Út đứng 2 bên song `=`/`i` (`≤ 8 px` mép song, tâm–tâm `≤ 32 px`): trao `file`, trao `whetstone` (nặng), trao khi túi đầy, thả `E` giữa chừng, trao đồ cấm trước mặt lính tuần. | `file` chuyển sau `1500 ms` (`N1`); `whetstone` bị từ chối; túi đầy báo `"Túi đầy"`; thả `E` hủy & giữ nguyên đồ; lính thấy trao đồ cấm → `+30` Nghi ngờ + ngắt. |
| **36** (Đêm M1 a–e) | `[TĐ]` | (a) Kết thúc ngày 28 với `file` ở `stash_nam`; (b) không còn `file` nào → vào đêm dùng `file_dull` chỉ dũa trong `35–85 s`; (c) vào đêm với `canhGiac = 0` vs `1`; (d) Út đứng trên mái suốt `90 s`, chỉ dũa trong pháo; (e) `H3 = a` với `h3Confessor = 'ut_ren'`. | (a) Giây 0 `file` ở túi Út; (b) `file_dull` `40 000 ms` vẫn `'success'` nếu Hai Lò nhấc kịp; (c) `0` → 2 lính (`g_m1_san`, `g_m1_hl`), `1` → thêm `g_m1_t1` giây 0 + banner cảnh báo; (d) không lính nào thấy Út; (e) `0–35 s` Út ở hầm & `g_m1_hl` ở `(9,14)`, giây `35` Út ra mái `(16,9)` & `g_m1_hl` về `(9,15)`. |

---

## 4. Cổng vui M1a (`design-critic` chấm người thật)

> Báo cáo xuất ra: `studio/reviews/vuot-nguc-giao-thua-M1a.md`.  
> Thực hiện **sau khi** `docs/qa/T-008.md` đạt toàn bộ bảng §3.

### 4.1. Thiết lập buổi chơi thử M1a
- **Số người thử:** tối thiểu **3 người chơi đơn** độc lập (chưa từng chơi bản nội bộ; ít nhất 1 người thử qua bản có micro bật `MicMeter` bậc B để kiểm tiêu chí `(e)`).
- **Thời lượng mỗi lượt:** 1 lượt trọn ngày 28 + đêm 30 rút gọn + `"Sự thật"` mini (~9–12 phút), có quan sát màn hình/âm thanh và phỏng vấn 5 phút ngay sau màn `"Sự thật"`.
- **Ghi chú bối cảnh cho `design-critic` (từ GDD §13):** trong lát cắt M1a, P3, P4, W3 chỉ hiện trạng thái ở `"Sự thật"` mini (chưa tác động lên K4 vì K4 ở M2). Khi chấm `(a)`, critic xét động lực chơi tiếp từ mạch truyện, cơ chế ngày–đêm và sự tò mò về ngày 29/đêm 30, không tính việc thiếu K4 là lỗi.

### 4.2. Bảng đánh giá 4 tiêu chí vui `(a), (c), (d), (e)`

| Mã | Tiêu chí (GDD §13) | Cách quan sát & Câu hỏi kiểm chứng | Ngưỡng ĐẠT cổng M1a | Hành động nếu TRƯỢT |
|---|---|---|---|---|
| **(a)** | **Người chơi đơn muốn chơi tiếp ngày 29** *(Cổng chặn cứng)* | Cuối màn `"Sự thật"` mini hỏi trước khi kết thúc buổi: *"Nếu ngay lúc này có nút Chơi tiếp ngày 29, bạn bấm hay tắt game? Vì sao?"* + quan sát có chủ động thử đọc manh mối / đối chiếu `Sự thật` không. | **≥ 2/3 người thử** trả lời rõ ràng muốn chơi tiếp ngày 29 (tò mò kẻ chỉ điểm / muốn thử lại đường khác / muốn biết kết cục Hai Lò). | **CHẶN M1b.** Dừng chuyển sang T-009/T-011; `game-designer` sửa nhịp ngày 28, phản hồi P3/P4/W3 hoặc phần thưởng tò mò rồi thử lại. |
| **(c)** | **≥ 1 khoảnh khắc "à ra thế" từ gõ tường** | Quan sát phản ứng khi giải W3 (`20:00` góc gõ buồng nam) hoặc lúc Ông Cả gõ manh mối bước chân / dùng bảng 12 từ: có thốt lên / gật gù / nối được thông tin nhịp bước chân với Tư Kéo hay giờ đổi gác không. | **≥ 2/3 người thử** có ít nhất 1 khoảnh khắc nhận ra ý nghĩa từ tiếng gõ tường (tự giải thích lại được manh mối/lệnh gõ mà không cần giải thích hộ). | Không chặn M1b nhưng ghi lỗi thiết kế P2 trước M2: chỉnh lại gợi ý trực quan bàn gõ hoặc nhịp giới thiệu từ ở W3/W2. |
| **(d)** | **Người cầm Hai Lò thấy nặng lòng** | Cho ít nhất 2 lượt người thử cầm Hai Lò (hoặc tự gặp cảnh riêng `17:30` không nhạc, nhắc vợ con, chọn Khai/Im lặng rồi xem hậu quả ở `"Sự thật"`). Hỏi: *"Lúc 17:30 ở văn phòng bạn cảm thấy thế nào và vì sao chọn vậy?"* | **≥ 2/3 người** cầm Hai Lò diễn tả được sự lưỡng lự / day dứt / nặng lòng (không coi đó là nút bấm cơ học vô cảm), và cân nhắc thật giữa `H3 = a` vs `c`. | Chỉnh lại nhịp im lặng `25 s` / dẫn nhập trước cảnh riêng / hậu quả `H3 = a` trong đêm M1 trước khi vào M2. |
| **(e)** | **≥ 1 lần tự hạ giọng không cần nhắc** *(Mic bậc B)* | Với người chơi bật mic bậc B (ngồi có đèn dầu `safeCeiling`, vùng lò rèn `che −2`, điểm danh im lặng): đếm số lần người chơi tự hạ giọng (hoặc nín im / chuyển sang thì thầm) khi thấy đèn dầu lên `maiGold`/`tetRed`, thấy lính tuần tới gần hoặc nghe kẻng điểm danh mà quan sát viên **không** nhắc. | **≥ 1 lần tự hạ giọng không cần nhắc** mỗi lượt có bật mic bậc B, và người chơi giải thích đúng đèn dầu / vòng trần báo gì. | Áp dụng tuần tự quy tắc GDD §13: (1) tăng rõ phản hồi đèn dầu / âm báo nhắc nhẹ, (2) rà lại ngưỡng `W/N` và vùng che tiếng trước khi vào M1b/T-012. |

---

## 5. Điều kiện bàn giao T-008
1. `qa-tester` hoàn thành `docs/qa/T-008.md` ghi rõ bằng chứng `[TĐ]` (`npm run sim:test`, `npm run build`, kết quả mock mic & Playwright) và `[NG]` (ảnh chụp & phiên chạy tay) cho **toàn bộ 25 mã tiêu chí** ở §3.
2. `design-critic` hoàn thành `studio/reviews/vuot-nguc-giao-thua-M1a.md` chấm rõ **ĐẠT / KHÔNG ĐẠT** từng mục `(a), (c), (d), (e)` và kết luận mở khóa **M1b (T-009 → T-011 → T-012)**.
