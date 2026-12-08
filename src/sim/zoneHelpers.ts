import { RECIPES } from '../data/items';
export const ITEM_RECIPES_MAP = new Map(RECIPES.map((r) => [r.id, r]));
