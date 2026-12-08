// Generates extra M1 & M2 game PNG assets into public/assets/ using the "Mực & Đèn dầu" 32-colour palette.
// Run: node scripts/art/generate-m1-extra.mjs (from games/vuot-nguc-giao-thua, Node v20+)
// Outputs:
//   ui/portraits.png (288x48: 6x 48x48 portraits)
//   sprites/items.png (224x16: 14x 16x16 item & clue icons)
//   sprites/cai_hua.png (352x24: 22 frames)
//   sprites/bay_than.png (352x24: 22 frames)
//   sprites/suspect_b.png (320x24: 20 frames)
//   sprites/suspect_c.png (320x24: 20 frames)
//   sprites/bg_prisoner.png (288x24: 18 frames)
//   sprites/anims-extra.json
//   vfx/forge-spark.png (64x16: 4x 16x16 frames)
//   ui/mask-badge.png (180x22: 3x 60x22 frames — backward-compatible extension of 2-frame badge)
//   docs/preview/m1-extra.png
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Canvas, hexToRgb } from './png.mjs';
import { HEX, PALETTE } from './palette.mjs';
import {
  FW, FH, LAYOUT_BASE,
  spr, clone, shiftUpper, crouch, idleSet, walkSet, override, buildDirectionsSpec,
} from './m1-chars.mjs';
import { drawText, measure } from './font-vn.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'public', 'assets');
const PREVIEW = path.join(ROOT, 'docs', 'preview');
const rgb = (k) => hexToRgb(HEX[k]);
const EMPTY = '................';

// ------------------------------------------------------------------ 1. Extra character sprites (16x24)
const EXTRA_CHARACTERS = {
  // Cai Hứa: mũ kê-pi cứng, vai rộng, ria mép, kaki tối, khố xanh viền vàng, roi mây
  cai_hua: {
    legTop: 20, legX: [3, 11],
    side: { x: 7, w: 2, P: 'K', Pd: '8', F: 'K' },
    down: [
      EMPTY,
      '....kkkkkkkk....',
      '...kKKKKKKKKk...',
      '...kKKqYYqKKk...',
      '..kk22222222kk..',
      '..kkkkkkkkkkkk..',
      '...kddddddddk...',
      '...kskssssksk...',
      '...kssssssssk...',
      '...kss2222ssk...',
      '..kkKKKKKKKKkk..',
      '.kKKKqKKKKqKKKk.',
      '.kKqqKKKKKKqqKk.',
      '.kKdKKKKKKKKdKk.',
      '.kKYbbbbbbbbYKk.',
      '.kKkbbYbbYbbkKk.',
      '.kskKKKKKKKKkLk.',
      '..kkKKKKKKKKkLk.',
      '...kKKKKKKKKkLk.',
      '...kKKKkkKKKkLk.',
      '...kKKk..kKKkLk.',
      '...kKKk..kKKkdk.',
      '...kKKk..kKKkkk.',
      '..kkkkk..kkkkk..',
    ],
    up: [
      EMPTY,
      '....kkkkkkkk....',
      '...kKKKKKKKKk...',
      '...kKKKKKKKKk...',
      '...k22222222k...',
      '...kkkkkkkkkk...',
      '...k22222222k...',
      '...k22222222k...',
      '...kd222222dk...',
      '....kssssssk....',
      '..kkKKKKKKKKkk..',
      '.kKKKKKKKKKKKKk.',
      '.kKqqKKKKKKqqKk.',
      '.kKdKKKKKKKKdKk.',
      '.kKYbbbbbbbbYKk.',
      '.kLkbbYbbYbbkKk.',
      '.kLkKKKKKKKKksk.',
      '.kLkkkkkkkkkk...',
      '.kLkKKKKKKKKk...',
      '.kLkKKKkkKKKk...',
    ],
    sideRows: [
      EMPTY,
      '....kkkkkkkk....',
      '...kKKKKKKKKk...',
      '...kKKKKKqYYk...',
      '...k22222222kkk.',
      '...kkkkkkkkkkkk.',
      '...k22ddddddk...',
      '...k22ssskssk...',
      '...k2ssssssssk..',
      '....ksss2222k...',
      '...kkKKKKKKKk...',
      '..kKKkKKkKKKk...',
      '..kKKkKqkKKKk...',
      '..kKKkKqkKKKk...',
      '..kYbkbYkbbYk...',
      '..kbbksskbbYk...',
      '..kKKkkkkLLkk...',
      '...kKKKKkLkk....',
      '...kKKKKkLk.....',
      '...kKKKKkLk.....',
    ],
  },

  // Bảy Thận: như lính (nón dấu 16px, núm đồng), gầy hơn, khố xanh có miếng vá
  bay_than: {
    legTop: 20, legX: [4, 11],
    side: { x: 7, w: 2, P: 'K', Pd: '8', F: 'K' },
    down: [
      EMPTY,
      '......kYYk......',
      '....kk2222kk....',
      '..kk22mmmm22kk..',
      'k22222222222222k',
      '.kkkkkkkkkkkkkk.',
      '....kddddddk....',
      '....kskssksk....',
      '....kssssssk....',
      '.....ksddsk.....',
      '...kkqqqqqqkk...',
      '...kqKKqqKKqk...',
      '...kqqqqqqqqk...',
      '...kqqqqqqqqk...',
      '...kbb666bbbk...',
      '...kqk6q6kqqk...',
      '...kskqqqkssk...',
      '....kkqqqqkk....',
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
      '....k222222k....',
      '....k222222k....',
      '....kd2222dk....',
      '.....kssssk.....',
      '...kkqqqqqqkk...',
      '...kqqqqqqqqk...',
      '...kqKKqqKKqk...',
      '...kqqqqqqqqk...',
      '...kbbb666bbk...',
      '...kqkq66kqbk...',
      '...kskqqqqksk...',
      '....kkqqqqkk....',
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
      '....k2dddddk....',
      '....k2sssksk....',
      '....k2ssssssk...',
      '.....ksssddk....',
      '.....kkqqqqk....',
      '....kqqkqqqk....',
      '....kqqkKqkk....',
      '....kqqkKqkk....',
      '....kbbk66bk....',
      '....kbbk6sbk....',
      '....kqqkkkkk....',
      '.....kqqqqk.....',
      '.....kqqqqk.....',
      '.....kqqqqk.....',
    ],
  },

  // Nghi phạm B: ông già lưng còng, râu bạc, khăn xếp đen, áo tù garb, không màu khóa
  suspect_b: {
    legTop: 19, legX: [3, 12],
    side: { x: 7, w: 2, P: 'g', Pd: '2', F: 'd' },
    down: [
      EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....khhmmhhk....',
      '...khh2hh2hhk...',
      '...khhhhhhhhk...',
      '...khsssssshk...',
      '...kskssssksk...',
      '....ks7777sk....',
      '....kk7767kk....',
      '...kgg7777ggk...',
      '..ksgg6776ggsk..',
      '..ksggggggggsk..',
      '..ksggggggggsk..',
      '..kdkggggggkdk..',
      '...kggggggggk...',
      '...kggggggggk...',
      '....kggkkggk....',
      '....kggkkggk....',
      '....ksk..ksk....',
      '....ksk..ksk....',
      '....kdk..kdk....',
      '...kkkk..kkkk...',
    ],
    up: [
      EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....khhmmhhk....',
      '...khhhhhhhhk...',
      '...khhhhhhhhk...',
      '...khhhhhhhhk...',
      '...kshhhhhhsk...',
      '....kssssssk....',
      '....kggggggk....',
      '...kggGggGggk...',
      '..ksggggggggsk..',
      '..ksgGGGGGGgsk..',
      '..ksggggggggsk..',
      '..kdkggggggkdk..',
      '...kggggggggk...',
      '...kggggggggk...',
      '....kggkkggk....',
    ],
    sideRows: [
      EMPTY, EMPTY, EMPTY,
      '......kkkkkk....',
      '.....khhmmhhk...',
      '....khhhh2hhhk..',
      '....khhhhhhhhk..',
      '.....khhsssssk..',
      '.....khssskssk..',
      '......kss7777k..',
      '.....kggk776k...',
      '....kgggkk77k...',
      '...kgggGksssk...',
      '...kggggksssk...',
      '...kggggksssk...',
      '...kggggkddk....',
      '....kggggggk....',
      '....kggggggk....',
      '.....kggggk.....',
    ],
  },

  // Nghi phạm C: đầu trọc, vai to, nụ cười hở răng, áo tù garb, không màu khóa
  suspect_c: {
    legTop: 20, legX: [3, 12],
    side: { x: 6, w: 3, P: 'g', Pd: '2', F: 'd' },
    down: [
      EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....ksSSsssk....',
      '...kssssssssk...',
      '...kssssssssk...',
      '...kskssssksk...',
      '...kssssssssk...',
      '...kss7777ssk...',
      '....kssddssk....',
      '.kssskggggksssk.',
      'kssssgGGGGgssssk',
      'ksdskggggggksdsk',
      'ksdskgGGGGgksdsk',
      'ksdskggggggksdsk',
      'kddkggggggggkddk',
      '.kkkggggggggkkk.',
      '...kggggggggk...',
      '...kggggggggk...',
      '...kgggkkgggk...',
      '...kggk..kggk...',
      '...kddk..kddk...',
      '..kkkkk..kkkkk..',
    ],
    up: [
      EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....kssssssk....',
      '...kssssssssk...',
      '...kssssssssk...',
      '...kssssssssk...',
      '...kdssssssdk...',
      '....kdssssdk....',
      '....kssssssk....',
      '.kssskggggksssk.',
      'kssssggggggssssk',
      'ksdskggGGggksdsk',
      'ksdskggggggksdsk',
      'ksdskggggggksdsk',
      'kddkggggggggkddk',
      '.kkkggggggggkkk.',
      '...kggggggggk...',
      '...kggggggggk...',
    ],
    sideRows: [
      EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....ksSSsssk....',
      '....ksssssssk...',
      '....ksssssssk...',
      '.....ksssksssk..',
      '....kssssssssk..',
      '.....ksss77k....',
      '.....kssssddk...',
      '...kksssssggk...',
      '..ksskssdkggGk..',
      '..kdskssdkgggk..',
      '..kdskssdkgggk..',
      '..kdskssdkgggk..',
      '...kkdddkggggk..',
      '...kgggggggggk..',
      '...kgggggggggk..',
      '...kggggggggk...',
    ],
  },

  // Tù nền: áo tù garb trung tính, tóc cắt ngắn, không màu khóa (18 khung)
  bg_prisoner: {
    legTop: 20, legX: [4, 11],
    side: { x: 7, w: 2, P: 'g', Pd: '2', F: 'd' },
    down: [
      EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....khhhhhhk....',
      '...khhhmhhhhk...',
      '...khsssssshk...',
      '...kskssssksk...',
      '...kssssssssk...',
      '....kssddssk....',
      '....kggggggk....',
      '...kggGGGGggk...',
      '..ksggggggggsk..',
      '..ksggggggggsk..',
      '..ksggggggggsk..',
      '..kdkggggggkdk..',
      '...kggggggggk...',
      '...kggggggggk...',
      '....kggkkggk....',
      '....kggkkggk....',
      '....ksk..ksk....',
      '....ksk..ksk....',
      '....kdk..kdk....',
      '...kkkk..kkkk...',
    ],
    up: [
      EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....khhhhhhk....',
      '...khhhhhhhhk...',
      '...khhhhhhhhk...',
      '...khhhhhhhhk...',
      '...kshhhhhhsk...',
      '....kssssssk....',
      '....kggggggk....',
      '...kggggggggk...',
      '..ksggggggggsk..',
      '..ksggggggggsk..',
      '..ksggggggggsk..',
      '..kdkggggggkdk..',
      '...kggggggggk...',
      '...kggggggggk...',
      '....kggkkggk....',
      '....kggkkggk....',
    ],
    sideRows: [
      EMPTY, EMPTY, EMPTY,
      '.....kkkkkk.....',
      '....khhhhhhk....',
      '....khhhhhhhk...',
      '....khhhssssk...',
      '....khhsssksk...',
      '....khsssssssk..',
      '.....ksssddk....',
      '.....kgggggk....',
      '....kggksskgk...',
      '....kggksskgk...',
      '....kggksskgk...',
      '....kggkddkgk...',
      '....kgggggggk...',
      '.....kgggggk....',
      '.....kgggggk....',
      '.....kgggggk....',
      '.....kgggggk....',
    ],
  },
};

function customGuardReactions(ch, down, name) {
  const glance = (dx, eyeRow, eyeStr) => {
    const f = spr(override(ch.down, { [eyeRow]: eyeStr }), `${name}.glance`);
    const o = new Canvas(FW, FH);
    for (let y = 10; y < FH; y++) for (let x = 0; x < FW; x++) {
      const p = f.get(x, y); if (p[3]) o.set(x, y, p);
    }
    for (let y = 0; y < 10; y++) for (let x = 0; x < FW; x++) {
      const p = f.get(x, y); if (p[3]) o.set(x + dx, y, p);
    }
    return o;
  };
  const q0 = glance(-1, 7, name === 'bay_than' ? '...kksssksk.....' : '...kksssskssk...');
  const q1 = glance(1, 7, name === 'bay_than' ? '.....kskssskk...' : '...kssksssskk...');
  const startle0 = crouch(down, ch.legTop, 1, ch.legX);
  const startle1 = shiftUpper(clone(down), ch.legTop, -1);
  // raise arms slightly on startled frame
  const armRow = name === 'cai_hua' ? 'kskKKKKKKKKkkLkk' : 'ksskqqqqqqqksskk';
  const armSpr = spr(override(ch.down, { 11: armRow }), `${name}.startle`);
  return [q0, q1, startle0, shiftUpper(armSpr, ch.legTop, -1)];
}

function customSuspectEar(ch, name) {
  const pose = (src, dx, handY) => {
    const o = new Canvas(FW, FH);
    for (let y = 11; y < FH; y++) for (let x = 0; x < FW; x++) {
      const p = src.get(x, y); if (p[3]) o.set(x, y, p);
    }
    for (let y = 0; y < 11; y++) for (let x = 0; x < FW; x++) {
      const p = src.get(x, y); if (p[3]) o.set(x + dx, y, p);
    }
    // cupped hand beside right ear
    o.set(13, handY, rgb('ink')); o.set(14, handY, rgb('skin')); o.set(15, handY, rgb('ink'));
    o.set(13, handY + 1, rgb('ink')); o.set(14, handY + 1, rgb('skinDark')); o.set(15, handY + 1, rgb('ink'));
    return o;
  };
  const base = spr(ch.down, `${name}.listen`);
  return [pose(base, 1, 8), pose(base, 1, 7)];
}

function buildExtraSheet(key) {
  const ch = EXTRA_CHARACTERS[key];
  const d = buildDirectionsSpec(ch, key);
  const frames = [
    ...idleSet(d.down, ch.legTop), ...walkSet(d.down, ch.legTop, ch.legX),
    ...idleSet(d.up, ch.legTop), ...walkSet(d.up, ch.legTop, ch.legX),
    ...d.sideIdle, ...d.sideWalk,
  ];
  const extra = [];
  if (key === 'cai_hua' || key === 'bay_than') {
    frames.push(...customGuardReactions(ch, d.down, key));
    extra.push(['alert_q', 2], ['alert_x', 2]);
  } else if (key === 'suspect_b' || key === 'suspect_c') {
    frames.push(...customSuspectEar(ch, key));
    extra.push(['listen', 2]);
  }
  const sheet = new Canvas(FW * frames.length, FH);
  frames.forEach((f, i) => sheet.blit(f, i * FW, 0));
  const anims = {};
  let i = 0;
  for (const [name, n] of [...LAYOUT_BASE, ...extra]) {
    anims[name] = { start: i, end: i + n - 1 };
    i += n;
  }
  if (frames.length !== i) throw new Error(`${key}: ${frames.length} frames vs layout ${i}`);
  return { sheet, anims, frames: frames.length };
}

// ------------------------------------------------------------------ 2. Items & clues 16x16 (14 icons)
const ITEMS = [
  ['file', [
    '................',
    '............kkk.',
    '...........k6Ik.',
    '..........k6Iik.',
    '.........k6Iik..',
    '........k6Iik...',
    '.......k6Iik....',
    '......k6Iik.....',
    '.....k6Iik......',
    '....k6Iik.......',
    '...kkllkk.......',
    '..kLllk.........',
    '.kLllk..........',
    '.kllk...........',
    '.kkk............',
    '................',
  ]],
  ['file_dull', [
    '................',
    '................',
    '...........kkk..',
    '..........ki4k..',
    '.........kmRik..',
    '........kiik....',
    '.......kmiik....',
    '......kiRik.....',
    '.....kmiik......',
    '....kmiik.......',
    '...kk8lkk.......',
    '..kl8lk.........',
    '.kl8lk..........',
    '.k88k...........',
    '.kkk............',
    '................',
  ]],
  ['scrap_iron', [
    '................',
    '................',
    '........kkkkk...',
    '.......k6IIIik..',
    '......k6Iiiiik..',
    '......kIk.kkkk..',
    '.....k6Ik.......',
    '....k6Iik..kkk..',
    '...k6IRik.k6Iik.',
    '..k6Iikkk.kiik..',
    '..kiik....kkk...',
    '.k6Iik..........',
    '.kIIik..........',
    '..kkk...........',
    '................',
    '................',
  ]],
  ['whetstone', [
    '................',
    '................',
    '................',
    '....kkkkkkkkk...',
    '...k55555555mk..',
    '..k555555555mmk.',
    '.k5555444555mmk.',
    '.k5555555555mmk.',
    '.k4444444444mmk.',
    '.k4444444444mmk.',
    '.k4444444444mk..',
    '.kmmmmmmmmmmmk..',
    '..kkkkkkkkkkk...',
    '................',
    '................',
    '................',
  ]],
  ['wax', [
    '................',
    '................',
    '................',
    '....kkkkkkkkk...',
    '...kYYYYYYYYok..',
    '..kYYYYYYYYYook.',
    '..kyyyyyyyyyook.',
    '..kyyyyyyyyyook.',
    '..kyyyyyyyyyook.',
    '..kyyyyyyyyyok..',
    '..kooooooooook..',
    '...kkkkkkkkkk...',
    '................',
    '................',
    '................',
    '................',
  ]],
  ['wax_mold', [
    '................',
    '................',
    '...kkkkkkkkkk...',
    '..kYYYYYYYYYYk..',
    '.kYYYY222YYYYok.',
    '.kyyy28882yyyok.',
    '.kyyy28222yyyok.',
    '.kyyyy282yyyyok.',
    '.kyyyy288yyyyok.',
    '.kyyyy282yyyyok.',
    '.kyyyyy2yyyyyok.',
    '.kooooooooooook.',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................',
  ]],
  ['workshop_key', [
    '................',
    '...........kkkk.',
    '..........k6IIk.',
    '.........k6Ikkk.',
    '........k6Ik6Ik.',
    '.......k6Ikkkk..',
    '......k6Ik......',
    '.....k6Ik.......',
    '..kkkkIk........',
    '.k6IIIk.........',
    '.kIkik..........',
    '.kIkkIk.........',
    '.k6IIIk.........',
    '..kkkk..........',
    '................',
    '................',
  ]],
  ['herbs', [
    '................',
    '......kkk.......',
    '....kkVVVkk.....',
    '...kVVvVVvVk....',
    '..kVVvVVVvVVk...',
    '..kVvVVVVVvVk...',
    '...kVVvVvVVk....',
    '....kvVVVvk.....',
    '....k77777k.....',
    '....kLLLLLk.....',
    '....kvVVvk......',
    '...kvvk.kvvk....',
    '...kkk...kkk....',
    '................',
    '................',
    '................',
  ]],
  ['herb_pot', [
    '................',
    '.....k..k.......',
    '....k7k.k6k.....',
    '.....kVVVk......',
    '....kVVvVVk.....',
    '...kkkkkkkkk....',
    '..kRRRRRRRRRk...',
    '..klllllllllk...',
    '.kllLlllllll8k..',
    '.kllLlllllll8k..',
    '.kllllllllll8k..',
    '..kll8888888k...',
    '..k888888888k...',
    '...kkkkkkkkk....',
    '................',
    '................',
  ]],
  ['banh_tet', [
    '................',
    '................',
    '.........kkkk...',
    '........kVV7Vk..',
    '.......kVV7VVVk.',
    '......kVV7VVvVk.',
    '.....kVV7VV7Vk..',
    '....kVV7VV7Vk...',
    '...kVVvVV7Vk....',
    '..kVVvVV7Vk.....',
    '.kVVvVV7Vk......',
    '.kVvVVvVk.......',
    '.kvvvvvk........',
    '..kkkkk.........',
    '................',
    '................',
  ]],
  ['letter_blank', [
    '................',
    '..kkkkkkkkkk....',
    '.k777777776kk...',
    '.k77777777k66k..',
    '.k77777777kkkk..',
    '.k77777777776k..',
    '.k77777777776k..',
    '.k77777777776k..',
    '.k77777777776k..',
    '.k77777777776k..',
    '.k77777777776k..',
    '.k77777777776k..',
    '.k66666666666k..',
    '..kkkkkkkkkkk...',
    '................',
    '................',
  ]],
  ['letter_written', [
    '................',
    '..kkkkkkkkkk....',
    '.k777777776kk...',
    '.k7kkkkk77k66k..',
    '.k77777777kkkk..',
    '.k7kkkkkkk776k..',
    '.k77777777776k..',
    '.k7kkkkk77776k..',
    '.k77777777776k..',
    '.k7kkkk77tt76k..',
    '.k777777tttt6k..',
    '.k7777777tt76k..',
    '.k66666666666k..',
    '..kkkkkkkkkkk...',
    '................',
    '................',
  ]],
  ['p5_note', [
    '................',
    '................',
    '...kkkkkkkkk....',
    '..k777777776k...',
    '..k7kkkkkk76k...',
    '..k777777776k...',
    '..k7kkkk7776k...',
    '..k777777776k...',
    '..k77777kkkkk...',
    '..k77777k66k....',
    '..k66666k6k.....',
    '...kkkkkkk......',
    '................',
    '................',
    '................',
    '................',
  ]],
  ['clue', [
    '................',
    '....kkkkkk......',
    '...kIFFFFIk.....',
    '..kIF7777FIk....',
    '..kIF7777FIk....',
    '..kIF7777FIk....',
    '...kIFFFFIk.....',
    '....kkkkkIk77k..',
    '.......k6k7kk6k.',
    '......kllk7776k.',
    '.....kLlk7kkk6k.',
    '....kLlk777776k.',
    '....kkk.k66666k.',
    '.........kkkkk..',
    '................',
    '................',
  ]],
];

function buildItemsSheet() {
  const sheet = new Canvas(16 * ITEMS.length, 16);
  ITEMS.forEach(([name, rows], i) => sheet.blit(spr(rows, `item_${name}`), i * 16, 0));
  return sheet;
}

// ------------------------------------------------------------------ 3. Portraits 48x48 (6 frames)
function fillEllipse(c, cx, cy, rx, ry, color) {
  const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    if (dx * dx + dy * dy <= 1.0) c.set(x, y, color);
  }
}
function fillRect(c, x0, y0, w, h, color) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) c.set(x, y, color);
}
function outlineInk(c) {
  const src = clone(c);
  const ink = rgb('ink');
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
    if (src.get(x, y)[3]) continue;
    const adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => src.inside(x + dx, y + dy) && src.get(x + dx, y + dy)[3]);
    if (adj) c.set(x, y, ink);
  }
}
function drawEye(c, x, y, lookDx = 0) {
  c.set(x, y, rgb('paper')); c.set(x + 1, y, rgb('paper')); c.set(x + 2, y, rgb('paper'));
  c.set(x, y + 1, rgb('ink')); c.set(x + 1, y + 1, rgb('ink')); c.set(x + 2, y + 1, rgb('ink'));
  c.set(x + 1 + lookDx, y, rgb('ink'));
  c.set(x + (lookDx > 0 ? 0 : 2), y, rgb('paper'));
}

function makePortraitFrame(keyColor, keyShade, drawCharFn) {
  const frame = new Canvas(48, 48);
  // Paper background with 1px ink border and notched corners
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const corner = (x === 0 || x === 47) && (y === 0 || y === 47);
    if (corner) continue;
    const notch = (x === 1 || x === 46) && (y === 1 || y === 46);
    const edge = x === 0 || y === 0 || x === 47 || y === 47 || notch;
    frame.set(x, y, edge ? rgb('ink') : rgb('paper'));
  }
  // Subtle inner plaster border on top/right for paper depth
  for (let x = 2; x < 46; x++) frame.set(x, 2, rgb('plaster'));
  for (let y = 2; y < 41; y++) frame.set(45, y, rgb('plaster'));

  // Draw character onto temporary bust canvas, outline, clip to interior [2..45, 2..40]
  const bust = new Canvas(48, 48);
  drawCharFn(bust);
  outlineInk(bust);
  for (let y = 2; y <= 40; y++) for (let x = 2; x <= 45; x++) {
    const p = bust.get(x, y);
    if (p[3]) frame.set(x, y, p);
  }

  // Bottom key-color strip (rows 42..46, divider at 41)
  for (let x = 1; x <= 46; x++) frame.set(x, 41, rgb('ink'));
  for (let y = 42; y <= 46; y++) for (let x = 1; x <= 46; x++) {
    frame.set(x, y, y === 46 ? rgb(keyShade) : rgb(keyColor));
  }
  return frame;
}

function drawPortraitTiSao(c) {
  // Narrow shoulders, prison garb + yellow scarf
  fillEllipse(c, 24, 39, 13, 8, rgb('garb'));
  fillEllipse(c, 21, 37, 6, 4, rgb('garbLight'));
  fillRect(c, 20, 29, 8, 6, rgb('skinDark')); // neck
  fillEllipse(c, 24, 33, 7, 3.5, rgb('tiYellow')); // scarf collar
  fillRect(c, 22, 34, 4, 7, rgb('tiYellow'));
  fillRect(c, 24, 35, 2, 6, rgb('tiDark'));
  // Youthful narrow face
  fillEllipse(c, 24, 21, 8.5, 9, rgb('skin'));
  fillEllipse(c, 22, 19, 5, 6, rgb('skinLight'));
  // Ears
  fillRect(c, 15, 19, 2, 4, rgb('skinDark'));
  fillRect(c, 31, 19, 2, 4, rgb('skinDark'));
  // Hair tufts under cap
  fillRect(c, 16, 15, 2, 4, rgb('shadow'));
  fillRect(c, 30, 15, 2, 4, rgb('shadow'));
  // Yellow cap + wide brim
  fillEllipse(c, 24, 10, 9.5, 5, rgb('tiYellow'));
  fillEllipse(c, 22, 8, 5, 2.5, rgb('maiGold'));
  fillEllipse(c, 24, 13.5, 12.5, 2.5, rgb('tiDark')); // wide visor brim
  fillRect(c, 13, 12, 22, 2, rgb('tiYellow'));
  for (let x = 14; x < 34; x++) c.set(x, 15, rgb('ink')); // visor shadow
  // Eyes & mouth
  drawEye(c, 19, 19); drawEye(c, 26, 19);
  fillRect(c, 19, 17, 3, 1, rgb('ink')); fillRect(c, 26, 17, 3, 1, rgb('ink'));
  fillRect(c, 23, 22, 2, 2, rgb('skinDark'));
  fillRect(c, 22, 26, 4, 1, rgb('skinDark'));
}

function drawPortraitHaiLo(c) {
  // Very broad bare shoulders + white kitchen apron
  fillEllipse(c, 24, 39, 19, 9, rgb('skin'));
  fillEllipse(c, 19, 36, 9, 5, rgb('skinLight'));
  fillRect(c, 15, 32, 18, 10, rgb('paper')); // apron bib
  fillRect(c, 15, 32, 3, 4, rgb('plaster'));
  fillRect(c, 30, 32, 3, 4, rgb('plaster'));
  fillRect(c, 19, 28, 10, 5, rgb('skinDark')); // thick neck
  // Wide square head
  fillEllipse(c, 24, 20, 11, 9.5, rgb('skin'));
  fillEllipse(c, 21, 18, 6, 5, rgb('skinLight'));
  fillRect(c, 12, 18, 2, 5, rgb('skinDark'));
  fillRect(c, 34, 18, 2, 5, rgb('skinDark'));
  // Flat white headwrap
  fillRect(c, 13, 7, 22, 6, rgb('paper'));
  fillEllipse(c, 24, 8, 11, 3, rgb('paper'));
  for (let x = 14; x < 34; x += 4) fillRect(c, x, 9, 2, 3, rgb('plaster'));
  for (let x = 13; x < 35; x++) c.set(x, 13, rgb('plaster'));
  // Thick brows, eyes, broad nose, mustache
  fillRect(c, 17, 15, 4, 2, rgb('shadow')); fillRect(c, 27, 15, 4, 2, rgb('shadow'));
  drawEye(c, 18, 18); drawEye(c, 27, 18);
  fillRect(c, 22, 20, 4, 3, rgb('skinDark'));
  // Big mustache (ria mép)
  fillEllipse(c, 24, 25, 6.5, 2, rgb('shadow'));
  fillRect(c, 19, 24, 10, 2, rgb('ink'));
}

function drawPortraitThayKhai(c) {
  // Narrow shoulders, black áo the + white collar
  fillEllipse(c, 24, 39, 13.5, 8.5, rgb('shadow'));
  fillRect(c, 16, 33, 3, 8, rgb('stoneDark'));
  fillRect(c, 29, 33, 3, 8, rgb('stoneDark'));
  fillRect(c, 20, 28, 8, 6, rgb('skinDark')); // neck
  // Crisp white collar
  fillRect(c, 19, 31, 10, 4, rgb('paper'));
  fillRect(c, 22, 34, 4, 3, rgb('plaster'));
  // Tall narrow face
  fillEllipse(c, 24, 19, 8.5, 10, rgb('skin'));
  fillEllipse(c, 22, 17, 4.5, 6, rgb('skinLight'));
  fillRect(c, 15, 18, 2, 4, rgb('skinDark'));
  fillRect(c, 31, 18, 2, 4, rgb('skinDark'));
  // Side-parted black hair (no hat)
  fillEllipse(c, 24, 10, 9, 5, rgb('shadow'));
  fillRect(c, 15, 10, 2, 7, rgb('shadow'));
  fillRect(c, 31, 10, 2, 7, rgb('shadow'));
  fillRect(c, 18, 7, 2, 4, rgb('stoneDark')); // hair part
  fillRect(c, 21, 9, 8, 2, rgb('stoneDark'));
  // Round glasses (kính tròn)
  for (let gx of [19, 28]) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (Math.abs(dx) === 2 && Math.abs(dy) === 2) continue;
      const border = Math.abs(dx) === 2 || Math.abs(dy) === 2;
      c.set(gx + dx, 19 + dy, border ? rgb('ink') : rgb('paper'));
    }
    c.set(gx, 19, rgb('ink'));
    c.set(gx - 1, 18, rgb('flame'));
  }
  fillRect(c, 22, 18, 4, 1, rgb('ink')); // bridge
  fillRect(c, 23, 22, 2, 2, rgb('skinDark'));
  fillRect(c, 22, 26, 4, 1, rgb('skinDark'));
}

function drawPortraitUtRen(c) {
  // Medium shoulders, garb + brown leather apron
  fillEllipse(c, 24, 39, 14.5, 8.5, rgb('garb'));
  fillRect(c, 15, 33, 18, 8, rgb('wood'));
  fillRect(c, 17, 34, 5, 6, rgb('woodLight'));
  fillRect(c, 15, 32, 3, 3, rgb('woodLight'));
  fillRect(c, 30, 32, 3, 3, rgb('woodLight'));
  fillRect(c, 20, 28, 8, 6, rgb('skinDark'));
  // Hair braid on viewer's right (matching sprite)
  for (let y = 16; y <= 35; y += 3) {
    fillEllipse(c, 33 + (y % 2), y, 2.5, 2.2, rgb('shadow'));
    c.set(33, y, rgb('stoneDark'));
  }
  fillRect(c, 32, 34, 3, 2, rgb('brick')); // braid tie
  // Oval face
  fillEllipse(c, 24, 20, 8.5, 9.5, rgb('skin'));
  fillEllipse(c, 22, 18, 5, 5.5, rgb('skinLight'));
  fillRect(c, 15, 19, 2, 4, rgb('skinDark'));
  // High hair bun + brick-red headband
  fillEllipse(c, 24, 6.5, 5, 3.5, rgb('shadow'));
  fillRect(c, 22, 5, 3, 2, rgb('stoneDark'));
  fillEllipse(c, 24, 11.5, 9, 4, rgb('shadow'));
  fillRect(c, 14, 11, 20, 4, rgb('brick'));
  fillRect(c, 15, 14, 18, 1, rgb('brickDark'));
  fillRect(c, 33, 12, 4, 3, rgb('brick')); // headband knot
  // Determined eyes & mouth
  fillRect(c, 18, 17, 3, 1, rgb('ink')); fillRect(c, 27, 17, 3, 1, rgb('ink'));
  drawEye(c, 18, 19); drawEye(c, 27, 19);
  fillRect(c, 23, 22, 2, 2, rgb('skinDark'));
  fillRect(c, 22, 26, 4, 1, rgb('skinDark'));
}

function drawPortraitCaiHua(c) {
  // Broad military shoulders, dark khaki + blue/gold sash tabs
  fillEllipse(c, 24, 39, 17, 9, rgb('khakiDark'));
  fillEllipse(c, 19, 36, 7, 4, rgb('khaki'));
  fillRect(c, 15, 34, 18, 7, rgb('sash')); // khố xanh / collar sash
  fillRect(c, 15, 34, 18, 1, rgb('maiGold')); // viền vàng
  fillRect(c, 19, 28, 10, 6, rgb('skinDark'));
  // Stern square face
  fillEllipse(c, 24, 20, 9.5, 9.5, rgb('skin'));
  fillEllipse(c, 22, 18, 5, 5, rgb('skinLight'));
  fillRect(c, 14, 18, 2, 5, rgb('skinDark'));
  fillRect(c, 32, 18, 2, 5, rgb('skinDark'));
  // Stiff kepi cap (mũ kê-pi cứng)
  fillRect(c, 14, 5, 20, 7, rgb('khakiDark'));
  fillRect(c, 15, 5, 12, 3, rgb('khaki'));
  fillRect(c, 14, 10, 20, 2, rgb('shadow'));
  fillRect(c, 22, 7, 4, 4, rgb('maiGold')); // gold badge
  fillEllipse(c, 24, 13, 11.5, 2, rgb('shadow')); // stiff visor
  for (let x = 14; x < 34; x++) c.set(x, 14, rgb('ink'));
  // Heavy brow, eyes, mustache
  fillRect(c, 17, 16, 4, 2, rgb('shadow')); fillRect(c, 27, 16, 4, 2, rgb('shadow'));
  drawEye(c, 18, 18); drawEye(c, 27, 18);
  fillRect(c, 23, 21, 2, 2, rgb('skinDark'));
  fillRect(c, 19, 24, 10, 2, rgb('shadow')); // ria mép
  fillRect(c, 20, 24, 8, 1, rgb('ink'));
}

function drawPortraitTuKeo(c) {
  // Medium-lean shoulders, prison garb + white/plaster shoulder cloth
  fillEllipse(c, 24, 39, 14.5, 8.5, rgb('garb'));
  fillEllipse(c, 29, 37, 6, 4, rgb('garbLight'));
  fillRect(c, 10, 32, 8, 9, rgb('paper')); // khăn vắt vai (left)
  fillRect(c, 12, 34, 4, 7, rgb('plaster'));
  fillRect(c, 20, 28, 8, 6, rgb('skinDark'));
  // Gaunt face
  fillEllipse(c, 24, 20, 8.5, 9.5, rgb('skin'));
  fillEllipse(c, 22, 17, 4.5, 4.5, rgb('skinLight'));
  fillRect(c, 16, 22, 2, 4, rgb('skinDark')); // hollow cheek shadows
  fillRect(c, 30, 22, 2, 4, rgb('skinDark'));
  fillRect(c, 15, 19, 2, 4, rgb('skinDark'));
  fillRect(c, 31, 19, 2, 4, rgb('skinDark'));
  // Short messy hair
  fillEllipse(c, 24, 10, 8.5, 4, rgb('shadow'));
  fillRect(c, 16, 11, 2, 3, rgb('shadow'));
  fillRect(c, 30, 11, 2, 3, rgb('shadow'));
  fillRect(c, 20, 7, 5, 2, rgb('stoneDark'));
  // Watchful sideways glance
  fillRect(c, 18, 17, 3, 1, rgb('ink')); fillRect(c, 27, 17, 3, 1, rgb('ink'));
  drawEye(c, 18, 19, 1); drawEye(c, 27, 19, 1);
  fillRect(c, 23, 21, 2, 3, rgb('skinDark'));
  fillRect(c, 22, 26, 4, 1, rgb('skinDark'));
}

function buildPortraitsSheet() {
  const defs = [
    ['ti_sao', 'tiYellow', 'tiDark', drawPortraitTiSao],
    ['hai_lo', 'paper', 'plaster', drawPortraitHaiLo],
    ['thay_khai', 'shadow', 'stoneDark', drawPortraitThayKhai],
    ['ut_ren', 'brick', 'brickDark', drawPortraitUtRen],
    ['cai_hua', 'sash', 'maiGold', drawPortraitCaiHua],
    ['tu_keo', 'stone', 'stoneDark', drawPortraitTuKeo],
  ];
  // Add subtle gold top stripe on cai_hua bottom bar after frame creation
  const sheet = new Canvas(48 * defs.length, 48);
  defs.forEach(([key, c1, c2, fn], i) => {
    const p = makePortraitFrame(c1, c2, fn);
    if (key === 'cai_hua') {
      for (let x = 1; x <= 46; x++) p.set(x, 42, rgb('maiGold'));
    } else if (key === 'hai_lo') {
      // subtle border inside paper bar so white key bar reads clearly
      for (let x = 3; x <= 44; x += 4) p.set(x, 44, rgb('plaster'));
    }
    sheet.blit(p, i * 48, 0);
  });
  return sheet;
}

// ------------------------------------------------------------------ 4. Forge sparks 16x16 x 4 frames
const SPARK_FRAMES = [
  [
    '................',
    '................',
    '................',
    '.......Y........',
    '.....y.F.y......',
    '......YFY.......',
    '...Y..FFF..Y....',
    '....yFFFFFy.....',
    '...yFFFFFFFy....',
    '....yFFFFFy.....',
    '...Y..FFF..Y....',
    '......YFY.......',
    '.....y.F.y......',
    '.......Y........',
    '................',
    '................',
  ],
  [
    '................',
    '.......y........',
    '...y.........y..',
    '.....Y...Y......',
    '..Y...F.F...Y...',
    '.....Y.F.Y......',
    '.y..F.FFF.F..y..',
    '....FFFFFFF.....',
    '..y.FFF.FFF.y...',
    '....FFFFFFF.....',
    '.y..F.FFF.F..y..',
    '.....Y.F.Y......',
    '..Y...F.F...Y...',
    '.....Y...Y......',
    '...y.........y..',
    '.......y........',
  ],
  [
    '..t..........t..',
    '.......Y........',
    '....Y.....Y.....',
    '.y...........y..',
    '...y...Y...y....',
    '.....Y...Y......',
    '.......F........',
    '.Y...F...F...Y..',
    '.......F........',
    '.....Y...Y......',
    '...y...Y...y....',
    '.y...........y..',
    '....Y.....Y.....',
    '.......Y........',
    '..t..........t..',
    '................',
  ],
  [
    '.t............t.',
    '......t.........',
    '..y..........y..',
    '...........t....',
    '....t...........',
    '................',
    't............y..',
    '.......y........',
    '................',
    '..y............t',
    '................',
    '..........t.....',
    '....t...........',
    '.y..........y...',
    '........t.......',
    '................',
  ],
];

function buildForgeSparkSheet() {
  const sheet = new Canvas(16 * SPARK_FRAMES.length, 16);
  SPARK_FRAMES.forEach((rows, i) => sheet.blit(spr(rows, `spark${i}`), i * 16, 0));
  return sheet;
}

// ------------------------------------------------------------------ 5. Mask badge 60x22 x 3 frames (che -1, che -2, che -3)
const BADGE_W = 60, BADGE_H = 22;
function badgeFrame(n) {
  const c = new Canvas(BADGE_W, BADGE_H);
  for (let y = 0; y < BADGE_H; y++) for (let x = 0; x < BADGE_W; x++) {
    const corner = (x === 0 || x === BADGE_W - 1) && (y === 0 || y === BADGE_H - 1);
    if (corner) continue;
    const rim = x === 0 || y === 0 || x === BADGE_W - 1 || y === BADGE_H - 1;
    c.set(x, y, rim ? rgb('tiYellow') : rgb('ink'));
  }
  for (let y = 2; y < BADGE_H - 2; y++) for (let x = 2; x < 12; x++) if ((x + y) % 4 === 0) c.set(x, y, rgb('tiYellow'));
  for (let y = 2; y < BADGE_H - 2; y++) c.set(12, y, rgb('tiDark'));
  const text = `che −${n}`;
  const w = measure(text);
  drawText(c, text, 14 + Math.floor((BADGE_W - 16 - w) / 2), 2, rgb('tiYellow'));
  return c;
}
function buildBadgeSheet3() {
  const frames = [badgeFrame(1), badgeFrame(2), badgeFrame(3)];
  const sheet = new Canvas(BADGE_W * frames.length, BADGE_H);
  frames.forEach((f, i) => sheet.blit(f, i * BADGE_W, 0));
  return sheet;
}

// ------------------------------------------------------------------ 6. Palette audit & grayscale helper
const ALLOWED_RGB = new Set(PALETTE.map(([, , h]) => h.toLowerCase()));
function assertPalette(canvas, label) {
  for (let i = 0; i < canvas.data.length; i += 4) {
    if (canvas.data[i + 3] === 0) continue;
    if (canvas.data[i + 3] !== 255) throw new Error(`${label}: semi-transparent pixel alpha=${canvas.data[i + 3]}`);
    const hex = '#' + [canvas.data[i], canvas.data[i + 1], canvas.data[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    if (!ALLOWED_RGB.has(hex)) throw new Error(`${label}: off-palette color ${hex}`);
  }
}
function grayscale(c) {
  const o = new Canvas(c.w, c.h); o.data.set(c.data);
  for (let p = 0; p < o.data.length; p += 4) {
    const l = Math.round(0.299 * o.data[p] + 0.587 * o.data[p + 1] + 0.114 * o.data[p + 2]);
    o.data[p] = o.data[p + 1] = o.data[p + 2] = l;
  }
  return o;
}

// ------------------------------------------------------------------ main
function main() {
  // 1. Extra character sheets + anims-extra.json
  const extraSheets = {};
  const animsExtra = {};
  for (const key of Object.keys(EXTRA_CHARACTERS)) {
    const { sheet, anims, frames } = buildExtraSheet(key);
    assertPalette(sheet, `sprites/${key}.png`);
    sheet.save(path.join(OUT, 'sprites', `${key}.png`));
    extraSheets[key] = sheet;
    animsExtra[key] = { texture: `spr-${key}`, frameWidth: FW, frameHeight: FH, frames, anims };
  }
  fs.writeFileSync(path.join(OUT, 'sprites', 'anims-extra.json'), JSON.stringify(animsExtra, null, 2) + '\n');

  // 2. Items sheet
  const itemsSheet = buildItemsSheet();
  assertPalette(itemsSheet, 'sprites/items.png');
  itemsSheet.save(path.join(OUT, 'sprites', 'items.png'));

  // 3. Portraits sheet
  const portraitsSheet = buildPortraitsSheet();
  assertPalette(portraitsSheet, 'ui/portraits.png');
  portraitsSheet.save(path.join(OUT, 'ui', 'portraits.png'));

  // 4. Forge sparks VFX
  const sparkSheet = buildForgeSparkSheet();
  assertPalette(sparkSheet, 'vfx/forge-spark.png');
  sparkSheet.save(path.join(OUT, 'vfx', 'forge-spark.png'));

  // 5. Mask badge 3-frame (che -1, che -2, che -3)
  const badgeSheet = buildBadgeSheet3();
  assertPalette(badgeSheet, 'ui/mask-badge.png');
  badgeSheet.save(path.join(OUT, 'ui', 'mask-badge.png'));

  // 6. Preview image docs/preview/m1-extra.png (native canvas scaled x3)
  const PW = 364, PH = 460;
  const pv = new Canvas(PW, PH, rgb('paper'));

  // Row A: 6 portraits (1x color + 1x grayscale)
  pv.fillRect(0, 0, PW, 108, rgb('stoneDark'));
  pv.blit(portraitsSheet, 4, 4);
  pv.blit(grayscale(portraitsSheet), 4, 56);

  // Row B: 14 item icons (on paper and on stoneDark)
  pv.blit(itemsSheet, 4, 114);
  pv.fillRect(0, 134, PW, 22, rgb('stoneDark'));
  pv.blit(itemsSheet, 4, 137);

  // Row C: forge sparks (on dark) + mask-badge (3 frames)
  pv.fillRect(240, 112, 76, 22, rgb('stoneDark'));
  pv.blit(sparkSheet, 244, 115);
  pv.fillRect(0, 160, PW, 28, rgb('shadow'));
  pv.blit(badgeSheet, 4, 163);

  // Row D: 5 extra character sheets on paper & dark stone
  const charKeys = Object.keys(extraSheets);
  charKeys.forEach((k, idx) => {
    const y = 194 + idx * 52;
    pv.fillRect(0, y, PW, 26, rgb('paper'));
    pv.blit(extraSheets[k], 4, y + 1);
    pv.fillRect(0, y + 26, PW, 26, rgb('stoneDark'));
    pv.blit(extraSheets[k], 4, y + 27);
  });

  pv.scaled(3).save(path.join(PREVIEW, 'm1-extra.png'));

  console.log('extra sprites:', charKeys.map((k) => `${k}(${animsExtra[k].frames})`).join(' '));
  console.log(`portraits: ${portraitsSheet.w}x${portraitsSheet.h} (6) · items: ${itemsSheet.w}x${itemsSheet.h} (${ITEMS.length})`);
  console.log(`forge-spark: ${sparkSheet.w}x${sparkSheet.h} (${SPARK_FRAMES.length}) · mask-badge: ${badgeSheet.w}x${badgeSheet.h} (3)`);
}

main();
