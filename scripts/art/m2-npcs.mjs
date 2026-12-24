// T-054 #2, #7 — NPC M2: thư ký, bác sĩ Marchand, Ông Cả Sóng, mạ Tí, Bảy Thận ban đêm, Cai Hứa cầm đèn bão.
// Khung 24×32, gốc neo giữa đáy. Bố cục A (idle/walk ba hướng, 18 khung) giống mọi sheet M1, rồi tới hoạt ảnh riêng.
import { LAYOUT_BASE, idleSet, walkSet, buildDirectionsSpec, crouch, shiftUpper } from './m1-chars.mjs';
import { Canvas, AW, AH, OX, OY, FW, FH, col, clone, warp, limb, stamp, ALL_CHARS, copyRegion, override, spr } from './m2-puppet.mjs';
import { act, off, px, sheet } from './m2-actions.mjs';

const E = '................';
/** Tâm vật sáng trong khung (đốm nhang, tim đèn): code vẽ lại TRÊN lớp tối. Khóa = canvas của khung. */
const LIGHT = new Map();
const anchorsOf = (sheet, name) => { sheet.anchors = { [name]: sheet.frames.map((f) => LIGHT.get(f) || null) }; return sheet; };

// ------------------------------------------------------------------ dữ liệu
const NPC = {
  // Thư ký: khăn đóng đen vành rộng, áo dài nâu, bao tay trắng, ria mỏng. Khăn rộng hơn đầu = hình bóng riêng.
  clerk: {
    legTop: 21, legX: [3, 12],
    side: { x: 7, w: 2, P: 'W', Pd: '5', F: '2' },
    down: [
      E, E,
      '...kkkkkkkkkk...',
      '..k2m22m22m22k..',
      '..km22m22m22mk..',
      '...kkkkkkkkkk...',
      '...kdssssssdk...',
      '...kskssssksk...',
      '...kssssssssk...',
      '....k22ss22k....',
      '.....kssssk.....',
      '....kk7WW7kk....',
      '...kllLLlLllk...',
      '..kLllllLllllk..',
      '..klklllLllklk..',
      '..klklllLllklk..',
      '..kwkllllLlkwk..',
      '..kskllllllksk..',
      '...kkllllllkk...',
      '....kllllllk....',
      '....kl8ll8lk....',
      '....kWWkkWWk....',
      '....kWk..kWk....',
      '...kkkk..kkkk...',
    ],
    up: [
      E, E,
      '...kkkkkkkkkk...',
      '..k22m22m22m2k..',
      '..k2m22m22m22k..',
      '...kkkkkkkkkk...',
      '...khhhhhhhhk...',
      '...khhhhhhhhk...',
      '...kshhhhhhsk...',
      '....kssssssk....',
      '.....kssssk.....',
      '....kk7777kk....',
      '...kllllllllk...',
      '..kLllllllllLk..',
      '..klkllllllklk..',
      '..klkllllllklk..',
      '..kwkllllllkwk..',
      '..kskllllllksk..',
      '...kkllllllkk...',
      '....kllllllk....',
      '....kll88llk....',
    ],
    sideRows: [
      E, E,
      '...kkkkkkkkkk...',
      '..k2m22m22m22k..',
      '..km22m22m22mk..',
      '...kkkkkkkkkk...',
      '...khhhsssssk...',
      '...khhssskssk...',
      '...khhsssssssk..',
      '....kssss22dk...',
      '.....kssssk.....',
      '.....k77WWk.....',
      '....klllllLk....',
      '....klkllkllk...',
      '....klkLlkllk...',
      '....klkLlkllk...',
      '....klkwwkllk...',
      '....klksskllk...',
      '....kllkkLllk...',
      '....kllllLllk...',
      '....k8llllllk...',
    ],
  },
  // Bác sĩ Marchand: mũ cát trắng hình vòm, áo vest trắng, cà vạt tối, ria nâu nhạt, túi da.
  marchand: {
    legTop: 20, legX: [3, 12],
    side: { x: 7, w: 2, P: 'W', Pd: '5', F: 'l' },
    down: [
      E,
      '.....kkkkkk.....',
      '....k777777k....',
      '...k77777777k...',
      '...k7W7777W7k...',
      '.kkk66666666kkk.',
      '.k777777777777k.',
      '..kkkkkkkkkkkk..',
      '...kSkSSSSkSk...',
      '...kSSSSSSSSk...',
      '....kLLLLLLk....',
      '....kkSddSkk....',
      '...k77W22W77k...',
      '..k7777227777k..',
      '..k7k772777k7k..',
      '..k7k777777k7k..',
      '..kWk777777kWk..',
      '..kSk7W77W7kSk..',
      '...kk777777kk...',
      '....kW7777Wk....',
      '....k77kk77k....',
      '....kWWkkWWk....',
      '....kWWkkWWk....',
      '...kkkk..kkkk...',
    ],
    up: [
      E,
      '.....kkkkkk.....',
      '....k777777k....',
      '...k77777777k...',
      '...k77777777k...',
      '.kkk66666666kkk.',
      '.k777777777777k.',
      '..kkkkkkkkkkkk..',
      '...klLLLLLLlk...',
      '...kSlLLLLlSk...',
      '....kSSSSSSk....',
      '....kk7777kk....',
      '...k77777777k...',
      '..k7777777777k..',
      '..k7k777W77k7k..',
      '..k7k777W77k7k..',
      '..kWk777W77kWk..',
      '..kSk777W77kSk..',
      '...kk777W77kk...',
      '....kW7777Wk....',
    ],
    sideRows: [
      E,
      '.....kkkkkk.....',
      '....k777777k....',
      '...k77777777k...',
      '...k77777777k...',
      '..k6666666666k..',
      '.k7777777777777k',
      '..kkkkkkkkkkkkk.',
      '...kLLSSSkSSk...',
      '...kLSSSSSSSSk..',
      '....kSSSSLLLk...',
      '.....kSSSSSk....',
      '....k7777W2k....',
      '....k7k77k77k...',
      '....k7kW7k77k...',
      '....k7kW7k77k...',
      '....k7kWWk77k...',
      '....k7kSSk77k...',
      '....k77kk777k...',
      '....kW77777Wk...',
    ],
  },
  // Ông Cả Sóng: tóc bạc búi củ hành, râu bạc, mắt nhắm (mắt kém), áo tù rộng, chân trần.
  ong_ca: {
    legTop: 20, legX: [3, 12],
    side: { x: 7, w: 2, P: 's', Pd: 'd', F: 'd' },
    down: [
      E, E,
      '......kkkk......',
      '.....k77W7k.....',
      '....kk7W77kk....',
      '...k77777777k...',
      '...k7W7777W7k...',
      '...kWssssssWk...',
      '...kskksskksk...',
      '...kssssssssk...',
      '....k77dd77k....',
      '....k777777k....',
      '...kgg7777ggk...',
      '..ksggg77gggsk..',
      '..ksgggWggggsk..',
      '..ksggggggGgsk..',
      '..kdkgGggggkdk..',
      '...kggggggggk...',
      '...kggggggggk...',
      '....kggkkggk....',
      '....ksk..ksk....',
      '....ksk..ksk....',
      '....kdk..kdk....',
      '...kkkk..kkkk...',
    ],
    up: [
      E, E,
      '......kkkk......',
      '.....k7WW7k.....',
      '....kkW77Wkk....',
      '...k77W77W77k...',
      '...k7W7777W7k...',
      '...k77W77W77k...',
      '...ks777777sk...',
      '...kds7777sdk...',
      '....kssssssk....',
      '....kkssssgk....',
      '...kggggggggk...',
      '..ksggggggggsk..',
      '..ksggGggggGsk..',
      '..ksgggggGggsk..',
      '..kdkggggggkdk..',
      '...kggggggggk...',
      '...kggggggggk...',
      '....kggkkggk....',
    ],
    sideRows: [
      E, E,
      '.....kkk........',
      '....k7W7k.......',
      '....kk7kkkk.....',
      '...k77W7777k....',
      '...k7W777777k...',
      '...k77W7ssssk...',
      '...k7W7skkssk...',
      '...kW7ssssssdk..',
      '....kkss7777k...',
      '.....kkg777k....',
      '....kgggg77k....',
      '....kgkssk7gk...',
      '....kgkssk7gk...',
      '....kgkssgggk...',
      '....kgkddkggk...',
      '....kggkkgggk...',
      '....kgggggggk...',
      '.....kgggggk....',
    ],
  },
  // Mạ Tí: tóc rẽ giữa búi sau gáy, khăn cổ vàng nghệ bạc (cùng mảnh vải với khăn của Tí), áo cánh nâu, quần đen,
  // nón lá đeo sau lưng (mạ vừa dọn hàng ở chợ về). Vành nón ló hai bên vai = hình bóng riêng.
  ma_ti: {
    legTop: 20, legX: [3, 12],
    side: { x: 7, w: 2, P: '2', Pd: 'k', F: 'd' },
    down: [
      E, E, E,
      '.....kkkkkk.....',
      '....khhmhhhk....',
      '...khhhhshhhk...',
      '...khhsssshhk...',
      '...khsssssshk...',
      '...kskssssksk...',
      '...kssssssssk...',
      '....kssddssk....',
      '..kkooooooookk..',
      '.k7kooyoooook7k.',
      '.kkkkloooolkkkk.',
      '..klkllLlollklk.'.slice(0, 15) + '.',
      '..klklllLllklk..',
      '..kskllllllksk..',
      '...kkllllllkk...',
      '...kllllllllk...',
      '....k222222k....',
      '....k22kk22k....',
      '....k22kk22k....',
      '....kdk..kdk....',
      '...kkkk..kkkk...',
    ],
    up: [
      E, E, E,
      '.....kkkkkk.....',
      '....khhmmhhk....',
      '...khhhmmhhhk...',
      '...khhhhhhhhk...',
      '...khhhhhhhhk...',
      '...kshhhhhhsk...',
      '....kkhmmhkk....',
      '....kohhhhok....',
      '....kkkkkkkk....',
      '..kk7W7777W7kk..',
      '..k7W77WW77W7k..',
      '.k7W77W77W77W7k.',
      '.k7W7W7LL7W7W7k.',
      '.k7W77W77W77W7k.',
      '..k7W77WW77W7k..',
      '..kk7W7777W7kk..',
      '...kkkkkkkkkk...',
    ],
    sideRows: [
      E, E, E,
      '.....kkkkkk.....',
      '....khhmhhhk....',
      '...khhhhhhssk...',
      '...khhhhhsssk...',
      '..kkhhhhsskssk..'.slice(0, 16),
      '..khmkhhsssssk..',
      '..khhkhssssssk..',
      '...kkkksssddk...',
      '..kk7koooyok....',
      '.k7W7kooyolk....',
      'kL7W7kllLllk....',
      '.k7W7kllllllk...',
      '..k7Wkllllllk...',
      '...kkkllllllk...',
      '....klllllllk...',
      '....klllllllk...',
      '.....k22222k....',
    ],
  },
  // Bảy Thận ban ngày (28–29): lính gầy, mặt cúi, áo tơi cuộn tròn đeo chéo sau lưng (đêm 30 anh mặc chính cái áo đó).
  bay_than_day: {
    legTop: 20, legX: [3, 12],
    side: { x: 6, w: 2, P: 'K', Pd: '8', F: 'K' },
    down: [
      E, E,
      '......kYYk......',
      '....kk2222kk....',
      '..kk22mmmm22kk..',
      'k22222222222222k',
      '.kkkkkkkkkkkkkk.',
      '....kddddddk....',
      '....kskssksk....',
      '....kssddsskkkk.',
      '....kqqqqqqkkLok',
      '...kqqKqqKLqkoLk',
      '...kqkqqqLkqkLok',
      '...kqkqqLqkqkoLk',
      '...kqkbbbbkqkkk.',
      '...kqkb66bkqk...',
      '...kskqqqqksk...',
      '....kqqqqqqk....',
      '....kqqqqqqk....',
      '....kqqkkqqk....',
      '....kKKkkKKk....',
      '....kKKkkKKk....',
      '....kKKkkKKk....',
      '...kkkk..kkkk...',
    ],
    up: [
      E, E,
      '......kYYk......',
      '....kk2222kk....',
      '..kk22mmmm22kk..',
      'k22222222222222k',
      '.kkkkkkkkkkkkkk.',
      '....k222222k....',
      '....kd2222dk....',
      '....kssssssk....',
      '.kkkkqqqqqqkkkk.',
      'kLoLkkkkkkkkLoLk',
      'koLolLoLoLolLoLk',
      'kLoLlLLoLLolLLok',
      '.kkkkkkkkkkkkkk.',
      '...kqkbbbbkqk...',
      '...kskbbbbksk...',
      '....kqqbbqqk....',
      '....kqqqqqqk....',
      '....kqqkkqqk....',
    ],
    sideRows: [
      E, E,
      '.......kYYk.....',
      '.....kk2222kk...',
      '...kk22mmmm22kk.',
      '.k22222222222222',
      '..kkkkkkkkkkkkk.',
      '....k2dddddk....',
      '....k2sssksk....',
      '....k2ssssdsk...',
      '..kkkkqqqqkk....',
      '.kLokLqqqqqk....',
      '.koLkqLkqqqk....',
      '.kLokqkLkqqk....',
      '.koLkqkbbbbk....',
      '..kkkqkb66bk....',
      '....kskkqqqk....',
      '....kkqqqqqk....',
      '.....kqqqqk.....',
      '.....kqqqqk.....',
    ],
  },
  // Bảy Thận đêm 30: áo tơi lá chống gió lạch, mặt cúi. Vẫn nón dấu + khố xanh → vẫn đọc ra "lính".
  bay_than_night: {
    legTop: 20, legX: [3, 12],
    side: { x: 7, w: 2, P: 'K', Pd: '8', F: 'K' },
    down: [
      E, E,
      '......kYYk......',
      '....kk2222kk....',
      '..kk22mmmm22kk..',
      'k22222222222222k',
      '.kkkkkkkkkkkkkk.',
      '....kddddddk....',
      '....kskssksk....',
      '...kkssddsskk...',
      '..kLokkkkkkoLk..',
      '..kLoLkqqkLoLk..',
      '.kLoLkqqqqkLoLk.',
      '.kLLokqqqqkoLLk.',
      '.koLlkbbbbklLok.',
      '.kLolkb66bkloLk.',
      '.koLokqqqqkoLok.',
      '.klokkqqqqkkolk.',
      '..kk.kqqqqk.kk..',
      '....kqqkkqqk....',
      '....kKKkkKKk....',
      '....kKKkkKKk....',
      '....kKKkkKKk....',
      '...kkkk..kkkk...',
    ],
    up: [
      E, E,
      '......kYYk......',
      '....kk2222kk....',
      '..kk22mmmm22kk..',
      'k22222222222222k',
      '.kkkkkkkkkkkkkk.',
      '....k222222k....',
      '....kd2222dk....',
      '...kkkkkkkkkk...',
      '..kLoLLoLLoLLk..',
      '..kLLoLLoLLoLk..',
      '.koLLoLLoLLoLLk.',
      '.kLoLLoLLoLLoLk.',
      '.kllllllllllllk.',
      '.kLoLoLLoLoLLok.',
      '.koLLoLoLLoLoLk.',
      '.klolLolLolLolk.',
      '..kkokkokkokkk..',
      '....kqqkkqqk....',
    ],
    sideRows: [
      E, E,
      '.......kYYk.....',
      '.....kk2222kk...',
      '...kk22mmmm22kk.',
      '.k22222222222222',
      '..kkkkkkkkkkkkk.',
      '....k2dddddk....',
      '....k2sssksk....',
      '....kkssssdsk...',
      '...kLokkkkkk....',
      '..kLLoLLoLqk....',
      '..kLoLLoLLqqk...',
      '.koLLoLLoLqqk...',
      '.kLoLLoLLobbk...',
      '.kllllllll6bk...',
      '.kLoLLoLoLqqk...',
      '.koLoLLoLlqqk...',
      '..kkokkokkqqk...',
      '.....kqqqqk.....',
    ],
  },
};
for (const [k, v] of Object.entries(NPC)) for (const part of ['down', 'up', 'sideRows']) v[part].forEach((r, i) => { if (r.length !== 16) throw new Error(`${k}.${part}[${i}] dài ${r.length}: "${r}"`); });

// Cai Hứa bỏ tay phải (bên trái người xem) để vẽ tay cầm đèn chìa ra
const CH = ALL_CHARS.cai_hua;
const CAI_HUA_LAMP = {
  ...CH, legX: [2, 11],
  down: override(CH.down, { 11: '..kKKqKKKKqKKKk.', 12: '..kKqKKKKKKqqKk.', 13: '...kKKKKKKKKdKk.', 14: '...kbbbbbbbbYKk.', 15: '...kbbYbbYbbkKk.', 16: '...kKKKKKKKKkLk.', 17: '...kKKKKKKKKkLk.' }),
  up: override(CH.up, { 11: '.kKKKKKKKKKKKk..', 12: '.kKqqKKKKKKqKk..', 13: '.kKdKKKKKKKKk...', 14: '.kKYbbbbbbbbk...', 15: '.kLkbbYbbYbbk...', 16: '.kLkKKKKKKKKk...' }),
};

// ------------------------------------------------------------------ dựng bố cục A trong khung 24×32
function layoutA(spec, name) {
  const d = buildDirectionsSpec(spec, name);
  const small = [
    ...idleSet(d.down, spec.legTop), ...walkSet(d.down, spec.legTop, spec.legX),
    ...idleSet(d.up, spec.legTop), ...walkSet(d.up, spec.legTop, spec.legX),
    ...d.sideIdle, ...d.sideWalk,
  ];
  const bobs = [0, 1, 0, -1, 0, -1];
  const big = (c) => { const o = act(); o.blit(c, OX, OY); return o; };
  const meta = [];
  for (const dir of ['down', 'up', 'side']) for (let i = 0; i < 6; i++) meta.push({ dir, i, bob: bobs[i] });
  return { d, small, frames: small.map(big), meta, big };
}
function sheetA(A, decorate) {
  const s = sheet();
  let i = 0;
  for (const [name, n] of LAYOUT_BASE) {
    const fs = A.frames.slice(i, i + n).map((f, k) => { const c = clone(f); return decorate ? decorate(c, A.meta[i + k]) || c : c; });
    s.add(name, fs, name.startsWith('walk') ? 125 : 340, -1);
    i += n;
  }
  return s;
}
/** Phần thân trên (hàng < legTop) của một hướng, dời (dx, dy) trong khung 24×32; head: thêm cho đầu (hàng < neck). */
function bust(A, spec, dir, { dx = 0, dy = 0, neck = 11, head = [0, 0], face = null, rows = null } = {}) {
  const src = new Canvas(FW, FH);
  copyRegion(src, dir === 'down' ? A.d.down : dir === 'up' ? A.d.up : A.d.sideIdle[0], 0, 0, FW, spec.legTop, 0, 0);
  if (rows) for (const [r, row] of Object.entries(rows)) { for (let x = 0; x < FW; x++) src.set(x, +r, [0, 0, 0], 0); src.blit(spr([row], 'bust'), 0, +r); }
  if (face) face(src);
  const b = act();
  b.blit(src, OX, OY);
  return warp(b, (y) => (y - OY < neck ? [dx + head[0], dy + head[1]] : [dx, dy]));
}

// ------------------------------------------------------------------ thư ký ở bàn giấy
export const OFFICE_DESK = [
  '..kkkkkkkkkkkkkkkkkkkk..',
  '.kLLLLLLLLLLLLLLLLLLLLk.',
  '.kLLLLLLLLLLLLLLLLLLLLk.',
  '.kkkkkkkkkkkkkkkkkkkkkk.',
  '.kllllllllllllllllllllk.',
  '.kl8888888ll8888888llk'.padEnd(23, '.').replace(/\.$/, 'k') + '.',
  '.kl8llLll8ll8llLll8lllk.',
  '.kl8888888ll8888888lllk.',
  '.kkkkkkkkkkkkkkkkkkkkkk.',
].map((r) => r.slice(0, 24).padEnd(24, '.'));
OFFICE_DESK[5] = '.kl8888888ll8888888lllk.';
export function officeDesk() {
  const c = act();
  const y0 = AH - OFFICE_DESK.length;
  stamp(c, OFFICE_DESK, 0, y0, 'officeDesk');
  // chồng sổ bên trái, lọ mực bên phải
  stamp(c, ['.kkkkk.', 'kiiii7k', 'k66667k', 'kvvvv7k', 'k66667k', '.kkkkk.'], 1, y0 - 4, 'ledgers');
  stamp(c, ['.kk.', 'kIik', 'kiik', '.kk.'], 18, y0 - 2, 'inkpot');
  return c;
}
function clerkSheet() {
  const spec = NPC.clerk;
  const A = layoutA(spec, 'clerk');
  const y0 = AH - OFFICE_DESK.length;
  const paper = (c, n) => {
    c.fillRect(8, y0 + 1, 8, 2, col('7')); c.fillRect(15, y0 + 1, 1, 2, col('W'));
    for (let i = 0; i < n; i++) c.set(9 + i, y0 + 1, col('k'));
  };
  const noArms = { 13: '...kllllLlllk...', 14: '...kllllLlllk...', 15: '...kllllLlllk...', 16: '...klllllLllk...' };
  const st = { c: 'l', shade: '8', hand: 's' };
  const F = ({ hx = 11, words = 2, head = [0, 2], face = null, left = [[17, 22], [18, 24], [16, 24]], right = null, pen = true, dy = 1 }) => {
    const c = act();
    c.blit(bust(A, spec, 'down', { dy, head, face, rows: noArms }), 0, 0);
    c.blit(officeDesk(), 0, 0);
    paper(c, words);
    limb(c, left, { ...st, handLen: 1 });
    limb(c, right || [[6, 21], [5, 23], [hx - 2, y0]], { ...st, handLen: 1 });
    if (!right) { c.set(hx - 3, y0 + 1, col('w')); }
    if (pen && !right) { c.set(hx, y0 + 1, col('k')); c.set(hx + 1, y0, col('I')); c.set(hx + 2, y0 - 1, col('I')); c.set(hx + 2, y0, col('k')); c.set(hx + 3, y0 - 1, col('k')); c.set(hx + 1, y0 - 1, col('k')); c.set(hx + 2, y0 - 2, col('k')); }
    return c;
  };
  const down = (src) => { // cúi xuống sổ: mắt là hai vạch mí
    for (const x of [5, 10]) { src.set(x, 7, col('s')); }
    src.set(5, 8, col('d')); src.set(6, 8, col('d')); src.set(9, 8, col('d')); src.set(10, 8, col('d'));
  };
  const shout = (src) => { src.set(7, 9, col('k')); src.set(8, 9, col('k')); src.set(7, 10, col('k')); src.set(8, 10, col('k')); };
  const DESK_SIDE = ['.kkkkkkkkkkkk', 'kLLLLLLLLLLLk', 'kLLLLLLLLLLLk', 'kkkkkkkkkkkkk', '.kllllllllllk', '.kl88888888lk', '.kl8llLLll8lk', '.kl88888888lk', '.kkkkkkkkkkkk'];
  const G = ({ words = 2, head = [1, 2], dy = 1, hand = [15, 23], shout = false, pen = 0 }) => {
    const c = act();
    c.blit(bust(A, spec, 'side', { dx: -3, dy, head, rows: { 13: '....klllllllk...', 14: '....klllLlllk...', 15: '....klllLlllk...', 16: '....klllLlllk...', 17: '....klllLlllk...' }, face: shout ? (src) => { src.set(10, 9, col('k')); src.set(11, 9, col('k')); src.set(10, 10, col('k')); } : null }), 0, 0);
    stamp(c, DESK_SIDE, 11, y0, 'deskSide');
    c.fillRect(14, y0 + 1, 6, 2, col('7')); for (let i = 0; i < words; i++) c.set(15 + i, y0 + 1, col('k'));
    stamp(c, ['.kkk.', 'kii7k', 'k667k', 'kvv7k', '.kkk.'], 19, y0 - 3, 'books');
    if (shout) limb(c, [[8, 22], [11, 21], [14, 16]], { ...st, handLen: 2 });
    else { limb(c, [[8, 22], [10, 24], [hand[0] - 2, hand[1]]], { ...st, handLen: 1 }); [[0, 1, 'k'], [1, 0, 'I'], [2, -1, 'I']].forEach(([dx, dyy, k]) => { c.set(hand[0] + dx + pen, hand[1] - 1 + dyy, col(k)); }); }
    return c;
  };
  return sheetA(A)
    .add('desk_write_side', [G({ words: 1, pen: 0 }), G({ words: 2, pen: 1 }), G({ words: 4, pen: 1 }), G({ words: 4, pen: 0, head: [1, 1] })], [220, 220, 220, 320], -1)
    .add('desk_look_side', [G({ words: 4, head: [0, 0] }), G({ words: 4, head: [0, 0], dy: 0 })], [500, 500], -1)
    .add('desk_shout_side', [G({ words: 4, head: [1, 1] }), G({ words: 4, head: [1, -1], shout: true })], [120, 600], 0)
    .add('desk_write', [F({ hx: 10, words: 1, face: down }), F({ hx: 12, words: 3, face: down }), F({ hx: 13, words: 4, face: down }), F({ hx: 11, words: 5, face: down, head: [0, 1] })], [220, 220, 220, 320], -1)
    .add('desk_look', [F({ words: 5, head: [0, 0] }), F({ words: 5, head: [0, 0], dy: 0 })], [500, 500], -1)
    .add('desk_shout', [F({ words: 5, head: [0, 1], face: down }), F({ words: 5, head: [0, -1], face: shout, right: [[6, 21], [4, 20], [4, 15]] })], [120, 600], 0)
    .done();
}

// ------------------------------------------------------------------ Marchand
const BAG = ['..kkk...', '.kkkkkk.', 'kllLlllk', 'klLLLllk', 'kl8888lk', '.kkkkkk.'];
function marchandSheet() {
  const spec = NPC.marchand;
  const A = layoutA(spec, 'marchand');
  const bag = (c, m) => {
    const y = OY + 17 + Math.max(0, m.bob);
    stamp(c, BAG, m.dir === 'down' ? OX + 11 : m.dir === 'up' ? OX - 3 : OX + 4, y - (m.i >= 2 && m.i % 2 ? 1 : 0), 'bag');
  };
  const noArm = { 13: '...k77722777k...', 14: '...k77727777k...', 15: '...k77777777k...', 16: '...k7W7777W7k...', 17: '...k7777777Wk...' };
  const st = { c: '7', shade: 'W', hand: 'S' };
  const T = (r, l, head, mouth) => {
    const c = act();
    const legs = clone(A.frames[0]);
    for (let y = 0; y < OY + spec.legTop; y++) for (let x = 0; x < AW; x++) legs.set(x, y, [0, 0, 0], 0);
    c.blit(legs, 0, 0);
    limb(c, off(l), { ...st, handLen: 1 });
    c.blit(bust(A, spec, 'down', { neck: 12, head, rows: noArm, face: (s) => { if (mouth) { s.set(7, 11, col('k')); s.set(8, 11, col('k')); } } }), 0, 0);
    limb(c, off(r), { ...st, handLen: 2 });
    stamp(c, BAG, OX - 4, OY + 18, 'bag');
    return c;
  };
  const L = [[2, 13], [1, 16]];
  return sheetA(A, (c, m) => { bag(c, m); })
    .add('talk_down', [
      T([[12, 13], [13, 16], [10, 15]], L, [0, 0], false), T([[12, 13], [14, 16], [14, 13]], L, [0, 0], true),
      T([[12, 13], [14, 15], [16, 14]], L, [0, 1], true), T([[12, 13], [13, 16], [10, 15]], L, [0, 1], false),
    ], [300, 240, 300, 260], -1)
    .done();
}

// ------------------------------------------------------------------ Ông Cả Sóng
function ongCaSheet() {
  const spec = NPC.ong_ca;
  const A = layoutA(spec, 'ong_ca');
  const FOLD = [ // chân xếp bằng, nhìn thẳng
    '..kgggggggggggggk..',
    '.kgggkssssssskgggk.',
    '.kssskkkkkkkkksssk.',
    '..kkkkkkkkkkkkkkk..',
  ];
  const noArm = { 13: '...kggg77gggk...', 14: '...kgggWggggk...', 15: '...kggggggGgk...', 16: '...kgGggggggk...' };
  const st = { c: 's', shade: 'd', hand: 'S' };
  const sit = (dy, whisper) => {
    const c = act();
    c.blit(bust(A, spec, 'down', { dy: 3 + dy, neck: 12, rows: noArm, face: (s) => { if (whisper) { s.set(7, 10, col('k')); s.set(8, 10, col('k')); } } }), 0, 0);
    stamp(c, FOLD, 2, AH - 4, 'fold');
    if (whisper) limb(c, [[17, 24 + dy], [18, 23 + dy], [15, 20 + dy]], { ...st, handLen: 2 }); // tay che miệng thì thầm
    else limb(c, [[17, 24 + dy], [18, 26], [16, 28]], { ...st, handLen: 2 });
    limb(c, [[5, 24 + dy], [4, 26], [6, 28]], { ...st, handLen: 2 });
    return c;
  };
  const SIDE_LEGS = [
    '....kggggggggkk....',
    '...kggggkkksssskk..',
    '...kggggggssssssk..',
    '....kkkkkkkkkkkk...',
  ];
  const noArmS = { 13: '....kggggg7gk...', 14: '....kggggg7gk...', 15: '....kggGggggk...', 16: '....kgggggggk...', 17: '....kgggggggk...' };
  const knock = (arm, head, tap) => {
    const c = act();
    c.blit(bust(A, spec, 'side', { dx: -1, dy: 3, neck: 12, head, rows: noArmS }), 0, 0);
    stamp(c, SIDE_LEGS, 1, AH - 4, 'sideFold');
    limb(c, arm, { ...st, handLen: 2 });
    if (tap) for (const [x, y] of [[22, 18], [23, 17], [23, 21], [22, 24]]) c.set(x, y, col('F'));
    return c;
  };
  return sheetA(A)
    .add('sit_down', [sit(0), sit(1)], [600, 600], -1)
    .add('whisper_down', [sit(0, true), sit(1, true)], [320, 320], -1)
    .add('knock_side', [
      knock([[10, 24], [13, 25], [16, 22]], [0, 0], false), // giơ tay
      knock([[10, 24], [14, 24], [19, 21]], [1, 0], true), // gõ
      knock([[10, 24], [13, 25], [18, 23]], [2, 1], false), // ghé tai nghe
    ], [140, 100, 360], 0)
    .done();
}

// ------------------------------------------------------------------ mạ Tí: đứng yên, nén nhang đốm đỏ
// Khói nhang 2 khung; đốm đỏ (tetRed) là lửa nhang cúng Giao thừa, đúng luật "đỏ dành cho Tết".
function incense(c, x, y0, y1, f) {
  for (let y = y0; y <= y1; y++) c.set(x, y, col('L'));
  LIGHT.set(c, [x, y0 - 1]);
  c.set(x, y0 - 1, col('t')); c.set(x, y0 - 2, col(f ? 't' : 'Y')); // than hồng: 2 px, sáng tối theo hơi gió
  const smoke = f ? [[0, -4], [1, -5], [1, -7]] : [[0, -4], [0, -6], [-1, -7]];
  for (const [dx, dy] of smoke) if (y0 + dy >= 0) c.set(x + dx, y0 + dy, col('6'));
}
function maTiSheet() {
  const spec = NPC.ma_ti;
  const A = layoutA(spec, 'ma_ti');
  const st = { c: 'l', shade: '8', hand: 's' };
  const deco = (c, m) => {
    const b = m.bob, f = m.i % 2;
    if (m.dir === 'down') {
      // tay trái cầm nén nhang bên vai (không che mặt), tay phải đỡ khuỷu
      limb(c, off([[3, 14 + b], [4, 16 + b], [8, 16 + b]]), { ...st, handLen: 2 });
      incense(c, OX + 14, OY + 6 + b, OY + 13 + b, f);
      limb(c, off([[11, 14 + b], [12, 15 + b], [13, 13 + b]]), { ...st, handLen: 2 });
    } else if (m.dir === 'up') {
      // quay lưng: tay phải đưa nén nhang ra bên, cao ngang mặt để đốm đỏ không bị đầu che
      incense(c, OX + 15, OY + 5 + b, OY + 12 + b, f);
      limb(c, off([[12, 14 + b], [14, 15 + b], [14, 12 + b]]), { ...st, handLen: 2 });
    } else {
      incense(c, OX + 15, OY + 6 + b, OY + 13 + b, f);
      limb(c, off([[7, 14 + b], [9, 16 + b], [14, 13 + b]]), { ...st, handLen: 2 });
    }
  };
  const talk = (f) => {
    const c = clone(A.frames[12]);
    if (f) { px(c, 10, 10, 'k'); px(c, 11, 10, 'k'); }
    incense(c, OX + 3, OY + 5, OY + 12, f); // nhang chuyển ra sau vai
    limb(c, off([[5, 14], [3, 15], [3, 12]]), { ...st, handLen: 2 });
    limb(c, off([[8, 14], [11, 16 - f], [16, 14 - f]]), { ...st, handLen: 2 }); // tay kia chìa ra chạm má con
    return c;
  };
  return anchorsOf(sheetA(A, (c, m) => { deco(c, m); }).add('talk_side', [talk(0), talk(1)], [320, 320], -1).done(), 'ember');
}

// ------------------------------------------------------------------ Bảy Thận (ngày: áo tơi cuộn sau lưng; đêm 30: mặc áo tơi)
const PASS = ['kkkkk', 'k77Wk', 'k7W7k', 'kkkkk']; // giấy thông hành
const HERB = ['.kkk.', 'kVvVk', 'kLLLk', 'kvVVk', '.kkk.']; // gói thuốc bọc lá chuối
function bayThanSheet(key, item) {
  const spec = NPC[key];
  const A = layoutA(spec, key);
  const dn = A.d.down;
  const glance = (dx) => { const c = act(); c.blit(warp(A.frames[0], (y) => [y - OY < 9 ? dx : 0, 0]), 0, 0); return c; };
  const x0 = A.big(crouch(dn, spec.legTop, 1, spec.legX));
  const x1 = A.big(shiftUpper(dn, spec.legTop, -1));
  const take = (hx, hy, got) => {
    const c = clone(A.frames[12]);
    limb(c, off([[9, 13], [11, 14], [hx, hy]]), { c: 'q', shade: 'K', hand: 's', handLen: 2 });
    if (got) stamp(c, item, OX + hx + 1, OY + hy - 3, 'item');
    return c;
  };
  return sheetA(A)
    .add('alert_q', [glance(-1), glance(1)], [250, 250], -1)
    .add('alert_x', [x0, x1], [160, 340], 0)
    .add('take_side', [take(13, 14, false), take(13, 13, true)], [300, 600], 0)
    .add('look_away', [clone(A.frames[6]), warp(A.frames[7], (y) => [y - OY < 9 ? 1 : 0, 0])], [900, 700], -1)
    .done();
}

// ------------------------------------------------------------------ Cai Hứa + đèn bão
const LANTERN = [
  ['..k..', '.k.k.', '.kIk.', 'kIIIk', 'kYFYk', 'kFFyk', 'kyFyk', 'kiiik', '.kkk.'],
  ['..k..', '.k.k.', '.kIk.', 'kIIIk', 'kyFYk', 'kYFFk', 'kyFyk', 'kiiik', '.kkk.'],
];
function caiHuaLampSheet() {
  const spec = CAI_HUA_LAMP;
  const A = layoutA(spec, 'cai_hua_lamp');
  const st = { c: 'K', shade: 'K', hand: 's' };
  const lamp = (c, dir, b, f, sway = 0, high = 0) => {
    LIGHT.set(c, dir === 'down' ? [OX - 2 + sway, OY + 18 + b - high] : dir === 'up' ? [OX + 16 + sway, OY + 18 + b - high] : [OX + 16 + sway, OY + 17 + b - high]); // tâm bầu đèn
    if (dir === 'down') {
      limb(c, off([[1, 11 + b], [0, 13 + b], [-1, 13 + b - high]]), { ...st, handLen: 1 });
      stamp(c, LANTERN[f], OX - 4 + sway, OY + 14 + b - high, 'lantern');
    } else if (dir === 'up') {
      limb(c, off([[13, 11 + b], [14, 13 + b], [15, 13 + b - high]]), { ...st, handLen: 1 });
      stamp(c, LANTERN[f], OX + 14 + sway, OY + 14 + b - high, 'lantern');
    } else {
      limb(c, off([[9, 12 + b], [12, 13 + b], [15, 12 + b - high]]), { ...st, handLen: 2 });
      stamp(c, LANTERN[f], OX + 14 + sway, OY + 13 + b - high, 'lantern');
    }
  };
  const S = sheetA(A, (c, m) => { lamp(c, m.dir, m.bob, m.i % 2, m.i === 3 ? 1 : 0); });
  const q = (dx, f) => { const c = warp(A.frames[0], (y) => [y - OY < 10 ? dx : 0, 0]); lamp(c, 'down', 0, f, 0, 2 + f); return c; };
  const x0 = A.big(crouch(A.d.down, spec.legTop, 1, [2, 11])); lamp(x0, 'down', 1, 0);
  const x1 = A.big(shiftUpper(A.d.down, spec.legTop, -1)); lamp(x1, 'down', -1, 1, 0, 9);
  return anchorsOf(S.add('alert_q', [q(-1, 0), q(1, 1)], [250, 250], -1).add('alert_x', [x0, x1], [160, 400], 0).done(), 'lamp');
}

export function buildNpcSheets() {
  return {
    clerk: clerkSheet(), marchand: marchandSheet(), ong_ca: ongCaSheet(), ma_ti: maTiSheet(),
    bay_than_day: bayThanSheet('bay_than_day', HERB), bay_than_night: bayThanSheet('bay_than_night', PASS), cai_hua_lamp: caiHuaLampSheet(),
  };
}
export { LANTERN, incense };
