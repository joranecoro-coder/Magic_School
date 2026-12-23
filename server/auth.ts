import { createHmac, timingSafeEqual } from 'node:crypto';
import type { FastifyRequest } from 'fastify';
import { forbidden, unauthorized } from './errors';

export interface TelegramIdentity {
  telegramId: string;
  username: string | null;
  firstName: string;
}
export interface RawTelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

const MAX_FIRST_NAME_LENGTH = 64;

export function validateInitData(
  initData: string,
  botToken: string,
  options: { maxAgeSeconds?: number; now?: Date } = {},
): RawTelegramUser {
  const maxAgeSeconds = options.maxAgeSeconds ?? 86400;
  const now = options.now ?? new Date();
  if (!initData || !botToken) throw new Error('Пустые данные авторизации');

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) throw new Error('В initData нет подписи hash');
  // HMAC hash покрывает все поля, кроме самого hash (включая поле signature).
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

  // По документации Telegram: secret_key = HMAC_SHA256(key="WebAppData", message=bot_token).
  const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const expected = createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(hash, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new Error('Неверная подпись initData');
  }

  const authDate = Number(params.get('auth_date'));
  if (!Number.isFinite(authDate)) throw new Error('В initData нет корректного auth_date');
  const ageSeconds = now.getTime() / 1000 - authDate;
  if (ageSeconds > maxAgeSeconds) throw new Error('Данные Telegram устарели');
  if (ageSeconds < -60) throw new Error('auth_date из будущего');

  const rawUser = params.get('user');
  if (!rawUser) throw new Error('В initData нет пользователя');
  let user: RawTelegramUser;
  try {
    user = JSON.parse(rawUser) as RawTelegramUser;
  } catch {
    throw new Error('Некорректный user в initData');
  }
  if (!user || typeof user.id !== 'number') throw new Error('Некорректный идентификатор пользователя Telegram');
  return user;
}

export function identityFromTelegramUser(user: RawTelegramUser): TelegramIdentity {
  const firstName = (user.first_name ?? '').trim().slice(0, MAX_FIRST_NAME_LENGTH) || 'Ученик';
  return {
    telegramId: String(user.id),
    username: user.username ?? null,
    firstName,
  };
}

const DEMO_NAMES: Record<string, string> = {
  demo: 'Алиса',
  alice: 'Алиса',
  tester: 'Тестер',
  tester2: 'Тестер Два',
};

function demoIdentity(req: FastifyRequest): TelegramIdentity {
  const raw = req.headers['x-demo-user'];
  const slug = (Array.isArray(raw) ? raw[0] : raw ?? '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'demo';
  // В демо-режиме можно передать имя (как first_name в Telegram) через X-Demo-Name в URL-кодировке.
  const rawNameHeader = req.headers['x-demo-name'];
  const rawName = Array.isArray(rawNameHeader) ? rawNameHeader[0] : rawNameHeader;
  let providedName = '';
  if (rawName) {
    try {
      providedName = decodeURIComponent(rawName).trim().replace(/\s+/g, ' ').slice(0, MAX_FIRST_NAME_LENGTH);
    } catch {
      providedName = '';
    }
  }
  const name = providedName || DEMO_NAMES[slug] || slug.charAt(0).toUpperCase() + slug.slice(1);
  return { telegramId: `demo:${slug}`, username: `demo_${slug}`, firstName: name };
}

export interface AuthConfig {
  botToken: string;
  demoMode: boolean;
  maxAgeSeconds?: number;
  /** Если задан список, пускаем только этих Telegram ID (закрытый тест для друзей). */
  allowedTelegramIds?: string[];
}

/** Возвращает пользователя Telegram либо демо-пользователя (только если включён DEMO_MODE). */
export function resolveIdentity(req: FastifyRequest, config: AuthConfig, now = new Date()): TelegramIdentity {
  const header = req.headers['x-telegram-init-data'];
  const initData = Array.isArray(header) ? header[0] : header;
  const allowed = (config.allowedTelegramIds ?? []).map((id) => id.trim()).filter(Boolean);
  const assertAllowed = (identity: TelegramIdentity): TelegramIdentity => {
    if (allowed.length > 0 && !allowed.includes(identity.telegramId)) {
      throw forbidden('Доступ к тестированию ограничен — попросите приглашение у организатора');
    }
    return identity;
  };
  // Если клиент прислал Telegram initData, подпись проверяется всегда — без обходов.
  if (initData) {
    if (!config.botToken) throw unauthorized('Не настроена проверка подписи Telegram initData');
    try {
      const user = validateInitData(initData, config.botToken, { maxAgeSeconds: config.maxAgeSeconds, now });
      return assertAllowed(identityFromTelegramUser(user));
    } catch (error) {
      if (error instanceof Error && 'statusCode' in error) throw error;
      throw unauthorized(`Не удалось проверить данные Telegram: ${(error as Error).message}`);
    }
  }
  if (config.demoMode) return assertAllowed(demoIdentity(req));
  throw unauthorized();
}
