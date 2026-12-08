# Báo cáo QA `T-M3` — M3 Hoàn thiện (Menu, Cài đặt, Lưu 3 ô, Sổ tay, Lịch sử & Quyền riêng tư)

> Ngày kiểm: 2026-12-07 · Môi trường: `tsc --noEmit`, Vite build Tier B & `VITE_VOICE_TIER=A`, SSR sim/ws/net tests, Playwright Chromium headless (`http://localhost:5175/`).

## 1. Kết quả kiểm tự động `[TĐ]`

| Hạng mục | Lệnh chạy | Kết quả quan sát |
|---|---|---|
| TypeScript check | `npx tsc --noEmit` | **ĐẠT** (`0` lỗi) |
| Build Tier B (mặc định) | `npm run build` | **ĐẠT** (`68 modules`, `dist/assets/index-BtlurWkf.js 440.30 kB`) |
| Build Tier A (WebRTC Audio) | `VITE_VOICE_TIER=A npx vite build` | **ĐẠT** (`68 modules`, `dist/assets/index-DOTs7E4U.js 440.31 kB`) |
| Kiểm thử mô phỏng (`sim:test`) | `npm run sim:test` | **ĐẠT `109/109`, THẤT BẠI `0`** (`96` ca M1 + `8` ca M2 + `5` ca M3 `M3-01..M3-05`) |
| Báo hiệu Local WS | `node server/signaling/local-ws.test.mjs` | **ĐẠT `6/6`** |
| Kiểm thử mạng (`net:test`) | `node dist-ssr/runNetTests.js` | **ĐẠT `31/31`, THẤT BẠI `0`** |
| E2E trình duyệt M3 (`verify-m3-e2e.mjs`) | Playwright Chromium headless | **M3_E2E_PASS** (`gum=0 save3Day=27 ver=9`), `0` console error, `0` page error, `0` HTTP `>= 400` |

## 2. Kiểm chứng từng tiêu chí `M3-01..M3-07`
- **M3-01 (`[TĐ]`):** Auto-save đầu giai đoạn vào ô đang chọn (`vngt.save.3` lưu `day=27, schemaVersion=9`), `copySaveSlot(1,2)` độc lập, giữ `night30Checkpoint` (`phase='night30'`) và gắn `finished: true` khi hết ván (khóa nút tải lại giữa chừng khi thua).
- **M3-02 (`[TĐ]`):** `schemaVersion: 1` -> ô 1 hiện nhãn `"Bản lưu cũ (v1)"` và vô hiệu nút `Tải`; chuỗi JSON hỏng `"{bad_json"` -> ô 2 hiện `"Dữ liệu lỗi"` và khóa tải; lỗi `QuotaExceededError` tự cắt bớt log cũ còn `20` dòng rồi lưu lại thành công.
- **M3-03 (`[TĐ]`):** Đổi phím tắt hoán đổi mượt (`rebindSettingKey`), từ chối `TAB / ENTER / F2`, `micGainDb +4 dB` dịch đồng bộ `F/W/N` thêm `+4 dB`, áp dụng trực tiếp `KeyboardInput.applyBindings()` và `AudioDirector` / `ProximityVoice` không cần tải lại trang.
- **M3-04 (`[TĐ]`):** Modal Đồng thuận Quyền riêng tư & Micro hiển thị nguyên văn 100% đoạn `GDD §5.8.15`; chọn `Từ chối — Chơi Không mic` đảm bảo `0` lời gọi `navigator.mediaDevices.getUserMedia(...)`.
- **M3-05 (`[TĐ]`):** Sổ tay Tù nhân 5 tab (`Sự kiện`, `Câu đố`, `Mã gõ`, `Nghi phạm`, `Kết cục`) ẩn từ chưa học là `"?"`, che `chiDiemId`/bí mật người khác khi online; trang `Ghi chú lịch sử` hiển thị đủ 5 khối `story.md §14.1` và cuộn mượt không vỡ phông `font-vn-18`.
- **M3-06 (`[TĐ]`):** Toàn văn M3 sạch 12+ (`0` ký tự `<`, `>`, `→`, `↔`) và `VOICE_PARAMS.floor.capDb === 6` giữ nền ồn thích nghi `<= F + 6 dB`.

## 3. Hạng mục cần người thật `[NG]`
- **M3-07 & T-012 (`[NG]`):** Cần 2–3 nhóm người chơi thật thử trọn 3 ván liên tiếp (đơn + online giọng thật) để đo cân bằng (`≥ 70%` thoát, `KT1 ≤ 15%`, `KT5 ~25–35%`) và các chỉ số `T1–T5` bằng tai.
- Triển khai `server/signaling/cf-worker.ts` lên Cloudflare Worker (`wrangler`) khi có tài khoản Cloudflare.
- Người hiểu sử thẩm định `story.md §14.2` (xóa thẻ `[Bản nháp chờ kiểm chứng sử]` ở `historyNotes.ts` khi duyệt xong) & chốt 3 cờ `[Đề xuất cắt]` `GDD §12`.
