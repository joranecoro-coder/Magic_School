import fs from 'node:fs';
import path from 'node:path';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import fastifyStatic from '@fastify/static';
import { resolveIdentity } from './auth';
import { handleTelegramUpdate } from './bot';
import { buildContext, getOrCreatePlayer, type AppContext, type AppOptions } from './context';
import { ApiError } from './errors';
import { registerHouseRoutes } from './routes/house';
import { registerMiscRoutes } from './routes/misc';
import { registerOnboardingRoutes } from './routes/onboarding';
import { registerPaymentsRoutes } from './routes/payments';
import { registerPracticeRoutes } from './routes/practice';
import { registerReferralsRoutes } from './routes/referrals';
import { registerStoryRoutes } from './routes/story';
import { registerStudyRoutes } from './routes/study';
import { registerWardrobeRoutes } from './routes/wardrobe';
import { registerDailyTasksRoutes } from './routes/daily-tasks';
import { registerShareRoutes } from './routes/share';
import { getShareImage } from './share-images';
import { ensureDemoSeed } from './seed';

export interface CreateAppOptions extends AppOptions {
  logger?: boolean;
  serveStatic?: boolean | string;
}

export interface CreatedApp {
  app: FastifyInstance;
  ctx: AppContext;
}

export async function createApp(options: CreateAppOptions = {}): Promise<CreatedApp> {
  const ctx = buildContext(options);
  if (ctx.demoSeed) ensureDemoSeed(ctx);

  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 256 * 1024 });

  app.addHook('onClose', async () => {
    try {
      ctx.db.close();
    } catch {
      // База уже может быть закрыта — не мешаем остановке сервера.
    }
  });

  app.setErrorHandler((error, req, reply) => {
    if (error instanceof ApiError) {
      return reply.code(error.statusCode).send({
        error: { code: error.code, message: error.message, ...(error.details !== undefined ? { details: error.details } : {}) },
      });
    }
    req.log.error({ err: error }, 'Unhandled API error');
    return reply.code(500).send({ error: { code: 'INTERNAL_ERROR', message: 'Что-то пошло не так. Попробуйте ещё раз.' } });
  });

  app.get('/api/health', async () => ({
    ok: true,
    service: 'academy-of-seven-winds',
    content: {
      houses: ctx.content.houses.length,
      wands: ctx.content.wands.length,
      items: ctx.content.items.length,
      chests: ctx.content.chests.length,
      dailySets: ctx.content.daily.length,
      weeklySets: ctx.content.weekly.length,
      chapters: ctx.content.story.length,
    },
  }));

  // Публичная ссылка на временную картинку для Telegram Stories / шаринга.
  app.get<{ Params: { file: string } }>('/share/:file', async (req, reply) => {
    const id = req.params.file.replace(/\.png$/i, '');
    const data = getShareImage(id);
    if (!data) return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Картинка не найдена' } });
    return reply.type('image/png').header('Cache-Control', 'public, max-age=3600').send(data);
  });

  // Вебхук Telegram: без initData-авторизации, но с проверкой секрета.
  app.post('/api/telegram/webhook', async (req, reply) => {
    const provided = req.headers['x-telegram-bot-api-secret-token'];
    const secret = Array.isArray(provided) ? provided[0] : provided;
    if (ctx.webhookSecret) {
      if (secret !== ctx.webhookSecret) return reply.code(401).send({ ok: false });
    } else if (!ctx.demoMode) {
      return reply.code(403).send({ ok: false });
    }
    try {
      await handleTelegramUpdate(ctx, req.body as never);
    } catch (error) {
      req.log.error({ err: error }, 'Telegram update handling failed');
    }
    return reply.send({ ok: true });
  });

  // Все игровые API-маршруты требуют Telegram initData (или DEMO_MODE).
  await app.register(
    async (api) => {
      api.addHook('preHandler', async (req) => {
        const identity = resolveIdentity(req, ctx.authConfig, ctx.clock());
        req.player = getOrCreatePlayer(ctx, identity);
        req.appContext = ctx;
      });
      registerMiscRoutes(api, ctx);
      registerOnboardingRoutes(api, ctx);
      registerPracticeRoutes(api, ctx);
      registerStoryRoutes(api, ctx);
      registerHouseRoutes(api, ctx);
      registerStudyRoutes(api, ctx);
      registerDailyTasksRoutes(api, ctx);
      registerWardrobeRoutes(api, ctx);
      registerShareRoutes(api, ctx);
      registerReferralsRoutes(api, ctx);
      registerPaymentsRoutes(api, ctx);
    },
    { prefix: '/api' },
  );

  // Раздача собранного фронтенда в продакшене (npm run build → dist/web).
  const staticOption = options.serveStatic;
  const staticDir =
    typeof staticOption === 'string'
      ? path.resolve(staticOption)
      : staticOption === false
        ? null
        : path.resolve(process.cwd(), 'dist', 'web');
  const shouldServeStatic = staticDir !== null && fs.existsSync(path.join(staticDir, 'index.html'));
  if (staticDir && shouldServeStatic) {
    await app.register(fastifyStatic, { root: staticDir, prefix: '/', wildcard: false });
  }

  app.setNotFoundHandler((req: FastifyRequest, reply: FastifyReply) => {
    const url = req.raw.url ?? '';
    if (url.startsWith('/api/')) {
      return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Маршрут не найден' } });
    }
    if (shouldServeStatic && staticDir && req.method === 'GET') {
      return reply.type('text/html; charset=utf-8').sendFile('index.html', staticDir);
    }
    return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Страница не найдена' } });
  });

  return { app, ctx };
}
