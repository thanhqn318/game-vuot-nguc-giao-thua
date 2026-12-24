// QA T-032 (chép từ T-021/browser-replay-parity.cjs, thêm cổng): phát lại 4 replay vàng bằng __VNGT_DEBUG__.replay() trong Chromium -> hash phải trùng hash chốt (Node).
const path = require('path'); const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const DIR = path.resolve(__dirname, '../../replays');
const PORT = process.argv[2] || '5177';
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' }); await page.waitForTimeout(3000);
  await page.keyboard.down('Enter'); await page.waitForTimeout(120); await page.keyboard.up('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  const R = {};
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.json'))) {
    const rec = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    R[f] = await page.evaluate((r) => { const x = window.__VNGT_DEBUG__.replay(r); return { hash: x.hash, matches: x.matches, file: r.finalHash }; }, rec);
  }
  await browser.close();
  fs.writeFileSync(path.join(__dirname, 'qa-t032-replay-parity-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R));
})().catch((e) => { console.error(e); process.exit(1); });
