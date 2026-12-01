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
