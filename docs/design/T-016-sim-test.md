# T-016 — Trình chạy kiểm thử mô phỏng trên Node (`npm run sim:test`)

> Người viết: `tech-lead` · Ngày: 2026-12-01 · Nguồn: `docs/TECH.md` §8.3, `docs/BACKLOG.md`
> Phụ thuộc: `T-001`

## 1. Mục tiêu
Cho phép chạy kiểm thử toàn bộ `src/sim/` và `src/data/` trực tiếp trên Node trong < 5 giây qua `npm run sim:test`, **không** cần trình duyệt hay Phaser, và **không** cài thêm bất kỳ thư viện nào (`package.json` giữ nguyên 1 dependency `phaser` + devDependencies `vite`, `typescript`).

## 2. Cơ chế kỹ thuật
1. Script `scripts/sim-test.mjs` chạy `npx vite build --ssr src/sim/runSimTests.ts --outDir dist-ssr` (đã có `dist-ssr/` trong `.gitignore`).
2. Sau khi biên dịch SSR bundle thuần JS, `scripts/sim-test.mjs` thực thi `node dist-ssr/runSimTests.js`.
3. `src/sim/runSimTests.ts` kiểm tra toàn bộ các bất biến, T-002 (bản đồ M1 + ô `_` + `postAngles`) và bộ tiêu chí tự động của T-004 (`A1–A4`, `B1–B8`, `C1–C6`, `D1–D5`, `D7–D10`, `E1–E6`, `F1–F2`, `G1–G9`, `H1–H2`), in tóm tắt từng nhóm và thoát mã `0` khi 100% đạt (hoặc thoát mã `1` ngay khi có lỗi).

## 3. Tiêu chí hoàn thành
1. `[TĐ]` `npm run sim:test` thoát mã `0`, không cần mở trình duyệt.
2. `[TĐ]` Không thêm bất kỳ dependency nào vào `package.json`.
3. `[TĐ]` `npm run build` (`tsc && vite build`) qua sạch, không lỗi kiểu trên `src/sim/runSimTests.ts`.
4. `[TĐ]` Nếu giả lập 1 assertion sai → script trả mã lỗi khác `0`.
5. `[TĐ]` Bao phủ kiểm `replay()` tất định (`matches === true`) và kiểm tra thuần dữ liệu bản đồ M1 (`67×31`, `_` không cản nhìn/tiếng, `g_k3_vp` xoay 2 hướng `[180, 270]`).
