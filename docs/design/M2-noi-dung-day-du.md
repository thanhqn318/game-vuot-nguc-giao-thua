# Spec M2: Nội dung đầy đủ. Phạm vi, hiện trạng, chia việc T-033 → T-060

> Người viết: `game-designer` · Ngày: 2026-12-23 · Thay **toàn bộ** bản nháp 2026-12-03 (Gemini, chưa từng được duyệt). Lỗi của bản cũ được liệt kê ở Phụ lục A.
> **Trạng thái:** T-034 chấm **Đạt có điều kiện** hai lần (`studio/reviews/gdd-vuot-nguc-giao-thua.md` §14, §15). Lần 1: đã sửa đủ 9 mục ở §14.10 (Phụ lục B.1–B.3). Lần 2 (§15, cổng đã mở): đã sửa điều kiện C1 và 15.5 #1–#8 (ngày 2026-12-23, xem **Phụ lục B.4**). Chờ critic đọc lại các dòng đã đổi (cỡ XS); các điều kiện này chỉ chặn QA của T-040 #9, T-047 #2, #7, #8, #16, #19, T-036b #10 và T-058.
> **Quyết định chủ dự án 2026-12-24 (đã áp vào bản này, Phụ lục B.5):** giữ đường B đêm 28–29 và lỗ rào phía chợ, làm trong M2 (D26, D27, cờ **bật** mặc định); cắt điện thoại làm máy khách online khỏi M2 và v1 (D28). Không đổi tiêu chí T-038, T-039.
> **Đọc lại lần 3 (review §16, 2026-12-24): Đạt có điều kiện, 5 điều kiện cỡ XS.** Đã sửa đủ 5 điều kiện (D21, D26-a, D26-b, D27-a, P-a), các mục "nên sửa", tách **T-047 thành T-047a / T-047b / T-047c**, và hai quyết định cho chữ của T-056 #8 (thời lượng cảnh gặp mạ, "nấu tất niên"). Xem **Phụ lục B.6**.
> **Đọc lại lần 4 (review §17): Đạt có điều kiện, F1–F4 cỡ XS.** Đã sửa, xem **Phụ lục B.7**. Chờ critic đọc lại các dòng đã đổi.
> **Sau QA T-036a, T-038, T-039 (2026-12-24):** lùa về buồng 18:30, số độ dài ngày, chạm 100 → hầm, việc mới **T-066** (AI Theo lịch ban ngày), các mục QA để designer chốt. Xem **Phụ lục B.8**.
> Nguồn sự thật: `docs/GDD.md` **v2.3** (§3, §4–§8, §10, §12–§13, §15 tới sửa đợt 14). Lời thoại: `docs/story.md` (§4, §7–§13). Đã đối chiếu thêm: `docs/BACKLOG.md` (M2), `studio/reviews/process-audit-2026-12-08.md`, `studio/reviews/gdd-vuot-nguc-giao-thua.md` §12–§13, `docs/qa/AUDIT-2026-12-08.md`, `docs/qa/T-M2.md` (không đáng tin, chỉ dùng để biết Gemini đã tuyên bố gì), và code `src/data/levelsFull.ts`, `storyFull.ts`, `puzzles.ts`, `src/sim/m2Features.ts`, `night30Full.ts`, `storyEvents.ts`, `interact.ts`, `zones.ts`.
> Bối cảnh: chủ dự án mở băng M2 ngày 2026-12-23, **trước** khi có kết quả T-012 (người thật), và chấp nhận rủi ro phải làm lại. Nếu T-012 trượt (a) hoặc V1 thì dừng M2 theo GDD §13 (xem §4.3).

---

## 0. Quy ước

- **[TĐ]** = kiểm tự động, chạy lại được: ca trong `npm run sim:test` / `net:test` / `ws:test`, hoặc script đặt trong `docs/qa/evidence/T-xxx/`. **[NG]** = cần người: nhìn, nghe, chơi tay, máy thật.
- **Cỡ:** S ≈ một phiên agent · M ≈ 2–3 phiên · L ≈ từ 4 phiên trở lên (nên chia nhỏ khi làm, giữ nguyên tiêu chí).
- **"Lệnh người chơi"** = mọi lệnh trừ `debug` (di chuyển, tương tác, kỹ năng, đổi nhân vật, Đợi, bỏ phiếu, gõ, chữ, ping…).
  - **Replay vàng** chỉ được chứa lệnh người chơi. Chứa lệnh `debug` → `sim:test` báo lỗi (T-035).
  - **Ca sim đơn vị** được dùng `debug` để **dựng tiền điều kiện**. Hành vi được kiểm phải xảy ra qua lệnh người chơi cộng bước mô phỏng, không gán thẳng kết quả. Ngoại lệ có ghi rõ: kiểm hàm xếp kết thúc (T-048 #2), mô hình cân bằng (T-057).
- **Quy tắc chung cho mọi việc có code** (không nhắc lại trong từng việc):
  1. `npm run build` qua bằng Node 20. `sim:test`, `net:test`, `ws:test` qua hết.
  2. **4 replay vàng M1** (`docs/qa/replays/m1a-kb-title-escape.json`, `m1a-kb-title-wait.json`, `m1a-script-file-dull-success.json`, `m1a-script-main-p3p4w3-success.json`) giữ nguyên hash. Nếu buộc phải đổi, QA phải chứng minh nguyên nhân duy nhất, như cách đã làm ở T-030/T-031, và Producer duyệt.
  3. Mọi con số nằm trong `src/data/`. Không thêm số mới viết cứng trong `src/sim/`.
  4. Không thêm thư viện npm khi chưa ghi lý do vào `TECH.md`.
  5. Ca test mới đặt ở file riêng của từng việc (`src/sim/tests/t0xx.ts`, cấu trúc do T-035 dựng), không cùng sửa một `runSimTests.ts`.
  6. Bằng chứng QA để trong `docs/qa/evidence/T-xxx/`. Báo cáo dùng **đúng mã tiêu chí của spec này**.
- Bản mặc định vẫn là lát cắt M1 (T-017). Bản `full` chỉ mở bằng cờ dev cho tới khi T-059 Đạt và Producer quyết.

---

## 1. Phạm vi M2

### 1.1. Trong phạm vi (GDD §13 M2)

| Nhóm | Nội dung | GDD | Việc |
|---|---|---|---|
| Thời gian | Mở đầu, ngày 27 (hướng dẫn), 28, 29 đầy đủ, đêm 28–29 (đường A của Tí, **đường B của Út**), hoạt cảnh ngày 30, đêm 30 đầy đủ 21:00 → 0:15 | §5.2, §6.3, §7.2 | T-038, T-040–T-043, T-047b |
| Bản đồ | 4 khu K1–K4 trong một bản đồ `full` 80×39 (đã khóa), đủ ghi chú bắt buộc ở §7.1. Ràng buộc "> 60 s" (E3) **đã bỏ**, thay bằng luật thúng vào lúc 0:00 (D5). **Mép mái có chỗ bám `^`** (D26), **lỗ rào + ngõ chợ cụt** vẽ trong ô trống của lưới 80×39 (D27) | §6.2, §6.3, §7.1 | T-033, T-036a, T-036b |
| **Đường B, lỗ rào** (chủ dự án giữ 2026-12-24) | Út mở buồng nữ đêm 28–29, leo mép mái tới cửa sổ buồng nam, đối chất có Út ở đêm 29 (D26). Đêm 30 Tí chui lỗ rào ra ngõ chợ gặp mạ: `nho_gui_tin`, mạ chỉ chỗ thúng (D27) | §4.2, §4.3, §5.5, §6.3, §7.4 | T-036b, T-047a (ô `^`, Leo), T-042, T-043, T-047c (lỗ rào) (+ T-054, T-055, T-056, T-058 #9) |
| Câu đố | P1–P10, W1–W4, 2 câu đố gõ ở hầm, 2 sự kiện Dạy gõ | §5.5 | T-040–T-043, T-045 |
| Nhân vật | Khải đủ 5 kỹ năng (chơi được, chọn làm nhân vật chính được), Vật ngã của Hai Lò | §4.2 | T-039 |
| Kẻ chỉ điểm | 3 nghi phạm xoay vòng theo seed × 2 manh mối, bẫy tin giả, Út nhận ra, báo cáo, Nghe lỏm | §5.6, §5.8.6, story §4 | T-044, T-045 |
| Hội ý & truyện | H1, H3 đủ 3 phương án, H5; cảnh riêng Hai Lò; 2 dấu hiệu; đối chất | §5.7, §7.4 | T-041, T-043, T-046 |
| Đối thủ | Đèn pha, Cai Hứa, thư ký, Bảy Thận, cổng phụ; 17 tràng pháo lẻ, pháo liền, pháo thưa, báo động, đổi gác 0:05 (D24) | §6 | T-036b, T-047b |
| Kết thúc | KT1, KT2 (2 biến thể), KT4, KT5 + "Sự thật" đầy đủ | §7.5, story §9, §13 | T-048 |
| Online | 3–4 người, lưới giọng đầy đủ, chuyển chủ phòng bằng điểm lưu giai đoạn | §5.9, §13 tiêu chí 6–7 | T-049, T-050 (cần T-029, T-032) |
| Giọng M2 | Bảng tai Cai Hứa & nghi phạm, cửa gỗ, bếp đỏ lửa, pháo thưa, 8 câu nhanh, đề nghị Không mic, chỉ báo trực quan. **Chữ nói, preset "Cả phòng dùng chữ", lò rèn phòng chờ: chỉ làm ở M2 nếu T-012 đợt 2 cho thấy cần** (GDD §13 M2, sửa đợt 9) | §5.8, §13 | T-051, T-052 |
| Điện thoại | **Chỉ chơi đơn** bằng cảm ứng (vế máy khách online đã cắt, D28). **Là việc trượt sang M3 đầu tiên** nếu M2 chậm (§4.3) | §3.2, §13 tiêu chí 8 | T-053 |
| Asset | Art & âm thanh cho mọi thứ trên | §11 | T-054, T-055 |
| Lời | Đồng bộ chữ trong game với `story.md` | story | T-044, T-056 |
| Cân bằng sơ bộ | Đòn bẩy E1 thành dữ liệu, bảng liệt kê tất định các nhánh dẫn tới KT5 (mô hình Monte Carlo hoãn tới M3) | §8 | T-057 |
| Chứng minh | Replay vàng bằng input thật cho từng kết thúc, chống kẹt, QA tổng, critic chấm | §13 tiêu chí 1–9 | T-058–T-060 |

### 1.2. Không làm ở M2

- **M3:** menu chính và cài đặt đầy đủ, đổi phím, giao diện 3 ô lưu (M2 chỉ làm điểm lưu giai đoạn đúng qua các ngày, T-049), Sổ tay, Ghi chú lịch sử (vẫn ẩn tới khi người hiểu sử duyệt), trang Quyền riêng tư bản cuối, dòng "x/y người nói bằng giọng", cân bằng bằng ≥ 5 lượt người mới, hiệu ứng trau chuốt.
- **Chỉ làm nếu T-012 cho thấy cần:** bước "thì thầm" trong hiệu chỉnh, luật "chụm đầu" (§5.8.4).
- **Phát hành công khai:** T-025, T-026, T-027 (bảo mật máy báo hiệu, `stage_save` che bí mật). Không chặn M2 chạy qua LAN.
- **Điện thoại làm máy khách online** (chủ dự án cắt 2026-12-24, D28): không làm ở M2, không làm ở v1. Muốn làm sau v1 thì cần spec riêng (giọng trên di động, 4G/CGNAT, nút Mic chạm).
- Mọi mục ở GDD §12.

### 1.3. Ba tính năng từng chờ chủ dự án: đã quyết 2026-12-24

Chủ dự án quyết ngày 2026-12-24: **giữ** đường B đêm 28–29 và lỗ rào phía chợ, làm trong M2; **cắt** điện thoại làm máy khách online khỏi M2 (và khỏi v1, GDD §12). Điện thoại chơi đơn (T-053) không đổi, vẫn là việc trượt sang M3 đầu tiên. Luật đầy đủ ở **D26** (đường B), **D27** (lỗ rào), **D28** (điện thoại online). Bản trước của mục này (ba cờ tắt, cột "việc còn lại khi bật") được thay hẳn.

| Cờ (`FEATURE_FLAGS`, `src/data/schedule.ts`) | Mặc định | Khi bật (luật ở) | Khi tắt (chỉ là công tắc khẩn) | Chỗ đọc cờ (việc sở hữu) |
|---|---|---|---|---|
| `enableNightPathB` | **`true`** | D26: Út mở cửa buồng nữ ở đêm 28–29; mép mái có chỗ bám `^` (16..18,21), chỉ Út leo; đối chất mở tới hết đêm 29, Út dự được từ cửa sổ | Như bản build trước: không có hành động mở khóa buồng nữ ban đêm 28–29; ô `mai_noi_*` là tường; đối chất đóng lúc 21:00, khung 5 luôn là lời Khải | Dựng ô dành sẵn theo dữ liệu (T-047a #20); hành động mở khóa đêm 28–29 (T-042 #7); giờ đóng nút đối chất (T-043 #6) |
| `enableMarketFenceHole` | **`true`** | D27: đêm 30 ô lỗ rào (chân tường nam sân trong) thành ô thoáng; ngõ chợ cụt; gặp mạ → `nho_gui_tin`, mạ chỉ chỗ thúng nếu chưa đánh dấu | Ô lỗ rào là tường cả ván; thư chỉ còn đường buổi thăm; thiếu W4 thì thúng không đánh dấu (luật thúng D2 không đổi) | Hàm dựng ô dành sẵn (T-047a #20), gọi trong `enterNight30Full` (T-047b #20d); dòng đống củi trong hoạt cảnh (T-047b #1, ngoại lệ đọc thẳng cờ); gặp mạ (T-047c #17) |
| ~~`enableMobileOnlineClient`~~ | **bỏ cờ** | — (đã cắt, D28) | — | `LobbyScene` chặn thiết bị chỉ cảm ứng **không điều kiện** (T-037 #3) |

- **Vì sao vẫn giữ hai cờ khi đã quyết làm:** để có công tắc khẩn. Nếu tới T-059 một tính năng còn lỗi chặn, Producer tắt cờ và đóng M2 với ghi chú *"chưa xong"*, không phải sửa code. Hành vi khi tắt chỉ được kiểm bằng một ca chạy yên mỗi cờ (T-037 #5), không có replay vàng.
- **Mọi tiêu chí khác và mọi replay vàng chạy với cờ bật.**
- *(Sửa theo review 16.7, P-a.)* **5 replay vàng kết thúc không dùng hai tính năng** (T-058 #1): không mở khóa buồng nữ ban đêm, không Leo, không đối chất ban đêm, không chui lỗ rào. Hai tính năng được chứng minh bằng **ca từ điểm lưu của replay vàng**, chỉ lệnh người chơi (T-058 #9, cùng cách với T-058 #4, #8). Ô `^` và ô lỗ rào đều đặc, chặn nhìn, tiếng như tường đá, giống hệt ô tường khi cờ tắt, nên tắt cờ **không đổi đường đi hay kết thúc** của 5 replay; chỉ hash có thể đổi vì `tileOverrides`. Vậy dùng công tắc khẩn chỉ còn là: bỏ các ca T-058 #9 (và #4 (d2), #8 (d)–(f) nếu tắt lỗ rào) của tính năng đó, ghi lại hash 5 replay theo quy tắc chung 2. QA kiểm điều này trước ở T-058 #10.
- Hạn chót hỏi chủ dự án (trước T-042, T-047, T-053) của bản trước đã xong. Không còn câu hỏi mở nào ở mục này.

### 1.4. Áp R1, E2, E4 và danh sách "Việc khi mở băng M2" (BACKLOG)

| Mục | Xử lý trong spec này | Việc |
|---|---|---|
| R1: ban đêm AI mặc định **Chờ**, `Theo` chỉ khi người chơi bấm R | Bản cũ ghi "ban đêm AI `follow`" ở §8; đã bỏ. Đầu mỗi đêm 28, 29 và đêm 30 mọi AI về Chờ | T-038 #2, T-047 #2 |
| E2: bị bắt khi đưa thư → +30, ngắt, **không tịch thu**, đưa lại được. Buổi thăm chỉ có chiều đưa | `interact.ts:987` trở thành việc cấm khi đưa `letter_written`; thư không bị xóa khi bị bắt | T-041 #2 |
| E4: Hai Lò hợp lệ ở hành lang VP **chỉ ngày 28–29** | Bản cũ ghi "mọi ngày 27–29" (critic 13.3 #3); đã sửa | T-038 #1 |
| `aiConfessBelow` thành hằng số dữ liệu (mặc định 50) | Hiện tên là `HAI_LO_PRIVATE_SCENE.aiConfessBelowGanBo` trong `storyM1.ts:67`. Đổi tên theo GDD, đặt ở file cân bằng | T-057 #1 |
| ~~Đường ngắn nhất từ vị trí đầu đêm 30 tới thúng > 60 s~~ | **Bỏ** (sửa đợt 9). Bản đồ 80×39 đã khóa; T-033 đo thật: cả nhóm qua mái ≈ 26 s, nhỏ nhất 12,9 s. Thay bằng luật thúng vào lúc 0:00 (D5). `sim:paths` giữ lại để đo **cận trên**. Script cũ `docs/qa/evidence/T-033/pathcheck.ts` vẫn kiểm "> 60 s": phải sửa sang cận trên | T-035 #4, #11, T-036b #1, #1b |
| ~~Báo động dùng chung một luật~~ | Báo động **trước** 0:00: thúng không vào, KT4. **Từ** 0:00: nhảy 0:14, thúng chờ `min(alarmBoatWaitSec, boatLeaveSec − giây đêm lúc báo động)` (D5). Kèm sửa lỗi: hiện chỉ nhánh dũa mới gây báo động | T-047 #7 |
| Nhịp bước Năm Cười có tiếng dài | Quyết D1 | T-044, T-055 |
| `storyFull.ts` `tapDurationsMs` của Đồ Lương, Năm Cười còn nhịp cũ | Một bảng nhịp theo nghi phạm, đúng GDD §5.5 | T-044 #2 |
| Câu Ông Cả về dáng đi luôn nói về Tư Kéo | Lời theo kẻ thật (story §4), code đọc theo `chi_diem_id` | T-044 #1, T-045 #3 |
| Lỗi L1, L2, L4 | T-033 (level-designer) **xong 2026-12-23** (`docs/qa/evidence/T-033/pathcheck.ts`) | T-033 |
| Ca kiểm M2 tự đặt mã khác spec | 8 ca `M2-01…08` của Gemini đổi tên, ghi "không phải tiêu chí" | T-035 #6 |
| 3 đề xuất cắt bị tắt trên thực tế | Chủ dự án đã quyết (2026-12-24): đường B và lỗ rào làm thật, cờ bật mặc định; điện thoại online cắt | §1.3, D26–D28, T-037 |
| Chưa có điều khiển cảm ứng | Việc riêng | T-053 |

### 1.5. Quyết định của designer trong bản này (critic duyệt ở T-034; D5, D15 và D18–D23 sửa theo review §14; D24, D25 theo review §15; D26–D28 theo quyết định chủ dự án 2026-12-24, chờ critic đọc lại)

- **D1. Nhịp bước Năm Cười giữ tiếng dài.** Mẫu `··— ··—`, khoảng 200/200/**650**/200/200 ms, đúng GDD §5.5. Luật GDD đã cho phép tiếng dài, miễn nó đứng **cuối chu kỳ** và sau nó chờ ≥ 650 ms. Chỗ mâu thuẫn nằm ở `AUDIO.md` dòng 59 ("chỉ dùng mẫu ngắn"), nên sửa `AUDIO.md`, không sửa GDD. Lý do:
  1. Tiếng ngân là dấu hiệu nghe được duy nhất khớp với "vừa đi vừa ngân nga, nhún đòn gánh" (story §4.3).
  2. Ba người thành ba lớp âm khác hẳn nhau: Tư Kéo 6 tiếng ngắn đều, Đồ Lương 4 tiếng ngắn đi theo cặp, Năm Cười 6 tiếng có ngân.
  3. Khoảng 650 ms sau tiếng dài bằng đúng khoảng nghỉ chu kỳ, nên nhịp vẫn liền một cụm (< 700 ms ngắt từ).

  Tiếng dài dùng `knock_cellar_long`. Khi phát nhịp bước, tiếng trước tắt dần 20–30 ms lúc tiếng sau khởi phát (theo gợi ý của chính `AUDIO.md`).
- **D2. Cờ của hai tính năng chủ dự án giữ:** **bật** mặc định (D26, D27). Hành vi khi tắt (công tắc khẩn) như bảng §1.3. Luật thúng khi lỡ P5 và lỡ dự phòng Bảy Thận **không đổi** dù cờ bật hay tắt: thúng vẫn vào gốc đúng lúc 0:00, không đánh dấu, rời 0:15 (lý do ở D27). Cờ điện thoại online đã bỏ (D28).
- **D3. Báo cáo của kẻ chỉ điểm (story §4.4).**
  - Khi thấy việc cấm, kẻ thật **rời lộ trình, đi thật về phía văn phòng** trong 20 000 ms. Đó là dấu hiệu người chơi nhìn thấy được và chặn được.
  - Dòng *"[Tên] đi về phía văn phòng."* chỉ hiện trên máy có hắn **trong khung camera** lúc hắn bắt đầu đi.
  - Mọi dòng khác (log, thông báo Cảnh giác, dòng "đã cắt ngang") **không nêu tên** cho tới màn "Sự thật". Ví dụ: *"Bạn vừa làm Cảnh giác +1: bị báo cáo"*.
  - *(Sửa theo review 14.2.)* Dòng *"[Tên] đi về phía văn phòng."* đã hiện trên ít nhất một máy thì **tính là 1 manh mối của nhóm** (cùng luật với dòng của Út, GDD 5.6 (2), sửa đợt 9). Lý do: người chơi đơn đã thấy tận mắt mà H3 b vẫn khóa vì "chưa có manh mối" là vô lý.
- **D4. Ai thấy chữ của manh mối.**
  - Online: văn bản manh mối chỉ gửi tới máy của người đọc (manh mối 1) hoặc máy của người nghe được tiếng gõ (manh mối 2, cùng luật nghe gõ tường). Trạng thái "nhóm có ≥ 1 manh mối" là công khai (GDD 5.6 (2)).
  - Chơi đơn: người chơi thấy mọi manh mối, trừ dòng *"Cái dáng đi này…"*, dòng này chỉ hiện khi nhân vật chính là Út (GDD 4.3, 5.9.2).
  - Dòng của Út chỉ tính là manh mối của nhóm khi nó **đã hiện** trên một máy.
  - *(Sửa theo review 14.4.)* **AI Khải ở H3** chỉ dùng **manh mối 1 và manh mối 2** để chọn tên. Dòng của Út và dòng "đi về phía văn phòng" mở được phương án b cho nhóm, nhưng AI Khải **không** dựa vào chúng: nói ra hay không là việc của người chơi đã thấy (GDD 4.3). Nhóm chỉ có hai loại dòng đó → AI Khải bỏ phiếu như khi không có manh mối (c).
- **D5. Thúng chỉ vào bãi lúc 0:00; bỏ ràng buộc "> 60 s" (phương án (A) của review 14.3; GDD §6.3, §7.5 sửa đợt 9).**
  - **Luật.**
    - Chín Lưới chèo thúng vào gốc đúng **lúc 0:00** (giây 360 của đêm 30, khi pháo liền bắt đầu che tiếng chèo) và rời **đúng 0:15** (giây 585). Trước 0:00 bãi lạch không có thúng; ngoài lạch chỉ có một đốm đèn ghe.
    - Lên thúng 2000 ms, chỉ từ 0:00. Bấm E ở gốc cây trước 0:00 → *"Chưa có thúng. Giao thừa mới chèo vô."* (chữ chốt ở T-056, story §8; câu ý cũ dài 41 ký tự, quá giới hạn bong bóng).
    - **Báo động trước 0:00** (giây < 360, kể cả lúc "Lặng.", H5 và 23:55–0:00): ngư dân nghe kẻng, tắt đèn, không vào. Hoạt cảnh 5 s không điều khiển (kẻng, đốm đèn ghe tắt, dòng *"Kẻng báo động. Đèn ghe ngoài lạch tắt."*) → kết thúc ván → hàm xếp. Vì chưa ai lên được thúng nên luôn ra **KT4**.
    - **Báo động từ 0:00** *(viết thành công thức theo review 15.5 #3)*. Gọi `t` là **giây đêm** lúc báo động. Giây đêm tính như `night30Full.ts:277`: không cộng thời gian H5, và không bị đồng hồ hiển thị nhảy làm đổi.
      - Thúng chờ đúng `chờ = min(alarmBoatWaitSec, boatLeaveSec − t)` giây thực, với `alarmBoatWaitSec = 60`, `boatLeaveSec = 585` (0:15 theo lịch gốc).
      - Đồng hồ hiển thị: nếu `t < 570` (trước 0:14) thì nhảy tới 0:14, rồi chạy đều tới 0:15 đúng lúc hết `chờ`. Nếu `t ≥ 570` thì không nhảy, chạy như thường.
      - Hết `chờ`: ai chưa lên thúng bị bắt, thúng rời, ván kết thúc.
      - Ví dụ: báo động lúc 0:03 (`t = 405`) → chờ 60 s. Lúc 0:13 (`t = 555`) → chờ 30 s. Lúc 0:14:30 (`t = 577,5`) → chờ 7,5 s, không nhảy. **Không bao giờ** kéo thúng ở lại quá giây 585.
    - Số trong dữ liệu `night30.ts`: `boatArriveSec = 360`, `boatLeaveSec = 585` (hiện là `sparseEndSec`; đặt tên riêng để công thức đọc được), `alarmBoatWaitSec = 60` (thay `alarmRemainingSec`), `preMidnightAlarmCutsceneMs = 5000`, `guardChangeSec = 435` (D24).
  - **Vì sao chọn (A), không chọn (B).**
    1. Ràng buộc "> 60 s" **không đạt được bằng bản đồ**. Lưới 80×39 đã khóa. T-033 đo thật (không tính dũa): cả nhóm qua mái ≈ 26 s, Út ≈ 30–34 s, nhỏ nhất 12,9 s (Tí qua cổng phụ sau khi Út mở cổng song). Muốn > 60 s phải thêm ≈ 235 ô đường, tức là làm mê cung, và hỏng nhịp 75 s pháo thưa.
    2. (A) **chặn thoát trước Giao thừa**. Với 17 tràng lẻ (68 s che), nhóm giỏi dũa xong 2 thanh trước 0:00 được. Nếu thúng có từ 21:00 thì họ ra trước pháo liền, bỏ qua đỉnh của trụ 3 ("Tết là đồng hồ"), lệch cả thoại KT1 (*"Tràng pháo cuối tắt sau lưng"*). (B) vẫn phải quyết riêng chuyện này.
    3. (A) chỉ cần một trường dữ liệu và một điều kiện ở hành động lên thúng. Nó được diễn bằng hư cấu có sẵn: thư mật P5 *"hẹn giờ Tý và thúng chai ngoài bãi"* (story §5.1). Người chơi đọc được luật qua đốm đèn ghe và dòng HUD đầu đêm.
    4. Cái mất: "nhóm giỏi ra sớm vẫn lên thúng được" chỉ còn đúng sau 0:00. *(Sửa theo review 15.3.)* Bản trước ghi rằng (A) đổi lại một quyết định mới "chờ trong buồng hay ra bãi chờ sẵn". Critic chỉ ra quyết định đó là ảo: quỹ 225 s sau 0:00 dư xa, nên chờ trong buồng luôn thắng, và dũa trong pháo lẻ chỉ còn rủi ro. Phần thưởng thật cho việc làm sớm nằm ở **D24** (đổi gác 0:05). "Ra chờ sẵn trên mái xưởng" chỉ còn ý nghĩa với nhóm đã dũa đủ 2 thanh. Lợi chừng 15–30 s, đổi lại phải phơi mình trước Cai Hứa (vòng 31 s, D25) và lính sân. Đó không phải quyết định chính của đêm.
    5. Đây gần như là luật cứng. Ta chấp nhận, vì luật "không cứng" của sửa đợt 6 chỉ đứng được nhờ một ràng buộc quãng đường không làm được. Một luật thật, nhìn thấy được thì tốt hơn một luật "tự xảy ra" mà không ai kiểm được.
  - **`sim:paths` vẫn giữ (T-035 #4), nhưng đo cận trên.** Điểm đo là ô **ngoài cửa sổ buồng nam sau khi song đã nhấc**, vì đó là chỗ cả nhóm thật sự bắt đầu thoát. Với mỗi nhân vật × mỗi đường ra (mái, cổng phụ), đồ đủ cho đường đó, cộng: (a) đường ngắn nhất trên lưới, ở tốc độ nhanh nhất hợp lệ theo §3.1 (chạy 2000 ms, đi thường 3000 ms khi hồi thể lực, lặp lại); (b) thao tác bắt buộc: qua cửa sổ 1000, chìa xưởng 1000, leo điểm bám 1500 mỗi lần, móc dây 2000, xuống dây 3000, mở cổng song sân sau 8000 (Út), trình giấy 3000, lên thúng 2000. **Yêu cầu: mỗi giá trị ≤ 60 s.** Lý do: trường hợp gắt nhất là dũa cùn chỉ trong pháo liền: 90 s dũa + 6 s nhấc + 4 s qua cửa sổ = 100 s, còn 125 s cho đường ra. Cận 60 s để dư ≈ 65 s cho người chơi chưa tối ưu. Bản đồ hiện tại đạt (≈ 26 s).
  - Cũng in: (i) Út từ buồng nữ tới ngoài cửa sổ buồng nam (để tham khảo; cả hai đường: qua sân và qua mép mái `^`, D26), (ii) **đường A khứ hồi** của Tí (D15), (iii) **đường B khứ hồi** của Út (D26), (iv) **đường vòng lỗ rào** của Tí (D27). Lỗ rào **không** phải lối ra, nên bảng cận trên (a) không đổi.
- **D6. Sáng 29 khi Hai Lò chọn Im lặng:** áp −25 của buổi sáng **trước**, rồi mới +30. Hai Lò đang 0 Nghi ngờ thì sáng 29 lên 30, tức chạm đúng ngưỡng bị khám 17:00. Đó là cái giá GDD 7.4 nhắm tới. Làm ngược lại thì chỉ còn +5, gần như không có giá.
- **D7. Bản `full` không tự chuyển dũa cho Út.** Việc tự chuyển dũa ở GDD §13 là "lưới an toàn **riêng cho M1**". Ở bản đầy đủ, nhóm phải tự đưa dũa tới tay Út: Út giữ sẵn, hoặc người trong buồng trao qua song khi Út leo tới cửa sổ (luật trao qua song 4.2). Lúc hoạt cảnh ngày 30 vẫn xét luật "dũa cùn" như cũ. Trụ 1: không ai thoát một mình.
  - *(Sửa theo review 14.2.)* Bỏ tự chuyển là tạo ra một kiểu thất bại mới cho người chơi lần đầu, nên phải nói rõ ở hai chỗ: bảng kế hoạch 21:00 ngày 29 (T-043 #8) và HUD đầu đêm 30 (T-047 #2) có dòng *"Dũa đang ở: [chỗ]. Út ngủ buồng nữ, phải chuyền qua song."* (bỏ vế sau nếu Út đang giữ dũa).
- **D8. KT5 chỉ xảy ra khi cảnh phục kích đã kích hoạt.** Đã sửa GDD §7.5 (v1.7, sửa đợt 8): §6.3 và §7.5 mâu thuẫn ở ca `duong_ra == mai` mà không ai xuống dây. Ba ca biên còn lại ở **D20**.
- **D9. Bị bắt ở đêm 30 theo đúng GDD:** lính thấy thì đuổi (85 px/s, Cai Hứa 90), **chạm mới bắt**, mất dấu 5000 ms thì bỏ. Code hiện bắt ngay khi thấy, phải sửa. GDD 5.8.3 (đêm 30) ghi "chạy 85 px/s" cho cả Cai Hứa, lệch bảng 6.1 (90): đã sửa GDD theo 6.1 (sửa đợt 9). `triggerForbiddenSeen` dùng chung với đêm M1, nên khi sửa phải chạy 4 replay M1.
- **D10. Phím Q của Khải** *(sửa theo review 14.2)*. GDD không gán phím riêng và E (trao đồ) đã có nghĩa khác, nên cả hai kỹ năng dùng Q nhưng tách bằng **cách bấm** (GDD §3.1, sửa đợt 9):
  - **Chạm Q** (nhả trong < 300 ms) = **Ăn nói**, nếu có mục tiêu ≤ 24 px. Không có mục tiêu → bong bóng *"Không có ai để nói chuyện."*, không tốn gì. Có mục tiêu nhưng Ăn nói đang hồi → bong bóng *"Chưa nói tiếp được."* + số giây còn lại, không làm gì khác (không rơi sang Giải thích giúp).
  - **Giữ Q 800 ms** = **Giải thích giúp**. Thanh tiến độ hiện từ 300 ms. Nhả trong khoảng 300–800 ms → hủy, **không tốn lượt**. Không có đồng đội nào trong 48 px có Nghi ngờ > 0 → bong bóng *"Không ai cần giải thích."*, không tốn lượt.
  - Lý do: hết bẫy bấm nhầm. Bản cũ ưu tiên Ăn nói theo khoảng cách, nên đứng cách lính 25–28 px rồi bấm Q sẽ mất lượt Giải thích giúp duy nhất trong ngày. Không chặn Giải thích giúp khi có lính trong 48 px, vì đó đúng là lúc cần giải thích (Che chở).
- **D11. Lựa chọn ở đối chất nhánh A** chỉ người cầm ban đầu Hai Lò được chọn. Chơi đơn: chỉ khi nhân vật chính là Hai Lò. Trường hợp còn lại là AI, và AI luôn Thú nhận (GDD 7.4). Code hiện cho người chơi đơn chọn thay AI, phải sửa.
  - *(Sửa theo review 14.2.)* **Online:** người cầm ban đầu Hai Lò có **20 s** để chọn. Hết 20 s chưa chọn → tính như AI (Thú nhận). Người đó đang rớt mạng lúc tới khung lựa chọn (nhân vật đã về AI) → AI chọn ngay. Chơi đơn không đếm giờ (đồng hồ truyện đang dừng vì đối chất). GDD 7.4 sửa đợt 9. Số `confrontChoiceTimeoutMs = 20000` ở dữ liệu.
- **D12. P9:** nếu có lính khác (không phải Bảy Thận) đang nhìn thấy người trao, hành động không bắt đầu. Bảy Thận nói câu từ chối (narrative viết). Không phạt, vì thuốc không phải đồ cấm.
- **D13. Giờ khám trạm xá:** nhân vật **tự đi bộ** vào, nghĩa là **người chơi tự điều khiển** nhân vật đi vào. Không dịch chuyển như code hiện tại, và không đi tự động (GDD 5.9.7 cấm A\* cho AI). AI được ping "Làm ngay" ở cổng trạm xá chỉ xin phép; muốn vào thì người chơi đổi sang nhân vật đó và đi. Mỗi ngày chỉ 1 người (người thứ hai nhận *"Hôm nay đã có người xin khám."*).
- **D14. Vật ngã không có thời gian hồi**, vì GDD không ghi. Cái giá là mất KT1. Sau lần đầu thì KT1 đã mất, nên các lần sau miễn phí. Ghi **số lần Vật ngã mỗi ván** vào log số đo (T-039 #5) để T-060 có dữ liệu. Nếu QA hoặc critic thấy người chơi lạm dụng thì đề xuất ở bản chấm M2.
- **D15. Rọi đèn đêm 28–29 theo đúng GDD 5.8.3** *(sửa theo review 14.2; bản trước đã lặng lẽ bỏ luật "nhân vật ở ngoài buồng")*. Số thêm vào GDD 5.8.3 ở sửa đợt 9.
  - **Ai, khi nào:** gác hành lang buồng rọi đèn vào từng buồng, mỗi lần 3000 ms, theo **lịch cố định trong dữ liệu** (học được như lộ trình lính): buồng nam bắt đầu ở giây **4** và giây **52** của đêm, buồng nữ ở giây **8** và giây **56** (`schedule.ts` → `nightLampSweep`). Đêm kết thúc sớm (mọi người ở buồng và đã Đợi) thì lần rọi chưa tới không xảy ra. Ngày 27 không có đêm. **Đêm 30 không rọi** (lính nhậu tất niên, story §7.4 dòng 4).
  - **Trong 3000 ms rọi**, lính thấy mọi ô của buồng đó. Thấy ghép đồ, chỗ giấu đang mở, hoặc việc cấm (kể cả chui ô thoáng vào lại) → **+30** (bắt quả tang).
  - *(Sửa theo review 16.4, D26-b.)* **Đi qua ô cửa của buồng đang bị rọi** (ra hoặc vào; hitbox chân chạm ô cửa ở bất kỳ tick nào trong 3000 ms rọi) → **+30**, như chui ô thoáng. Ô cửa canh lúc rọi lấy từ dữ liệu `FULL_NIGHT_PATH_B.sweptDoors` (hiện chỉ cửa buồng nữ (9,24); cửa buồng nam không mở được ban đêm). Tối đa một lần +30 mỗi người mỗi lần rọi. Nhánh này nằm ở `full/day.ts`, do T-042 #7 làm sau T-038 (không đổi tiêu chí T-038).
  - **Giường trống:** lúc hết 3000 ms rọi, nhân vật thuộc buồng đó (Tí, Hai Lò, Khải → buồng nam; Út → buồng nữ) không ở trong buồng và không ở hầm → người vắng **+40 Nghi ngờ** (bằng "bị thấy ở nơi cấm", GDD 5.3). Tối đa 1 lần mỗi người mỗi đêm. Không tăng Cảnh giác. Về kịp trong đêm thì 5:30 **không** tính vắng điểm danh; không về kịp thì 5:30 vẫn tính vắng (+50, Cảnh giác +1) như luật cũ.
  - *(Sửa theo review 15.5 #6; mở rộng theo 16.4.)* **Không phạt hai lần trong một lần rọi:** người đã bị thấy chui hoặc đi qua ô cửa (ra **hoặc** vào) trong một lần rọi thì nhận +30 và **không** bị tính giường trống ở chính lần rọi đó. Lần rọi sau vẫn xét bình thường (vẫn theo giới hạn 1 lần giường trống mỗi đêm).
  - **Vì sao lịch này:** lần rọi đầu (giây 4–7) phạt người ra quá sớm, nên người chơi phải chờ đèn đi qua. Lần rọi cuối (giây 52–55) thành hạn chót thật, sớm hơn mốc 60 s. Cửa sổ cho đường A là từ giây 7 tới giây 52, tức **45 s**. Đường B (buồng nữ, D26) cùng độ dài: từ giây 11 tới giây 56, **45 s**. Đường A khứ hồi nhanh nhất phải **≤ 38 s** trên bản đồ (T-036a #16) để dư ≥ 7 s. Rọi đèn vì vậy là áp lực thật, không chỉ là trang trí: ra sớm thì bị bắt, về muộn thì bị bắt.
- **D16. Giữ một bản đồ gộp `full` 80×39** (khung đã khóa). Không tách 4 màn. Kích thước ở GDD 7.1 chỉ là gợi ý. Sau D5, không còn ràng buộc nào đòi nới bản đồ.
- **D17. `chi_diem_lo`** bật thì kẻ thật thôi báo cáo và thôi nghe lỏm **ngay lúc đó**. Lúc 5:30 sáng hôm sau hắn bị chuyển đi, và Ông Cả gõ *Không · Ai · Đâu* (`ONG_CA_INFORMER_LINES`, story §4.4).
  - *(Chốt câu hỏi 1 của T-044.)* **Từ lúc lộ tới 5:30, hắn được giữ riêng và rời bản đồ.** Hai đường lộ (bẫy tin giả lúc 19:00, H3 b đúng) đều rơi vào khám buồng lớn 19:00 ngày 28, nên luật chỉ có một thời điểm: hắn vẫn đứng trong hàng H3 (để nói câu bị vạch `h3GuiltyReply`). Hết lật phiếu H3, hoạt cảnh 3 s *"Lính dẫn [Tên] đi."* (dùng hoạt ảnh "bị dẫn về" có sẵn), rồi hắn **rời bản đồ**: không có lộ trình, không là người nghe, không tính vào trần an toàn. Lý do: khớp câu *"Lính giữ hắn riêng rồi. Sáng mai là người ta đổi hắn đi."* (W3 nhánh `chi_diem_lo`). Không cần thêm dữ liệu vị trí. Không để hắn đứng giữa đường đêm 28 của Tí.
  - *(Chốt câu hỏi 2 của T-044.)* **W3 nhánh `chi_diem_lo` không gõ nhịp bước và không mở manh mối 2.** Nhánh này vẫn cho đủ phần thưởng khác của W3: lộ trình gác đêm 30 và 4 từ (Giờ, Đêm, Lính, Mái). Lý do: manh mối 2 chỉ dùng để vạch mặt, mà hắn đã lộ. Gõ lại bước chân của một người vừa bị dẫn đi thì lệch truyện. Bảng kế hoạch không hiện dòng "Manh mối 2". W3 là 20:00, sau H3, nên ván có `chi_diem_lo` luôn đi nhánh này.
- **D18. Thúng có mặt từ lúc nào:** chỉ từ 0:00 (D5). Trả lời câu hỏi (c) của review 14.6.
- **D19. Lối ra khỏi buồng nam ở đêm 30 chỉ là cửa sổ song** (GDD §6.3, §7.1 sửa đợt 9).
  - Ô thoáng `vent_nam` (9,13) **bị bít suốt đêm 30**, chỉ ở bản `full`: `enterNight30Full` đặt ô thành tường (`'9,13': '#'`) và không hiện "[E] Chui". Tí bấm E ở đó → *"Ô thoáng bị đóng ván."* Đêm 28–29 và ban ngày giữ nguyên (đường A). Đêm M1 không đổi.
  - Cửa sắt buồng nam (9,21) **không mở khóa được** ở đêm 30 (hiện `interact.ts:641` chỉ loại trừ (66,21), (45,13), (30,8)). Cổng song sân trong ↔ sân sau (30,13) **vẫn mở khóa được** (Út, khóa sắt 8000 ms), vì đường cổng phụ đi qua nó. Cổng phụ (30,8) vẫn không mở khóa được.
  - Lý do: GDD 6.3 "cần cả 2 thanh để ra". Đỉnh của đêm 30 là cả buồng cùng dũa theo nhịp pháo rồi cùng ra một cửa (trụ 1, trụ 3). Trước khi bít, Tí ra ô thoáng → cổng phụ → thúng mất ≈ 13 s, bỏ qua song. Ô thoáng mở cũng làm hỏng điểm hẹn H5 và luật chuyền dũa qua song (D7).
- **D20. Ba ca biên của phục kích (review 14.3, 14.6 (a)(b)).** GDD §6.3, §7.5 sửa đợt 9.
  - **(a) Xuống dây trước 0:00:** vẫn phục kích. Phục kích xét **theo cờ** (`bep_khai && !bep_thu_nhan && duong_ra == 'mai'`) cộng sự kiện "người đầu tiên **xuống xong** dây", **không** theo vị trí hay giờ của Cai Hứa. Hư cấu: lời khai của Hai Lò là đường mái, nên lính đã nằm phục dưới chân tường từ chập tối; Cai Hứa đứng lộ ở đó từ 0:00 chỉ là dấu hiệu nhìn thấy được cho người để ý. Lý do: nếu xuống sớm mà né được phục kích thì lựa chọn khai của Hai Lò không còn hậu quả, trái GDD 7.4 ("luôn có hậu quả"). Khung 1 KT5 và bong bóng phục kích cần câu thay khi trước 0:00, vì câu *"Đúng giờ ghê"* không còn khớp (T-056).
  - **(b) Phục kích khi đã có người lên thúng** (đi cổng phụ, từ 0:00, trong khi `duong_ra == 'mai'` vì có người lên đỉnh mái trước): người đã lên **không** bị bắt (đã biến khỏi bản đồ). **Mọi** nhân vật chưa lên thúng bị bắt, kể cả người đang ở bãi, người đang xuống dây dở và người còn trong buồng. Ván kết thúc ngay. Hàm xếp: KT5 **chỉ khi lúc phục kích chưa ai lên thúng**; có ≥ 1 người đã lên → xét tiếp, ra **KT2 "Người ở lại"**. Lý do: cảnh KT5 (*"Cả nhóm quay nhìn Hai Lò"*, Cai Hứa đốt Sổ Chạp, *"Khải chép lại… bằng trí nhớ"*) giả định cả nhóm có mặt; KT2 "Người ở lại" đã có câu riêng cho Hai Lò đã khai (*"Đáng đời tau."*).
  - **(c) Thời điểm xét:** lúc người đầu tiên xuống **xong** dây (hết 3000 ms), không phải lúc bắt đầu xuống.
- **D21. AI đang Theo tự "đi qua" theo người dẫn** (GDD 5.9.7 sửa đợt 9). *Sửa đợt 10, theo review 15.2: khớp lại với luật Theo cũ ở `docs/design/T-004-di-chuyen-va-cham.md` §8.2.* Lý do có luật này: level-designer báo rằng khi chơi đơn, AI không qua cửa sổ, không xuống dây, không lên thúng, nên muốn KT1 người chơi phải đổi nhân vật 4 lần ở đúng chỗ gắt nhất.
  - **Phạm vi:** chỉ bản `full`. Đêm M1 giữ nguyên luật T-004 (4 replay M1 giữ hash).
  - **Điểm đi qua.** Khi người dẫn bắt đầu một trong ba thao tác sau, vệt bước ghi một **điểm đi qua** (`pass`, kèm mã thao tác) tại ô thao tác:
    - qua cửa sổ đã nhấc song (1000 ms);
    - xuống dây móc (3000 ms);
    - lên thúng (2000 ms).

    Người theo tới điểm đó thì tự làm đúng thao tác ấy, mất đúng thời gian như người chơi, rồi đi tiếp theo vệt. Qua cổng phụ đang mở chỉ là đi bộ, không phải điểm đi qua.
  - AI **không** tự làm thao tác "mở": mở khóa, dũa, nhấc song, móc dây, trình giấy, dùng chìa xưởng. Những việc này vẫn cần người chơi điều khiển hoặc ping "Làm ngay" (≤ 24 px), như cũ.
  - **Năm luật khớp với T-004 §8.2.** Luật cũ giữ nguyên, trừ các điểm dưới đây:
    1. **Chờ lượt không phải kẹt.** Mỗi ô thao tác chỉ một người làm một lúc, theo thứ tự trong hàng Theo. Người theo có thể phải đứng chờ vì: ô thao tác đang có người làm; ô đang bị khóa (`cho_nhau` sau H5 = a); hoặc ô kế tiếp trên vệt là cổng đã đóng. Khi đó:
       - không tính vào "kẹt ≥ 1000 ms";
       - không về Chờ;
       - không giới hạn thời gian chờ.

       Ngoài ba trường hợp này, kẹt vẫn tính như cũ.
    2. **Người dẫn lên thúng → hàng Theo "đi nốt vệt".** Người dẫn biến khỏi bản đồ, nhưng người theo **không** về Chờ. Họ đi tiếp hết vệt và làm nốt các thao tác đi qua; cuối vệt là lên thúng. Từ lúc đó:
       - (a) người theo bị xét phát hiện như AI đang Chờ (hết miễn "người dẫn chưa bị phát hiện");
       - (b) không áp luật "người dẫn không còn ai cầm → Chờ";
       - (c) người chơi đổi sang một người trong hàng thì chỉ người đó ra khỏi hàng; những người còn lại vẫn đi nốt vệt (không áp luật "đổi sang người theo → các người theo khác về Chờ");
       - (d) chơi đơn: nhân vật đang cầm vừa lên thúng thì camera ở lại thúng, và người chơi chưa cầm ai cho tới khi bấm 1–4 (như "xem camera" ở GDD 5.9.5). Không bấm gì thì hàng vẫn đi nốt vệt; mọi người lên thúng hoặc bị bắt hết → kết thúc ván (T-047 #15).
    3. **Người dẫn bị bắt → người theo về Chờ tại chỗ.** Giữ luật cũ, khác đề nghị của critic (critic muốn hàng đi nốt vệt cả khi người dẫn bị bắt). Lý do: phần cuối vệt dẫn thẳng tới tên lính vừa bắt người dẫn. Về Chờ tại chỗ thì người chơi đổi sang người khác và tự dẫn tiếp.
       - *(Sửa theo review 16.3.)* **Đang làm dở một thao tác đi qua thì làm xong rồi mới Chờ.** Người theo đã **bắt đầu** qua cửa sổ hoặc xuống dây đúng lúc người dẫn bị bắt → làm nốt thao tác (không hủy, không mất thời gian thêm), rồi về Chờ ở **ô đích** của thao tác: ô ngoài cửa sổ, ô đáp dây (45,6). Lý do: hủy giữa chừng khi đang lưng chừng dây là vô nghĩa.
       - *(Sửa theo review 17.6, nên sửa.)* **Lên thúng không rơi vào luật này.** Mỗi ô thao tác một người một lúc, nên người theo chỉ bắt đầu lên thúng sau khi người dẫn đã lên xong, tức người dẫn đã biến khỏi bản đồ (luật 2), không thể bị bắt nữa. Kèm theo: **điểm `pass` bị xóa khỏi vệt nếu người dẫn hủy thao tác trước khi xong** (thả phím, bị ngắt). Người theo tới chỗ đó thì đi tiếp theo vệt, không tự làm thao tác người dẫn đã bỏ.
       - Từ lúc người dẫn bị bắt, người đó bị xét phát hiện như AI Chờ, kể cả trong lúc làm nốt. Bị lính chạm trong lúc làm nốt thì bị bắt như thường.
       - Người đang đứng chờ lượt (chưa bắt đầu) → Chờ tại chỗ, như luật cũ.
       - Xuống dây xong theo cách này vẫn là "xuống xong dây": nếu đó là người đầu tiên thì xét phục kích như D20 (c).
    4. **"Làm ngay" khi đang Theo hoặc Chờ.** Làm xong, hoặc bị ngắt, thì AI quay về **đúng chế độ trước khi được ping**:
       - đang Theo → Theo cùng người dẫn, giữ chỗ cũ trong hàng;
       - đang Chờ → Chờ tại chỗ vừa làm.

       Nếu trong lúc làm, người dẫn đã lên thúng → đi nốt vệt (luật 2). Người dẫn đã bị bắt hoặc không còn ai cầm → Chờ. Trong lúc làm, AI bị xét phát hiện như AI Chờ. Miễn phát hiện của Theo không che được việc cấm làm theo ping.
    5. **Cổng phụ đóng (hết 8000 ms) trước khi người theo qua.** Người theo đứng trước cổng chờ (luật 1). Người giữ `fake_pass` trình giấy lại (3000 ms) → cổng mở thêm 8000 ms, hàng đi tiếp. Hệ quả có chủ ý, không có dòng nhắc: người giữ giấy đã lên thúng thì không ai mở lại cổng được nữa.
  - **Thêm hai điểm nhỏ để luật chạy được:**
    - Ở bản `full`, điểm vệt chưa được mọi người theo đi qua thì **không bị bỏ**. T-004 chỉ giữ 64 điểm (≈ 16 ô), quá ngắn: 3 người xếp hàng 9 s ở dây trong khi người dẫn chạy 38 ô qua bãi.
    - Điểm vệt mà người theo không làm được thì xử lý như điểm `cut`: tới đó là về Chờ. Ví dụ: leo điểm bám khi người theo là Hai Lò; chui khi người theo không phải Tí.
  - Lý do giữ chủ ý của D21: vẫn đúng nguyên tắc "AI không tự quyết", vì người chơi đã chọn đường bằng cách đi trước. Luật chỉ bỏ thao tác lặp vô nghĩa ở 75 s pháo thưa. GDD M2 tiêu chí 1 đòi chơi đơn đạt được cả KT1.
- **D22. Tối 27: đồng hồ dừng trong bài W2; W2 là cổng hướng dẫn** (review 14.9; GDD §5.5 sửa đợt 9).
  - Tối 18:30–21:00 chỉ có 64 s thực. Trong đó phải làm W1, W2 (lần đầu học gõ: 4 từ, gõ lại, trả lời), Hai Lò dạy 8 s và Trò chuyện. Người mới gần như chắc không xong.
  - **Đồng hồ truyện dừng** từ lúc mở bài W2 ở góc gõ tới lúc trả lời đúng hoặc đóng bài. Đóng giữa chừng → đồng hồ chạy lại; mở lại thì học tiếp từ từ đang học. Cảnh Dạy gõ Hai Lò (8 s) cũng dừng đồng hồ. Lính vẫn đi tuần.
  - *(Sửa theo review 15.5 #8.)* **Online:** đồng hồ của cả phòng chỉ dừng khi bài W2 **có thao tác trong 10 s gần nhất** (người chơi gõ, hoặc Ông Cả đang gõ). Một người mở bài rồi để đó quá 10 s thì đồng hồ chạy lại, dù bài vẫn mở. Chơi đơn không có giới hạn này (dừng đồng hồ lúc đó giống như tạm nghỉ). Số `w2PauseIdleMs = 10000` ở dữ liệu.
  - *(Sửa theo review 15.5 #7.)* Chỗ dừng đồng hồ nằm ở `engine.ts:203–207`. **T-038** dựng sẵn móc dừng đồng hồ theo cờ trạng thái (T-038 #13). T-040 chỉ bật/tắt cờ đó từ `storyEvents.ts` và **không sửa `engine.ts`**, nên T-040 (luồng A) không đè lên T-051 (luồng B).
  - **Cổng:** tới 20:59 ngày 27 mà W2 chưa xong → đồng hồ giữ ở 20:59, HUD *"Ông Cả còn đang gõ. Lại góc tường."* và mũi tên tới góc gõ, cho tới khi W2 xong (rồi Hai Lò dạy, rồi sang 5:30 ngày 28). Lý do: ngày 27 không có đêm, và mọi việc gõ sau đó (W3, hầm) cần 4 từ đầu. W1 **không** là cổng (tùy chọn, làm được ở tối 28, 29).
  - Chọn dừng đồng hồ thay vì "W2 mở tới khi xong rồi tính sau 21:00", vì cách đó phải định nghĩa chuyện gì xảy ra với ngày 28 khi W2 còn dở.
- **D23. Bảy Thận đêm 30** (level-designer báo: lộ trình 1 điểm làm hướng nhìn rung ±25° mỗi tick, `stealth.ts:1133`, và ông bắt người kể cả khi có `giup_bay_than`; hiện đang tạm giấu ông trong chòi `C` ở (31,8)). GDD §6.1 sửa đợt 9.
  - Đêm 30, Bảy Thận là **gác đứng** ở cổng phụ: hướng nhìn theo `postAngles`, không rung. Không có `giup_bay_than` → gác bình thường (thấy thì rời chỗ đuổi ≤ 6 ô, chạm mới bắt).
  - Có `giup_bay_than` → ông **không đuổi, không bắt, không làm tăng Cảnh giác** ("ngó ra biển", story §7.3 P9). Cổng vẫn khóa tới khi có người giữ `fake_pass` trình giấy 3000 ms. Thiếu giấy, đứng ở cổng bấm E → *"Dạ… giấy đâu? Không giấy, tui không mở."* (chữ chốt ở T-056, story §8).
  - Lý do: theo luật cũ, người mang giấy phải bước vào nón nhìn của ông để trình giấy, và bị bắt trước khi trình xong. Như vậy đường cổng phụ không bao giờ đi được.
- **D24. Phần thưởng cho việc dũa trước 0:00: "đổi gác lúc 0:05"** (review 15.3, điều kiện C1; GDD §6.2, §6.3 sửa đợt 10). Chọn phương án (α) của critic.
  - **Vấn đề.** Sau D5, làm hết mọi việc sau 0:00 vẫn còn dư chừng 120 s trước khi thúng rời. Vậy dũa trong pháo lẻ chỉ còn rủi ro (lệch nhịp → báo động → KT4) mà không có lợi gì. Hệ quả:
    - cách chơi tối ưu là ngồi yên 6 phút;
    - mất khoảnh khắc "dũa song theo nhịp pháo" (§1.2 GDD, trụ 3);
    - H5 hết căng, vì chờ nhau không mất gì.
  - **Luật.** Mọi ván, lúc **0:05** (giây đêm **435**, `night30.guardChangeSec`) có **đổi gác**: thêm 1 lính tuần bãi lạch `g_dem30_doigac`, đi `R_dem30_k4_bailach`, sinh ở điểm do T-036b #21 chọn.
    - Mốc tính theo **giây đêm**, như mọi mốc đêm 30, không theo đồng hồ hiển thị (đồng hồ có thể đã nhảy tới 0:14 vì báo động).
    - HUD lúc đó: *"Đổi gác. Ca đầu năm xuống bãi lạch."* (chữ chốt ở T-056, story §12.5; "ca đầu năm" khớp hư cấu dưới và không lệch W3 khung 3).
    - Lính do kẻ chỉ điểm báo (23:40 nếu `lo_ke_hoach`, không thì 0:05) vẫn là lính **thêm**, không thay lính đổi gác.
    - Từ 0:05, bãi lạch có 2 lính tuần nếu ván có `chi_diem_lo` (đường KT1), và 3 lính nếu không có (cộng lính kẻ chỉ điểm báo). Trước 0:05 chỉ có 1 lính, hoặc 2 nếu `lo_ke_hoach` và `!chi_diem_lo`.
  - **Hư cấu:** lính nhậu tất niên tới Giao thừa, 0:05 thì ca đầu năm xuống bãi. Khớp W3 (*"Lính · Đi · Mái"*: lính bỏ chỗ lúc nửa đêm). Không đổi lời W3 của M1 (giữ hash).
  - **Người chơi biết trước:** bảng kế hoạch 21:00 ngày 29 (T-043 #8) và HUD đầu đêm 30 (T-047 #2) có câu *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."*
  - **Bảng ngân sách** (giây đêm; 360 = 0:00, 435 = 0:05, 585 = thúng rời). Giả định:
    - Út tới ngoài cửa sổ trước giây 52, nên còn 15 tràng lẻ (n = 2…16) = 60 s che. Tới muộn 20 s thì mất 1 tràng.
    - Dũa mới 30 s mỗi thanh, dũa cùn 45 s mỗi thanh (số M1, không đổi). Phần còn lại dũa từ giây 360, trong pháo liền.
    - Hai Lò nhấc 2 × 3 s sau thanh cuối. Ba người buồng nam qua cửa sổ 1 s mỗi người.
    - Không có H5 = a.
    - Từ lúc song mở tới lúc người đầu tiên xuống xong dây: **tối ưu 13 s** (số T-033: chìa 1 s, móc 2 s, tụt 3 s, chạy ≈ 40 ô); **thường 30 s** (đi theo thể lực, canh lính sân vòng 26,4 s, lính xưởng 13,6 s, Cai Hứa 31 s). Ba người sau tụt cách nhau 3 s.

    | Dũa trước 0:00 | Tràng lẻ phải dùng (dư) | Song mở (giây) | Người đầu xuống bãi: tối ưu / thường | Người cuối xuống bãi: tối ưu / thường | Số người xuống bãi **sau** 0:05 | Rủi ro trước 0:00 |
    |---|---|---|---|---|---|---|
    | **0 s** (chờ hết tới 0:00) | 0 | 426 | 439 / 456 | 448 / 465 | **4 / 4** | Không |
    | **30 s** (1 thanh) | 8 / 15 (dư 7) | 396 | 409 / 426 | 418 / 435 | **0 / 0–1** | 8 lần dừng đúng nhịp |
    | **60 s** (2 thanh) | 15 / 15 (dư 0) | 366 | 379 / 396 | 388 / 405 | **0 / 0** | 15 lần, không được lỡ tràng nào |
    | Dũa cùn, 0 s | 0 | 456 | 469 / 486 | 478 / 495 | 4 / 4 | Không |
    | Dũa cùn, 45 s (1 thanh) | 12 / 15 (dư 3) | 411 | 424 / 441 | 433 / 450 | 0 / 4 | 12 lần |

    - **Đọc bảng.** Mỗi giây dũa trong pháo lẻ làm cả nhóm xuống bãi sớm đúng 1 giây: song mở ở giây `426 − F` (dũa mới) hoặc `456 − F` (dũa cùn), với F = số giây đã dũa trước 0:00. Nhóm chờ hết tới 0:00 **luôn** gặp đổi gác, kể cả khi chạy tối ưu (người đầu xuống bãi lúc 439 > 435). Nhóm thường cần F ≥ 30 s, tức 1 thanh, để gần cả nhóm qua trước 0:05. Nhóm tối ưu cần F ≥ 13 s, tức 4 tràng. Mọi trường hợp vẫn lên thúng trước giây 585 (dư ≥ 70 s), nên không ai bị dồn vào thế thua chắc. Phạt chỉ là một lính tuần nữa trên bãi.
    - **Rủi ro.** Mỗi tràng là một lần dừng dũa đúng lúc: quá 300 ms ngoài tiếng che thì Cảnh giác +1 (tối đa 1 lần mỗi 20 s), lính gần nhất đi xem. Vào đêm ở Cảnh giác 0 thì được lệch 1 lần. Vào đêm ở Cảnh giác 1 (do ngày 27–29 để lộ) thì lần lệch đầu tiên là báo động, tức **KT4**. Người cẩn thận dừng sớm (dũa 3,5 s mỗi tràng) thì an toàn hơn nhưng cần thêm 1 tràng cho mỗi thanh.
    - **H5.** Chọn "chờ nhau" khóa song cho tới khi người muộn tới, tối đa 60 s sau H5 (tới giây 410). Song mở muộn đúng chừng ấy giây, nên chờ quá 10–40 s (tùy F) là gặp đổi gác. Chờ nhau lại có giá.
  - **Quyết định sinh ra:** *dũa bao nhiêu tràng trước 0:00*. Câu trả lời phụ thuộc Cảnh giác mang vào đêm (kết quả của 3 ngày trước), độ chắc tay của người dũa, và có ai đến muộn hay không. Không có lựa chọn nào thắng tuyệt đối: 0 tràng thì an toàn nhưng gặp đủ lính ở bãi; 15 tràng thì bãi thưa nhất nhưng một lần lỡ ở Cảnh giác 1 là hết ván. Dòng HUD *"Nghe diêm xòe thì dũa."* nay dạy đúng một lựa chọn có lợi, không còn dạy người mới chơi rủi ro vô ích.
  - **Vì sao chọn cách này:**
    - Chỉ thêm dữ liệu: một mốc (`guardChangeSec`) và một chỗ sinh. Code là một nhánh sinh lính theo mốc, giống hệt nhánh lính kẻ chỉ điểm báo (`night30Full.ts:348–358`).
    - Không đổi số M1 (dũa 30 s, lịch pháo).
    - Không rút giờ thúng rời, nên giữ 75 s pháo thưa mà T-033 đã dựng nhịp.
    - Áp cho **mọi** ván, nên ván đường KT1 (`chi_diem_lo`, không có lính kẻ chỉ điểm) cũng có phần thưởng.
    - Không chọn "chuyển Cai Hứa xuống bãi" vì ở ván `bep_khai` hắn đang phục kích, nên luật sẽ có nhánh.
  - **Đòn bẩy (T-059, T-060), chỉ đổi dữ liệu:**
    - KT4 > 10% vì người chơi cố dũa trước 0:00 → dời `guardChangeSec` 435 → 465 (0:07).
    - Người chơi vẫn chọn ngồi chờ và vẫn thoát dễ → dời sớm hơn, 420 (0:04).
    - Không đổi luật báo động.
- **D25. Ba chỗ lệch số nhỏ (review 15.5 #2, #5; QA T-032 G1).**
  - **Cai Hứa: nhận vòng ≈ 31 s.** GDD §6.2 sửa theo bản đồ, không thêm điểm dừng.
    - Lộ trình thật `R_dem30_caihua` (88 ô ở 45 px/s ≈ 31,3 s): sân trong → cửa xưởng → quanh chân thang → về sân. Nó không tới tường biển, vì lính không qua cửa khóa (6.1). Chỗ phục kích ở (45,6) do code đặt lúc 0:00.
    - Muốn vòng 90 s thì phải thêm thời gian dừng ở điểm lộ trình. Dữ liệu lộ trình hiện chưa có trường đó, nên phải đổi code. Không đáng ở mốc này.
    - **Tác động, có chủ ý:** từ 23:00, mái thấp, chỗ tụt (19,20) và chân thang bị soi thường gấp khoảng 3 lần so với vòng 90 s. Đó là áp lực thật cho nhóm "ra chờ sẵn" trước 0:00 (D5 ý 4) và cho mọi người đi chỗ tụt → sân → cửa xưởng sau khi song mở. Ở ván có phục kích, từ 0:00 hắn đứng ở (45,6), nên sân trong nhẹ đi.
    - *(Sửa theo review 16.4, nên sửa.)* **Nói thật: khi cờ đường B bật, áp lực này không còn đè lên Út.** Út tới cửa sổ muộn thì đi mép mái `^` (D26, đường (i)), không qua sân, nên tránh được Cai Hứa. Câu "áp lực thật cho Út nếu tới muộn" của bản trước chỉ đúng khi cờ tắt.
  - **Đèn pha: nón 18°, tầm 160 px.** Giữ theo dữ liệu (`enemies.ts:48`) và phép tính chỗ nấp của level-designer. Bỏ "vệt 24 × 160 px" ở GDD §6.1 và T-047 #8.
    - Lý do: với nón, thời gian chiếu một người đứng yên luôn là 18/30 = 0,6 s (Cảnh giác 2: 0,45 s), trên ngưỡng 300 ms ở **mọi** khoảng cách. Vì vậy chỗ nấp (mô đá, gốc cây) có nghĩa trên cả dải chiếu.
    - Với vệt rộng 24 px, đầu tầm 160 px chỉ chiếu 0,29 s, dưới ngưỡng, nên sẽ có một dải an toàn miễn phí. Nó làm hỏng bố cục chỗ nấp của T-033.
    - Art (T-054 #3; `art-style.md` §5.1 còn ghi "Vệt 24 × 160 px") phải vẽ theo nón. Đây là lớp chỉ báo vẽ bằng code: nón 18°, hai mép chấm, giữ màu cũ. Producer báo pixel-artist.
  - **Gõ tường: đồng hồ "hết câu" tính chung** (QA T-032 G1; GDD §5.5 sửa đợt 10). Đồng hồ ngắt từ vẫn riêng từng người. Câu đóng khi **không ai** gõ ≥ 1500 ms.
    - Lý do: luật này chỉ đổi dấu "/" trên bàn gõ (`sentenceEnd` chỉ được đọc ở `t006Panels.ts:402`), không đổi luật nào. Code hiện đã làm đúng như vậy (`storyEvents.ts:443, 470–477`), nên **không phải sửa code**.
    - Nút **"Chốt từ"** chỉ chốt từ đang chờ của chính người bấm (đã cài ở T-032, `storyEvents.ts:348`). GDD ghi thêm nửa câu này. Phần của designer trong T-061 xong; G2, G3 của T-061 vẫn là việc của programmer và pixel-artist.
- **D26. Đường B (đêm 28–29) và mép mái có chỗ bám `^`** (chủ dự án giữ 2026-12-24; cờ `enableNightPathB = true`; GDD §4.2, §5.5, §7.1, §7.4 sửa đợt 11).
  - **Để làm gì.**
    1. *Trụ 2.* Từ 18:30 tới 5:30, Út bị tách khỏi ba người buồng nam: tường đá, chỉ còn tiếng ù. Song cửa sổ buồng nam là **chỗ duy nhất** Út nói được với họ ban đêm (online, bằng giọng qua song, GDD 5.8.4) và là chỗ Út dự được đối chất (ý 5). Nói ở đó là đánh cược với lịch rọi đèn.
    2. *Trụ 1.* Mở khóa và Leo của Út có việc thật trước đêm 30. Trao đồ qua song ban đêm (GDD 4.2), ví dụ Út nhận dũa ở đêm 29 (D7).
    3. *Dạy (§1.6).* Đêm 30 Út phải làm lần đầu một chuỗi khó (mở buồng nữ, lẻn qua gác hành lang, leo, tới cửa sổ) dưới áp lực pháo. Đường B cho tập trước ở đêm 28–29. Cái giá khi hỏng là Nghi ngờ (+30, +40), không phải thua.
  - **Luật.**
    1. **Mở cửa buồng nữ.** Đêm 28 và 29 (từ 21:00 tới hết đêm), Út đứng trong buồng nữ cạnh cửa sắt (9,24), giữ E → Mở khóa: khóa sắt 8000 ms, cộng dồn, N1. Là **việc cấm** (GDD 5.3). Đang mở khóa trong 3000 ms rọi buồng nữ (giây 8, 56) → +30 bắt quả tang, ngắt (D15). *(Sửa theo review 16.4, D26-b.)* Đi qua ô cửa (9,24), ra hoặc vào, trong 3000 ms rọi buồng nữ → +30 (D15), không tính thêm giường trống ở lần rọi đó. Mở khóa cộng dồn, nên người thạo lịch có thể mở gần hết trước giây 8, dừng tay trong lúc rọi, rồi mở nốt sau giây 11; chấp nhận, đó là phần thưởng cho người học lịch. Từ 18:30 tới 21:00 không có hành động; bấm E → bong bóng (T-056 #8, ý *"Chưa khuya. Lính còn thức."*).
    2. **Chỉ cửa buồng nữ.** Ban đêm 28–29, Mở khóa chỉ áp cho ô trong danh sách dữ liệu `FULL_NIGHT_PATH_B.unlockable` (T-036b #23; hiện chỉ (9,24)). Mọi cửa khóa khác (cửa buồng nam (9,21), cổng song (30,13), cửa trạm xá, cửa văn phòng…) **không** có hành động mở khóa ban đêm 28–29; Út bấm E → bong bóng (T-056 #8). Lý do: chặn P8 lúc đêm (tủ văn phòng khi không có thư ký), vốn là quyết định giờ giấc chính của ngày 29 (§1.7).
    2b. **Vùng Út tới được ban đêm 28–29** *(sửa theo review 16.4, điều kiện D26-a)*. Bản trước viết "không phải cả lao ra đêm", nhưng luật ở ý 2 chỉ chặn *mở khóa*. Ban đêm chỉ hai cửa buồng là khóa, nên khi đã ra, Út đi được sân trong, xưởng, nhà ăn, bếp, và rèn dây móc ở lò (≈ 36 s, lọt khung, bỏ qua khung chật nhất của §1.7). Cái chặn duy nhất là gác bàn rèn tình cờ đứng sát lò.
       - **Luật (dữ liệu, cộng một nhánh nhỏ cho nghi phạm):** ban đêm 28 và 29, hai cửa gỗ **sân trong → xưởng (40,18)** và **sân trong → nhà ăn (40,28)** đóng (`d`, đặc, chặn nhìn). Đó là hai dòng mới của `FULL_TILE_SCHEDULE`: 21:00 → hết đêm, `days: [28, 29]`, cùng cơ chế với khóa buồng (T-036b #23). Không có hành động mở cửa gỗ. Hư cấu: tắt đèn thì lính cài then xưởng và nhà ăn. Đêm 30 không áp (lịch ô không chạy ở đêm 30), nên đường mái vẫn qua (40,18).
       - *(Sửa theo review 17.2, F1.)* **Ba nghi phạm vắng mặt ở pha `night` ngày 28–29**: họ là tù, ngủ trong buồng chung, giống đêm 30 và đêm M1 (GDD §13 M1). Bản trước bảo level-designer "cắt đoạn đêm" của `R_SUSPECT_1`, nhưng lộ trình không có đoạn riêng cho ban đêm, nên cắt là cắt cả ban ngày: nhà ăn chỉ còn Năm Cười tuần qua, báo cáo và Nghe lỏm ở giờ cơm yếu đi. Vì vậy **`R_SUSPECT_1` giữ lộ trình gốc** (qua (40,28) ban ngày).
         - Lúc vào pha `night` (21:00): ba nghi phạm rời bản đồ. Không lộ trình, không là người nghe (giọng, Nghe lỏm), không tính trần an toàn, không thấy việc cấm, Út không "nhận ra" được.
         - Lúc ra pha `night` (5:30): ai chưa bị `chi_diem_lo` thì hiện lại ở điểm đầu lộ trình của mình. Kẻ đã lộ vẫn rời bản đồ hẳn (D17).
         - **Báo cáo đang đếm dở lúc 21:00** (hắn đã thấy việc cấm, chưa hết 20 s): áp hậu quả ngay lúc vào pha `night` (hắn kịp báo trước giờ tắt đèn), không hủy. Lý do: lúc đó cả nhóm đã khóa trong buồng từ 18:30, không ai chặn được nữa, nên hủy là tha không công.
         - Code: một nhánh lúc vào và ra pha `night` ở `full/day.ts`, do T-042 làm cùng lúc với nhánh rọi cửa (T-042 #7 (m)). Trả lộ trình gốc và thêm nhánh code phải vào **cùng một lần**, nếu không `sim:stuck` đêm 28–29 đỏ.
       - **Vùng tới được** của Út: buồng nữ, hành lang buồng, mái thấp, sân trong. Cửa hành lang → sân (19,22), (19,23) **vẫn mở**, vì lính T1 vào hành lang buồng qua đó, và mái thấp vốn đã nối sân qua chỗ tụt (19,20). Đóng hai cửa này cũng không cắt được sân.
       - **Trong vùng chỉ còn các tương tác sau** (ngoài đường B):
         - **Dây phơi** (36,30): khung giờ ở dữ liệu `FULL_PICKUP_WINDOWS.day_phoi` = giờ cơm 11:00–12:00 và 17:30–18:30, **chỉ ngày 29** (khớp §1.7, GDD 5.5). Pha `night` không bao giờ khớp, dù đồng hồ đêm chạy quá 24:00. Ngoài khung → không có hành động, bong bóng (T-056 #8, ý *"Dây phơi cất vô kho rồi."*).
         - **Bảng tin** (24,14): xem được. Vô hại: chỉ là nhìn, ban ngày làm được bất cứ lúc nào, và P10 vẫn cần bát khoai giờ cơm cùng R5 của Khải.
         - **Trao đồ, nói qua song** ở mọi ô song hoặc cửa sắt trong vùng (luật chung 4.2). Ví dụ: song cổng sân sau (30,13), trao với Tí đang đi đường A. Cho phép, vì đó là hợp tác (trụ 1).
         - Chỗ giấu buồng nữ, mở khóa (9,24), Leo ô `^`, đối chất (ý 5).
       - **Ngoài vùng:** lò rèn, bàn rèn, đống sắt vụn, kho bếp, bát khoai, bát manh mối.
       - **Vì sao chọn cửa, không chọn "lò tắt":** hai dòng dữ liệu chặn cùng lúc lò, bàn rèn (đá mài, R1), đống sắt vụn, sáp kho bếp và bát khoai. Người chơi nhìn thấy cửa đóng, nên hiểu được. Luật không phụ thuộc chỗ đứng của gác bàn rèn. Chặn từng tương tác thì phải liệt kê ≥ 6 chỗ, sót một chỗ là thủng.
       - **Bất biến, kiểm tự động** (để level-designer đổi bản đồ sau này không mở lại lỗ): tập ô tới được ban đêm ⊆ 4 khu trên (T-036b #23), và tập tương tác có hành động trong vùng ⊆ danh sách trên (T-042 #7 (j), (k)).
    3. **Cửa đã mở** giữ trạng thái đóng mà không khóa tới hết đêm, không bị phạt riêng. Hết đêm, trạng thái mở khóa của Út bị xóa; cửa theo lịch ô như thường (ban ngày mở, 18:30 khóa lại). Út bị lính thấy ở ngoài buồng → +40, dẫn về buồng nữ, cửa **khóa lại**; còn giờ thì mở lại được, tiến độ tính từ 0.
    4. **Mép mái có chỗ bám (ô `^`).** Ba ô (16..18,21) (`mai_noi_1..3`, giữa hành lang buồng và mái thấp) đổi từ tường thành ô `^`:
       - Với mọi người và mọi lính, `^` như tường: đặc, chặn nhìn, tính là tường đá khi dò tiếng.
       - Út đứng sát một ô `^`, quay mặt vào nó, giữ E 1500 ms (Leo, N1, GDD 4.2) → sang ô đi được đối diện cách 2 ô theo hướng quay: hành lang (x,22) ↔ mái thấp (x,20). Thả giữa chừng là hủy, không cộng dồn (như Chui).
       - Người khác bấm E ở đó → bong bóng *"Chỉ Út leo được."* (T-056 #8). Lính không qua. Với AI Theo, điểm vệt này là `cut` (D21).
       - Leo **không** là việc cấm. Hành lang và mái ban đêm vẫn là nơi cấm (+40 nếu bị thấy).
       - Ô `^` có **mọi lúc** khi cờ bật (ban ngày, đêm 28–29, đêm 30): nó là một chỗ trên bản đồ, không phải luật theo giờ. Ban ngày mái thấp vốn đã tới được từ sân qua chỗ tụt (19,20), nên `^` không mở lối tắt mới.
    5. **Đối chất có Út: giải mâu thuẫn lịch bằng phương án (a) có giới hạn** (bản trước nghiêng (b)).
       - Cờ bật → hành động *"Hỏi chuyện chú Hai Lò"* mở từ 19:00 ngày 29 tới **hết đêm 29** nếu chưa dùng (trước đây đóng lúc 21:00). Vẫn một lần mỗi ván. Điều kiện nhánh A, B giữ nguyên GDD 7.4.
       - Ban đêm 29, nút hiện cho nhân vật trong buồng nam, **hoặc** cho Út khi Út đứng trong vòng 3 ô quanh ô song cửa sổ buồng nam (15,17), **phía ngoài** song (cùng vòng điểm hẹn của H5). Thêm một điều kiện ban đêm: mọi nhân vật buồng nam không biệt giam đang ở trong buồng nam (Tí không đang đi đường A), vì khung 2 là lời Tí.
       - Lúc cảnh bắt đầu, Út đang ở vòng cửa sổ và chưa bị dẫn về → khung 5 nhánh A dùng **lời Út** (story §7.3.a, câu đã để dành: *"Chú sợ. Tụi tui cũng sợ. Mà tụi tui không bán ai."*). Không thì lời Khải như cũ. Nhánh B không đổi.
       - Đối chất ban đêm dừng đồng hồ truyện như lúc tối (code hiện có: `confrontation.active` chặn `advanceClock`, critic kiểm ở review 16.4; không qua móc T-038 #13). Giây đêm không chạy trong cảnh, nên lịch rọi đèn và trần 60 s cũng đứng. Nhân vật trong cảnh được miễn phát hiện tới hết cảnh (GDD 5.9.4), kể cả Út ngoài song.
       - **Vì sao chọn (a):** chủ dự án giữ đường B, nên đường B cần một chỗ chạm vào mạch truyện chính (phản bội của Hai Lò). Quyết định mới cho người chơi: hỏi chú Hai ngay tối 29 (an toàn) hay chờ khuya để Út cùng nghe. Chờ khuya thì tốn phần đêm 29 cho đường B, gánh rủi ro rọi đèn, và khi chơi đơn còn tranh 60 s với đường A. Giá code nhỏ: đổi giờ đóng của một nút, một điều kiện có mặt, một câu thay.
    6. **Không đổi:** lịch rọi đèn, giường trống +40, vắng điểm danh (D15, T-038 #6); đêm chỉ kết thúc sớm khi mọi người đã ở buồng mình và bấm Đợi (Út còn ở ngoài thì chưa); AI Út không tự đi đường B. Cảnh giác ≥ 1 thêm lính T1 tuần hành lang buồng ban đêm (`R_T1_hlbuong`, dữ liệu có sẵn), nên đường B khó hơn hẳn khi Cảnh giác ≥ 1 (cũng như T2 tuần sân sau làm khó đường A ở Cảnh giác 2).
  - **Ngân sách thời gian** *(sửa theo review 16.4, D26-b: chọn khung kết thúc ở giây 56)*. Khung của Út: từ lúc hết lần rọi buồng nữ thứ nhất (giây 11) tới lúc **bắt đầu** lần thứ hai (giây 56) = **45 s**, bằng đường A. Bản trước ghi cả "về trước giây 56" lẫn "khung 11 → 59 (48 s)"; nay chỉ còn một: phải **qua ô cửa vào buồng trước giây 56**. Vào ở giây 56–59 là bị thấy đi qua cửa (+30). Còn ở ngoài lúc hết lần rọi (giây 59) là giường trống (+40). Đường B khứ hồi đi thường (không chạy, vì chạy là N2) gồm mở khóa 8 s, leo 2 × 1,5 s và ≈ 16 ô mỗi chiều, ước ≈ 19 s, nên ở cửa sổ được ≈ 26 s. Yêu cầu bản đồ: khứ hồi đi thường **≤ 30 s** (còn ≥ 15 s ở cửa sổ), đo bằng `sim:paths` (e) (T-035 #4, T-036b #23). Rón rén cả đường (2 ô/s) ≈ 27 s, còn ≈ 18 s.
    - Nhịp có sẵn để về buồng: ở giây 52–55 gác hành lang (9,23) quay Bắc rọi buồng nam, tức quay lưng lại cửa buồng nữ. Về trong 4 s đó là gọn nhất.
  - **Đêm 30.** Ô `^` vẫn có. Út chọn một trong hai đường tới cửa sổ: (i) dọc hành lang → leo mép mái → mái thấp; (ii) cửa (19,22) → sân → chỗ tụt (19,20) như T-033. Khớp GDD 6.3 gốc *"Út … leo mái tới cửa sổ buồng nam"*.
    - *(Sửa theo review 16.4, nên sửa: nói thật.)* **Khi cờ bật, (i) trội hẳn (ii).** Cả hai cùng phải lẻn dọc hành lang tới (18,22), trong tầm gác hành lang. Tới đó (i) chỉ còn leo 1,5 s. (ii) phải đi thêm ≈ 3 ô qua sân, trong tầm lính sân (cột 21), Cai Hứa (cột 22) và T1 (hàng 19). Cái giá "lẻn dọc hành lang" mà bản trước gán riêng cho (i) thì (ii) cũng trả. Vậy đây **không** phải một lựa chọn thật.
    - (ii) là **đường dự phòng khi cờ tắt** (công tắc khẩn), và là đường cho người chơi chưa biết `^`. Hệ quả: khi cờ bật, áp lực của Cai Hứa lên Út ở D25 không còn. Chấp nhận: đỉnh của đêm 30 với Út là dũa theo pháo, không phải đường tới cửa sổ.
    - Không cần đo lại chuyện "đường nào thắng" ở T-036b #25. T-047b #4 vẫn kiểm cả hai đường, vì (ii) phải chạy được khi cờ tắt.
- **D27. Lỗ rào phía chợ (đêm 30)** (chủ dự án giữ 2026-12-24; cờ `enableMarketFenceHole = true`; GDD §4.3, §5.5, §6.3, §7.1, §7.3 sửa đợt 11).
  - **Để làm gì.**
    1. *Trụ 2 và 3.* Đây là đường thứ hai của thẻ "Thư cho mạ" (GDD 4.3 (b)): Tí tự chui ra gặp mạ đúng đêm Giao thừa. Lựa chọn riêng của người cầm Tí, trả bằng thời gian của cả nhóm ở lúc gắt nhất.
    2. *Có việc ngoài lá thư* (review 14.5): nhóm **chưa đánh dấu thúng** (lỡ P5, hoặc có P5 mà chưa giải W4) được mạ chỉ chỗ thúng, thay cho việc dò 6 gốc cây dưới đèn pha.
  - **Thúng khi lỡ P5: giữ luật cũ** (thúng vẫn vào gốc đúng lúc 0:00, không đánh dấu, rời 0:15). Lỗ rào chỉ quyết định thúng **có được đánh dấu** hay không, không quyết định thúng có tới. Lý do: lỡ P5 lẫn lỡ Bảy Thận là chuyện người chơi lần đầu dễ gặp. Nếu lỗ rào là điều kiện sống còn thì một lần Tí bị chạm ở sân là KT4 chắc, trái van an toàn "không kẹt cứng" (GDD §8), và kéo theo một nhánh replay chống kẹt mới.
  - **Lỗ rào không phải lối ra.** Ngoài rào là **ngõ chợ cụt**: không nối tới bãi lạch, cổng chính hay chỗ nào khác. Tí gặp mạ rồi chui về đúng lỗ đó, sau đó đi mái hoặc cổng phụ như mọi người. Vì vậy bảng cận trên D5 (a), `duong_ra` và hàm xếp kết thúc **không đổi**. Hư cấu: đầu ngõ có đồn lính gác đêm Giao thừa; mạ dặn Tí ra bến mà đi với chú Chín (T-056 #8).
  - **Luật.**
    1. **Vị trí:** dời `lo_rao_cho` từ (0,10) về **chân tường nam sân trong**, một ô ở x = 36..39, y = 33 (level-designer chọn, T-036b #24). Đoạn x = 36..40 của tường đó là rào tre (art). Lý do dời: (0,10) ở mép tây lưới; ngoài đó không còn ô nào trong khung 80×39 đã khóa, nên sẽ phải dịch chuyển nhân vật, camera nhảy. Dải trống hàng 34–38, cột 36–79 nằm ngay ngoài tường nam sân trong, nên ngõ chợ nối liền, không dịch chuyển. Sân trong là chỗ cả nhóm đi qua sau khi qua cửa sổ, nên lỗ rào không phụ thuộc chìa xưởng hay việc Út mở cổng song.
    2. **Đóng, mở.** Ngày 27–29 và đêm 28–29: ô lỗ rào là tường (sau đống củi). Đêm 30: ô thành `V` (dữ liệu `FULL_RESERVED_TILES`, `when: 'night30'`, T-036b #22; hàm dựng ô dành sẵn của T-047a #20, gọi trong `enterNight30Full` ở T-047b #20d). Hoạt cảnh ngày 30 thêm một dòng *(chữ chốt, T-056 #8; nhận đề nghị của writer 2026-12-24)*: *"Lính khiêng đống củi góc sân đi nấu tất niên. Rào tre hở một khe."* Bản trước ghi "đốt lửa Giao thừa"; "nấu tất niên" khớp dòng chiều 30 lính nhậu, và là chuyện nhà nào cũng làm ngày 30. Luật không đổi. Ô thoáng buồng nam bị đóng ván, lỗ rào hở ra: Tí mất một lối, được một lối.
    3. **Chui** như mọi ô `V`: chỉ Tí, 1000 ms, N1, việc cấm. Lính không qua. Lính đang đuổi mà Tí chui ra ngõ → lính mất dấu, 5000 ms sau bỏ đuổi (D9).
    4. **Ngõ chợ** (zone `ngo_cho`): không lính, không đèn pha. Cuối ngõ có **mạ Tí** (người, đứng yên; chỉ dựng trên máy đang cầm Tí, ý 8). Tí đứng ≤ 24 px, giữ E `fenceMeetHoldMs = 2000` (N0) → cảnh gặp mạ. Cảnh chỉ hiện trên máy đang cầm Tí. Thế giới vẫn chạy; Tí được miễn phát hiện trong cảnh.
       - **Thời lượng cảnh** *(quyết 2026-12-24 theo câu hỏi của writer; thay `fenceMeetSceneMs = 6000`)*. Cảnh ghép 3 hoặc 4 khung (`FENCE_HOLE_STORY.scene`, story §8.2). Bản 4 khung (có khung chỉ thúng) dài 149–166 ký tự; đọc trong 6 s là ≈ 25 ký tự/s, quá nhanh. Luật mới:
         - Mỗi khung tự sang sau `max(fenceMeetFrameMinMs, số ký tự × fenceMeetMsPerChar)`, với `fenceMeetFrameMinMs = 1500`, `fenceMeetMsPerChar = 60` (≈ 17 ký tự/s, nhịp phụ đề cho người lớn).
         - Người cầm Tí bấm E thì sang khung sớm, sau tối thiểu `fenceMeetAdvanceMinMs = 800` mỗi khung. Bấm E là lệnh người chơi, nên replay tất định.
         - Với chữ hiện tại: 3 khung ≈ 6,1–7,1 s; 4 khung ≈ 8,9–10,0 s. Bấm qua nhanh nhất: 2,4 s (3 khung), 3,2 s (4 khung).
         - Không chọn "7000 ms khi có khung thúng": 166 ký tự trong 7 s vẫn là ≈ 24 ký tự/s.
         - Cái giá đổi: cảnh dài nhất thêm ≈ 4 s, và rơi đúng vào lúc đường vòng có ích nhất cho cả nhóm (thúng chưa đánh dấu). Bù lại, người cầm Tí tự chọn nghe hết lời mạ hay bấm qua cho nhanh. Đó chính là câu hỏi của D27: việc riêng hay cả nhóm (trụ 2). Các cận thời gian (25–40 s, ≤ 100 s) **giữ nguyên số**, nhưng nay đo với bản 4 khung dài nhất ở nhịp tự sang (tính từ dữ liệu). Level-designer rút ngõ ngắn lại nếu cần, cũng là cách giảm đoạn đi bộ trống trong ngõ (review 16.5).
         - Bốn số (`fenceMeetHoldMs` và ba số trên) ở `night30.ts`, do T-035 #4b thêm cùng lúc với `sim:paths` (f), để phép đo dùng đúng số mà game dùng *(review 17.5, F3)*; T-047c chỉ đọc.
       - Hết cảnh:
       - `nho_gui_tin = true` nếu chưa có. **Không cần thư đã viết**: gặp tận mặt thì nói được. Tí đang giữ `letter_written` → thư rời túi (đưa cho mạ). Đã có `nho_gui_tin` từ buổi thăm → mạ nói câu khác, cờ không đổi.
       - Thúng **chưa đánh dấu** → đánh dấu ngay trên bản đồ Tab và trong thế giới, như giải xong W4. Dấu thúng là công khai (như W4).
       - Mạ rời ngõ. Mỗi ván một lần; lần sau bấm E không có gì.
       - Ghi nguồn `nho_gui_tin` (`buoi_tham` / `lo_rao`) cho màn "Sự thật" (T-048).
    5. **Giờ.** Lỗ rào chỉ tới được sau khi song đã nhấc (ô thoáng bít, D19), tức thường là sau 0:00. Gặp mạ trước 0:00 vẫn được (nhóm dũa xong trong pháo lẻ); mạ vẫn chỉ được chỗ thúng vì chỗ cột thúng đã hẹn trước (*"chú Chín dặn"*).
    6. **Báo động, hết giờ.** Báo động trước 0:00 → KT4 như D5, Tí ở đâu cũng vậy. Báo động từ 0:00 → công thức D5; Tí phải tự về kịp. 0:15 Tí còn ở ngõ chợ → tính như chưa lên thúng (bị bắt). Không thêm luật riêng.
    7. **AI.** AI Tí không tự đi. Với người theo, ô lỗ rào là `cut` (D21): người theo Tí về Chờ trước rào. *(Sửa theo review 16.5, nên sửa.)* Chỗ đó nằm giữa lối tuần hàng 32, nên bản đồ có **một ô bóng tối** (`shadowSpots`, T-004 §8.3) trong vòng 3 ô quanh ô đứng chui phía sân (T-036b #24). Luật Chờ có sẵn ("có ô bóng tối trong 3 ô thì vào đó") đưa người theo vào chỗ khuất, không cần luật mới.
    8. **Online: mạ chỉ dựng trên máy đang cầm Tí** *(sửa theo review 16.5, điều kiện D27-a; chọn phương án (a) của critic)*. Gặp mạ là chuyện riêng của người cầm Tí (trụ 2), và mạ đứng trong ngõ từ đầu đêm. Nếu mạ là một thực thể trong snapshot chung thì mục tiêu bí mật của Tí (GDD 4.3) lộ qua gói tin, lộ cả bằng mắt (từ sân trong hàng ≥ 30, khung 17 hàng của máy khác thấy ngõ), và phép thử T-047c #17 (j) chắc chắn trượt.
       - **Mạ không phải thực thể của trạng thái chung.** Mô phỏng chỉ giữ vị trí tĩnh từ dữ liệu (`FULL_FENCE_LANE.meetAt`, `meetStand`) và trạng thái `fenceMeet` (đã gặp chưa, nguồn `nho_gui_tin`). Hành động giữ E ở `meetStand` do mô phỏng xét như mọi tương tác.
       - **Snapshot:** `fenceMeet` chỉ nằm trong **gói riêng** gửi tới máy đang cầm Tí (bộ lọc gói riêng theo máy của T-045, loại "máy đang cầm nhân vật X"). Máy đó vẽ mạ khi `fenceMeet` chưa xong. *(Sửa theo review 17.3, F2.)* `fenceMeet` gồm: đã gặp chưa; nguồn `nho_gui_tin`; cảnh đang chạy hay không; biến thể (`alreadySent` / `letterSelfWritten` / `letter` / `noLetter`, có khung thúng hay không); chỉ số khung đang chiếu và số ms đã chiếu của khung đó. Người cầm Tí có thể là máy khách, nên thiếu các trường này thì máy đó không vẽ được cảnh.
       - *(Sửa theo review 17.3, F2.)* **Ba trường chung khác cũng phải giấu**, nếu không việc gặp mạ vẫn lộ dù mạ đã riêng:
         - `flags.nho_gui_tin`: chỉ gửi tới máy người cầm ban đầu Tí và máy đang cầm Tí, cho tới màn "Sự thật" (như `bep_khai` chỉ gửi tới chủ của nó). Áp cả khi cờ bật bằng buổi thăm. Bộ lọc này ở T-045 #12, vì đây là bí mật của thẻ Tí, không riêng gì lỗ rào.
         - Thư trong túi Tí (`letter` chưa viết / đã viết, `storyItems`): khi thư ở túi Tí, chỉ máy người cầm ban đầu Tí và máy đang cầm Tí thấy; máy khác thấy túi Tí không có mục thư (T-045 #12). Thư ở túi người khác thì vẫn công khai như mọi đồ.
         - Thao tác gặp mạ của Tí: từ lúc bắt đầu giữ E ở `meetStand` tới hết cảnh, máy không cầm Tí nhận Tí ở trạng thái đứng yên (`busyActionId` rỗng, `busyProgressMs = 0`, không cờ miễn phát hiện). Máy đang cầm Tí nhận trạng thái thật (T-047c). Bong bóng `motherIdle`, `motherLeave` (trên đầu mạ), bong bóng `tiNear` của Tí, cảnh, và câu sáo gặp mạ (T-055) cũng chỉ ở máy đó.
       - **Máy khác** thấy ngõ trống: đạo cụ tĩnh (sạp, lồng đèn) và âm nền ngõ chợ vẫn có, như mọi phần bản đồ. Họ chỉ thấy Tí chui qua rào nếu Tí ở trong khung camera, và thấy dấu thúng nếu thúng vừa được đánh dấu (dấu thúng công khai, như W4).
       - **Đổi người cầm Tí** (trả, mượn, rớt mạng): từ tick đổi, gói riêng `fenceMeet` chuyển sang máy mới; máy cũ thôi nhận và thôi vẽ mạ. Tí là AI (không ai cầm) → không máy nào vẽ mạ. Người mượn Tí thấy mạ: chấp nhận, vì họ đang nhìn thế giới bằng mắt Tí; thẻ bí mật vẫn chỉ ở người cầm ban đầu (GDD 4.3).
       - **Chơi đơn:** một máy, vẽ mạ bất kể đang cầm ai (không có ai để giấu).
       - Không chọn (b) "mạ hiện trên mọi máy, không bao giờ rời ngõ": vẫn lộ mục tiêu bí mật bằng mắt, và mất nhịp "mạ rời ngõ ra bến" của cảnh.
  - **Giá thời gian (đây là quyết định).** Lỗ rào nằm trên lối tuần của lính sân (vòng 26,4 s chạy dọc hàng 32) và gần lối Cai Hứa (hàng 30, từ 23:00). Đường vòng ở tốc nhanh nhất hợp lệ, tính cả chui 2 × 1 s, giữ E 2 s và cảnh bản 4 khung dài nhất ở nhịp tự sang (≈ 10 s với chữ hiện tại, ý 4), dài hơn đường thẳng sân → cửa xưởng **25–40 s** (T-036b #24, `sim:paths` (f)); chơi thường còn cộng thời gian chờ lính sân đi qua. Cửa sổ an toàn ở ô đứng chui đo với cả ba trường hợp lính thật: lính sân ở Cảnh giác 0, cộng Cai Hứa (ván không phục kích), cộng T1 (Cảnh giác 1) (T-036b #24, review 16.5). Đặt vào bảng D24 *(sửa theo review 17.4: câu cũ "Tí gần như chắc xuống bãi sau 0:05" nói quá)*: nhóm dũa trước 0:00 ít hơn khoảng 1 thanh thì Tí đi đường vòng gần như chắc xuống bãi sau 0:05 và gặp lính đổi gác; nhóm đã dũa ≥ 13 tràng (≥ 52 s) trong pháo lẻ thì Tí nghe hết cảnh vẫn xuống bãi trước giây 435 (chưa kể lúc chờ lính sân). Dũa sớm vì vậy cũng mua thời gian cho mạ. Theo tỷ giá D24, cảnh dài nhất tốn khoảng 1 tràng, bấm qua lấy lại gần 2 tràng. Giá này không phải thua chắc: ở trường hợp gắt nhất (dũa cùn chỉ trong pháo liền, song mở giây 456), Tí đi mái kèm đường vòng mất ≤ 100 s từ ngoài cửa sổ (T-036b #24), tức lên thúng trước giây 557, còn ≥ 28 s. Câu hỏi cho người cầm Tí: gặp mạ, hay giữ an toàn cho cả nhóm.
- **D28. Điện thoại làm máy khách online: cắt** (chủ dự án 2026-12-24; GDD §3.2, §5.9.1, §12, §13 M2 sửa đợt 11).
  - Bỏ cờ `enableMobileOnlineClient`. `LobbyScene` chặn thiết bị chỉ cảm ứng **không điều kiện**, cùng hàm nhận diện và cùng câu *"Bản điện thoại hiện chỉ chơi đơn."* (T-037 #3).
  - T-053 chỉ còn chơi đơn: bỏ nút Mic và nút Chữ, vì cả hai chỉ có nghĩa khi online (chơi đơn là Không mic, GDD 5.9.6). Giữ ping chạm 2 lần (dùng cho "Làm ngay").
  - T-050 không có phần điện thoại. Muốn làm sau v1 thì cần spec riêng: giọng trên di động, 4G/CGNAT, nút Mic chạm.

### 1.6. Dạy qua 3 ngày (review 14.9; bài học M1a "quá tải thông tin")

Mỗi cơ chế được giới thiệu **một lần**, đúng lúc người chơi cần nó lần đầu, bằng một dòng HUD 4–6 s (≤ 80 ký tự, `narrative-writer` soát chữ ở T-056) hoặc mũi tên. Không có trang hướng dẫn dồn. Dòng nhắc hiện **một lần mỗi ván**, tắt được trong cài đặt (M3). *(Sửa 2026-12-24.)* Chữ trong bảng nay là **chữ đã chốt** ở story §12.5 (`M2_HINTS`, T-056). Hai dòng mới của D26, D27 vẫn là ý của designer, T-056 #8 chốt. Lệch nhau thì story thắng.

| Ngày · giờ | Cơ chế giới thiệu | Cách dạy (dòng nhắc / mũi tên) | Việc cài |
|---|---|---|---|
| 27 · 5:30 | Điểm danh, khu hợp lệ, chỉ báo khu | Điểm danh dài 20 s. *"Kẻng là điểm danh. Đứng đúng chỗ, im lặng."* + mũi tên tới chỉ báo khu | T-040 |
| 27 · 6:00 | Đổi nhân vật, đẩy thùng (trạng thái kéo dài), chui | Mũi tên P1. *"Phím 1–4: đổi người. Mỗi người một tài."* | T-040 |
| 27 · P1, lần đầu người chơi cầm nhân vật khác Hai Lò, đứng ≤ 3 ô thùng, Hai Lò là AI và đứng ≤ 24 px thùng *(sửa theo review 15.5 #4)* | Ping "Làm ngay" | *"Chú Hai đứng sát thùng thì bấm Z vào thùng: chú đẩy liền."* (Nếu Hai Lò ở xa hơn 24 px thì chưa hiện; mũi tên P1 vẫn chỉ cách đổi người.) | T-040 |
| 27 · sáng | Ăn nói (chạm Q), rèn | Mũi tên P2. *"Thầy Khải: chạm Q để bắt chuyện, giữ chân lính."* | T-040 |
| 27 · 7:00 | Có tai mắt trong lao | Cảnh Ông Cả thì thầm (story §7.1.a) | T-040 |
| 27 · 11:00 | Hội ý: vòng 3 ô, phiếu kín, khuynh hướng AI | Màn H1 tự giải thích (câu hỏi, 15 s, khuynh hướng AI) | T-046 |
| 27 · giờ cơm | Trò chuyện, gắn bó | *"Đứng gần đồng đội, bấm E: Trò chuyện. Mỗi người một lần mỗi ngày."* | T-040 |
| 27 · 16:00 | Khám người, đồ cấm, chỗ giấu | *"17:00 khám người. Đồ cấm nên cất vào chỗ giấu."* + mũi tên tới viên gạch lỏng (chỉ khi có người đang mang đồ cấm) | T-040 |
| 27 · 18:30 | Gõ tường, bảng mã; vè (W1) | W2 dừng đồng hồ và là cổng (D22). Mũi tên tới góc gõ + *"Có tiếng gõ ở góc tường buồng nam. Lại nghe thử."* · 20:59 W2 chưa xong: *"Ông Cả còn đang gõ. Lại góc tường."* | T-040 |
| 28 · 5:30 | Nghi ngờ giảm mỗi sáng | Không dòng riêng (thanh Nghi ngờ tự hạ, người chơi thấy) | — |
| 28 · 9:00 | Buổi thăm, lượt 15 s | *"Buổi thăm: mỗi người một lượt, 15 giây ở song phòng thăm."* | T-041 |
| 28 · 10:00 | Văn phòng trống, Hai Lò đưa trà, nồi nước lá | *"10–11 giờ: văn phòng trống. Chú Hai đưa trà ở hành lang."* | T-041 |
| 28 · 12:00 | Giờ búa | *"Giờ búa 12–14 giờ: búa át tiếng nói. Rèn đồ cấm không bị bắt."* | T-041 |
| 28 · lần báo cáo đầu | Kẻ chỉ điểm báo cáo | Dòng có sẵn *"Bạn vừa làm Cảnh giác +1: bị báo cáo"* (không tên, D3) | T-045 |
| 28 · 19:00 | Luật im trước Cai Hứa | *"Cai Hứa đi dọc hàng. Gần hắn chỉ được thì thầm."* | T-046 |
| **28 · 21:00 (đêm đầu tiên trong game)** | Đêm tùy chọn, 60 s, rọi đèn, ô thoáng của Tí, Đợi để ngủ | *"Đêm chỉ dài 60 giây. Ra khỏi buồng là cấm. Bấm T để đi ngủ."* rồi *"Lính rọi đèn đầu đêm và gần sáng. Tí chui được ô thoáng, nhớ về kịp."* | T-042 |
| 28–29 · lần đầu mỗi ván người chơi cầm Út trong đêm (máy đó) *(D26)* | Đường B: mở cửa buồng nữ, leo mép mái | Ý: *"Út mở được cửa buồng nữ, leo mép mái tới cửa sổ buồng nam."* (T-056 #8 chốt). Hiện sau hai dòng đêm đầu, không chồng lên chúng | T-042 |
| 29 · 6:00 | Bánh tét trả về (W4) | *"Có đòn bánh tét gửi trả về cổng bếp. Chú Hai ra nhận."* (chỉ khi P5 xong) | T-043 |
| 29 · 21:00 | Bảng kế hoạch | Bảng tự mở một lần, có dòng dũa (D7) | T-043 |
| 30 · 21:00 | Dũa theo pháo, dũa đang ở đâu | *"Nghe diêm xòe thì dũa."* · dòng dũa (D7) | T-047b |
| 30 · 21:00 + 6 s | Thúng vào lúc 0:00, đổi gác 0:05 (D24) | *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."* | T-047b |
| 30 · lần đầu song mở (2 thanh đã nhấc) *(sửa theo review 15.5 #4)* | Phím R, AI Theo tự đi qua (D21) | *"R: gọi đồng đội theo. Họ tự qua cửa sổ, xuống dây, lên thúng."* | T-047b |
| 30 · giây 435 | Đổi gác (D24) | *"Đổi gác. Ca đầu năm xuống bãi lạch."* (dòng sự kiện, hiện mọi ván) | T-047b |
| 30 · hoạt cảnh ngày 30 *(D27)* | Lỗ rào có ở đâu | Một dòng hoạt cảnh (không phải HUD), chữ chốt `DAY30_MONTAGE_FENCE_LINE`: *"Lính khiêng đống củi góc sân đi nấu tất niên. Rào tre hở một khe."* | T-047b #1 |
| 30 · lần đầu mỗi ván một nhân vật đứng ≤ 3 ô lỗ rào đã mở *(D27)* | Lỗ rào, chỉ Tí qua | *"Rào tre hở một khe ra ngõ chợ. Chỉ Tí chui lọt."* (`M2_HINTS.night30FenceHole`) | T-047c #21 |
| 30 · lần đầu Hai Lò ở sau lưng lính | Vật ngã | Nút Q sáng, bong bóng *"Q: vật ngã. Lính sẽ bị thương."* | T-039 #5 |

**Cố ý không giải thích** (người chơi phải tự để ý hoặc tự hỏi nhau; màn "Sự thật" lật lại sau):
- 2 dấu hiệu ngày 29 (bát cá, lính đứng ở chân tường biển). Không mũi tên, không dòng nhắc (GDD 7.4).
- Ai là kẻ chỉ điểm; cách đọc manh mối 1, 2.
- Lựa chọn của Hai Lò lúc 17:30; ngăn dưới của Khải.
- Thanh Nghe lỏm (ẩn; chỉ có tiếng "xột xoạt").
- Vật ngã làm mất KT1: chỉ nói *"Lính sẽ bị thương"*, không nói tên kết thúc.
- Đường cổng phụ: chỉ hiện trên bảng kế hoạch 21:00 ngày 29 khi đủ đồ hoặc còn thiếu mảnh.
- *(D26)* Đối chất còn mở tới hết đêm 29, và Út dự được nếu đứng ở cửa sổ. Không dòng nhắc; người để ý nút vẫn còn sau 21:00 sẽ tự thấy.
- *(D27)* Mạ chỉ được chỗ thúng. Không dòng nhắc; thẻ bí mật của Tí đã gợi *"tự chui ra chợ"*.

### 1.7. Ngân sách giờ ngày 29 (review 14.9: phải cho thấy lần đầu không làm hết)

Ngày 29 chỉ có quyết định khi việc tùy chọn **tranh nhau** khung giờ. Bảng dưới ước "giây chú ý" của người chơi đơn. Ở mỗi lúc người chơi điều khiển một nhân vật; AI chỉ làm theo lịch, hoặc làm ngay khi được ping ≤ 24 px. Số thật đo ở T-059.

| Khung (giờ truyện) | Thời gian thực | Việc tranh nhau | Ước người thành thạo | Ước lần đầu |
|---|---|---|---|---|
| 6:00–10:00 lao động sáng | 112 s | W4: Hai Lò nhận bánh ở cổng bếp, bóc 2 s, giải đố (3 bậc gợi ý); dựng che cho P8 | 20 s | 60–100 s |
| **10:00–11:00** (thư ký vắng) | **28 s** | **P8:** Út mở ngăn tủ 8 s mỗi ngăn + đi từ xưởng (khả nghi) + che gác hành lang VP (nồi nước lá / huýt sáo) | 8 s mở + ≈ 14 s dựng = 22 s (biết ngăn dưới) | 24 s mở + ≈ 18 s = **42 s > 28 s** nếu Khải không nói ngăn dưới |
| **11:00–12:00 giờ cơm** | **45 s** | P10 bát khoai (giữ E 4 s) · dấu hiệu 1 (bát cá) · lấy dây phơi (P6, **bắt buộc cho đường mái**) · Trò chuyện Khải↔Tí (`day_chu`) · Trò chuyện với Hai Lò · tìm Bảy Thận cho P9 | ≈ 40 s | **≈ 55–65 s > 45 s** |
| 12:00–14:00 giờ búa | 56 s | R4 dây móc (Út 8 s, phải trong giờ búa); R1 làm lại dũa nếu bị tịch thu | 12 s | 20–30 s |
| **14:00–15:00** khám | **28 s** | Một người đi khám (với `tin_bac_si`: `ledger_2` + `medicine`); rời khu làm | 15 s | 25 s |
| 15:00–17:00 | 56 s | Cất đồ cấm trước khám 17:00; P8 lần 2 nếu có Khải Ăn nói thư ký (12 s mỗi lần, hồi 10 s) | 20 s | 40 s |
| **17:30–18:30 tắm giặt** | **26 s** | P9 trao thuốc cho Bảy Thận khi không lính khác thấy · dấu hiệu 2 (ping lính chân tường biển) · dây phơi (nếu chưa lấy; khi đó R4 phải rèn ngoài giờ búa, là việc cấm, GDD 5.3) | ≈ 20 s | **≈ 30–35 s > 26 s** |
| 19:00–21:00 tối | 51 s | Đối chất (≈ 30 s có lính đi ngang) · R5 giấy thông hành (Khải 8 s, việc cấm) · Trò chuyện · chuyền dũa cho Út trước giờ khóa | ≈ 45 s | **≈ 60 s > 51 s** |
| Đêm 29 | ≤ 60 s | Đường A lấy `ledger_2` (thuốc lấy đêm này không còn dùng cho P9) · *(D26)* đường B: Út nhận dũa qua song cửa sổ, hoặc đối chất có Út nếu tối chưa hỏi. Chơi đơn: hai đường tranh nhau 60 s (khung đường A giây 7–52, đường B giây 11–56). Ban đêm không lấy được dây phơi, không tới được lò rèn (D26 ý 2b), nên đêm 28–29 không thay được giờ cơm 29 | 31–35 s (A) + ≈ 19 s (B) | 45 s+ (D15) |

**Kết luận:** người thành thạo (biết ngăn dưới, biết dấu hiệu, đã làm P8 từ ngày 28) làm hết được. Đó là đường KT1, đúng ý. Người chơi lần đầu thiếu giờ ở **4 khung** (10–11, giờ cơm, tắm giặt, tối), nên phải chọn: Sổ Chạp phần 3 hay giấy thông hành, Trò chuyện với Hai Lò hay `day_chu`, để ý bát cá hay lấy dây phơi.
*(Sửa theo review 15.1; bản trước ghi sai rằng "P6 không thiếu giờ vì R4 có giờ búa riêng".)* **Câu đố bắt buộc P6 cũng nằm trong khung chật nhất.**
- Dây phơi chỉ lấy được ở giờ cơm hoặc 17:30–18:30 ngày 29.
- R4 chỉ an toàn trong giờ búa 12:00–14:00; ngoài giờ búa, rèn đồ cấm là việc cấm (GDD 5.3).
- Vậy trên thực tế dây phơi phải lấy ở **giờ cơm 29** (cần 55–65 s, chỉ có 45 s). Lỡ thì còn đường tắm giặt cộng rèn ngoài giờ búa, rủi ro bắt quả tang.
- Người chơi lần đầu có thể mất đường mái vì chỗ này. T-059 #3 đếm số người chơi lần đầu **chưa có `grapple` lúc 21:00 ngày 29**.

**Đòn bẩy nếu T-059 thấy lần đầu vẫn làm hết** (tức ngày 29 không có quyết định), thử theo thứ tự, chỉ đổi dữ liệu, không thêm việc: (1) bát khoai P10 chỉ còn ở giờ cơm 29 (bỏ giờ cơm 28); (2) rút giờ cơm ngày 29 qua `secPerHour` (phải báo critic, vì ngày đó lệch 485 s). **Nếu thấy quá chật**, tức ≥ 1/3 số lượt lần đầu chưa có `grapple` lúc 21:00 ngày 29: cho lấy dây phơi từ ngày 28 (đổi cột "Ngày sớm nhất" của P6 ở GDD 5.5, qua critic). Không cắt câu đố bắt buộc.

---

## 2. Hiện trạng code M2 của Gemini so với GDD

Ký hiệu cột "Đúng GDD?": **Đúng (chạy)** / **Sai (chạy)** = đã chạy thử trong kiểm toán 2026-12-08. **Sai (đọc)** = tôi đọc code ngày 2026-12-23, chưa chạy. **Chưa kiểm** = không ai xác minh. Mọi dòng "đọc" phải được QA xác nhận ở việc tương ứng trước khi sửa.

| # | Tính năng | Có code? | Đúng GDD? | Bằng chứng / ghi chú | Việc |
|---|---|---|---|---|---|
| 1 | Bản `full` chạy liền 27 → hết đêm 30 không treo | Có | Đúng (chạy) | audit `idleFull`, ra KT4 | T-038 |
| 2 | Ngày 485 s; ngày 27 không có đêm; đêm 28–29 ≤ 60 s; hoạt cảnh 40 s | Có | Đúng (chạy) | audit §M2 | T-038 |
| 3 | Hai Lò hợp lệ ở hành lang VP 10–11 chỉ ngày 28–29 (E4) | Có | Sai (đọc) | `zones.ts:141–147` không xét ngày | T-038 |
| 4 | Đầu đêm 28–29 AI về Chờ (R1) | Một phần | Sai (đọc) | Chỉ đêm 30 đặt `wait` (`night30Full.ts:121–124`) | T-038 |
| 5 | Sáng: Nghi ngờ −25 (Khải −15), Nghe lỏm −10 | Có | Chưa kiểm | `m2Features.ts:31–40` khớp khi đọc | T-038 |
| 6 | Sáng: Cảnh giác −1 nếu hôm trước không tăng; Hai Lò Im lặng +30 sáng 29 | Không thấy | Chưa kiểm | Không có trong `onNewDayStartFull` | T-038 |
| 7 | Rọi đèn buồng ban đêm | Một phần | Sai (đọc) | Cứ 20 s xét mọi nhân vật. Không có lính tới cửa, không 3000 ms. Chỉ phạt khi đang làm việc hoặc đang chui ngoài buồng (`m2Features.ts:112–129`) | T-038 |
| 8 | Mốc Đợi theo ngày | Có | Chưa kiểm | | T-038 |
| 9 | Bản đồ `full` 80×39 | Có | Đúng (chạy) sau T-033 | L1, L2, L4 đã sửa; kiểm bằng `docs/qa/evidence/T-033/pathcheck.ts`. Level-designer sửa thêm: đèn pha đặt trên ô tường (không bao giờ thấy ai); khóa buồng hết hạn lúc 24:00 trong khi đêm chạy tới 4:30; ô thoáng mở ở đêm 30 | T-033 |
| 10 | E3: tới thúng > 60 s | — | **Bỏ** | Đo thật: nhỏ nhất 12,9 s, cả nhóm qua mái ≈ 26 s. Thay bằng D5 | T-036b, T-047 |
| 11 | 6 điểm W4: ≥ 4 phi lao, ≥ 3 cụt ngọn | Có 6 điểm | Sai (đọc) | Chỉ 1 phi lao (`levelsFull.ts:425–432`). Nhãn khác `W4_STORY.spotLabels` | T-036a |
| 12 | 3 chỗ giấu giả, lính lục bằng hoạt cảnh | Một phần | Sai (đọc) | Chỉ có tên chỗ (`levelsFull.ts:434–438`); "lục" chỉ là một dòng log | T-036a, T-041 |
| 13 | Cửa phòng thăm chỉ mở ngày 28 | Một phần | Sai (đọc) | `FULL_TILE_SCHEDULE` không có ngày, nên mở 9–10 **mọi ngày** | T-036a |
| 14 | Vùng che bếp đỏ lửa | Không | — | `levelsFull.ts:92–93` chỉ có lò rèn và nhà ăn | T-036a, T-051 |
| 15 | Lính tăng cường T1/T2 đổi tuyến mỗi giai đoạn (bản full) | Có dữ liệu | Chưa kiểm | `onEnterPhase` chỉ đổi tuyến khi `isM1` (`interact.ts:422`) | T-036a, T-038 |
| 16 | Đối thủ theo ngày (6.2) | Có | Chưa kiểm | Số lượng ở `FULL_TIMED_GUARDS` khớp 6.2 khi đọc | T-036a, T-036b |
| 17 | Khải Ăn nói | Một phần | Sai (đọc) | Tầm 28 px (GDD 24). Không nhả khi Khải rời > 32 px. Không miễn "khả nghi" cho Khải (`m2Features.ts:284–299`) | T-039 |
| 18 | Khải Giải thích giúp | Có | Chưa kiểm | Khớp khi đọc (`m2Features.ts:336–349`) | T-039 |
| 19 | Khải Đọc & viết (5000 / 5000 / 8000 ms) | Một phần | Sai (đọc) | Xong ngay lập tức. R5 không phải việc cấm (`m2Features.ts:351–388`) | T-039 |
| 20 | Khải Gợi ý ≤ 48 px | ? | Chưa kiểm | | T-039 |
| 21 | Thuyết phục (ngưỡng 50) | Có | Chưa kiểm | `m2Features.ts:172` | T-046 |
| 22 | Vật ngã | Một phần | Sai (đọc) | 8 s thay vì 30 s. 28 px mọi hướng thay vì ≤ 16 px sau lưng. **Không bật** `co_nguoi_bi_thuong` (`m2Features.ts:315–333`) | T-039 |
| 23 | Cờ `co_nguoi_bi_thuong` | Có | Sai (đọc) | Bị bắt ở đêm 30 lại bật cờ này (`interact.ts:322–324`) | T-039 |
| 24 | P1, P2 trên bản đồ `full` | Có (dùng chung code M1) | Chưa kiểm | | T-040 |
| 25 | W1 | Một phần | Sai (đọc) | Viên gạch đúng và tọa độ tường viết cứng (`m2Features.ts:401–403`) | T-040 |
| 26 | W2, Dạy gõ Hai Lò, Ông Cả 7:00 / 14:00 ngày 27 | ? | Chưa kiểm | | T-040 |
| 27 | P3, P4 | Có | Đúng ở M1 (chạy); full chưa kiểm | audit `p3Periph` | T-041 |
| 28 | P5 đủ chuỗi (Khải soạn thư) | Một phần | Sai (đọc) | Soạn xong ngay lập tức | T-039, T-041 |
| 29 | Thư cho mạ ở buổi thăm (E2) | Một phần | Sai (đọc) | `visit_give` không nằm trong `FORBIDDEN_ACTIONS` (`suspicion.ts:49–59`), nên không bao giờ bị bắt quả tang | T-041 |
| 30 | Bẫy tin giả | Một phần | Sai (đọc) | Không có 4000 ms. Tầm 36 px. Không chặn sau 19:00 ngày 28 (`m2Features.ts:390–396`) | T-041 |
| 31 | Dạy gõ Út (ngày 28) | ? | Chưa kiểm | | T-041 |
| 32 | Giờ khám trạm xá | Một phần | Sai (đọc) | Dịch chuyển nhân vật. Không giới hạn 1 người/ngày (`m2Features.ts:502–519`) | T-042 |
| 33 | Đường A ban đêm, P7 (a), tủ thuốc | Có điểm tương tác | Chưa kiểm | | T-042 |
| 34 | P9 trao thuốc cho Bảy Thận | Một phần | Sai (đọc) | Không xét lính khác thấy. Không chặn sau 21:00 ngày 29. Tầm 48 px (`m2Features.ts:467–485`) | T-042 |
| 35 | Dự phòng P5 qua Bảy Thận → W4 lúc 21:00 | Có | Chưa kiểm | | T-042 |
| 36 | W4 | Có | Chưa kiểm | | T-043 |
| 37 | P6, P8, P10 | Một phần | Chưa kiểm | R4 ở `interact.ts:972`; R5 xem dòng 19 | T-043 |
| 38 | Dấu hiệu 1–2 | Một phần | Sai (đọc) | **Tự bật theo giờ**, không cần tương tác hay ping (`m2Features.ts:94–104`) | T-043 |
| 39 | Đối chất | Một phần | Sai (đọc) | Không xét Hai Lò ở buồng nam. Không có lính đi ngang mỗi 20 s. Chơi đơn cho người chơi chọn thay AI (`m2Features.ts:428–465`) | T-043 |
| 40 | Chọn `chi_diem_id` theo seed | Có | Đúng (chạy) | 3 seed ra 3 người | T-045 |
| 41 | Giấu kẻ thật khỏi máy khách | Một phần | Sai (đọc) | Bộ lọc chỉ chặn chuỗi "Tư Kéo" (`snapshot.ts:209, 222`), nên lộ khi kẻ thật là 2 người kia. Log báo cáo nêu tên (`storyEvents.ts:668`) | T-045 |
| 42 | Manh mối 2 và câu Ông Cả theo kẻ thật | Không | Sai (đọc) | W3 luôn phát nhịp và lời của Tư Kéo (`storyEvents.ts:267–280`, `puzzles.ts:54–55`) | T-044, T-045 |
| 43 | Dữ liệu 3 nghi phạm | Có | Sai (đọc) | Nhịp cũ (`storyFull.ts:23, 35, 47`). Manh mối 1, động cơ, nghề của Đồ Lương và Năm Cười lệch story §4. Hai bản manh mối 1 khác nhau (`puzzles.ts:233–237`) | T-044 |
| 44 | Báo cáo 20 s và chặn | Có (từ M1) | Sai (đọc) | Câu viết cứng "Tư Kéo" (`storyEvents.ts:695, 705`) | T-045 |
| 45 | Nghe lỏm, "xột xoạt" | Có (từ M1) | Một phần | Chỉ là dòng log, chưa có hoạt cảnh cho cả 3 nghi phạm | T-045, T-054 |
| 46 | Câu đố hầm trả manh mối còn thiếu | Có | Chưa kiểm | `m2Features.ts:521–539` | T-045 |
| 47 | Út nhận ra | Có | Sai (đọc) | Dòng ghi vào log chung, nên máy khác thấy (`storyEvents.ts:595`) | T-045 |
| 48 | H1 | Một phần | Sai (đọc) | Không có vòng 3 ô và 20 s chờ. Người dẫn luôn là `mainActor` (sai khi online). Phá hòa dùng `nextRandom` thay vì `rng(seed,'tie',…)` | T-046 |
| 49 | H3 đủ 3 phương án | Có | Chưa kiểm | Hậu quả bản full (biệt giam sáng 29) chưa ai xác minh | T-046 |
| 50 | H5 | Có | Chưa kiểm | `night30Full.ts:312–328` | T-046 |
| 51 | 17 tràng lẻ, Lặng, pháo liền, pháo thưa | Có | Đúng (chạy) | audit `maskFull` | T-047 |
| 52 | Song 2 thanh, nhấc song | Có | Sai (đọc) | Ai có `file` cũng nhấc được (`night30Full.ts:479`); GDD: chỉ Hai Lò | T-047 |
| 53 | Báo động | Một phần | Sai (đọc) | Chỉ nhánh dũa gây báo động. Đèn pha đẩy Cảnh giác lên 2 thì không | T-047 |
| 54 | Đuổi và bắt ở đêm 30 | Một phần | Sai (đọc) | Bị thấy là bị bắt ngay (`interact.ts:322`) | T-047 |
| 55 | Đèn pha | Có | Chưa kiểm | | T-047 |
| 56 | Cai Hứa, phục kích | Có | Chưa kiểm | Lộ trình kẹt 33 lần (L4) | T-047 |
| 57 | KT5 | Có | Đúng một phần (chạy) | Đạt qua dây móc (audit11), nhưng xét bằng tọa độ viết cứng (`night30Full.ts:362–367`) | T-047, T-048 |
| 58 | Tự chuyển dũa cho Út | Có | Sai so với bản đầy đủ | Dùng lại lưới an toàn của M1 (`interact.ts:1647`). Xem D7 | T-047 |
| 59 | Người đã lên thúng | Có | Sai (chạy) | Vẫn còn trên bản đồ, bấm E lại được (L9) | T-047 |
| 60 | Hàm xếp kết thúc | Có | Chưa kiểm bằng chơi | Thứ tự đúng khi gán trạng thái. KT1 chưa ai đạt được bằng chơi (L1) | T-048, T-058 |
| 61 | "Sự thật" đầy đủ | Một phần | Chưa kiểm | `m3Modals.ts` | T-048 |
| 62 | Lưu/tải qua các ngày | Có (M3 nháp) | Chưa kiểm cho `full` | L5 đã sửa cho M1 ở T-020/T-028 | T-049 |
| 63 | Online 3–4 người | Không có bằng chứng | — | `net:test` chỉ có 2 người. Giọng giữa hai khách chưa có (T-029) | T-050 |
| 64 | Giọng M2: pháo thưa | Có | Chưa kiểm | `zones.ts:238–239` | T-051 |
| 65 | Giọng M2: cửa gỗ, tai Cai Hứa và nghi phạm | Có dữ liệu | Chưa kiểm | `voice.ts:46, 53` | T-051 |
| 66 | Chữ nói, 8 câu nhanh, chỉ báo trực quan, preset chữ, đề nghị Không mic, lò rèn phòng chờ | Chưa thấy | — | | T-052 |
| 67 | Điện thoại chơi đơn | Không | — | Không có điều khiển cảm ứng nào | T-053 |
| 68 | `FEATURE_FLAGS` | Có hằng số | Sai | Không chỗ nào đọc. *(2026-12-24)* Phải còn đúng 2 cờ, mặc định `true`; bỏ `enableMobileOnlineClient` (§1.3) | T-037 |
| 69 | 8 ca sim `M2-01…08` | Có | Không tính | Gán thẳng kết quả; mã khác spec cũ | T-035 |
| 70 | Replay vàng M2 | Không | — | | T-058 |
| 71 | `suspectReport` trong snapshot | Có | Sai (đọc, critic) | `snapshot.ts:375` gửi cả `suspectId` của **kẻ thật** tới **mọi máy**, không cần thấy hắn. Một lần báo cáo là lộ danh tính qua dữ liệu | T-045 |
| 72 | Phiếu Hội ý trong lúc bàn | Có (từ M1) | Sai (đọc, critic) | `snapshot.ts:365` gửi nguyên `h3State` (`votes`, `accusedSuspect`); `:412–413` gửi `h1State`, `h5State` (`votes`) **trước khi lật**. Trái GDD 5.7 "chọn kín". Chỉ lộ qua devtools, không chặn T-012 | T-045 |
| 73 | Thanh Nghe lỏm trong snapshot | Có (từ M1) | Sai (đọc, critic) | `snapshot.ts:350` gửi `eavesdropMeter` (thanh ẩn) tới mọi máy; không lộ tên | T-045 |
| 74 | `stage_save` gửi mọi máy | Có | Biết trước | Chứa mọi bí mật (GDD 5.9.2, 10). Để T-027 (sau M2) | T-045, T-050 ghi giới hạn |
| 75 | Bảy Thận đêm 30 | Có | Sai (chạy, level-designer) | Lộ trình 1 điểm làm hướng nhìn rung ±25° mỗi tick (`stealth.ts:1133`); bắt người kể cả khi có `giup_bay_than`. Đang tạm giấu ông trong chòi `C` (31,8) | T-047 (D23), T-036b |
| 76 | Út mở khóa cửa buồng nam ở đêm 30 | Có | Sai (đọc, level-designer) | `interact.ts:641` chỉ loại trừ (66,21), (45,13), (30,8), nên Út mở được (9,21) và bỏ qua dũa | T-047 (D19) |
| 77 | Ô thoáng buồng nam đêm 30 | Có | Đúng tạm (level-designer) | Đang bít nhờ đêm 30 thay toàn bộ `tileOverrides`. Phải viết thành luật rõ trong `enterNight30Full` và ẩn "[E] Chui" | T-047 (D19) |
| 78 | AI qua cửa sổ, xuống dây, lên thúng | Không | — | Chơi đơn: AI không tự làm, nên KT1 bắt đổi nhân vật 4 lần | T-047 (D21) |
| 79 | Ký tự ô mới `Y` (gốc cây), `C` (chòi gác) | Có (T-033) | Khung tạm | Cần art (T-054) và bảng ký tự ô ở `TECH.md` §7 (T-035 #10) | T-035, T-054 |

---

## 3. Danh sách việc

### 3.0. Bảng tóm tắt

| Mã | Việc | Phụ trách | Phụ thuộc | Cỡ |
|---|---|---|---|---|
| T-033 | Sửa bản đồ `full`: L1, L2, L4 **(xong 2026-12-23)** | level-designer | — | M |
| T-034 | Duyệt spec M2 này (**Đạt có điều kiện**, review §14, §15, §16; cổng đã mở; 5 điều kiện của §16 đã sửa ở Phụ lục B.6, chờ đọc lại cỡ XS) | design-critic | — | S |
| T-035 | Hạ tầng kiểm thử M2 + tách `m2Features.ts` (#4 `sim:paths` làm **đầu tiên**). *Mở lại phần nhỏ 2026-12-24:* #4 (e)(f), #11 `pathcheck.ts` | tech-lead | — (#4 (e)(f) cần T-036b #23, #24) | M |
| T-036a | Bản đồ theo GDD 7.1: mọi chỗ luật cần, trừ đêm 30 | level-designer (+ pixel-artist) | T-033, T-035 | M |
| T-036b | Bản đồ đêm 30: K4, lính đêm 30, ngưỡng ra, cận trên đường thoát; **mép mái `^` và dữ liệu đường B (gồm cửa xưởng, nhà ăn đóng ban đêm 28–29, khung giờ dây phơi); lỗ rào, ngõ chợ, ô bóng tối cạnh rào** (D26, D27) | level-designer | T-033, T-035 #4 | **M** (trước là S) |
| T-037 | Hai cờ (đường B, lỗ rào) **bật** mặc định, có công tắc khẩn; chặn online trên thiết bị chỉ cảm ứng (không điều kiện, D28) | gameplay-programmer | T-034 | XS |
| T-038 | Lịch 3 ngày và luật theo ngày (E4, R1, đêm 28–29, rọi đèn, buổi sáng) | gameplay-programmer | T-033, T-034, T-035 | M |
| T-039 | Kỹ năng Khải, Vật ngã, cờ bị thương | gameplay-programmer | T-034, T-035 | M |
| T-040 | Ngày 27: mở đầu, P1, P2, W1, W2 (dừng đồng hồ), Dạy gõ, Ông Cả, dòng nhắc ngày 27 | gameplay-programmer | T-036a, T-038 | M |
| T-041 | Ngày 28 bản đầy đủ: P3, P4, P5, thư (E2), Dạy gõ Út, bẫy tin giả, khám 19:00 | gameplay-programmer | T-038, T-039 | M |
| T-042 | Trạm xá, đêm 28–29 (đường A, **đường B** D26), Bảy Thận, P7, P9, dự phòng P5 | gameplay-programmer | T-036a, T-036b #23, T-038 (`full/day.ts`), T-041, **T-047a** (Leo, ô `^`) | M |
| T-043 | Ngày 29: W4, P6, P8, P10, dấu hiệu, đối chất (**mở tới hết đêm 29, có Út**, D26), bảng kế hoạch 21:00 | gameplay-programmer | T-041, T-042, **T-046** (cùng `m2Panels.ts`) | L |
| T-044 | Dữ liệu 3 nghi phạm, nhịp bước (D1), câu Ông Cả (**lời và dữ liệu xong 2026-12-23**) | narrative-writer + game-designer + sound-designer | T-034 | S |
| T-045 | Kẻ chỉ điểm xoay vòng (code + nối dây T-044 + giữ bí mật) | gameplay-programmer (+ tech-lead) | T-044, T-038 | M |
| T-046 | Hội ý H1, H3, H5 đầy đủ | gameplay-programmer | T-045 | M |
| T-047a | **Ô `^`, hành động Leo, hàm dựng ô dành sẵn** (D26; làm sớm, luồng A) | gameplay-programmer | T-036b #22, #23, T-037 #1 (cờ) | S |
| T-047b | **Đêm 30 lõi** (pháo, thúng 0:00, đổi gác, báo động, đèn pha, Cai Hứa, hai đường ra, phục kích, AI Theo D21, gọi hàm dựng ô trong `enterNight30Full`) | gameplay-programmer | T-036b #1–#17, #21, T-039, T-045, T-047a | L |
| T-047c | **Lỗ rào và gặp mạ** (D27; mạ chỉ trên máy cầm Tí) | gameplay-programmer (+ tech-lead phần gói riêng) | T-047b, T-036b #24, T-035 #4b (hằng số `fenceMeet*`), T-045 #2, #12 (gói riêng, giấu `nho_gui_tin`), T-056 #8 (chữ, xong) | M |
| T-048 | Kết thúc và "Sự thật" đầy đủ | gameplay-programmer + narrative-writer | T-046, T-047b | M |
| T-049 | Điểm lưu giai đoạn qua các ngày | gameplay-programmer + tech-lead | T-038, T-047b | M |
| T-050 | Online 3–4 người | tech-lead + gameplay-programmer | T-029, T-032, T-045, T-046, T-049, T-047c (cho ca mạ ở #2; bỏ ca đó nếu cờ lỗ rào tắt) | L |
| T-051 | Giọng M2: luật mô phỏng | gameplay-programmer | T-036a, **T-047b** (cùng `stealth.ts`, `engine.ts`, `zones.ts`) | M |
| T-052 | Kênh chữ và tiếp cận M2 (giao diện) | gameplay-programmer (+ narrative-writer, level-designer) | T-051, **kết quả T-012 đợt 2** | M |
| T-053 | Điện thoại **chỉ** chơi đơn (vế online đã cắt, D28; **trượt sang M3 đầu tiên** nếu chậm) | gameplay-programmer + tech-lead (+ pixel-artist) | T-040 | L |
| T-054 | Art M2 (phần D26, D27 ở #7: thêm khoảng một việc M trong tổng L) | pixel-artist | T-036a (K1–K3), T-036b (K4), T-044 | L |
| T-055 | Âm thanh M2 | sound-designer | T-044 | M |
| T-056 | Lời thoại và chữ M2 | narrative-writer | T-034 | M |
| T-057 | Cân bằng E1: đòn bẩy thành dữ liệu + bảng liệt kê tất định nhánh KT5 | game-designer + tech-lead | T-043, T-046, T-048 | S |
| T-058 | Replay vàng 5 kết thúc + chống kẹt, bằng input thật; ca từ điểm lưu cho đường B, lỗ rào (#9) | qa-tester (+ tech-lead) | T-033 → T-048 (5 replay không cần T-047c); #9 (a), (c) cần T-042, T-043; #4 (d2), #8 (d)–(f), #9 (b) cần T-047c | L |
| T-059 | QA tổng M2 | qa-tester | mọi việc trên | L |
| T-060 | Critic chấm M2 | design-critic | T-059 | M |
| T-066 | AI "Theo lịch" ban ngày: đi trạm, làm việc, phím R ba bước (thêm 2026-12-24 theo QA T-038; chỉ bản `full`) | gameplay-programmer (+ level-designer, pixel-artist) | T-038 (gồm #14), T-036a, T-035 #3 | M |

Việc ngoài danh sách nhưng là điều kiện: **T-029** (lưới giọng khách–khách, `todo`) và **T-032** (bộ đệm gõ theo từng người chơi, `todo`) phải xong trước T-050. **T-012** không chặn kỹ thuật, nhưng chặn quyết định (xem §4.3).

---

### T-033 — Sửa bản đồ `full`: L1, L2, L4 (xong 2026-12-23)
- **Mục tiêu:** đêm 30 có đường thoát đúng thiết kế cho cả 4 người, và không có đường tắt bỏ qua dây móc hay phục kích. Lính đi tuần không xuyên tường.
- **Phụ trách:** level-designer · **Phụ thuộc:** — · **Cỡ:** M
- **Trạng thái:** Producer báo xong: `npm run build` và `npm test` qua; `docs/qa/evidence/T-033/pathcheck.ts` chạy được; `docs/levels/k1-k4.md` viết lại. Các phát hiện cần code đã chuyển vào T-047 (D19, D21, D23), T-039 #6, T-036b, T-054 và T-035 #10. QA kiểm lại #1–#5 trong T-059 #2.
- **File:** `src/data/levelsFull.ts`, `docs/levels/k1-k4.md`
- **Tiêu chí:**
  1. [TĐ] **L1.** Sau khi 2 thanh song cửa sổ buồng nam đã nhấc, tìm đường trên lưới va chạm (hitbox chân 10×6) từ trong buồng nam phải ra được tới cửa xưởng cho **Hai Lò và Khải** (không chui, không leo). Đường chỉ được qua cửa nếu thao tác mở cửa đó nằm trong danh sách thao tác đêm 30 (GDD 6.3).
  2. [TĐ] **L2.** Khi chưa gắn dây móc và cổng phụ đóng, **không có** đường đi bộ từ mái xưởng hoặc tường biển xuống bãi lạch. Tí đi một mình, chui mọi ô thoáng, cũng không tới được bãi lạch nếu không qua dây móc hoặc cổng phụ. Ô `(45,8)` không còn là cửa mở.
  3. [TĐ] **L4.** Mọi điểm lộ trình nằm trên ô đi được. Mọi gác đứng đứng trên ô đi được (hiện Bảy Thận đặt trong tường ở `(31,8)`). Chạy yên trọn ván `full` với seed 1, 2, 3 cho **0 lần kẹt** ở mọi lính (bộ đếm của T-035; trước khi T-035 xong thì dùng script kiểm toán `audit8/9`).
  4. [TĐ] Bản đồ `m1` không đổi; 4 replay vàng M1 giữ hash.
  5. [NG] `docs/levels/k1-k4.md` có ảnh toàn cảnh, đánh dấu đường mái, đường cổng phụ và vị trí đầu đêm 30 của từng nhân vật.

### T-034 — Duyệt spec M2 này (cổng)
- **Phụ trách:** design-critic · **Phụ thuộc:** — · **Cỡ:** S
- **Tiêu chí:** bản chấm ở `studio/reviews/gdd-vuot-nguc-giao-thua.md` **§14** (Producer yêu cầu viết ở đó), kết luận Đạt / Đạt có điều kiện / Không đạt; có chấm riêng các quyết định D1–D17 và bảng §2. Designer sửa tới khi Đạt. Người viết spec không tự duyệt.
- **Trạng thái:** Đạt có điều kiện ba lần. Lần 1 (§14): designer đã sửa #1–#9 (Phụ lục B.1). Lần 2 (§15): cổng mở cho mọi việc theo sóng; designer đã sửa C1 và 15.5 #1–#8 (Phụ lục B.4). Lần 3 (§16, 2026-12-24): designer đã sửa D21, D26-a, D26-b, D27-a, P-a và các mục nên sửa, tách T-047 (Phụ lục B.6). Critic đọc lại các dòng đã đổi, cỡ XS.

### T-035 — Hạ tầng kiểm thử M2 và tách `m2Features.ts`
- **Mục tiêu:** QA có công cụ chứng minh "chơi được" bằng input thật. Nhiều việc code có thể làm song song mà không đè lên cùng một file.
- **Phụ trách:** tech-lead · **Phụ thuộc:** — · **Cỡ:** M
- **File:** `src/sim/runSimTests.ts` (khung), `src/sim/tests/` (mới), `scripts/`, `src/sim/m2Features.ts` → `src/sim/full/*.ts`, `docs/TECH.md` §8.3, *(review 17.5)* `src/data/night30.ts` (chỉ bốn hằng số `fenceMeet*` của #4b)
- **Tiêu chí:**
  1. [TĐ] `sim:test` tự phát lại **mọi** `docs/qa/replays/*.json` (M1 và M2), so hash, và so trường `expect` trong file (ví dụ `{ "endingId": "KT1", "flags": { "chi_diem_lo": true } }`).
  2. [TĐ] File replay có lệnh `debug` → `sim:test` báo lỗi, nêu rõ file và tick.
  3. [TĐ] Có hàm trợ giúp `walkTo(actor, tile)` chỉ sinh **lệnh di chuyển** theo đường tìm trên lưới va chạm (không dịch chuyển), để QA viết kịch bản lời giải. Mọi lệnh `walkTo` sinh ra phải qua được `validateGuestCommand` (cùng bộ kiểm với máy khách, T-018), để chắc đó là thứ bàn phím sinh ra được. Có ca kiểm điều này.
  4. [TĐ] **Làm đầu tiên.** `npm run sim:paths` (nâng cấp từ `docs/qa/evidence/T-033/pathcheck.ts`) in: (a) bảng **cận trên** đường thoát theo D5: 4 nhân vật × 2 đường, đo từ ô ngoài cửa sổ buồng nam (song đã nhấc), kèm danh sách thao tác đã cộng; (b) đường A khứ hồi của Tí (D15); (c) Út từ buồng nữ tới ngoài cửa sổ (tham khảo; *2026-12-24:* in cả đường qua sân và đường qua mép mái `^`); (d) các kiểm liên thông đêm 30 mà `pathcheck.ts` đã có. Thoát ≠ 0 nếu (a) có giá trị > 60 s hoặc (b) > 38 s.
     - **#4b (thêm 2026-12-24, quyết định chủ dự án; làm khi T-036b #23, #24 có dữ liệu):**
       - *(Sửa theo review 17.5, F3.)* **Thêm bốn hằng số** vào `src/data/night30.ts`: `fenceMeetHoldMs = 2000`, `fenceMeetMsPerChar = 60`, `fenceMeetFrameMinMs = 1500`, `fenceMeetAdvanceMinMs = 800` (D27 ý 4). `sim:paths` (f) và T-047c cùng đọc các số này. Lý do: trước đây số do T-047c thêm, mà T-047c chờ T-036b #24, còn T-036b #24 phải đo bằng các số đó; vòng lặp này khiến `sim:paths` vẫn báo ĐẠT với cảnh 6 s cũ.
       - (e) **Đường B khứ hồi** của Út (D26): từ chỗ nằm buồng nữ → mở khóa (9,24) 8000 ms → hành lang → leo `^` 1500 ms → ngoài cửa sổ buồng nam → về chỗ nằm (leo 1500 ms). Đo ở **đi thường** 64 px/s (không chạy, vì chạy là N2). In thêm "thời gian ở cửa sổ còn lại" = 45 s − khứ hồi *(sửa theo review 16.4: khung 11 → 56)*.
       - (f) **Đường vòng lỗ rào** của Tí (D27): đường (20,20) → ô đứng chui → chui 1000 ms → mạ (giữ E 2000 ms + cảnh) → chui về 1000 ms → cửa xưởng (40,18), trừ đi đường thẳng (20,20) → (40,18), ở tốc nhanh nhất hợp lệ của D5. *(2026-12-24, D27 ý 4.)* Thời lượng cảnh tính từ dữ liệu: bản 4 khung dài nhất của `FENCE_HOLE_STORY.scene` ở nhịp tự sang (`max(fenceMeetFrameMinMs, ký tự × fenceMeetMsPerChar)` mỗi khung); in thêm con số khi bấm qua nhanh nhất (tham khảo, không có ngưỡng). In thêm: tổng "Tí đi mái kèm đường vòng" từ ô ngoài cửa sổ tới lúc lên thúng (người khác đã móc dây); phép kiểm **ngõ cụt** (từ ngõ chợ chỉ ra được qua ô lỗ rào); và **cửa sổ an toàn** ở ô đứng chui phía sân, cho ba trường hợp *(sửa theo review 16.5)*:
         - (f1) lính sân `R_dem30_k1_san`, Cảnh giác 0;
         - (f2) lính sân + Cai Hứa `R_dem30_caihua` (ván không phục kích, có mặt từ giây 240);
         - (f3) lính sân + T1 `R_T1_dem30` (Cảnh giác 1);
         - (f4) cả ba cùng lúc: chỉ in, không có ngưỡng.

         Cách đo: mô phỏng lính theo lộ trình, không người chơi, giây đêm 240 → 585. Cửa sổ an toàn = khoảng liên tục mà **mọi** lính của trường hợp đó ở ngoài 48 px ô đứng chui. In khoảng ngắn nhất trong số "khoảng dài nhất của mỗi đoạn 40 s liên tiếp" (40 s > vòng dài nhất 31,3 s của Cai Hứa).
       - Thoát ≠ 0 thêm nếu: (e) > 30 s; (f) chênh lệch ngoài khoảng 25–40 s; tổng mái kèm đường vòng > 100 s; (f1), (f2) hoặc (f3) < 8 s; hoặc ngõ chợ thông ra chỗ khác.
  5. [TĐ] `npm run sim:stuck` chạy yên trọn ván `full` với seed 1–3 và in số lần kẹt của từng lính.
  6. [TĐ] 8 ca `M2-01…08` của Gemini đổi tên thành `G-M2-*`, có chú thích "ca đơn vị, gán trạng thái, không phải tiêu chí M2".
  7. [TĐ] Tách `m2Features.ts` theo hệ thống (`full/day.ts`, `full/khai.ts`, `full/informer.ts`, `full/council.ts`, `full/puzzles.ts`) **không đổi hành vi**: `sim:test` và 4 replay vàng M1 giữ nguyên.
  8. [TĐ] Cả bộ `sim:test` chạy ≤ 60 s trên máy dev, kể cả 5 replay vàng M2 (khi có). Phép thử khứ hồi lưu/tải (T-049 #2) **không** nằm trong `sim:test`: đặt ở `npm run sim:roundtrip` riêng (T-059 chạy nó).
  9. `TECH.md` ghi cách ghi replay, cách viết `expect`, cách dùng `sim:paths`, `sim:stuck`, `sim:roundtrip`.
  10. `TECH.md` §7 có hai ký tự ô mới của T-033: `Y` (gốc cây bãi lạch: đặc, chặn nhìn, không tính là tường khi dò tiếng) và `C` (chòi gác: đi được, chặn nhìn). *(2026-12-24)* Thêm ký tự `^` (mép mái có chỗ bám: đặc, chặn nhìn, tiếng như tường đá, `climb`: chỉ Út qua bằng Leo, D26) khi T-047a #20 thêm vào `tiles.ts`.
  11. [TĐ] *(Thêm 2026-12-24, Producer.)* `docs/qa/evidence/T-033/pathcheck.ts` **không còn kiểm luật "> 60 s"** (đã bỏ ở D5). Chọn một: (a) thay phần đó bằng cận trên ≤ 60 s, cùng số với `sim:paths` (a); hoặc (b) bỏ hẳn bảng thời gian, đầu file ghi *"Bảng thời gian đã thay bằng `npm run sim:paths` (T-035 #4)"*, chỉ giữ các kiểm liên thông. Chạy script: thoát 0, không in chữ "> 60 s" như một luật. Level-designer sửa chữ ở `k1-k4.md` (T-036b #1b).

### T-036a — Bản đồ theo GDD 7.1 (mọi chỗ luật cần, trừ đêm 30)
- **Mục tiêu:** bản đồ chứa đủ mọi chỗ mà luật ban ngày và đêm 28–29 cần. Tách khỏi phần đêm 30 (T-036b) theo review 14.3 để không chặn đường găng.
- **Phụ trách:** level-designer (pixel-artist vẽ ô và đạo cụ mới ở T-054) · **Phụ thuộc:** T-033, T-035 · **Cỡ:** M
- **File:** `src/data/levelsFull.ts`, `src/data/tiles.ts` (nếu thêm loại ô), `docs/levels/k1-k4.md`
- **Tiêu chí** (giữ số cũ của T-036 để QA đối chiếu; #1, #10, #12 chuyển sang T-036b):
  2. [TĐ] **W4:** 6 điểm quanh 1 miếu nhỏ. Dữ liệu mỗi điểm có loài cây và cờ cụt ngọn: **≥ 4 phi lao, ≥ 3 cụt ngọn**. Điểm đúng là phi lao cụt ngọn **thứ 3** tính theo khoảng cách từ miếu, và **không bao giờ** nằm trong vệt đèn pha ở mọi góc quét (kiểm bằng hình học trên toàn dải `minAngle…maxAngle`). Nhãn 6 điểm lấy từ **một nguồn** (`W4_STORY.spotLabels`).
  3. [TĐ] 3 chỗ giấu giả: chum nước ở nhà ăn (K2), bao trấu ở kho bếp (K3), xà nhà ở xưởng (K2). Có tọa độ, không trùng chỗ giấu thật, lính đi tới được.
  4. [TĐ] Hầm: ≥ 2 ô hầm cạnh nhau. Ô của người bị biệt giam chung **đúng 1 bức** tường đá với góc gõ buồng nam (đếm bức theo 5.8.4).
  5. [TĐ] Xưởng ↔ nhà ăn: có cặp ô qua cửa cách nhau ≤ 12 ô và tia giữa chúng không qua tường đá.
  6. [TĐ] Dấu hiệu 2: từ điểm dừng chân tường biển của lính tuần sân sau, có ít nhất một ô thuộc khu hợp lệ ban ngày 29, cách ≤ 16 ô (tầm ping), tia không qua tường đá.
  7. [TĐ] Nhà ăn: có ≥ 1 chỗ ngồi ở bàn ăn mà mọi điểm lộ trình nghi phạm trong giờ cơm cách > 2,5 ô (GDD 5.8.3, mục "Nhà ăn & nghi phạm").
  8. [TĐ] Vùng che bếp đỏ lửa: tâm ở bếp, bán kính 4 ô, che −1, khung giờ 10:00–11:30 và 15:30–17:00 ghi trong dữ liệu. Phần "khi Hai Lò nấu" do T-051 nối.
  9. [TĐ] Lộ trình tăng cường `R_T1_*`, `R_T2_*` đủ cho mọi giai đoạn trong bảng 5.3, thêm `R_T1_dem30`. Điểm vào là cửa khu gần nhất. Qua bài kiểm kẹt.
  11. [TĐ] Lịch ô có trường `days`: cửa phòng thăm chỉ mở 9:00–10:00 **ngày 28**.
  13. [TĐ] Chỗ dành sẵn cho cờ chờ chủ dự án (§1.3): ô lỗ rào ở góc sân sau là **ô tường** có id riêng; dải mái nối buồng nữ ↔ buồng nam, mỗi ô có id riêng. *(2026-12-24: đã làm, `FULL_RESERVED_TILES`. Phần "khi bật" chuyển sang T-036b #22–#24; lỗ rào dời về tường nam sân trong, D27.)*
  14. [TĐ] W1: hình cá khắc và 8 viên gạch chọn được có tọa độ trong dữ liệu. Viên đúng nằm ở hàng sát nền, thứ 3 theo hướng miệng cá.
  15. [NG] Ảnh K1–K3 trong `docs/levels/k1-k4.md`. Kiểm cùng T-054 rằng 6 cây W4 nhìn phân biệt được ở 16 px.
  16. [TĐ] **Đường A khứ hồi** (D15), in bởi `sim:paths`: Tí từ trong buồng nam → chui `vent_nam` → sân sau → cửa sổ trạm xá → gầm giường (`ledger_2`) **và** tủ thuốc (`medicine`) → về lại trong buồng, ở tốc độ D5, cộng thao tác (chui 1000 × 2, qua cửa sổ trạm xá 1000 × 2, nhặt 500 × 2) **≤ 38 s**. Để cửa sổ 45 s giữa hai lần rọi đèn còn dư ≥ 7 s. Không đạt: báo designer (đòn bẩy là lịch rọi trong dữ liệu, không phải bản đồ).

### T-036b — Bản đồ đêm 30 (K4, lính đêm 30, ngưỡng ra) + đường B, lỗ rào
- **Mục tiêu:** đêm 30 có đủ đối thủ và điểm luật; đường thoát không dài tới mức nhóm bình thường không kịp trong 225 s sau 0:00. *(2026-12-24)* Bản đồ có đủ chỗ cho hai tính năng chủ dự án giữ: mép mái `^` (D26) và lỗ rào với ngõ chợ cụt (D27).
- **Phụ trách:** level-designer · **Phụ thuộc:** T-033, T-035 #4 · **Cỡ:** M (trước là S; thêm #1b, #22–#25)
- **File:** `src/data/levelsFull.ts`, `docs/levels/k1-k4.md` (số thời gian của D5 nằm ở `night30.ts`, do T-047b thêm). Ký tự `^` trong `tiles.ts` do T-047a #20 thêm; level-designer chỉ dùng nó trong dữ liệu.
- **Thứ tự:** #22, #23 phải xong **trước** T-047a (và T-042 #7); #24 phải xong trước T-047c.
- **Tiêu chí:**
  1. [TĐ] **Cận trên đường thoát (D5, thay ràng buộc "> 60 s" cũ):** mọi giá trị bảng (a) của `sim:paths` **≤ 60 s**. Bản đồ hiện tại ≈ 26 s nên đạt; tiêu chí này giữ cho việc sửa K4 sau này không làm hỏng nhịp.
  1b. *(Thêm 2026-12-24, Producer.)* `k1-k4.md` §8.3 và §10 ghi rõ luật "> 60 s" **đã bỏ** (D5), thay bằng cận trên ≤ 60 s đo bằng `npm run sim:paths`. Chạy lại `pathcheck.ts` sau khi T-035 #11 sửa: thoát 0.
  10. [TĐ] Đối thủ đêm 30 khớp cột Đêm 30 của bảng 6.2 (GDD v1.9):
      - K1: 1 tuần sân trong, 1 gác hành lang buồng. K2: 1 tuần quanh xưởng.
      - K4: đèn pha, 1 tuần chân tường biển, 1 tuần bãi lạch, Bảy Thận ở cổng phụ.
      - *(Sửa theo review 15.5 #2, D25.)* Cai Hứa từ 23:00 đi `R_dem30_caihua`: sân trong → cửa xưởng → quanh chân thang → về sân. Một vòng **31 s ± 2 s** (88 ô ở 45 px/s ≈ 31,3 s), **không** tới tường biển (lính không qua cửa khóa). Bỏ yêu cầu cũ "vòng 90 s ± 5 s, → tường biển".
      - Có điểm phục kích ở chân tường biển, trùng ô đáp dây (45,6). Code đặt Cai Hứa ở đó lúc 0:00; không có lộ trình tới đó.
      - Có lộ trình cho lính thêm ở bãi lạch khi kẻ chỉ điểm báo, và cho lính đổi gác (#21).
  12. [TĐ] Có dữ liệu ô "ngưỡng ra": đỉnh mái xưởng và cổng phụ (dùng cho `duong_ra`, T-047).
  17. [TĐ] Dữ liệu đêm 30 cho D5 và D19: vị trí đốm đèn ghe ngoài lạch; gốc thúng đúng (đã có, `FULL_DOCK_SPOTS`); danh sách ô **không** mở khóa được ở đêm 30 (cửa buồng nam (9,21), cổng phụ (30,8), các ô đã loại trừ sẵn); ô `vent_nam` (9,13) bít ở đêm 30. Cổng song (30,13) **không** nằm trong danh sách (mở khóa được).
  18. [TĐ] **Sau khi T-047 #13 xong:** Bảy Thận đứng ở một ô đi được trước cổng phụ, **nhìn thấy được** (bỏ cách giấu tạm trong chòi `C`; chòi giữ làm cảnh nếu không chặn tầm nhìn của ông). Có `postAngles` cho ông.
  19. [TĐ] (Tùy chọn của level-designer) Một điểm bám cho Út leo (1500 ms) ở chỗ tụt (19,20), nếu lượt chơi thử T-047b #16 thấy cần.
  20. [NG] Ảnh K4 trong `docs/levels/k1-k4.md`. Sau lượt chơi thử T-047b #16, đánh giá lại vị trí gác hành lang `g_dem30_hl` (9,23) (Út mở khóa buồng nữ ngay cạnh gác); đổi thì ghi lý do.
  21. [TĐ] **Lính đổi gác (D24).** Dữ liệu chỗ sinh `g_dem30_doigac` (kiểu `guard_patrol`, lộ trình `R_dem30_k4_bailach`), đặt trong `levelsFull.ts` cạnh dữ liệu đêm 30 khác. Mốc `guardChangeSec` nằm ở `night30.ts`, do T-047 thêm.
      - Đề xuất điểm sinh (22,6), lối tuần chân tường ngay dưới tháp canh ("ca mới từ tháp canh xuống"). Điểm sinh phải cách ≥ 8 ô từ chỗ đáp dây (45,6), từ ô cổng phụ phía bãi (30,7) và từ thúng (7,3), để người đang xuống dây hoặc đang lên thúng không bị thấy ngay lúc lính hiện ra.
      - Đoạn sinh → điểm 0 không chạm vật cản (kiểm như 3 lính bãi khác).
      - Chạy yên từ giây 435 tới 585 với seed 1–3: 0 lần kẹt (`sim:stuck`).
      - Level-designer đổi điểm sinh thì ghi lý do vào `docs/levels/k1-k4.md`.
  22. [TĐ] **Ô dành sẵn có trạng thái bật** (D26, D27). Mỗi dòng của `FULL_RESERVED_TILES` thêm hai trường: `onTile` (ký tự khi cờ bật) và `when` (`'always'` hoặc `'night30'`).
      - `mai_noi_1..3` (16..18,21): `onTile: '^'`, `when: 'always'`.
      - `lo_rao_cho` (vị trí mới ở #24): `onTile: 'V'`, `when: 'night30'`.
      - `bam_leo_mai_noi` (18,22) giữ là ô sàn, chỉ là điểm đánh dấu cho art và dòng nhắc.
      - Code (hàm dựng ô dành sẵn, T-047a #20) đọc hai trường này. Không chỗ nào viết cứng tọa độ.
  23. [TĐ] **Dữ liệu đường B** `FULL_NIGHT_PATH_B` (D26):
      - `unlockable` = [(9,24)]: các cửa Út mở khóa được ở đêm 28–29.
      - *(Sửa theo review 16.4, D26-b.)* `sweptDoors` = [{ phòng `buong_nu`, ô (9,24) }]: ô cửa canh lúc rọi buồng đó (D15). Code ở `full/day.ts` (T-042 #7) đọc trường này.
      - Ô đứng leo: phía hành lang (16..18,22), phía mái (16..18,20). Mỗi ô đứng được: hitbox chân 10×6 không chạm ô đặc.
      - `windowRing`: vòng 3 ô quanh ô song (15,17), chỉ các ô **phía ngoài** song (dùng cho đối chất, T-043 #6; cùng vòng điểm hẹn H5).
      - Không lộ trình lính nào đi qua ô `^`. Lộ trình `R_T1_hlbuong` (T1 hành lang buồng ban đêm) vẫn qua kiểm kẹt.
      - `sim:paths` (e) (T-035 #4b): khứ hồi đi thường **≤ 30 s**. Không đạt → báo designer (đòn bẩy: dời điểm bám sang ô gần buồng nữ hơn, không đổi lịch rọi).
      - *(Sửa theo review 16.4, D26-a.)* **Vùng đêm của Út** (D26 ý 2b):
        - Hai dòng mới ở `FULL_TILE_SCHEDULE`: (40,18) và (40,28) thành `d`, 21:00 → `NIGHT_LOCK_END_MINUTES`, `days: [28, 29]`, ghi chú *"Cửa xưởng / nhà ăn phía sân cài then ban đêm (D26-a)"*. Đêm 30 không có dòng nào (đường mái đi qua (40,18)).
        - `FULL_PICKUP_WINDOWS.day_phoi` = { `days: [29]`, khung 11:00–12:00 và 17:30–18:30 } (cùng kiểu với `FULL_MASK_CLOCK_WINDOWS`). Đòn bẩy "dây phơi từ ngày 28" ở §1.7 chỉ là đổi `days`.
        - **Không lộ trình lính nào chạy ở đêm 28–29 đi qua (40,18), (40,28).** *(Sửa theo review 17.2, F1.)* Nghi phạm vắng mặt ở pha `night` (D26 ý 2b), nên `R_SUSPECT_1` **giữ lộ trình gốc**; nếu đã cắt thì trả lại, cùng lúc với nhánh code của T-042 #7 (m). Lính khám 19:00 không bị ảnh hưởng (cửa chỉ đóng từ 21:00).
        - **Bất biến (script kiểm bản đồ, ví dụ `docs/qa/evidence/T-036b/mapcheck.ts`):** trên lưới đêm 28 (lịch ô áp lúc 21:00, ô `^` và lỗ rào theo hàm dựng ô dành sẵn), loang từ chỗ nằm của Út trong buồng nữ, coi (9,24) đi qua được và ô `^` qua được bằng Leo (sang ô cách 2 ô). Tập ô tới được phải nằm trong 4 khu `buong_nu`, `hanh_lang_buong`, `mai_thap`, `san_trong`, cộng các ô cửa giữa chúng. In danh sách ô tràn ra ngoài nếu có. Cùng script: lúc đầu đêm 30, (40,18) và (40,28) đi qua được.
        - `sim:stuck` đêm 28 và đêm 29, seed 1–3 (Cảnh giác 0 và 1): 0 lần kẹt. *(Review 17.2.)* Phép kiểm này chỉ bắt buộc qua **sau** khi nhánh "nghi phạm vắng mặt ban đêm" của T-042 #7 (m) vào; trước đó nghi phạm còn tuần đêm và vướng cửa (40,28). Level-designer có thể ghi sẵn hai dòng cửa vào dữ liệu.
  24. [TĐ] **Lỗ rào và ngõ chợ** (D27):
      - **Dời** `lo_rao_cho` từ (0,10) về một ô ở chân tường nam sân trong, x ∈ 36..39, y = 33. (0,10) trở lại là tường thường, không id. Đoạn tường x = 36..40, y = 33 ghi chú cho art là rào tre (vẫn đặc).
      - **Vẽ ngõ chợ** trong dải trống hàng 34–38, cột 36–79 (hiện là ô ngoài bản đồ): lối đi từ ô ngay ngoài lỗ rào tới chỗ mạ Tí; zone mới `ngo_cho` (`alwaysForbidden`); sạp hàng, lồng đèn là đạo cụ đặc hoặc trang trí. Dữ liệu `FULL_FENCE_LANE`: ô đứng chui phía sân, ô đứng chui phía ngõ, `meetAt` (chỗ mạ), `meetStand` (ô Tí đứng, ≤ 24 px tới mạ). Không đổi kích thước lưới 80×39.
      - **Ngõ cụt:** từ mọi ô của ngõ chợ chỉ ra được qua ô lỗ rào. Không thông sang phòng thăm (tường đông phòng thăm x = 35 giữ kín), cổng chính, bãi lạch hay ô nào khác (`sim:paths` (f)).
      - **Thời gian** (`sim:paths` (f), mô hình tốc D5): đường vòng dài hơn đường thẳng (20,20) → (40,18) **25–40 s** (đã cộng chui 2 × 1000 ms, giữ E 2000 ms, và cảnh bản 4 khung dài nhất ở nhịp tự sang, tính từ dữ liệu, ≈ 10 s với chữ hiện tại; D27 ý 4). Tí đi mái kèm đường vòng, từ ô ngoài cửa sổ tới lúc lên thúng (người khác đã móc dây): **≤ 100 s**. Cảnh nay dài hơn bản 6000 ms cũ ≈ 4 s, nên level-designer được rút ngõ ngắn lại miễn còn trong 25–40 s; làm vậy cũng giảm đoạn đi bộ trống trong ngõ (review 16.5).
        - *(Sửa theo review 17.4, 17.5.)* Số ĐẠT đo với cảnh 6 s cũ hoặc khung 48 s cũ **không tính**: đo lại sau khi T-035 #4b có bốn hằng số và khung 45 s. Critic cộng tay với bản đồ hiện tại: chênh lệch ≈ 30,6 s, trong đó ≈ 16,7 s là đi bộ thêm. **Mục tiêu:** rút ngõ cho chênh lệch về **≈ 27 s** (bớt ≈ 3,5 s đi bộ), và không xuống dưới 26 s, vì đòn bẩy `fenceMeetMsPerChar` 60 → 50 sẽ lấy đi thêm ≈ 1,7 s.
      - **Lính:** không thêm lính. *(Sửa theo review 16.5.)* Cửa sổ an toàn ở ô đứng chui phía sân **≥ 8 s** ở cả ba trường hợp (f1) lính sân Cảnh giác 0, (f2) + Cai Hứa ván không phục kích, (f3) + T1 Cảnh giác 1, đo theo cách ở T-035 #4b (f). (f4) cả ba cùng lúc chỉ ghi số vào `k1-k4.md`; < 8 s thì ghi để T-059 theo dõi, không chặn. Ô đứng chui không nằm trong 2 ô quanh `guardPoint` của gác đứng nào ở đêm 30.
      - *(Sửa theo review 16.5, nên sửa.)* **Ô bóng tối cạnh rào:** một ô trong `shadowSpots` (T-004 §8.3), cách ô đứng chui phía sân ≤ 3 ô, đi được, không nằm trên đoạn lộ trình nào của lính sân, T1 hay Cai Hứa (cách đoạn lộ trình ≥ 1 ô). Để người theo Tí bị `cut` ở rào (D27 ý 7) tự vào chỗ khuất theo luật Chờ có sẵn.
      - Ngõ chợ ngoài tầm đèn pha (mọi góc quét).
  25. [NG] `k1-k4.md` thêm mục T-036b: ảnh mép mái `^` và ngõ chợ; đánh dấu đường B (đêm 28–29) và **vùng đêm của Út** (D26 ý 2b, hai cửa đóng), hai đường của Út ở đêm 30 (qua sân / qua mép mái), đường vòng lỗ rào và ô bóng tối cạnh rào trên ảnh toàn cảnh. Ghi số cửa sổ an toàn (f1)–(f4). `sim:stuck` seed 1–3 vẫn 0 lần kẹt sau khi đổi lưới. *(Sửa theo review 16.4.)* **Không** cần đo "đường mép mái có thắng tuyệt đối đường sân không": D26 đã ghi thật là có, khi cờ bật.

### T-037 — Hai cờ bật mặc định (công tắc khẩn) và chặn online trên điện thoại
- **Mục tiêu** *(viết lại theo quyết định chủ dự án 2026-12-24, §1.3)*: đường B và lỗ rào **chạy mặc định**, có công tắc khẩn để tắt khi cần. Điện thoại không vào được phòng online (đã cắt, D28). T-037 **chỉ** giữ phần định nghĩa cờ, `LobbyScene` và ca kiểm công tắc khẩn. Hành vi của từng tính năng nằm ở việc sở hữu đoạn code đó: T-047a #20 (ô dành sẵn, Leo), T-047c #17 (lỗ rào, gặp mạ), T-042 #7 (mở khóa đêm 28–29), T-043 #6 (đối chất).
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-034 · **Cỡ:** XS
- **File:** `src/data/schedule.ts`, `src/scenes/LobbyScene.ts`, `src/sim/tests/t037.ts`
- **Tiêu chí:**
  1. [TĐ] `FEATURE_FLAGS` có đúng **2** cờ, mặc định **`true`**: `enableNightPathB`, `enableMarketFenceHole`. Không còn `enableMobileOnlineClient` ở bất kỳ đâu trong `src/`.
  2. [TĐ] Ca kiểm "mỗi cờ có ≥ 1 chỗ đọc trong `src/`" được viết ở đây nhưng **chỉ bắt buộc qua ở T-059** (trước đó nó báo "chưa nối" chứ không làm `sim:test` đỏ).
  3. [TĐ] **Thiết bị chỉ cảm ứng** (`matchMedia('(pointer: coarse)')` đúng **và** `matchMedia('(any-pointer: fine)')` sai), bấm tạo hoặc vào phòng → *"Bản điện thoại hiện chỉ chơi đơn."*, không vào phòng. **Không phụ thuộc cờ nào** (D28). Hàm nhận diện là hàm thuần nhận hai giá trị đó, có ca kiểm cho 3 trường hợp: chỉ cảm ứng → chặn; **laptop cảm ứng** (coarse + any-pointer fine) → **không chặn**; máy không cảm ứng → không chặn.
  4. [NG] Thử trên một laptop Windows có màn cảm ứng (nếu đội có): vào phòng được.
  5. [TĐ] **Công tắc khẩn** (viết ở đây, **chỉ bắt buộc qua ở T-059**). Với mỗi cờ, ca thử đặt cờ đó `false` bằng ghi đè lúc tạo ván (không sửa file dữ liệu), rồi chạy yên trọn ván `full` seed 1 tới kết thúc: không lỗi, ra một kết thúc hợp lệ, và đúng hành vi "khi tắt" ở bảng §1.3:
     - `enableNightPathB = false`: đêm 28, Út đứng cạnh cửa (9,24) giữ E → không có hành động mở khóa; ô (16..18,21) là tường; đối chất đóng lúc 21:00 ngày 29.
     - `enableMarketFenceHole = false`: đầu đêm 30, ô lỗ rào là tường.
     - Không thêm replay vàng nào với cờ tắt.

### T-038 — Lịch 3 ngày và luật theo ngày
- **Mục tiêu:** ba ngày chạy đúng giờ. Sự kiện có giờ xảy ra đúng ngày. Đêm 28–29 có rủi ro thật (rọi đèn, D15).
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-033, T-034, T-035 · **Cỡ:** M
- **File:** `src/sim/engine.ts`, `src/sim/zones.ts`, `src/sim/full/day.ts`, `src/sim/interact.ts` (`onEnterPhase`), `src/data/schedule.ts`
- **Tiêu chí:**
  1. [TĐ] **E4:** Hai Lò ở hành lang VP lúc 10:30 ngày 27 → HUD "Khả nghi". Lúc 10:30 ngày 28 và 29 → "Hợp lệ". Lúc 11:05 ngày 28 → không còn hợp lệ ở đó.
  2. [TĐ] **R1:** lúc vào đêm 21:00 ngày 28 và 29, mọi nhân vật không có người điều khiển có `aiMode = 'wait'`, kể cả AI đang Theo lúc 20:59. Ban ngày AI Theo lịch. Không có đường nào AI tự chuyển sang `follow`.
  3. [TĐ] 5:30 ngày 28 và 29: Nghi ngờ −25 (Khải −15), Nghe lỏm −10. Cảnh giác −1 **chỉ khi** ngày hôm trước không có lần tăng nào. Có 2 ca: tăng ở ngày 27 → sáng 28 không giảm; không tăng → giảm.
  4. [TĐ] Hai Lò chọn Im lặng lúc 17:30 ngày 28 → 5:30 ngày 29 áp −25 trước, +30 sau (D6). Từ 0 thì kết quả là 30.
  5. [TĐ] Đêm 28–29: tối đa 60 s thực, tầm nghe của lính ×1,5. Kết thúc sớm khi mọi nhân vật ở buồng của mình (hoặc ở hầm) và đã bấm Đợi. Ai ở ngoài buồng lúc đêm hết → 5:30 vắng điểm danh (+50, Cảnh giác +1). Ngày 27 không có đêm.
  6. [TĐ] **Rọi đèn** (GDD 5.8.3, D15). Lịch trong `schedule.ts` → `nightLampSweep`: buồng nam rọi ở giây 4 và 52 của đêm, buồng nữ ở giây 8 và 56, mỗi lần 3000 ms; gác hành lang buồng quay về cửa buồng trong lúc rọi. Các ca:
     - (a) Tí ghép đồ trong buồng lúc giây 5 → +30 (bắt quả tang), việc bị ngắt.
     - (b) Tí chui `vent_nam` ra lúc giây 1, ở sân sau tới giây 10 rồi về → lúc giây 7 tính **giường trống**: Tí +40, Cảnh giác không đổi. Về trước giây 60 → 5:30 không tính vắng điểm danh.
     - (c) Tí ra lúc giây 8, về lúc giây 45 → không bị phạt gì.
     - (d) Tí ra lúc giây 8, chưa về lúc giây 55 → +40 (giường trống); không về trước giây 60 → 5:30 thêm vắng điểm danh (+50, Cảnh giác +1).
     - (e) Tí bắt đầu chui vào lại lúc giây 53 (đang rọi) → +30 (bị thấy chui), **không** tính thêm giường trống.
     - (e2) *(Sửa theo review 15.5 #6.)* Tí bắt đầu chui **ra** lúc giây 5 (đang rọi) → +30 (bị thấy chui), **không** tính giường trống ở lần rọi giây 4–7 đó (tổng +30, không phải +70). Tí chưa về lúc giây 55 → lần rọi giây 52 vẫn tính giường trống +40 như thường.
     - (f) Mỗi nhân vật bị tính giường trống tối đa 1 lần mỗi đêm. Nhân vật ở hầm không bao giờ tính giường trống.
     - (g) Đêm kết thúc sớm ở giây 20 (mọi người ở buồng, đã Đợi) → không có lần rọi giây 52.
     - (h) Ngày 27 và đêm 30 không có rọi đèn. Đêm M1 không đổi (4 replay M1 giữ hash).
  7. [TĐ] Mỗi dòng của bảng 5.2.2 có một ca kiểm đúng ngày, đúng giờ (±1 phút truyện):
     - Ngày 27: 7:00 Ông Cả thì thầm; 11:00 H1; 14:00 Ông Cả bị giải xuống hầm; 18:30 W1, W2, Dạy gõ Hai Lò.
     - Ngày 28: 9:00–10:00 buổi thăm (phòng thăm khóa ở ngày 27 và 29); 10:00–11:00 thư ký vắng; 11:00 manh mối 1; 12:00–14:00 Dạy gõ Út; 14:00–15:00 giờ khám; 17:30 cảnh riêng; 19:00 khám buồng lớn và H3; 20:00 W3.
     - Ngày 29: 6:00 W4 (nếu có P5); 10:00–11:00 thư ký vắng; 11:00 dấu hiệu 1 và 12:00 dấu hiệu 2 (nếu `bep_khai`); 14:00–15:00 giờ khám; 19:00 đối chất mở; 21:00 bảng kế hoạch.
     - Ngày 30: hoạt cảnh 40 s.
  8. [TĐ] Đợi (T) dừng ở các mốc trong dữ liệu:
     - Ngày 27: 6:00, 7:00, 11:00, 12:00, 14:00, 17:00, 17:30, 18:30, 21:00.
     - Ngày 28: 6:00, 9:00, 10:00, 11:00, 12:00, 14:00, 17:00, 17:30, 18:30, 19:00, 20:00, 21:00.
     - Ngày 29: 6:00, 10:00, 11:00, 12:00, 14:00, 17:00, 17:30, 18:30, 19:00, 21:00.

     Đợi không tua qua điểm danh chưa xử lý, và không tua khi đang có cảnh truyện, Hội ý hoặc cảnh riêng.
  9. [TĐ] Điểm danh sáng 27 dài 20 s; các sáng khác 4 s.
  10. [TĐ] Phân khu lao động đúng bảng 5.2.1 cho 3 ngày, với chơi đơn và ván 3–4 người. Ván 2 người: chung khu theo thứ tự ưu tiên.
  11. [TĐ] Lính tăng cường đổi lộ trình ở đầu mỗi giai đoạn của bản `full` (dữ liệu T-036a #9).
  12. [TĐ] Chạy yên từng ngày 27, 28, 29 *(sửa 2026-12-24 theo QA T-038 A3: số cũ "mỗi ngày 485 s, không tính đêm" sai số học)*: **ngày 27 = 441 s ± 1 s** (ban ngày 425 s + 16 s điểm danh dài, không có đêm); **ngày 28, 29 = 485 s ± 1 s** (ban ngày 425 s + đêm 60 s chạy hết). Không tính mọi lúc đồng hồ truyện dừng: Hội ý, cảnh riêng, đối chất, bài W2, cảnh Dạy gõ. (Code hiện đạt đúng các số này.)
  13. [TĐ] **Móc dừng đồng hồ truyện** *(sửa theo review 15.5 #7)*. Chỗ dừng đồng hồ ở `engine.ts:203–207` đọc thêm cờ trạng thái (ví dụ `storyPause.w2`, `storyPause.teach`). T-040 bật/tắt cờ này từ `storyEvents.ts` và không sửa `engine.ts`.
      - Ca kiểm: dựng cờ bằng `debug` → đồng hồ truyện không chạy, lính vẫn đi tuần. Tắt cờ → đồng hồ chạy lại đúng từ phút đã dừng.
      - Bản M1 không bao giờ bật cờ này (4 replay M1 giữ hash).
- **Sửa sau QA (`docs/qa/T-038.md`, KHÔNG ĐẠT vì L1; 2026-12-24).** Thêm file: `src/scenes/UiScene.ts` (nhãn "Đêm", chỉ báo rọi đèn), `src/sim/stealth.ts` (L2, #15), `src/sim/interact.ts` (nhánh M1 của L4, #15). Tiêu chí thêm:
  14. [TĐ] **Lùa về buồng 18:30** (GDD 5.2, sửa đợt 14; quyết định Producer). Đúng 18:30 ngày 27, 28, 29 ở bản `full`: cả bốn nhân vật về chỗ nằm trong buồng của mình, bất kể ai đang cầm và AI đang ở chế độ nào; người ở hầm ở lại. Màn tối 500 ms, dòng HUD 4 s (chữ T-056 #9). Ca kiểm:
      - (a) Ngày 27 và 29, cầm Tí đứng ở sân lúc 18:29 (dựng bằng lệnh di chuyển) → 18:30 Tí ở chỗ nằm buồng nam, Nghi ngờ không đổi, HUD hiện dòng 18:30. Cả tối không tăng Nghi ngờ; W1, W2 làm được. Đêm 29 bấm T được (không bị từ chối).
      - (b) Hai Lò AI đang Chờ ở bếp, Khải AI đang Theo Tí → cả hai ở chỗ nằm buồng nam; chế độ của AI sau 18:30 là Theo lịch; 21:00 về Chờ (R1).
      - (c) Út đang giữ E rèn R4 (đã 5000/8000 ms) lúc 18:30 → việc hủy, không +30, không ra `grapple`; đồ vẫn ở túi. Út đang mở khóa tủ VP (cộng dồn) → tiến độ giữ lại.
      - (d) Tí mang đồ cấm trong túi lúc 18:30 → đồ còn trong túi ở buồng; không bị khám. Cảnh giác 2: khám buồng 18:30 chỉ lục chỗ giấu, không lục túi.
      - (e) Hai Lò đang ở hầm (biệt giam) → ở lại hầm.
      - (f) Cảnh Trò chuyện đang chạy lúc 18:30 → dừng, hai người vẫn còn lượt Trò chuyện của ngày.
      - (g) Ngày 28: 18:30 về buồng, 19:00 H3 lùa ra sân, hết H3 về buồng như cũ.
      - (h) Bản M1: không đổi (4 replay M1 giữ hash).
  15. [TĐ] **Chạm 100 Nghi ngờ do bị thấy ở nơi khả nghi → vào hầm** (GDD 5.3, sửa đợt 14 xác nhận; lỗi có từ M1, `stealth.ts:516` chỉ kẹp ở 100). Áp cho **cả M1 và `full`**: mọi nguồn tăng Nghi ngờ chạm 100 thì đi cùng một đường vào hầm (hoạt cảnh dẫn đi 3 s, biệt giam tới hết giai đoạn hiện tại và giai đoạn kế, túi bị thu đồ cấm, ra với 50). Ca kiểm: đứng ở nơi khả nghi trước mặt lính từ 0 Nghi ngờ → khoảng giây 8,5–9 chạm 100 (QA đo 8,8 s) → vào hầm; người chơi chuyển sang nhân vật tự do kế tiếp. Chạy ở cả `?m1` và `?m2`. Nếu 4 replay M1 đổi hash thì QA chứng minh nguyên nhân duy nhất là luật này (quy tắc chung 2); bản thử T-012 (tag `m1a-t012`) đã đóng băng nên không bị ảnh hưởng.
  16. [TĐ] **Các lỗi nhỏ khác của QA T-038:**
      - L2: Huýt sáo ban đêm 28–29 ×1,5 như mọi tiếng khác (`isSleep` thêm pha `night`).
      - L3: thanh giờ ban đêm hiện **"Đêm"**, không hiện mã nội bộ.
      - L4: đổi lộ trình lính tăng cường thì đặt lại bộ đếm kẹt (cả nhánh `full` và nhánh M1; nhánh M1 đổi hash thì áp quy tắc chung 2). `sim:stuck` thêm một ca có T2 (Cảnh giác 2) để bắt được lỗi này.
      - G3 (designer chốt): người đang bị lính dẫn về buồng lúc hết đêm tính là đã ở buồng, không vắng điểm danh.
      - G4 (designer chốt): Cảnh giác tăng tối đa +1 mỗi lần điểm danh, dù vắng mấy người (GDD 5.2). Chỉ bản `full`; M1 giữ nguyên.
      - G5: số viết cứng ở `full/day.ts:76,82` và `engine.ts:1052` chuyển sang đọc `characters.ts` (`morningSuspicionDrop`) và `suspicion.ts` (`absentRollcall`) (quy tắc chung 3).
      - G2 (designer chốt): cảnh Trò chuyện tính là "cảnh truyện" của #8: T không tua khi Trò chuyện đang chạy. Chỉ bản `full`; M1 giữ nguyên.
      - G6 (designer chốt, GDD 7.4 sửa đợt 14): online, cảnh riêng Hai Lò hết 25 s chưa chọn → tính như AI; người cầm đang rớt mạng → AI chọn ngay. Chơi đơn không đếm giờ. Áp cả M1 online và `full`; replay vàng chơi đơn không đổi.
      - G1 (designer chốt): **chỉ báo rọi đèn.** Trong 3000 ms rọi một buồng: vẽ vệt sáng vàng từ đèn của gác tới các ô của buồng đó (lớp chỉ báo vẽ bằng code, như nón đèn pha), và một biểu tượng đèn nhỏ cạnh đồng hồ HUD kèm chữ *"Rọi buồng nam"* / *"Rọi buồng nữ"*, hiện cả khi gác bị thanh HUD che. Âm ở T-055 #2. Lý do: đây là luật phạt tính theo giây, người chơi phải thấy được.

### T-039 — Kỹ năng Khải, Vật ngã, cờ bị thương
- **Mục tiêu:** Khải là một vai chơi được thật. Vật ngã là lựa chọn có giá đúng như thiết kế.
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-034, T-035 · **Cỡ:** M
- **File:** `src/sim/full/khai.ts`, `src/sim/interact.ts`, `src/data/characters.ts`, `src/data/suspicion.ts`
- **Tiêu chí:**
  1. [TĐ] **Ăn nói (chạm Q, D10):** áp cho lính tuần, gác đứng, thư ký, nghi phạm, Cai Hứa khi đứng ≤ 24 px; ở 25–28 px thì không kích hoạt. Mục tiêu đứng yên, nón nhìn và khóe mắt tắt, không nghe. Kết thúc khi Khải rời > 32 px hoặc hết 12 000 ms (Cai Hứa 6000 ms). Hồi 10 000 ms. Trong lúc nói, Khải không bị tính là ở nơi khả nghi. Không dùng được khi đang điểm danh, khám, cảnh truyện, Hội ý. Mục tiêu đang bị Ăn nói có trạng thái đọc được từ ngoài (`talkedBy`); việc hủy bộ đếm báo cáo 20 s là của **T-045 #7**, không làm ở đây. Ca kiểm:
     - (a) Chạm Q (nhả < 300 ms) khi có lính ở 20 px → Ăn nói.
     - (b) Chạm Q khi không có mục tiêu ≤ 24 px → bong bóng *"Không có ai để nói chuyện."*, lượt Giải thích giúp **không** đổi.
     - (c) Chạm Q khi có mục tiêu ≤ 24 px nhưng Ăn nói đang hồi → bong bóng *"Chưa nói tiếp được."* + số giây còn lại; không có gì khác xảy ra.
     - (d) Đứng cách lính 26 px, chạm Q → không Ăn nói, lượt Giải thích giúp **không** đổi.
  2. [TĐ] **Giải thích giúp (giữ Q 800 ms, D10):** thanh tiến độ hiện từ 300 ms; nhả trước 800 ms → hủy, không tốn lượt. Đồng đội trong 48 px có Nghi ngờ cao nhất → −30 (kẹp ở 0); hòa → người gần Khải nhất, vẫn hòa → thứ tự Tí, Hai Lò, Út. 1 lần/ngày, đặt lại lúc 5:30. Khải +10 gắn bó (Che chở) khi người đó đang có Nghi ngờ > 0. Không ai trong 48 px có Nghi ngờ > 0 → bong bóng *"Không ai cần giải thích."*, không tốn lượt. Không dùng cho chính mình, không dùng khi đang ở hầm. Dùng được cả khi có lính đứng gần.
  3. [TĐ] **Đọc & viết** (giữ E ở bàn viết buồng nam hoặc bàn nhà ăn; thả là hủy, không cộng dồn):
     - Viết thư 5000 ms, cần người giữ `letter_blank` ≤ 48 px.
     - Soạn `p5_note` 5000 ms.
     - R5 8000 ms, cần `paper` + `potato_stamp`. R5 là **việc cấm**: lính thấy → +30, ngắt.

     Thư và P5 không phải việc cấm.
  4. [TĐ] **Gợi ý:** Khải ≤ 48 px chỗ đố chữ (tường W1, lúc W4 đang mở) → bậc 1 mở ngay. Không có Khải → bậc 1, 2, 3 mở lúc 60, 120, 180 s kể từ lần đầu mở câu đố.
  5. [TĐ] **Vật ngã** (Hai Lò, Q, chỉ ở đêm 30):
     - Điều kiện: một lính tuần hoặc gác đứng ở ≤ 16 px, và Hai Lò đứng **sau lưng** lính đó (góc giữa hướng nhìn của lính và vector lính → Hai Lò > 90°).
     - Kết quả: lính nằm 30 000 ms (không nhìn, không nghe, không đuổi). Tiếng N2 tại chỗ. Bật `co_nguoi_bi_thuong = true`.
     - Không có thời gian hồi (D14). Mỗi lần Vật ngã ghi một dòng vào log số đo (ai, lính nào, giây nào); cuối ván có tổng số lần.
     - Lần đầu mỗi ván Hai Lò đủ điều kiện: nút Q sáng và bong bóng *"Q: vật ngã. Lính sẽ bị thương."* (§1.6). Không nói tên kết thúc bị mất.
     - Với Cai Hứa: không tác dụng, bong bóng *"Không vật được Cai Hứa"*. Với nghi phạm: không tác dụng.
  6. [TĐ] Bị lính hoặc Cai Hứa bắt ở đêm 30 **không** bật `co_nguoi_bi_thuong` (sửa `interact.ts:322–324`; level-designer cũng thấy ở `interact.ts:324`). Chỉ Vật ngã bật cờ này (GDD 7.3). Sửa hàm dùng chung với đêm M1 thì chạy lại 4 replay M1.
  7. [TĐ] Khải chọn được làm nhân vật chính khi chơi đơn bản `full`. Mượn Khải khi online thì có đủ kỹ năng.
  8. [NG] Bong bóng và thanh tiến độ của 3 việc viết hiện đúng; không còn nhãn "Chưa có trong bản thử".
- **Sau QA (`docs/qa/T-039.md`, ĐẠT; 2026-12-24), designer chốt:**
  - G1: gợi ý W4 đếm **từ lần đầu có người mở bài vè W4** (bóc bánh xong), không từ 6:00 ngày 29. Sửa ở T-043 #1.
  - G2: Khải ngủ cách vè W1 45 px, nên tối 27 ván Khải do AI cầm, bậc 1 của W1 mở ngay khi có người mở W1. **Chấp nhận:** thầy giáo ở cùng buồng thì đọc giúp được; W1 là câu đố tùy chọn, chỉ cho bậc 1. Luật giữ nguyên: bậc 1 mở khi có người **đang mở** câu đố và Khải ≤ 48 px (không tự mở khi chưa ai mở).
  - G3: chọn gạch W1 chỉ từ trong buồng nam. Sửa ở T-040 #4.
  - G4: ở nhà ăn chỉ **bàn góc** viết được (GDD 4.2 sửa đợt 14). Không thêm bàn.
  - L1 (bấm nút W1 không chạy đồng hồ gợi ý): sửa ở T-040 #4.
  - L2, L3 (bong bóng không nền; nhãn che mặt Khải lúc viết): sửa cùng T-040 (UI chung), không chặn.
  - L4 (làm xong không có phản hồi): thêm bong bóng khi viết xong thư, soạn xong P5, xong R5 (câu story §P10 đã có), và khi Giải thích giúp thành công (nêu tên người được giúp). Chữ ở T-056 #9; code ở đợt sửa T-039.
  - Online: máy khách cầm Khải phải thấy thanh giữ Q. Thêm vào T-050 #11.

### T-040 — Ngày 27
- **Mục tiêu:** ngày hướng dẫn dạy đủ vòng chơi trong 8–10 phút: đổi nhân vật, yểm trợ kéo dài, gõ 4 từ, Hội ý.
- **Phụ trách:** gameplay-programmer (narrative-writer soát chữ) · **Phụ thuộc:** T-036a, T-038 · **Cỡ:** M
- **File:** `src/sim/full/puzzles.ts`, `src/sim/storyEvents.ts` (W2, Dạy gõ, bật/tắt cờ dừng đồng hồ của T-038 #13; **không** sửa `engine.ts`), `src/sim/interact.ts`, UI mở đầu, dữ liệu dòng nhắc (`storyFull.ts`, chữ do T-056)
- **Tiêu chí:**
  1. [TĐ] Ván `full` mới: thẻ mở đầu và cảnh giải vào lao (story §6, bỏ qua được), rồi 5:30 ngày 27. Chọn được 1 trong 4 nhân vật làm nhân vật chính.
  2. [TĐ] P1 (thùng che ô thoáng → Tí chui → `wire`, ván có 2 cuộn) và P2 (Khải Ăn nói gác bàn rèn → Út lấy `whetstone` → R1 8000 ms → `file`) giải được trong lao động sáng 27, **chỉ bằng lệnh người chơi** và đổi nhân vật.
  3. [TĐ] Mũi tên gợi ý P1, P2 hiện lần đầu mỗi ván, và tắt khi câu đố đã giải.
  4. [TĐ] W1: 8 viên gạch lấy từ dữ liệu (T-036a #14). Chọn sai không phạt. Chọn đúng → `ledger_1` vào người chọn. Không còn tọa độ hay chỉ số viết cứng. *(Thêm theo QA T-039 G3, L1.)* Chỉ chọn gạch được khi nhân vật đứng **trong buồng nam** (zone `buong_nam`); đứng ngoài hành lang thì không hiện nút, dù khoảng cách đủ. Mở bảng W1 bằng nút cũng gửi lệnh mở câu đố, nên đồng hồ gợi ý 60/120/180 s chạy từ lần mở đầu tiên. Dòng gợi ý có nền, không bị viền thanh chọn cắt. Ca kiểm: đứng (12,22) ở hành lang → không có nút; mở bằng nút ở (12,20), chờ 60 s → bậc 1.
  5. [TĐ] W2 ở góc gõ buồng nam từ 18:30: Ông Cả dạy 4 từ; người chơi gõ lại từng từ; trả lời đúng là "Đợi"; sai thì Ông Cả gõ lại. Xong → **mọi** người chơi trong ván học 4 từ. **Dừng đồng hồ và cổng (D22):**
     - (a) Từ lúc mở bài W2 tới lúc trả lời đúng, đồng hồ truyện **không chạy** (lính vẫn đi tuần). Đóng bài giữa chừng → đồng hồ chạy lại; mở lại thì học tiếp từ từ đang học.
     - (b) Ván không ai mở W2: tới 20:59 ngày 27 đồng hồ giữ ở 20:59; HUD *"Ông Cả còn đang gõ. Lại góc tường."* và mũi tên tới góc gõ; Đợi (T) không tua qua. Xong W2 → Hai Lò dạy → sang 5:30 ngày 28.
     - (c) W2 đã xong trước 20:59 → không có cổng, 21:00 sang ngày 28 như thường.
     - (d) W1 **không** là cổng: bỏ W1 thì 21:00 vẫn sang ngày 28; tường W1 vẫn chọn được ở tối 28, 29.
     - Online: một người làm W2 ở góc gõ thì đồng hồ dừng cho cả phòng, **nhưng chỉ khi bài có thao tác trong 10 s gần nhất** (người gõ, hoặc Ông Cả đang gõ; `w2PauseIdleMs = 10000`, D22).
       - (e) Ca kiểm `net:test`: khách mở bài W2 rồi không bấm gì → sau 10 s đồng hồ chạy lại dù bài vẫn mở; gõ một tiếng → đồng hồ dừng lại.
     - Dừng đồng hồ bằng cách bật cờ của móc T-038 #13, **không** sửa `engine.ts`.
  6. [TĐ] Dạy gõ Hai Lò ngay sau W2: cảnh 8 s, đồng hồ truyện dừng; mọi nhân vật đang ở buồng nam học "Bếp" và "Đồ". Không tốn lượt Trò chuyện, không +gắn bó, không +Nghe lỏm.
  7. [TĐ] 7:00 Ông Cả thì thầm ở xưởng. 14:00 Ông Cả bị giải xuống hầm (công khai). Trước 18:30, W2 không mở.
  8. [TĐ] Trò chuyện giờ cơm và tối 27 có lời (story §11): +5 cho cả hai; mỗi cặp 1 lần/ngày; mỗi nhân vật 1 lần/ngày.
  9. [TĐ] Các dòng nhắc ngày 27 ở bảng §1.6 hiện **đúng một lần mỗi ván**, đúng giờ và đúng điều kiện (dòng 16:00 chỉ khi có người đang mang đồ cấm).
     - *(Sửa theo review 15.5 #4.)* Dòng ping "Làm ngay" ở P1: chỉ hiện khi người chơi cầm nhân vật khác Hai Lò, đứng ≤ 3 ô thùng P1, và Hai Lò là AI đứng ≤ 24 px thùng. Ca kiểm: cầm Tí, đứng cạnh thùng, Hai Lò AI ở 20 px → dòng hiện; Z vào thùng → Hai Lò đẩy thùng (Làm ngay), rồi về lại chế độ cũ (D21 luật 4). Cầm chính Hai Lò → dòng không hiện.
  10. [NG] Một người chưa chơi hoàn thành ngày 27 trong 8–10 phút mà không cần hỏi. Ghi lại thời gian (cả thời gian đồng hồ dừng ở W2) và chỗ bị vướng.

### T-041 — Ngày 28 bản đầy đủ
- **Mục tiêu:** ngày 28 của bản đầy đủ có nguyên chuỗi hợp tác (không dùng trạng thái dựng sẵn của M1) và có bẫy tin giả.
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-038, T-039 · **Cỡ:** M
- **File:** `src/sim/interact.ts`, `src/sim/full/puzzles.ts`, `src/sim/full/informer.ts`, `src/sim/storyEvents.ts`, `src/data/suspicion.ts`
- **Tiêu chí:**
  1. [TĐ] **P5 đủ chuỗi:** Khải soạn `p5_note` → trao cho Hai Lò → Hai Lò nấu bánh tét có thư (20 000 ms) → bất kỳ ai đưa ở song phòng thăm 9:00–10:00 ngày 28 → P5 xong, W4 mở lúc 6:00 ngày 29. Bản `full` **không** cho Hai Lò mang sẵn `p5_note` như `m1Start`.
  2. [TĐ] **Thư cho mạ (E2):**
     - Người giữ `letter_written` giữ E ở song phòng thăm → hành động đưa. Đây là **việc cấm** (thêm vào `FORBIDDEN_ACTIONS`).
     - Gác phòng thăm hoặc lính thấy trong lúc đưa → +30 Nghi ngờ, ngắt. `letter_written` **còn nguyên** ở người đưa; đưa lại được trong ≤ 15 s còn lại của lượt hoặc ở lượt của người khác.
     - Đưa thành công → `nho_gui_tin`.
     - Thư giấu trong `banh_tet` (GDD 4.3): đưa như bánh tét, không phạt, vẫn bật `nho_gui_tin`.
  3. [TĐ] Mỗi nhân vật được 1 lượt thăm, ≤ 15 s; hết giờ thì bị đưa ra.
  4. [TĐ] P3 và P4 chạy lại trên bản đồ `full` với đúng các ca M1 tương ứng: Hai Lò hợp lệ ở VP 10–11, thư ký vắng, nồi nước lá che khóe mắt, R3 chỉ trong giờ búa.
  5. [TĐ] Dạy gõ Út 12:00–14:00 ở xưởng: Út và người học đứng ≤ 2 ô, người học giữ E 4000 ms (N0). Người điều khiển nhân vật học được "Ai", "Đâu". Mỗi nhân vật học 1 lần. **Bản `full`** (đề xuất `GAIT_TEACHING_M2` của T-044 được designer duyệt, story §10.4.a):
     - Thêm khung 4 `GAIT_TEACHING_M2.utTeachExtraFrame` sau khung "Đâu" (*"Chữ thì gõ từng nhát… Gõ dồn một hơi là tiếng chân người."*). Bản M1 giữ 3 khung `TEACH_KNOCK_EVENTS.ut_28` (replay M1 giữ hash).
     - Bảng kế hoạch ngày 28 từ 6:00 tới 14:00, khi nhân vật đang điều khiển chưa học "Ai"/"Đâu": hiện `GAIT_TEACHING_M2.planBoardHint`.
  6. [TĐ] **Bẫy tin giả** (chỉ khi H1 = a):
     - Khải đứng ≤ 24 px một nghi phạm, giữ E 4000 ms (N0) → "Kể chỗ giấu giả". Mỗi nghi phạm 1 lần, chỉ trước 19:00 ngày 28.
     - 19:00: nếu kẻ thật đã nghe → lính **đi tới và lục** đúng chỗ giả của hắn (hoạt cảnh, câu ở story §7.2.b) → `chi_diem_lo = true` ngay. Nghi phạm vô tội đã nghe thì 19:00 không có gì xảy ra.
     - H1 ≠ a → hành động không hiện.
  7. [TĐ] Khám buồng lớn 19:00: lục chỗ giả nếu có bẫy. Ngoài ra chỉ tịch thu khi Cảnh giác ≥ 1 (1 đồ cấm cất gần nhất ở mỗi chỗ giấu thật; trừ đồ trong bánh tét). Sau đó tới H3 (T-046).
  8. [TĐ] Cảnh riêng Hai Lò 17:30 ở bản `full`: AI khai khi `gan_bo[hai_lo] < aiConfessBelow` (đọc hằng số T-057). Người cầm ban đầu Hai Lò thì tự chọn.
  9. [TĐ] Các dòng nhắc ngày 28 ở bảng §1.6 (9:00, 10:00, 12:00) hiện đúng một lần mỗi ván, đúng giờ.

### T-042 — Trạm xá, đêm 28–29 (đường A, đường B), Bảy Thận
- **Mục tiêu:** hai đường lấy Sổ Chạp phần 2 và thuốc (đi đêm hoặc nhờ bác sĩ) đều chơi được; cổng phụ có điều kiện mở rõ ràng. *(2026-12-24)* Út đi được đường B ở đêm 28–29 (D26).
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-036a, T-036b #23, T-038 (`full/day.ts`), T-041, **T-047a** (hành động Leo và ô `^`; đi trước trong luồng A) · **Cỡ:** M
- **File:** `src/sim/full/puzzles.ts`, `src/sim/interact.ts` (mở khóa đêm 28–29 đọc `FULL_NIGHT_PATH_B.unlockable`; khung giờ dây phơi đọc `FULL_PICKUP_WINDOWS`), *(sửa theo review 16.4, 17.2)* `src/sim/full/day.ts` (nhánh rọi đèn: đi qua ô cửa trong `FULL_NIGHT_PATH_B.sweptDoors`; nhánh nghi phạm vắng mặt ở pha `night`, D26 ý 2b; làm sau T-038, không đổi tiêu chí T-038)
- **Tiêu chí:**
  1. [TĐ] **Giờ khám (D13)** 14:00–15:00 ngày 28–29: tương tác cổng trạm xá → nhân vật đó được phép vào; **người chơi tự điều khiển** nhân vật đi vào (không dịch chuyển, không đi tự động). Trong giờ khám, ở trạm xá là hợp lệ với người đó. Chỉ 1 người/ngày. Có `tin_bac_si` → bác sĩ Marchand đưa `ledger_2` và `medicine` (1 lần/ván). Không có → chỉ khám. Ca kiểm: ping "Làm ngay" một AI ở cổng → AI được phép nhưng đứng yên tại cổng.
  2. [TĐ] **Đường A** (đêm 28 hoặc 29): Tí chui `vent_nam` (1000 ms) → sân sau → cửa sổ trạm xá → lấy `ledger_2` (gầm giường) và/hoặc `medicine` (tủ thuốc) → về buồng trước khi hết 60 s. *(Chốt theo QA T-036a ghi chú 3.)* Nhặt ở trạm xá mất **500 ms** mỗi món (`INTERACT_RULES.pickupMs`, như GDD và D15), không phải 1500 ms viết cứng ở `interact.ts:941`. Sửa xong thì chạy lại T-036a #16 (đường A ≤ 38 s). Có gác đứng trước cửa trạm xá. Bị thấy ngoài buồng ban đêm → +40, bị dẫn về. Về không kịp → vắng điểm danh 5:30.
  3. [TĐ] **P9 (D12):** người giữ `medicine` đứng ≤ 16 px Bảy Thận, trao 1000 ms → `giup_bay_than`. Điều kiện: không lính nào khác đang thấy người trao (xét nón nhìn và đường nhìn), và trước 21:00 ngày 29. Có lính thấy → hành động không bắt đầu, Bảy Thận từ chối. Sau 21:00 ngày 29 → không trao được.
  4. [TĐ] **Dự phòng P5:** P5 chưa xong, `giup_bay_than` có trước 17:00 ngày 29 → đưa bánh tét chứa `p5_note` cho Bảy Thận trước 21:00 ngày 29 → P5 xong (ghi "dự phòng") → W4 mở trong buồng lúc 21:00 ngày 29.
  5. [TĐ] Ban ngày 28–29, Bảy Thận đi tuần sân trong và phản ứng như lính tuần.
  6. [TĐ] P7 lấy được qua (a) đường A hoặc (b) giờ khám có `tin_bac_si`. Mỗi đường cho `ledger_2` đúng 1 lần mỗi ván.
  7. [TĐ] **Đường B** (D26; viết lại 2026-12-24, cờ `enableNightPathB` **bật**). Một chỗ trong code xét cờ cho hành động mở khóa ban đêm 28–29. Ca kiểm (chơi đơn, cầm Út, đêm 28 trừ khi ghi khác; Leo dùng code của T-047a #20):
     - (a) Giây 12, Út giữ E ở cửa (9,24) 8000 ms → cửa mở khóa; Út ra được hành lang. Lúc 20:00 cùng chỗ → không có hành động, bong bóng (T-056 #8).
     - (b) Út bắt đầu mở khóa ở giây 9 (đang rọi buồng nữ) → +30, ngắt (D15).
     - (c) Út ở hành lang cạnh cửa buồng nam (9,21) giữ E → không có hành động mở khóa, có bong bóng (T-056 #8). Ca thử thêm (9,21) vào `FULL_NIGHT_PATH_B.unlockable` → mở được (chứng minh code đọc dữ liệu, không viết cứng).
     - (d) Út đứng (18,22), quay Bắc, giữ E 1500 ms → ở (18,20); đi tới ngoài cửa sổ (16,17). Tí trong buồng trao `file` qua song (1500 ms, GDD 4.2) → `file` vào túi Út. Út leo về (18,22), qua ô cửa (9,24) vào buồng nữ lúc giây 54 → không phạt; 5:30 không vắng.
     - (e) Út còn ở ngoài cửa sổ lúc giây 59 (hết lần rọi buồng nữ thứ hai) → +40 giường trống (D15); không về trước giây 60 → 5:30 vắng điểm danh (+50, Cảnh giác +1).
     - *(Thêm theo review 16.4, D26-b: khung kết thúc ở giây 56.)*
       - (e2) Út bước qua ô cửa (9,24) **vào** buồng lúc giây **57** (đang rọi buồng nữ) → +30 (bị thấy đi qua cửa), **không** tính giường trống ở lần rọi giây 56 kể cả khi lúc giây 59 chân Út còn chạm ô cửa (tổng +30, không phải +70); đã ở trong buồng trước giây 60 → 5:30 không vắng.
       - (e3) Cửa đã mở khóa (dựng bằng `debug`), Út bước qua ô cửa **ra** lúc giây 9 (đang rọi lần đầu) → +30, không tính giường trống ở lần rọi giây 8.
       - *(Sửa theo review 17.6, nên sửa.)* Ở (e2), (e3), +30 ở ô cửa **không** kèm dẫn về hay khóa lại cửa: Út đi tiếp. Luật (f) (+40, dẫn về) chỉ áp khi gác hành lang thấy Út ở ô hành lang (không phải ô cửa) theo nón nhìn thường. Hai ca dựng sao cho Út không ở trong nón gác ngoài ô cửa (đi vào ô cửa từ (8,23) hoặc (10,23), bên hông gác đang quay mặt về cửa).
       - (e4) Út đứng yên trong buồng, cách ô cửa 1 ô, suốt giây 56–59 → không phạt (chỉ chạm ô cửa mới tính).
       - (e5) Đổi `sweptDoors` thành rỗng trong ca thử → chạy lại (e2): không bị +30, và lúc giây 59 Út đã ở trong buồng nên cũng không giường trống (chứng minh code đọc dữ liệu, không viết cứng ô (9,24)).
       - (e6) Mở khóa cộng dồn qua lần rọi: Út mở 7000 ms từ giây 0, thả tay ở giây 7, chờ hết lần rọi, mở nốt 1000 ms từ giây 11 → cửa mở lúc giây 12, không phạt.
     - (f) Gác hành lang thấy Út ở hành lang → +40, dẫn về buồng nữ, cửa **khóa lại**; còn giờ thì mở lại được, tiến độ từ 0.
     - (g) Cửa đã mở, Út về buồng, đêm hết → không phạt vì cửa mở; trạng thái mở khóa bị xóa, cửa theo lịch ô (18:30 hôm sau khóa lại như thường).
     - (h) Lặp (a), (d) ở đêm 29. Ngày 27 không có đêm, không có hành động.
     - (i) Cảnh giác 1: lính T1 tuần hành lang buồng ban đêm (`R_T1_hlbuong`, dữ liệu có sẵn) có mặt ở đêm 28 khi Út ra (kiểm lính có mặt, không kiểm kết quả).
     - *(Thêm theo review 16.4, D26-a: Út không đi khắp lao.)*
       - (j) Út đã ra (cửa buồng nữ mở), đi tới (39,18) trước cửa xưởng và (39,28) trước cửa nhà ăn: hai ô (40,18), (40,28) là `d`, không qua được, không có hành động mở. Sáng 29 (5:30) hai ô đó mở lại. Đầu đêm 30 hai ô đó đi qua được.
       - (k) Út mang `scrap_iron`, túi còn chỗ, đứng ở dây phơi (36,30) lúc giây 30 đêm 28 và đêm 29, giữ E → không có hành động, bong bóng (T-056 #8, ý *"Dây phơi cất vô kho rồi."*). Đối chứng: 11:30 ngày 29 → nhặt được; 11:30 ngày 28 → không (khung chỉ ngày 29, D26 ý 2b).
       - (l) **Bất biến tương tác:** ở đêm 28, với mọi ô Út tới được (tập ô từ script của T-036b #23) và mọi hướng quay, các tương tác **có hành động** chỉ gồm: mở khóa (9,24), Leo ô `^`, chỗ giấu buồng nữ, bảng tin, trao và nói qua song ở các ô song hoặc cửa sắt trong vùng (luật chung 4.2), đối chất (đêm 29, T-043 #6). Có tương tác khác → ca đỏ, in tên tương tác và ô đứng.
       - (m) *(Thêm theo review 17.2, F1.)* **Nghi phạm vắng mặt ở pha `night`.** Ván seed bất kỳ, đêm 28 giây 1: không nghi phạm nào trên bản đồ, không ai trong danh sách người nghe và trong tính trần an toàn. Sáng 29 (5:30): hai nghi phạm chưa lộ hiện lại ở điểm đầu lộ trình; kẻ đã `chi_diem_lo` vẫn vắng. `R_SUSPECT_1` trùng từng điểm với lộ trình gốc (qua (40,28)). Kẻ thật thấy việc cấm lúc 20:55 (dựng bằng `debug`) → lúc 21:00 người bị thấy nhận +30 Nghi ngờ, Cảnh giác +1, không chờ hết 20 s. `sim:stuck` đêm 28 và 29, seed 1–3: 0 lần kẹt.
     - Hai cửa đóng ban đêm, khung giờ dây phơi và nghi phạm vắng mặt ban đêm **không** phụ thuộc cờ (cờ tắt thì Út không ra được, nên không ai chạm tới).
     - Cờ tắt: xem T-037 #5.
  8. [TĐ] Đêm đầu tiên (21:00 ngày 28) hiện hai dòng nhắc của bảng §1.6, mỗi ván một lần. *(2026-12-24)* Lần đầu mỗi ván người chơi cầm Út trong đêm 28–29: dòng đường B của §1.6, chỉ trên máy đó, không chồng lên hai dòng trên.

### T-043 — Ngày 29
- **Mục tiêu:** ngày 29 có nhiều việc tùy chọn tranh nhau thời gian, có dấu hiệu phản bội mà người chơi phải **tự để ý**, và có đối chất.
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-041, T-042, T-046 (cùng sửa `m2Panels.ts`; T-046 làm trước) · **Cỡ:** L
- **File:** `src/sim/full/puzzles.ts`, `src/sim/full/day.ts`, `src/sim/interact.ts`, `src/ui/m2Panels.ts` (W4, bảng kế hoạch)
- **Tiêu chí:**
  1. [TĐ] **W4:** 6:00 ngày 29, nếu P5 đã xong, bánh tét trả về ở cổng bếp (Hai Lò ở bếp nhận). Bóc 2000 ms → bài vè (story §10.6) → chọn 1 trong 6 điểm trên bản đồ. Đúng → thúng được đánh dấu trên bản đồ Tab và trong thế giới đêm 30. Sai → không phạt, chọn lại. Có 3 bậc gợi ý (Khải mở ngay bậc 1). P5 chưa xong thì W4 không mở, trừ đường dự phòng lúc 21:00. *(Chốt theo QA T-039 G1.)* Đồng hồ gợi ý 60/120/180 s chạy **từ lúc có người mở bài vè lần đầu** (bóc bánh xong), không chạy từ 6:00 ngày 29 (`full/khai.ts:554`). Ca kiểm: bánh tét về lúc 6:00, chưa ai bóc tới 11:00 → bậc 0; bóc lúc 11:00, chờ 60 s → bậc 1.
  2. [TĐ] **P6:** `clothesline` ở sân trong, giờ cơm hoặc 17:30–18:30 ngày 29 (2 cuộn). *(Sửa theo review 16.4.)* Khung giờ đọc `FULL_PICKUP_WINDOWS.day_phoi`; chặn theo khung đã cài ở T-042 #7 (k), kể cả ban đêm. T-043 chỉ dùng lại, không viết khung thứ hai. R4 8000 ms ở lò rèn (Út) → `grapple`, là đồ nặng: Tí không mang được, không trao qua song.
  3. [TĐ] **P8:** 3 ngăn tủ VP, mỗi ngăn khóa sắt 8000 ms cộng dồn (Út).
     - Ngăn dưới có `ledger_3`. Ngăn trên và ngăn giữa có chữ (`MAIN_PUZZLES.P8.extraText`).
     - Văn phòng là nơi cấm (+40 nếu thư ký hoặc lính thấy). Làm được 10:00–11:00 (thư ký vắng) hoặc khi Khải đang Ăn nói với thư ký.
     - Ghi trạng thái "Khải đã nói chỗ phần 3" theo story §13 để màn "Sự thật" dùng.
  4. [TĐ] **P10:** Út xem bảng tin (giữ E 2000 ms) → `seen_stamp`. Giờ cơm 28 hoặc 29, giữ E 4000 ms ở bát khoai → `potato_stamp` (đồ cấm). `paper` lấy ở bàn thư ký hoặc trạm xá (2 tờ). Khải làm R5 (T-039) → `fake_pass`.
  5. [TĐ] **Dấu hiệu** (chỉ khi `bep_khai`):
     - 11:00 bát của Hai Lò có khúc cá. `sign_fish_seen` **chỉ** bật khi một nhân vật tương tác bát đó (dòng *"Ông để nguyên, không đụng đũa."*) hoặc ping vào nó trong giờ cơm 29.
     - Từ 12:00, lính tuần sân sau thêm điểm dừng ở chân tường biển. `sign_wall_seen` **chỉ** bật khi tương tác hoặc ping lính đó từ 12:00 ngày 29.
     - Không có `bep_khai` → không có bát cá, không có điểm dừng. Bỏ phần tự bật theo giờ (`m2Features.ts:94–104`).
  6. [TĐ] **Đối chất** từ 19:00 ngày 29, **tới hết đêm 29 nếu chưa dùng** (D26 ý 5, cờ đường B bật):
     - Nút *"Hỏi chuyện chú Hai Lò"* chỉ hiện khi Hai Lò đang ở buồng nam và điều kiện nhánh A hoặc B đúng như GDD 7.4. Mỗi ván 1 lần.
     - Cứ 20 s lính hành lang đi ngang → khung thoại tạm dừng, hiện dòng *"(lính đi ngang)"*.
     - Nhánh A: người chọn theo D11. Thú nhận → `bep_thu_nhan`, Hai Lò −20. Chối → không đổi cờ. Ca kiểm D11:
       - (a) Chơi đơn, nhân vật chính không phải Hai Lò → không hiện nút chọn; AI Thú nhận.
       - (b) Online, người cầm ban đầu Hai Lò không chọn trong 20 s → tính Thú nhận.
       - (c) Online, người đó đang rớt mạng lúc tới khung chọn → Thú nhận ngay, không chờ 20 s.
       - (d) Lựa chọn chỉ gửi tới máy người cầm ban đầu Hai Lò; máy khác chỉ thấy kết quả khi cảnh diễn tiếp.
     - Nhánh B: cảnh với câu thay thế ở story §7.3.a, Hai Lò −10.
     - Khung 1 nhánh A dùng câu thay (T-056) khi nhánh mở bằng `gan_bo[hai_lo] ≥ 60` mà chưa thấy đủ 2 dấu hiệu.
     - ~~Không cài nhánh "Út dự từ cửa sổ" ở M2~~ *(bỏ 2026-12-24: chủ dự án giữ đường B, mâu thuẫn lịch giải ở D26 ý 5)*. **Đối chất ban đêm 29 và Út ở cửa sổ:**
       - Ban đêm 29, nút hiện cho nhân vật trong buồng nam, hoặc cho Út khi Út đứng trong `FULL_NIGHT_PATH_B.windowRing` (T-036b #23). Điều kiện thêm ban đêm: mọi nhân vật buồng nam không biệt giam đang ở trong buồng nam.
       - Lúc cảnh bắt đầu Út ở `windowRing` (chưa bị dẫn về) → khung 5 nhánh A là lời Út (story §7.3.a, T-056 #1). Không thì lời Khải. Nhánh B không đổi.
       - Đối chất ban đêm dừng đồng hồ truyện (`confrontation.active` chặn `advanceClock`, đã có trong code): giây đêm đứng yên trong cảnh (lịch rọi đèn, trần 60 s cũng đứng). Nhân vật trong cảnh miễn phát hiện tới hết cảnh (GDD 5.9.4).
       - Ca kiểm:
         - (e) Không ai hỏi tới 21:00 → 21:05 nút vẫn còn (trong buồng nam). Đã hỏi lúc 19:30 → ban đêm không còn nút.
         - (f) Đêm 29, nhánh A (`bep_khai`, đã thấy 2 dấu hiệu), Út ở `windowRing`, Tí, Hai Lò, Khải ở buồng nam: Út bấm được nút; khung 5 là lời Út; AI Thú nhận → `bep_thu_nhan`.
         - (g) Cùng ca (f), Út ở buồng nữ; Khải bấm trong buồng nam → khung 5 là lời Khải.
         - (h) Tí đang ở ngoài buồng (đường A) → ban đêm nút không hiện cho ai.
         - (i) Đối chất bắt đầu ở giây đêm 30, cảnh dài 25 s → hết cảnh vẫn là giây đêm 30; lần rọi buồng nữ giây 56 xảy ra 26 s **sau** khi cảnh hết, không phải trong cảnh.
         - (j) Cờ tắt (T-037 #5): nút đóng lúc 21:00; khung 5 luôn là lời Khải.
       - ~~*Phụ thuộc kỹ thuật:* nếu móc T-038 #13 không dừng giây đêm 28–29, T-043 báo Producer.~~ *(Đóng theo review 16.4.)* Critic đã kiểm code: `engine.ts` không gọi `advanceClock` khi `state.confrontation.active`, nên giây đêm, lịch rọi và trần 60 s đứng trong cảnh; phím Đợi bị chặn khi đang đối chất. Không cần sửa T-038. **Không đổi tiêu chí T-038.**
  7. [TĐ] Hai Lò đã chọn Im lặng → tối 29 có một câu thoại nặng nề (story).
  8. [TĐ] 21:00 ngày 29, bảng kế hoạch (Tab) tự mở một lần và hiện:
     - Mảnh đã có và mảnh còn thiếu.
     - Đường nào còn khả thi: mái cần `file` + `workshop_key` + `grapple`; cổng phụ cần `file` + `giup_bay_than` + `fake_pass`.
     - Nếu nhóm hết `file`: dòng *"Không còn dũa. Đêm 30 sẽ dùng dũa cùn (chậm hơn)."*
     - Còn `file` (D7): *"Dũa đang ở: [chỗ]. Út ngủ buồng nữ, phải chuyền qua song."* (bỏ vế sau nếu Út đang giữ).
     - Một dòng: *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."* (D5, D24).
  9. [TĐ] H3 = a: người nhận tội ở hầm suốt lao động sáng 29 và gặp câu đố hầm.
  10. [TĐ] Trò chuyện Khải ↔ Tí ở 3 ngày khác nhau (27, 28, 29) → `day_chu`. Sau đó Tí tự viết được thư (giữ E 5000 ms ở bàn viết).
  11. [TĐ] Dòng nhắc 6:00 ngày 29 ở bảng §1.6 hiện một lần, chỉ khi P5 xong. **Không** có dòng nhắc hay mũi tên nào cho 2 dấu hiệu.
  12. [NG] **Ngân sách giờ (§1.7).** Ở T-059 #3, ghi với mỗi người chơi lần đầu: những việc tùy chọn ngày 29 đã làm, khung nào hết giờ, và có `grapple` lúc 21:00 ngày 29 hay không. Đạt khi **không** người chơi lần đầu nào làm hết mọi việc tùy chọn ngày 29. Có người làm hết → báo designer dùng đòn bẩy ở §1.7. ≥ 1/3 số lượt chưa có `grapple` lúc 21:00 ngày 29 → báo designer dùng đòn bẩy "dây phơi từ ngày 28".

### T-044 — Dữ liệu 3 nghi phạm, nhịp bước, câu Ông Cả
- **Mục tiêu:** mọi chữ và nhịp về kẻ chỉ điểm có **một nguồn**, đúng story §4 và GDD §5.5.
- **Phụ trách:** narrative-writer (lời) + game-designer (số) + sound-designer (`AUDIO.md`) · **Phụ thuộc:** T-034 · **Cỡ:** S
- **Trạng thái:** Producer báo phần lời và dữ liệu **xong 2026-12-23** (build và test qua). `SUSPECT_INFO` có nhịp bước, nhãn, khoảng ms theo nghi phạm, `ongCaGaitFrames`, `ongCaNotAWordFrame`, `ongCaClue1Line`, câu H3; thêm `ONG_CA_INFORMER_LINES` (nhánh `chi_diem_lo` và lúc 5:30, D17) và `GAIT_TEACHING_M2` (đề xuất, **designer duyệt**, dùng ở T-041 #5 và T-045 #3). Phần nối dây vào code là của T-045 #11. QA kiểm #1–#3, #5 khi chạy T-045; #4 và #6 kiểm riêng.
- **File:** `src/data/storyFull.ts` (`SUSPECT_INFO` **ở lại đây**; chỉ chuyển sang `suspects.ts` nếu tech-lead muốn re-export), `src/data/puzzles.ts` (W3 đọc bảng nhịp; bỏ `clue1BySuspect` trùng), `src/data/storyM1.ts` (`STORY_CLUES` đọc từ bảng mới nếu cần), `docs/AUDIO.md`
- **Tiêu chí:**
  1. [TĐ] Mỗi nghi phạm có, đúng story §4: nghề và lý do vào tù công khai, động cơ, manh mối 1, mô tả manh mối 2 **và câu Ông Cả riêng** (Tư Kéo *"Bước người kéo xe…"*, Đồ Lương *"Một bước chân, một tiếng gậy…"*, Năm Cười *"Hắn ngân nga ngoài hành lang…"*), dòng của Út, câu bị vạch đúng, câu bị vạch sai, câu sau khi kẻ thật lộ, câu khi bị Ăn nói giữ chân, câu khi nghe bẫy tin giả. Manh mối 1 chỉ có **một** bản (bỏ `CELLAR_RIDDLES.rewards.clue1BySuspect` trùng).
  2. [TĐ] Bảng nhịp bước theo `SuspectId` (khoảng = ms **sau** mỗi tiếng, n − 1 phần tử):

     | Nghi phạm | Mẫu | Khoảng (ms) |
     |---|---|---|
     | `tu_keo` | `......` | 180, 180, 450, 180, 180 |
     | `do_luong` | `....` | 150, 520, 150 |
     | `nam_cuoi` | `..-..-` | 200, 200, 650, 200, 200 |

     Mỗi người có nhãn phụ đề riêng. Ca sim kiểm cả 3 theo luật §5.5: 4–6 tiếng; 2 chu kỳ giống nhau; bước 150–220 ms; nghỉ giữa chu kỳ 450–650 ms; tiếng dài chỉ ở cuối chu kỳ, và sau nó ≥ 650 ms hoặc là tiếng cuối cùng.
  3. [TĐ] Bản M1 đọc mục `tu_keo` với dữ liệu và nhãn **giữ nguyên từng byte** so với `W3_STORY` hiện tại → 4 replay vàng M1 giữ hash.
  4. `AUDIO.md`: sửa luật nhịp bước theo D1 (mẫu ngắn; tiếng dài chỉ ở cuối chu kỳ, dùng `knock_cellar_long`, sau nó ≥ 650 ms; tiếng trước tắt dần 20–30 ms).
  5. Mọi chuỗi mới đã rà 12+, ≤ 80 ký tự, ≤ 2 dòng, không có ký tự ngoài phông (`<`, `>`, mũi tên).
  6. [NG] Ba người nghe mỗi nhịp một lần (phát sau "Ai · Đi · Đêm" như trong W3), rồi chọn mô tả đúng trong 3 mô tả. ≥ 2/3 số người đúng cả 3 nhịp, và không ai nhận nhầm nhịp nào là một từ đã học.
     - Người thử phải **đã học đủ 12 từ** trước khi nghe. Lý do: `··—` của Năm Cười chính là "Đâu" phát nhanh, Tư Kéo là "Ai" nhanh, Đồ Lương là "Có" nhanh. Chưa học thì phép thử "không nhận nhầm" không có nghĩa. Trước nhịp Năm Cười, phát "Đâu" ở nhịp thường một lần (story §10.4.a).
     - Ghi thêm: bản dài của âm hầm (`knock_cellar_long`) có đọc ra được là tiếng "ngân" không.

### T-045 — Kẻ chỉ điểm xoay vòng (code và giữ bí mật)
- **Mục tiêu:** mỗi ván một kẻ chỉ điểm khác. Không chỗ nào trong **giao diện và snapshot** lộ hắn ngoài những đường đã thiết kế. **Giới hạn nói thẳng:** việc này **không** chống người mở devtools đọc bản lưu `stage_save`, vì bản lưu vẫn gửi đủ mọi bí mật tới mọi máy (GDD 5.9.2, T-027 hoãn). Báo cáo QA phải ghi đúng câu này, không ghi chung là "giữ bí mật".
- **Phụ trách:** gameplay-programmer (tech-lead phần mạng) · **Phụ thuộc:** T-044, T-038 · **Cỡ:** M
- **File:** `src/sim/full/informer.ts`, `src/sim/storyEvents.ts`, `src/net/snapshot.ts`, `src/net/protocol.ts`, `src/data/enemies.ts` (dòng tai nghi phạm), `src/sim/night30Full.ts` (chỉ nhánh lính kẻ chỉ điểm báo, #10), các file nối dây ở #11
- **Tiêu chí:**
  1. [TĐ] `chi_diem_id` chọn theo seed khi tạo ván `full`. Cùng seed → cùng người. Có 3 seed được ghi lại, ra đủ 3 người.
  2. [TĐ] **Bí mật trên mạng: phép thử không phụ thuộc** (`net:test`; thay kiểu kiểm theo chuỗi chữ của bản trước, review 14.4). Cùng seed, cùng chuỗi lệnh người chơi, chạy **3 lần**, mỗi lần ép một giá trị `chi_diem_id` bằng `debug` lúc tạo ván (được dùng để dựng tiền điều kiện). Máy khách B: chưa đọc manh mối nào, không cầm Út, không có nghi phạm nào trong khung camera, không ở góc gõ lúc W3. So **từng byte** mọi thứ gửi tới B (snapshot, dòng log, gói riêng) giữa 3 lần chạy:
     - (a) **Đoạn không có báo cáo** (ít nhất trọn ngày 27 và ngày 28 tới 19:00, không giọng, không việc cấm nào trong tầm nhìn nghi phạm): **giống hệt nhau** ở cả 3 lần.
     - (b) **Đoạn có báo cáo:** dựng tiền điều kiện để **cả 3** nghi phạm cùng thấy một việc cấm, nên ở cả 3 lần đều có báo cáo. Sau khi bỏ các trường được phép khác nhau, phải giống hệt nhau. Trường được phép khác nhau, và **chỉ** những trường này: vị trí, hướng, khung hoạt ảnh của 3 nghi phạm (kẻ thật đi thật về văn phòng, D3). Hệ quả công khai của báo cáo (+30, Cảnh giác, đèn khám, dòng không tên) phải giống nhau.
     - (c) **Hội ý đang bàn** (H1, và H3, H5 dựng bằng tiền điều kiện): snapshot gửi máy A **không chứa phiếu của B** (chỉ có "B đã chọn: có/không"). Phiếu chỉ gửi khi bắt đầu lật.
     - (d) Không máy khách nào nhận `eavesdropMeter` (thanh ẩn). Tiếng "xột xoạt" gửi bằng sự kiện.
     - Ngoại lệ có chủ ý, mỗi cái có ca kiểm riêng: dòng của Út chỉ tới người cầm ban đầu Út; dòng *"[Tên] đi về phía văn phòng."* chỉ tới máy có hắn trong khung camera lúc hắn bắt đầu đi; văn bản manh mối chỉ tới người đọc (manh mối 1) hoặc người nghe được tiếng gõ (manh mối 2) theo D4. *(Thêm theo review 16.5, D27-a.)* Trạng thái gặp mạ `fenceMeet` (đêm 30) chỉ tới máy **đang cầm** Tí; ca kiểm ở T-047c #17 (j).
     - *(Thêm theo review 16.5, D27-a.)* Bộ lọc gói riêng theo máy có hai loại người nhận: "người cầm ban đầu nhân vật X" (thẻ bí mật, dòng của Út, lựa chọn đối chất) và "máy **đang cầm** nhân vật X" (`fenceMeet` của Tí, dùng ở T-047c). Đổi người cầm thì loại thứ hai chuyển theo từ tick đổi. T-045 dựng sẵn loại thứ hai, có một ca đơn vị với một trường giả; T-047c chỉ đăng ký trường `fenceMeet`.
     - Bỏ bộ lọc dựa trên chuỗi "Tư Kéo" (`snapshot.ts:209, 222`).
  3. [TĐ] **W3 phần 2** đọc `SUSPECT_INFO[chi_diem_id]`: nhịp bước (`footstepPattern`, `tapDurationsMs`), phụ đề (`footstepLabel`, luôn bắt đầu bằng "nhịp bước:", không bao giờ hiện "?"), khung `ongCaGaitFrames[0]`, khung `ongCaNotAWordFrame` (chỉ bản `full`), khung `ongCaGaitFrames[1]`. Ký tự `-` trong mẫu phát `knock_cellar_long` (âm do T-055). 3 seed cho 3 bộ khác nhau. Bản M1 vẫn là Tư Kéo, không có khung `ongCaNotAWordFrame`, giữ hash. **Nhánh `chi_diem_lo` (D17):** dùng `ONG_CA_INFORMER_LINES.w3ChiDiemLo*`, không gõ nhịp bước, không mở manh mối 2, vẫn cho lộ trình gác đêm 30 và 4 từ.
  4. [TĐ] Manh mối 1 dưới bát giờ cơm 28 là văn bản của kẻ thật.
  5. [TĐ] **Câu đố hầm:** mỗi câu giải xong trả 1 manh mối **nhóm còn thiếu**: manh mối 2 nếu W3 chưa giải, rồi tới manh mối 1 (câu kể lại là `SUSPECT_INFO[id].ongCaClue1Line`, thay `clue1BySuspect` đã bỏ). Đủ cả hai → câu `bothCluesFound`. Đã `chi_diem_lo` → câu `chiDiemLo`.
  6. [TĐ] **Út nhận ra:** lần đầu Út đứng ≤ 32 px kẻ thật → hiện dòng của kẻ thật theo D4 (chơi đơn: chỉ khi nhân vật chính là Út). Ghi lại ngày nhận ra để màn "Sự thật" dùng. Dòng này **không** vào danh sách manh mối chung (xem #11).
  7. [TĐ] **Báo cáo (D3):**
     - Kẻ thật thấy việc cấm hoặc thấy mang đồ cấm (trao, cất) → rời lộ trình, đi về phía văn phòng trong 20 000 ms (đi thật trên bản đồ).
     - Hết 20 s → người bị thấy +30 Nghi ngờ, Cảnh giác +1 (lý do không nêu tên), bị khám lúc 17:00.
     - Trong 20 s đó, Khải Ăn nói hắn (đọc trạng thái `talkedBy` của T-039) hoặc Tí huýt sáo kéo được hắn → hủy bộ đếm. Việc này **chỉ** đặc tả ở đây.
     - H1 = b: từ sau H1 tới hết ngày 28 hắn không báo cáo, nhưng Nghe lỏm vẫn chạy.
     - Dòng *"[Tên] đi về phía văn phòng."* đã hiện trên ≥ 1 máy → nhóm có thêm 1 manh mối (D3, GDD 5.6 sửa đợt 9). Ca kiểm: chơi đơn, chưa đọc manh mối nào, thấy hắn đi báo → H3 b mở.
     - Không còn chuỗi "Tư Kéo" viết cứng trong code (kể cả `storyEvents.ts:668, 695, 705`).
  8. [TĐ] **Nghe lỏm:** thêm dòng tai nghi phạm vào `enemies.ts` (V1 2 / V2 4 / V3 8 ô, không nghe tiếng động; GDD 5.1), chỉ bản `full` đọc. T-051 dùng lại dòng này cho phản ứng và trần an toàn. Thanh > 50 → **cả 3 nghi phạm** trong 8 ô của người nói đều phát "xột xoạt" và nghiêng tai, không riêng kẻ thật. Thanh đầy → `lo_ke_hoach`; ghi lại nơi và ngày để màn "Sự thật" dùng.
  9. [TĐ] `chi_diem_lo` (D17): hắn thôi báo cáo và thôi nghe lỏm ngay. Hết lật phiếu H3 ngày 28: hoạt cảnh 3 s *"Lính dẫn [Tên] đi."*, rồi hắn rời bản đồ (không lộ trình, không là người nghe, không tính trần an toàn). 5:30 sáng 29: Ông Cả gõ *Không · Ai · Đâu* và nói câu chuyển trại (`ONG_CA_INFORMER_LINES`).
  10. [TĐ] Đêm 30, nếu `!chi_diem_lo`: lúc 23:40 (nếu `lo_ke_hoach`) hoặc 0:05 → dòng ở story §4.4, thêm 1 lính tuần bãi lạch.
  11. [TĐ] **Nối dây dữ liệu T-044** (danh sách của narrative-writer, story changelog T-044):
      - `storyEvents.ts:267–280`: W3 phần 2 đọc bảng theo kẻ thật (#3), bỏ `W3_STORY` cố định Tư Kéo ở bản `full`.
      - `t006Panels.ts:389`: phụ đề nhịp bước lấy `footstepLabel` của kẻ thật.
      - `m3Modals.ts:729`: bỏ các mục `ut_walk_*` khỏi danh sách manh mối chung (D4: dòng của Út chỉ hiện trên máy người cầm ban đầu Út).
      - `m2Features.ts:530–537` (sau khi T-035 tách là `full/informer.ts`): câu đố hầm dùng `ongCaClue1Line` (#5).
      - 5:30 sau khi lộ: `ONG_CA_INFORMER_LINES` (#9).
      - Câu H3 (`h3GuiltyReply`, `h3AccuseText`, `h3WrongAccuseText`) nối ở **T-046 #6**, vì H3 là code của T-046.
  12. [TĐ] **Ba rò rỉ đã có trong snapshot** (§2 dòng 71–73) được sửa, và phép thử #2 bắt được chúng nếu cài lại: `suspectReport` (`snapshot.ts:375`) không gửi tới máy khách; phiếu `h1State`, `h3State` (`votes`, `accusedSuspect`), `h5State` (`:365`, `:412–413`) không gửi trước khi lật; `eavesdropMeter` (`:350`) không gửi. Lọc ở tầng snapshot, không đổi trạng thái mô phỏng, nên 4 replay M1 giữ hash.
      - *(Thêm theo review 17.3, F2; bí mật của thẻ Tí, GDD 4.3.)* `flags.nho_gui_tin` (khối `flags` hiện chỉ giấu `bep_khai`) và thư trong túi Tí (`letter` ở `storyItems` của Tí) chỉ gửi tới máy người cầm ban đầu Tí và máy đang cầm Tí, tới màn "Sự thật". Ca kiểm `net:test`: B không cầm Tí → gói tới B không có `nho_gui_tin` (kể cả sau buổi thăm có đưa thư) và túi Tí không có mục thư; A cầm Tí → có cả hai. Thư ở túi Khải thì B vẫn thấy.

### T-046 — Hội ý H1, H3, H5 đầy đủ
- **Mục tiêu:** ba lần bỏ phiếu theo đúng luật chung §5.7, chơi đơn và online đều đúng.
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-045 · **Cỡ:** M
- **File:** `src/sim/full/council.ts`, `src/sim/storyEvents.ts` (H3), `src/ui/m2Panels.ts`
- **Tiêu chí:**
  1. [TĐ] Đồng hồ truyện dừng từ lúc tới giờ Hội ý (kể cả 20 s chờ) tới hết hoạt cảnh lật phiếu 2 s. Lính vẫn đi tuần.
  2. [TĐ] H1 và H5 có vòng 3 ô. Bắt đầu khi mọi nhân vật do người chơi điều khiển đã vào vòng, hoặc sau 20 s. Bàn 15 s (chơi đơn, hiện khuynh hướng AI) hoặc 30 s (online). H3 không có vòng.
  3. [TĐ] Mỗi nhân vật có mặt 1 phiếu. Nhân vật đang biệt giam hoặc đã bị bắt không bỏ phiếu. Phương án nhiều phiếu nhất thắng. Hòa: bên có `gan_bo` cao nhất; vẫn hòa → que diêm `rng(seed, 'tie', mãSựKiện)`, không phụ thuộc thứ tự gọi rng khác.
  4. [TĐ] Phiếu AI: trùng phương án của người dẫn thì theo. Khác thì theo nếu `gan_bo[người dẫn] ≥ 60` (Khải dẫn: ≥ 50). Người dẫn:
     - chơi đơn: nhân vật đang bỏ phiếu thay người chơi;
     - online: phương án được nhiều người chơi chọn nhất, và người dẫn là nhân vật người chơi có `gan_bo` cao nhất trong nhóm đó.

     Bong bóng xưng Con / Tau / Tôi / Tui, kèm chữ "theo bạn" khi AI bị thuyết phục.
  5. [TĐ] H1: hậu quả a, b, c đúng 5.7 (c: Khải +20 Nghi ngờ). Ca ngoại lệ: Khải dẫn, đã Che chở 1 lần trong sáng 27 → `gan_bo` 50 → AI đổi phiếu.
  6. [TĐ] **H3:**
     - Xếp hàng: 13 người; mọi cặp nhân vật người chơi cách ≥ 3 ô (theo seed); 8 s đầu mỗi người đổi chỗ 1 lần.
     - Cai Hứa đi dọc hàng 40 px/s. Luật "lúc phải im" dùng bảng tai Cai Hứa [M2].
     - a: chọn người nhận theo luật → biệt giam lao động sáng 29, +15 gắn bó.
     - b: chỉ mở khi nhóm có ≥ 1 manh mối (D4), hoặc hiện "Đã rõ" và chắc chắn đúng nếu bẫy đã làm lộ hắn. Nhiều người b chọn khác nhau → nghi phạm được nhiều phiếu b nhất; hòa → `gan_bo` rồi que diêm. Đúng → `chi_diem_lo`. Sai → Cảnh giác +1, mỗi người bỏ phiếu b −15.
     - c: Cảnh giác +1, cả nhóm −5.
     - **AI Khải** (D4, review 14.4): chọn b **chỉ khi nhóm đã đọc manh mối 1 hoặc 2**, và nêu tên nghi phạm mà manh mối đó chỉ tới. Nhóm chỉ có dòng của Út hoặc dòng "đi về phía văn phòng" → AI Khải chọn c như khi không có manh mối. Ca kiểm: chơi đơn, nhân vật chính là Út, Út đã nhận ra, chưa ai đọc manh mối 1/2 → b mở cho người chơi, phiếu AI Khải là c.
     - Bong bóng H3 đọc câu theo nghi phạm từ `SUSPECT_INFO` (T-044): `h3AccuseText` khi vạch, `h3GuiltyReply` khi vạch đúng, `h3WrongAccuseText` khi vạch sai.
     - Không làm hỏng phép thử phiếu kín của T-045 #2 (c): `net:test` của T-045 phải còn qua sau khi T-046 xong.
  7. [TĐ] **H5:**
     - Chỉ xảy ra lúc 23:55 khi có nhân vật chưa bị bắt đang ở ngoài 3 ô quanh ô song cửa sổ buồng nam (trong hay ngoài song đều tính). Không có pháo. Người ở xa bỏ phiếu mù.
     - a → `cho_nhau`: người đang ở điểm hẹn không tương tác được với song cho tới khi người muộn vào vòng, hoặc 60 s thực sau H5.
     - b → không khóa.
  8. [TĐ] Nhật ký Hội ý (H1, H3, H5, kèm đối chất và bẫy tin giả) có trong trạng thái và log số đo (như T-024 làm cho H3).
  9. [TĐ] Dòng nhắc H3 ở bảng §1.6 (luật im trước Cai Hứa) hiện một lần mỗi ván, lúc H3 bắt đầu.

### T-047 — Đêm 30 đầy đủ: tách thành T-047a, T-047b, T-047c (review 16.7)
Bản trước là một việc L nằm trên đường găng (T-047 → T-048 → T-058 → T-059), lại gộp cả lõi đêm 30 với hai tính năng chủ dự án giữ. Tách ba việc để: phần dùng chung của đường B làm sớm (T-042 chờ nó); lõi đêm 30 không chờ lỗ rào; công tắc khẩn của lỗ rào cắt đúng ranh giới một việc. **Số tiêu chí giữ nguyên** để QA đối chiếu; chỗ khác trong spec ghi "T-047 #n" thì hiểu theo bảng này:

| Tiêu chí cũ | Việc mới |
|---|---|
| #1–#16, #18, #19 | T-047b (#1 gồm cả dòng đống củi trong hoạt cảnh; #14 gồm trạng thái "thúng đã đánh dấu" mà T-047c dùng lại; #16 phần lỗ rào của log ở T-047c #16c) |
| #17, #21 | T-047c |
| #20 (Leo, ô `^`, hàm dựng ô dành sẵn) | T-047a; riêng ca (d) "đêm 30 vẫn có ô `^`, lỗ rào là `V`" thành T-047b #20d |

### T-047a — Ô `^`, hành động Leo, hàm dựng ô dành sẵn (D26; làm sớm trong luồng A)
- **Mục tiêu:** phần dùng chung cho đường B (đêm 28–29, T-042) và đêm 30: ô mép mái có chỗ bám, hành động Leo của Út, và một hàm duy nhất đặt các ô dành sẵn theo cờ.
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-036b #22, #23, T-037 #1 (cờ có trong `FEATURE_FLAGS`) · **Cỡ:** S
- **File:** `src/data/tiles.ts` (thuộc tính `climb`, ký tự `^`), `src/sim/level.ts` (va chạm khi Leo), `src/sim/interact.ts` (hành động Leo, bong bóng người khác), `src/data/characters.ts` (số Leo), một file mới cho hàm dựng ô dành sẵn (đề xuất `src/sim/full/reservedTiles.ts`). **Không** sửa `night30Full.ts` (lời gọi ở đêm 30 là T-047b #20d).
- **Tiêu chí:**
  20. [TĐ] **Ô dành sẵn, mép mái `^` và hành động Leo.**
      - `tiles.ts`: thêm thuộc tính `climb?: boolean` vào `TileDef` và ký tự `^` = *"Mép mái có chỗ bám"*: `solid: true`, `blocksSight: true`, `sound: 'stone'`, `climb: true`, khung tạm (art ở T-054 #7).
      - **Hàm dựng ô dành sẵn** (một hàm, dùng chung): với mỗi dòng `FULL_RESERVED_TILES` có cờ `FEATURE_FLAGS[flag]` bật, đặt `onTile` vào `tileOverrides` khi khớp `when` (`'always'` mọi lúc; `'night30'` chỉ khi được gọi cho đêm 30). Gọi lúc bắt đầu ván `full` và sau khi tải điểm lưu. Bản M1 không gọi.
      - **Leo:** chỉ Út. Út đứng sát một ô `climb`, quay mặt vào nó, giữ E 1500 ms (N1; số Leo ở `characters.ts`) → tới ô đi được cách 2 ô theo hướng quay. Ô đích đặc hoặc có người → không có hành động. Thả là hủy, không cộng dồn. Leo không là việc cấm.
      - Người khác bấm E ở ô `^` → bong bóng *"Chỉ Út leo được."* (T-056 #8). Lính không qua, không leo. Với AI Theo, ô `^` là `cut` (D21).
      - Ca kiểm:
        - (a) Út ở (18,22) quay Bắc, giữ E 1500 ms → ở (18,20); ngược lại từ (18,20) quay Nam → (18,22). Đổi x = 16, 17 cũng được.
        - (b) Tí ở (18,22): đi lên không qua; bấm E → bong bóng, không di chuyển.
        - (c) Út thả E ở 1000 ms → vẫn ở (18,22), tiến độ về 0.
        - (d) *(Chuyển sang T-047b #20d.)*
        - (e) Đặt `enableNightPathB` tắt trong ca thử → (16..18,21) là tường (cùng ca T-037 #5). Phần lỗ rào của ca này ở T-047c #17 (l).
        - (f) 4 replay M1 giữ hash.
        - (g) Ván `full` mới và sau khi tải điểm lưu giai đoạn bất kỳ của ngày 27–29 → ô `^` có; ô lỗ rào là tường (dòng `when: 'night30'` không được đặt ngoài đêm 30).
        - (h) Ca đơn vị gọi hàm cho đêm 30 trên một `tileOverrides` rỗng → có cả ô `^` và ô lỗ rào `V`; tắt từng cờ → chỉ dòng của cờ đó biến mất (chứng minh đọc trường `flag` của từng dòng).

### T-047b — Đêm 30 lõi
- **Mục tiêu:** đỉnh điểm 10 phút: dũa theo nhịp pháo (có lợi thật nhờ đổi gác 0:05, D24), thúng vào lúc Giao thừa, hai đường ra, đèn pha, Cai Hứa, phục kích, AI Theo tự đi qua (D21). Út tới cửa sổ được bằng mép mái `^` (D26, code Leo của T-047a).
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-036b #1–#17 và #21 (không gồm #18–#20, vì #18 chờ T-047b #13, còn #19, #20 chờ lượt chơi thử T-047b #16; review 17.5), T-039, T-045, T-047a · **Cỡ:** L
- **File:** `src/sim/night30Full.ts`, `src/sim/interact.ts` (`prepareNight30File`, `triggerForbiddenSeen`, mở khóa), `src/sim/stealth.ts` (đuổi, gác 1 điểm), `src/sim/engine.ts` (`stepAiActors`, AI Theo, D21), `src/data/night30.ts` (`boatArriveSec`, `boatLeaveSec`, `alarmBoatWaitSec`, `preMidnightAlarmCutsceneMs`, `guardChangeSec`)
- **Tiêu chí:**
  1. [TĐ] **Hoạt cảnh ngày 30:** 40 s, không điều khiển, 5 dòng gốc `DAY30_MONTAGE_LINES` (story §7.4). Nếu nhóm không còn `file` ở đâu cả (túi, chỗ giấu, bánh tét) → dòng *"Út mài lại một cái dũa từ sắt vụn."* và Út vào đêm với `file_dull` (45 000 ms). Còn `file` thì **không tự chuyển** sang Út (D7). *(2026-12-24, D27)* Cờ lỗ rào bật → chèn dòng đống củi `DAY30_MONTAGE_FENCE_LINE` ngay sau dòng ô thoáng bị đóng ván; tổng vẫn 40 s. *(Sửa theo review 17.5, F4.)* **Ngoại lệ có ghi:** đây là chỗ duy nhất đọc thẳng `FEATURE_FLAGS.enableMarketFenceHole` ngoài hàm dựng ô dành sẵn (hoạt cảnh là chữ, không phải ô). T-037 #2 tính đây là một chỗ đọc của cờ.
     - *(Quyết 2026-12-24, theo câu hỏi của writer.)* **Thứ tự và nhịp.** Hai chỉ số chèn tính trên mảng gốc, chèn chỉ số lớn trước: dòng dũa cùn ở 3 (sau "Trưa"), rồi dòng đống củi ở 2 (sau dòng ván bít ô thoáng). Đủ cả hai thì 7 dòng: Sáng, ván bít, đống củi, Trưa, dũa cùn, Chiều, Tối. Chia đều 40 s → **≈ 5,7 s mỗi dòng. Chấp nhận**, không kéo dài hoạt cảnh: dòng dài nhất ≈ 78 ký tự → ≈ 14 ký tự/s, dưới nhịp đọc 17 ký tự/s dùng cho cảnh gặp mạ; 7 dòng chỉ xảy ra ở ván vừa mất hết dũa vừa bật lỗ rào. Thường gặp nhất là 6 dòng (≈ 6,7 s).
     - Ca kiểm: 4 tổ hợp (có/không dũa cùn × cờ lỗ rào bật/tắt) cho đúng số dòng (5, 6, 6, 7), đúng thứ tự trên, tổng 40 s ± 1 tick.
  2. [TĐ] **Đầu đêm:** Tí, Hai Lò, Khải ở buồng nam; Út ở buồng nữ; mọi AI ở chế độ Chờ. `canh_giac = min(canh_giac, 1)`. Cảnh giác 1 → thêm T1 đi `R_T1_dem30` và dòng HUD 4 s. HUD hiện các dòng đêm 30 ở bảng §1.6, **giãn ra theo lúc cần** (bài học M1a: không dồn):
     - 21:00: *"Nghe diêm xòe thì dũa."* và dòng dũa của D7.
     - 21:00 + 6 s: *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."*
     - Lần đầu song mở (2 thanh đã nhấc), một lần mỗi ván: *"R: gọi đồng đội theo. Họ tự qua cửa sổ, xuống dây, lên thúng."* *(sửa theo review 15.5 #4)*
     - Ca kiểm: 3 dòng đầu hiện đúng giờ; dòng R chỉ hiện khi thanh thứ 2 vừa nhấc xong, không hiện lại nếu tải lại điểm lưu 21:00 trong cùng ván.
  3. [TĐ] **Dòng thời gian 6.3** (giữ cái đã đạt ở kiểm toán):
     - 17 tràng lẻ bắt đầu ở giây 12 + 20n, mỗi tràng 4 s, có tiếng diêm báo trước 2 s.
     - 23:50–23:55: Lặng 10 s, không điều khiển. Rồi H5 (nếu đủ điều kiện).
     - 23:55–0:00: 10 s, không pháo, giờ ngủ.
     - 0:00–0:10: 150 s, che mức 3. **Thúng vào gốc đúng ở giây 360** (`boatArriveSec`).
     - **0:05 (giây 435, `guardChangeSec`): đổi gác** (D24). Sinh `g_dem30_doigac` theo dữ liệu T-036b #21, HUD *"Đổi gác. Ca đầu năm xuống bãi lạch."*. Mọi ván, kể cả khi đã báo động sau 0:00. Tính theo giây đêm, không theo đồng hồ hiển thị. Lính kẻ chỉ điểm báo (T-045 #10) là lính riêng, sinh thêm.
     - 0:10–0:15: 75 s pháo thưa, giọng −1, **không** che tiếng dũa.
     - Thúng rời đúng 0:15 (giây 585, `boatLeaveSec`).
     - Trước giây 360: không có thúng ở bãi; đốm đèn ghe ngoài lạch (vị trí T-036b #17) sáng.
     - Ca kiểm đổi gác: (i) chạy yên tới giây 434 → bãi có đúng 1 lính tuần (ván `chi_diem_lo`); giây 436 → 2. (ii) Ván `!chi_diem_lo && !lo_ke_hoach` → giây 436 có 3 lính bãi (đổi gác + kẻ chỉ điểm). (iii) Báo động lúc giây 400 → đồng hồ hiển thị đã ở 0:14, lính đổi gác vẫn sinh ở giây đêm 435.
  4. [TĐ] Út mở khóa buồng nữ (8000 ms, N1), rồi tới ngoài cửa sổ buồng nam bằng một trong hai đường *(2026-12-24, D26)*: (i) dọc hành lang → leo mép mái `^` (1500 ms, T-047a #20) → mái thấp; (ii) cửa (19,22) → sân → chỗ tụt (19,20) (điểm bám 1500 ms nếu T-036b #19 có). Ca kiểm: mỗi đường một lần, chỉ bằng lệnh người chơi, Út tới (16,17) trước giây 52. Đường (ii) chạy cả khi `enableNightPathB` tắt (đường dự phòng, D26 "Đêm 30").
  5. [TĐ] **Song:** 2 thanh, mỗi thanh 30 000 ms dũa cộng dồn (45 000 với dũa cùn), chỉ Út dũa. **Chỉ Hai Lò** nhấc, mỗi thanh 3000 ms (sửa `night30Full.ts:479`: hiện ai có `file` cũng nhấc được). AI Hai Lò nhấc khi được ping "Làm ngay" ở ≤ 24 px. Đủ 2 thanh → ô cửa sổ thành lối đi; ai qua cũng mất 1000 ms. Dũa được trao qua song theo luật 4.2.
  6. [TĐ] Dũa ngoài tiếng che: ân hạn 300 ms. Quá 300 ms → Cảnh giác +1 (tối đa 1 lần mỗi 20 s), lính gần nhất đi xem.
  7. [TĐ] **Báo động (D5):** Cảnh giác lên 2 trong đêm 30 **từ bất kỳ nguồn nào** (dũa, đèn pha…; sửa lỗi hiện chỉ nhánh dũa gây báo động).
     - **Trước giây 360** (kể cả lúc "Lặng.", H5, 23:55–0:00): hoạt cảnh 5000 ms không điều khiển (kẻng, đốm đèn ghe tắt, dòng *"Kẻng báo động. Đèn ghe ngoài lạch tắt."*) → kết thúc ván → hàm xếp (T-048).
     - **Từ giây 360** *(công thức theo review 15.5 #3, D5)*: với `t` = giây đêm lúc báo động (không cộng thời gian H5, như `night30Full.ts:277`), thúng chờ `chờ = min(alarmBoatWaitSec, boatLeaveSec − t)` giây thực. `t < 570` → đồng hồ hiển thị nhảy tới 0:14 rồi chạy đều tới 0:15 đúng lúc hết `chờ`; `t ≥ 570` → không nhảy. Hết `chờ`: ai chưa lên thúng bị bắt, thúng rời.
     - Số `boatArriveSec = 360`, `boatLeaveSec = 585`, `alarmBoatWaitSec = 60` (thay `alarmRemainingSec`), `preMidnightAlarmCutsceneMs = 5000` ở `night30.ts`.
     - Ca kiểm (thay ca "22:00 → KT2" cũ):
       - (a) Báo động lúc 22:00 khi một nhân vật đứng sẵn ở gốc thúng → hoạt cảnh 5 s → **KT4**.
       - (b) Báo động lúc 23:57 (sau H5) → KT4.
       - (c) Báo động lúc 0:03 (`t = 405`) khi một nhân vật ở bãi lạch → nhảy 0:14, thúng chờ 60 s, lên được → KT2.
       - (d) Báo động lúc 0:13 (`t = 555`) → nhảy 0:14, thúng chờ **30 s** thực, rời ở giây 585, **không** kéo dài thêm 60 s.
       - (d2) Báo động lúc 0:14:30 (`t = 577,5`) → không nhảy, thúng chờ **7,5 s** thực, rời ở giây 585.
       - (d3) Có H5 dài 20 s trước 0:00, rồi báo động lúc 0:03 → `t` vẫn là 405 (thời gian H5 không tính), thúng chờ 60 s.
       - (e) Bấm E ở gốc thúng lúc 23:30 → *"Chưa có thúng. Giao thừa mới chèo vô."*; không lên được.
  8. [TĐ] **Đèn pha:** quét 30°/s (Cảnh giác 2: 40°/s), **nón 18°, tầm 160 px** (D25; dữ liệu `enemies.ts` `searchlight`, đã có). Một nhân vật ở trong nón (có đường nhìn) ≥ 300 ms → Cảnh giác +1 (tối đa 1 lần mỗi 10 s), lính tuần gần nhất chạy tới chỗ bị chiếu. Ca kiểm: nhân vật đứng yên ở 80 px và ở 150 px trên dải quét, không có chỗ nấp → cả hai lần đều bị +1 (thời gian chiếu ≈ 600 ms ở cả hai khoảng cách); đứng sau mô đá (27,4) ở (29,3) → không bị.
  9. [TĐ] **Đuổi và bắt (D9):**
     - Lính tuần thấy nhân vật → đuổi 85 px/s; Cai Hứa đuổi 90 px/s. **Chạm** mới bắt. Mất dấu 5000 ms thì bỏ đuổi.
     - Lính không qua cửa khóa, không leo.
     - Gác đứng thấy → rời chỗ đuổi, tối đa 6 ô.
     - Giọng V2 trở lên → đuổi theo luật 5.8.3.
     - Bị bắt → rời đêm 30. Vật cốt truyện người đó mang bị mất (không tính vào `so_phan_so`).
  10. [TĐ] **Cai Hứa** xuất hiện lúc 23:00 (giây 240), đi lộ trình T-036b (vòng ≈ 31 s, D25), tuần 45 px/s, nón 96 px 70°, đèn bán kính 40 px (thấy được trong bóng tối). Bị Ăn nói giữ 6000 ms. Không bị Vật ngã. Khi `bep_khai && !bep_thu_nhan`: từ 0:00 đứng ở điểm phục kích (dấu hiệu nhìn thấy được; điều kiện phục kích ở #12 **không** phụ thuộc vị trí này).
  11. [TĐ] **Đường mái:** chìa xưởng mở cửa xưởng (1000 ms) → thang → mái xưởng. Người đầu tiên vào ô ngưỡng "đỉnh mái" → `duong_ra = 'mai'` (nếu còn `none`). Ở mép tường biển, người giữ `grapple` gắn dây (2000 ms). Mỗi người xuống dây mất 3000 ms.
  12. [TĐ] **Phục kích và KT5 (D8, D20):** điều kiện là `bep_khai && !bep_thu_nhan && duong_ra == 'mai'` **và** người đầu tiên **xuống xong** dây (hết 3000 ms). Xét theo cờ, không theo vị trí hay giờ của Cai Hứa. Bỏ phép xét theo tọa độ viết cứng (`night30Full.ts:362–367`). Khi phục kích: hoạt cảnh, mọi nhân vật **chưa lên thúng** bị bắt (kể cả người đang xuống dây dở, người ở bãi, người còn trong buồng), ván kết thúc. Ca kiểm:
      - (a) Xuống xong dây lúc 23:20 (trước 0:00, Cai Hứa chưa đứng chân tường) → vẫn phục kích → KT5; khung 1 dùng câu thay "trước giờ" (T-056).
      - (b) Lúc 0:04 Khải lên thúng qua cổng phụ trong khi `duong_ra == 'mai'` (Tí đã lên đỉnh mái trước); lúc 0:06 Út xuống xong dây → phục kích; Khải **không** bị bắt; Tí, Hai Lò, Út bị bắt → hàm xếp ra **KT2 "Người ở lại"**, không ra KT5.
      - (c) `duong_ra == 'cong_phu'` → không có phục kích; sau 0:00 ai vẫn xuống dây sẽ gặp Cai Hứa đứng đó, bị bắt nếu bị chạm (luật đuổi #9).
      - (d) `bep_thu_nhan` → không phục kích dù đi mái.
  13. [TĐ] **Cổng phụ (D23):** cần `giup_bay_than` và một người giữ `fake_pass` đứng ở cổng trình giấy 3000 ms (N0) → Bảy Thận ngoảnh mặt, cổng mở `bayThanTurnAwayMs` (8000 ms, dữ liệu), trình lại được. Người đầu tiên qua ô cổng → `duong_ra = 'cong_phu'` (nếu còn `none`).
      - Đêm 30, Bảy Thận là **gác đứng** ở cổng phụ, hướng nhìn theo `postAngles`, **không rung** (sửa lộ trình 1 điểm ở `stealth.ts:1133`; ca kiểm: 200 tick liền hướng nhìn không đổi ngoài lịch xoay).
      - Có `giup_bay_than` → ông không đuổi, không bắt, không làm tăng Cảnh giác. Cổng chỉ mở khi trình giấy. Thiếu giấy mà bấm E → câu từ chối (T-056).
      - Không có `giup_bay_than` → gác bình thường (thấy thì rời chỗ đuổi ≤ 6 ô, chạm mới bắt); trình giấy không mở cổng.
      - Sau khi qua: level-designer bỏ cách giấu ông trong chòi `C` (T-036b #18).
  14. [TĐ] **Thúng:** chỉ có từ giây 360 (D5). Có W4, hoặc mạ Tí đã chỉ chỗ (D27, T-047c #17) → đánh dấu. Trạng thái "thúng đã đánh dấu" là một trường duy nhất; T-047c đặt cùng trường đó, không thêm đường đánh dấu thứ hai. Không có → không đánh dấu: kiểm từng gốc 1000 ms, gốc sai hiện *"Chỉ có cát và vỏ ốc."*. Lên thúng 2000 ms, chỉ từ giây 360. Người đã lên **biến khỏi bản đồ**: không bị bắt, không tương tác lại (sửa L9). Chơi đơn: nhân vật đang cầm lên thúng → camera ở lại thúng, người chơi chưa cầm ai cho tới khi bấm 1–4 (D21 luật 2d); lệnh di chuyển và tương tác lúc đó bị bỏ qua.
  15. [TĐ] Ván kết thúc khi: 0:15; hoặc hết thời gian chờ của báo động sau 0:00; hoặc hết hoạt cảnh báo động trước 0:00; hoặc ngay sau phục kích; hoặc khi mọi nhân vật đã bị bắt hoặc đã lên thúng → chuyển sang T-048.
  16. [NG] Chơi đêm 30 từ điểm lưu 21:00 với đủ đồ: khoảng 10 phút; nhịp pháo, đốm đèn ghe, đèn pha và Cai Hứa đọc được mà không cần giải thích. Người chơi hiểu vì sao phải chờ tới 0:00. Ghi lại để T-036b #19, #20 dùng.
      - *(Sửa theo review 15.3.)* Log số đo của mỗi lượt (ghi tự động, dùng lại ở T-059 #3): số ms đã dũa trước 0:00; Cảnh giác lúc vào đêm; mỗi lần báo động (nguồn: dũa / đèn pha / khác, và giây đêm); giây người đầu tiên và người cuối xuống bãi (dây hoặc cổng phụ); số người xuống bãi sau giây 435. *(2026-12-24)* Thêm: đường Út tới cửa sổ (sân / mép mái) và giây tới. Phần lỗ rào của log ở T-047c #16c.
      - Hỏi người chơi: có biết 0:05 đổi gác không, và có chủ ý dũa trong pháo lẻ vì thế không.
  17. *(Chuyển sang T-047c #17.)*
  18. [TĐ] **Lối ra buồng nam chỉ là cửa sổ (D19):**
      - *(Sửa theo review 15.5 #7, quy tắc chung 3.)* Danh sách ô bít và ô không mở khóa được ở đêm 30 **đọc từ dữ liệu T-036b #17** (`levelsFull.ts`). Không viết cứng tọa độ ở `interact.ts:641` hay trong `enterNight30Full`.
      - `enterNight30Full` đặt các ô bít trong danh sách đó (hiện là `vent_nam` (9,13)) thành tường, viết thành luật rõ (không dựa vào việc đêm 30 thay toàn bộ `tileOverrides`). Không hiện "[E] Chui"; Tí bấm E ở đó → *"Ô thoáng bị đóng ván."*
      - Cửa sắt buồng nam (9,21) không mở khóa được ở đêm 30, vì nằm trong danh sách dữ liệu. Ca kiểm: Út đứng ở hành lang cạnh (9,21), giữ E → không có hành động mở khóa. Ca kiểm thêm: xóa (9,21) khỏi danh sách dữ liệu trong ca thử → Út mở khóa được (chứng minh code đọc dữ liệu).
      - Cổng song (30,13) vẫn mở khóa được (Út, 8000 ms). Cổng phụ (30,8) vẫn không.
      - Đêm 28–29 và ban ngày: `vent_nam` vẫn chui được (đường A). Đêm M1 không đổi.
  19. [TĐ] **AI Theo tự "đi qua" (D21, viết lại theo review 15.2).** Chỉ bản `full`. AI đang Theo tự làm các thao tác đi qua ở điểm `pass` của vệt: qua cửa sổ (1000 ms), xuống dây (3000 ms), lên thúng (2000 ms). Mỗi ô thao tác một người một lúc, theo thứ tự hàng Theo. AI không tự mở khóa, dũa, nhấc song, móc dây, trình giấy hay dùng chìa. Năm luật khớp T-004 ở D21. Ca kiểm (ca đơn vị, tiền điều kiện dựng bằng `debug`, phần còn lại chỉ bằng lệnh người chơi):
      - **(a) Ca chính: chơi đơn, Tí dẫn, đường mái.**
        - Tiền điều kiện: giây 360; 2 thanh đã nhấc; `!bep_khai`; có W4. Tí giữ `workshop_key`, Khải giữ `grapple`. Hai Lò và Khải ở buồng nam, Chờ. Út đứng ngoài cửa sổ, Chờ. Người chơi cầm Tí.
        - Các bước và điều phải thấy:
          1. Tí bấm R cạnh Khải, rồi cạnh Hai Lò → Khải là người theo thứ 1, Hai Lò thứ 2.
          2. Tí qua cửa sổ (1000 ms) → Khải rồi Hai Lò tự qua, mỗi người 1000 ms, đúng thứ tự. Hai Lò đứng chờ lượt mà **không** về Chờ.
          3. Ngoài cửa sổ, Tí bấm R cạnh Út → Út là người theo thứ 3.
          4. Tí mở cửa thang bằng chìa (1000 ms), lên mái xưởng, đi tới (45,9) rồi bước sang (44,9). Khải dừng trong 24 px của điểm móc (45,8).
          5. Tí ping "Làm ngay" vào điểm móc → Khải móc dây (2000 ms) → Khải **trở lại Theo Tí, vẫn là người theo thứ 1** (luật 4). Tí không mang được dây móc (đồ nặng), nên chính bước này kiểm luật 4.
          6. Tí xuống dây trước (3000 ms). Khải, Hai Lò, Út lần lượt xuống, mỗi người 3000 ms. Út đứng chờ ở mép tường ≥ 6000 ms mà vẫn Theo, không bị tính kẹt (luật 1).
          7. Tí băng bãi tới gốc đúng và lên thúng (2000 ms) → Tí biến khỏi bản đồ. Người chơi **không bấm gì nữa**. Khải, Hai Lò, Út **không** về Chờ: họ đi nốt vệt và lên thúng theo thứ tự (luật 2).
        - Đạt khi: 4 người lên thúng trước giây 585, thứ tự Tí → Khải → Hai Lò → Út; cả ca có **0** lệnh đổi nhân vật; log không có lần nào AI chuyển sang Chờ; ván kết thúc ngay khi người cuối lên thúng (#15).
      - **(b) Đi nốt vệt thì bị xét như Chờ.** Như (a) tới bước 7. Lúc Hai Lò đang băng bãi sau khi Tí đã lên thúng, dựng đèn pha quét qua chỗ ông đứng ≥ 300 ms → Cảnh giác +1. Đối chứng: cùng tình huống khi Tí còn trên bãi và chưa bị phát hiện → không +1 (miễn của Theo).
      - **(c) Đổi sang một người đang đi nốt vệt.** Như (a) tới bước 7, rồi bấm 3 (Khải) khi Khải đang băng bãi → Khải thành "Bạn" và dừng lại. Hai Lò và Út vẫn đi nốt vệt và lên thúng.
      - **(d) Người dẫn bị bắt.** Tí dẫn Hai Lò; Tí bị lính bãi chạm → Hai Lò về **Chờ tại chỗ**, bong bóng "…", không đi tiếp vệt (luật 3).
        - *(Thêm theo review 16.3.)* **(d2) Làm dở thì làm xong.** Như (a) tới bước 6: Tí đã xuống bãi, Khải đang xuống dây (đã 1000/3000 ms), Hai Lò đứng chờ lượt ở mép tường. Dựng lính bãi chạm Tí (`debug`) → Khải xuống nốt, tới (45,6) đúng 3000 ms tính từ lúc bắt đầu, rồi Chờ tại (45,6); Hai Lò Chờ tại chỗ, **không** bắt đầu xuống. Log không có lần hủy thao tác nào.
        - **(d3)** Cùng ý ở cửa sổ: Khải đang qua cửa sổ (500/1000 ms) khi Tí (đã ra sân) bị chạm → Khải qua xong, Chờ ở ô ngoài cửa sổ (16,17). *(Sửa theo review 17.6: bỏ vế thúng, vì không xảy ra được, xem luật 3.)*
        - **(d4)** Điểm `pass` bị xóa khi người dẫn hủy: Tí bắt đầu xuống dây rồi thả E ở 1000 ms, quay lại mái → Khải (đang Theo) tới mép tường **không** tự xuống dây, đi tiếp theo vệt sau Tí.
      - **(e) Cổng phụ đóng trước khi người theo qua** (luật 5). Tiền điều kiện: `giup_bay_than`; Khải (người chơi, giữ `fake_pass`) đã ở phía bãi; cổng phụ vừa đóng; Hai Lò Theo Khải, đứng phía sân sau, vệt đi qua ô cổng.
        - Hai Lò đứng trước cổng ≥ 5000 ms, vẫn Theo, không về Chờ.
        - Khải quay lại trình giấy (3000 ms) → cổng mở 8000 ms → Hai Lò qua và theo tiếp.
      - **(f) "Làm ngay" khi đang Chờ** (luật 4): Hai Lò Chờ trong buồng, được ping nhấc thanh song → nhấc xong (3000 ms) vẫn **Chờ** tại chỗ, không tự theo ai.
      - **(g) Điểm vệt không làm được:** Út dẫn và leo điểm bám, Hai Lò theo → Hai Lò tới điểm đó thì về Chờ (như `cut`). *(2026-12-24)* Ca này nay **bắt buộc**, dùng ô `^` (T-047a #20): song đã nhấc, Út dẫn Hai Lò trên mái thấp rồi leo xuống hành lang ở (18,21) → Hai Lò dừng ở (18,20), về Chờ.
      - **(h) Vệt dài:** trong (a), lúc Tí lên thúng, điểm `pass` ở mép tường vẫn còn trong vệt cho tới khi Út xuống xong dây.
      - **(i)** 4 replay M1 giữ hash (luật Theo cũ ở đêm M1 không đổi).
  20. *(Chuyển sang T-047a #20; riêng ca (d) ở đây là #20d.)*
  20d. [TĐ] **Gọi hàm dựng ô dành sẵn trong `enterNight30Full`** (hàm của T-047a #20), vì đêm 30 thay toàn bộ `tileOverrides`. Ca kiểm: bắt đầu đêm 30 bằng đường thường và bằng tải điểm lưu 21:00 đêm 30 → ô `^` (16..18,21) vẫn có; ô lỗ rào là `V` khi cờ lỗ rào bật, là tường khi tắt; (40,18) và (40,28) đi qua được (D26 ý 2b chỉ áp đêm 28–29). Ở đây T-047b chỉ đọc cờ lỗ rào gián tiếp qua hàm; chỗ đọc thẳng duy nhất là ngoại lệ ở #1. Mọi luật gặp mạ ở T-047c.
  21. *(Chuyển sang T-047c #21.)*

### T-047c — Lỗ rào phía chợ và gặp mạ (D27)
- **Mục tiêu:** Tí chui lỗ rào ra ngõ chợ gặp mạ đúng đêm Giao thừa; mạ chỉ chỗ thúng nếu chưa đánh dấu; bí mật của Tí không lộ qua mạng. Tách khỏi lõi đêm 30 theo review 16.7: công tắc khẩn (tắt `enableMarketFenceHole`) cắt đúng theo ranh giới việc này.
- **Phụ trách:** gameplay-programmer (+ tech-lead phần gói riêng) · **Phụ thuộc:** T-047b, T-036b #24, T-035 #4b (bốn hằng số `fenceMeet*`), T-045 (bộ lọc gói riêng loại "máy đang cầm nhân vật X" ở #2; giấu `nho_gui_tin` và thư của Tí ở #12), T-056 #8 (chữ, đã xong) · **Cỡ:** M
- **File:** `src/sim/interact.ts` (chui lỗ rào theo luật Chui có sẵn, giữ E gặp mạ), `src/sim/night30Full.ts` (cảnh, hậu quả, đánh dấu thúng qua cùng trạng thái mà W4 dùng ở T-047b #14), `src/net/snapshot.ts` (đăng ký `fenceMeet` vào gói riêng; Tí đứng yên với máy khác trong lúc gặp mạ; cùng tech-lead), phần vẽ mạ ở cảnh đêm 30. *(Sửa theo review 17.5, F3.)* Bốn hằng số `fenceMeetHoldMs`, `fenceMeetMsPerChar`, `fenceMeetFrameMinMs`, `fenceMeetAdvanceMinMs` ở `src/data/night30.ts` do **T-035 #4b** thêm; T-047c chỉ đọc. Miễn phát hiện trong cảnh dùng cơ chế có sẵn (GDD 5.9.4); nếu phải sửa `stealth.ts` thì báo Producer xếp với T-051.
- **Thứ tự trong luồng A:** sau T-047b, không chặn T-048 hay 5 replay vàng (T-058 #1). Xếp ở cuối luồng A (§4.1).
- **Tiêu chí** (giữ số #17, #21 của T-047 cũ):
  17. [TĐ] **Lỗ rào phía chợ** (D27; cờ `enableMarketFenceHole` **bật**).
      - Ô lỗ rào là `V` ở đêm 30 nhờ hàm dựng ô dành sẵn (T-047a #20, gọi ở T-047b #20d). Ngày 27–29 và đêm 28–29 ô là tường. Không viết cứng tọa độ. Cờ chỉ được đọc qua hàm đó (theo trường `flag` của từng dòng dữ liệu), trừ một ngoại lệ có ghi: T-047b #1 đọc thẳng cờ để chèn dòng đống củi vào hoạt cảnh ngày 30.
      - Chui 1000 ms (chỉ Tí, N1, việc cấm). Người khác bấm E → bong bóng `FENCE_HOLE_STORY.notTi`, không có hành động. Lính không qua ô `V`.
      - **Gặp mạ:** Tí đứng ở `FULL_FENCE_LANE.meetStand`, giữ E `fenceMeetHoldMs` (2000 ms, N0; thả là hủy) → cảnh ghép 3 hoặc 4 khung theo `FENCE_HOLE_STORY.scene` (biến thể xét theo thứ tự ở story §8.2). Mỗi khung tự sang sau `max(fenceMeetFrameMinMs, ký tự × fenceMeetMsPerChar)` (1500 ms, 60 ms/ký tự); người cầm Tí bấm E để sang sớm sau tối thiểu `fenceMeetAdvanceMinMs` (800 ms) mỗi khung (D27 ý 4). Trường hợp biên: E đang giữ từ lúc gặp mạ không tính là bấm sang khung (phải thả rồi nhấn lại); nhấn trước 800 ms thì bỏ qua, không dồn sang khung sau. Thế giới vẫn chạy; Tí miễn phát hiện trong cảnh. Hết khung cuối áp hậu quả D27 ý 4, rồi mạ rời ngõ (bong bóng `motherLeave`).
      - **Mạ chỉ trên máy đang cầm Tí** (D27 ý 8): mạ không phải thực thể của trạng thái chung; `fenceMeet` (đã gặp, nguồn, cảnh đang chạy, biến thể, khung đang chiếu và số ms đã chiếu) chỉ trong gói riêng tới máy đang cầm Tí. Máy không cầm Tí nhận Tí đứng yên trong lúc giữ E và trong cảnh (không `busyActionId`, không thanh tiến độ). Giấu `nho_gui_tin` và thư trong túi Tí là việc của T-045 #12; T-047c chỉ kiểm lại ở (j1).
      - Luật thúng khi lỡ P5 **không đổi** (D2): thúng vẫn vào gốc đúng lúc 0:00, không đánh dấu, rời 0:15, trừ khi mạ chỉ chỗ.
      - Ca kiểm (chơi đơn trừ khi ghi khác; tiền điều kiện dựng bằng `debug`, phần còn lại chỉ bằng lệnh người chơi):
        - (a) Giây 380, song đã nhấc, Tí giữ `letter_written`, chưa có W4. Tí qua cửa sổ, xuống sân, chui ra, tới mạ, giữ E 2000 ms → cảnh 4 khung (có khung chỉ thúng), không bấm gì → cảnh dài đúng tổng thời gian tính từ dữ liệu (± 1 tick) → `nho_gui_tin = true` (nguồn `lo_rao`), thư rời túi, thúng được đánh dấu trên Tab và trong thế giới; mạ biến mất; Tí chui về sân.
        - (a2) Như (a), nhưng bấm E ngay khi được ở mỗi khung → cảnh dài 4 × 800 ms = 3200 ms; hậu quả giống hệt (a).
        - (b) Không có thư, chưa `nho_gui_tin` → vẫn bật `nho_gui_tin` (gặp tận mặt), biến thể `noLetter`.
        - (c) Đã `nho_gui_tin` từ buổi thăm và đã có W4 → cảnh 3 khung biến thể `alreadySent`; cờ, nguồn cờ và dấu thúng không đổi.
        - (d) Lần gặp thứ hai → không có hành động.
        - (e) Lính sân đang đuổi Tí; Tí chui ra ngõ → lính không qua; 5000 ms sau bỏ đuổi, về lộ trình.
        - (f) Trong cảnh gặp mạ, đặt lính đứng nhìn Tí (`debug`) → Tí không bị phát hiện; giây đêm vẫn tăng đúng bằng thời lượng cảnh.
        - (g) 0:15 Tí còn ở ngõ chợ, ba người kia đã lên thúng → Tí tính như chưa lên thúng; hàm xếp ra KT2 "Người ở lại".
        - (h) Báo động trước 0:00 khi Tí ở ngõ (dựng song nhấc sớm) → hoạt cảnh 5 s → KT4, như T-047b #7 (a).
        - (i) Hai Lò đang Theo Tí (D21); Tí chui ra → Hai Lò dừng trước rào, về Chờ (`cut`), rồi tự vào ô bóng tối cạnh rào (T-036b #24) theo luật Chờ.
        - (j) **Online** (`net:test`, 2 máy, A cầm Tí; sửa theo review 16.5, D27-a):
          - (j1) Mọi thứ gửi tới B giống từng byte giữa lần "có gặp mạ" và lần "không gặp", **chỉ** trừ: vị trí, hướng và khung hoạt ảnh của Tí; dấu thúng (nếu thúng vừa được đánh dấu). Cách so như T-045 #2 (a). *(Sửa theo review 17.3, F2.)* Chạy với ca Tí **mang thư** (biến thể `letter`), để chứng minh ba trường `nho_gui_tin`, thư trong túi Tí và thao tác gặp mạ đều đã giấu với B (D27 ý 8); không được thêm trường nào khác vào danh sách được phép khác.
          - (j2) Ở mọi tick đêm 30, gói tới B không chứa thực thể mạ hay trường `fenceMeet`, kể cả khi nhân vật của B đứng ở sân trong hàng ≥ 30 có ngõ trong khung camera. Gói tới A có `fenceMeet` đủ các trường ở D27 ý 8; A là **máy khách** (chủ phòng cầm nhân vật khác) vẫn vẽ đúng khung đang chiếu và sang khung khi bấm E.
          - (j3) A trả Tí (Tí thành AI) → từ tick đó không máy nào nhận `fenceMeet`. B mượn Tí → từ tick B cầm, gói riêng tới B có `fenceMeet`; A không còn nhận.
        - (k) Ngay sau khi gặp mạ, tuần tự hóa trạng thái rồi nạp lại (như `sim:roundtrip`; giữa đêm 30 không có điểm lưu, T-049 #1) → mạ không còn, `fenceMeet` đã gặp, nguồn `lo_rao` giữ nguyên, thúng vẫn đánh dấu. Làm thêm một lần giữa cảnh (khung 2) → nạp lại vẫn đang ở khung 2, đúng số ms đã chiếu.
        - (l) Đặt cờ tắt trong ca thử → đầu đêm 30 ô lỗ rào là tường; giữ E ở `meetStand` (dựng Tí ở đó bằng `debug`) không có hành động (cùng ca T-037 #5).
      - Cờ tắt: xem T-037 #5.
  21. [TĐ] **Dòng nhắc lỗ rào** (D27, §1.6): lần đầu mỗi ván một nhân vật do người chơi điều khiển đứng ≤ 3 ô ô lỗ rào khi ô đã mở → HUD 4 s trên máy đó (`M2_HINTS.night30FenceHole`). Nếu nhân vật đó là Tí, cùng lúc bong bóng `FENCE_HOLE_STORY.tiNear`, chỉ trên máy đang cầm Tí. Không hiện ở ngày 27–29. *(Tùy chọn, ngày 28–29)* Bong bóng `tiDayForeshadow` khi Tí đứng ≤ 2 ô đoạn rào tre, mỗi ván một lần.
  16c. [TĐ] **Log số đo của lỗ rào** (bổ sung cho T-047b #16): Tí có ra lỗ rào không, giây chui ra, giây chui về, có gặp mạ không, biến thể cảnh, thời lượng cảnh thật (có bấm qua không), thúng có được mạ đánh dấu không, giây Tí lên thúng (hoặc "không lên").

### T-048 — Kết thúc và "Sự thật" đầy đủ
- **Mục tiêu:** bốn kết thúc đúng điều kiện; màn "Sự thật" lật hết bí mật và nói rõ còn thiếu gì cho KT1.
- **Phụ trách:** gameplay-programmer + narrative-writer · **Phụ thuộc:** T-046, T-047b (không chờ T-047c: nguồn `lo_rao` ở #3, #4 kiểm bằng ca dựng trạng thái) · **Cỡ:** M
- **File:** `src/sim/night30Full.ts` (hàm xếp), `src/ui/m3Modals.ts` / `src/scenes/EndingScene.ts`, `src/data/storyFull.ts` (phần kết thúc)
- **Tiêu chí:**
  1. [TĐ] Hàm xếp theo GDD 7.5 **v1.8**:
     - KT5 chỉ khi phục kích đã xảy ra **và lúc phục kích chưa ai lên thúng** (D20 (b)).
     - KT4 khi `so_nguoi_len_thung == 0` (gồm mọi ván báo động trước 0:00, D5).
     - KT1 khi đủ 4 người, `so_phan_so == 3` (tính lúc kết, chỉ đếm người đã lên thúng), `chi_diem_lo`, `!co_nguoi_bi_thuong`.
     - KT2 cho mọi trường hợp còn lại. Biến thể 4 người dùng câu cho điều thiếu đầu tiên theo thứ tự story §9.2. Biến thể 1–3 người là "Người ở lại" (gõ *Đi. Có.*), kể cả khi phục kích bắt những người còn lại.
  2. [TĐ] Bảng chân lý: mỗi tổ hợp cờ cho đúng kết thúc. Ca đơn vị được dựng trạng thái (đây là kiểm hàm, chuyện "đạt được bằng chơi" thuộc T-058). Có thêm 3 dòng: phục kích + 0 người đã lên → KT5; phục kích + 1 người đã lên → KT2 "Người ở lại"; báo động trước 0:00 → KT4.
  3. [TĐ] Các cờ chỉ đổi cảnh kết được đọc đúng: `nho_gui_tin` (mạ Tí trên ghe, chỉ khi có người lên thúng), `day_chu`, `tin_bac_si` (Marchand trong ảnh cuối), `giup_bay_than` (Bảy Thận), `cho_nhau`, kết quả H3, `bep_thu_nhan`. *(2026-12-24)* Cảnh kết của `nho_gui_tin` như nhau dù nguồn là buổi thăm hay lỗ rào (D27); chỉ "Sự thật" phân biệt nguồn. Lỗ rào không thêm kết thúc nào và không đổi hàm xếp.
  4. [TĐ] **"Sự thật"** theo thứ tự story §13: tóm tắt → Hai Lò → Tí → Khải (ngăn dưới: đã nói hay giữ kín, T-043 #3) → Út (ngày nhận ra, có nói ra đúng lúc không) → Bảy Thận và Marchand → kẻ chỉ điểm và động cơ → Nghe lỏm (nơi, ngày) → nhật ký Hội ý → điều kiện KT1 còn thiếu (chỉ các mục thật sự thiếu). Online: kênh ngoài lề mở lại. *(2026-12-24)* Dòng Tí đọc nguồn `nho_gui_tin` (`buoi_tham`: thư qua o Lài; `lo_rao`: tự chui rào gặp mạ đêm Giao thừa). Dòng Út thêm một vế nếu Út dự đối chất từ cửa sổ (D26). Chữ ở T-056 #8.
  5. [TĐ] Mọi chữ ở kết thúc và "Sự thật" lấy từ dữ liệu đã đồng bộ với story §9, §13 (T-056). Không còn câu tự chế lệch story.
  6. [NG] Đọc 5 màn kết của 5 replay vàng: không lỗi chữ, không tràn khung.

### T-049 — Điểm lưu giai đoạn qua các ngày
- **Mục tiêu:** dừng ở giai đoạn nào rồi tải lại cũng chơi tiếp giống hệt. Đây là nền cho chuyển chủ phòng (M2) và lưu 3 ô (M3).
- **Phụ trách:** gameplay-programmer + tech-lead · **Phụ thuộc:** T-038, T-047b · **Cỡ:** M
- **File:** `src/sim/state.ts`, `src/systems/storage.ts`, `src/net/snapshot.ts`, `src/net/chunking.ts`
- **Tiêu chí:**
  1. [TĐ] Điểm lưu được tạo ở đầu **mỗi** giai đoạn của ngày 27–29 (kể cả đêm 28–29 và hoạt cảnh ngày 30) và lúc 21:00 đêm 30. Nội dung đủ như GDD §10: toàn bộ trạng thái, seed, `chi_diem_id`, người cầm ban đầu. *(2026-12-24)* Kể cả trạng thái mới của D26, D27: `tileOverrides` của ô dành sẵn, đã gặp mạ chưa, nguồn `nho_gui_tin`, Út có dự đối chất không. Sau khi tải, ô `^` và lỗ rào phải đúng như trước khi lưu (T-047a #20 (g), T-047b #20d). Trạng thái `fenceMeet` của T-047c tự vào bản lưu vì lưu toàn bộ trạng thái; ca khứ hồi riêng ở T-047c #17 (k).
  2. [TĐ] **Khứ hồi** (chạy bằng `npm run sim:roundtrip`, **không** nằm trong `sim:test` vì vượt ngân sách 60 s của T-035 #8): với mỗi replay vàng M2, tại **mỗi** điểm lưu: tuần tự hóa → giải tuần tự → chạy tiếp phần còn lại của replay. Hash cuối và `endingId` phải **trùng** với lần chạy liền mạch. Không còn giá trị nào mất khi qua JSON (`Infinity`, `undefined`, `Map`). `sim:test` chỉ chạy một điểm lưu (21:00 đêm 30) của một replay.
  3. [TĐ] Bản lưu schema cũ → báo rõ, không treo. Bản lưu M1 không tải được vào `full` và ngược lại; có thông báo.
  4. [TĐ] Đo kích thước `stage_save` của ván 4 người ở ngày 29; gửi qua kênh được (chia mảnh của T-028).
  5. [TĐ] Có hàm tải điểm lưu 21:00 đêm 30 (giao diện "Chơi lại từ 21:00" thuộc M3).

### T-050 — Online 3–4 người
- **Mục tiêu:** 3–4 người bạn chơi trọn ván qua LAN; rớt mạng hay chủ phòng rời đều không mất ván.
- **Phụ trách:** tech-lead + gameplay-programmer · **Phụ thuộc:** T-029, T-032, T-045, T-046, T-049, T-047c (ca mạ ở #2; nếu cờ lỗ rào tắt bằng công tắc khẩn thì bỏ ca đó, ghi "chưa xong") · **Cỡ:** L
- **File:** `src/net/*`, `src/voice/*`, `src/scenes/LobbyScene.ts`
- **Không làm** *(2026-12-24, D28)*: điện thoại làm máy khách (đã cắt khỏi v1). Không thử giọng trên di động, 4G/CGNAT hay nút Mic chạm. Thiết bị chỉ cảm ứng bị chặn ở `LobbyScene` (T-037 #3), không phải tiêu chí của việc này.
- **Tiêu chí:**
  1. [TĐ] `net:test` với 4 máy giả (1 chủ, 3 khách): vào phòng bằng mã, chủ duyệt; chọn nhân vật (ai chọn trước giữ trước). Ván 3 người: nhân vật thứ tư là AI, ai cũng mượn được bằng 1–4; trả lại thì AI Chờ tại chỗ.
  2. [TĐ] **Thông tin riêng (5.9.2) với 4 người:**
     - Mỗi thẻ bí mật chỉ tới máy của người đó.
     - Cảnh riêng Hai Lò chỉ tới máy người cầm ban đầu Hai Lò; 3 máy kia thấy dòng công khai đúng 25 s.
     - Dòng của Út, ngăn dưới của Khải, lựa chọn ở đối chất: chỉ máy chủ của nó. *(2026-12-24)* Mạ và cảnh gặp mạ (D27 ý 8): chỉ máy đang cầm Tí (chạy lại ca T-047c #17 (j1)–(j3) với 4 máy).
     - Snapshot gửi cho khách không chứa bí mật người khác: chạy lại phép thử không phụ thuộc của T-045 #2 với 4 máy.
     - **Giới hạn ghi trong báo cáo, đúng câu:** "Chống lộ qua giao diện và snapshot; **không** chống người mở devtools đọc bản lưu `stage_save` (T-027)." Cách giảm rẻ là chỉ gửi `stage_save` cho một ứng viên chủ phòng; nhưng như vậy chỉ người đó làm chủ phòng tiếp được, trái GDD §10 ("ai cũng làm chủ phòng tiếp được"). Đây là câu hỏi cho tech-lead và Producer, **không** phải tiêu chí M2.
  3. [TĐ] Đợi cần cả 4 người Sẵn sàng; HUD hiện ai chưa.
  4. [TĐ] Hội ý online bàn 30 s, người dẫn theo luật online (T-046 #4).
  5. [TĐ] Bỏ phiếu chuyển sang Không mic: phòng 3 người cần 2/2 người còn lại; phòng 4 người cần ≥ 2/3; phòng 2 người không có bỏ phiếu.
  6. [TĐ] Rớt mạng 10 s → nhân vật về AI (ban ngày Theo lịch, ban đêm Chờ). Vào lại cùng mã và cùng thiết bị → lấy lại nhân vật và thẻ. Kiểm cả ca 2 khách rớt cùng lúc.
  7. [TĐ] Chủ phòng rời > 60 s → một khách bấm "Làm chủ phòng" → tải điểm lưu giai đoạn gần nhất, mất ≤ 140 s, 4 người chơi tiếp.
  8. [TĐ] 2 người gõ cùng lúc ở 2 góc gõ khác nhau: không cắt, không trộn nhịp (T-032).
  9. [TĐ] Giọng: lưới đầy đủ, 4 người = 6 kết nối (T-029). Suy hao tường áp cho mọi cặp, kể cả khách–khách.
  10. [NG] Ván 4 người thật qua LAN: chơi ít nhất ngày 27 trọn và đêm 30 từ điểm lưu. Người bị biệt giam gõ được với góc gõ buồng nam và nghe tiếng ù (GDD M2 tiêu chí 7). 2 người rớt rồi vào lại; chủ phòng rời rồi có người làm chủ phòng (tiêu chí 6). Báo cáo ghi rõ "LAN, chưa qua TURN" nếu chưa có Cloudflare.
  11. [TĐ] *(Thêm theo QA T-039.)* Máy khách đang cầm Khải thấy thanh giữ Q (Giải thích giúp) giống máy chủ phòng: thời gian giữ Q (`qHoldMs`) của Khải nằm trong gói gửi tới máy đang cầm Khải. Ca `net:test`: khách giữ Q 500 ms → gói tới khách có tiến độ; nhả → về 0.

### T-051 — Giọng M2: luật mô phỏng
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-036a, **T-047b** (cùng sửa `stealth.ts`, `engine.ts`, `zones.ts`; T-047b làm trước) · **Cỡ:** M
- **File:** `src/data/voice.ts`, `src/data/enemies.ts`, `src/sim/stealth.ts`, `src/sim/zones.ts`
- **Tiêu chí:**
  1. [TĐ] Bản `full` dùng tai Cai Hứa (giọng 1,5 / 4 / 10 ô; N1 2, N2 5, N3 10; thêm dòng này vào `enemies.ts`) và tai nghi phạm (dòng dữ liệu đã có từ T-045 #8: giọng 2 / 4 / 8 ô; không nghe tiếng động) ở mọi chỗ: phản ứng, trần an toàn. Nghe lỏm đã dùng dòng nghi phạm từ T-045. Bản M1 giữ bảng lính (replay M1 giữ hash).
  2. [TĐ] Cửa gỗ: tầm nghe của lính ×0,75; giọng người chơi −6 dB, lọc 3000 Hz; đếm theo đoạn như song sắt.
  3. [TĐ] Vùng che bếp đỏ lửa −1 (dữ liệu T-036a #8), và bật cả khi Hai Lò đang nấu. Pháo thưa −1 cho giọng (giữ cái đã có).
  4. [TĐ] Trần an toàn tính với cả 3 nghi phạm đang có mặt (5.8.14 #10). Kẻ thật không được làm trần khác đi.
  5. [TĐ] Cai Hứa đi xem vì giọng như lính tuần (hồi 20 s); Nghi ngờ do Cai Hứa thấy ×1,5 (lúc phải im thì không nhân).
  6. Không làm bước "thì thầm" trong hiệu chỉnh, không làm luật "chụm đầu", trừ khi T-012 cho thấy cần.

### T-052 — Kênh chữ và tiếp cận M2
- **Phụ trách:** gameplay-programmer (+ narrative-writer: 8 câu nhanh; + level-designer: lò rèn phòng chờ) · **Phụ thuộc:** T-051, **kết quả T-012 đợt 2** (giọng, online) · **Cỡ:** M (S nếu #1, #5, #6 chuyển M3)
- **File:** `src/scenes/UiScene.ts`, `src/scenes/LobbyScene.ts`, `src/data/voice.ts`, `src/data/settings.ts`
- **Phạm vi theo T-012 (review 14.7 #2; GDD §13 M2 sửa đợt 9):** #2, #3, #4, #7 làm ở M2. **#1 (chữ nói), #5 (preset "Cả phòng dùng chữ"), #6 (lò rèn phòng chờ) chỉ làm ở M2 nếu T-012 đợt 2 cho thấy cần** (V5, V6 hoặc V9 trượt, hoặc người chơi Không mic theo không kịp). Không cần thì chuyển M3; T-060 ghi "chuyển M3 theo số liệu T-012", không tính là thiếu.
- **Tiêu chí:**
  1. [TĐ] Chữ nói (Shift+Enter): tầm 6 ô; lính nghe như V2 trong cùng thời lượng (1000 + 50 ms/ký tự); nhân vật đứng yên khi gõ; hồi 1500 ms.
  2. [TĐ] 8 câu nhanh (giữ C + chuột): tầm 3 ô; lính nghe như V1 trong 800 ms; hồi 1500 ms; chữ lấy từ story §12.1.
  3. [TĐ] Menu tạm nghỉ có "Đề nghị chuyển [tên] sang Không mic" (luật phiếu ở T-050 #5). Người bị chuyển bị khóa Không mic tới hết ván.
  4. [TĐ] Cài đặt "Chỉ báo âm thanh trực quan" (5.8.10): sóng 1–3 vạch trên đầu đồng đội đang nói mà mình nghe được; sóng mờ ở mép màn cho tiếng ù qua tường; mũi tên từ "…/?/!" tới người bị nghe; phụ đề ngắn cho kẻng, pháo, tiếng gõ (ví dụ "Gõ: Đợi").
  5. [TĐ] Preset phòng "Cả phòng dùng chữ" = Thư thả + lời nhắc dùng chữ và ping.
  6. [TĐ] Phòng chờ có một lò rèn nhóm lửa được (vùng che −2 khi đang cháy); lính rơm phản ứng đúng bảng.
  7. [NG] Ảnh chụp từng phần tử; chữ không tràn khung.

### T-053 — Điện thoại chơi đơn
- **Mục tiêu:** chơi đơn trọn ngày 27 trên Android Chrome, không cần bàn phím (GDD M2 tiêu chí 8; *2026-12-24:* tiêu chí này nay chỉ còn vế chơi đơn, D28).
- **Phụ trách:** gameplay-programmer + tech-lead (âm thanh, phóng màn hình) + pixel-artist (nút) · **Phụ thuộc:** T-040 · **Cỡ:** L
- **Ưu tiên:** xếp cuối, và là **việc trượt sang M3 đầu tiên** nếu M2 chậm (review 14.7 #3). Khi trượt: M2 tiêu chí 8 ghi "chưa đạt, chuyển M3"; Producer quyết. Vế máy khách online đã cắt (D28), không phải làm ở đây.
- **File:** `src/systems/` (nhập cảm ứng mới), `src/scenes/UiScene.ts`, `src/scenes/BootScene.ts`, `docs/TECH.md`
- **Tiêu chí:**
  1. [TĐ] Điều khiển theo GDD 3.2:
     - Cần ảo trái: kéo < 50% là rón rén; kéo hết và giữ 300 ms là chạy.
     - Nút **Làm**: giữ nút = giữ E. Nút **Tài**: Q.
     - Túi ghép bằng chạm–chạm.
     - Chân dung: chạm để đổi nhân vật; giữ để chuyển Theo/Chờ.
     - Chạm 2 lần vào thế giới để ping (chơi đơn dùng cho "Làm ngay").
     - Nút đồng hồ (Đợi).
     - *(Bỏ 2026-12-24, D28)* ~~nút Mic chạm bật/tắt, nút Chữ (danh sách câu nhanh)~~: chỉ có nghĩa khi online; chơi đơn là Không mic (GDD 5.9.6).
  2. [TĐ] Phần chuyển chạm → lệnh là **hàm thuần** (nhận chuỗi sự kiện chạm có mốc thời gian, trả lệnh). Ca kiểm trong `sim:test`: gõ tường bằng nút Làm phân loại đúng như bàn phím (< 200 ms ngắn, ≥ 350 ms dài, 200–349 ms bỏ qua); giữ nút Tài 800 ms ra Giải thích giúp, chạm ra Ăn nói (D10); chạm 2 lần ra ping. Không dùng script trình duyệt (dự án không có Playwright, và thêm thì phải ghi lý do ở `TECH.md`). Phần trên máy thật kiểm ở #5.
  3. [TĐ] Màn hình nhỏ hơn 960×540 phóng kiểu FIT (đã duyệt); chữ vẫn ≥ 9 px nội.
  4. tech-lead chốt định dạng âm thanh (WAV hay OGG, BACKLOG nợ kỹ thuật) và ngân sách tải ban đầu, ghi vào `TECH.md`. QA đo đúng con số đó.
  5. [NG] Android Chrome trên máy thật: chơi đơn hết ngày 27, có gõ tường bằng nút Làm. Ghi fps đo được và chỗ nào khó bấm.
  6. Điện thoại không vào phòng online ở v1 (D28): `LobbyScene` chặn thiết bị chỉ cảm ứng, không điều kiện (T-037 #3). [NG] Trên Android Chrome, bấm tạo hoặc vào phòng → *"Bản điện thoại hiện chỉ chơi đơn."*

### T-054 — Art M2
- **Phụ trách:** pixel-artist · **Phụ thuộc:** T-036a (bố cục K1–K3), T-036b (K4), T-044 (nhịp dáng đi) · **Cỡ:** L
- **File:** script sinh art trong dự án, `public/assets/…`, `docs/ASSETS.md`, `docs/art-style.md`, `docs/preview/m2-*.png`
- **Tiêu chí:**
  1. [NG] 3 nghi phạm, mỗi người một dáng đi khớp story §4 (Tư Kéo chúi tới, bước dồn; Đồ Lương chống gậy, chân–gậy rồi nghỉ; Năm Cười lệch vai phải, nhún đòn gánh). Chu kỳ khung hình khớp nhịp ở T-044. Có hoạt ảnh "nghiêng tai" dùng chung cho cả 3.
  2. [NG] Thư ký; Bảy Thận (ngày và đêm); Cai Hứa ban đêm với đèn bão (vòng sáng 40 px); Marchand; Ông Cả.
  3. [NG] K4: mái xưởng, thang, tường biển và mép gắn móc, tháp canh, **nón đèn pha 18°, tầm 160 px** bán trong suốt (D25; bản trước ghi nhầm "vệt 24 × 160"), bãi lạch, miếu nhỏ, 6 điểm (≥ 4 phi lao, ≥ 3 cụt ngọn **phân biệt được ở 16 px**), thúng chai (vào bãi lúc 0:00), **đốm đèn ghe ngoài lạch** (sáng trước 0:00, tắt khi báo động trước 0:00, D5). Hai ký tự ô mới của T-033: **`Y`** gốc cây bãi lạch, **`C`** chòi gác cổng phụ (hiện là khung tạm). **Chỗ tụt (19,20)** (đống củi hoặc lu nước, `docs/levels/k1-k4.md`). Ô thoáng buồng nam **đóng ván** ở đêm 30 (D19).
  4. [NG] 3 chỗ giấu giả và hoạt cảnh lính lục; bát cá (dấu hiệu 1); viền vùng che bếp (hơi bếp); khói pháo; màu Tết 3 bậc (27 → 28–29 → đêm 30).
  5. [NG] Hoạt ảnh kỹ năng M2 (GDD §11): Hai Lò nhấc song, Tí huýt sáo, Út mở khóa, Út leo, Khải nói chuyện và viết, Vật ngã (nhẹ, không cảnh bạo lực, GDD 4.5).
  6. [TĐ] Mọi asset tải được (HTTP 200), không thiếu khóa nào mà code gọi (script kiểm như T-008); bảng màu vẫn 32 màu.
  7. [NG] *(Thêm 2026-12-24, D26, D27.)* Theo bố cục T-036b #22–#24:
     - Ô `^` **mép mái có chỗ bám**: nhìn ra được là leo được (ví dụ gạch sứt, rễ cây, cọc tre), khác tường thường ở 16 px. Thay khung tạm ở `tiles.ts`.
     - Đoạn **rào tre** ở tường nam sân trong (x 36..40, y 33): ngày 27–29 có **đống củi** che chỗ hở; đêm 30 lộ **khe** (ô `V` dạng rào, khác ô thoáng tường đá).
     - **Ngõ chợ đêm Giao thừa** (hàng 34–38, cột 36–79): lối đất, sạp hàng đã dọn, lồng đèn, câu đối giấy, xác pháo, bóng người đứng xa (trang trí, không hoạt ảnh phức tạp). Ánh sáng ấm hơn trong lao; vẫn trong bảng 32 màu.
     - **Mạ Tí**: sprite đứng (2 khung thở), tay cầm nén nhang, mặt hướng về nhà lao, đốm đỏ đầu nhang (story §3.9; bản trước ghi "đèn dầu nhỏ", lệch story); chân dung 48 × 48 cho cảnh gặp. Không cảnh bạo lực (GDD 4.5). Sprite mạ chỉ được vẽ trên máy đang cầm Tí (D27 ý 8), nên không cần phiên bản "nhìn từ xa" cho máy khác.
     - Ảnh xem trước `docs/preview/m2-ngo-cho.png`, `docs/preview/m2-mep-mai.png`.
  8. [NG] *(Thêm 2026-12-24, T-066.)* Hoạt ảnh việc ban ngày cho AI Theo lịch, 2 khung mỗi loại, 3 hướng như sprite thường (GDD §11): `quet` (quét sân), `go_bua` (gõ búa ở đe), `khuay` (khuấy nồi), `lau` (lau sàn), `ngoi` (ngồi: ăn cơm, giặt, ngồi ở chỗ nằm; đổi đạo cụ nhỏ: bát, chậu, không gì). Nhìn ở 16 px biết được người đó đang làm gì. Chưa có art thì T-066 dùng khung đứng yên kèm đạo cụ tạm, không chặn T-066.

### T-055 — Âm thanh M2
- **Phụ trách:** sound-designer · **Phụ thuộc:** T-044 · **Cỡ:** M
- **File:** script sinh âm thanh, `public/audio/…`, `docs/AUDIO.md`
- **Tiêu chí:**
  1. [TĐ] Nhịp bước 3 nghi phạm phát đúng khoảng (T-044); tiếng trước tắt dần 20–30 ms; mỗi ký tự `-` trong mẫu nhịp bước (tiếng cuối chu kỳ của Năm Cười) phát `knock_cellar_long` (D1; code phát ở T-045 #3).
  2. Âm mới: đèn pha, chuông chùa xa lúc "Lặng.", pháo thưa, kẻng báo động, sóng lạch, gió trên mái, tiếng lục đồ, bóc bánh tét, nhấc song, mở khóa, Vật ngã (tiếng ngã nhẹ), cổng phụ, tiếng chèo thúng vào bãi lúc 0:00 (nằm dưới pháo liền), lính rọi đèn ở cửa buồng (đêm 28–29, D15). *(2026-12-24, D26, D27)* Thêm: Út leo mép mái (N1, ngắn, sột soạt ngói); nền **ngõ chợ đêm Giao thừa** (tiếng người xa, pháo gần hơn trong lao, phát khi camera ở ngõ, trộn dưới pháo liền); một câu sáo ngắn 3–4 s cho cảnh gặp mạ (không lời; chỉ phát trên máy đang cầm Tí, D27 ý 8; cảnh dài 3,2–10 s tùy người chơi bấm qua, nên câu sáo phải tắt dần được khi cảnh hết sớm).
  3. Nhạc ngày 27, ngày 29, đêm 30 (ngày 28 đã có).
  4. [TĐ] Script tự kiểm (như T-003b): định dạng, độ dài, đỉnh ≤ −1 dBFS; tên khóa khớp `audioDirector`.
  5. [NG] Nghe trên loa thật: không chói; nhịp bước nghe tách rời (cùng buổi với T-044 #6).

### T-056 — Lời thoại và chữ M2
- **Phụ trách:** narrative-writer · **Phụ thuộc:** T-034 · **Cỡ:** M
- **File:** `src/data/storyFull.ts`, `src/data/puzzles.ts` (chỉ phần chữ), `docs/story.md`
- **Tiêu chí:**
  1. `storyFull.ts` khớp story: nhãn H1, H3, H5; đối chất nhánh A và B; hoạt cảnh ngày 30 (§7.4); kết thúc (§9); "Sự thật" (§13). Đối chất *(sửa 2026-12-24, D26 ý 5)*: khung 5 nhánh A có **hai** bản, lời Út (câu đã để dành ở story §7.3.a) khi Út ở cửa sổ, và lời Khải khi không. Bỏ ghi chú *"M2 luôn dùng câu này"* ở story §7.3.a (GDD §14 câu 7 designer đã sửa ở sửa đợt 11).
  2. Lời Trò chuyện ngày 27 và 29 (§11). Câu báo trước của Hai Lò tối 27 (lo thuế rượu), câu tối 29 khi đã Im lặng. Câu của Cai Hứa, thư ký, Bảy Thận (gồm câu từ chối ở D12), lính đêm 30, dòng "Có kẻ đi báo".
  3. Sửa sót ở critic 13.3 #1: story dòng 556 đổi thành "thường là 40…, xem GDD 5.7".
  4. [TĐ] Ca kiểm trong `sim:test` cho mọi chuỗi của `storyFull.ts`, `puzzles.ts` (và `suspects.ts` nếu tech-lead tách ra): ≤ 80 ký tự mỗi khung thoại (bong bóng đêm 30 ≤ 40), chỉ dùng ký tự có trong phông `font-vn-18`.
  5. Mọi chuỗi mới đã rà 12+.
  6. **Câu mới do spec sửa theo review §14** (chữ của designer chỉ là ý, writer chốt):
     - Story §7.3.a nhánh A, khung 1: câu thay khi nhánh mở **chỉ** bằng `gan_bo[hai_lo] ≥ 60` (chưa thấy đủ 2 dấu hiệu), vì khung hiện tại nhắc cả bát cá lẫn lính tường biển.
     - Phục kích **trước 0:00** (D20 (a)): câu thay cho bong bóng phục kích ở story §8 và khung 1 KT5, vì *"Đúng giờ ghê"* không còn khớp. Ý: *"Sớm hơn giờ chú Hai nói. Mà đúng đường."*
     - D5: dòng HUD đầu đêm 30 về thúng; dòng khi bấm E ở gốc trước 0:00; dòng hoạt cảnh báo động trước 0:00. Có thể thêm vào hoạt cảnh ngày 30 (§7.4) một nửa câu cho đốm đèn ghe (tùy writer).
     - D19: *"Ô thoáng bị đóng ván."* (có thể thêm vào dòng 1 của §7.4, ví dụ lính đóng ván các ô thoáng trước Tết).
     - D23: câu Bảy Thận từ chối mở cổng khi không có giấy.
     - D17: *"Lính dẫn [Tên] đi."*
     - D10: ba bong bóng của Khải (không có ai để nói chuyện; chưa nói tiếp được; không ai cần giải thích).
     - D22: *"Ông Cả còn đang gõ. Lại góc tường."*
     - Mọi dòng nhắc ở bảng §1.6.
     - *(Sửa theo review §15.)* Ba câu mới hoặc đã đổi:
       - Câu thúng ở bảng kế hoạch và HUD đầu đêm 30 nay là *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."* (D24), thay câu cũ *"Thúng vào bãi lúc Giao thừa."*
       - Dòng sự kiện đổi gác: writer đã chốt *"Đổi gác. Ca đầu năm xuống bãi lạch."* (story §12.5).
       - Dòng ping P1 (ngày 27) và dòng phím R (đêm 30).
       - Không đổi lời W3 của M1. Nếu thấy câu đổi gác lệch với W3 khung 3 (*"Đổi gác chậm. Mái trống chừng mười phút."*) thì sửa câu HUD, không sửa W3.
     - *(2026-12-24)* Designer đã chép chữ chốt của writer vào spec và GDD (Phụ lục B.5): D5 *"Chưa có thúng. Giao thừa mới chèo vô."*, *"Kẻng báo động. Đèn ghe ngoài lạch tắt."*; D23 *"Dạ… giấy đâu? Không giấy, tui không mở."*; D24 *"Đổi gác. Ca đầu năm xuống bãi lạch."*; mọi dòng ở bảng §1.6 theo story §12.5. Từ nay lệch nhau thì story thắng.
  7. **`STORY_CLUES.clue_1` của M1 dài 86 ký tự (> 80):** rút xuống ≤ 80. Chuỗi này dùng ở M1, nên nếu đổi hash 4 replay M1 thì áp quy tắc chung 2 (QA chứng minh nguyên nhân duy nhất, Producer duyệt).
  8. **Câu mới theo quyết định chủ dự án 2026-12-24** (D26, D27; chữ của designer chỉ là ý, writer chốt; ≤ 80 ký tự mỗi khung, bong bóng đêm 30 ≤ 40, rà 12+, chỉ ký tự trong phông):
     - **Đường B (D26):**
       - Út bấm E ở cửa buồng nữ lúc 18:30–21:00. Ý: *"Chưa khuya. Lính còn thức."*
       - Út bấm E ở cửa khóa khác ban đêm 28–29 (cửa buồng nam, cổng song…). Ý: *"Đêm nay không mở khóa này được."*
       - Người khác bấm E ở mép mái `^`: *"Chỉ Út leo được."*
       - Dòng nhắc đêm 28–29 khi người chơi lần đầu cầm Út (bảng §1.6). Ý: *"Út mở được cửa buồng nữ, leo mép mái tới cửa sổ buồng nam."*
       - Đối chất ban đêm có Út: dùng lại câu đã để dành của Út ở khung 5 nhánh A. Tùy writer: một dòng mở công khai riêng khi Út ở cửa sổ (ví dụ Út ghé sát song).
       - Bong bóng Út tới cửa sổ ở đêm 28–29 (tùy writer, ≤ 40).
     - **Lỗ rào (D27):**
       - Hoạt cảnh ngày 30: dòng đống củi. **Đã chốt** (writer, 2026-12-24; designer nhận): *"Lính khiêng đống củi góc sân đi nấu tất niên. Rào tre hở một khe."* Chèn sau dòng ô thoáng bị đóng ván (`DAY30_MONTAGE_LINES`), giữ tổng 40 s; nhịp 7 dòng ≈ 5,7 s chấp nhận (T-047b #1).
       - HUD lần đầu đứng gần lỗ rào. **Đã chốt:** *"Rào tre hở một khe ra ngõ chợ. Chỉ Tí chui lọt."*
       - **Cảnh gặp mạ** (3–4 khung, ≤ 80 mỗi khung; **đã chốt** ở `FENCE_HOLE_STORY`, story §8.2). *(Quyết 2026-12-24.)* Bỏ ràng buộc "tổng đọc được trong 6 s": thời lượng nay theo độ dài từng khung, ≈ 17 ký tự/s, bấm E để sang sớm (D27 ý 4). Writer sửa story §8.2 dòng "Ngân sách đọc (6000 ms)" và "Gợi ý code" theo luật này, và các chỗ ghi "cảnh 6 s" (story §8). Nội dung bốn biến thể: bốn biến thể theo trạng thái lúc gặp. (i) Tí đang giữ thư đã viết: dùng câu có sẵn ở story §8 (*"Mạ! Thư nè. Đốt giấy dưới chum đi!"* · *"Đi! Mạ ra bến chờ con."*). (ii) Không có thư: Tí nói thẳng chuyện xấp giấy dưới chum. (iii) Mạ đã nhận thư qua o Lài ở buổi thăm: mạ nói đã đốt rồi, giục Tí đi. (iv) Thêm một khung khi thúng chưa đánh dấu: mạ chỉ gốc phi lao cụt ngọn sau miếu (*"chú Chín dặn"*), khớp đáp án W4 (story §10.6). Mọi biến thể có câu mạ dặn đừng chạy vào phố (đồn lính đầu ngõ), ra bến mà đi với chú Chín.
       - "Sự thật": dòng Tí theo nguồn `nho_gui_tin` (`buoi_tham` / `lo_rao`); vế thêm cho dòng Út nếu Út dự đối chất từ cửa sổ (T-048 #4).
     - *(Thêm theo review 16.4, D26-a.)* Bong bóng khi Út (hoặc ai) bấm E ở dây phơi ngoài khung giờ, kể cả ban đêm. Ý: *"Dây phơi cất vô kho rồi."* (≤ 40). Không cần câu cho cửa xưởng, nhà ăn đóng ban đêm (cửa gỗ đóng không có hành động).
     - Cập nhật story §8 (bỏ "chỉ khi chủ dự án bật", "góc sân sau", "đi vòng 60 s", "chỉ nếu thư đã viết"; thay bằng luật D27), §7.2 (đêm 21:00 có đường B), §7.4 (dòng đống củi).
  9. **Câu mới theo QA T-038, T-039 (2026-12-24;** chữ của designer chỉ là ý, writer chốt; ≤ 80 ký tự, bong bóng ≤ 40):
     - HUD lúc lùa về buồng 18:30, mỗi tối (T-038 #14). Ý: *"18:30. Lính lùa về buồng, khóa cửa."*
     - Nhãn thanh giờ ban đêm: *"Đêm"* (T-038 #16 L3). Chữ chỉ báo rọi đèn: *"Rọi buồng nam"*, *"Rọi buồng nữ"* (T-038 #16 G1).
     - Bong bóng khi Khải viết xong thư, soạn xong P5 (R5 đã có câu ở story §P10), và khi Giải thích giúp thành công, có tên người được giúp. Ý: *"Thư xong rồi."*, *"Thư P5 xong. Đưa chú Hai."*, *"[Tên] khỏi bị nghi rồi."*
     - Bong bóng phím R ban ngày (GDD 5.9.7): *"Theo"*, *"Chờ"*, *"Về việc"*.

### T-057 — Cân bằng E1: đòn bẩy thành dữ liệu và bảng liệt kê nhánh KT5
- **Mục tiêu:** đòn bẩy của GDD §8 trở thành dữ liệu, và thấy rõ **nhánh nào** dẫn tới KT5 trước khi đo tỷ lệ bằng người ở M3. Theo review 14.7 #1: bỏ Monte Carlo "mô hình người chơi" ở M2, vì giả định xác suất là tự bịa, số ra không đáng tin hơn một bảng liệt kê. Mô hình hoãn tới M3, khi có dữ liệu người thật.
- **Phụ trách:** game-designer (đọc kết quả) + tech-lead (công cụ) · **Phụ thuộc:** T-043, T-046, T-048 · **Cỡ:** S
- **File:** file cân bằng do `TECH.md` chỉ định (đề xuất `src/data/balance.ts`), `scripts/`, `docs/design/T-057-can-bang.md`
- **Tiêu chí:**
  1. [TĐ] `aiConfessBelow` (mặc định 50) nằm ở file cân bằng, đúng tên GDD; M1 và `full` dùng chung (replay M1 giữ hash). Bỏ `HAI_LO_PRIVATE_SCENE.aiConfessBelowGanBo`. (Việc này nhỏ, làm sớm được, không cần chờ T-043.)
  2. [TĐ] `npm run sim:balance` in **bảng liệt kê tất định** cho chơi đơn, nhân vật chính không phải Hai Lò. Mỗi dòng là một tổ hợp của: số lần Trò chuyện với Hai Lò trước 17:30 ngày 28 (0 / 1 / 2) × số lần Trò chuyện với Hai Lò ngày 29 trước 19:00 (0 / 1) × dấu hiệu đã thấy (không / chỉ bát cá / chỉ lính tường biển / cả hai) × đường ra (mái / cổng phụ). Mỗi dòng gọi **hàm luật thật** (AI khai, điều kiện đối chất, AI Thú nhận, điều kiện phục kích, hàm xếp) và in: `gan_bo[hai_lo]` lúc 17:30 và 19:00, `bep_khai`, đối chất mở nhánh nào, `bep_thu_nhan`, có phục kích hay không. In thêm một bảng với `aiConfessBelow = 45`.
  3. Báo cáo `docs/design/T-057-can-bang.md`: hai bảng trên, danh sách tổ hợp ra phục kích, và nhận xét của designer. Đọc theo quy tắc: tổ hợp "người chơi lần đầu không chủ ý" (0 lần Trò chuyện, không thấy dấu hiệu, đi mái) ra phục kích là **chủ ý**. Nếu tổ hợp có **1 lần** Trò chuyện trước 17:30 ngày 28 cũng ra phục kích ở mọi nhánh còn lại, thì đề nghị đòn bẩy (1): `aiConfessBelow` 45. **Không** ước tỷ lệ % ở M2.
  4. Ghi rõ: tỷ lệ KT5, KT4 và "thoát ≥ 70%" đo bằng người ở T-059 (≥ 3 lượt) và M3 (≥ 5 lượt).
  5. Đo số lần biệt giam mỗi ngày trên 5 replay vàng và các lượt người thật. Mục tiêu ≤ 1 lần/ngày cho cả nhóm.

### T-058 — Replay vàng 5 kết thúc và chống kẹt, bằng input thật
- **Mục tiêu:** chứng minh mỗi kết thúc **đạt được bằng chơi**, không bằng gán trạng thái như ca M2-07 cũ (GDD M2 tiêu chí 1–4).
- **Phụ trách:** qa-tester (tech-lead hỗ trợ công cụ) · **Phụ thuộc:** T-033 → T-048 cho 5 replay (không cần T-047c); #9 (a), (c) cần T-042, T-043; #4 (d2), #8 (d)–(f), #9 (b) cần T-047c · **Cỡ:** L
- **File:** `docs/qa/replays/m2-*.json`, `docs/qa/evidence/T-058/`, `docs/qa/T-058.md`
- **Tiêu chí:**
  1. [TĐ] 5 replay vàng từ 5:30 ngày 27 tới hết ván, **chỉ lệnh người chơi**, mỗi file có `expect`. Cả 3 giá trị `chi_diem_id` đều phải xuất hiện trong bộ 5 file.
     - `m2-kt1`: 4 người lên thúng, 3 phần sổ, `chi_diem_lo` (qua bẫy hoặc H3 b), không Vật ngã; đi mái với `bep_thu_nhan` hoặc `!bep_khai`. Chơi đơn, dùng AI Theo (D21) ở đoạn xuống dây và lên thúng.
     - `m2-kt2-bon`: 4 người lên thúng nhưng thiếu ≥ 1 điều kiện KT1; đi **cổng phụ** (Út mở cổng song (30,13), trình giấy cho Bảy Thận). *(2026-12-24)* **Không giải W4** (thúng không đánh dấu, phải kiểm từng gốc) và **không đưa thư ở buổi thăm** (`nho_gui_tin` còn tắt tới đêm 30), để điểm lưu 21:00 đêm 30 của nó dùng được cho #9 (b).
     - `m2-kt2-o-lai`: 1–3 người lên thúng.
     - `m2-kt4`: báo động trước 0:00 (dũa lệch nhịp 2 lần), hoạt cảnh đèn ghe tắt, 0 người lên thúng.
     - `m2-kt5`: AI Hai Lò khai (không ai Trò chuyện với Hai Lò), không đối chất, đi mái, xuống dây sau 0:00 → phục kích. *(Sửa theo review 16.7, P-a.)* Ngày 29 nhóm **thấy đủ 2 dấu hiệu** (tương tác bát cá, ping lính chân tường biển) nhưng **không** hỏi chú Hai, để điểm lưu đêm 29 của nó mở được đối chất nhánh A cho #9 (a).
     - *(Sửa theo review 16.7, điều kiện P-a; thay mục "bắt buộc phủ hai tính năng" của bản 2026-12-24.)* **5 replay không dùng đường B và lỗ rào:** không mở khóa buồng nữ ban đêm, không Leo ô `^`, không đối chất ban đêm, không chui lỗ rào. Lý do: nếu replay vàng phụ thuộc hai tính năng thì công tắc khẩn (§1.3) không còn rẻ, vì tắt cờ là phải ghi lại 3 replay dài đúng lúc T-059, và tiêu chí 1–4 của M2 mất bằng chứng. `m2-kt1` vốn đã là replay khó nhất, không gắn thêm rủi ro vào nó. Hai tính năng được chứng minh ở #9.
  2. [TĐ] ≥ 1 replay được ghi bằng **bàn phím thật** trên trình duyệt (như T-021, ví dụ `m2-kt4`) và phát lại trong sim cho cùng hash.
  3. [TĐ] `sim:test` phát lại cả 5: hash khớp, `expect` khớp.
  4. [TĐ] **Chống kẹt** (M2 tiêu chí 2). Mỗi ca bắt đầu từ một điểm lưu sinh ra từ replay vàng (không dùng `debug`), rồi chỉ dùng lệnh người chơi:
     - (a) `file` bị tịch thu lúc 17:00 → làm lại được từ bộ dự phòng (2 dây thép, 2 đá mài) nếu còn giờ lò rèn;
     - (b) mất hết `file` → đêm 30 dùng `file_dull` 45 000 ms, vẫn thoát được (KT2);
     - (c) lỡ buổi thăm → dự phòng Bảy Thận → W4 lúc 21:00;
     - (d) lỡ P5 và không có Bảy Thận → thúng không đánh dấu, vẫn tìm được (D2);
     - (d2) *(D27)* cùng tình huống (d), nhưng Tí ra lỗ rào gặp mạ → thúng được đánh dấu, cả nhóm lên được;
     - (e) `wax` 1/ngày; `scrap_iron` 1/ngày cộng bó bí mật;
     - (f) `clothesline` 2 cuộn;
     - (g) `paper` 2 tờ.
  5. [TĐ] Mỗi câu đố hợp tác xuất hiện trong ≥ 1 replay vàng và được giải chỉ bằng đổi nhân vật (chơi đơn).
  6. [TĐ] `chi_diem_lo` × 3 nghi phạm × 3 đường (bẫy tin giả; H3 b đúng; Út nhận ra rồi H3 b): 9 ca, bắt đầu từ điểm lưu (M2 tiêu chí 3).
  7. Báo cáo đối chiếu **từng dòng** bảng cờ 7.3 (ai bật, ai đọc) với bằng chứng từ replay hoặc ca sim (M2 tiêu chí 4).
  8. [TĐ] **Ca biên đêm 30 bằng lệnh thật**, mỗi ca bắt đầu từ điểm lưu 21:00 của một replay vàng: (a) xuống dây trước 0:00 với `bep_khai && !bep_thu_nhan` → KT5 (D20 (a)); (b) một người lên thúng qua cổng phụ, sau đó người khác xuống dây với `duong_ra == 'mai'` → KT2 "Người ở lại" (D20 (b)); (c) cả nhóm ra bãi trước 0:00, chờ, lên thúng sau 0:00 → KT2 hoặc KT1 (D5); *(2026-12-24, D27)* (d) Tí đang ở ngõ chợ thì báo động sau 0:00 → Tí chạy về, lên thúng trong thời gian chờ của D5 → KT2 hoặc KT1; (e) Tí còn ở ngõ chợ lúc 0:15, ba người kia đã lên → KT2 "Người ở lại"; (f) ván dũa cùn chỉ trong pháo liền, Tí vẫn đi đường vòng lỗ rào rồi đi mái, nghe hết cảnh gặp mạ bản 4 khung (không bấm qua) → Tí lên thúng trước giây 585 (chứng minh cận ≤ 100 s của T-036b #24 chơi được bằng lệnh thật).
  9. [TĐ] **Đường B và lỗ rào bằng ca từ điểm lưu của replay vàng** *(thêm theo review 16.7, điều kiện P-a; GDD §13 M2 tiêu chí 10)*. Mỗi ca bắt đầu từ một điểm lưu sinh ra khi phát replay vàng (không dùng `debug`), rồi chỉ dùng lệnh người chơi; mỗi ca có `expect` riêng và chạy trong `sim:test`:
     - (a) **Đêm 29, đường B + đối chất có Út.** Từ điểm lưu 21:00 ngày 29 của `m2-kt5`: cầm Út, mở khóa buồng nữ (xong sau giây 11), leo mép mái `^`, tới `windowRing`, bấm *"Hỏi chuyện chú Hai Lò"* → nhánh A, khung 5 là lời Út, AI Thú nhận → `bep_thu_nhan`. Út qua ô cửa vào buồng nữ trước giây 56 (giây đêm đứng trong cảnh). `expect` lúc hoạt cảnh ngày 30: `bep_thu_nhan: true`, nhật ký có "Út dự đối chất", Út không bị +30/+40, 5:30 không vắng. Chạy tiếp tới hết ván, đi mái, xuống dây sau 0:00 → **không** phục kích, kết thúc khác KT5 (hậu quả của đối chất có thật).
     - (b) **Lỗ rào, gặp mạ không mang thư.** Từ điểm lưu 21:00 đêm 30 của `m2-kt2-bon`: sau khi song nhấc, Tí chui lỗ rào, gặp mạ (biến thể `noLetter` có khung chỉ thúng), chui về; cả nhóm đi cổng phụ. `expect`: `nho_gui_tin: true` nguồn `lo_rao`, thúng đánh dấu từ lúc hết cảnh, kết thúc KT2.
     - (c) **Đêm 28, đường B không đối chất.** Từ điểm lưu 21:00 ngày 28 của `m2-kt2-o-lai`: cầm Út, đi đường B tới ngoài cửa sổ, trao một đồ không cấm qua song, về qua ô cửa trước giây 56. `expect` lúc 5:30 ngày 29: đồ đã sang túi người nhận, Út không bị +30/+40, không vắng điểm danh.
     - Các ca T-058 #4 (d2), #8 (d)–(f) của lỗ rào vốn đã chạy từ điểm lưu, giữ nguyên.
  10. [TĐ] **Công tắc khẩn không đụng 5 replay** *(thêm theo review 16.7, P-a)*. Với mỗi cờ (`enableNightPathB`, `enableMarketFenceHole`), phát lại 5 replay vàng với cờ đó tắt (ghi đè lúc tạo ván, như T-037 #5):
     - `expect` (kết thúc và cờ) của cả 5 khớp; hash được phép khác (vì `tileOverrides` của ô dành sẵn), ghi danh sách file đổi hash vào báo cáo.
     - Log của 5 replay (cờ bật) không có sự kiện Leo, mở khóa ô (9,24) ở pha đêm, đối chất ở pha đêm, chui lỗ rào.
     - Kết quả này là bằng chứng rằng dùng công tắc khẩn chỉ còn là bỏ các ca #9 của cờ đó (và #4 (d2), #8 (d)–(f) nếu tắt lỗ rào) rồi ghi lại hash theo quy tắc chung 2.

### T-059 — QA tổng M2
- **Phụ trách:** qa-tester · **Phụ thuộc:** mọi việc trên · **Cỡ:** L
- **Tiêu chí:**
  1. [TĐ] `npm run build` qua (Node 20). `sim:test`, `net:test`, `ws:test`, `sim:roundtrip`, `sim:paths` qua. 4 replay M1 và 5 replay M2 khớp.
  2. [TĐ] Chạy lại toàn bộ tiêu chí [TĐ] của T-033 → T-058 trên **bản cuối** (không chỉ trên nhánh của từng việc), kể cả T-037 #2 (mỗi cờ có ≥ 1 chỗ đọc) và T-037 #5 (công tắc khẩn: mỗi cờ tắt vẫn chạy trọn ván).
  3. [NG] ≥ 3 lượt chơi đơn trọn ván do người chơi, trong đó ≥ 1 người chưa chơi bao giờ. Lần đầu dài 40–55 phút (M2 tiêu chí 1). Ghi:
     - kết thúc đạt được, số lần biệt giam, số lần Vật ngã, chỗ kẹt hoặc khó hiểu;
     - bảng việc tùy chọn ngày 29 cho T-043 #12, gồm **có `grapple` lúc 21:00 ngày 29 hay không** (review 15.1);
     - *(review 15.3)* từ log đêm 30 (T-047 #16): số ms đã dũa trước 0:00, Cảnh giác lúc vào đêm, nguồn và giây đêm của mỗi lần báo động, số người xuống bãi sau 0:05;
     - tỷ lệ KT4 trong các lượt, tách hai nguồn: báo động trước 0:00, và "không ai lên thúng" vì lý do khác. Mục tiêu GDD §8 là KT4 ≤ 10%; D5 và D24 đều có thể đẩy số này lên.
     - *(2026-12-24, D26, D27)* số đêm Út đi đường B (28 / 29), có bị +30/+40 không; đối chất làm lúc tối hay ban đêm, có Út không; từ log T-047b #16 và T-047c #16c: Út tới cửa sổ đêm 30 bằng đường nào; Tí có ra lỗ rào không, có kịp lên thúng không, cảnh gặp mạ có bấm qua không. Lượt nào Tí bị bỏ lại **vì** đường vòng lỗ rào thì ghi riêng. *(Review 16.5.)* Ghi số giây Tí đi bộ trong ngõ trống (từ lúc chui ra tới lúc bắt đầu giữ E, và từ lúc hết cảnh tới lúc chui về); người chơi thấy đoạn này chán thì báo designer dùng đòn bẩy rút ngõ (§4.3 #7).

     Hỏi người chơi lần đầu: có hiểu vì sao thúng chỉ vào lúc 0:00 không; có biết 0:05 đổi gác không. *(2026-12-24)* Có biết Út ra được ban đêm không; có thấy lỗ rào không, và vì sao chọn đi hay không đi.
  4. [NG] Laptop yếu tham chiếu (TECH chốt máy) giữ 60 fps ở 3 cảnh nặng: nhà ăn giờ cơm đông, đêm 30 pháo liền có đèn pha, H3 với 13 người.
  5. [NG] Online 4 người thật (T-050 #10). Điện thoại (T-053 #5).
  6. Bằng chứng ở `docs/qa/evidence/T-059/`. Báo cáo `docs/qa/T-059.md` ghi ĐẠT / KHÔNG ĐẠT theo **đúng mã tiêu chí** của spec này.

### T-060 — Critic chấm M2
- **Phụ trách:** design-critic · **Phụ thuộc:** T-059 · **Cỡ:** M
- **Tiêu chí:** `studio/reviews/vuot-nguc-giao-thua-M2.md` gồm: cái gì vui, cái gì chán, 3 đề xuất ưu tiên, chấm GDD M2 tiêu chí 1–10 (tiêu chí 10 thêm ở GDD sửa đợt 11), đối chiếu với kết quả T-012 (nếu đã có). Theo quy tắc của bản kiểm toán quy trình: phần vui chỉ ghi ĐẠT khi có người chơi thật; thiếu thì ghi CHƯA DUYỆT VUI. Ghi riêng, không tính là thiếu: điện thoại làm máy khách online (chủ dự án cắt 2026-12-24, D28), T-052 #1/#5/#6 nếu đã chuyển M3 theo số liệu T-012, T-053 nếu đã trượt M3 theo quyết định của Producer, và một trong hai cờ D26/D27 nếu Producer phải tắt bằng công tắc khẩn (ghi "chưa xong", không phải "cắt"). Đọc lại luật thúng 0:00 (D5) với dữ liệu người chơi: người chơi có thấy đây là luật cứng vô lý không. Đọc lại D24 (đổi gác 0:05): người chơi có dũa trong pháo lẻ không, có thấy được lợi không, và KT4 có vượt 10% vì việc đó không. *(2026-12-24)* Đọc lại D26, D27 với số T-059 #3: đường B có được dùng không, có làm đêm 28–29 đáng chơi hơn không; đường vòng lỗ rào có là một lựa chọn thật (có người đi, có người không, có lý do) hay chỉ là bẫy làm Tí bị bỏ lại.

### T-066 — AI "Theo lịch" ban ngày: đi trạm, làm việc (thêm 2026-12-24 theo QA T-038)
- **Mục tiêu (với người chơi):** khi người chơi không cầm, ba đồng đội trông như những người tù đang ở một ngày trong lao: sáng ra chỗ làm, trưa vào ăn, chiều làm tiếp, tắm giặt, tối về buồng. Người chơi nhìn quanh là biết ai đang ở đâu, làm gì, và tìm được họ để đổi người hay gọi theo. Hiện tại AI "Theo lịch" đứng yên ở sân cả ngày (GDD 5.9.7 tả đường ray nhưng chưa việc nào nhận). Phục vụ trụ 1: phải biết đồng đội ở đâu mới xếp được "đúng người, đúng chỗ, đúng lúc".
- **Phụ trách:** gameplay-programmer (+ level-designer: dữ liệu trạm; + pixel-artist: hoạt ảnh T-054 #8, không chặn) · **Phụ thuộc:** T-038 (giai đoạn, #14 lùa về buồng), T-036a (bản đồ), T-035 #3 (tìm đường trên lưới của `walkTo`) · **Cỡ:** M
- **File:** `src/sim/full/aiSchedule.ts` (mới), `src/sim/engine.ts` (**một** lời gọi trong nhánh Theo lịch của `stepAiActors`), `src/data/levelsFull.ts` (`FULL_AI_STATIONS`, level-designer), `src/sim/interact.ts` (phím R ba bước ban ngày), `src/scenes/WorldScene.ts` (chọn khung hoạt ảnh việc).
- **Giữ đơn giản:** không AI nói chuyện với nhau, không đi lang thang ngẫu nhiên, không số ngẫu nhiên (replay tất định), không phản ứng với lính. Chỉ có: đi tới trạm, đổi qua lại giữa 2 điểm, chơi hoạt ảnh.
- **Luật:**
  1. **Trạm.** Mỗi nhân vật có một trạm cho mỗi khu mà họ dùng: các khu lao động của họ ở bảng 5.2.1, chỗ ngồi ở nhà ăn, chỗ tắm giặt ở sân trong, chỗ nằm ở buồng (đã có, dùng cho 18:30). Mỗi trạm gồm 2 điểm A, B cách nhau ≤ 2 ô và một khóa hoạt ảnh.
  2. **Lịch trạm theo giai đoạn** (ngày 27–29, bản `full`; khu lao động lấy từ bảng 5.2.1, ván 2 người theo luật chung khu):

     | Giai đoạn | Tí | Hai Lò | Khải | Út |
     |---|---|---|---|---|
     | 5:30 điểm danh | hàng điểm danh (đặt sẵn, như hiện có) | ← | ← | ← |
     | 6:00–11:00 | khu sáng | khu sáng | khu sáng | xưởng |
     | 11:00–12:00 | ghế nhà ăn | ghế nhà ăn | ghế nhà ăn | ghế nhà ăn |
     | 12:00–17:00 | khu chiều | khu chiều | khu chiều | xưởng |
     | 17:00 điểm danh chiều, khám | đứng yên ở trạm chiều (đang ở khu hợp lệ) | ← | ← | ← |
     | 17:30–18:30 | chỗ giặt, sân trong | ← | ← | chỗ giặt riêng của tù nữ, sân trong |
     | 18:30–21:00 | chỗ nằm (lùa về, T-038 #14), ngồi | ← | ← | chỗ nằm buồng nữ |
     | 21:00 | Chờ (R1) | ← | ← | ← |

     Hoạt ảnh theo khu: xưởng `go_bua` (Út, ở đe) hoặc `lau` (người khác: lau dụng cụ, bê sắt); bếp `khuay`; sân `quet`; hành lang VP `lau`; nhà ăn, chỗ giặt, chỗ nằm `ngoi` (đạo cụ: bát, chậu, không gì).
  3. **Đi tới trạm.** Lúc vào giai đoạn mới, hoặc lúc AI vừa về Theo lịch: tìm đường trên lưới va chạm một lần từ chỗ đang đứng tới điểm A của trạm (cùng hàm của `walkTo`, T-035 #3), đi bộ thường. Không đi qua ô **cấm** của giai đoạn đó (5.2: văn phòng, trạm xá ngoài giờ khám, kho xưởng, buồng khác giới, mái) và không qua cửa đang khóa; ô **khả nghi** thì đi qua được khi đang di chuyển. Bị chặn > 1000 ms (ví dụ người chơi đứng chắn ở cửa) thì tìm đường lại một lần; vẫn chặn thì đứng chờ, không tính là kẹt của lính.
  4. **Ở trạm.** Tới A thì chơi hoạt ảnh của trạm. Cứ 8000 ms (đếm theo tick) đi sang điểm kia (A ↔ B) rồi chơi tiếp. Không có số ngẫu nhiên.
  5. **Không bao giờ tự làm gì có hậu quả.**
     - AI Theo lịch không tăng Nghi ngờ (GDD 5.9.7), không bị lính "đi xem", không bị dẫn về, không bị bắt.
     - Không nhặt, trao, ghép, rèn, nấu, mở khóa, chui, đẩy; không mở hay tiến độ câu đố; không vào Trò chuyện; không tính là "Hai Lò đang nấu" (T-051) dù đứng ở bếp với hoạt ảnh khuấy.
     - Không tới chỗ chỉ dành cho sự kiện: phòng thăm (9:00–10:00 ngày 28), trạm xá giờ khám, hành lang VP của Hai Lò lúc đưa trà (10:00–11:00 ngày 28–29), góc gõ, tường W1, bàn góc nhà ăn. Mấy việc đó là việc của người chơi.
     - Trạm đặt cách mọi điểm tương tác và mọi ô cửa ≥ 2 ô, nên AI không chắn chỗ làm câu đố.
  6. **Người chơi và chế độ AI.**
     - Người chơi đổi sang nhân vật nào thì nhân vật đó thôi Theo lịch.
     - Người chơi rời một nhân vật → nhân vật đó Chờ tại chỗ (5.9.3). **Ban ngày, đầu giai đoạn kế tiếp, AI đang Chờ tự về Theo lịch** và đi tới trạm mới. AI đang Theo vẫn Theo (người chơi đang dẫn).
     - Phím R ban ngày, với một AI trong tầm của R: Theo lịch → Theo → Chờ → Theo lịch (bong bóng *"Theo"* / *"Chờ"* / *"Về việc"*, T-056 #9). Ban đêm chỉ Theo ↔ Chờ như cũ.
     - "Làm ngay" khi đang Theo lịch: làm xong thì về Theo lịch (D21 luật 4), đi lại tới trạm.
     - Ra khỏi hầm: Theo lịch, đi tới trạm của giai đoạn đang chạy.
     - 18:30: lùa về buồng (T-038 #14), vào Theo lịch ở chỗ nằm. 21:00: Chờ (R1). H3 lúc 19:00 ngày 28: theo luật H3 có sẵn.
     - Online: chỉ nhân vật không ai cầm mới chạy Theo lịch; rớt mạng ban ngày → Theo lịch (5.9.3).
- **Tiêu chí:**
  1. [TĐ] **Dữ liệu trạm** `FULL_AI_STATIONS` (level-designer; script kiểm bản đồ). Với mỗi nhân vật × mỗi khu ở luật 1:
     - 2 điểm A, B đi được (hitbox chân 10×6), cách nhau ≤ 2 ô, nằm trong rect của khu đó;
     - cách mọi điểm tương tác và mọi ô cửa ≥ 2 ô; cách mọi đoạn lộ trình lính ≥ 1 ô; không trùng trạm của nhân vật khác (≥ 1 ô);
     - có khóa hoạt ảnh thuộc 5 khóa của T-054 #8;
     - từ trạm của giai đoạn trước tới trạm của giai đoạn sau (theo lịch ở luật 2, gồm cả từ hàng điểm danh tới trạm sáng) có đường đi trên lưới đúng lịch ô của giờ đó, không qua ô cấm.
  2. [TĐ] **Tới đúng trạm, đúng giờ.** Chạy yên ngày 27, 28, 29 bản `full`, mỗi lần một nhân vật chính (4 lần), seed 1–3. Với mỗi giai đoạn ban ngày và mỗi nhân vật AI: sau đầu giai đoạn 20 s (đồng hồ thực), nhân vật cách A hoặc B của trạm đúng khu ≤ 1 ô, và hàm xác định nơi hợp lệ (cùng hàm của chỉ báo khu trên HUD) trả "hợp lệ" cho nhân vật đó ở chỗ đó. Ván 2 người: hai nhân vật của người chơi chung khu như luật 5.2.1 (khi là AI).
  3. [TĐ] **Không có hậu quả tự gây.** Cùng các lượt chạy yên ở #2, với mọi nhân vật lúc là AI Theo lịch: Nghi ngờ không tăng vì lý do nào do AI gây ra, 0 lần bị lính đi xem, dẫn về hay bắt, 0 việc cấm, 0 lần nhặt hay trao, trạng thái mọi câu đố và cờ cuối ngày giống hệt đầu ngày (trừ phần do lịch, ví dụ Ông Cả xuống hầm). Không lần nào AI Theo lịch đứng trong phòng thăm, trạm xá, văn phòng, kho xưởng, góc gõ, ô bàn góc.
  4. [TĐ] **Đổi qua lại.** Ca kiểm (chơi đơn):
     - (a) Cầm Tí, đổi sang Hai Lò lúc 8:00 ngày 28 ở bếp, dắt Hai Lò ra sân, đổi về Tí → Hai Lò Chờ ở sân; 11:00 Hai Lò tự đi tới ghế nhà ăn.
     - (b) Đứng cạnh Khải (Theo lịch) bấm R → Theo; R → Chờ; R → Theo lịch, Khải đi lại về trạm. Ban đêm 28: R chỉ đổi Theo ↔ Chờ.
     - (c) Út đang Theo Tí lúc 11:00 → vẫn Theo (không tự về ghế).
     - (d) Ping "Làm ngay" Hai Lò (Theo lịch, ở bếp) đẩy thùng → đẩy xong về Theo lịch, đi về trạm bếp.
     - (e) Tí ra hầm lúc 12:00 → Theo lịch, đi tới trạm chiều.
  5. [TĐ] **Ở trạm.** Một AI đứng ở trạm 40 s: đổi A ↔ B đúng 5 lần (mỗi 8000 ms ± 1 tick), khung hoạt ảnh đúng khóa của trạm. Hai lần chạy cùng seed, cùng lệnh → cùng vị trí từng tick.
  6. [TĐ] **Không kẹt, không nặng.** `sim:stuck` ngày 27–29 seed 1–3: 0 AI đứng yên > 5 s ngoài trạm khi đang Theo lịch (trừ lúc người chơi chắn đường, có log). Tìm đường chỉ chạy lúc vào giai đoạn, lúc về Theo lịch, hoặc lúc bị chặn > 1000 ms; mỗi lần ≤ 2 ms trên máy dev; không tìm đường mỗi tick.
  7. [TĐ] **Không đụng đêm và M1.** Đêm 28–29, đêm 30: không AI nào chạy Theo lịch (Chờ hoặc Theo như cũ; ca D21 của T-047b #19 vẫn qua). Bản M1: không đổi gì; 4 replay vàng M1 giữ hash.
  8. [NG] **Cảm giác.** Một người chưa chơi xem bản `full` ngày 28 trong 2 phút, không cầm phím, rồi trả lời được: mỗi người trong ba đồng đội đang ở đâu và đang làm gì. Ghi lại câu trả lời. Không ai nói "họ đứng đực ra".
- **Lát cắt M1: không làm ở M2.** Lý do:
  - 4 replay vàng M1 là thước đo hồi quy cho phần code dùng chung với `full`. Đổi hành vi AI ở M1 là phải ghi lại cả 4, đúng lúc M2 đang sửa chung `interact.ts`, `engine.ts`, `stealth.ts`.
  - Người thử T-012 chơi bản đóng băng (tag `m1a-t012`). Bản đó không đổi được, và kết quả T-012 phải so được với đúng bản họ chơi.
  - Lát cắt M1 chỉ có ngày 28 rút gọn, người chơi cầm gần như cả ba người suốt; AI đứng yên ở đó ít lộ hơn ở bản 3 ngày.
  - Xem lại ở M3: nếu bản web miễn phí vẫn dùng lát cắt M1 (GDD §14 câu 6) thì bật T-066 cho M1 và ghi lại 4 replay theo quy tắc chung 2.

---

## 4. Thứ tự làm và song song

### 4.1. Các sóng

| Sóng | Việc | Điều kiện vào |
|---|---|---|
| 0 (ngay) | T-033 (**xong**), T-034 (đọc lại cỡ XS), T-035 (#4 `sim:paths` trước), T-044 (**xong** phần lời và dữ liệu), T-056 (trừ phần chờ ở §14.11). Song song, ngoài M2: T-029, T-032. **T-012 đợt 1** (chơi đơn, ≥ 3 người mới, trên bản M1 đóng băng, §4.3) | — |
| 1 | T-036a, T-036b, T-037, T-038, T-039, T-045, T-055 | T-038 cần T-035; T-036b cần T-035 #4; T-045 cần T-038 |
| 2 | T-046, T-047a, T-047b, T-054 | T-047a cần T-036b #22, #23 và T-037 #1; T-047b cần T-036b #1–#17 và #21, T-039, T-045, T-047a |
| 3 | T-048, T-049, T-066, T-040, T-041, T-051 | T-048, T-049, T-051 sau T-047b (không chờ T-047c). T-066 trước T-040, để bài hướng dẫn ngày 27 dựng trên AI đã biết đi làm |
| 4 | T-042 → T-043, rồi T-047c | T-042 cần T-047a; T-043 sau T-042 và T-046; T-047c cần T-047b, T-036b #24, T-035 #4b và T-045 #2, #12 |
| 5 | T-050, T-052, T-053, T-057, T-058 | T-029, T-032, T-047c xong trước T-050 (ca mạ ở T-050 #2); T-052 chờ kết quả T-012 đợt 2; T-057 #1 làm sớm được |
| 6 | T-059 → T-060 | |

**Vì sao đổi thứ tự so với bản trước** (review 14.8): khi chưa có kết quả T-012, làm trước những việc **ít nhạy** với T-012 (đêm 30, kẻ chỉ điểm, Hội ý, lưu game), để những việc nhạy nhất (T-040 → T-043, nhịp ngày) rơi vào lúc đã có kết quả T-012 đợt 1.

Thứ tự ưu tiên khi chỉ có một gameplay-programmer:
T-038 (gồm đợt sửa sau QA, #14–#16) → T-039 → T-037 → T-047a → T-045 → T-046 → T-047b → T-048 → T-049 → T-066 → T-040 → T-041 → T-042 → T-043 → T-047c → T-051 → T-052 → T-053 → T-050.
T-037 nhỏ (XS), chen vào lúc nào cũng được, nhưng #1 (định nghĩa cờ) phải có trước T-047a. *(Review 16.7.)* T-047c xếp sau cùng trong phần nội dung vì là phần dễ cắt nhất: nếu không kịp, tắt `enableMarketFenceHole` (công tắc khẩn) mà không mất replay vàng nào.

### 4.2. Ai chạm file nào (để chia người làm song song)

| File / khu | Việc chạm | Ghi chú |
|---|---|---|
| `src/data/levelsFull.ts`, `docs/levels/k1-k4.md` | T-033, T-036a, T-036b (gồm chỗ sinh lính đổi gác #21, danh sách ô đêm 30 #17; *2026-12-24:* `onTile`/`when` của ô dành sẵn #22, `FULL_NIGHT_PATH_B` #23, lỗ rào và ngõ chợ `FULL_FENCE_LANE` #24) | Chỉ level-designer sửa (gồm hai dòng cửa đêm ở `FULL_TILE_SCHEDULE`, `FULL_PICKUP_WINDOWS`, `sweptDoors`, ô bóng tối cạnh rào; review 16). Programmer chỉ đọc (T-047a #20, T-047b #18, T-047c #17 và T-042 #7, T-043 #6 đọc dữ liệu từ đây) |
| `src/data/tiles.ts` | T-033 (`Y`, `C`), T-036a, *T-047a #20* (thuộc tính `climb`, ký tự `^`) | Sau T-047a, pixel-artist chỉ đổi `frame` của `^` (T-054 #7) |
| `src/sim/level.ts` | *T-047a #20* (va chạm khi Leo) | Luồng A |
| `src/sim/full/reservedTiles.ts` (mới) | *T-047a #20* (hàm dựng ô dành sẵn) | T-047b chỉ gọi hàm trong `enterNight30Full` (#20d) |
| `src/sim/m2Features.ts` → `src/sim/full/*.ts` | T-035 tách; sau đó day (T-038; *T-042 #7 thêm nhánh rọi cửa buồng sau T-038*, T-043), khai (T-039), puzzles (T-040–T-043), informer (T-041 #6, T-045), council (T-046) | Tách trước để 2 programmer làm song song được |
| `src/sim/interact.ts` | T-038 (`onEnterPhase`), T-039, T-047a (Leo), T-047b, T-066 (phím R ba bước), T-040, T-041, T-042, T-043, T-047c | Điểm nóng, **chỉ luồng A** chạm, làm tuần tự theo thứ tự luồng A |
| `src/sim/full/aiSchedule.ts` (mới) | T-066 | `engine.ts` chỉ thêm một lời gọi trong nhánh Theo lịch của `stepAiActors` |
| `src/sim/storyEvents.ts` | T-040 (W2, Dạy gõ, dừng đồng hồ), T-041 (Dạy gõ Út), T-045 (W3 phần 2, Út, báo cáo, nối dây T-044), T-046 (H3) | Tuần tự T-045 → T-046 (luồng B). T-040, T-041 (luồng A) chạm khối khác và làm sau T-046 |
| `src/sim/night30Full.ts` | T-045 (#10, nhánh lính kẻ chỉ điểm báo), T-047b, T-048, T-047c | Tuần tự T-045 → T-047b → T-048 → T-047c (T-047a không chạm file này) |
| `src/sim/engine.ts`, `zones.ts` | T-038 (gồm móc dừng đồng hồ #13), T-047b (đuổi, AI Theo), T-066 (một lời gọi Theo lịch, sau T-047b), T-051 | Tuần tự: **T-051 sau T-047b**. T-040 **không** sửa `engine.ts`: dừng đồng hồ W2 đi qua móc T-038 #13, nên T-040 (luồng A) và T-051 (luồng B) chạy song song được |
| `src/sim/stealth.ts` | T-047b, T-051 | Tuần tự: **T-051 sau T-047b**. T-047c dùng cơ chế miễn phát hiện có sẵn; nếu phải sửa file này thì báo Producer |
| `src/data/storyFull.ts` | T-044 (`SUSPECT_INFO` **ở lại đây**), T-048, T-056 | T-044 đã xong trước T-056 |
| `src/data/puzzles.ts` | T-044 (bảng nhịp, W3), T-056 (chữ) | Cùng narrative-writer, làm tuần tự |
| `src/data/schedule.ts` | T-037 (cờ), T-038 (lịch, `nightLampSweep`) | |
| `src/data/night30.ts` | T-047b (`boatArriveSec`, `boatLeaveSec`, `alarmBoatWaitSec`, `guardChangeSec`, …), T-035 #4b (`fenceMeetHoldMs`, `fenceMeetMsPerChar`, `fenceMeetFrameMinMs`, `fenceMeetAdvanceMinMs`; bỏ `fenceMeetSceneMs`; review 17.5) | T-047c chỉ đọc bốn số `fenceMeet*` |
| `src/data/voice.ts`, `enemies.ts` | T-045 (dòng tai nghi phạm), T-051 (tai Cai Hứa), T-052 | Tuần tự T-045 → T-051 → T-052 |
| `src/net/*` | T-045 (lọc snapshot, gói riêng theo máy gồm loại "máy đang cầm nhân vật X"), T-047c (đăng ký `fenceMeet` vào gói riêng), T-049, T-050, T-029, T-032 | tech-lead làm đầu mối. T-047c sau T-045 |
| `src/scenes/UiScene.ts`, `src/ui/m2Panels.ts` | T-046, T-043, T-048, T-052, T-053 | **T-046 trước T-043** (cùng `m2Panels.ts`). Mỗi việc thêm bảng riêng |
| `src/ui/t006Panels.ts`, `src/ui/m3Modals.ts` | T-045 (#11), T-048 | Tuần tự |
| `src/scenes/LobbyScene.ts` | T-037 (chặn thiết bị chỉ cảm ứng, không đọc cờ), T-050, T-052 | |
| Script art và `public/assets` | T-054 | Không đụng code |
| Script âm thanh, `public/audio`, `docs/AUDIO.md` | T-044 (#4), T-055 | |
| `src/sim/tests/`, `docs/qa/replays/` | Mỗi việc một file test; T-058 tạo replay | |

Chạy song song: level-designer (T-036a, T-036b), tech-lead (T-035 → T-029 → T-049/T-050 phần mạng), narrative-writer (T-056), pixel-artist và sound-designer (T-054, T-055), và **hai** gameplay-programmer theo hai luồng không chung file:
- **(A)** T-038 (gồm #14–#16 sau QA) → T-039 → T-047a → T-047b → T-048 → T-066 → T-040 → T-041 → T-042 → T-043 → T-047c.
- **(B)** T-037 → T-045 → T-046 → T-049 (cùng tech-lead, sau T-047b) → T-051 (sau T-047b) → T-052 (sau T-012 đợt 2) → T-053.
- Luồng B rảnh khi chờ T-047b thì làm T-057 #1 (nhỏ, không chung file).
- *(Sửa theo review 16.7.)* Hành động Leo và hàm dựng ô dành sẵn là **T-047a**, việc nhỏ làm sớm ở luồng A, để T-042 không phải chờ cả đêm 30. T-037 (luồng B) chỉ định nghĩa cờ, không chạm code của luồng A. Đường găng nay là T-047a → T-047b → T-048 → T-058 (5 replay) → T-059; T-047c nằm ngoài đường găng.

### 4.3. Rủi ro và điểm dừng

1. **T-012 chưa chạy** (review 14.8; không bàn lại quyết định mở M2 của chủ dự án).
   - Nếu (a) hoặc V1 trượt: dừng M2 theo GDD §13, giữ nguyên code nháp.
   - Nếu V3, V4, V5 trượt: nhịp ngày, tầm nghe hoặc lịch phân khu có thể đổi.
   - **Việc dễ phải làm lại nhất**, xếp theo mức nhạy:
     - Nếu (a) trượt ("làm lại nhịp ngày"): T-038 (lịch, mốc Đợi, phân khu), T-040, T-041, T-042, T-043 (nhịp ngày 27–29), bảng §1.6 và §1.7, T-057.
     - Nếu V3/V4/V5 trượt: T-051, T-052, T-050, T-038 #10 (phân khu).
     - Ít nhạy: T-035, T-036a/b, T-037, T-039, T-044, T-045, T-046, T-047a/b/c, T-048, T-049, T-054, T-055.
   - **Đề nghị cho Producer (rẻ):**
     - **Đóng băng ngay một bản build M1 cho T-012:** chép `dist/` của bản M1 hiện tại cùng hash của 4 replay M1 vào `docs/qa/evidence/T-012/build-m1-frozen/`. T-012 chơi trên bản này, không trên bản đang làm M2. Lý do: code M2 sửa chung `interact.ts`, `engine.ts`, `stealth.ts` với lát cắt M1 (D9, T-039 #6), mà 4 replay chỉ phủ 4 đường đi, nên bản M1 mà người thử chơi có thể khác bản đã duyệt.
     - Chạy **T-012 đợt 1** (chơi đơn, ≥ 3 người mới, không cần mạng) song song với sóng 0–1.
     - Thứ tự sóng ở §4.1 đã đưa việc ít nhạy lên trước, việc nhạy nhất (T-040 → T-043) xuống sóng 3–4.
2. ~~E3 (> 60 s) có thể không đạt~~ **Đã giải bằng D5** (phương án (A), GDD sửa đợt 9). Rủi ro còn lại: người chơi thấy luật "thúng chỉ vào lúc 0:00" là cứng vô lý. Đo ở T-059 #3 (hỏi người chơi lần đầu) và T-060. Đòn bẩy nếu có vấn đề: cho đốm đèn ghe nhấp nháy rõ hơn, thêm câu ở W4. Không đổi luật.
   - *(Review 15.3.)* D5 chuyển một phần kết KT2 thành KT4: Út tự thoát trước 0:00 nay không còn, và nhóm đã dũa xong mà bị báo động trước 0:00 cũng ra KT4. D24 khuyến khích dũa trong pháo lẻ, nên số lần báo động trước 0:00 có thể tăng. T-059 #3 tách nguồn KT4. Vượt 10% thì dùng đòn bẩy ở D24 (dời đổi gác), rồi tới đòn bẩy cuối GDD §8 ("chỉnh ngưỡng báo động/dũa đêm 30"). Không đổi luật thúng.
3. **Thời lượng 40–55 phút** chưa ai đo. Nếu QA đo thấy lần đầu > 55 phút, đòn bẩy đầu tiên là mốc Đợi và khối việc tùy chọn ngày 29 (§1.7), không cắt câu đố bắt buộc.
4. **Bí mật trên mạng:** `stage_save` vẫn chứa mọi bí mật (T-027). T-045 và T-050 chỉ hứa "chống lộ qua giao diện và snapshot", và ghi đúng câu đó trong báo cáo. Chấp nhận khi chơi với nhóm bạn qua LAN.
5. **M1 phải còn nguyên:** mọi việc giữ 4 replay vàng M1. Đổi hash mà không chứng minh nguyên nhân thì việc đó Không đạt.
6. **Phạm vi và người duy trì** (review 14.7): 28 việc là nặng với một người duy trì. Đã cắt hoặc hoãn mà không đụng lõi: T-057 bỏ Monte Carlo (M → S); T-052 #1/#5/#6 chờ T-012 đợt 2; T-053 là việc trượt sang M3 đầu tiên. **Không cắt nội dung** (ngày 27–29, kẻ chỉ điểm, đêm 30): đó chính là trò chơi.
7. **Ba tính năng từng chờ chủ dự án** *(đã quyết 2026-12-24, §1.3)*. Đường B và lỗ rào thêm việc cho T-036b (S → M), T-042, T-043, T-047a, T-047c, T-054, T-055, T-056, T-058. Bù lại, D28 bớt việc ở T-053 (bỏ nút Mic, nút Chữ) và bỏ hẳn phần điện thoại online, nhưng phần đó vốn đang tắt, nên không giải phóng việc nào đã xếp lịch.
   - *(Sửa theo review 16.7: ước lượng cũ "khoảng một việc M" là thấp.)* Ước lại: **khoảng 2–3 việc cỡ M tính chung**. Gồm: T-047a (S) + T-047c (M) thay phần thêm vào T-047; T-054 #7 (≈ M: cảnh ngõ chợ, sprite và chân dung mạ); T-058 #9, #10 (≈ S–M); T-036b, T-042, T-043, T-055, T-056 mỗi việc S hoặc XS. Không phình so với "game vừa" (một loại ô, một ngõ, một nhân vật, một cảnh), nhưng là việc mới thật.
   - Nếu M2 chậm, thứ tự trượt: **T-053 trước** (như cũ). Nếu tới T-059 một trong hai tính năng còn lỗi chặn: Producer tắt cờ (công tắc khẩn, T-037 #5), đóng M2 với ghi chú "chưa xong", làm tiếp ở M3. Không gỡ code. Nhờ P-a (5 replay vàng không phụ thuộc hai tính năng, T-058 #1, #10), tắt cờ chỉ còn là bỏ các ca từ điểm lưu của tính năng đó và ghi lại hash; tiêu chí 1–4 của M2 giữ nguyên bằng chứng. Ranh giới cắt trùng ranh giới việc: lỗ rào = T-047c; đường B = T-042 #7, T-043 #6 phần ban đêm (ô `^` và Leo của T-047a để lại, vô hại khi cờ tắt).
   - Rủi ro thiết kế: đường vòng lỗ rào có thể thành bẫy làm Tí bị bỏ lại (đo ở T-059 #3). Đòn bẩy, chỉ đổi dữ liệu: rút ngõ chợ ngắn lại (T-036b #24 hạ cận dưới 25 s), hoặc hạ `fenceMeetMsPerChar` 60 → 50 (≈ 20 ký tự/s). Không đổi luật thúng.
   - *(Review 16.5.)* Rủi ro nhịp: mỗi lượt có vài giây đi bộ trong ngõ trống, không có quyết định nào. Cảnh gặp mạ dài hơn (D27 ý 4) đã cho phép rút ngõ mà vẫn giữ 25–40 s. Nếu T-059 #3 thấy đoạn này chán thì rút ngõ trước; cái giá của đường vòng nên đến từ việc phơi mình ở sân, không từ quãng đi.

---

## Phụ lục A. Lỗi của bản nháp 2026-12-03 (đã bỏ)

- "Mọi ngày 10:00–11:00 Hai Lò hợp lệ ở hành lang VP" và "ngoại lệ ngày 27–29": trái E4 (critic 13.3 #3).
- "Ban đêm `aiMode: 'follow'` bám người đứng gần nhất" (§8): trái R1.
- Nhịp bước `90, 90, 90` / `380, 90` / `100, 100, 380` ms: số cũ, trùng với từ đã học (G1).
- Thư bị bắt thì "không hoàn thành `nho_gui_tin`", nhưng không nói thư còn hay mất: thiếu E2 (không tịch thu, đưa lại được).
- "Báo động trước 0:00 → KT4" viết như hệ quả chắc chắn: trái E3 lúc đó (một luật duy nhất). *Ghi chú 2026-12-23:* bản này đã chốt đúng hệ quả đó thành luật (D5), nhưng có lý do (E3 không đạt được bằng bản đồ), có hư cấu (thúng hẹn giờ Tý) và có dấu hiệu nhìn thấy được, kèm sửa GDD qua critic.
- "Nếu cắt lỗ rào: thúng rời sớm 0:14": tự quyết thay chủ dự án.
- Tiêu chí §10 không chia theo việc. Không có replay input thật. "M2-02 chạy 4 replay hoàn chỉnh" nhưng không định nghĩa replay hợp lệ là gì. Không có online 3–4 người thật, không có điện thoại, không có E3.
- Không có danh sách hiện trạng, nên code nháp bị coi như đã xong.

---

## Phụ lục B. Đã sửa theo phản biện (`studio/reviews/gdd-vuot-nguc-giao-thua.md` §14, 2026-12-23)

### B.1. Chín mục phải sửa (§14.10)

| # | Mục của critic | Đã sửa ở đâu |
|---|---|---|
| 1 | E3: chọn (A) hoặc (B); thúng có từ lúc nào; ô thoáng đêm 30; GDD sửa đợt 9; `sim:paths` trước; tách T-036 | **Chọn (A)** (D5, D18). Ô thoáng **bít** đêm 30, cửa buồng nam không mở khóa được (D19). GDD §6.3, §7.1, §7.5 sửa đợt 9. T-035 #4 làm đầu tiên, đo **cận trên** từ ngoài cửa sổ. T-036 tách T-036a / T-036b. T-047 #7, #14, #18 viết lại |
| 2 | T-045 #2 thành phép thử không phụ thuộc; 3 rò rỉ vào §2; AI Khải ở H3; giới hạn `stage_save` | T-045 #2 (a)–(d), #12; §2 dòng 71–74; D4 và T-046 #6 (AI Khải chỉ dùng manh mối 1/2); mục tiêu T-045, T-050 #2, §4.3 #4 ghi đúng giới hạn |
| 3 | Ca biên đêm 30: phục kích trước 0:00; phục kích khi đã có người lên thúng; ai bị bắt, kết thúc nào | D20 (a)(b)(c); T-047 #12 ca (a)–(d); T-048 #1, #2; T-058 #8; GDD §6.3, §7.5 |
| 4 | D15: theo GDD 557 hoặc sửa GDD; giá trị chu kỳ rọi đèn | D15 giữ luật GDD (giường trống +40), lịch rọi giây 4/52 (nam), 8/56 (nữ); T-038 #6 ca (a)–(h); T-036a #16 đường A ≤ 38 s; GDD 5.8.3 thêm số |
| 5 | T-037: phụ thuộc, nhận diện cảm ứng, cột "khi bật", hạn chót | §1.3 viết lại (cột "khi bật" có mâu thuẫn lịch đường B, lối ra mới của lỗ rào, bỏ câu "không vẽ lại bản đồ"); T-037 chỉ còn cờ + `LobbyScene`, nhận diện bằng `pointer: coarse` + `any-pointer: fine`; móc chuyển sang T-042 #7, T-047 #17, T-036a #13; hạn chót ở §1.3 |
| 6 | Tối 27: thời gian cho W2; bảng dạy 3 ngày (gồm dòng đêm đầu) | D22 (dừng đồng hồ trong W2, W2 là cổng ở 20:59); T-040 #5, #6, #9; §1.6 (bảng dạy, có dòng đêm 28); T-041 #9, T-042 #8, T-043 #11, T-047 #2 |
| 7 | D10, D11, D13 | D10 (chạm Q / giữ Q 800 ms; Ăn nói đang hồi thì không làm gì) → T-039 #1, #2; D11 (online 20 s, rớt mạng → AI) → T-043 #6; D13 (người chơi tự đi) → T-042 #1 |
| 8 | Ma trận file và phụ thuộc | §4.2 viết lại (thêm T-038, T-040 ở `interact.ts`); T-051 sau T-047; T-043 sau T-046; hủy báo cáo chỉ ở T-045 #7 (T-039 #1 chỉ cấp `talkedBy`); dòng tai nghi phạm chuyển vào T-045 #8 |
| 9 | T-035 #3, T-053 #2, chỗ chạy T-049 #2, đường dẫn T-034 | T-035 #3 (`validateGuestCommand`); T-053 #2 (hàm thuần trong `sim:test` + máy thật); T-049 #2 chạy ở `sim:roundtrip`, T-035 #8; T-034 trỏ về §14 |

### B.2. Mục "nên sửa" đã làm

- D3: thấy hắn đi báo tính là 1 manh mối của nhóm (T-045 #7, GDD 5.6).
- D7: dòng "dũa đang ở đâu" (T-043 #8, T-047 #2).
- D14: ghi số lần Vật ngã (T-039 #5, T-059 #3).
- D9: GDD 5.8.3 sửa 85 → 90 cho Cai Hứa.
- D1: người nghe thử phải đã học 12 từ (T-044 #6).
- T-057 bảng tất định; T-052 chờ T-012 đợt 2; T-053 trượt M3 đầu tiên (§4.3 #6).
- Story 7.3.a câu thay thế (T-056 #6).
- Bảng ngân sách giờ ngày 29 (§1.7, T-043 #12).
- Đóng băng build M1 cho T-012 (§4.3 #1, đề nghị cho Producer).

### B.3. Đầu vào của Producer cùng ngày

- **Số thật từ T-033** (thay ước lượng ở §4.3 cũ): đường mái cả nhóm ≈ 26 s; Út ≈ 30–34 s; nhỏ nhất 12,9 s. Dùng ở D5.
- **Phát hiện của level-designer cần code:** Bảy Thận rung hướng và bắt người dù có `giup_bay_than` (D23, T-047 #13, T-036b #18); Út mở khóa cửa buồng nam (D19, T-047 #18); bít ô thoáng viết thành luật trong `enterNight30Full` (T-047 #18); bị bắt bật `co_nguoi_bi_thuong` (T-039 #6); điểm bám tùy chọn cho Út (T-036b #19); xem lại `g_dem30_hl` (T-036b #20); AI không qua cửa sổ, dây, thúng (D21, T-047 #19); ô `Y`, `C` (T-035 #10, T-054 #3).
- **T-044 xong:** nối dây vào T-045 #3, #5, #9, #11 và T-046 #6; `GAIT_TEACHING_M2` được duyệt (T-041 #5); `SUSPECT_INFO` ở lại `storyFull.ts`; `STORY_CLUES.clue_1` của M1 dài 86 ký tự → T-056 #7. Hai câu hỏi chốt ở D17: kẻ lộ bị dẫn đi sau H3 và rời bản đồ; W3 nhánh `chi_diem_lo` không mở manh mối 2.

### B.4. Đã sửa theo phản biện lần 2 (review §15, 2026-12-23; GDD sửa đợt 10, v1.9)

| Mục của critic | Quyết định | Đã sửa ở đâu |
|---|---|---|
| **C1** (15.3): dũa trước 0:00 chỉ có rủi ro | Chọn (α): **đổi gác 0:05 cho mọi ván**, +1 lính tuần bãi lạch ở giây đêm 435. Bảng ngân sách cho thấy mỗi giây dũa trong pháo lẻ làm nhóm xuống bãi sớm 1 giây. Chờ hết tới 0:00 thì luôn gặp đổi gác, kể cả khi chạy tối ưu; dũa 1 thanh trước thì nhóm thường qua gần hết trước 0:05. H5 "chờ nhau" có giá trở lại | D24; D5 ý 4 viết lại; §1.6 (dòng đầu đêm 30 giãn ra); T-036b #21; T-047 mục tiêu, #2, #3, #16; T-043 #8; T-056 #6; T-059 #3; T-060; §4.3 #2; GDD §6.2, §6.3, §8 |
| 15.1: câu "P6 không thiếu giờ" sai | Sửa: dây phơi trên thực tế phải lấy ở giờ cơm 29 (khung chật nhất); đếm số lượt chưa có `grapple` lúc 21:00 ngày 29 | §1.7; T-043 #12; T-059 #3 |
| 15.5 #1, 15.2: D21 chồng lên luật Theo cũ | Năm luật: chờ lượt không phải kẹt; người dẫn lên thúng → đi nốt vệt (bị xét như Chờ); người dẫn bị bắt → Chờ (giữ luật cũ, lệch đề nghị critic, có lý do); Làm ngay → về đúng chế độ trước; cổng đóng → đứng chờ, trình giấy lại. Thêm: điểm vệt chưa ai qua thì không bỏ; điểm không làm được = `cut` | D21; T-047 #14, #19 (viết lại, 9 ca, thứ tự Tí → Khải móc dây → Tí xuống trước → Tí lên thúng trước); GDD §5.9.7 |
| 15.5 #2: Cai Hứa 90 s so với bản đồ 31 s | Nhận vòng ≈ 31 s, bỏ "→ tường biển"; ghi tác động (mái thấp, chân thang bị soi gấp ~3 lần) | D25; T-036b #10; T-047 #10; GDD §6.2 |
| 15.5 #3: báo động sau 0:00 | Công thức `min(alarmBoatWaitSec, boatLeaveSec − t)`, `t` là giây đêm không tính H5; ca (d) đổi thành 0:13 → 30 s, thêm (d2) 0:14:30 → 7,5 s, (d3) có H5 | D5; §1.4; T-047 #7; GDD §6.3, §13 M2 tiêu chí 5 |
| 15.5 #4: dạy R và ping "Làm ngay" | Dòng ping ở P1 ngày 27; dòng R lúc song mở lần đầu ở đêm 30 | §1.6; T-040 #9; T-047 #2 |
| 15.5 #5: đèn pha 24 px hay 18° | **Nón 18°, tầm 160 px** (theo dữ liệu và phép tính chỗ nấp); vệt 24 px tạo dải an toàn miễn phí ở đầu tầm | D25; T-047 #8; T-054 #3; GDD §6.1 |
| 15.5 #6: rọi đèn phạt +70 | Bị thấy chui (ra hoặc vào) trong một lần rọi → không tính giường trống ở chính lần rọi đó | D15; T-038 #6 (e2); GDD §5.8.3 |
| 15.5 #7: ma trận file | `night30Full.ts` thêm T-045; dừng đồng hồ W2 đi qua móc của T-038 (#13), T-040 không sửa `engine.ts`; T-047 #18 đọc danh sách ô từ dữ liệu T-036b #17; GDD §5.8.13 thêm tốc đuổi Cai Hứa 90 | §4.2; T-038 #13; T-040 file, #5; T-045 file; T-047 #18; GDD §5.8.13 |
| 15.5 #8: W2 online dừng đồng hồ mãi | Online chỉ dừng khi bài W2 có thao tác trong 10 s gần nhất | D22; T-040 #5 (e); GDD §5.5 |
| 15.4: GDD §14.4 còn ghi "quyết trước M2" | Sửa theo hạn chót ở §1.3 | GDD §14 |
| QA T-032 G1 + T-061 (Producer giao) | Đồng hồ "hết câu" **tính chung** (khớp code hiện tại, không phải sửa code); "Chốt từ" chỉ chốt từ của người bấm | D25; GDD §5.5 |

**Việc của người khác do đợt sửa này sinh ra (Producer chuyển):**
- `pixel-artist`: `art-style.md` §5.1 còn ghi đèn pha "Vệt 24 × 160 px" → đổi thành nón 18°. T-054 #3 đã đổi.
- `narrative-writer` (T-056 đang làm): câu thúng ở bảng kế hoạch và HUD đầu đêm 30 đã đổi; thêm 3 dòng (đổi gác, ping P1, phím R).
- `level-designer`: T-036b #10 đổi tiêu chí (31 s), thêm #21 (chỗ sinh lính đổi gác). Không đụng T-036a.
- BACKLOG T-061: phần designer xong; còn G2 (programmer), G3 (pixel-artist hoặc level-designer).

### B.5. Theo quyết định chủ dự án 2026-12-24 (GDD sửa đợt 11, v2.0)

Quyết định: **giữ** đường B đêm 28–29 và lỗ rào phía chợ, làm trong M2; **cắt** điện thoại làm máy khách online khỏi M2. Kèm hai việc Producer giao: đồng bộ chữ với T-056, và sửa `pathcheck.ts` còn kiểm "> 60 s".

| Việc | Quyết định | Đã sửa ở đâu |
|---|---|---|
| Đường B (cột "việc còn lại" của §1.3 cũ, ý 1) | Út mở cửa buồng nữ ở đêm 28–29 (chỉ cửa đó, danh sách dữ liệu); mép mái có chỗ bám `^` (16..18,21), chỉ Út leo 1500 ms; về trước lần rọi buồng nữ giây 56; khung đi 48 s, khứ hồi đi thường ≤ 30 s | D26; §1.3; §1.6; §1.7; T-036b #22, #23; T-042 #7, #8; T-047 #4, #20; GDD §4.2, §5.2, §5.5, §5.8.3, §7.1 |
| Mâu thuẫn lịch đường B ↔ đối chất (ý 2) | Chọn **(a)**: đối chất mở tới hết đêm 29 nếu chưa dùng; Út ở vòng cửa sổ → khung 5 là lời Út; đối chất ban đêm dừng giây đêm. Bỏ (b) mà bản trước nghiêng tới, vì đường B nay là tính năng thật, cần chạm mạch truyện chính | D26 ý 5; T-043 #6; T-056 #1; GDD §5.2.2, §7.4 |
| Lỗ rào: lối ra mới, luật thúng khi lỡ P5, bản đồ (ý 1–3) | Lỗ rào **không** là lối ra (ngõ chợ cụt), nên cận trên D5 và `duong_ra` không đổi. Giữ luật thúng vẫn vào khi lỡ P5; lỗ rào cho mạ chỉ chỗ thúng nếu chưa đánh dấu. Gặp mạ không cần thư đã viết. Dời lỗ rào về tường nam sân trong; ngõ chợ vẽ trong dải trống hàng 34–38, cột 36–79, không dịch chuyển, không đổi kích thước lưới. Đường vòng dài hơn đường thẳng 25–40 s | D27; §1.3; D2; T-036b #22, #24; T-047 #1, #14, #16, #17, #21; T-048 #3, #4; GDD §4.3, §5.5, §6.3, §7.1, §7.3 |
| Ô "chỉ Út leo" | Ký tự `^`, thuộc tính `climb`; hàm dựng ô dành sẵn dùng chung, chạy cả trong `enterNight30Full` | D26 ý 4; T-047 #20; T-035 #10; §4.2 |
| Cờ | Hai cờ **bật** mặc định, giữ làm công tắc khẩn, có ca chạy yên khi tắt; bỏ cờ điện thoại online | §1.3; D2; T-037 (viết lại); T-059 #2 |
| Điện thoại online | Cắt. `LobbyScene` chặn thiết bị chỉ cảm ứng không điều kiện. T-053 bỏ nút Mic, nút Chữ. T-050 không có phần điện thoại | D28; §1.1, §1.2; T-050; T-053 #1, #6; GDD §3.2, §5.9.1, §12, §13 M2 tiêu chí 8 |
| Replay vàng | `m2-kt1` có đường B đêm 29 và đối chất ban đêm có Út; `m2-kt2-bon` có lỗ rào gặp mạ (không thư, thúng chưa đánh dấu); `m2-kt2-o-lai` có đường B đêm 28; thêm ca chống kẹt (d2) và ca biên đêm 30 (d), (e), (f) | T-058 #1, #4, #8; GDD §13 M2 tiêu chí 10 (mới) |
| Đồng bộ chữ T-056 | Chép chữ chốt của writer vào spec và GDD: *"Chưa có thúng. Giao thừa mới chèo vô."*, *"Kẻng báo động. Đèn ghe ngoài lạch tắt."*, *"Dạ… giấy đâu? Không giấy, tui không mở."*, *"Đổi gác. Ca đầu năm xuống bãi lạch."*, dòng H3 *"Cai Hứa đi dọc hàng. Gần hắn chỉ được thì thầm."*, dòng giờ búa *"Giờ búa 12–14 giờ: búa át tiếng nói. Rèn đồ cấm không bị bắt."* và mọi dòng ở bảng §1.6 theo story §12.5 | D5; D23; D24; §1.6; T-047 #3, #7; T-056 #6; GDD §6.3 |
| `pathcheck.ts` còn kiểm "> 60 s" | Sửa sang cận trên ≤ 60 s hoặc bỏ bảng thời gian, trỏ về `sim:paths` | §1.4; T-035 #11; T-036b #1b |

**Không đổi tiêu chí T-038, T-039** (đang code). Lưu ý cho T-038, không phải tiêu chí mới: đối chất ban đêm 29 (T-043 #6) dựa vào móc dừng đồng hồ #13 để giây đêm 28–29 cũng đứng; nếu móc chỉ dừng đồng hồ ban ngày thì T-043 sẽ báo Producer.

**Việc của người khác do đợt này sinh ra (Producer chuyển):**
- `level-designer`: T-036b #1b, #22–#25 (cỡ S → M). Phải xong #22–#24 trước khi T-047 code #17, #20.
- `tech-lead`: T-035 #4b (e), (f) và #11; `TECH.md` §7 thêm ký tự `^`.
- `gameplay-programmer`: T-037 viết lại (2 cờ bật, bỏ cờ điện thoại, #5 công tắc khẩn); T-047 #1, #4, #17, #20, #21 (luồng A); T-042 #7, #8; T-043 #6; T-048 #3, #4; T-049 #1; T-053 #1, #6.
- `pixel-artist`: T-054 #7 (mép mái, rào tre và đống củi, ngõ chợ, mạ Tí).
- `sound-designer`: T-055 #2 (leo mái, nền ngõ chợ, câu sáo gặp mạ).
- `narrative-writer`: T-056 #1, #8; story §7.2, §7.3.a, §7.4, §8, §13.
- `qa-tester`: T-058 #1, #4 (d2), #8 (d)–(f); T-059 #2, #3.
- `design-critic`: đọc lại D26–D28 và các tiêu chí đã đổi (cỡ S).

### B.6. Đã sửa theo phản biện lần 3 (review §16, 2026-12-24; GDD sửa đợt 12, v2.1)

**Năm điều kiện (§16.9):**

| # | Quyết định | Đã sửa ở đâu |
|---|---|---|
| **D21** (16.3) | Người theo đang **làm dở** một thao tác đi qua (cửa sổ, dây, thúng) lúc người dẫn bị bắt → làm xong, rồi Chờ ở ô đích; lên thúng xong là đã lên thúng. Trong lúc làm nốt bị xét như AI Chờ. Người đang chờ lượt → Chờ tại chỗ. Xuống xong dây theo cách này vẫn xét phục kích | D21 luật 3; T-047b #19 (d2), (d3); GDD §5.9.7 |
| **D26-a** (16.4) | Chọn luật **dữ liệu**: ban đêm 28–29 hai cửa gỗ sân → xưởng (40,18) và sân → nhà ăn (40,28) đóng (hai dòng `FULL_TILE_SCHEDULE`, không thêm code). Vùng đêm của Út = buồng nữ, hành lang buồng, mái thấp, sân trong. Dây phơi theo khung giờ dữ liệu `FULL_PICKUP_WINDOWS` (giờ cơm, 17:30–18:30 ngày 29; đêm không bao giờ khớp). Không chọn "lò tắt" vì phải chặn từng tương tác (≥ 6 chỗ), sót một là thủng; hai cửa chặn cả lò, bàn rèn, sắt vụn, kho bếp, bát khoai, và người chơi nhìn thấy được. Câu lý do sai "không phải cả lao ra đêm" đã bỏ. Bất biến kiểm tự động: tập ô tới được, tập tương tác có hành động | D26 ý 2, 2b; §1.7; T-036b #23; T-042 file, #7 (j), (k), (l); T-043 #2; T-056 #8; GDD §5.5, §7.1 |
| **D26-b** (16.4) | Khung của Út **kết thúc ở giây 56** (45 s, bằng đường A). Đi qua ô cửa buồng nữ (ra hoặc vào) trong lúc rọi buồng nữ → +30, không tính thêm giường trống ở lần rọi đó. Ô cửa canh lúc rọi ở dữ liệu `FULL_NIGHT_PATH_B.sweptDoors`. Nhánh code ở `full/day.ts`, do T-042 làm sau T-038, không đổi tiêu chí T-038 | D15; D26 ý 1, ngân sách; §1.7; T-035 #4b (e); T-036b #23; T-042 file, #7 (d), (e2)–(e6); GDD §5.5, §5.8.3 |
| **D27-a** (16.5) | Chọn (a): **mạ chỉ dựng trên máy đang cầm Tí**. Mạ không phải thực thể của trạng thái chung; `fenceMeet` chỉ nằm trong gói riêng tới máy đang cầm Tí; đổi người cầm thì gói chuyển theo; chơi đơn vẽ mạ luôn. Bộ lọc gói riêng của T-045 thêm loại "máy đang cầm nhân vật X" | D27 ý 4, 8; T-045 #2; T-047c #17 (j1)–(j3); T-050 #2; T-054 #7; T-055 #2; GDD §4.3, §6.3 |
| **P-a** (16.7) | 5 replay vàng **không** dùng đường B và lỗ rào. Hai tính năng chứng minh bằng 3 ca từ điểm lưu của replay vàng: đêm 29 của `m2-kt5` (đường B + đối chất có Út → `bep_thu_nhan`, rồi không phục kích), 21:00 đêm 30 của `m2-kt2-bon` (gặp mạ không thư, thúng chưa đánh dấu), đêm 28 của `m2-kt2-o-lai` (đường B, trao qua song). `m2-kt5` thêm "thấy đủ 2 dấu hiệu, không hỏi"; `m2-kt2-bon` thêm "không đưa thư". Thêm ca chứng minh tắt cờ không đổi kết thúc của 5 replay | §1.3; T-058 #1, #9, #10; §4.3 #7; GDD §13 M2 tiêu chí 10 |

**Mục "nên sửa" đã làm:**
- Đêm 30, đường mép mái (i) trội hẳn đường sân (ii): ghi thật ở D26 "Đêm 30"; (ii) là đường dự phòng khi cờ tắt; áp lực Cai Hứa lên Út (D25) không còn khi cờ bật. T-036b #25 bỏ phần đo "đường nào thắng"; T-047b #4 vẫn kiểm cả hai đường.
- Cửa sổ an toàn ở lỗ rào đo với ba trường hợp thật (lính sân Cảnh giác 0; + Cai Hứa ván không phục kích; + T1 Cảnh giác 1), mỗi trường hợp ≥ 8 s; cả ba cùng lúc chỉ in số: T-035 #4b (f), T-036b #24, D27 "Giá thời gian".
- Ô bóng tối cạnh rào cho người theo Tí: D27 ý 7, T-036b #24, T-047c #17 (i).
- Ước lượng lại phạm vi (khoảng 2–3 việc M, không phải 1) và **tách T-047** thành T-047a (S, ô `^`, Leo, hàm dựng ô dành sẵn, làm sớm; T-042 phụ thuộc nó), T-047b (L, lõi đêm 30), T-047c (M, lỗ rào và mạ, sau T-047b, cuối luồng A). Số tiêu chí giữ nguyên, có bảng phân bổ ở đầu mục T-047. Cập nhật §3.0, §4.1, §4.2, §4.3 #7, T-042, T-048, T-049, T-051, T-058.
- Nhịp đi bộ trong ngõ: T-059 #3 ghi số giây đi bộ trống; §4.3 #7 có đòn bẩy rút ngõ.

**Ba câu hỏi của narrative-writer (T-056 #8, Producer chuyển 2026-12-24):**
1. **Thời lượng cảnh gặp mạ.** Bỏ `fenceMeetSceneMs = 6000`. Mỗi khung tự sang sau `max(1500 ms, ký tự × 60 ms)` (≈ 17 ký tự/s); bấm E sang sớm sau tối thiểu 800 ms mỗi khung. Với chữ hiện tại: 3 khung ≈ 6,1–7,1 s, 4 khung ≈ 8,9–10,0 s, bấm qua nhanh nhất 2,4–3,2 s. Không chọn "7000 ms khi có khung thúng" (vẫn ≈ 24 ký tự/s). Cận 25–40 s và ≤ 100 s giữ số, đo với bản 4 khung dài nhất ở nhịp tự sang; level-designer được rút ngõ cho khớp. Đòn bẩy cân bằng đổi thành `fenceMeetMsPerChar` 60 → 50 (D27 ý 4; T-035 #4b (f); T-036b #24; T-047c #17; §4.3 #7). Writer sửa story §8.2 "Ngân sách đọc (6000 ms)", "Gợi ý code" và các chỗ ghi "cảnh 6 s".
2. **"Nấu tất niên"** thay "đốt lửa Giao thừa": **nhận**, chép vào D27 ý 2, §1.6, T-056 #8, GDD §6.3.
3. **Hoạt cảnh ngày 30 có 7 dòng** (≈ 5,7 s mỗi dòng): **chấp nhận**. Dòng dài nhất ≈ 78 ký tự → ≈ 14 ký tự/s, dưới 17; 7 dòng chỉ ở ván vừa mất hết dũa vừa bật lỗ rào; thường là 6 dòng (≈ 6,7 s). Thứ tự của writer giữ nguyên: Sáng, ván bít, đống củi, Trưa, dũa cùn, Chiều, Tối (T-047b #1, có ca kiểm 4 tổ hợp).

**Lệch nhỏ đã chỉnh cùng đợt:** T-054 #7 mạ cầm **nén nhang** (story §3.9), không phải đèn dầu.

**Không đổi tiêu chí T-038, T-039** (đang code). Nhánh "đi qua ô cửa lúc rọi" là của T-042, làm sau T-038 trong `full/day.ts`.

**Việc của người khác do đợt này sinh ra (Producer chuyển):**
- `level-designer`: T-036b #23 (hai dòng cửa đêm, `FULL_PICKUP_WINDOWS`, `sweptDoors`, script bất biến vùng đêm, `R_SUSPECT_1` nếu nghi phạm tuần đêm), #24 (cửa sổ an toàn 3 trường hợp, ô bóng tối, ngõ có thể rút theo thời lượng cảnh mới), #25 (bỏ phần đo đường thắng).
- `tech-lead`: T-035 #4b (e) đổi 48 → 45 s, (f) thời lượng cảnh từ dữ liệu và (f1)–(f4); T-045 #2 bộ lọc gói riêng loại "máy đang cầm nhân vật X".
- `gameplay-programmer`: T-047 tách a/b/c; T-042 thêm `full/day.ts`, #7 (e2)–(e6), (j)–(l); T-047b #1 (ca 4 tổ hợp hoạt cảnh), #19 (d2), (d3), #20d; T-047c #17 (a2), (j1)–(j3), (k), (l), #16c.
- `narrative-writer`: story §8.2 (thời lượng cảnh), §8 "cảnh 6 s"; bong bóng dây phơi *"Dây phơi cất vô kho rồi."* (T-056 #8).
- `pixel-artist`: T-054 #7 mạ cầm nén nhang.
- `sound-designer`: T-055 #2 câu sáo tắt dần được khi cảnh hết sớm.
- `qa-tester`: T-058 #1 (5 replay không dùng hai tính năng; `m2-kt5`, `m2-kt2-bon` thêm ràng buộc), #9, #10; T-059 #3 (giây đi bộ trong ngõ).
- `design-critic`: đọc lại các dòng của Phụ lục B.6 (cỡ XS).

### B.7. Đã sửa theo phản biện lần 4 (review §17, 2026-12-24; GDD sửa đợt 13, v2.2)

| # | Quyết định | Đã sửa ở đâu |
|---|---|---|
| **F1** (17.2) | Ba nghi phạm **vắng mặt ở pha `night` ngày 28–29** (ngủ trong buồng, như đêm 30 và đêm M1); 5:30 hiện lại ở điểm đầu lộ trình. `R_SUSPECT_1` giữ lộ trình gốc. Báo cáo đang đếm dở lúc 21:00 → áp hậu quả ngay, không hủy. Code: một nhánh ở `full/day.ts` (T-042), vào cùng lần với việc trả lộ trình; `sim:stuck` đêm 28–29 của T-036b #23 chỉ bắt buộc sau đó. Bỏ câu "không thêm code" | D26 ý 2b; T-036b #23; T-042 file, #7 (m); GDD §5.5, §5.6 |
| **F2** (17.3) | Ngoài `fenceMeet`, giấu thêm với máy không cầm Tí: `flags.nho_gui_tin` và thư trong túi Tí (T-045 #12, bí mật của thẻ Tí, áp cả đường buổi thăm), thao tác gặp mạ của Tí (máy khác thấy Tí đứng yên; T-047c). Danh sách được phép khác ở (j1) chỉ còn vị trí, hướng, khung hoạt ảnh của Tí và dấu thúng; chạy (j1) với ca **có thư**. `fenceMeet` gồm cả biến thể, khung đang chiếu, số ms đã chiếu, để máy khách cầm Tí vẽ được cảnh | D27 ý 8; T-045 #12; T-047c header, #17, (j1), (j2), (k); GDD §4.3, §6.3 |
| **F3** (17.5) | Bốn hằng số `fenceMeet*` ở `night30.ts` do T-035 #4b thêm; T-047c chỉ đọc. Số ĐẠT với cảnh 6 s hoặc khung 48 s cũ không tính; đo lại | D27 ý 4; T-035 file, #4b; T-036b #24; T-047c header; §4.2 |
| **F4** (17.5) | T-047b phụ thuộc T-036b #1–#17 và #21 (bỏ vòng lặp với #18–#20). T-050 phụ thuộc T-047c (bỏ ca mạ nếu cờ lỗ rào tắt). Ghi ngoại lệ: T-047b #1 đọc thẳng cờ lỗ rào cho dòng đống củi | §1.3; §3.0; §4.1; T-047b header, #1, #20d; T-047c #17; T-050 |

**Mục "nên sửa" đã nhận (17.6):**
- (d3): bỏ vế thúng (người theo chỉ lên thúng sau khi người dẫn đã lên, nên người dẫn không thể bị bắt nữa); thêm luật điểm `pass` bị xóa khi người dẫn hủy, ca (d4). D21 luật 3; T-047b #19.
- (e2), (e3): +30 ở ô cửa không kèm dẫn về; Út đi tiếp; luật (f) chỉ khi gác thấy Út ở ô hành lang. T-042 #7.
- T-047c #17 (k): tuần tự hóa rồi nạp lại (giữa đêm 30 không có điểm lưu), thêm lần nạp giữa cảnh.
- Câu "Tí gần như chắc xuống bãi sau 0:05" sửa đúng: chỉ đúng với nhóm dũa sớm ít hơn khoảng 1 thanh (D27 "Giá thời gian", GDD §6.3). Chiều dài ngõ: mục tiêu chênh lệch ≈ 27 s, không dưới 26 s (T-036b #24).

**Kiểm story với F1:** story §7.2 (H3) có câu vạch mặt *"Người hay lên văn phòng đêm là [Tên]"*. Không mâu thuẫn: H3 diễn ra lúc 19:00 ngày 28, trước mọi đêm trong game, nên câu này nói về những đêm trước khi ván bắt đầu (lời đồn trong lao), không nói về pha `night` 28–29. Không có dòng story nào cho nghi phạm xuất hiện ban đêm 28–29. Không cần sửa story.

**Không đổi tiêu chí T-038, T-039.**

**Việc của người khác (Producer chuyển, B.7):** level-designer: trả `R_SUSPECT_1` về gốc cùng lúc với T-042 #7 (m); rút ngõ về ≈ 27 s sau khi đo lại. tech-lead: T-035 #4b thêm bốn hằng số; T-045 #12 giấu `nho_gui_tin` và thư của Tí. gameplay-programmer: T-042 #7 (m) và ghi chú (e2)/(e3); T-047b #19 (d4); T-047c (Tí đứng yên với máy khác, `fenceMeet` đủ trường). qa-tester: T-047c (j1) chạy ca có thư.

### B.8. Sau QA T-036a, T-038, T-039 (2026-12-24; GDD sửa đợt 14, v2.3)

| Mục | Quyết định | Đã sửa ở đâu |
|---|---|---|
| T-038 L1: 18:30 người đang cầm và AI Chờ/Theo bị khóa ngoài buồng | **Quyết định Producer, designer viết thành luật:** 18:30 lùa cả bốn về chỗ nằm, trừ người ở hầm. Màn tối 500 ms + một dòng HUD. Việc dở bị hủy như thả phím (cộng dồn thì giữ); Trò chuyện dở không tốn lượt; đồ trong túi, kể cả đồ cấm, đi theo người, không bị khám. Đã đối chiếu với H3, W1/W2, khám 17:00, cảnh riêng Hai Lò: không đụng. Chỉ bản `full` | GDD §5.2; T-038 #14; T-056 #9 |
| T-038 #12: số độ dài ngày | Ngày 27 = 441 s; ngày 28, 29 = 485 s (gồm đêm 60 s) | GDD §5.2; T-038 #12 |
| Chạm 100 do bị thấy ở nơi khả nghi không vào hầm | Xác nhận luật GDD 5.3: chạm 100 từ **mọi nguồn** → hầm. Sửa cả M1 và `full`; M1 đổi hash thì áp quy tắc chung 2; bản T-012 đã đóng băng | GDD §5.3; T-038 #15 |
| AI "Theo lịch" đứng yên cả ngày | **Việc mới T-066**: trạm theo khu của 5.2.1, đi tới trạm bằng tìm đường lưới tới điểm cố định, qua lại 2 điểm mỗi 8 s với hoạt ảnh việc; không bao giờ gây hậu quả; AI Chờ ban ngày tự về Theo lịch ở đầu giai đoạn sau; phím R ban ngày 3 bước. **Không làm cho lát cắt M1** ở M2 | T-066; GDD §5.9.3, §5.9.7; T-054 #8; T-056 #9; §3.0, §4.1, §4.2 |
| T-038 L2, L3, L4 | Huýt sáo ban đêm ×1,5; nhãn "Đêm"; đặt lại bộ đếm kẹt khi đổi lộ trình, `sim:stuck` có ca T2 | T-038 #16 |
| T-038 G1 | Chỉ báo rọi đèn: vệt sáng vẽ bằng code + biểu tượng cạnh đồng hồ HUD | T-038 #16; T-056 #9 |
| T-038 G2 | Trò chuyện là cảnh truyện: T không tua khi đang Trò chuyện (chỉ `full`) | T-038 #16 |
| T-038 G3 | Đang bị dẫn về lúc hết đêm = đã ở buồng, không vắng | GDD §5.2; T-038 #16 |
| T-038 G4 | Cảnh giác tối đa +1 mỗi lần điểm danh (chỉ `full`) | GDD §5.2; T-038 #16 |
| T-038 G5 | Số viết cứng chuyển về dữ liệu | T-038 #16 |
| T-038 G6 | Online: cảnh riêng Hai Lò hết 25 s chưa chọn → AI; rớt mạng → AI ngay; chơi đơn không đếm giờ | GDD §7.4; T-038 #16 |
| T-039 G1 | Gợi ý W4 đếm từ lần đầu mở bài vè | T-043 #1 |
| T-039 G2 | Khải ngủ gần vè W1 cho bậc 1 khi có người mở W1: chấp nhận | T-039 ghi chú |
| T-039 G3, L1 | W1 chỉ chọn được trong buồng nam; mở bằng nút cũng chạy đồng hồ gợi ý | T-040 #4 |
| T-039 G4 | Nhà ăn chỉ bàn góc viết được | GDD §4.2; T-039 ghi chú |
| T-039 L4 | Bong bóng khi viết xong, khi Giải thích giúp thành công | T-039 ghi chú; T-056 #9 |
| T-039 (online) | Máy khách cầm Khải thấy thanh giữ Q | T-050 #11 |
| T-036a ghi chú 3 | Nhặt ở trạm xá 500 ms như GDD (code đang 1500 ms viết cứng); chạy lại T-036a #16 sau khi sửa | T-042 #2 |
| T-036a #15 | Chờ art T-054, không có việc của designer | — |

**Không đổi tiêu chí** của T-036a, T-039. T-038 thêm #14–#16 và sửa số ở #12; các tiêu chí cũ giữ nguyên.

**Việc của người khác (Producer chuyển, B.8):**
- `gameplay-programmer`: T-038 #14–#16 (đợt sửa, làm đầu luồng A); T-039 phần L4; T-040 #4; T-042 #2 (500 ms); T-043 #1 (đồng hồ gợi ý W4); T-066 (sau T-048, trước T-040); T-050 #11.
- `level-designer`: `FULL_AI_STATIONS` cho T-066 #1.
- `pixel-artist`: T-054 #8 (5 hoạt ảnh việc).
- `narrative-writer`: T-056 #9.
- `qa-tester`: chạy lại T-038 sau đợt sửa; chạy lại T-036a #16 sau T-042 #2.
