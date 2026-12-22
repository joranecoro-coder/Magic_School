import { equipmentCoefficientHundredths, personalPointsHundredths, SLOT_ORDER } from '../../shared/constants';
import type { EquipmentSlot, Item } from '../../shared/types';
import type { AppContent } from '../content';
import type { Db } from '../db';

export interface EquipmentRow {
  slot: EquipmentSlot;
  item_id: string | null;
}

export function emptyEquipment(): Record<EquipmentSlot, string | null> {
  return { hat: null, mantle: null, wand: null, broom: null, pet: null };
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

export function grantInventoryItem(db: Db, playerId: number, itemId: string, nowIso: string): void {
  db
    .prepare(
      `INSERT INTO inventory (player_id, item_id, quantity, first_acquired_at, last_acquired_at)
       VALUES (?, ?, 1, ?, ?)
       ON CONFLICT(player_id, item_id) DO NOTHING`,
    )
    .run(playerId, itemId, nowIso, nowIso);
}

export function starterMantle(content: AppContent, houseSlug: string | null): Item | null {
  if (!houseSlug) return null;
  return (
    content.items.find(
      (item) => item.rarity === 'common' && item.type === 'mantle' && item.houseSlug === houseSlug,
    ) ?? null
  );
}

export function starterBroom(content: AppContent): Item | null {
  const explicit = content.itemById.get('broom-starter');
  if (explicit && explicit.type === 'broom' && explicit.rarity === 'common' && !explicit.lootable) return explicit;
  return content.items.find((item) => item.type === 'broom' && item.rarity === 'common' && !item.lootable) ?? null;
}

/** Базовый серый набор: стартовые обычные вещи (не из сундуков), кроме чужих домовых мантий. */
export function starterCollection(content: AppContent, houseSlug: string | null): Item[] {
  return content.items.filter(
    (item) =>
      item.rarity === 'common' &&
      !item.lootable &&
      (item.type !== 'mantle' || !item.houseSlug || item.houseSlug === houseSlug),
  );
}

/**
 * Выдаёт базовый набор один раз за аккаунт: факт выдачи фиксируется в starter_grants,
 * чтобы стёртые в пыль обычные вещи не возвращались при следующем открытии гардероба.
 */
export function grantStarterCollection(
  db: Db,
  content: AppContent,
  playerId: number,
  houseSlug: string | null,
  nowIso: string,
): boolean {
  const already = db.prepare('SELECT 1 AS ok FROM starter_grants WHERE player_id = ?').get(playerId);
  if (already) return false;
  for (const item of starterCollection(content, houseSlug)) {
    grantInventoryItem(db, playerId, item.id, nowIso);
  }
  db.prepare('INSERT OR IGNORE INTO starter_grants (player_id, granted_at) VALUES (?, ?)').run(playerId, nowIso);
  return true;
}

/**
 * Полный образ игрока для отрисовки: надетые предметы плюс стартовые
 * мантия (по дому) и метла, даже если слот ещё не был создан в БД.
 * Палочка без надетого предмета берётся из starterWand (см. MeResponse).
 */
export function resolveEquipped(
  content: AppContent,
  db: Db,
  playerId: number,
  houseSlug: string | null,
): Record<EquipmentSlot, Item | null> {
  const equipment = readEquipment(db, playerId);
  const valid = (slot: EquipmentSlot): Item | null => {
    const item = equipment[slot] ? content.itemById.get(equipment[slot]!) : undefined;
    return item && item.type === slot ? item : null;
  };
  return {
    hat: valid('hat'),
    mantle: valid('mantle') ?? starterMantle(content, houseSlug),
    wand: valid('wand'),
    broom: valid('broom') ?? starterBroom(content),
    pet: valid('pet'),
  };
}

/** Суммарный коэффициент надетых вещей в сотых (1.9 → 190). */
export function equippedCoefficientHundredths(
  content: AppContent,
  db: Db,
  playerId: number,
  houseSlug: string | null,
): number {
  return equipmentCoefficientHundredths(resolveEquipped(content, db, playerId, houseSlug));
}

/** Личные очки в сотых от базовых очков дома с учётом коэффициента образа. */
export function personalAwardHundredths(basePoints: number, coefficientHundredths: number): number {
  return personalPointsHundredths(basePoints, coefficientHundredths);
}
