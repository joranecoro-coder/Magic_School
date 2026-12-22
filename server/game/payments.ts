import { grantChests, type AppContext } from '../context';
import { transaction } from '../db';

export interface PaymentRow {
  id: number;
  player_id: number;
  chest_id: string;
  stars: number;
  status: 'pending' | 'paid' | 'failed';
  payload: string;
  telegram_payment_charge_id: string | null;
  provider_payment_charge_id: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface CompletePaymentInput {
  payload: string;
  chargeId: string;
  providerChargeId?: string | null;
  amount?: number;
  currency?: string;
}

export interface CompletePaymentResult {
  ok: boolean;
  error?: string;
  alreadyPaid?: boolean;
  paymentId?: number;
  playerId?: number;
  chestId?: string;
}

export function findPaymentByPayload(ctx: AppContext, payload: string): PaymentRow | undefined {
  return ctx.db.prepare('SELECT * FROM payments WHERE payload = ?').get(payload) as unknown as PaymentRow | undefined;
}

/** Проверка pre_checkout_query перед списанием звёзд. */
export function validatePreCheckout(
  ctx: AppContext,
  query: { invoice_payload?: string; currency?: string; total_amount?: number; from?: { id?: number } },
): { ok: true } | { ok: false; error_message: string } {
  if (!query.invoice_payload) return { ok: false, error_message: 'Неизвестный счёт' };
  const payment = findPaymentByPayload(ctx, query.invoice_payload);
  if (!payment) return { ok: false, error_message: 'Счёт не найден' };
  if (query.from?.id !== undefined) {
    const owner = ctx.db.prepare('SELECT telegram_id FROM players WHERE id = ?').get(payment.player_id) as
      | { telegram_id: string }
      | undefined;
    if (!owner || owner.telegram_id !== String(query.from.id)) {
      return { ok: false, error_message: 'Платёж принадлежит другому игроку' };
    }
  }
  if (payment.status === 'paid') return { ok: false, error_message: 'Этот счёт уже оплачен' };
  if (query.currency !== 'XTR') return { ok: false, error_message: 'Неверная валюта платежа' };
  if (Number(query.total_amount) !== Number(payment.stars)) return { ok: false, error_message: 'Неверная сумма платежа' };
  return { ok: true };
}

/**
 * Идемпотентно отмечает платёж оплаченным и выдаёт сундук.
 * Повторный вызов с тем же payload/chargeId не создаёт второй сундук.
 */
export function completeChestPayment(ctx: AppContext, input: CompletePaymentInput): CompletePaymentResult {
  const payload = input.payload.trim();
  const chargeId = input.chargeId.trim();
  if (!payload || !chargeId) return { ok: false, error: 'Неполные данные платежа' };

  return transaction(ctx.db, () => {
    const payment = ctx.db.prepare('SELECT * FROM payments WHERE payload = ?').get(payload) as unknown as PaymentRow | undefined;
    if (!payment) return { ok: false, error: 'Платёж не найден' };
    if (input.currency !== undefined && input.currency !== 'XTR') {
      return { ok: false, error: 'Неверная валюта платежа' };
    }
    if (input.amount !== undefined && Number(input.amount) !== Number(payment.stars)) {
      return { ok: false, error: 'Неверная сумма платежа' };
    }
    if (payment.status === 'paid') {
      return { ok: true, alreadyPaid: true, paymentId: payment.id, playerId: payment.player_id, chestId: payment.chest_id };
    }
    const chargeOwner = ctx.db
      .prepare('SELECT id, player_id, chest_id FROM payments WHERE telegram_payment_charge_id = ?')
      .get(chargeId) as { id: number; player_id: number; chest_id: string } | undefined;
    if (chargeOwner && chargeOwner.id !== payment.id) {
      return { ok: true, alreadyPaid: true, paymentId: chargeOwner.id, playerId: chargeOwner.player_id, chestId: chargeOwner.chest_id };
    }

    const nowIso = ctx.clock().toISOString();
    grantChests(
      ctx.db,
      ctx.content,
      payment.player_id,
      [
        {
          chestId: payment.chest_id,
          sourceKey: `stars:${payment.payload}`,
          sourceLabel: 'Покупка за Telegram Stars',
        },
      ],
      nowIso,
    );
    ctx.db
      .prepare(
        `UPDATE payments
            SET status = 'paid', telegram_payment_charge_id = ?, provider_payment_charge_id = ?, paid_at = ?
          WHERE id = ?`,
      )
      .run(chargeId, input.providerChargeId ?? null, nowIso, payment.id);
    return { ok: true, alreadyPaid: false, paymentId: payment.id, playerId: payment.player_id, chestId: payment.chest_id };
  });
}
