// QA T-019 — Mic trên HUD: lời nhắc nhẹ khi chơi đơn, đồng thuận trước getUserMedia, báo "Mic bị chặn" khi
// trình duyệt từ chối quyền THẬT (không giả lập getUserMedia; chỉ đếm số lần gọi), và nhánh được cấp quyền.
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const BASE = 'http://localhost:5176/';
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name) });

const countGum = () => {
  window.__gumCalls = 0;
  window.__gumResults = [];
  const md = navigator.mediaDevices;
  if (md && md.getUserMedia) {
    const orig = md.getUserMedia.bind(md);
    md.getUserMedia = (c) => {
      window.__gumCalls += 1;
      return orig(c).then(
        (s) => { window.__gumResults.push('ok'); return s; },
        (e) => { window.__gumResults.push(e.name + ': ' + e.message); throw e; }
      );
    };
  }
};

async function enterWorld(page) {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
}
const tel = (page) => page.evaluate(() => {
  const t = window.__VNGT_DEBUG__.voiceTelemetry();
  return { gum: window.__gumCalls, gumResults: window.__gumResults, active: t && t.active, error: t && t.error, noMic: t && t.prefs && t.prefs.noMicMode,
    consent: (JSON.parse(localStorage.getItem('vngt.settings') || '{}')).micConsentAccepted };
});

(async () => {
  const R = { errors: [] };
  const browser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--use-fake-device-for-media-stream'] });

  // ---------- A. Từ chối quyền thật (Chromium --deny-permission-prompts: bấm "Chặn" ở hộp xin quyền) ----------
  {
    const denyBrowser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--use-fake-device-for-media-stream', '--deny-permission-prompts'] });
    const ctx = await denyBrowser.newContext({ viewport: { width: 960, height: 540 } });
    await ctx.addInitScript(countGum);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => R.errors.push('A pageerror: ' + e));
    page.on('console', (m) => { if (m.type() === 'error') R.errors.push('A console: ' + m.text()); });
    await enterWorld(page);
    R.A_fresh = await tel(page);
    await shot(page, 't019-A1-solo-fresh-prompt.png');
    await page.waitForTimeout(3000);
    R.A_after3s = await tel(page);
    // bấm thanh Mic trên HUD
    await page.mouse.click(480, 479); await page.waitForTimeout(600);
    R.A_afterBarClick = await tel(page);
    R.A_pausedDuringConsent = await page.evaluate(() => { const a = window.__VNGT_DEBUG__.getState().tick; return new Promise((r) => setTimeout(() => r(window.__VNGT_DEBUG__.getState().tick - a), 500)); });
    await shot(page, 't019-A2-hud-mic-click-consent.png');
    // Đồng ý & Bật Micro
    await page.mouse.click(326, 412); await page.waitForTimeout(2000);
    R.A_afterAccept = await tel(page);
    await shot(page, 't019-A3-mic-denied-hud.png');
    await page.waitForTimeout(7000);
    await shot(page, 't019-A4-mic-denied-after-notice.png');
    // bấm lại thanh Mic: đã đồng thuận -> gọi gUM trực tiếp, vẫn bị chặn
    await page.mouse.click(480, 479); await page.waitForTimeout(1500);
    R.A_secondClick = await tel(page);
    await shot(page, 't019-A5-second-click.png');
    // tải lại + vào game: đã đồng thuận -> WorldScene tự bật -> bị từ chối -> phải báo
    await enterWorld(page);
    R.A_reloadConsented = await tel(page);
    await shot(page, 't019-A6-reload-consented-denied.png');
    await ctx.close();
    await denyBrowser.close();
  }

  // ---------- B. Lời nhắc "Bật mic" -> Từ chối đồng thuận ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    await ctx.addInitScript(countGum);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => R.errors.push('B pageerror: ' + e));
    await enterWorld(page);
    await page.mouse.click(640, 436); await page.waitForTimeout(600); // nút "Bật mic" trong lời nhắc
    R.B_afterPromptAccept = await tel(page);
    await shot(page, 't019-B1-prompt-bat-mic-consent.png');
    await page.mouse.click(636, 412); await page.waitForTimeout(800); // Từ chối — Chơi Không mic
    R.B_afterDecline = await tel(page);
    await shot(page, 't019-B2-declined-nomic.png');
    await enterWorld(page);
    R.B_reloadAfterDecline = await tel(page);
    await shot(page, 't019-B3-reload-after-decline-no-prompt.png');
    await ctx.close();
  }

  // ---------- C. "Để sau" ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    await ctx.addInitScript(countGum);
    const page = await ctx.newPage();
    await enterWorld(page);
    await page.mouse.click(756, 436); await page.waitForTimeout(600);
    R.C_afterLater = await tel(page);
    await shot(page, 't019-C1-later.png');
    await ctx.close();
  }

  // ---------- D. Được cấp quyền (thiết bị giả) ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, permissions: ['microphone'] });
    await ctx.addInitScript(countGum);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => R.errors.push('D pageerror: ' + e));
    await enterWorld(page);
    R.D_fresh = await tel(page);
    await page.mouse.click(480, 479); await page.waitForTimeout(600);
    R.D_afterBarClick = await tel(page);
    await page.mouse.click(326, 412); await page.waitForTimeout(2000);
    R.D_afterAccept = await tel(page);
    await shot(page, 't019-D1-granted-mic-on.png');
    await ctx.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'browser-t019-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
