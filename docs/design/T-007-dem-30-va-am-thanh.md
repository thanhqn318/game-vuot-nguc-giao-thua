# T-007 — Đêm 30 rút gọn (`night30_m1`), Màn "Sự thật" mini & Nối âm thanh M1

> Người viết: Studio Production Spec (đối chiếu trực tiếp `GDD.md` v1.4 §6.3, §7.5, §13; `story.md` §8, §13; `levels/m1-k1-k3.md` §11.5; `AUDIO.md`; `TECH.md`) · Ngày: 2026-12-02  
> Người làm: `gameplay-programmer` · Người kiểm: `qa-tester` (`docs/qa/T-007.md`)

---

## 1. Mục tiêu & Ranh giới

T-007 hoàn chỉnh vòng chơi đơn trọn vẹn của M1 ("Ngày 28 Tết → Đêm 30 rút gọn → Màn Sự thật mini") và nối đầy đủ hệ thống âm thanh T-003b:
- **Chuyển vào `night30_m1` (`onEnterPhase`):**
  - Chạy `prepareNight30File` chuyển `file` về túi Út (ưu tiên `ut_bag` → túi đồng đội / bánh tét → `stash_nam` → `stash_nu` → cấp `file_dull` mất `40 000 ms` nếu mất hết).
  - Giữ `canhGiac = min(canhGiac, 1)`.
  - Tải riêng K1 theo `M1_NIGHT30`: `actorSpawns` (Út trên mái `(16,9)`, Hai Lò `(14,8)`, Tí `(14,10)`, Khải `(11,8)` AI Chờ), `tileOverrides` (`9,13: 'i'`, `9,16: 'i'`, `40,10: 'd'`, `40,20: 'd'`), thay danh sách đối thủ bằng `M1_NIGHT30.enemies` (`g_m1_san`, `g_m1_hl`) và thêm `g_m1_t1` từ giây `0` nếu `canhGiac === 1`.
  - Áp dụng **H3 = a**: nếu có `h3Confessor`, đặt người đó vào hầm (`inCellar = true`, `(2,11)`) từ giây `0–35`; đặt `g_m1_hl` theo `POST_M1_hl_sat_cua` (`(9,14)`, sát cửa) trong `35 s` đầu. Ở giây `35` (`continuousStartSec`), thả người nhận tội về vị trí đầu đêm (`M1_NIGHT30.actorSpawns`) và trả `g_m1_hl` về `POST_M1_hl_dem` (`(9,15)`).
  - Áp dụng **H3 = c** (hoặc `canhGiac === 1`): có `g_m1_t1` ngay từ giây `0` (tốc `+10%`), hiện thông báo HUD `4 s`: *"Cảnh giác 1 — dũa lệch nhịp pháo một lần là lộ."*
- **Nhịp thời gian 90 s của `night30_m1`:**
  - `0–30 s` (`23:40–23:50`, `3 s/phút`): 2 tràng pháo lẻ ở giây `6–10` và `18–22` (mức che `1`, báo trước `2 s` ở giây `4`, `16`). Dũa song trong tràng cộng dồn vào tiến độ `night30_file`.
  - `30–35 s` (`23:50–23:55`, `1 s/phút`): **Lặng — Cúng Giao thừa**, không điều khiển, HUD hiện `"Lặng."` (lính vẫn tuần và nghe).
  - `35–85 s` (`0:00–0:10`, `5 s/phút`): **Pháo nổ liền 50 s** (mức che `3`, báo trước `2 s` ở giây `33`).
  - `85–90 s` (`0:10–0:15`, `1 s/phút`): pháo thưa (không che dũa song). Kết thúc giây `90` (hoặc sớm hơn nếu cửa sổ đã nhấc song và cả Tí lẫn Hai Lò đã thoát qua cửa sổ).
- **Cơ chế dũa song, nhấc song, qua cửa sổ & Báo động:**
  - **Dũa song (`file_bars`, chỉ Út, tại `bars_nam` `(15,9)`):** `30 000 ms` (`file`) hoặc `40 000 ms` (`file_dull`), tiếng `N3`, cộng dồn trong `puzzleProgressMs.night30_file`.
  - **Dũa ngoài tiếng che (GDD §6.3):** khi mức che `=== 0`, tiến độ **khựng** (nháy đỏ) và tích lũy `night30UncoveredFileMs`; quá **`300 ms`** → cộng `+1 Cảnh giác` (hồi `20 000 ms` mới tính lần lỗi tiếp theo), kéo lính tuần gần nhất đi xem `(15,9)` (kẹp ngoài `mai_thap`), và nếu `canhGiac >= 2` → **Báo động** (`night30Outcome = 'alarm'`, `night30Finished = true`).
  - **Nhấc song (`lift_bars`, chỉ Hai Lò, trong buồng cạnh `(15,9)`):** sau khi `night30BarsCut >= 1`, giữ `E` `3000 ms` (`N1`) → `night30BarsLifted = 1` và đổi `(15,9)` thành `'.'`.
  - **Qua cửa sổ (`climb_window`, mọi nhân vật trong buồng cạnh `(15,9)`):** sau khi `night30BarsLifted >= 1`, giữ `E` `1000 ms` (`N1`) → di chuyển sang `(16,9)` trên mái thấp và ghi vào `night30EscapedActors`.
  - **Thắng / Thua lát cắt:** Thành công (`'success'`) khi `night30BarsLifted >= 1` và có `>= 1` người trong buồng (Tí hoặc Hai Lò) đã qua cửa sổ. Nếu hết `90 s` chưa đạt → `'timeout'`. Nếu `canhGiac >= 2` → `'alarm'`.
- **Nối toàn bộ âm thanh M1 (`AUDIO.md`) & Màn "Sự thật" mini (`story.md §13`):**
  - Preload toàn bộ `33` file WAV từ `public/assets/audio/`.
  - Phát đúng nhạc `bgm-day28` (hạ `0` khi điểm danh / khám 17:00 / cảnh riêng 17:30 / H3; hạ `0.3` khi mở bàn gõ hoặc đứng trong lò rèn), nền lò rèn `sfx-forge_loop`, nền nhà ăn `sfx-canteen_loop`, búa `sfx-hammer`, dũa `sfx-file_loop`/`sfx-file`, kẻng/báo động, và toàn bộ dòng thời gian đêm 30 (`bgm-night30`, `sfx-waves_loop`, `sfx-match`, `sfx-firecracker_string`, `sfx-firecracker_continuous`, `sfx-firecracker_sparse`, `sfx-gong_alarm`).
  - `EndingScene`: hiển thị kết quả đêm 30, danh sách mảnh kế hoạch đạt/thiếu (`P3/P4/P5/W3`, `file/file_dull`), và các dòng "Sự thật" của Hai Lò, Tí Sáo, Út Rèn, Tư Kéo, Nghe lỏm, nhật ký H3 với nhịp lộ từng dòng (có thể bấm phím `Space`/`Enter` để hiện hết / quay về Title).

### Ngoài phạm vi T-007 (KHÔNG làm ở đây)
- **T-010:** Mic thật / `MicMeter` bậc B, công thức trần `Leff`, luật `"Tản ra"` giọng nói, chế độ Không mic / Thư thả, log T1–T5.
- **M2:** K4 (thang xưởng, đèn pha tháp canh, bãi lạch, thúng), 4 kết thúc đầy đủ KT1/KT2/KT4/KT5, ngày 27 & 29.

---

## 2. Dữ liệu & Trạng thái mô phỏng (`SCHEMA_VERSION = 7`)

### 2.1. `src/data/night30.ts` bổ sung
- `uncoveredGraceMs: 300`
- `uncoveredAlertCooldownMs: 20000`
- `climbWindowMs: 1000`
- `h3aHoldSec: 35`
- `alertBannerMs: 4000`
- `quietBannerText: 'Lặng.'`
- `alarmSpeedMsg: 'Cảnh giác 1 — dũa lệch nhịp pháo một lần là lộ.'`
- `fileNoiseRadiusTiles: 10` (`N3`)
- `rates`: `{ phase1EndSec: 30, quietEndSec: 35, continuousEndSec: 85 }`

### 2.2. `GameState` bổ sung (`SCHEMA_VERSION = 7`)
- `night30UncoveredFileMs: number`
- `night30UncoveredCooldownMs: number`
- `night30AlertBannerMs: number`
- `night30ConfessorReleased: boolean`
- `night30EscapedActors: ActorId[]`
- `night30Outcome: 'none' | 'success' | 'alarm' | 'timeout'`
- `night30FileUncoveredFlashMs: number` (để `WorldScene` nháy đỏ thanh tiến độ & bật `sfx-file`)
- `FORBIDDEN_ACTIONS` (trong `src/data/suspicion.ts`): thêm `'lift_bars'`, `'climb_window'` nếu cần hành động cầm đồ/vượt ngục bị lính chú ý (riêng `file_bars` đã có sẵn!).

---

## 3. Tiêu chí kiểm thử T-007 (§9 `[TĐ]` & `[NG]`)

| Mã | Loại | Nội dung kiểm thử |
|---|---|---|
| T007-A1 | `[TĐ]` | **Chuyển vào `night30_m1`:** `file` trong chỗ giấu tự động sang túi Út (hoặc `file_dull` `40 000 ms` nếu mất hết); chỉ có `g_m1_san` và `g_m1_hl` khi `canhGiac = 0`; thêm `g_m1_t1` ngay từ giây 0 khi `H3 = c` (`canhGiac = 1`). |
| T007-A2 | `[TĐ]` | **H3 = a:** Nếu `h3Confessor = 'ut_ren'` (hoặc `'ti_sao'`), ở `0–35 s` `actors[confessor].inCellar === true` và `g_m1_hl` đứng ở `(9,14)`; tới giây `35` được thả về vị trí đầu đêm và `g_m1_hl` lùi về `(9,15)`. |
| T007-B1 | `[TĐ]` | **Lặng 30–35 s & Pháo che:** Giây `6–10` và `18–22` `maskLevel = 1` (dũa được); giây `30–35` đồng hồ đi `23:50 → 23:55`, nhân vật không điều khiển được; giây `35–85` `maskLevel = 3`. |
| T007-B2 | `[TĐ]` | **Dũa ngoài pháo & Báo động:** Giữ `E` dũa quá `300 ms` khi `maskLevel = 0` → `night30UncoveredFileMs` vượt `300`, `canhGiac +1` và kéo `g_m1_san` tới xem (không đi vào `mai_thap`); nếu đang ở `canhGiac = 1`, chỉ `1` lần trượt > 300 ms kích hoạt `night30Outcome === 'alarm' && night30Finished === true`. |
| T007-C1 | `[TĐ]` | **Thông tuyến thoát hoàn chỉnh & Replay:** Út dũa đủ `30 000 ms` (hoặc `40 000 ms` dũa cùn) trong pháo → Hai Lò nhấc song `3000 ms` (`(15,9) === '.'`) → Tí và Hai Lò giữ `E` `1000 ms` qua cửa sổ lên `(16,9)` → `night30Outcome === 'success' && night30Finished === true`, `replay().matches === true`. |
| T007-D1 | `[NG]` | **Trình duyệt, Ending & 33/33 Audio:** Chạy Đêm 30 trên `http://localhost:5175/`, kiểm tra HUD pháo/Lặng/cảnh báo Cảnh giác 1, thanh tiến độ dũa/nháy đỏ, chuyển sang `EndingScene` hiện đầy đủ `"Sự thật"` mini (Hai Lò, Tí, Út, Tư Kéo, P3/P4/P5/W3, H3), và xác nhận `33/33` file WAV trả HTTP `200`, `0` console warn/error/404. |
