import type { AppContext } from './context';

const TELEGRAM_API = 'https://api.telegram.org';

interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    chat?: { id?: number };
    text?: string;
  };
}

interface TelegramApiResult {
  ok: boolean;
  description?: string;
}

async function callTelegram<T = TelegramApiResult>(botToken: string, method: string, payload: Record<string, unknown>): Promise<T> {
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
    'Каждый день: короткая практика на 3 минуты, очки дому, главы истории и сундуки с редкими находками.',
    '',
    'Открой письмо — магия начинается с первого шага.',
  ].join('\n');
}

export function buildStartReply(ctx: AppContext, chatId: number): Record<string, unknown> {
  const hasHttps = ctx.appUrl.startsWith('https://');
  return {
    chat_id: chatId,
    text: welcomeText(ctx.content.config.academyName),
    ...(hasHttps
      ? {
          reply_markup: {
            inline_keyboard: [[{ text: 'Открыть письмо', web_app: { url: ctx.appUrl } }]],
          },
        }
      : {}),
  };
}

export async function handleTelegramUpdate(ctx: AppContext, update: TelegramUpdate): Promise<void> {
  if (!ctx.botToken) return;
  const message = update.message;
  const chatId = message?.chat?.id;
  const text = message?.text?.trim() ?? '';
  if (!chatId) return;

  if (text.startsWith('/start')) {
    await callTelegram(ctx.botToken, 'sendMessage', buildStartReply(ctx, chatId));
    return;
  }
  if (text.startsWith('/help')) {
    await callTelegram(ctx.botToken, 'sendMessage', {
      chat_id: chatId,
      text: 'Нажми «Открыть письмо» в меню или отправь /start, чтобы войти в академию. Практика дня, главы истории и сундуки — внутри приложения.',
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
    allowed_updates: ['message'],
    drop_pending_updates: true,
  });
  const menuButton = await callTelegram(botToken, 'setChatMenuButton', {
    menu_button: { type: 'web_app', text: 'Открыть академию', web_app: { url: appUrl } },
  });
  const commands = await callTelegram(botToken, 'setMyCommands', {
    commands: [
      { command: 'start', description: 'Открыть письмо из академии' },
      { command: 'help', description: 'Как играть' },
    ],
  });
  return { webhookUrl, menuButton, commands };
}
