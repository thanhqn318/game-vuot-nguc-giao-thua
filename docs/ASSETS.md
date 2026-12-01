# Danh mục asset — Vượt Ngục Giao Thừa

> Do `pixel-artist` duy trì. Phong cách và bảng màu: `docs/art-style.md`.
> Mọi asset sinh bằng script trong `scripts/art/` (Node thuần, không thư viện npm).

## Script

| Script | Việc | Lệnh (chạy từ `games/vuot-nguc-giao-thua`) |
|---|---|---|
| `scripts/art/png.mjs` | Ghi PNG (zlib), lớp `Canvas`, `spriteToCanvas` (ma trận ký tự → ảnh) | thư viện, không chạy trực tiếp |
| `scripts/art/palette.mjs` | Bảng màu 32 màu + bảng ký tự cho sprite | thư viện |
| `scripts/art/style-sample.mjs` | Sinh bản mẫu phong cách | `node scripts/art/style-sample.mjs` |

## Ảnh duyệt (không dùng trong game)

| File | Kích thước | Nội dung |
|---|---|---|
| `docs/preview/style-sample.png` | 960×1360 (×4 của 240×340) | Hàng nhân vật (màu, xám, trên nền tối) · đèn bão · đèn dầu V0–V3 · gói lá chuối · tai lính · cảnh ngày và cảnh đêm có nón nhìn, vòng tiếng, vùng che tiếng, dấu góc · 32 ô màu |
| `docs/preview/style-sample-1x.png` | 240×340 | Như trên, ở kích thước thật |
| `docs/preview/style-chars-x8.png` | 832×224 | 5 nhân vật ×8 để soi chi tiết |

## Asset game

Chưa có. Sprite trong bản mẫu (Tí Sáo, Hai Lò, Thầy Khải, Út Rèn, lính khố xanh, 16×24, idle mặt trước, mỗi nhân vật 1 khung) đang nằm trong `style-sample.mjs`. Khi `tech-lead` chốt cấu trúc thư mục và key texture, các sprite này sẽ được tách ra thành sheet trong `public/assets/`.
