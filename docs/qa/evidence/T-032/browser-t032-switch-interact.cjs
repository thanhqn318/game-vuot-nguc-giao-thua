// T-032 (gameplay-programmer, theo yêu cầu Producer) — kiểm lại N1 của QA T-031 trên trình duyệt thật + ảnh nhãn [E].
// Chạy: dev server (vd `npx vite --port 5182 --strictPort`), rồi `node browser-t032-switch-interact.cjs [port]`.
//
// Phần N1 (giống browser-t031-switch-interact.cjs, giữ E lâu hơn): Út ở góc gõ (5,9), bàn mở, Hai Lò đứng cạnh chỗ
// giấu gạch lỏng (6,8). Gõ một tiếng, bấm giữ E, bấm 2 (vẫn giữ E) rồi giữ thêm 2,5 s (> stashMs 1,5 s).
//   Mong đợi: KHÔNG có lệnh `input:interact` sau `switch_actor`, log không có "lấy … từ chỗ giấu".
//   Đối chứng: nhả E, bấm E lại → Hai Lò lấy Dũa (log "stash").
// Phần nhãn: 20:00, W3 chưa bắt đầu, đứng ở góc gõ, bàn đóng → nhãn "[E] Mở bàn gõ, nghe Ông Cả (W3)"; nền tối phải
// rộng hơn chữ (ảnh t032-label-w3.png; phóng to bằng ../T-031/zoom.cjs → t032-zoom-label-w3.png).
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const PORT = process.argv[2] || '5182';

async function boot(browser) {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('' + e));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.mouse.click(756, 436); // đóng lời mời mic (như kịch bản QA T-031)
  await page.waitForTimeout(300);
  const dbg = (fn, ...a) => page.evaluate(([f, args]) => window.__VNGT_DEBUG__[f](...args), [fn, a]);
  const key = async (k, ms = 120) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
  return { page, errors, dbg, key };
}

(async () => {
  const R = {};
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });

  // ---- N1: đổi nhân vật khi đang giữ E ở góc gõ ----
  {
    const { page, errors, dbg, key } = await boot(browser);
    const me = await page.evaluate(() => window.__VNGT_DEBUG__.getState().players.local.actorId);
    await dbg('setClock', 12, 30); await page.waitForTimeout(300);
    await dbg('teleport', me, 5, 9);
    await dbg('teleport', 'hai_lo', 6, 8);
    await page.waitForTimeout(500);
    await key('KeyE'); await page.waitForTimeout(300); // mở bàn
    await key('KeyE', 100); await page.waitForTimeout(150); // gõ "."
    await page.keyboard.down('KeyE'); await page.waitForTimeout(150); // bấm giữ để gõ tiếp
    await key('Digit2'); // đổi sang Hai Lò khi vẫn giữ E
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(OUT, 't032-S2-switch-while-holding-E.png') });
    const mid = await page.evaluate(() => window.__VNGT_DEBUG__.getState());
    const midLogs = (await dbg('getLogs')).map((l) => `${l.tag}:${l.message}`);
    await page.keyboard.up('KeyE');
    await page.waitForTimeout(400);
    await key('KeyE'); // đối chứng: nhả rồi bấm lại mới tương tác
    await page.waitForTimeout(2200);
    const end = await page.evaluate(() => window.__VNGT_DEBUG__.getState());
    const rec = await dbg('getRecording');
    const switchTick = (rec.commands.find((c) => c.type === 'switch_actor') || {}).tick;
    R.n1 = {
      errors,
      actorAfterSwitch: mid.players.local.actorId,
      haiLoBusyWhileHeld: mid.actors.hai_lo.busyActionId || null,
      stashLogWhileHeld: midLogs.filter((l) => l.startsWith('stash:')),
      haiLoBagAfterRepress: end.actors.hai_lo.bag,
      logsEnd: (await dbg('getLogs')).slice(-6).map((l) => `${l.tag}:${l.message}`),
      cmds: rec.commands
        .filter((c) => c.type !== 'input' || c.input.interact)
        .map((c) => `${c.tick}:${c.type}${c.input ? ':interact' : ''}`)
        .slice(-10),
      switchTick,
    };
    const interactAfterSwitch = rec.commands.filter((c) => c.type === 'input' && c.input.interact && c.tick >= switchTick);
    R.n1.firstInteractTickAfterSwitch = interactAfterSwitch.length ? interactAfterSwitch[0].tick : null;
    R.n1.pass =
      R.n1.actorAfterSwitch === 'hai_lo' &&
      !R.n1.haiLoBusyWhileHeld &&
      R.n1.stashLogWhileHeld.length === 0 &&
      R.n1.firstInteractTickAfterSwitch !== null &&
      R.n1.firstInteractTickAfterSwitch - switchTick >= 40 && // chỉ sau khi nhả (≥ 2 s) mới có interact
      R.n1.haiLoBagAfterRepress.includes('file');
    await page.context().close();
  }

  // ---- Nhãn [E] dài (W3) ----
  {
    const { page, errors, dbg } = await boot(browser);
    const me = await page.evaluate(() => window.__VNGT_DEBUG__.getState().players.local.actorId);
    // qua H3 (19:00) như kịch bản QA T-031 để bảng H3 không che nhãn, rồi 20:00
    await dbg('setClock', 19, 0);
    await page.waitForTimeout(1500);
    await page.mouse.click(540, 200);
    await page.waitForFunction(() => window.__VNGT_DEBUG__.getState().h3State.winningChoice !== 'none', null, { timeout: 60000 }).catch(() => errors.push('H3 wait timeout'));
    await page.waitForTimeout(4000);
    await dbg('setClock', 20, 0);
    await page.waitForTimeout(1200);
    await dbg('teleport', me, 5, 9);
    await page.waitForTimeout(800);
    const shot = path.join(OUT, 't032-label-w3.png');
    await page.screenshot({ path: shot });
    R.label = { errors, w3Stage: (await page.evaluate(() => window.__VNGT_DEBUG__.getState())).knockState.w3Stage };
    await page.context().close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'browser-t032-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });

