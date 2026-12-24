# Spec M2: Nội dung đầy đủ. Phạm vi, hiện trạng, chia việc T-033 → T-060

> Người viết: `game-designer` · Ngày: 2026-12-23 · Thay **toàn bộ** bản nháp 2026-12-03 (Gemini, chưa từng được duyệt). Lỗi của bản cũ được liệt kê ở Phụ lục A.
> **Trạng thái:** T-034 chấm **Đạt có điều kiện** hai lần (`studio/reviews/gdd-vuot-nguc-giao-thua.md` §14, §15). Lần 1: đã sửa đủ 9 mục ở §14.10 (Phụ lục B.1–B.3). Lần 2 (§15, cổng đã mở): đã sửa điều kiện C1 và 15.5 #1–#8 (ngày 2026-12-23, xem **Phụ lục B.4**). Chờ critic đọc lại các dòng đã đổi (cỡ XS); các điều kiện này chỉ chặn QA của T-040 #9, T-047 #2, #7, #8, #16, #19, T-036b #10 và T-058.
> Nguồn sự thật: `docs/GDD.md` **v1.9** (§3, §4–§8, §10, §12–§13, §15 tới sửa đợt 10). Lời thoại: `docs/story.md` (§4, §7–§13). Đã đối chiếu thêm: `docs/BACKLOG.md` (M2), `studio/reviews/process-audit-2026-12-08.md`, `studio/reviews/gdd-vuot-nguc-giao-thua.md` §12–§13, `docs/qa/AUDIT-2026-12-08.md`, `docs/qa/T-M2.md` (không đáng tin, chỉ dùng để biết Gemini đã tuyên bố gì), và code `src/data/levelsFull.ts`, `storyFull.ts`, `puzzles.ts`, `src/sim/m2Features.ts`, `night30Full.ts`, `storyEvents.ts`, `interact.ts`, `zones.ts`.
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
| Thời gian | Mở đầu, ngày 27 (hướng dẫn), 28, 29 đầy đủ, đêm 28–29 (đường A), hoạt cảnh ngày 30, đêm 30 đầy đủ 21:00 → 0:15 | §5.2, §6.3, §7.2 | T-038, T-040–T-043, T-047 |
| Bản đồ | 4 khu K1–K4 trong một bản đồ `full` 80×39 (đã khóa), đủ ghi chú bắt buộc ở §7.1. Ràng buộc "> 60 s" (E3) **đã bỏ**, thay bằng luật thúng vào lúc 0:00 (D5) | §6.2, §6.3, §7.1 | T-033, T-036a, T-036b |
| Câu đố | P1–P10, W1–W4, 2 câu đố gõ ở hầm, 2 sự kiện Dạy gõ | §5.5 | T-040–T-043, T-045 |
| Nhân vật | Khải đủ 5 kỹ năng (chơi được, chọn làm nhân vật chính được), Vật ngã của Hai Lò | §4.2 | T-039 |
| Kẻ chỉ điểm | 3 nghi phạm xoay vòng theo seed × 2 manh mối, bẫy tin giả, Út nhận ra, báo cáo, Nghe lỏm | §5.6, §5.8.6, story §4 | T-044, T-045 |
| Hội ý & truyện | H1, H3 đủ 3 phương án, H5; cảnh riêng Hai Lò; 2 dấu hiệu; đối chất | §5.7, §7.4 | T-041, T-043, T-046 |
| Đối thủ | Đèn pha, Cai Hứa, thư ký, Bảy Thận, cổng phụ; 17 tràng pháo lẻ, pháo liền, pháo thưa, báo động, đổi gác 0:05 (D24) | §6 | T-036b, T-047 |
| Kết thúc | KT1, KT2 (2 biến thể), KT4, KT5 + "Sự thật" đầy đủ | §7.5, story §9, §13 | T-048 |
| Online | 3–4 người, lưới giọng đầy đủ, chuyển chủ phòng bằng điểm lưu giai đoạn | §5.9, §13 tiêu chí 6–7 | T-049, T-050 (cần T-029, T-032) |
| Giọng M2 | Bảng tai Cai Hứa & nghi phạm, cửa gỗ, bếp đỏ lửa, pháo thưa, 8 câu nhanh, đề nghị Không mic, chỉ báo trực quan. **Chữ nói, preset "Cả phòng dùng chữ", lò rèn phòng chờ: chỉ làm ở M2 nếu T-012 đợt 2 cho thấy cần** (GDD §13 M2, sửa đợt 9) | §5.8, §13 | T-051, T-052 |
| Điện thoại | **Chơi đơn** bằng cảm ứng. Không nằm trong 3 đề xuất cắt nên là việc thật của M2. **Là việc trượt sang M3 đầu tiên** nếu M2 chậm (§4.3) | §3.2, §13 tiêu chí 8 | T-053 |
| Asset | Art & âm thanh cho mọi thứ trên | §11 | T-054, T-055 |
| Lời | Đồng bộ chữ trong game với `story.md` | story | T-044, T-056 |
| Cân bằng sơ bộ | Đòn bẩy E1 thành dữ liệu, bảng liệt kê tất định các nhánh dẫn tới KT5 (mô hình Monte Carlo hoãn tới M3) | §8 | T-057 |
| Chứng minh | Replay vàng bằng input thật cho từng kết thúc, chống kẹt, QA tổng, critic chấm | §13 tiêu chí 1–9 | T-058–T-060 |

### 1.2. Không làm ở M2

- **M3:** menu chính và cài đặt đầy đủ, đổi phím, giao diện 3 ô lưu (M2 chỉ làm điểm lưu giai đoạn đúng qua các ngày, T-049), Sổ tay, Ghi chú lịch sử (vẫn ẩn tới khi người hiểu sử duyệt), trang Quyền riêng tư bản cuối, dòng "x/y người nói bằng giọng", cân bằng bằng ≥ 5 lượt người mới, hiệu ứng trau chuốt.
- **Chỉ làm nếu T-012 cho thấy cần:** bước "thì thầm" trong hiệu chỉnh, luật "chụm đầu" (§5.8.4).
- **Phát hành công khai:** T-025, T-026, T-027 (bảo mật máy báo hiệu, `stage_save` che bí mật). Không chặn M2 chạy qua LAN.
- Mọi mục ở GDD §12.

### 1.3. Ba tính năng chờ chủ dự án: TẮT, có móc

Chủ dự án chưa quyết (2026-12-23). Cả ba **không cắt và không làm**. Code đọc cờ `FEATURE_FLAGS` (`src/data/schedule.ts`) ở đúng chỗ, và cờ **tắt** cho hành vi dưới đây. Đây là **hành vi tạm của bản build khi cờ tắt**, không phải quyết định cắt. Bật cờ sau này vẫn phải làm phần ở cột cuối; riêng lỗ rào **có** phải vẽ thêm bản đồ.

| Cờ (mặc định `false`) | Hành vi khi TẮT | Móc phải có ở M2 (việc sở hữu đoạn code đó) | Việc còn lại khi chủ dự án bật |
|---|---|---|---|
| `enableNightPathB` (đường B đêm 28–29) | Đêm 28–29, cửa sắt buồng nữ không có hành động mở khóa. Út **không** dự đối chất; khung 5 của đối chất dùng câu thay bằng Khải (story §7.3.a). Đêm 30 vẫn giữ đường mái của Út | T-042: một chỗ duy nhất xét cờ trước khi hiện hành động mở khóa buồng nữ ban đêm 28–29. T-036a: ô mái nối buồng nữ ↔ buồng nam có id riêng | (1) Spec riêng: luật về trước 4:30, Út bị rọi đèn buồng nữ (D15 đã có lịch rọi buồng nữ), lời qua song. (2) **Mâu thuẫn lịch phải giải:** đối chất 19:00–21:00 nằm **trước** đêm (21:00–4:30), nên "Út dự từ cửa sổ qua đường B" không xảy ra được theo GDD 5.2/7.4. Chọn một: (a) khi cờ bật, nút đối chất còn mở tới hết đêm 29 nếu chưa dùng; hoặc (b) bỏ hẳn nhánh "Út ở cửa sổ" (câu thay bằng Khải đã có). Designer nghiêng (b), rẻ hơn. Vì mâu thuẫn này, M2 **không** cài điều kiện "Út ở cửa sổ" trong đối chất |
| `enableMarketFenceHole` (lỗ rào phía chợ) | Thư cho mạ chỉ đưa được ở buổi thăm ngày 28 (GDD 4.3 đã ghi "nếu cắt thì chỉ còn (a)"). **Lỡ cả P5 lẫn dự phòng Bảy Thận:** thúng vẫn vào gốc đúng lúc 0:00, **không đánh dấu** (như thiếu W4), rời 0:15 như thường. Không thêm "rời sớm 0:14" (đề xuất đó của critic vẫn chờ chủ dự án) | T-036a: ô lỗ rào ở góc sân sau là ô tường có id riêng. T-047: nhánh "tìm thúng khi lỡ P5" đọc cờ | (1) **Lối ra mới** khỏi nhà lao: đo lại bằng `sim:paths` (D5) và replay vàng. Ô thoáng buồng nam bị bít ở đêm 30 (D19), nên Tí chỉ ra được lỗ rào **sau khi song đã nhấc**; nếu nhóm nhấc song trước 0:00 thì Tí có thể đưa thư rồi về bãi kịp lúc thúng vào. (2) Xét lại luật "thúng vẫn vào khi lỡ P5": giữ luật này thì lỗ rào chỉ còn tác dụng đưa thư. (3) **Phải vẽ thêm** vùng ngoài rào (đường vòng 60 s), trong khung 80×39 đã khóa hoặc bằng một màn phụ |
| `enableMobileOnlineClient` (điện thoại làm máy khách online) | Thiết bị **chỉ có màn cảm ứng** chỉ chơi đơn. Bấm tạo/vào phòng → *"Bản điện thoại hiện chỉ chơi đơn."* Laptop có màn cảm ứng vẫn vào phòng bình thường | T-037: một chỗ duy nhất trong `LobbyScene` xét cờ. Nhận diện "thiết bị chỉ cảm ứng" = `matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches`. **Không** dùng `navigator.maxTouchPoints` (chặn nhầm laptop Windows có màn cảm ứng) | Spec riêng: giọng trên di động, 4G/CGNAT, nút Mic chạm |

**Hạn chót quyết định (đề nghị cho Producer).** GDD §12 ghi cả ba "vẫn nằm trong phạm vi", và M2 tiêu chí 8 có vế online, nên M2 không đóng đúng GDD khi ba câu còn treo. Hỏi lại chủ dự án **trước khi bắt đầu T-042** (đường B đổi đêm 28–29) và **trước T-047** (lỗ rào đổi lối ra đêm 30 và replay vàng); điện thoại online trước T-053. Nếu tới T-059 vẫn chưa quyết: đóng M2 với ghi chú *"ba tính năng chưa làm, chờ quyết"*, không tính là đã cắt.

### 1.4. Áp R1, E2, E4 và danh sách "Việc khi mở băng M2" (BACKLOG)

| Mục | Xử lý trong spec này | Việc |
|---|---|---|
| R1: ban đêm AI mặc định **Chờ**, `Theo` chỉ khi người chơi bấm R | Bản cũ ghi "ban đêm AI `follow`" ở §8; đã bỏ. Đầu mỗi đêm 28, 29 và đêm 30 mọi AI về Chờ | T-038 #2, T-047 #2 |
| E2: bị bắt khi đưa thư → +30, ngắt, **không tịch thu**, đưa lại được. Buổi thăm chỉ có chiều đưa | `interact.ts:987` trở thành việc cấm khi đưa `letter_written`; thư không bị xóa khi bị bắt | T-041 #2 |
| E4: Hai Lò hợp lệ ở hành lang VP **chỉ ngày 28–29** | Bản cũ ghi "mọi ngày 27–29" (critic 13.3 #3); đã sửa | T-038 #1 |
| `aiConfessBelow` thành hằng số dữ liệu (mặc định 50) | Hiện tên là `HAI_LO_PRIVATE_SCENE.aiConfessBelowGanBo` trong `storyM1.ts:67`. Đổi tên theo GDD, đặt ở file cân bằng | T-057 #1 |
| ~~Đường ngắn nhất từ vị trí đầu đêm 30 tới thúng > 60 s~~ | **Bỏ** (sửa đợt 9). Bản đồ 80×39 đã khóa; T-033 đo thật: cả nhóm qua mái ≈ 26 s, nhỏ nhất 12,9 s. Thay bằng luật thúng vào lúc 0:00 (D5). `sim:paths` giữ lại để đo **cận trên** | T-035 #4, T-036b #1 |
| ~~Báo động dùng chung một luật~~ | Báo động **trước** 0:00: thúng không vào, KT4. **Từ** 0:00: nhảy 0:14, thúng chờ `min(alarmBoatWaitSec, boatLeaveSec − giây đêm lúc báo động)` (D5). Kèm sửa lỗi: hiện chỉ nhánh dũa mới gây báo động | T-047 #7 |
| Nhịp bước Năm Cười có tiếng dài | Quyết D1 | T-044, T-055 |
| `storyFull.ts` `tapDurationsMs` của Đồ Lương, Năm Cười còn nhịp cũ | Một bảng nhịp theo nghi phạm, đúng GDD §5.5 | T-044 #2 |
| Câu Ông Cả về dáng đi luôn nói về Tư Kéo | Lời theo kẻ thật (story §4), code đọc theo `chi_diem_id` | T-044 #1, T-045 #3 |
| Lỗi L1, L2, L4 | T-033 (level-designer) **xong 2026-12-23** (`docs/qa/evidence/T-033/pathcheck.ts`) | T-033 |
| Ca kiểm M2 tự đặt mã khác spec | 8 ca `M2-01…08` của Gemini đổi tên, ghi "không phải tiêu chí" | T-035 #6 |
| 3 đề xuất cắt bị tắt trên thực tế | Móc + hành vi khi tắt có ghi rõ | §1.3, T-037 |
| Chưa có điều khiển cảm ứng | Việc riêng | T-053 |

### 1.5. Quyết định của designer trong bản này (critic duyệt ở T-034; D5, D15 và D18–D23 sửa theo review §14)

- **D1. Nhịp bước Năm Cười giữ tiếng dài.** Mẫu `··— ··—`, khoảng 200/200/**650**/200/200 ms, đúng GDD §5.5. Luật GDD đã cho phép tiếng dài, miễn nó đứng **cuối chu kỳ** và sau nó chờ ≥ 650 ms. Chỗ mâu thuẫn nằm ở `AUDIO.md` dòng 59 ("chỉ dùng mẫu ngắn"), nên sửa `AUDIO.md`, không sửa GDD. Lý do:
  1. Tiếng ngân là dấu hiệu nghe được duy nhất khớp với "vừa đi vừa ngân nga, nhún đòn gánh" (story §4.3).
  2. Ba người thành ba lớp âm khác hẳn nhau: Tư Kéo 6 tiếng ngắn đều, Đồ Lương 4 tiếng ngắn đi theo cặp, Năm Cười 6 tiếng có ngân.
  3. Khoảng 650 ms sau tiếng dài bằng đúng khoảng nghỉ chu kỳ, nên nhịp vẫn liền một cụm (< 700 ms ngắt từ).

  Tiếng dài dùng `knock_cellar_long`. Khi phát nhịp bước, tiếng trước tắt dần 20–30 ms lúc tiếng sau khởi phát (theo gợi ý của chính `AUDIO.md`).
- **D2. Hành vi khi 3 cờ tắt:** như bảng §1.3.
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
    - Lên thúng 2000 ms, chỉ từ 0:00. Bấm E ở gốc cây trước 0:00 → *"Chưa có thúng. Ngư dân vào lúc Giao thừa."*
    - **Báo động trước 0:00** (giây < 360, kể cả lúc "Lặng.", H5 và 23:55–0:00): ngư dân nghe kẻng, tắt đèn, không vào. Hoạt cảnh 5 s không điều khiển (kẻng, đốm đèn ghe tắt, dòng *"Kẻng báo động. Ngoài lạch, đèn ghe tắt."*) → kết thúc ván → hàm xếp. Vì chưa ai lên được thúng nên luôn ra **KT4**.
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
  - Cũng in: (i) Út từ buồng nữ tới ngoài cửa sổ buồng nam (để tham khảo), (ii) **đường A khứ hồi** của Tí (D15).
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
  - **Giường trống:** lúc hết 3000 ms rọi, nhân vật thuộc buồng đó (Tí, Hai Lò, Khải → buồng nam; Út → buồng nữ) không ở trong buồng và không ở hầm → người vắng **+40 Nghi ngờ** (bằng "bị thấy ở nơi cấm", GDD 5.3). Tối đa 1 lần mỗi người mỗi đêm. Không tăng Cảnh giác. Về kịp trong đêm thì 5:30 **không** tính vắng điểm danh; không về kịp thì 5:30 vẫn tính vắng (+50, Cảnh giác +1) như luật cũ.
  - *(Sửa theo review 15.5 #6.)* **Không phạt hai lần trong một lần rọi:** người đã bị thấy chui (ra **hoặc** vào) trong một lần rọi thì nhận +30 và **không** bị tính giường trống ở chính lần rọi đó. Lần rọi sau vẫn xét bình thường (vẫn theo giới hạn 1 lần giường trống mỗi đêm).
  - **Vì sao lịch này:** lần rọi đầu (giây 4–7) phạt người ra quá sớm, nên người chơi phải chờ đèn đi qua. Lần rọi cuối (giây 52–55) thành hạn chót thật, sớm hơn mốc 60 s. Cửa sổ cho đường A là từ giây 7 tới giây 52, tức **45 s**. Đường A khứ hồi nhanh nhất phải **≤ 38 s** trên bản đồ (T-036a #16) để dư ≥ 7 s. Rọi đèn vì vậy là áp lực thật, không chỉ là trang trí: ra sớm thì bị bắt, về muộn thì bị bắt.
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
  - Có `giup_bay_than` → ông **không đuổi, không bắt, không làm tăng Cảnh giác** ("ngó ra biển", story §7.3 P9). Cổng vẫn khóa tới khi có người giữ `fake_pass` trình giấy 3000 ms. Thiếu giấy, đứng ở cổng bấm E → *"Dạ… giấy đâu? Không giấy tui không mở được."* (T-056).
  - Lý do: theo luật cũ, người mang giấy phải bước vào nón nhìn của ông để trình giấy, và bị bắt trước khi trình xong. Như vậy đường cổng phụ không bao giờ đi được.
- **D24. Phần thưởng cho việc dũa trước 0:00: "đổi gác lúc 0:05"** (review 15.3, điều kiện C1; GDD §6.2, §6.3 sửa đợt 10). Chọn phương án (α) của critic.
  - **Vấn đề.** Sau D5, làm hết mọi việc sau 0:00 vẫn còn dư chừng 120 s trước khi thúng rời. Vậy dũa trong pháo lẻ chỉ còn rủi ro (lệch nhịp → báo động → KT4) mà không có lợi gì. Hệ quả:
    - cách chơi tối ưu là ngồi yên 6 phút;
    - mất khoảnh khắc "dũa song theo nhịp pháo" (§1.2 GDD, trụ 3);
    - H5 hết căng, vì chờ nhau không mất gì.
  - **Luật.** Mọi ván, lúc **0:05** (giây đêm **435**, `night30.guardChangeSec`) có **đổi gác**: thêm 1 lính tuần bãi lạch `g_dem30_doigac`, đi `R_dem30_k4_bailach`, sinh ở điểm do T-036b #21 chọn.
    - Mốc tính theo **giây đêm**, như mọi mốc đêm 30, không theo đồng hồ hiển thị (đồng hồ có thể đã nhảy tới 0:14 vì báo động).
    - HUD lúc đó: *"Đổi gác. Ca mới xuống bãi lạch."*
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
    - **Tác động, có chủ ý:** từ 23:00, mái thấp, chỗ tụt (19,20) và chân thang bị soi thường gấp khoảng 3 lần so với vòng 90 s. Đó là áp lực thật cho Út nếu tới cửa sổ muộn (sau giây 240), và cho nhóm "ra chờ sẵn" trước 0:00 (D5 ý 4). Ở ván có phục kích, từ 0:00 hắn đứng ở (45,6), nên sân trong nhẹ đi.
  - **Đèn pha: nón 18°, tầm 160 px.** Giữ theo dữ liệu (`enemies.ts:48`) và phép tính chỗ nấp của level-designer. Bỏ "vệt 24 × 160 px" ở GDD §6.1 và T-047 #8.
    - Lý do: với nón, thời gian chiếu một người đứng yên luôn là 18/30 = 0,6 s (Cảnh giác 2: 0,45 s), trên ngưỡng 300 ms ở **mọi** khoảng cách. Vì vậy chỗ nấp (mô đá, gốc cây) có nghĩa trên cả dải chiếu.
    - Với vệt rộng 24 px, đầu tầm 160 px chỉ chiếu 0,29 s, dưới ngưỡng, nên sẽ có một dải an toàn miễn phí. Nó làm hỏng bố cục chỗ nấp của T-033.
    - Art (T-054 #3; `art-style.md` §5.1 còn ghi "Vệt 24 × 160 px") phải vẽ theo nón. Đây là lớp chỉ báo vẽ bằng code: nón 18°, hai mép chấm, giữ màu cũ. Producer báo pixel-artist.
  - **Gõ tường: đồng hồ "hết câu" tính chung** (QA T-032 G1; GDD §5.5 sửa đợt 10). Đồng hồ ngắt từ vẫn riêng từng người. Câu đóng khi **không ai** gõ ≥ 1500 ms.
    - Lý do: luật này chỉ đổi dấu "/" trên bàn gõ (`sentenceEnd` chỉ được đọc ở `t006Panels.ts:402`), không đổi luật nào. Code hiện đã làm đúng như vậy (`storyEvents.ts:443, 470–477`), nên **không phải sửa code**.
    - Nút **"Chốt từ"** chỉ chốt từ đang chờ của chính người bấm (đã cài ở T-032, `storyEvents.ts:348`). GDD ghi thêm nửa câu này. Phần của designer trong T-061 xong; G2, G3 của T-061 vẫn là việc của programmer và pixel-artist.

### 1.6. Dạy qua 3 ngày (review 14.9; bài học M1a "quá tải thông tin")

Mỗi cơ chế được giới thiệu **một lần**, đúng lúc người chơi cần nó lần đầu, bằng một dòng HUD 4–6 s (≤ 80 ký tự, `narrative-writer` soát chữ ở T-056) hoặc mũi tên. Không có trang hướng dẫn dồn. Dòng nhắc hiện **một lần mỗi ván**, tắt được trong cài đặt (M3). Chữ dưới đây là ý của designer; chữ cuối do T-056 chốt.

| Ngày · giờ | Cơ chế giới thiệu | Cách dạy (dòng nhắc / mũi tên) | Việc cài |
|---|---|---|---|
| 27 · 5:30 | Điểm danh, khu hợp lệ, chỉ báo khu | Điểm danh dài 20 s. *"Kẻng là điểm danh. Đứng đúng chỗ, im lặng."* + mũi tên tới chỉ báo khu | T-040 |
| 27 · 6:00 | Đổi nhân vật, đẩy thùng (trạng thái kéo dài), chui | Mũi tên P1. *"Phím 1–4: đổi người. Mỗi người một tài."* | T-040 |
| 27 · P1, lần đầu người chơi cầm nhân vật khác Hai Lò, đứng ≤ 3 ô thùng, Hai Lò là AI và đứng ≤ 24 px thùng *(sửa theo review 15.5 #4)* | Ping "Làm ngay" | *"Chú Hai đứng sát thùng thì bấm Z vào thùng: chú đẩy ngay."* (Nếu Hai Lò ở xa hơn 24 px thì chưa hiện; mũi tên P1 vẫn chỉ cách đổi người.) | T-040 |
| 27 · sáng | Ăn nói (chạm Q), rèn | Mũi tên P2. *"Thầy Khải: chạm Q để giữ chân lính."* | T-040 |
| 27 · 7:00 | Có tai mắt trong lao | Cảnh Ông Cả thì thầm (story §7.1.a) | T-040 |
| 27 · 11:00 | Hội ý: vòng 3 ô, phiếu kín, khuynh hướng AI | Màn H1 tự giải thích (câu hỏi, 15 s, khuynh hướng AI) | T-046 |
| 27 · giờ cơm | Trò chuyện, gắn bó | *"Đứng gần đồng đội, bấm E: Trò chuyện. Mỗi người một lần mỗi ngày."* | T-040 |
| 27 · 16:00 | Khám người, đồ cấm, chỗ giấu | *"17:00 khám người. Đồ cấm nên cất vào chỗ giấu."* + mũi tên tới viên gạch lỏng (chỉ khi có người đang mang đồ cấm) | T-040 |
| 27 · 18:30 | Gõ tường, bảng mã; vè (W1) | W2 dừng đồng hồ và là cổng (D22). Mũi tên tới góc gõ | T-040 |
| 28 · 5:30 | Nghi ngờ giảm mỗi sáng | Không dòng riêng (thanh Nghi ngờ tự hạ, người chơi thấy) | — |
| 28 · 9:00 | Buổi thăm, lượt 15 s | *"Buổi thăm: mỗi người một lượt, 15 giây ở song phòng thăm."* | T-041 |
| 28 · 10:00 | Văn phòng trống, Hai Lò đưa trà, nồi nước lá | *"10–11 giờ: văn phòng trống. Chú Hai đưa trà ở hành lang."* | T-041 |
| 28 · 12:00 | Giờ búa | *"Giờ búa: tiếng búa át tiếng. Rèn đồ cấm không bị bắt."* | T-041 |
| 28 · lần báo cáo đầu | Kẻ chỉ điểm báo cáo | Dòng có sẵn *"Bạn vừa làm Cảnh giác +1: bị báo cáo"* (không tên, D3) | T-045 |
| 28 · 19:00 | Luật im trước Cai Hứa | *"Cai Hứa đi dọc hàng. Ai nói to là bị phạt."* | T-046 |
| **28 · 21:00 (đêm đầu tiên trong game)** | Đêm tùy chọn, 60 s, rọi đèn, ô thoáng của Tí, Đợi để ngủ | *"Đêm: ra khỏi buồng là cấm. Tối đa 60 giây. T để đi ngủ."* rồi *"Lính rọi đèn đầu đêm và gần sáng. Tí chui được ô thoáng."* | T-042 |
| 29 · 6:00 | Bánh tét trả về (W4) | *"Bánh tét trả về ở cổng bếp."* (chỉ khi P5 xong) | T-043 |
| 29 · 21:00 | Bảng kế hoạch | Bảng tự mở một lần, có dòng dũa (D7) | T-043 |
| 30 · 21:00 | Dũa theo pháo, dũa đang ở đâu | *"Nghe diêm xòe thì dũa."* · dòng dũa (D7) | T-047 |
| 30 · 21:00 + 6 s | Thúng vào lúc 0:00, đổi gác 0:05 (D24) | *"Thúng vào lúc Giao thừa. 0:05 đổi gác, bãi thêm lính."* | T-047 |
| 30 · lần đầu song mở (2 thanh đã nhấc) *(sửa theo review 15.5 #4)* | Phím R, AI Theo tự đi qua (D21) | *"R: gọi đồng đội theo. Họ tự qua cửa sổ, xuống dây, lên thúng."* | T-047 |
| 30 · giây 435 | Đổi gác (D24) | *"Đổi gác. Ca mới xuống bãi lạch."* (dòng sự kiện, hiện mọi ván) | T-047 |
| 30 · lần đầu Hai Lò ở sau lưng lính | Vật ngã | Nút Q sáng, bong bóng *"Q: vật ngã. Lính sẽ bị thương."* | T-039 #5 |

**Cố ý không giải thích** (người chơi phải tự để ý hoặc tự hỏi nhau; màn "Sự thật" lật lại sau):
- 2 dấu hiệu ngày 29 (bát cá, lính đứng ở chân tường biển). Không mũi tên, không dòng nhắc (GDD 7.4).
- Ai là kẻ chỉ điểm; cách đọc manh mối 1, 2.
- Lựa chọn của Hai Lò lúc 17:30; ngăn dưới của Khải.
- Thanh Nghe lỏm (ẩn; chỉ có tiếng "xột xoạt").
- Vật ngã làm mất KT1: chỉ nói *"Lính sẽ bị thương"*, không nói tên kết thúc.
- Đường cổng phụ: chỉ hiện trên bảng kế hoạch 21:00 ngày 29 khi đủ đồ hoặc còn thiếu mảnh.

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
| Đêm 29 | ≤ 60 s | Đường A lấy `ledger_2` (thuốc lấy đêm này không còn dùng cho P9) | 31–35 s | 45 s+ (D15) |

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
| 68 | `FEATURE_FLAGS` | Có hằng số | Sai | Không chỗ nào đọc | T-037 |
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
| T-034 | Duyệt spec M2 này (**Đạt có điều kiện**, review §14 và §15; cổng đã mở; chờ đọc lại cỡ XS các dòng sửa theo §15) | design-critic | — | S |
| T-035 | Hạ tầng kiểm thử M2 + tách `m2Features.ts` (#4 `sim:paths` làm **đầu tiên**) | tech-lead | — | M |
| T-036a | Bản đồ theo GDD 7.1: mọi chỗ luật cần, trừ đêm 30 | level-designer (+ pixel-artist) | T-033, T-035 | M |
| T-036b | Bản đồ đêm 30: K4, lính đêm 30, ngưỡng ra, cận trên đường thoát | level-designer | T-033, T-035 #4 | S |
| T-037 | Cờ cho 3 tính năng chờ chủ dự án + chặn online trên thiết bị chỉ cảm ứng | gameplay-programmer | T-034 | XS |
| T-038 | Lịch 3 ngày và luật theo ngày (E4, R1, đêm 28–29, rọi đèn, buổi sáng) | gameplay-programmer | T-033, T-034, T-035 | M |
| T-039 | Kỹ năng Khải, Vật ngã, cờ bị thương | gameplay-programmer | T-034, T-035 | M |
| T-040 | Ngày 27: mở đầu, P1, P2, W1, W2 (dừng đồng hồ), Dạy gõ, Ông Cả, dòng nhắc ngày 27 | gameplay-programmer | T-036a, T-038 | M |
| T-041 | Ngày 28 bản đầy đủ: P3, P4, P5, thư (E2), Dạy gõ Út, bẫy tin giả, khám 19:00 | gameplay-programmer | T-038, T-039 | M |
| T-042 | Trạm xá, đêm 28–29 (đường A, cờ đường B), Bảy Thận, P7, P9, dự phòng P5 | gameplay-programmer | T-036a, T-041 | M |
| T-043 | Ngày 29: W4, P6, P8, P10, dấu hiệu, đối chất, bảng kế hoạch 21:00 | gameplay-programmer | T-041, T-042, **T-046** (cùng `m2Panels.ts`) | L |
| T-044 | Dữ liệu 3 nghi phạm, nhịp bước (D1), câu Ông Cả (**lời và dữ liệu xong 2026-12-23**) | narrative-writer + game-designer + sound-designer | T-034 | S |
| T-045 | Kẻ chỉ điểm xoay vòng (code + nối dây T-044 + giữ bí mật) | gameplay-programmer (+ tech-lead) | T-044, T-038 | M |
| T-046 | Hội ý H1, H3, H5 đầy đủ | gameplay-programmer | T-045 | M |
| T-047 | Đêm 30 đầy đủ | gameplay-programmer | T-036b, T-039, T-045 | L |
| T-048 | Kết thúc và "Sự thật" đầy đủ | gameplay-programmer + narrative-writer | T-046, T-047 | M |
| T-049 | Điểm lưu giai đoạn qua các ngày | gameplay-programmer + tech-lead | T-038, T-047 | M |
| T-050 | Online 3–4 người | tech-lead + gameplay-programmer | T-029, T-032, T-045, T-046, T-049 | L |
| T-051 | Giọng M2: luật mô phỏng | gameplay-programmer | T-036a, **T-047** (cùng `stealth.ts`, `engine.ts`, `zones.ts`) | M |
| T-052 | Kênh chữ và tiếp cận M2 (giao diện) | gameplay-programmer (+ narrative-writer, level-designer) | T-051, **kết quả T-012 đợt 2** | M |
| T-053 | Điện thoại chơi đơn (**trượt sang M3 đầu tiên** nếu chậm) | gameplay-programmer + tech-lead (+ pixel-artist) | T-040 | L |
| T-054 | Art M2 | pixel-artist | T-036a (K1–K3), T-036b (K4), T-044 | L |
| T-055 | Âm thanh M2 | sound-designer | T-044 | M |
| T-056 | Lời thoại và chữ M2 | narrative-writer | T-034 | M |
| T-057 | Cân bằng E1: đòn bẩy thành dữ liệu + bảng liệt kê tất định nhánh KT5 | game-designer + tech-lead | T-043, T-046, T-048 | S |
| T-058 | Replay vàng 5 kết thúc + chống kẹt, bằng input thật | qa-tester (+ tech-lead) | T-033 → T-048 | L |
| T-059 | QA tổng M2 | qa-tester | mọi việc trên | L |
| T-060 | Critic chấm M2 | design-critic | T-059 | M |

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
- **Trạng thái:** Đạt có điều kiện hai lần (2026-12-23). Lần 1 (§14): designer đã sửa #1–#9 (Phụ lục B.1). Lần 2 (§15): cổng mở cho mọi việc theo sóng; designer đã sửa C1 và 15.5 #1–#8 (Phụ lục B.4). Critic đọc lại các dòng đã đổi, cỡ XS.

### T-035 — Hạ tầng kiểm thử M2 và tách `m2Features.ts`
- **Mục tiêu:** QA có công cụ chứng minh "chơi được" bằng input thật. Nhiều việc code có thể làm song song mà không đè lên cùng một file.
- **Phụ trách:** tech-lead · **Phụ thuộc:** — · **Cỡ:** M
- **File:** `src/sim/runSimTests.ts` (khung), `src/sim/tests/` (mới), `scripts/`, `src/sim/m2Features.ts` → `src/sim/full/*.ts`, `docs/TECH.md` §8.3
- **Tiêu chí:**
  1. [TĐ] `sim:test` tự phát lại **mọi** `docs/qa/replays/*.json` (M1 và M2), so hash, và so trường `expect` trong file (ví dụ `{ "endingId": "KT1", "flags": { "chi_diem_lo": true } }`).
  2. [TĐ] File replay có lệnh `debug` → `sim:test` báo lỗi, nêu rõ file và tick.
  3. [TĐ] Có hàm trợ giúp `walkTo(actor, tile)` chỉ sinh **lệnh di chuyển** theo đường tìm trên lưới va chạm (không dịch chuyển), để QA viết kịch bản lời giải. Mọi lệnh `walkTo` sinh ra phải qua được `validateGuestCommand` (cùng bộ kiểm với máy khách, T-018), để chắc đó là thứ bàn phím sinh ra được. Có ca kiểm điều này.
  4. [TĐ] **Làm đầu tiên.** `npm run sim:paths` (nâng cấp từ `docs/qa/evidence/T-033/pathcheck.ts`) in: (a) bảng **cận trên** đường thoát theo D5: 4 nhân vật × 2 đường, đo từ ô ngoài cửa sổ buồng nam (song đã nhấc), kèm danh sách thao tác đã cộng; (b) đường A khứ hồi của Tí (D15); (c) Út từ buồng nữ tới ngoài cửa sổ (tham khảo); (d) các kiểm liên thông đêm 30 mà `pathcheck.ts` đã có. Thoát ≠ 0 nếu (a) có giá trị > 60 s hoặc (b) > 38 s.
  5. [TĐ] `npm run sim:stuck` chạy yên trọn ván `full` với seed 1–3 và in số lần kẹt của từng lính.
  6. [TĐ] 8 ca `M2-01…08` của Gemini đổi tên thành `G-M2-*`, có chú thích "ca đơn vị, gán trạng thái, không phải tiêu chí M2".
  7. [TĐ] Tách `m2Features.ts` theo hệ thống (`full/day.ts`, `full/khai.ts`, `full/informer.ts`, `full/council.ts`, `full/puzzles.ts`) **không đổi hành vi**: `sim:test` và 4 replay vàng M1 giữ nguyên.
  8. [TĐ] Cả bộ `sim:test` chạy ≤ 60 s trên máy dev, kể cả 5 replay vàng M2 (khi có). Phép thử khứ hồi lưu/tải (T-049 #2) **không** nằm trong `sim:test`: đặt ở `npm run sim:roundtrip` riêng (T-059 chạy nó).
  9. `TECH.md` ghi cách ghi replay, cách viết `expect`, cách dùng `sim:paths`, `sim:stuck`, `sim:roundtrip`.
  10. `TECH.md` §7 có hai ký tự ô mới của T-033: `Y` (gốc cây bãi lạch: đặc, chặn nhìn, không tính là tường khi dò tiếng) và `C` (chòi gác: đi được, chặn nhìn).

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
  13. [TĐ] Chỗ dành sẵn cho cờ chờ chủ dự án (§1.3): ô lỗ rào ở góc sân sau là **ô tường** có id riêng; dải mái nối buồng nữ ↔ buồng nam, mỗi ô có id riêng.
  14. [TĐ] W1: hình cá khắc và 8 viên gạch chọn được có tọa độ trong dữ liệu. Viên đúng nằm ở hàng sát nền, thứ 3 theo hướng miệng cá.
  15. [NG] Ảnh K1–K3 trong `docs/levels/k1-k4.md`. Kiểm cùng T-054 rằng 6 cây W4 nhìn phân biệt được ở 16 px.
  16. [TĐ] **Đường A khứ hồi** (D15), in bởi `sim:paths`: Tí từ trong buồng nam → chui `vent_nam` → sân sau → cửa sổ trạm xá → gầm giường (`ledger_2`) **và** tủ thuốc (`medicine`) → về lại trong buồng, ở tốc độ D5, cộng thao tác (chui 1000 × 2, qua cửa sổ trạm xá 1000 × 2, nhặt 500 × 2) **≤ 38 s**. Để cửa sổ 45 s giữa hai lần rọi đèn còn dư ≥ 7 s. Không đạt: báo designer (đòn bẩy là lịch rọi trong dữ liệu, không phải bản đồ).

### T-036b — Bản đồ đêm 30 (K4, lính đêm 30, ngưỡng ra)
- **Mục tiêu:** đêm 30 có đủ đối thủ và điểm luật; đường thoát không dài tới mức nhóm bình thường không kịp trong 225 s sau 0:00.
- **Phụ trách:** level-designer · **Phụ thuộc:** T-033, T-035 #4 · **Cỡ:** S (phần lớn đã làm ở T-033)
- **File:** `src/data/levelsFull.ts`, `docs/levels/k1-k4.md` (số thời gian của D5 nằm ở `night30.ts`, do T-047 thêm)
- **Tiêu chí:**
  1. [TĐ] **Cận trên đường thoát (D5, thay ràng buộc "> 60 s" cũ):** mọi giá trị bảng (a) của `sim:paths` **≤ 60 s**. Bản đồ hiện tại ≈ 26 s nên đạt; tiêu chí này giữ cho việc sửa K4 sau này không làm hỏng nhịp.
  10. [TĐ] Đối thủ đêm 30 khớp cột Đêm 30 của bảng 6.2 (GDD v1.9):
      - K1: 1 tuần sân trong, 1 gác hành lang buồng. K2: 1 tuần quanh xưởng.
      - K4: đèn pha, 1 tuần chân tường biển, 1 tuần bãi lạch, Bảy Thận ở cổng phụ.
      - *(Sửa theo review 15.5 #2, D25.)* Cai Hứa từ 23:00 đi `R_dem30_caihua`: sân trong → cửa xưởng → quanh chân thang → về sân. Một vòng **31 s ± 2 s** (88 ô ở 45 px/s ≈ 31,3 s), **không** tới tường biển (lính không qua cửa khóa). Bỏ yêu cầu cũ "vòng 90 s ± 5 s, → tường biển".
      - Có điểm phục kích ở chân tường biển, trùng ô đáp dây (45,6). Code đặt Cai Hứa ở đó lúc 0:00; không có lộ trình tới đó.
      - Có lộ trình cho lính thêm ở bãi lạch khi kẻ chỉ điểm báo, và cho lính đổi gác (#21).
  12. [TĐ] Có dữ liệu ô "ngưỡng ra": đỉnh mái xưởng và cổng phụ (dùng cho `duong_ra`, T-047).
  17. [TĐ] Dữ liệu đêm 30 cho D5 và D19: vị trí đốm đèn ghe ngoài lạch; gốc thúng đúng (đã có, `FULL_DOCK_SPOTS`); danh sách ô **không** mở khóa được ở đêm 30 (cửa buồng nam (9,21), cổng phụ (30,8), các ô đã loại trừ sẵn); ô `vent_nam` (9,13) bít ở đêm 30. Cổng song (30,13) **không** nằm trong danh sách (mở khóa được).
  18. [TĐ] **Sau khi T-047 #13 xong:** Bảy Thận đứng ở một ô đi được trước cổng phụ, **nhìn thấy được** (bỏ cách giấu tạm trong chòi `C`; chòi giữ làm cảnh nếu không chặn tầm nhìn của ông). Có `postAngles` cho ông.
  19. [TĐ] (Tùy chọn của level-designer) Một điểm bám cho Út leo (1500 ms) ở chỗ tụt (19,20), nếu lượt chơi thử T-047 #16 thấy cần.
  20. [NG] Ảnh K4 trong `docs/levels/k1-k4.md`. Sau lượt chơi thử T-047 #16, đánh giá lại vị trí gác hành lang `g_dem30_hl` (9,23) (Út mở khóa buồng nữ ngay cạnh gác); đổi thì ghi lý do.
  21. [TĐ] **Lính đổi gác (D24).** Dữ liệu chỗ sinh `g_dem30_doigac` (kiểu `guard_patrol`, lộ trình `R_dem30_k4_bailach`), đặt trong `levelsFull.ts` cạnh dữ liệu đêm 30 khác. Mốc `guardChangeSec` nằm ở `night30.ts`, do T-047 thêm.
      - Đề xuất điểm sinh (22,6), lối tuần chân tường ngay dưới tháp canh ("ca mới từ tháp canh xuống"). Điểm sinh phải cách ≥ 8 ô từ chỗ đáp dây (45,6), từ ô cổng phụ phía bãi (30,7) và từ thúng (7,3), để người đang xuống dây hoặc đang lên thúng không bị thấy ngay lúc lính hiện ra.
      - Đoạn sinh → điểm 0 không chạm vật cản (kiểm như 3 lính bãi khác).
      - Chạy yên từ giây 435 tới 585 với seed 1–3: 0 lần kẹt (`sim:stuck`).
      - Level-designer đổi điểm sinh thì ghi lý do vào `docs/levels/k1-k4.md`.

### T-037 — Cờ cho 3 tính năng chờ chủ dự án
- **Mục tiêu:** ba tính năng tắt có kiểm soát (§1.3). Theo review 14.5 #3, T-037 **chỉ** giữ phần định nghĩa cờ và `LobbyScene`. Hành vi khi cờ tắt nằm ở việc sở hữu đoạn code đó: T-042 #7 (đường B), T-047 #17 (lỗ rào, thúng khi lỡ P5), T-036a #13 (ô dành sẵn).
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-034 · **Cỡ:** XS
- **File:** `src/data/schedule.ts`, `src/scenes/LobbyScene.ts`, `src/sim/tests/t037.ts`
- **Tiêu chí:**
  1. [TĐ] `FEATURE_FLAGS` có đúng 3 cờ, mặc định `false`: `enableNightPathB`, `enableMarketFenceHole`, `enableMobileOnlineClient`.
  2. [TĐ] Ca kiểm "mỗi cờ có ≥ 1 chỗ đọc trong `src/`" được viết ở đây nhưng **chỉ bắt buộc qua ở T-059** (trước đó nó báo "chưa nối" chứ không làm `sim:test` đỏ).
  3. [TĐ] **Thiết bị chỉ cảm ứng** (`matchMedia('(pointer: coarse)')` đúng **và** `matchMedia('(any-pointer: fine)')` sai), cờ tắt, bấm tạo hoặc vào phòng → *"Bản điện thoại hiện chỉ chơi đơn."*, không vào phòng. Hàm nhận diện là hàm thuần nhận hai giá trị đó, có ca kiểm cho 3 trường hợp: chỉ cảm ứng → chặn; **laptop cảm ứng** (coarse + any-pointer fine) → **không chặn**; máy không cảm ứng → không chặn.
  4. [NG] Thử trên một laptop Windows có màn cảm ứng (nếu đội có): vào phòng được.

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
  12. [TĐ] Chạy yên từng ngày 27, 28, 29: mỗi ngày 485 s ± 1 s (không tính đêm và mọi lúc đồng hồ truyện dừng: Hội ý, cảnh riêng, đối chất, bài W2, cảnh Dạy gõ).
  13. [TĐ] **Móc dừng đồng hồ truyện** *(sửa theo review 15.5 #7)*. Chỗ dừng đồng hồ ở `engine.ts:203–207` đọc thêm cờ trạng thái (ví dụ `storyPause.w2`, `storyPause.teach`). T-040 bật/tắt cờ này từ `storyEvents.ts` và không sửa `engine.ts`.
      - Ca kiểm: dựng cờ bằng `debug` → đồng hồ truyện không chạy, lính vẫn đi tuần. Tắt cờ → đồng hồ chạy lại đúng từ phút đã dừng.
      - Bản M1 không bao giờ bật cờ này (4 replay M1 giữ hash).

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

### T-040 — Ngày 27
- **Mục tiêu:** ngày hướng dẫn dạy đủ vòng chơi trong 8–10 phút: đổi nhân vật, yểm trợ kéo dài, gõ 4 từ, Hội ý.
- **Phụ trách:** gameplay-programmer (narrative-writer soát chữ) · **Phụ thuộc:** T-036a, T-038 · **Cỡ:** M
- **File:** `src/sim/full/puzzles.ts`, `src/sim/storyEvents.ts` (W2, Dạy gõ, bật/tắt cờ dừng đồng hồ của T-038 #13; **không** sửa `engine.ts`), `src/sim/interact.ts`, UI mở đầu, dữ liệu dòng nhắc (`storyFull.ts`, chữ do T-056)
- **Tiêu chí:**
  1. [TĐ] Ván `full` mới: thẻ mở đầu và cảnh giải vào lao (story §6, bỏ qua được), rồi 5:30 ngày 27. Chọn được 1 trong 4 nhân vật làm nhân vật chính.
  2. [TĐ] P1 (thùng che ô thoáng → Tí chui → `wire`, ván có 2 cuộn) và P2 (Khải Ăn nói gác bàn rèn → Út lấy `whetstone` → R1 8000 ms → `file`) giải được trong lao động sáng 27, **chỉ bằng lệnh người chơi** và đổi nhân vật.
  3. [TĐ] Mũi tên gợi ý P1, P2 hiện lần đầu mỗi ván, và tắt khi câu đố đã giải.
  4. [TĐ] W1: 8 viên gạch lấy từ dữ liệu (T-036a #14). Chọn sai không phạt. Chọn đúng → `ledger_1` vào người chọn. Không còn tọa độ hay chỉ số viết cứng.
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

### T-042 — Trạm xá, đêm 28–29, Bảy Thận
- **Mục tiêu:** hai đường lấy Sổ Chạp phần 2 và thuốc (đi đêm hoặc nhờ bác sĩ) đều chơi được; cổng phụ có điều kiện mở rõ ràng.
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-036a, T-041 · **Cỡ:** M
- **File:** `src/sim/full/puzzles.ts`, `src/sim/interact.ts`
- **Tiêu chí:**
  1. [TĐ] **Giờ khám (D13)** 14:00–15:00 ngày 28–29: tương tác cổng trạm xá → nhân vật đó được phép vào; **người chơi tự điều khiển** nhân vật đi vào (không dịch chuyển, không đi tự động). Trong giờ khám, ở trạm xá là hợp lệ với người đó. Chỉ 1 người/ngày. Có `tin_bac_si` → bác sĩ Marchand đưa `ledger_2` và `medicine` (1 lần/ván). Không có → chỉ khám. Ca kiểm: ping "Làm ngay" một AI ở cổng → AI được phép nhưng đứng yên tại cổng.
  2. [TĐ] **Đường A** (đêm 28 hoặc 29): Tí chui `vent_nam` (1000 ms) → sân sau → cửa sổ trạm xá → lấy `ledger_2` (gầm giường) và/hoặc `medicine` (tủ thuốc) → về buồng trước khi hết 60 s. Có gác đứng trước cửa trạm xá. Bị thấy ngoài buồng ban đêm → +40, bị dẫn về. Về không kịp → vắng điểm danh 5:30.
  3. [TĐ] **P9 (D12):** người giữ `medicine` đứng ≤ 16 px Bảy Thận, trao 1000 ms → `giup_bay_than`. Điều kiện: không lính nào khác đang thấy người trao (xét nón nhìn và đường nhìn), và trước 21:00 ngày 29. Có lính thấy → hành động không bắt đầu, Bảy Thận từ chối. Sau 21:00 ngày 29 → không trao được.
  4. [TĐ] **Dự phòng P5:** P5 chưa xong, `giup_bay_than` có trước 17:00 ngày 29 → đưa bánh tét chứa `p5_note` cho Bảy Thận trước 21:00 ngày 29 → P5 xong (ghi "dự phòng") → W4 mở trong buồng lúc 21:00 ngày 29.
  5. [TĐ] Ban ngày 28–29, Bảy Thận đi tuần sân trong và phản ứng như lính tuần.
  6. [TĐ] P7 lấy được qua (a) đường A hoặc (b) giờ khám có `tin_bac_si`. Mỗi đường cho `ledger_2` đúng 1 lần mỗi ván.
  7. [TĐ] **Cờ đường B** (chuyển từ T-037 cũ): `enableNightPathB = false`, Út ở buồng nữ đêm 28, đứng ở cửa sắt bấm E → không có hành động mở khóa. Một chỗ duy nhất trong code xét cờ này.
  8. [TĐ] Đêm đầu tiên (21:00 ngày 28) hiện hai dòng nhắc của bảng §1.6, mỗi ván một lần.

### T-043 — Ngày 29
- **Mục tiêu:** ngày 29 có nhiều việc tùy chọn tranh nhau thời gian, có dấu hiệu phản bội mà người chơi phải **tự để ý**, và có đối chất.
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-041, T-042, T-046 (cùng sửa `m2Panels.ts`; T-046 làm trước) · **Cỡ:** L
- **File:** `src/sim/full/puzzles.ts`, `src/sim/full/day.ts`, `src/sim/interact.ts`, `src/ui/m2Panels.ts` (W4, bảng kế hoạch)
- **Tiêu chí:**
  1. [TĐ] **W4:** 6:00 ngày 29, nếu P5 đã xong, bánh tét trả về ở cổng bếp (Hai Lò ở bếp nhận). Bóc 2000 ms → bài vè (story §10.6) → chọn 1 trong 6 điểm trên bản đồ. Đúng → thúng được đánh dấu trên bản đồ Tab và trong thế giới đêm 30. Sai → không phạt, chọn lại. Có 3 bậc gợi ý (Khải mở ngay bậc 1). P5 chưa xong thì W4 không mở, trừ đường dự phòng lúc 21:00.
  2. [TĐ] **P6:** `clothesline` ở sân trong, giờ cơm hoặc 17:30–18:30 (2 cuộn). R4 8000 ms ở lò rèn (Út) → `grapple`, là đồ nặng: Tí không mang được, không trao qua song.
  3. [TĐ] **P8:** 3 ngăn tủ VP, mỗi ngăn khóa sắt 8000 ms cộng dồn (Út).
     - Ngăn dưới có `ledger_3`. Ngăn trên và ngăn giữa có chữ (`MAIN_PUZZLES.P8.extraText`).
     - Văn phòng là nơi cấm (+40 nếu thư ký hoặc lính thấy). Làm được 10:00–11:00 (thư ký vắng) hoặc khi Khải đang Ăn nói với thư ký.
     - Ghi trạng thái "Khải đã nói chỗ phần 3" theo story §13 để màn "Sự thật" dùng.
  4. [TĐ] **P10:** Út xem bảng tin (giữ E 2000 ms) → `seen_stamp`. Giờ cơm 28 hoặc 29, giữ E 4000 ms ở bát khoai → `potato_stamp` (đồ cấm). `paper` lấy ở bàn thư ký hoặc trạm xá (2 tờ). Khải làm R5 (T-039) → `fake_pass`.
  5. [TĐ] **Dấu hiệu** (chỉ khi `bep_khai`):
     - 11:00 bát của Hai Lò có khúc cá. `sign_fish_seen` **chỉ** bật khi một nhân vật tương tác bát đó (dòng *"Ông để nguyên, không đụng đũa."*) hoặc ping vào nó trong giờ cơm 29.
     - Từ 12:00, lính tuần sân sau thêm điểm dừng ở chân tường biển. `sign_wall_seen` **chỉ** bật khi tương tác hoặc ping lính đó từ 12:00 ngày 29.
     - Không có `bep_khai` → không có bát cá, không có điểm dừng. Bỏ phần tự bật theo giờ (`m2Features.ts:94–104`).
  6. [TĐ] **Đối chất** 19:00–21:00 ngày 29:
     - Nút *"Hỏi chuyện chú Hai Lò"* chỉ hiện khi Hai Lò đang ở buồng nam và điều kiện nhánh A hoặc B đúng như GDD 7.4. Mỗi ván 1 lần.
     - Cứ 20 s lính hành lang đi ngang → khung thoại tạm dừng, hiện dòng *"(lính đi ngang)"*.
     - Nhánh A: người chọn theo D11. Thú nhận → `bep_thu_nhan`, Hai Lò −20. Chối → không đổi cờ. Ca kiểm D11:
       - (a) Chơi đơn, nhân vật chính không phải Hai Lò → không hiện nút chọn; AI Thú nhận.
       - (b) Online, người cầm ban đầu Hai Lò không chọn trong 20 s → tính Thú nhận.
       - (c) Online, người đó đang rớt mạng lúc tới khung chọn → Thú nhận ngay, không chờ 20 s.
       - (d) Lựa chọn chỉ gửi tới máy người cầm ban đầu Hai Lò; máy khác chỉ thấy kết quả khi cảnh diễn tiếp.
     - Nhánh B: cảnh với câu thay thế ở story §7.3.a, Hai Lò −10.
     - Khung 1 nhánh A dùng câu thay (T-056) khi nhánh mở bằng `gan_bo[hai_lo] ≥ 60` mà chưa thấy đủ 2 dấu hiệu.
     - **Không** cài nhánh "Út dự từ cửa sổ" ở M2 (mâu thuẫn lịch, §1.3). Khung 5 luôn dùng câu thay bằng Khải.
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
     - Ngoại lệ có chủ ý, mỗi cái có ca kiểm riêng: dòng của Út chỉ tới người cầm ban đầu Út; dòng *"[Tên] đi về phía văn phòng."* chỉ tới máy có hắn trong khung camera lúc hắn bắt đầu đi; văn bản manh mối chỉ tới người đọc (manh mối 1) hoặc người nghe được tiếng gõ (manh mối 2) theo D4.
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

### T-047 — Đêm 30 đầy đủ
- **Mục tiêu:** đỉnh điểm 10 phút: dũa theo nhịp pháo (có lợi thật nhờ đổi gác 0:05, D24), thúng vào lúc Giao thừa, hai đường ra, đèn pha, Cai Hứa, phục kích.
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-036b, T-039, T-045 · **Cỡ:** L
- **File:** `src/sim/night30Full.ts`, `src/sim/interact.ts` (`prepareNight30File`, `triggerForbiddenSeen`, mở khóa), `src/sim/stealth.ts` (đuổi, gác 1 điểm), `src/sim/engine.ts` (`stepAiActors`, AI Theo, D21), `src/data/night30.ts` (`boatArriveSec`, `boatLeaveSec`, `alarmBoatWaitSec`, `preMidnightAlarmCutsceneMs`, `guardChangeSec`)
- **Tiêu chí:**
  1. [TĐ] **Hoạt cảnh ngày 30:** 40 s, không điều khiển, 4 dòng story §7.4. Nếu nhóm không còn `file` ở đâu cả (túi, chỗ giấu, bánh tét) → dòng *"Út mài lại một cái dũa từ sắt vụn."* và Út vào đêm với `file_dull` (45 000 ms). Còn `file` thì **không tự chuyển** sang Út (D7).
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
     - **0:05 (giây 435, `guardChangeSec`): đổi gác** (D24). Sinh `g_dem30_doigac` theo dữ liệu T-036b #21, HUD *"Đổi gác. Ca mới xuống bãi lạch."*. Mọi ván, kể cả khi đã báo động sau 0:00. Tính theo giây đêm, không theo đồng hồ hiển thị. Lính kẻ chỉ điểm báo (T-045 #10) là lính riêng, sinh thêm.
     - 0:10–0:15: 75 s pháo thưa, giọng −1, **không** che tiếng dũa.
     - Thúng rời đúng 0:15 (giây 585, `boatLeaveSec`).
     - Trước giây 360: không có thúng ở bãi; đốm đèn ghe ngoài lạch (vị trí T-036b #17) sáng.
     - Ca kiểm đổi gác: (i) chạy yên tới giây 434 → bãi có đúng 1 lính tuần (ván `chi_diem_lo`); giây 436 → 2. (ii) Ván `!chi_diem_lo && !lo_ke_hoach` → giây 436 có 3 lính bãi (đổi gác + kẻ chỉ điểm). (iii) Báo động lúc giây 400 → đồng hồ hiển thị đã ở 0:14, lính đổi gác vẫn sinh ở giây đêm 435.
  4. [TĐ] Út mở khóa buồng nữ (8000 ms, N1), rồi theo đường leo (điểm bám 1500 ms, nếu T-036b #19 có) tới ngoài cửa sổ buồng nam.
  5. [TĐ] **Song:** 2 thanh, mỗi thanh 30 000 ms dũa cộng dồn (45 000 với dũa cùn), chỉ Út dũa. **Chỉ Hai Lò** nhấc, mỗi thanh 3000 ms (sửa `night30Full.ts:479`: hiện ai có `file` cũng nhấc được). AI Hai Lò nhấc khi được ping "Làm ngay" ở ≤ 24 px. Đủ 2 thanh → ô cửa sổ thành lối đi; ai qua cũng mất 1000 ms. Dũa được trao qua song theo luật 4.2.
  6. [TĐ] Dũa ngoài tiếng che: ân hạn 300 ms. Quá 300 ms → Cảnh giác +1 (tối đa 1 lần mỗi 20 s), lính gần nhất đi xem.
  7. [TĐ] **Báo động (D5):** Cảnh giác lên 2 trong đêm 30 **từ bất kỳ nguồn nào** (dũa, đèn pha…; sửa lỗi hiện chỉ nhánh dũa gây báo động).
     - **Trước giây 360** (kể cả lúc "Lặng.", H5, 23:55–0:00): hoạt cảnh 5000 ms không điều khiển (kẻng, đốm đèn ghe tắt, dòng *"Kẻng báo động. Ngoài lạch, đèn ghe tắt."*) → kết thúc ván → hàm xếp (T-048).
     - **Từ giây 360** *(công thức theo review 15.5 #3, D5)*: với `t` = giây đêm lúc báo động (không cộng thời gian H5, như `night30Full.ts:277`), thúng chờ `chờ = min(alarmBoatWaitSec, boatLeaveSec − t)` giây thực. `t < 570` → đồng hồ hiển thị nhảy tới 0:14 rồi chạy đều tới 0:15 đúng lúc hết `chờ`; `t ≥ 570` → không nhảy. Hết `chờ`: ai chưa lên thúng bị bắt, thúng rời.
     - Số `boatArriveSec = 360`, `boatLeaveSec = 585`, `alarmBoatWaitSec = 60` (thay `alarmRemainingSec`), `preMidnightAlarmCutsceneMs = 5000` ở `night30.ts`.
     - Ca kiểm (thay ca "22:00 → KT2" cũ):
       - (a) Báo động lúc 22:00 khi một nhân vật đứng sẵn ở gốc thúng → hoạt cảnh 5 s → **KT4**.
       - (b) Báo động lúc 23:57 (sau H5) → KT4.
       - (c) Báo động lúc 0:03 (`t = 405`) khi một nhân vật ở bãi lạch → nhảy 0:14, thúng chờ 60 s, lên được → KT2.
       - (d) Báo động lúc 0:13 (`t = 555`) → nhảy 0:14, thúng chờ **30 s** thực, rời ở giây 585, **không** kéo dài thêm 60 s.
       - (d2) Báo động lúc 0:14:30 (`t = 577,5`) → không nhảy, thúng chờ **7,5 s** thực, rời ở giây 585.
       - (d3) Có H5 dài 20 s trước 0:00, rồi báo động lúc 0:03 → `t` vẫn là 405 (thời gian H5 không tính), thúng chờ 60 s.
       - (e) Bấm E ở gốc thúng lúc 23:30 → *"Chưa có thúng. Ngư dân vào lúc Giao thừa."*; không lên được.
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
  14. [TĐ] **Thúng:** chỉ có từ giây 360 (D5). Có W4 → đánh dấu. Không có → không đánh dấu: kiểm từng gốc 1000 ms, gốc sai hiện *"Chỉ có cát và vỏ ốc."*. Lên thúng 2000 ms, chỉ từ giây 360. Người đã lên **biến khỏi bản đồ**: không bị bắt, không tương tác lại (sửa L9). Chơi đơn: nhân vật đang cầm lên thúng → camera ở lại thúng, người chơi chưa cầm ai cho tới khi bấm 1–4 (D21 luật 2d); lệnh di chuyển và tương tác lúc đó bị bỏ qua.
  15. [TĐ] Ván kết thúc khi: 0:15; hoặc hết thời gian chờ của báo động sau 0:00; hoặc hết hoạt cảnh báo động trước 0:00; hoặc ngay sau phục kích; hoặc khi mọi nhân vật đã bị bắt hoặc đã lên thúng → chuyển sang T-048.
  16. [NG] Chơi đêm 30 từ điểm lưu 21:00 với đủ đồ: khoảng 10 phút; nhịp pháo, đốm đèn ghe, đèn pha và Cai Hứa đọc được mà không cần giải thích. Người chơi hiểu vì sao phải chờ tới 0:00. Ghi lại để T-036b #19, #20 dùng.
      - *(Sửa theo review 15.3.)* Log số đo của mỗi lượt (ghi tự động, dùng lại ở T-059 #3): số ms đã dũa trước 0:00; Cảnh giác lúc vào đêm; mỗi lần báo động (nguồn: dũa / đèn pha / khác, và giây đêm); giây người đầu tiên và người cuối xuống bãi (dây hoặc cổng phụ); số người xuống bãi sau giây 435.
      - Hỏi người chơi: có biết 0:05 đổi gác không, và có chủ ý dũa trong pháo lẻ vì thế không.
  17. [TĐ] **Cờ lỗ rào** (chuyển từ T-037 cũ): `enableMarketFenceHole = false`, ô lỗ rào là tường; ván lỡ P5 và không có dự phòng Bảy Thận → lúc 0:00 thúng vẫn vào gốc đúng, **không đánh dấu**, rời 0:15. Nhánh "tìm thúng khi lỡ P5" là chỗ duy nhất đọc cờ này ở đêm 30.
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
      - **(e) Cổng phụ đóng trước khi người theo qua** (luật 5). Tiền điều kiện: `giup_bay_than`; Khải (người chơi, giữ `fake_pass`) đã ở phía bãi; cổng phụ vừa đóng; Hai Lò Theo Khải, đứng phía sân sau, vệt đi qua ô cổng.
        - Hai Lò đứng trước cổng ≥ 5000 ms, vẫn Theo, không về Chờ.
        - Khải quay lại trình giấy (3000 ms) → cổng mở 8000 ms → Hai Lò qua và theo tiếp.
      - **(f) "Làm ngay" khi đang Chờ** (luật 4): Hai Lò Chờ trong buồng, được ping nhấc thanh song → nhấc xong (3000 ms) vẫn **Chờ** tại chỗ, không tự theo ai.
      - **(g) Điểm vệt không làm được:** Út dẫn và leo điểm bám (nếu T-036b #19 có), Hai Lò theo → Hai Lò tới điểm đó thì về Chờ (như `cut`). Bỏ ca này nếu bản đồ không có điểm bám.
      - **(h) Vệt dài:** trong (a), lúc Tí lên thúng, điểm `pass` ở mép tường vẫn còn trong vệt cho tới khi Út xuống xong dây.
      - **(i)** 4 replay M1 giữ hash (luật Theo cũ ở đêm M1 không đổi).

### T-048 — Kết thúc và "Sự thật" đầy đủ
- **Mục tiêu:** bốn kết thúc đúng điều kiện; màn "Sự thật" lật hết bí mật và nói rõ còn thiếu gì cho KT1.
- **Phụ trách:** gameplay-programmer + narrative-writer · **Phụ thuộc:** T-046, T-047 · **Cỡ:** M
- **File:** `src/sim/night30Full.ts` (hàm xếp), `src/ui/m3Modals.ts` / `src/scenes/EndingScene.ts`, `src/data/storyFull.ts` (phần kết thúc)
- **Tiêu chí:**
  1. [TĐ] Hàm xếp theo GDD 7.5 **v1.8**:
     - KT5 chỉ khi phục kích đã xảy ra **và lúc phục kích chưa ai lên thúng** (D20 (b)).
     - KT4 khi `so_nguoi_len_thung == 0` (gồm mọi ván báo động trước 0:00, D5).
     - KT1 khi đủ 4 người, `so_phan_so == 3` (tính lúc kết, chỉ đếm người đã lên thúng), `chi_diem_lo`, `!co_nguoi_bi_thuong`.
     - KT2 cho mọi trường hợp còn lại. Biến thể 4 người dùng câu cho điều thiếu đầu tiên theo thứ tự story §9.2. Biến thể 1–3 người là "Người ở lại" (gõ *Đi. Có.*), kể cả khi phục kích bắt những người còn lại.
  2. [TĐ] Bảng chân lý: mỗi tổ hợp cờ cho đúng kết thúc. Ca đơn vị được dựng trạng thái (đây là kiểm hàm, chuyện "đạt được bằng chơi" thuộc T-058). Có thêm 3 dòng: phục kích + 0 người đã lên → KT5; phục kích + 1 người đã lên → KT2 "Người ở lại"; báo động trước 0:00 → KT4.
  3. [TĐ] Các cờ chỉ đổi cảnh kết được đọc đúng: `nho_gui_tin` (mạ Tí trên ghe, chỉ khi có người lên thúng), `day_chu`, `tin_bac_si` (Marchand trong ảnh cuối), `giup_bay_than` (Bảy Thận), `cho_nhau`, kết quả H3, `bep_thu_nhan`.
  4. [TĐ] **"Sự thật"** theo thứ tự story §13: tóm tắt → Hai Lò → Tí → Khải (ngăn dưới: đã nói hay giữ kín, T-043 #3) → Út (ngày nhận ra, có nói ra đúng lúc không) → Bảy Thận và Marchand → kẻ chỉ điểm và động cơ → Nghe lỏm (nơi, ngày) → nhật ký Hội ý → điều kiện KT1 còn thiếu (chỉ các mục thật sự thiếu). Online: kênh ngoài lề mở lại.
  5. [TĐ] Mọi chữ ở kết thúc và "Sự thật" lấy từ dữ liệu đã đồng bộ với story §9, §13 (T-056). Không còn câu tự chế lệch story.
  6. [NG] Đọc 5 màn kết của 5 replay vàng: không lỗi chữ, không tràn khung.

### T-049 — Điểm lưu giai đoạn qua các ngày
- **Mục tiêu:** dừng ở giai đoạn nào rồi tải lại cũng chơi tiếp giống hệt. Đây là nền cho chuyển chủ phòng (M2) và lưu 3 ô (M3).
- **Phụ trách:** gameplay-programmer + tech-lead · **Phụ thuộc:** T-038, T-047 · **Cỡ:** M
- **File:** `src/sim/state.ts`, `src/systems/storage.ts`, `src/net/snapshot.ts`, `src/net/chunking.ts`
- **Tiêu chí:**
  1. [TĐ] Điểm lưu được tạo ở đầu **mỗi** giai đoạn của ngày 27–29 (kể cả đêm 28–29 và hoạt cảnh ngày 30) và lúc 21:00 đêm 30. Nội dung đủ như GDD §10: toàn bộ trạng thái, seed, `chi_diem_id`, người cầm ban đầu.
  2. [TĐ] **Khứ hồi** (chạy bằng `npm run sim:roundtrip`, **không** nằm trong `sim:test` vì vượt ngân sách 60 s của T-035 #8): với mỗi replay vàng M2, tại **mỗi** điểm lưu: tuần tự hóa → giải tuần tự → chạy tiếp phần còn lại của replay. Hash cuối và `endingId` phải **trùng** với lần chạy liền mạch. Không còn giá trị nào mất khi qua JSON (`Infinity`, `undefined`, `Map`). `sim:test` chỉ chạy một điểm lưu (21:00 đêm 30) của một replay.
  3. [TĐ] Bản lưu schema cũ → báo rõ, không treo. Bản lưu M1 không tải được vào `full` và ngược lại; có thông báo.
  4. [TĐ] Đo kích thước `stage_save` của ván 4 người ở ngày 29; gửi qua kênh được (chia mảnh của T-028).
  5. [TĐ] Có hàm tải điểm lưu 21:00 đêm 30 (giao diện "Chơi lại từ 21:00" thuộc M3).

### T-050 — Online 3–4 người
- **Mục tiêu:** 3–4 người bạn chơi trọn ván qua LAN; rớt mạng hay chủ phòng rời đều không mất ván.
- **Phụ trách:** tech-lead + gameplay-programmer · **Phụ thuộc:** T-029, T-032, T-045, T-046, T-049 · **Cỡ:** L
- **File:** `src/net/*`, `src/voice/*`, `src/scenes/LobbyScene.ts`
- **Tiêu chí:**
  1. [TĐ] `net:test` với 4 máy giả (1 chủ, 3 khách): vào phòng bằng mã, chủ duyệt; chọn nhân vật (ai chọn trước giữ trước). Ván 3 người: nhân vật thứ tư là AI, ai cũng mượn được bằng 1–4; trả lại thì AI Chờ tại chỗ.
  2. [TĐ] **Thông tin riêng (5.9.2) với 4 người:**
     - Mỗi thẻ bí mật chỉ tới máy của người đó.
     - Cảnh riêng Hai Lò chỉ tới máy người cầm ban đầu Hai Lò; 3 máy kia thấy dòng công khai đúng 25 s.
     - Dòng của Út, ngăn dưới của Khải, lựa chọn ở đối chất: chỉ máy chủ của nó.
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

### T-051 — Giọng M2: luật mô phỏng
- **Phụ trách:** gameplay-programmer · **Phụ thuộc:** T-036a, **T-047** (cùng sửa `stealth.ts`, `engine.ts`, `zones.ts`; T-047 làm trước) · **Cỡ:** M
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
- **Mục tiêu:** chơi đơn trọn ngày 27 trên Android Chrome, không cần bàn phím (GDD M2 tiêu chí 8, vế chơi đơn).
- **Phụ trách:** gameplay-programmer + tech-lead (âm thanh, phóng màn hình) + pixel-artist (nút) · **Phụ thuộc:** T-040 · **Cỡ:** L
- **Ưu tiên:** xếp cuối, và là **việc trượt sang M3 đầu tiên** nếu M2 chậm (review 14.7 #3). Khi trượt: M2 tiêu chí 8 ghi "chưa đạt, chuyển M3"; Producer quyết. Không liên quan tới đề xuất cắt vế online.
- **File:** `src/systems/` (nhập cảm ứng mới), `src/scenes/UiScene.ts`, `src/scenes/BootScene.ts`, `docs/TECH.md`
- **Tiêu chí:**
  1. [TĐ] Điều khiển theo GDD 3.2:
     - Cần ảo trái: kéo < 50% là rón rén; kéo hết và giữ 300 ms là chạy.
     - Nút **Làm**: giữ nút = giữ E. Nút **Tài**: Q.
     - Túi ghép bằng chạm–chạm.
     - Chân dung: chạm để đổi nhân vật; giữ để chuyển Theo/Chờ.
     - Chạm 2 lần vào thế giới để ping.
     - Nút đồng hồ (Đợi), nút Mic chạm bật/tắt, nút Chữ (danh sách câu nhanh).
  2. [TĐ] Phần chuyển chạm → lệnh là **hàm thuần** (nhận chuỗi sự kiện chạm có mốc thời gian, trả lệnh). Ca kiểm trong `sim:test`: gõ tường bằng nút Làm phân loại đúng như bàn phím (< 200 ms ngắn, ≥ 350 ms dài, 200–349 ms bỏ qua); giữ nút Tài 800 ms ra Giải thích giúp, chạm ra Ăn nói (D10); chạm 2 lần ra ping. Không dùng script trình duyệt (dự án không có Playwright, và thêm thì phải ghi lý do ở `TECH.md`). Phần trên máy thật kiểm ở #5.
  3. [TĐ] Màn hình nhỏ hơn 960×540 phóng kiểu FIT (đã duyệt); chữ vẫn ≥ 9 px nội.
  4. tech-lead chốt định dạng âm thanh (WAV hay OGG, BACKLOG nợ kỹ thuật) và ngân sách tải ban đầu, ghi vào `TECH.md`. QA đo đúng con số đó.
  5. [NG] Android Chrome trên máy thật: chơi đơn hết ngày 27, có gõ tường bằng nút Làm. Ghi fps đo được và chỗ nào khó bấm.
  6. Online trên điện thoại vẫn tắt (T-037, nhận diện "chỉ cảm ứng").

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

### T-055 — Âm thanh M2
- **Phụ trách:** sound-designer · **Phụ thuộc:** T-044 · **Cỡ:** M
- **File:** script sinh âm thanh, `public/audio/…`, `docs/AUDIO.md`
- **Tiêu chí:**
  1. [TĐ] Nhịp bước 3 nghi phạm phát đúng khoảng (T-044); tiếng trước tắt dần 20–30 ms; mỗi ký tự `-` trong mẫu nhịp bước (tiếng cuối chu kỳ của Năm Cười) phát `knock_cellar_long` (D1; code phát ở T-045 #3).
  2. Âm mới: đèn pha, chuông chùa xa lúc "Lặng.", pháo thưa, kẻng báo động, sóng lạch, gió trên mái, tiếng lục đồ, bóc bánh tét, nhấc song, mở khóa, Vật ngã (tiếng ngã nhẹ), cổng phụ, tiếng chèo thúng vào bãi lúc 0:00 (nằm dưới pháo liền), lính rọi đèn ở cửa buồng (đêm 28–29, D15).
  3. Nhạc ngày 27, ngày 29, đêm 30 (ngày 28 đã có).
  4. [TĐ] Script tự kiểm (như T-003b): định dạng, độ dài, đỉnh ≤ −1 dBFS; tên khóa khớp `audioDirector`.
  5. [NG] Nghe trên loa thật: không chói; nhịp bước nghe tách rời (cùng buổi với T-044 #6).

### T-056 — Lời thoại và chữ M2
- **Phụ trách:** narrative-writer · **Phụ thuộc:** T-034 · **Cỡ:** M
- **File:** `src/data/storyFull.ts`, `src/data/puzzles.ts` (chỉ phần chữ), `docs/story.md`
- **Tiêu chí:**
  1. `storyFull.ts` khớp story: nhãn H1, H3, H5; đối chất nhánh A và B; hoạt cảnh ngày 30 (§7.4); kết thúc (§9); "Sự thật" (§13). Đối chất: M2 không dùng nhánh "Út ở cửa sổ" (§1.3), khung 5 luôn là câu thay bằng Khải.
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
       - Dòng sự kiện đổi gác *"Đổi gác. Ca mới xuống bãi lạch."*
       - Dòng ping P1 (ngày 27) và dòng phím R (đêm 30).
       - Không đổi lời W3 của M1. Nếu thấy câu đổi gác lệch với W3 khung 3 (*"Đổi gác chậm. Mái trống chừng mười phút."*) thì sửa câu HUD, không sửa W3.
  7. **`STORY_CLUES.clue_1` của M1 dài 86 ký tự (> 80):** rút xuống ≤ 80. Chuỗi này dùng ở M1, nên nếu đổi hash 4 replay M1 thì áp quy tắc chung 2 (QA chứng minh nguyên nhân duy nhất, Producer duyệt).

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
- **Phụ trách:** qa-tester (tech-lead hỗ trợ công cụ) · **Phụ thuộc:** T-033 → T-048 · **Cỡ:** L
- **File:** `docs/qa/replays/m2-*.json`, `docs/qa/evidence/T-058/`, `docs/qa/T-058.md`
- **Tiêu chí:**
  1. [TĐ] 5 replay vàng từ 5:30 ngày 27 tới hết ván, **chỉ lệnh người chơi**, mỗi file có `expect`. Cả 3 giá trị `chi_diem_id` đều phải xuất hiện trong bộ 5 file.
     - `m2-kt1`: 4 người lên thúng, 3 phần sổ, `chi_diem_lo` (qua bẫy hoặc H3 b), không Vật ngã; đi mái với `bep_thu_nhan` hoặc `!bep_khai`. Chơi đơn, dùng AI Theo (D21) ở đoạn xuống dây và lên thúng.
     - `m2-kt2-bon`: 4 người lên thúng nhưng thiếu ≥ 1 điều kiện KT1; đi **cổng phụ** (Út mở cổng song (30,13), trình giấy cho Bảy Thận).
     - `m2-kt2-o-lai`: 1–3 người lên thúng.
     - `m2-kt4`: báo động trước 0:00 (dũa lệch nhịp 2 lần), hoạt cảnh đèn ghe tắt, 0 người lên thúng.
     - `m2-kt5`: AI Hai Lò khai (không ai Trò chuyện với Hai Lò), không đối chất, đi mái, xuống dây sau 0:00 → phục kích.
  2. [TĐ] ≥ 1 replay được ghi bằng **bàn phím thật** trên trình duyệt (như T-021, ví dụ `m2-kt4`) và phát lại trong sim cho cùng hash.
  3. [TĐ] `sim:test` phát lại cả 5: hash khớp, `expect` khớp.
  4. [TĐ] **Chống kẹt** (M2 tiêu chí 2). Mỗi ca bắt đầu từ một điểm lưu sinh ra từ replay vàng (không dùng `debug`), rồi chỉ dùng lệnh người chơi:
     - (a) `file` bị tịch thu lúc 17:00 → làm lại được từ bộ dự phòng (2 dây thép, 2 đá mài) nếu còn giờ lò rèn;
     - (b) mất hết `file` → đêm 30 dùng `file_dull` 45 000 ms, vẫn thoát được (KT2);
     - (c) lỡ buổi thăm → dự phòng Bảy Thận → W4 lúc 21:00;
     - (d) lỡ P5 và không có Bảy Thận → thúng không đánh dấu, vẫn tìm được (D2);
     - (e) `wax` 1/ngày; `scrap_iron` 1/ngày cộng bó bí mật;
     - (f) `clothesline` 2 cuộn;
     - (g) `paper` 2 tờ.
  5. [TĐ] Mỗi câu đố hợp tác xuất hiện trong ≥ 1 replay vàng và được giải chỉ bằng đổi nhân vật (chơi đơn).
  6. [TĐ] `chi_diem_lo` × 3 nghi phạm × 3 đường (bẫy tin giả; H3 b đúng; Út nhận ra rồi H3 b): 9 ca, bắt đầu từ điểm lưu (M2 tiêu chí 3).
  7. Báo cáo đối chiếu **từng dòng** bảng cờ 7.3 (ai bật, ai đọc) với bằng chứng từ replay hoặc ca sim (M2 tiêu chí 4).
  8. [TĐ] **Ca biên đêm 30 bằng lệnh thật**, mỗi ca bắt đầu từ điểm lưu 21:00 của một replay vàng: (a) xuống dây trước 0:00 với `bep_khai && !bep_thu_nhan` → KT5 (D20 (a)); (b) một người lên thúng qua cổng phụ, sau đó người khác xuống dây với `duong_ra == 'mai'` → KT2 "Người ở lại" (D20 (b)); (c) cả nhóm ra bãi trước 0:00, chờ, lên thúng sau 0:00 → KT2 hoặc KT1 (D5).

### T-059 — QA tổng M2
- **Phụ trách:** qa-tester · **Phụ thuộc:** mọi việc trên · **Cỡ:** L
- **Tiêu chí:**
  1. [TĐ] `npm run build` qua (Node 20). `sim:test`, `net:test`, `ws:test`, `sim:roundtrip`, `sim:paths` qua. 4 replay M1 và 5 replay M2 khớp.
  2. [TĐ] Chạy lại toàn bộ tiêu chí [TĐ] của T-033 → T-058 trên **bản cuối** (không chỉ trên nhánh của từng việc), kể cả T-037 #2 (mỗi cờ có ≥ 1 chỗ đọc).
  3. [NG] ≥ 3 lượt chơi đơn trọn ván do người chơi, trong đó ≥ 1 người chưa chơi bao giờ. Lần đầu dài 40–55 phút (M2 tiêu chí 1). Ghi:
     - kết thúc đạt được, số lần biệt giam, số lần Vật ngã, chỗ kẹt hoặc khó hiểu;
     - bảng việc tùy chọn ngày 29 cho T-043 #12, gồm **có `grapple` lúc 21:00 ngày 29 hay không** (review 15.1);
     - *(review 15.3)* từ log đêm 30 (T-047 #16): số ms đã dũa trước 0:00, Cảnh giác lúc vào đêm, nguồn và giây đêm của mỗi lần báo động, số người xuống bãi sau 0:05;
     - tỷ lệ KT4 trong các lượt, tách hai nguồn: báo động trước 0:00, và "không ai lên thúng" vì lý do khác. Mục tiêu GDD §8 là KT4 ≤ 10%; D5 và D24 đều có thể đẩy số này lên.

     Hỏi người chơi lần đầu: có hiểu vì sao thúng chỉ vào lúc 0:00 không; có biết 0:05 đổi gác không.
  4. [NG] Laptop yếu tham chiếu (TECH chốt máy) giữ 60 fps ở 3 cảnh nặng: nhà ăn giờ cơm đông, đêm 30 pháo liền có đèn pha, H3 với 13 người.
  5. [NG] Online 4 người thật (T-050 #10). Điện thoại (T-053 #5).
  6. Bằng chứng ở `docs/qa/evidence/T-059/`. Báo cáo `docs/qa/T-059.md` ghi ĐẠT / KHÔNG ĐẠT theo **đúng mã tiêu chí** của spec này.

### T-060 — Critic chấm M2
- **Phụ trách:** design-critic · **Phụ thuộc:** T-059 · **Cỡ:** M
- **Tiêu chí:** `studio/reviews/vuot-nguc-giao-thua-M2.md` gồm: cái gì vui, cái gì chán, 3 đề xuất ưu tiên, chấm GDD M2 tiêu chí 1–9, đối chiếu với kết quả T-012 (nếu đã có). Theo quy tắc của bản kiểm toán quy trình: phần vui chỉ ghi ĐẠT khi có người chơi thật; thiếu thì ghi CHƯA DUYỆT VUI. Ghi riêng, không tính là thiếu: ba tính năng chờ chủ dự án (nếu chưa quyết), T-052 #1/#5/#6 nếu đã chuyển M3 theo số liệu T-012, T-053 nếu đã trượt M3 theo quyết định của Producer. Đọc lại luật thúng 0:00 (D5) với dữ liệu người chơi: người chơi có thấy đây là luật cứng vô lý không. Đọc lại D24 (đổi gác 0:05): người chơi có dũa trong pháo lẻ không, có thấy được lợi không, và KT4 có vượt 10% vì việc đó không.

---

## 4. Thứ tự làm và song song

### 4.1. Các sóng

| Sóng | Việc | Điều kiện vào |
|---|---|---|
| 0 (ngay) | T-033 (**xong**), T-034 (đọc lại cỡ XS), T-035 (#4 `sim:paths` trước), T-044 (**xong** phần lời và dữ liệu), T-056 (trừ phần chờ ở §14.11). Song song, ngoài M2: T-029, T-032. **T-012 đợt 1** (chơi đơn, ≥ 3 người mới, trên bản M1 đóng băng, §4.3) | — |
| 1 | T-036a, T-036b, T-037, T-038, T-039, T-045, T-055 | T-038 cần T-035; T-036b cần T-035 #4; T-045 cần T-038 |
| 2 | T-046, T-047, T-054 | T-047 cần T-036b, T-039, T-045 |
| 3 | T-048, T-049, T-040, T-041, T-051 | T-051 sau T-047 |
| 4 | T-042 → T-043 | T-043 sau T-042 và T-046 |
| 5 | T-050, T-052, T-053, T-057, T-058 | T-029, T-032 xong trước T-050; T-052 chờ kết quả T-012 đợt 2; T-057 #1 làm sớm được |
| 6 | T-059 → T-060 | |

**Vì sao đổi thứ tự so với bản trước** (review 14.8): khi chưa có kết quả T-012, làm trước những việc **ít nhạy** với T-012 (đêm 30, kẻ chỉ điểm, Hội ý, lưu game), để những việc nhạy nhất (T-040 → T-043, nhịp ngày) rơi vào lúc đã có kết quả T-012 đợt 1.

Thứ tự ưu tiên khi chỉ có một gameplay-programmer:
T-038 → T-039 → T-037 → T-045 → T-046 → T-047 → T-048 → T-049 → T-040 → T-041 → T-042 → T-043 → T-051 → T-052 → T-053 → T-050.
T-037 nhỏ (XS), chen vào lúc nào cũng được.

### 4.2. Ai chạm file nào (để chia người làm song song)

| File / khu | Việc chạm | Ghi chú |
|---|---|---|
| `src/data/levelsFull.ts`, `docs/levels/k1-k4.md` | T-033, T-036a, T-036b (gồm chỗ sinh lính đổi gác #21, danh sách ô đêm 30 #17) | Chỉ level-designer sửa. Programmer chỉ đọc (T-047 #18 đọc danh sách ô từ đây) |
| `src/data/tiles.ts` | T-033 (`Y`, `C`), T-036a | |
| `src/sim/m2Features.ts` → `src/sim/full/*.ts` | T-035 tách; sau đó day (T-038), khai (T-039), puzzles (T-040–T-043), informer (T-041 #6, T-045), council (T-046) | Tách trước để 2 programmer làm song song được |
| `src/sim/interact.ts` | T-038 (`onEnterPhase`), T-039, T-040, T-041, T-042, T-043, T-047 | Điểm nóng, **chỉ luồng A** chạm, làm tuần tự theo thứ tự luồng A |
| `src/sim/storyEvents.ts` | T-040 (W2, Dạy gõ, dừng đồng hồ), T-041 (Dạy gõ Út), T-045 (W3 phần 2, Út, báo cáo, nối dây T-044), T-046 (H3) | Tuần tự T-045 → T-046 (luồng B). T-040, T-041 (luồng A) chạm khối khác và làm sau T-046 |
| `src/sim/night30Full.ts` | T-045 (#10, nhánh lính kẻ chỉ điểm báo), T-047, T-048 | Tuần tự T-045 → T-047 → T-048 (T-047 đã phụ thuộc T-045) |
| `src/sim/engine.ts`, `zones.ts` | T-038 (gồm móc dừng đồng hồ #13), T-047 (đuổi, AI Theo), T-051 | Tuần tự: **T-051 sau T-047**. T-040 **không** sửa `engine.ts`: dừng đồng hồ W2 đi qua móc T-038 #13, nên T-040 (luồng A) và T-051 (luồng B) chạy song song được |
| `src/sim/stealth.ts` | T-047, T-051 | Tuần tự: **T-051 sau T-047** |
| `src/data/storyFull.ts` | T-044 (`SUSPECT_INFO` **ở lại đây**), T-048, T-056 | T-044 đã xong trước T-056 |
| `src/data/puzzles.ts` | T-044 (bảng nhịp, W3), T-056 (chữ) | Cùng narrative-writer, làm tuần tự |
| `src/data/schedule.ts` | T-037 (cờ), T-038 (lịch, `nightLampSweep`) | |
| `src/data/night30.ts` | T-047 (`boatArriveSec`, `boatLeaveSec`, `alarmBoatWaitSec`, `guardChangeSec`, …) | |
| `src/data/voice.ts`, `enemies.ts` | T-045 (dòng tai nghi phạm), T-051 (tai Cai Hứa), T-052 | Tuần tự T-045 → T-051 → T-052 |
| `src/net/*` | T-045 (lọc snapshot), T-049, T-050, T-029, T-032 | tech-lead làm đầu mối |
| `src/scenes/UiScene.ts`, `src/ui/m2Panels.ts` | T-046, T-043, T-048, T-052, T-053 | **T-046 trước T-043** (cùng `m2Panels.ts`). Mỗi việc thêm bảng riêng |
| `src/ui/t006Panels.ts`, `src/ui/m3Modals.ts` | T-045 (#11), T-048 | Tuần tự |
| `src/scenes/LobbyScene.ts` | T-037, T-050, T-052 | |
| Script art và `public/assets` | T-054 | Không đụng code |
| Script âm thanh, `public/audio`, `docs/AUDIO.md` | T-044 (#4), T-055 | |
| `src/sim/tests/`, `docs/qa/replays/` | Mỗi việc một file test; T-058 tạo replay | |

Chạy song song: level-designer (T-036a, T-036b), tech-lead (T-035 → T-029 → T-049/T-050 phần mạng), narrative-writer (T-056), pixel-artist và sound-designer (T-054, T-055), và **hai** gameplay-programmer theo hai luồng không chung file:
- **(A)** T-038 → T-039 → T-047 → T-048 → T-040 → T-041 → T-042 → T-043.
- **(B)** T-037 → T-045 → T-046 → T-049 (cùng tech-lead, sau T-047) → T-051 (sau T-047) → T-052 (sau T-012 đợt 2) → T-053.
- Luồng B rảnh khi chờ T-047 thì làm T-057 #1 (nhỏ, không chung file).

### 4.3. Rủi ro và điểm dừng

1. **T-012 chưa chạy** (review 14.8; không bàn lại quyết định mở M2 của chủ dự án).
   - Nếu (a) hoặc V1 trượt: dừng M2 theo GDD §13, giữ nguyên code nháp.
   - Nếu V3, V4, V5 trượt: nhịp ngày, tầm nghe hoặc lịch phân khu có thể đổi.
   - **Việc dễ phải làm lại nhất**, xếp theo mức nhạy:
     - Nếu (a) trượt ("làm lại nhịp ngày"): T-038 (lịch, mốc Đợi, phân khu), T-040, T-041, T-042, T-043 (nhịp ngày 27–29), bảng §1.6 và §1.7, T-057.
     - Nếu V3/V4/V5 trượt: T-051, T-052, T-050, T-038 #10 (phân khu).
     - Ít nhạy: T-035, T-036a/b, T-037, T-039, T-044, T-045, T-046, T-047, T-048, T-049, T-054, T-055.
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
7. **Ba tính năng chờ chủ dự án:** xem hạn chót ở §1.3.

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
