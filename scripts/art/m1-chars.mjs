// Character sprite data + frame builders for M1 sheets (16x24 frames, palette "Mực & Đèn dầu").
// Down views are the approved style-sample sprites. Up/side views are drawn here.
// Walk / sneak / crouch frames are derived by transforms so every sheet stays consistent.
import { Canvas, spriteToCanvas, hexToRgb } from './png.mjs';
import { CHARS } from './palette.mjs';

export const FW = 16;
export const FH = 24;
const EMPTY = '................';
export const spr = (rows, name) => spriteToCanvas(rows, CHARS, name);
export const col = (ch) => hexToRgb(CHARS[ch]);

// ------------------------------------------------------------------ data
// legTop: first row of the leg block (walk transforms move rows >= legTop).
// legX: [min,max] columns that belong to legs in down/up views (keeps props like Út's hammer still).
// side: procedural legs for side view { x: left fill column, w: fill width, P: near leg, Pd: far leg, F: ankle/foot }.
export const CHARACTERS = {
  ti_sao: {
    legTop: 20, legX: [3, 12],
    side: { x: 7, w: 2, P: 's', Pd: 'd', F: 'd' },
    down: [
      EMPTY, EMPTY, EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....kyyYYyyk....',
      '...kyyyyyyyyk...',
      '..kooooooooook..',
      '...khsssssshk...',
      '...kssksskssk...',
      '...kssssssssk...',
      '....kssddssk....',
      '....kyYyyyyk....',
      '...kggyyggggk...',
      '..ksgggyggggsk..',
      '..ksggggggggsk..',
      '..kdkggggggkdk..',
      '...kGGGGGGGGk...',
      '...kGGGkkGGGk...',
      '....ksk..ksk....',
      '....ksk..ksk....',
      '....kdk..kdk....',
      '...kkkk..kkkk...',
    ],
    up: [
      EMPTY, EMPTY, EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....kyyYYyyk....',
      '...kyyyyyyyyk...',
      '...koooooooook..',
      '...khhhhhhhhk...',
      '...khhhhhhhhk...',
      '...kshhhhhhsk...',
      '....kssssssk....',
      '....kyyyyyyk....',
      '...kggggyyggk...',
      '..ksgggggyggsk..',
      '..ksggggggggsk..',
      '..kdkggggggkdk..',
      '...kGGGGGGGGk...',
      '...kGGGkkGGGk...',
    ],
    sideRows: [
      EMPTY, EMPTY, EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....kyyYYyyk....',
      '....kyyyyyyyk...',
      '....kyooooooook.',
      '....khhsssssk...',
      '....khssssksk...',
      '....khsssssssk..',
      '.....kssssddk...',
      '.....kyyyYyk....',
      '.....kggggyk....',
      '....kggksskgk...',
      '....kggksskgk...',
      '....kggkddkgk...',
      '.....kGGGGGk....',
      '.....kGGGGGk....',
    ],
  },

  hai_lo: {
    legTop: 21, legX: [2, 13],
    side: { x: 6, w: 3, P: 'g', Pd: '2', F: 'g' },
    down: [
      EMPTY, EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....kwwwwwwk....',
      '...kwWwwwwWwk...',
      '...kWWWWWWWWk...',
      '...kdssssssdk...',
      '...kskssssksk...',
      '...ksshhhhssk...',
      '....kdssssdk....',
      '.kssskwwwwksssk.',
      'kssssWwwwwWssssk',
      'ksdskwwwwwwksdsk',
      'ksdskwwwwwwksdsk',
      'ksdskwwWWwwksdsk',
      'kddkwwwwwwwwkddk',
      '.kkkwwwwwwwwkkk.',
      '...kwwwwwwwwk...',
      '...kggggggggk...',
      '...kgggkkgggk...',
      '...kggk..kggk...',
      '..kkkkk..kkkkk..',
    ],
    up: [
      EMPTY, EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....kwwwwwwk....',
      '...kwWwwwwWwk...',
      '...kWWWwwWWWk...',
      '...kWWwWWwWWk...',
      '...kdssssssdk...',
      '...kdssssssdk...',
      '....kdssssdk....',
      '.kssskssssksssk.',
      'kssssssssssssssk',
      'ksdskssddssksdsk',
      'ksdskssddssksdsk',
      'ksdskwwwwwwksdsk',
      'kddkwwwWWwwwkddk',
      '.kkkggggggggkkk.',
      '...kggggggggk...',
      '...kggggggggk...',
    ],
    sideRows: [
      EMPTY, EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....kwwwwwwk....',
      '...kwWwwwwwwk...',
      '...kWWWWWWWWk...',
      '...kWdssssssk...',
      '....kdssskssk...',
      '....kdsshhhhk...',
      '.....kdsssdk....',
      '...kkssssswwk...',
      '..ksskssdkwwwk..',
      '..kdskssdkwwwk..',
      '..kdskssdkwwwk..',
      '..kdskssdkwwwk..',
      '...kkdddkwwwk...',
      '...kgggggwwwk...',
      '...kgggggwwwk...',
      '...kggggggggk...',
    ],
  },

  thay_khai: {
    legTop: 21, legX: [3, 12],
    side: { x: 7, w: 2, P: 'W', Pd: '5', F: 'W' },
    down: [
      EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....khhhhhhk....',
      '...khhhmmhhhk...',
      '...khsssshhhk...',
      '...kssssssssk...',
      '...kkwksskwkk...',
      '...kssssssssk...',
      '....kssddssk....',
      '.....kssssk.....',
      '....kkwwwwkk....',
      '...k222ww222k...',
      '..k2222m22222k..',
      '..k2m222222m2k..',
      '..k2m222222m2k..',
      '..k2m222222m2k..',
      '..ksk222222ksk..',
      '...kk22m222kk...',
      '....k222222k....',
      '....k2m22m2k....',
      '....kWWkkWWk....',
      '....kWk..kWk....',
      '...kkkk..kkkk...',
    ],
    up: [
      EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....khhhhhhk....',
      '...khhhhhhhhk...',
      '...khhhmhhhhk...',
      '...khhhhhhhhk...',
      '...kshhhhhhsk...',
      '....khhhhhhk....',
      '....kssssssk....',
      '.....kssssk.....',
      '....kkwwwwkk....',
      '...k22222222k...',
      '..k2222222222k..',
      '..k2m222222m2k..',
      '..k2m222222m2k..',
      '..k2m222222m2k..',
      '..ksk222222ksk..',
      '...kk222222kk...',
      '....k222m22k....',
      '....k22mm22k....',
    ],
    sideRows: [
      EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....khhhhhhk....',
      '...khhhhhhhhk...',
      '...khhhhhsssk...',
      '...khhhsssssk...',
      '...khhsskwkssk..',
      '....khssssssk...',
      '....kssssddk....',
      '.....kssssk.....',
      '.....kkwwwk.....',
      '....k2222222k...',
      '....k2k22k22k...',
      '....k2km2k22k...',
      '....k2km2k22k...',
      '....k2km2k22k...',
      '....k2kssk22k...',
      '....k22kk222k...',
      '....k2222222k...',
      '....km222222k...',
    ],
  },

  ut_ren: {
    legTop: 20, legX: [3, 12],
    side: { x: 6, w: 2, P: 'g', Pd: '2', F: 'd' },
    down: [
      EMPTY, EMPTY,
      '......kkkk......',
      '.....khhmhk.....',
      '.....khhhhk.....',
      '....kkhhhhkk....',
      '...krrrrrrrrk...',
      '...kRrrrrrrRk...',
      '...khsssssshk...',
      '...kskssssksk...',
      '...khssddsshk...',
      '....kssssskhk...',
      '...kggllllggkhk.',
      '..kgglLllLlggkk.',
      '..ksglllllllgsk.',
      '..ksklllllllksk.',
      '..kdklllLlllkdk.',
      '...kklllllllkLk.',
      '....klllllllkLk.',
      '....kgggkgggkkkk',
      '....kggk.kggkIIk',
      '....kggk.kggkiik',
      '....kddk.kddkkkk',
      '...kkkkk.kkkkk..',
    ],
    // drawn in front orientation then mirrored (braid + hammer end up on the viewer's left)
    upMirror: [
      EMPTY, EMPTY,
      '......kkkk......',
      '.....khhmhk.....',
      '.....khhhhk.....',
      '....kkhhhhkk....',
      '...krrrrrrrrk...',
      '...kRrrRRrrRk...',
      '...khhhrhhhhk...',
      '...khhhhrhhhk...',
      '...khhhhhhhhk...',
      '....kssssskhk...',
      '...kggggggggkhk.',
      '..kggglgglgggkk.',
      '..ksgggggggggsk.',
      '..kskgggggggksk.',
      '..kdkgggLgggkdk.',
      '...kkgggggggkLk.',
      '....kgggggggkLk.',
      '....kgggkgggkkkk',
    ],
    sideRows: [
      EMPTY, EMPTY,
      '.....kkkk.......',
      '....khhmhk......',
      '....khhhhk......',
      '....khhhhhhk....',
      '...krrrrrrrrk...',
      '..kRkrrrrrrRk...',
      '..kRkhhsssssk...',
      '...kkhssskssk...',
      '....khssssddk...',
      '....khkssssk....',
      '...khkgglllk....',
      '...khkglLllLk...',
      '....kgksskllk...',
      '....kgksskllk...',
      '....kgkddkllk...',
      '....kgkkLkllk...',
      '....kgkIIIklk...',
      '....kgkiiikgk...',
      '......kkkkk.....',
    ],
  },

  guard: {
    legTop: 20, legX: [3, 12],
    side: { x: 7, w: 2, P: 'K', Pd: '8', F: 'K' },
    down: [
      EMPTY,
      '......kYYk......',
      '....kk2222kk....',
      '..kk22mmmm22kk..',
      'k22222222222222k',
      '.kkkkkkkkkkkkkk.',
      '...kddddddddk...',
      '...kskssssksk...',
      '...kssssssssk...',
      '....kssddssk....',
      '...kkqqqqqqkk...',
      '..kqqqqKKqqqqk..',
      '..kqKqqqqqqKqk..',
      '..kqKqqqqqqKqk..',
      '..kbbbbbbbbbbk..',
      '..kqkbbbbbbkqk..',
      '..kskqqqqqqksk..',
      '...kkqqqqqqkk...',
      '....kqqqqqqk....',
      '....kqqkkqqk....',
      '....kKKkkKKk....',
      '....kKKkkKKk....',
      '....kKKkkKKk....',
      '...kkkk..kkkk...',
    ],
    up: [
      EMPTY,
      '......kYYk......',
      '....kk2222kk....',
      '..kk22mmmm22kk..',
      'k22222222222222k',
      '.kkkkkkkkkkkkkk.',
      '...k22222222k...',
      '...k22222222k...',
      '...kd222222dk...',
      '....kssssssk....',
      '...kkqqqqqqkk...',
      '..kqqqqqqqqqqk..',
      '..kqKqqqqqqKqk..',
      '..kqKqqqqqqKqk..',
      '..kbbbbbbbbbbk..',
      '..kqkbbbbbbkqk..',
      '..kskqqbbqqksk..',
      '...kkqqbbqqkk...',
      '....kqqqqqqk....',
      '....kqqkkqqk....',
    ],
    sideRows: [
      EMPTY,
      '.......kYYk.....',
      '.....kk2222kk...',
      '...kk22mmmm22kk.',
      '.k22222222222222',
      '..kkkkkkkkkkkkk.',
      '...k22ddddddk...',
      '...k22ssskssk...',
      '...k2ssssssssk..',
      '....kssssddk....',
      '....kkqqqqqk....',
      '...kqqkqqkqqk...',
      '...kqqkKqkqqk...',
      '...kqqkKqkqqk...',
      '...kbbkqqkbbk...',
      '...kbbksskbbk...',
      '...kqqkkkkqqk...',
      '....kqqqqqqk....',
      '....kqqqqqqk....',
      '....kqqqqqqk....',
    ],
  },

  // M1 suspect = Tư Kéo (phu kéo xe): gầy cao, khăn vắt vai, quần xắn ống — archetype (a) in art-style 6.1.
  suspect: {
    legTop: 18, legX: [3, 12],
    side: { x: 7, w: 1, P: 's', Pd: 'd', F: 'd' },
    down: [
      EMPTY, EMPTY,
      '................',
      '.....kkkkkk.....',
      '....k222222k....',
      '...k22222222k...',
      '...k2ssssss2k...',
      '...kskssssksk...',
      '...kssssssssk...',
      '....kdsddsdk....',
      '.....kssssk.....',
      '...k76ggggggk...',
      '..ks76ggggggsk..',
      '..ks76ggggggsk..',
      '..ks67ggggggsk..',
      '..kd66ggggggdk..',
      '...kk6ggggggk...',
      '....kggggggk....',
      '....kggkkggk....',
      '....kGk..kGk....',
      '....ksk..ksk....',
      '....ksk..ksk....',
      '....kdk..kdk....',
      '...kkkk..kkkk...',
    ],
    up: [
      EMPTY, EMPTY,
      '................',
      '.....kkkkkk.....',
      '....k222222k....',
      '...k22222222k...',
      '...k22222222k...',
      '...ks222222sk...',
      '...kd222222dk...',
      '....kssssssk....',
      '.....kssssk.....',
      '...kggggggg67k..',
      '..ksggggggg67k..',
      '..ksgggggggg6k..',
      '..ksggggggggsk..',
      '..kdggggggggdk..',
      '...kkggggggkk...',
      '....kggggggk....',
    ],
    sideRows: [
      EMPTY, EMPTY,
      '................',
      '.....kkkkk......',
      '....k22222k.....',
      '...k2222222k....',
      '...k222sssssk...',
      '...k22ssskssk...',
      '...k2sssssssk...',
      '....kssssddk....',
      '.....kssssk.....',
      '....k77gggk.....',
      '....k6kssk6k....',
      '....k6kssk6k....',
      '....kgkssk6k....',
      '....kgkddkgk....',
      '.....kggggk.....',
      '.....kggggk.....',
    ],
  },
};

// ------------------------------------------------------------------ canvas helpers
export function clone(c) { const o = new Canvas(c.w, c.h); o.data.set(c.data); return o; }
export function mirror(c) {
  const o = new Canvas(c.w, c.h);
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    const p = c.get(x, y); if (p[3]) o.set(c.w - 1 - x, y, p);
  }
  return o;
}
export function clearRect(c, x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (c.inside(x, y)) c.set(x, y, [0, 0, 0], 0);
}
export function copyRegion(dst, src, sx0, sy0, w, h, dx, dy) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!src.inside(sx0 + x, sy0 + y)) continue;
    const p = src.get(sx0 + x, sy0 + y);
    if (p[3]) dst.set(dx + x, dy + y, p);
  }
}

// Upper body (rows < legTop) moved by dy, legs untouched. dy<0 = bob up (hip row is stretched to close the gap).
export function shiftUpper(base, legTop, dy) {
  const o = new Canvas(FW, FH);
  copyRegion(o, base, 0, legTop, FW, FH - legTop, 0, legTop); // legs
  if (dy < 0) copyRegion(o, base, 0, legTop - 1, FW, 1, 0, legTop - 1); // keep hip row under the lifted torso
  copyRegion(o, base, 0, 0, FW, legTop, 0, dy);
  return o;
}

// Lift one leg (down/up views): leg pixels of that half move up 1 px, foot row clears.
export function liftLeg(c, legTop, side, legX) {
  const o = clone(c);
  const [x0, x1] = side === 'L' ? [legX[0], 7] : [8, legX[1]];
  for (let y = legTop; y < FH; y++) for (let x = x0; x <= x1; x++) {
    const below = y + 1 < FH ? c.get(x, y + 1) : [0, 0, 0, 0];
    if (below[3]) o.set(x, y, below); else if (y > legTop) o.set(x, y, [0, 0, 0], 0);
  }
  return o;
}

// Crouch by n px: torso lowered n, leg block loses its top n rows and spreads 1 px outward (knees bent).
export function crouch(base, legTop, n, legX) {
  const o = new Canvas(FW, FH);
  const legRows = FH - legTop;
  const keep = Math.max(1, legRows - n);
  for (let i = 0; i < keep; i++) {
    const sy = FH - keep + i, dy = FH - keep + i;
    for (let x = 0; x < FW; x++) {
      const p = base.get(x, sy); if (!p[3]) continue;
      let dx = x;
      if (x >= legX[0] && x <= legX[1]) dx = x < 8 ? x - 1 : x + 1;
      o.set(dx, dy, p);
    }
  }
  copyRegion(o, base, 0, 0, FW, legTop, 0, n);
  // close the inner gap between the spread legs on the first leg row with ink (crotch line)
  return o;
}

// Side-view procedural legs. off: horizontal offset of the foot (+ forward).
export function drawSideLeg(c, legTop, s, off, fill, lift = 0) {
  const L = FH - legTop - lift;
  const ink = col('k');
  for (let i = 0; i < L; i++) {
    const y = legTop + i;
    const dx = L > 1 ? Math.round((off * i) / (L - 1)) : 0;
    const x0 = s.x + dx;
    if (i < L - 1) {
      c.set(x0 - 1, y, ink);
      for (let k = 0; k < s.w; k++) c.set(x0 + k, y, col(i === L - 2 ? s.F : fill));
      c.set(x0 + s.w, y, ink);
    } else {
      for (let k = -1; k <= s.w + 1; k++) c.set(x0 + k, y, ink); // sole, toe points forward (right)
    }
  }
}
export function sideFrame(upper, ch, near, far, bob = 0, liftFar = 0) {
  const c = new Canvas(FW, FH);
  drawSideLeg(c, ch.legTop, ch.side, far, ch.side.Pd, liftFar);
  drawSideLeg(c, ch.legTop, ch.side, near, ch.side.P);
  const u = new Canvas(FW, FH);
  copyRegion(u, upper, 0, 0, FW, FH, 0, 0);
  // torso + overlay rows (e.g. Út's hammer) drawn above the legs
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const p = u.get(x, y); if (!p[3]) continue;
    const ty = y < ch.legTop ? y + bob : y;
    c.set(x, ty, p);
  }
  if (bob < 0) copyRegion(c, u, 0, ch.legTop - 1, FW, 1, 0, ch.legTop - 1);
  return c;
}

export function pad24(rows) { const r = [...rows]; while (r.length < FH) r.push(EMPTY); return r; }

// ------------------------------------------------------------------ per-direction frame sets
export function walkSet(base, legTop, legX) {
  // 4 frames: contact (L lifted) · pass (bob up) · contact (R lifted) · pass (bob up)
  return [
    liftLeg(base, legTop, 'L', legX),
    shiftUpper(base, legTop, -1),
    liftLeg(base, legTop, 'R', legX),
    shiftUpper(base, legTop, -1),
  ];
}
export function idleSet(base, legTop) {
  // breathe: torso sinks 1 px on frame 2
  return [base, shiftUpper(base, legTop, 1)];
}
export function sneakSet(base, legTop, legX) {
  const low = crouch(base, legTop, 1, legX);
  return [liftLeg(low, legTop + 1, 'L', legX.map((v, i) => v + (i ? 1 : -1))), liftLeg(low, legTop + 1, 'R', legX.map((v, i) => v + (i ? 1 : -1)))];
}

export function buildDirectionsSpec(ch, key) {
  const down = spr(ch.down, `${key}.down`);
  let up;
  if (ch.upMirror) {
    const u = spr(pad24(ch.upMirror), `${key}.upMirror`);
    copyRegion(u, down, 0, ch.legTop, FW, FH - ch.legTop, 0, ch.legTop);
    up = mirror(u);
  } else {
    up = spr(pad24(ch.up), `${key}.up`);
    // legs from the down view (columns of the leg block only)
    copyRegion(up, down, ch.legX[0], ch.legTop, ch.legX[1] - ch.legX[0] + 1, FH - ch.legTop, ch.legX[0], ch.legTop);
  }
  const sideUpper = spr(pad24(ch.sideRows), `${key}.side`);
  const s = (near, far, bob, lift) => sideFrame(sideUpper, ch, near, far, bob, lift);
  const sideIdle = [s(0, 0, 0), s(0, 0, 1)];
  const sideWalk = [s(3, -3, 0), s(0, 0, -1, 1), s(-3, 3, 0), s(0, 0, -1, 1)];
  const sideSneak = [crouchSide(s(1, -1, 0), ch), crouchSide(s(-1, 1, 0), ch)];
  return { ch, down, up, sideUpper, sideIdle, sideWalk, sideSneak, sideFrame: s };
}
export function buildDirections(key) {
  return buildDirectionsSpec(CHARACTERS[key], key);
}
function crouchSide(frame, ch) {
  // lower everything above the legs by 1 and drop the top leg row
  const o = new Canvas(FW, FH);
  copyRegion(o, frame, 0, ch.legTop + 1, FW, FH - ch.legTop - 1, 0, ch.legTop + 1);
  copyRegion(o, frame, 0, 0, FW, ch.legTop, 0, 1);
  return o;
}

// Row-override helper for hand-drawn action frames.
export function override(baseRows, rows) {
  const r = [...baseRows];
  for (const [i, s] of Object.entries(rows)) r[+i] = s;
  return r;
}

// ------------------------------------------------------------------ extra animations
const SKILLS = {
  // Tí "chui" (cúi người chui ô thoáng), side view: chuẩn bị → cúi → giữ thấp
  ti_sao: (d) => {
    const { ch } = d;
    const f0 = d.sideFrame(0, 0, 1);
    const f1 = crouchN(d.sideFrame(1, -1, 0), ch, 2);
    const f2 = crouchN(d.sideFrame(2, -2, 0), ch, 3);
    return [f0, f1, f2];
  },
  // Hai Lò "đẩy" (đẩy thùng sang phải), side view: lùi người → đẩy → giữ
  hai_lo: (d) => {
    const { ch } = d;
    const push = spr(pad24(override(ch.sideRows, {
      13: '..ksskssssskwkk.',
      14: '..kdskkkkkkkkssk',
      15: '..kdsksssssssddk',
      16: '..kdskkkkkkkkkk.',
      17: '...kkwwwwwwwk...',
      18: '...kgggggwwwk...',
    })), 'hai_lo.push');
    const back = shiftX(d.sideFrame(0, 0, 1), -1, ch.legTop);
    const f1 = sideFrameFrom(push, ch, 2, -2, 0);
    const f2 = sideFrameFrom(push, ch, 3, -3, 1);
    return [back, f1, f2];
  },
  // Út "dũa" (dũa song sắt), down view: giơ dũa → kéo trái → kéo phải (lặp 1–2)
  ut_ren: (d) => {
    const { ch } = d;
    const raise = spr(override(ch.down, {
      12: '...kggllllggkhk.',
      13: '..kgkkLllkkggkk.',
      14: '..kgkssllssgksk.',
      15: '..kgkIIIIIIkkdk.',
      16: '..kdklllLlllkkk.',
    }), 'ut.raise');
    const left = spr(override(ch.down, {
      13: '..kgglLllLlggkk.',
      14: '.kkksslllssgksk.',
      15: 'kIIIIIIkllllkdk.',
      16: '.kkkkkkklLlllkk.',
    }), 'ut.left');
    const right = spr(override(ch.down, {
      13: '..kgglLllLlggkk.',
      14: '..ksgsslllsskkk.',
      15: '..kdkllkIIIIIIIk',
      16: '..kdklllLkkkkkkk',
    }), 'ut.right');
    return [raise, left, right];
  },
};
function crouchN(frame, ch, n) {
  const o = new Canvas(FW, FH);
  copyRegion(o, frame, 0, ch.legTop + n, FW, FH - ch.legTop - n, 0, ch.legTop + n);
  copyRegion(o, frame, 0, 0, FW, ch.legTop, 0, n);
  return o;
}
function shiftX(frame, dx, legTop) {
  const o = new Canvas(FW, FH);
  copyRegion(o, frame, 0, legTop, FW, FH - legTop, 0, legTop);
  copyRegion(o, frame, 0, 0, FW, legTop, dx, 0);
  return o;
}
function sideFrameFrom(upper, ch, near, far, lean) {
  const c = sideFrame(upper, ch, near, far, 0);
  return lean ? shiftX(c, lean, ch.legTop) : c;
}

// Guard reactions (down view): "?" quay đầu nhìn quanh (2) · "!" giật mình: khung chuẩn bị + bật lên (2)
function guardReactions(d) {
  const { ch, down } = d;
  const glance = (dx, eyes) => {
    const f = spr(override(CHARACTERS.guard.down, { 7: eyes }), 'guard.glance');
    const o = new Canvas(FW, FH);
    copyRegion(o, f, 0, 10, FW, FH - 10, 0, 10);
    copyRegion(o, f, 0, 0, FW, 10, dx, 0);
    return o;
  };
  const q0 = glance(-1, '...kksssskssk...');
  const q1 = glance(1, '...kssksssskk...');
  const startle0 = crouch(down, ch.legTop, 1, ch.legX); // anticipation
  const startle1 = spr(override(CHARACTERS.guard.down, {
    7: '...kskssssksk...',
    9: '....ksskkssk....',
    10: '.kk.kqqqqqqk.kk.',
    11: 'ksskqqqKKqqqkssk',
    12: 'kdkqKqqqqqqKqkdk',
    13: '.kkqKqqqqqqKqkk.',
    15: '..kbbbbbbbbbbk..',
    16: '...kqqqqqqqqk...',
  }), 'guard.startle');
  return [q0, q1, startle0, shiftUpper(startle1, ch.legTop, -1)];
}

// Suspect "nghiêng tai" (2 khung, đều nhau): đầu nghiêng + tay khum sau tai
function suspectEar(d) {
  const { ch } = d;
  const tilt = (extra) => spr(override(ch.down, {
    3: '......kkkkkk....',
    4: '.....k222222k...',
    5: '....k22222222k..',
    6: '....k2ssssss2k..',
    7: '....kskssssksk..',
    8: '....kssssssssk..',
    9: '.....kdsddsdk...',
    ...extra,
  }), 'suspect.ear');
  const a = tilt({ 6: '....k2ssssss2kk.', 7: '....ksksssskskdk', 8: '....kssssssssksk', 12: '..ks76gggggggsk.', 13: '..ks76ggggggskk.', 14: '..ks67ggggggk...' });
  const b = tilt({ 6: '....k2ssssss2kk.', 7: '....ksksssskskdk', 8: '....kssssssssksk', 12: '..ks76gggggggsk.', 13: '..ks76ggggggskk.', 14: '..ks67ggggggk...', 10: '......kssssk....' });
  return [a, b];
}

// ------------------------------------------------------------------ sheet layout
// Frame order is shared so code can compute indices; see docs/ASSETS.md.
export const LAYOUT_BASE = [
  ['idle_down', 2], ['walk_down', 4],
  ['idle_up', 2], ['walk_up', 4],
  ['idle_side', 2], ['walk_side', 4],
];
export const LAYOUT_EXTRA = {
  ti_sao: [['sneak_down', 2], ['sneak_up', 2], ['sneak_side', 2], ['skill_side', 3]],
  hai_lo: [['sneak_down', 2], ['sneak_up', 2], ['sneak_side', 2], ['skill_side', 3]],
  ut_ren: [['sneak_down', 2], ['sneak_up', 2], ['sneak_side', 2], ['skill_down', 3]],
  thay_khai: [],
  guard: [['alert_q', 2], ['alert_x', 2]],
  suspect: [['listen', 2]],
};

export function buildSheet(key) {
  const d = buildDirections(key);
  const { ch } = d;
  const frames = [
    ...idleSet(d.down, ch.legTop), ...walkSet(d.down, ch.legTop, ch.legX),
    ...idleSet(d.up, ch.legTop), ...walkSet(d.up, ch.legTop, ch.legX),
    ...d.sideIdle, ...d.sideWalk,
  ];
  for (const [name] of LAYOUT_EXTRA[key]) {
    if (name === 'sneak_down') frames.push(...sneakSet(d.down, ch.legTop, ch.legX));
    else if (name === 'sneak_up') frames.push(...sneakSet(d.up, ch.legTop, ch.legX));
    else if (name === 'sneak_side') frames.push(...d.sideSneak);
    else if (name.startsWith('skill')) frames.push(...SKILLS[key](d));
    else if (name === 'alert_q') frames.push(...guardReactions(d));
    else if (name === 'listen') frames.push(...suspectEar(d));
  }
  const sheet = new Canvas(FW * frames.length, FH);
  frames.forEach((f, i) => sheet.blit(f, i * FW, 0));
  // animation index map
  const anims = {};
  let i = 0;
  for (const [name, n] of [...LAYOUT_BASE, ...LAYOUT_EXTRA[key]]) {
    anims[name] = { start: i, end: i + n - 1 };
    i += n;
  }
  if (frames.length !== i) throw new Error(`${key}: ${frames.length} frames vs layout ${i}`);
  return { sheet, anims, frames: frames.length };
}
