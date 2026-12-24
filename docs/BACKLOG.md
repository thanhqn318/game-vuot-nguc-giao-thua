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
| T-029 | Giọng giữa hai khách: hiện chỉ nối khách ↔ chủ phòng; làm lưới đầy đủ trước khi thử từ 3 người (không chặn T-012 đợt 2 vì chỉ 2 người) | tech-lead + gameplay-programmer | M | `qa` — mỗi cặp một kết nối âm thanh riêng (`src/net/audioMesh.ts`), 13 ca net + 10/10 bước trên 3 tab Chromium (`docs/qa/evidence/T-029/`). Đường âm thanh đổi so với T-011 → phải thử lại ở T-012 đợt 2; [NG] mic/tai nghe thật, vọng, Wi-Fi nhiều máy. Gợi ý: `WorldScene` gỡ giọng theo `onRemoteAudioStreamEnded` (làm ở T-064) |
| T-030 | Lỗi nhỏ sau QA (`docs/qa/T-017-T-024.md`): **Q1** gõ nhiều từ mất khoảng nghỉ giữa từ (`knockSchedule.ts:19`) — ảnh hưởng giải mã gõ bằng tai, **phải xong trước T-012** · Q2 câu báo lỗi mic đè mép HUD (`UiScene.ts:485`) · Q3 dòng "gõ gần đây" bị che (`t006Panels.ts:341`) · G1 nhịp bước trùng từ "Ai" (`puzzles.ts:61`) · G2 "Để sau" mà nhãn vẫn "Bấm bật Mic" · G3 lỗi mic lạ hiện tiếng Anh · G4 nhãn tiêu đề ghi "2 nhân vật" | gameplay-programmer (+ game-designer cho G1) | S | **done** — QA `docs/qa/T-030.md`; thêm: nhịp phát lại 300/650/1200/2400, nhịp bước mới, gõ bằng giữ E/A, ngắt từ chỉ tính lúc im, tắt dần tiếng gõ |
| T-031 | Lỗi nhỏ sau QA T-030: **L2** giữ E rồi đi khỏi góc gõ → `pressTick` không xóa, đồng hồ ngắt từ đứng 4 s, tiếng gõ có thể ghi nhầm cho Hai Lò (`storyEvents.ts:337,400`) — **nên xong trước T-012** · L1 dòng nhắc bàn gõ nói E bắt đầu W3 nhưng E lại gõ (`t006Panels.ts:382`, `WorldScene.ts:486`, `interact.ts:719`) · L3 lời trong game còn tả nhịp bước cũ (`puzzles.ts:54`, `storyM1.ts:16`, `storyFull.ts:22,25`) · GDD dòng ~1357 còn số nhịp cũ · `pressTick` dùng chung cho mọi người chơi khi online | gameplay-programmer (L1, L2) + narrative-writer (L3) + game-designer (GDD) | S | **done** — QA `docs/qa/T-031.md` |
| T-032 | Lỗi sau QA T-031: **N1** giữ E ở góc gõ rồi đổi sang nhân vật khác → nhân vật mới tự tương tác (vd Hai Lò tự lấy Dũa), `WorldScene.ts:573,613` — ảnh hưởng chơi đơn, **xong trước T-012 đợt 1** · **N2** online: người này đang gõ dở mà người khác gõ ở góc khác thì từ bị cắt (bộ đệm `taps` dùng chung, `storyEvents.ts:508`) — trái GDD §5.5, **xong trước T-012 đợt 2** · nền nhãn `[E]` hẹp hơn chữ | gameplay-programmer | S | **done** — QA `docs/qa/T-032.md` ("Chốt từ" chỉ chốt từ người bấm) |
| T-061 | Góp ý sau QA T-032: G1 đồng hồ "hết câu" dùng chung khi online, GDD §5.5 ghi riêng → chọn sửa GDD hay code; G2 đang giữ E mà bấm phím nhân vật đang cầm/không cầm được thì hủy cú gõ (hiếm, an toàn); G3 phông thiếu "↔" (`levelsM1.ts:97` nhãn ô phát cơm); designer thêm nửa câu về nút "Chốt từ" vào §5.5 | game-designer + gameplay-programmer + pixel-artist | XS | `todo` |
| T-062 | sim:test sắp chạm ngân sách 60 s (≈42 s chạy riêng sau T-038): tách ca chạy dài (vd t038 #12 chạy yên 3 ngày) sang `sim:test:long` hoặc giảm tick; giữ ca nhanh trong `npm test` | tech-lead | S | `qa` — npm test chạy song song ≈ 20–24 s (trước 45–55 s), `sim:test:long`, `test:all` 474 ca; ngân sách tính theo CPU |
| T-063 | Lời lính khi rọi đèn thấy chui ô thoáng (`LAMP_SWEEP_LINES` thiếu, hiện chỉ "!") + 2 chuỗi M1 > 80 ký tự (`HAI_LO_PRIVATE_SCENE.khaiReply`, `imReply`) tách khung | narrative-writer (+ gameplay-programmer nếu cần tách khung) | XS | `qa` — lời + khung tách đã có (`khaiReplyFrames`, `imReplyFrames`, `LAMP_SWEEP_LINES.crawlOut/crawlIn`); programmer cần nối (`t006Panels.ts:298`, `day.ts:335`) |
| T-065 | Sau QA T-036a/038/039: 100 Nghi ngờ do bị thấy ở nơi khả nghi không vào hầm (`stealth.ts:516`, có từ M1, trái GDD 5.3); T-039 L1 đồng hồ gợi ý khi mở W1 bằng nút, L2 bong bóng thiếu nền, L3 nhãn che mặt Khải khi viết, L4 viết/giải thích xong không có phản hồi; `sim:stuck` chưa chạy lính T2 | gameplay-programmer | S | `doing` — cùng lượt sửa T-038 |
| T-066 | Đồng đội AI "Theo lịch" đứng yên ở sân cả ngày; GDD 5.9.7 (đường ray ban ngày) chưa việc nào nhận | game-designer (tiêu chí) → gameplay-programmer | M | `todo` — tiêu chí ở spec T-066 (Phụ lục B.8), cỡ M, làm ở bản full trước. **Producer không theo đề nghị "không làm cho M1"**: T-012 chưa ai thử nên chưa có kết quả để so; nếu T-066 xong mà T-012 chưa bắt đầu thì áp cho M1, ghi lại 4 replay vàng và gắn tag mới thay `m1a-t012` |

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

**Trạng thái M2: MỞ BĂNG theo quyết định chủ dự án (2026-12-23)**, trước khi có kết quả T-012 — chủ dự án chấp nhận rủi ro phải làm lại nếu thử người thật cho thấy vòng chơi chính chưa vui. T-012 vẫn khuyến nghị chạy càng sớm càng tốt; nếu trượt (a) hoặc V1 thì dừng M2, quay lại thiết kế. M3 vẫn `nháp`, đóng băng.
Quy trình M2: game-designer rà spec `M2-noi-dung-day-du.md` + chia `T-0xx` có tiêu chí → design-critic duyệt → sản xuất từng việc (spec → asset/dữ liệu → code → QA). Code M2 nháp của Gemini chỉ là điểm xuất phát, không tính là xong.
3 đề xuất cắt — **chủ dự án quyết 2026-12-24: GIỮ đường đêm B và lỗ rào phía chợ (làm trong M2); CẮT "điện thoại chơi online" khỏi M2** (điện thoại chơi đơn T-053 vẫn theo kế hoạch, trượt sang M3 đầu tiên nếu chậm).

(Ghi chú cũ, kiểm toán 2026-12-08:) Gemini làm M2/M3 trước khi qua cổng T-012, trái GDD §13 và `CLAUDE.md`.

Lỗi M2 đã biết (sửa khi mở băng): **L1 Chặn** — cửa sổ buồng nam dẫn ra dải 1 ô bị rào kín, nghi KT1 không đạt được (`levelsFull.ts:28-34`) · **L2 Chặn** — ô tường biển (45,8) là cửa gỗ mở sẵn, đi thẳng xuống bãi lạch, KT5 không bao giờ xảy ra (`levelsFull.ts:22`) · **L4** — 6 lộ trình lính bản `full` cắt qua tường (`g_dem30_k2` kẹt 107 lần) · spec M2/M3 gộp, không chia `T-xxx`, chưa qua critic; ca kiểm M2 tự đặt mã khác spec §10 và gán thẳng kết quả · 3 đề xuất cắt bị tắt trên thực tế khi chủ dự án chưa quyết · chưa có điều khiển cảm ứng cho điện thoại chơi đơn.

Việc khi mở băng M2 (từ GDD v1.6, T-023): rà spec `M2-noi-dung-day-du.md` theo R1/E2/E4 rồi chia mã `T-xxx` và qua critic · `interact.ts:987` kiểm bắt quả tang khi đưa thư, không xóa `letter_written` · Hai Lò hợp lệ ở hành lang VP chỉ ngày 28–29 · đầu mỗi đêm mọi AI về `Chờ` · `aiConfessBelow` thành hằng số dữ liệu (mặc định 50) · level-designer: đường ngắn nhất từ vị trí đầu đêm 30 tới thúng > 60 s (GDD §6.3) · báo động dùng chung một luật, không nhánh riêng "trước 0:00 → KT4" · GDD §5.5: nhịp bước Năm Cười `··—` có tiếng dài, mâu thuẫn luật "nhịp bước chỉ dùng mẫu ngắn" (sound-designer) — game-designer chọn một cách · `storyFull.ts` `tapDurationsMs` của Đồ Lương (`[380, 90]`) và Năm Cười (`[100, 100, 380]`) còn nhịp cũ, sửa theo GDD §5.5 · câu Ông Cả về dáng đi đang luôn nói về Tư Kéo, M2 có 3 nghi phạm thì phải theo kẻ chỉ điểm thật.

### Việc M2 (spec `docs/design/M2-noi-dung-day-du.md`, GDD v1.7)

| Mã | Việc | Phụ trách | Cỡ | Trạng thái |
|---|---|---|---|---|
| T-033 | Sửa bản đồ full: L1 (KT1 không tới được), L2 (cửa tường biển mở sẵn), L4 (lính tuần xuyên tường) | level-designer | M | `qa` — L1/L2/L4 đạt (`pathcheck.ts`), build + test qua; luật > 60 s KHÔNG đạt bằng bản đồ (nhỏ nhất 12,9 s) → designer chốt ở spec. Cần thêm: art ô `Y`/`C` (pixel-artist), `TECH.md` §7 (tech-lead), các sửa code ghi trong spec |
| T-034 | Duyệt spec M2 (cổng trước mọi việc code M2) | design-critic | S | **done** — critic review §14–15; GDD v2.2 (đợt 13): critic review §17 đạt có điều kiện, F1–F4 đã sửa trong tài liệu, critic đọc lại XS cùng đợt sau |
| T-035 | Hạ tầng kiểm thử M2 (sim:paths, sim:stuck, replay có expect, walkTo) + tách m2Features.ts; **mở lại** #4b (đo khứ hồi đường B, đường vòng lỗ rào) và #11 (pathcheck.ts bỏ kiểm > 60 s) | tech-lead | M | `qa` — sim:paths (a)–(f), khung đường B 45 s (còn 27,9 s ở cửa sổ), kiểm vùng đêm của Út, đọc mốc từ `FULL_NIGHT30` |
| T-036 | (đã tách) xem T-036a / T-036b | level-designer | — | — |
| T-036a | Bản đồ theo GDD 7.1: W1, W4, hầm, chỗ giấu giả, bếp, tăng cường, đường A ≤ 38 s | level-designer | M | **đạt [TĐ]** — QA `docs/qa/T-036a.md`; #15 [NG] chờ nối hình (T-064); chạy lại #16 sau khi hai cửa đóng ban đêm |
| T-036b | Dữ liệu đêm 30 + cận trên đường thoát; #22–#24: ô dành sẵn `onTile`/`when`, `FULL_NIGHT_PATH_B`, lỗ rào + ngõ chợ `FULL_FENCE_LANE` (dời về x36..39,y33); #1b sửa chữ "> 60 s" trong k1-k4.md; ô `^` (chỉ Út leo) | level-designer (+ pixel-artist) | M | `qa` — mapcheck-t036b, sim:paths (a)–(f), sim:stuck đều đạt: đường B 17,1 s, vòng lỗ rào 27,1 s, mái + vòng 46,4 s, cửa sổ an toàn 23,6 s; #18 (Bảy Thận đứng lộ) bật khi T-047b #13 xong |
| T-037 | 2 cờ `enableNightPathB`, `enableMarketFenceHole` mặc định BẬT; chặn điện thoại online không phụ thuộc cờ; #5 công tắc khẩn (mỗi cờ tắt vẫn chạy trọn ván, bắt buộc qua ở T-059) | gameplay-programmer | XS | `qa` — 13 ca t037 đạt; đọc cờ qua `isFeatureEnabled(state, cờ, móc)`; 3 móc còn CHƯA NỐI (T-042 #7, T-043 #6, T-047) — bắt buộc qua ở T-059 với `--t059`; #4 [NG] laptop cảm ứng |
| T-038 | Lịch 3 ngày + luật theo ngày (E4, R1, đêm 28–29, Đợi) | gameplay-programmer | M | `sửa` — đang sửa theo QA `docs/qa/T-038.md` + luật mới #14–#16 (GDD v2.3: 18:30 lùa cả bốn người về buồng) |
| T-039 | Kỹ năng Khải, Vật ngã, cờ bị thương | gameplay-programmer | M | **done** — QA `docs/qa/T-039.md` ĐẠT; 4 lỗi Nhẹ gom vào T-065 |
| T-040 | Ngày 27: mở đầu, P1, P2, W1, W2, Dạy gõ, Ông Cả | gameplay-programmer | M | `todo` |
| T-041 | Ngày 28 đầy đủ: P3, P4, P5, thư (E2), Út dạy gõ, bẫy tin giả, khám 19:00 | gameplay-programmer | M | `todo` |
| T-042 | Trạm xá, đêm 28–29 (đường A), Bảy Thận, P7, P9, dự phòng P5 | gameplay-programmer | M | `todo` |
| T-043 | Ngày 29: W4, P6, P8, P10, dấu hiệu, đối chất, bảng kế hoạch 21:00 | gameplay-programmer | L | `todo` |
| T-044 | Dữ liệu 3 nghi phạm, nhịp bước, câu Ông Cả theo kẻ chỉ điểm thật; AUDIO.md theo D1 | narrative-writer + game-designer + sound-designer | S | **done** — dữ liệu + lời; nối code ở T-045 |
| T-045 | Kẻ chỉ điểm xoay vòng + giữ bí mật trên mạng (sửa lộ danh tính Đồ Lương/Năm Cười) | gameplay-programmer (+ tech-lead) | M | `doing` — kèm luật nghi phạm vắng mặt đêm 28–29 (spec T-042 #7 (m)) và gói riêng theo người cầm nhân vật (D27-a) |
| T-046 | Hội ý H1, H3, H5 đầy đủ | gameplay-programmer | M | `todo` |
| T-047a | Ô `^` (chỉ Út leo), hành động Leo, hàm dựng ô dành sẵn (#20) — làm sớm; T-042 phụ thuộc việc này | gameplay-programmer | S | `doing` |
| T-047b | Lõi đêm 30 (#1–#16, #18, #19, #20d): thúng 0:00, đổi gác 0:05, phục kích, báo động, AI Theo tự đi qua, Bảy Thận | gameplay-programmer | L | `todo` — cần T-036b, T-039, T-045, T-047a |
| T-047c | Lỗ rào phía chợ + Tí gặp mạ (#17, #21, #16c) | gameplay-programmer | M | `todo` — cần T-047b, bộ lọc gói riêng của T-045 |
| T-064 | Nối hình và tiếng M2 vào game: 12 mục ở `ASSETS.md` (đặc biệt `durationsMs` từng khung cho 3 dáng đi — sai là hỏng manh mối; tileset `tiles-prison-m2`; bỏ xoay lính ngã), 34 khóa âm thanh + nhạc theo ngày (`AUDIO.md`), nạp theo nhóm | gameplay-programmer | M | `todo` — sau T-047a; không đụng luật mô phỏng |
| T-048 | Kết thúc + Sự thật | gameplay-programmer + narrative-writer | M | `todo` |
| T-049 | Điểm lưu giai đoạn qua các ngày (lưu/tải không lệch) | gameplay-programmer + tech-lead | M | `todo` |
| T-050 | Online 3–4 người (cần T-029, T-032) | tech-lead + gameplay-programmer | L | `todo` |
| T-051 | Giọng M2: luật mô phỏng | gameplay-programmer | M | `todo` |
| T-052 | Kênh chữ + tiếp cận M2 | gameplay-programmer (+ narrative, level) | M | `todo` |
| T-053 | Điện thoại chơi đơn (cảm ứng) | gameplay-programmer + tech-lead (+ pixel-artist) | L | `todo` |
| T-054 | Art M2: tile, nhân vật, động tác, đạo cụ, hiệu ứng | pixel-artist | L | `qa` — phần 2 xong: 15 sheet nhân vật, props, tileset `tiles-prison-m2`; hình M1 trùng byte. Producer duyệt: áo tơi lá của Bảy Thận, khăn đôi mạ–Tí, sạp thu gọn. Còn yếu: động tác xuống dây dễ đọc thành leo lên, Út mở khóa nhìn từ lưng (dùng bản ngang). Nối vào game: T-064 |
| T-055 | Âm thanh M2 | sound-designer | M | `qa` — 34 khóa mới, M1 33/33 trùng byte; #5 [NG] nghe bằng loa chưa làm; 15,15 MB WAV → nạp theo nhóm ngay, OGG hoãn |
| T-056 | Lời thoại + chữ M2 | narrative-writer | M | `qa` — lời M2 + #8 đường B/lỗ rào xong (FENCE_HOLE_STORY, NIGHT_PATH_B_LINES, CONFRONT_STORY ban đêm…); chưa có ca kiểm độ dài/phông tự động (#4); #9 dòng HUD 18:30 chờ writer chốt |
| T-057 | Cân bằng E1 (aiConfessBelow + mô hình tỷ lệ KT5) | game-designer + tech-lead | M | `todo` |
| T-058 | Replay vàng cho 5 kết thúc + chống kẹt, chỉ input thật | qa-tester (+ tech-lead) | L | `todo` |
| T-059 | QA tổng M2 | qa-tester | L | `todo` |
| T-060 | Critic chấm M2 (studio/reviews/vuot-nguc-giao-thua-M2.md) | design-critic | M | `todo` |

Rủi ro lớn nhất (designer): ràng buộc đêm 30 > 60 s — ước lượng thô hiện ~35 s cho Út; điểm dừng ở spec §4.3 (nếu không đạt → sửa GDD qua critic).

## Chờ chủ dự án quyết

1. ~~3 đề xuất cắt~~ — **xong 2026-12-24**: giữ đường đêm B + lỗ rào phía chợ; cắt điện thoại online khỏi M2.
2. Tài khoản Cloudflare (Workers + TURN, ~0–6 USD/tháng) và thêm `wrangler` — trước T-009.
3. Người thật thử giọng nói (2–3 nhóm × 2 người) — trước T-012.
4. Người hiểu sử đọc `story.md` §14 (23 mục cần kiểm chứng) — trước M2.

## Quyết định kỹ thuật đã duyệt (Producer)

- 2026-12-24: âm thanh M2 nạp theo nhóm (boot / night30 / ending) ngay; mã hóa OGG hoãn tới trước T-053 (không cài ffmpeg/thư viện mới lúc này). Dùng chung `bgm-ending` cho KT1 và KT2 bốn người. Vẽ tile M2 theo bảng ô `prison-frames.json` (`artFrame()` chỉ ở lớp hình). Lỗi `lore` ở `interact.ts:811` (P6/P10 không nhặt được) sửa trong T-043 bằng code, không đổi dữ liệu tạm. Giữ `night` trong dòng tăng cường; T-038 #11 sửa lộ trình theo giai đoạn.

- Màn hình nhỏ hơn 960×540 (điện thoại) phóng kiểu FIT; từ 960×540 trở lên phóng bội nguyên.
- Lưu game M3 dùng `localStorage`.
- Hội ý, bàn gõ, đố chữ là lớp phủ trong `UiScene`.
- Bậc giọng mặc định khi build: **B** (`VITE_VOICE_TIER`).
