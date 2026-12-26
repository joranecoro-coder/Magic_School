import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { stageOf, type AppContext } from '../context';
import { callTelegram } from '../bot';
import { badRequest, conflict } from '../errors';
import { putShareImage } from '../share-images';
import { parseBody } from './helpers';

/** Делиться результатом можно сразу после испытания, не дожидаясь подтверждения палочки/факультета. */
const SHARE_ALLOWED_STAGES = new Set(['wand_result', 'sorting_result', 'character', 'ready']);

function requireShareAccess(req: FastifyRequest): void {
  const stage = stageOf(req.player);
  if (!SHARE_ALLOWED_STAGES.has(stage)) {
    throw conflict('ONBOARDING_NOT_COMPLETE', 'Сначала завершите текущий шаг обучения в академии', { stage });
  }
}

const uploadSchema = z.object({
  dataUrl: z.string().min(32).max(12_000_000),
});

const telegramShareSchema = z.object({
  dataUrl: z.string().min(32).max(12_000_000),
  caption: z.string().max(1024).optional(),
});

function decodePng(dataUrl: string): Buffer {
  const match = /^data:image\/png;base64,(.+)$/i.exec(dataUrl);
  if (!match) throw badRequest('INVALID_IMAGE', 'Нужна картинка PNG');
  const data = Buffer.from(match[1]!, 'base64');
  if (data.length < 100 || data.length > 8 * 1024 * 1024) {
    throw badRequest('INVALID_IMAGE', 'Некорректный размер картинки');
  }
  return data;
}

export function registerShareRoutes(app: FastifyInstance, ctx: AppContext): void {
  app.post('/share/image', { bodyLimit: 12 * 1024 * 1024 }, async (req) => {
    requireShareAccess(req);
    const body = parseBody(uploadSchema, req.body);
    const data = decodePng(body.dataUrl);
    const id = randomUUID();
    putShareImage(id, data);
    return { id, url: `${ctx.appUrl}/share/${id}.png` };
  });

  // Готовит сообщение с картинкой для отправки в личный чат Telegram через WebApp.shareMessage.
  app.post('/share/telegram', { bodyLimit: 12 * 1024 * 1024 }, async (req) => {
    requireShareAccess(req);
    const body = parseBody(telegramShareSchema, req.body);
    const data = decodePng(body.dataUrl);
    if (!ctx.botToken) throw badRequest('TELEGRAM_UNAVAILABLE', 'Отправка в Telegram доступна только через бота');
    if (!ctx.appUrl.startsWith('https://')) {
      throw badRequest('TELEGRAM_UNAVAILABLE', 'Для отправки в Telegram нужен публичный HTTPS-адрес приложения');
    }
    const userId = Number(req.player.telegram_id);
    if (!Number.isFinite(userId)) throw badRequest('TELEGRAM_UNAVAILABLE', 'Отправка в Telegram доступна только из Telegram');
    const id = randomUUID();
    putShareImage(id, data);
    const photoUrl = `${ctx.appUrl}/share/${id}.png`;
    try {
      const result = await callTelegram<{ ok: true; result: { id: string; expiration_date: number } }>(
        ctx.botToken,
        'savePreparedInlineMessage',
        {
          user_id: userId,
          result: {
            type: 'photo',
            id: randomUUID().slice(0, 32),
            photo_url: photoUrl,
            thumbnail_url: photoUrl,
            caption: body.caption ?? '',
          },
          allow_user_chats: true,
          allow_bot_chats: false,
          allow_group_chats: false,
          allow_channel_chats: false,
        },
      );
      return { prepared_message_id: result.result.id, url: photoUrl };
    } catch (error) {
      req.log?.error({ err: error }, 'savePreparedInlineMessage failed');
      throw badRequest('TELEGRAM_UNAVAILABLE', 'Не получилось подготовить сообщение в Telegram. Попробуй ещё раз.');
    }
  });
}
