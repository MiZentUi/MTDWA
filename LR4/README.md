# Realty - агентство недвижимости

Учебный проект ЛР4: полноценный сайт агентства недвижимости на React, Express и MongoDB.

## Стек

- **Клиент:** React 18, React Router 6, Vite.
- **Сервер:** Node.js, Express 4, Mongoose 8, JWT, bcryptjs, multer.
- **База:** MongoDB 7.
- **AI:** Cloudflare Workers AI, OpenAI-совместимый endpoint.

## Структура

```text
LR4/
├── client/                 React SPA
│   ├── public/properties/  локальные фотографии объектов
│   └── src/
│       ├── auth/           AuthContext
│       ├── components/     PropertyAssistant, DealManager, VirtualTour и др.
│       ├── pages/          главная, каталог, объект, кабинет, вход, регистрация
│       └── utils/time.js   форматирование дат в часовом поясе пользователя
├── server/
│   ├── src/models/         6 Mongoose-моделей
│   ├── src/routes/         REST API
│   ├── src/openapi.js      OpenAPI 3
│   └── src/seed.js         демо-данные
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

## Быстрый запуск локально

Требования: Node.js 20+, MongoDB 7 (локально или в Docker).

```bash
cp .env.example .env
# заполните MONGODB_URI, JWT_SECRET и, при необходимости, AI/Google-переменные

# 1. MongoDB в Docker
docker run -d --name lr4-mongo -p 27017:27017 -v lr4-mongo-data:/data/db mongo:7

# 2. Сервер
cd server
npm install
npm run seed        # первый запуск; повторный seed идемпотентен
npm run dev         # http://localhost:4000

# 3. Клиент 
cd client
npm install
npm run dev         # http://localhost:5173
```

Vite проксирует `/api` на `http://localhost:4000`.

Если запускать сервер без Vite, он сам раздаст собранный клиент из `client/dist`:

```bash
cd client && npm run build
cd ../server && npm start
# http://localhost:4000
```

## Docker Compose

```bash
cp .env.example .env
docker compose up --build
# приложение: http://localhost:4000
```

Compose поднимает MongoDB и приложение, автоматически выполняет seed на пустой базе и сохраняет загруженные документы в volume `uploads`.

## Демо-доступ

| Роль          | Email                 | Пароль         |
| ------------- | --------------------- | -------------- |
| Администратор | `admin@realty.local`  | `Admin12345!`  |
| Агент         | `agent@realty.local`  | `Agent12345!`  |
| Клиент        | `client@realty.local` | `Client12345!` |

Дополнительно: `agent2@realty.local` и `client2@realty.local` с теми же паролями агента/клиента.

## Переменные окружения

| Переменная                                 | Назначение                                                  |
| ------------------------------------------ | ----------------------------------------------------------- |
| `PORT`                                     | Порт Express, по умолчанию `4000`                           |
| `MONGODB_URI`                              | Строка подключения MongoDB                                  |
| `JWT_SECRET`                               | Секрет подписи JWT                                          |
| `JWT_EXPIRES_IN`                           | Срок жизни токена, например `7d`                            |
| `CLIENT_URL`                               | Адрес React-клиента для OAuth-редиректа                     |
| `PUBLIC_URL`                               | Публичный адрес сервера                                     |
| `SEED_ON_START`                            | `true` — заполнить пустую базу при старте                   |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Включают вход через Google; пустые значения скрывают кнопку |
| `GOOGLE_CALLBACK_URL`                      | Callback OAuth: `/api/auth/google/callback`                 |
| `CLOUDFLARE_AI_BASE_URL`                   | OpenAI-совместимый base URL Cloudflare Workers AI           |
| `CLOUDFLARE_AI_API_TOKEN`                  | Токен Cloudflare (только на сервере)                        |
| `CLOUDFLARE_AI_MODEL`                      | Модель, поддерживающая текст и изображения                  |
| `CLOUDFLARE_AI_MAX_TOKENS`                 | Лимит ответа, рекомендуется `1800`                          |
| `CLOUDFLARE_AI_TIMEOUT_MS`                 | Таймаут запроса к AI                                        |

AI и Google OAuth необязательны: без них сайт работает, а соответствующие кнопки/функции аккуратно сообщают об отсутствии настройки.

## API

- Swagger UI: <http://localhost:4000/api/docs>
- OpenAPI JSON: <http://localhost:4000/api/openapi.json>
- Проверка состояния: <http://localhost:4000/api/health>

Основные группы методов:

- `/api/auth` — регистрация, вход, профиль, провайдеры, Google OAuth;
- `/api/users` — список пользователей для сотрудников;
- `/api/properties` — CRUD, поиск, сортировка, метаданные;
- `/api/deals` — сделки, смена статусов, комиссия;
- `/api/deals/:id/documents` — список и загрузка документов;
- `/api/documents/:id` — скачивание, проверка, удаление;
- `/api/payments` — платежи по аренде и отметка оплаты;
- `/api/viewings` — заявки на просмотр;
- `/api/ai` — описание объекта, вопросы по объекту и анализ фотографии.

## Полезные команды

```bash
# повторный seed с очисткой коллекций
cd server && npm run seed -- --force

# production-сборка клиента
cd client && npm run build

# production-запуск сервера (раздаёт client/dist)
cd server && npm start

# проверка API
curl http://localhost:4000/api/health
```
