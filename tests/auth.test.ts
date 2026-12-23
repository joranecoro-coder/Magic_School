import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { identityFromTelegramUser, validateInitData } from '../server/auth';

const BOT_TOKEN = '123456:TEST_TOKEN_FOR_UNIT_TESTS';

export function signInitData(user: Record<string, unknown>, authDate: number, botToken = BOT_TOKEN): string {
  const params = new URLSearchParams();
  params.set('query_id', 'AAHdF6IQAAAAAN0XohDhrOrc');
  params.set('user', JSON.stringify(user));
  params.set('auth_date', String(authDate));
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  params.set('hash', hash);
  return params.toString();
}

describe('проверка Telegram initData', () => {
  const user = { id: 777000111, first_name: 'Иван', username: 'ivan_test' };
  const now = new Date('2026-12-19T10:00:00Z');
  const authDate = Math.floor(now.getTime() / 1000);

  it('принимает корректно подписанные данные', () => {
    const initData = signInitData(user, authDate);
    const parsed = validateInitData(initData, BOT_TOKEN, { now });
    expect(parsed.id).toBe(user.id);
    expect(identityFromTelegramUser(parsed)).toEqual({ telegramId: '777000111', username: 'ivan_test', firstName: 'Иван' });
  });

  it('отклоняет подделанного пользователя', () => {
    const initData = signInitData(user, authDate);
    const tampered = initData.replace(encodeURIComponent('Иван'), encodeURIComponent('Злодей'));
    expect(() => validateInitData(tampered, BOT_TOKEN, { now })).toThrow(/подпись/i);
  });

  it('отклоняет чужие данные и устаревшие данные', () => {
    const initData = signInitData(user, authDate);
    expect(() => validateInitData(initData, '999:OTHER_TOKEN', { now })).toThrow(/подпись/i);
    const expired = signInitData(user, authDate - 90000);
    expect(() => validateInitData(expired, BOT_TOKEN, { now, maxAgeSeconds: 86400 })).toThrow(/устарели/i);
  });

  it('учитывает поле signature в HMAC-подписи реального Telegram initData', () => {
    const params = new URLSearchParams();
    params.set('query_id', 'AAHdF6IQAAAAAN0XohDhrOrc');
    params.set('user', JSON.stringify(user));
    params.set('auth_date', String(authDate));
    params.set('signature', 'base64url-signature-from-telegram');
    const dataCheckString = [...params.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');
    const secretKey = createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    params.set('hash', createHmac('sha256', secretKey).update(dataCheckString).digest('hex'));
    const parsed = validateInitData(params.toString(), BOT_TOKEN, { now });
    expect(parsed.id).toBe(user.id);
  });

  it('не принимает данные без пользователя или подписи', () => {
    expect(() => validateInitData('auth_date=1&user=%7B%22id%22%3A1%7D', BOT_TOKEN, { now })).toThrow(/hash/i);
    const noUser = new URLSearchParams({ auth_date: String(authDate), hash: '00' }).toString();
    expect(() => validateInitData(noUser, BOT_TOKEN, { now })).toThrow();
  });
});
