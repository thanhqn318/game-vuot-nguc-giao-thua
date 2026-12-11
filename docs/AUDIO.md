# Danh mục âm thanh — Vượt Ngục Giao Thừa

> Do `sound-designer` duy trì (T-003b). Mọi file sinh bằng code, không tải từ ngoài.
> **Sinh lại:** `npm run audio` (= `node scripts/audio/generate-audio.mjs`). Sinh 1 vài key: `node scripts/audio/generate-audio.mjs sfx-knock_wood bgm-day28`.
> **Kiểm tra riêng:** `node scripts/audio/verify-audio.mjs`. Script kiểm header RIFF/PCM/mono/22050 Hz/16-bit, kích thước chunk, thời lượng, đỉnh, số mẫu bị cắt (clip), mép đầu/cuối của SFX một lần, chỗ nối của vòng lặp. NaN bị chặn trước khi ghi file.
> **Định dạng:** WAV PCM 16-bit mono 22050 Hz (TECH §8.1). Kết quả tất định: chạy lại ra đúng từng byte.

## Cấu trúc script

| File | Nội dung |
|---|---|
| `scripts/audio/manifest.mjs` | **Nguồn duy nhất**: key, công thức, có lặp hay không, mức đỉnh. Thêm âm mới thì thêm ở đây |
| `scripts/audio/sfx.mjs` | Công thức SFX: tổng hợp mode (kẻng, gõ, đe, bát), nhiễu có lọc (pháo, dũa, diêm), tiếng cạ có hạt (gõ dài, dũa) |
| `scripts/audio/music.mjs` | Tracker nhỏ: nốt viết dạng chuỗi 8 bước/ô nhịp, nhạc cụ sáo / đàn gảy / đàn rung / phách–mõ / trống trầm |
| `scripts/audio/lib/dsp.mjs`, `lib/wav.mjs` | Bộ lọc biquad, reverb, PRNG có seed, chuẩn hóa, đọc/ghi WAV |
| `scripts/audio/generate-audio.mjs` / `verify-audio.mjs` | Sinh rồi tự kiểm. Xóa WAV cũ không còn trong manifest |

## Mức âm lượng (đã nướng sẵn vào file)

- **SFX tín hiệu** (kẻng, gõ, dũa, pháo, diêm, ping, "!"): đỉnh **−3 dBFS**.
- **SFX phụ** ("?" −8, xột xoạt −6, gõ từ hầm −5), **nền che tiếng** (lò rèn, nhà ăn −5; pháo thưa −4; sóng −8).
- **Nhạc:** đỉnh **−12 dBFS** (RMS khoảng −27 dBFS), luôn nhỏ hơn SFX. Vì vậy cứ để `volume` mặc định `1` cho SFX. Nhạc chỉnh theo bảng dưới.
- Đã kiểm: 0 mẫu bị clip; mép đầu và cuối của mọi SFX một lần = 0; chỗ nối vòng lặp nhỏ hơn bước mẫu thông thường.

## Bảng âm thanh

Mọi file nằm ở `public/assets/audio/<key>.wav`. Nạp ở `BootScene`: `this.load.audio(key, 'assets/audio/' + key + '.wav')`.
**Lặp** = phát với `loop: true`. File đã cắt để nối liền, không cần fade ở chỗ nối.

### Kẻng (cùng một cái kẻng, khác nhịp đánh → nghe là biết việc gì)

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `sfx-gong_rollcall` | 3,40 s | **Báo trước điểm danh 15 s** (5:30, 17:00 khám) — cùng lúc HUD "Điểm danh — im lặng" | 1 lần · `1.0` | 3 tiếng chậm cách 1 s: "beng… beng… beng" |
| `sfx-gong_meal` | 2,40 s | Bắt đầu giờ cơm 11:00 | 1 lần · `0.9` | 2 cặp "beng-beng" nhanh: nghe vui hơn điểm danh |
| `sfx-gong` | 1,40 s | Một tiếng: hết giờ cơm, đổi giai đoạn khác, ô kẻng Cảnh giác tăng | 1 lần · `0.6` | `WorldScene` đang phát khi đổi giai đoạn (`0.45`), giữ được |
| `sfx-gong_alarm` | 1,60 s | **Báo động** (Cảnh giác lên 2, đêm 30), lính hô "Kẻng! Kẻng!" | **Lặp** · `0.9` tới khi hết cảnh | 8 tiếng/vòng, dồn dập |
| `sfx-gong_test` | 2,00 s | Bước 3 hiệu chỉnh mic: "Đừng nói. Nghe tiếng kẻng…" (đo E) | 1 lần · `1.0` (cố định, đừng đổi để E so được giữa các máy) | 2 tiếng đều nhau |

### Gõ tường — 4 âm sắc + Ông Cả, mỗi âm có bản **ngắn** và **dài**

Mã gõ (GDD 5.5): ngắn = giữ < 200 ms, dài = giữ ≥ 350 ms. Hai bản khác nhau rõ về **độ dài nghe thấy**, không chỉ về cao độ:
- **ngắn**: tiếng gọn, tắt hẳn sau khoảng 120 ms, nên hai tiếng gõ cách nhau 250 ms vẫn tách rời;
- **dài**: tiếng gõ nặng hơn, sau đó là tiếng **cạ/miết** kéo dài (gỗ, đá) hoặc **ngân** (sắt, bát), còn rõ tới khoảng 440 ms, chỉ thấp hơn tiếng gõ khoảng 15 dB.

| Key (ngắn / dài) | Thời lượng | Âm sắc | Đề xuất gán (cần game-designer chốt) |
|---|---|---|---|
| `sfx-knock_wood` / `sfx-knock_wood_long` | 0,16 / 0,48 s | Gỗ: "cốc" rỗng; bản dài miết đốt tay | **Tí** (gõ ván giường) |
| `sfx-knock_bowl` / `sfx-knock_bowl_long` | 0,16 / 0,48 s | Đũa gõ miệng bát sành: "keng" sáng; bản dài ngân và miết vành | **Hai Lò** (người bếp) |
| `sfx-knock_stone` / `sfx-knock_stone_long` | 0,16 / 0,48 s | Đốt tay vào tường đá: "cộp" đục, trầm; bản dài cạ sạn | **Khải** |
| `sfx-knock_iron` / `sfx-knock_iron_long` | 0,16 / 0,48 s | Song sắt: "tinh" kim loại; bản ngắn bị chặn tay, bản dài ngân | **Út** |
| `sfx-knock_cellar` / `sfx-knock_cellar_long` | 0,24 / 0,56 s | Đá nghe **qua một bức tường** từ hầm: bị lọc mờ, có chút vang hầm | **Ông Cả** (W2, W3, manh mối 2) |

GDD (§11 và art-style) ghi 4 âm sắc gỗ, đá, sắt, bát nhưng chưa ghi ai gõ âm nào. Cách gán trên là đề xuất. M1 chỉ cần 3 âm cho Tí, Hai Lò, Út cộng tiếng Ông Cả.

**Cách nối (gameplay-programmer):**
- Người chơi gõ: khi **thả phím**, xếp loại theo `KNOCK_TIMING`. < 200 ms thì phát bản ngắn, ≥ 350 ms thì bản dài. Khoảng 200–349 ms thì phát theo cách code xếp loại (nếu không khớp thì phát bản ngắn kèm "?").
- Ông Cả / phát lại cụm gõ: theo `KNOCK_PLAYBACK` (GDD §5.5 "Nhịp phát lại"), tính **từ khởi phát tiếng này tới khởi phát tiếng sau**: sau tiếng ngắn **300 ms**, sau tiếng dài **650 ms**, ngắt từ **1200 ms**, hết câu **2400 ms**. Đo với mẫu: ngắn (file 0,16 s, nghe rõ ~120 ms) còn ~180 ms lặng; dài (file 0,48 s, ngân ~440 ms) còn ~170 ms lặng; `cellar` ngắn 0,24 s / dài 0,56 s còn 60 / 90 ms, vẫn tách rời vì đuôi vang đã xuống rất thấp. Không cần cắt tiếng trước.
- Nhịp bước chân (manh mối 2, `footstepTapDurationsMs`, ví dụ Tư Kéo 180/180/450/180/180): **chỉ dùng mẫu ngắn**, bước cách nhau 150–220 ms. Với `knock_cellar` (0,24 s) thì đuôi vang chồng lên tiếng sau ở 150–220 ms. Tiếng gõ đầu vẫn nghe rõ nhưng dễ nhòe, nhất là nhịp 150 ms của Đồ Lương. Khi phát nhịp bước: **dừng voice trước bằng fade 20–30 ms** lúc khởi phát tiếng sau, hoặc hạ `volume` của voice trước còn ~0.5. Không dùng `rate` để làm ngắn. Lưu ý: GDD ghi "tiếng dài chỉ ở cuối chu kỳ" (Năm Cười `··—`), trái với "chỉ mẫu ngắn". Nếu giữ tiếng dài thì dùng `knock_cellar_long` và để ≥ 650 ms sau nó (khớp chu kỳ nghỉ 450–650 ms chỉ khi nghỉ = 650).
- Manh mối 2 dùng cùng file `cellar`, chỉ đổi nhịp.
- Gõ qua tường là kênh duy nhất xuyên buồng: người ở buồng bên phát âm của người gõ với `volume 0.6–0.7`. Có thể thêm phụ đề "Gõ: Đợi" (GDD 5.8.10).
- **Đổi cao độ ngẫu nhiên:** `detune ±25 cent` mỗi lần gõ cho bớt máy móc. **Không** dùng `rate` để làm dài/ngắn tiếng. Không đổi quá ±40 cent để âm sắc vẫn nhận ra được.

### Dũa song (N3)

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `sfx-file_loop` | 2,00 s | **Trong lúc Út giữ dũa** (ngày ở xưởng, đêm 30 ở song cửa sổ) | **Lặp** · `0.9`; thả phím thì dừng với fade 60 ms | 4 nhát/vòng = 120 nhát/phút: nhát đẩy rít mạnh, nhát kéo nhẹ. Đều nhịp để ăn với tràng pháo |
| `sfx-file` | 0,50 s | Một nhát lẻ: thử dũa, hủy sớm, hoặc lúc dũa **ngoài tiếng che** trong 300 ms ân hạn (phát thêm một nhát to để người chơi giật mình) | 1 lần · `1.0` | Mỗi lần bắt đầu: `rate 0.96–1.04` |

### Pháo & diêm (đêm 30) — che tiếng có thật

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `sfx-match` | 0,60 s | **Báo trước 2 s** mỗi tràng (giây 4, 16, 33 của `night30_m1`) | 1 lần · `1.0` | Quẹt, "phựt", lửa xèo. Dễ nghe kể cả dưới nhạc |
| `sfx-firecracker_string` | **4,00 s** (đúng cửa sổ che 4 s) | **Tràng pháo lẻ** (che −1): giây 6–10 và 18–22 | 1 lần · `1.0`, phát đúng `startSec` | Ngòi xèo 0,15 s rồi nổ dày dần, thưa ở cuối. Tắt trước 4,0 s nên người chơi tự biết lúc nào hết che |
| `sfx-firecracker_continuous` | 6,00 s | **Pháo nổ liền** 0:00–0:10 (giây 35–85, che −3) | **Lặp** · `1.0`; fade in 150 ms, fade out 400 ms ở giây 85 | 3 lớp gần, vừa, xa cộng tiếng ầm. Rất đều (RMS 50 ms từ −20 đến −12 dBFS, không có lỗ), năng lượng dồn ở dải 300 Hz–3 kHz, nghe là biết đủ át tiếng nói |
| `sfx-firecracker_sparse` | 5,00 s | **Pháo thưa** 0:10–0:15 (giây 85–90) | **Lặp** · `0.8` | Vài tiếng xa vọng tường biển |
| `sfx-firecracker` | 0,44 s | Một quả lẻ: trang trí (ngoài phố, Title/Ending), hoặc chèn ngẫu nhiên lúc pháo thưa | 1 lần · `0.7–1.0` | `detune ±150 cent` |

### Nền che tiếng ngày 28

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `sfx-forge_loop` | 4,80 s | **Giờ búa 12:00–14:00** và khi Út rèn (lò rèn che −2) | **Lặp** · âm theo khoảng cách: `1.0` trong 5 ô quanh lò, giảm tuyến tính về `0` ở 10 ô | Nhịp búa đều, tiếng nảy trên đe, lửa lách tách, ống bễ thổi. Nghe được vùng che "dày" tới đâu |
| `sfx-hammer` | 0,60 s | Một nhát búa: Út làm công thức ⚒ (R1–R5), rèn ngoài giờ búa (N2) | 1 lần · `1.0` | `detune ±50 cent`. Lặp lại thì cách nhau khoảng 0,6 s |
| `sfx-canteen_loop` | 6,00 s | **Giờ cơm** 11:00–12:00, khi nhân vật ở trong nhà ăn (che −1) | **Lặp** · `0.8` trong nhà ăn, `0.3` ở sân trong sát cửa | Bát đũa lách cách, đặt bát, tiếng người lào xào không thành chữ |
| `sfx-dishes` | 0,32 s | Một lần: đặt bát ở ô phát cơm, lật bát thấy manh mối 1, dấu hiệu bát cá | 1 lần · `1.0` | `detune ±100 cent` |

### Lính, đồng đội, UI

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `sfx-ping` | 0,11 s | "Cạch" khi ping (Z / chuột giữa), cả máy gửi lẫn máy nhận | 1 lần · `1.0` | Hai thanh tre gõ nhau, khô và gọn. **Không** đổi cao độ (âm UI phải nhất quán) |
| `sfx-alert` | 0,32 s | Lính hiện **"!"** (thấy rõ, V3, Đi xem), bị bắt quả tang | 1 lần · `1.0` | Gõ sắc rồi hai bậc đi lên. Không đổi cao độ. Chặn phát lại trong 300 ms để tránh dồn |
| `sfx-guard_question` | 0,28 s | Lính hiện **"?"** (nghe V2, nghe N1, quay mặt) | 1 lần · `0.8` (đỉnh đã thấp hơn "!" 5 dB, nhưng là tiếng kéo dài nên nghe gần bằng; hạ thêm cho "!" nổi hơn) | Một tiếng đi lên như hỏi "hử?". `detune ±40 cent`. Trong 8 s hồi quay mặt (5.8.3 mục 4) vẫn phát nhưng `volume 0.5` |
| `sfx-rustle` | 0,50 s | "Xột xoạt" **điềm báo Nghe lỏm** (thanh > 50, 5.8.6), tù nhân trở mình | 1 lần · `0.9` | `detune ±100 cent`. Người chơi tinh tai sẽ nhận ra |

### Không khí & nhạc

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `bgm-day28` | 40,0 s (12 ô nhịp, 72 bpm) | Suốt ngày 28: lao động, giờ cơm, tắm giặt, tối trong buồng | **Lặp** · `0.6`. **Hạ xuống `0` (fade 1 s)** khi điểm danh, khám 17:00, cảnh riêng Hai Lò 17:30 (story: "Không nhạc"), H3. **Hạ xuống `0.3`** khi mở bàn gõ, khi đang có giọng nói (online) và trong vùng lò rèn | Sáo trúc tổng hợp, có luyến, láy, nhấn, trên ngũ cung D–F–G–A–C pha màu điệu Nam (F hơi cao). Đàn gảy thưa, phách và mõ theo nhịp 3-3-2 hợp với tiếng gõ. Giai điệu viết mới, không trích dân ca, không dùng mô-típ "nhạc Tết" quen tai |
| `bgm-night30` | 32,0 s (12 ô nhịp, 90 bpm) | `night30_m1` giây 0–30 (trước Lặng); có thể dùng nhỏ dưới pháo liền | **Lặp** · `0.55`. **Fade về 0 trong 1,5 s ở giây 30** (Lặng — cúng Giao thừa phải thật im). Giây 35–85 để tắt hoặc `0.25` (pháo chiếm tiếng) | Nền trầm D, Eb cọ nửa cung ở ô 7–8, nhịp tim trầm, tiếng tích tắc, đàn rung, sáo hơi gió. Dải 1–4 kHz để trống cho diêm, pháo, dũa và tiếng gõ |
| `sfx-waves_loop` | 10,0 s | Sóng lạch: Út trên mái / ngoài cửa sổ đêm 30, cổng sắt (story 1), Ending | **Lặp** · `0.35` (giây 30–35 Lặng: giữ `0.35`, đó là tiếng duy nhất còn lại) | 3 con sóng mỗi vòng, độ dài khác nhau để bớt lặp tai |

## Dòng thời gian `night30_m1` (90 s) — gợi ý nối

| Giây | Âm |
|---|---|
| 0 | `bgm-night30` fade in 1 s (`0.55`); `sfx-waves_loop` `0.35` |
| 4 → 6–10 | `sfx-match` → `sfx-firecracker_string` |
| 16 → 18–22 | `sfx-match` → `sfx-firecracker_string` |
| Khi Út dũa | `sfx-file_loop` (ngoài cửa sổ che thì thêm `sfx-file` ở 300 ms ân hạn) |
| 30–35 | Lặng: nhạc fade về 0, chỉ còn sóng |
| 33 → 35–85 | `sfx-match` → `sfx-firecracker_continuous` (lặp) |
| 85–90 | `sfx-firecracker_sparse` (lặp) |
| Báo động | `sfx-gong_alarm` lặp + `sfx-alert` |

## Đổi cao độ ngẫu nhiên (Phaser `detune` theo cent, hoặc `rate`)

| Nên đổi | Mức | Không đổi |
|---|---|---|
| Gõ tường (mọi âm sắc) | ±25 cent | Kẻng (mọi loại): là tín hiệu, phải nghe giống hệt mỗi lần |
| Pháo một quả | ±150 cent | `sfx-ping`, `sfx-alert`: âm UI |
| Bát đũa một lần | ±100 cent | `sfx-gong_test`: dùng để đo |
| Búa một nhát | ±50 cent | Nhạc, các vòng lặp nền |
| "?" của lính | ±40 cent | |
| Xột xoạt | ±100 cent | |
| Dũa (mỗi lần bắt đầu) | `rate 0.96–1.04` | |

## Đã thẩm định bản cũ (Gemini) và làm lại

Bản cũ có 11 WAV và 1 script 139 dòng. Lý do làm lại:
- Gõ tường chỉ có **1 bản/âm sắc**, không có ngắn/dài nên mã gõ (GDD 5.5) không nghe ra được. Chỉ có 3/4 âm sắc. Gõ "gỗ" là sine bị quét tần số, nghe giống tiếng "bíp".
- Pháo chỉ có **1 file 0,45 s**: không có tràng 4 s, pháo liền hay pháo thưa, không thể hiện được "pháo che tiếng nói".
- Kẻng là 2 sine 0,65 s nghe như chuông UI. Không phân biệt điểm danh, cơm, báo động. Không có kẻng thử vọng cho hiệu chỉnh mic.
- Thiếu: "?" của lính, xột xoạt, nền lò rèn và nhà ăn dạng lặp, sóng, nhạc.
- Kỹ thuật: chỉ chuẩn hóa khi đỉnh > 0,7 (file nhỏ thì để nguyên, mức không đều). Dùng chung một RNG toàn cục nên thêm một âm sẽ làm đổi mọi âm phía sau. Không có bước tự kiểm.
- **Đổi tên key** theo TECH §8.1 (id `snake_case`): `sfx-knock-wood/stone/iron` → `sfx-knock_wood/_stone/_iron` (+ `_long`). Các key `BootScene` đang nạp (`sfx-gong`, `sfx-ping`, `sfx-alert`) giữ nguyên tên.

## Việc còn mở

- Dung lượng: 33 file, khoảng 5,4 MB, trong đó nhạc khoảng 3,1 MB. Nếu tải trên điện thoại chậm, có thể nén OGG nhưng cần bộ mã hóa (chưa có trong dự án). Cách khác: hạ các nền xuống 11025 Hz. Cần Producer quyết.
- M2: lửa bếp (che −1), nhạc các ngày 27, 29, 30 và Ending, kẻng ngắn ở phòng chờ.
