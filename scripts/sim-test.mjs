// Giữ cho tương thích với tài liệu cũ (`node scripts/sim-test.mjs`, T-016).
// Lệnh chuẩn: `npm run sim:test` -> scripts/ssr-test.mjs src/sim/runSimTests.ts
import { runSsrTest } from './ssr-test.mjs';

process.exit(runSsrTest('src/sim/runSimTests.ts'));
