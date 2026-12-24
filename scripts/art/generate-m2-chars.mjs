// T-054 phần 2 — ghi sheet nhân vật M2, anims-m2.json, chân dung mạ Tí và ảnh duyệt docs/preview/m2-characters.png.
// Chạy: node scripts/art/generate-m2-chars.mjs  (npm run assets gọi nối tiếp). Chỉ tạo file MỚI, không ghi đè sheet nào có từ trước.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas } from './png.mjs';
import { drawText, measure } from './font-vn.mjs';
import { buildSheet, FW, FH } from './m1-chars.mjs';
import { buildSuspectSheets, GAIT_CHECK } from './m2-suspects.mjs';
import { buildActionSheets } from './m2-actions.mjs';
import { buildNpcSheets } from './m2-npcs.mjs';
import { buildPortraitsM2, PORTRAITS_M2 } from './m2-portraits.mjs';
import { FLOOR, YARD } from './m2-props.mjs';
import { rgb, assertPalette, strip, mul, grey, shadow, tileFill, NIGHT_ENV, NIGHT_ACT } from './m2-write.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'public', 'assets');
const PREVIEW = path.join(ROOT, 'docs', 'preview');

// tên hiển thị + sheet M1 cùng người (để code biết chuyển qua lại)
const INFO = {
  suspect_m2: ['Tư Kéo', 'suspect', 'Thay hẳn spr-suspect ở bản full (cùng tên hoạt ảnh)'],
  suspect_b_m2: ['Ông Đồ Lương', 'suspect_b', 'Thay hẳn spr-suspect_b ở bản full'],
  suspect_c_m2: ['Năm Cười', 'suspect_c', 'Thay hẳn spr-suspect_c ở bản full'],
  ti_sao_m2: ['Tí Sáo', 'ti_sao', 'Hoạt ảnh kỹ năng, dùng kèm spr-ti_sao'],
  hai_lo_m2: ['Chú Hai Lò', 'hai_lo', 'Hoạt ảnh kỹ năng, dùng kèm spr-hai_lo'],
  thay_khai_m2: ['Thầy Khải', 'thay_khai', 'Hoạt ảnh kỹ năng, dùng kèm spr-thay_khai'],
  ut_ren_m2: ['Út Rèn', 'ut_ren', 'Hoạt ảnh kỹ năng, dùng kèm spr-ut_ren'],
  guard_m2: ['Lính', 'guard', 'Ngã, nằm, lục đồ; dùng kèm spr-guard'],
  cai_hua_lamp: ['Cai Hứa, đèn bão', 'cai_hua', 'Thay spr-cai_hua ở đêm 30'],
  bay_than_day: ['Bảy Thận, ngày 28–29', 'bay_than', 'Thay spr-bay_than ở bản full ban ngày'],
  bay_than_night: ['Bảy Thận, đêm 30', 'bay_than', 'Thay spr-bay_than ở đêm 30'],
  clerk: ['Thư ký', null, ''],
  marchand: ['Bác sĩ Marchand', null, ''],
  ong_ca: ['Ông Cả Sóng', null, ''],
  ma_ti: ['Mạ Tí', null, ''],
};

function main() {
  const built = { ...buildSuspectSheets(), ...buildActionSheets(), ...buildNpcSheets() };
  const json = {};
  const sheets = {};
  for (const [key, [label, pairs, note]] of Object.entries(INFO)) {
    const s = built[key];
    const sheet = strip(s.frames, s.w, s.h, key);
    assertPalette(sheet, `sprites/${key}.png`);
    sheet.save(path.join(OUT, 'sprites', `${key}.png`));
    sheets[key] = { ...s, sheet, label };
    json[key] = { texture: `spr-${key}`, file: `sprites/${key}.png`, label, pairsWith: pairs && `spr-${pairs}`, note, frameWidth: s.w, frameHeight: s.h, frames: s.frames.length, origin: [0.5, 1], anims: s.anims, ...(s.anchors ? { anchors: s.anchors } : {}) };
    for (const [n, a] of Object.entries(s.anims)) if (a.durationsMs.length !== a.end - a.start + 1) throw new Error(`${key}.${n}: ${a.durationsMs.length} thời lượng cho ${a.end - a.start + 1} khung`);
  }
  // tự kiểm nhịp bước với bảng T-044
  for (const [key, g] of Object.entries(GAIT_CHECK)) for (const dir of ['down', 'up', 'side']) {
    const a = json[key].anims[`walk_${dir}`];
    const total = a.durationsMs.reduce((x, y) => x + y, 0);
    const onset = g.taps.map((i) => a.durationsMs.slice(0, i).reduce((x, y) => x + y, 0));
    const gaps = onset.map((t, i) => (i + 1 < onset.length ? onset[i + 1] : total) - t);
    if (gaps.join() !== g.gapsMs.join()) throw new Error(`${key} walk_${dir}: nhịp ${gaps} khác bảng T-044 ${g.gapsMs}`);
    a.tapFrames = g.taps.map((i) => a.start + i); a.cycleMs = total;
  }
  fs.writeFileSync(path.join(OUT, 'sprites', 'anims-m2.json'), JSON.stringify(json, null, 2) + '\n');
  const pt = strip(buildPortraitsM2(), 48, 48, 'portraits-m2');
  assertPalette(pt, 'ui/portraits-m2.png');
  pt.save(path.join(OUT, 'ui', 'portraits-m2.png'));

  // ---------------------------------------------------------------- ảnh duyệt
  const Z = 3, ink = rgb('ink');
  const W = 1700;
  const rows = [];
  const text = (t, c = ink) => { const o = new Canvas(W, 20); drawText(o, t, 8, 1, c); return o; };
  // 1) xếp hàng cả đội hình: ngày sân / ngày sàn / đêm / xám, 1× và ×3
  const line = [];
  for (const k of ['ti_sao', 'hai_lo', 'thay_khai', 'ut_ren', 'guard']) { const f = new Canvas(FW, FH); const s = buildSheet(k).sheet; for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const p = s.get(x, y); f.set(x, y, p, p[3]); } line.push(f); }
  for (const k of ['bay_than_day', 'bay_than_night', 'cai_hua_lamp', 'suspect_m2', 'suspect_b_m2', 'suspect_c_m2', 'clerk', 'marchand', 'ong_ca', 'ma_ti']) line.push(sheets[k].frames[/suspect/.test(k) ? 2 : 0]);
  const LW = line.length * 26 + 8;
  const lineup = (tile, night, g) => {
    const env = tileFill(tile, LW, 36), act = new Canvas(LW, 36);
    line.forEach((f, i) => { const cx = 17 + i * 26; shadow(env, cx, 33); act.blit(f, cx - f.w / 2, 34 - f.h); });
    const o = new Canvas(LW, 36); o.blit(night ? mul(env, NIGHT_ENV) : env, 0, 0); o.blit(night ? mul(act, NIGHT_ACT) : act, 0, 0);
    return g ? grey(o) : o;
  };
  rows.push(text('Đội hình: Tí · Hai Lò · Khải · Út · lính · Bảy Thận ngày, đêm · Cai Hứa đèn bão · Tư Kéo · Đồ Lương · Năm Cười · thư ký · Marchand · Ông Cả · mạ Tí'));
  const L = [lineup(YARD, false), lineup(FLOOR, false), lineup(YARD, true), lineup(FLOOR, false, true), lineup(YARD, true, true)];
  const two = (a, b) => { const o = new Canvas(W, 36 * 2 + 4); o.blit(a.scaled(2), 8, 0); if (b) o.blit(b.scaled(2), 8 + LW * 2 + 12, 0); return o; };
  rows.push(two(L[0], L[1]), two(L[2], L[3]), two(L[4]));
  const one = new Canvas(W, 40); L.slice(0, 4).forEach((l, i) => one.blit(l, 8 + i * (LW + 8), 2)); rows.push(text('Cỡ thật (1×): ngày sân · ngày sàn · đêm · xám'), one);
  // 2) dáng đi: khung đặt đúng chỗ theo 40 px/s, vạch vàng = tiếng chạm đất
  rows.push(text('Dáng đi nghi phạm, vẽ theo thời gian thật ở 40 px/s (vạch đậm dưới chân = tiếng chạm đất, khớp nhịp T-044)'));
  for (const key of Object.keys(GAIT_CHECK)) {
    const s = sheets[key], a = json[key].anims;
    const o = new Canvas(560, 32, rgb('stoneLight'));
    ['walk_side', 'walk_down'].forEach((n, col2) => {
      const an = a[n]; let t = 0; const x0 = 4 + col2 * 280; const span = an.cycleMs * (key === 'suspect_b_m2' ? 2 : 1);
      const px = (ms) => Math.round((ms / span) * (key === 'suspect_b_m2' ? 256 : 248));
      const seq = []; for (let r = 0; r < span / an.cycleMs; r++) for (let i = an.start; i <= an.end; i++) seq.push(i);
      seq.forEach((i) => { o.blit(s.frames[i], x0 + px(t), 3); if (an.tapFrames.includes(i)) o.fillRect(x0 + px(t) + 5, 28, 6, 3, rgb('brick')); t += an.durationsMs[i - an.start]; });
    });
    const t2 = new Canvas(W, 32 * Z + 4); t2.blit(o.scaled(Z), 8, 0); rows.push(text(`${s.label}: ${GAIT_CHECK[key].gapsMs.join(' · ')} ms — bên trái nhìn ngang, bên phải nhìn thẳng`), t2);
  }
  // 3) từng sheet: ngày trên, đêm dưới, đánh tên hoạt ảnh
  for (const [key, s] of Object.entries(sheets)) {
    const per = Math.floor((W - 16) / Z / (s.w + 1));
    rows.push(text(`${key}.png — ${s.label}, khung ${s.w}×${s.h}, ${s.frames.length} khung`));
    for (let i0 = 0; i0 < s.frames.length; i0 += per) {
      const fs2 = s.frames.slice(i0, i0 + per), w = fs2.length * (s.w + 1);
      const act = new Canvas(w, s.h + 2); fs2.forEach((f, i) => act.blit(f, i * (s.w + 1), 1));
      const day = tileFill(YARD, w, s.h + 2); day.blit(act, 0, 0);
      const nt = mul(tileFill(YARD, w, s.h + 2), NIGHT_ENV); nt.blit(mul(act, NIGHT_ACT), 0, 0);
      const lab = new Canvas(W, 18);
      for (const [n, a] of Object.entries(s.anims)) {
        if (a.start < i0 || a.start >= i0 + per) continue;
        const room = (Math.min(a.end + 1, i0 + per) - a.start) * (s.w + 1) * Z - 4;
        let t = `${a.start} ${n}`;
        while (measure(t) > room && t.length > 2) t = t.slice(0, -1);
        drawText(lab, t, 8 + (a.start - i0) * (s.w + 1) * Z, 0, rgb('brickDark'));
      }
      const o = new Canvas(W, (s.h + 2) * Z * 2 + 4); o.blit(day.scaled(Z), 8, 0); o.blit(nt.scaled(Z), 8, (s.h + 2) * Z);
      rows.push(lab, o);
    }
  }
  rows.push(text('ui/portraits-m2.png — mạ Tí (0 lo, 1 cười)')); { const o = new Canvas(W, 48 * Z + 4); o.blit(pt.scaled(Z), 8, 0); o.blit(grey(pt).scaled(Z), 8 + pt.w * Z + 12, 0); rows.push(o); }
  const H = rows.reduce((a, r) => a + r.h, 12);
  const pv = new Canvas(W, H, rgb('paper')); let y = 6; for (const r of rows) { pv.blit(r, 0, y); y += r.h; }
  pv.save(path.join(PREVIEW, 'm2-characters.png'));
  console.log('m2 chars:', Object.entries(sheets).map(([k, s]) => `${k}(${s.frames.length})`).join(' '), `· portraits-m2 (${PORTRAITS_M2.length}) · nhịp bước khớp T-044`);
}
main();
