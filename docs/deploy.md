# Деплой

Приложение — один процесс Node.js: Fastify отдаёт API и собранный фронтенд из `dist/web`, данные хранит в SQLite (`node:sqlite`). Для пилота достаточно одного небольшого сервера или контейнера.

## Локальная продакшен-сборка

```bash
npm ci
npm run build
# Linux/macOS (демо-режим только для локального просмотра):
NODE_ENV=production DEMO_MODE=true DEMO_SEED=true PORT=3000 npm start
```

```powershell
# Windows PowerShell:
$env:NODE_ENV='production'; $env:DEMO_MODE='true'; $env:DEMO_SEED='true'; $env:PORT='3000'; npm start
```

Открыть http://localhost:3000. Для реального продакшена `DEMO_MODE=false` (см. [telegram.md](telegram.md)).

> Сервер кеширует файлы `dist/web` при старте. После `npm run build` перезапустите процесс, иначе браузер может получить старый `index.html`/ассеты.

## Docker

В репозитории есть `Dockerfile` (многоступенчатая сборка на `node:24-bookworm-slim`) и `.dockerignore`.

```bash
docker build -t academy-of-the-midnight-bell .
```

Запуск в продакшене (переменные можно передать через `--env-file .env`):

```bash
docker run -d --name academy --restart unless-stopped \
  -p 127.0.0.1:3000:3000 \
  -v academy_data:/app/data \
  --env-file .env \
  academy-of-the-midnight-bell
```

- Том `/app/data` хранит `academy.sqlite` (и WAL-файлы). Без тома база исчезнет при пересоздании контейнера.
- В образе `NODE_ENV=production`, `PORT=3000`, `HOST=0.0.0.0`, `DATABASE_PATH=/app/data/academy.sqlite`, `CONTENT_DIR=/app/content`.
- Контейнер работает от пользователя `node`; том должен быть доступен ему на запись.
- Порт наружу лучше не публиковать: поставьте перед контейнером reverse proxy с HTTPS и проксируйте на `127.0.0.1:3000`.

## Reverse proxy и HTTPS

Telegram Mini App требует HTTPS с валидным сертификатом. Пример для **Caddy** (сертификат Let's Encrypt выпускается автоматически):

```caddyfile
academy.example.ru {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

Пример для **Nginx** + certbot:

```nginx
server {
    listen 80;
    server_name academy.example.ru;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name academy.example.ru;

    ssl_certificate     /etc/letsencrypt/live/academy.example.ru/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/academy.example.ru/privkey.pem;

    client_max_body_size 1m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

WebSocket-прокси не нужен: приложение использует обычные HTTP-запросы.

## Ручной деплой на VPS (без Docker)

1. Установите Node.js 24 LTS и `git`/`rsync`.
2. Разместите проект в `/opt/academy`, создайте `.env` по `.env.example`.
3. `npm ci && npm run build`.
4. Запускайте `npm start` под менеджером процессов. Пример unit-файла `/etc/systemd/system/academy.service`:

```ini
[Unit]
Description=Academy of Seven Winds
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/academy
EnvironmentFile=/opt/academy/.env
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=3
User=academy

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now academy
sudo systemctl status academy
```

5. Настройте reverse proxy и HTTPS (см. выше).

## Обновление версии

```bash
git pull            # или rsync новой версии
npm ci
npm run build
npm test
# перезапустить процесс: systemctl restart academy
# для Docker: пересобрать образ (docker build -t academy-of-the-midnight-bell .) и пересоздать контейнер
```

Миграции SQLite применяются автоматически при старте. Перед обновлением продакшена сделайте резервную копию базы.

## Резервные копии

SQLite в режиме WAL. Надёжные варианты:

- **Онлайн-копия** утилитой `sqlite3` (если установлена): `sqlite3 data/academy.sqlite ".backup 'backup-$(date +%F).sqlite'"`.
- **Холодная копия**: остановить процесс и скопировать `data/academy.sqlite` (а также `-wal` и `-shm`, если они есть).
- Для контейнера: `docker run --rm -v academy_data:/data -v "$PWD":/backup alpine cp /data/academy.sqlite /backup/` после короткой остановки контейнера либо аналогичная команда с `sqlite3 .backup`.

Храните несколько последних копий вне сервера. Восстановление: остановить сервер, положить файл на место `academy.sqlite`, удалить старые `-wal`/`-shm`, запустить сервер.

## Ограничения текущей архитектуры

- **Один экземпляр.** SQLite-файл рассчитан на один процесс; не запускайте несколько реплик против одной базы. При росте нагрузки переезжайте на PostgreSQL (см. [roadmap.md](roadmap.md)).
- **Локальные файлы.** Загруженных пользователями файлов нет; весь контент лежит в `content/` и `dist/web`.
- **Логи** пишутся в stdout (JSON, pino) — собирайте их средствами systemd/journald или Docker.
- **Секреты** храните только в `.env`/переменных окружения; `.env` исключён из git и Docker-контекста.

## Проверка после деплоя

```bash
curl -fsS https://academy.example.ru/api/health
curl -sI https://academy.example.ru/ | head -n 1     # ожидается HTTP/2 200
curl -s -o /dev/null -w "%{http_code}\n" https://academy.example.ru/api/me   # без авторизации: 401
```

Далее — чек-лист из [telegram.md](telegram.md).
