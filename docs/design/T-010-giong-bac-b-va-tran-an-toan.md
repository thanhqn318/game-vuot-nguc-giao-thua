# Spec kỹ thuật T-010 (+ hoàn thiện HUD T-003c): Giọng nói bậc B, Trần an toàn v1.4, Không mic, Thư thả & Log T1–T5

> Nguồn sự thật: `docs/GDD.md` §5.1, §5.8 (v1.2–v1.4 C3–C4), `docs/art-style.md` §7, `src/data/voice.ts` (`VOICE_PARAMS`), `src/data/enemies.ts` (`EARS`, `earsRangeTiles`).
> Toàn bộ hằng số gameplay nằm ở `src/data/voice.ts` / `src/data/enemies.ts`, **không** viết số cứng trong `src/sim/`.

---

## 1. Phạm vi & mục tiêu

Hoàn thiện đồng thời:
1. **T-010:**
   - Công thức **Trần an toàn** `v1.2–v1.4` (`Leff(L)`, đếm bức tường theo đoạn liên tiếp `countObstaclesOnRay`, `marginTiles = 0.5`, luật lúc phải im, 4 trạng thái đèn dầu).
   - **Phản ứng lính với giọng nói (`stepVoiceDetection`)** [C3–C4]: nghe theo `earsRangeTiles`, hồi quay mặt `8000 ms` (`postTurnCooldownMs`), giới hạn mồi bằng giọng (chỉ tuần tra & Cai Hứa rời chỗ; hồi `20000 ms` theo từng lính), `"Tản ra!"` + giữ `10000 ms`, hai luật tùy chọn `rules.disperseIsOrder` / `rules.watchSpeaker`, phạt giờ điểm danh / khám 17:00 / H3=a `0–35 s`, và đuổi đêm 30 kẹp ngoài `mai_thap`/`buong_nam` khóa.
   - **MicMeter (Bậc B):** `getUserMedia({ audio: { autoGainControl: false, noiseSuppression: true, echoCancellation: true } })`, lọc thông dải `300–3400 Hz`, đọc RMS mỗi `25 ms`, `attackMs: 40`, `releaseMs: 400`, hiệu chỉnh 3 bước (`im 3 s -> F`, `nói 3 s -> N`, `tiếng kẻng test 2 s -> E`), độ nhạy mic `±12 dB`, VAD (`minMs: 200`, `bandRatio >= 0.6`), trễ tăng/giảm mức `V0..V3`, hạ mức khi có âm thanh game (`duck`), nút giữ để nói (`Push-to-Talk`), tắt mic (`M`, đuôi `1000 ms` + khóa tới hết giai đoạn), plus luồng tiêm dữ liệu thử (mock stream / dev) cho QA.
   - **Chế độ Không mic:** Hộp **"Thì thầm"** tối đa `60` ký tự (tầm `2` ô, chắn bởi tường đá, tính `V1` trong `1000 + 50 × số_ký_tự` ms, hồi `1500 ms`, bong bóng `4000 ms`) + **4 nút Ping** (`Chú ý`, `Lính`, `Tập trung`, `Làm ngay`, tầm `16` ô, chắn bởi tường đá, im lặng `V0`, hồi `2000 ms`, phát `sfx-ping`).
   - **Chế độ Thư thả (`earsOn = false`):** Bật/tắt từ TitleScene (lúc vào ván) hoặc nút HUD/chủ phòng; lính bỏ qua giọng, thì thầm chữ, và phạt nói lúc điểm danh (nhưng **vẫn nghe N1–N3** tiếng bước/chạy/đào/dũa).
   - **Log T1–T5 (`MetricsLog`):** Phát đủ 6 loại sự kiện (`voice_investigate_start`, `voice_investigate_end`, `disperse_shout`, `disperse_hold_end`, `forbidden_action_start`, `voice_level_sample` mỗi `200 ms`) chỉ cục bộ trên máy chủ phòng.
2. **Hoàn thiện HUD T-003c (`UiScene` + `BootScene`):**
   - Nạp thêm `ui-lamp-ring` (`52×24`, 9 khung), `ui-mask-badge` (`60×22`, 2 khung), `ui-zone-icons` (`10×10`, 3 khung) trong `BootScene`.
   - Hiển thị `ui-oil-lamp` + `ui-lamp-ring` chồng khít, **phóng đúng `×2`** (tỉ lệ 960×540), cập nhật đủ 4 trạng thái + nhấp nháy đỏ 2×150 ms.
   - Hiển thị `ui-mask-badge` **tỉ lệ 1:1 (không phóng)** ngay bên phải vòng đèn khi `maskReduction > 0`.
   - Hiển thị `ui-zone-icons` **phóng `×2`** (`20×20`) bên trái nhãn khu trên HUD (và nháy 2×150 ms khi đổi tính hợp lệ của khu).

---

## 2. Công thức Trần an toàn v1.4 (`computeSafeCeiling`)

Với mỗi nhân vật `actor`:
- `che = getMaskReductionAt(state, actor.x, actor.y)` (`0..3`).
- `zone = getActorZone(state, actor.x, actor.y, actor.id)`.
- `phaseDef = DAY_SCHEDULE.find(p => p.id === state.phase)`.
- `isSleep = Boolean(phaseDef?.isSleepHours) || state.phase === 'night30_m1'`.
- `sleepMul = phaseDef?.isSleepHours ? VOICE_PARAMS.earsMul.sleep : 1` *(lưu ý đêm 30 dùng `EARS` kết hợp `che = 3` pháo hoặc `sleepMul`: theo §5.1, hệ số giờ ngủ áp cho `isSleepHours`; đêm 30 khi có pháo dùng `che = 3`)*.
- Điều kiện **lúc phải im**:
  - `phaseDef?.mustBeSilent === true` (`rollcall_morning`, `rollcall_afternoon`), HOẶC
  - Đêm 30 K1 `H3 = a` trong `buong_nam` trước giây `35` (`!state.night30ConfessorReleased && zone.id === 'buong_nam'`), HOẶC
  - (Khi có M2) H3 đứng gần Cai Hứa.
  -> Ở lúc phải im: `safeRaw = 1` (theo GDD C4 "trần V1"; nói V2/V3 ở điểm danh vẫn bị phạt nếu có người nghe hoặc theo luật điểm danh).

Hàm kiểm tra `isLevelSafe(state, actor, L)`:
- `Leff = Math.max(0, L - che) as 0 | 1 | 2 | 3`.
- Nếu `Leff === 0`: an toàn tuyệt đối (kể cả trong vùng pháo `che = 3` -> `Leff(3) = 0`).
- Với từng đối thủ `enemy` trong `state.enemies`:
  - `baseTiles = earsRangeTiles(enemy.kind, 'V', Leff, state.isM1)`. Nếu `baseTiles <= 0` -> an toàn với lính này.
  - `obs = countObstaclesOnRay(level, state, actor.x, actor.y, enemy.x, enemy.y)`.
  - Áp tường đá:
    - Nếu `obs.stone >= VOICE_PARAMS.obstacle.muteStoneWalls` (`2`) -> câm (`mulStone = 0`).
    - Nếu `obs.stone === 1`: với `Leff <= 2` thì `mulStone = 0`; với `Leff === 3` thì `mulStone = VOICE_PARAMS.earsMul.stoneV3` (`0.25`).
    - Nếu `obs.stone === 0` thì `mulStone = 1`.
  - `mul = sleepMul * mulStone * (VOICE_PARAMS.earsMul.wood ** obs.wood) * (VOICE_PARAMS.earsMul.bars ** obs.bars)`.
  - `effRange = baseTiles * mul`.
  - Nếu `effRange <= 0` -> an toàn với lính này.
  - `distTiles = Math.hypot(actor.x - enemy.x, actor.y - enemy.y) / TILE`.
  - Nếu `distTiles <= effRange + VOICE_PARAMS.ceiling.marginTiles` (`0.5`) -> **KHÔNG an toàn** (`return false`).
- Nếu không đối thủ nào nghe được -> `return true`.

Tính `safeRaw` & `safeShown`:
- Duyệt `L = 3, 2, 1, 0` tìm `L` lớn nhất thỏa `isLevelSafe`:
  - Ở **khu hợp lệ ban ngày** (khi không phải `mustBeSilent` và `zone.kind === 'valid'`): theo §5.8.3, `V1` trong khu hợp lệ ban ngày luôn tính là tối thiểu an toàn (`safeRaw >= 1`).
  - Ở **lúc phải im** (`mustBeSilent` hoặc `night30_m1` H3=a ở `buong_nam` 0–35 s): `safeRaw = 1` (trừ khi `Leff(2) === 0` do pháo che -3; tuy nhiên ban ngày điểm danh `che = 0`, giữ `safeRaw = 1`).
- Tính `capShown`:
  - Nếu `isFireworksActive`: `capShown = VOICE_PARAMS.ceiling.maxShownFireworks` (`3`).
  - Else nếu `che >= 2`: `capShown = VOICE_PARAMS.ceiling.maxShownStrongMask` (`2`, dev có thể chỉnh `3`).
  - Else: `capShown = VOICE_PARAMS.ceiling.maxShown` (`2`).
- `safeShown = Math.min(safeRaw, capShown) as 0 | 1 | 2 | 3`.
- Lưu cả `actor.safeRaw` và `actor.safeCeiling` (= `safeShown`) trên `ActorState`.

### Bốn trạng thái Đèn Dầu (`ui-oil-lamp` + `ui-lamp-ring`)
Gọi `L = localPlayer.voiceLevel` (hoặc `effectiveVoiceLevel` khi đang thì thầm chữ). Nếu `!state.earsOn` (chế độ Thư thả), trần vẫn tính cho dễ đọc nhưng đèn chỉ đỏ khi vượt ngưỡng hoặc không bao giờ đỏ vì lính không nghe — khi `!state.earsOn`, lính không nghe nên mọi mức đều an toàn (`safeRaw = 3`, đèn bình thường `V0..V3` + badge `"Thư thả"`).
Thứ tự ưu tiên trạng thái (`3 > 4 > 2 > 1`):
1. **Trạng thái 3 (Nguy thật — `tetRed`):** `state.earsOn && L > active.safeRaw`.
   - Ngọn đèn: khung đỏ theo mức nói (`V1: 11–12`, `V2: 9–10`, `V3: 13–14`; nếu hi hữu `L=0` không thể xảy ra vì `safeRaw >= 0`).
   - Vòng ngoài: nháy `3 ↔ 4` (`2 × 150 ms`) khi mới chuyển vào trạng thái 3, rồi giữ khung `3` tới khi hạ giọng `L <= safeRaw`.
2. **Trạng thái 4 (Pháo nổ liền — `maiGold` + tia pháo):** `isFireworks && active.safeRaw >= 3` (trần V3 hiệu lực do pháo `che = 3`).
   - Ngọn đèn: bình thường cho `V0..V2`; riêng `V3` tô **vàng mai** (khung `7–8`).
   - Vòng ngoài: lấp lánh khung `6 ↔ 7` (4 fps) + dòng gợi ý HUD `"Pháo liền — nói được"`.
3. **Trạng thái 2 (Vượt trần hiển thị nhưng vẫn an toàn — `maiGold` đứt đoạn):** `L > active.safeCeiling && L <= active.safeRaw`.
   - Ngọn đèn: `L === 3` dùng khung `7–8` (vàng mai); `L === 1|2` dùng khung vàng mai.
   - Vòng ngoài: khung `5` (3 cung đứt đoạn `maiGold`).
4. **Trạng thái 1 (Bình thường):** `L <= active.safeCeiling`.
   - Ngọn đèn: khung `0` (`V0`), `1/4` (`V1`), `2/5` (`V2`), `3/6` (`V3` vàng).
   - Vòng ngoài: khung `0` (`safeCeiling=0`), `1` (`=1`), `2` (`=2`), hoặc `8` (`=3` khi `maxShownStrongMask = 3`).

---

## 3. Phản ứng của lính & nhân vật với giọng nói (`stepVoiceDetection`)

Chạy mỗi tick sau khi cập nhật người chơi trong `stepSimulation`:
- Giảm `voiceCooldownMs` (`postTurnCooldownMs`), `muteTailMs`, `textWhisperCooldownMs`, `pingCooldownMs`, `textWhisperTimerMs`, `spokenVoiceWindowMs`, `disperseOrderTimerMs` trên `PlayerSlot` / `ActorState` / `EnemyState`.
- Nếu `!state.earsOn`: bỏ qua toàn bộ phản ứng lính với giọng nói & thì thầm chữ (vẫn xử lý `ping` bình thường vì ping im lặng `V0`).

Với mỗi `actor` có người điều khiển (`controllerOf(state, actor.id)`):
- Lấy mức giọng đang phát của `actor`: `rawV = Math.max(micVoiceLevel(player), actor.textWhisperMs > 0 ? 1 : 0)`.
- `che = getMaskReductionAt(state, actor.x, actor.y)`.
- `Leff = Math.max(0, rawV - che) as 0 | 1 | 2 | 3`.
- Nếu `Leff === 0` hoặc `actor.inCellar` hoặc `actor.escort`: không kích hoạt lính.

### 3.1. Lúc phải im (Điểm danh sáng/chiều)
- Trong `rollcall_morning` / `rollcall_afternoon`:
  - Nếu `Leff === 1`: không phạt (`0`).
  - Nếu `Leff >= 2` và `actor.voiceRollcallCooldownMs <= 0`:
    - Quát `"Im!"` (lính gần nhất trong khu hoặc gác đứng quay về phía người nói).
    - Phạt `+15` (`Leff === 2`) hoặc `+25` (`Leff === 3`) Nghi ngờ vào `actor.suspicion` (không nhân 1.5); đặt `actor.voiceRollcallCooldownMs = VOICE_PARAMS.rollcall.cooldownMs` (`5000 ms`). Nếu chạm ngưỡng `>= 100` -> gửi hầm biệt giam.

### 3.2. Đêm 30 K1 (`phase === 'night30_m1'`)
- H3=a `0–35 s` ở `buong_nam` (`!state.night30ConfessorReleased` && zone `buong_nam`): phạt tương tự điểm danh khi `Leff >= 2` (`+15 / +25`, hồi `5000 ms`), đồng thời lính `g_m1_hl` quát `"Im!"`.
- Nghe được `Leff >= 2` ở `guard_patrol` / `cai_hua` (ngoài giai đoạn lặng): kích hoạt **Đuổi (`alertState = 'chase'`)** trong `VOICE_PARAMS.night30.trackMs` (`5000 ms`) ở tốc độ `VOICE_PARAMS.night30.chaseSpeed` (`85 px/s`), target kẹp ngoài `mai_thap` và ngoài `buong_nam` nếu đang khóa (`!night30ConfessorReleased`).

### 3.3. Ban ngày & giờ ngủ bình thường (theo từng `enemy`)
- Tính `effRange` theo bảng `EARS` + `earsMul` (`sleep`, `wood`, `bars`, `stone`).
- Nếu `distTiles <= effRange` (không cộng `marginTiles` khi kích hoạt phản ứng thực — `marginTiles` là đệm cho đèn an toàn):
  - Xác định lính này có thể rời chỗ vì giọng không:
    - `canInvestigate = (enemy.kind === 'guard_patrol' || enemy.kind === 'cai_hua' || enemy.kind === 'bay_than') || VOICE_PARAMS.react.postInvestigatesVoice` (`guard_post`, `clerk`, `suspect` là `false`).
    - Nếu `enemy.voiceInvestigateCooldownMs > 0` thì tạm thời không kích hoạt `Đi xem` mới (chỉ phản ứng tại chỗ).
  - Cộng dồn bộ đếm `V2` của lính (`spokenVoiceWindowMs = VOICE_PARAMS.react.v2WindowMs` `10000 ms`, `spokenVoiceAccumMs += dtMs` khi `Leff === 2`). Nếu cửa sổ hết, reset `spokenVoiceAccumMs`.
  - Xử lý theo mức `Leff`:
    - **V3 (`Leff === 3`):**
      - Nếu `!enemy.firstV3UsedThisPhase && VOICE_PARAMS.react.firstV3AlertOnly`:
        - `enemy.firstV3UsedThisPhase = true`: hiện bong bóng `"!"`, nếu `enemy.voiceTurnCooldownMs <= 0` thì quay mặt hướng người nói trong `VOICE_PARAMS.react.turnMs` (`1500 ms`) + bắt đầu `voiceTurnCooldownMs = VOICE_PARAMS.react.postTurnCooldownMs` (`8000 ms`) khi hết quay mặt.
      - Ngược lại (lần 2+): hiện `"!"`; nếu `canInvestigate && enemy.voiceInvestigateCooldownMs <= 0` -> gọi `startInvestigate(state, enemy, { x: actor.x, y: actor.y }, 'voice')` + phát log `voice_investigate_start`. Nếu không thể rời chỗ (`guard_post` / đang hồi `20 s`) -> quát `"Im!"` + quay mặt (nếu hết hồi `8 s`).
    - **V2 (`Leff === 2`):**
      - Nếu `enemy.spokenVoiceAccumMs >= VOICE_PARAMS.react.v2AccumMs` (`3000 ms`):
        - Reset `spokenVoiceAccumMs = 0`. Nếu `canInvestigate && enemy.voiceInvestigateCooldownMs <= 0` -> `startInvestigate(..., 'voice')` + log `voice_investigate_start`. Ngược lại quát `"Im!"` + quay mặt (nếu hết hồi `8 s`).
      - Ngược lại (`< 3000 ms`): hiện `"?"`, quay mặt trong `v2GraceMs` (`1000 ms`) nếu hết hồi `8 s`.
    - **V1 (`Leff === 1`):**
      - Hiện `"…"`; nếu hết hồi `8 s` và không đang đi xem/đuổi -> dừng tuần `v1PauseMs` (`1000 ms`) và quay mặt `turnMs` (`1500 ms`), rồi kích hồi `postTurnCooldownMs = 8000 ms`.
  - **Hồi quay mặt `8000 ms` [C3]:**
    - Áp cho mọi người nghe phản ứng tại chỗ. Khi đang trong `voiceTurnCooldownMs > 0`, **chỉ hiện bong bóng `"…"/"?"/"!"`**, không dừng bước, không xoay nón nhìn (`guard_post` vẫn giữ nhịp xoay 4000 ms), nhưng **bộ đếm V2/V3/điểm danh/Night 30 vẫn chạy bình thường**. Tiếng huýt sáo & N1–N3 không bị hồi này chặn.
  - **Kết thúc `Đi xem do giọng`:**
    - Lưu `enemy.investigateReason` (`'noise_n2' | 'whistle' | 'voice' | null`).
    - Khi hết `lookMs` (`3000 ms`) mà chưa bắt được ai (và lý do là `'voice'`):
      - Kiểm tra **"Tản ra!"**: đếm nhân vật chính (`mainOnly: true`, không tính nghi phạm/NPC) tụ trong bán kính `disperse.tiles` (`2` ô) quanh một nhóm `>= 2` người, có ít nhất `1` người trong `3` ô quanh điểm xem hoặc trong nón nhìn, không đứng trong vùng che tiếng đang bật, không thuộc `meal`/`rollcall`/`night30`:
        - Nếu thỏa: lính quát `"Tản ra!"`, chuyển sang trạng thái giữ vị trí `alertState = 'guarding'` trong `disperseHoldMs` (`10000 ms`) nhìn về tâm nhóm, phát metric `disperse_shout`, rồi khi hết `10000 ms` phát `disperse_hold_end`. Nếu `VOICE_PARAMS.rules.disperseIsOrder` bật -> theo dõi `3000 ms`, chưa tách `> 2` ô phạt `+15` Nghi ngờ.
      - Nếu `VOICE_PARAMS.rules.watchSpeaker` bật và người nói ở gần -> đứng canh `10000 ms` (`watchActor`).
      - Phát metric `voice_investigate_end`.
      - Khi lính về tới điểm rời (`finishReturn` nếu vừa đi xem do giọng) hoặc ngay khi bắt đầu quay về: đặt `enemy.voiceInvestigateCooldownMs = VOICE_PARAMS.react.voiceInvestigateCooldownMs` (`20000 ms`) khi về tới lộ trình (đúng mô tả `src/data/voice.ts:68`).

---

## 4. Không mic, Chữ thì thầm, Ping, Mute & Thư thả

- **Lệnh mới trong `sim/types.ts`:**
  - `whisper_text`: `{ playerId, text: string }` -> cắt `maxChars = 60`, kiểm tra `player.textWhisperCooldownMs <= 0` và `state.earsOn` không chặn việc gửi bong bóng (chỉ chặn phản ứng lính nếu `earsOn === false`). Phát bong bóng trên đầu nhân vật (`remainingMs = VOICE_PARAMS.text.bubbleMs = 4000`), đặt `actor.textWhisperMs = baseMs + text.length * perCharMs`, `player.textWhisperCooldownMs = 1500`. Tầm truyền chữ đồng đội nghe được: `2` ô, chắn bởi tường đá (`obs.stone >= 1`).
  - `send_ping`: `{ playerId, kind: PingKind, x: number, y: number }` (`PingKind = 'attention' | 'guard' | 'gather' | 'act_now'`). Kiểm tra `player.pingCooldownMs <= 0`, `distTiles <= 16`, và `countObstaclesOnRay(...).stone === 0` (chắn bởi tường đá). Tạo `PingMarker` tồn tại `4000 ms` trên `state.pings`, đặt `player.pingCooldownMs = 2000`. Không phát tiếng (`V0`). `WorldScene` / `AudioDirector` phát `sfx-ping`.
  - `toggle_mute`: `{ playerId, muted: boolean }` -> bật tắt mic: khi bật tắt (`muted = true`), `player.mutedUntilPhaseEnd = true`, đồng thời giữ mức giọng ngay trước đó trong `muteTailMs = 1000 ms` trước khi khóa `voiceLevel = 0` tới hết `phase`.
  - `set_ears_on`: `{ playerId, earsOn: boolean }` -> chuyển chế độ `Lính nghe được` ↔ `Thư thả`.

---

## 5. `MicMeter` (Bậc B — `src/voice/micMeter.ts`)

- Chạy hoàn toàn ở trình duyệt (hoặc nhận mức thử từ dev/QA `setMockDbfs(db)` / `setCalibration(...)`).
- Luồng xử lý âm thanh thật:
  1. `AudioContext` + `MediaStreamAudioSourceNode` (`autoGainControl: false`).
  2. Chuỗi `BiquadFilterNode`: `highpass` 300 Hz + `lowpass` 3400 Hz -> `AnalyserNode` (`fftSize = 1024`) lấy mỗi `25 ms` vừa đo RMS toàn phần lẫn `bandRatio` năng lượng trong dải `[300, 3400] Hz`.
  3. Envelope smoothing `attackMs = 40`, `releaseMs = 400`.
  4. **Hiệu chỉnh 3 bước** (lưu `localStorage` dưới khóa riêng `vngt_voice_calib_v1`):
     - Mặc định khi bỏ qua: `F = -55, W = -38, N = -26`, `sensitivityDb = 0`, `ptt = false`.
     - Bước 1 (`3 s` im): `F` = trung vị dBFS lúc im. Nếu `F > -40` -> cảnh báo `"Phòng hơi ồn — gợi ý Chế độ Nút giữ (V) hoặc Không mic"`.
     - Bước 2 (`3 s` nói bình thường): `N` = trung vị dBFS lúc nói; `W = N - 12`.
     - Bước 3 (`2 s` phát `sfx-gong_test` / đo hồi âm E): nếu `E - F > 10` -> bật gợi ý/ép `Push-to-Talk` (`V`).
  5. **VAD & Phân bậc `V0..V3`**:
     - `F_adj = F - sensitivityDb`, `W_adj = W - sensitivityDb`, `N_adj = N - sensitivityDb`.
     - Speech khi `db >= Math.max(F_adj + 8, W_adj - 4)` và `bandRatio >= 0.6` duy trì `>= 200 ms`.
     - Khi đang speech: `< W_adj -> V1`; `[W_adj, N_adj + 8) -> V2`; `>= N_adj + 8 -> V3` (cộng `+6 dB` vào ngưỡng V2/V3 khi audio game đang vượt `-12 dB`, với `releaseMs = 300`).
     - Trễ chuyển mức: tăng lên `V1/V2` giữ `200 ms`, lên `V3` giữ `400 ms`, hạ xuống giữ `600 ms`.
     - Nếu `ptt = true` và không giữ phím PTT (`V`) hoặc nút giữ trên UI -> `V0`.
     - Nếu không mở mic (`No Mic` fallback): hoạt động trơn tru ở `V0`, cho phép dùng Text Whisper & Ping.
