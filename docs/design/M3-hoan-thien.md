# Spec M3 — Hoàn thiện: Menu Khởi đầu, Cài đặt, Lưu/Tải 3 ô, Sổ tay, Lịch sử & Quyền riêng tư

> Người viết: `game-designer` · Ngày: 2026-12-03  
> Nguồn đối chiếu: `docs/GDD.md` v1.5 (§3.1, §5.8.2, §5.8.10, §5.8.15, §8–§10, §13) · `docs/story.md` (§13–§15) · `docs/TECH.md` (§3, §6, §11) · `src/systems/keyboardInput.ts`, `src/sim/state.ts`, `src/data/puzzles.ts`.  
> Phụ trách thực thi: `gameplay-programmer` · `tech-lead` · `narrative-writer` (hoàn tất kiểm chứng §14) · Kiểm thử: `qa-tester` (`T-M3`).

---

## 1. Màn hình Khởi đầu (`TitleScene`) & Luồng điều hướng

### 1.1. Các mục trên `TitleScene` (960×540, phông `font-vn-18`)
1. **Tiếp tục** *(nổi bật khi có ít nhất 1 ô lưu hợp lệ cùng `SCHEMA_VERSION`)*: Hiển thị tóm tắt ô lưu mới nhất (`Ngày [27/28/29/30] · [Giờ] · [Tên nhân vật]`), bấm vào nạp thẳng điểm lưu giai đoạn đó (chơi đơn; nếu là bản lưu online, chuyển vào `LobbyScene` làm chủ phòng tạo mã cho bạn vào tiếp).
2. **Chơi đơn**: Mở chọn nhân vật chính (`Tí Sáo` / `Chú Hai Lò` / `Thầy Khải` / `Út Rèn`) + chọn ô lưu (`1..3`, cảnh báo xác nhận nếu ghi đè ô đang có dữ liệu).
3. **Chơi Online**: Mở `LobbyScene` (Tạo phòng / Nhập mã 5 ký tự). Trước lần đầu bật mic kiểm tra cờ đồng thuận Quyền riêng tư (§5).
4. **Tải ván lưu (3 ô)**: Mở Modal Quản lý 3 ô lưu `vngt.save.1..3` (§3).
5. **Sổ tay tù nhân**: Mở Sổ tay tổng hợp ngoài trận (kết cục đã mở khóa, P1–P10, W1–W4, manh mối & nghi phạm — §4).
6. **Ghi chú lịch sử**: Mở trang đọc toàn văn `story.md §14.1` (§4.2).
7. **Cài đặt**: Mở Modal Cài đặt đầy đủ (§2).
8. **Quyền riêng tư & Micro**: Mở trang Quyền riêng tư nguyên văn `GDD §5.8.15` (§5).
9. *(Góc dưới, chỉ hiện khi `VITE_DEBUG` / dev)*: `[F] Thử phông 134 ký tự`.

---

## 2. Modal Cài đặt đầy đủ (`localStorage['vngt.settings']` & `vngt.micCalib`)

Modal Cài đặt dùng chung cho **TitleScene** và **Menu Tạm nghỉ (`Esc` trong `UiScene`)**, chia thành **3 tab gọn**: `Âm thanh & Giọng` · `Hiển thị & Trợ năng` · `Điều khiển`. Lưu tự động ngay khi bấm `Áp dụng` hoặc đóng modal; nút `Khôi phục mặc định` đặt lại toàn bộ cấu hình tab hiện tại.

### 2.1. Tab `Âm thanh & Giọng`
| Mục | Khóa lưu trữ | Dải giá trị & Mặc định | Hành vi & Ràng buộc |
|---|---|---|---|
| **Âm lượng Tổng** | `masterVolume` | `0.00..1.00` (bước `0.05`, mặc định `0.85`) | Nhân lên toàn bộ BGM, SFX và Giọng đồng đội (`Phaser.Sound.volume` + đầu ra `ProximityVoice`). |
| **Nhạc nền (BGM)** | `bgmVolume` | `0.00..1.00` (bước `0.05`, mặc định `0.70`) | Điều chỉnh kênh `bgm-*` theo thời gian thực. |
| **Hiệu ứng (SFX)** | `sfxVolume` | `0.00..1.00` (bước `0.05`, mặc định `0.85`) | Điều chỉnh `sfx-*` (kẻng, gõ tường, pháo, dũa, bước chân, ping). |
| **Giọng đồng đội** | `voiceVolume` | `0.00..1.00` (bước `0.05`, mặc định `1.00`) | Điều chỉnh `masterVoiceGain` của `ProximityVoice` (vẫn qua bộ giới hạn đỉnh `−3 dBFS`). |
| **Độ nhạy micro** | `micGainDb` | `−12..+12 dB` (bước `1 dB`, mặc định `0 dB`) | Áp dụng gain cố định trước `AnalyserNode`; khi kéo đổi `Δ dB`, **cùng dịch chuyển các ngưỡng `F, W, N` trong `vngt.micCalib` thêm `Δ dB`** (`GDD §5.8.2`). |
| **Hiệu chỉnh Micro (3 bước F / W / N)** | `vngt.micCalib` | Mặc định `F = −55`, `W = −38`, `N = −26 dBFS` | Nút **"Hiệu chỉnh 3 bước"** mở lại luồng `≤ 20 s` (`story.md §12.2`):<br>1) Im lặng `3 s` → đo `F` (trung vị dBFS).<br>2) Nói thường câu mẫu `3 s` → đo `N` (phân vị 80), suy ra `W = N − 12 dB` *(hoặc bước đo `W` thì thầm riêng nếu bật cờ kiểm thử M1b; nếu `N − W < 6 dB` cho thử lại 1 lần, vẫn lỗi thì `W = N − 12`)*.<br>3) Phát kẻng `2 s` ra loa → đo `E`.<br>- Nếu `F > −40 dBFS` → cảnh báo *"Phòng hơi ồn..."*<br>- Nếu `E − F > 10 dB` → cảnh báo đeo tai nghe và **ép bật Nhấn để nói** (`pttForcedByEcho = true`).<br>- Có nút **"Chỉnh tay F / W / N"** (mục nâng cao cho phép sửa số nguyên `dBFS` với ràng buộc `F < W − 4` và `W <= N − 6`). |
| **Chế độ Nhấn để nói (`V`)** | `pttEnabled` | `boolean` (mặc định `false` trên PC = Mic mở; `true` bắt buộc nếu phát hiện vọng) | Hiển thị nguyên văn ghi chú `GDD §5.8.7`: *"An toàn hơn về luật, nhưng mất sự tự nhiên."* Khi `true`: không giữ phím `ptt` (`V`) = ngừng truyền audio **và** ép `voiceLevel = 0`. |

### 2.2. Tab `Hiển thị & Trợ năng`
| Mục | Khóa lưu trữ | Mặc định | Hành vi |
|---|---|---|---|
| **Chỉ báo âm thanh trực quan** | `visualAudioCue` | `false` *(bật sẵn nếu chọn "Không mic" hoặc bật tay)* | Theo `GDD §5.8.10`:<br>1) Sóng `1–3` vạch trên đầu đồng đội đang nói mà bạn nghe được (`≥ −24 dB`).<br>2) Sóng mờ ở mép màn hình hướng về tiếng ù qua tường đá.<br>3) Mũi tên ngắn từ bong bóng `"…/?/!"` của lính chỉ về nhân vật bị nghe.<br>4) Phụ đề ngắn ở góc dưới cho sự kiện âm thanh quan trọng (*"Kẻng điểm danh"*, *"Pháo nổ"*, *"Gõ: Đợi"*). |
| **Hiện nón tầm nhìn cảnh báo** | `showVisionCones` | `true` | Bật/tắt vẽ lớp bán trong suốt + viền chấm của nón nhìn lính & vệt đèn pha K4 (`GDD §3.1`). Lưu ý: vòng khóe mắt gác đứng `2 ô` vẫn ẩn/hiện đồng bộ theo tùy chọn này. |
| **Chỉ qua máy chuyển tiếp (che IP P2P)** | `forceTurnRelay` | `false` | Đặt `iceTransportPolicy: 'relay'` trên kết nối WebRTC (`GDD §5.8.15`). |

### 2.3. Tab `Điều khiển` (Đổi phím tắt & Đồng bộ `KeyboardInput`)
- Danh sách hành động cho phép đổi phím (lấy trực tiếp từ `KEYS` trong `src/systems/keyboardInput.ts`, **loại trừ `debugEnd`**):
  `up (W)`, `down (S)`, `left (A)`, `right (D)`, `sneak (SHIFT)`, `run (SPACE)`, `interact (E)`, `skill (Q)`, `aiOrder (R)`, `wait (T)`, `actor1 (1)`, `actor2 (2)`, `actor3 (3)`, `actor4 (4)`, `knock (K)`, `notebook (B)`, `ptt (V)`, `mute (M)`, `whisperOpen (C)`, `pingQuick (Z)`, `pause (ESC)`. *(Các phím phụ cố định vẫn giữ dự phòng: phím mũi tên cho di chuyển nếu chưa gán đè, `Tab` cho Bảng kế hoạch, `Enter`/`Shift+Enter` cho gõ chữ.)*
- **Luật đổi phím:**
  1. Bấm vào ô phím của hành động → hiện *"Nhấn phím mới (Esc để hủy)..."*
  2. Nếu phím mới đang gắn cho hành động khác → tự **hoán đổi (swap)** hai hành động và hiện thông báo nhỏ *"Đã đổi chỗ với [Hành động]"*, tránh để hành động bị trống phím.
  3. Cấm gán các phím hệ thống trình duyệt/UI cố định (`TAB`, `ENTER`, `F1..F12`).
  4. Ngay khi bấm `Áp dụng` hoặc đóng Modal Cài đặt, `UiScene`/`WorldScene` gọi `keyboardInput.applyBindings(settings.keyBindings)` để đăng ký lại `Phaser.Input.Keyboard.Key` mà **không cần tải lại trang**.

---

## 3. Lưu / Tải `localStorage` 3 ô (`vngt.save.1..3`) & Kiểm tra `SCHEMA_VERSION`

### 3.1. Cơ chế Tự động + Thủ công đúng luật `GDD §10`
- **Nguyên tắc chống gian lận giữa cảnh (`GDD §10`):** Không cho phép lưu hoặc tải tự do giữa một giai đoạn đang chạy dở (tránh lưu/tải né bị bắt), nhưng hỗ trợ **đầy đủ 3 ô lưu (`vngt.save.1`, `vngt.save.2`, `vngt.save.3`)** kết hợp lưu tự động và quản lý thủ công:
  1. **Lưu tự động (Auto-save):** Mỗi khi bắt đầu ván mới vào một ô đã chọn (`1..3`), mỗi lần chuyển sang **đầu một giai đoạn mới** (`rollcall_morning`, `work_morning`, `meal`, `work_afternoon`, `rollcall_afternoon`, `bath`, `evening`, `night`, `day30_montage`, `night30`), và ở **mốc đặc biệt `21:00 đêm 30`**, hệ thống tự ghi đè `GameState` (`cloneState(state)`) vào đúng ô đang chơi.
  2. **Lưu/Quản lý thủ công trên 3 ô:**
     - Ở **Menu Tạm nghỉ (`Esc`)** hoặc tại **Bảng kế hoạch đầu giai đoạn**: có nút **"Lưu điểm đầu giai đoạn sang ô khác"** (sao chép **điểm lưu đầu giai đoạn gần nhất** — không phải tick hiện tại — sang ô `1/2/3` người chơi chọn để giữ mốc nhánh rẽ trước H3/Đêm 30).
     - Tại **Modal 3 ô lưu** (mở từ `TitleScene`): mỗi ô hiện rõ thông tin, hỗ trợ **Tải ván**, **Chơi lại từ `21:00 Đêm 30`** (nếu ô đó đã chạm đêm 30 hoặc đã kết thúc ván!), **Sao chép sang ô trống**, **Xóa ô**.
  3. **Khóa tải khi bị bắt giữa ván:** Nếu người chơi vừa thua/bị kết thúc ván (`KT4`/`KT5`), nút *"Tải lại giữa chừng"* không xuất hiện; chỉ có **"Chơi lại từ `21:00 đêm 30`"** (nếu có `night30Checkpoint`) hoặc **"Về Menu chính / Chơi ván mới"**.
  4. **Ván Online:** Chủ phòng lưu bản sao vào ô mình chọn; đầu mỗi giai đoạn gửi `stage_save` qua `rel` để máy khách giữ bản sao bộ nhớ/tệp tạm cho chuyển chủ phòng; buổi chơi sau ai giữ bản lưu cũng mở lại phòng được và gán người vào 4 nhân vật (thiếu ai AI cầm).

### 3.2. Kiểm tra `SCHEMA_VERSION` & Xử lý lệch phiên bản sạch sẽ
- Khi đọc từng khóa `vngt.save.1..3` (và `vngt.settings`, `vngt.profile`):
  1. Bọc trong `try { JSON.parse(raw) } catch`. Nếu chuỗi JSON hỏng → coi ô là `corrupted`, hiện nhãn *"Dữ liệu lỗi"*, chỉ cho nút **Xóa ô**, tuyệt đối không throw exception làm kẹt `TitleScene`.
  2. Kiểm tra `record.schemaVersion === SCHEMA_VERSION` (đồng bộ với `src/sim/state.ts`) và các trường tối thiểu (`payload?.actors`, `payload?.flags`, `payload?.day`, `payload?.phase`).
  3. Nếu `record.schemaVersion !== SCHEMA_VERSION` → gán trạng thái `incompatible`: hiện nhãn rõ **`"Bản lưu cũ (vX · hiện tại vY)"`**, **vô hiệu (xám) nút `Tải` và `Chơi lại Đêm 30`**, vẫn giữ thông tin ngày/tên nhân vật để người chơi biết đó là ván nào, và chỉ mở nút **`Xóa ô`** (`GDD` / `TECH §11`: *"không nạp bừa"*).
  4. Khi ghi `localStorage.setItem`: bọc bắt `QuotaExceededError` — nếu đầy bộ nhớ trình duyệt, tự xóa log `payload.logs` cũ (chỉ giữ `20` dòng log gần nhất) rồi thử ghi lại; nếu vẫn lỗi, hiện thông báo vàng *"Bộ nhớ trình duyệt đầy, không thể lưu."*

---

## 4. Sổ tay Tù nhân đầy đủ & Mục "Ghi chú lịch sử"

### 4.1. Sổ tay tù nhân (Mở bằng phím `B` trong ván hoặc từ `TitleScene`)
- **Trong ván (`UiScene`):** đọc trực tiếp từ `GameState` của ván hiện tại (tự động đồng bộ, **không lộ** bí mật của người khác trong online: thẻ bí mật của nhân vật khác bị khóa nếu không phải `originalOwner`; `chiDiemId` không bao giờ lộ trước khi vạch mặt/kết thúc).
- **Ngoài ván (`TitleScene`):** đọc từ `localStorage['vngt.profile']` (lưu các thành tựu/mục đã từng khám phá qua mọi lượt chơi).
- **Cấu trúc 5 Tab của Sổ tay:**
  1. **Sự kiện & Nhật ký:** Dòng thời gian các ngày đã đi qua (`27 → 30`), tóm tắt kết quả Hội ý (`H1`, `H3`, `H5`), trạng thái `Đối chất`, tình trạng Hai Lò (`dấu hiệu 1–2` nếu đã thấy), và danh sách Trò chuyện cặp đã thực hiện.
  2. **Câu đố (`P1–P10`):** Liệt kê `P1..P10` với badge trạng thái (`Chưa mở` · `Đang làm` · `Hoàn thành` · `Dùng dự phòng`), vai phụ trách, mô tả ngắn từ `MAIN_PUZZLES` (`src/data/puzzles.ts`), và trạng thái các mảnh đường thoát (`Mái`: `Dũa + Chìa xưởng + Dây móc`; `Cổng phụ`: `Dũa + Giúp Bảy Thận + Giấy thông hành giả`; `Sổ Chạp`: `Phần 1/2/3`).
  3. **Mã gõ tường (`W1–W4` & 12 từ):**
     - Bảng `12` từ: các từ nằm trong `state.wordsLearned` hiện đủ chữ + ký hiệu `·/—` + nút nghe thử âm sắc giả lập; từ chưa học hiện **`"?"`** (`GDD §5.5`).
     - Thẻ `W1`, `W2`, `W3`, `W4`, `Câu hầm 1–2`: hiện vè/đề bài + các bậc gợi ý đã mở (`60/120/180 s` hoặc từ Khải) + đáp án nếu đã giải.
  4. **Manh mối thật / giả & Nghi phạm:**
     - `3` thẻ cố định (`Tư Kéo`, `Ông Đồ Lương`, `Năm Cười`) với lý lịch công khai & dáng đi mô tả.
     - Mục **Manh mối đã thu thập (`cluesRead`)**: Manh mối 1 (giấy dưới bát), Manh mối 2 (nhịp bước Ông Cả W3), dấu hiệu `"Cái dáng đi này…"` *(chỉ hiện trên máy `originalOwner.ut_ren` nếu ở trong ván)*.
     - Mục **Bẫy tin giả (`fakeCluePlantedTo`)**: ghi chú Khải đã nói chỗ giấu giả nào cho ai (chum nước / bao trấu / xà nhà) và kết quả khám `19:00` ngày 28.
  5. **Kết cục đã đạt** *(chỉ hiển thị đầy đủ ở `TitleScene`)*: 5 thẻ (`KT1`, `KT2 — 4 người`, `KT2 — Người ở lại`, `KT4`, `KT5`), mở khóa khi đã đạt ít nhất 1 lần, kèm huy hiệu chế độ (`Đơn` / `Online` / `Thư thả`).

### 4.2. Mục "Ghi chú lịch sử" (đọc từ `docs/story.md §14.1`)
- Trang đọc toàn màn hình trong `TitleScene` (có thanh cuộn bằng bánh xe chuột / phím mũi tên / `W–S`), nạp dữ liệu từ `src/data/historyNotes.ts` (trích trực tiếp nội dung `docs/story.md §14.1`):
  - Khối 1: **Câu chuyện này là hư cấu.**
  - Khối 2: **Điều chúng tôi lấy cảm hứng.** *(độc quyền rượu/muối, "biến nhà tù thành trường học", gõ tường, cơm Tết trong lao)*
  - Khối 3: **Điều chúng tôi cố ý không làm.** *(không gợi cuộc vượt ngục thật/cống Hỏa Lò, không bôi nhọ, không tô vẽ bạo lực)*
  - Khối 4: **Vì sao là Tết.** *(nỗi nhớ nhà & tiếng pháo trước 1995)*
  - Khối 5: **Đọc thêm.** *(khu di tích, sách chuyên khảo, hồi ký)*
- **Cổng trước phát hành (Producer & Writer):** Mọi dòng có đánh dấu `(cần kiểm chứng)` trong `story.md §14.1` phải được người hiểu sử thẩm định và xóa thẻ `(cần kiểm chứng)` / điền nguồn chính thức vào `src/data/historyNotes.ts` trước khi đóng gói phát hành; trong bản dev/QA, hiển thị nguyên văn hoặc gắn nhãn ghi chú `[Bản nháp chờ kiểm chứng sử]` ở chân trang.

---

## 5. Màn hình & Modal Đồng thuận Quyền riêng tư & Micro (`GDD §5.8.15`)

### 5.1. Nội dung NGUYÊN VĂN bắt buộc (`GDD §5.8.15`)
Cả **Modal Đồng thuận trước khi mở mic** lẫn **Trang Quyền riêng tư** phải hiển thị **nguyên văn 100% đoạn sau** (không cắt xén; phần chữ nghiêng pháp lý giữ ở bản dev và cập nhật sau khi có tư vấn pháp lý trước thương mại hóa):

> Không ghi âm, không lưu, không gửi giọng tới máy chủ nào; không nhận dạng tiếng nói. Luật chỉ dùng một con số 0–3 tính trên máy bạn. Giọng đi P2P qua WebRTC, mã hóa DTLS-SRTP; TURN chỉ chuyển gói đã mã hóa. P2P lộ IP công cộng giữa bạn cùng phòng; có tùy chọn "chỉ qua máy chuyển tiếp". Mic chỉ mở trong phòng, biểu tượng mic luôn hiện. *Pháp lý NĐ 13/2023/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân: cần kiểm chứng; hỏi chuyên gia trước khi bán.*

*(Lưu ý phông `font-vn-18`: kiểm tra các ký tự `–` trong `"0–3"`, `"NĐ 13/2023/NĐ-CP"`, dấu ngoặc kép `"` đều có mặt trong bảng glyph của `font-vn-18.json`.)*

### 5.2. Luồng đồng thuận trước lần đầu mở mic
1. Khi người chơi bấm **Chơi Online** (hoặc bấm **Hiệu chỉnh Micro** trong Cài đặt) mà `settings.micConsentAccepted === false`:
   - Mở **Modal Đồng thuận Quyền riêng tư & Micro** trước khi trình duyệt gọi `navigator.mediaDevices.getUserMedia(...)`.
   - Trong modal có:
     - Đoạn văn bản nguyên văn `GDD §5.8.15` trên nền đá tối dễ đọc.
     - Checkbox/Toggle: **`Chỉ qua máy chuyển tiếp (che IP công cộng P2P, có thể tăng nhẹ độ trễ)`** → gắn với `settings.forceTurnRelay`.
     - Nút chính: **`Đồng ý & Bật Micro`** → lưu `micConsentAccepted = true`, mới tiến hành xin quyền mic của trình duyệt và chạy hiệu chỉnh 3 bước.
     - Nút phụ: **`Từ chối — Chơi Không mic`** → không gọi `getUserMedia`, đặt phiên vào chế độ **Không mic** (vẫn vào phòng online bình thường, nghe được bạn và giao tiếp bằng chữ thì thầm/nói/câu nhanh/ping).
2. Tại **Trang Quyền riêng tư** trên `TitleScene`: người chơi xem lại toàn văn `GDD §5.8.15`, bật/tắt `forceTurnRelay`, hoặc bấm **"Thu hồi đồng thuận Micro"** (đặt lại `micConsentAccepted = false`).

---

## 6. Cân bằng & Đánh bóng M3 (`GDD §8`, `§5.8.13`, `§13`)

1. **Trần tăng nền ồn tự động (`floor.capDb = +6` ở M3, `GDD §5.8.13`):** Trong `MicMeter`, nền ồn thích nghi `F_live` không được trôi vượt quá `F_calibrated + 6 dB` (tránh quạt/TV bật giữa ván kéo ngưỡng `F + 8` lên quá cao làm nuốt tiếng thì thầm `V1`).
2. **Dòng thống kê màn Sự thật:** Thêm dòng cuối ở `EndingScene`: *"Ván này: [x]/[y] người nói bằng giọng trong game."* (`x` = số người chơi có `totalVoiceActiveTicks > 0`, `y` = tổng số người chơi trong ván online).
3. **Rà `12+` & Ký tự phông:** Toàn bộ chuỗi văn bản mới của M3 (`historyNotes.ts`, `settings`, `notebook`, `privacy`) bắt buộc chạy kiểm tra **không chứa `<`, `>`, `→`** và mọi ký tự đều nằm trong `font-vn-18.json`, mọi câu đố/vè trong `puzzles.ts` có chú thích `// Đã rà 12+`.

---

## 7. Gợi ý Cấu trúc TypeScript cho Programmer (KHÔNG sửa `src/`)

```ts
// Đề xuất file dữ liệu & cấu hình mới: src/data/settings.ts, src/data/historyNotes.ts
// Và module quản lý lưu trữ: src/systems/storage.ts

export type RebindableAction =
  | 'up' | 'down' | 'left' | 'right'
  | 'sneak' | 'run' | 'interact' | 'skill'
  | 'aiOrder' | 'wait'
  | 'actor1' | 'actor2' | 'actor3' | 'actor4'
  | 'knock' | 'notebook' | 'ptt' | 'mute'
  | 'whisperOpen' | 'pingQuick' | 'pause';

export interface SettingsData {
  version: number; // SETTINGS_VERSION = 1
  masterVolume: number; // 0..1
  bgmVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  micGainDb: number; // -12..12
  pttEnabled: boolean;
  visualAudioCue: boolean;
  showVisionCones: boolean;
  forceTurnRelay: boolean;
  micConsentAccepted: boolean;
  keyBindings: Record<RebindableAction, string>; // Phaser KeyCode name, vd: 'W', 'SPACE'
}

export interface MicCalibData {
  floorDbfs: number;   // mặc định -55
  whisperDbfs: number; // mặc định -38
  normalDbfs: number;  // mặc định -26
  echoDeltaDb: number; // E - F
  pttForcedByEcho: boolean;
  calibratedAtIso: string | null;
}

export interface SaveSlotSummary {
  day: 27 | 28 | 29 | 30;
  clockText: string;
  phaseLabel: string;
  mainActor: ActorId;
  mode: 'solo' | 'online';
  canhGiac: 0 | 1 | 2;
  savedAtIso: string;
}

export interface SaveSlotRecord {
  schemaVersion: number;
  slot: 1 | 2 | 3;
  summary: SaveSlotSummary;
  payload: GameState;              // trạng thái đầu giai đoạn gần nhất
  night30Checkpoint?: GameState;   // điểm lưu riêng tại 21:00 Đêm 30
}

export type SaveSlotInspectResult =
  | { status: 'empty'; slot: 1 | 2 | 3 }
  | { status: 'ok'; slot: 1 | 2 | 3; record: SaveSlotRecord }
  | { status: 'incompatible'; slot: 1 | 2 | 3; foundVersion: number; summary?: SaveSlotSummary }
  | { status: 'corrupted'; slot: 1 | 2 | 3 };

export interface NotebookMetaData {
  version: number;
  unlockedEndings: Array<{ endingId: 'KT1' | 'KT2_4' | 'KT2_stay' | 'KT4' | 'KT5'; mode: 'solo' | 'online'; chill: boolean }>;
  solvedPuzzles: string[]; // 'P1'..'P10', 'W1'..'W4', 'cellar_1', 'cellar_2'
  learnedWords: string[];
  seenSuspectClues: string[];
}

// Mở rộng KeyboardInput (src/systems/keyboardInput.ts):
// - applyBindings(bindings: Record<RebindableAction, string>): void
//   (giữ phím mũi tên làm phím phụ cho up/down/left/right nếu không xung đột, và giữ F2 ở dev)
```

---

## 8. Tiêu chí nghiệm thu QA (`T-M3`)

| Mã | Loại | Nội dung kiểm thử | Ngưỡng đạt |
|---|---|---|---|
| **M3-01** | `[TĐ]` | **Lưu/Tải 3 ô & Tự động:** Chơi tới `meal` ngày 27 (ô 1), tải lại trình duyệt → bấm `Tiếp tục`; sao chép điểm lưu đầu giai đoạn sang ô 2; hoàn thành Đêm 30 ở ô 1 rồi thử `Chơi lại từ 21:00 đêm 30`. | Nạp đúng `clockMinutes`, vị trí, túi, cờ của đầu giai đoạn `meal` ở ô 1; ô 2 độc lập; `Chơi lại từ 21:00 đêm 30` đặt đúng `day = 30, phase = 'night30'`; **không** có nút tải lại giữa chừng lúc vừa thua. |
| **M3-02** | `[TĐ]` | **Lệch `SCHEMA_VERSION` & Dữ liệu hỏng:** Ghi đè `vngt.save.1` với `schemaVersion: 1` (khác `SCHEMA_VERSION`) và `vngt.save.2` với chuỗi JSON lỗi `"{bad"`. Mở `TitleScene` và Modal 3 ô. | Không crash, `0` console error; ô 1 hiện nhãn phiên bản cũ và khóa nút Tải (chỉ cho Xóa); ô 2 hiện `"Dữ liệu lỗi"` và chỉ cho Xóa; ô 3 vẫn dùng bình thường. |
| **M3-03** | `[TĐ]` + `[NG]` | **Modal Cài đặt & Đổi phím:** Chỉnh 4 thanh âm lượng, kéo `micGainDb = +4`, bật `Nhấn để nói (V)`, bật `Chỉ báo âm thanh trực quan`, tắt `Nón tầm nhìn`, đổi phím `interact` từ `E` sang `F` và `skill` sang `G`. Đóng modal và reload trang. | Giá trị giữ nguyên trong `localStorage['vngt.settings']`; `F, W, N` trong `vngt.micCalib` tăng `+4 dB`; vào chơi bấm `F` tương tác được ngay không cần reload; nón nhìn tắt đúng; sóng chỉ báo trực quan hiện đúng khi có giọng/gõ/kẻng. |
| **M3-04** | `[TĐ]` | **Đồng thuận Quyền riêng tư & Micro:** Xóa `localStorage['vngt.settings']`, bấm `Chơi Online` hoặc `Hiệu chỉnh Micro`. Thử nhánh **Từ chối**, sau đó thử **Đồng ý** và mở trang Quyền riêng tư. | Modal xuất hiện **trước** khi gọi `getUserMedia`; Từ chối → vào chế độ Không mic, `0` lời gọi `getUserMedia`; chữ trên Modal và Trang Quyền riêng tư khớp **100% nguyên văn `GDD §5.8.15`**. |
| **M3-05** | `[TĐ]` + `[NG]` | **Sổ tay tù nhân & Ghi chú lịch sử:** Mở Sổ tay (`B` trong ván và từ Title) qua đủ 4/5 tab; mở `Ghi chú lịch sử` và cuộn đọc hết trang. | Sổ tay hiện đúng từ chưa học là `"?"`, cập nhật P1–P10/manh mối/bẫy tin giả theo `GameState`, không lộ `chiDiemId`/thẻ người khác khi online; `Ghi chú lịch sử` hiển thị đủ `story.md §14.1`, không vỡ dấu tiếng Việt `font-vn-18`. |
| **M3-06** | `[TĐ]` | **Rà 12+ & Ký tự font & Build:** Kiểm tra toàn bộ `src/data/puzzles.ts`, `historyNotes.ts`, chuỗi UI mới; chạy `npm run build` và `npm run sim:test`. | Mọi đố chữ/vè có `// Đã rà 12+`; `0` ký tự ngoài `font-vn-18.json`; `npm run build` & `sim:test` pass `100%`. |
| **M3-07** | `[NG]` | **Cân bằng & Chơi trọn 3 lượt QA liên tiếp:** QA chơi trọn 3 lượt liên tiếp (đơn + online) và đối chiếu số liệu mục 8 (`GDD §13 M3`: ≥ 70% thoát được ≥ 1 người ở nhóm thử mới, KT1 lần đầu ≤ 15%, KT5 lần đầu ~25–35%, ≤ 1 lần biệt giam/ngày). | `0` lỗi chặn ván trong 3 lượt chơi liên tiếp; ngưỡng cân bằng nằm trong mục tiêu hoặc có báo cáo đề xuất chỉnh bảng số liệu `src/data/`. |
