import fs from 'node:fs';
import path from 'node:path';
import { setupTelegramWebhook } from '../server/bot';

const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch {
    // некритично: переменные могут быть заданы в окружении
  }
}

async function main() {
  const botToken = process.env.TELEGRAM_BOT_TOKEN ?? '';
  const appUrl = process.env.APP_URL ?? '';
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET ?? '';
  if (!botToken) throw new Error('Не задан TELEGRAM_BOT_TOKEN в .env');
  if (!appUrl.startsWith('https://')) {
    throw new Error('APP_URL в .env должен быть публичным HTTPS-адресом приложения (например, https://academy.example.ru)');
  }
  if (!webhookSecret) console.warn('Предупреждение: TELEGRAM_WEBHOOK_SECRET пустой. Рекомендую задать длинную случайную строку.');
  const result = await setupTelegramWebhook({ botToken, appUrl, webhookSecret });
  console.log('Telegram настроен.');
  console.log(`Вебхук: ${result.webhookUrl}`);
  console.log('Кнопка меню и команды /start, /help установлены.');
}

main().catch((error) => {
  console.error((error as Error).message);
  process.exit(1);
});
