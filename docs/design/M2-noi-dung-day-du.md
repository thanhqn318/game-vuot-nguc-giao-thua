# Spec M2 — Nội dung đầy đủ: Chu kỳ 4 ngày, K1–K4, 10 Câu đố, Hội ý, 4 Kết cục & Online 3–4 người

> Người viết: `game-designer` · Ngày: 2026-12-03  
> Nguồn đối chiếu: `docs/GDD.md` v1.5 (§4–§8, §11, §13–§14) · `docs/story.md` (§2–§13) · `docs/TECH.md` (§3, §6–§7, §12) · `src/sim/types.ts`, `src/sim/state.ts`, `src/data/schedule.ts`, `src/data/puzzles.ts`, `src/data/enemies.ts`, `src/data/suspicion.ts`, `src/data/night30.ts`.  
> Phụ trách thực thi: `level-designer` · `narrative-writer` · `pixel-artist` · `sound-designer` · `gameplay-programmer` · `tech-lead` · Kiểm thử: `qa-tester` (`T-M2`).  
> Ràng buộc: **KHÔNG làm gãy mode `m1` (`isM1: true`, `levelId: 'm1'`)** để giữ nguyên toàn bộ bộ kiểm thử/replay M1a–M1b (`npm run sim:test`, `docs/qa/replays/*.json`).

---

## 1. Kiến trúc Chế độ `full` vs `m1` & Tách dữ liệu

### 1.1. Hai chế độ vận hành trong cùng lõi `src/sim/`
| Thuộc tính | Mode `m1` (`isM1: true`, giữ nguyên) | Mode `full` (`isM1: false`, M2) |
|---|---|---|
| `levelId` | `'m1'` (K1–K3 trừ trạm xá) | `'full'` (liên thông 4 khu K1–K4) |
| Khởi đầu | Ngày 28, `5:30`, `m1Start.ts` | Ngày 27, `5:30` (sau thẻ mở đầu & cảnh giải vào lao) |
| Nhân vật chơi được | Solo: Tí, Hai Lò, Út (Khải AI). Online 2 người: Út + Tí | Solo: chọn 1 trong 4 (kể cả Khải). Online: 2–4 người |
| Kẻ chỉ điểm | Cố định `tu_keo` | Chọn ngẫu nhiên có seed trong `{tu_keo, do_luong, nam_cuoi}` |
| Đêm 28–29 | Không có; hết tối 28 sang `night30_m1` | Có `night` (tối đa 60 s, Đường A; Đường B nếu chưa cắt) |
| Đêm 30 | `night30_m1` (90 s, 2 tràng lẻ, K1) | `night30` đầy đủ (21:00 → 0:15, 17 tràng lẻ, K1–K4) |
| Kết thúc | `'success' \| 'alarm' \| 'timeout'` + Sự thật mini | 4 kết thúc `KT5 \| KT4 \| KT1 \| KT2` + Sự thật đầy đủ |

### 1.2. Đề xuất mở dấu chờ chủ dự án quyết (`GDD §12`, `§14.4`)
Các cơ chế sau được đánh dấu `[Đề xuất cắt — chờ chủ dự án]`. Spec mô tả đầy đủ cổng cờ dữ liệu (`FEATURE_FLAGS` trong `src/data/schedule.ts` hoặc `m2Config.ts`) để bật/tắt không sửa logic cốt lõi:
- `enableNightPathB`: Đường đêm B của Út (mở khóa buồng nữ → leo mái → song buồng nam) ở đêm 28–29. Mặc định `false` nếu cắt, `true` nếu giữ. (Đêm 30 **luôn** giữ đường mái của Út.)
- `enableMarketFenceHole`: Lỗ rào phía chợ ở góc sân sau K4 (dự phòng Tí đưa thư đêm 30 + tìm thúng thiếu P5). Nếu cắt (`false`): thư cho mạ chỉ gửi ở buổi thăm ngày 28; thúng luôn tới nhưng thiếu P5 thì không đánh dấu W4 và rời sớm `0:14`.
- `enableMobileOnlineClient`: Điện thoại làm máy khách online ở M2 (chỉ bật nếu chủ dự án giữ).

---

## 2. Chu kỳ 4 ngày đầy đủ (Ngày 27, 28, 29 & Đêm 30)

### 2.1. Đồng hồ & Giai đoạn ngày 27–29 (`485 s/ngày`)
Mỗi ngày 27, 28, 29 dùng chung cấu trúc 7 giai đoạn ban ngày (`DAY_SCHEDULE`) + 1 giai đoạn đêm (`night` ở ngày 28–29):

| `PhaseId` | Giờ truyện | Thời gian thực | `secPerHour` | Hợp lệ | Quy tắc đặc biệt |
|---|---|---|---|---|---|
| `rollcall_morning` | `5:30–6:00` | `4 s` *(Ngày 27: `20 s` hướng dẫn)* | `8` *(Ngày 27: `40`)* | Khu hiện tại theo lịch | **Phải im** (`V2 +15`, `V3 +25`). Báo trước `15 s` (trừ sáng 27 lúc mở game). `5:30`: trừ Nghi ngờ mỗi người `−25` (Khải `−15`), trừ Nghe lỏm `−10`, trừ Cảnh giác `−1` nếu hôm qua không tăng. |
| `work_morning` | `6:00–11:00` | `140 s` | `28` | Khu được phân bảng 2.2 | Ngày 27: `7:00` Ông Cả thì thầm (lần đầu). Ngày 28: `9:00–10:00` Buổi thăm (≤ `15 s`/người). Mọi ngày `10:00–11:00`: Hai Lò hợp lệ ở `hanh_lang_vp`; ngày 28–29 thư ký vắng `10:00–11:00`. |
| `meal` | `11:00–12:00` | `45 s` | `45` | `nha_an`, `san_trong` | Nhà ăn che tiếng `−1`. Trò chuyện cặp (1 lần/ngày/người). Ngày 27 `11:00`: **H1**. Ngày 28 `11:00`: Manh mối 1 dưới bát. Ngày 29 `11:00`: Dấu hiệu 1 nếu `bep_khai`. |
| `work_afternoon` | `12:00–17:00` | `140 s` | `28` | Khu được phân bảng 2.2 | `12:00–14:00`: **Giờ búa** (lò rèn che `−2`, rèn R3 không bị bắt quả tang). `14:00–15:00` ngày 28–29: Giờ khám trạm xá (1 người/ngày). Ngày 27 `14:00`: Ông Cả bị giải xuống hầm (công khai). Ngày 29 `12:00+`: Dấu hiệu 2 nếu `bep_khai`. |
| `rollcall_afternoon` | `17:00–17:30` | `6 s` | `12` | Khu tiếp theo/quy định | **Phải im**. Báo trước `15 s`; đèn khám hiện trước `60 s` thực. Khám: người Nghi ngờ cao nhất `≥ 30` (hòa: tất cả) + người bị kẻ chỉ điểm thấy mang đồ cấm trong ngày. Đồ cấm tịch thu (`+30`), `banh_tet` qua được. |
| `bath` | `17:30–18:30` | `26 s` | `26` | `san_trong` (nam + nữ) | Lấy `clothesline`. Ngày 28 `17:30`: Cảnh riêng Hai Lò (`25 s` trên máy chủ sở hữu `hai_lo`, đồng hồ thế giới không dừng hoặc khóa riêng nhân vật theo GDD §5.9.4; người khác thấy banner `25 s`). |
| `evening` | `18:30–21:00` | `64 s` | `25.6` | Buồng của mình (`buong_nam` / `buong_nu`) | Trò chuyện cặp, gõ tường, ghép đồ, viết thư/R5. Ngày 27: W1, W2, Hai Lò dạy gõ. Ngày 28: `19:00` Khám buồng lớn + **H3**, `20:00` **W3**. Ngày 29: `19:00` Đối chất, `21:00` Bảng kế hoạch tổng kết mảnh còn thiếu. |
| `night` *(28, 29)* | `21:00–4:30` | Tối đa `60 s` | `450 / 60 = 8` (`7.5` phút/s thực) | **Không đâu** ngoài buồng | **Ngày 27 khóa** (hết `evening` 27 nhảy sang `5:30` ngày 28). Ngày 28–29: tầm nghe lính `×1.5`, rọi đèn cửa buồng `3000 ms`, Đường A (`ti_sao` chui `vent_nam` → `san_sau` → cửa sổ `tram_xa`). Kết thúc sớm khi mọi nhân vật đã ở trong buồng và bấm Đợi (`T`). Không kịp về buồng lúc hết `60 s` → phạt vắng điểm danh sáng (`+50` Nghi ngờ, `+1` Cảnh giác). |
| `day30_montage` | Ngày 30 | `40 s` | — | Không điều khiển | 4 dòng chữ chạy (`6–8 s`/dòng, `story.md §7.4`) + câu đối giấy ở cổng (nếu `chiDiemId !== 'do_luong'` hoặc `!flags.chi_diem_lo`). Kiểm tra `file` → nếu mất hết, gán `file_dull` cho Út (`45 000 ms`) + ghi nhận bảng kế hoạch. |

### 2.2. Phân khu lao động đầy đủ (`DAY_LABOR_ZONES`, GDD §5.2.1)
| Nhân vật | Ngày 27 Sáng / Chiều | Ngày 28 Sáng / Chiều | Ngày 29 Sáng / Chiều |
|---|---|---|---|
| `ti_sao` | `xuong` / `san_trong` | `san_trong` / `xuong` | `xuong` / `san_trong` |
| `hai_lo` | `xuong` / `bep` | `bep` / `bep` | `bep` / `bep` |
| `thay_khai` | `xuong` / `san_trong` | `hanh_lang_vp` / `hanh_lang_vp` | `hanh_lang_vp` / `xuong` |
| `ut_ren` | `xuong` / `xuong` | `xuong` / `xuong` | `xuong` / `xuong` |

- **Ván 2 người online (GDD §5.2.1):** Hai nhân vật do 2 người chơi cầm ban đầu **chung khu cả 2 buổi** trong mỗi ngày, chọn theo thứ tự ưu tiên `xuong > bep > san_trong > hanh_lang_vp` (từ 2 khu gốc của hai nhân vật ở buổi đó). Khu gốc ban đầu vẫn hợp lệ.
- **Ván 3–4 người online:** Dùng **nguyên bảng trên** (không ghép khu chung như ván 2 người).
- **Ngoại lệ hợp lệ có giờ:** `hai_lo` tại `hanh_lang_vp` `10:00–11:00` ngày 27–29; nhân vật có giấy khám bệnh tại `tram_xa` `14:00–15:00` ngày 28–29; nhân vật được chọn đi `phong_tham` `9:00–10:00` ngày 28 (tối đa 15 s/người).

### 2.3. Mốc dừng phím Đợi (`T` — `WAIT_STOPS_BY_DAY`, phút từ 0:00)
- **Ngày 27:** `[360 (6:00), 420 (7:00 Ông Cả), 600 (10:00 trà VP), 660 (11:00 H1/cơm), 720 (12:00 giờ búa), 840 (14:00 Ông Cả xuống hầm), 1020 (17:00 điểm danh), 1050 (17:30 tắm), 1110 (18:30 tối/W1/W2), 1260 (21:00 sang ngày 28)]`.
- **Ngày 28:** Giữ nguyên `M1_WAIT_STOPS` (`[360, 540, 600, 660, 720, 840, 1020, 1050, 1110, 1140, 1200, 1260]`), nhưng `1260` chuyển sang `night` (tối đa 60 s) thay vì `night30_m1`.
- **Ngày 29:** `[360 (6:00 W4), 600 (10:00 VP trống), 660 (11:00 cơm/dấu hiệu 1), 720 (12:00 giờ búa/dấu hiệu 2), 840 (14:00 khám trạm xá), 1020 (17:00 điểm danh), 1050 (17:30 tắm), 1110 (18:30 tối), 1140 (19:00 đối chất), 1260 (21:00 tổng kết & đêm 29)]`.
- **Luật chặn Đợi:** Không tua qua ranh giới `rollcall_morning` / `rollcall_afternoon` chưa xử lý, không tua khi đang có cảnh truyện / Hội ý / `haiLoPrivate.modalOpen` / đang dũa hoặc đang di chuyển giữ nút. Online: cần `100%` người chơi bấm `Sẵn sàng`; AI luôn `Sẵn sàng`.

---

## 3. Đêm 30 đầy đủ (`night30`, `21:00 → 0:15`, giữ riêng `night30_m1`)

### 3.1. Dòng thời gian & Tất cả 17 chùm pháo lẻ (GDD §6.3)
- **Đầu đêm 30 (`21:00`):**
  - `canhGiac = min(canhGiac, 1)`. Nếu `canhGiac === 1`: sinh thêm `T1` từ giây 0 (`R_T1_dem30`), tốc `+10%`, hiện banner 4 s *"Cảnh giác 1 — dũa lệch nhịp pháo một lần là lộ."*
  - Vị trí đầu đêm: `ut_ren` ở `buong_nu` (phải tự mở khóa cửa sắt `buong_nu` mất `8000 ms`, tiếng `N1`, rồi leo mái qua `buong_nam`), `ti_sao`, `hai_lo`, `thay_khai` ở `buong_nam`. (Khác với M1a đặt sẵn Út trên mái.)
  - Song sắt cửa sổ `buong_nam`: **2 thanh** (`night30BarsCut` mục tiêu `= 2`), mỗi thanh dũa `30 000 ms` cộng dồn (`file`) hoặc **`45 000 ms`** (`file_dull`), tiếng `N3` (10 ô). Hai Lò nhấc mỗi thanh `3000 ms` (`N1`); phải nhấc đủ 2 thanh mới đổi ô cửa sổ thành lối đi `'.'`, mỗi người chui/bước qua `1000 ms` (`N1`).

| Giai đoạn Đêm 30 | Giờ truyện | Thời gian thực | Tốc đồng hồ | Mức che tiếng | Diễn biến chính xác |
|---|---|---|---|---|---|
| **Pha 1: Pháo lẻ** | `21:00–23:50` | `340 s` *(tick `0..6799`)* | `2 s` thực / `1 phút` truyện | Mặc định `0`; `1` trong tràng pháo | **17 chùm pháo lẻ:** chùm thứ `n` (`n = 0..16`) nổ từ giây `12 + 20*n` đến `16 + 20*n` (`4 s` thực = `2 phút` truyện). Cảnh báo diêm xòe (`sfx-match` + thanh sáng) báo trước `2 s` tại giây `10 + 20*n`. Chi tiết giờ truyện 17 chùm: `21:06, 21:16, 21:26, 21:36, 21:46, 21:56, 22:06, 22:16, 22:26, 22:36, 22:46, 22:56, 23:06, 23:16, 23:26, 23:36, 23:46` (tràng cuối tắt đúng `23:48`). Tổng che pháo lẻ = `17 × 4 = 68 s`.<br>- `23:00` (giây `240`): **Cai Hứa** bắt đầu tuần K4/sân trong/xưởng (vòng `90 s`).<br>- `23:40` (giây `320`): Nếu `lo_ke_hoach && !chi_diem_lo`, kẻ chỉ điểm báo → thêm +1 lính tuần bãi lạch. |
| **Pha 2: Cúng Giao thừa** | `23:50–23:55` | `10 s` *(340–350 s)* | `2 s/phút` | `0` | Khóa toàn bộ input di chuyển/tương tác. HUD hiện `"Lặng."`, tiếng chuông chùa xa. Mic vẫn mở (giờ ngủ ×1.5). |
| **H5 (điều kiện)** | `23:55` | Dừng đồng hồ | `0` | `0` | Kích hoạt **chỉ khi** có nhân vật chưa vào trong bán kính `3 ô` quanh cửa sổ `buong_nam` (trong hoặc ngoài song) và chưa bị bắt. (Xem §6.3.) |
| **Pha 3: Chờ Giao thừa** | `23:55–0:00` | `10 s` *(350–360 s)* | `2 s/phút` | `0` | **Không có pháo**, giờ ngủ (tầm nghe lính ×1.5). |
| **Pha 4: Pháo nổ liền** | `0:00–0:10` | `150 s` *(360–510 s)* | `15 s` thực / `1 phút` truyện | **`3`** (toàn bản đồ) | Cảnh báo diêm xòe báo trước `2 s` tại giây `358`. Dũa `N3` che hoàn toàn; lính **không nghe bất kỳ mức giọng V1–V3 nào**; `safeRaw = safeShown = 3` (nhãn *"Pháo liền — nói được"*). Tầm nghe giữa người chơi mở rộng `20 ô` (`> 3 ô`: V1 `−24 dB`, V2 `−12 dB`, V3 `0 dB`).<br>- `0:00`: Nếu `bep_khai && !bep_thu_nhan`, Cai Hứa đứng phục kích ở chân tường biển.<br>- `0:05` (giây `435`): Nếu `!chi_diem_lo && !lo_ke_hoach`, kẻ chỉ điểm la lên ở sân → thêm +1 lính tuần bãi lạch. |
| **Pha 5: Pháo thưa & Rút ra biển** | `0:10–0:15` | `75 s` *(510–585 s)* | `15 s/phút` | **`1` cho giọng** *(KHÔNG che N3 dũa song)* | Pháo thưa hạ giọng `−1` tại chỗ người nói (GDD §5.8.5), nhưng **không che `N3` dũa sắt** (dũa lúc này tính là ngoài tiếng che > 300 ms). Nhóm xuống bãi lạch dưới đèn pha, lên thúng (`2000 ms`). Đúng **`0:15` (giây `585`)**, thúng rời bến và xét kết cục. |

### 3.2. Đường thoát K4 & Cơ chế Báo động
- **Dũa ngoài tiếng che:** Thanh tiến độ khựng + nháy đỏ. Ân hạn `300 ms`; vượt `300 ms` → `canhGiac +1` (hồi `20 000 ms` cho lần lỗi kế tiếp), lính tuần gần nhất đi xem cửa sổ `buong_nam`.
- **Báo động (`canhGiac` chạm `2`):**
  - Kẻng báo động vang (`sfx-gong_alarm`), thêm đủ lính bãi lạch (`T2`).
  - Đồng hồ nhảy ngay tới **`0:14`** và đếm ngược **`60 s` thực** rồi thúng rời (`0:15`).
  - **Chủ ý thiết kế (GDD §6.3, §14.9c):** Nếu báo động trước `0:00`, nhóm chưa thể tới thúng trong `60 s` → `so_nguoi_len_thung === 0` → **KT4 ("Tường đá")**. Nếu báo động sau `0:00`, người đã ra K4 vẫn kịp chạy tới thúng trong `60 s` để đạt **KT2**.
- **Hai đường thoát qua K4 (chọn bằng hành động đi, đặt cờ `duong_ra` theo người đầu tiên qua ngưỡng ra):**
  1. **Đường mái (`duong_ra = 'mai'`):**
     - Từ sân trong vào cửa xưởng khóa bằng `workshop_key` (`1000 ms`, `N1`) → leo thang trong xưởng (`1500 ms`, `N1`) → mái xưởng → tường biển (`K4`).
     - Gắn `grapple` lên mép tường biển (`2000 ms`, `N1`, **chỉ người cầm `grapple`** gắn được) → từng người tụt dây xuống bãi lạch (`3000 ms`, `N1`).
     - **Bẫy phục kích KT5:** Nếu `bep_khai && !bep_thu_nhan`, nhân vật đầu tiên tụt dây tới chân tường biển kích hoạt phục kích Cai Hứa → bắt cả nhóm ngay lập tức → **KT5**.
  2. **Đường cổng phụ (`duong_ra = 'cong_phu'`):**
     - Từ sân trong / sân sau tới cổng phụ K4 gặp **Bảy Thận**.
     - Điều kiện qua: `flags.giup_bay_than === true` **và** người đứng trước cổng (Khải hoặc bất kỳ ai) cầm `fake_pass`. Tương tác trình giấy (`3000 ms`, `N0`): Bảy Thận ngoảnh mặt ra biển `8000 ms`, cổng phụ mở cho cả nhóm đi qua ra bãi lạch (không cần dây móc, không chạm Cai Hứa nếu không đi mái).
     - Nếu thiếu `giup_bay_than` hoặc `fake_pass`: cổng phụ khóa cứng, Bảy Thận coi như lính tuần/gác đêm (thấy người → bắt).
- **Tìm thúng trên bãi lạch K4:**
  - Có `6` gốc cây quanh miếu nhỏ. Nếu đã giải **W4**, gốc cây đúng (*phi lao cụt ngọn thứ 3 tính từ miếu, phía khuất đèn pha*) hiện vòng sáng đánh dấu trên bản đồ & thế giới; tương tác `2000 ms` để lên thúng (`so_nguoi_len_thung++`).
  - Nếu **chưa giải W4**: không có đánh dấu; người chơi phải kiểm tra từng trong `6` gốc cây (`1000 ms` kiểm tra; 5 gốc sai hiện *"Chỉ có cát và vỏ ốc."*).
  - *Nếu giữ `enableMarketFenceHole` (chưa cắt):* Tí còn có thể chui lỗ rào góc sân sau ra chợ đưa thư cho mạ (đi vòng `60 s`, tắt điều khiển Tí 60 s rồi Tí tự quay về rìa bãi lạch K4 với cờ `nho_gui_tin = true`), hoặc tìm manh mối thúng nếu lỡ P5. Nếu cắt theo đề xuất: thúng luôn có sẵn ở bãi lạch nhưng thiếu P5 thì không có W4 và thúng rời sớm ở `0:14`.

---

## 4. Bản đồ K1–K4 & Toàn bộ Hệ thống Địch / Nghi phạm

### 4.1. Bố cục liên thông 4 khu (`GDD §7.1`, `§6.2`)
| Khu | Kích thước ô | Phòng / Điểm chính | Lịch dùng | Kết nối quan trọng |
|---|---|---|---|---|
| **K1** | `60 × 34` | Buồng nam (`buong_nam`, chỗ giấu 4 ô), hành lang buồng, sân trong, sân sau, hầm biệt giam (2 ô cạnh nhau: Ông Cả + người bị giam), phòng thăm cổng chính, bảng tin sân trong | Ngày 27–30 & Đêm 30 | Tường buồng nam ↔ hầm biệt giam dày **đúng 1 ô** tại góc gõ. Ô thoáng `vent_nam` (12 px) từ buồng nam → sân sau. Cửa sổ song buồng nam → mái thấp. |
| **K2** | `60 × 34` | Xưởng rèn (lò rèn, bàn rèn, đống sắt, kho xưởng có ô thoáng `12 px`), nhà ăn (cửa rộng ↔ xưởng `≤ 12 ô`), buồng nữ (chỗ giấu 2 ô) | Ngày 27–30 | Xưởng ↔ nhà ăn rộng `≤ 12 ô` để ván 2 người nghe nhau. Cửa sổ/mái buồng nữ nối mái buồng nam. |
| **K3** | `45 × 34` | Bếp, kho bếp, hành lang VP, văn phòng (3 tủ khóa + móc chìa + bàn thư ký), trạm xá (giường, tủ thuốc) | Ngày 27–29 *(đêm 30 khóa)* | Bếp ↔ nhà ăn qua ô phát cơm song sắt (trao qua song được). Ô thoáng `12 px` trên cửa văn phòng (`vent_vp`). |
| **K4** | `90 × 34` | Thang trong xưởng, mái xưởng, tường biển, tháp canh + đèn pha, bãi lạch (miếu nhỏ + 6 gốc cây), cổng phụ *(lỗ rào chợ nếu bật)* | Đêm 30 | Thang xưởng khóa từ trong, mở bằng `workshop_key`. Cổng phụ nối từ sân sau ra bãi lạch. |

### 4.2. Số lượng địch mặc định (`canh_giac = 0`) theo Ngày & Khu
*(Tất cả chỉ số tốc độ, nón nhìn, hồ sơ tai lấy từ `ENEMY_STATS` và `EARS` trong `src/data/enemies.ts` — Bảng người nghe duy nhất GDD §5.1.)*

| Khu | Ngày 27 | Ngày 28 | Ngày 29 | Đêm 30 |
|---|---|---|---|---|
| **K1** | `g_k1_san` (`guard_patrol`), `g_k1_hl` (`guard_post`) | + `bay_than` (tuần sân), + `g_k1_tham` (`guard_post`, `9:00–10:00`) | Như 28 (+ điểm dừng chân tường biển cho tuần sân sau nếu `bep_khai` từ `12:00`) | `g_k1_san` (`guard_patrol`), `g_k1_hl` (`guard_post`) |
| **K2** | `g_k2_xuong` (`guard_patrol`), `g_k2_kho` (`guard_post`), `g_k2_ren` (`guard_post`) | Như 27 | Như 27 | `g_k2_dem` (`guard_patrol` vòng ngoài xưởng) |
| **K3** | `g_k3_vp` (`guard_post` hành lang VP) | + `clerk_vp` (`clerk`), + `g_k3_tramxa` (`guard_post`) | + `g_k3_patrol` (`guard_patrol` hành lang K3) | Không có (cửa K3 khóa) |
| **K4** | — | — | — | `searchlight_k4`, `g_k4_tuongbien` (`guard_patrol`), `g_k4_bailach` (`guard_patrol`), `bay_than` (cổng phụ), `cai_hua` (từ `23:00`), + `g_k4_extra` (`guard_patrol` bãi lạch khi kẻ chỉ điểm báo lúc `23:40` hoặc `0:05`) |

- **Tăng cường theo Cảnh giác:**
  - `canhGiac >= 1`: thêm `T1` (`R_T1_*` theo giai đoạn hiện tại), mọi `guard_patrol` tốc `+10%`.
  - `canhGiac === 2`: thêm `T2` (`R_T2_*`), mọi `guard_patrol` tốc `+20%`, đèn pha quay `40°/s`, khám buồng mỗi tối `18:30` (tịch thu `1` đồ cấm cất gần nhất ở mỗi chỗ giấu, trừ đồ bọc `banh_tet`).

### 4.3. Chi tiết hành vi từng loại địch M2
1. **Đèn pha rọi K4 (`searchlight`):**
   - Quét góc cố định phủ bãi lạch + chân tường biển: `30°/s` (Cảnh giác 2: `40°/s`), dải chiếu `160 px` dài, góc `18°` (~`24 × 160 px`).
   - Dính đèn pha (`exposureMs >= 300 ms` trong vệt sáng, không bị tường/miếu/thân cây che): `canhGiac +1` (hồi `10 000 ms` không cộng dồn thêm lần nữa), báo riêng *"Bạn vừa làm Cảnh giác +1: Dính đèn pha"* (`4 s`), đồng thời `g_k4_bailach` (lính tuần gần nhất) chuyển sang `chase`/`investigate` chạy tới tọa độ bị chiếu.
   - Cây phi lao cụt ngọn thứ 3 (thúng thật W4) nằm trong vùng bóng khuất sau gò miếu/mô đá để đèn pha không quét trực tiếp vào người đang đứng sát gốc cây.
2. **Cai Hứa (`cai_hua`):**
   - Ngày 27–29: chỉ xuất hiện trong hoạt cảnh/H3/cảnh riêng 17:30. Áp dụng luật *"lúc phải im"* trong H3 theo bảng `EARS.cai_hua` (`V1: 1.5, V2: 4, V3: 10 ô`; `V2 +15`, `V3 +25`, không nhân `×1.5` ở H3).
   - Đêm 30 (`23:00–0:15`): đi lộ trình `R_caihua_dem30` (sân trong → xưởng → tường biển, vòng `90 s`), tốc tuần `45 px/s`, đuổi `90 px/s`, nón nhìn `96 px / 70°` + đèn bão bán kính `40 px` (phá bóng tối đêm). Nghe bảng `EARS.cai_hua`.
   - Khả năng đặc biệt: Chạm = bắt ngay; **miễn nhiễm Vật ngã** của Hai Lò (nút Q xám/báo *"Không vật được Cai Hứa"*); Khải **Ăn nói** giữ chân tối đa **`6000 ms`** (thay vì `12 000 ms`).
   - Nếu `bep_khai && !bep_thu_nhan`: từ `0:00` Cai Hứa bỏ lộ trình tuần, đứng phục kích tại điểm chân tường biển `K4` (chỉ phục kích đường mái).
3. **Thư ký (`clerk`):**
   - Đứng cố định tại bàn trong `van_phong` (`K3`) ngày 28–29, **vắng mặt lúc `10:00–11:00`** (đi họp; `tileOverrides` hoặc biến mất tạm khỏi `van_phong`).
   - Chu kỳ nhìn (`5000 ms`): `4000 ms` cúi nhìn bàn (tầm nhìn `0 px`), `1000 ms` ngẩng lên (`64 px, 90°`). Thấy người trong văn phòng = thấy ở nơi cấm (`+40` Nghi ngờ, dẫn ra `3000 ms`).
   - Tai dùng bảng `EARS.guard_post`, **không rời chỗ vì giọng** (chỉ quát *"Im! Đang biên sổ."* + hồi quay mặt `8000 ms`). Khải Ăn nói giữ chân `12 000 ms`.
4. **Bảy Thận (`bay_than`):**
   - Ngày 28–29: tuần sân trong K1 với chỉ số `guard_patrol`. Tương tác đưa `medicine` (hoặc `banh_tet` chứa `p5_note` nếu dự phòng P5) khi **không có lính khác nào có đường nhìn tới Bảy Thận hoặc người đưa**.
   - Đêm 30: đứng gác `cong_phu` K4. Nếu `giup_bay_than && cầm fake_pass` → tương tác `3000 ms` để Bảy Thận ngoảnh mặt `8000 ms` cho qua; nếu thiếu một trong hai → hoạt động như `guard_post` bắt người.
5. **3 Nghi phạm & Chọn `chi_diem_id` theo seed:**
   - Đầu ván `full`: dùng `nextRandom(state)` (mulberry32 từ `state.seed`) chọn 1 trong `['tu_keo', 'do_luong', 'nam_cuoi']` làm `state.chiDiemId`. Không gửi `chiDiemId` trong snapshot `state` qua mạng!
   - Cả 3 nghi phạm đều xuất hiện trên bản đồ (tuần nhà ăn / sân / hành lang theo giờ, tốc `40 px/s`, `72 px / 70°`, không bắt người). Mỗi người có **chu kỳ bước chân + anim dáng đi riêng**:
     - `tu_keo`: bước ngắn, nhanh, chúi người — nhịp gõ `3 nhịp ngắn nhanh liền nhau` (`90, 90, 90 ms`).
     - `do_luong`: chống gậy lệch nhịp — nhịp gõ `1 dài, 1 ngắn, nghỉ, lặp lại` (`380, 90 ms`).
     - `nam_cuoi`: lệch vai phải, đều ngân nga — nhịp gõ `ngắn, ngắn, dài` (`100, 100, 380 ms`).
   - **Phản ứng báo cáo (`20 000 ms`):** Chỉ `chiDiemId` thật mới kích hoạt `suspectReport` khi thấy việc cấm / trao đồ cấm / cầm đồ cấm lộ thiên (trừ khi H1=b đang bảo vệ từ sau H1 đến hết ngày 28 — lưu ý trong mode `m1` tắt bảo vệ H1=b). Sau `20 000 ms`: `+30` Nghi ngờ cho mục tiêu, `canhGiac +1`, gắn cờ khám `17:00`. Chặn được nếu trong `20 s` đó Khải **Ăn nói** hoặc Tí **Huýt sáo** kéo hắn đi.
   - **Nghe lỏm (`eavesdropMeter`, 0–100):** Như GDD §5.8.6 (`V1 +4/s, V2 +10/s, V3 +20/s`, Trò chuyện cặp `≤ 3 ô` `+20`, mỗi sáng `−10`, `> 50` phát *"xột xoạt"*). Đầy `100` → `lo_ke_hoach = true`: khám buồng nam tối đó (tịch thu `1` đồ cấm theo `toolRaidPriority`, bỏ qua đồ trong `banh_tet`) + báo sớm `23:40` đêm 30 nếu `!chi_diem_lo`.
   - Khi `chi_diem_lo = true`: ngay sáng hôm sau (hoặc sau H3), `chiDiemId` bị chuyển trại (xóa khỏi `enemies`, thanh Nghe lỏm dừng vĩnh viễn).
6. **Tuần tra ngẫu nhiên ban đêm & Phản ứng phá hoại / canh gác:**
   - **Lệch hướng ngẫu nhiên theo seed:** Tại mỗi waypoint dừng của `guard_patrol`, có `15%` xác suất (`nextRandom(state) < 0.15`) xoay lệch góc nhìn thêm `±25°` thay vì góc cố định, bảo đảm tuần đêm khó đoán hoàn toàn nhưng tái lập `100%` khi replay.
   - **Rọi đèn buồng ban đêm (`21:00–4:30` ngày 28–29):** Khi `g_k1_hl` hoặc tuần hành lang tới cửa buồng nam/buồng nữ trong chu kỳ, rọi đèn `3000 ms` vào trong buồng (`story.md §3.8.b`). Nếu thấy nhân vật đang ghép đồ, chỗ giấu đang mở, hoặc vắng mặt khỏi buồng → bắt quả tang `+30` (hoặc báo thiếu người).
   - **Khóe mắt gác đứng (`2 ô` quanh `guardPoint`, `300 ms`)**, **hồi quay mặt vì giọng `8000 ms`**, **hồi Đi xem do giọng `20 000 ms`**, **"Tản ra!" (`≤ 2 ô`, đứng canh `10 000 ms`)**: dùng chung hoàn toàn với lõi đã xác minh ở M1a.

---

## 5. Toàn bộ Câu đố (`P1–P10`, `W1–W4`, Đố hầm), Bẫy & Kỹ năng của Khải

### 5.1. Bảng 10 Câu đố chính (`P1–P10`)
*(Không câu đố nào khóa vĩnh viễn trước Đêm 30 nếu lỡ giờ sớm nhất; mọi nguyên liệu có bản dự phòng.)*

| Mã | Sớm nhất | Vai | Luật thao tác & Yểm trợ | Kết quả | Dự phòng chống kẹt |
|---|---|---|---|---|---|
| **P1** | Ngày 27 | `hai_lo` + `ti_sao` | Hai Lò đẩy thùng (`32 px/s`) che ô thoáng `12 px` kho xưởng (nằm trong nón + khóe mắt `g_k2_kho`, thùng chặn tầm nhìn như tường) → Tí chui (`1000 ms`, `N1`) → nhặt `wire` (`500 ms`) → chui ra. | `wire` (2 cuộn trong ván) | Mất `wire` → quay lại lấy cuộn dự phòng ở kho xưởng. |
| **P2** | Ngày 27 | `thay_khai` + `ut_ren` | Khải dùng **Ăn nói** (`Q`, `≤ 24 px`) giữ chân `g_k2_ren` (`12 s`, tắt nón & khóe mắt) → Út nhặt `whetstone` ở bàn rèn (`500 ms`) → rèn **R1** (`wire + whetstone`, `8000 ms` ở lò rèn) → `file`. | `file` | Mất `file` → có `whetstone` thứ 2 + `wire` thứ 2 để rèn lại; mất hết tới Đêm 30 → **`file_dull` (`45 000 ms`)**. |
| **P3** | Ngày 28 `10:00` | `hai_lo` + `ti_sao` | `10:00–11:00` (VP trống, Hai Lò hợp lệ hành lang VP): Hai Lò đặt `herb_pot` (`1000 ms`, hơi nước bán kính `40 px` trong `8000 ms`, che nón + khóe mắt `g_k3_vp`) → Tí mang `wax` chui `vent_vp` (`1000 ms`) → ấn chìa thật **R2** (`3000 ms`, `N0`) → chui ra. *(Nếu làm ngoài `10:00–11:00`: Khải phải giữ chân `clerk_vp` `12 s`.)* | `wax_mold` | `wax` tái cấp `1/ngày` ở kho bếp; Tí huýt sáo hoặc Khải giữ chân cũng mở cửa sổ chui VP. |
| **P4** | Ngày 28 `12:00` | `ut_ren` | Ở lò rèn trong **Giờ búa `12:00–14:00`** (che `−2`, lính không phân biệt rèn cấm): Út rèn **R3** (`wax_mold + scrap_iron`, `10 000 ms`). | `workshop_key` | `scrap_iron` tái cấp `1/ngày` + `1` bó bí mật sân sau. Trễ `12:00–14:00` ngày 28 → làm lại giờ búa ngày 29 (hoặc ngoài giờ búa nếu giữ chân gác). |
| **P5** | Ngày 28 `9:00` | `thay_khai` + `hai_lo` (+ ai đưa) | Khải **Đọc & viết** soạn `p5_note` (`5000 ms`) → Hai Lò nấu `banh_tet` nhét `p5_note` (`20 000 ms`) → bất kỳ ai ra `phong_tham` (`9:00–10:00` ngày 28, ≤ `15 s`) đưa `banh_tet` qua song cho O Lài (hợp lệ, `0` phạt). | Thúng được đặt; mở **W4** sáng 29 | Lỡ buổi thăm ngày 28 → nếu có `giup_bay_than` trước `17:00` ngày 29, đưa `banh_tet` chứa `p5_note` cho Bảy Thận trước `21:00` ngày 29 → nhận W4 lúc `21:00` trong buồng. Lỡ cả hai: xem §3.2 (`enableMarketFenceHole`). |
| **P6** | Ngày 29 (hoặc 28) | `ut_ren` + 1 người | Nhặt `clothesline` ở `san_trong` (giờ cơm hoặc tắm giặt) + `scrap_iron` → Út rèn **R4** (`8000 ms`) ở lò rèn. | `grapple` (nặng) | `2` dây phơi ở sân trong; chỉ cần thiết nếu chọn **Đường mái**. |
| **P7** | Ngày 28 đêm / 29 | `ti_sao` (hoặc bất kỳ) | (a) Ban đêm `28–29`: Tí đi Đường A (`vent_nam` → `san_sau` → cửa sổ trạm xá, tránh `g_k3_tramxa`) lấy `ledger_2` dưới gầm giường; **hoặc** (b) `H1 = c` (`tin_bac_si`): bất kỳ ai đi giờ khám `14:00–15:00` ngày 28/29 nhận thẳng từ bác sĩ Marchand. | `ledger_2` | Tùy chọn cho **KT1**. Có thể làm lại đêm 29 hoặc giờ khám 29 nếu lỡ. |
| **P8** | Ngày 28/29 `10:00` | `ut_ren` + `thay_khai` | Văn phòng trống (`10:00–11:00` hoặc Khải giữ chân `clerk_vp`) + gác hành lang VP bị che (`herb_pot` / Huýt sáo / Khải) → Út mở cửa văn phòng & mở khóa sắt **ngăn tủ** (`8000 ms`/ngăn, cộng dồn). Đúng là **ngăn dưới** (chỉ thẻ Khải biết; nếu Khải không chỉ, Út phải mở thử tối đa 3 ngăn). | `ledger_3` | Tùy chọn cho **KT1**. Ngăn tủ giữ tiến độ cộng dồn nếu bị ngắt. |
| **P9** | Ngày 28/29 | `ti_sao` / bất kỳ | Lấy `medicine` (tủ thuốc trạm xá đêm Đường A, hoặc Marchand đưa khi `tin_bac_si`) → trao cho `bay_than` (`1000 ms`, không có lính khác thấy) **trước `21:00` ngày 29**. | `giup_bay_than` | Mở đường **Cổng phụ** + dự phòng P5. Không bắt buộc nếu đi Đường mái. |
| **P10** | Ngày 29 | `ut_ren` + `thay_khai` | Út xem bảng tin sân trong (`seen_stamp`, `2000 ms`) → khắc `potato_stamp` ở bát khoai nhà ăn giờ cơm 28/29 (`4000 ms`) → lấy `paper` (VP hoặc trạm xá) → Khải dùng **Đọc & viết** ghép **R5** (`8000 ms`) tại bàn buồng/nhà ăn. | `fake_pass` | Chỉ cần nếu đi **Cổng phụ** cùng `giup_bay_than`. |

### 5.2. Bốn đố chữ / Gõ tường (`W1–W4`), Dạy gõ & Đố hầm Ông Cả Sóng
- **Quy tắc gợi ý chung:** Mọi đố chữ (`W1`, `W4`, Đố hầm) có **3 bậc gợi ý miễn phí** tự mở lần lượt tại `60 s`, `120 s`, `180 s` kể từ lần đầu mở đố; **nếu Thầy Khải đứng `≤ 48 px` (`3 ô`), bậc 1 mở ngay lập tức**. Không phạt khi chọn sai hoặc gõ sai.
- **W1 (Tối 27, buồng nam):** Đọc *Vè người tù cũ* (`story.md §10.1`) khắc trên tường → tương tác chọn đúng viên gạch hàng sát nền thứ 3 theo hướng miệng con cá (trong 8 viên gạch chọn được) → nhận `ledger_1` (bìa *"Những người không về ăn Tết. — T.M."*).
- **W2 (Tối 27, góc gõ buồng nam):** Ông Cả gõ từ hầm → người chơi gõ lặp lại từng từ (`Có · ·`, `Không — —`, `Đi · —`, `Đợi — ·`), sau đó trả lời câu hỏi *"Lính còn đứng ngoài hành lang. Đi?"* bằng **`Đợi` (`— ·`)**. Kết quả: mở bàn gõ chính thức + `4` từ đầu cho mọi người chơi đang trong ván.
- **Sự kiện Dạy gõ (GDD §5.5, không tốn lượt Trò chuyện, không +Nghe lỏm):**
  - *Hai Lò dạy `Bếp` (`· — —`), `Đồ` (`· — ·`):* Tự kích hoạt tối 27 (`8 s`) ở góc gõ buồng nam sau W2; mọi nhân vật trong `buong_nam` học được.
  - *Út dạy `Ai` (`· · ·`), `Đâu` (`· · —`):* Trong giờ búa `12:00–14:00` ngày 28 ở xưởng, Út và người học đứng `≤ 2 ô`, người học giữ `E` `4000 ms` (`N0`). Lặp lại được cho từng đồng đội.
- **W3 (`20:00` ngày 28, góc gõ buồng nam):** Nghe giờ đổi gác (`Giờ · 12 tiếng · Đêm / Lính · Đi · Mái / Lính · Không · Mái`), gõ xác nhận `Lính · Không · Mái` → mở `4` từ (`Giờ`, `Đêm`, `Lính`, `Mái`), hiện lộ trình gác Đêm 30 trên bản đồ Tab, chạy **W3 phần 2** (nhịp bước chân của đúng `chiDiemId` = **Manh mối 2**).
- **W4 (`6:00` ngày 29 ở cổng bếp, hoặc `21:00` buồng nếu dự phòng Bảy Thận):** Bóc `banh_tet` trả về (`2000 ms`) → đọc bài vè ngư dân (`story.md §10.6`) → chọn trên bản đồ bãi lạch `1` trong `6` gốc cây quanh miếu (*phi lao cụt ngọn thứ 3 phía khuất đèn pha*) → đánh dấu chính xác vị trí thúng Đêm 30.
- **2 Câu đố hầm Ông Cả Sóng (khi có nhân vật bị biệt giam):** Mỗi lần vào hầm gặp câu chưa giải tiếp theo (`cellar_1`: *"Người tù giỏi"* → đáp án **`Đợi`**, `cellar_2`: *"Khói lên"* → đáp án **`Bếp`**). Giải xong → Ông Cả gõ bù **Manh mối 2** (nếu chưa làm W3) hoặc đọc **Manh mối 1** (nếu chưa đọc giấy dưới bát) của đúng `chiDiemId`.

### 5.3. Bẫy tin giả (`thu_tin_gia`) & Bẫy thư cho mạ (`letter`)
1. **Bẫy tin giả (nếu `H1 = a`):**
   - Trong ngày 28 (trước `19:00`), Khải đứng `≤ 24 px` của từng nghi phạm và chọn thao tác **"Kể chỗ giấu giả"** (`4000 ms`, `N0`, mỗi nghi phạm 1 lần):
     - `tu_keo` → *"Chum nước nhà ăn"*
     - `do_luong` → *"Bao trấu kho bếp"*
     - `nam_cuoi` → *"Xà nhà xưởng"*
   - Tới `19:00` (Khám buồng lớn), nếu kẻ thật đã nghe tin giả: lính chạy tới lục đúng chỗ giả tương ứng (`Lục chum nước!` / `Lục bao trấu!` / `Trèo lên xà coi!`) → **`chi_diem_lo = true`** ngay lập tức; nút H3 phương án b hiện nhãn **"Đã rõ"** cho tên hắn.
2. **Thư cho mạ của Tí (`letter_blank` → `letter_written` → `nho_gui_tin`):**
   - Tí bắt đầu ván với `letter_blank`. Người viết thành `letter_written`: Khải (bất kỳ lúc nào bằng **Đọc & viết**, `5000 ms` ở bàn buồng/nhà ăn) hoặc chính Tí (nếu đã đạt `day_chu` qua 3 ngày Trò chuyện Khải↔Tí).
   - Giao thư ở **Buổi thăm `9:00–10:00` ngày 28**: bất kỳ thành viên nào đứng ở ô song phòng thăm đều đưa được nếu giữ `letter_written` trong `storyItems`. **Bẫy/Rủi ro:** Thư là đồ cấm; nếu `g_k1_tham` hoặc lính nhìn thấy hành động đưa thư qua song → bắt quả tang `+30` Nghi ngờ + ngắt (không hoàn thành `nho_gui_tin`). Cần Tí Huýt sáo, Khải Ăn nói, hoặc canh góc quay của `g_k1_tham` để đưa trót lọt.

### 5.4. Toàn bộ 5 Kỹ năng của Thầy Khải (`GDD §4.2`)
| Kỹ năng | Cách kích hoạt | Thông số & Giới hạn | Tiếng | Ghi chú triển khai |
|---|---|---|---|---|
| **Ăn nói** | Phím `Q` khi đứng `≤ 24 px` một `guard_patrol` / `guard_post` / `clerk` / `suspect` / `cai_hua` | Mục tiêu dừng hẳn tại chỗ, **tắt nón nhìn, tắt tai nghe, tắt khóe mắt** cho tới khi Khải rời `> 32 px` hoặc hết **`12 000 ms`** (`cai_hua`: **`6000 ms`**). Hồi **`10 000 ms`**. Trong lúc nói, cả hai không bị tính nơi khả nghi; nếu mục tiêu là `chiDiemId` đang chạy `suspectReport`, bộ đếm `20 s` **bị hủy**. | `N0` | Không dùng được trong `rollcall_*`, cảnh truyện, hoặc khi Khải ở nơi cấm hoàn toàn (trừ khi đã lọt vào VP). |
| **Giải thích giúp** | Nút kỹ năng phụ / tương tác mục tiêu `≤ 48 px` (`3 ô`) | Giảm **`−30` Nghi ngờ** cho 1 đồng đội (không tự giảm cho mình). Giới hạn **1 lần/ngày** (reset lúc `5:30`). Cộng `+10 gan_bo` cho Khải nếu đồng đội đang bị +Nghi ngờ (che chở). | `N0` | Không dùng khi đang biệt giam. |
| **Đọc & viết** | Tương tác tại **bàn buồng nam** hoặc **bàn nhà ăn** | Chọn 1 trong 3 việc đủ điều kiện:<br>1) Viết thư cho mạ (`letter_blank` → `letter_written`): `5000 ms`<br>2) Soạn thư mật P5 (`p5_note`): `5000 ms`<br>3) Làm Giấy thông hành giả **R5** (`paper + potato_stamp` → `fake_pass`): `8000 ms` | `N0` | Mục (3) là việc cấm (bị lính thấy → bắt quả tang `+30`). |
| **Gợi ý** | Thụ động khi Khải đứng `≤ 48 px` đố chữ (`W1`, `W4`, Đố hầm) | Mở ngay gợi ý **bậc 1** không cần chờ `60 s`. | — | Hiển thị huy hiệu *"Thầy Khải gợi ý"* trên modal đố. |
| **Thuyết phục** | Thụ động trong **Hội ý** (`H1`, `H3`, `H5`) | Khi Khải là **người dẫn** phương án, ngưỡng `gan_bo` để AI đổi phiếu theo là **`50`** (thay vì `60` như người khác). | — | Tính lúc chốt phiếu AI trong pha lật phiếu. |

---

## 6. Hội ý (`H1`, `H3`, `H5`) & Đối chất ngày 29

### 6.1. Luật chung Hội ý (`GDD §5.7`)
- **Đồng hồ truyện dừng** từ lúc kích hoạt Hội ý (gồm tối đa `20 s` chờ tập hợp vòng `3 ô` ở H1/H5) tới hết hoạt cảnh lật phiếu `2 s`. Lính vẫn tuần và vẫn nghe.
- **Vòng Hội ý `3 ô`:** Chỉ có ở **H1** và **H5** (trong vòng nghe nhau `0 dB`). **H3 không có vòng.**
- **Thời gian bàn:** `15 s` chơi đơn (hiện khuynh hướng AI) · `30 s` online.
- **Phá hòa chung:** Nhiều phiếu nhất thắng → hòa: bên có nhân vật `gan_bo` cao nhất → vẫn hòa: **bốc que diêm** (`1 s` hoạt cảnh) bằng `rng(seed, 'tie', eventId)`.
- **Khuynh hướng AI & Thuyết phục:** Nếu khuynh hướng AI trùng phương án người dẫn → theo; khác → theo nếu `gan_bo[nguoi_dan] >= (nguoi_dan === 'thay_khai' ? 50 : 60)`, ngược lại giữ khuynh hướng gốc. *(Lưu ý Ngày 27 H1 chơi đơn: `gan_bo` đầu ván = `40`, nên AI không bị thuyết phục đổi phiếu.)*

### 6.2. Bảng chi tiết H1, H3, H5
| Sự kiện | Điều kiện & Nơi | Phương án & Hậu quả chính xác | Khuynh hướng AI mặc định |
|---|---|---|---|
| **H1** *"Làm gì với tai mắt?"* | `11:00` ngày 27, bàn góc nhà ăn (`che −1`) | **a) Thử bằng tin giả** → `flags.thu_tin_gia = true` (mở hành động kể chỗ giấu giả ngày 28).<br>**b) Giấu kín** → Từ sau H1 đến hết ngày 28, kẻ chỉ điểm **không báo cáo** (`Nghe lỏm` vẫn tăng).<br>**c) Nhờ bác sĩ Marchand** → `flags.tin_bac_si = true` (giờ khám nhận `ledger_2 + medicine`), **`actors.thay_khai.suspicion += 20`**. | `ti_sao`: `a`<br>`hai_lo`: `c`<br>`thay_khai`: `a`<br>`ut_ren`: `b` |
| **H3** *"Ai chịu?"* | `19:00` ngày 28, hàng 13 người ở sân (mỗi cặp người chơi cách `≥ 3 ô`, `8 s` đầu đổi 1 ô; Cai Hứa đi dọc `40 px/s`, áp dụng **luật im** khi trong tầm nghe) | **a) Một người nhận** → Chọn 1 trong số đã bỏ `a` (chơi đơn ưu tiên nhân vật chính nếu chọn `a`, còn lại `gan_bo` cao nhất, hòa phá hòa) → người đó `+15 gan_bo`, bị biệt giam suốt **`work_morning` ngày 29** (giải Đố hầm Ông Cả).<br>**b) Vạch mặt `[tu_keo \| do_luong \| nam_cuoi]`** *(chỉ mở khi nhóm có `≥ 1` manh mối đọc được hoặc Út đã nhận ra; nhãn `"Đã rõ"` nếu bẫy tin giả đã lộ)* → Nếu **đúng `chiDiemId`**: `flags.chi_diem_lo = true` (kẻ chỉ điểm bị chuyển đi, biến mất ngày 29–30). Nếu **sai**: `canhGiac +1`, **mọi nhân vật bỏ phiếu `b` bị `−15 gan_bo`**.<br>**c) Im lặng** → `canhGiac +1`, **tất cả nhân vật có mặt `−5 gan_bo`**. | `ti_sao`: `c`<br>`hai_lo`: `a`<br>`thay_khai`: `b` *(nếu có `≥ 1` manh mối chỉ đúng/gợi tới 1 nghi phạm)*, không thì `c`<br>`ut_ren`: `a` |
| **H5** *"Chờ hay đi?"* | `23:55` Đêm 30, **chỉ khi** có `≥ 1` nhân vật chưa ở trong `3 ô` của cửa sổ `buong_nam` và chưa bị bắt | Không có pháo (giờ ngủ `×1.5`, phải thì thầm; người ở xa bỏ phiếu mù).<br>**a) Chờ** → `flags.cho_nhau = true`: mọi người ở điểm hẹn **bị khóa không tương tác được với song sắt** cho tới khi người muộn vào vòng `3 ô` **hoặc** hết `60 s` thực sau H5.<br>**b) Đi trước** → không khóa song; người muộn tự chạy ra sau. | `ti_sao`: `a`<br>`hai_lo`: `a`<br>`thay_khai`: `b`<br>`ut_ren`: `a` |

### 6.3. Cảnh riêng Hai Lò (`17:30` ngày 28) & Đối chất (`19:00` ngày 29)
- **Cảnh riêng Hai Lò (`17:30` ngày 28):** Nếu AI cầm Hai Lò → tự chọn **Khai** nếu `gan_bo[hai_lo] < 50`, ngược lại **Im lặng**. Online: cắt mic & tắt nghe người sở hữu ban đầu của `hai_lo` suốt `25 s`; máy khác chỉ thấy dòng *"Chú Hai Lò đang bị gọi lên văn phòng."*
  - Chọn **Khai**: `bep_khai = true`. Ngày 29 sinh **Dấu hiệu 1** (`11:00` bát có khúc cá, tương tác/ping bật `sign_fish_seen`) và **Dấu hiệu 2** (`12:00+` lính tuần sân sau dừng chân tường biển, nhìn/ping từ khu hợp lệ bật `sign_wall_seen`).
  - Chọn **Im lặng**: Sáng 29 `5:30` Hai Lò `+30` Nghi ngờ; tối 29 thoại nặng nề.
- **Đối chất (`19:00–21:00` ngày 29, buồng nam, 1 lần/ván):**
  - Mở nút **"Hỏi chuyện chú Hai Lò"** khi:
    - **Nhánh A:** `bep_khai && (gan_bo[hai_lo] >= 60 || (sign_fish_seen && sign_wall_seen))`
    - **Nhánh B:** `!bep_khai && gan_bo[hai_lo] >= 60`
  - Lính hành lang đi ngang mỗi `20 s` (tạm dừng khung thoại, chữ *"(lính đi ngang)"*).
  - **Nhánh A:** AI luôn chọn **Thú nhận**; người chơi chọn **Thú nhận** (`bep_thu_nhan = true`, `gan_bo[hai_lo] −20`, Hai Lò báo Cai Hứa giờ giả `1:00` → xóa phục kích KT5) hoặc **Chối** (không đổi cờ; vẫn thoát được nếu đi Cổng phụ).
  - **Nhánh B:** Hai Lò uất ức vì bị nghi oan → `gan_bo[hai_lo] −10`.

---

## 7. Bốn Kết cục (`KT1`, `KT2`, `KT4`, `KT5`) & Màn hình "Sự thật" đầy đủ

*(Lưu ý quy ước tên mã theo `GDD §7.5` & `story.md §9`: 4 kết cục chính thức là `KT1`, `KT2`, `KT4`, `KT5`; `KT3` và `KT6` đã cắt khỏi v1.)*

### 7.1. Thứ tự xét Kết thúc (khi phục kích KT5 xảy ra, khi hết `0:15`, hoặc khi mọi người đã lên thúng / bị bắt)
1. **KT5 — "Kẻng sớm" (Bi kịch):** `bep_khai && !bep_thu_nhan && duong_ra === 'mai'` (kích hoạt ngay khi nhân vật đầu tiên xuống dây móc chạm chân tường biển). 2 cảnh ngắn + 3 thẻ kết (`story.md §9.4`).
2. **KT4 — "Tường đá" (Xấu):** `so_nguoi_len_thung === 0` (bao gồm báo động trước `0:00`). Cả bốn bị biệt giam, gõ *Ai? — Có — Đi? — Đợi* (`story.md §9.3`).
3. **KT1 — "Pháo hoa ngoài cửa biển" (Kết thúc thật):** `so_nguoi_len_thung === 4 && so_phan_so === 3 && chi_diem_lo && !co_nguoi_bi_thuong`. 6 khung thoại biến đổi theo `day_chu`, `nho_gui_tin`, `bep_thu_nhan`, `cho_nhau` + thẻ kết đọc `tin_bac_si`, `giup_bay_than`, nhật ký H3 (`story.md §9.1`).
4. **KT2 — "Ai lên thuyền" (Buồn–Đẹp):** Mọi trường hợp còn lại.
   - *Biến thể 4 người ("Tết đầu tiên"):* `so_nguoi_len_thung === 4` (thiếu ít nhất 1 điều kiện Sổ/Chỉ điểm/Không thương tích) → khung 5 đổi câu theo lý do đầu tiên khớp.
   - *Biến thể 1–3 người ("Người ở lại"):* `1 <= so_nguoi_len_thung <= 3` → người ở lại gõ *Đi. Có.* với Ông Cả + thẻ kết liệt kê tên người đi và số phần Sổ Chạp mang ra.

*(Lưu ý biến đếm cuối ván: `so_phan_so` = tổng phần trong `{ledger_1, ledger_2, ledger_3}` nằm trong `storyItems` của các nhân vật **đã lên thúng**, chỉ tính lúc kết thúc ván — GDD §7.3, §14.9b.)*

### 7.2. Màn hình "Sự thật" đầy đủ (`EndingScene`)
Tông trầm, chữ trắng trên nền đá, hiện tuần tự từng mục cách nhau `2000 ms` (phím `Space`/`Enter` hiện toàn bộ ngay; ở online **kênh ngoài lề mở lại** lúc này):
1. **Tiêu đề kết cục** (`KT1/KT2/KT4/KT5`) + Tóm tắt số người thoát (`so_nguoi_len_thung/4`) và số phần Sổ Chạp (`so_phan_so/3`).
2. **Hai Lò:** theo tổ hợp `bep_khai`, `bep_thu_nhan`, `duong_ra` (`story.md §13`).
3. **Tí Sáo:** theo `nho_gui_tin`, `day_chu`.
4. **Thầy Khải:** đã nói chỗ ngăn dưới P3 hay giữ kín + `day_chu`.
5. **Út Rèn:** đã nhận ra kẻ chỉ điểm ngày nào (`[27|28|29]`), có nói ra lúc H3 không, hay chưa từng đứng đủ gần `≤ 32 px`.
6. **Kẻ chỉ điểm (`chiDiemId`):** Công bố tên thật (`Tư Kéo` / `Ông Đồ Lương` / `Năm Cười`) + động cơ 1 câu + dòng *"Năm ngoái, chính hắn dẫn lính vào làng Bến Than."*
7. **Nghe lỏm (nếu `lo_ke_hoach`):** *"Hắn đã nghe lỏm cả nhóm bàn ở [nơi], ngày [x]."*
8. **Bảng tổng kết nhiệm vụ & Mật mã:**
   - **P1–P10:** trạng thái từng câu đố (`Đạt` / `Bỏ qua` / `Dùng dự phòng`, riêng `file` ghi rõ nếu dùng `file_dull`).
   - **W1–W4 & Đố hầm:** `Đạt` / `Chưa giải` + số từ gõ đã học (`x/12`).
   - **Nhật ký Hội ý:** `3` dòng kết quả `H1`, `H3`, `H5` (+ `Đối chất` nếu có).
9. **Điều kiện KT1 còn thiếu (nếu không phải KT1):** liệt kê chính xác các mục thiếu (`Sổ Chạp phần [n]`, `Kẻ chỉ điểm chưa lộ`, `Có người bị thương`, `Có người ở lại`).
10. **[M3 bổ sung]:** Dòng `"Ván này: [x]/[y] người nói bằng giọng trong game."`

---

## 8. Hỗ trợ Chơi Online 3–4 người

1. **Phân vai ở Phòng chờ (`LobbyScene`):**
   - Danh sách 4 nhân vật (`ti_sao`, `hai_lo`, `thay_khai`, `ut_ren`), người nào chọn trước giữ trước; chủ phòng có nút đổi/gán lại nếu cần trước khi bấm `"Bắt đầu trận"`.
   - **3 người chơi:** `3` nhân vật có người cầm + `1` nhân vật dư chạy **AI theo đội** (ban ngày `aiMode: 'schedule'`, ban đêm `aiMode: 'follow'` bám người đứng gần nhất hoặc `wait` bằng phím `R`), ai rảnh/đang ở hầm đều có thể mượn nhân vật AI này qua phím `1–4` (trả về `wait` khi đổi lại). Thẻ bí mật của nhân vật AI không hiển thị cho ai; nếu AI là `hai_lo`, cảnh riêng `17:30` tự quyết theo `gan_bo[hai_lo] < 50`.
   - **4 người chơi:** cả 4 nhân vật đều có `originalOwner` là người thật; mọi thẻ bí mật, cảnh riêng `hai_lo`, nhận diện `ut_ren`, ngăn tủ `thay_khai` gửi đúng kênh `rel` riêng của từng `originalOwner`.
2. **Giọng nói Full-mesh & Bỏ phiếu Không mic:**
   - Tối đa `6` kết nối WebRTC audio cho `4` người (`n*(n-1)/2`).
   - Bỏ phiếu chuyển sang Không mic: phòng `3` người cần **`2/2`** người còn lại; phòng `4` người cần **`≥ 2/3`**; phòng `2` người không có bỏ phiếu.
3. **Ổn định & Rớt mạng:**
   - Chuyển chủ phòng dùng `stage_save` (`cloneState(state)`) gửi qua `rel` đầu mỗi giai đoạn (`DAY_SCHEDULE` / `night` / `night30`). Mất kết nối `> 10 s` đưa nhân vật về AI (`schedule` ngày / `wait` đêm), vào lại cùng `playerId` trả nguyên nhân vật + thông tin riêng.
   - Đêm 30 nếu có người bị bắt: mượn nhân vật AI còn tự do (nếu ván 3 người còn AI), không còn thì xem camera đồng đội (`Tab`/`LB`), ping được, không nói được.

---

## 9. Gợi ý Cấu trúc TypeScript cho Programmer (KHÔNG sửa `src/`)

```ts
// Đề xuất mở rộng trong src/sim/types.ts (tăng SCHEMA_VERSION lên 9+)
export type PhaseId =
  | 'rollcall_morning' | 'work_morning' | 'meal' | 'work_afternoon'
  | 'rollcall_afternoon' | 'bath' | 'evening' | 'night'
  | 'day30_montage' | 'night30' | 'night30_m1';

export type EndingId = 'none' | 'KT1' | 'KT2' | 'KT4' | 'KT5';

export interface SearchlightState {
  uid: string;
  x: number;
  y: number;
  angleDeg: number;
  sweepDir: 1 | -1;
  minAngleDeg: number;
  maxAngleDeg: number;
  alertCooldownMs: number;
}

export interface MeetingLogEntry {
  eventId: 'H1' | 'H3' | 'H5' | 'confront';
  winningChoice: string;
  detail: string; // vd: tên người nhận tội H3 hoặc nghi phạm bị vạch
}

// Bổ sung vào GameState:
// - h1State / h5State (dùng chung khuôn VoteCouncilState<Choice>)
// - confrontation: { triggered: boolean; branch: 'none' | 'A' | 'B'; choice: 'none' | 'confess' | 'deny' }
// - signFishSeen: boolean; signWallSeen: boolean;
// - fakeCluePlantedTo: Partial<Record<SuspectId, boolean>>;
// - khaiExplainUsedToday: boolean;
// - khaiP3Shared: boolean; // đánh dấu cho màn Sự thật
// - utRecognizedDay: 27 | 28 | 29 | null;
// - eavesdropSpotLabel: string | null;
// - cellarRiddlesSolved: number; // 0..2
// - w1Solved: boolean; w4Solved: boolean;
// - w4UnlockedAtNight29: boolean;
// - searchlights: SearchlightState[];
// - endingId: EndingId;
// - night30Phase: 'firecrackers_odd' | 'quiet_newyear' | 'h5_wait' | 'continuous' | 'sparse' | 'alarm';

// Đề xuất Command bổ sung:
// | (CommandBase & { type: 'h1_vote'; choice: 'a' | 'b' | 'c' })
// | (CommandBase & { type: 'h5_vote'; choice: 'a' | 'b' })
// | (CommandBase & { type: 'khai_talk'; enemyUid: string })          // Ăn nói Q
// | (CommandBase & { type: 'khai_explain'; targetActorId: ActorId })  // Giải thích giúp
// | (CommandBase & { type: 'khai_write'; doc: 'letter' | 'p5_note' | 'fake_pass' })
// | (CommandBase & { type: 'plant_fake_rumor'; suspectId: SuspectId })
// | (CommandBase & { type: 'w1_guess_brick'; brickIndex: number })
// | (CommandBase & { type: 'w4_guess_spot'; spotIndex: number })
// | (CommandBase & { type: 'confront_start' })
// | (CommandBase & { type: 'confront_choice'; choice: 'confess' | 'deny' })
// | (CommandBase & { type: 'bay_than_action'; op: 'give_medicine' | 'give_p5_backup' | 'show_pass' })
// | (CommandBase & { type: 'request_clinic_visit' })
```

---

## 10. Tiêu chí nghiệm thu QA (`T-M2`)

*(Bắt buộc kiểm theo quy tắc `[TĐ]` tự động qua `sim:test`/Playwright và `[NG]` người thật kiểm thử.)*

| Mã | Loại | Nội dung kiểm thử | Ngưỡng đạt |
|---|---|---|---|
| **M2-01** | `[TĐ]` | **Bảo toàn mode `m1`:** Chạy toàn bộ bộ replay M1a (`npm run sim:test`) sau khi gộp M2. | `100%` replay M1a cũ giữ nguyên hash và pass không đổi. |
| **M2-02** | `[TĐ]` | **4 Kịch bản Kết cục (`KT1`, `KT2`, `KT4`, `KT5`):** Chạy 4 replay hoàn chỉnh từ `5:30` ngày 27 đến hết Đêm 30. | Đúng thứ tự ưu tiên: `KT5` kích hoạt ngay khi phục kích ở tường biển; báo động trước `0:00` → `KT4`; đủ 4 người + 3 sổ + `chi_diem_lo` + `!co_nguoi_bi_thuong` → `KT1`; thiếu 1 điều kiện / thoát `1–3` người → `KT2`. |
| **M2-03** | `[TĐ]` | **Đêm 30 & 17 chùm pháo:** Kiểm tra timeline `night30` không rút gọn. | Đủ `17` chùm pháo lẻ tại `12 + 20n` s (`n=0..16`), báo diêm trước `2 s`; `23:50–23:55` lặng `10 s`; `0:00–0:10` che `3`; `0:10–0:15` pháo thưa che giọng `−1` nhưng **không che dũa `N3`**; báo động nhảy `0:14 + 60 s`. |
| **M2-04** | `[TĐ]` | **Chống kẹt & Dự phòng nguyên liệu:** Tịch thu `file`, `wire`, `wax`, `scrap_iron`; bỏ lỡ buổi thăm P5 nhưng giúp Bảy Thận; lỡ W4. | Mọi nguyên liệu đều chế lại được từ bản dự phòng; mất hết `file` → cấp `file_dull` `45 000 ms`; P5 qua Bảy Thận mở W4 lúc `21:00` ngày 29; lỡ W4 vẫn tìm thúng thủ công được trong 6 gốc cây. |
| **M2-05** | `[TĐ]` | **Xoay vòng 3 nghi phạm & `chi_diem_lo`:** Chạy 3 seed cho ra `tu_keo`, `do_luong`, `nam_cuoi`; thử bẫy tin giả `H1=a`, `H3=b` đúng/sai, Út nhận ra. | `chiDiemId` ẩn hoàn toàn khỏi snapshot mạng; bẫy đúng chỗ → `chi_diem_lo` lúc `19:00`; `H3=b` sai → `canhGiac +1` và mọi người bỏ `b` mất `−15 gan_bo`; Đố hầm trả đúng manh mối còn thiếu của `chiDiemId`. |
| **M2-06** | `[TĐ]` | **Kỹ năng Khải & Địch K3–K4:** Kiểm tra `Ăn nói` (`12 s` lính / `6 s` Cai Hứa, hủy `suspectReport`), `Giải thích giúp` (`−30`, 1/ngày), `Đọc & viết`, `Gợi ý` bậc 1, `Thuyết phục` (ngưỡng `50`); đèn pha K4, thư ký VP, Bảy Thận cổng phụ. | Toàn bộ thông số khớp §4.3 & §5.4; Khải dùng `Ăn nói` tắt khóe mắt gác đứng; Cai Hứa miễn nhiễm Vật ngã. |
| **M2-07** | `[TĐ]` | **H5 & Đối chất ngày 29:** (a) 1 người đứng ngoài `3 ô` lúc `23:55` → kích hoạt H5 `a) Chờ` khóa song tối đa `60 s`; (b) đủ 2 dấu hiệu hoặc `gan_bo >= 60` mở Đối chất Nhánh A/B. | H5 khóa/mở đúng khi người muộn tới hoặc hết `60 s`; Nhánh A Thú nhận tắt phục kích KT5; Nhánh B trừ `−10 gan_bo`. |
| **M2-08** | `[TĐ]` | **Online 3–4 người & Chuyển chủ phòng:** Ván 4 người (2 người rớt & vào lại, chủ phòng rời → bấm `"Làm chủ phòng"`) và ván 3 người (1 AI theo đội + người biệt giam gõ với buồng nam). | Tải lại từ `stage_save` mất `≤ 140 s` tiến độ; giữ nguyên mã phòng; người biệt giam gõ tường & nghe tiếng ù qua 1 bức tường đá. |
| **M2-09** | `[NG]` | **Chơi thử trọn ván & Hiệu năng:** QA chơi tay trọn ván 4 ngày (`40–55 phút`), kiểm tra màn `"Sự thật"` đầy đủ, kiểm tra hình ảnh K1–K4, đèn pha, animation kỹ năng M2, `npm run build` qua sạch. | Không kẹt ván, `0` lỗi console/404, đạt `60 fps` trên máy tham chiếu trong `TECH.md`, màn Sự thật hiển thị đúng mọi lựa chọn và điều kiện KT1 còn thiếu. |
