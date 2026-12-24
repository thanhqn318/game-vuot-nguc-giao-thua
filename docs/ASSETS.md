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
| `scripts/art/generate-m1-assets.mjs` | Sinh toàn bộ asset M1 (sprite, `anims.json`, tile, đèn dầu, vòng trần, nhãn che, biểu tượng khu) + ảnh duyệt `docs/preview/m1-*.png`. Tileset = 16 khung M1 (0–15) **cộng** khung M2 (16+) lấy từ `m2-tiles.mjs`. Chạy trực tiếp thì **tự gọi tiếp** `generate-m1-extra.mjs` rồi `generate-m2-tiles.mjs`, nên `npm run assets` luôn ra đủ bộ (trước T-054, `npm run assets` ghi đè `ui/mask-badge.png` còn 2 khung, mất "che −3") | `node scripts/art/generate-m1-assets.mjs` (hoặc `npm run assets`) |
| `scripts/art/generate-m1-extra.mjs` | Sinh phần asset bổ sung M1 & M2 (Cai Hứa, Bảy Thận, nghi phạm B/C, tù nền, `anims-extra.json`, chân dung 48×48, icon vật phẩm 16×16, tia lửa lò rèn, nhãn `che −3`) + ảnh duyệt `docs/preview/m1-extra.png` | `node scripts/art/generate-m1-extra.mjs` |
| `scripts/art/m2-tiles.mjs` | Định nghĩa tile & prop M2 cho bản đồ `full` (cát, nước, 6 cây W4 + ô trên, miếu, mô đá, đèn pha, chòi gác, mái ngói, chỗ tụt, ô thoáng đóng ván, điểm móc dây, thúng chai, đèn ghe) | thư viện (`buildTileset()` gọi) |
| `scripts/art/generate-m2-tiles.mjs` | Ghi `tiles/prison.png` (giống hệt bản `generate-m1-assets` ghi) + `tiles/prison-frames.json` (tên → khung, vị trí gợi ý trên bản đồ `full`) + ảnh duyệt `docs/preview/m2-tiles.png` (dựng K4 từ lưới thật `levelsFull.ts`, chỉ đọc) | `node scripts/art/generate-m2-tiles.mjs` |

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
