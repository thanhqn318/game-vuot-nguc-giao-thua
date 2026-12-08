import { ItemId } from '../sim/types';

export interface ItemDef {
  id: ItemId;
  name: string;
  contraband: boolean;
  heavy: boolean;
}

export const ITEMS: Record<ItemId, ItemDef> = {
  wire: { id: 'wire', name: 'Dây thép', contraband: true, heavy: false },
  whetstone: { id: 'whetstone', name: 'Đá mài', contraband: false, heavy: true },
  file: { id: 'file', name: 'Dũa', contraband: true, heavy: false },
  file_dull: { id: 'file_dull', name: 'Dũa cùn', contraband: true, heavy: false },
  wax: { id: 'wax', name: 'Sáp nến', contraband: false, heavy: false },
  wax_mold: { id: 'wax_mold', name: 'Khuôn sáp', contraband: true, heavy: false },
  scrap_iron: { id: 'scrap_iron', name: 'Sắt vụn', contraband: false, heavy: false },
  workshop_key: { id: 'workshop_key', name: 'Chìa xưởng', contraband: true, heavy: false },
  clothesline: { id: 'clothesline', name: 'Dây phơi', contraband: false, heavy: false },
  grapple: { id: 'grapple', name: 'Dây móc', contraband: true, heavy: true },
  paper: { id: 'paper', name: 'Giấy bản', contraband: false, heavy: false },
  potato_stamp: { id: 'potato_stamp', name: 'Con dấu khoai', contraband: true, heavy: false },
  fake_pass: { id: 'fake_pass', name: 'Giấy thông hành giả', contraband: true, heavy: false },
  banh_tet: { id: 'banh_tet', name: 'Bánh tét', contraband: false, heavy: false },
  herb_pot: { id: 'herb_pot', name: 'Nồi nước lá', contraband: false, heavy: true },
};

export interface RecipeDef {
  id: 'R1' | 'R2' | 'R3' | 'R4' | 'R5';
  output: ItemId;
  inputs: ItemId[];
  craftMs: number;
  hammerHourOnly?: boolean;
}

export const RECIPES: RecipeDef[] = [
  { id: 'R1', output: 'file', inputs: ['wire', 'whetstone'], craftMs: 8000 },
  { id: 'R2', output: 'wax_mold', inputs: ['wax'], craftMs: 3000 },
  { id: 'R3', output: 'workshop_key', inputs: ['wax_mold', 'scrap_iron'], craftMs: 10000, hammerHourOnly: true },
  { id: 'R4', output: 'grapple', inputs: ['clothesline', 'scrap_iron'], craftMs: 8000 },
  { id: 'R5', output: 'fake_pass', inputs: ['paper', 'potato_stamp'], craftMs: 8000 },
];

/** Hằng số thời gian và tầm tương tác vật phẩm / chế tạo (GDD §4.2, T-005 §5.2). */
export const INTERACT_RULES = {
  interactRadiusPx: 22,
  pickupMs: 500,
  giveDirectRangePx: 16,
  giveCancelRangePx: 20,
  giveDirectMs: 1000,
  handoffBarsReachEdgePx: 8,
  handoffBarsCenterMaxPx: 32,
  handoffBarsCancelPx: 38,
  handoffBarsMs: 1500,
  pairTalkRangePx: 32,
  teachKnockRangeTiles: 2,
  teachKnockMs: 4000,
  teachKnockFromMinutes: 720,
  teachKnockToMinutes: 840,
  stashMs: 1500,
  unwrapBanhTetMs: 2000,
  placeHerbPotMs: 1000,
  herbPotDurationMs: 8000,
  cookMs: 20000,
  unlockNormalMs: 4000,
  unlockIronMs: 8000,
  pushCrateSpeedPx: 32,
  pushCrateReachPx: 4,
  clueReadMs: 1000,
  visitGiveMs: 1000,
  hammerFromMinutes: 720,
  hammerToMinutes: 840,
} as const;

export const DAILY_LIMITS = {
  herb_pot: 1,
  banh_tet: 2,
} as const;

export const STASH_CAPACITIES = {
  buong_nam: 4,
  buong_nu: 2,
} as const;
