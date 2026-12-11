// `npm run lan` — một lệnh cho buổi thử LAN (T-012), chạy trên MÁY CHỦ PHÒNG:
//   1) tìm địa chỉ IP LAN của máy này;
//   2) kiểm kiểu (tsc) + build bản riêng vào dist-lan/ với giọng bậc A (mặc định) và
//      máy chủ báo hiệu = ws://<IP>:8787 (nướng sẵn vào bản build, máy bạn không phải gõ gì thêm);
//   3) bật máy chủ báo hiệu server/signaling/local-ws.mjs (cổng 8787) + máy chủ web (cổng 4173),
//      cả hai mở cho mạng LAN;
//   4) in ra địa chỉ cần mở trên từng máy. Ctrl+C để tắt.
//
// Tùy chọn:  npm run lan -- --ip 192.168.1.10   (máy có nhiều card mạng, chọn sai IP)
//            npm run lan -- --tier B             (bậc giọng A|B|C, mặc định A)
//            npm run lan -- --no-build           (dùng lại dist-lan/ đã build, khởi động nhanh)
//            npm run lan -- --port 4173 --ws-port 8787
// Không thêm thư viện: dùng API của vite (đã có) + node:http trong local-ws.mjs.
import { spawnSync } from 'node:child_process';
import dgram from 'node:dgram';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSignalingServer } from '../server/signaling/local-ws.mjs';

const root = process.cwd();
const OUT_DIR = 'dist-lan';
const BUILD_INFO = path.join(root, OUT_DIR, 'lan-build.json');

function parseArgs(argv) {
  const opts = { ip: null, tier: 'A', build: true, port: 4173, wsPort: 8787 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--ip') opts.ip = argv[++i];
    else if (a === '--tier') opts.tier = String(argv[++i] ?? 'A').toUpperCase();
    else if (a === '--no-build') opts.build = false;
    else if (a === '--port') opts.port = Number(argv[++i]);
    else if (a === '--ws-port') opts.wsPort = Number(argv[++i]);
    else {
      console.error(`Không hiểu tham số "${a}".`);
      process.exit(2);
    }
  }
  if (!['A', 'B', 'C'].includes(opts.tier)) {
    console.error('--tier phải là A, B hoặc C.');
    process.exit(2);
  }
  return opts;
}

/** Mọi IPv4 LAN; ưu tiên 192.168 > 10 > 172.16–31; card ảo (VirtualBox/VMware/WSL…) xếp sau. */
function listLanIps() {
  const out = [];
  for (const [ifName, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs ?? []) {
      const fam = typeof a.family === 'string' ? a.family : a.family === 4 ? 'IPv4' : 'IPv6';
      if (fam !== 'IPv4' || a.internal || a.address.startsWith('169.254.')) continue;
      const [p0, p1] = a.address.split('.').map(Number);
      let rank = 9;
      if (p0 === 192 && p1 === 168) rank = 0;
      else if (p0 === 10) rank = 1;
      else if (p0 === 172 && p1 >= 16 && p1 <= 31) rank = 2;
      if (/virtual|vmware|vbox|hyper-v|vethernet|wsl|docker/i.test(ifName)) rank += 5;
      out.push({ ifName, address: a.address, rank });
    }
  }
  return out.sort((x, y) => x.rank - y.rank);
}

/**
 * Hỏi hệ điều hành "ra Internet thì đi bằng IP nào?" (UDP connect, không gửi gói nào).
 * Chính xác hơn đoán theo tên card khi máy có VirtualBox/VMware/WSL. Không có mạng -> null.
 */
function routeIp() {
  return new Promise((resolve) => {
    const sock = dgram.createSocket('udp4');
    let finished = false;
    const done = (v) => {
      if (finished) return;
      finished = true;
      try {
        sock.close();
      } catch {
        /* bỏ qua */
      }
      resolve(v);
    };
    sock.on('error', () => done(null));
    setTimeout(() => done(null), 1000);
    try {
      sock.connect(53, '8.8.8.8', () => {
        try {
          done(sock.address().address);
        } catch {
          done(null);
        }
      });
    } catch {
      done(null);
    }
  });
}

function runNode(script, args, env) {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: root, stdio: 'inherit', env });
  return r.status ?? 1;
}

function readBuildInfo() {
  try {
    return JSON.parse(fs.readFileSync(BUILD_INFO, 'utf8'));
  } catch {
    return null;
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const ips = listLanIps();
  const viaRoute = await routeIp();
  let ip = opts.ip ?? (viaRoute && ips.some((x) => x.address === viaRoute) ? viaRoute : ips[0]?.address ?? null);

  if (!opts.build) {
    // Địa chỉ báo hiệu đã nướng vào dist-lan/ lúc build trước -> phải dùng đúng IP/bậc đó.
    const info = readBuildInfo();
    if (!info || !fs.existsSync(path.join(root, OUT_DIR, 'index.html'))) {
      console.error('[lan] Chưa có dist-lan/ hợp lệ — chạy `npm run lan` (không kèm --no-build) một lần trước.');
      process.exit(1);
    }
    if (opts.ip && opts.ip !== info.ip) {
      console.error(`[lan] dist-lan/ được build cho IP ${info.ip}, không phải ${opts.ip}. Bỏ --no-build để build lại.`);
      process.exit(1);
    }
    if (!opts.ip && ip !== info.ip) {
      console.warn(`[lan] Cảnh báo: IP máy giờ là ${ip} nhưng dist-lan/ build cho ${info.ip}. Nếu máy bạn không vào được, bỏ --no-build.`);
    }
    ip = info.ip;
    opts.tier = info.tier;
    opts.wsPort = info.wsPort;
  }

  if (!ip) {
    console.error('Không tìm thấy địa chỉ IP LAN. Máy đã nối Wi-Fi/dây mạng chưa?');
    process.exit(1);
  }
  const wsUrl = `ws://${ip}:${opts.wsPort}`;

  if (opts.build) {
    console.log(`\n[lan] Kiểm kiểu + build bản LAN (giọng bậc ${opts.tier}, báo hiệu ${wsUrl}) ...`);
    if (runNode(path.join('node_modules', 'typescript', 'bin', 'tsc'), ['-p', '.']) !== 0) {
      console.error('[lan] tsc báo lỗi — code đang hỏng, chưa thử LAN được. Báo Producer/tech-lead.');
      process.exit(1);
    }
    const env = { ...process.env, VITE_VOICE_TIER: opts.tier, VITE_SIGNALING_URL: wsUrl };
    const code = runNode(
      path.join('node_modules', 'vite', 'bin', 'vite.js'),
      ['build', '--outDir', OUT_DIR, '--emptyOutDir', '--logLevel', 'warn'],
      env
    );
    if (code !== 0 || !fs.existsSync(path.join(root, OUT_DIR, 'index.html'))) {
      console.error('[lan] Build thất bại.');
      process.exit(1);
    }
    fs.writeFileSync(
      BUILD_INFO,
      JSON.stringify({ ip, tier: opts.tier, wsPort: opts.wsPort, wsUrl, builtAt: new Date().toISOString() }, null, 2)
    );
  }

  // 1) Máy chủ báo hiệu (mở cho LAN)
  const signaling = createSignalingServer();
  signaling.server.on('error', (err) => {
    console.error(`[lan] Không mở được cổng báo hiệu ${opts.wsPort}: ${err.code ?? err.message}.`);
    console.error('      Có thể một cửa sổ `npm run lan` khác đang chạy — tắt nó rồi thử lại.');
    process.exit(1);
  });
  await signaling.listen(opts.wsPort, '0.0.0.0');

  // 2) Máy chủ web tĩnh (vite preview) mở cho LAN
  const { preview } = await import('vite');
  let web;
  try {
    web = await preview({
      root,
      logLevel: 'warn',
      build: { outDir: OUT_DIR },
      preview: { host: '0.0.0.0', port: opts.port, strictPort: true, open: false },
    });
  } catch (err) {
    console.error(`[lan] Không mở được cổng web ${opts.port}: ${err.message}`);
    await signaling.close();
    process.exit(1);
  }

  const line = '='.repeat(72);
  console.log(`\n${line}`);
  console.log(' VƯỢT NGỤC GIAO THỪA — THỬ LAN ĐANG CHẠY (giữ cửa sổ này mở; Ctrl+C để tắt)');
  console.log(line);
  console.log(` Giọng: bậc ${opts.tier}   ·   Báo hiệu: ${wsUrl}   ·   CHƯA qua TURN`);
  console.log('');
  console.log(' MÁY NÀY (chủ phòng) mở Chrome/Edge:');
  console.log(`     http://localhost:${opts.port}/`);
  console.log(' MÁY BẠN (cùng Wi-Fi/mạng dây) mở Chrome/Edge:');
  console.log(`     http://${ip}:${opts.port}/`);
  console.log('');
  console.log(' Máy bạn muốn dùng MIC: phải bật cờ Chrome một lần (docs/TECH.md §10.6, bước 4):');
  console.log('     chrome://flags/#unsafely-treat-insecure-origin-as-secure');
  console.log(`     -> điền  http://${ip}:${opts.port}  -> Enabled -> Relaunch`);
  const others = ips.filter((x) => x.address !== ip);
  if (others.length > 0) {
    console.log('');
    console.log(' Máy này còn IP khác. Nếu máy bạn không vào được, thử build lại với IP khác:');
    for (const x of others) console.log(`     npm run lan -- --ip ${x.address.padEnd(16)} (${x.ifName})`);
  }
  console.log(`${line}\n`);

  const shutdown = async () => {
    console.log('\n[lan] Đang tắt ...');
    try {
      await signaling.close();
    } catch {
      /* bỏ qua */
    }
    try {
      await web.close();
    } catch {
      /* bỏ qua */
    }
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[lan] Lỗi:', err);
  process.exit(1);
});
