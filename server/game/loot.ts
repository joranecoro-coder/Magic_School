import type { Chest, ChestRarityOdds, ChestView, Item, Rarity } from '../../shared/types';
import { RARITY_META, RARITY_ORDER, UNOWNED_ITEM_WEIGHT_MULTIPLIER } from '../../shared/constants';
import type { AppContent } from '../content';

const NO_OWNED_ITEMS: ReadonlySet<string> = new Set();

export interface ChestRollResult {
  itemId: string;
  rarity: Rarity;
  forcedByPity: boolean;
  counterBefore: number;
  counterAfter: number;
}

/** Выбор взвешенного элемента. random — число в [0, 1). */
export function pickWeighted<T extends { weight: number }>(entries: T[], random: number): T {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  if (total <= 0 || entries.length === 0) throw new Error('Пустая таблица выпадения сундука');
  const clamped = Math.min(Math.max(random, 0), 0.999999999999);
  let threshold = clamped * total;
  for (const entry of entries) {
    threshold -= entry.weight;
    if (threshold < 0) return entry;
  }
  return entries[entries.length - 1]!;
}

/** Шансы редкостей сундука по весам его таблицы. */
function rarityWeights(chest: Chest, itemById: Map<string, Item>): { rarity: Rarity; weight: number }[] {
  const byRarity = new Map<Rarity, number>();
  for (const entry of chest.entries) {
    const rarity = itemById.get(entry.itemId)?.rarity;
    if (!rarity) continue;
    byRarity.set(rarity, (byRarity.get(rarity) ?? 0) + entry.weight);
  }
  return RARITY_ORDER.filter((rarity) => (byRarity.get(rarity) ?? 0) > 0).map((rarity) => ({
    rarity,
    weight: byRarity.get(rarity) ?? 0,
  }));
}

/**
 * Открытие сундука:
 * 1) по шансам определяется редкость (или гарантия pity);
 * 2) из всех предметов этой редкости равномерно выбирается один.
 * Счётчик pity растёт при открытии и сбрасывается, когда выпала гарантийная редкость.
 */
export function rollChest(
  chest: Chest,
  counter: number,
  content: Pick<AppContent, 'items' | 'itemById'>,
  randomRarity: number,
  randomItem: number = randomRarity,
  ownedItemIds: ReadonlySet<string> = NO_OWNED_ITEMS,
): ChestRollResult {
  const safeCounter = Math.max(0, counter);
  const forcedByPity = Boolean(chest.pity && safeCounter + 1 >= chest.pity.every);
  let rarity: Rarity;
  if (forcedByPity && chest.pity) {
    rarity = chest.pity.rarity;
  } else {
    const weights = rarityWeights(chest, content.itemById);
    rarity = pickWeighted(weights, randomRarity).rarity;
  }
  const pool = content.items.filter((item) => item.rarity === rarity);
  if (pool.length === 0) throw new Error(`Нет предметов редкости ${rarity}`);
  const candidates = pool.map((item) => ({
    item,
    weight: ownedItemIds.has(item.id) ? 1 : UNOWNED_ITEM_WEIGHT_MULTIPLIER,
  }));
  const item = pickWeighted(candidates, randomItem).item;
  const counterAfter = chest.pity ? (rarity === chest.pity.rarity ? 0 : safeCounter + 1) : 0;
  return {
    itemId: item.id,
    rarity,
    forcedByPity,
    counterBefore: safeCounter,
    counterAfter,
  };
}

function cleanPercent(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function chestOdds(chest: Chest): { itemId: string; weight: number; percent: number }[] {
  const total = chest.entries.reduce((sum, entry) => sum + entry.weight, 0);
  return chest.entries.map((entry) => ({
    itemId: entry.itemId,
    weight: entry.weight,
    percent: total > 0 ? cleanPercent((entry.weight / total) * 100) : 0,
  }));
}

/** Суммарные шансы редкостей в сундуке (в процентах). */
export function chestRarityOdds(chest: Chest, itemById: Map<string, Item>): ChestRarityOdds[] {
  const total = chest.entries.reduce((sum, entry) => sum + entry.weight, 0);
  const byRarity = new Map<Rarity, number>();
  for (const entry of chest.entries) {
    const rarity = itemById.get(entry.itemId)?.rarity;
    if (!rarity) continue;
    byRarity.set(rarity, (byRarity.get(rarity) ?? 0) + entry.weight);
  }
  return RARITY_ORDER.filter((rarity) => byRarity.has(rarity)).map((rarity) => ({
    rarity,
    percent: total > 0 ? cleanPercent(((byRarity.get(rarity) ?? 0) / total) * 100) : 0,
  }));
}

/** Публичное представление сундука: только проценты, без внутренних весов. */
export function toChestView(chest: Chest, itemById: Map<string, Item>): ChestView {
  const { entries: _entries, ...rest } = chest;
  const odds = chestOdds(chest);
  return {
    ...rest,
    entries: odds.map((entry) => ({ itemId: entry.itemId, percent: entry.percent })),
    rarityOdds: chestRarityOdds(chest, itemById),
  };
}

export function rarityLabel(rarity: Rarity): string {
  return RARITY_META[rarity].label;
}
