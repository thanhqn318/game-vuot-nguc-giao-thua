// QA T-032 (qa-tester) — nền nhãn nổi [E] phải phủ hết chữ, thử nhiều nhãn (ngắn, dài, có ↔, W3).
// Chạy: dev server :5176, rồi `node qa-t032-labels.cjs [port]`.
// Mỗi ca: dịch chuyển nhân vật tới vật tương tác, chụp màn hình, cắt vùng nhãn (tọa độ tính từ camera thế giới,
// zoom 2), rồi ĐO điểm ảnh: khung bao chữ (màu vàng 0xffd35c) phải nằm trong khung viền nền (màu kem 0xf2e8d0).
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const PORT = process.argv[2] || '5176';

async function boot(browser) {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('' + e));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.mouse.click(756, 436);
  await page.waitForTimeout(300);
  const dbg = (fn, ...a) => page.evaluate(([f, args]) => window.__VNGT_DEBUG__[f](...args), [fn, a]);
  const key = async (k, ms = 120) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
  return { page, errors, dbg, key };
}

// Đo trên ảnh: trả về khung bao chữ vàng và khung viền kem trong vùng (x0,y0,w,h).
async function measure(page, pngBuf, x0, y0, w, h, zoomOut) {
  const data = pngBuf.toString('base64');
  const p2 = await page.context().newPage();
  await p2.setViewportSize({ width: Math.max(200, w * 4), height: Math.max(100, h * 4) });
  await p2.setContent('<body style="margin:0;background:#000"><canvas id=z></canvas></body>');
  const res = await p2.evaluate(async ([d, x0, y0, w, h]) => {
    const img = new Image();
    await new Promise((r) => { img.onload = r; img.src = 'data:image/png;base64,' + d; });
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const px = g.getImageData(x0, y0, w, h).data;
    const gold = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0 }, cream = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0 };
    const add = (b, x, y) => { b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); b.n++; };
    // Chữ = điểm vàng trên HÀNG có ≥ 6 điểm vàng và CỘT có ≥ 3 điểm vàng (bỏ chấm vàng 2×2 lẻ của vòng tròn
    // chấm quanh nhân vật / sprite; mép trái/phải của nhãn luôn là chữ cao như "[", ")", "g").
    const isGold = (i) => px[i] > 200 && px[i + 1] > 160 && px[i + 1] < 235 && px[i + 2] < 140;
    const rowN = new Array(h).fill(0), colN = new Array(w).fill(0);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (isGold((y * w + x) * 4)) { rowN[y]++; colN[x]++; }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4, r = px[i], gg = px[i + 1], b = px[i + 2];
        if (isGold(i)) { if (rowN[y] >= 6 && colN[x] >= 3) add(gold, x + x0, y + y0); }
        else if (r > 215 && gg > 205 && b > 170) add(cream, x + x0, y + y0);
      }
    }
    // phóng to ×4 để xem
    const z = document.getElementById('z'); z.width = w * 4; z.height = h * 4;
    const zg = z.getContext('2d'); zg.imageSmoothingEnabled = false; zg.drawImage(img, x0, y0, w, h, 0, 0, w * 4, h * 4);
    return { gold, cream };
  }, [data, x0, y0, w, h]);
  if (zoomOut) await p2.locator('#z').screenshot({ path: zoomOut });
  await p2.close();
  const { gold, cream } = res;
  const inside = gold.n > 0 && cream.n > 0 && gold.x0 > cream.x0 && gold.x1 < cream.x1 && gold.y0 > cream.y0 && gold.y1 < cream.y1;
  return {
    textBox: gold.n ? [gold.x0, gold.y0, gold.x1, gold.y1] : null,
    bgBorderBox: cream.n ? [cream.x0, cream.y0, cream.x1, cream.y1] : null,
    marginLRTB: gold.n && cream.n ? [gold.x0 - cream.x0, cream.x1 - gold.x1, gold.y0 - cream.y0, cream.y1 - gold.y1] : null,
    textInsideBg: inside,
  };
}

const CASES = [
  { id: 'L-knock', label: '[Giữ E] Gõ tường (. / —)', at: [5, 9], obj: [5, 9], openBoard: true },
  { id: 'L-stash', label: '[E] Chỗ giấu', at: [6, 8], obj: [6, 7] },
  { id: 'L-vent', label: '[E] Ô thoáng buồng nam (ra sân sau)', at: [9, 6], obj: [9, 5] },
  { id: 'L-ophatcom', label: '[E] Ô phát cơm (song bếp ↔ nhà ăn)', at: [54, 18], obj: [55, 18] },
  { id: 'L-lore', label: '[E] Hình cá khắc trên tường', at: [11, 12], obj: [11, 12] },
  // Nhãn dài của T-031/T-032: 20:00, W3 chưa bắt đầu, bàn đóng. Qua H3 (19:00, bấm phiếu) trước để bảng H3 không che.
  { id: 'L-W3', label: '[E] Mở bàn gõ, nghe Ông Cả (W3)', at: [5, 9], obj: [5, 9], w3: true },
];

(async () => {
  const R = {};
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  const { page, errors, dbg, key } = await boot(browser);
  const me = await page.evaluate(() => window.__VNGT_DEBUG__.getState().players.local.actorId);
  await dbg('setClock', 12, 30); await page.waitForTimeout(300);
  let boardOpen = false;
  for (const c of CASES) {
    if (boardOpen && !c.openBoard) { await key('KeyK'); boardOpen = false; await page.waitForTimeout(200); }
    if (c.w3) {
      await dbg('setClock', 19, 0);
      await page.waitForTimeout(1500);
      await page.mouse.click(540, 200);
      await page.waitForFunction(() => window.__VNGT_DEBUG__.getState().h3State.winningChoice !== 'none', null, { timeout: 60000 }).catch(() => errors.push('H3 wait timeout'));
      await page.waitForTimeout(4000);
      await dbg('setClock', 20, 0);
      await page.waitForTimeout(1200);
    }
    await dbg('teleport', me, c.at[0], c.at[1]);
    await page.waitForTimeout(700);
    if (c.openBoard) { await key('KeyE'); boardOpen = true; await page.waitForTimeout(500); }
    const cam = await dbg('camera');
    const shotPath = path.join(OUT, `qa-t032-${c.id}.png`);
    const buf = await page.screenshot({ path: shotPath });
    // Vật tương tác ở tâm ô; nhãn neo đáy tại y = tâm − 11 (px thế giới); camera zoom 2; camera() trả mép trái/trên khung nhìn
    const vx = cam.scrollX, vy = cam.scrollY;
    const wx = c.obj[0] * 16 + 8, wy = c.obj[1] * 16 + 8;
    const sx = Math.round((wx - vx) * 2), sBottom = Math.round((wy - 11 - vy) * 2);
    const x0 = Math.max(0, sx - 170), y0 = Math.max(0, sBottom - 34), w = Math.min(960 - x0, 340), h = 35;
    R[c.id] = { expectLabel: c.label, crop: [x0, y0, w, h], ...(await measure(page, buf, x0, y0, w, h, path.join(OUT, `qa-t032-zoom-${c.id}.png`))) };
    console.log(c.id, JSON.stringify(R[c.id]));
  }
  R.errors = errors;
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'qa-t032-labels-result.json'), JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
