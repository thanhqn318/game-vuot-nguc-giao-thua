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
| GDD được `design-critic` chấm **Đạt** | v1.3: C1–C4 đạt; **còn D1** (khóe mắt gác đứng, review §9). Giao được ngay: đêm 30 rút gọn, bản đồ K1, đèn dầu/HUD giọng, hồi quay mặt. Chờ D1: gác đứng/khóe mắt, điểm canh K2–K3 |
| `art-style.md` khớp GDD (B6, đèn dầu, chỉ báo khu, phông) | `pixel-artist` đang rà |
| `TECH.md` + lõi mô phỏng | Xong (tech-lead làm lại lõi của Gemini) — cần QA khói T-001 |

## M1a — Lát cắt "Ngày 28 Tết": chơi đơn + giọng bậc B

| Mã | Việc | Phụ trách | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| T-001 | Khung dự án: 2 lớp hiển thị, phóng bội nguyên, phông "Mực 18" + trang thử 134 ký tự, Title → World → Ending, móc debug + bản ghi/replay | tech-lead → qa-tester | — | `doing` | QA lại 2026-12-01: **KHÔNG ĐẠT** (`docs/qa/T-001.md`). Sửa: B1 vạch trần dồn mảng `ceilingBars` khi vào lại World (tech-lead) · B2 trang thử chỉ hiện 93/134 ký tự (tech-lead sửa TitleScene) + phông thiếu `[ ] –` (pixel-artist thêm glyph) · B3 Ending in id thô · B4 debug hook trỏ phiên cũ · B5 favicon 404 · B6 `teleport` id sai ném lỗi (tech-lead). Sau đó QA lại |
| T-016 | `npm run sim:test`: chạy replay mô phỏng trên Node (vite build --ssr), không thêm thư viện | tech-lead | T-001 | `todo` | Để QA tự động hóa tiêu chí |
| T-002 | Bản đồ M1 K1–K3 (trừ trạm xá) theo GDD 7.1: tường 1 ô, hầm chung tường góc gõ, kho xưởng, kho bếp, ô phát cơm, phòng thăm, gác đứng hành lang VP, lộ trình `R_T1_*`/`R_T2_*`, ghi chú đếm tường 5.8.4 | level-designer | T-001 | `qa` | Xong 2026-12-01: bản đồ 67×31 (`docs/levels/m1-k1-k3.md`, `src/data/levelsM1.ts`), build qua (Producer chạy). Còn: (a) level-designer thêm ô `_` rào thấp/mép mái vào `tiles.ts` (chặn đi, không chặn nhìn/tiếng) và đổi 21 ô `M1_PENDING_LOW_FENCE`; (b) game-designer trả lời cùng đợt D1: vòng `g_m1_san` 37,6 s vs điểm xa 14 ô; H3=a gác sát cửa chỉ nghe V3 → "phải im" chưa hiệu lực; xác nhận +1 sắt vụn sân sau. Việc code từ bản đồ (gác đứng theo `M1_GUARD_POSTS`, lính theo giờ, ô đổi theo giờ, tăng cường, nạp `M1_NIGHT30`, vùng che theo giờ, sửa `stealth.getActorZone`, `InteractableKind` thiếu loại, `M1_BAR_HANDOFFS`) → đưa vào spec T-005/T-007/T-010 |
| T-003 | Asset M1: sprite nhân vật/lính/Cai Hứa/Tư Kéo, tileset K1–K3, đồ tương tác + icon `item-<id>`, đèn dầu đủ trạng thái (C4) | pixel-artist | art-style xong | `doing` | Đợt 1 xong (2026-12-01): 6 bộ sprite × 3 hướng + `anims.json`, tileset 16 ô, đèn dầu 13 khung + vòng trần 8 khung (4 trạng thái), nhãn che, icon khu. Đèn V3 sửa không đỏ mặc định (khung 13–14 = nguy). Còn: vòng tiếng ngoài thế giới V3 đang ghi "vòng trong tetRed" (art-style ~dòng 154) → đổi sang dày/đậm hơn, không đỏ (Producer chốt: đỏ chỉ = nguy thật); Cai Hứa, Bảy Thận, 2 nghi phạm, tù nền, chân dung 48×48, icon vật phẩm, sprite đồ tương tác, lò rèn/bếp động, hiệu ứng |
| T-003c | Nối asset mới vào code: `BootScene` tạo hoạt ảnh từ `anims.json` (đi khung 2–5, 3 hướng, rón rén, kỹ năng, phản ứng lính); `UiScene` dùng `ui-oil-lamp` theo mức giọng + trạng thái, `ui-lamp-ring` theo `safeCeiling`, phóng ×2, nhãn che ×1, `ui-zone-icons` | gameplay-programmer | T-003 đợt 1, T-004 | `todo` | Gộp vào T-004 (hoạt ảnh) và T-010 (đèn) khi viết spec |
| T-003b | Âm thanh M1: kẻng, gõ tường (đá/gỗ/sắt), dũa, pháo lẻ/liền, búa rèn, bát đũa, ping | sound-designer | — | `qa` | Làm lại xong (33 WAV, tự kiểm ALL OK, chưa nghe bằng tai) — `docs/AUDIO.md`. Key gõ đổi thành `sfx-knock_<âm>` (+`_long`). Producer chốt: tạm nhận Tí gỗ / Hai Lò bát / Khải đá / Út sắt / Ông Cả "hầm" (designer ghi vào GDD cùng đợt D1); giữ WAV cho M1, quyết OGG trước M2 (điện thoại). Cần chủ dự án nghe thử nhạc ngày 28 + đêm 30 |
| T-004 | Di chuyển + **va chạm tường** (`rectHitsSolid` tại `TODO(T-004)`), Tí chui ô thoáng, lính không xuyên tường, nón nhìn bị chặn; camera vùng chết 32×24 + chuyển 150 ms; đổi 4 nhân vật; AI Theo/Chờ (R); chuyển hằng số Nghi ngờ/nhịp gác vào `src/data`; Title chỉ cho chọn Tí/Hai Lò/Út | gameplay-programmer | T-001, T-002 | `todo` | Spec xong: `docs/design/T-004-di-chuyen-va-cham.md`. **Lỗi đã xác nhận:** nhân vật đi xuyên tường. Producer chốt: cơ chế đổi đủ 4 nhưng M1 mở 3 (phím 3 từ chối + thông báo); nhân vật bị rời → Chờ; vạch thể lực 12×1 dưới chân; Chui: T-004 lo đi xuyên ô thoáng, T-005 lo bắt quả tang +30. Designer bổ sung GDD 5.9.3 + §9 cùng đợt D1. Tech-lead + level-designer nhận trường/file mới: `postAngles?`, `shadowSpots?`, `canCrawl`, `suspicion.ts`, `ai.ts`, `camera.ts`, `levelsTest.ts` |
| T-005 | Lịch ngày 28, Đợi (T; online cần mọi người Sẵn sàng), điểm danh, khám 17:00, túi & chỗ giấu, đẩy thùng, chui ô thoáng, mở khóa, P3, P4, kỹ năng Q, dũa cùn | gameplay-programmer | T-004 | `todo` | |
| T-006 | W3 gõ tường (bàn gõ 12 từ), Trò chuyện, cảnh riêng Hai Lò 17:30, H3 rút gọn, kẻ chỉ điểm Tư Kéo + manh mối, trao đồ qua song (C1) | gameplay-programmer + narrative-writer | T-005 | `todo` | |
| T-007 | Đêm 30 rút gọn `night30_m1` + "Sự thật" mini + nối âm thanh | gameplay-programmer | T-003, T-003b, T-006, **GDD C1–C2** | `todo` | |
| T-010 | Trần an toàn theo v1.2 (`Leff`, đếm tường, luật lúc phải im), `MicMeter` bậc B (hiệu chỉnh 3 bước, VAD), Không mic + chữ thì thầm + ping, Thư thả, log T1–T5 | gameplay-programmer | T-004, **GDD C3–C4** | `todo` | Chuyển từ M1b lên M1a vì bậc B thuộc M1a |
| T-008 | QA toàn bộ tiêu chí chơi đơn M1a + `design-critic` chấm vui M1a (`studio/reviews/vuot-nguc-giao-thua-M1a.md`) | qa-tester → design-critic | T-007, T-010 | `todo` | Một phần tiêu chí cần người thật |

## M1b — Online 2 máy + giọng bậc A

| Mã | Việc | Phụ trách | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| T-009 | `src/net/`: báo hiệu Cloudflare Workers + Durable Objects, TURN, phòng 5 ký tự, sao 20/15 Hz, mượn nhân vật AI, rớt mạng & vào lại, phòng chờ + lính rơm | tech-lead + gameplay-programmer | T-008, **chủ dự án duyệt** | `todo` | Cần tài khoản Cloudflare + devDependency `wrangler` |
| T-011 | Spike giọng (TECH/feasibility §9) rồi voice proximity full-mesh, lọc tường, giới hạn −3 dBFS | tech-lead | T-009 | `todo` | |
| T-012 | Thử người thật giọng nói (V1–V10, T1–T5, A/B Lính nghe/Thư thả) | Producer + chủ dự án + design-critic | T-011 | `todo` | **Cần chốt người thử** |

## M2 — Nội dung đủ · M3 — Hoàn thiện

Giữ như GDD §13 (K1–K4, P1–P10, W1–W4, 3 nghi phạm, H1/H3/H5, đối chất, 17 tràng pháo, 4 kết thúc, online 3–4 người, chuyển chủ phòng; M3: lưu game, Sổ tay, Ghi chú lịch sử, quyền riêng tư, cân bằng). Chia việc chi tiết sau khi M1a qua cổng vui.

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
