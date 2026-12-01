# Danh mục asset — Vượt Ngục Giao Thừa

> Do `pixel-artist` duy trì. Phong cách và bảng màu: `docs/art-style.md`.
> Mọi asset sinh bằng script trong `scripts/art/` (Node thuần, không thư viện npm).

## Script

| Script | Việc | Lệnh (chạy từ `games/vuot-nguc-giao-thua`) |
|---|---|---|
| `scripts/art/png.mjs` | Ghi PNG (zlib), lớp `Canvas`, `spriteToCanvas` (ma trận ký tự → ảnh) | thư viện, không chạy trực tiếp |
| `scripts/art/palette.mjs` | Bảng màu 32 màu + bảng ký tự cho sprite | thư viện |
| `scripts/art/style-sample.mjs` | Sinh bản mẫu phong cách | `node scripts/art/style-sample.mjs` |
| `scripts/art/font-vn.mjs` | Định nghĩa bảng glyph phông tiếng Việt `"Mực 18"` (cao 18 px ở lớp UI 960×540) | thư viện |
| `scripts/art/font-test.mjs` | Sinh trang thử 134 ký tự có dấu + xuất atlas `public/assets/ui/font-vn-18.*` | `node scripts/art/font-test.mjs` |
| `scripts/art/m1-chars.mjs` | Dữ liệu sprite 6 bộ nhân vật (xuống / lên / ngang) + phép sinh khung đi, rón rén, kỹ năng, phản ứng | thư viện |
| `scripts/art/generate-m1-assets.mjs` | Sinh toàn bộ asset M1 (sprite, `anims.json`, tile, đèn dầu, vòng trần, nhãn che, biểu tượng khu) + ảnh duyệt `docs/preview/m1-*.png` | `node scripts/art/generate-m1-assets.mjs` (hoặc `npm run assets`) |

## Ảnh duyệt (không dùng trong game)

| File | Kích thước | Nội dung |
|---|---|---|
| `docs/preview/style-sample.png` | 960×1360 (×4 của 240×340) | Hàng nhân vật (màu, xám, trên nền tối) · đèn bão · đèn dầu V0–V3 · gói lá chuối · tai lính · cảnh ngày và cảnh đêm có nón nhìn, vòng tiếng, vùng che tiếng, dấu góc · 32 ô màu |
| `docs/preview/style-sample-1x.png` | 240×340 | Như trên, ở kích thước thật |
| `docs/preview/style-chars-x8.png` | 832×224 | 5 nhân vật ×8 để soi chi tiết |
| `docs/preview/font-test.png` | 1280×940 (×2 của 640×470) | Trang thử 134 ký tự tiếng Việt có dấu của phông `"Mực 18"` |
| `docs/preview/font-test-1x.png` | 640×470 | Như trên ở kích thước lớp UI ×2 |
| `docs/preview/font-test-zoom.png` | — | Phóng ×8 các chữ dấu chồng khó (`ễ, ặ, ộ, ữ…`) |
| `docs/preview/m1-sprites.png` | ×4 | Cả 6 sheet nhân vật, trên nền giấy và nền đá tối |
| `docs/preview/m1-scene.png` | ×3 | Cảnh thử ghép tile + nhân vật 3 hướng (màu + ảnh xám) |
| `docs/preview/m1-tiles-ui.png` | ×4 | Tileset, đèn dầu 13 khung, vòng trần 8 khung, biểu tượng khu (màu / xám / mô phỏng mù đỏ–lục) |
| `docs/preview/m1-hud.png`, `m1-hud-1x.png` | ×2 / 1:1 lớp UI | Mô phỏng HUD 960×540: 4 trạng thái đèn + vòng (trần 0/1/2, vượt nhưng an toàn, nguy, pháo liền) + nhãn `che −n`, 3 trạng thái "Khu của bạn"; nửa dưới là bản xám + mù đỏ–lục |

## Asset game

Tất cả sinh bởi `generate-m1-assets.mjs` (trừ phông: `font-test.mjs`). Nền trong suốt, chỉ dùng 32 màu (đã kiểm từng điểm ảnh; riêng atlas phông là trắng để tô lúc chạy). Đường dẫn tính từ `public/assets/`.

| Key | File | Khung | Số khung | Ghi chú |
|---|---|---|---|---|
| `font-vn-18` | `ui/font-vn-18.png` + `.json` | dòng 18 px | 220 glyph | Lớp UI 960×540, vẽ ×1. Xem art-style 7.1 |
| `spr-ti_sao` | `sprites/ti_sao.png` | 16×24 | 27 | Bố cục A + B (bên dưới) |
| `spr-hai_lo` | `sprites/hai_lo.png` | 16×24 | 27 | A + B |
| `spr-ut_ren` | `sprites/ut_ren.png` | 16×24 | 27 | A + B (kỹ năng hướng xuống) |
| `spr-thay_khai` | `sprites/thay_khai.png` | 16×24 | 18 | Chỉ A (M1: Khải là AI, idle + đi) |
| `spr-guard` | `sprites/guard.png` | 16×24 | 22 | A + `alert_q` 18–19, `alert_x` 20–21 |
| `spr-suspect` | `sprites/suspect.png` | 16×24 | 20 | Tư Kéo (gầy cao, khăn vắt vai, quần xắn). A + `listen` 18–19 |
| — | `sprites/anims.json` | — | — | Bảng `{ start, end }` của từng hoạt ảnh cho mỗi sheet. Code nên đọc file này thay vì ghi cứng chỉ số |
| `tiles-prison` | `tiles/prison.png` | 16×16 | 16 | `0` sàn đá · `1` sân đất · `2` tường mặt đứng có gờ · `3` song sắt (sau song là bóng tối) · `4` cửa gỗ · `5` cửa sắt · `6` ô thoáng (tương tác, viền ink) · `7` thùng gỗ (tương tác/đẩy, viền ink) · `8` tường hàng dưới · `9` đỉnh tường nhìn từ trên · `10` sàn có bóng chân tường · `11` sàn đá biến thể · `12` sân đất biến thể · `13` bàn ăn · `14` chiếu cói · `15` sàn tối trong buồng. Chỉ số 0–7 giữ nguyên nghĩa như bản trước |
| `ui-oil-lamp` | `ui/oil-lamp.png` | 16×24 | 15 | `0` V0 · `1–3` V1a/V2a/V3a (màu thường, vàng; **V3 không đỏ**) · `4–6` V1b/V2b/V3b · `7–8` V3 vàng mai a/b (an toàn: vượt trần hiển thị / pháo liền) · `9–10` V2 đỏ a/b · `11–12` V1 đỏ a/b · `13–14` V3 đỏ a/b (nguy thật). Đỏ chỉ dùng khi nguy thật (GDD 5.8.3, sửa đợt 3). Lay lửa a↔b 4 fps. **Khung theo mức giọng + trạng thái (art-style 7, bảng 4 trạng thái), không theo `safeCeiling`** |
| `ui-lamp-ring` | `ui/lamp-ring.png` | 52×24 | 9 | `0/1/2` = `safeCeiling` 0/1/2 (1/2/3 cung liền) · `3` nguy (đỏ) · `4` tắt (nháy 3↔4) · `5` vượt trần nhưng an toàn (cung đứt đoạn vàng mai) · `6↔7` pháo liền (thêm cung V3 hồng/đỏ + tia pháo, 4 fps) · `8` `safeShown` = 3 khi bật `ceiling.maxShownStrongMask = 3` (4 cung liền vàng, **không** tia pháo). Cùng tâm với đèn: đèn (16×24) nằm ở x = 18 trong khung vòng |
| `ui-mask-badge` | `ui/mask-badge.png` | 60×22 | 2 | `0` "che −1" · `1` "che −2". **Vẽ sẵn ở tỉ lệ lớp UI, đặt ×1** (không phóng) |
| `ui-zone-icons` | `ui/zone-icons.png` | 10×10 | 3 | `0` hợp lệ (tròn + tích) · `1` khả nghi (tam giác) · `2` cấm (bát giác + X). Vẽ ×2 trên lớp UI |

**Tỉ lệ trên lớp UI 960×540:** art nội (đèn, vòng, biểu tượng khu, sprite trong khung chân dung) phóng **đúng ×2**; `font-vn-18` và `ui-mask-badge` đặt ×1.

### Bố cục sheet nhân vật (khung 16×24, xếp ngang, đánh số từ 0)

**A — chung cho cả 6 sheet** (hướng ngang vẽ quay **phải**, lật gương cho trái):

| Khung | Hoạt ảnh | fps gợi ý |
|---|---|---|
| 0–1 | `idle_down` | 3 |
| 2–5 | `walk_down` (bước trái · nhún · bước phải · nhún) | 8 (chạy: 12) |
| 6–7 | `idle_up` | 3 |
| 8–11 | `walk_up` | 8 |
| 12–13 | `idle_side` | 3 |
| 14–17 | `walk_side` | 8 |

**B — Tí, Hai Lò, Út:** 18–19 `sneak_down` · 20–21 `sneak_up` · 22–23 `sneak_side` (4 fps) · 24–26 kỹ năng, 6 fps (chuẩn bị → làm → giữ): Tí `skill_side` = chui (cúi dần) · Hai Lò `skill_side` = đẩy sang phải · Út `skill_down` = dũa (24 giơ dũa, lặp 25↔26).

**Lính:** 18–19 `alert_q` ("?": liếc trái/phải) · 20–21 `alert_x` ("!": 20 khung chuẩn bị co người, 21 giật mình bật lên). **Tư Kéo:** 18–19 `listen` (nghiêng tai, 2 khung đều nhau; 2 nghi phạm còn lại phải dùng cùng thời lượng).

> Tương thích: `BootScene` hiện tạo `walk` từ khung 2–3, vẫn chạy nhưng chỉ có nửa chu kỳ bước. Cần đổi sang 2–5 và thêm hướng lên/ngang theo `anims.json`.
