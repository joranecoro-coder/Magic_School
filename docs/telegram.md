# Подключение Telegram

## Что понадобится

- Аккаунт Telegram и бот, созданный в [@BotFather](https://t.me/BotFather).
- Публичный **HTTPS**-адрес, по которому доступно приложение (Telegram не открывает Mini App по `http` и по `localhost`).
- Сервер с Node.js 24+ либо Docker (см. [deploy.md](deploy.md)).

## Шаг 1. Создать бота

1. Напишите @BotFather команду `/newbot`, задайте отображаемое имя и username (должен заканчиваться на `bot`).
2. Сохраните токен вида `123456789:AA...` — это `TELEGRAM_BOT_TOKEN`.
3. Придумайте длинную случайную строку для `TELEGRAM_WEBHOOK_SECRET`, например:
   `openssl rand -hex 32` (Linux/macOS) или `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

## Шаг 2. Заполнить окружение на сервере

В `.env` рядом с приложением (или в переменных окружения контейнера):

```env
NODE_ENV=production
PORT=3000
HOST=0.0.0.0
APP_URL=https://academy.example.ru
DATABASE_PATH=./data/academy.sqlite
CONTENT_DIR=./content

TELEGRAM_BOT_TOKEN=123456789:AA...
TELEGRAM_BOT_USERNAME=my_academy_bot
TELEGRAM_WEBHOOK_SECRET=<длинная случайная строка>

DEMO_MODE=false
DEMO_SEED=false
```

Важно:

- `APP_URL` — точный публичный HTTPS-адрес без слэша в конце.
- В продакшене **обязательно** `DEMO_MODE=false`. При `DEMO_MODE=true` любой клиент может представиться другим учеником через заголовок `X-Demo-User` и получить его прогресс. Демо-режим нужен только для локальной разработки и приёмки.
- `DEMO_SEED` работает только вместе с `DEMO_MODE=true` и в продакшене не нужен.

## Шаг 3. Запустить приложение и проверить доступность

```bash
npm ci
npm run build
npm start
# в другом терминале:
curl https://academy.example.ru/api/health
```

Ответ `{"ok":true,...}` означает, что приложение доступно по HTTPS и готово принимать вебхук. Настройте reverse proxy с сертификатом (пример для Caddy/Nginx — в [deploy.md](deploy.md)).

## Шаг 4. Настроить бота одной командой

```bash
npm run telegram:setup
```

Скрипт `scripts/telegram-setup.ts` читает `.env` и вызывает Telegram Bot API:

- `setWebhook` → `https://<APP_URL>/api/telegram/webhook` с `secret_token` и `allowed_updates: ["message", "pre_checkout_query"]`;
- `setChatMenuButton` → кнопка меню «Открыть академию» с типом `web_app` и адресом `APP_URL`;
- `setMyCommands` → команды `/start` («Открыть академию») и `/help` («Как играть»).

Если меняли домен или `TELEGRAM_WEBHOOK_SECRET`, просто запустите `npm run telegram:setup` ещё раз.

Проверить вебхук вручную:

```bash
curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"
```

В ответе должны быть нужный `url`, пустой `last_error_message` и `pending_update_count: 0`.

> Не публикуйте токен и не вставляйте его в чаты/скриншоты. При утечке перевыпустите токен в @BotFather (`/revoke`) и обновите `.env`.

## Шаг 5. Проверка в Telegram

1. Откройте своего бота, отправьте `/start`.
2. Бот ответит приветствием с кнопкой «Открыть академию» (если `APP_URL` начинается с `https://`). Письмо открывается уже внутри Mini App первым экраном онбординга.
3. Нажмите кнопку — откроется Mini App. Также приложение открывается из кнопки меню слева от поля ввода.
4. Пройдите онбординг: письмо → палочка → персонаж → распределение. После подтверждения факультета появится главный экран, стартовые метла, питомец, артефакт и приветственный сундук.
5. Проверьте, что в `/api/health` и логах сервера нет ошибок, а в браузере Telegram — пустая консоль.

## Как устроена авторизация

- `index.html` подключает официальный SDK `https://telegram.org/js/telegram-web-app.js`; после загрузки доступен `window.Telegram.WebApp.initData`.
- Клиент (`src/lib/api.ts`) отправляет `initData` в каждом запросе в заголовке `X-Telegram-Init-Data`.
- Сервер (`server/auth.ts`) проверяет подпись HMAC-SHA256, срок `auth_date` (не старше 24 часов) и достаёт `user.id`. Аккаунт создаётся при первом запросе, `first_name`/`username` обновляются при каждом входе.
- Если передан неверный `initData` — API отвечает `401` всегда; если `initData` отсутствует, а `DEMO_MODE=false`, — тоже `401`. Если задан `ALLOWED_TELEGRAM_IDS` и ID не входит в список — `403`.
- В браузере вне Telegram `initData` отсутствует, поэтому без `DEMO_MODE=true` приложение покажет экран ошибки входа — это ожидаемо.

## Локальная проверка Telegram-режима

1. Поднимите локальный сервер в продакшен-режиме: `npm run build`, затем `NODE_ENV=production DEMO_MODE=false TELEGRAM_BOT_TOKEN=... PORT=3000 npm start`.
2. Откройте HTTPS-туннель на порт 3000 (например, `cloudflared tunnel --url http://localhost:3000` или ngrok).
3. Укажите полученный `https://...` адрес в `APP_URL` и запустите `npm run telegram:setup`.
4. Откройте бота в Telegram. После перезапуска туннеля адрес меняется — повторите шаг 3.

Для локальной приёмки без Telegram проще использовать `DEMO_MODE=true` (см. README).

## Закрытый тест для друзей (без открытого доступа)

- Telegram не открывает Mini App по `http://localhost` и по локальному IP — нужен публичный **HTTPS**-адрес. Для теста с компьютера можно поднять временный туннель (`cloudflared tunnel --url http://localhost:3000` или ngrok). Пока туннель и сервер запущены, друг сможет открыть приложение по ссылке.
- Для постоянного теста с другом лучше развернуть приложение на сервере/хостинге с HTTPS (см. [deploy.md](deploy.md)); SQLite-базу храните на постоянном диске (`/app/data` или `data/`).
- Чтобы ботом не мог воспользоваться любой, кто узнал username, задайте `ALLOWED_TELEGRAM_IDS` — список Telegram ID через запятую (свой и друга; ID можно узнать через @userinfobot). Остальные получат `403 FORBIDDEN`.
- Ссылка-приглашение для друга формируется во вкладке «Друзья» и имеет вид `https://t.me/<TELEGRAM_BOT_USERNAME>?start=<код>` (нужно задать `TELEGRAM_BOT_USERNAME` без `@`). Друг открывает ссылку, проходит онбординг и становится вашим рефералом; его активность (25+ очков факультету) приближает бесплатный «Кованый сундук» — 1 за каждых 3 активных друзей.
- Не публикуйте ссылку и токен бота в открытых чатах. Токен от @BotFather храните только в `.env` на сервере; при утечке — `/revoke` в BotFather.

## Вебхук

- Маршрут: `POST /api/telegram/webhook`.
- Если задан `TELEGRAM_WEBHOOK_SECRET`, сервер сверяет заголовок `X-Telegram-Bot-Api-Secret-Token`; при несовпадении — `401`.
- Если секрет пуст, вебхук принимается только при `DEMO_MODE=true`, иначе — `403`.
- Обработчик отвечает `200 {"ok":true}` почти всегда, чтобы Telegram не повторял доставку; ошибки обработки пишутся в лог.
- Бот отвечает на `/start` (в том числе `/start <реферальный_код>` — открывает Mini App с `?ref=<код>`) и `/help`, обрабатывает `pre_checkout_query` и `successful_payment` для покупки сундуков за Telegram Stars. После обновления кода перезапустите `npm run telegram:setup`, чтобы вебхук подписался на `pre_checkout_query`. Уведомления и рассылки — в [roadmap.md](roadmap.md).
- Для ссылок-приглашений задайте `TELEGRAM_BOT_USERNAME` (без `@`). Без него ссылка в демо-режиме ведёт на `APP_URL/?ref=<код>`.

## Если что-то не работает

| Симптом | Причина и решение |
| --- | --- |
| В Telegram пустой экран или ошибка входа | Не задан/неверен `TELEGRAM_BOT_TOKEN` или `DEMO_MODE=true` не выключен; проверьте лог сервера и `getWebhookInfo` |
| `/start` не отвечает | Вебхук не установлен, неверный `APP_URL` или сервер недоступен по HTTPS; перезапустите `npm run telegram:setup` |
| Кнопка меню не открывает приложение | В @BotFather у бота не задан Mini App URL или адрес не HTTPS; `setChatMenuButton` вызывается скриптом настройки |
| `401` у всех запросов | Откройте приложение заново из Telegram (истёк `auth_date`) или проверьте, что сборка содержит SDK в `index.html` |
| `403` на вебхуке | `TELEGRAM_BOT_TOKEN` задан, а `TELEGRAM_WEBHOOK_SECRET` пуст или не совпадает с тем, что установлен в Telegram |
| Старая версия интерфейса после обновления | Пересоберите (`npm run build`) и перезапустите сервер: статика кешируется при старте |

## Чек-лист перед приглашением пользователей

- [ ] `DEMO_MODE=false`, `DEMO_SEED=false`.
- [ ] `TELEGRAM_BOT_TOKEN` и `TELEGRAM_WEBHOOK_SECRET` заданы, `.env` не попадает в git и недоступен снаружи.
- [ ] HTTPS работает, сертификат продлевается автоматически.
- [ ] `getWebhookInfo` без ошибок.
- [ ] `/start` и кнопка меню открывают приложение.
- [ ] Полный проход онбординга и одной практики проверен на реальном аккаунте.
- [ ] Настроено резервное копирование `data/`.
