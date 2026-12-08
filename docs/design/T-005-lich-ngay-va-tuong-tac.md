# T-005 — Lịch ngày 28, điểm danh, khám 17:00, zone, túi/chỗ giấu, P3/P4/P5, mở khóa & kỹ năng Q

> Người viết: `game-designer` · Ngày: 2026-12-01 · Người làm: `gameplay-programmer` · Người kiểm: `qa-tester`
> Nguồn sự thật: `docs/GDD.md` v1.4 (§3, §4, §5.2–5.6, §6.1, §9, §13) · `docs/levels/m1-k1-k3.md` (§4, §5–§7, §9, §11) · `docs/TECH.md` (§3, §4, §7, §8) · `src/data/*.ts`.
> Nối tiếp: `docs/design/T-004-di-chuyen-va-cham.md` (giữ nguyên toàn bộ hành vi T-004, mở rộng phần chú thích "T-005" trong T-004).
> Ký hiệu tiêu chí: **[TĐ]** = chạy được không cần trình duyệt qua `npm run sim:test` (`src/sim/runSimTests.ts`) và `window.__VNGT_DEBUG__` / `replay()` · **[NG]** = cần người thật nhìn/chơi.

---

## 1. Mục tiêu & phạm vi

T-005 biến bản đồ M1 từ một sân chơi tĩnh thành **một ngày lao tù sống đúng nhịp 28 tháng Chạp**:
- Đồng hồ chạy đúng lịch 7 giai đoạn ngày 28 (`425 s`), nút **Đợi (`T`)** tua tới sự kiện kế tiếp (online đòi đủ người Sẵn sàng), **Điểm danh** (5:30, 17:00) và **Khám người 17:00** (đèn báo 60 s, đồ bọc lá chuối/giấy báo).
- Kích hoạt đầy đủ dữ liệu bản đồ M1 từ T-002: luật **zone** chính xác, **`M1_GUARD_POSTS`** (`facings` + `dwellMs` + **khóe mắt 2 ô** với việc cấm), **`M1_TIMED_GUARDS`**, **`M1_REINFORCEMENTS`**, **`M1_TILE_SCHEDULE`**, **`M1_MASK_CLOCK_WINDOWS`**, cập nhật **`InteractableKind`**.
- **Túi đồ & Chỗ giấu & Vật phẩm:** túi 1–2 ô, đồ nặng, nhặt đồ, trao trực tiếp ≤ 16 px, cất/lấy tại `stash_nam` (4 ô) / `stash_nu` (2 ô), gói/bóc `banh_tet`, đặt `herb_pot`.
- **Tương tác thế giới & Hình phạt:** đẩy thùng `crate_xuong_1`, gợi ý nút `E` cho Chui & tương tác chung, **bắt quả tang `+30` + ngắt việc**, **dẫn về nơi hợp lệ 3 s** khi bị thấy ở nơi cấm (`+40`), chạm **100 → Biệt giam hầm**, **mở khóa** của Út, **kỹ năng `Q`** của 3 nhân vật M1 (và thông báo khóa của Khải), giải **P5 / P3 / P4**, và hàm chuẩn bị **dũa cùn (`file_dull`)** trước khi vào Đêm 30.

### Ngoài phạm vi T-005 (KHÔNG làm ở đây)
- **T-006:** W3 gõ tường (bàn gõ 12 từ, `knock_nam`, `knock_ham`), cảnh Trò chuyện kịch bản, cảnh riêng Hai Lò 17:30, Hội ý H3 rút gọn (Cai Hứa, hàng 13 người), bộ đếm báo cáo 20 s & thanh Nghe lỏm `eavesdropMeter` & manh mối đầy đủ của Tư Kéo, **trao đồ qua song sắt** (`M1_BAR_HANDOFFS`, C1). *(T-005 chỉ ghi nhận `seenContrabandToday` khi Tư Kéo thấy đồ cấm/việc cấm để phục vụ điều kiện (b) của Khám 17:00, và cho nhặt/đọc sơ bộ `bat_manh_moi`.)*
- **T-007:** Đêm 30 rút gọn `night30_m1` (lính đêm M1, pháo che, dũa song, nhấc song, qua cửa sổ, bắt khi chạm, "Sự thật" mini, nối âm thanh).
- **T-010:** `MicMeter` bậc B, trần an toàn `Leff` & đếm tường, đèn dầu 4 trạng thái (`safeRaw`/`safeShown`), luật nói lúc phải im (điểm danh, khám, H3), "Tản ra!", hồi 20 s Đi xem do giọng, hồi 8 s quay mặt vì giọng, chữ thì thầm, ping.

---

## 2. Lịch ngày 28, nút Đợi (`T`), Điểm danh & Khám 17:00

### 2.1. Dòng thời gian ngày 28 (`src/data/schedule.ts` → `DAY_SCHEDULE`)
M1 là lát cắt Ngày 28 Tết nên **không có giai đoạn `night` ngày 28**; hết `evening` (21:00) sẽ chuyển sang `night30_m1` (tổng thời gian ban ngày 28 = **425 s thực**; bản đầy đủ có thêm `night` 60 s = 485 s).

| Giai đoạn (`PhaseId`) | Giờ truyện (`clockMinutes`) | Thời gian thực | `secPerHour` | `mustBeSilent` | Khu hợp lệ mặc định |
|---|---|---|---|---|---|
| `rollcall_morning` | 5:30–6:00 (`330–360`) | 4 s | 8 | `true` | `san_trong` |
| `work_morning` | 6:00–11:00 (`360–660`) | 140 s | 28 | `false` | Khu phân công + ngoại lệ §3 |
| `meal` | 11:00–12:00 (`660–720`) | 45 s | 45 | `false` | `nha_an`, `san_trong` |
| `work_afternoon` | 12:00–17:00 (`720–1020`) | 140 s | 28 | `false` | Khu phân công (12:00–14:00 giờ búa) |
| `rollcall_afternoon` | 17:00–17:30 (`1020–1050`) | 6 s | 12 | `true` | `san_trong` |
| `bath` | 17:30–18:30 (`1050–1110`) | 26 s | 26 | `false` | `san_trong` |
| `evening` | 18:30–21:00 (`1110–1260`) | 64 s | 25.6 | `false` | Buồng của mình (H3 19:00 thuộc T-006) |

- **Báo trước kẻng điểm danh (`ROLLCALL_RULES.warnLeadSec = 15`, đặt ở `schedule.ts`):**
  - Trong **15 s thực cuối** trước `rollcall_afternoon` (tức `work_afternoon` có `remainingRealSec <= 15`, từ giây 125 đến 140):
    - HUD đồng hồ hiện đếm ngược 15 s + mũi tên chỉ hướng về `san_trong` (`M1_ROLLCALL_LINE`) + dòng `"Điểm danh — im lặng"`.
    - Phát tiếng kẻng báo trước một lần khi bước vào ngưỡng 15 s (nếu asset `sfx-gong` có sẵn).

### 2.2. Nút Đợi đến sự kiện sau (`T`, lệnh `skip_phase`)
- **Bảng mốc dừng của ngày 28 M1 (`M1_WAIT_STOPS` trong `schedule.ts`, tính bằng `clockMinutes`):**
  `[360, 540, 600, 660, 720, 840, 1020, 1050, 1110, 1140, 1200, 1260]`
  - `360` (6:00 lao động sáng) · `540` (9:00 buổi thăm) · `600` (10:00 VP trống / Hai Lò hành lang VP) · `660` (11:00 giờ cơm) · `720` (12:00 giờ búa / lao động chiều) · `840` (14:00 hết giờ búa) · `1020` (17:00 điểm danh + khám) · `1050` (17:30 tắm giặt) · `1110` (18:30 tối trong buồng) · `1140` (19:00 H3) · `1200` (20:00 W3) · `1260` (21:00 hết ngày 28 → sang đêm M1).
- **Cách tính điểm tua khi lệnh `skip_phase` thực thi:**
  1. Tìm mốc nhỏ nhất `nextStop` trong `M1_WAIT_STOPS` thỏa `nextStop > Math.floor(state.clockMinutes + 1e-4)`.
  2. **Không bao giờ tua qua điểm danh hoặc đổi giai đoạn mà không xử lý chuyển giai đoạn:** nếu `nextStop` thuộc giai đoạn sau (hoặc bằng `phaseDef.endMinutes`), chỉ tua tới **đúng đầu giai đoạn kế tiếp** (`phaseDef.endMinutes`, gọi `onEnterPhase`) chứ không nhảy xuyên qua `rollcall_afternoon`.
  3. Nếu `nextStop < phaseDef.endMinutes` (mốc giữa giai đoạn, vd 6:30 → 9:00 = `540`): cập nhật `state.clockMinutes = nextStop`, tính lại `state.phaseElapsedMs` tương ứng tỉ lệ `(nextStop - startMinutes) / (endMinutes - startMinutes) * durationRealSec * 1000`, rồi đồng bộ ngay `M1_TIMED_GUARDS`, `M1_TILE_SCHEDULE`, `M1_MASK_CLOCK_WINDOWS`, và dịch chuyển AI `schedule` tới vị trí tương ứng của mốc mới.
  4. **Bảo vệ Chui / Đang bận:** nếu có nhân vật đang `crawl !== null`, lệnh `skip_phase` chờ hoặc từ chối nhẹ (`"Đang chui, chưa đợi được."`, không tua cắt ngang Chui — khớp T-004 §4). Nếu nhân vật đang `busyActionId` (không phải Chui) → hủy `busyActionId` (giữ tiến độ cộng dồn nếu có).
- **Chơi đơn vs Online:**
  - `state.mode === 'solo'`: bấm `T` tua ngay.
  - `state.mode === 'online'`: bấm `T` bật/tắt `player.ready` (mặc định đặt `true`; bấm lần nữa trước khi đủ người thì hủy về `false`). HUD góc trên phải hiện danh sách người chơi chưa `ready`. Khi **mọi** `PlayerSlot` trong `state.players` đều `ready === true` → thực thi tua ngay và đặt lại `ready = false` cho tất cả. (Nhân vật AI không có `PlayerSlot`, coi như luôn sẵn sàng.)

### 2.3. Điểm danh (5:30 & 17:00)
Kiểm tra **một lần duy nhất** ngay khi bước vào `rollcall_morning` (tick đầu ván đã đứng sẵn ở `M1_ROLLCALL_LINE`, nên thực tế kiểm chủ yếu ở `rollcall_afternoon` 17:00 hoặc khi nhảy/bỏ qua vào `rollcall_*`):
1. **Nhân vật `inCellar === true`:** đang ở hầm biệt giam → miễn kiểm điểm danh (không phạt vắng).
2. **Nhân vật `aiMode === 'schedule'` (không có người cầm):** AI tự đi theo đường ray lịch tới ô được phân trong `M1_ROLLCALL_LINE` (cụ thể các ô `actorSpawns`: Tí `(24,11)`, Hai Lò `(26,11)`, Khải `(28,11)`, Út `(30,11)`). Khi tới giai đoạn điểm danh, nếu AI `schedule` chưa kịp bước tới nơi → đặt ngay vào ô điểm danh của mình và **luôn tính có mặt** (GDD §5.9.7: AI `schedule` không bao giờ tăng Nghi ngờ).
3. **Nhân vật có người cầm, AI `wait`, hoặc AI `follow`:** kiểm tra `getActorZone(state, actor.x, actor.y, actor.id, state.phase).kind`:
   - Nếu `'valid'` (tức đang ở trong `san_trong`) → **Có mặt** (không phạt).
   - Nếu `'suspicious'` hoặc `'forbidden'` → **Vắng điểm danh**:
     - `actor.suspicion = Math.min(SUSPICION.max, actor.suspicion + SUSPICION.absentRollcall)` (`+50`).
     - Gọi `increaseCanhGiac(state, 1, actor.id, 'Vắng điểm danh')` (tăng `canhGiac` thêm 1, kẹp 2; kích hoạt `M1_REINFORCEMENTS`).
     - Log `rollcall`: `"[Tên] vắng điểm danh (+50 Nghi ngờ, Cảnh giác +1)."`
     - Nếu `actor.suspicion >= SUSPICION.cellarAt` (`100`) → đưa vào **Biệt giam hầm** (§5.5).
     - Nếu chưa chạm 100 và đang ở nơi cấm/ngoài sân → giữ nguyên hay giải ra sân? Đưa ngay tới hàng điểm danh ở `san_trong` (hoặc giữ ở sân trong) để không bị phạt chồng thêm lỗi đứng nơi cấm ngay trong 6 s điểm danh.

### 2.4. Khám người 17:00 (`SEARCH_RULES` trong `suspicion.ts`)
- **Hằng số (`SEARCH_RULES`, `src/data/suspicion.ts`):**
  - `warnBeforeSec: 60` (đèn khám hiện 60 s thực trước 17:00, tức khi `phase === 'work_afternoon'` và `durationRealSec - phaseElapsedMs / 1000 <= 60`).
  - `minSuspicionToSearch: 30`.
- **Xác định danh sách đối tượng sẽ bị khám (`getSearchTargets(state)`):**
  Một nhân vật `a` thuộc danh sách bị khám nếu `!a.inCellar` và thỏa **ít nhất một** trong hai điều kiện (GDD §5.3):
  - **(a)** `a.suspicion >= SEARCH_RULES.minSuspicionToSearch` (`30`) **và** `a.suspicion === maxSuspicion` (trong số các nhân vật chính `!inCellar`; nếu nhiều người hòa ở mức cao nhất ≥ 30 thì chọn **tất cả** người hòa).
  - **(b)** `a.flaggedForSearchToday === true` (bị kẻ chỉ điểm `chiDiemId` thấy mang/trao/cất đồ cấm hoặc làm việc cấm trong ngày 28 trước 17:00).
- **Đèn khám (60 s trước 17:00):**
  - Tính lại mỗi tick trong 60 s cuối của `work_afternoon` (và giữ hiện trong `rollcall_afternoon`). Nhân vật thỏa `getSearchTargets(state)` có cờ suy ra/đọc được `searchLampActive = true` để `WorldScene` vẽ biểu tượng đèn khám trên đầu (phía trên thanh Nghi ngờ).
- **Thực thi Khám lúc 17:00 (trong `rollcall_afternoon`, chạy ngay sau kiểm điểm danh):**
  - *Thứ tự xét:* tính `getSearchTargets(state)` dựa trên `suspicion` hiện có (đã gồm `+50` nếu vừa vắng điểm danh), bỏ qua người vừa bị đưa vào hầm ở bước điểm danh (vì vào hầm đã bị thu túi).
  - Với mỗi nhân vật bị khám:
    1. Lọc `actor.bag` cùng `actor.bagPayloads`:
       - Món có `ITEMS[itemId].contraband === true` → **Tịch thu** (xóa khỏi `bag` và `bagPayloads`).
       - Món có `ITEMS[itemId].contraband === false` (gồm `wax`, `scrap_iron`, `paper`, `clothesline`, `whetstone`, `herb_pot`, và **`banh_tet`** kể cả khi bên trong `banh_tet` đang giấu `file` / `wax_mold` / `workshop_key` / `p5_note`) → **Giữ nguyên** (qua được khám người).
       - `storyItems` → **Giữ nguyên** (khâu trong gấu áo).
    2. Nếu có **≥ 1** món bị tịch thu:
       - `actor.suspicion = Math.min(SUSPICION.max, actor.suspicion + SUSPICION.searchFound)` (`+30`, chỉ cộng 1 lần cho đợt khám này dù thu 1 hay 2 món).
       - Ghi log & thông báo: `"Khám người 17:00: tịch thu [tên các món] của [Tên] (+30 Nghi ngờ)."`
       - Nếu `actor.suspicion >= SUSPICION.cellarAt` (`100`) → đưa vào **Biệt giam hầm**.
    3. Nếu bị khám nhưng không có đồ cấm lộ (túi trống, hoặc đồ cấm nằm trong `banh_tet`, hoặc đã cất vào `stash_nam`/`stash_nu`): thông báo `"Khám người 17:00: [Tên] sạch sẽ."`, `+0`.
- **Luật hiển thị bọc lá chuối / giấy báo (GDD §1.2, §5.4, §9):**
  - Mọi món có `ITEMS[id].contraband === true` khi nằm trong **Túi** (góc dưới phải `UiScene`) hoặc **Chỗ giấu** đều vẽ với sprite/khung **bọc lá chuối / giấy báo** (không dùng viền đỏ). Người chơi phân biệt đồ bị bọc bằng lớp bọc này (chỉ cần biết nó sẽ bị tịch thu nếu lộ khi khám). `banh_tet` dùng icon bánh tét bình thường (che được đồ cấm bên trong).

---

## 3. Luật Zone chính xác (`sim/stealth.ts` → `getActorZone`)

Khớp 100% `docs/levels/m1-k1-k3.md` §4 & §11.7 và `GDD.md` §5.2.1.

### 3.1. Khu lao động hiệu lực (`getEffectiveLaborZones(state, actorId)`)
- **Chế độ `solo` hoặc `online` khác 2 người (`Object.keys(state.players).length !== 2`):**
  - Khu được phân = `[DAY28_LABOR_ZONES[actorId].morning]` (buổi sáng) hoặc `[DAY28_LABOR_ZONES[actorId].afternoon]` (buổi chiều).
- **Chế độ `online` đúng 2 người (`state.mode === 'online' && Object.keys(state.players).length === 2`):**
  - Hai nhân vật ban đầu do 2 người chơi cầm (`originalOwner[id] !== null`) dùng **khu chung cả hai buổi**, chọn theo thứ tự ưu tiên:
    `LABOR_PRIORITY = ['xuong', 'bep', 'san_trong', 'hanh_lang_vp']` (đặt trong `schedule.ts`).
  - Lấy khu đầu tiên trong `LABOR_PRIORITY` xuất hiện trong khu gốc (sáng hoặc chiều) của hai nhân vật đó. Với M1 (`ti_sao` + `ut_ren`), khu chung = `'xuong'` cho cả hai buổi!
  - **Khu gốc vẫn hợp lệ** (GDD §5.2.1 & `m1-k1-k3.md` §4): danh sách khu hợp lệ của mỗi người trong hai người này là `[khu_chung, khu_gốc_của_buổi]`. (Do đó Tí online sáng hợp lệ ở cả `xuong` và `san_trong`; chiều hợp lệ ở `xuong`.)

### 3.2. Bảng quyết định `getActorZone(state, x, y, actorId, phase)`
1. Tìm `matched = findZoneAtPx(level, x, y)`. Không khớp → `{ zoneName: level.defaultZone.name, kind: 'valid' }` (trên bản đồ M1 mọi ô đi được đều thuộc ít nhất 1 zone).
2. Nếu `matched.alwaysForbidden === true` (`van_phong`, `kho_xuong`, `mai_thap`) → `'forbidden'`.
3. Nếu `actor?.inCellar && matched.id === 'ham'` → `'valid'` (đang bị giam trong hầm, không phạt thêm lỗi đứng trong hầm).
4. Theo `phase`:
   - **`rollcall_morning` / `rollcall_afternoon`:**
     - `matched.id === 'san_trong'` → `'valid'`.
     - Còn lại → `'suspicious'`.
   - **`work_morning` (6:00–11:00):**
     - Nếu `matched.id` thuộc `getEffectiveLaborZones(state, actorId, 'morning')` → `'valid'`.
     - **Ngoại lệ Hai Lò 10:00–11:00:** nếu `actorId === 'hai_lo' && matched.id === 'hanh_lang_vp' && state.clockMinutes >= 600 && state.clockMinutes < 660` → `'valid'` (ngoài khung 10:00–11:00 → `'suspicious'`).
     - **Ngoại lệ Phòng thăm 9:00–10:00 (`phong_tham`):**
       - Trong khung `state.clockMinutes >= 540 && state.clockMinutes < 600`: kiểm tra `state.visitRoom[actorId]`:
         - Nếu đang ở lượt thăm hợp lệ (`active === true && elapsedMs <= VISIT_ROOM.maxDurationMs` tức `15000 ms`) → `'valid'`.
         - Nếu đã dùng lượt (`used === true`) hoặc vượt quá `15000 ms` → `'suspicious'`.
       - Ngoài khung 9:00–10:00 → `'suspicious'`.
     - Còn lại → `'suspicious'`.
   - **`work_afternoon` (12:00–17:00):**
     - Nếu `matched.id` thuộc `getEffectiveLaborZones(state, actorId, 'afternoon')` → `'valid'`.
     - Còn lại (gồm `phong_tham`, `hanh_lang_vp` của Hai Lò, v.v.) → `'suspicious'`.
   - **`meal` (11:00–12:00):**
     - `matched.id === 'nha_an' || matched.id === 'san_trong'` → `'valid'`; còn lại → `'suspicious'`.
   - **`bath` (17:30–18:30):**
     - `matched.id === 'san_trong'` → `'valid'`; còn lại → `'suspicious'`.
   - **`evening` (18:30–21:00):**
     - Hook cho T-006: nếu `state.h3Active === true && matched.id === 'san_trong'` → `'valid'`.
     - `ownDorm = actorId === 'ut_ren' ? 'buong_nu' : 'buong_nam'`; `otherDorm = actorId === 'ut_ren' ? 'buong_nam' : 'buong_nu'`.
     - `matched.id === ownDorm` → `'valid'`; `matched.id === otherDorm` → `'forbidden'`; còn lại → `'suspicious'`.
   - **`night` / `night30_m1`:**
     - `matched.id === ownDorm` → `'valid'`; còn lại → `'forbidden'`.

### 3.3. Luật đếm 15 s Phòng thăm (`VISIT_ROOM = { fromMinutes: 540, toMinutes: 600, maxDurationMs: 15000 }`)
Lưu trên `GameState`: `visitRoom: Record<ActorId, { used: boolean; active: boolean; elapsedMs: number }>`.
Mỗi tick trong `work_morning`:
- Với mỗi `actor`: tìm `zone = findZoneAtPx(level, actor.x, actor.y)?.id`.
- Nếu `clockMinutes >= 540 && clockMinutes < 600` và `zone === 'phong_tham'`:
  - Nếu `!v.used && !v.active`: bật `v.active = true`, `v.elapsedMs = 0`.
  - Nếu `v.active`: `v.elapsedMs += dtMs`. Nếu `v.elapsedMs >= 15000`: đặt `v.active = false; v.used = true` (từ tick kế tiếp ở trong `phong_tham` trở thành `'suspicious'`).
- Nếu `zone !== 'phong_tham'` hoặc `clockMinutes >= 600`:
  - Nếu `v.active`: đặt `v.active = false; v.used = true` (rời phòng thăm là hết lượt duy nhất, quay lại lần 2 bị `'suspicious'`).

---

## 4. Kích hoạt dữ liệu bản đồ M1 từ T-002

### 4.1. `M1_GUARD_POSTS` (tách rạch ròi T-005 vs T-010)
- Thêm trường `postOrigin: Vec2` vào `EnemyState` (khởi tạo bằng vị trí `spawn.at` trong `tileCenterPx`), giữ `guardPoint: Vec2` là điểm canh thực:
  - Nếu `state.isM1 && M1_GUARD_POSTS[spawn.uid]` tồn tại:
    - `guardPoint = tileCenterPx(M1_GUARD_POSTS[spawn.uid].guardPoint)`
    - `postAngles = [...M1_GUARD_POSTS[spawn.uid].facings]`
    - `postDwellMs = M1_GUARD_POSTS[spawn.uid].dwellMs` (thêm trường `postDwellMs?: number` vào `EnemyState`, fallback `GUARD_POST.turnIntervalMs`).
  - Sửa `stealth.ts`:
    - `startInvestigate`: với `guard_post`, `origin = enemy.postOrigin` (kẹp khoảng cách rời chỗ tối đa `NOISE_REACT.postMaxLeaveTiles = 6` ô tính từ chỗ đứng canh).
    - `finishReturn`: với `guard_post`, đưa về `enemy.postOrigin` (không phải `guardPoint`, tránh lỗi `g_k3_vp` chạy tới đứng ở `(63,9)` thay vì góc `(65,14)`!).
- **Khóe mắt gác đứng (`react.peripheralTiles = 2` quanh `guardPoint`):**
  - **Phần thuộc T-005 (cài đặt ngay):**
    - Nếu `enemy.kind === 'guard_post'` và đang ở chỗ đứng (`alertState !== 'investigate' && !enemy.returning`, tức gác chưa rời chỗ):
      - Với mỗi nhân vật đang làm **việc cấm đang diễn ra** (`isDoingForbiddenAction(state, actor)`):
      - Nếu khoảng cách `Math.hypot(actor.x - enemy.guardPoint.x, actor.y - enemy.guardPoint.y) <= SUSPICION.peripheralTiles * TILE` (`2 * 16 = 32 px`) **và** `hasLineOfSight(state, enemy.x, enemy.y, actor.x, actor.y) === true` (tường, thùng, hơi nồi nước lá vẫn chặn!):
        - Tính là thấy bằng khóe mắt **bất kể `enemy.angleDeg`**, dùng ngưỡng nửa gần `SUSPICION.vision.nearMs` (`300 ms`)!
        - Đủ `300 ms` → kích hoạt **Bắt quả tang** (`+30` + ngắt việc, §6.2).
    - **Hiển thị trong `WorldScene`:** vẽ vòng chấm tròn bán kính `2 ô` quanh mỗi `guardPoint` của gác đứng đang có mặt (chuyển nét đứt mờ nếu gác đang rời chỗ hoặc đường nhìn từ `enemy` tới `guardPoint` đang bị hơi nồi / thùng chặn).
  - **Phần thuộc T-010 (KHÔNG cài trong T-005):** quay mặt vì giọng, hồi 8000 ms `postTurnCooldownMs`, không rời chỗ vì giọng `postInvestigatesVoice`, câu quát `"Im!"`.

### 4.2. `M1_TIMED_GUARDS`
- Trong `stepSimulation` (hoặc hàm `syncScheduledWorld(state)` chạy mỗi tick và sau khi đổi giờ/`T`/debug `set_clock`):
  - Duyệt `M1_TIMED_GUARDS` (khi `state.isM1` và `state.phase !== 'night30_m1'`):
    - Nếu `state.clockMinutes >= entry.fromMinutes && state.clockMinutes < entry.toMinutes`: nếu chưa có `enemy` có `uid === entry.spawn.uid` trong `state.enemies` → sinh mới (áp dụng cả `M1_GUARD_POSTS[uid]`).
    - Ngược lại (`clockMinutes < fromMinutes || clockMinutes >= toMinutes`): xóa khỏi `state.enemies`.
  - `WorldScene`: đồng bộ `enemyVisuals` mỗi khung theo `state.enemies` (tạo sprite/nón cho lính mới xuất hiện, hủy sprite/nón của lính đã rời đi — không còn giả định danh sách lính cố định từ `create()`!).

### 4.3. `M1_REINFORCEMENTS`
- Thêm vào `GameState`: `pendingReinforcements: Array<{ tier: 'T1' | 'T2'; remainingMs: number }>` (mặc định `[]`).
- Hàm `increaseCanhGiac(state, delta, causeActorId, reason)`:
  - Tăng `state.canhGiac = Math.min(2, state.canhGiac + delta)`.
  - Nếu đạt `1` (hoặc `2`) mà `'reinforce_t1'` chưa có trong `state.enemies` và chưa có trong `pendingReinforcements` → đẩy `{ tier: 'T1', remainingMs: SUSPICION.reinforceDelayMs }` (`5000 ms`).
  - Nếu đạt `2` mà `'reinforce_t2'` chưa có → đẩy `{ tier: 'T2', remainingMs: SUSPICION.reinforceDelayMs }` (`5000 ms`).
  - Phát thông báo riêng theo GDD §5.3 (`causeActorId !== null` → máy người cầm thấy `"Bạn vừa làm Cảnh giác +1: [lý do]"`, máy khác `"Cảnh giác lên [n]"`).
- Mỗi tick trong `stepSimulation`:
  - Giảm `remainingMs -= TICK_MS` cho từng phần tử trong `pendingReinforcements`.
  - Khi `remainingMs <= 0`: tìm bản ghi khớp `{ tier, phase: state.phase }` trong `M1_REINFORCEMENTS`.
    - Nếu có (giai đoạn hiện tại có tuyến cho tier này): sinh `EnemyState` với `uid = tier === 'T1' ? 'reinforce_t1' : 'reinforce_t2'`, `kind = 'guard_patrol'`, vị trí `tileCenterPx(def.entry)`, `patrolId = def.routeId`. Xóa khỏi `pendingReinforcements`.
    - Nếu đang ở giai đoạn điểm danh (`rollcall_morning`/`rollcall_afternoon` không có tuyến trong `M1_REINFORCEMENTS`): giữ `remainingMs = 0` và tự động sinh ngay khi chuyển sang giai đoạn kế tiếp có tuyến!
- **Khi chuyển sang giai đoạn mới (`onEnterPhase`):**
  - Với `reinforce_t1`, `reinforce_t2` đang có mặt (nếu chưa tới `night30_m1`):
    - Tìm `{ tier, phase: nextPhase }` trong `M1_REINFORCEMENTS`:
      - Nếu có: đặt `patrolId = def.routeId`, `waypointIndex = 0`, đưa tới `tileCenterPx(def.entry)` (hoặc điểm đầu tuyến), hủy `investigate`/`returning`, reset `sight`.
      - Nếu không có (điểm danh): tạm xóa khỏi `state.enemies` trong lúc điểm danh và đưa lại vào `pendingReinforcements` với `remainingMs: 0` để vào ngay ở `entry` đầu giai đoạn kế (nếu `canhGiac >= tierNum`).
  - Nếu `canhGiac` giảm (ví dụ `0` ở đầu ngày mới bản đầy đủ): xóa `reinforce_t1`/`t2` khỏi `state.enemies` và `pendingReinforcements`.

### 4.4. `M1_TILE_SCHEDULE`
- Mỗi lần `syncScheduledWorld(state)` chạy (mỗi tick ban ngày M1):
  - Duyệt `M1_TILE_SCHEDULE`:
    - Nếu `state.clockMinutes >= s.fromMinutes && state.clockMinutes < s.toMinutes`:
      - Ngoại lệ cho T-006: nếu `state.h3Active === true` và `(s.at.x, s.at.y)` là `(9,13)` hoặc `(9,16)` → đặt `'I'` (mở lại cửa buồng cho H3).
      - Ngược lại, nếu chưa bị Út mở khóa bằng tay trong ngày hôm đó (`!state.unlockedScheduleTiles[`${s.at.x},${s.at.y}`]`) → gán `state.tileOverrides[`${s.at.x},${s.at.y}`] = s.tile`.
    - Ngoài khung `[fromMinutes, toMinutes)`: xóa key khỏi `tileOverrides` (trả về ô gốc trong `GRID`) và xóa cờ `unlockedScheduleTiles` tương ứng nếu hết khung giờ khóa.
  - `WorldScene` phải đọc `tileCharAt(level, state, tx, ty)` (hoặc cập nhật lại frame của tile sprite khi `state.tileOverrides` thay đổi!) thay vì vẽ `level.grid` tĩnh một lần ở `create()`!

### 4.5. `M1_MASK_CLOCK_WINDOWS`, Lò rèn khi Út rèn & Nhà ăn kẹp zone `nha_an`
- Hàm thuần chung `isSoundMaskActive(state, mask)`:
  1. Nếu `state.isM1 && mask.id === 'mask_forge'`:
     - Bật nếu Út đang rèn (`isActorForging(state.actors.ut_ren)`) **HOẶC** `clockMinutes` nằm trong bất kỳ cửa sổ nào của `M1_MASK_CLOCK_WINDOWS['mask_forge']` (`12:00–14:00`).
     - Chú ý: **không** bật ngoài 12:00–14:00 chỉ vì `phase === 'work_afternoon'` (sửa lỗi hiện tại của `activePhases`!).
  2. Nếu `state.isM1 && M1_MASK_CLOCK_WINDOWS[mask.id]`: bật khi `clockMinutes` nằm trong `[fromMinutes, toMinutes)`.
  3. Ngược lại: theo `mask.activePhases.includes(state.phase)`.
- Hàm `getMaskReductionAt(state, x, y)`:
  - Duyệt `level.soundMasks`: bỏ qua nếu `!isSoundMaskActive(state, mask)`.
  - Kiểm tra bán kính hình tròn `hypot(x - c.x, y - c.y) <= mask.radiusTiles * TILE`.
  - **Kẹp zone cho `mask_dining`:** nếu `mask.id === 'mask_dining'`, yêu cầu thêm `findZoneAtPx(level, x, y)?.id === 'nha_an'`! Nhờ đó cột sân `x39` và 3 hàng xưởng `y12–14` **không** được hưởng `che −1` của nhà ăn.
- `WorldScene`: dùng cùng `isSoundMaskActive(state, mask)` để vẽ viền động vùng che (`mask_dining` có thể vẽ khung chữ nhật zone `nha_an` hoặc giao hình tròn với `nha_an`).

### 4.6. Cập nhật `InteractableKind` & `LEVEL_M1.interactables`
- Mở rộng `InteractableKind` trong `src/sim/level.ts`:
  ```ts
  export type InteractableKind =
    | 'stash'
    | 'knock'
    | 'forge'
    | 'scrap'
    | 'kitchen'
    | 'vp_cabinet'
    | 'vent'
    | 'bars'
    | 'crate'
    | 'clue'          // mới (M1): bat_manh_moi (46,18)
    | 'secret_scrap'  // mới (M1): bi_mat_san_sau (2,1)
    | 'lore'          // mới (M1): ca_khac_w1 (11,12)
    | 'hint_spot'     // mới (M1): nong_nuoc_la_goi_y (64,12)
    | 'clinic_door';  // mới (M1): cua_tram_xa (66,13) - báo đóng ở M1
  ```
- Thêm vào `LEVEL_M1.interactables` trong `src/data/levelsM1.ts`:
  - `{ id: 'bat_manh_moi', label: 'Bát cơm có mảnh giấy', at: { x: 46, y: 18 }, kind: 'clue' }`
  - `{ id: 'bi_mat_san_sau', label: 'Bó sắt vụn dưới rêu', at: { x: 2, y: 1 }, kind: 'secret_scrap' }`
  - `{ id: 'nong_nuoc_la_goi_y', label: 'Chỗ đặt nồi nước lá (P3)', at: { x: 64, y: 12 }, kind: 'hint_spot' }`
  - `{ id: 'ca_khac_w1', label: 'Hình cá khắc trên tường', at: { x: 11, y: 12 }, kind: 'lore' }`
  - `{ id: 'cua_tram_xa', label: 'Cửa trạm xá (đóng)', at: { x: 66, y: 13 }, kind: 'clinic_door' }`
- **Lưu ý dữ liệu vật phẩm bí mật sân sau:** `bi_mat_san_sau` cho `+1 scrap_iron` dự phòng vào túi Tí (chỉ 1 lần mỗi ván, chỉ nhặt khi không có chướng ngại; `ITEMS.scrap_iron` đã có sẵn nên không cần thêm ItemId mới).

---

## 5. Túi đồ, Chỗ giấu, Vật phẩm & Gói đồ cấm

### 5.1. Sức chứa & Đồ nặng
- `CHARACTERS[id].bagCapacity`: Tí = **1 ô**, Hai Lò / Khải / Út = **2 ô**.
- `ITEMS[id].heavy === true` (`whetstone`, `grapple`, `herb_pot`):
  - Nếu `CHARACTERS[actor.id].canCarryHeavy === false` (Tí): không thể nhặt, nhận trao, hay lấy từ chỗ giấu. Hiện bong bóng `"Nặng quá, không mang nổi."` (`2000 ms`).
- **Vật cốt truyện (`ActorState.storyItems`):** không chiếm ô túi, không bị khám thu lúc 17:00 hay vào hầm; đầu M1 `ti_sao` có `['letter_blank']`, `hai_lo` có `['p5_note']` (cần thêm `'p5_note'` vào union `StoryItemId` trong `src/sim/types.ts`).
- **Nội dung bên trong `banh_tet` (thuần JSON):**
  - Để giữ nguyên `actor.bag: ItemId[]` và `state.stashes.buong_nam / buong_nu: ItemId[]`, thêm mảng song song cùng độ dài:
    - `ActorState.bagPayloads: Array<ItemId | 'p5_note' | null>`
    - `GameState.stashPayloads: { buong_nam: Array<ItemId | 'p5_note' | null>; buong_nu: Array<ItemId | 'p5_note' | null> }`
  - Mọi thao tác thêm/bớt/di chuyển phần tử `i` ở `bag` hoặc `stashes` phải cập nhật đồng thời phần tử `i` ở `*Payloads`. Với đồ không phải `banh_tet`, payload luôn là `null`.

### 5.2. Hằng số thời gian hành động (`INTERACT_RULES` trong `src/data/items.ts`)
Theo GDD §4.2:
- `interactRadiusPx: 22` (tâm hitbox nhân vật tới tâm ô tương tác, khớp `WorldScene.ts`)
- `pickupMs: 500` (nhặt `scrap_iron`, `wax`, `bi_mat_san_sau`)
- `giveDirectRangePx: 16` · `giveDirectMs: 1000` (trao đồ trực tiếp)
- `stashMs: 1500` (cất/lấy tại chỗ giấu)
- `unwrapBanhTetMs: 2000` (bóc bánh tét)
- `placeHerbPotMs: 1000` (đặt nồi nước lá)
- `cookMs: 20000` (`banh_tet` tối đa 2/ngày, `herb_pot` tối đa 1/ngày)
- `unlockNormalMs: 4000` · `unlockIronMs: 8000` (mở khóa cộng dồn)
- `pushCrateSpeedPx: 32` (đẩy thùng Hai Lò)
- `clueReadMs: 1000` (đọc bát manh mối ở giờ cơm)

### 5.3. Nhặt đồ
- **`kho_bep_ke` `(64,17)`:** lấy `wax` (giới hạn `1/ngày`; lưu `dailyPickups.kho_bep_ke = true`). Ngoài giờ cơm/tắm vẫn tới lấy được nếu không bị bắt, nhưng ban ngày chỉ Hai Lò hợp lệ ở `bep`.
- **`scrap_pile` `(42,13)`:** lấy `scrap_iron` (giới hạn `1/ngày`; `dailyPickups.scrap_pile = true`).
- **`bi_mat_san_sau` `(2,1)`:** lấy `scrap_iron` dự phòng (giới hạn `1 lần/ván`; `pickedUpOnce.bi_mat_san_sau = true`). Chỉ Tí tới được bằng cách chui `vent_nam` `(9,5)` ra `san_sau`.
- Điều kiện: `actor.bag.length < cfg.bagCapacity`, không `heavy` nếu `!cfg.canCarryHeavy`, giữ `E` đủ `500 ms`. Nhặt đồ cơ bản (`wax`, `scrap_iron`) **không** phải việc cấm (`N0`).

### 5.4. Trao đồ trực tiếp (`≤ 16 px`, `1000 ms`)
- **Điều kiện:** hai nhân vật (gồm nhân vật chính hoặc AI còn tự do, `!inCellar && !caughtNight30`) có khoảng cách tâm–tâm `≤ 16 px` (`giveDirectRangePx`).
- **Cách kích hoạt (không xung đột phím `Q` kỹ năng):**
  - **Trong HUD / Bảng túi (`UiScene`):** khi có đồng đội đứng trong `16 px`, dưới ô túi hiện nút/gợi ý chọn món `[Nhấp vào ô túi / phím tắt ngữ cảnh]` (hoặc khi đứng cạnh đồng đội và **không** đứng trong 22 px của điểm tương tác thế giới tĩnh nào, giữ `E` sẽ mở/thực hiện trao món đang chọn / món đầu tiên). Gửi lệnh `Command` `give_item { targetActorId, bagIndex?, storyItemId? }` qua `SimSession.enqueue()`.
- **Thời gian & Di chuyển:** tạo hành động có thời gian `busyActionId = 'give_item'` (`1000 ms`). Trong 1000 ms, nếu hai bên rời nhau `> 20 px` hoặc người trao bị bắt quả tang → hủy (đồ vẫn ở người trao). Hoàn thành 1000 ms → chuyển món (kèm payload nếu là `banh_tet`) vào túi / `storyItems` người nhận.
- **Ràng buộc:**
  - Người nhận đầy túi (`target.bag.length >= CHARACTERS[target.id].bagCapacity`) → từ chối, `"Túi đầy."`.
  - Đồ `heavy` trao cho `ti_sao` → từ chối, `"Nặng quá, không mang nổi."`.
  - **Bắt quả tang:** nếu `ITEMS[itemId].contraband === true` (không tính `banh_tet` hay `storyItems`), hành động này là **việc cấm (`give_contraband`)** → phát metric `forbidden_action_start`, bị lính thấy → `+30` + ngắt việc! (Kẻ chỉ điểm thấy → `flaggedForSearchToday = true`.)

### 5.5. Cất / Lấy tại chỗ giấu (`stash_nam` 4 ô, `stash_nu` 2 ô, `1500 ms`)
- `stash_nam` ở `(6,7)` (`buong_nam`, sức chứa **4 ô**, đầu M1 có `['file']`).
- `stash_nu` ở `(7,23)` (`buong_nu`, sức chứa **2 ô**, đầu M1 `[]`).
- Khi đứng `≤ 22 px` của `stash_nam` / `stash_nu` và bấm/giữ `E` (hoặc chọn thao tác qua overlay nhỏ trong `UiScene` gửi `stash_op`):
  - **Cất:** cần chỗ giấu còn trống (`stash.length < capacity`), mất `1500 ms`.
  - **Lấy:** cần túi nhân vật còn trống và thỏa quy tắc `heavy` của nhân vật, mất `1500 ms`.
- *Lưu ý kẻ chỉ điểm:* nếu hành động cất/lấy liên quan tới đồ có `contraband === true` bị kẻ chỉ điểm thấy → bật `flaggedForSearchToday = true`.

### 5.6. Nấu & Bọc đồ trong `banh_tet` & Bóc `banh_tet`
- **Nấu tại `kitchen_stove` `(57,22)`:** chỉ **Hai Lò** (`actor.id === 'hai_lo'`), giữ/chọn lệnh `kitchen_cook` (mất **20 000 ms**, `noiseLevel = N1` — không phải việc cấm; cần đủ chỗ trống túi `bag.length < 2` trừ khi nấu `banh_tet` bọc chính món đang nằm trong túi Hai Lò):
  - **`herb_pot` (Nồi nước lá):** giới hạn `1/ngày` (`dailyCrafted.herb_pot < 1`), không tốn nguyên liệu, cần 1 ô túi trống (đồ `heavy`).
  - **`banh_tet` (Bánh tét giấu đồ):** giới hạn `2/ngày` (`dailyCrafted.banh_tet < 2`). Khi nấu chọn **0 hoặc 1** món cần giấu (từ `hai_lo.bag` — bất kỳ `ItemId` nào trừ đồ `heavy` và chính `banh_tet` — HOẶC `storyItems` như `'p5_note'`):
    - Nếu chọn giấu `ItemId` từ túi: tiêu hao món đó khỏi túi (giải phóng đúng 1 ô) rồi đặt `banh_tet` kèm payload = `ItemId` vào ô đó.
    - Nếu chọn giấu `'p5_note'`: chuyển `'p5_note'` ra khỏi `storyItems` vào payload của `banh_tet` (cần 1 ô túi trống).
    - Nếu nấu bánh tét rỗng (hoặc bọc sau): payload = `null`.
- **Bóc `banh_tet`:** mọi nhân vật đều bóc được qua lệnh `unwrap_banh_tet` (2000 ms).
  - **Là việc cấm (`unwrap_banh_tet`)**: bị lính thấy khi đang bóc → bắt quả tang `+30` + ngắt (bánh tét chưa bị bóc).
  - Hoàn thành: xóa `banh_tet` khỏi túi, nếu payload là `ItemId` → đặt vào đúng ô túi vừa trống; nếu payload là `'p5_note'` → thêm vào `actor.storyItems`; nếu `null` → túi trống 1 ô.

---

## 6. Đẩy thùng, Chui nâng cấp, Bắt quả tang, Dẫn về 3 s & Biệt giam hầm

### 6.1. Đẩy thùng (`crate_xuong_1`)
- **Ai đẩy được:** chỉ **Hai Lò** (`CHARACTERS.hai_lo.canPushCrate = true`; các nhân vật khác đứng sát thùng bấm `E` hiện `"Chỉ chú Hai Lò đẩy nổi."`).
- **Cách đẩy:**
  1. Hai Lò đứng sát thùng (khoảng cách từ hitbox chân 10×6 tới hộp thùng 16×16 `≤ 4 px` theo 1 trục chính, và `dir` hướng về phía thùng).
  2. Giữ **`E` (`interact`)** và giữ phím hướng đẩy về phía thùng (trục chính `vx` hoặc `vy`, không đẩy chéo).
  3. Trong lúc đẩy: tốc độ Hai Lò và thùng = **`32 px/s`** (`1.6 px/tick`), `noiseLevel = N1` (`1`). **Không** phải việc cấm.
  4. **Kiểm tra va chạm thùng:** trước khi dịch thùng đi bước con `dx, dy`, kiểm tra hộp 16×16 mới của thùng có chạm ô `solid` (gồm tường, song, cửa đóng, ô `V`, ô `_`), thùng khác, hoặc hitbox chân của nhân vật/lính khác hay không. Nếu chặn → thùng và Hai Lò dừng sát mép. (Thùng không bị đẩy qua cửa 1 ô hẹp nếu vướng góc? Cho phép corner-assist nhỏ `2 px` cho thùng hoặc kiểm đúng hộp 16×16 vừa khít ô 16×16 để đẩy qua lối rộng ở xưởng trơn tru.)
  5. Thả `E` hoặc thả phím hướng → thùng nằm yên tại `state.cratePositions['crate_xuong_1']` (trạng thái kéo dài).

### 6.2. Chui ô thoáng nâng cấp & Gợi ý nút `E` chung
- Giữ nguyên cơ chế Chui T-004 (`tryStartCrawl`, `updateCrawl`, `C1`–`C6`).
- **Nâng cấp trong T-005:**
  - **Gợi ý nút `E` trên thế giới (`WorldScene` / `UiScene`):** khi nhân vật đang cầm đứng gần điểm tương tác hợp lệ (`≤ 22 px` hoặc cạnh ô `V` thỏa điều kiện Chui của Tí), hiện nhãn ngắn cạnh khung vuông trắng ở góc: `[E] Chui`, `[E] Nhặt Sáp nến`, `[E] Đẩy thùng`, `[E] Lò rèn`, `[E] Chỗ giấu`, `[E] Mở khóa`, v.v. Khi đang thực hiện hành động có thời gian (`busyTargetMs > 0`), vẽ thanh tiến độ vòng tròn/thanh mảnh trên đầu nhân vật (ghi `"cộng dồn"` nếu là Mở khóa).
  - **Chui có thể bị bắt quả tang:** trong lúc `actor.crawl !== null`, nếu có lính đạt điều kiện `seen` (nón nhìn chuẩn hoặc khóe mắt 2 ô ở `V`) → **Bắt quả tang** (`+30`, ngắt Chui — Tí bật về `c.origX, c.origY` như khi thả nút!).

### 6.3. Bắt quả tang (`+30`) & Ngắt hành động
- Danh sách hành động bị tính là **việc cấm** (`isDoingForbiddenAction(state, actor)`):
  - `actor.crawl !== null` (Chui)
  - `actor.busyActionId` thuộc:
    - `'unlock'` (Mở khóa)
    - `'file_bars'` (Dũa song — T-007)
    - `'craft_R2'` (Ấn khuôn sáp `wax_mold`)
    - `'craft_R1'` hoặc `'craft_R4'` (Ghép đồ cấm ngoài giờ búa — nếu rèn ở lò trong giờ búa `720 <= clockMinutes < 840` thì **miễn** bắt quả tang theo GDD §5.3!)
    - `'craft_R5'` (Làm giấy thông hành giả)
    - `'unwrap_banh_tet'` (Bóc bánh tét)
    - `'give_contraband'` (Trao đồ cấm)
  - *(Chú ý: `'craft_R3'` chỉ làm được trong giờ búa 12:00–14:00 nên khi làm R3 lính không phân biệt được với rèn thường → không bắt quả tang.)*
- **Kích hoạt:** trong `stepEnemies` (sau khi xét `evaluateSight` và khóe mắt 2 ô):
  - Nếu có ít nhất 1 `enemy` (không phải `suspect` — `suspect` không bắt trực tiếp mà ghi `flaggedForSearchToday`!) đang `seen === true` với `actor` **và** `isDoingForbiddenAction(state, actor) === true`:
    1. Cộng `actor.suspicion = Math.min(SUSPICION.max, actor.suspicion + SUSPICION.caughtAction)` (`+30`).
    2. **Ngắt hành động:**
       - Nếu đang `crawl`: đưa về `(origX, origY)`, `crawl = null`.
       - Nếu đang `busyActionId`: hủy hành động đó; nếu là `'unlock'` → **giữ lại** `puzzleProgressMs[unlockKey]` (cộng dồn); các việc không cộng dồn (trao đồ, bóc bánh, R2/R3) → xóa `busyProgressMs`, giữ nguyên nguyên liệu/đồ ở người làm.
    3. Hiện bong bóng lính `"!"` và bong bóng nhân vật `"Bị bắt gặp!"` (`1500 ms`), ghi log.
    4. Nếu `actor.suspicion >= SUSPICION.cellarAt` (`100`) → **Biệt giam hầm** (§6.5).
    5. Lưu ý: nếu nhân vật vừa làm việc cấm ở **nơi cấm** (vd `van_phong`), lính thấy → vừa nhận `+30` ngắt việc, vừa áp dụng quy tắc nơi cấm (`+40` + dẫn về 3 s nếu chưa chạm 100).

### 6.4. Bị thấy ở nơi cấm → Dẫn về nơi hợp lệ (`3 s`)
- Khi `enemy` (gồm `guard_patrol`, `guard_post`, `clerk`, `cai_hua`, **không** tính `suspect`) đạt `seen === true` với `actor` đang đứng trong zone `'forbidden'` (`!actor.inCellar && !actor.escort`):
  1. Nếu `!actor.forbiddenPenaltyGiven`: cộng `SUSPICION.seenForbidden` (`+40`), `actor.forbiddenPenaltyGiven = true`.
  2. Nếu `actor.suspicion >= SUSPICION.cellarAt` (`100`) → đưa ngay vào **Biệt giam hầm** (§6.5), không cần dẫn về.
  3. Ngược lại (`< 100`): bắt đầu hoạt cảnh dẫn về **`actor.escort = { toX, toY, remainingMs: 3000 }`** (`SUSPICION.escortMs = 3000`):
     - Hủy `crawl` / `busyActionId` nếu có.
     - Đích `(toX, toY)` = tâm ô an toàn gần nhất của **khu hợp lệ** của `actor` trong giai đoạn hiện tại (bảng tra theo giai đoạn trong `schedule.ts`: sáng/chiều → điểm vào khu lao động được phân; cơm → `nha_an` `(47, 20)`; tắm → `san_trong` `(29, 15)`; tối → `buong_nam` `(9, 10)` / `buong_nu` `(9, 20)`; điểm danh → `M1_ROLLCALL_LINE` của nhân vật).
     - Trong 3000 ms `escort`: khóa di chuyển và lệnh của nhân vật; `noiseLevel = 0`; miễn bị lính xét thấy/cộng thêm nghi ngờ; nội suy vị trí hoặc làm mờ màn hình nhẹ và đặt nhân vật tới `(toX, toY)` khi `remainingMs` về `0`, đồng thời đặt `actor.forbiddenPenaltyGiven = false`. (Nếu `escort` chạy hết, nếu là nhân vật AI đang `follow` → chuyển `wait`.)

### 6.5. Chạm `Nghi ngờ = 100` → Biệt giam hầm
- **Hằng số (`suspicion.ts`):** `cellarAt: 100`, `cellarReleaseAt: 50`, `cellarPhases: 2` (giam hết giai đoạn hiện tại **và** giai đoạn kế tiếp).
- **Hàm `sendToCellar(state, actor)`:**
  1. `actor.inCellar = true`, `actor.cellarPhasesLeft = 2`.
  2. Hủy `crawl = null`, `escort = null`, `busyActionId = null`, `busyProgressMs = 0`, `forbiddenPenaltyGiven = false`.
  3. **Thu giữ túi:** quét `actor.bag` & `actor.bagPayloads`:
     - Món có `ITEMS[id].contraband === true` → **Mất vĩnh viễn**.
     - Món có `ITEMS[id].contraband === false` (gồm `banh_tet` kèm payload) → chuyển vào `actor.confiscatedBag` & `actor.confiscatedPayloads` để trả lại khi ra hầm.
     - `actor.storyItems` → giữ nguyên. `state.stashes` → giữ nguyên.
  4. Đặt vị trí nhân vật vào ô hầm B `(2, 11)` (`tileCenterPx({ x: 2, y: 11 })`). Nếu đang có AI `follow` theo nhân vật này → chuyển các AI đó sang `wait`.
  5. **Nếu đang có người chơi cầm ở `solo` (hoặc `online` có AI rảnh):**
     - `solo`: tự động chuyển `players.local.actorId` sang nhân vật tự do đầu tiên trong `state.playableActors` (`!inCellar && !caughtNight30`); nếu **cả 3** nhân vật điều khiển được đều đang ở hầm → `players.local.actorId` vẫn giữ ở hầm (hoặc chỉ kết thúc giai đoạn khi đồng hồ chạy/bấm `T`).
     - `online`: `player.actorId = null` (chủ máy có thể bấm 1/2/4 mượn nhân vật AI tự do khác, hoặc ở lại hầm xem/đợi).
- **Thả ra khỏi hầm (khi chuyển giai đoạn mới `onEnterPhase`):**
  - Nếu `state.phase === 'night30_m1'` → phần đêm 30 (T-007) tự đặt lại vị trí/giải phóng theo luật đêm M1.
  - Ngược lại, với mỗi nhân vật có `actor.inCellar`:
    - `actor.cellarPhasesLeft -= 1`.
    - Khi `actor.cellarPhasesLeft <= 0`:
      - `actor.inCellar = false`, `actor.cellarPhasesLeft = 0`.
      - `actor.suspicion = SUSPICION.cellarReleaseAt` (`50`).
      - Trả lại `actor.confiscatedBag` (và `confiscatedPayloads`) vào `actor.bag` / `bagPayloads` (xóa mảng tạm).
      - Đặt nhân vật tới điểm hợp lệ của giai đoạn mới (`san_trong` ở điểm danh/tắm, khu lao động ở `work_*`, `nha_an` ở `meal`, buồng riêng ở `evening`).
      - Ghi log: `"[Tên] ra khỏi hầm biệt giam (Nghi ngờ 50)."`

---

## 7. Câu đố P5, P3, P4, Mở khóa, Kỹ năng `Q` & Luật Dũa cùn

### 7.1. P5 — Bánh tét có thư (buổi thăm 9:00–10:00)
- **Nguyên liệu:** Đầu M1 `hai_lo.storyItems` đã có `'p5_note'` (GDD §13). Không cần đồ khác.
- **Bước 1 (6:00 trở đi):** Hai Lò đứng ở `kitchen_stove` `(57, 22)`, chọn nấu `banh_tet` kèm `'p5_note'` (**20 000 ms**, `N1`, không cấm). Xong → Hai Lò có `banh_tet` (payload `'p5_note'`) trong túi.
- **Bước 2 (9:00–10:00):** Hai Lò tự mang (hợp lệ phòng thăm 1 lần ≤ 15 s) hoặc trao `banh_tet` cho Tí/Út (`1000 ms`, không bị coi là trao đồ cấm vì `banh_tet.contraband === false`). Người mang `banh_tet` có `'p5_note'` vào `phong_tham` qua cửa `(29, 25)` đang mở `'D'`, đứng `≤ 22 px` của `bars_tham` `(29, 28)` và giữ `E` **1000 ms** → trao bánh tét cho người nhà → tiêu hao `banh_tet`, đặt `state.puzzlesSolved.P5 = true`, log `"P5 hoàn thành: Đã gửi thư mật qua bánh tét!"`. (Phần gửi kèm `letter_written` của Tí ở buổi thăm là nhánh phụ của mục tiêu bí mật Tí [M2]; nếu M1 Tí giữ `letter_blank`, không cản trở P5.)

### 7.2. P3 — Nồi nước lá & Khuôn sáp (khung chuẩn 10:00–11:00)
- **Kiểm tra GDD §5.4 & §13:** `herb_pot` (Nồi nước lá) **không dùng `wax` hay nguyên liệu nào**; nấu trực tiếp tại `kitchen_stove` bởi Hai Lò (`20 000 ms`, giới hạn 1 nồi/ngày, `heavy: true`). `wax` (lấy ở `kho_bep_ke` `(64,17)`, `500 ms`, 1/ngày) là nguyên liệu để Tí mang vào văn phòng ấn khuôn sáp **R2**.
- **Chuỗi hành động P3:**
  1. Hai Lò lấy `wax` ở `kho_bep_ke` `(64,17)` (`500 ms`), nấu `herb_pot` ở `kitchen_stove` `(57,22)` (`20 000 ms`).
  2. Hai Lò trao `wax` cho Tí (`1000 ms`).
  3. Trong khung 10:00–11:00 (Hai Lò hợp lệ ở `hanh_lang_vp`), Hai Lò mang `herb_pot` tới hành lang VP, gợi ý ở `(64,12)` (`nong_nuoc_la_goi_y`), bấm đặt nồi (`place_herb_pot`, giữ/thao tác **1000 ms** — cũng cho phép đặt ở bất kỳ ô đi được nào, không khóa cứng mỗi tọa độ `(64,12)`): tiêu hao `herb_pot` khỏi túi, thêm `{ x: actor.x, y: actor.y, remainingMs: 8000 }` vào `state.herbPotsActive`.
  4. Hơi nước bán kính **40 px** (`2.5 ô`) chặn nón nhìn và khóe mắt của `g_k3_vp` `(65,14)` trong **8000 ms** (T-004 `vision.ts` đã hỗ trợ sẵn!).
  5. Tí chui `vent_vp` `(63,9)` (`1000 ms`) vào `van_phong`.
  6. Tí (mang `wax`) đứng `≤ 22 px` của `vp_key_hook` `(61,9)` giữ `E` **3000 ms** (công thức **R2**, việc cấm `'craft_R2'`): tiêu hao `wax`, nhận `wax_mold` (đồ cấm!), đặt `state.puzzlesSolved.P3 = true`.
  7. Tí chui ngược `vent_vp` ra ngoài (khi gác nhìn Tây hoặc còn hơi nước).

### 7.3. P4 — Rèn chìa khóa xưởng (giờ búa 12:00–14:00)
- Tí trao `wax_mold` cho Út (`1000 ms`, là trao đồ cấm!).
- Út lấy `scrap_iron` ở `scrap_pile` `(42,13)` (`500 ms`) — hoặc dùng `scrap_iron` dự phòng từ `bi_mat_san_sau` `(2,1)` do Tí lấy và trao cho Út.
- Út đứng `≤ 22 px` của `forge_main` `(43,7)` với `wax_mold` và `scrap_iron` trong túi, giữ `E` **10 000 ms** (công thức **R3**):
  - **Chỉ thực hiện được trong giờ búa (`720 <= state.clockMinutes < 840`)** theo `RECIPES` (`hammerHourOnly: true`) và GDD §5.4. Ngoài giờ búa bấm `E` tại lò rèn hiện `"Chỉ rèn chìa xưởng trong giờ búa (12:00–14:00)."`
  - Trong lúc Út rèn: `mask_forge` tự bật (`che −2`, §4.5), tiếng động hành động `N2` (được che bởi giờ búa), **không** bị bắt quả tang (GDD §5.3).
  - Hoàn thành 10 000 ms: tiêu hao `wax_mold` + `scrap_iron`, nhận `workshop_key` (đồ cấm!), đặt `state.puzzlesSolved.P4 = true`.

### 7.4. Mở khóa (Út)
- Khi **Út** (`actor.id === 'ut_ren'`) đứng cạnh ô `'i'` (cửa sắt khóa: `(9,13)`, `(9,16)` khi khóa tối, `(30,5)` cổng song, `(2,13)` cửa hầm — trừ `(66,13)` cửa trạm xá ngoài phạm vi M1 báo `"Trạm xá đóng ở bản thử này."`) với khoảng cách tâm–tâm `≤ 22 px` và giữ `E`:
  - Tích lũy tiến độ cộng dồn `state.puzzleProgressMs[`unlock_${tx}_${ty}`]` tới **`8000 ms`** (`INTERACT_RULES.unlockIronMs`).
  - `noiseLevel = N1` (`1`), tính là **việc cấm (`'unlock'`)**: bị lính thấy (qua nón hoặc khóe mắt `guardPoint`) → `+30` + ngắt, **giữ nguyên tiến độ đã dũa/cậy**.
  - Đủ 8000 ms: đổi `state.tileOverrides[`${tx},${ty}`] = 'I'` (cửa sắt mở), ghi `state.unlockedScheduleTiles[`${tx},${ty}`] = true` (để `M1_TILE_SCHEDULE` không khóa đè lại ngay tick sau trong cùng khung giờ).

### 7.5. Kỹ năng `Q` (`Command` `type: 'skill'`) trong M1
Lưu `skillCooldownMs: number` trên `ActorState` (trừ `TICK_MS` mỗi tick về `0`).
1. **Tí Sáo (`ti_sao`) — Huýt sáo (`WHISTLE_RULES` ở `characters.ts`):**
   - `rangeTiles: 6`, `allTurnMs: 4000`, `cooldownMs: 8000`.
   - Điều kiện: `actor.skillCooldownMs === 0 && !actor.crawl && !actor.busyActionId && !actor.escort && !actor.inCellar`.
   - Thực thi:
     - `actor.skillCooldownMs = CHARACTERS.ti_sao.skillCooldownMs` (`8000 ms`).
     - `actor.noiseLevel = 2` (N2) và `actor.bubble = { text: 'Huýt!', remainingMs: 1200 }`.
     - Duyệt mọi `enemy` trong `state.enemies` có `kind !== 'scarecrow' && kind !== 'searchlight'`:
       - Kiểm tra vật cản trên tia bằng `countObstaclesOnRay(level, state, actor.x, actor.y, enemy.x, enemy.y)` (theo GDD §4.2 & §5.1 như N2):
         - `obs.stone >= 1` → **không nghe**.
         - `effRangeTiles = 6 * sleepMul * Math.pow(VOICE_PARAMS.earsMul.bars, obs.bars)` (`sleepMul = 1.5` ở giờ ngủ / đêm 30; `bars = 0.5` mỗi đoạn song).
       - Nếu `distTiles <= effRangeTiles`:
         - Thêm vào danh sách nghe được; cho tất cả quay mặt về `(actor.x, actor.y)` trong **`4000 ms`** (`alertState = 'pause'`, `stateTimerMs = 4000`, lưu `savedAngleDeg` nếu chưa đang `pause` và không phải `guard_post` — `guard_post` vẫn chạy đồng hồ xoay nền và hết 4000 ms trả về `savedAngleDeg`).
     - Chọn **1 lính gần nhất** (Euclid) trong danh sách nghe được → gọi `startInvestigate(state, nearest, { x: actor.x, y: actor.y }, 'whistle')` (đi tới điểm huýt `60 px/s`, giới hạn 6 ô với `guard_post` / 10 ô với `guard_patrol`, quét 3000 ms rồi về).
     - **Bỏ qua** `voiceInvestigateCooldownMs` (20 s) và hồi quay mặt vì giọng (8 s). Nếu kéo trúng `suspect` đang đánh dấu báo cáo → hủy báo cáo (hook sẵn cho T-006).
2. **Hai Lò (`hai_lo`):**
   - Trong ngày 28 (M1): *"Vật ngã"* chỉ mở ở Đêm 30 (T-007). Bấm `Q` ban ngày hiện bong bóng `"Vật ngã chỉ dùng được ở Đêm 30."` (`1500 ms`), không tốn hồi.
3. **Út Rèn (`ut_ren`):**
   - Nếu đang đứng `≤ 22 px` của `forge_main` (giờ búa đủ đồ R3) / khóa `'i'` / song `'bars_nam'` → hiện gợi ý nhanh `"[Giữ E] để Rèn / Mở khóa / Dũa."` (không tự chạy không cần giữ để tránh phá luật giữ nút GDD §3.1).
4. **Thầy Khải (`thay_khai`):**
   - Ở M1: `playableActors` không có Khải ở chơi đơn; nếu online mượn Khải (GDD §13) và bấm `Q` → hiện bong bóng `"Chưa có trong bản thử"` (`1500 ms`), nút `Q` trên HUD vẽ xám.

### 7.6. Luật Dũa cùn (`prepareNight30File` trong `sim/items.ts` / `engine.ts`)
- Theo GDD §5.4 & §13 (sửa đợt 3, C1): chuẩn bị hàm thuần `prepareNight30File(state)` (được T-007 gọi lúc đầu `night30_m1` và T-005 dùng kiểm tra trạng thái ở cuối ngày 28 / Tab kế hoạch):
  1. Tìm `'file'` theo thứ tự ưu tiên:
     - Túi của `ut_ren` → đã ở trên người Út (`source = 'ut_bag'`).
     - Túi của `ti_sao`, `hai_lo`, `thay_khai` (hoặc bên trong `banh_tet` trong túi của ai đó) → lấy ra chuyển vào túi `ut_ren` (`source = 'mates'`).
     - `stashes.buong_nam` (hoặc trong `banh_tet` ở `buong_nam`) → lấy ra chuyển vào túi `ut_ren` (`source = 'stash_nam'`).
     - `stashes.buong_nu` (hoặc trong `banh_tet` ở `buong_nu`) → lấy ra chuyển vào túi `ut_ren` (`source = 'stash_nu'`).
  2. Nếu tìm thấy `'file'` mà túi `ut_ren` đã đủ 2 ô → chuyển món ở ô thứ 2 của `ut_ren` (chỉ số 1, kèm payload nếu là `banh_tet`) sang `stashes.buong_nu` (nếu `buong_nu` đủ 2 ô thì sang `buong_nam`), rồi đặt `'file'` vào túi `ut_ren` (không mất đồ).
  3. Nếu **không còn `'file'` nào** ở bất cứ đâu → cấp `'file_dull'` (Dũa cùn) vào túi `ut_ren` (đẩy ô 2 về `buong_nu` nếu đầy) và ghi log cảnh báo `"Không còn dũa. Đêm 30 sẽ dùng dũa cùn (chậm hơn)."`
- Ghi chú dữ liệu: `src/data/night30.ts` hiện có `dullFileDurationMs: 45000`; cần thêm khóa `m1FileDullMs: 40000` (khớp GDD v1.4 §13 dòng 1072) để T-007 đọc khi chạy `night30_m1`.

---

## 8. Trường hợp biên (đã chốt)

| Tình huống | Kết quả |
|---|---|
| Bấm `T` ở 6:00 khi chưa tới 9:00 | Tua tới đúng 9:00 (`540`), cửa phòng thăm `(29,25)` mở `'D'`, `g_k1_tham` xuất hiện |
| Bấm `T` ở 15:00 (`work_afternoon`) | Tua tới `rollcall_afternoon` (17:00), **chạy đầy đủ** điểm danh + Khám 17:00, không nhảy cóc sang 17:30 |
| Online 2 máy, chỉ 1 người bấm `T` | `players[p1].ready = true`, đồng hồ không tua; khi người kia bấm `T` → tua ngay và reset `ready = false` |
| Tí đang Chui `crawl !== null` mà bấm `T` | Không tua cắt ngang Chui; đợi Chui kết thúc |
| Hai Lò đứng ở `hanh_lang_vp` lúc 9:30 (`work_morning`) | Zone = `'suspicious'` (chỉ hợp lệ `10:00–11:00`) |
| Tí vào `phong_tham` lúc 9:10 trong 8 s rồi đi ra, 9:30 quay lại | Lần 1 (8 s): `'valid'`; lần 2 (9:30): `'suspicious'` (`used === true`) |
| Út đứng trong `phong_tham` lúc 9:10 liên tục 18 s | 15 s đầu `'valid'`, từ giây 15 trở đi `'suspicious'` |
| Online 2 người (Tí + Út) buổi sáng: Tí đứng ở `xuong` và ở `san_trong` | Cả hai đều `'valid'` (khu chung `xuong` + khu gốc `san_trong`) |
| Vắng điểm danh 17:00 với Nghi ngờ đang là 60 | `+50` → chạm `100` → Biệt giam hầm ngay; Cảnh giác `+1` |
| Bị khám 17:00 khi trong túi có `banh_tet` giấu `file` | Không bị tịch thu `banh_tet`, `+0` Nghi ngờ |
| Bị khám 17:00 khi trong túi có 2 đồ cấm (`wax_mold` + `file`) | Tịch thu cả 2 món, `+30` Nghi ngờ (1 lần) |
| Tí thử nhặt `herb_pot` hoặc được trao `whetstone` | Từ chối: `"Nặng quá, không mang nổi."` |
| Tí chui `vent_vp` khi `g_k3_vp` đang nhìn Tây (180°) nhưng **không** có nồi nước lá | Bị thấy bởi **khóe mắt 2 ô** quanh `guardPoint (63,9)` sau `300 ms` → `+30` bắt quả tang + ngắt Chui |
| Cùng tình huống trên nhưng Hai Lò đã đặt `herb_pot` ở `(64,12)` | Hơi nước chặn tia nhìn của `g_k3_vp` → khóe mắt bị vô hiệu trong 8 s → Tí chui lọt |
| Út rèn R3 lúc 14:05 (sau giờ búa) | Từ chối: `"Chỉ rèn chìa xưởng trong giờ búa (12:00–14:00)."` |
| Út mở khóa cửa `(9,13)` được 5000 ms rồi bị lính thấy | `+30` Nghi ngờ, việc bị ngắt, tiến độ `5000 ms` được giữ lại; lần sau giữ tiếp `3000 ms` là mở |
| Tí huýt sáo ở `buong_nam` cạnh song sắt `(15,9)` | Tầm huýt qua song = `6 × 0.5 = 3` ô; qua tường đá `#` = `0` ô |
| Không còn `file` nào lúc hết ngày 28 (đã bị tịch thu lúc 17:00) | `prepareNight30File` cấp `file_dull` cho Út, không kẹt ván |

---

## 9. Tiêu chí hoàn thành (QA)

Mặc định cho `[TĐ]`: chạy trên bản đồ `'m1'` qua `SimSession` (`npm run sim:test` hoặc `window.__VNGT_DEBUG__`), `pause()` + `step(n)`, 1 tick = 50 ms.

### A. Lịch ngày, nút Đợi (`T`), Điểm danh & Khám 17:00
- **A1 [TĐ]** Một ngày chạy đủ 7 giai đoạn `DAY_SCHEDULE` với tổng thời lượng thực `4 + 140 + 45 + 140 + 6 + 26 + 64 = 425 s` (`8500` tick), rồi chuyển sang `night30_m1`.
- **A2 [TĐ]** Bấm `T` (`skip_phase`) từ 6:00 (`360`) ở chế độ `solo` → nhảy tới 9:00 (`540`), cửa `(29,25)` đổi sang `'D'`, `g_k1_tham` có mặt trong `state.enemies`. Bấm `T` ở 15:00 → dừng ở `rollcall_afternoon` (17:00), không nhảy qua 17:30.
- **A3 [TĐ]** Chế độ `online` 2 người (`p1`, `p2`): `p1` gửi `skip_phase` → `p1.ready === true`, `phase` không đổi; `p2` gửi `skip_phase` → tua ngay và cả hai reset `ready = false`.
- **A4 [TĐ]** Điểm danh 17:00: Tí đứng ở `xuong` (ngoài `san_trong`) → Tí `+50` Nghi ngờ, `canhGiac` từ `0` lên `1`. Hai Lò đang ở `aiMode: 'schedule'` → có mặt ở `san_trong`, `+0` Nghi ngờ.
- **A5 [TĐ]** Khám 17:00:
  - (a) Tí Nghi ngờ `35`, túi có `wax_mold` → ở giây cuối `work_afternoon` `searchLampActive = true`; qua 17:00 `wax_mold` bị tịch thu, Tí thành `65`.
  - (b) Tí Nghi ngờ `35`, túi có `banh_tet` (chứa `file`) → qua 17:00 `banh_tet` vẫn còn nguyên, Nghi ngờ giữ `35`.
  - (c) Hai Lò có `flaggedForSearchToday = true` (Nghi ngờ `0`), túi có `workshop_key` → bị khám, tịch thu, Nghi ngờ `30`.
- **A6 [NG]** 15 s trước 17:00 thấy đếm ngược + mũi tên về sân + `"Điểm danh — im lặng"`; 60 s trước 17:00 thấy đèn khám trên đầu người bị chọn; đồ cấm trong túi & chỗ giấu hiện bọc lá chuối/giấy báo (không viền đỏ).

### B. Luật Zone & Dữ liệu M1 (T-002)
- **B1 [TĐ]** `getActorZone`:
  - Hai Lò ở `hanh_lang_vp` lúc `9:30` → `'suspicious'`; lúc `10:15` → `'valid'`; lúc `12:30` → `'suspicious'`.
  - Phòng thăm `9:00–10:00`: Út vào `(29,27)` trong 200 tick (10 s) → `'valid'`; ở tiếp qua tick 301 (> 15 s) → `'suspicious'`. Tí vào 5 s rồi ra `san_trong`, vào lại `phong_tham` lần 2 lúc `9:30` → `'suspicious'`.
  - `online` 2 người (`ti_sao`, `ut_ren`): sáng ở `xuong` → cả hai `'valid'`; Tí ở `san_trong` → `'valid'`.
  - `rollcall_afternoon`: đứng ở `xuong` → `'suspicious'`, đứng ở `san_trong` → `'valid'`.
- **B2 [TĐ]** `M1_GUARD_POSTS` & `M1_TIMED_GUARDS`: `g_k3_vp` đứng ở `(65,14)`, có `guardPoint = (63,9)`, xoay 2 hướng `180 ↔ 270` mỗi 80 tick; bị huýt sáo kéo đi rồi quay về đúng `(65,14)` chứ không về `(63,9)`. `g_k1_tham` chỉ tồn tại trong `[540, 600)`.
- **B3 [TĐ]** `M1_REINFORCEMENTS`: kích `canhGiac` lên `1` lúc `7:00` → sau đúng `100` tick (`5000 ms`) sinh `reinforce_t1` tại `(41,10)` đi tuyến `R_T1_xuong`; chuyển sang `meal` → đổi sang `R_T1_nhaan`. Lên `2` → sau 100 tick sinh thêm `reinforce_t2` ở `(56,13)` đi `R_T2_k3`.
- **B4 [TĐ]** `M1_MASK_CLOCK_WINDOWS`: lúc `12:30` tại `(45,10)` `maskReduction = 2`; lúc `14:30` (Út không rèn) `maskReduction = 0`; Út đang rèn ở `(43,7)` lúc `14:30` → `maskReduction = 2`. Lúc `11:30` (`meal`): tại `(47,20)` (`nha_an`) `maskReduction = 1`; tại `(39,20)` (`san_trong`, vẫn trong bán kính 8,1 ô) `maskReduction = 0`.
- **B5 [NG]** Vòng khóe mắt `2 ô` quanh `guardPoint` hiện nét chấm trên mặt đất; chuyển nét đứt khi có hơi nồi nước lá che hoặc gác rời chỗ; viền vùng che lò rèn/nhà ăn bật tắt khớp đồng hồ và kẹp đúng phòng ăn.

### C. Túi đồ, Chỗ giấu, Đẩy thùng & Hình phạt
- **C1 [TĐ]** Nhặt `wax` tại `(64,17)` (10 tick) và `scrap_iron` tại `(42,13)` (10 tick); thử nhặt lần 2 trong cùng ngày → không thêm đồ. Tí chui `vent_nam` `(9,5)` nhặt `bi_mat_san_sau` `(2,1)` → được `+1 scrap_iron` dự phòng.
- **C2 [TĐ]** Trao trực tiếp ≤ 16 px (20 tick): Út trao `scrap_iron` cho Hai Lò ở khoảng cách 12 px → thành công; khoảng cách 24 px → không trao được. Trao `herb_pot` (nặng) cho Tí → bị từ chối. Trao `wax_mold` (cấm) trước mặt lính đang nhìn → bị bắt quả tang (`+30`, ngắt trao, `wax_mold` vẫn ở người trao).
- **C3 [TĐ]** Cất/lấy tại `stash_nam` (4 ô) và `stash_nu` (2 ô), 30 tick: đầu M1 lấy được `file` từ `stash_nam`; cất đầy 4 món vào `stash_nam`, món thứ 5 bị từ chối.
- **C4 [TĐ]** Hai Lò đẩy `crate_xuong_1` từ `(49,9)` bằng giữ `E` + hướng trái/xuống → thùng dịch `32 px/s`, `noiseLevel = 1`, không đi xuyên tường hay chồng nhân vật, và tiếp tục chặn `canSee` ở vị trí mới.
- **C5 [TĐ]** Nơi cấm & Biệt giam hầm:
  - Tí đứng trong `van_phong` (Nghi ngờ `0`) bị thấy → `+40`, `escort` 60 tick (3 s) đưa về nơi hợp lệ, không cộng lặp `+40` trong 3 s đó.
  - Đưa Nghi ngờ của Tí lên `80` rồi cho bị thấy ở nơi cấm → `+40` kẹp `100` → `inCellar = true`, vị trí trong `ham` `(2,11)`, `wax_mold` trong túi bị thu, `banh_tet` (hoặc `wax`) được lưu vào `confiscatedBag`, `letter_blank` giữ nguyên. Qua 2 lần đổi giai đoạn → ra hầm với `suspicion = 50` và nhận lại đồ thường.

### D. Câu đố P5, P3, P4, Mở khóa, Kỹ năng `Q` & Dũa cùn
- **D1 [TĐ]** **P5:** Hai Lò ở `kitchen_stove` nấu `banh_tet` kèm `'p5_note'` (400 tick), đi vào `phong_tham` lúc 9:05 đưa qua `bars_tham` (20 tick) → `puzzlesSolved.P5 === true`, `banh_tet` tiêu hao.
- **D2 [TĐ]** **P3:** Hai Lò nấu `herb_pot` (400 tick), lên `(64,12)` lúc `10:15` đặt nồi (20 tick) → `herbPotsActive` tồn tại `160` tick (8 s). Tí cầm `wax` chui `vent_vp` `(63,9)` khi `g_k3_vp` đang ở `(65,14)` (kể cả khi nón đang xoay bất kỳ hướng nào) → không bị khóe mắt bắt, tới `vp_key_hook` `(61,9)` giữ E 60 tick (3 s) → nhận `wax_mold`, `puzzlesSolved.P3 === true`. Đối chứng: không đặt nồi nước lá và Tí chui `vent_vp` → bị khóe mắt `g_k3_vp` bắt quả tang `+30` sau 6 tick (300 ms) và văng về điểm xuất phát.
- **D3 [TĐ]** **P4:** Út cầm `wax_mold` + `scrap_iron` đứng ở `forge_main` `(43,7)` lúc `12:30` (giờ búa), giữ E 200 tick (10 s) → nhận `workshop_key`, `puzzlesSolved.P4 === true`, không bị bắt quả tang dù `g_k2_tuan` đi ngang. Thử rèn R3 lúc `14:30` → từ chối.
- **D4 [TĐ]** **Mở khóa:** lúc `18:40` cửa `(9,13)` khóa `'i'`, Út giữ E 80 tick (bị lính thấy ngắt ở tick 80 → `+30`, tiến độ giữ `4000 ms`), chạy lại giữ thêm 80 tick → `(9,13)` mở thành `'I'`.
- **D5 [TĐ]** **Kỹ năng `Q`:** Tí bấm `Q` cách `g_k3_vp` 5 ô không tường đá → `g_k3_vp` rời `(65,14)` đi xem điểm huýt, hồi `8000 ms`; bấm `Q` lại ngay trong `8000 ms` → không kích hoạt. Tí bấm `Q` bên kia tường đá `#` dày 1 ô cách lính 2 ô → lính không phản ứng. Hai Lò/Út/Khải bấm `Q` xử lý đúng §7.5.
- **D6 [TĐ]** **Dũa cùn:**
  - `file` ở `stashes.buong_nam` → `prepareNight30File` chuyển vào `ut_ren.bag`.
  - Xóa hết `file` khỏi túi/chỗ giấu/bánh tét → `prepareNight30File` cấp `'file_dull'` cho `ut_ren.bag`.
- **D7 [TĐ]** **Chung & Kỹ thuật:**
  - Toàn bộ kịch bản trên chạy qua `npm run sim:test` mã thoát `0`; `replay(getRecording()).matches === true` cho ít nhất 1 kịch bản full-day (P5 + P3 + P4 + khám 17:00 + biệt giam).
  - `SCHEMA_VERSION` tăng từ `4` lên `5`; `npm run build` qua sạch; không đặt hằng số gameplay mới trực tiếp trong `src/sim/` (tất cả nằm trong `src/data/`).
- **D8 [NG]** Người chơi đơn chơi trọn một ngày 28 từ 5:30 → 21:00 giải P5, P3, P4 bằng phím 1/2/4, E, Q, R, T: nhịp thoải mái, gợi ý E rõ, chuyển trạng thái zone/cảnh báo dễ hiểu, không kẹt hay lỗi giao diện.

---

## 10. Ghi chú dữ liệu cần cập nhật khi triển khai (`src/data/` & `src/sim/`)
1. `src/sim/types.ts` & `src/sim/state.ts`: thêm `'p5_note'` vào `StoryItemId`; thêm `'clue' | 'secret_scrap' | 'lore' | 'hint_spot' | 'clinic_door'` vào `InteractableKind` (`sim/level.ts`); thêm lệnh `give_item`, `stash_op`, `kitchen_cook`, `unwrap_banh_tet`, `place_herb_pot`; thêm trường trạng thái thuần JSON (`bagPayloads`, `stashPayloads`, `confiscatedBag`, `confiscatedPayloads`, `skillCooldownMs`, `flaggedForSearchToday`, `escort`, `visitRoom`, `pendingReinforcements`, `dailyPickups`, `dailyCrafted`, `pickedUpOnce`, `unlockedScheduleTiles`, `h3Active`, `postOrigin`/`postDwellMs`); tăng `SCHEMA_VERSION` lên `5`.
2. `src/data/schedule.ts`: thêm `M1_WAIT_STOPS`, `ROLLCALL_RULES`, `VISIT_ROOM`, `LABOR_PRIORITY`, `DAY28_AI_RAILS`, `ESCORT_SAFE_POINTS`.
3. `src/data/suspicion.ts`: thêm `SEARCH_RULES`, `FORBIDDEN_ACTIONS`, `peripheralTiles: 2`, `reinforceDelayMs: 5000`, `escortMs: 3000`.
4. `src/data/items.ts`: thêm `INTERACT_RULES` và giới hạn ngày (`DAILY_LIMITS: { herb_pot: 1, banh_tet: 2 }`).
5. `src/data/characters.ts`: thêm `canPushCrate: true` cho `hai_lo`, `WHISTLE_RULES`.
6. `src/data/night30.ts`: thêm `m1FileDullMs: 40000` (khớp GDD v1.4 §13).
7. `src/data/levelsM1.ts`: bổ sung 5 điểm `M1` từ `M1_POINTS` vào `LEVEL_M1.interactables`.
