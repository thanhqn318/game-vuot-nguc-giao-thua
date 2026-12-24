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
| `scripts/art/font-test.mjs` | Sinh trang thử 134 ký tự có dấu + xuất atlas `public/assets/ui/font-vn-18.*`. Glyph thêm sau (`LATE_GLYPHS`, hiện có `↔`) được xếp **cuối** atlas để vị trí glyph cũ không đổi | `node scripts/art/font-test.mjs` |
| `scripts/art/m1-chars.mjs` | Dữ liệu sprite 6 bộ nhân vật (xuống / lên / ngang) + phép sinh khung đi, rón rén, kỹ năng, phản ứng | thư viện |
| `scripts/art/generate-m1-assets.mjs` | Sinh toàn bộ asset M1 (sprite, `anims.json`, tile, đèn dầu, vòng trần, nhãn che, biểu tượng khu) + ảnh duyệt `docs/preview/m1-*.png`. Tileset = 16 khung M1 (0–15) **cộng** khung M2 (16+) lấy từ `m2-tiles.mjs`. Chạy trực tiếp thì **tự gọi tiếp** `generate-m1-extra.mjs` rồi `generate-m2-tiles.mjs`, `generate-m2-chars.mjs`, `generate-m2-props.mjs`, nên `npm run assets` luôn ra đủ bộ (trước T-054, `npm run assets` ghi đè `ui/mask-badge.png` còn 2 khung, mất "che −3") | `node scripts/art/generate-m1-assets.mjs` (hoặc `npm run assets`) |
| `scripts/art/generate-m1-extra.mjs` | Sinh phần asset bổ sung M1 & M2 (Cai Hứa, Bảy Thận, nghi phạm B/C, tù nền, `anims-extra.json`, chân dung 48×48, icon vật phẩm 16×16, tia lửa lò rèn, nhãn `che −3`) + ảnh duyệt `docs/preview/m1-extra.png` | `node scripts/art/generate-m1-extra.mjs` |
| `scripts/art/m2-tiles.mjs` | Định nghĩa tile & prop M2 cho bản đồ `full` (cát, nước, 6 cây W4 + ô trên, miếu, mô đá, đèn pha, chòi gác, mái ngói, chỗ tụt, ô thoáng đóng ván, điểm móc dây, thúng chai, đèn ghe) | thư viện (`buildTileset()` gọi) |
| `scripts/art/generate-m2-tiles.mjs` | Ghi `tiles/prison.png` (giống hệt bản `generate-m1-assets` ghi) + `tiles/prison-frames.json` (tên → khung, vị trí gợi ý trên bản đồ `full`) + ảnh duyệt `docs/preview/m2-tiles.png` (dựng K4 từ lưới thật `levelsFull.ts`, chỉ đọc) | `node scripts/art/generate-m2-tiles.mjs` |
| `scripts/art/m1-extra-chars.mjs` | Dữ liệu 5 nhân vật bổ sung M1 (tách từ `generate-m1-extra.mjs`, không đổi điểm ảnh) | thư viện |
| `scripts/art/m2-puppet.mjs` | Ghép tư thế: đầu/thân/chân lấy từ sprite M1, thân bản không tay, vẽ tay 2 px có viền ink | thư viện |
| `scripts/art/m2-suspects.mjs` | Ba dáng đi nghi phạm + nghiêng tai chung | thư viện |
| `scripts/art/m2-actions.mjs` | Hoạt ảnh kỹ năng của 4 nhân vật chính, lính ngã / nằm / lục đồ, bàn viết | thư viện |
| `scripts/art/m2-npcs.mjs` | Thư ký, Marchand, Ông Cả, mạ Tí, Bảy Thận ngày / đêm, Cai Hứa đèn bão | thư viện |
| `scripts/art/m2-portraits.mjs` | Chân dung mạ Tí | thư viện |
| `scripts/art/m2-props.mjs` | Ô mới (mép mái, rào tre, ngõ chợ, thang, W1), đạo cụ, đồ Tết ba bậc, hiệu ứng | thư viện |
| `scripts/art/m2-write.mjs` | Kiểm bảng màu, ghép sheet, nền ngày / đêm / xám cho ảnh duyệt | thư viện |
| `scripts/art/generate-m2-chars.mjs` | Ghi 15 sheet nhân vật M2 + `sprites/anims-m2.json` + `ui/portraits-m2.png` + ảnh duyệt `m2-characters.png`. **Dừng với lỗi** nếu nhịp chân lệch bảng T-044 | `node scripts/art/generate-m2-chars.mjs` |
| `scripts/art/generate-m2-props.mjs` | Ghi `tiles/prison-m2.png`, `props/*`, `vfx/*` mới + `props/props-m2.json` + ảnh duyệt `m2-props.png`, `m2-ngo-cho.png`, `m2-mep-mai.png` (đọc lưới thật, `FULL_FENCE_LANE`, `FULL_RESERVED_TILES` trong `levelsFull.ts`; **dừng với lỗi** nếu rào tre, lỗ rào, dãy sạp hay ô `^` đổi cỡ) | `node scripts/art/generate-m2-props.mjs` |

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
| `docs/preview/m1-extra.png` | 1092×1380 (×3 của 364×460) | Ảnh duyệt phần bổ sung: 6 chân dung 48×48 (màu + xám), 14 icon vật phẩm 16×16 (nền giấy + nền tối), tia lửa lò rèn 4 khung, nhãn `che −1`/`−2`/`−3`, 5 sheet nhân vật bổ sung |
| `docs/preview/m2-tiles.png` | 1740×1944 | T-054: 43 khung M2 (×4, có chỉ số + tên), K4 dựng từ lưới thật hàng 0–13 cột 0–47 (ngày ×2; đêm 30 ×2 có lớp tối, vệt đèn pha, thúng chai, ô thoáng đóng ván), K1 mái thấp + chỗ tụt (ngày / đêm / xám), 6 điểm W4 cao đủ ô trên (màu / xám / đêm / 1×) |
| `docs/preview/m2-characters.png` | rộng 1700 | T-054 phần 2: đội hình ngày / đêm / xám / 1×, dáng đi nghi phạm theo thời gian thật có vạch tiếng chạm đất, 15 sheet ngày + đêm ×3 có tên hoạt ảnh, chân dung mạ Tí |
| `docs/preview/m2-props.png` | rộng 1500 | T-054 phần 2: mọi khung ô / đạo cụ / đồ Tết / hiệu ứng có chỉ số + cảnh dùng thật (lục đồ, Tết ba bậc, đèn pha, dây, đèn bão, vật ngã, bếp, thang, W1) |
| `docs/preview/m2-ngo-cho.png` | rộng 1224 | T-054 #7: ngõ chợ đêm 30 và ngày 27–29 theo `FULL_FENCE_LANE`, khe rào, dây phơi, cảnh gặp mạ, xám, 1× |
| `docs/preview/m2-mep-mai.png` | 1192×936 | T-054 #7: mép mái `^` ngày / đêm, so với tường thường, xám, 1×, ba khung ×8 |

## Asset game

Tất cả sinh bởi `generate-m1-assets.mjs` và `generate-m1-extra.mjs` (trừ phông: `font-test.mjs`). Nền trong suốt, chỉ dùng 32 màu (đã kiểm từng điểm ảnh; riêng atlas phông là trắng để tô lúc chạy). Đường dẫn tính từ `public/assets/`.

| Key | File | Khung | Số khung | Ghi chú |
|---|---|---|---|---|
| `font-vn-18` | `ui/font-vn-18.png` + `.json` | dòng 18 px | 225 mục (gồm dấu cách) | Lớp UI 960×540, vẽ ×1. Xem art-style 7.1. T-054 thêm `↔` (U+2194, rộng 9 px) ở **cuối** atlas (atlas 320×126 → 320×144); vị trí mọi glyph cũ giữ nguyên |
| `spr-ti_sao` | `sprites/ti_sao.png` | 16×24 | 27 | Bố cục A + B (bên dưới) |
| `spr-hai_lo` | `sprites/hai_lo.png` | 16×24 | 27 | A + B |
| `spr-ut_ren` | `sprites/ut_ren.png` | 16×24 | 27 | A + B (kỹ năng hướng xuống) |
| `spr-thay_khai` | `sprites/thay_khai.png` | 16×24 | 18 | Chỉ A (M1: Khải là AI, idle + đi) |
| `spr-guard` | `sprites/guard.png` | 16×24 | 22 | A + `alert_q` 18–19, `alert_x` 20–21 |
| `spr-suspect` | `sprites/suspect.png` | 16×24 | 20 | Tư Kéo (gầy cao, khăn vắt vai, quần xắn). A + `listen` 18–19 |
| — | `sprites/anims.json` | — | — | Bảng `{ start, end }` của từng hoạt ảnh cho mỗi sheet M1. Code đọc file này thay vì ghi cứng chỉ số |
| `spr-cai_hua` | `sprites/cai_hua.png` | 16×24 | 22 | Cai Hứa (kê-pi cứng, vai rộng, ria mép, kaki tối, khố xanh viền vàng, roi mây). A + `alert_q` 18–19, `alert_x` 20–21 (352×24) |
| `spr-bay_than` | `sprites/bay_than.png` | 16×24 | 22 | Bảy Thận (như lính, gầy hơn, khố xanh có miếng vá). A + `alert_q` 18–19, `alert_x` 20–21 (352×24) |
| `spr-suspect_b` | `sprites/suspect_b.png` | 16×24 | 20 | Nghi phạm B (ông già lưng còng, râu bạc, khăn xếp đen). A + `listen` 18–19 (320×24) |
| `spr-suspect_c` | `sprites/suspect_c.png` | 16×24 | 20 | Nghi phạm C (đầu trọc, vai to, nụ cười hở răng). A + `listen` 18–19 (320×24) |
| `spr-bg_prisoner` | `sprites/bg_prisoner.png` | 16×24 | 18 | Tù nền áo tù `garb` trung tính. Chỉ A (288×24) |
| — | `sprites/anims-extra.json` | — | — | Bảng `{ start, end }` của 5 sheet bổ sung (`cai_hua`, `bay_than`, `suspect_b`, `suspect_c`, `bg_prisoner`), giữ `anims.json` tương thích 100% |
| `spr-items` | `sprites/items.png` | 16×16 | 14 | `0 file` · `1 file_dull` · `2 scrap_iron` · `3 whetstone` · `4 wax` · `5 wax_mold` · `6 workshop_key` · `7 herbs` · `8 herb_pot` · `9 banh_tet` · `10 letter_blank` · `11 letter_written` · `12 p5_note` · `13 clue` (224×16) |
| `tiles-prison` | `tiles/prison.png` | 16×16 | 59 | **M1 (0–15, không đổi từ T-054):** `0` sàn đá · `1` sân đất · `2` tường mặt đứng có gờ · `3` song sắt (sau song là bóng tối) · `4` cửa gỗ · `5` cửa sắt · `6` ô thoáng (tương tác, viền ink) · `7` thùng gỗ (tương tác/đẩy, viền ink) · `8` tường hàng dưới · `9` đỉnh tường nhìn từ trên · `10` sàn có bóng chân tường · `11` sàn đá biến thể · `12` sân đất biến thể · `13` bàn ăn · `14` chiếu cói · `15` sàn tối trong buồng. **M2 (16–58):** xem mục "Khung M2 của `tiles-prison`" bên dưới (944×16) |
| — | `tiles/prison-frames.json` | — | — | Tên → chỉ số khung cho cả 59 khung, danh sách khung overlay, hoạt ảnh nước, và vị trí gợi ý trên bản đồ `full` (`placements`, `overlays`, `regions`, `night30`, `stateFrames`, `props`). Sinh cùng `prison.png`; code có thể nạp bằng `load.json` hoặc chép bảng |
| `ui-oil-lamp` | `ui/oil-lamp.png` | 16×24 | 15 | `0` V0 · `1–3` V1a/V2a/V3a (màu thường, vàng; **V3 không đỏ**) · `4–6` V1b/V2b/V3b · `7–8` V3 vàng mai a/b (an toàn: vượt trần hiển thị / pháo liền) · `9–10` V2 đỏ a/b · `11–12` V1 đỏ a/b · `13–14` V3 đỏ a/b (nguy thật). Đỏ chỉ dùng khi nguy thật (GDD 5.8.3, sửa đợt 3). Lay lửa a↔b 4 fps. **Khung theo mức giọng + trạng thái (art-style 7, bảng 4 trạng thái), không theo `safeCeiling`** |
| `ui-lamp-ring` | `ui/lamp-ring.png` | 52×24 | 9 | `0/1/2` = `safeCeiling` 0/1/2 (1/2/3 cung liền) · `3` nguy (đỏ) · `4` tắt (nháy 3↔4) · `5` vượt trần nhưng an toàn (cung đứt đoạn vàng mai) · `6↔7` pháo liền (thêm cung V3 hồng/đỏ + tia pháo, 4 fps) · `8` `safeShown` = 3 khi bật `ceiling.maxShownStrongMask = 3` (4 cung liền vàng, **không** tia pháo). Cùng tâm với đèn: đèn (16×24) nằm ở x = 18 trong khung vòng |
| `ui-mask-badge` | `ui/mask-badge.png` | 60×22 | 3 | `0` "che −1" · `1` "che −2" · `2` "che −3" (pháo liền; tương thích ngược khung 0/1) (180×22). **Vẽ sẵn ở tỉ lệ lớp UI, đặt ×1** (không phóng) |
| `ui-zone-icons` | `ui/zone-icons.png` | 10×10 | 3 | `0` hợp lệ (tròn + tích) · `1` khả nghi (tam giác) · `2` cấm (bát giác + X). Vẽ ×2 trên lớp UI |
| `ui-portraits` | `ui/portraits.png` | 48×48 | 6 | `0 ti_sao` · `1 hai_lo` · `2 thay_khai` · `3 ut_ren` · `4 cai_hua` · `5 tu_keo` (khung giấy có dải màu khóa ở cạnh dưới, 288×48) |
| `vfx-forge-spark` | `vfx/forge-spark.png` | 16×16 | 4 | Tia lửa lò rèn / dũa song sắt 4 khung (64×16) |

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

### Khung M2 của `tiles-prison` (T-054, phần 1: tile & prop cho bản đồ `full`)

Sinh bởi `scripts/art/m2-tiles.mjs`, nối **sau** khung 15 (khung 0–15 của M1 giống từng byte bản cũ; bản đồ `m1` và 4 replay vàng M1 không bị ảnh hưởng). Bảng máy đọc được: `tiles/prison-frames.json`. Ảnh duyệt: `docs/preview/m2-tiles.png`.

Loại: **tile** = thay khung của ô (nền đục, đã ghép sẵn nền cát/tường) · **overlay** = nền trong suốt, vẽ thêm lên ô **phía trên** cây (depth 2: trên tile, dưới bóng/nhân vật) · **prop** = nền trong suốt, vẽ như sprite (như thùng gỗ khung 7).

| Khung | Tên (`frames` trong JSON) | Loại | Nội dung | Dùng ở bản đồ `full` |
|---|---|---|---|---|
| 16 | `sand` | tile | Cát bãi lạch (plaster, hạt stoneLight) | `,` hàng 3–7, cột 1–45 |
| 17 | `sand_b` | tile | Cát có gợn gió | xen với 16 khi `(x*7+y*3)%5==0` |
| 18 | `sand_shore` | tile | Cát ướt mép nước (dải tối ở cạnh trên) | `,` hàng 2 (lối tuần mép nước), cột 1–45 |
| 19–22 | `water_0..3` | tile, động | Nước lạch, 4 khung lặp liền (sóng trôi 4 px/khung) | ` ` hàng 0 (mọi cột) và hàng 1 cột 47–79 |
| 23–26 | `water_shore_0..3` | tile, động | Sóng vỗ bờ: nước + bọt + cát ướt ở cạnh dưới, khớp 18 | ` ` hàng 1, cột 0–46 |
| 27 | `casuarina_cut_a` | tile | Phi lao **cụt ngọn** A (gốc + thân, trên cát) | `Y` (16,3) — W4 #1 |
| 28 | `casuarina_cut_b` | tile | Phi lao cụt ngọn B | `Y` (19,3) — W4 #2 |
| 29 | `casuarina_cut_c` | tile | Phi lao cụt ngọn C | `Y` (7,3) — W4 #3 (thúng thật) |
| 30 | `casuarina_tall` | tile | Phi lao **cao** (tầng lá dưới + gốc) | `Y` (34,3) — W4 #4 |
| 31 | `pandanus` | tile | Bụi dứa dại (lá nhọn, rễ chống, quả cam) | `Y` (11,4) — W4 #5 |
| 32 | `bang` | tile | Bàng già lá đỏ mùa đông (tầng dưới + gốc) | `Y` (3,4) — W4 #6 |
| 33 | `guard_hut` | tile | Chòi gác gỗ mái hai mái, trong tối | `C` (31,8) |
| 34 | `searchlight_on` | tile | Bệ đèn pha, kính sáng (viền ink: nguồn nguy) | `_` (22,7) |
| 35 | `searchlight_off` | tile | Bệ đèn pha, kính tắt | (22,7) khi đèn không chạy (nếu có) |
| 36 | `roof_h` | tile | Mái ngói vảy rêu phong, dốc về phía Đông | `.` mái thấp x=16–18, y=14–20 |
| 37 | `roof_v` | tile | Mái ngói vảy, dốc về phía Nam | `.` mái xưởng x=41–45, y=9–12 |
| 38 | `roof_drop` | tile | Chỗ tụt: mép mái → đống củi xếp bậc → lu nước | `.` (19,20) |
| 39–42 | `shrine_tl/tr/bl/br` | tile ×4 | Miếu nhỏ 32×32 (mái ngói đỏ, đầu đao, ngọc; bàn thờ, bát nhang 1 nén cháy) | `#` (13,3) (14,3) (13,4) (14,4) |
| 43 | `rock_mound` | tile | Mô đá | `#` (27,4) |
| 44 | `vent_boarded` | tile | Ô thoáng buồng nam đóng 2 tấm ván (D19), **không** viền ink, không dấu góc | (9,13) ở đêm 30 |
| 45 | `wall_hook` | tile | Tường biển có vòng sắt móc dây (viền ink: tương tác) | `#` (45,8) |
| 46 | `wall_hook_rope` | tile | Như 45, dây đã móc vắt qua gờ | (45,8) khi `duong_ra === 'mai'` |
| 47 | `gate_pillar` | tile | Trụ cổng phụ phía bãi | `#` (31,7) |
| 48 | `casuarina_cut_a_top` | overlay | Ngọn gãy + chùm lá của #1 | ô (16,2) |
| 49 | `casuarina_cut_b_top` | overlay | Ngọn gãy của #2 | ô (19,2) |
| 50 | `casuarina_cut_c_top` | overlay | Ngọn gãy của #3 | ô (7,2) |
| 51 | `casuarina_tall_top` | overlay | Thân lá giữa của phi lao cao | ô (34,2) |
| 52 | `casuarina_tall_crown` | overlay | Ngọn nhọn của phi lao cao | ô (34,1) |
| 53 | `pandanus_top` | overlay | Đầu lá dứa dại | ô (11,3) |
| 54 | `bang_top` | overlay | Hai tầng tán trên của bàng | ô (3,3) |
| 55 | `coracle` | prop | Thúng chai ngửa, mái chèo vắt ngang (viền ink: lên thúng) | gợi ý (8,2), từ 0:00 đêm 30 |
| 56–57 | `boat_light_a/b` | prop, động | Đốm đèn ghe ngoài lạch, lay 2 khung ~3 fps | gợi ý (40,0), trước 0:00 |
| 58 | `boat_light_off` | prop | Ghe tắt đèn | khi báo động trước 0:00 (D5) |

**Cây W4 cao 2 ô (phi lao cao 3 ô).** Khung tile chỉ là phần dưới; ngọn nằm ở khung overlay vẽ lên ô phía trên (ô đó vẫn đi được, sim không biết). Không có overlay thì 6 cây vẫn phân biệt được, nhưng thấp hơn người và phi lao cao mất dáng "cao" → **nên nối overlay** (W4 dựa vào việc nhìn ra "cụt ngọn" vs "cao" ở 16 px). Ba phi lao cụt ngọn A/B/C cố ý **giống nhau** (chỉ khác chỗ gãy và chùm lá): không cây nào được nổi hơn, kể cả #3.

#### Việc nối dây cho programmer (không sửa `src/**` ở việc này)

1. `src/data/tiles.ts`: `Y.frame = 27` (chỉ là khung dự phòng), `C.frame = 33`. **Không** để 6 cây cùng khung 27: sáu cây giống hệt nhau thì câu đố "đếm phi lao cụt ngọn thứ ba" sai.
2. Bảng vẽ theo ô, **chỉ cho bản đồ `full`, chỉ ở lớp hình** (sim, va chạm, replay không đổi): một hàm `artFrame(levelId, x, y, ch, state)` trả khung theo thứ tự ưu tiên `night30` (nếu đang Đêm 30) → `stateFrames` → `placements` → `regions` → `TILE_DEFS[ch].frame`. Dữ liệu lấy từ `public/assets/tiles/prison-frames.json` (mục `full`) hoặc chép thành bảng TS. **Quan trọng:** `WorldScene.buildTilemap()` **và** vòng đồng bộ ô trong `renderState()` (đang so khung với `TILE_DEFS[ch].frame` mỗi lượt) phải gọi **cùng** hàm này, nếu không khung ghi đè bị đặt lại ngay lượt sau.
3. Overlay: sau khi dựng tile, với mỗi mục `full.overlays` thêm `image(x*16+8, y*16+8, 'tiles-prison', frame)` depth 2.
4. Nước động (tùy chọn): mỗi 250 ms đổi khung các ô biển 19→20→21→22→19 và 23→…→26→23 (cả hàng cùng pha là được). Không làm thì để tĩnh 19 / 23.
5. Prop: thúng chai (55) hiện từ `night30.boatArriveSec` tới khi rời, depth 8 như thùng; đốm đèn ghe 56↔57 trước 0:00, đổi sang 58 khi báo động trước 0:00. Vị trí là gợi ý cho level-designer.
6. Phương án khác cho level-designer (nếu muốn bỏ bảng vùng): thêm ký tự riêng cho biển (vd. `~`) và cát bãi (vd. `:`) với cùng thuộc tính như ` ` / `,` hiện tại rồi gán khung 19 / 16. Cây, miếu, mô đá vẫn cần bảng theo ô.

### Nhân vật M2 (T-054, phần 2)

Bảng máy đọc được: `sprites/anims-m2.json` — cùng kiểu với `anims.json` (`texture`, `frameWidth`, `frameHeight`, `frames`, `anims.{start,end}`), thêm `durationsMs` (ms **từng khung**), `repeat` (−1 = lặp), `origin`, `pairsWith`, và ở vài sheet `anchors`. Mọi file cũ (sheet M1, `anims.json`, `anims-extra.json`, `tiles/prison.png`, `ui/portraits.png`…) **giữ nguyên từng byte**: 24/24 file trùng SHA-256 trước và sau.

- **Gốc neo** luôn là giữa đáy `(0.5, 1)`. Khung 24×32 chứa thân 16×24 ở đúng chỗ, nên đổi qua lại giữa sheet M1 và M2 không giật hình.
- Hướng ngang (`_side`) vẽ quay **phải**; quay trái thì `flipX`.
- **Bố cục A** (0–17) như M1: `idle_down` 0–1, `walk_down` 2–5, `idle_up` 6–7, `walk_up` 8–11, `idle_side` 12–13, `walk_side` 14–17.

| Key | File | Khung | Số khung | Ai, dùng thế nào |
|---|---|---|---|---|
| `spr-suspect_m2` | `sprites/suspect_m2.png` | 16×24 | 29 | Tư Kéo. Thay hẳn spr-suspect ở bản full (cùng tên hoạt ảnh) |
| `spr-suspect_b_m2` | `sprites/suspect_b_m2.png` | 16×24 | 20 | Ông Đồ Lương. Thay hẳn spr-suspect_b ở bản full |
| `spr-suspect_c_m2` | `sprites/suspect_c_m2.png` | 16×24 | 29 | Năm Cười. Thay hẳn spr-suspect_c ở bản full |
| `spr-ti_sao_m2` | `sprites/ti_sao_m2.png` | 24×32 | 11 | Tí Sáo. Hoạt ảnh kỹ năng, dùng kèm spr-ti_sao |
| `spr-hai_lo_m2` | `sprites/hai_lo_m2.png` | 24×32 | 13 | Chú Hai Lò. Hoạt ảnh kỹ năng, dùng kèm spr-hai_lo |
| `spr-thay_khai_m2` | `sprites/thay_khai_m2.png` | 24×32 | 17 | Thầy Khải. Hoạt ảnh kỹ năng, dùng kèm spr-thay_khai |
| `spr-ut_ren_m2` | `sprites/ut_ren_m2.png` | 24×32 | 15 | Út Rèn. Hoạt ảnh kỹ năng, dùng kèm spr-ut_ren |
| `spr-guard_m2` | `sprites/guard_m2.png` | 24×32 | 19 | Lính. Ngã, nằm, lục đồ; dùng kèm spr-guard |
| `spr-cai_hua_lamp` | `sprites/cai_hua_lamp.png` | 24×32 | 22 | Cai Hứa, đèn bão. Thay spr-cai_hua ở đêm 30 |
| `spr-bay_than_day` | `sprites/bay_than_day.png` | 24×32 | 26 | Bảy Thận, ngày 28–29. Thay spr-bay_than ở bản full ban ngày |
| `spr-bay_than_night` | `sprites/bay_than_night.png` | 24×32 | 26 | Bảy Thận, đêm 30. Thay spr-bay_than ở đêm 30 |
| `spr-clerk` | `sprites/clerk.png` | 24×32 | 34 | Thư ký. Nhân vật mới |
| `spr-marchand` | `sprites/marchand.png` | 24×32 | 22 | Bác sĩ Marchand. Nhân vật mới |
| `spr-ong_ca` | `sprites/ong_ca.png` | 24×32 | 25 | Ông Cả Sóng. Nhân vật mới |
| `spr-ma_ti` | `sprites/ma_ti.png` | 24×32 | 20 | Mạ Tí. Nhân vật mới |
| `ui-portraits-m2` | `ui/portraits-m2.png` | 48×48 | 2 | Mạ Tí: `0` lo (khung `reply`, `boatHint`), `1` cười nhẹ (khung `farewell`) |

**Hoạt ảnh riêng từng sheet** (sheet có bố cục A chỉ ghi phần sau khung 17; phần A: `idle_*` 340 ms, `walk_*` 125 ms mỗi khung, trừ khi ghi khác):

| Sheet | Hoạt ảnh (khung; ms mỗi khung) |
|---|---|
| `suspect_m2` | `idle_down` 0–1 (340, lặp) · `walk_down` 2–8 (90 · 90 · 90 · 90 · 110 · 160 · 180, lặp) · `idle_up` 9–10 (340, lặp) · `walk_up` 11–17 (90 · 90 · 90 · 90 · 110 · 160 · 180, lặp) · `idle_side` 18–19 (340, lặp) · `walk_side` 20–26 (90 · 90 · 90 · 90 · 110 · 160 · 180, lặp) · `listen` 27–28 (260, lặp) |
| `suspect_b_m2` | A, nhưng `walk_*` là 150 · 150 · 210 · 160 (không phải 8 fps) + `listen` 18–19 (260, lặp) |
| `suspect_c_m2` | `idle_down` 0–1 (340, lặp) · `walk_down` 2–8 (100 · 100 · 100 · 100 · 190 · 200 · 260, lặp) · `idle_up` 9–10 (340, lặp) · `walk_up` 11–17 (100 · 100 · 100 · 100 · 190 · 200 · 260, lặp) · `idle_side` 18–19 (340, lặp) · `walk_side` 20–26 (100 · 100 · 100 · 100 · 190 · 200 · 260, lặp) · `listen` 27–28 (260, lặp) |
| `ti_sao_m2` | `whistle_down` 0–2 (120 · 120 · 460) · `whistle_side` 3–5 (120 · 120 · 460) · `hook_up` 6–8 (500 · 300 · 600) · `rope_slide` 9–10 (220, lặp) |
| `hai_lo_m2` | `lift_side` 0–2 (260 · 200 · 200, lặp) · `lift_done_side` 3 (400) · `takedown_side` 4–7 (180 · 160 · 260 · 700) · `hook_up` 8–10 (500 · 300 · 600) · `rope_slide` 11–12 (220, lặp) |
| `thay_khai_m2` | `talk_down` 0–3 (260 · 180 · 260 · 200, lặp) · `talk_side` 4–7 (260 · 180 · 260 · 200, lặp) · `write_down` 8–11 (220 · 220 · 220 · 420, lặp) · `hook_up` 12–14 (500 · 300 · 600) · `rope_slide` 15–16 (220, lặp) |
| `ut_ren_m2` | `pick_side` 0–2 (320 · 260 · 320, lặp) · `pick_up` 3–5 (320 · 260 · 320, lặp) · `climb_up` 6–9 (350 · 400 · 400 · 350) · `hook_up` 10–12 (500 · 300 · 600) · `rope_slide` 13–14 (220, lặp) |
| `guard_m2` | `fall_side` 0–2 (160 · 240 · 260) · `lie_side` 3–4 (700, lặp) · `getup_side` 5–7 (500 · 350 · 350) · `search_side` 8–10 (180, lặp) · `search_end_side` 11–12 (350 · 500) · `search_up` 13–15 (180, lặp) · `search_high_up` 16–18 (200, lặp) |
| `cai_hua_lamp` | A + `alert_q` 18–19 (250, lặp) · `alert_x` 20–21 (160 · 400) |
| `bay_than_day` | A + `alert_q` 18–19 (250, lặp) · `alert_x` 20–21 (160 · 340) · `take_side` 22–23 (300 · 600) · `look_away` 24–25 (900 · 700, lặp) |
| `bay_than_night` | A + `alert_q` 18–19 (250, lặp) · `alert_x` 20–21 (160 · 340) · `take_side` 22–23 (300 · 600) · `look_away` 24–25 (900 · 700, lặp) |
| `clerk` | A + `desk_write_side` 18–21 (220 · 220 · 220 · 320, lặp) · `desk_look_side` 22–23 (500, lặp) · `desk_shout_side` 24–25 (120 · 600) · `desk_write` 26–29 (220 · 220 · 220 · 320, lặp) · `desk_look` 30–31 (500, lặp) · `desk_shout` 32–33 (120 · 600) |
| `marchand` | A + `talk_down` 18–21 (300 · 240 · 300 · 260, lặp) |
| `ong_ca` | A + `sit_down` 18–19 (600, lặp) · `whisper_down` 20–21 (320, lặp) · `knock_side` 22–24 (140 · 100 · 360) |
| `ma_ti` | A + `talk_side` 18–19 (320, lặp) |

**Dáng đi nghi phạm khớp nhịp T-044.** `walk_*` có `tapFrames` (khung có tiếng chạm đất) và `cycleMs`:

| Nghi phạm | Tiếng chạm (ms) | Chu kỳ | Hình |
|---|---|---|---|
| Tư Kéo (`suspect_m2`) | 180 · 180 · 450 | 810 | Ba bước ngắn dồn, người chúi tới, hai nắm tay trước bụng như nắm càng xe; bước thứ tư lướt không tiếng |
| Ông Đồ Lương (`suspect_b_m2`) | 150 · 520 | 670 | Chân, rồi gậy; gục đầu lấy hơi; lê chân kia |
| Năm Cười (`suspect_c_m2`) | 200 · 200 · 650 | 1050 | Hai bước nhẹ, bước thứ ba nhún sâu lệch vai phải, tay phải đỡ vai như đỡ đòn gánh |

Hai vòng `walk_*` = đúng một câu nhịp Ông Cả gõ (`··· ···`, `·· ··`, `··— ··—`). `listen` của cả ba dùng **chung một hàm vẽ, chung 260 + 260 ms** để không lộ ai thật.

**`anchors`** (tọa độ điểm ảnh trong khung, tính từ góc trên-trái, một mục mỗi khung): `cai_hua_lamp.anchors.lamp` = tâm bầu đèn; `ma_ti.anchors.ember` = đốm đỏ đầu nhang. Lớp tối nhân lên nhân vật làm hai điểm sáng này xỉn đi, nên vẽ thêm `vfx-lamp-core` / `vfx-ember` **trên** lớp tối tại đó (nhớ lật x khi `flipX`: `x' = 23 − x`).

### Ô, đạo cụ, hiệu ứng M2 (T-054, phần 2)

Bảng máy đọc được: `props/props-m2.json` (`sheets` = file, cỡ, tên khung → chỉ số, thời lượng; `full` = vị trí gợi ý trên bản đồ `full` theo `always` / `days27_29` / `night30`, ô đổi trạng thái, overlay, đạo cụ).

| Key | File | Khung | Số khung | Ghi chú |
|---|---|---|---|---|
| `tiles-prison-m2` | `tiles/prison-m2.png` | 16×16 | 59 | Ô mới, sheet **riêng** (bảng khung bên dưới) |
| `props-m2` | `props/props-m2.png` | 24×32 | 18 | Ba chỗ giấu giả × 4 trạng thái, bàn viết, bàn giấy, xà nối, dây phơi (còn / đã lấy), chõng |
| `props-m2-16` | `props/props-m2-16.png` | 16×16 | 7 | Dây, móc, bát |
| `props-tet` | `props/tet-decor.png` | 16×32 | 15 | Đồ Tết 5 loại × 3 bậc |
| `props-stove` | `props/kitchen-stove.png` | 32×32 | 4 | Bếp lò lớn ở tâm vùng che (59,30). `burn` 0–3 (130 ms, lặp) |
| `vfx-firecracker-smoke` | `vfx/firecracker-smoke.png` | 32×32 | 8 | Khói pháo: chớp, nổ, khói cuộn rồi tan (dither, không bán trong suốt). `pop` 0–7 (60 · 80 · 90 · 120 · 140 · 160 · 180 · 200 ms) |
| `vfx-kitchen-steam` | `vfx/kitchen-steam.png` | 16×16 | 4 | Hơi bếp: rải ~16 chỗ dọc viền elip `mask_kitchen`, lệch pha nhau. `rise` 0–3 (180 ms, lặp) |
| `vfx-ember` | `vfx/ember.png` | 5×5 | 2 | Đốm nhang, vẽ trên lớp tối. `glow` 0–1 (420 ms, lặp) |
| `vfx-lamp-core` | `vfx/lamp-core.png` | 5×9 | 2 | Bầu đèn bão, vẽ trên lớp tối. `flicker` 0–1 (180 · 140 ms, lặp) |
| `vfx-searchlight-cone` | `vfx/searchlight-cone.png` | 162×52 | 1 | Nón đèn pha 18°, tầm 160 px. Gốc neo (0, 0.5) đặt ở kính đèn, xoay bằng `angleDeg`. **Có alpha** |
| `vfx-lantern-glow` | `vfx/lantern-glow.png` | 80×80 | 1 | Quầng đèn bão bán kính 40 px. **Có alpha** |

- **`tiles-prison-m2`:** `0 climb_a` · `1 climb_b` · `2 climb_c` · `3 fence_a` · `4 fence_b` · `5 woodpile_l` · `6 woodpile_m` · `7 woodpile_r` · `8 fence_gap` · `9 fence_scrap_l` · `10 fence_scrap_r` · `11 market_a` · `12 market_b` · `13 market_c` · `14 stall_ganh_0` · `15 stall_ganh_1` · `16 stall_ganh_2` · `17 stall_ganh_3` · `18 stall_la_0` · `19 stall_la_1` · `20 stall_la_2` · `21 stall_la_3` · `22 stall_chu_0` · `23 stall_chu_1` · `24 stall_chu_2` · `25 stall_chu_3` · `26 stall_hoa_0` · `27 stall_hoa_1` · `28 stall_hoa_2` · `29 stall_hoa_3` · `30 stall_chu_dong_0` · `31 stall_chu_dong_1` · `32 stall_chu_dong_2` · `33 stall_chu_dong_3` · `34 alley_barrier` · `35 house_plain` · `36 house_couplet` · `37 house_door` · `38 house_window` · `39 house_family` · `40 post_wall` · `41 post_guard` · `42 hatch_locked` · `43 hatch_open` · `44 w1_brick` · `45 w1_brick_verse` · `46 w1_brick_loose` · `47 w1_fish` · `48 ladder` · `49 lantern_a` · `50 lantern_b` · `51 paper_bits_0` · `52 paper_bits_1` · `53 paper_bits_2` · `54 cloth_shadow` · `55 boat_glow_a` · `56 boat_glow_b` · `57 w1_mark_top` · `58 w1_mark_bottom`. Overlay (nền trong): `ladder`, `lantern_a`, `lantern_b`, `paper_bits_0`, `paper_bits_1`, `paper_bits_2`, `cloth_shadow`, `boat_glow_a`, `boat_glow_b`, `w1_mark_top`, `w1_mark_bottom`.
- **`props-m2`:** `0 hide_jar_idle` · `1 hide_jar_a` · `2 hide_jar_b` · `3 hide_jar_done` · `4 hide_sack_idle` · `5 hide_sack_a` · `6 hide_sack_b` · `7 hide_sack_done` · `8 hide_beam_idle` · `9 hide_beam_a` · `10 hide_beam_b` · `11 hide_beam_done` · `12 writing_desk` · `13 office_desk` · `14 beam_ext` · `15 clothesline` · `16 clothesline_taken` · `17 bamboo_bed`.
- **`props-m2-16`:** `0 rope_seg` · `1 rope_end` · `2 grapple` · `3 grapple_fly` · `4 bowl_plain` · `5 bowl_fish_a` · `6 bowl_fish_b`.
- **`props-tet`:** `0 mai_1` · `1 mai_2` · `2 mai_3` · `3 couplet_1` · `4 couplet_2` · `5 couplet_3` · `6 banh_tet_1` · `7 banh_tet_2` · `8 banh_tet_3` · `9 altar_1` · `10 altar_2` · `11 altar_3` · `12 phao_1` · `13 phao_2` · `14 phao_3`. Bậc theo ngày: 27 → `_1`, 28–29 → `_2`, đêm 30 → `_3`.

| Chỗ trên bản đồ `full` | Khung |
|---|---|
| Mép mái `^` (16..18,21) | `climb_a`, `climb_b`, `climb_c` |
| Rào tre (36..40,33), ngày 27–29 | `fence_a`, `woodpile_l`, `woodpile_m`, `woodpile_r`, `fence_b` |
| Rào tre, đêm 30 (ô `V` ở (38,33)) | `fence_a`, `fence_scrap_l`, **`fence_gap`**, `fence_scrap_r`, `fence_b` |
| **Ngõ chợ** (36..56, 34..38), script **đọc thẳng** `FULL_FENCE_LANE` | đất `market_*`; hàng 35 (mỗi nhóm `_0`…`_3`): `stall_ganh` (36..39) · `stall_la` (40..43) · `stall_chu` (44..47) · `stall_hoa` (48..51); rào chắn `alley_barrier` cột 55; tường đồn lính `post_wall` / `post_guard` cột 56; mặt nhà `house_*` hàng 38. Ngày 27–29 dùng `stall_chu_dong` (trùm chiếu) và mặt nhà trơn: **không có đỏ** |
| Lồng đèn (42,36) (47,36) (53,34), đêm 30 | overlay `lantern_a` ↔ `lantern_b` (~3 fps), vẽ **trên** đầu người |
| Dây phơi (36,30), bóng áo (37,31) | prop `clothesline` → `clothesline_taken` khi đã lấy dây; overlay `cloth_shadow` (ô bóng tối của người Theo Tí) |
| Quầng đèn ghe (40,1) | overlay `boat_glow_a` ↔ `boat_glow_b`, bật / tắt cùng `boat_light_*` ở (40,0), để người trên mái (45,9) thấy |
| Thang xưởng (45,14), cửa mái (45,13) | overlay `ladder`; `hatch_locked` → `hatch_open` khi đã mở khóa |
| W1 (10..14,21) | `w1_brick`, `w1_brick_verse` (12), `w1_fish` (14, miệng quay trái); giải xong (11,21) → `w1_brick_loose`; dấu chọn `w1_mark_top` / `w1_mark_bottom` |
| Chỗ giấu giả (54,24) (62,24) (51,19) | `hide_jar_*`, `hide_sack_*`, `hide_beam_*` + `beam_ext` hai bên |
| Dây ở tường biển | `wall_hook_rope` (46, sheet cũ) ở (45,8), `rope_seg` (45,7), `rope_end` (45,6) |

#### Việc nối dây cho programmer (T-054 phần 2; không sửa `src/**` ở việc này)

1. **Nạp** `anims-m2.json` và 15 sheet theo `frameWidth` / `frameHeight` của từng mục (đừng ghi cứng 16×24). Khóa hoạt ảnh theo kiểu sẵn có: `<tên sheet>-<hoạt ảnh>`, ví dụ `suspect_m2-walk_side`.
2. **Thời lượng từng khung là bắt buộc** cho nghi phạm: gán `frames[i].duration = durationsMs[i]` khi `anims.create`, và `repeat` lấy từ JSON. Phaser bản đang cài coi `duration` là thời gian tuyệt đối của khung. Để `frameRate: 8` như `BootScene` hiện nay thì ba dáng đi mất nhịp.
3. **Đổi texture ở bản `full`** (M1 giữ nguyên): `enemyTexKey` trả `suspect_m2` / `suspect_b_m2` / `suspect_c_m2`; `cai_hua_lamp` ở đêm 30; `bay_than_day` ngày 28–29, `bay_than_night` đêm 30; `kind: 'clerk'` → `clerk` (hiện rơi vào `guard`). Tên hoạt ảnh trùng nên phần chọn `idle` / `walk` / `listen` không đổi.
4. **Kỹ năng:** `busyActionId` → hoạt ảnh: `unlock` → `ut_ren_m2-pick_side` (cửa bên cạnh) hoặc `pick_up` (cửa phía bắc) · Leo → `climb_up` (leo xuống phía nam: phát ngược) · `lift_bars` → `hai_lo_m2-lift_side` rồi `lift_done_side` · Vật ngã → `takedown_side` · huýt sáo → `ti_sao_m2-whistle_*` · Ăn nói → `thay_khai_m2-talk_*` · viết → `write_down` · móc dây → `<ai>_m2-hook_up` (giữ khung cuối tới 2000 ms) · xuống dây → `<ai>_m2-rope_slide` trong 3000 ms.
5. **Vật ngã:** lính quay cùng hướng Hai Lò, tâm lính cách ông 17–18 px về phía trước. `guard_m2-fall_side` chạy cùng `takedown_side`, rồi `lie_side` tới hết 30 s, rồi `getup_side`. **Bỏ** `setAngle(90)` + alpha 0,75 ở `WorldScene`.
6. **Thư ký** ngồi bàn, dữ liệu bản đồ quay 180° → dùng `desk_*_side` với `flipX`: `desk_write_side` (80 %), `desk_look_side` khi ngẩng lên, `desk_shout_side` khi quát. Bàn đã có trong khung: **đừng** đặt thêm `office_desk` cùng chỗ (khung này chỉ cho lúc thư ký vắng 10:00–11:00).
7. **Khải viết:** `write_down` có bàn trong khung, trùng khít `writing_desk` nếu cùng gốc neo → đặt sprite vào ô bàn (12,15) lúc viết.
8. **Ô:** hàm `artFrame` ở mục phần 1 nay cần trả **cả texture lẫn khung**, vì ô mới ở `tiles-prison-m2`. `TILE_DEFS['^'].frame = 2` giữ làm dự phòng; hình thật lấy theo tọa độ từ `props-m2.json`. `V` ở (38,33) phải ra `fence_gap`, không phải khung 6 (ô thoáng tường đá).
9. **Lục đồ:** lính đứng `searchFrom`, phát `guardAnim`; đạo cụ đổi `_a` ↔ `_b` mỗi ~180 ms trong lúc lục, xong thì `_done` (cả ba đều trống) + `search_end_side`.
10. **Đèn pha:** đặt `vfx-searchlight-cone` ở kính đèn (điểm (8, 5) trong ô (22,7)), xoay theo `angleDeg`, vẽ trên lớp tối. Texture **không** bị vật cản cắt: nếu cần thấy bóng của mô đá, cây thì vẽ nón bằng code như nón nhìn (18°, 160 px, `flame` 27–46 %, mép chấm) và bỏ texture.
11. **Ngõ chợ** (zone `ngo_cho`): lớp tối ấm hơn trong lao, gợi ý ×(0.60, 0.51, 0.47) cho cảnh, ×(0.86, 0.76, 0.72) cho người; vòng sáng ~68 px ở ba lồng đèn. Bóng lính ở `post_guard` chỉ là hình vẽ ("Đầu ngõ có lính"), không phải lính thật, không có nón nhìn. Mạ Tí chỉ vẽ trên máy đang cầm Tí (D27 ý 8): `idle_up` khi chờ, `talk_side` trong cảnh, `walk_side` khi rời.
12. **Tết:** vị trí đồ Tết trong `props-tet` do level-designer đặt; giữ ≤ 3 điểm đỏ mỗi màn hình ở ngày 28–29.
