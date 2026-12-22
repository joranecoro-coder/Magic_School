import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { RARITY_META } from '../../shared/constants';
import type { BuyChestResponse, PaymentStatusResponse } from '../../shared/types';
import { ApiError, badRequest, conflict, notFound } from '../errors';
import type { AppContext } from '../context';
import { chestRarityOdds } from '../game/loot';
import { completeChestPayment, type PaymentRow } from '../game/payments';
import { callTelegram } from '../bot';
import { parseBody, requireReady } from './helpers';

const buySchema = z.object({ chestId: z.string().min(2).max(60) });

function formatOddsPercent(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',');
}

export function registerPaymentsRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.post('/payments/chest', async (req) => {
    requireReady(req);
    const body = parseBody(buySchema, req.body);
    const offer = ctx.content.config.starsChests.find((entry) => entry.chestId === body.chestId);
    if (!offer) throw badRequest('CHEST_NOT_OFFERED', 'Этот сундук нельзя купить за звёзды');
    const chest = ctx.content.chestById.get(offer.chestId);
    if (!chest) throw badRequest('CONTENT_ERROR', 'Сундук для покупки не настроен');

    const nowIso = ctx.clock().toISOString();
    const payload = `chest:${randomUUID()}`;
    const info = ctx.db
      .prepare(
        `INSERT INTO payments (player_id, chest_id, stars, status, payload, created_at)
         VALUES (?, ?, ?, 'pending', ?, ?)`,
      )
      .run(req.player.id, chest.id, offer.price, payload, nowIso);
    const paymentId = Number(info.lastInsertRowid);

    const hasInitData = Boolean(req.headers['x-telegram-init-data']);
    const useTelegramInvoice = Boolean(ctx.botToken) && (hasInitData || !ctx.demoMode);
    if (!useTelegramInvoice) {
      if (!ctx.demoMode) throw conflict('PAYMENTS_UNAVAILABLE', 'Оплата звёздами сейчас недоступна');
      // В демо-режиме вне Telegram покупка подтверждается сразу, чтобы UI можно было проверить локально.
      const paid = completeChestPayment(ctx, {
        payload,
        chargeId: `demo:${randomUUID()}`,
        amount: offer.price,
        currency: 'XTR',
      });
      if (!paid.ok) {
        ctx.db.prepare("UPDATE payments SET status = 'failed' WHERE id = ?").run(paymentId);
        throw new ApiError(500, 'PAYMENT_FAILED', 'Не удалось завершить демо-покупку');
      }
      const response: BuyChestResponse = {
        mode: 'demo',
        paymentId,
        chestId: chest.id,
        chestName: chest.name,
        stars: offer.price,
      };
      return response;
    }

    const oddsText = chestRarityOdds(chest, ctx.content.itemById)
      .map((row) => `${RARITY_META[row.rarity].label.toLowerCase()} — ${formatOddsPercent(row.percent)}%`)
      .join(', ');
    const description = `${chest.description} Шансы: ${oddsText}.`.slice(0, 255);
    try {
      const result = await callTelegram<{ ok: boolean; result: string }>(ctx.botToken, 'createInvoiceLink', {
        title: chest.name.slice(0, 32),
        description,
        payload,
        currency: 'XTR',
        prices: [{ label: chest.name.slice(0, 32), amount: offer.price }],
      });
      if (!result?.result) throw new Error('Telegram не вернул ссылку на счёт');
      const response: BuyChestResponse = {
        mode: 'telegram',
        paymentId,
        chestId: chest.id,
        chestName: chest.name,
        stars: offer.price,
        invoiceUrl: result.result,
      };
      return response;
    } catch (error) {
      ctx.db.prepare("UPDATE payments SET status = 'failed' WHERE id = ?").run(paymentId);
      req.log.error({ err: error }, 'createInvoiceLink failed');
      throw new ApiError(502, 'PAYMENT_PROVIDER_ERROR', 'Не удалось создать счёт на оплату. Попробуй ещё раз.');
    }
  });

  app.get<{ Params: { id: string } }>('/payments/:id', async (req) => {
    requireReady(req);
    const paymentId = Number(req.params.id);
    if (!Number.isInteger(paymentId) || paymentId <= 0) throw notFound('Платёж не найден');
    const row = ctx.db
      .prepare('SELECT * FROM payments WHERE id = ? AND player_id = ?')
      .get(paymentId, req.player.id) as unknown as PaymentRow | undefined;
    if (!row) throw notFound('Платёж не найден');
    const response: PaymentStatusResponse = {
      id: row.id,
      chestId: row.chest_id,
      stars: row.stars,
      status: row.status,
      granted: row.status === 'paid',
    };
    return response;
  });
}
