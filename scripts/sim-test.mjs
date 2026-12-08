import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'dist-ssr');
const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';

execFileSync(npxCmd, ['vite', 'build', '--ssr', 'src/sim/runSimTests.ts', '--outDir', 'dist-ssr'], {
  cwd: root,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

const entry = path.join(outDir, 'runSimTests.js');
if (!fs.existsSync(entry)) {
  console.error('Không tìm thấy bundle SSR tại:', entry);
  process.exit(1);
}

execFileSync(process.execPath, [entry], {
  cwd: root,
  stdio: 'inherit',
});
