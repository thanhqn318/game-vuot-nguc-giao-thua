# Báo cáo QA `T-M2` — M2 Nội dung đầy đủ (Ngày 27 – Đêm 30)

> Ngày kiểm: 2026-12-07 · Môi trường: `tsc`, `vite build`, SSR sim/net suite, Playwright Chromium headless (`http://localhost:5175/`).

## 1. Kết quả kiểm tự động `[TĐ]`

| Hạng mục | Lệnh chạy | Kết quả quan sát |
|---|---|---|
| Kiểm thử mô phỏng (`sim:test`) | `npm run sim:test` | **ĐẠT `104/104`, THẤT BẠI `0`** (`96` ca M1/M1b giữ nguyên + `8` ca mới `M2-01..M2-08`) |
| Kiểm thử mạng (`net:test`) | `node dist-ssr/runNetTests.js` | **ĐẠT `31/31`, THẤT BẠI `0`** (`m2Public` binary + JSON snapshot đồng bộ) |
| Build web production | `npm run build` (`tsc && vite build`) | **Đạt** (`64 modules`, 0 lỗi TS) |
| E2E trình duyệt M2 (`verify-m2-e2e.mjs`) | Playwright Chromium headless | **M2_E2E_PASS** (`level=full day=27 n30=night30 sl=1`), `0` console error, `0` page error, `0` HTTP `>= 400` |

## 2. Chi tiết các ca `M2-01..M2-08`
1. `M2-01`: Bản đồ `full` (`80 × 39`), 4 nhân vật chơi được, `1` đèn pha K4, `coracleSpotIndex = 2`, xoay vòng hạt giống ra đủ 3 nghi phạm (`tu_keo`, `do_luong`, `nam_cuoi`).
2. `M2-02`: Hội ý H1 lúc `11:00` Ngày 27 + phương án `a)` rải tin giả -> `19:00` Ngày 28 tự vạch mặt đúng `chiDiemId`.
3. `M2-03`: Hội ý H3 đầy đủ 3 lựa chọn (`b` đúng loại nghi phạm khỏi ngày 29; `b` sai tăng Cảnh giác `+1`, `-15 Gắn bó`).
4. `M2-04`: Thầy Khải (`khai_explain -30`, `khai_write` thư/P5/`fake_pass` R5 P10), Trạm xá `14:00` `H1=c` nhận `Sổ Chạp 2 + Thuốc` (`P7`) -> trao Bảy Thận (`P9`).
5. `M2-05`: `W1` gạch thứ 2 (`ledger_1`), `W2` 2 câu đố hầm (`Đợi`, `Bếp`), `W4` gốc phi lao thứ 3 (`spot 2`), Đối chất Ngày 29 (`confess` nhận giờ giả `1:00`).
6. `M2-06`: Đêm 30 đầy đủ 17 chùm pháo lẻ, pháo liên tục `360..510 s` (che `-3`), pháo thưa `510..585 s` không che dũa song N3 -> kích báo động nhảy tới `0:14` (còn `60 s`).
7. `M2-07`: Thứ tự ưu tiên kết cục `KT5` -> `KT4` -> `KT2` -> `KT1` (đủ 4 người + 3 phần Sổ Chạp + lộ chỉ điểm + không thương tích).
8. `M2-08`: Ngày 30 nghỉ Tết (`day30_montage` 40 s) chuyển sang `night30` `21:00` + replay xác định.

## 3. Lỗi phát hiện & đã sửa trong QA
- Đã sửa ánh xạ texture nghi phạm trong `src/scenes/WorldScene.ts`: `do_luong -> spr-suspect_b`, `nam_cuoi -> spr-suspect_c` (kiểm chứng lại ảnh chụp `m2-h1.png`: hết ô vuông fallback xanh).

## 4. Hạng mục cần người thật `[NG]`
- Chơi thử 2–4 người thật qua internet/Cloudflare Worker sau khi chủ dự án cấp tài khoản Cloudflare + `wrangler`.
- Thẩm định nội dung `story.md §14.2` bởi người hiểu sử & chốt 3 cờ cắt `GDD §12`.
