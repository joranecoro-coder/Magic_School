import type { EquipmentSlot, ItemType, Rarity } from './types';

export const RARITY_META: Record<Rarity, { label: string; adjective: string; dust: number; order: number }> = {
  common: { label: 'Обычный', adjective: 'Обычная находка', dust: 5, order: 1 },
  rare: { label: 'Редкий', adjective: 'Редкая находка', dust: 12, order: 2 },
  epic: { label: 'Эпический', adjective: 'Эпическая находка', dust: 30, order: 3 },
  legendary: { label: 'Легендарный', adjective: 'Легендарная находка', dust: 80, order: 4 },
  mythic: { label: 'Мифический', adjective: 'Мифическая находка', dust: 200, order: 5 },
};

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  mantle: 'Мантия',
  wand: 'Палочка',
  broom: 'Метла',
  pet: 'Питомец',
  frame: 'Сияние',
};

export const SLOT_LABELS: Record<EquipmentSlot, string> = {
  mantle: 'Мантия',
  wand: 'Палочка',
  broom: 'Метла',
  pet: 'Питомец',
  frame: 'Сияние',
};

export const SLOT_ORDER: EquipmentSlot[] = ['mantle', 'wand', 'broom', 'pet', 'frame'];
