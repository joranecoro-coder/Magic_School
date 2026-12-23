# Архитектура

## Общая схема

```
Telegram Mini App / браузер
        │  HTTPS, fetch /api/*  (X-Telegram-Init-Data: <initData> | X-Demo-User в демо-режиме)
        ▼
Fastify 5 (server/)
  ├─ /api/health                без авторизации
  ├─ /api/telegram/webhook      секрет из X-Telegram-Bot-Api-Secret-Token
  ├─ /api/* (плагин с preHandler → resolveIdentity → req.player)
  │     misc · onboarding · study · daily-tasks · story · house · wardrobe · referrals · payments · share
  ├─ @fastify/static → dist/web (продакшен)
  └─ SPA-fallback: любой GET не /api/* → index.html
        │
        ├─ SQLite (node:sqlite, ./data/academy.sqlite по умолчанию, WAL)
        └─ Telegram Bot API (ответы на /start, /help)
```

Один процесс, один пакет. В dev-режиме Vite (5173) проксирует `/api` на Fastify (3001). В production Fastify сам раздаёт собранный клиент из `dist/web`.

## Ключевые принципы

1. **Сервер — источник истины.** Клиент не присылает очки, результаты тестов, предметы или пыль. Он отправляет только выбранные варианты ответов и идентификаторы действий; всё остальное считает сервер.
2. **Идемпотентность и защита от повторов.**
   - прохождение задания — уникальность `(player_id, task_key)` в `study_attempts`;
   - ежедневный вход — уникальность `(player_id, visit_day)` в `daily_visits`;
   - очки — `UNIQUE (player_id, reason, source_key)` в `point_ledger`;
   - сундуки — `UNIQUE (player_id, source_key)` в `player_chests`;
   - выбор в главе — первичный ключ `(player_id, chapter_id)`;
   - открытие сундука — условный `UPDATE … WHERE opened_at IS NULL` с проверкой `changes === 1` внутри транзакции.
3. **Транзакции.** Начисление очков, выдача сундуков и предметов выполняются в `transaction(db, fn)` (BEGIN IMMEDIATE / COMMIT / ROLLBACK).
4. **Контент отделён от кода.** `content/*.json` валидируется Zod при старте (`server/content.ts`); контентные ошибки валят старт, а не отдельный запрос.
5. **Типы общие.** `shared/types.ts` — DTO запросов/ответов для клиента и сервера; `shared/constants.ts` — редкости, слоты, подписи типов предметов.
6. **Ошибки в едином формате.** `{ error: { code, message, details? } }`; класс `ApiError` в `server/errors.ts`, статусы 400/401/403/404/409/422/429.

## Авторизация

`server/auth.ts`:

- **Telegram-режим** (`TELEGRAM_BOT_TOKEN` задан): заголовок `X-Telegram-Init-Data: <initData>`. Клиент берёт `initData` из `window.Telegram.WebApp` (SDK `https://telegram.org/js/telegram-web-app.js` подключён в `index.html` с `defer`, чтобы не блокировать разбор страницы). Сервер проверяет HMAC-SHA256 по алгоритму Telegram (`secret = HMAC_SHA256("WebAppData", bot_token)`, `hash = HMAC_SHA256(secret, data_check_string)`), `auth_date` не старше `maxInitDataAgeSeconds` (по умолчанию 86400 с). Из `user` берутся `id`, `username`, `first_name`. Если `initData` нет или подпись неверна, в продакшене (`DEMO_MODE=false`) возвращается 401.
- **Демо-режим** (`DEMO_MODE=true`): заголовок `X-Demo-User` (по умолчанию `demo`), идентичность `demo_{имя}`. В production `DEMO_MODE` по умолчанию `false`; если `DEMO_MODE=false` и токен не задан, API отвечает 401.
- Игрок создаётся при первом запросе (`getOrCreatePlayer`). `first_name`/`username` записываются только при изменении, а `last_seen_at` — с троттлингом раз в 5 минут, чтобы не делать `UPDATE` на каждый API-запрос.

Фронтенд (`src/lib/telegram.ts`): `initTelegram()` вызывает `Telegram.WebApp.ready()` и `expand()`; `getInitData()` берёт `Telegram.WebApp.initData`, при его отсутствии — демо-имя из `?user=` или `localStorage`. `useTelegramBack` подключает нативную кнопку «Назад» Telegram на под-экранах.

## API

Все маршруты ниже, кроме `/api/health` и `/api/telegram/webhook`, требуют авторизации и работают с игроком из `req.player`. Игровые маршруты требуют завершённого онбординга (`requireReady` → 409 `ONBOARDING_NOT_COMPLETE`).

| Метод и путь | Назначение |
| --- | --- |
| `GET /api/health` | Проверка живости + количество загруженного контента |
| `POST /api/telegram/webhook` | Обновления бота (`/start`, `/start <код>`, `/help`), `pre_checkout_query` и `successful_payment` |
| `GET /api/me` | Игрок, персонаж, дом, стартовая палочка, экипировка, все персонажи и дома, публичный конфиг, игровой день/неделя, число закрытых сундуков |
| `POST /api/onboarding/letter/read` | Прочитать письмо (этап `letter → wand_test`) |
| `POST /api/character` | Выбрать персонажа один раз после подтверждения палочки и распределения (`{ characterId }`); повторно — 409 `CHARACTER_LOCKED` |
| `GET /api/daily-tasks` | Два ежедневных задания (`potion`, `astrology`) с кулдауном 12 часов, наградой 100 × множитель очков и пыли, частичным успехом 50% и текущим множителем |
| `GET /api/study` | Сводка заданий: два задания (`potion`, `astrology`) с заданием или таймером восстановления |
| `POST /api/study/:subject/start` | `{ taskKey }` → сервер сохраняет момент старта активной фазы для проверки времени |
| `POST /api/study/:subject/submit` | Ответ на задание (`potion` / `astrology`): сервер проверяет старт и своё время, оценивает по своему сиду, начисляет 100 × множитель очков дому и 100 × множитель пыли (при частичном успехе — 50%), запускает 12-часовое восстановление |
| `GET /api/onboarding/wand` | Вопросы испытания палочки (только этап `wand_test`) |
| `POST /api/onboarding/wand/submit` | Ответы → палочка, проценты, баллы; выбор фиксируется сразу, повторная отправка — 409 `WAND_LOCKED` |
| `GET /api/onboarding/wand/result` | Текущий результат испытания |
| `POST /api/onboarding/wand/confirm` | Зафиксировать палочку |
| `GET /api/onboarding/sorting` | Вопросы распределения (только этап `sorting_test`) |
| `POST /api/onboarding/sorting/submit` | Ответы → дом, проценты; выбор фиксируется сразу, повторная отправка — 409 `HOUSE_LOCKED` |
| `GET /api/onboarding/sorting/result` | Текущий результат распределения |
| `POST /api/onboarding/sorting/confirm` | Зафиксировать дом и выдать приветственный сундук |
| `GET /api/home` | Сводка главной: ежедневный вход, гонка Кубка (standings), число закрытых сундуков |
| `POST /api/home/visit` | Получить награду за ежедневный вход: очки, серия, выданные сундуки и новое состояние входа |
| `GET /api/referrals` | Код приглашения, ссылка, список приглашённых, активные друзья и доступные бесплатные сундуки |
| `POST /api/referrals/bind` | `{ code }` → привязка нового игрока к пригласившему |
| `POST /api/payments/chest` | `{ chestId }` → счёт Telegram Stars (XTR) или демо-покупка вне Telegram |
| `GET /api/payments/:id` | Статус платежа игрока |
| `GET /api/story` | Список глав: открыта/прочитана, порог практик, прогресс |
| `GET /api/story/:chapterId` | Глава: блоки, выбор, выбранный вариант и последствие |
| `POST /api/story/:chapterId/choose` | `{ choiceId }` → последствие и начисленная пыль |
| `GET /api/house-cup` | Таблица факультетов, топ участников, личная статистика, правила |
| `GET /api/wardrobe` | Экипировка, открытые предметы, закрытые сундуки, история, каталог 36 предметов, шансы, кулдауны и бесплатные сундуки, пыль, палочка |
| `GET /api/wardrobe/collection` | Все 36 предметов с `is_unlocked`, надетые слоты, множитель и прогресс по редкостям |
| `POST /api/chest/open` | `{ chestId, method: dust | stars | free }` или `{ chestRowId }` → предмет, `is_duplicate`, пыль/баланс, множитель |
| `POST /api/wardrobe/equip` | `{ slot, itemId | null }` → экипировка и новый множитель (только открытые предметы) |

## Бэкенд: модули

| Файл | Ответственность |
| --- | --- |
| `server/index.ts` | Загрузка `.env`, запуск, graceful shutdown |
| `server/app.ts` | `createApp`: контекст, маршруты, статика, error handler, not-found |
| `server/context.ts` | `AppContext`, создание/обновление игрока, этапы, `buildMe`, выдача сундуков |
| `server/auth.ts` | Проверка initData, демо-вход |
| `server/content.ts` | Zod-схемы и загрузка контента, индексы по id |
| `server/db.ts` | Открытие SQLite, WAL, внешние ключи, применение миграций |
| `server/time.ts` | `gameDay`, `weekKey`, `weekInfo`, `weeklyCycleIndex`, `nextDayResetAt` |
| `server/game/onboarding.ts` | Подсчёт весов палочек/домов, проценты |
| `server/game/study.ts` | Генерация заданий зельеварение/астрология, оценка и расчёт награды |
| `server/game/daily-visits.ts` | Ежедневный вход: серия, очки, сундук и расписание на 7 дней |
| `server/game/loot.ts` | Взвешенный выбор, гарантия (pity), расчёт шансов |
| `server/routes/*.ts` | HTTP-слой: валидация входа, вызовы правил, DTO |
| `server/seed.ts` | Демо-ученики и стартовые очки факультетов (только при `DEMO_MODE && DEMO_SEED`) |
| `server/bot.ts` | `welcomeText`, ответы на `/start` (включая реферальный код) и `/help`, платежные обновления, `setupTelegramWebhook` |
| `server/game/quiz-order.ts` | Детерминированное перемешивание вариантов ответов онбординга |
| `server/game/referrals.ts` | Коды приглашений, привязка, награда за 25 очков приглашённого |
| `server/game/payments.ts` | Проверка `pre_checkout_query` и идемпотентное завершение платежа |

## Фронтенд: модули

| Файл | Ответственность |
| --- | --- |
| `src/App.tsx` | Загрузка `/api/me`; пока `stage !== 'ready'` — экран онбординга, иначе `BrowserRouter` с ленивыми страницами; привязка реферального кода с повтором при сетевой ошибке |
| `src/pages/onboarding/*` | Письмо, `WandFlow`, `SortingFlow`, `CharacterScreen` (2 портрета своего факультета) — тест ↔ результат, повторное прохождение, PNG-результат |
| `src/pages/Home.tsx` | Визитка ученика на сцене, статистика, блок «Приступить к заданиям», окно ежедневной награды при первом входе за день; обновление по `resetAt` и при возврате видимости |
| `src/pages/StudyGame.tsx` | Прохождение задания (зельеварение/астрология), серверный старт и отправка результата |
| `src/pages/Story.tsx` | Вкладка «Задания»: два ежедневных задания с таймером восстановления и модалка с правилами |
| `src/pages/StoryChapter.tsx` | Чтение главы, выбор, переход к следующей главе |
| `src/pages/Friends.tsx` | Вкладка «Друзья»: ссылка-приглашение и список приглашённых |
| `src/pages/House.tsx` | Кубок школы: столбики факультетов, топ-5 учеников своего факультета, правила |
| `src/pages/Wardrobe.tsx` | Вкладки «Обзор», «Сундуки», «Коллекция»: слоты и попап палочки, 3 сундука, 36 предметов блоками по редкостям без фильтров и кнопок, карточка находки |
| `src/pages/Profile.tsx` | Профиль, статистика, правила, переключатель демо-ученика |
| `src/components/Layout.tsx` | Каркас: верхняя панель, 5 вкладок (Школа, Занятия, Кубок школы, Гардероб, Друзья), бейджи сундуков, переменные темы дома, Telegram BackButton |
| `src/components/Ui.tsx` | `Button`, `Card`, `Modal` (нижний лист), `ProgressBar`, `Chip`, `RarityChip`, состояния загрузки/ошибки |
| `src/components/Art.tsx` | SVG-арт: гербы с лентой девиза, замок, печать, палочки, метла, питомцы, артефакты, сундуки, журавлик, компас |
| `src/components/Character.tsx` | Портрет или слоистый анимированный SVG-ученик (палочка, метла, питомец, артефакт); используется в UI и в картинках-результатах |
| `src/components/ShareCard.tsx`, `ShareCardModal.tsx`, `src/lib/share.tsx` | Кнопка «Поделиться», ленивая модалка и ленивый генератор SVG 1080×1350 → PNG через Image + canvas; `react-dom/server` не попадает в основной бандл |
| `src/components/Quiz.tsx` | Прохождение квиза онбординга (один вопрос за раз, прогресс, назад/далее) |
| `src/lib/api.ts` | `request`, `ApiError`, типизированный клиент `api.*`, `errorMessage` |
| `src/lib/queries.ts` | Ключи TanStack Query, `useMe`, `useInvalidate` |
| `src/lib/telegram.ts` | Типы `Telegram.WebApp`, инициализация, `initData`, демо-пользователь, `haptic`, `useTelegramBack` |
| `src/lib/format.ts` | Склонения, даты, недели, проценты, инициалы |

Состояние сервера живёт в TanStack Query; после мутаций точечно инвалидируются (`useInvalidate`) нужные ключи: `me`, `home`, `dailyTasks`, `story`, `chapter(id)`, `study`, `houseCup`, `wardrobe`, `referrals`, `wandResult`, `sortingResult`. Главная не опрашивает сервер по таймеру: она обновляется по достижении `me.resetAt` и при возврате вкладки. Код привязки к пригласившему отмечается в `sessionStorage` только после успешного запроса, поэтому при сетевой ошибке попытка повторится.

## Дизайн и тема

- Тёмная «ночная академия»: фон `#070b1c` с синими радиальными градиентами и звёздным небом, золото `#e8b86a`, заголовки — Cormorant Garamond, текст — Manrope. Шрифты вкомпилированы через `@fontsource` (без внешних CDN).
- Мобильный каркас `max-width: 540px`; на широких экранах — колонка по центру. Нижняя панель из 5 вкладок: Школа (`/`), Занятия (`/story`), Кубок школы (`/house`), Гардероб (`/wardrobe`), Друзья (`/friends`); профиль — по аватару в шапке. Главная ведёт в «Занятия» (`/story`); из вкладки «Занятия» открываются задания `/study/:subject`, главы сюжета доступны по прямым ссылкам `/story/:chapterId`.
- Тема факультета задаётся CSS-переменными `--house`, `--house-soft`, `--house-deep` на уровне экрана/каркаса.
- Герб факультета (`HouseCrest`): геральдический щит, поясок с тремя звёздами, фигура-символ, на крупных размерах — лента с латинским девизом. Формы и рисунок оригинальные.
- Анимации: дыхание и покачивание ученика, ветер в мантии, свечение палочки, моргание, полёт питомца, появление герба, «поп» палочки и находки, плавные прогресс-бары, тосты; при `prefers-reduced-motion` отключаются.
- Доступность: фокус-обводки у кнопок, `aria-label` у шагов и иконочных элементов, модалка с `role="dialog"`, закрытие по Escape и фону, `aria-selected` у фильтров.

## Тесты

`npm test` (Vitest, окружение Node):

- `tests/time.test.ts` — границы дня и недели по Москве, ротации.
- `tests/game.test.ts` — выбор палочки/дома, взвешенный бросок, гарантия, шансы.
- `tests/content.test.ts` — валидность контента, перекрёстные ссылки, отсутствие внутренних имён и удалённых наборов практик.
- `tests/auth.test.ts` — подпись initData, срок жизни, демо-режим, продакшен без токена.
- `tests/api.test.ts` — сквозные сценарии через `app.inject`: онбординг и повторные прохождения, запреты после подтверждения, ежедневные задания и вход, смена дня, сюжет, Кубок, сундуки, гарантия, дубликаты, экипировка, чужой сундук, демо-сид; проверка, что старые `/api/practice/*` и `/api/home/visit/intro` отвечают 404.
- `tests/study.test.ts` — задания: фиксированная сложность (4 ингредиента, 5 звёзд), награда 100 очков и пыли, частичный успех 50%, 12-часовое восстановление, античит (без старта, слишком быстро, чужой `taskKey`, серверное время), коэффициенты и отсутствие удалённых занятий.
- `tests/navigation.test.ts` — стек навигации и fallback-маршруты «Назад».

Тесты используют временную БД в памяти/временной папке, подменяемые часы и ГПСЧ.
