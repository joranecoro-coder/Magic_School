import { equipmentCoefficientHundredths, personalPointsHundredths, SLOT_ORDER } from '../../shared/constants';
import type { EquipmentSlot, Item, ItemType } from '../../shared/types';
import type { AppContent } from '../content';
import type { Db } from '../db';

export function isEquipmentSlot(type: ItemType): type is EquipmentSlot {
  return type === 'broom' || type === 'artifact' || type === 'pet' || type === 'grimoire';
}

export interface EquipmentRow {
  slot: EquipmentSlot;
  item_id: string | null;
}

export function emptyEquipment(): Record<EquipmentSlot, string | null> {
  return { broom: null, artifact: null, pet: null, grimoire: null };
}

export function readEquipment(db: Db, playerId: number): Record<EquipmentSlot, string | null> {
  const rows = db.prepare('SELECT slot, item_id FROM equipment WHERE player_id = ?').all(playerId) as unknown as EquipmentRow[];
  const equipment = emptyEquipment();
  for (const row of rows) {
    if ((SLOT_ORDER as string[]).includes(row.slot)) equipment[row.slot] = row.item_id;
  }
  return equipment;
}

export function setEquipmentSlot(db: Db, playerId: number, slot: EquipmentSlot, itemId: string | null, nowIso: string): void {
  db
    .prepare(
      `INSERT INTO equipment (player_id, slot, item_id, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(player_id, slot) DO UPDATE SET item_id = excluded.item_id, updated_at = excluded.updated_at`,
    )
    .run(playerId, slot, itemId, nowIso);
}

/** Множество открытых навсегда предметов игрока (user_collection). */
export function unlockedItemIds(db: Db, playerId: number): Set<string> {
  const rows = db.prepare('SELECT item_id FROM user_collection WHERE player_id = ?').all(playerId) as unknown as { item_id: string }[];
  return new Set(rows.map((row) => row.item_id));
}

/** Добавляет предмет в вечную коллекцию. Возвращает true, если предмет выпал впервые. */
export function unlockItem(db: Db, playerId: number, itemId: string, nowIso: string): boolean {
  const info = db
    .prepare(
      `INSERT INTO user_collection (player_id, item_id, unlocked_at)
       VALUES (?, ?, ?)
       ON CONFLICT(player_id, item_id) DO NOTHING`,
    )
    .run(playerId, itemId, nowIso);
  return Number(info.changes) > 0;
}

/**
 * Полный образ игрока для отрисовки и множителя: только открытые предметы,
 * надетые в свои слоты. Пустой слот даёт 0 бонуса, база множителя — 1.00.
 */
export function resolveEquipped(
  content: AppContent,
  db: Db,
  playerId: number,
): Record<EquipmentSlot, Item | null> {
  const equipment = readEquipment(db, playerId);
  const unlocked = unlockedItemIds(db, playerId);
  const valid = (slot: EquipmentSlot): Item | null => {
    const item = equipment[slot] ? content.itemById.get(equipment[slot]!) : undefined;
    if (!item || item.type !== slot || !unlocked.has(item.id)) return null;
    return item;
  };
  return {
    broom: valid('broom'),
    artifact: valid('artifact'),
    pet: valid('pet'),
    grimoire: valid('grimoire'),
  };
}

/** Суммарный множитель надетых вещей в сотых (1.05 → 105). */
export function equippedCoefficientHundredths(
  content: AppContent,
  db: Db,
  playerId: number,
): number {
  return equipmentCoefficientHundredths(resolveEquipped(content, db, playerId));
}

/** Личные очки в сотых от базовых очков дома с учётом множителя. */
export function personalAwardHundredths(basePoints: number, coefficientHundredths: number): number {
  return personalPointsHundredths(basePoints, coefficientHundredths);
}

/**
 * Награда за одно ежедневное задание: 100 × множитель очков факультету
 * и фиксированное количество пыли. Возвращает значения в целых очках/пыли.
 */
export function dailyTaskReward(
  content: AppContent,
  db: Db,
  playerId: number,
  basePoints = content.config.studyRewardPoints,
  dustReward = content.config.dailyTaskDustReward,
): { coefficientHundredths: number; pointsAwarded: number; personalHundredths: number; dustAwarded: number } {
  const coefficientHundredths = equippedCoefficientHundredths(content, db, playerId);
  const pointsAwarded = Math.round((basePoints * coefficientHundredths) / 100);
  return {
    coefficientHundredths,
    pointsAwarded,
    personalHundredths: pointsAwarded * 100,
    dustAwarded: dustReward,
  };
}
