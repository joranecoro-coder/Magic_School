import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { isProtectedStarterItem, RARITY_META, SLOT_ORDER } from '../../shared/constants';
import type {
  BuyDustChestResponse,
  DestroyItemResponse,
  DustChestUsage,
  EquipmentSlot,
  Item,
  OpenChestResponse,
  OpenedChestRecord,
  UnopenedChest,
  WardrobeItem,
  WardrobeResponse,
} from '../../shared/types';
import { getPlayerById, type AppContext, type PlayerRow } from '../context';
import { transaction } from '../db';
import { badRequest, conflict, forbidden, notFound } from '../errors';
import { equippedCoefficientHundredths, grantStarterCollection, readEquipment, setEquipmentSlot, starterBroom, starterMantle } from '../game/equipment';
import { rollChest, toChestView } from '../game/loot';
import { addDays, localTimeToUtc, weekInfo } from '../time';
import { parseBody, requireReady } from './helpers';

interface InventoryRow {
  item_id: string;
  quantity: number;
}

interface ChestRow {
  id: number;
  chest_id: string;
  source_label: string;
  acquired_at: string;
  opened_at: string | null;
  item_id: string | null;
}

const equipSchema = z.object({
  slot: z.enum(['hat', 'mantle', 'wand', 'broom', 'pet']),
  itemId: z.string().min(1).max(80).nullable(),
});

const dustChestSchema = z.object({
  chestId: z.string().min(2).max(60),
});

const destroySchema = z.object({
  itemId: z.string().min(1).max(80),
});

/** Границы текущей игровой недели (по часовому поясу академии) в UTC ISO. */
function dustWeekWindow(ctx: AppContext, nowIso: string): { startAt: string; resetAt: string } {
  const timeZone = ctx.content.config.timezone;
  const info = weekInfo(new Date(nowIso), timeZone);
  return {
    startAt: localTimeToUtc(info.weekStart, 0, timeZone).toISOString(),
    resetAt: localTimeToUtc(addDays(info.weekEnd, 1), 0, timeZone).toISOString(),
  };
}

/** Сколько раз игрок уже обменивал пыль на этот сундук с начала недели. */
function countDustChestPurchases(ctx: AppContext, playerId: number, chestId: string, weekStartIso: string): number {
  const row = ctx.db
    .prepare(
      `SELECT COUNT(*) AS used FROM player_chests
        WHERE player_id = ? AND chest_id = ? AND source_key LIKE 'dust:%' AND acquired_at >= ?`,
    )
    .get(playerId, chestId, weekStartIso) as { used: number };
  return Number(row.used);
}

function starterMantleFor(ctx: AppContext, player: PlayerRow): Item {
  const mantle = starterMantle(ctx.content, player.house_slug);
  if (!mantle) throw badRequest('CONTENT_ERROR', 'Не найдена стартовая мантия дома');
  return mantle;
}

function toWardrobeItem(item: Item, quantity: number, equipment: Record<EquipmentSlot, string | null>): WardrobeItem {
  return { item, quantity, equipped: equipment[item.type] === item.id };
}

function toUnopenedChest(ctx: AppContext, row: ChestRow): UnopenedChest | null {
  const chest = ctx.content.chestById.get(row.chest_id);
  return chest
    ? { id: Number(row.id), chestId: row.chest_id, chest, sourceLabel: row.source_label, acquiredAt: row.acquired_at }
    : null;
}

function sortInventory(a: WardrobeItem, b: WardrobeItem): number {
  const rarityDiff = RARITY_META[b.item.rarity].order - RARITY_META[a.item.rarity].order;
  if (rarityDiff !== 0) return rarityDiff;
  const typeDiff = SLOT_ORDER.indexOf(a.item.type) - SLOT_ORDER.indexOf(b.item.type);
  if (typeDiff !== 0) return typeDiff;
  return a.item.name.localeCompare(b.item.name, 'ru');
}

export function buildWardrobe(ctx: AppContext, playerId: number): WardrobeResponse {
  const player = getPlayerById(ctx.db, playerId);
  if (!player || !player.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');
  const starterWand = ctx.content.wandById.get(player.starter_wand_id ?? '');
  if (!starterWand) throw badRequest('CONTENT_ERROR', 'У игрока не найдена стартовая палочка');

  let equipment = readEquipment(ctx.db, playerId);
  const nowIso = ctx.clock().toISOString();
  // Базовый серый набор доступен каждому игроку; уже выданные вещи не трогаем.
  grantStarterCollection(ctx.db, ctx.content, playerId, player.house_slug, nowIso);
  // Самовосстановление: если мантия или метла не надеты, возвращаем стартовые.
  if (!equipment.mantle) {
    const mantle = starterMantleFor(ctx, player);
    transaction(ctx.db, () => {
      ctx.db
        .prepare(
          `INSERT INTO inventory (player_id, item_id, quantity, first_acquired_at, last_acquired_at)
           VALUES (?, ?, 1, ?, ?)
           ON CONFLICT(player_id, item_id) DO NOTHING`,
        )
        .run(playerId, mantle.id, nowIso, nowIso);
      setEquipmentSlot(ctx.db, playerId, 'mantle', mantle.id, nowIso);
    });
    equipment = { ...equipment, mantle: mantle.id };
  }
  if (!equipment.broom) {
    const broom = starterBroom(ctx.content);
    if (!broom) throw badRequest('CONTENT_ERROR', 'Не найдена стартовая метла');
    transaction(ctx.db, () => {
      ctx.db
        .prepare(
          `INSERT INTO inventory (player_id, item_id, quantity, first_acquired_at, last_acquired_at)
           VALUES (?, ?, 1, ?, ?)
           ON CONFLICT(player_id, item_id) DO NOTHING`,
        )
        .run(playerId, broom.id, nowIso, nowIso);
      setEquipmentSlot(ctx.db, playerId, 'broom', broom.id, nowIso);
    });
    equipment = { ...equipment, broom: broom.id };
  }

  const inventoryRows = ctx.db
    .prepare('SELECT item_id, quantity FROM inventory WHERE player_id = ?')
    .all(playerId) as unknown as InventoryRow[];
  const inventory = inventoryRows
    .map((row) => {
      const item = ctx.content.itemById.get(row.item_id);
      return item ? toWardrobeItem(item, Number(row.quantity), equipment) : null;
    })
    .filter((entry): entry is WardrobeItem => Boolean(entry))
    .sort(sortInventory);

  const unopenedRows = ctx.db
    .prepare(
      `SELECT id, chest_id, source_label, acquired_at, opened_at, item_id
         FROM player_chests WHERE player_id = ? AND opened_at IS NULL
        ORDER BY acquired_at ASC, id ASC`,
    )
    .all(playerId) as unknown as ChestRow[];
  const unopened: UnopenedChest[] = unopenedRows
    .map((row) => toUnopenedChest(ctx, row))
    .filter((entry): entry is UnopenedChest => Boolean(entry));

  const openedRows = ctx.db
    .prepare(
      `SELECT id, chest_id, source_label, acquired_at, opened_at, item_id
         FROM player_chests WHERE player_id = ? AND opened_at IS NOT NULL
        ORDER BY opened_at DESC, id DESC LIMIT 12`,
    )
    .all(playerId) as unknown as ChestRow[];
  const recentOpened: OpenedChestRecord[] = openedRows
    .map((row) => {
      const item = row.item_id ? ctx.content.itemById.get(row.item_id) : undefined;
      const chest = ctx.content.chestById.get(row.chest_id);
      if (!item || !chest || !row.opened_at) return null;
      return {
        id: Number(row.id),
        chestId: row.chest_id,
        chestName: chest.name,
        itemId: item.id,
        itemName: item.name,
        rarity: item.rarity,
        openedAt: row.opened_at,
      };
    })
    .filter((entry): entry is OpenedChestRecord => Boolean(entry));

  const dustWeek = dustWeekWindow(ctx, nowIso);
  const dustChestUsage: Record<string, DustChestUsage> = {};
  for (const offer of ctx.content.config.dustChests) {
    const used = countDustChestPurchases(ctx, playerId, offer.chestId, dustWeek.startAt);
    const weeklyLimit = offer.weeklyLimit ?? null;
    dustChestUsage[offer.chestId] = {
      used,
      weeklyLimit,
      remaining: weeklyLimit === null ? null : Math.max(0, weeklyLimit - used),
      resetAt: weeklyLimit === null ? null : dustWeek.resetAt,
    };
  }

  return {
    dust: player.dust,
    starterWand,
    equipment,
    coefficient: equippedCoefficientHundredths(ctx.content, ctx.db, playerId, player.house_slug) / 100,
    inventory,
    unopened,
    recentOpened,
    chests: ctx.content.chests.map((chest) => toChestView(chest, ctx.content.itemById)),
    catalog: ctx.content.items,
    dustChestUsage,
  };
}

export function registerWardrobeRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get('/wardrobe', async (req) => {
    requireReady(req);
    return buildWardrobe(ctx, req.player.id);
  });

  app.post<{ Params: { id: string } }>('/chests/:id/open', async (req) => {
    requireReady(req);
    const chestRowId = Number(req.params.id);
    if (!Number.isInteger(chestRowId) || chestRowId <= 0) throw badRequest('INVALID_CHEST', 'Некорректный сундук');
    const player = req.player;
    const nowIso = ctx.clock().toISOString();

    return transaction(ctx.db, () => {
      const row = ctx.db
        .prepare('SELECT * FROM player_chests WHERE id = ? AND player_id = ?')
        .get(chestRowId, player.id) as unknown as ChestRow | undefined;
      if (!row) throw notFound('Сундук не найден');
      if (row.opened_at) throw conflict('CHEST_ALREADY_OPENED', 'Этот сундук уже открыт');

      // Ещё раз проверяем внутри транзакции, чтобы исключить двойное открытие.
      const chest = ctx.content.chestById.get(row.chest_id);
      if (!chest) throw notFound('Такого сундука нет в коллекции');

      const pityRow = ctx.db
        .prepare('SELECT counter FROM chest_pity WHERE player_id = ? AND chest_id = ?')
        .get(player.id, chest.id) as { counter: number } | undefined;
      const counterBefore = Number(pityRow?.counter ?? 0);
      const roll = rollChest(chest, counterBefore, ctx.rng());
      const item = ctx.content.itemById.get(roll.itemId);
      if (!item) throw new Error(`Сундук ${chest.id} ссылается на неизвестный предмет ${roll.itemId}`);

      const fresh = getPlayerById(ctx.db, player.id) ?? player;
      const existing = ctx.db
        .prepare('SELECT quantity FROM inventory WHERE player_id = ? AND item_id = ?')
        .get(player.id, item.id) as { quantity: number } | undefined;
      const isDuplicate = Boolean(existing);
      const dustGained = isDuplicate ? RARITY_META[item.rarity].dust : 0;

      if (existing) {
        ctx.db
          .prepare('UPDATE inventory SET quantity = quantity + 1, last_acquired_at = ? WHERE player_id = ? AND item_id = ?')
          .run(nowIso, player.id, item.id);
      } else {
        ctx.db
          .prepare(
            `INSERT INTO inventory (player_id, item_id, quantity, first_acquired_at, last_acquired_at)
             VALUES (?, ?, 1, ?, ?)`,
          )
          .run(player.id, item.id, nowIso, nowIso);
      }

      const dustAfter = fresh.dust + dustGained;
      if (dustGained > 0) {
        ctx.db.prepare('UPDATE players SET dust = dust + ? WHERE id = ?').run(dustGained, player.id);
      }

      const update = ctx.db
        .prepare('UPDATE player_chests SET opened_at = ?, item_id = ? WHERE id = ? AND player_id = ? AND opened_at IS NULL')
        .run(nowIso, item.id, chestRowId, player.id);
      if (Number(update.changes) !== 1) throw conflict('CHEST_ALREADY_OPENED', 'Этот сундук уже открыт');

      if (chest.pity) {
        ctx.db
          .prepare(
            `INSERT INTO chest_pity (player_id, chest_id, counter, updated_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(player_id, chest_id) DO UPDATE SET counter = excluded.counter, updated_at = excluded.updated_at`,
          )
          .run(player.id, chest.id, roll.counterAfter, nowIso);
      }

      const equipment = readEquipment(ctx.db, player.id);
      const quantity = (existing?.quantity ?? 0) + 1;
      const response: OpenChestResponse = {
        chest: { id: Number(row.id), chestId: chest.id, name: chest.name },
        item,
        isDuplicate,
        dustGained,
        dust: dustAfter,
        inventoryItem: toWardrobeItem(item, quantity, equipment),
        openedAt: nowIso,
      };
      return response;
    });
  });

  // Обмен пыли (из дубликатов и стёртых вещей) на сундук. Цены и список задаются в config.json.
  app.post('/wardrobe/dust-chest', async (req) => {
    requireReady(req);
    const body = parseBody(dustChestSchema, req.body);
    const config = ctx.content.config;
    const offer = config.dustChests.find((entry) => entry.chestId === body.chestId);
    if (!offer) throw badRequest('CHEST_NOT_OFFERED', 'Этот сундук нельзя купить за пыль');
    const chest = ctx.content.chestById.get(offer.chestId);
    if (!chest) throw badRequest('CONTENT_ERROR', 'Сундук для обмена пыли не настроен');
    const price = offer.price;
    const nowIso = ctx.clock().toISOString();
    const week = dustWeekWindow(ctx, nowIso);

    return transaction(ctx.db, () => {
      const fresh = getPlayerById(ctx.db, req.player.id) ?? req.player;
      if (offer.weeklyLimit !== undefined) {
        const used = countDustChestPurchases(ctx, fresh.id, offer.chestId, week.startAt);
        if (used >= offer.weeklyLimit) {
          throw conflict(
            'DUST_CHEST_LIMIT',
            `Лимит на неделю исчерпан: «${chest.name}» можно обменять не больше ${offer.weeklyLimit} раз в неделю`,
          );
        }
      }
      if (fresh.dust < price) {
        throw badRequest('NOT_ENOUGH_DUST', `Не хватает пыли: нужно ${price}, у тебя ${fresh.dust}`);
      }
      const updated = ctx.db
        .prepare('UPDATE players SET dust = dust - ? WHERE id = ? AND dust >= ?')
        .run(price, fresh.id, price);
      if (Number(updated.changes) !== 1) {
        throw conflict('NOT_ENOUGH_DUST', 'Не хватает пыли для обмена');
      }
      const info = ctx.db
        .prepare(
          `INSERT INTO player_chests (player_id, chest_id, source_key, source_label, acquired_at)
           VALUES (?, ?, ?, 'Обмен пыли', ?)`,
        )
        .run(fresh.id, chest.id, `dust:${randomUUID()}`, nowIso);
      const row: ChestRow = {
        id: Number(info.lastInsertRowid),
        chest_id: chest.id,
        source_label: 'Обмен пыли',
        acquired_at: nowIso,
        opened_at: null,
        item_id: null,
      };
      const response: BuyDustChestResponse = {
        chest: toUnopenedChest(ctx, row)!,
        dust: fresh.dust - price,
        price,
      };
      return response;
    });
  });

  // Стереть ненужную вещь в пыль. Базовые (обычные) вещи не стираются,
  // а последнюю надетую копию сначала нужно снять.
  app.post('/wardrobe/destroy', async (req) => {
    requireReady(req);
    const player = req.player;
    const body = parseBody(destroySchema, req.body);

    return transaction(ctx.db, () => {
      const item = ctx.content.itemById.get(body.itemId);
      if (!item) throw notFound('Предмет не найден');
      if (isProtectedStarterItem(item)) {
        throw badRequest('ITEM_NOT_DESTRUCTIBLE', 'Стартовую мантию и учебную метлу нельзя стереть в пыль');
      }
      const owned = ctx.db
        .prepare('SELECT quantity FROM inventory WHERE player_id = ? AND item_id = ?')
        .get(player.id, item.id) as { quantity: number } | undefined;
      const quantity = Number(owned?.quantity ?? 0);
      if (quantity <= 0) throw notFound('Этого предмета нет в гардеробе');

      const equipment = readEquipment(ctx.db, player.id);
      if (equipment[item.type] === item.id && quantity <= 1) {
        throw conflict('ITEM_EQUIPPED', 'Сначала снимите этот предмет — потом его можно стереть в пыль');
      }

      if (quantity > 1) {
        ctx.db
          .prepare('UPDATE inventory SET quantity = quantity - 1 WHERE player_id = ? AND item_id = ?')
          .run(player.id, item.id);
      } else {
        ctx.db.prepare('DELETE FROM inventory WHERE player_id = ? AND item_id = ?').run(player.id, item.id);
      }

      const dustGained = RARITY_META[item.rarity].dust;
      ctx.db.prepare('UPDATE players SET dust = dust + ? WHERE id = ?').run(dustGained, player.id);
      const fresh = getPlayerById(ctx.db, player.id) ?? player;
      const response: DestroyItemResponse = {
        item,
        dustGained,
        dust: fresh.dust,
        remaining: quantity - 1,
      };
      return response;
    });
  });

  app.post('/wardrobe/equip', async (req) => {
    requireReady(req);
    const player = req.player;
    const body = parseBody(equipSchema, req.body);
    const nowIso = ctx.clock().toISOString();

    return transaction(ctx.db, () => {
      if (body.itemId === null) {
        if (body.slot === 'mantle') {
          throw badRequest('MANTLE_REQUIRED', 'Мантию нельзя снять совсем — можно надеть стартовую мантию дома');
        }
        if (body.slot === 'broom') {
          throw badRequest('BROOM_REQUIRED', 'Без метлы нельзя — можно надеть учебную метлу');
        }
        setEquipmentSlot(ctx.db, player.id, body.slot, null, nowIso);
      } else {
        const item = ctx.content.itemById.get(body.itemId);
        if (!item) throw notFound('Предмет не найден');
        if (item.type !== body.slot) throw badRequest('SLOT_MISMATCH', 'Этот предмет нельзя надеть в выбранный слот');
        const owned = ctx.db
          .prepare('SELECT quantity FROM inventory WHERE player_id = ? AND item_id = ?')
          .get(player.id, item.id) as { quantity: number } | undefined;
        if (!owned) throw forbidden('Этого предмета пока нет в гардеробе');
        setEquipmentSlot(ctx.db, player.id, body.slot, item.id, nowIso);
      }
      return { equipment: readEquipment(ctx.db, player.id) };
    });
  });
}
