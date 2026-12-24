// Chạy một file test TypeScript của game trong Node, không cần trình duyệt, không thư viện mới:
//   1) `vite build --ssr <entry>` -> dist-ssr/<tên>/<tên>.js  (mỗi bộ test một thư mục riêng)
//   2) `node` chạy bundle đó. Exit code != 0 khi build lỗi hoặc có ca test thất bại.
// Dùng:  node scripts/ssr-test.mjs src/sim/runSimTests.ts [tham số cho bundle...]
//   (T-035) tham số sau tên file được chuyển nguyên cho bundle: npm run sim:paths -- --json
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function runSsrTest(entry, root = process.cwd(), args = []) {
  const name = path.basename(entry).replace(/\.[cm]?tsx?$/, '');
  const outDirRel = path.join('dist-ssr', name);
  const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    console.error('Chưa cài thư viện. Chạy `npm install` trước.');
    return 1;
  }

  const build = spawnSync(
    process.execPath,
    [viteBin, 'build', '--ssr', entry, '--outDir', outDirRel, '--emptyOutDir', '--logLevel', 'warn'],
    { cwd: root, stdio: 'inherit' }
  );
  if (build.status !== 0) {
    console.error(`[ssr-test] Đóng gói ${entry} thất bại (exit ${build.status}).`);
    return build.status || 1;
  }

  const bundle = path.join(root, outDirRel, `${name}.js`);
  if (!fs.existsSync(bundle)) {
    console.error(`[ssr-test] Không thấy bundle ${bundle} — Vite có thể đã hỏng âm thầm (kiểm tra \`node -v\` >= 20).`);
    return 1;
  }

  const run = spawnSync(process.execPath, [bundle, ...args], { cwd: root, stdio: 'inherit' });
  if (run.status !== 0) {
    console.error(`[ssr-test] ${entry} THẤT BẠI (exit ${run.status}).`);
    return run.status || 1;
  }
  return 0;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const entry = process.argv[2];
  if (!entry) {
    console.error('Dùng: node scripts/ssr-test.mjs <đường-dẫn-file-test.ts>');
    process.exit(2);
  }
  process.exit(runSsrTest(entry, process.cwd(), process.argv.slice(3)));
}
