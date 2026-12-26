import type { EquipmentSlot, Item, ItemType, Rarity } from './types';

export const RARITY_META: Record<
  Rarity,
  { label: string; adjective: string; dust: number; order: number; coefficient: number; bonus: number; color: string }
> = {
  common: { label: 'Обычный', adjective: 'Обычная находка', dust: 50, order: 1, coefficient: 1.05, bonus: 0.05, color: '#B8BDCC' },
  elite: { label: 'Элитный', adjective: 'Элитная находка', dust: 120, order: 2, coefficient: 1.1, bonus: 0.1, color: '#9B8CFF' },
  mythic: { label: 'Мифический', adjective: 'Мифическая находка', dust: 300, order: 3, coefficient: 1.15, bonus: 0.15, color: '#F2C05C' },
};

export const RARITY_ORDER: Rarity[] = ['common', 'elite', 'mythic'];

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  wand: 'Палочка',
  broom: 'Метла',
  pet: 'Питомец',
  artifact: 'Артефакт',
  grimoire: 'Гримуар',
};

/** Порядок типов в коллекции и гардеробе. */
export const ITEM_TYPE_ORDER: ItemType[] = ['broom', 'artifact', 'pet', 'grimoire', 'wand'];

export const SLOT_LABELS: Record<EquipmentSlot, string> = {
  broom: 'Метла',
  artifact: 'Артефакт',
  pet: 'Питомец',
  grimoire: 'Книга',
};

/** Слоты образа в гардеробе. Палочка одна на игрока и в слоты не входит. */
export const SLOT_ORDER: EquipmentSlot[] = ['broom', 'artifact', 'pet', 'grimoire'];

/**
 * Итоговый множитель игрока: база 1.00 + бонусы надетых предметов
 * (обычный +0.05, элитный +0.10, мифический +0.15), максимум 1.60.
 * Возвращает сотые доли, чтобы не терять точность.
 */
export function equipmentCoefficientHundredths(equipped: Partial<Record<EquipmentSlot, { rarity: Rarity } | null>>): number {
  return Object.values(equipped).reduce((total, item) => {
    if (!item) return total;
    return total + Math.round(RARITY_META[item.rarity].bonus * 100);
  }, 100);
}

/** Стартовых предметов больше нет: все 36 предметов открываются из сундуков. */
export function isProtectedStarterItem(_item: Pick<Item, 'rarity' | 'lootable'>): boolean {
  return false;
}

/** Личные очки в сотых: база × коэффициент, без округления до целых. */
export function personalPointsHundredths(basePoints: number, coefficientHundredths: number): number {
  return Math.round(basePoints * coefficientHundredths);
}
