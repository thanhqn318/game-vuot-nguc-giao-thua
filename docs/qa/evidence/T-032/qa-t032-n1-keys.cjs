// QA T-032 (qa-tester) — N1 mở rộng trên trình duyệt thật (Chromium headless, phím thật qua playwright).
// Chạy: dev server `npx vite --port 5176 --strictPort`, rồi `node qa-t032-n1-keys.cjs [port] [mãCa]`.
//
// Mỗi ca: người chơi đứng ở góc gõ buồng nam (5,9), E mở bàn gõ, gõ một tiếng ".", BẤM GIỮ E (để gõ tiếng sau),
// bấm phím đổi nhân vật (1–4) khi vẫn giữ E, giữ thêm 2,5 s rồi mới nhả. Nhân vật mới đứng sát một vật tương tác khác.
//   Mong đợi: từ lúc đổi tới lúc nhả, KHÔNG có lệnh `input` interact=true / `knock_press`, nhân vật mới không làm gì.
//   Đối chứng (chứng minh ca có ý nghĩa): nhả E rồi bấm lại → nhân vật mới tương tác thật.
// Ca GP dùng tay cầm GIẢ LẬP (ghi đè navigator.getGamepads, nút 0 = A) để thử nhánh `padA`.
// Ca SAME: bấm phím của chính nhân vật đang cầm (4 khi đang là Út) giữa cú giữ — ghi lại hành vi để báo.
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const PORT = process.argv[2] || '5176';
const ONLY = process.argv[3] || null;

function fakePad() {
  const mk = () => ({ value: 0, pressed: false, touched: false });
  const pad = { id: 'qa-fake-pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, mk), axes: [0, 0, 0, 0] };
  Object.defineProperty(pad, 'timestamp', { get: () => performance.now() });
  window.__qaSetA = (on) => { pad.buttons[0].value = on ? 1 : 0; pad.buttons[0].pressed = on; pad.buttons[0].touched = on; };
  Object.defineProperty(navigator, 'getGamepads', { value: () => [pad, null, null, null], configurable: true });
}

async function boot(browser, withPad) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  if (withPad) await ctx.addInitScript(fakePad);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('' + e));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.mouse.click(756, 436); // đóng lời mời mic
  await page.waitForTimeout(300);
  const dbg = (fn, ...a) => page.evaluate(([f, args]) => window.__VNGT_DEBUG__[f](...args), [fn, a]);
  const key = async (k, ms = 120) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
  const st = () => page.evaluate(() => window.__VNGT_DEBUG__.getState());
  const E = withPad
    ? { down: () => page.evaluate(() => window.__qaSetA(true)), up: () => page.evaluate(() => window.__qaSetA(false)) }
    : { down: () => page.keyboard.down('KeyE'), up: () => page.keyboard.up('KeyE') };
  const tapE = async (ms) => { await E.down(); await page.waitForTimeout(ms); await E.up(); };
  return { page, errors, dbg, key, st, E, tapE };
}

const T = 16; // px mỗi ô
const dist = (a, tx, ty) => Math.hypot(a.x - (tx * T + 8), a.y - (ty * T + 8));

// Dấu hiệu "nhân vật mới đã tương tác" — đọc từ state.
function effect(s, c, base) {
  const a = s.actors[c.target];
  const out = [];
  if (a.busyActionId) out.push(`busy:${a.busyActionId}`);
  if (a.crawl) out.push('crawl');
  if (a.bubble && /Hình cá khắc/.test(a.bubble.text)) out.push('bubble:lore');
  const stashLogs = s.logs.filter((l) => l.tag === 'stash').length;
  if (stashLogs > base.stashLogs) out.push('stash_log');
  if (s.knockState.taps.some((t) => t.by === c.target)) out.push('knock_tap_pending');
  if (s.knockState.pressTicks && s.knockState.pressTicks[c.target] !== undefined) out.push('knock_press');
  const words = s.knockState.recentWords.filter((w) => w.sender === c.target).length;
  if (words > base.words) out.push('knock_word');
  return out;
}

const CASES = [
  // key: phím đổi; target: nhân vật mới; at: ô đặt nhân vật mới; obj: ô vật tương tác (để đo khoảng cách); ctl: đối chứng
  // Tí phải QUAY MẶT lên ô thoáng mới chui được: đặt dir='up' bằng debug ngay trước khi đổi; đối chứng bấm ↑ rồi E.
  { id: 'K1', key: 'Digit1', target: 'ti_sao', at: [9, 6], obj: [9, 5], what: 'ô thoáng buồng nam (Tí: Chui, mặt quay lên)', preSet: [['actors.ti_sao.dir', 'up']], ctlPre: 'ArrowUp', ctlHoldMs: 150, want: 'crawl' },
  { id: 'K2', key: 'Digit2', target: 'hai_lo', at: [6, 8], obj: [6, 7], what: 'chỗ giấu gạch lỏng', ctlHoldMs: 150, want: 'stash_log' },
  // M1a chỉ cho cầm Tí / Hai Lò / Út ("Chỉ AI" ở ô 3): K3 = phím 3 bị sim từ chối; K3b = mở Khải bằng debug set
  // `playableActors` (4 người như bản full) để thử đúng đường phím 3.
  { id: 'K3', key: 'Digit3', target: 'thay_khai', expectActor: 'ut_ren', at: [11, 12], obj: [11, 12], what: 'phím 3 khi Khải không cầm được (M1a)', ctlHoldMs: 100, want: 'knock' },
  { id: 'K3b', key: 'Digit3', target: 'thay_khai', at: [11, 12], obj: [11, 12], what: 'hình cá khắc (lore), Khải mở bằng debug', setup: [['playableActors', ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren']]], ctlHoldMs: 150, want: 'bubble:lore' },
  { id: 'K4', key: 'Digit4', startKey: 'Digit2', target: 'ut_ren', at: [2, 14], obj: [2, 13], what: 'cửa sắt khóa hầm (Út: Mở khóa)', ctlHoldMs: 900, want: 'busy:unlock' },
  { id: 'KK', key: 'Digit2', target: 'hai_lo', at: [3, 11], obj: [3, 11], what: 'góc gõ phía hầm (bàn vẫn mở)', ctlHoldMs: 100, want: 'knock' },
  { id: 'GP', pad: true, key: 'Digit2', target: 'hai_lo', at: [6, 8], obj: [6, 7], what: 'chỗ giấu (tay cầm A giả lập)', ctlHoldMs: 150, want: 'stash_log' },
];

async function runCase(browser, c) {
  const { page, errors, dbg, key, st, E, tapE } = await boot(browser, c.pad);
  await dbg('setClock', 12, 30);
  for (const [p, v] of c.setup || []) await dbg('set', p, v);
  await page.waitForTimeout(300);
  if (c.startKey) { await key(c.startKey); await page.waitForTimeout(600); }
  const me = (await st()).players.local.actorId;
  await dbg('teleport', me, 5, 9);
  await page.waitForTimeout(400);
  await tapE(120); await page.waitForTimeout(300); // mở bàn gõ
  await tapE(100); await page.waitForTimeout(150); // gõ "."
  await dbg('teleport', c.target, c.at[0], c.at[1]);
  for (const [p, v] of c.preSet || []) await dbg('set', p, v);
  await page.waitForTimeout(250);
  const s0 = await st();
  const base = { stashLogs: s0.logs.filter((l) => l.tag === 'stash').length, words: s0.knockState.recentWords.filter((w) => w.sender === c.target).length };
  await E.down(); await page.waitForTimeout(150); // bấm giữ để gõ tiếp
  await key(c.key); // đổi nhân vật khi vẫn giữ E / A
  const sSw = await st();
  const seenWhileHeld = new Set();
  const t0 = Date.now();
  while (Date.now() - t0 < 2500) {
    const s = await st();
    for (const e of effect(s, c, base)) seenWhileHeld.add(e);
    await page.waitForTimeout(100);
  }
  if (c.id === 'K2' || c.id === 'GP') await page.screenshot({ path: path.join(OUT, `qa-t032-${c.id}-holding-after-switch.png`) });
  const releaseTick = (await st()).tick;
  await E.up();
  await page.waitForTimeout(400);
  const sRel = await st();
  const base2 = { stashLogs: sRel.logs.filter((l) => l.tag === 'stash').length, words: sRel.knockState.recentWords.filter((w) => w.sender === c.target).length };
  // Đối chứng: bấm lại
  if (c.ctlPre) await key(c.ctlPre, 60);
  await tapE(c.ctlHoldMs);
  const seenCtl = new Set();
  const t1 = Date.now();
  while (Date.now() - t1 < 2600) {
    const s = await st();
    for (const e of effect(s, c, base2)) seenCtl.add(e);
    await page.waitForTimeout(100);
  }
  const rec = await dbg('getRecording');
  const sw = rec.commands.filter((x) => x.type === 'switch_actor').pop();
  const switchTick = sw ? sw.tick : null;
  const inWindow = rec.commands.filter((x) => switchTick !== null && x.tick >= switchTick && x.tick <= releaseTick + 2);
  const badCmds = inWindow
    .filter((x) => (x.type === 'input' && x.input.interact) || x.type === 'knock_press' || x.type === 'knock_tap')
    .map((x) => `${x.tick}:${x.type}`);
  const cmds = rec.commands
    .filter((x) => x.type !== 'input' || x.input.interact)
    .filter((x) => x.type !== 'debug')
    .map((x) => `${x.tick}:${x.type}${x.type === 'switch_actor' ? '(' + x.actorId + ')' : ''}`)
    .slice(-12);
  const tgt = sSw.actors[c.target];
  const r = {
    what: c.what,
    errors,
    actorAfterSwitch: sSw.players.local.actorId,
    // Khoảng cách nhân vật mới tới vật tương tác lúc đổi (≤ 22 px = trong tầm E): ca có ý nghĩa
    targetDistPxAtSwitch: Math.round(dist(tgt, c.obj[0], c.obj[1]) * 10) / 10,
    targetDirAtSwitch: tgt.dir,
    switchTick,
    releaseTick,
    badCmdsWhileHeld: badCmds,
    effectsWhileHeld: [...seenWhileHeld],
    effectsAfterRepress: [...seenCtl],
    cmds,
  };
  // K3: phím 3 bị từ chối → vẫn là Út ở góc gõ; đối chứng = Út gõ được sau khi nhả rồi bấm lại.
  const ctlOk = c.want === 'knock'
    ? (c.expectActor ? r.cmds.some((x) => x.endsWith('knock_tap') && Number(x.split(':')[0]) > releaseTick) : [...seenCtl].some((e) => e.startsWith('knock')))
    : seenCtl.has(c.want);
  r.pass = r.actorAfterSwitch === (c.expectActor || c.target) && r.targetDistPxAtSwitch <= 22 && badCmds.length === 0 && seenWhileHeld.size === 0 && ctlOk && errors.length === 0;
  await page.context().close();
  return r;
}

// Ca SAME: đang là Út ở góc gõ, giữ E 500 ms (định gõ "—"), giữa chừng (150 ms) bấm 4 (chính Út).
async function runSame(browser) {
  const { page, errors, dbg, key, st, E, tapE } = await boot(browser, false);
  await dbg('setClock', 12, 30); await page.waitForTimeout(300);
  const me = (await st()).players.local.actorId;
  await dbg('teleport', me, 5, 9); await page.waitForTimeout(400);
  await tapE(120); await page.waitForTimeout(300);
  await E.down(); await page.waitForTimeout(150);
  await key('Digit4');
  await page.waitForTimeout(230);
  await E.up();
  await page.waitForTimeout(1500);
  const s = await st();
  const rec = await dbg('getRecording');
  const r = {
    errors,
    me,
    words: s.knockState.recentWords.filter((w) => w.sender !== 'ong_ca').map((w) => `${w.sender}:${w.rawPattern}`),
    cmds: rec.commands.filter((x) => x.type !== 'input' && x.type !== 'debug').map((x) => `${x.tick}:${x.type}`).slice(-8),
  };
  await page.context().close();
  return r;
}

(async () => {
  const R = {};
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  for (const c of CASES) {
    if (ONLY && ONLY !== c.id) continue;
    R[c.id] = await runCase(browser, c);
    console.log(c.id, JSON.stringify(R[c.id]));
  }
  if (!ONLY || ONLY === 'SAME') { R.SAME = await runSame(browser); console.log('SAME', JSON.stringify(R.SAME)); }
  await browser.close();
  fs.writeFileSync(path.join(OUT, ONLY ? `qa-t032-n1-keys-${ONLY}-result.json` : 'qa-t032-n1-keys-result.json'), JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
