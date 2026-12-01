# T-004 — Di chuyển, va chạm, nón nhìn, đổi nhân vật, AI Theo/Chờ

> Người viết: `game-designer` · Ngày: 2026-12-01 · Người làm: `gameplay-programmer` · Người kiểm: `qa-tester`
> Nguồn: GDD v1.2 §0, §3.1, §4.1, §4.2 (Chui), §5.1, §5.3 (bảng Nghi ngờ), §5.9.3, §5.9.6, §5.9.7, §6.1, §9, §13 (M1) · TECH §3, §7, §8.2, §12.
> Phụ thuộc: T-001 (khung, móc debug), T-002 (bản đồ M1; spec này **không** chờ T-002 vì có bản đồ thử riêng, mục 10).
> Ký hiệu tiêu chí: **[TĐ]** = tự động được bằng `window.__VNGT_DEBUG__` / `replay()` (và `npm run sim:test` khi T-016 xong) · **[NG]** = cần người thật nhìn/chơi.

---

## 1. Mục tiêu với người chơi

Đi lại trong lao phải **chắc tay và đoán được**: tường là tường, khe 1 ô đi lọt mà không bị vướng góc, chạy là ồn, rón rén là im, lính chỉ thấy cái mà một người đứng đó thật sự thấy được. Người chơi đơn đổi qua lại 3 nhân vật bằng 1/2/4 trong tích tắc, bảo người kia "đi theo" hay "đứng đợi" bằng R. Đây là nền cho mọi câu đố "ai đi, ai yểm trợ" (trụ cột 1) và cho áp lực lén lút (trụ cột 1, hàng "Nghi ngờ/Cảnh giác").

Lỗi đang có phải hết: **nhân vật đi xuyên tường**, lính đi xuyên tường, nón nhìn xuyên tường.

---

## 2. Di chuyển

### 2.1. Hướng & đầu vào
- 8 hướng từ `HeldInput.moveX/moveY ∈ {−1, 0, 1}`. Đi chéo: nhân mỗi thành phần với `√½` (tốc độ thật trên đường chéo = tốc độ gốc).
- Giữ **hai phím ngược nhau** cùng trục (A+D, W+S) → trục đó = 0 (sửa `keyboardInput.ts`; hiện trái/lên đang "thắng").
- Hướng mặt `dir`: nếu `|moveX| ≥ |moveY|` → trái/phải, ngược lại lên/xuống (chéo thì ưu tiên ngang). `dir` cập nhật **cả khi bị tường chặn** (cần cho Chui, mục 4).
- Chỉ bàn phím ở T-004. Tay cầm, cần ảo điện thoại: để sau (M2).

### 2.2. Ba kiểu đi (số liệu `src/data/characters.ts`, đã có — GDD 4.1)

| Nhân vật | Đi (px/s · px/tick) | Rón rén (Shift) | Chạy (Space) |
|---|---|---|---|
| Tí `ti_sao` | 72 · 3,6 | 36 · 1,8 | 110 · 5,5 |
| Hai Lò `hai_lo` | 58 · 2,9 | 29 · 1,45 | 90 · 4,5 |
| Khải `thay_khai` | 64 · 3,2 | 32 · 1,6 | 100 · 5,0 |
| Út `ut_ren` | 64 · 3,2 | 32 · 1,6 | 100 · 5,0 |

(1 tick = 50 ms. Cảnh giác không đổi tốc độ nhân vật.)

- Giữ cả Shift và Space → **rón rén** (Shift thắng), không tốn thể lực.
- Đứng yên mà giữ Space → không chạy, không tốn thể lực.

### 2.3. Thể lực chạy (`RUN_RULES`)
| Khóa | Giá trị | Ghi chú |
|---|---|---|
| `maxStaminaMs` | 2000 | chạy liên tục tối đa |
| `cooldownMs` | 3000 | khóa chạy sau khi cạn |
| `regenPerMs` | **2/3** (≈ 0,6667) | đổi từ 0,65 → hồi từ 0 lên đầy đúng 3000 ms, khớp "hồi 3000 ms" |

Luật chính xác:
1. Mỗi tick đang chạy (có di chuyển, giữ Space, không Shift, `runCooldownMs = 0`): trừ 50 ms thể lực. **Tick làm thể lực về 0 vẫn tính là chạy**; từ tick sau đi thường và `runCooldownMs = 3000`.
   → Út giữ Space+D từ đầy: tick 1–40 chạy (40 × 5,0 = 200 px), tick 41 trở đi đi thường.
2. Đang khóa: không chạy dù giữ Space; mỗi tick trừ 50 ms; về 0 thì thể lực = 2000 ngay. Nếu người chơi **vẫn giữ Space** lúc hết khóa → chạy lại luôn ở tick kế (không cần nhấn lại).
3. Thả Space khi chưa cạn: không khóa; hồi `50 × 2/3` ms thể lực mỗi tick tới 2000.
4. Thể lực là của **nhân vật**, không của người chơi (đổi nhân vật không làm đầy).

### 2.4. Tiếng bước chân (nối vào bảng người nghe GDD 5.1)
Mỗi tick, mỗi nhân vật chính có `noiseLevel` (trường suy ra mới trên `ActorState`, HUD/QA đọc):

| Tình trạng trong tick | Mức |
|---|---|
| Không dịch chuyển (đứng yên, hoặc giữ phím nhưng bị tường chặn hoàn toàn) | N0 |
| Rón rén có dịch chuyển | N0 |
| Đi thường có dịch chuyển | N1 |
| Chạy có dịch chuyển | N2 |
| Đang Chui (mục 4) | N1 |

Bảng `MOVE_NOISE = { idle: 0, sneak: 0, walk: 1, run: 2, crawl: 1 }` đặt ở `characters.ts`. Phản ứng của lính: mục 6.

---

## 3. Va chạm

### 3.1. Hình va chạm
- Nhân vật **và lính** dùng hitbox chân `FOOT_HITBOX` 10×6 px, tâm tại `(x, y)`.
- Vật chặn: ô có `solid: true` (gồm ô `' '` ngoài bản đồ, cửa đóng/khóa theo `tileOverrides`) và **thùng** (hộp 16×16 tâm tại `cratePositions[id]`).
- Ô `V` (ô thoáng): đặc với **mọi** người khi đi bộ, kể cả Tí. Tí chỉ qua bằng Chui (mục 4) — tức là `rectHitsSolid(..., canCrawl)` luôn gọi với `canCrawl = false` khi đi bộ.
- **Không** có va chạm giữa nhân vật với nhân vật, nhân vật với lính (GDD 5.9.7: "người chơi đi xuyên AI"). Bắt bằng chạm ở đêm 30 là T-007.

### 3.2. Thuật toán (kết quả phải đúng như sau; cách cài tùy người làm)
1. **Bước con:** chia dịch chuyển của tick thành `n = ceil(max(|dx|,|dy|) / substepPx)` bước con (`substepPx = 4`). Không bao giờ có bước > 4 px → không xuyên tường ở bất kỳ tốc độ nào (kể cả tốc độ đuổi ×1,2).
2. Mỗi bước con: dịch **X trước**, kiểm va chạm; nếu chạm thì đặt nhân vật **sát mép** vật chặn (khoảng hở 0 px, sai số ≤ 0,01 px) chứ không chỉ hủy bước. Sau đó làm như vậy với **Y**.
3. **Trượt dọc tường:** đi chéo vào tường thì trục bị chặn dừng, trục kia vẫn đi với **thành phần chéo** (vd. Út đi chéo dọc tường: 64 × √½ = 45,25 px/s). Không chuẩn hóa lại thành tốc độ đầy.
4. **Chống vướng góc (corner assist):** chỉ khi input **chỉ có một trục** (vd. moveX ≠ 0, moveY = 0) và bước theo trục đó bị chặn: thử dịch trục vuông góc ±d với d = 1, 2, …, `cornerAssistPx` (= 4). Lấy d nhỏ nhất mà ở vị trí lệch d (a) không chạm và (b) bước theo trục chính đi được. Nếu cả hai phía cùng được ở cùng d → không trợ. Mỗi bước con chỉ lệch tối đa `min(d, |bước chính|)` px; trục chính đi khi đã đủ thoáng. Đi chéo thì không trợ (đã có trượt).
5. **Gỡ kẹt:** đầu mỗi tick, nếu hitbox đang chồng vật chặn (teleport debug, cửa đóng lên người, thùng bị đặt đè): tìm vị trí trống gần nhất trong bán kính `stuckSearchPx = 16` (bước 1 px; hòa thì thứ tự lên, trái, phải, xuống) và đặt vào đó. Không tìm được → tick đó bỏ qua va chạm cho riêng nhân vật/lính đó và ghi log `stuck` (một lần cho mỗi lần kẹt).
6. Biên bản đồ: ô ngoài bản đồ đã đặc nên kẹp biên chỉ còn là lưới an toàn.

Hằng số `COLLISION = { substepPx: 4, cornerAssistPx: 4, stuckSearchPx: 16 }` đặt ở `src/data/characters.ts`.

### 3.3. Lính không xuyên tường
- Lính tuần đi theo lộ trình bằng **cùng hàm di chuyển + va chạm** (hitbox 10×6, không Chui, thùng chặn).
- Tới điểm: khi tâm cách điểm ≤ `PATROL.arrivePx = 3` px → sang điểm kế.
- Kẹt: nếu trong `PATROL.stuckMs = 1000` ms khoảng cách tới điểm đích không giảm được ≥ 1 px → bỏ điểm đó, sang điểm kế, ghi log `patrol_stuck <uid>` (để level-designer sửa lộ trình). Không A\*.
- Tốc độ tuần × `PATROL.alertSpeedMul[canhGiac]` = `[1, 1,1, 1,2]` (GDD 5.3).

---

## 4. Chui (Tí qua ô thoáng) — phần di chuyển

Phần T-004 làm: cơ chế đi xuyên ô `V`. Phần T-005 làm: gợi ý nút E chung, **bắt quả tang +30**, ngắt hành động khi bị thấy, AI "Làm ngay".

| Khóa (`CRAWL_RULES`, `characters.ts`) | Giá trị |
|---|---|
| `durationMs` | 1000 |
| `maxTiles` | 2 (số ô `V` liên tiếp tối đa của một lối) |
| `entryReachPx` | 8 |
| `CHARACTERS[id].canCrawl` | chỉ `ti_sao = true` |

**Bắt đầu** (kiểm mỗi tick), cần đủ:
1. Nhân vật có `canCrawl`, đang có người cầm, không đang Chui, không bận hành động khác.
2. `interact` (E) đang giữ **và** vừa chuyển từ thả sang giữ khi đang cầm nhân vật này (sườn lên; xem 7.1 về đổi nhân vật).
3. Ô kề theo `dir` của ô chứa tâm hitbox là `V`, và khoảng cách từ tâm hitbox tới mép gần của ô đó ≤ 8 px.
4. Đi tiếp theo `dir`: k ô `V` liên tiếp (1 ≤ k ≤ 2), rồi một **ô lối ra** không đặc, và hitbox đặt ở tâm ô lối ra không chạm thùng.
Thiếu điều 4 → không bắt đầu, bong bóng "Lối ra bị chặn." (2000 ms, chỉ máy người cầm).

**Trong lúc Chui:**
- Vị trí nội suy thẳng từ điểm xuất phát (đã kéo về đường giữa của lối theo trục vuông góc) tới tâm ô lối ra trong 1000 ms. Không đọc input di chuyển, không gọi va chạm.
- `noiseLevel = N1`, và tính là **việc cấm** cho điều kiện (a) phản ứng tiếng động (mục 6). Phát sự kiện metrics `forbidden_action_start` lúc bắt đầu.
- Nón nhìn vẫn xét Tí bình thường (ô `V` chặn nhìn nên lúc ở trong lối thì thường bị che).
- Ghi vào vệt bước một **điểm cắt** (mục 8.2).

**Thả E trước 1000 ms** → hủy: Tí về ngay điểm xuất phát (trước khi kéo về đường giữa), không giữ tiến độ.
**Đổi nhân vật khỏi Tí trong lúc Chui** → Chui tự chạy tới hết, Tí ra ở lối ra rồi chuyển AI Chờ.
**Sự kiện tự động** (đổi giai đoạn, điểm danh) không cắt ngang Chui; Chui luôn kết thúc ở lối ra hoặc điểm xuất phát.

Trạng thái mới trên `ActorState`: `crawl: { fromX, fromY, toX, toY, elapsedMs } | null`.

---

## 5. Nón nhìn & phát hiện

### 5.1. Hình học (số liệu `ENEMY_STATS`, đã có)
- Đỉnh nón = tâm hitbox chân lính; hướng `angleDeg` (0 = đông, 90 = nam, y hướng xuống).
- Nhân vật **trong nón** khi: khoảng cách tâm–tâm ≤ tầm (ngày `visionRangePx`, đêm `visionNightPx` = 48 px ở giai đoạn giờ ngủ và `night30_m1`) **và** |lệch góc| ≤ `visionAngleDeg / 2`.
- Vòng sáng đèn ban đêm: để sau (M2; M1 không có đèn trên bản đồ).

### 5.2. Đường nhìn (tia từ tâm lính tới tâm hitbox chân nhân vật)
Bị **chặn** khi tia:
1. đi qua bất kỳ ô có `blocksSight: true` (duyệt mọi ô tia chạm — supercover, không phải Bresenham thưa). Tia đi **đúng qua đỉnh chung** của hai ô chéo nhau → chặn nếu **một trong hai** ô chặn nhìn (không nhìn lọt khe chéo);
2. cắt hộp 16×16 của một **thùng**;
3. đi trong khoảng ≤ 40 px của tâm một nồi nước lá đang tỏa hơi (`herbPotsActive`, `remainingMs > 0`) — kể cả khi lính hoặc nhân vật đứng trong hơi.

Không chặn: song sắt `=`, cửa sắt khóa `i`, cửa mở `D`/`I`, sàn. Ô `V` và cửa gỗ đóng `d` chặn.
T-004 cũng **trừ `remainingMs`** của `herbPotsActive` mỗi tick và xóa phần tử về 0 (đặt nồi là T-005).

Hàm thuần `canSee(state, enemy, actorId): boolean` ở `sim/vision.ts` (file mới của gameplay); T-010 và phần vẽ nón dùng lại.

### 5.3. Thời gian thấy & Nghi ngờ (chuyển hằng số ra `src/data/suspicion.ts`)

| Khóa | Giá trị | GDD |
|---|---|---|
| `vision.nearFraction` | 0,5 (nửa gần = khoảng cách ≤ 0,5 × tầm) | 5.1 |
| `vision.nearMs` / `vision.farMs` | 300 / 600 | 5.1 |
| `vision.lostResetMs` | 1000 | (mới, đề xuất) |
| `seenSuspiciousInstant` | +15 | 5.3 |
| `seenSuspiciousPerSec` | +10 | 5.3 |
| `seenForbidden` | +40 | 5.3 |
| `caughtAction` · `absentRollcall` · `searchFound` · `informerReport` · `khaiExplain` · `haiLoSilence` | 30 · 50 · 30 · 30 · −30 · +30 | 5.3 (chỉ khai báo, T-005+ dùng) |
| `max` · `cellarAt` · `cellarReleaseAt` | 100 · 100 · 50 | 5.3 (T-005) |
| `caiHuaSeenMul` | 1,5 | 5.8.3 (T-007) |

Luật mỗi cặp (lính, nhân vật) — trạng thái lưu trong `EnemyState.sight[actorId] = { exposureMs, seen, lostMs }`:
1. Mỗi tick nhân vật trong nón **và** có đường nhìn: `exposureMs += 50`. Không thấy: `exposureMs = 0` (phải nhìn liên tục).
2. Ngưỡng tính lại mỗi tick theo khoảng cách hiện tại: ≤ nửa gần → 300 ms, xa hơn → 600 ms. `exposureMs ≥ ngưỡng` và `seen = false` → **bắt đầu một lần bị thấy** (`seen = true`).
3. Lúc bắt đầu lần bị thấy, theo loại khu của nhân vật (`getActorZone`):
   - Hợp lệ: không gì cả.
   - Khả nghi: +15 ngay, rồi +10/s (0,5 mỗi tick) **trong các tick còn thấy**. Lính hiện "?".
   - Cấm: +40 **một lần**; không cộng theo giây. Lính hiện "!". Dẫn về nơi hợp lệ (hoạt cảnh 3 s) là **T-005**; trong lúc chưa có, mỗi nhân vật chỉ nhận tối đa một lần +40 cho mỗi lần **ở liên tục** trong nơi cấm (cờ `forbiddenPenaltyGiven` trên `ActorState`, xóa khi loại khu đổi khỏi "cấm").
4. Đang `seen` mà mất dấu: `lostMs += 50`; thấy lại trước 1000 ms → tiếp tục (không +15 lại, không chờ ngưỡng). Mất dấu ≥ 1000 ms → `seen = false`, lần sau phải qua ngưỡng và +15 lại.
5. Nghi ngờ kẹp 0–100. Chạm 100 → biệt giam là T-005 (T-004 chỉ kẹp).
6. **Ai bị xét** (GDD 5.9.7): nhân vật có người cầm; AI **Chờ**; AI **Theo** chỉ khi người dẫn của nó đang `seen` bởi ít nhất một lính trong tick này; AI **Theo lịch** không bao giờ.

### 5.4. Nhịp xoay gác đứng (chuyển ra `src/data/enemies.ts`)
- `GUARD_POST = { turnIntervalMs: 4000, turnStepDeg: 90 }`.
- Trường tùy chọn mới trong `EnemySpawnDef`: `postAngles?: number[]` — gác xoay vòng qua danh sách góc này mỗi 4000 ms; không khai báo → cộng 90° mỗi lần (như hiện nay); danh sách 1 góc → đứng yên một hướng. (Thêm trường = báo tech-lead trong PR; level-designer điền ở T-002.)
- Đồng hồ xoay **vẫn chạy** khi gác quay mặt vì tiếng N1; hết quay mặt, nón về đúng góc lịch xoay đang ở (GDD 5.8.3 ý 4). Khi gác rời chỗ đi xem (mục 6): đồng hồ dừng; về chỗ thì lấy lại góc lúc rời và đếm lại từ 0.

### 5.5. Vẽ nón (WorldScene)
Nón vẽ bằng tia: 1 tia mỗi 2° (nón 70° → 36 tia), mỗi tia dừng ở vật chặn nhìn đầu tiên (ô, thùng, hơi). Bán trong suốt, rìa chấm (art-style). Đêm dùng tầm 48 px. Nón phải khớp `canSee` (kiểm ở tiêu chí D6).

---

## 6. Lính nghe tiếng bước chân (N0–N2; N3 dũa thuộc T-005/T-007)

**Ai gây phản ứng** (GDD 5.1): chỉ nhân vật chính, có `noiseLevel ≥ 1`, và ít nhất một điều: (a) đang làm việc cấm (ở T-004: Chui), (b) đang ở nơi khả nghi hoặc cấm, (c) là ban đêm (giai đoạn giờ ngủ, `night30_m1`). AI Theo được miễn như 5.3 ý 6; AI Chờ đứng yên nên luôn N0.

**Tầm** (ô) = `earsRangeTiles(kind, 'N', mức, isM1)` × hệ số dồn, so với khoảng cách tâm–tâm / 16:
- giờ ngủ ×1,5 (`VOICE_PARAMS.earsMul.sleep`);
- mỗi đoạn song/cửa sắt trên tia (`countObstaclesOnRay(...).bars`) ×0,5;
- tường đá: `stone ≥ 1` → **không nghe** (N1, N2 không qua tường);
- cửa gỗ ×0,75 là [M2]: M1 bỏ qua.

**Phản ứng** (hằng số `NOISE_REACT` ở `enemies.ts`):

| Khóa | Giá trị |
|---|---|
| `turnMs` | 1500 |
| `investigateSpeed` | 60 px/s |
| `lookAroundMs` | 3000 |
| `sweepDeg` | 90 (quét 0 → +90 → −90 → 0, tuyến tính trong 3000 ms) |
| `postMaxLeaveTiles` | 6 |
| `patrolMaxLeaveTiles` | 10 |
| `returnTrailStepPx` / `returnTrailMax` | 8 / 64 |

- **N1** → lính đứng lại, quay mặt về vị trí nguồn 1500 ms, hiện "…". Nghe N1 lần nữa trong lúc quay → hướng theo nguồn mới, đếm lại 1500 ms. Hết → đi tiếp lộ trình.
- **N2** → **Đi xem** (hàm chung `startInvestigate(enemy, điểm, lý do)`, T-005 Huýt sáo và T-010 giọng dùng lại): rời lộ trình, đi 60 px/s (có va chạm) tới vị trí nguồn lúc nghe, hiện "?". Điểm đích bị kẹp trên đoạn thẳng để không xa quá **6 ô** từ điểm canh (gác đứng) hoặc **10 ô** từ chỗ rời lộ trình (lính tuần). Kẹt 1000 ms → coi như tới. Tới nơi: quét nón 3000 ms. Xong: **quay về theo vệt đã đi** (ghi điểm mỗi 8 px, tối đa 64 điểm, đi ngược) rồi tiếp tục lộ trình từ điểm đang hướng tới lúc rời / về điểm canh.
- Nghe N2 mới trong lúc Đi xem → đổi đích, quét lại từ đầu khi tới. N1 trong lúc Đi xem → bỏ qua.
- Trong lúc Đi xem và quét, lính **nhìn bình thường** (mục 5).
- Không cộng Nghi ngờ vì tiếng; chỉ "thấy" mới cộng. "Tản ra!" và mọi luật giọng: T-010.

---

## 7. Đổi nhân vật & màn tiêu đề

### 7.1. Đổi (phím 1–4, lệnh `switch_actor` đã có)
- Chơi đơn M1: đổi được giữa **Tí (1), Hai Lò (2), Út (4)**. Dữ liệu: `M1_START.playableActors = ['ti_sao', 'hai_lo', 'ut_ren']`. Phím 3 (Khải) ở M1 → từ chối, chữ "Thầy Khải chưa điều khiển được ở bản này." (2000 ms). Cơ chế viết cho đủ 4; M2 chỉ đổi dữ liệu.
- Đổi **tức thì** (cùng tick lệnh được áp). Không hồi chiêu.
- Bấm số của nhân vật đang cầm → không làm gì.
- Không đổi được sang nhân vật: đang có người khác cầm (online, đã có), đang ở hầm, đã bị bắt đêm 30. Từ chối kèm chữ ngắn.
- **Giữ phím di chuyển qua lần đổi:** engine **không** xóa `moveX/moveY/sneak/run` khi đổi (nhân vật mới đi ngay nếu người chơi vẫn giữ phím); chỉ đặt `interact = false` (để E đang giữ không kích Chui ở nhân vật mới). Sửa `applyCommand` hiện đang xóa toàn bộ input.
- Nhân vật vừa bị rời → AI **Chờ** tại chỗ (mục 8.3). *(Quyết định thiết kế: GDD 5.9.3 không ghi chế độ; Chờ giữ nguyên bố trí người chơi vừa dựng, vd. Hai Lò đứng canh nồi ở P3. Đề nghị Producer cho ghi vào GDD.)*
- Đang Chui mà đổi đi: xem mục 4.

### 7.2. Camera (chỉ ở `WorldScene`, không thuộc sim)
| Khóa (`src/data/camera.ts`, mới) | Giá trị |
|---|---|
| `deadzoneW` × `deadzoneH` | 32 × 24 px thế giới, giữa khung 480×270 |
| `switchMs` | 150 |
| `switchEase` | `Sine.easeInOut` |

- Bám **không trễ**: nhân vật trong vùng chết → camera đứng yên; ra khỏi → camera dịch đúng bằng phần vượt (nhân vật nằm trên mép vùng chết). Bỏ `lerp 0.18` hiện tại. Cuộn làm tròn px nguyên thế giới. Kẹp trong biên bản đồ (bản đồ nhỏ hơn khung → căn giữa).
- Đổi nhân vật: camera trượt từ vị trí hiện tại tới vị trí "nhân vật mới ở giữa" trong 150 ms; đích cập nhật mỗi khung nếu nhân vật mới đang đi. Đổi tiếp khi đang trượt → trượt mới bắt đầu từ vị trí hiện tại. Hết 150 ms → bám vùng chết. Mô phỏng không dừng trong lúc trượt.

### 7.3. HUD chân dung (GDD §9, phần cho đổi nhân vật)
- Góc dưới trái lớp UI: 4 ô theo thứ tự 1–4. Đang cầm: 48×48; còn lại 24×24. Mỗi ô: số phím, viền màu `keyColor`, nhãn trạng thái **"Bạn"** / **"Theo"** / **"Chờ"** / **"Lịch"**. Khải ở M1: tối màu + nhãn "Chỉ AI".
- Chưa có `ui-portraits` (T-003) → ô màu `keyColor` + chữ cái đầu tên.
- **Vạch thể lực** (đề xuất, GDD §9 chưa ghi): vạch 12×1 px dưới chân nhân vật đang cầm, chỉ hiện khi thể lực < 2000 hoặc đang khóa (khóa: màu xám). Lý do: người chơi phải biết vì sao đang chạy lại chậm.

### 7.4. Màn tiêu đề
- Chọn được Tí (1), Hai Lò (2), Út (4); mặc định Út (`M1_START.mainActor`). Thẻ Khải tối màu, ghi "Chỉ AI ở bản M1"; phím 3 và nhấp chuột vào thẻ Khải không đổi lựa chọn.
- Danh sách lấy từ `M1_START.playableActors` (không viết cứng trong scene).

---

## 8. AI Theo / Chờ (R)

### 8.1. Lệnh R
- Lệnh mới `ai_order` (thêm vào union `Command`; phím R ở `keyboardInput.ts`; móc debug `aiOrder()`).
- Đích: nhân vật **AI** (không ai cầm, không ở hầm, không bị bắt, có trong `playableActors`) **gần nhất** trong **5 ô** (80 px, tâm–tâm) của nhân vật người ra lệnh đang cầm. Hòa → theo thứ tự 1–4.
- Chuyển: `schedule → follow`, `wait → follow`, `follow → wait`. `follow` thì `followLeader` = nhân vật của người ra lệnh.
- Không có ai trong 5 ô → chữ "Không có ai gần để gọi." (1500 ms), không đổi gì.
- Bong bóng trên đầu AI 1500 ms: "Theo." / "Chờ đây." (narrative-writer có thể đổi lời trong `story*.ts`; chữ tạm như trên).

Hằng số `AI_RULES` (`src/data/ai.ts`, mới): `orderRangeTiles 5 · followGapPx 20 · trailStepPx 4 · trailMax 64 · stuckMs 1000 · waitShadowRangeTiles 3`.

### 8.2. Theo
- Người dẫn (nhân vật đang có người cầm) ghi **vệt bước** `trail: {x, y, cut?}[]` mỗi khi đi xa điểm ghi cuối ≥ 4 px; giữ 64 điểm mới nhất (≈ 256 px). Teleport debug xóa vệt. Bắt đầu Chui → thêm điểm `cut: true` ở điểm xuất phát.
- Người theo thứ k (k = 1, 2, … theo thứ tự nhận lệnh Theo cùng một người dẫn) đi lần lượt qua các điểm vệt, dừng khi **quãng đường dọc vệt** từ nó tới người dẫn ≤ 20 × k px.
- Lúc mới nhận lệnh: đi thẳng (có va chạm) tới điểm vệt gần nó nhất rồi theo vệt.
- Kiểu đi chép người dẫn trong tick: dẫn rón rén → theo rón rén (N0); dẫn chạy → theo chạy bằng tốc độ và thể lực **của chính nó**; còn lại đi thường. Theo dùng cùng va chạm với người chơi.
- **Thôi Theo → Chờ** (bong bóng "…"): tới điểm `cut`; kẹt ≥ 1000 ms; người dẫn không còn ai cầm (người chơi đổi sang nhân vật khác); người dẫn vào hầm/bị bắt. Riêng trường hợp người chơi đổi **sang chính người theo**: nó thành "Bạn", các người theo khác chuyển sang theo nó? **Không** — chuyển Chờ (đơn giản, đoán được).
- Miễn phát hiện: 5.3 ý 6 và mục 6.

### 8.3. Chờ
- Đứng yên. Nếu bản đồ có **ô bóng tối đánh dấu** trong 3 ô (48 px, tâm hitbox → tâm ô) thì đi (đi thường, có va chạm) tới ô gần nhất rồi đứng; hòa → y nhỏ hơn, rồi x nhỏ hơn. Kẹt 1000 ms → đứng tại chỗ.
- Cần trường mới `LevelDef.shadowSpots?: TilePoint[]` (mặc định rỗng → chỉ đứng yên). level-designer điền ở T-002.
- AI Chờ bị xét nhìn bình thường (có thể bị thấy ở nơi khả nghi/cấm — GDD 5.9.7).

### 8.4. Theo lịch
Đường ray theo lịch là **T-005**. Ở T-004, `schedule` = đứng yên và không bị xét nhìn/tiếng (đúng GDD "không bao giờ tăng Nghi ngờ"). Đầu ván cả 3 nhân vật không cầm ở `schedule`.

---

## 9. Trường hợp biên (đã chốt)

| Tình huống | Kết quả |
|---|---|
| Đi vào khe 1 ô (16 px) lệch ≤ 4 px | Corner assist kéo vào, đi lọt |
| Lệch 5–6 px vào khe 1 ô | Không trợ, dừng sát tường (phải căn lại) |
| Hai ô đặc chạm nhau ở góc (bàn cờ) | Không lọt qua góc; nhìn cũng không lọt |
| Chạy thẳng vào tường từ xa | Dừng sát mép, không nảy, không lọt, không rung qua lại |
| Thùng bị đặt đè lên nhân vật / cửa đóng lên người | Gỡ kẹt 3.2 ý 5 |
| Tí đi bộ vào ô `V` không bấm E | Bị chặn như tường |
| Tí bấm E khi Hai Lò/Út đứng cạnh ô `V` | Hai Lò/Út: không có gì |
| Lối ra ô thoáng có thùng | Không Chui, "Lối ra bị chặn." |
| Lối ô thoáng dài 3 ô `V` | Không Chui (maxTiles 2) — level-designer không vẽ lối > 2 |
| Lính tuần có lộ trình đi xuyên tường (lỗi bản đồ) | Không xuyên; kẹt 1000 ms → sang điểm kế, log `patrol_stuck` |
| Nhân vật đứng ngay sau thùng, lính bên kia | Không thấy |
| Nhân vật sau song sắt, trong tầm & nón | Thấy |
| Nhân vật và lính đều trong hơi nồi | Không thấy |
| Chạy trong khu hợp lệ ban ngày cạnh lính | 0 phản ứng (GDD 5.1 ví dụ Út) |
| Đi thường ở khu khả nghi, lính tuần cách 1,9 ô, có 1 tường đá giữa | 0 phản ứng |
| Đổi nhân vật khi đang giữ W | Nhân vật mới đi lên ngay |
| Bấm 1–4 khi đang chạy | Thể lực nhân vật cũ giữ nguyên giá trị đang có |
| R khi người theo đang Theo người khác (online) | Đổi `followLeader` sang người ra lệnh |
| Người dẫn đứng yên lâu | Người theo đứng cách 20 px dọc vệt, không xô vào |
| Hai người theo một người dẫn | Cách 20 px và 40 px, không chồng nhau |

---

## 10. Bản đồ thử `t004_fixture` (gameplay-programmer tạo, không vào danh sách màn chơi)

File `src/data/levelsTest.ts`, đăng ký `LEVELS['t004_fixture']`; `createM1InitialState` nhận thêm `levelId?` và móc debug `newGame(seed, actor, levelId?)`. Lưới 24×12 (tọa độ ô; tâm ô = 16·t + 8):

```
   x 0         1         2
     012345678901234567890123
y 0  ########################
y 1  #..........#...........#
y 2  #..........#...........#
y 3  #...##.....V.....=.....#
y 4  #...##.....#.....=.....#
y 5  #..........#.....=.....#
y 6  ######.#####...........#
y 7  #..........#..#........#
y 8  #..........#...#.......#
y 9  #..........VV..........#
y10  #..........#...........#
y11  ########################
```

- Phòng A (x1–10, y1–5): không zone → `defaultZone { name: 'Phòng thử A' }` (hợp lệ). Cột 2×2 ở (4–5, 3–4). Khe 1 ô ở (6,6).
- Phòng C (x1–10, y7–10): zone `{ id: 'test_cam', rect: {x:1,y:7,w:10,h:4}, alwaysForbidden: true }`.
- Phòng phải (x12–22, y1–10): zone `{ id: 'test_khac', rect: {x:12,y:1,w:11,h:10} }` → khả nghi trong giờ lao động. Song sắt cột x17, y3–5. Cặp ô chéo (14,7)–(15,8). Ô thoáng 1 ô (11,3); ô thoáng 2 ô (11–12, 9).
- `actorSpawns`: Tí (2,2), Hai Lò (3,2), Khải (1,5), Út (8,2).
- `crates`: `crate_t1` (8,8).
- `enemySpawns`:
  - `g_post` gác đứng (20,4), góc 180, `postAngles: [180]`.
  - `g_rot` gác đứng (16,1), góc 90 (xoay mặc định).
  - `g_patrol` lính tuần (13,10), lộ trình `R_test: [(13,10),(21,10)]`.
  - `g_wall` lính tuần (3,9), lộ trình `R_wall: [(3,9),(3,2)]` (cố ý xuyên tường y6).
- `soundMasks`, `interactables`: rỗng. `shadowSpots: [(9,1)]`.

Mọi tiêu chí dưới dùng bản đồ này trừ khi ghi "bản đồ M1". Giờ lao động: `setClock(7, 0)`. Đặt lính: `set('enemies.<i>.x', …)`.

**Móc debug cần thêm** (TECH §8.2, đi qua lệnh `debug` nếu sửa trạng thái): `teleportPx(actor, x, y)` · `aiOrder()` · `newGame(seed, actor, levelId)` · đọc: `canSee(enemyUid, actorId)` (chạy trên bản sao) · `camera()` → `{ scrollX, scrollY, switching }`.

---

## 11. Ngoài phạm vi T-004

- Câu đố, tương tác E (trừ Chui), bắt quả tang +30, dẫn về khi bị thấy ở nơi cấm, biệt giam, đẩy thùng, đặt nồi nước lá, kỹ năng Q (Huýt sáo…), "Làm ngay", Theo lịch có đường ray — **T-005**.
- Mọi thứ về **giọng**: V0–V3, trần an toàn, đèn dầu, "Tản ra!", hồi 20 s / 8 s vì giọng, khóe mắt gác — **T-010**. Gõ tường, Trò chuyện — T-006.
- Đuổi/bắt đêm 30, N3 dũa, pháo che — T-005/T-007.
- Va chạm nhân vật–nhân vật; A\*; tay cầm, điện thoại; đổi phím; vòng sáng đèn đêm; lệch hướng nhìn 15% ở điểm dừng (6.1) — để sau.
- Online (máy khách dự đoán bằng `moveActor`) — T-009, nhưng mọi luật trên phải nằm trong sim để dùng lại được.

---

## 12. Tiêu chí hoàn thành

Mặc định: bản đồ `t004_fixture`, `pause()` rồi `step(n)`, so sai số ±0,01 px; "tick" = 50 ms.

**A. Tốc độ & thể lực**
- A1 [TĐ] Út `teleportPx(104, 24)`, giữ `moveX:1` 10 tick → Δx = 32,00. Từ (104, 24) giữ `moveX:1, moveY:1` 10 tick → Δx = Δy = 22,63. Rón rén 10 tick → Δx = 16,00. Tí đi 10 tick → 36,00.
- A2 [TĐ] Út `teleportPx(200, 152)`, giữ `moveX:1, run:true`: tick 1–20 mỗi tick +5,00; `running = true` ở tick 1–40 (kể cả khi đã chạm tường phải, vì thể lực tính theo phím di chuyển đang giữ), `running = false` từ tick 41, `runCooldownMs` = 3000 sau tick 40; sau 60 tick tiếp (vẫn giữ Space) `runStaminaMs` = 2000 và tick kế `running = true`.
- A3 [TĐ] Chạy 20 tick rồi thả Space → sau đúng 30 tick `runStaminaMs` = 2000.
- A4 [TĐ] Giữ Shift + Space khi đi: tốc độ rón rén, `runStaminaMs` không đổi. Giữ A + D: không dịch chuyển.

**B. Va chạm**
- B1 [TĐ] Út `teleportPx(152, 40)`, `moveX:1` 20 tick → x = 171,00, y = 40,00 (mép phải hitbox = 176 = mép tường x11).
- B2 [TĐ] Từ (171, 40) giữ `moveX:1, moveY:1` 40 tick → x = 171,00; y tăng 2,263/tick tới y = 93,00 rồi đứng (đáy hitbox = 96).
- B3 [TĐ] Corner assist: Út `teleportPx(40, 81)` (đỉnh hitbox lấn đáy cột 2 px), `moveX:1` 30 tick → y = 83,00 và x ≥ 120. Đối chứng `teleportPx(40, 78)` (lấn 5 px) → dừng ở x = 59,00, y = 78,00.
- B4 [TĐ] Khe 1 ô: Út `teleportPx(104, 72)`, `moveY:1` 30 tick → x = 104,00, y ≥ 150. Lệch `teleportPx(108, 72)` → đi lọt, x cuối = 107,00.
- B5 [TĐ] **Bất biến:** trong mọi tiêu chí của T-004 và một bản ghi 2400 tick đi ngẫu nhiên có chủ đích (QA ghi: chạy dọc mọi tường, chéo vào cặp ô (14,7)–(15,8), vào khe (6,6), vào ô `V` không bấm E), sau **mỗi** tick không nhân vật (trừ lúc Chui) và không lính nào có hitbox chồng ô đặc hoặc hộp thùng.
- B6 [TĐ] Chống xuyên khi chạy: Tí `teleportPx(24, 24)`, `moveX:1, run:true` 40 tick → x = 171,00 (không qua x11).
- B7 [TĐ] Gỡ kẹt: `teleportPx` Út vào giữa ô (4,3) → tick sau hitbox không chồng ô đặc, độ dời ≤ 16 px.
- B8 [TĐ] Thùng chặn: Út từ (6,8) `moveX:1` → dừng với mép phải hitbox = 128 (mép trái thùng (8,8)).
- B9 [NG] Người thử chạy/đi dọc mọi loại tường và góc của bản đồ M1 trong 3 phút: không lần nào "kẹt vô cớ", rung, giật hay lọt; đi vào cửa 1 ô dễ dàng.

**C. Chui**
- C1 [TĐ] Tí ở (168, 56), giữ `moveX:1` 1 tick (bị chặn, `dir = right`), rồi `moveX:0, interact:true` → sau 20 tick Tí ở (200, 56); `noiseLevel` = 1 trong lúc Chui; có sự kiện metrics `forbidden_action_start`.
- C2 [TĐ] Như C1 nhưng thả E ở tick 10 → Tí về (168, 56) ở tick 11.
- C3 [TĐ] Tí đi bộ `moveX:1` 40 tick vào (11,3) không E → x = 171,00. Hai Lò ở (168,56) làm như C1 → không di chuyển.
- C4 [TĐ] Ô thoáng 2 ô: Tí ở (168, 152) hướng phải, giữ E → sau 20 tick ở (216, 152).
- C5 [TĐ] Đặt thùng ở lối ra (`set('cratePositions.crate_t1', {x:216,y:152})`) → C4 không bắt đầu; log/bong bóng "Lối ra bị chặn."
- C6 [TĐ] Bắt đầu C1 rồi `switchActor('ut_ren')` ở tick 5 → tick 20 Tí ở (200,56), `aiMode = 'wait'`.

**D. Nón nhìn & Nghi ngờ** (giờ lao động `setClock(7,0)`)
- D1 [TĐ] Út ở (248, 72) (sau song, cách `g_post` 80 px, nửa xa) → `canSee` = true; sau đúng 12 tick Nghi ngờ = 15; sau 20 tick nữa = 25 (±0,5).
- D2 [TĐ] Út ở (296, 72) (cách 32 px, nửa gần) → +15 ở tick 6.
- D3 [TĐ] Thùng ở (296, 72), Út ở (248, 72) → `canSee` = false, Nghi ngờ giữ nguyên sau 40 tick. Bỏ thùng → thấy.
- D4 [TĐ] `herbPotsActive = [{x:288, y:72, remainingMs:2000}]`, Út ở (248,72) → không thấy trong 40 tick đầu; ở tick 41–52 qua ngưỡng 600 ms → +15 (hơi đã tan).
- D5 [TĐ] Tường: đặt `g_post` ở (136, 56) góc 180, Út ở (56, 56) (sau cột) → không thấy. Đặt `g_post` ở (136, 40), Út ở (56, 40) → thấy. Khe chéo: `g_post` ở (264, 104) góc 135, Út ở (216, 152) — tia đi đúng qua đỉnh (240,128) giữa (14,7) và (15,8) → không thấy.
- D6 [NG] Nón vẽ trên màn khớp `canSee`: người thử đi quanh cột, thùng, song, hơi; không chỗ nào "nón không phủ mà vẫn bị thấy" hoặc ngược lại.
- D7 [TĐ] Út ở (56, 120) trong phòng C (nơi cấm), `g_wall` ở (56, 152) đang đi lên (góc 270, cách 32 px) → +40 ở tick 6, một lần; đứng tiếp 100 tick → không tăng thêm. Ra khỏi phòng C rồi vào lại, bị thấy → +40 lần nữa.
- D8 [TĐ] Phòng A (hợp lệ) trong nón một lính đặt vào đó → Nghi ngờ 0 sau 100 tick.
- D9 [TĐ] Mất dấu < 1000 ms rồi thấy lại → không +15 lần hai; ≥ 1000 ms → +15 lần hai sau ngưỡng.
- D10 [TĐ] `g_rot`: góc 90 → sau 80 tick 180 → sau 160 tick 270. `g_post` (`postAngles:[180]`) không đổi góc sau 400 tick.
- D11 [TĐ] Grep `src/sim/stealth.ts` và `src/sim/vision.ts`: không còn số `4000`, `10`, `15`, `25`, `40`, `300`, `600`, `1500`, `3000`, `60` làm hằng số gameplay (chỉ đọc từ `src/data/`).

**E. Lính & tiếng bước**
- E1 [TĐ] `g_wall` chạy 1200 tick: tâm luôn có y ≥ 115,00 (đỉnh hitbox không qua đáy tường hàng 6; không bao giờ vào phòng A); log có `patrol_stuck g_wall`.
- E2 [TĐ] Giờ lao động, Út ở phòng phải đi thường cách `g_patrol` 1,8 ô → lính dừng, quay mặt về Út, 30 tick sau đi tiếp. Rón rén cùng chỗ → không phản ứng. Đi thường cách 2,2 ô → không phản ứng.
- E3 [TĐ] Út chạy cách `g_patrol` 3,5 ô (phòng phải) → `alertState = 'investigate'`, lính đi 3,0 px/tick tới điểm nghe, quét 60 tick, đi ngược vệt về, tiếp lộ trình. Trong suốt quá trình không chồng tường (B5).
- E4 [TĐ] Út chạy ở phòng A (hợp lệ, ban ngày) sát `g_patrol` đặt sang phòng A → 0 phản ứng.
- E5 [TĐ] Út đi thường ở phòng A sát tường x11, `g_patrol` đặt ở (200, 40) phía bên kia tường (cách 1,8 ô, có 1 bức đá) → 0 phản ứng. Qua song x17: Út ở (266, 72), `g_patrol` đặt ở (294, 72) (cách 1,75 ô, 1 đoạn song): đi thường → 0 phản ứng (tầm N1 = 2 × 0,5 = 1 ô); chạy → Đi xem (tầm N2 = 4 × 0,5 = 2 ô); lính kẹt ở song 1000 ms rồi quét tại chỗ.
- E6 [TĐ] Gác đứng `g_post` (328, 72), Út chạy qua lại quanh (328, 160) (cách 5,5 ô, không vật cản) → đi xem; tâm gác không bao giờ cách điểm canh > 96 px; về chỗ lấy lại góc 180.

**F. Đổi nhân vật, camera, tiêu đề**
- F1 [TĐ] `switchActor('hai_lo')` → `players.local.actorId = 'hai_lo'` ở tick kế; Út `aiMode = 'wait'` và đứng yên 200 tick. Đang giữ `moveX:1` qua lần đổi → Hai Lò dịch +2,9 ngay tick đầu.
- F2 [TĐ] `switchActor('thay_khai')` ở M1 → `actorId` không đổi, log từ chối.
- F3 [TĐ] Tiêu đề: `M1_START.playableActors` có đúng 3 id; phím 3 / nhấp thẻ Khải không đổi lựa chọn [NG phần nhìn: thẻ Khải tối, ghi "Chỉ AI ở bản M1"].
- F4 [TĐ] `camera()` (bản đồ M1): nhân vật đi 10 px trong vùng chết → `scrollX` không đổi; đi tiếp ra khỏi vùng chết → camera dịch đúng phần vượt, không trễ.
- F5 [TĐ] Đổi nhân vật xa nhau ≥ 200 px: `switching = true` trong 150 ms (±1 khung), sau đó nhân vật mới ở giữa khung (±1 px) và `switching = false`.
- F6 [NG] Đổi qua lại liên tục 1–2–4 mười lần: camera mượt, không giật, không nhảy cóc; chân dung HUD to/nhỏ và nhãn Bạn/Theo/Chờ/Lịch đúng.

**G. AI Theo / Chờ**
- G1 [TĐ] Cầm Út ở (136,40), Hai Lò ở (56,40) đang `schedule`: `aiOrder()` → Hai Lò `follow`, `followLeader = 'ut_ren'`. `aiOrder()` lần nữa → `wait`.
- G2 [TĐ] Hai Lò cách 6 ô → `aiOrder()` không đổi gì.
- G3 [TĐ] Út dẫn Hai Lò đi từ phòng A qua khe (6,6) xuống phòng C rồi đứng yên 60 tick: Hai Lò tới phòng C, quãng đường dọc vệt tới Út ∈ [18, 23] px, không chồng tường ở mọi tick.
- G4 [TĐ] Út rón rén → Hai Lò `sneaking = true`, `noiseLevel = 0`.
- G5 [TĐ] Tí dẫn Hai Lò, Tí Chui qua (11,3) → Hai Lò dừng trước ô thoáng, chuyển `wait`.
- G6 [TĐ] Miễn phát hiện: Hai Lò `follow` đứng trong nón `g_wall` ở phòng C, Út ngoài nón → Hai Lò Nghi ngờ 0. Cho Út vào nón tới khi `seen` → từ tick đó Hai Lò cũng bị xét (+40).
- G7 [TĐ] Hai Lò `wait` trong nón `g_wall` ở phòng C → +40.
- G8 [TĐ] Hai Lò `wait` ở (120, 24) → tự đi vào tâm ô bóng tối (9,1) = (152, 24) rồi đứng.
- G9 [TĐ] Hai người theo (Hai Lò rồi Út, người dẫn Tí): đứng yên 60 tick → cách Tí dọc vệt ≈ 20 và ≈ 40 px.
- G10 [NG] Người thử dẫn AI đi vòng bản đồ M1 3 phút: AI không kẹt ở cửa/góc quá 1 lần; cảm giác "đi theo" chứ không "dính" hay "lạc".

**H. Chung**
- H1 [TĐ] `replay(getRecording())` của mọi kịch bản trên → `matches: true`.
- H2 [TĐ] `SCHEMA_VERSION` tăng; `JSON.parse(JSON.stringify(state))` tương đương (trường mới `crawl`, `trail`, `sight`, `followLeader`, `noiseLevel`, `forbiddenPenaltyGiven` đều là dữ liệu thuần).
- H3 [TĐ] `npm run build` qua.
- H4 [NG] Trên bản đồ M1 (sau T-002): không còn đi xuyên tường ở bất kỳ đâu (lỗi Producer đã xác nhận).

---

## 13. Việc còn mở cho Producer
1. GDD §13 M1: "Khải chỉ AI theo lịch" ↔ backlog "đổi 4 nhân vật". Spec theo GDD: cơ chế 4, dữ liệu M1 cho 3. Cần Producer xác nhận.
2. Nhân vật vừa bị rời → **Chờ** (GDD chưa ghi). Đề nghị ghi vào GDD 5.9.3 sau khi đợt sửa C1–C4 xong.
3. Vạch thể lực chạy chưa có trong GDD §9 — đề xuất thêm.
4. Trường dữ liệu mới cần tech-lead / level-designer biết: `EnemySpawnDef.postAngles?`, `LevelDef.shadowSpots?`, `CharacterConfig.canCrawl`, file mới `src/data/suspicion.ts`, `ai.ts`, `camera.ts`, `levelsTest.ts`.
5. `RUN_RULES.regenPerMs` 0,65 → 2/3 (designer đổi trong file dữ liệu khi gameplay bắt đầu T-004).
