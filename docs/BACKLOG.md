# Backlog sản xuất — Vượt Ngục Giao Thừa

> Producer (phiên Claude chính) quản lý file này theo `CLAUDE.md`. Nguồn: `GDD.md` v1.2+, `TECH.md`, `story.md`, `art-style.md`.
> Lập lại ngày 2026-12-01 sau khi thẩm định phần do AI khác (Gemini) làm ngoài quy trình.

## Quy trình mỗi việc (bắt buộc)

1. `game-designer` viết spec `docs/design/T-xxx-<tên>.md` (mục tiêu · luật · số liệu · trường hợp biên · **tiêu chí hoàn thành**). Việc thuần kỹ thuật thì `tech-lead` viết spec.
2. Asset / dữ liệu song song nếu khác file: `pixel-artist`, `sound-designer`, `level-designer`, `narrative-writer`.
3. `gameplay-programmer` (hoặc `tech-lead`) code theo spec; `npm run build` phải qua.
4. `qa-tester` kiểm theo tiêu chí trong spec → `docs/qa/T-xxx.md` (ĐẠT / KHÔNG ĐẠT).
5. Chỉ Producer đổi trạng thái sang `done`, sau khi đọc báo cáo QA.

Trạng thái: `todo` · `spec` · `doing` · `qa` · `done` · `nháp` (= có code/asset làm ngoài quy trình, coi như chưa làm cho tới khi qua đủ bước 1–5).

## Cổng trước khi sản xuất

| Cổng | Trạng thái |
|---|---|
| GDD được `design-critic` chấm **Đạt** | **Đạt hoàn toàn cho toàn bộ M1** (v1.4b, critic Mục 11). Mở khóa toàn bộ task M1 |
| `art-style.md` khớp GDD (B6, đèn dầu, chỉ báo khu, phông) | **Đạt** (đã sửa §5.1 vòng V3 + vòng khóe mắt + §7 bỏ ví dụ sai, critic Mục 11) |
| `TECH.md` + lõi mô phỏng | Lõi tốt; `TECH.md` thiếu phần mạng/giọng/lưu/`server/` (T-022) |
| GDD v1.5 (Gemini sửa, đợt 5) | **CHƯA DUYỆT** — design-critic đọc lại (T-023) |
| Cổng vui M1a | **Đạt kỹ thuật, CHƯA DUYỆT VUI** — chờ T-012 (người thật). Bản duyệt M1a ký critic ngày 03/12 bị hạ theo `studio/reviews/process-audit-2026-12-08.md` |
| Cổng M1b | Phần mềm có; cổng chưa qua (T-012). Online **chưa đủ an toàn để phát hành công khai** (`studio/reviews/code-audit-2026-12-08.md`) |

## Kiểm toán 2026-12-08 (Producer + tech-lead + qa-tester + design-critic)

Báo cáo: `studio/reviews/code-audit-2026-12-08.md` · `docs/qa/AUDIT-2026-12-08.md` · `studio/reviews/process-audit-2026-12-08.md`.
Quy định mới: mọi bằng chứng QA phải nằm trong `docs/qa/evidence/` (bằng chứng ở `~/.gemini/...` không được tính); không vượt cổng khi chưa có duyệt thật.

### Phải sửa trước buổi thử T-012 (LAN)

| Mã | Việc | Phụ trách | Cỡ | Trạng thái |
|---|---|---|---|---|
| T-017 | Màn tiêu đề mặc định về lát cắt `m1`; ẩn "Ghi chú lịch sử" (chưa kiểm chứng sử); bản M2 chỉ mở bằng cờ dev | gameplay-programmer | S | **done** — QA `docs/qa/T-017-T-024.md` |
| T-018 | `validateGuestCommand` ở chủ phòng: kiểm kiểu + miền (kẹp `moveX/Y` ∈ {-1,0,1}, `text` là chuỗi ≤ độ dài, khách không được `set_ears_on`, không chọn thay nhân vật người khác như `confront_choice`) + test ca âm | gameplay-programmer | M | **done** — net:test 205/205 |
| T-019 | Mic: thanh Mic trên HUD (`UiScene.ts:230-233`) phải qua đồng thuận; báo rõ khi mic bị từ chối (L7); lời nhắc bật mic khi chơi đơn (đề xuất #1 critic M1a) | gameplay-programmer | S | **done** — QA `docs/qa/T-017-T-024.md` |
| T-020 | Giữ E từ "Lặng" sang pháo liền thì Út vẫn dũa (L3, `engine.ts:136-138,168`); `stuckCheckDist: Infinity` → giá trị hữu hạn để tải lại không lệch (L5) | gameplay-programmer | S | **done** — QA `docs/qa/T-017-T-024.md` |
| T-021 | Làm lại 3 replay vàng M1a bằng input thật, đưa vào `sim:test` (hồi quy); thêm script npm `net:test`, `ws:test` | qa-tester + tech-lead | S | **done** — 4 replay vàng (2 bàn phím thật, 2 script) trong sim:test, QA `docs/qa/T-021.md` |
| T-024 | Ghi lựa chọn H3 + người nhận vào log metrics (critic 9.3); làm nốt W3 (`footstepTapDurationsMs` chưa đọc; bảng gõ chỉ hiện 2/4 câu `part1Frames`) | gameplay-programmer | S | **done** — QA `docs/qa/T-017-T-024.md` |
| T-022 | `TECH.md`: phần mạng, giọng, lưu game, `server/`, quyết định `stage_save` (tạm gửi đủ cho LAN) | tech-lead | S | **done** |
| T-023 | design-critic đọc lại GDD v1.5 (đợt 5 của Gemini) | design-critic | XS | `done` — v1.6 **Đạt** (review §13) |
| T-028 | `stage_save` (~18 KB) vượt `MAX_DC_BYTES` 16 KB → chia mảnh hoặc nén gói; khai báo `VITE_SIGNALING_URL` trong `vite-env.d.ts`; `src/net/snapshot.ts:1515` còn `stuckCheckDist: Infinity` → `PATROL.stuckDistUnset`. Phải xong trước T-012 đợt 2 (online) | gameplay-programmer | S | **done** — chia mảnh theo byte UTF-8, net:test 205/205 |
| T-029 | Giọng giữa hai khách: hiện chỉ nối khách ↔ chủ phòng; làm lưới đầy đủ trước khi thử từ 3 người (không chặn T-012 đợt 2 vì chỉ 2 người) | tech-lead + gameplay-programmer | M | `todo` |
| T-030 | Lỗi nhỏ sau QA (`docs/qa/T-017-T-024.md`): **Q1** gõ nhiều từ mất khoảng nghỉ giữa từ (`knockSchedule.ts:19`) — ảnh hưởng giải mã gõ bằng tai, **phải xong trước T-012** · Q2 câu báo lỗi mic đè mép HUD (`UiScene.ts:485`) · Q3 dòng "gõ gần đây" bị che (`t006Panels.ts:341`) · G1 nhịp bước trùng từ "Ai" (`puzzles.ts:61`) · G2 "Để sau" mà nhãn vẫn "Bấm bật Mic" · G3 lỗi mic lạ hiện tiếng Anh · G4 nhãn tiêu đề ghi "2 nhân vật" | gameplay-programmer (+ game-designer cho G1) | S | **done** — QA `docs/qa/T-030.md`; thêm: nhịp phát lại 300/650/1200/2400, nhịp bước mới, gõ bằng giữ E/A, ngắt từ chỉ tính lúc im, tắt dần tiếng gõ |
| T-031 | Lỗi nhỏ sau QA T-030: **L2** giữ E rồi đi khỏi góc gõ → `pressTick` không xóa, đồng hồ ngắt từ đứng 4 s, tiếng gõ có thể ghi nhầm cho Hai Lò (`storyEvents.ts:337,400`) — **nên xong trước T-012** · L1 dòng nhắc bàn gõ nói E bắt đầu W3 nhưng E lại gõ (`t006Panels.ts:382`, `WorldScene.ts:486`, `interact.ts:719`) · L3 lời trong game còn tả nhịp bước cũ (`puzzles.ts:54`, `storyM1.ts:16`, `storyFull.ts:22,25`) · GDD dòng ~1357 còn số nhịp cũ · `pressTick` dùng chung cho mọi người chơi khi online | gameplay-programmer (L1, L2) + narrative-writer (L3) + game-designer (GDD) | S | **done** — QA `docs/qa/T-031.md` |
| T-032 | Lỗi sau QA T-031: **N1** giữ E ở góc gõ rồi đổi sang nhân vật khác → nhân vật mới tự tương tác (vd Hai Lò tự lấy Dũa), `WorldScene.ts:573,613` — ảnh hưởng chơi đơn, **xong trước T-012 đợt 1** · **N2** online: người này đang gõ dở mà người khác gõ ở góc khác thì từ bị cắt (bộ đệm `taps` dùng chung, `storyEvents.ts:508`) — trái GDD §5.5, **xong trước T-012 đợt 2** · nền nhãn `[E]` hẹp hơn chữ | gameplay-programmer | S | `todo` |

Ghi chú T-022 (`done` 2026-12-11): `TECH.md` viết lại theo code thật; `npm test`, `net:test`, `ws:test`, `lan`, `lan:signal`; Node < 20 báo lỗi rõ. Buổi thử LAN: **không bật `?relay=1`/"chỉ qua chuyển tiếp"** (chưa có TURN). Hướng dẫn cho chủ dự án ở `TECH.md` §10.6.

### Phải sửa trước khi phát hành online công khai

| Mã | Việc | Phụ trách | Cỡ |
|---|---|---|---|
| T-025 | Gia cố `local-ws.mjs` (onClose khi server đóng, giới hạn frame/buffer, không tin `X-Forwarded-For`, vào lại cần token bí mật, chỉ chủ phòng/ứng viên hợp lệ được `host_migrate`) | tech-lead | M |
| T-026 | `cf-worker.ts`: khớp giao thức client, chặn ghi đè phòng, xác thực cấp TURN — hoặc đánh dấu "chưa dùng" | tech-lead | M |
| T-027 | `stage_save` che bí mật: mỗi máy chỉ nhận phần của mình; bản đủ chỉ ở ứng viên chủ phòng hoặc mã hóa | tech-lead + gameplay-programmer | M |

### Nợ kỹ thuật (lên lịch, không gấp)

Chuyển số liệu/đáp án/lời thoại viết cứng sang `src/data` (vd W1 `m2Features.ts:403`, ~40 chuỗi `interact.ts`) · đổi tên file theo nội dung (`m2Features`, `t006Panels`, `m3Modals`) · tách `peerSession.ts`, `startHoldInteract`/`finishBusyAction` · xóa ~9 bảng/hàm chết (`FEATURE_FLAGS`, `TEACH_KNOCK_EVENTS`, `computeSafeCeiling`…) · `UiScene.ts:131-140` dựng SimSession giả mỗi khung · giới hạn log metrics/bản ghi · WAV 5,5 MB → quyết OGG trước khi làm điện thoại · `knockState.recentWords` lưu chữ hiển thị (`label`, mô tả nhịp) vào trạng thái sim → đổi chữ là đổi hash replay vàng; chỉ lưu id/mẫu, chữ tra ở lớp UI.

## M1a — Lát cắt "Ngày 28 Tết": chơi đơn + giọng bậc B

| Mã | Việc | Phụ trách | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| T-001 | Khung dự án: 2 lớp hiển thị, phóng bội nguyên, phông "Mực 18" + trang thử 134 ký tự, Title → World → Ending, móc debug + bản ghi/replay | tech-lead → qa-tester | — | `done` | QA lại 2026-12-01: **ĐẠT** (`docs/qa/T-001.md`, 6/6 lỗi B1–B6 đã sửa và xác minh). |
| T-016 | `npm run sim:test`: chạy replay mô phỏng trên Node (vite build --ssr), không thêm thư viện | tech-lead | T-001 | `done` | QA `docs/qa/T-016.md` (2026-12-01): **ĐẠT 5/5 tiêu chí** (`sim:test` chạy ~1 s đạt 32/32, `npm run build` qua, không thêm dependency). |
| T-002 | Bản đồ M1 K1–K3 (trừ trạm xá) theo GDD 7.1: tường 1 ô, hầm chung tường góc gõ, kho xưởng, kho bếp, ô phát cơm, phòng thăm, gác đứng hành lang VP, lộ trình `R_T1_*`/`R_T2_*`, ghi chú đếm tường 5.8.4 | level-designer | T-001 | `done` | QA `docs/qa/T-002.md` (2026-12-01): **ĐẠT** (bản đồ `67×31`, thêm ô `_` rào thấp/mép mái frame 8 vào `tiles.ts` & 21 ô `x17–19,y6–12`, nối `postAngles` gác đứng). Việc code nạp lịch/tăng cường chuyển sang T-005/T-007/T-010. |
| T-003 | Asset M1: sprite nhân vật/lính/Cai Hứa/Tư Kéo, tileset K1–K3, đồ tương tác + icon `item-<id>`, đèn dầu đủ trạng thái (C4) | pixel-artist | art-style xong | `done` | Đã hoàn tất 100% qua 2 đợt (`generate-m1-assets.mjs` + `generate-m1-extra.mjs`, `docs/ASSETS.md`, `art-style.md` §5.1 V3 không đỏ), QA xác minh 56/56 asset HTTP 200 trong `docs/qa/T-008.md`. |
| T-003c | Nối asset mới vào code: `BootScene` tạo hoạt ảnh từ `anims.json` (đi khung 2–5, 3 hướng, rón rén, kỹ năng, phản ứng lính); `UiScene` dùng `ui-oil-lamp` theo mức giọng + trạng thái, `ui-lamp-ring` theo `safeCeiling`, phóng ×2, nhãn che ×1, `ui-zone-icons` | gameplay-programmer | T-003 đợt 1, T-004 | `done` | QA `docs/qa/T-004.md` (hoạt ảnh thế giới) + `docs/qa/T-010.md` (HUD `ui-oil-lamp`, `ui-lamp-ring`, `ui-mask-badge`, `ui-zone-icons`, 2026-12-02): **ĐẠT toàn bộ `[TĐ]` + `[NG]`** |
| T-003b | Âm thanh M1: kẻng, gõ tường (đá/gỗ/sắt), dũa, pháo lẻ/liền, búa rèn, bát đũa, ping | sound-designer | — | `qa` | Làm lại xong (33 WAV, tự kiểm ALL OK, chưa nghe bằng tai) — `docs/AUDIO.md`. Key gõ đổi thành `sfx-knock_<âm>` (+`_long`). Producer chốt: tạm nhận Tí gỗ / Hai Lò bát / Khải đá / Út sắt / Ông Cả "hầm" (designer ghi vào GDD cùng đợt D1); giữ WAV cho M1, quyết OGG trước M2 (điện thoại). Cần chủ dự án nghe thử nhạc ngày 28 + đêm 30 |
| T-004 | Di chuyển + **va chạm tường** (`rectHitsSolid` tại `TODO(T-004)`), Tí chui ô thoáng, lính không xuyên tường, nón nhìn bị chặn; camera vùng chết 32×24 + chuyển 150 ms; đổi 4 nhân vật; AI Theo/Chờ (R); chuyển hằng số Nghi ngờ/nhịp gác vào `src/data`; Title chỉ cho chọn Tí/Hai Lò/Út | gameplay-programmer | T-001, T-002 | `done` | QA `docs/qa/T-004.md` (2026-12-01): **ĐẠT toàn bộ `[TĐ]` (`A1`–`H3`) + kiểm ảnh `[NG]`** (`npm run build` qua sạch, D11 sạch). Còn 3 mục chơi thử 3 phút `[NG]` trên bản đồ M1 hoàn chỉnh (`B9`, `G10`, `H4`) kiểm cùng T-002 / M1a |
| T-005 | Lịch ngày 28, Đợi (T; online cần mọi người Sẵn sàng), điểm danh, khám 17:00, túi & chỗ giấu, đẩy thùng, chui ô thoáng, mở khóa, P3, P4, kỹ năng Q, dũa cùn | gameplay-programmer | T-004 | `done` | QA `docs/qa/T-005.md` (2026-12-01): **ĐẠT toàn bộ `[TĐ]` (`63/63` `sim:test`, `npm run build` sạch, `SCHEMA_VERSION = 5`, D11 sạch) + kiểm ảnh `[NG]` (`A6`, `B5`)** sau khi sửa 2 lỗi hiển thị Nhẹ (`→` glyph / banner / đèn HUD & vòng khóe mắt `g_k3_vp`). Còn `D8 [NG]` (chơi thử trọn ngày 28 bằng người thật) kiểm cùng M1a |
| T-006 | W3 gõ tường (bàn gõ 12 từ), Trò chuyện, cảnh riêng Hai Lò 17:30, H3 rút gọn, kẻ chỉ điểm Tư Kéo + manh mối, trao đồ qua song (C1) | gameplay-programmer + narrative-writer | T-005 | `done` | QA `docs/qa/T-006.md` (2026-12-02): **ĐẠT toàn bộ `[TĐ]` (`78/78` `sim:test`, `npm run build` sạch, `SCHEMA_VERSION = 6`, D11 sạch, `17/17` WAV HTTP 200) + kiểm ảnh `[NG]`** sau khi sửa 2 lỗi Nhẹ ở `t006Panels.ts` và thêm bấm nút xác nhận W3. Còn nghe thử âm thanh trên loa thật |
| T-007 | Đêm 30 rút gọn `night30_m1` + "Sự thật" mini + nối âm thanh | gameplay-programmer | T-003, T-003b, T-006, **GDD C1–C2** | `done` | QA `docs/qa/T-007.md` (2026-12-02): **ĐẠT toàn bộ `[TĐ]` (`84/84` `sim:test`, `npm run build` 50 modules sạch, `SCHEMA_VERSION = 7`, D11 sạch, `33/33` WAV HTTP 200) + 7 ảnh `[NG]`**. Còn tự nghe thử âm thanh trên loa thật |
| T-010 | Trần an toàn theo v1.2 (`Leff`, đếm tường, luật lúc phải im), `MicMeter` bậc B (hiệu chỉnh 3 bước, VAD), Không mic + chữ thì thầm + ping, Thư thả, log T1–T5 | gameplay-programmer | T-004, **GDD C3–C4** | `done` | QA `docs/qa/T-010.md` (2026-12-02): **ĐẠT toàn bộ `[TĐ]` (`94/94` `sim:test`, `npm run build` 51 modules sạch, `SCHEMA_VERSION = 8`, D11 sạch) + 10 ảnh `[NG]`**. Chưa thử micro phần cứng thật |
| T-008 | QA toàn bộ tiêu chí chơi đơn M1a + `design-critic` chấm vui M1a (`studio/reviews/vuot-nguc-giao-thua-M1a.md`) | qa-tester → design-critic | T-007, T-010 | `done` | QA `docs/qa/T-008.md` (**ĐẠT toàn bộ `[TĐ]` & ảnh `[NG]`**, 96/96 `sim:test`, 3 replay khớp hash gồm P3/P4/P5/W3) + Critic `studio/reviews/vuot-nguc-giao-thua-M1a.md` (**ĐẠT CỔNG M1a**, mở khóa M1b; kèm 3 đề xuất sửa UX trước `T-012`). Còn `[NG]` chơi tay 9–12 phút & mic thật ngoài đời. |

## M1b — Online 2 máy + giọng bậc A

| Mã | Việc | Phụ trách | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| T-009 | `src/net/`: báo hiệu Cloudflare Workers + Durable Objects + Local WS zero-dep, TURN `?relay=1`, phòng 5 ký tự, sao 20/15 Hz, mượn nhân vật AI, rớt mạng & vào lại, phòng chờ + lính rơm | tech-lead + gameplay-programmer | T-008 | `done` | QA `docs/qa/T-009.md` (2026-12-03): **ĐẠT `[TĐ]` & ảnh `[NG]`** (`31/31 net:test`, `6/6 local-ws.test`, `96/96 sim:test`, E2E 2 tab WebRTC qua `L5WUT` + `?relay=1`). Đẩy Worker thật cần tài khoản Cloudflare + `wrangler`. |
| T-011 | `ProximityVoice` bậc A: WebRTC audio full-mesh, suy hao khoảng cách + tường đá LPF 400 Hz, trần −3 dBFS WaveShaper, khóa mic khi Hầm/Hai Lò/Nghỉ, nút tắt tiếng đồng đội | gameplay-programmer | T-009 | `done` | QA `docs/qa/T-011.md` (2026-12-03): **ĐẠT `[TĐ]`** (`VITE_VOICE_TIER=A` 59 modules, `verify-t011.ts` chứng minh tắt dần `0 dB -> -21.5 dB -> 0`, tường `-30 dB/400 Hz`, trần `0.7079 <= -3 dBFS`). |
| T-012 | Thử người thật giọng nói (V1–V10, T1–T5, A/B Lính nghe/Thư thả) | Producer + chủ dự án + design-critic | T-011 | `todo` | **Chủ dự án chốt 2026-12-08: thử qua mạng LAN trước** bằng `server/signaling/local-ws.mjs` (chưa Cloudflare/TURN; báo cáo ghi rõ "chưa qua TURN"). Hai đợt: (1) chơi đơn ≥ 3 người mới → tiêu chí vui (a)(c)(d)(e); (2) online 2 người LAN → V1–V10, T1–T5, A/B Lính nghe/Thư thả. Vẫn cần chốt người thử |

## M2 — Nội dung đủ · M3 — Hoàn thiện

**Trạng thái: `nháp`, ĐÓNG BĂNG** (kiểm toán 2026-12-08). Gemini làm M2/M3 trước khi qua cổng T-012, trái GDD §13 và `CLAUDE.md`. Giữ code, không làm thêm, không tính là xong cho tới khi M1a/M1b qua cổng vui. Nếu T-012 trượt (a) hoặc V1 → quay lại thiết kế.

Lỗi M2 đã biết (sửa khi mở băng): **L1 Chặn** — cửa sổ buồng nam dẫn ra dải 1 ô bị rào kín, nghi KT1 không đạt được (`levelsFull.ts:28-34`) · **L2 Chặn** — ô tường biển (45,8) là cửa gỗ mở sẵn, đi thẳng xuống bãi lạch, KT5 không bao giờ xảy ra (`levelsFull.ts:22`) · **L4** — 6 lộ trình lính bản `full` cắt qua tường (`g_dem30_k2` kẹt 107 lần) · spec M2/M3 gộp, không chia `T-xxx`, chưa qua critic; ca kiểm M2 tự đặt mã khác spec §10 và gán thẳng kết quả · 3 đề xuất cắt bị tắt trên thực tế khi chủ dự án chưa quyết · chưa có điều khiển cảm ứng cho điện thoại chơi đơn.

Việc khi mở băng M2 (từ GDD v1.6, T-023): rà spec `M2-noi-dung-day-du.md` theo R1/E2/E4 rồi chia mã `T-xxx` và qua critic · `interact.ts:987` kiểm bắt quả tang khi đưa thư, không xóa `letter_written` · Hai Lò hợp lệ ở hành lang VP chỉ ngày 28–29 · đầu mỗi đêm mọi AI về `Chờ` · `aiConfessBelow` thành hằng số dữ liệu (mặc định 50) · level-designer: đường ngắn nhất từ vị trí đầu đêm 30 tới thúng > 60 s (GDD §6.3) · báo động dùng chung một luật, không nhánh riêng "trước 0:00 → KT4" · GDD §5.5: nhịp bước Năm Cười `··—` có tiếng dài, mâu thuẫn luật "nhịp bước chỉ dùng mẫu ngắn" (sound-designer) — game-designer chọn một cách · `storyFull.ts` `tapDurationsMs` của Đồ Lương (`[380, 90]`) và Năm Cười (`[100, 100, 380]`) còn nhịp cũ, sửa theo GDD §5.5 · câu Ông Cả về dáng đi đang luôn nói về Tư Kéo, M2 có 3 nghi phạm thì phải theo kẻ chỉ điểm thật.

## Chờ chủ dự án quyết

1. 3 đề xuất cắt (GDD §12, câu 14.4): đường đêm B ngày 28–29 · lỗ rào phía chợ · điện thoại làm máy khách online ở M2.
2. Tài khoản Cloudflare (Workers + TURN, ~0–6 USD/tháng) và thêm `wrangler` — trước T-009.
3. Người thật thử giọng nói (2–3 nhóm × 2 người) — trước T-012.
4. Người hiểu sử đọc `story.md` §14 (23 mục cần kiểm chứng) — trước M2.

## Quyết định kỹ thuật đã duyệt (Producer)

- Màn hình nhỏ hơn 960×540 (điện thoại) phóng kiểu FIT; từ 960×540 trở lên phóng bội nguyên.
- Lưu game M3 dùng `localStorage`.
- Hội ý, bàn gõ, đố chữ là lớp phủ trong `UiScene`.
- Bậc giọng mặc định khi build: **B** (`VITE_VOICE_TIER`).
