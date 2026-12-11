// `npm test`: chạy lần lượt sim:test, net:test, ws:test (không dừng ở bộ đầu tiên hỏng)
// rồi in bảng tổng. Exit 1 nếu có bộ nào thất bại.
import { spawnSync } from 'node:child_process';
import { runSsrTest } from './ssr-test.mjs';

const suites = [
  { name: 'sim:test', run: () => runSsrTest('src/sim/runSimTests.ts') },
  { name: 'net:test', run: () => runSsrTest('src/net/runNetTests.ts') },
  {
    name: 'ws:test',
    run: () => spawnSync(process.execPath, ['server/signaling/local-ws.test.mjs'], { stdio: 'inherit' }).status ?? 1,
  },
];

const results = [];
for (const s of suites) {
  console.log(`\n========== ${s.name} ==========`);
  const t0 = Date.now();
  const code = s.run();
  results.push({ name: s.name, ok: code === 0, ms: Date.now() - t0 });
}

console.log('\n========== TỔNG KẾT npm test ==========');
for (const r of results) {
  console.log(`  ${r.ok ? 'ĐẠT     ' : 'THẤT BẠI'}  ${r.name.padEnd(9)} ${(r.ms / 1000).toFixed(1)} s`);
}
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0 ? 'Tất cả bộ test ĐẠT.' : `${failed}/${results.length} bộ test THẤT BẠI.`);
process.exit(failed === 0 ? 0 : 1);
