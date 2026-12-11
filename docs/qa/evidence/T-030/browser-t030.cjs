// QA T-030 — trình duyệt thật (Chromium headless mới, dev :5176):
//  A. Q1/nhịp phát lại: đếm AudioBufferSourceNode.start/stop thật khi Ông Cả gõ W3 phần 1, rồi sau câu xác nhận
//     (Mái -> Có -> Ai Đi Đêm -> nhịp bước Tư Kéo). Ghi khoảng khởi phát -> khởi phát, độ dài buffer (ngắn/dài),
//     và tiếng trước có bị stop (sau fade ~25 ms) khi tiếng sau bắt đầu lúc còn ngân hay không.
//  B. Nhập gõ bằng phím E thật ở góc gõ: mở bàn (E đầu tiên), giữ/nhả, nghỉ 200 + giữ 500, im 700, im 1500 (" /").
//  C. Q2/G2: lời nhắc mic "Để sau" -> thông báo có nền; G3: getUserMedia lỗi lạ -> câu tiếng Việt; G4: tiêu đề.
// Chạy: node browser-t030.cjs (cần dev server :5176).
const path = require('path');
const fs = require('fs');
const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const OUT = __dirname;
const BASE = 'http://localhost:5176/';
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name) });

const hookAudio = () => {
  window.__src = [];
  let id = 0;
  const origStart = AudioBufferSourceNode.prototype.start;
  const origStop = AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start = function (...a) {
    this.__id = ++id;
    window.__src.push({ id: this.__id, t: performance.now(), dur: this.buffer ? Math.round(this.buffer.duration * 1000) : -1, stopT: null });
    return origStart.apply(this, a);
  };
  AudioBufferSourceNode.prototype.stop = function (...a) {
    const r = window.__src.find((x) => x.id === this.__id);
    if (r && r.stopT === null) r.stopT = performance.now();
    return origStop.apply(this, a);
  };
};
const weirdGum = () => {
  if (navigator.mediaDevices) {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Something odd happened', 'WeirdUnknownError'));
  }
};

const knockDurs = new Set([240, 560, 160, 480]); // knock_* buffers (AUDIO.md)
function summarize(src, t0) {
  const ks = src.filter((x) => x.t >= t0 && knockDurs.has(x.dur));
  return ks.map((x, i) => {
    const prev = ks[i - 1];
    return {
      onset: Math.round(x.t - t0),
      gap: prev ? Math.round(x.t - prev.t) : null,
      dur: x.dur,
      prevRinging: prev ? x.t - prev.t < prev.dur : false,
      prevStopAfterMs: prev && prev.stopT !== null ? Math.round(prev.stopT - x.t) : null,
    };
  });
}

(async () => {
  const R = { errors: [] };
  const browser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--autoplay-policy=no-user-gesture-required'] });

  // ================= A + B =================
  {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    await ctx.addInitScript(hookAudio);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => R.errors.push('pageerror: ' + e));
    page.on('console', (m) => { if (m.type() === 'error') R.errors.push('console: ' + m.text()); });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    await shot(page, 't030-G4-title.png');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
    await page.waitForTimeout(1200);
    await shot(page, 't030-G2-0-prompt.png');
    await page.mouse.click(756, 436); // "Để sau"
    await page.waitForTimeout(300);
    await shot(page, 't030-G2-Q2-later-notice.png');
    R.mainActor = await page.evaluate(() => window.__VNGT_DEBUG__.getState().players.local.actorId);
    const me = R.mainActor;
    const dbg = (fn, ...a) => page.evaluate(([f, args]) => window.__VNGT_DEBUG__[f](...args), [fn, a]);
    const st = () => page.evaluate(() => window.__VNGT_DEBUG__.getState());
    const E = async (holdMs) => { await page.keyboard.down('KeyE'); await page.waitForTimeout(holdMs); await page.keyboard.up('KeyE'); };
    const fmtCmds = (cmds) => cmds.filter((c) => c.type !== 'input' || c.input.interact)
      .map((c) => `${c.tick}:${c.type}${c.durationMs !== undefined ? '(' + c.durationMs + ')' : ''}${c.input ? ':interact=' + c.input.interact : ''}`);

    // ---- C0: E đầu tiên ở góc gõ trước 20:00 -> mở bàn, KHÔNG bắt đầu W3 ----
    await dbg('setClock', 12, 30);
    await page.waitForTimeout(300);
    await dbg('teleport', me, 5, 9);
    await page.waitForTimeout(500);
    await shot(page, 't030-B0-at-corner-before-open.png');
    const recLen0 = (await dbg('getRecording')).commands.length;
    await E(120);
    await page.waitForTimeout(400);
    let s = await st();
    R.C0_openBefore20 = { w3Stage: s.knockState.w3Stage, cmds: fmtCmds((await dbg('getRecording')).commands.slice(recLen0)), bubble: s.actors[me].bubble };
    await shot(page, 't030-B0-board-opened-by-E.png');

    const playerEntries = async () => (await st()).knockState.recentWords.filter((e) => e.sender === me).map((e) => ({ w: e.words.join('|'), raw: e.rawPattern, end: !!e.sentenceEnd }));

    // ---- B1: ngắn 100, nghỉ ~200, giữ 500 -> MỘT từ "Đi" (.-) ----
    const n0 = (await playerEntries()).length;
    const recLen1 = (await dbg('getRecording')).commands.length;
    await E(100); await page.waitForTimeout(200); await E(500);
    const midAfterHold = (await playerEntries()).length - n0;
    await page.waitForTimeout(1000);
    R.B1_pause200_hold500 = { midAfterHold, words: (await playerEntries()).slice(n0), cmds: fmtCmds((await dbg('getRecording')).commands.slice(recLen1)), bubble: (await st()).actors[me].bubble };
    await page.waitForTimeout(1200);

    // ---- B2: ngắn 100, im 750, dài 400 -> hai lượt "." và "-" ----
    const n2 = (await playerEntries()).length;
    await E(100); await page.waitForTimeout(750); await E(400);
    await page.waitForTimeout(1000);
    R.B2_silence750 = (await playerEntries()).slice(n2);
    await page.waitForTimeout(1200);

    // ---- B2b: ngắn 100, im 600, ngắn 100 -> MỘT từ "Có" ----
    const n2b = (await playerEntries()).length;
    await E(100); await page.waitForTimeout(600); await E(100);
    await page.waitForTimeout(1000);
    R.B2b_silence600 = (await playerEntries()).slice(n2b);
    await page.waitForTimeout(1200);

    // ---- B3: "Có" rồi im 1600 -> " /" ----
    const n3 = (await playerEntries()).length;
    await E(100); await page.waitForTimeout(150); await E(100);
    await page.waitForTimeout(900);
    R.B3_beforeSentenceEnd = (await playerEntries()).slice(n3);
    await shot(page, 't030-B3a-word-no-slash-yet.png');
    await page.waitForTimeout(900);
    R.B3_afterSentenceEnd = (await playerEntries()).slice(n3);
    R.B3_logs = (await dbg('getLogs')).filter((l) => l.tag === 'knock').slice(-3).map((l) => l.message);
    await shot(page, 't030-B3b-sentence-slash.png');

    await ctx.close();
  }

  // ================= A: W3 lúc 20:00 (ván mới, qua H3 trước như T-024) =================
  {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    await ctx.addInitScript(hookAudio);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => R.errors.push('A pageerror: ' + e));
    page.on('console', (m) => { if (m.type() === 'error') R.errors.push('A console: ' + m.text()); });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
    await page.waitForTimeout(1200);
    await page.mouse.click(756, 436); // Để sau
    await page.waitForTimeout(300);
    const me = await page.evaluate(() => window.__VNGT_DEBUG__.getState().players.local.actorId);
    const dbg = (fn, ...a) => page.evaluate(([f, args]) => window.__VNGT_DEBUG__[f](...args), [fn, a]);
    const st = () => page.evaluate(() => window.__VNGT_DEBUG__.getState());
    const E = async (holdMs) => { await page.keyboard.down('KeyE'); await page.waitForTimeout(holdMs); await page.keyboard.up('KeyE'); };
    let s;
    await dbg('setClock', 19, 0);
    await page.waitForTimeout(1500);
    await page.mouse.click(540, 200); // a) Nhận tội
    await page.waitForFunction(() => window.__VNGT_DEBUG__.getState().h3State.winningChoice !== 'none', null, { timeout: 60000 });
    await page.waitForTimeout(4000);
    await dbg('setClock', 20, 0);
    await page.waitForTimeout(1200);
    await dbg('teleport', me, 5, 9);
    await page.waitForTimeout(800);
    R.A_boardOpenBeforeE = await page.evaluate(() => true);
    await shot(page, 't030-A0-20h-corner.png');
    const tA = await page.evaluate(() => performance.now());
    await E(120);
    await page.waitForTimeout(400);
    s = await st();
    R.A_w3Stage = s.knockState.w3Stage;
    await shot(page, 't030-A0b-20h-board-opened.png');
    await page.waitForTimeout(13000);
    R.A_part1 = summarize(await page.evaluate(() => window.__src), tA);
    R.A_part1Entries = s.knockState.recentWords.filter((e) => e.sender === 'ong_ca').slice(-2).map((e) => ({ w: e.words, raw: e.rawPattern }));
    await shot(page, 't030-A1-w3-part1-board.png');

    // E khi bàn đang mở ở góc gõ lúc W3 chờ xác nhận -> là tiếng gõ (gợi ý trên bàn nói "E ở góc gõ để nghe Ông Cả")
    const nE = (await st()).knockState.recentWords.length;
    const srcBeforeE = (await page.evaluate(() => window.__src.length));
    await E(100);
    await page.waitForTimeout(1200);
    s = await st();
    R.A_EWhileBoardOpenW3 = { newEntries: s.knockState.recentWords.slice(nE).map((e) => ({ sender: e.sender, w: e.words, raw: e.rawPattern })), w3Stage: s.knockState.w3Stage, newAudio: (await page.evaluate((n) => window.__src.slice(n).map((x) => x.dur), srcBeforeE)) };
    await page.waitForTimeout(1000);

    // Xác nhận Lính · Không · Mái bằng lệnh nút từ (như bấm nút)
    await dbg('knockQuickWord', 'Lính'); await page.waitForTimeout(2500);
    await dbg('knockQuickWord', 'Không'); await page.waitForTimeout(2500);
    await shot(page, 't030-Q3-w3-before-mai.png');
    const tC = await page.evaluate(() => performance.now());
    await dbg('knockQuickWord', 'Mái');
    await page.waitForTimeout(18000);
    s = await st();
    R.A_W3 = s.puzzlesSolved.W3;
    R.A_confirmEntries = s.knockState.recentWords.slice(-4).map((e) => ({ sender: e.sender, w: e.words, raw: e.rawPattern, gaps: e.tapGapsMs, label: e.label }));
    R.A_confirm = summarize(await page.evaluate(() => window.__src), tC);
    await shot(page, 't030-Q3-w3-solved-recent.png');
    await ctx.close();
  }

  // ================= C: G3 lỗi mic lạ + Q2 nền thông báo dài =================
  {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    await ctx.addInitScript(weirdGum);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => R.errors.push('C pageerror: ' + e));
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__VNGT_DEBUG__ && window.__VNGT_DEBUG__.isActive(), null, { timeout: 30000 });
    await page.waitForTimeout(1200);
    await page.mouse.click(480, 479); // thanh Mic
    await page.waitForTimeout(600);
    await shot(page, 't030-G3-0-consent.png');
    await page.mouse.click(326, 412); // Đồng ý & Bật Micro
    await page.waitForTimeout(1200);
    R.C_tel = await page.evaluate(() => { const t = window.__VNGT_DEBUG__.voiceTelemetry(); return t && { active: t.active, error: t.error }; });
    await shot(page, 't030-G3-Q2-unknown-error-notice.png');
    await ctx.close();
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'browser-t030-result.json'), JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
