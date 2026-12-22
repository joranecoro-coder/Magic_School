import type { EquipmentSlot, Item, ItemType, Rarity } from './types';

export const RARITY_META: Record<
  Rarity,
  { label: string; adjective: string; dust: number; order: number; coefficient: number; color: string }
> = {
  common: { label: 'Обычный', adjective: 'Обычная находка', dust: 5, order: 1, coefficient: 1.0, color: '#B8BDCC' },
  rare: { label: 'Редкий', adjective: 'Редкая находка', dust: 12, order: 2, coefficient: 1.1, color: '#6EA8FF' },
  epic: { label: 'Эпический', adjective: 'Эпическая находка', dust: 30, order: 3, coefficient: 1.3, color: '#B78CFF' },
  mythic: { label: 'Мифический', adjective: 'Мифическая находка', dust: 200, order: 4, coefficient: 1.5, color: '#F2C05C' },
};

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  hat: 'Шляпа',
  mantle: 'Мантия',
  wand: 'Палочка',
  broom: 'Метла',
  pet: 'Питомец',
};

export const SLOT_LABELS: Record<EquipmentSlot, string> = {
  hat: 'Шляпа',
  mantle: 'Мантия',
  wand: 'Палочка',
  broom: 'Метла',
  pet: 'Питомец',
};

/** Слоты слева и справа от ученика в гардеробе. */
export const SLOT_ORDER: EquipmentSlot[] = ['hat', 'mantle', 'wand', 'broom', 'pet'];

/**
 * Суммарный коэффициент образа: обычные предметы дают 1.0, остальные —
 * бонус сверх единицы. Бонусы складываются: 1 + 0.1 + 0.3 + 0.5 = 1.9.
 * Возвращает сотые доли, чтобы не терять точность при 1.1 / 1.3 / 1.5.
 */
export function equipmentCoefficientHundredths(equipped: Partial<Record<EquipmentSlot, { rarity: Rarity } | null>>): number {
  return Object.values(equipped).reduce((total, item) => {
    if (!item) return total;
    return total + Math.round(RARITY_META[item.rarity].coefficient * 100) - 100;
  }, 100);
}

/**
 * Вещи, которые выдаются в начале игры и которые нельзя стереть в пыль:
 * учебная метла и стартовая мантия своего дома. Остальные обычные вещи можно стирать.
 */
export function isProtectedStarterItem(item: Pick<Item, 'id' | 'type' | 'rarity' | 'houseSlug'>): boolean {
  if (item.id === 'broom-starter') return true;
  return item.type === 'mantle' && item.rarity === 'common' && Boolean(item.houseSlug);
}

/** Личные очки в сотых: база × коэффициент, без округления до целых. */
export function personalPointsHundredths(basePoints: number, coefficientHundredths: number): number {
  return Math.round(basePoints * coefficientHundredths);
}
