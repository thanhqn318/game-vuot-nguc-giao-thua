# T-006 — W3 gõ tường (12 từ), Trò chuyện, Cảnh Hai Lò 17:30, H3 rút gọn, Tư Kéo & manh mối, Trao đồ qua song (C1)

> Người viết: Studio Production Spec (đối chiếu trực tiếp `GDD.md` v1.4, `story.md`, `levels/m1-k1-k3.md`, `AUDIO.md`, `TECH.md`) · Ngày: 2026-12-01  
> Người làm: `gameplay-programmer` · Người kiểm: `qa-tester` (`docs/qa/T-006.md`)

---

## 1. Mục tiêu & Ranh giới

T-006 hoàn thiện **nửa sau ngày 28 Tết** (hội thoại, tình cảm nhóm, chỉ điểm & Nghe lỏm, cảnh riêng 17:30, Hội ý H3 19:00, gõ tường W3 20:00) cùng **trao đồ qua song sắt (C1)**:
- **W3 gõ tường & bàn gõ 12 từ:** gõ tự do (nhịp ngắn `< 200 ms`, dài `>= 350 ms`, ngắt từ `>= 700 ms`, hết câu `>= 1500 ms`), nút chọn từ đã học trên bàn gõ, 5 âm sắc chốt Đợt 4 (`sfx-knock_wood/bowl/stone/iron/cellar` + `_long`), Út dạy `"Ai"`, `"Đâu"` (12:00–14:00 ở xưởng), và sự kiện **W3** lúc `20:00` tại góc gõ buồng nam `(5,9)` mở 4 từ W3 (`Giờ`, `Đêm`, `Lính`, `Mái`), manh mối 2 (nhịp bước 3 ngắn), và cờ `W3`.
- **Trò chuyện theo cặp (`meal` & `evening`) + Gắn bó + Út nhận ra:** đủ 6 cặp ngày 28 từ `story §11`, `+5` gắn bó, tối đa `1 lần/cặp/ngày` và `1 lần/nhân vật/ngày`; nút mờ `"Có người đứng gần"` khi nghi phạm trong `3 ô` (nhấn vẫn bị `+20` Nghe lỏm); Út tự nhận ra Tư Kéo khi đứng `<= 32 px`.
- **Cảnh riêng Hai Lò `17:30` (`bath`):** mở cho người sở hữu thẻ Hai Lò (`originalOwner.hai_lo`, chơi đơn khi `mainActor === 'hai_lo'`), chọn **Khai** (`bep_khai = true`) hoặc **Im lặng**; AI tự quyết định theo `gan_bo.hai_lo < 50`; máy/khung khác thấy thông báo công khai `25 s`.
- **Hội ý H3 rút gọn (`19:00`):** dừng đồng hồ truyện ở `1140`, mở cửa buồng `(9,13)`/`(9,16)`, xếp hàng 13 người `M1_H3_LINE` mọi cặp người chơi cách nhau `>= 3` ô theo seed, 8 s đầu đổi chỗ tối đa `1` lần, Cai Hứa tuần `R_CAIHUA_H3`, bàn `15 s` solo / `30 s` online (H3 không có vòng Hội ý), bỏ phiếu `a) Nhận` vs `c) Im lặng` (bỏ `b` ở M1; AI Khải `b -> c`), phá hòa theo `gan_bo` cao nhất -> bốc que diêm `1 s`, lật phiếu `2 s`, lưu `h3Confessor` / `canhGiac +1` + `meetingLogs` (3 dòng).
- **Kẻ chỉ điểm Tư Kéo + manh mối 1 + Nghe lỏm (`lo_ke_hoach`):** đọc `bat_manh_moi` `(46,18)` giờ cơm -> manh mối 1; Tư Kéo thấy việc cấm / đồ cấm -> đếm `20 000 ms` đi báo (`+30 Nghi ngờ`, `Cảnh giác +1`, `flaggedForSearchToday`), huýt sáo `Q` hủy bộ đếm; thanh `eavesdropMeter` `0–100` (tăng khi trò chuyện / cuộc nói chuyện `>= 2` người trong `8 ô` / `5000 ms`), `> 50` phát `"xột xoạt"` + nghiêng tai, `100 -> lo_ke_hoach = true` khám tịch thu 1 đồ cấm chỗ giấu buồng nam (ưu tiên công cụ ⚒, bỏ qua `banh_tet`, **không** tăng Cảnh giác).
- **Trao đồ qua song sắt (`C1`):** mọi cặp ô 2 bên thanh song `=` / cửa sắt `i` (`M1_BAR_HANDOFFS`), chạm mép `<= 8 px`, tâm–tâm `<= 32 px`, tia qua `1` đoạn song, giữ `E` `1500 ms` (`N1`), chặn đồ nặng và túi đầy, bắt quả tang nếu đồ cấm.

### Ngoài phạm vi T-006 (KHÔNG làm ở đây)
- **T-007:** Toàn bộ diễn biến `night30_m1` (90 s pháo lẻ/liền, dũa song, nhấc song, lính đuổi/H3=a 35 s trong đêm, màn `"Sự thật"` mini, kết thúc). T-006 chỉ chuẩn bị dữ liệu đầu ra sạch (`puzzlesSolved.W3`, `cluesRead`, `h3Choice`, `h3Confessor`, `canhGiac`, `flags.bep_khai`, `flags.lo_ke_hoach`, `meetingLogs`) và hỗ trợ trao đồ qua song ở mọi giai đoạn (cả ban ngày lẫn đêm).
- **T-010:** Trần an toàn `Leff`, đếm tường giọng nói, `MicMeter` bậc B, Không mic + chữ thì thầm + ping, Thư thả, luật `"Tản ra"`, log T1–T5. T-006 chỉ cung cấp sẵn hàm thuần `recordConversationEavesdrop` (và cơ chế `voiceLevel >= 1` nếu có trong state) để T-010 nối mic thật vào là thanh Nghe lỏm tự chạy.

---

## 2. Dữ liệu tập trung `src/data/` (D11 — không đặt hằng số gameplay trong `src/sim/`)

### 2.1. `src/data/characters.ts`
- Thêm trường `knockAudioKey: 'wood' | 'bowl' | 'stone' | 'iron'` vào `CharacterConfig`:
  - `ti_sao`: `'wood'` (`sfx-knock_wood` / `sfx-knock_wood_long`)
  - `hai_lo`: `'bowl'` (`sfx-knock_bowl` / `sfx-knock_bowl_long`)
  - `thay_khai`: `'stone'` (`sfx-knock_stone` / `sfx-knock_stone_long`)
  - `ut_ren`: `'iron'` (`sfx-knock_iron` / `sfx-knock_iron_long`)
  - Ông Cả dùng `'cellar'` (`sfx-knock_cellar` / `sfx-knock_cellar_long`).

### 2.2. `src/data/items.ts` & `src/data/suspicion.ts`
- `INTERACT_RULES`:
  - `handoffBarsReachEdgePx: 8` (`<= 8 px` từ tâm hitbox chân tới mép ô song)
  - `handoffBarsCenterMaxPx: 32` (`tâm–tâm <= 32 px`)
  - `handoffBarsMs: 1500`
  - `pairTalkRangePx: 32` (`<= 32 px`)
  - `teachKnockRangeTiles: 2` (`<= 32 px`)
  - `teachKnockMs: 4000`
  - `teachKnockFromMinutes: 720`, `teachKnockToMinutes: 840` (`12:00–14:00`)
- `SUSPICION` / `INFORMER_RULES` (trong `src/data/suspicion.ts`):
  - `reportDelayMs: 20000` (báo cáo sau 20 s)
  - `eavesdropNearPairTiles: 3` (`48 px` — nút Trò chuyện báo `"Có người đứng gần"`, bấm vào `+20`)
  - `eavesdropConvEavesdropTiles: 8` (tụm >= 2 người trong 8 ô, giữ 5000 ms)
  - `eavesdropConvWindowMs: 5000`
  - `eavesdropPerSec: { 0: 0, 1: 4, 2: 10, 3: 20 }`
  - `eavesdropScriptedBonus: 20`
  - `eavesdropWarnAbove: 50` (trên 50 phát `"xột xoạt"` + nghiêng tai)
  - `eavesdropMax: 100`
  - `utRecognizeTiles: 2` (`32 px`)
  - `toolRaidPriority`: `['workshop_key', 'file', 'wax_mold', 'grapple', 'wire', 'potato_stamp', 'fake_pass']` (ưu tiên tịch thu công cụ khi `lo_ke_hoach` khám chỗ giấu).
- `FORBIDDEN_ACTIONS`: thêm `'handoff_contraband'` (tức trao đồ cấm qua song cũng tính bắt quả tang `+30` khi lính thấy).

### 2.3. `src/data/storyM1.ts` (mới — toàn bộ thoại & quy tắc kịch bản M1 ngày 28 lấy nguyên văn từ `docs/story.md`)
- `STORY_CLUES`:
  - `'clue_1'`: `"Biên nhận nhà xe Phước Thạnh — miễn tiền thuê tháng Chạp cho vợ Tư. Theo lời thầy Cai."`
  - `'clue_2'`: `"Nhịp bước chân Ông Cả gõ: ba nhịp ngắn, nhanh, liền nhau (bước người kéo xe)."`
  - `'ut_walk_tu_keo'`: `"Cái dáng đi này… Tư Kéo."`
- `PAIR_TALKS_DAY28`: 6 cặp (`hai_lo:ti_sao`, `hai_lo:thay_khai`, `hai_lo:ut_ren`, `ti_sao:ut_ren`, `thay_khai:ut_ren`, `thay_khai:ti_sao`), giữ đúng cặp câu `story §11`, `+5` gắn bó mỗi bên.
- `HAI_LO_PRIVATE_SCENE`: 6 khung lời Cai Hứa + 2 lựa chọn (`Khai` / `Im lặng`) + câu đáp + dòng công khai `25 000 ms` (`"Chú Hai Lò đang bị gọi lên văn phòng…"`).
- `H3_RULES`:
  - `startMinutes: 1140` (`19:00`)
  - `swapWindowMs: 8000`
  - `deliberateSoloMs: 15000`, `deliberateOnlineMs: 30000`
  - `flipAnimMs: 2000`, `tiebreakAnimMs: 1000`
  - `confessGanBoGain: 15`
  - `defaultInclination`: `{ ti_sao: 'c', hai_lo: 'a', thay_khai: 'c', ut_ren: 'a' }` (GDD §13: Khải `'b'` quy về `'c'`)
  - `persuadeThreshold`: `{ thay_khai: 50, other: 60 }`
  - `introLines`, `confessLines`, `caiHuaResultLines` từ `story §7.2.e`.
- `W3_STORY`:
  - `unlockMinutes: 1200` (`20:00`), `part1Frames` (1..4), `part2Frames` (`Ai · Đi · Đêm` + nhịp `tu_keo` `['.', '.', '.']` + lời Ông Cả).
- `KNOCK_RULES`:
  - `hearStoneWallsMax: 1` (nghe xuyên tối đa `1` bức tường đá giữa Buồng nam ↔ Hầm).

---

## 3. Trạng thái mô phỏng & Lệnh (`SCHEMA_VERSION = 6`)

### 3.1. `GameState` bổ sung (thuần JSON)
- `SCHEMA_VERSION = 6`
- `talkedPairsToday: string[]` (`["hai_lo:ti_sao", ...]`)
- `talkedActorsToday: ActorId[]`
- `dayChuProgress: number` (số lần Khải ↔ Tí Trò chuyện)
- `taughtKnockActors: ActorId[]` (đã học `Ai`, `Đâu` từ Út ở xưởng)
- `utRecognizedSuspect: boolean`
- `eavesdropRaidDone: boolean`
- `lastVoiceSpeakers: Array<{ actorId: ActorId; lastTick: number; level: VoiceLevel }>` (phục vụ kiểm `>= 2` người nói trong 5000 ms & 8 ô)
- `suspectReport: { suspectId: SuspectId; targetActorId: ActorId; remainingMs: number; reason: string } | null`
- `knockState`:
  - `taps: Array<{ kind: '.' | '-' | '?'; atMs: number }>`
  - `lastTapTick: number`
  - `recentWords: Array<{ actorId: ActorId | 'ong_ca'; words: string[]; rawPattern: string; timestampTick: number; muted: boolean }>`
  - `w3Stage: 'not_started' | 'part1_waiting_confirm' | 'part2_done'`
- `activePairTalk: { actors: [ActorId, ActorId]; lines: Array<{ speaker: string; text: string }>; remainingMs: number; eavesdropped: boolean } | null`
- `haiLoPrivate`: `{ triggered: boolean; modalOpen: boolean; ownerPlayerId: PlayerId | null; bannerRemainingMs: number; choice: 'none' | 'khai' | 'im' }`
- `h3State`:
  - `triggered: boolean`
  - `active: boolean`
  - `phase: 'intro' | 'deliberate' | 'tiebreak' | 'reveal' | 'done'`
  - `elapsedMs: number`
  - `phaseTimerMs: number`
  - `lineSlots: Record<ActorId, number>` (chỉ số `0..12` trong `M1_H3_LINE`, bảo đảm khoảng cách `>= 3` giữa mọi cặp nhân vật người chơi)
  - `swapUsed: Record<ActorId, boolean>`
  - `votes: Partial<Record<ActorId, 'a' | 'c'>>`
  - `aiVotes: Partial<Record<ActorId, { choice: 'a' | 'c'; persuaded: boolean }>>`
  - `tieBrokenByMatch: boolean`
- `h3Confessor: ActorId | null`
- `meetingLogs: string[]` (ghi 3 dòng tóm tắt Hội ý)

### 3.2. `Command` mới
- `knock_tap`: `{ durationMs: number }` (tạo `.` `<200`, `-` `>=350`, `?` giữa khoảng; hoặc chọn từ trực tiếp `{ quickWord: string }`)
- `knock_flush`: `{}` (chốt từ / câu ngay nếu cần trong test hoặc hết `wordBreakMs`)
- `w3_start`: `{}` (bắt đầu W3 lúc `>= 20:00` ở `knock_nam`)
- `pair_talk`: `{ targetActorId: ActorId }`
- `hai_lo_choice`: `{ choice: 'khai' | 'im' }`
- `h3_swap`: `{ dir: -1 | 1 }`
- `h3_vote`: `{ choice: 'a' | 'c' }`
- `handoff_bars`: `{ targetActorId: ActorId; bagIndex?: number; storyItemId?: StoryItemId }`

---

## 4. Hành vi & Trường hợp biên

1. **Trao đồ qua song sắt (`C1`):**
   - Kiểm tra 2 bên: cả 2 nhân vật đều không ở hầm/đêm bị bắt/bận/cảnh truyện; `Math.hypot(a.x - b.x, a.y - b.y) <= 32 px`.
   - Tìm ô song `=` hoặc cửa sắt `i` nằm trên tia nối `(a.x, a.y) -> (b.x, b.y)` (hoặc `M1_BAR_HANDOFFS`) sao cho `countObstaclesOnRay` có `stone === 0`, `wood === 0`, `bars + iron === 1`, và mỗi nhân vật cách mép ô song đó `<= 8 px` (`px` từ tâm hitbox chân tới cạnh `[tx*16 .. (tx+1)*16]`).
   - Giữ `E` `1500 ms` (`N1`) tại gần song / qua `handoff_bars`: thả `E` hoặc đi xa `> 36 px` -> hủy, đồ giữ nguyên.
   - Đồ nặng (`whetstone`, `grapple`, `herb_pot`) -> từ chối (`"Đồ nặng không qua song."`); túi người nhận đầy -> từ chối (`"Túi đầy."`); đồ cấm (`contraband: true`) -> gán `'handoff_contraband'` để lính thấy bắt `+30` & Tư Kéo thấy là báo cáo `20 s`.

2. **Bàn gõ tường 12 từ + Âm sắc + W3 (`20:00`) + Dạy gõ (`12:00–14:00`):**
   - Đứng ở `knock_nam (5,9)` hoặc `knock_ham (3,11)` (`<= 22 px`):
     - `durationMs < 200` -> `'.'`, `>= 350` -> `'-'`, giữa `[200..349]` -> `'?'`.
     - Khi dừng gõ `>= 700 ms` (hoặc gửi `knock_flush`): tra cụm `'.'`/`'-'` vào `KNOCK_WORDS`:
       - Không khớp hoặc có `'?'` -> từ `'?'`.
       - Khớp từ `W`: người chưa học từ `W` (chỉ kiểm tra trên tập `wordsLearned`) khi xem thấy `'?'`! (Với W3: người chơi xác nhận `Lính · Không · Mái` ở bước xác nhận W3 dù là bấm bàn gõ hay gõ nhịp `.`/`-` đều cộng vào chuỗi đang gõ).
     - Giao tiếp xuyên 1 bức tường đá: kiểm `countObstaclesOnRay(level, state, x0, y0, x1, y1).stone <= 1`.
     - Trong **W3** (`clockMinutes >= 1200`, tại `knock_nam`): xác nhận đúng chuỗi `Lính · Không · Mái` -> `puzzlesSolved.W3 = true`, thêm `['Giờ', 'Đêm', 'Lính', 'Mái']` vào `wordsLearned`, chạy phần 2 Manh mối 2 (`cluesRead.push('clue_2')`), log hoàn thành W3.
     - **Dạy gõ `Ai`, `Đâu`:** `12:00–14:00` ở `xuong`, `ut_ren` và một nhân vật khác đứng `<= 32 px`, người học giữ `E` `4000 ms` (hành động hợp lệ `teach_knock`, `N0`, không tốn lượt Trò chuyện, không cộng `ganBo` hay Nghe lỏm) -> thêm `'Ai'`, `'Đâu'` vào `wordsLearned` và ghi `taughtKnockActors`.

3. **Trò chuyện theo cặp + Út nhận ra Tư Kéo:**
   - Hợp lệ khi `phase === 'meal' || phase === 'evening'`, khoảng cách `<= 32 px`, cặp chưa nói hôm nay, cả hai chưa từng Trò chuyện hôm nay.
   - Mở `activePairTalk` (thoại từ `PAIR_TALKS_DAY28`), `+5` `ganBo` cho cả hai.
   - Nếu có `suspect` trong `48 px` (`3 ô`): HUD hiện nút mờ + cảnh báo `"Có người đứng gần"`; nếu vẫn thực hiện -> `eavesdropMeter = Math.min(100, eavesdropMeter + 20)`.
   - Khi `ut_ren` đứng `<= 32 px` gần `chiDiemId` (`tu_keo`) lần đầu: bật `utRecognizedSuspect = true`, thêm `'ut_walk_tu_keo'` vào `cluesRead`, phát dòng chỉ cho người cầm Út (`"Cái dáng đi này… Tư Kéo."`).

4. **Kẻ chỉ điểm Tư Kéo + Báo cáo `20 000 ms` + Nghe lỏm (`lo_ke_hoach`):**
   - Trong `stepEnemies`, khi `tu_keo` (`kind === 'suspect'`) thấy nhân vật có đồ cấm hiện hữu trong túi hoặc đang làm việc cấm (`isDoingForbiddenAction`): ngoài gắn `flaggedForSearchToday = true` (T-005), nếu chưa có `suspectReport` thì khởi tạo đếm ngược `20 000 ms` (`suspectReport`) + log `"[Tư Kéo] đi về phía văn phòng."` (ở M1 bỏ qua `H1=b`).
   - Nếu trong 20 s đó `tu_keo` bị Tí huýt sáo `Q` (`alertState === 'pause' || 'investigate'`) → **hủy `suspectReport`** ngay lập tức (`log`: chặn được Tư Kéo đi báo!).
   - Nếu đếm hết `20 000 ms` → `target.suspicion + 30`, `target.flaggedForSearchToday = true`, `increaseCanhGiac(state, 1, target.id, 'Bị Tư Kéo báo cáo')`, nếu Nghi ngờ chạm `100` đưa vào hầm biệt giam.
   - Khi `eavesdropMeter >= 100` -> `flags.lo_ke_hoach = true`; vào buổi tối (`evening` hoặc ngay lúc đạt `100` nếu đang ở `evening`) thực hiện 1 lần tịch thu 1 đồ cấm trong `stashes.buong_nam` (ưu tiên `toolRaidPriority`, bỏ qua `banh_tet`), giữ nguyên `canhGiac`.

5. **Cảnh riêng Hai Lò `17:30` & Hội ý H3 `19:00`:**
   - Đúng `17:30` (`bath`, `clockMinutes >= 1050`): kích hoạt `haiLoPrivate`. Nếu `state.originalOwner.hai_lo !== null` → mở bảng riêng cho đúng `ownerPlayerId` (chơi đơn khi `mainActor === 'hai_lo'`), dừng đồng hồ tới khi chọn **Khai** (`flags.bep_khai = true`) hoặc **Im lặng**; các máy khác chỉ thấy dòng công khai `25 s`. Nếu `originalOwner.hai_lo === null` (AI cầm Hai Lò) → AI tự chọn `'khai'` nếu `actors.hai_lo.ganBo < 50`, ngược lại `'im'`, và hiện dòng công khai `25 s`.
   - Đúng `19:00` (`clockMinutes >= 1140`): kích hoạt `h3State`:
     - Dừng đồng hồ truyện (`advanceClock`), bật `h3Active = true` (mở cửa `(9,13)`/`(9,16)` -> `'I'`).
     - Đặt 4 nhân vật lên `M1_H3_LINE` (`x = 24..36, y = 17`), các nhân vật do người chơi điều khiển được (hoặc toàn bộ 4 nhân vật) cách nhau `>= 3` ô theo `rng`. Cho `cai_hua_h3` đi `R_CAIHUA_H3` dọc hàng `y = 18` tốc `40 px/s`.
     - Trong `8 000 ms` đầu cho phép `h3_swap` (`-1` hoặc `+1`, mỗi người tối đa 1 lần, không dẫm lên vị trí nhân vật chính khác).
     - Hết thời gian bàn luận (`15 s` solo / `30 s` online, hoặc bấm chốt sớm ở test/người chơi đã chọn hết) -> áp phiếu AI (theo người dẫn nếu cùng khuynh hướng hoặc `ganBo` người dẫn >= 60 / Khải >= 50), tính kết quả `'a'` vs `'c'`, lật phiếu `2 s`, lưu `h3Confessor` (`'a'`) hoặc `canhGiac + 1` (`'c'`), ghi `3` dòng vào `meetingLogs`, tắt `h3Active` & `cai_hua_h3`, chạy tiếp đồng hồ!

---

## 5. Audio (`src/scenes/BootScene.ts` & `WorldScene.ts`)
- Preload bổ sung các file sẵn có từ T-003b (`docs/AUDIO.md`):
  - `sfx-knock_wood`, `sfx-knock_wood_long`, `sfx-knock_bowl`, `sfx-knock_bowl_long`, `sfx-knock_stone`, `sfx-knock_stone_long`, `sfx-knock_iron`, `sfx-knock_iron_long`, `sfx-knock_cellar`, `sfx-knock_cellar_long`
  - `sfx-rustle`, `sfx-dishes`, `sfx-gong_rollcall`, `sfx-gong_meal`.
- Phát âm thanh gõ tường đúng âm sắc nhân vật kèm `detune` ngẫu nhiên ±25 cent (trong khoảng `[-25, +25]`) ở phía client UI (`WorldScene`).

---

## 6. Giao diện (`UiScene.ts` & `WorldScene.ts`)
- Bảng gõ tường gọn bên cạnh HUD/Overlay khi ở gần `knock_nam`/`knock_ham` hoặc nhấn phím `K`: hiện phím gõ giữ-thả, chuỗi `.` / `-` hiện tại, phụ đề câu gõ, nút nhanh cho các từ đã học trong `wordsLearned` (`Có`, `Không`, `Đi`, `Đợi`, `Bếp`, `Đồ`, và sau khi mở: `Giờ`, `Đêm`, `Lính`, `Mái`, `Ai`, `Đâu`).
- Cửa sổ cảnh thoại ngắn (`activePairTalk`), cảnh riêng Hai Lò `17:30` (2 nút Khai / Im lặng, không đếm giờ trên nút chọn), giao diện **H3** (đồng hồ bàn luận, khuynh hướng AI, 2 nút bỏ phiếu kín `a) Nhận tội` / `c) Im lặng`, nút `Đổi chỗ`, lật phiếu `2 s`), bảng **Sổ / Manh mối** hiện `cluesRead` + `meetingLogs` + danh sách từ đã học + trạng thái `P3/P4/P5/W3`.
- Chú ý phông chữ `font-vn-18`: chỉ dùng ký tự có trong bảng glyph (`->`, không dùng Unicode `→` hay emoji).

---

## 9. Tiêu chí kiểm thử T-006 (§9 `[TĐ]` & `[NG]`)

| Mã | Loại | Nội dung kiểm thử |
|---|---|---|
| T006-A1 | `[TĐ]` | **Trao qua song (`C1`):** Tí ở `(14,9)` (hoặc `(9,12)`), Út ở `(16,9)` (hoặc `(9,14)`) — đứng 2 bên `=`/`i`, giữ `E` `30` tick (`1500 ms`, `N1`) → `file` / `banh_tet` chuyển thành công; trao `herb_pot` (nặng) bị từ chối; túi đầy bị từ chối; đứng `> 32 px` hoặc cách tường đá `#` bị từ chối; trao đồ cấm trước mặt lính → bắt quả tang `+30`. |
| T006-B1 | `[TĐ]` | **Gõ tường 12 từ + âm sắc:** Nhấn ngắn `<200 ms` = `.`, dài `>=350 ms` = `-`, `250 ms` = `?`; gõ `.-` khớp `'Đi'`; gõ từ chưa học khiến bảng đọc hiện `'?'`; Dạy gõ Út + Tí lúc `12:30` ở `xuong` `4000 ms` (`80` tick) mở `'Ai'`, `'Đâu'` mà không đổi `ganBo` hay `talkedActorsToday`. |
| T006-B2 | `[TĐ]` | **W3 (`20:00`):** Tại `knock_nam (5,9)` lúc `20:00`, xác nhận `Lính · Không · Mái` → `puzzlesSolved.W3 === true`, `wordsLearned` có đủ 4 từ mới (`Giờ`, `Đêm`, `Lính`, `Mái`), `cluesRead` có `'clue_2'`. |
| T006-C1 | `[TĐ]` | **Trò chuyện & Út nhận ra:** Cặp đứng `<= 32 px` trong `meal`/`evening` → cả hai `+5` `ganBo`; nói lại lần 2 trong ngày bị từ chối; nút cảnh báo khi `tu_keo` trong `48 px`, vẫn nói → `eavesdropMeter + 20`; Khải ↔ Tí tăng `dayChuProgress`; Út đứng `<= 32 px` gần `tu_keo` → `utRecognizedSuspect = true`, `cluesRead` có `'ut_walk_tu_keo'`. |
| T006-D1 | `[TĐ]` | **Tư Kéo báo cáo & Nghe lỏm:** Tư Kéo thấy đồ cấm/việc cấm → sau `400` tick (`20 000 ms`) cộng `+30` Nghi ngờ & `Cảnh giác +1` (ở M1 bỏ qua `H1=b`); nếu Tí huýt sáo `Q` trước khi hết `20 s` → `suspectReport` bị hủy, `+0` Nghi ngờ. `eavesdropMeter` đạt `100` → `flags.lo_ke_hoach = true`, tối tịch thu 1 đồ cấm chỗ giấu buồng nam (ưu tiên công cụ, bỏ `banh_tet`), `canhGiac` giữ nguyên. |
| T006-E1 | `[TĐ]` | **Cảnh riêng Hai Lò `17:30`:** Chơi đơn `mainActor = 'ut_ren'` (AI Hai Lò): với `ganBo = 45 < 50` AI chọn `Khai` (`bep_khai = true`); với `ganBo = 50` (sau 1 lần Trò chuyện) AI chọn `Im lặng` (`bep_khai = false`). Chơi đơn `mainActor = 'hai_lo'`: mở bảng chọn `25 s`, bấm `Khai` → `bep_khai = true`, bấm `Im lặng` → `bep_khai = false`. |
| T006-F1 | `[TĐ]` | **H3 rút gọn (`19:00`):** Dừng đồng hồ truyện ở `1140`, cửa `(9,13)`/`(9,16)` thành `'I'`, mọi cặp nhân vật người chơi trên `M1_H3_LINE` cách nhau `>= 3` ô, `cai_hua_h3` có mặt ở `y = 18`; `8 s` đầu `h3_swap` được `1` lần; bỏ phiếu `a` → `h3Confessor` nhận `+15 ganBo`; bỏ phiếu `c` → `canhGiac + 1`; đồng phiếu + cùng `ganBo` → phá hòa tất định theo seed; ghi `3` dòng `meetingLogs`; chạy `replay(getRecording()).matches === true`. |
| T006-G1 | `[NG]` | **Trình duyệt & Âm thanh:** Tại `http://localhost:5175/`: bàn gõ tường 12 từ hiện đẹp không mất chữ `font-vn-18`; bấm gõ phát đúng `sfx-knock_*` tương ứng nhân vật; cảnh Hai Lò `17:30` & màn **H3** `19:00` với hàng 13 người + Cai Hứa tuần ngang hiển thị rõ ràng; sổ manh mối đọc được `clue_1`/`clue_2`; `0` console error / `404`. |
