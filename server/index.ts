import fs from 'node:fs';
import path from 'node:path';
import { createApp } from './app';

function loadDotEnv(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    try {
      process.loadEnvFile(envPath);
    } catch (error) {
      console.warn(`Не удалось прочитать .env: ${(error as Error).message}`);
    }
  }
}

async function main(): Promise<void> {
  loadDotEnv();
  const isProduction = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT ?? (isProduction ? 3000 : 3001));
  const host = process.env.HOST ?? '0.0.0.0';
  const { app, ctx } = await createApp({ logger: true, serveStatic: isProduction ? true : undefined });

  try {
    await app.listen({ port, host });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }

  app.log.info(
    {
      academy: ctx.content.config.academyName,
      demoMode: ctx.demoMode,
      demoSeed: ctx.demoSeed,
      staticServed: isProduction,
      database: process.env.DATABASE_PATH ?? './data/academy.sqlite',
    },
    'Сервер академии запущен',
  );
  if (!ctx.botToken) {
    app.log.warn('TELEGRAM_BOT_TOKEN не задан: работает локальный демо-вход (DEMO_MODE). Для продакшена укажите токен и DEMO_MODE=false.');
  }

  const shutdown = async () => {
    await app.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void main();
