# Spec T-009 & T-011 — Online Hình Sao (M1b) & Giọng Bậc A (`ProximityVoice`)

> Người viết: `game-designer` · Ngày: 2026-12-02  
> Nguồn đối chiếu: `docs/GDD.md` v1.5 §5.8, §5.9, §13 · `docs/TECH.md` §9–11 · `studio/tech/voice-netcode-feasibility.md` · `src/data/voice.ts`, `src/sim/types.ts`, `src/sim/level.ts`, `src/sim/movement.ts`, `src/sim/metrics.ts`.  
> Phụ trách thực thi: `tech-lead` + `gameplay-programmer` · Kiểm thử: `qa-tester` (`docs/qa/T-009.md`, `docs/qa/T-011.md`) · Điều kiện mở khóa: `T-008` ĐẠT (kể cả cổng vui `(a)`).

---

## 1. Mục tiêu & Điều kiện tiên quyết (M1b)

Sau khi M1a (chơi đơn + giọng bậc B) qua cổng `T-008`, **M1b** chia thành 2 bước kế tiếp:
1. **T-009 (`src/net/` + `server/signaling/` + Phòng chờ):** Chơi online 2 máy (sẵn sàng mở 3–4 máy ở M2) qua WebRTC **hình sao** giữ trạng thái trên máy chủ phòng, báo hiệu mã phòng 5 ký tự, hỗ trợ TURN từ M1, dự đoán di chuyển cục bộ, rớt mạng 10 s / vào lại, chuyển chủ phòng qua `stage_save`, và Phòng chờ có Lính rơm + luồng `"Đã rời gọi ngoài"`.
2. **T-011 (`src/voice/` bậc A + `VITE_VOICE_TIER=A`):** Thực hiện spike kiểm chứng vọng loa ngoài (`studio/tech/voice-netcode-feasibility.md` §9), sau đó tích hợp **`ProximityVoice`** WebRTC full-mesh theo khoảng cách, suy hao vật cản qua `countObstaclesOnRay`, giới hạn đỉnh `−3 dBFS`, các trạng thái cắt/riêng tư, log tỷ lệ nghe nhau `>= 60%` và bộ số đo `T1–T5` phục vụ `T-012`.

> **Điều kiện trước khi code T-009:** Chủ dự án duyệt tài khoản Cloudflare (Workers + Durable Objects + Realtime TURN) và cho phép thêm `wrangler` (`devDependency`). Dự phòng chạy cục bộ/VPS bằng server Node `ws`.

---

## 2. Đặc tả chi tiết T-009 — Online Hình Sao & Phòng Chờ (`src/net/`)

### 2.1. Topology & Báo hiệu (`server/signaling/`)
- **Topology dữ liệu game:** Hình sao qua chủ phòng. Mỗi máy khách giữ **1 `RTCPeerConnection` tới chủ phòng** mang 2 DataChannel (`state` và `rel`). Máy chủ phòng chạy `SimSession` 20 Hz; không ghép trận công khai.
- **Mã phòng 5 ký tự:** Sinh từ bảng **31 ký tự** `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (bỏ `0, O, 1, I`), kiểm tra trùng trên Worker/server, hết hạn sau **`6 giờ`** không hoạt động, giới hạn nhập sai **`10 lần/phút/IP`**.
- **Hai triển khai báo hiệu dùng chung giao thức WebSocket JSON:**
  1. **Chính (Cloudflare Workers + Durable Objects):** 1 DO = 1 phòng, dùng WebSocket Hibernation; gọi API Cloudflare Realtime TURN bằng secret trên Worker để cấp **TURN credentials ngắn hạn** cho từng người (không nhúng key cố định vào client).
  2. **Dự phòng / Kiểm thử cục bộ (Node `ws`, ~150 dòng):** chạy tại `server/signaling/` để dev/QA chạy 2 tab localhost hoặc VPS khi chưa deploy CF.
- **Luồng kết nối & Perfect Negotiation:**
  1. Chủ phòng gửi `create_room` → nhận `roomCode` (5 ký tự) + `iceServers` (STUN + TURN `turns:` cổng 443).
  2. Máy khách đọc/sinh `playerId` (UUID lưu ở `localStorage['vngt.playerId']`), gửi `join_room(roomCode, playerId, name)`.
  3. **Chủ phòng duyệt vào phòng:** Worker/DO chuyển yêu cầu tới chủ phòng; chủ phòng hiện tên người xin vào với 2 nút **Nhận / Từ chối** (ngăn người lạ đoán mã).
  4. DO chuyển tiếp `offer / answer / candidate` giữa các `playerId`; mỗi cặp dùng *perfect negotiation* với **bên `polite` = `playerId` nhỏ hơn theo thứ tự từ điển**.
  5. Kết nối WebSocket giữ mở sau khi WebRTC thông để phục vụ **ICE restart**, **vào lại**, và **chuyển chủ phòng giữ nguyên mã phòng**.
- **Ép TURN & Log NAT:**
  - Nếu URL có `?relay=1` (hoặc cài đặt bật *"Chỉ qua máy chuyển tiếp"* để che IP): đặt `iceTransportPolicy: 'relay'` trên mọi `RTCPeerConnection`.
  - Khi kết nối vào trạng thái `connected`, đọc `RTCPeerConnection.getStats()` tìm `candidate-pair` đang `nominated`/`succeeded` để ghi `localCandidateType / remoteCandidateType` (`host | srflx | relay`) và RTT vào log kỹ thuật.

### 2.2. Hợp đồng 2 kênh dữ liệu (`state` & `rel`)

| Kênh | Cấu hình WebRTC | Tần suất / Kích thước | Nội dung & Quy tắc bảo mật |
|---|---|---|---|
| **`state`** | `ordered: false, maxRetransmits: 0` | **15 Hz** (~66,7 ms/lần). JSON ban đầu; tự chuyển `DataView` nhị phân nếu gói **`> 1024 B`** (luôn `< 16 KB`). | **Snapshot công khai cắt từ `GameState`**: `tick`, `clockMinutes`, `day`, `phase`, `earsOn`, `canhGiac`, `eavesdropMeter`, trạng thái công khai 4 `ActorState` (vị trí, hướng, sneak/run, crawl, bubble, busy, suspicion, ganBo, bag công khai không lộ `banh_tet` payload của người khác khi chưa mở), `enemies` (**ẩn `chiDiemId`**, mọi nghi phạm gửi đồng nhất), `tileOverrides`, `cratePositions`, `herbPotsActive`, `pings`, `h3Active`/trạng thái công khai H3, `night30*`, và **`lastSeq` riêng cho từng máy khách nhận**. |
| **`rel`** | `ordered: true` (tin cậy) | Theo sự kiện + `voice_level` & `safeCeiling` **5 Hz** | **Khách → Chủ phòng:** `Command` rời rạc/input có `seq` (**chủ phòng từ chối cứng mọi `type: 'debug'` từ khách**); `voice_level` (**1 byte**: `0..3`, gửi 5 Hz + ngay khi đổi); `ready` ("Đợi"); `lobby_left_external_call`.<br>**Chủ phòng → Khách (từng kênh riêng):** `safeCeiling` (**1 byte**: `safeRaw` 2 bit thấp + `safeShown` 2 bit cao, gửi 5 Hz + khi đổi); **Thông tin riêng (GDD 5.9.2)** chỉ gửi tới đúng chủ sở hữu: thẻ bí mật của `originalOwner`, `haiLoPrivate` modal & lựa chọn của `originalOwner.hai_lo`, dòng `"Cái dáng đi này…"` của `originalOwner.ut_ren`, vị trí ngăn Sổ Chạp phần 3 của `originalOwner.thay_khai`; bản `stage_save` đầu mỗi giai đoạn; `pause_state`; `ending_truth` khi kết thúc ván. |

> **Quy tắc tách thông tin riêng (GDD 5.9.2):** Cảnh riêng `17:30` Hai Lò trên mọi máy không phải `originalOwner.hai_lo` **chỉ** nhận và hiển thị dòng công khai cố định `25 000 ms` (*"Chú Hai Lò đang bị gọi lên văn phòng…"*), bất kể Hai Lò chọn Khai hay Im lặng hay là AI. Chỉ tới màn `"Sự thật"` cuối ván chủ phòng mới phát bảng tổng kết đầy đủ.

### 2.3. Dự đoán di chuyển cục bộ (`Client Prediction`), Reconcile & Nội suy
- **Phía máy khách — Dự đoán di chuyển cho nhân vật mình đang cầm:**
  - Khi gửi `Command { type: 'input', seq, ... }`, máy khách lưu bản sao vào `pendingInputs` (`seq > lastConfirmedSeq`) và gọi ngay hàm thuần **`moveActor`** (`src/sim/movement.ts`) với `dt = 50 ms` (20 Hz) vì va chạm lưới ô là tất định.
  - **Không** dự đoán hành động rời rạc (`unlock`, `craft`, `handoff_bars`, `h3_vote`, `knock_tap`, `stash_op`...) — các lệnh này chờ xác nhận từ `state`/`rel` của chủ phòng.
  - **Reconcile khi nhận snapshot `state`:**
    1. Xóa mọi lệnh trong `pendingInputs` có `seq <= snapshot.myLastSeq`.
    2. Đặt vị trí nhân vật đang cầm về `(snapshot.actor.x, snapshot.actor.y)`, rồi chạy lại (`replay`) tuần tự các lệnh còn lại trong `pendingInputs` qua `moveActor`.
    3. So khoảng cách `err` giữa vị trí hiển thị hiện tại và vị trí sau reconcile:
       - `err ≤ 2 px`: giữ nguyên (không giật).
       - `2 px < err ≤ 16 px`: kéo mượt về vị trí đúng trong `100 ms`.
       - `err > 16 px` (bị dẫn về khu hợp lệ, chui ô thoáng, teleport pha): snap ngay.
- **Nội suy các thực thể khác:** Các nhân vật khác và đối thủ giữ buffer `2–3` snapshot gần nhất, nội suy tuyến tính ở thời điểm `renderTime - 100 ms` (`interpDelayMs = 100`).
- **Phía chủ phòng — Hàng đợi lệnh:** Giữ lệnh theo từng `playerId`; bỏ lệnh trùng/cũ (`cmd.seq <= slot.lastSeq`). Nếu lệnh `input` đến muộn quá **`250 ms`** so với tick hiện tại của host → giữ thay đổi nút tương tác/rời rạc nếu có, **bỏ phần vector di chuyển cũ** để tránh người chơi bị giật lùi.

### 2.4. Mượn nhân vật, Rớt mạng 10 s, Vào lại & Chuyển chủ phòng
- **Vào ván 2 người M1 (GDD §13 & 5.2.1):**
  - Chủ phòng cầm **`ut_ren`**, khách cầm **`ti_sao`**; `hai_lo` và `thay_khai` do AI giữ.
  - Phân khu 2 người: theo `LABOR_PRIORITY` (`xuong > bep > san_trong > hanh_lang_vp`), Tí và Út được phân **chung khu cả 2 buổi ở `xuong`** (khu gốc `san_trong` buổi sáng của Tí vẫn hợp lệ).
  - **Mượn `thay_khai` trong M1:** di chuyển/rón rén/chạy, giọng/chữ/ping, hành động chung (nhặt, trao, trao qua song, cất/lấy, bóc bánh tét, Trò chuyện), bỏ phiếu H3. Mọi kỹ năng riêng của Khải (`Q`, Giải thích, Đọc viết, Gợi ý) nút xám ghi `"Chưa có trong bản thử"`.
- **Mượn nhân vật (`1–4`):**
  - Chỉ mượn được nhân vật có `actor.controller === null` (AI đang giữ); ai tới trước được trước.
  - Khi người chơi đổi sang nhân vật khác, **nhân vật vừa rời chuyển sang `aiMode = 'wait'`** (AI Chờ tại chỗ để giữ bố trí). Người mượn **không** xem được thẻ bí mật và **không** thao tác cảnh riêng của nhân vật mượn.
- **Mất kết nối (`10 s`) & Vào lại:**
  - Mất nhịp tim / `iceConnectionState === 'disconnected'` → thử **ICE restart** qua WebSocket signaling ngay.
  - Nếu mất liên tục quá **`10 000 ms`** → chủ phòng giải phóng slot tạm thời, đưa nhân vật gốc của người đó về AI (**ban ngày: `'schedule'`**, **ban đêm: `'wait'`**).
  - Khi người chơi mở lại cùng mã phòng với cùng `playerId` (`localStorage`): chủ phòng tự khớp `playerId` (không cần duyệt lại nếu đã từng được duyệt trong phòng), gửi toàn bộ snapshot hiện tại + **thông tin riêng** của họ, và trả lại nhân vật gốc (kể cả nếu đồng đội đang mượn tạm, đồng đội đó trở về nhân vật cũ hoặc chế độ xem).
- **Chuyển chủ phòng qua `stage_save` (không chuyển liền mạch):**
  - Đầu mỗi giai đoạn (`DAY_SCHEDULE` / `night30_m1`), chủ phòng đóng gói `stage_save = cloneState(state)` (nhất quán JSON theo `schemaVersion`) gửi tới mọi máy khách qua `rel`.
  - Khi chủ phòng rớt kết nối: mô phỏng trên mọi máy dừng, đếm ngược **`60 000 ms`**. Hết `60 s`, máy khách khác bấm nút **`"Làm chủ phòng"`** → nạp `stage_save` gần nhất (lùi tối đa 1 giai đoạn `≤ 140 s`), gửi `host_migrate` tới signaling DO để **giữ nguyên mã phòng**, dựng lại kết nối sao với các máy khách còn lại và tiếp tục trận.
- **Tab chủ phòng ẩn, Tạm nghỉ & Đợi:**
  - Chủ phòng chuyển tab (`document.visibilityState === 'hidden'`): sim **dừng ngay**, phát trạng thái `"Chủ phòng tạm vắng"` tới mọi máy (không chạy timer nền).
  - Bấm `Esc`: hiện `"[Tên] xin tạm nghỉ"` → dừng đồng bộ sau `2000 ms`; ai cũng bấm `Tiếp tục` được với đếm ngược `3000 ms`.
  - Bấm `T` (**Đợi đến sự kiện sau**): chỉ tua khi **100% máy khách đang kết nối** bấm `Sẵn sàng`; HUD góc trên phải liệt kê tên người chưa Sẵn sàng; AI luôn Sẵn sàng.

### 2.5. Phòng chờ chơi được, Lính rơm & Rời gọi ngoài (GDD 5.8.9)
- **Không gian phòng chờ M1:** 1 buồng + 1 khoảng sân tối giản; **không** có lính thật, đặt **1 Lính rơm (`scarecrow`)** đứng ở sân.
  - Lính rơm nghe giọng theo bảng lính (`V1: 1 ô "…"`, `V2: 3 ô "?"`, `V3: 8 ô "!"`), giữ `H` hiện vòng tai tầm `V2` (`3 ô`), có hồi quay mặt `8000 ms`, **không bao giờ Đi xem hay phạt Nghi ngờ**.
- **Kênh ngoài lề (trong phòng chờ):** mọi người trong phòng nghe nhau **100%** (không suy hao khoảng cách/tường), có ô chat chữ nhanh, đồng thời vẫn thấy bong bóng phản ứng của Lính rơm để thử độ to giọng.
- **Trình tự bắt buộc trước khi vào trận:**
  1. Vào phòng chờ bằng mã + duyệt vào → hiện dòng giải thích & xin quyền mic trình duyệt.
  2. Chạy **Hiệu chỉnh mic 3 bước** (`≤ 20 s`, có nút `Bỏ qua`).
  3. **Sân thử với Lính rơm** (khuyến nghị `≥ 60 s` để mọi người nghe thử đèn dầu & ngưỡng `V1–V3`).
  4. Màn nhắc cố định: *"Trong lao, tường có tai. Hãy rời Discord/Zalo bây giờ…"* kèm nút **`"Đã rời gọi ngoài"`** cho từng máy.
  5. Chỉ khi **mọi người chơi đều đã bấm `"Đã rời gọi ngoài"`** thì nút `Bắt đầu trận` của chủ phòng mới mở; khi vào `WorldScene`, **kênh ngoài lề đóng hẳn** và chỉ mở lại ở màn `"Sự thật"` cuối ván.

---

## 3. Đặc tả chi tiết T-011 — Giọng Bậc A (`ProximityVoice`) & Đo T1–T5

### 3.1. Kết nối Full-Mesh & Chuẩn Audio
- **Topology giọng:** Full-mesh (`RTCPeerConnection` giữa mọi cặp người chơi trong phòng: 2 người = 1 cặp, 4 người = 6 cặp). Kết nối khách ↔ chủ dùng chung `RTCPeerConnection` với 2 DataChannel; kết nối khách ↔ khách chỉ mang track audio.
- **Ràng buộc mic & mã hóa Opus:**
  - `getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false, channelCount: 1 } })`.
  - SDP munging cho Opus mono: `usedtx=1`, `maxaveragebitrate=32000`, `stereo=0`, `ptime=20`.
- **Xử lý tương thích Web Audio (bắt buộc từ feasibility §4.2):**
  1. Dùng **chung một `AudioContext`** với Phaser (`audio.context`) và gọi `audioContext.resume()` ngay trong handler bấm nút vào phòng / bật mic; lắng nghe `statechange` nếu `suspended`/`interrupted` để hiện nút `"Bật lại âm thanh"`.
  2. Gắn mọi `remoteStream` vào một phần tử `<audio muted autoplay playsInline>` ẩn giữ tham chiếu, để tránh lỗi Chromium làm `MediaStreamAudioSourceNode` bị im lặng.
  3. Trong bước spike đầu T-011, đo vọng loa ngoài giữa `AudioContext.destination` và `MediaStreamAudioDestinationNode → <audio>` để chọn đường ra ít vọng nhất.

### 3.2. Đồ thị xử lý Web Audio (`ProximityVoice`) cho mỗi người nói từ xa

Với mỗi người chơi từ xa `remotePeer` đang có `remoteStream`:
```
remoteStream
  → MediaStreamAudioSourceNode
  → GainNode (normGain)              // chuẩn hóa về -26 dBFS (±12 dB) + V1 boost (+6 dB)
  → BiquadFilterNode (lowpass)       // cutoff theo vật cản nặng nhất trên tia (20k / 3k / 1500 / 400 Hz)
  → GainNode (proxAndWallGain)       // suy hao khoảng cách + suy hao vật cản + pháo liền + trạng thái im
  → StereoPannerNode                 // lệch trái/phải theo dx, kẹp [-0.6, +0.6]
  → DynamicsCompressorNode           // -18 dBFS, 12:1, attack 3 ms, release 250 ms
  → CeilingLimiter / GainNode        // bảo đảm đỉnh đầu ra <= -3 dBFS
  → masterVoiceGain → đầu ra
```

#### Công thức tính ở tần số **15 Hz** (mượt bằng `setTargetAtTime(val, now, 0.05)` / `prox.smoothMs = 100`):

1. **Vị trí nguồn phát & đổi nhân vật (GDD 5.8.4):**
   - Tọa độ người nói `(sx, sy)` = vị trí **nhân vật họ đang điều khiển** trong snapshot mới nhất (kể cả nhân vật mượn). Khi họ đổi nhân vật, `(sx, sy)` dịch theo và âm lượng/pan đổi mượt trong `100 ms`. Nhân vật bị trả về AI thì nguồn im.
   - Tọa độ người nghe `(lx, ly)` = nhân vật mình đang điều khiển (hoặc nhân vật đang theo dõi camera nếu bị bắt đêm 30).
   - `dTiles = Math.hypot(sx - lx, sy - ly) / 16`, `dxTiles = (sx - lx) / 16`.

2. **Suy hao khoảng cách (`distDb`):**
   - **Bình thường (ngoài pháo liền):**
     - `dTiles <= 2` (`prox.fullTiles`): `0 dB`
     - `2 < dTiles <= 12` (`prox.fadeStart`): `-6 * Math.log2(dTiles / 2)` dB *(4 ô = −6 dB, 8 ô = −12 dB, 12 ô ≈ −15,51 dB)*
     - `12 < dTiles <= 14` (`prox.muteTiles`): suy giảm tuyến tính gain từ mức tại `12 ô` về `0` ở `14 ô`.
     - `dTiles > 14`: **`gain = 0`** (câm, vẫn giữ kết nối).
   - **Khi pháo nổ liền (`0:00–0:10` đêm 30):**
     - Tầm tối đa nới lên **`20 ô`** (`prox.fireworksTiles`): `2 < dTiles <= 20` dùng `-6 * Math.log2(dTiles / 2)` (tắt mượt ở `> 20 ô`).
     - Nếu `dTiles > 3` (`fireworks.nearTiles`): cộng thêm suy hao theo mức giọng của người nói: `V1: -24 dB`, `V2: -12 dB`, `V3: 0 dB` (chỉ hét `V3` mới vang rõ qua tiếng pháo).

3. **Suy hao & Lọc vật cản qua `countObstaclesOnRay(level, state, sx, sy, lx, ly)`:**
   - Dùng chính hàm đếm **đoạn liên tiếp** trong `src/sim/level.ts` (`obs = { stone, bars, wood }`):
     - Nếu `obs.stone >= 2` (`obstacle.muteStoneWalls`): **câm hoàn toàn (`gain = 0`)**.
     - Tổng suy hao vật cản: `wallDb = -(obs.stone * 30 + obs.bars * 10 + obs.wood * 6)` *(ghi chú: `wood` dùng từ M2)*.
     - Nếu `Math.abs(wallDb) >= 36` (`obstacle.muteDb`): **câm hoàn toàn (`gain = 0`)**.
     - Tần số cắt `BiquadFilterNode (lowpass)`: lấy **min** các loại vật cản có mặt trên tia:
       - có `obs.stone >= 1` → `400 Hz` (tiếng ù qua tường)
       - else có `obs.bars >= 1` → `1500 Hz`
       - else có `obs.wood >= 1` → `3000 Hz`
       - không vật cản → `20000 Hz`.

4. **Chuẩn hóa, V1 Boost, Stereo Pan & Giới hạn trần `−3 dBFS`:**
   - **Chuẩn hóa đầu vào (`normGain`):** dựa trên ngưỡng `N` đã hiệu chỉnh của người nói (hoặc ước lượng RMS ngắn hạn) đưa mức nói thường về `-26 dBFS` (`prox.normTargetDbfs`), kẹp hệ số bù trong `±12 dB` (`prox.normClampDb`). Nếu mức người nói là `V1`, cộng thêm **`+6 dB`** (`prox.v1BoostDb`) để thì thầm ở cự ly gần nghe rõ.
   - **Stereo pan:** `pan = clamp(dxTiles / prox.muteTiles, -1, 1) * 0.6` (`prox.panMax = 0.6`).
   - **DynamicsCompressor (bảo vệ thính giác — tiêu chí 23 & V10):**
     - `threshold = -18`, `ratio = 12`, `attack = 0.003`, `release = 0.250`, kết hợp khâu kẹp trần bảo đảm tín hiệu xuất ra không bao giờ vượt **`-3 dBFS`** (`limiter.ceilingDbfs = -3`), kể cả khi 2–3 người cùng hét `"hét tối đa"` (`-1 dBFS`).

### 3.3. Quy tắc giọng đặc biệt theo trạng thái (GDD 5.8.8 & 5.8.14)
| Trạng thái | Hành vi gửi (máy người chơi) | Hành vi nghe (máy người nghe) |
|---|---|---|
| **Cảnh riêng Hai Lò 17:30** | Nếu máy mình là `originalOwner.hai_lo`: tắt `sender/track.enabled = false` và ngừng gửi `voice_level` (`0` gói audio rời máy trong suốt `25 s`). Nếu người khác mượn Hai Lò thì không tắt mic người mượn. | `originalOwner.hai_lo` đặt `masterVoiceGain = 0` (không nghe ai trong `25 s`). |
| **Hội ý H1 / H5 (vòng 3 ô)** | Bình thường (`V1..V3` không kích hoạt phạt Hội ý, trừ H3 có Cai Hứa). | Các người chơi đứng trong vòng Hội ý `≤ 3 ô` nghe nhau **`0 dB`** (100%, bỏ qua suy hao khoảng cách). H3 không có vòng. |
| **Biệt giam hầm** | Khi giữ nhân vật ở hầm: nói chỉ nghe qua tường chung sang buồng nam (`1` tường đá: `-30 dB, 400 Hz` — tiếng ù). Nếu mượn AI: nói tại vị trí AI mượn. | Nghe tiếng ù từ buồng nam qua `1` tường đá (`-30 dB, 400 Hz`). |
| **Bị bắt đêm 30** | Track tắt (`V0`), vẫn gửi `ping` tới đồng đội đang theo dõi. | Nghe từ vị trí camera đồng đội đang xem. |
| **Tạm nghỉ (`pause`)** | Tắt hẳn gửi/nhận giọng; chỉ còn 3 câu chữ nhanh. | Tắt hẳn. |
| **Tắt tiếng `[tên]` / Bỏ phiếu Không mic** | Tắt tiếng `[tên]` chỉ đặt `gain = 0` cục bộ trên máy người bấm (lính vẫn nhận `voice_level` của người đó trên host). Đề nghị Không mic: phòng 3 cần `2/2`, phòng 4 cần `≥ 2/3`, phòng 2 không bỏ phiếu. | — |
| **Rớt mạng giữa lúc nói** | — | Host không nhận gói `voice_level` quá **`400 ms`** → tự ép `voiceLevel = 0`. |

### 3.4. Đo tỷ lệ thời gian nghe nhau & Bộ số đo T1–T5 (`src/sim/metrics.ts`)
- **Đo tỷ lệ nghe nhau ván 2 người (`duo.targetShare = 0.6`):**
  - Mỗi tick ngoài cảnh truyện/Hội ý/tạm nghỉ, chủ phòng kiểm tra xem hai người chơi có nằm trong tầm nghe được nhau **`>= -12 dB`** (`dTiles <= 8` không bị 2 tường đá / `>= 36 dB` chặn) hay không, tích lũy `heardTicks / activeTicks`.
  - Kết thúc ván ghi `% thời gian nghe được nhau` vào log cục bộ (không gửi đi). Nếu `< 60%` khi thử nghiệm M1b → áp dụng phương án lùi GDD 5.8.11 (`prox.muteTiles: 14 → 20`, thêm vùng che tiếng).
- **Đo T1–T5 phục vụ cổng `T-012` (GDD 5.8.17):**
  - Chủ phòng ghi đủ `6` sự kiện vào `MetricsLog`: `voice_investigate_start`, `voice_investigate_end`, `disperse_shout`, `disperse_hold_end`, `forbidden_action_start`, `voice_level_sample` (`200 ms`).
  - Công thức tổng hợp cuối mỗi lượt ngày 28 (chỉ tính trên các lượt bật `earsOn = true`):
    - **T1 (Phớt lờ "Tản ra"):** tỷ lệ `disperse_shout` mà trong `10 000 ms` đứng canh có nhân vật chính nói `>= V2` trong `3 ô` của lính đó; trượt nếu `>= 50%` ở lượt cuối.
    - **T2 (Độ dốc nói gần lính):** tỷ lệ thời gian nói `>= V2` khi có lính trong `3 ô` ở lượt cuối so lượt đầu; trượt nếu `lượt cuối >= 1,5 × lượt đầu`.
    - **T3 (Số lần "nín"):** tụt từ `>= V2` xuống `<= V1` trong `1500 ms` sau khi lính vào `3 ô` hoặc phát `"?"/"!"` và giữ `<= V1` ít nhất `1000 ms`; trượt nếu `< 3 lần` ở lượt cuối (ít nhất 1 người).
    - **T4 (Mồi bằng giọng):** `voice_investigate_start` khi người nói đứng một mình (không ai trong `2 ô`) và trong `10 000 ms` sau có `forbidden_action_start` của người chơi khác; trượt nếu `> 2 lần/lượt`.
    - **T5 (Cảm nhận):** phỏng vấn sau lượt cuối; trượt nếu `>= 2/3` nhóm trả lời `"chẳng sao"`.
  - **Quy tắc bật luật tùy chọn (`VOICE_PARAMS.rules`):** `V4` trượt → không bật gì; `T4` trượt (V4 đạt) → bật `watchSpeaker`; `T1–T3` trượt (V4 đạt) → bật `disperseIsOrder`; mỗi vòng chỉ đổi 1 biến, ghi vào `VOICE_CHANGELOG`.

---

## 4. Tiêu chí hoàn thành kiểm thử (`qa-tester` — T-009 & T-011)

### 4.1. Tiêu chí T-009 (Online 2 máy, Netcode, Phòng chờ)

| Mã (GDD §13) | Loại | Nội dung kiểm thử | Ngưỡng đạt |
|---|---|---|---|
| **T009-01 (TC 2)** | `[TĐ]` + `[NG]` | **2 máy vào phòng & camera riêng:** Tạo phòng nhận mã 5 ký tự (không chứa `0/O/1/I`), máy 2 nhập mã → chủ phòng bấm `Nhận`. Di chuyển `ut_ren` ở Xưởng và `ti_sao` ở Sân cùng lúc. | Kết nối thành công; mỗi máy giữ camera riêng theo nhân vật mình; di chuyển mượt (client prediction + reconcile không giật `> 2 px`), đồng đội nội suy `~100 ms`, không lỗi hiển thị. |
| **T009-02 (TC 3)** | `[TĐ]` | **Cảnh riêng 17:30 qua mạng:** Tới `17:30` Hai Lò (hoặc khi người chơi cầm Hai Lò), mở cảnh riêng trên máy chủ sở hữu. | Máy kia **không** nhận gói chứa modal/lựa chọn (kiểm tra snapshot `state` & log `rel`); chỉ hiện dòng công khai đúng `25 s`; `"Sự thật"` mini hiện đúng lựa chọn đã chọn. |
| **T009-03 (TC 4)** | `[TĐ]` | **Mất kết nối 10 s & Vào lại:** Đóng/ngắt mạng tab khách `> 10 s`, kiểm tra AI thế chỗ; mở lại tab nhập cùng mã phòng (giữ `playerId` trong `localStorage`). | Quá `10 000 ms` nhân vật chuyển về AI (`schedule` ban ngày / `wait` đêm); vào lại nhận đúng nhân vật gốc + thẻ bí mật + trạng thái đồng bộ. |
| **T009-04 (TC 5)** | `[TĐ]` | **Đợi (`T`):** Chỉ 1 máy bấm `Đợi`; sau đó cả 2 máy bấm `Sẵn sàng`. | Khi 1 máy chưa bấm, đồng hồ không tua và HUD liệt kê đúng tên người chưa Sẵn sàng; cả 2 bấm → tua ngay tới sự kiện kế tiếp. |
| **T009-05 (TC 21a)** | `[TĐ]` | **Ép TURN `?relay=1` cho dữ liệu:** Mở 2 tab với `?relay=1`, xác nhận `getStats()` `candidateType === 'relay'` trên kênh `state`/`rel` và chơi qua ngày 28 không rớt. | `candidateType === 'relay'`, lệnh hành động + snapshot `15 Hz` ổn định. |
| **T009-06 (TC 29)** | `[TĐ]` + `[NG]` | **Phòng chờ Lính rơm & `"Đã rời gọi ngoài"`:** Vào phòng chờ, nói thử với `scarecrow`, thử nút `"Đã rời gọi ngoài"`; thử mượn `thay_khai` và đổi đi; thử rớt chủ phòng `60 s` → `"Làm chủ phòng"`. | Lính rơm hiện `"…/?/!"` + vòng tai `H`, không phạt; chỉ bắt đầu trận khi mọi người đã bấm `"Đã rời gọi ngoài"`, kênh ngoài lề đóng khi vào trận; Khải mượn được hành động chung nhưng Q xám; đổi chủ phòng nạp `stage_save` giữ nguyên mã phòng. |
| **T009-07** | `[TĐ]` | **Bảo mật & Build:** Khách gửi lệnh `type: 'debug'`, đọc snapshot `state` trên máy khách. | Chủ phòng từ chối cứng `type: 'debug'` của khách; snapshot không chứa `chiDiemId`; `npm run build` & `npm run sim:test` qua sạch. |

### 4.2. Tiêu chí T-011 (Giọng Bậc A — `ProximityVoice`)

| Mã (GDD §13) | Loại | Nội dung kiểm thử | Ngưỡng đạt |
|---|---|---|---|
| **T011-01 (TC 14)** | `[TĐ]` + `[NG]` | **Suy hao & Lọc qua tường đá:** Đặt người nói ở Buồng nam, người nghe ở Hầm (cách `1` tường đá); sau đó cách `2` tường đá. Đo mức đầu ra Web Audio (`AnalyserNode`) & chạy thử đọc 5 từ với người thật. | Cách `1` tường đá: suy hao `≥ 30 dB` và `BiquadFilter` ở `400 Hz`, người nghe đoán đúng `≤ 1/5` từ; cách `2` tường đá: `gain === 0` (câm). |
| **T011-02 (TC 18)** | `[TĐ]` | **Cảnh riêng cắt mic tuyệt đối:** Ở `17:30`, người cầm Hai Lò đếm `1–25` trong `25 s` (đưa WAV mẫu vào máy Hai Lò). Kiểm tra thống kê WebRTC `RTCOutboundRtpStreamStats.packetsSent` & phía máy kia. | Máy kia nghe `0` số; **`0` gói audio mới** (`bytesSent/packetsSent` không tăng) rời máy Hai Lò trong `25 s`. |
| **T011-03 (TC 19)** | `[TĐ]` | **Không gửi âm thanh lên server báo hiệu:** Bắt toàn bộ frame WebSocket tới Worker/DO và gói trên `rel`. | `0` gói audio tới máy chủ báo hiệu; `rel` chỉ mang `1 byte` mức `0–3` (khách → chủ) và `1 byte` trần an toàn (`safeRaw + safeShown`, chủ → khách). |
| **T011-04 (TC 20)** | `[NG]` | **Loa ngoài & Chống vọng:** Hai máy dùng loa ngoài thật chạy bước kẻng hiệu chỉnh và chơi thử `5 phút`. | Bước kẻng phát hiện vọng (`E − F > 10 dB`) bắt buộc Nhấn để nói; trong `5 phút` chơi `≤ 1` lần lên mức `V1+` do vọng loa. |
| **T011-05 (TC 21b)** | `[TĐ]` + `[NG]` | **Trễ miệng–tai ≤ 400 ms kể cả TURN:** Phát xung âm từ máy A qua mic giả, ghi đầu ra loa máy B ở mạng nhà và khi ép `?relay=1`. | Độ trễ miệng–tai `≤ 400 ms` trong cả hai trường hợp. |
| **T011-06 (TC 22b)** | `[TĐ]` | **Pháo liền đêm 30 tầm 10 ô:** Trong `night30_m1` giây `35–85`, người nói trên mái `(16,9)` cách người nghe `10 ô` phát `V3` (vs `V1`). | Nghe được `V3` ở khoảng cách `10 ô` (`≤ 20 ô`), trong khi `V1` bị giảm `−24 dB` và `V2` giảm `−12 dB` theo `VOICE_PARAMS.fireworks`. |
| **T011-07 (TC 23)** | `[TĐ]` | **Giới hạn trần đỉnh `−3 dBFS`:** Máy A phát tệp `"hét tối đa"` (`−1 dBFS`), đo đỉnh đầu ra sau `DynamicsCompressor` ở máy B. | Đỉnh đầu ra giọng tại máy B **`≤ −3 dBFS`** (tuyệt đối không clip/vượt trần). |
| **T011-08 (TC 25 & 26)** | `[TĐ]` | **Ván 2 người & Bậc lùi:** (a) Kiểm tra lịch 2 người đặt chung `xuong` cả 2 buổi và `MetricsLog` có trường `% thời gian nghe được nhau`; (b) Build với `VITE_VOICE_TIER=B` chạy lại cùng phòng. | (a) Cả 2 buổi hợp lệ ở `xuong`, log ghi tỷ lệ nghe nhau `>= -12 dB`; (b) cờ bậc B tắt `ProximityVoice` nhưng lính vẫn nghe `MicMeter` và ping vẫn hiện bình thường. |
| **T011-09 (TC 28)** | `[TĐ]` | **Build bậc A:** Chạy `VITE_VOICE_TIER=A npm run build` và `npm run sim:test`. | `npm run build` qua sạch (`0` lỗi TS), `sim:test` đạt 100%, `0` console error khi chạy trình duyệt. |
