/**
 * Bảng ký tự ô cho lưới bản đồ (src/data/levels*.ts). Chủ sở hữu: level-designer (thêm ký tự),
 * pixel-artist (chỉ số khung `frame` trong tiles-prison). Logic chỉ đọc các thuộc tính dưới đây.
 *
 * - solid: chặn di chuyển (hitbox chân 10×6 px). Va chạm do T-004 cài, dùng sim/level.ts.
 * - blocksSight: chặn đường nhìn của nón nhìn.
 * - sound: loại vật cản tiếng/giọng khi một đường thẳng đi qua ô này (GDD 5.1, 5.8.4):
 *     'stone' = tường đá (đếm theo bức tường), 'bars' = song sắt ×0,5, 'wood' = cửa gỗ ×0,75 [M2], 'iron' = cửa sắt.
 * - crawl: ô thoáng / khe — chỉ nhân vật có kỹ năng Chui (Tí) đi qua được.
 */
export type SoundObstacle = 'stone' | 'bars' | 'wood' | 'iron' | null;

export interface TileDef {
  name: string;
  /** Khung trong spritesheet `tiles-prison` (16×16). */
  frame: number;
  solid: boolean;
  blocksSight: boolean;
  sound: SoundObstacle;
  crawl?: boolean;
}

export const TILE_DEFS: Record<string, TileDef> = {
  ' ': { name: 'Ngoài bản đồ', frame: 2, solid: true, blocksSight: true, sound: 'stone' },
  '.': { name: 'Sàn đá', frame: 0, solid: false, blocksSight: false, sound: null },
  ',': { name: 'Sân đất', frame: 1, solid: false, blocksSight: false, sound: null },
  '#': { name: 'Tường đá', frame: 2, solid: true, blocksSight: true, sound: 'stone' },
  '=': { name: 'Song sắt', frame: 3, solid: true, blocksSight: false, sound: 'bars' },
  D: { name: 'Cửa gỗ (mở)', frame: 4, solid: false, blocksSight: false, sound: null },
  d: { name: 'Cửa gỗ (đóng)', frame: 4, solid: true, blocksSight: true, sound: 'wood' },
  I: { name: 'Cửa sắt (mở)', frame: 5, solid: false, blocksSight: false, sound: null },
  i: { name: 'Cửa sắt (khóa)', frame: 5, solid: true, blocksSight: false, sound: 'iron' },
  V: { name: 'Ô thoáng 12 px', frame: 6, solid: true, blocksSight: true, sound: 'stone', crawl: true },
  _: { name: 'Rào thấp / mép mái', frame: 8, solid: true, blocksSight: false, sound: null },
  // T-033 (chỉ bản đồ `full`, K4). `frame` tạm mượn khung có sẵn — chờ pixel-artist vẽ khung riêng.
  // Gốc cây bãi lạch (phi lao, dứa dại, bàng = 6 điểm W4): đặc, che đèn pha/nón nhìn, KHÔNG tính là tường khi dò tiếng.
  Y: { name: 'Gốc cây bãi lạch', frame: 2, solid: true, blocksSight: true, sound: null },
  // Chòi gác cổng phụ (chỗ Bảy Thận đứng Đêm 30): đi được nhưng chặn nhìn — người trong chòi không nhìn ra ngoài.
  C: { name: 'Chòi gác cổng phụ', frame: 0, solid: false, blocksSight: true, sound: null },
};

/** Ký tự dùng khi gặp ký tự lạ hoặc ngoài biên. */
export const OUT_OF_BOUNDS_TILE = ' ';
