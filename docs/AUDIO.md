# Danh mục âm thanh — Vượt Ngục Giao Thừa

> Do `sound-designer` duy trì (T-003b, M2: T-055). Mọi file sinh bằng code, không tải từ ngoài.
> **Sinh lại:** `npm run audio` (= `node scripts/audio/generate-audio.mjs`). Sinh 1 vài key: `node scripts/audio/generate-audio.mjs sfx-knock_wood bgm-day28`.
> **Kiểm tra riêng:** `node scripts/audio/verify-audio.mjs` (thêm `--preview <thư mục>` để ghi 3 bản nghe thử nhịp bước). Script kiểm:
> - header RIFF/PCM/mono/22050 Hz/16-bit, kích thước chunk, thời lượng, đỉnh (≤ −3 dBFS, chặt hơn mức ≤ −1 của T-055 #4), số mẫu bị cắt (clip), mép đầu/cuối của SFX một lần, chỗ nối của vòng lặp. NaN bị chặn trước khi ghi file;
> - **33 file M1 giữ nguyên từng byte** (sha256 ghim ở `scripts/audio/golden-m1.json`; đổi một byte là FAIL);
> - **tên khóa khớp code:** mọi chuỗi `'sfx-…'` / `'bgm-…'` trong `src/` phải có trong manifest (kể cả mẫu `` `sfx-knock_${…}` ``); in danh sách khóa chưa được code dùng và chưa nạp ở `BootScene`;
> - **nhịp bước 3 nghi phạm** (T-055 #1, phần âm thanh): đọc mẫu nhịp từ `src/data/storyFull.ts` + `puzzles.ts` và `prevVoiceFadeMs` từ `knockInput.ts` (phải 20–30 ms), trộn đúng như `audioDirector` (tiếng trước tắt dần khi tiếng sau khởi phát), rồi đo: mọi tiếng tách rời (mức ngay trước tiếng sau thấp hơn đỉnh tiếng trước ≥ 25 dB), tiếng dài ngân ≥ 350 ms và tắt hẳn (< −40 dB) trước tiếng sau;
> - cột **HF** = phần năng lượng trên 4 kHz, để soát "chói" trước buổi nghe bằng tai.
> **Định dạng:** WAV PCM 16-bit mono 22050 Hz (TECH §8.1). Kết quả tất định: chạy lại ra đúng từng byte (đã thử 2 lần liền, 67 WAV + `manifest.json` trùng hash).
> **Chỉ mục cho code:** mỗi lần sinh, script ghi `public/assets/audio/manifest.json` (key, file, lặp, thời lượng, nhóm nạp `boot` / `night30` / `ending`, mốc M1/M2).

## Cấu trúc script

| File | Nội dung |
|---|---|
| `scripts/audio/manifest.mjs` | **Nguồn duy nhất**: key, công thức, có lặp hay không, mức đỉnh. Thêm âm mới thì thêm ở đây |
| `scripts/audio/sfx.mjs` | Công thức SFX: tổng hợp mode (kẻng, gõ, đe, bát), nhiễu có lọc (pháo, dũa, diêm), tiếng cạ có hạt (gõ dài, dũa) |
| `scripts/audio/music.mjs` | Tracker nhỏ: nốt viết dạng chuỗi 8 bước/ô nhịp, nhạc cụ sáo / đàn gảy / đàn rung / phách–mõ / trống trầm |
| `scripts/audio/sfxM2.mjs` | **M2:** SFX mới (khối dựng: tiếng cót két kiểu "dính–trượt" cho bản lề, dây, tre, sắt; bọt nước; bước chân; chùm chìa khóa; gỗ, sắt, sành). Tách riêng để không chạm công thức M1 |
| `scripts/audio/musicM2.mjs` | **M2:** nhạc ngày 27, ngày 29, đêm 30 muộn, kết. Thêm nhạc cụ **đàn bầu** (nhấn, láy, luyến) |
| `scripts/audio/lib/dsp.mjs`, `lib/wav.mjs` | Bộ lọc biquad, reverb, PRNG có seed, chuẩn hóa, đọc/ghi WAV |
| `scripts/audio/generate-audio.mjs` / `verify-audio.mjs` | Sinh rồi tự kiểm. Xóa WAV cũ không còn trong manifest. Ghi `manifest.json` |
| `scripts/audio/golden-m1.json` | sha256 của 33 WAV M1. **Không sửa tay**; chỉ đổi khi Producer duyệt làm lại âm M1 |

Mỗi âm có seed riêng, nên thêm hay bớt một âm không làm đổi âm khác. `sfx.mjs` và `music.mjs` chỉ được **thêm `export`** cho M2 dùng lại (không đổi kết quả M1, đã kiểm bằng hash).

## Mức âm lượng (đã nướng sẵn vào file)

- **SFX tín hiệu** (kẻng, gõ, dũa, pháo, diêm, ping, "!"): đỉnh **−3 dBFS**.
- **SFX phụ** ("?" −8, xột xoạt −6, gõ từ hầm −5), **nền che tiếng** (lò rèn, nhà ăn −5; pháo thưa −4; sóng −8).
- **Nhạc:** đỉnh **−12 dBFS** (RMS khoảng −27 dBFS), luôn nhỏ hơn SFX. Vì vậy cứ để `volume` mặc định `1` cho SFX. Nhạc chỉnh theo bảng dưới.
- **M2:** tiếng thao tác thường −3 / −4 (mở khóa xong, cổng, móc dây, nhấc song xong, lục đồ, bóc bánh), tiếng thao tác giữ phím dạng lặp −5 / −6 (nhấc song, cạy khóa), huýt sáo −8 (âm gần như sine 1,2–2 kHz nên nghe to hơn số đo), nền −8 / −9 (đêm trong buồng, trạm xá, gió, nước vỗ), đèn pha −12 (tiếng ù liên tục), bếp đỏ lửa −5 (nền che như lò rèn).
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
- **Nhịp bước chân** (manh mối 2; GDD §5.5 "Nhịp bước"; quyết định D1 ở `docs/design/M2-noi-dung-day-du.md`, T-044). `footstepTapDurationsMs` là khoảng từ khởi phát tiếng này tới khởi phát tiếng sau. Âm sắc luôn là `cellar`.
  - **Bước = mẫu ngắn** `sfx-knock_cellar`, cách nhau 150–220 ms.
  - **Mẫu dài** `sfx-knock_cellar_long` **chỉ được dùng cho tiếng cuối của một chu kỳ**, và sau nó chờ **≥ 650 ms** (hoặc nó là tiếng cuối cùng của cả nhịp). Không đặt tiếng dài ở giữa chu kỳ.
  - Ba nhịp: Tư Kéo `··· ···` 180/180/450/180/180 (6 ngắn) · Đồ Lương `·· ··` 150/520/150 (4 ngắn) · **Năm Cười `··— ··—` 200/200/650/200/200** = ngắn, ngắn, **dài**, ngắn, ngắn, **dài**. Năm Cười khởi phát ở 0 / 200 / 400 / 1050 / 1250 / 1450 ms, tiếng ngân cuối hết ở ~2010 ms.
  - Đo trên file (RMS 10 ms so với đỉnh): `knock_cellar` dài 240 ms, ở 150 ms còn −35 dB, ở 200 ms còn −39 dB, nên đuôi vang chồng sang tiếng sau 40 ms (bước 200) đến 90 ms (bước 150 của Đồ Lương). `knock_cellar_long` dài 560 ms, ngân rõ tới ~400 ms (−35 dB), −40 dB ở 440 ms, tắt hẳn ở 560 ms. Vì vậy khoảng **650 ms sau tiếng dài đủ để tiếng ngân tắt trọn**, còn ~90 ms lặng trước bước kế, không chồng. 650 ms cũng bằng mức nghỉ chu kỳ lớn nhất (450–650) và < 700 ms ngắt từ, nên cả nhịp vẫn nghe là một cụm.
  - **Chồng tiếng:** lúc tiếng sau khởi phát, voice trước **tắt dần 25 ms** (trong khoảng 20–30 ms). Việc này cần cho mọi tiếng ngắn đứng trước một tiếng khác, kể cả tiếng ngắn ngay trước tiếng dài của Năm Cười. Tiếng dài thì đã tắt trước tiếng sau nên không cần fade. Tiếng dài cuối cùng để ngân hết, không cắt; âm kế tiếp (câu gõ khác, kẻng…) bắt đầu ≥ 650 ms sau khởi phát của nó. Không dùng `rate` để làm ngắn tiếng.
  - Không nhầm với từ "Đâu" (`··—` ở 300 ms): hai bước trước tiếng dài cách 200 ms, nhanh hơn mọi từ, và cả nhịp có 6 tiếng.
  - **Tự kiểm T-055 #1 (phần âm thanh, `verify-audio.mjs`):** đọc nhịp từ `storyFull.ts`/`puzzles.ts`, trộn bằng chính 2 file `cellar` với fade 25 ms (`KNOCK_AUDIO.prevVoiceFadeMs`). Kết quả: Tư Kéo khe tệ nhất −33 dB, dài 1,41 s · Đồ Lương −27 dB (bước 150 ms là sát nhất), 1,06 s · Năm Cười −36 dB, 2,01 s; mỗi tiếng dài ngân 445 ms (≥ 350, nghe ra "ngân") và đã im hẳn khi bước kế tới (650 ms). Không cần làm lại file `cellar`. Phần code (phát `-` bằng `knock_cellar_long`, tắt dần 20–30 ms) nằm ở T-045 #3; `audioDirector` hiện đã ghép `_long` theo ký tự `-` và tắt dần bằng `prevVoiceFadeMs`.
  - Nghe thử cho buổi T-044 #6 / T-055 #5: `node scripts/audio/verify-audio.mjs --preview docs/qa/evidence/T-055` ghi `footsteps-tu_keo.wav`, `footsteps-do_luong.wav`, `footsteps-nam_cuoi.wav` (bản trộn đúng như trong game).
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
| `bgm-day28` | 40,0 s (12 ô nhịp, 72 bpm) | Suốt ngày 28: lao động, giờ cơm, tắm giặt, tối trong buồng (M2: ngày 27 và 29 có bài riêng, xem "Nhạc M2") | **Lặp** · `0.6`. **Hạ xuống `0` (fade 1 s)** khi điểm danh, khám 17:00, cảnh riêng Hai Lò 17:30 (story: "Không nhạc"), H3. **Hạ xuống `0.3`** khi mở bàn gõ, khi đang có giọng nói (online) và trong vùng lò rèn | Sáo trúc tổng hợp, có luyến, láy, nhấn, trên ngũ cung D–F–G–A–C pha màu điệu Nam (F hơi cao). Đàn gảy thưa, phách và mõ theo nhịp 3-3-2 hợp với tiếng gõ. Giai điệu viết mới, không trích dân ca, không dùng mô-típ "nhạc Tết" quen tai |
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
| **M2:** lục đồ (3 loại) | ±80 cent | `sfx-guard_steps`, `sfx-lamp_sweep`: tín hiệu theo lịch, và `lamp_sweep` phải dài đúng 3000 ms (`detune` cũng đổi độ dài) |
| Bóc bánh tét | ±60 cent | Cổng mở/đóng: cùng một cái cổng |
| Lọ thuốc | ±100 cent | `sfx-temple_bell`, mọi `sfx-sting_*` |
| Huýt sáo | ±50 cent | Mọi vòng lặp nền M2 (bếp, trạm xá, đêm, gió, đèn pha, nước vỗ, chèo, bước Cai Hứa) |
| Mở khóa xong, móc dây | ±60 / ±40 cent | Nhạc M2 |
| Thanh song bật ra | ±40 cent | |
| Leo, lên thúng, Vật ngã | ±80 / ±60 / ±50 cent | |
| Cạy khóa, nhấc song (vòng lặp, mỗi lần bắt đầu) | `rate 0.95–1.05` | |
| Xuống dây | ±40 cent (độ dài lệch ≤ 70 ms, không sao) | |

Lưu ý: trong Web Audio, `detune` và `rate` đều đổi cả độ dài âm. Âm nào phải khớp đúng một cửa sổ thời gian (`sfx-firecracker_string` 4 s, `sfx-lamp_sweep` 3 s) thì không đổi.

---

## M2 (T-055) — âm mới và cách nối

Tất cả 34 khóa mới **chưa được code dùng** và **chưa nạp** ở `BootScene` (verify in danh sách). Chưa sửa gì trong `src/`.
Khóa yêu cầu ở T-055 #2 mà đã có từ M1 thì **dùng lại nguyên file**: pháo thưa = `sfx-firecracker_sparse`, kẻng báo động = `sfx-gong_alarm`, sóng lạch = `sfx-waves_loop` (thêm `sfx-lapping_loop` cho tiếng nước sát bãi).

### Đêm 28–29: lính rọi đèn buồng (D15) và không khí ban đêm

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `sfx-guard_steps` | 2,00 s | **2 s trước mỗi lần rọi** (`nightLampSweep` T-038): buồng nam giây **2** và **50**, buồng nữ giây **6** và **54** | 1 lần · `0.9` nếu nhân vật của mình ở buồng đó hoặc hành lang buồng, `0.5` nếu ở buồng kia, `0` nếu ngoài nhà (đường A) | 4 bước giày trên nền đá **to dần** (lính đi lại gần) + chùm chìa khóa lủng lẳng. Báo cho người đang ở ngoài: "về ngay". Bước của buồng nữ chồng lên cuối lần rọi buồng nam là đúng: lính đang đi sang cửa kia |
| `sfx-lamp_sweep` | **3,00 s** (đúng 3000 ms rọi) | Lúc **bắt đầu** mỗi lần rọi: buồng nam giây 4 và 52, buồng nữ giây 8 và 56 | 1 lần · `1.0` ở buồng bị rọi, `0.5` ở buồng kia | Đèn bão giơ lên (quai sắt kêu "két", bóng đèn thủy tinh lách cách), bấc xèo đều, lắc nhẹ hai lần, hạ xuống ở cuối. Hết tiếng = hết 3000 ms |
| `sfx-night_cell_loop` | 12,0 s | Suốt đêm 28–29 (≤ 60 s), mọi chỗ trong nhà; ra ngoài (đường A) thì hạ | **Lặp** · `0.6` trong buồng, `0.3` ngoài sân. Fade in 1 s | Tiếng phòng, biển vọng qua tường, **bạn tù ngáy** (3 lần mỗi vòng, mỗi lần một khác), **thạch sùng tặc lưỡi** "chặc chặc", giọt nước. Không nhạc ban đêm: để người chơi nghe bước lính |

Đêm 28–29 **tắt nhạc** (`bgm-day*` về 0 trong 1 s lúc vào đêm). Kết thúc đêm sớm (mọi người đã Đợi) thì lần rọi chưa tới không phát, đúng như luật.

### Ban ngày: bếp, trạm xá, lục chỗ giấu giả, bánh tét, huýt sáo

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `sfx-kitchen_fire_loop` | 6,00 s | **Bếp đỏ lửa** (vùng che −1, `mask_kitchen` T-036a #8: 10:00–11:30, 15:30–17:00) và **khi Hai Lò nấu** (20 000 ms) | **Lặp** · theo khoảng cách như lò rèn: `0.8` trong 4 ô quanh tâm bếp, giảm tuyến tính về `0` ở 8 ô | Lửa củi reo, nổ lách tách, gỗ nổ "tách", nồi nước lá sôi lục bục, nắp nồi lạch cạch. Âm nền che như lò rèn (đỉnh −5): đứng trong vùng là biết "ở đây nói được nhỏ" |
| `sfx-infirmary_loop` | 6,00 s | Khi nhân vật của mình **ở trong trạm xá**: giờ khám 14:00–15:00 ngày 28–29, Tí vào đêm qua đường A | **Lặp** · `0.6` | Đồng hồ quả lắc tây tích tắc (0,5 s), nồi luộc dụng cụ sôi khẽ, ai đó ho "khụ khụ" sau vách. Cảnh yên, sạch, khác hẳn buồng giam |
| `sfx-medicine` | 0,50 s | Lấy thuốc ở tủ trạm xá (P9, Tí), Marchand đưa `medicine` / `ledger_2` (giờ khám, `tin_bac_si`) | 1 lần · `1.0` | Hai lọ thủy tinh chạm nhau, đặt xuống kệ gỗ |
| `sfx-rummage_jar` | 2,40 s | Lính lục **chum nước** (nhà ăn, chỗ giấu giả, bẫy tin giả) | 1 lần · `1.0` trên màn hình, giảm theo khoảng cách | Kéo nắp gỗ, đặt xuống, khoắng nước 3 lần, đậy lại |
| `sfx-rummage_sack` | 2,40 s | Lính lục **bao trấu** (kho bếp, chỗ giấu giả). Dùng được cho lính lục chiếu, chăn khi khám buồng | 1 lần · như trên | Bới trấu xào xạc 3 lượt, nhấc bao lên rồi thả "bịch", trấu đổ |
| `sfx-rummage_beam` | 2,40 s | Lính lục **xà nhà** (xưởng, chỗ giấu giả) | 1 lần · như trên | Kéo ghế, bước lên kẽo kẹt, gõ xà hai cái, xà kêu, bụi rơi, bước xuống |
| `sfx-unwrap_banh` | 2,00 s (đúng 2000 ms bóc) | Bóc bánh tét (P5 / W4, 2000 ms; việc cấm) | 1 lần · `1.0` lúc bắt đầu; hủy giữa chừng thì `stop` với fade 60 ms | Giật hai cái, lạt tre đứt "tách", hai lần lá chuối bóc "roạt", nếp tách "bẹp" ở cuối |
| `sfx-whistle` | 0,66 s | **Tí huýt sáo** (Q, `performWhistle` thành công). Kỹ năng có từ M1 nhưng chưa có tiếng: **nối luôn được** | 1 lần · `0.9` | Hai tiếng "huýt… huýyt" đi lên, 1,2–1,9 kHz (rõ nhưng không xé tai). Đỉnh −8 vì sine nghe to hơn số đo |

### Đêm 30: K4, song, khóa, cổng, dây, thúng

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `sfx-searchlight_loop` | 4,00 s | Cả đêm 30, **theo khoảng cách tới tháp canh** | **Lặp** · `0.6` trong 4 ô quanh tháp, giảm về `0` ở 20 ô | Tiếng ù máy phát/đèn hồ quang 100 Hz, xèo nhẹ, cơ cấu xoay kêu tách tách 4 lần/giây (đèn quay 30°/s). Lại gần tháp là nghe, biết mình đang ở vùng nguy hiểm |
| `sfx-wind_roof_loop` | 10,0 s | Nhân vật của mình **trên mái** (mái buồng nữ ↔ nam của Út, mái xưởng, mép tường biển) | **Lặp** · `0.5` trên mái, fade 0,5 s khi lên/xuống | Gió biển qua ngói, "vi vu" qua khe, viên ngói lỏng lách cách lúc gió mạnh |
| `sfx-lockpick_loop` | 2,00 s | **Út mở khóa** khi đang giữ phím: buồng nữ (8000 ms), cổng song (30,13) (8000 ms), ngăn tủ văn phòng P8 (8 s), mọi khóa khác | **Lặp** · `0.8`; thả phím thì dừng với fade 60 ms | Móc sắt cạy, chốt lách cách, hai lần "tách" mỗi vòng |
| `sfx-unlock` | 0,45 s | **Mở khóa xong**; chìa xưởng mở cửa xưởng (1000 ms) | 1 lần · `1.0` | Then trượt, chốt bật "cạch", lách cách |
| `sfx-lift_bar_loop` | 1,50 s | **Hai Lò nhấc song** khi đang giữ phím (3000 ms mỗi thanh) | **Lặp** · `0.9`; thả phím dừng với fade 60 ms | Sắt nghiến trong vữa, rên ken két hai nhịp mỗi vòng, vữa vụn rơi |
| `sfx-lift_bar_done` | 0,85 s | Xong một thanh (2 lần mỗi đêm) | 1 lần · `1.0` | Thanh song bật "kịch", rơi vụn, đặt xuống bậu đá "cộp" |
| `sfx-climb` | 1,50 s | **Út leo** (điểm bám 1500 ms), leo thang xưởng (1500 ms); qua cửa sổ song đã nhấc (1000 ms) thì `0.6` | 1 lần · `1.0` | Tay bám đá, chân cạ tường, ngói lách cách khi lên tới mái |
| `sfx-takedown` | 0,90 s | **Hai Lò Vật ngã** (Q) | 1 lần · `1.0` | Túm áo, chân xô, một người ngồi phịch xuống cát, mũ chạm đất. **Nhẹ, không có tiếng đánh** (GDD 4.5, story: kể bằng giọng tiếc) |
| `sfx-gate_open` | 1,80 s | **Cổng phụ mở** (trình giấy xong, Bảy Thận ngoảnh mặt) | 1 lần · `1.0` | Rút then sắt, bản lề kẽo kẹt dài, chân cổng cạ cát |
| `sfx-gate_close` | 1,10 s | Cổng phụ đóng lại (hết `bayThanTurnAwayMs` 8000 ms) | 1 lần · `1.0` | Kẽo kẹt ngắn, cánh gỗ đập, then sắt cài |
| `sfx-grapple` | 2,00 s (đúng 2000 ms móc) | Bắt đầu **móc dây** ở mép tường biển; hủy thì `stop` fade 80 ms | 1 lần · `1.0` | Dây vụt, móc sắt "keng" vào đá, trượt, mắc "cạch", kéo căng dây kẽo kẹt |
| `sfx-rope_descend` | 3,00 s (đúng 3000 ms) | Bắt đầu mỗi lượt **xuống dây** | 1 lần · `1.0` | Dây thừng kẽo kẹt theo nhịp tay, chân đạp tường, đáp xuống cát. **Tiếng đáp cát ở ~2,6 s** gần đúng lúc "xuống xong" (mốc xét phục kích) |
| `sfx-oars_loop` | 4,00 s | **Thúng của Chín Lưới vào gốc lúc 0:00** (giây 360): phát từ giây 360, fade out 2 s ở giây ~366. Lúc thúng rời 0:15 (giây 585, nếu có người lên) phát lại, fade out 3 s. Kết KT1 khung 1 ("Chèo nhẹ thôi") | **Lặp** · `0.7` ở bãi lạch, `0` xa hơn 15 ô. Phải nằm **dưới** pháo liền | Một mái chèo khua 3 nhịp mỗi vòng, nước xoáy, giọt rơi, thúng tre kẽo kẹt. **Không phát trước giây 360** (23:55–0:00 là lặng; nghe tiếng chèo lúc đó sẽ hiểu nhầm là thúng tới sớm) |
| `sfx-coracle_board` | 2,00 s (đúng 2000 ms) | Bắt đầu **lên thúng** | 1 lần · `1.0` | Chân đặt lên vành tre, thúng chòng chành vỗ nước 4 lần nhỏ dần |
| `sfx-lapping_loop` | 8,00 s | Nhân vật của mình **ở bãi lạch** | **Lặp** · `0.5` (cộng với `sfx-waves_loop`) | Nước vỗ cát và mạn thúng, bọt rút. Gần hơn, khô hơn tiếng sóng tường biển |
| `sfx-cai_hua_steps_loop` | 2,40 s | **Cai Hứa đi tuần** (từ 23:00, giây 240), theo khoảng cách; dừng khi hắn đứng yên (phục kích, bị Khải giữ chân) | **Lặp** · `0.8` trong 3 ô, giảm về `0` ở 12 ô | Bước chậm, nặng (45 px/s), quai đèn bão kêu mỗi hai bước. Nghe là biết "Đèn bão. Cai Hứa ra rồi" trước khi thấy hắn |

### Lặng., phục kích, báo động trước 0:00

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `sfx-temple_bell` | 7,00 s | **"Lặng."** (23:50, giây 340): tiếng thứ nhất ở **340,5**, tiếng thứ hai ở **345,5** | 1 lần · `0.8` rồi `0.65` | Chuông đồng lớn đánh bằng chày gỗ, từ xa bên kia thị xã: "boong" trầm, ngân ư ư rồi tắt. Không có tiếng nào khác ngoài sóng `0.35`. Story ghi "cần kiểm chứng có chùa trong thị xã"; nếu bỏ chùa thì bỏ âm, không ảnh hưởng luật |
| `sfx-sting_ambush` | 3,60 s | **Phục kích** (KT5, lúc người đầu tiên xuống xong dây): cùng lúc Cai Hứa giơ đèn | 1 lần · `1.0`. Cùng lúc: tắt nhạc (fade 0,3 s), hạ pháo đang chạy xuống `0.4` trong 3 s | Đèn bùng "phựt", một nhát trầm cùng **một tiếng kẻng bị bóp nghẹt** (tên kết thúc "Kẻng sớm"), hợp âm D–Eb cọ nhau, sáo trượt xuống nửa cung. Không chói (HF 0,1%) |
| `sfx-sting_boat_gone` | 4,60 s | **Báo động trước 0:00**, hoạt cảnh 5000 ms: phát ở **+1,0 s** (lúc đốm đèn ghe tắt) | 1 lần · `1.0`; hạ `sfx-gong_alarm` xuống `0.6` lúc phát, tắt nhạc | Tiếng "bụp" trầm, nền D tắt dần, sáo đi xuống A → F → D, hai nhịp chèo xa dần. Nằm ở dải trầm để không đánh nhau với kẻng |

### Nhạc M2

Cùng một **ô nhạc** đi qua các ngày (sáo, nhịp 3-3-2 của tiếng gõ): ngày 28 `A C ^D – C A G – A` (điệu Nam), ngày 29 cùng ô đó lên một quãng bốn (G thứ ngũ cung, căng hơn), đêm 30 muộn ô đó rơi vào Eb, bài kết mở ô đó ra (C thành B: D–E–G–A–B, ấm, nghỉ ngơi). Không trích dân ca, không dùng mô-típ nhạc Tết quen tai.

| Key | Thời lượng | Khi nào phát | Lặp / âm lượng | Ghi chú |
|---|---|---|---|---|
| `bgm-day27` | 36,4 s (10 ô nhịp, 66 bpm) | Suốt ngày 27 (hướng dẫn) | **Lặp** · `0.65` (bài thưa, RMS −29,7, thấp hơn ngày 28 khoảng 3 dB). Cùng luật hạ `0` / `0.3` như `bgm-day28` | "Tai mắt", xám đá: bè trầm thưa, một chuỗi đàn gảy nhỏ như nước nhỏ giọt theo nhịp gõ 3-3-2, **đàn bầu** vào từ ô 3 với nhấn, láy, luyến. Mõ rất thưa. Không che chữ hướng dẫn |
| `bgm-day29` | 36,0 s (12 ô nhịp, 80 bpm) | Suốt ngày 29 | **Lặp** · `0.55` (RMS −25,3, dày nhất trong 3 ngày). Cùng luật hạ `0` / `0.3`; **đối chất 19:00 = `0`** (đã có trong code) | "Đối chất": sáo dày hơn, bè trầm 3-3-2, đàn rung phồng ở ô 5–6, phách dồn dần, nhịp trầm ở 4 ô cuối |
| `bgm-night30_late` | 30,0 s (12 ô nhịp, 96 bpm) | Đêm 30 **từ 23:00** (giây 240, Cai Hứa ra) tới "Lặng." | **Lặp** · `0.55`. Giây 240: crossfade 2 s từ `bgm-night30`. Giây 340: fade 0 trong 1,5 s như cũ | Cùng thế giới với `bgm-night30` (D, Eb cọ, tích tắc) nhưng tim đập 2 lần mỗi ô từ đầu, ô nhạc trở lại và rơi vào Eb. Đổi bài giúp 340 s pháo lẻ không lặp một vòng 32 s tới 10 lần |
| `bgm-ending` | 30,0 s (8 ô nhịp, 64 bpm) | **KT1** và **KT2 bốn người** (trên ghe). Màn "Sự thật" sau hai kết này: `0.3` | **Lặp** · `0.5`, fade in 2 s. Cộng `sfx-waves_loop` `0.25` | Sáo nói trọn ô nhạc lần đầu, đàn bầu đáp, đàn gảy rải, phách 3-3-2 rất nhỏ ở nửa sau (tiếng gõ giờ đã yên) |

**Kết không có nhạc** (theo story §9): **KT5** "Không nhạc": cảnh 1 dùng `sfx-kitchen_fire_loop` `0.35` làm đống lửa đốt vàng mã (Sổ Chạp cháy) + `sfx-firecracker_sparse` `0.3` nếu sau 0:00; cảnh 2 im hẳn. **KT4**: khung 1 phát một vòng `sfx-gong_alarm` (1,6 s) rồi im; các khung gõ dùng âm gõ của từng người (Tí gỗ, Hai Lò bát, Út sắt, Khải đá) `volume 0.6`, Ông Cả `cellar`. **KT2 "Người ở lại"**: `sfx-waves_loop` `0.15` ("tiếng sóng rất xa"), gõ *Ai · Đi* bằng `cellar`, trả lời bằng âm của người ở lại. "Sự thật" sau KT4/KT5: im, hoặc sóng `0.15`.

**Chọn nhạc ban ngày theo ngày** (code hiện luôn dùng `bgm-day28`): `27 → bgm-day27`, `28 → bgm-day28`, `29 → bgm-day29`, hoạt cảnh ngày 30 → `bgm-day28` `0.3` (như code đang làm) + một `sfx-firecracker` `0.5` ở dòng 5 ("nhà ai đó đốt thử một bánh pháo"). Đổi ngày lúc 5:30 là lúc điểm danh (nhạc đang `0`), nên đổi bài không cần crossfade.

## Dòng thời gian `night30` đầy đủ (585 s, `NIGHT30_FULL`) — gợi ý nối

| Giây (giờ truyện) | Âm |
|---|---|
| 0 (21:00) | `bgm-night30` fade in 1 s `0.55` · `sfx-waves_loop` `0.35` · `sfx-searchlight_loop` theo khoảng cách (cả đêm) |
| 0–8 | Út mở khóa buồng nữ: `sfx-lockpick_loop` → `sfx-unlock` |
| 10 + 20n → 12 + 20n (n = 0…16) | `sfx-match` → `sfx-firecracker_string` (đã có trong code) |
| Khi Út leo / trên mái | `sfx-climb` mỗi điểm bám; `sfx-wind_roof_loop` khi đứng trên mái |
| Khi Út dũa | `sfx-file_loop`; ngoài tiếng che thêm `sfx-file` (đã có) |
| 240 (23:00) | Crossfade 2 s `bgm-night30` → `bgm-night30_late`; `sfx-cai_hua_steps_loop` theo vị trí Cai Hứa |
| 340 (23:50) "Lặng." | Nhạc fade 0 trong 1,5 s; `sfx-temple_bell` ở 340,5 (`0.8`) và 345,5 (`0.65`); chỉ còn sóng |
| 350–360 (H5, 23:55–0:00) | Không nhạc, không pháo: chỉ sóng, đèn pha, bước Cai Hứa |
| 360 (0:00) | `sfx-firecracker_continuous` (đã có) · `bgm-night30` `0.25` dưới pháo · `sfx-oars_loop` ở bãi lạch 360 → fade out ở ~366 |
| Hai Lò nhấc song | `sfx-lift_bar_loop` khi giữ · `sfx-lift_bar_done` mỗi thanh |
| Đường mái | Chìa xưởng `sfx-unlock` · thang `sfx-climb` · `sfx-wind_roof_loop` trên mái · `sfx-grapple` · `sfx-rope_descend` mỗi người |
| Đường cổng phụ | Út mở cổng song `sfx-lockpick_loop` → `sfx-unlock` · `sfx-gate_open` khi Bảy Thận ngoảnh mặt · `sfx-gate_close` sau 8000 ms |
| 510 (0:10) | `sfx-firecracker_sparse` (đã có) + pháo một quả ngẫu nhiên; `bgm-night30` tắt (đã có) |
| Ở bãi lạch | `sfx-lapping_loop` `0.5` · `sfx-coracle_board` khi lên thúng |
| Vật ngã | `sfx-takedown` |
| Phục kích | `sfx-sting_ambush` (xem bảng trên) |
| Báo động < 360 | Hoạt cảnh 5 s: `sfx-gong_alarm` lặp `0.9` (đã có) → ở +1 s hạ `0.6` và phát `sfx-sting_boat_gone` |
| Báo động ≥ 360 | `sfx-gong_alarm` lặp + `sfx-alert` (đã có) |
| 585 (0:15) | Thúng rời: `sfx-oars_loop` `0.5` fade out 3 s (nếu có người lên) |

## Việc lập trình cần làm (gameplay-programmer)

1. **`BootScene`:** nạp 34 khóa mới (đọc `public/assets/audio/manifest.json` hoặc chép danh sách ở trên). Nếu làm nạp theo nhóm (mục "Dung lượng" dưới): nhóm `boot` ở Boot, `night30` nạp ngầm trong 40 s hoạt cảnh ngày 30, `ending` trong đêm 30.
2. **`audioDirector`:**
   - nhạc ngày theo ngày (27/28/29); đêm 28–29 tắt nhạc và bật `sfx-night_cell_loop`; đổi `bgm-night30` → `bgm-night30_late` ở giây 240;
   - lịch rọi đèn D15: `sfx-guard_steps` 2 s trước, `sfx-lamp_sweep` lúc bắt đầu mỗi lần rọi;
   - vòng lặp theo khoảng cách: `sfx-kitchen_fire_loop` (vùng `mask_kitchen` và khi Hai Lò nấu), `sfx-searchlight_loop` (tháp canh), `sfx-cai_hua_steps_loop` (Cai Hứa), `sfx-oars_loop` (thúng);
   - vòng lặp theo vùng: `sfx-infirmary_loop` (trạm xá), `sfx-wind_roof_loop` (mái), `sfx-lapping_loop` (bãi lạch);
   - vòng lặp theo hành động đang giữ (như `sfx-file_loop`): `busyActionId` mở khóa → `sfx-lockpick_loop`, nhấc song → `sfx-lift_bar_loop`; xong thì `sfx-unlock` / `sfx-lift_bar_done`;
   - một lần khi hành động **bắt đầu**: `sfx-unwrap_banh`, `sfx-grapple`, `sfx-rope_descend`, `sfx-coracle_board`, `sfx-climb`; hủy giữa chừng thì `stop` có fade 60–80 ms;
   - một lần khi sự kiện xảy ra: `sfx-whistle` (Tí Q), `sfx-takedown`, `sfx-gate_open` / `_close`, `sfx-medicine`, `sfx-rummage_*` (theo loại chỗ giấu giả bị lục), `sfx-temple_bell` (Lặng.), `sfx-sting_ambush`, `sfx-sting_boat_gone`;
   - `EndingScene`: `bgm-ending` cho KT1/KT2 bốn người; KT2 "Người ở lại", KT4, KT5 không nhạc (xem trên).
3. Không cần đổi gì cho nhịp bước (T-055 #1): file `cellar` đạt; phần code là T-045 #3.
4. Chạy `node scripts/audio/verify-audio.mjs` sau khi nối: dòng "not referenced by src/ yet" phải hết (hoặc chỉ còn khóa cố ý chưa dùng); tên khóa sai sẽ FAIL.

## Đã thẩm định bản cũ (Gemini) và làm lại

Bản cũ có 11 WAV và 1 script 139 dòng. Lý do làm lại:
- Gõ tường chỉ có **1 bản/âm sắc**, không có ngắn/dài nên mã gõ (GDD 5.5) không nghe ra được. Chỉ có 3/4 âm sắc. Gõ "gỗ" là sine bị quét tần số, nghe giống tiếng "bíp".
- Pháo chỉ có **1 file 0,45 s**: không có tràng 4 s, pháo liền hay pháo thưa, không thể hiện được "pháo che tiếng nói".
- Kẻng là 2 sine 0,65 s nghe như chuông UI. Không phân biệt điểm danh, cơm, báo động. Không có kẻng thử vọng cho hiệu chỉnh mic.
- Thiếu: "?" của lính, xột xoạt, nền lò rèn và nhà ăn dạng lặp, sóng, nhạc.
- Kỹ thuật: chỉ chuẩn hóa khi đỉnh > 0,7 (file nhỏ thì để nguyên, mức không đều). Dùng chung một RNG toàn cục nên thêm một âm sẽ làm đổi mọi âm phía sau. Không có bước tự kiểm.
- **Đổi tên key** theo TECH §8.1 (id `snake_case`): `sfx-knock-wood/stone/iron` → `sfx-knock_wood/_stone/_iron` (+ `_long`). Các key `BootScene` đang nạp (`sfx-gong`, `sfx-ping`, `sfx-alert`) giữ nguyên tên.

## Dung lượng và kế hoạch OGG (cần tech-lead chốt ở T-053 #4)

**Hiện tại:** 67 WAV, **15,15 MB** (M1 5,37 · M2 9,78; nhạc 8,60 · SFX 6,55), 360 s âm thanh. Theo nhóm nạp (`manifest.json`): `boot` 7,79 MB · `night30` 6,09 MB · `ending` 1,26 MB.

Đề xuất theo thứ tự, bước sau không phụ thuộc bước trước:
1. **Nạp theo nhóm (không cần công cụ mới, làm được ngay):** Boot chỉ nạp nhóm `boot`; nhóm `night30` nạp ngầm trong 40 s hoạt cảnh ngày 30; nhóm `ending` nạp trong đêm 30. Tải ban đầu giảm từ 15,2 xuống 7,8 MB. Phaser nạp thêm giữa chừng bằng `this.load.audio(...)` + `this.load.start()` trong một scene đang chạy.
2. **OGG Vorbis, giữ WAV làm bản gốc:** WAV vẫn là bản tất định để verify và ghim hash. Thêm `scripts/audio/encode-ogg.mjs` (sound-designer viết) ghi `public/assets/audio/ogg/<key>.ogg` (mono 22050 Hz, Vorbis chất lượng ~3, khoảng 45–60 kb/s). Ước tính **~2,4 MB** cho cả 67 file (giảm ~84%). Nạp `this.load.audio(key, ['assets/audio/ogg/' + key + '.ogg', 'assets/audio/' + key + '.wav'])`: Phaser chọn định dạng đầu tiên trình duyệt đọc được, máy không đọc được Ogg (Safari cũ) tự dùng WAV. Vorbis giải mã đúng từng mẫu nên **vòng lặp vẫn liền**. **Không dùng MP3/AAC cho vòng lặp**: hai định dạng này chèn khoảng lặng đầu/cuối, chỗ nối sẽ hụt.
   - Bộ mã hóa, cần Producer duyệt một trong hai: (a) cài **ffmpeg** trên máy (không phải gói npm; CLAUDE.md yêu cầu hỏi trước khi cài); (b) một gói npm mã hóa bằng WASM làm `devDependency` (ví dụ `wasm-media-encoders`, phải kiểm lại có hỗ trợ Vorbis không), ghi lý do vào `TECH.md`. File OGG có thể khác byte giữa các phiên bản bộ mã hóa, nên hash chỉ ghim trên WAV.
3. **Bộ nhớ trên điện thoại (cả khi đã dùng OGG):** Web Audio giải mã mọi âm đã nạp thành float32 ở tần số của AudioContext. 360 s × 48 kHz × 4 byte ≈ **66 MB RAM** nếu nạp hết cùng lúc (≈ 30 MB nếu tạo AudioContext 22050 Hz, trùng tần số file). Khi vào đêm 30 nên gỡ các âm chỉ dùng ban ngày (`bgm-day27/28/29`, nhà ăn, lò rèn, bếp, trạm xá: 135 s, khoảng 26 MB đã giải mã ở 48 kHz) bằng `this.sound.removeByKey(k)` + `this.cache.audio.remove(k)`.

Không đề xuất hạ xuống 11025 Hz: diêm, dũa, pháo và tiếng gõ cần dải 3–5 kHz để nghe ra.

## Việc còn mở

- **[NG] T-055 #5:** chưa nghe bằng loa thật. Cần một buổi nghe (cùng T-044 #6): không chói, nhịp bước tách rời, âm mới đọc được nghĩa (rọi đèn, đèn pha, Cai Hứa, chèo dưới pháo liền). Mình chỉ đo bằng số: mọi âm M2 có HF ≤ 6% (rustle M1 là 31%, dũa 21%).
- Kẻng ngắn ở phòng chờ: dùng `sfx-gong_test` (đã có); lò rèn phòng chờ (T-052 #6, nếu làm) dùng `sfx-forge_loop`.
- Chuông chùa phụ thuộc chi tiết story "cần kiểm chứng".
