import type { AppContext } from './context';
import { completeChestPayment, validatePreCheckout } from './game/payments';

const TELEGRAM_API = 'https://api.telegram.org';

export interface TelegramPreCheckoutQuery {
  id: string;
  from?: { id?: number };
  currency?: string;
  total_amount?: number;
  invoice_payload?: string;
}

export interface TelegramSuccessfulPayment {
  currency: string;
  total_amount: number;
  invoice_payload: string;
  telegram_payment_charge_id: string;
  provider_payment_charge_id?: string;
}

interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    chat?: { id?: number };
    text?: string;
    successful_payment?: TelegramSuccessfulPayment;
  };
  pre_checkout_query?: TelegramPreCheckoutQuery;
}

interface TelegramApiResult {
  ok: boolean;
  description?: string;
}

export async function callTelegram<T = TelegramApiResult>(
  botToken: string,
  method: string,
  payload: Record<string, unknown>,
): Promise<T> {
  const response = await fetch(`${TELEGRAM_API}/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await response.json()) as T & { ok?: boolean; description?: string };
  if (!response.ok || data.ok === false) {
    throw new Error(`Telegram ${method}: ${data.description ?? response.statusText}`);
  }
  return data;
}

export function welcomeText(academyName: string): string {
  return [
    `✉️ Тебе письмо из «${academyName}».`,
    '',
    'Внутри — испытание палочки, распределение Компасом Призвания и твой дом.',
    'Каждый день — два задания: зельеварение и астрология. За них дают очки факультету и Магическую пыль.',
    'Сундуки приносят мётлы, артефакты и питомцев в вечную коллекцию, а надетые предметы увеличивают множитель очков.',
    '',
    'Нажми «Открыть академию» — магия начинается с первого шага.',
  ].join('\n');
}

export function startRefFromText(text: string): string | null {
  const parts = text.trim().split(/\s+/);
  if (parts.length < 2) return null;
  const payload = (parts[1] ?? '').trim();
  return /^[A-Za-z0-9_-]{4,64}$/.test(payload) ? payload : null;
}

export function buildStartReply(ctx: AppContext, chatId: number, refCode?: string | null): Record<string, unknown> {
  const hasHttps = ctx.appUrl.startsWith('https://');
  const appUrl = refCode ? `${ctx.appUrl}/?ref=${encodeURIComponent(refCode)}` : ctx.appUrl;
  return {
    chat_id: chatId,
    text: welcomeText(ctx.content.config.academyName),
    ...(hasHttps
      ? {
          reply_markup: {
            inline_keyboard: [[{ text: 'Открыть академию', web_app: { url: appUrl } }]],
          },
        }
      : {}),
  };
}

export async function handleTelegramUpdate(ctx: AppContext, update: TelegramUpdate): Promise<void> {
  if (update.pre_checkout_query) {
    const query = update.pre_checkout_query;
    const check = validatePreCheckout(ctx, query);
    if (ctx.botToken) {
      await callTelegram(ctx.botToken, 'answerPreCheckoutQuery', {
        pre_checkout_query_id: query.id,
        ok: check.ok,
        ...(check.ok ? {} : { error_message: check.error_message }),
      });
    }
    return;
  }

  const message = update.message;
  if (message?.successful_payment) {
    const payment = message.successful_payment;
    completeChestPayment(ctx, {
      payload: payment.invoice_payload,
      chargeId: payment.telegram_payment_charge_id,
      providerChargeId: payment.provider_payment_charge_id ?? null,
      amount: payment.total_amount,
      currency: payment.currency,
    });
    return;
  }

  if (!ctx.botToken) return;
  const chatId = message?.chat?.id;
  const text = message?.text?.trim() ?? '';
  if (!chatId) return;

  if (text.startsWith('/start')) {
    await callTelegram(ctx.botToken, 'sendMessage', buildStartReply(ctx, chatId, startRefFromText(text)));
    return;
  }
  if (text.startsWith('/help')) {
    await callTelegram(ctx.botToken, 'sendMessage', {
      chat_id: chatId,
      text: 'Нажми «Открыть академию» в меню или отправь /start, чтобы войти в академию. Внутри — два ежедневных задания, сундуки, вечная коллекция, гардероб и Кубок школы.',
    });
  }
}

export async function setupTelegramWebhook(params: {
  botToken: string;
  appUrl: string;
  webhookSecret: string;
}): Promise<{ webhookUrl: string; menuButton: unknown; commands: unknown }> {
  const { botToken, appUrl, webhookSecret } = params;
  if (!botToken) throw new Error('Не задан TELEGRAM_BOT_TOKEN');
  if (!appUrl.startsWith('https://')) throw new Error('APP_URL должен начинаться с https:// — Telegram не принимает локальные адреса');
  const webhookUrl = `${appUrl.replace(/\/+$/, '')}/api/telegram/webhook`;
  await callTelegram(botToken, 'setWebhook', {
    url: webhookUrl,
    secret_token: webhookSecret || undefined,
    allowed_updates: ['message', 'pre_checkout_query'],
    drop_pending_updates: true,
  });
  const menuButton = await callTelegram(botToken, 'setChatMenuButton', {
    menu_button: { type: 'web_app', text: 'Открыть академию', web_app: { url: appUrl } },
  });
  const commands = await callTelegram(botToken, 'setMyCommands', {
    commands: [
      { command: 'start', description: 'Открыть академию' },
      { command: 'help', description: 'Как играть' },
    ],
  });
  return { webhookUrl, menuButton, commands };
}
