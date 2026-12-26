import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ITEM_TYPE_ORDER, RARITY_META, RARITY_ORDER } from '../../shared/constants';
import type {
  ChestCooldownState,
  CollectionItemView,
  CollectionProgress,
  CollectionResponse,
  EquipResponse,
  EquipmentSlot,
  Item,
  OpenChestResponse,
  OpenedChestRecord,
  Rarity,
  ReferralFreeState,
  UnopenedChest,
  WardrobeItem,
  WardrobeResponse,
} from '../../shared/types';
import { getPlayerById, type AppContext } from '../context';
import { transaction } from '../db';
import { ApiError, badRequest, conflict, forbidden, notFound } from '../errors';
import {
  equippedCoefficientHundredths,
  isEquipmentSlot,
  readEquipment,
  resolveEquipped,
  setEquipmentSlot,
  unlockItem,
  unlockedItemIds,
} from '../game/equipment';
import { rollChest, toChestView } from '../game/loot';
import { parseBody, requireReady } from './helpers';

interface InventoryRow {
  item_id: string;
}

interface ChestRow {
  id: number;
  chest_id: string;
  source_key: string;
  source_label: string;
  acquired_at: string;
  opened_at: string | null;
  item_id: string | null;
}

const equipSchema = z.object({
  slot: z.enum(['broom', 'artifact', 'pet', 'grimoire']),
  itemId: z.string().min(1).max(80).nullable(),
});

const openChestSchema = z
  .object({
    chestId: z.string().min(2).max(60).optional(),
    chestRowId: z.number().int().positive().optional(),
    method: z.enum(['dust', 'stars', 'free']).optional(),
    payment: z.enum(['dust', 'stars', 'free']).optional(),
  })
  .refine((value) => Boolean(value.chestId || value.chestRowId), {
    message: 'Укажите chestId или chestRowId',
  });

type OpenChestBody = z.infer<typeof openChestSchema>;

function sortItems(a: Item, b: Item): number {
  const rarityDiff = RARITY_META[a.rarity].order - RARITY_META[b.rarity].order;
  if (rarityDiff !== 0) return rarityDiff;
  const typeDiff = ITEM_TYPE_ORDER.indexOf(a.type) - ITEM_TYPE_ORDER.indexOf(b.type);
  if (typeDiff !== 0) return typeDiff;
  return a.name.localeCompare(b.name, 'ru');
}

function toWardrobeItem(item: Item, equipment: Record<EquipmentSlot, string | null>): WardrobeItem {
  return { item, quantity: 1, equipped: isEquipmentSlot(item.type) && equipment[item.type] === item.id };
}

function toUnopenedChest(ctx: AppContext, row: ChestRow): UnopenedChest | null {
  const chest = ctx.content.chestById.get(row.chest_id);
  return chest
    ? { id: Number(row.id), chestId: row.chest_id, chest, sourceLabel: row.source_label, acquiredAt: row.acquired_at }
    : null;
}

function activeReferralsCount(ctx: AppContext, playerId: number): number {
  const threshold = ctx.content.config.referral.thresholdPoints;
  const row = ctx.db
    .prepare(
      `SELECT COUNT(*) AS count
         FROM referrals r
        WHERE r.referrer_id = ?
          AND (SELECT COALESCE(SUM(pl.delta), 0) FROM point_ledger pl WHERE pl.player_id = r.invited_id) >= ?`,
    )
    .get(playerId, threshold) as { count: number };
  return Number(row.count);
}

function freeChestState(ctx: AppContext, playerId: number): ReferralFreeState {
  const activePerChest = ctx.content.config.referral.activePerChest;
  const activeReferrals = activeReferralsCount(ctx, playerId);
  const freeEarned = Math.floor(activeReferrals / activePerChest);
  const usedRow = ctx.db
    .prepare("SELECT COUNT(*) AS count FROM player_chests WHERE player_id = ? AND source_key LIKE 'open:free:%'")
    .get(playerId) as { count: number };
  const freeUsed = Number(usedRow.count);
  return {
    activeReferrals,
    activePerChest,
    freeEarned,
    freeUsed,
    freeAvailable: Math.max(0, freeEarned - freeUsed),
  };
}

function chestCooldownState(ctx: AppContext, playerId: number, chestId: string, cooldownHours: number | undefined, now: Date): ChestCooldownState {
  if (!cooldownHours) return { nextAvailableAt: null, retryAfterSeconds: 0 };
  const row = ctx.db
    .prepare(
      `SELECT acquired_at FROM player_chests
        WHERE player_id = ? AND chest_id = ? AND source_key LIKE 'open:dust:%'
        ORDER BY acquired_at DESC, id DESC LIMIT 1`,
    )
    .get(playerId, chestId) as { acquired_at: string } | undefined;
  if (!row) return { nextAvailableAt: null, retryAfterSeconds: 0 };
  const last = new Date(row.acquired_at).getTime();
  const next = last + cooldownHours * 60 * 60 * 1000;
  const remaining = next - now.getTime();
  if (!Number.isFinite(next) || remaining <= 0) return { nextAvailableAt: null, retryAfterSeconds: 0 };
  return { nextAvailableAt: new Date(next).toISOString(), retryAfterSeconds: Math.ceil(remaining / 1000) };
}

export function buildCollection(ctx: AppContext, playerId: number): CollectionResponse {
  const player = getPlayerById(ctx.db, playerId);
  if (!player) throw notFound('Игрок не найден');
  const unlocked = unlockedItemIds(ctx.db, playerId);
  const items: CollectionItemView[] = [...ctx.content.items]
    .sort(sortItems)
    .map((item) => ({ ...item, is_unlocked: unlocked.has(item.id) }));
  const equipped = resolveEquipped(ctx.content, ctx.db, playerId);
  const equipment: Record<EquipmentSlot, string | null> = {
    broom: equipped.broom?.id ?? null,
    artifact: equipped.artifact?.id ?? null,
    pet: equipped.pet?.id ?? null,
    grimoire: equipped.grimoire?.id ?? null,
  };
  const progress = Object.fromEntries(
    RARITY_ORDER.map((rarity: Rarity) => {
      const all = ctx.content.items.filter((item) => item.rarity === rarity);
      const owned = all.filter((item) => unlocked.has(item.id)).length;
      return [rarity, { unlocked: owned, total: all.length } satisfies CollectionProgress];
    }),
  ) as Record<Rarity, CollectionProgress>;
  const coefficientHundredths = equippedCoefficientHundredths(ctx.content, ctx.db, playerId);
  return {
    items,
    equipped,
    equipment,
    multiplier: coefficientHundredths / 100,
    coefficient: coefficientHundredths / 100,
    progress,
    dust: player.dust,
  };
}

export function buildWardrobe(ctx: AppContext, playerId: number): WardrobeResponse {
  const player = getPlayerById(ctx.db, playerId);
  if (!player) throw notFound('Игрок не найден');
  if (!player.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');
  const starterWand = ctx.content.wandById.get(player.starter_wand_id ?? '');
  if (!starterWand) throw badRequest('CONTENT_ERROR', 'У игрока не найдена стартовая палочка');

  const now = ctx.clock();
  const nowIso = now.toISOString();
  const unlocked = unlockedItemIds(ctx.db, playerId);
  const equipped = resolveEquipped(ctx.content, ctx.db, playerId);
  const equipment: Record<EquipmentSlot, string | null> = {
    broom: equipped.broom?.id ?? null,
    artifact: equipped.artifact?.id ?? null,
    pet: equipped.pet?.id ?? null,
    grimoire: equipped.grimoire?.id ?? null,
  };
  const coefficientHundredths = equippedCoefficientHundredths(ctx.content, ctx.db, playerId);

  const inventory = ctx.content.items
    .filter((item) => unlocked.has(item.id))
    .sort(sortItems)
    .map((item) => toWardrobeItem(item, equipment));

  const unopenedRows = ctx.db
    .prepare(
      `SELECT id, chest_id, source_key, source_label, acquired_at, opened_at, item_id
         FROM player_chests WHERE player_id = ? AND opened_at IS NULL
        ORDER BY acquired_at ASC, id ASC`,
    )
    .all(playerId) as unknown as ChestRow[];
  const unopened = unopenedRows
    .map((row) => toUnopenedChest(ctx, row))
    .filter((entry): entry is UnopenedChest => Boolean(entry));

  const openedRows = ctx.db
    .prepare(
      `SELECT id, chest_id, source_key, source_label, acquired_at, opened_at, item_id
         FROM player_chests WHERE player_id = ? AND opened_at IS NOT NULL AND item_id IS NOT NULL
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

  const chestCooldowns: Record<string, ChestCooldownState> = {};
  for (const offer of ctx.content.config.dustChests) {
    chestCooldowns[offer.chestId] = chestCooldownState(ctx, playerId, offer.chestId, offer.cooldownHours, now);
  }

  return {
    dust: player.dust,
    starterWand,
    equipment,
    coefficient: coefficientHundredths / 100,
    multiplier: coefficientHundredths / 100,
    equipped,
    inventory,
    unopened,
    recentOpened,
    chests: ctx.content.chests.map((chest) => toChestView(chest, ctx.content.itemById)),
    catalog: ctx.content.items,
    chestCooldowns,
    referralFree: freeChestState(ctx, playerId),
  };
}

function openChestForPlayer(ctx: AppContext, playerId: number, body: OpenChestBody): OpenChestResponse {
  const now = ctx.clock();
  const nowIso = now.toISOString();

  return transaction(ctx.db, () => {
    let player = getPlayerById(ctx.db, playerId);
    if (!player) throw notFound('Игрок не найден');
    if (!player.house_slug) throw conflict('NO_HOUSE', 'Сначала пройдите распределение');

    let row: ChestRow | undefined;
    let chestId: string;
    let method: 'dust' | 'stars' | 'free' | 'row';

    if (body.chestRowId !== undefined) {
      row = ctx.db
        .prepare('SELECT * FROM player_chests WHERE id = ? AND player_id = ?')
        .get(body.chestRowId, playerId) as unknown as ChestRow | undefined;
      if (!row) throw notFound('Сундук не найден');
      if (row.opened_at) throw conflict('CHEST_ALREADY_OPENED', 'Этот сундук уже открыт');
      chestId = row.chest_id;
      method = 'row';
    } else {
      chestId = body.chestId!;
      method = body.method ?? body.payment ?? (chestId === 'star' ? 'stars' : 'dust');
    }

    const chest = ctx.content.chestById.get(chestId);
    if (!chest) throw notFound('Такого сундука нет в коллекции');

    let sourceKey: string;
    let sourceLabel: string;

    if (method === 'row') {
      sourceKey = row!.source_key;
      sourceLabel = row!.source_label;
    } else if (method === 'dust') {
      const offer = ctx.content.config.dustChests.find((entry) => entry.chestId === chest.id);
      if (!offer) throw badRequest('CHEST_NOT_OFFERED', 'Этот сундук нельзя купить за пыль');
      if (offer.cooldownHours) {
        const cooldown = chestCooldownState(ctx, playerId, chest.id, offer.cooldownHours, now);
        if (cooldown.nextAvailableAt) {
          throw new ApiError(429, 'CHEST_COOLDOWN', `Сундук снова доступен через ${Math.ceil(cooldown.retryAfterSeconds / 60)} мин.`, cooldown);
        }
      }
      if (player.dust < offer.price) {
        throw badRequest('NOT_ENOUGH_DUST', `Не хватает Магической пыли: нужно ${offer.price}, у тебя ${player.dust}`, {
          required: offer.price,
          dust: player.dust,
        });
      }
      const update = ctx.db.prepare('UPDATE players SET dust = dust - ? WHERE id = ? AND dust >= ?').run(offer.price, playerId, offer.price);
      if (Number(update.changes) !== 1) throw conflict('NOT_ENOUGH_DUST', 'Не хватает Магической пыли');
      sourceKey = `open:dust:${randomUUID()}`;
      sourceLabel = 'Покупка за Магическую пыль';
    } else if (method === 'stars') {
      const offer = ctx.content.config.starsChests.find((entry) => entry.chestId === chest.id);
      if (!offer) throw badRequest('CHEST_NOT_OFFERED', 'Этот сундук нельзя купить за звёзды');
      if (!ctx.demoMode) {
        throw conflict('USE_PAYMENT_INVOICE', 'Оплатите сундук за звёзды через счёт Telegram', {
          chestId: chest.id,
          stars: offer.price,
        });
      }
      sourceKey = `open:stars:${randomUUID()}`;
      sourceLabel = 'Покупка за Telegram Stars';
    } else {
      if (chest.id !== 'forged') throw badRequest('CHEST_NOT_OFFERED', 'Бесплатный сундук доступен только для «Кованого»');
      const free = freeChestState(ctx, playerId);
      if (free.freeAvailable <= 0) {
        throw conflict('NO_FREE_CHEST', `Нужно ${free.activePerChest} активных рефералов для бесплатного сундука`, free);
      }
      sourceKey = `open:free:${randomUUID()}`;
      sourceLabel = 'Бесплатно за друзей';
    }

    const pityRow = ctx.db
      .prepare('SELECT counter FROM chest_pity WHERE player_id = ? AND chest_id = ?')
      .get(playerId, chest.id) as { counter: number } | undefined;
    const counterBefore = Number(pityRow?.counter ?? 0);
    const ownedItemIds = new Set(
      (
        ctx.db.prepare('SELECT item_id FROM user_collection WHERE player_id = ?').all(playerId) as unknown as { item_id: string }[]
      ).map((row) => row.item_id),
    );
    const roll = rollChest(chest, counterBefore, ctx.content, ctx.rng(), ctx.rng(), ownedItemIds);
    const item = ctx.content.itemById.get(roll.itemId);
    if (!item) throw new Error(`Сундук ${chest.id} ссылается на неизвестный предмет ${roll.itemId}`);

    const unlocked = unlockItem(ctx.db, playerId, item.id, nowIso);
    const isDuplicate = !unlocked;
    const dustGained = isDuplicate ? RARITY_META[item.rarity].dust : 0;
    if (dustGained > 0) {
      ctx.db.prepare('UPDATE players SET dust = dust + ? WHERE id = ?').run(dustGained, playerId);
    }

    let chestRowId: number;
    if (method === 'row' && row) {
      const update = ctx.db
        .prepare('UPDATE player_chests SET opened_at = ?, item_id = ? WHERE id = ? AND player_id = ? AND opened_at IS NULL')
        .run(nowIso, item.id, row.id, playerId);
      if (Number(update.changes) !== 1) throw conflict('CHEST_ALREADY_OPENED', 'Этот сундук уже открыт');
      chestRowId = Number(row.id);
    } else {
      const info = ctx.db
        .prepare(
          `INSERT INTO player_chests (player_id, chest_id, source_key, source_label, acquired_at, opened_at, item_id)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(playerId, chest.id, sourceKey, sourceLabel, nowIso, nowIso, item.id);
      chestRowId = Number(info.lastInsertRowid);
    }

    if (chest.pity) {
      ctx.db
        .prepare(
          `INSERT INTO chest_pity (player_id, chest_id, counter, updated_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(player_id, chest_id) DO UPDATE SET counter = excluded.counter, updated_at = excluded.updated_at`,
        )
        .run(playerId, chest.id, roll.counterAfter, nowIso);
    }

    player = getPlayerById(ctx.db, playerId) ?? player;
    const slot = isEquipmentSlot(item.type) ? item.type : null;
    const current = slot ? resolveEquipped(ctx.content, ctx.db, playerId)[slot] : null;
    const isUpgrade = slot !== null && (!current || (current.id !== item.id && RARITY_META[item.rarity].order > RARITY_META[current.rarity].order));

    return {
      chest: { id: chestRowId, chestId: chest.id, name: chest.name },
      item,
      rarity: item.rarity,
      is_duplicate: isDuplicate,
      isDuplicate,
      dust_gained: dustGained,
      dustGained,
      dust: player.dust,
      is_upgrade: isUpgrade,
      opened_at: nowIso,
    };
  });
}

export function registerWardrobeRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.get('/wardrobe', async (req) => {
    requireReady(req);
    return buildWardrobe(ctx, req.player.id);
  });

  app.get('/wardrobe/collection', async (req): Promise<CollectionResponse> => {
    requireReady(req);
    return buildCollection(ctx, req.player.id);
  });

  app.post('/chest/open', async (req): Promise<OpenChestResponse> => {
    requireReady(req);
    const body = parseBody(openChestSchema, req.body);
    return openChestForPlayer(ctx, req.player.id, body);
  });

  // Совместимость со старым маршрутом открытия заранее выданного сундука.
  app.post<{ Params: { id: string } }>('/chests/:id/open', async (req): Promise<OpenChestResponse> => {
    requireReady(req);
    const chestRowId = Number(req.params.id);
    if (!Number.isInteger(chestRowId) || chestRowId <= 0) throw badRequest('INVALID_CHEST', 'Некорректный сундук');
    return openChestForPlayer(ctx, req.player.id, { chestRowId });
  });

  app.post('/wardrobe/equip', async (req): Promise<EquipResponse> => {
    requireReady(req);
    const player = req.player;
    const body = parseBody(equipSchema, req.body);
    const nowIso = ctx.clock().toISOString();

    return transaction(ctx.db, () => {
      if (body.itemId === null) {
        setEquipmentSlot(ctx.db, player.id, body.slot, null, nowIso);
      } else {
        const item = ctx.content.itemById.get(body.itemId);
        if (!item) throw notFound('Предмет не найден');
        if (item.type !== body.slot) throw badRequest('SLOT_MISMATCH', 'Этот предмет нельзя надеть в выбранный слот');
        const owned = ctx.db
          .prepare('SELECT 1 AS ok FROM user_collection WHERE player_id = ? AND item_id = ?')
          .get(player.id, item.id);
        if (!owned) throw forbidden('Этого предмета пока нет в коллекции — открой его из сундука');
        setEquipmentSlot(ctx.db, player.id, body.slot, item.id, nowIso);
      }
      const equipped = resolveEquipped(ctx.content, ctx.db, player.id);
      const coefficientHundredths = equippedCoefficientHundredths(ctx.content, ctx.db, player.id);
      return {
        equipment: {
          broom: equipped.broom?.id ?? null,
          artifact: equipped.artifact?.id ?? null,
          pet: equipped.pet?.id ?? null,
          grimoire: equipped.grimoire?.id ?? null,
        },
        equipped,
        multiplier: coefficientHundredths / 100,
        coefficient: coefficientHundredths / 100,
      };
    });
  });
}
