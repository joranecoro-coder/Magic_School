import type { Chest } from '../../shared/types';

export interface ChestRollResult {
  itemId: string;
  forcedByPity: boolean;
  counterBefore: number;
  counterAfter: number;
  random: number;
}

/** Выбор взвешенного элемента. random — число в [0, 1). */
export function pickWeighted(entries: { itemId: string; weight: number }[], random: number): string {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  if (total <= 0) throw new Error('Пустая таблица выпадения сундука');
  const clamped = Math.min(Math.max(random, 0), 0.999999999999);
  let threshold = clamped * total;
  for (const entry of entries) {
    threshold -= entry.weight;
    if (threshold < 0) return entry.itemId;
  }
  return entries[entries.length - 1]!.itemId;
}

/**
 * Бросок сундука с системой гарантии (pity).
 * Если следующий бросок должен стать гарантированным — предмет из pity выдаётся принудительно.
 * Счётчик растёт при каждом открытии и сбрасывается, когда выпадает гарантированный предмет.
 */
export function rollChest(chest: Chest, counter: number, random: number): ChestRollResult {
  const safeCounter = Math.max(0, counter);
  if (chest.pity && safeCounter + 1 >= chest.pity.every) {
    return {
      itemId: chest.pity.itemId,
      forcedByPity: true,
      counterBefore: safeCounter,
      counterAfter: 0,
      random,
    };
  }
  const itemId = pickWeighted(chest.entries, random);
  const counterAfter = chest.pity ? (itemId === chest.pity.itemId ? 0 : safeCounter + 1) : 0;
  return { itemId, forcedByPity: false, counterBefore: safeCounter, counterAfter, random };
}

export function chestOdds(chest: Chest): { itemId: string; weight: number; percent: number }[] {
  const total = chest.entries.reduce((sum, entry) => sum + entry.weight, 0);
  return chest.entries.map((entry) => ({
    itemId: entry.itemId,
    weight: entry.weight,
    percent: total > 0 ? (entry.weight / total) * 100 : 0,
  }));
}
