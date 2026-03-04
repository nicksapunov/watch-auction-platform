# Technical Design Document: Watch Auction Platform

**Feature name:** `watch-auction-platform`  
**Версия:** 1  
**Ссылка на PRD:** [prd-watch-auction-platform.md](./prd-watch-auction-platform.md)

---

## 1. Overview / Контекст

**Цель:** Реализовать веб-платформу аукционов по продаже часов с внутренней валютой (токенами), пополнением через Stripe, резервированием токенов при ставках и возвратом проигравшим по окончании аукциона.

**Ключевые ограничения:**
- Первый релиз: только Stripe (фиат), без крипто-оплаты.
- Обязательно: Dependency Injection, единый стек React / Next.js / Node.js + Express, Socket.io для real-time, MongoDB + Mongoose, Tailwind для верстки.
- Точные версии зависимостей — последние стабильные на момент дизайна.

**Правила токенов (из PRD):** при ставке — резервирование на счёте; по окончании аукциона — списание только у победителя, возврат резервов всем проигравшим.

---

## 2. Current Architecture & Codebase Summary

Проект **greenfield**: репозиторий не содержит прикладного кода, только PRD и связанные документы.

**Просмотренные артефакты:**

| Путь | Назначение |
|------|------------|
| `prds/watch-auction-platform/prd-watch-auction-platform.md` | Финальный PRD с правилами токенов, Stripe, «Мои ставки»/«Мои выигрыши» и принятыми решениями |
| `prds/watch-auction-platform/design-watch-auction-platform.md` | Данный TDD |

Текущей архитектуры и кодовой базы нет; ниже описана предлагаемая архитектура с нуля.

---

## 3. Proposed Architecture / High-Level Design

**Стек и версии (фиксированы):**

| Компонент | Версия | Примечание |
|-----------|--------|------------|
| Node.js | 22.x LTS | Рекомендуется 22.12+ |
| React | 19.0.0 | Стабильный |
| Next.js | 15.2.x | App Router, React 19 |
| Express | 5.0.1 | Backend API |
| Socket.io (server) | 4.8.3 | Real-time |
| socket.io-client | 4.8.3 | Клиент |
| MongoDB | 7.x | Драйвер через Mongoose |
| Mongoose | 8.8.3 | ORM |
| Tailwind CSS | 3.4.17 | Стабильная 3.x (4.x опционально позже) |
| Stripe | 17.4.0 | Оплата (актуальная стабильная) |
| TypeScript | 5.7.x | Строгий режим |

**Выбор монорепо:** один репозиторий с пакетами `apps/web` (Next.js) и `apps/api` (Express + Socket.io). Общие типы и константы — в `packages/shared` при необходимости.

**High-Level схема:**

```mermaid
flowchart TB
    subgraph Client
        Browser[Browser]
        NextApp[Next.js App]
        Browser --> NextApp
    end

    subgraph "Backend (Node.js)"
        API[Express API]
        WS[Socket.io Server]
        API --> WS
    end

    subgraph Services
        AuthS[Auth Service]
        AuctionS[Auction Service]
        TokenS[Token/Balance Service]
        StripeS[Stripe Service]
        NotifyS[Notification Service]
    end

    subgraph Data
        MongoDB[(MongoDB)]
    end

    NextApp -->|REST / Auth| API
    NextApp -->|WebSocket| WS
    API --> AuthS
    API --> AuctionS
    API --> TokenS
    API --> StripeS
    WS --> AuctionS
    WS --> TokenS
    WS --> NotifyS
    AuthS --> MongoDB
    AuctionS --> MongoDB
    TokenS --> MongoDB
    StripeS -->|Webhook| API
```

**Потоки:**
- **Frontend:** Next.js (React 19), App Router, Tailwind; вызовы REST к Express API; подписка на события Socket.io для обновления ставок/таймера/завершения аукционов.
- **Backend:** Express — REST API, JWT-авторизация, Stripe webhooks; Socket.io — привязка к тому же HTTP-серверу, комнаты по `auctionId` для рассылки обновлений.
- **Слой сервисов:** внедрение зависимостей (DI) через контейнер (например, `tsyringe` или ручной container); репозитории за абстракциями (интерфейсы), реализация — Mongoose.
- **Фоновая обработка:** по истечении времени аукциона — закрытие лота (определение победителя, списание у победителя, возврат резервов), триггер по cron/планировщику или очереди (см. раздел 5).

---

## 4. Components & Interfaces

### 4.1. Frontend (Next.js App)

| Компонент | Ответственность | Интерфейс |
|-----------|-----------------|------------|
| **Layout / Auth** | Общий layout, проверка JWT, редирект на логин | — |
| **Pages (App Router)** | Маршруты: `/`, `/login`, `/register`, `/auctions`, `/auctions/[id]`, `/wallet`, `/my-bids`, `/my-wins`, `/admin/*` | Next.js routes |
| **API client** | Вызовы REST к `NEXT_PUBLIC_API_URL`, подстановка `Authorization: Bearer <token>` | `getAuctions()`, `placeBid()`, `getMe()`, и т.д. |
| **Socket client** | Инициализация Socket.io, подписка на комнаты по `auctionId` | События: `bid:placed`, `auction:ended`, `auction:updated` |
| **Stripe** | Инициализация Checkout Session на бэкенде, редирект на Stripe; после возврата — обновление баланса (запрос к API или событие) | Использование Stripe Checkout / Payment Element по решению |

### 4.2. Backend — Express API

| Модуль | Ответственность | API (кратко) |
|--------|-----------------|--------------|
| **Auth** | Регистрация, логин, выдача JWT, восстановление пароля (email) | `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| **Users** | Профиль, смена пароля (опционально) | `GET /users/me`, `PATCH /users/me` |
| **Auctions** | CRUD аукционов (админ), список и один лот (публично + авторизованно) | `GET /auctions`, `GET /auctions/:id`, `POST/PATCH/DELETE /admin/auctions` |
| **Bids** | Размещение ставки (резервирование), история ставок по пользователю | `POST /auctions/:id/bids`, `GET /users/me/bids`, `GET /users/me/wins` |
| **Wallet** | Баланс, резервы, история транзакций; создание Stripe Checkout Session | `GET /users/me/balance`, `GET /users/me/transactions`, `POST /wallet/checkout-session` |
| **Webhooks** | Stripe webhook — подтверждение оплаты, начисление токенов | `POST /webhooks/stripe` (raw body, Stripe signature) |

Все защищённые маршруты — middleware проверки JWT; админ-маршруты — дополнительная проверка роли `admin`.

### 4.3. Backend — Socket.io

| Назначение | События | Комната |
|------------|--------|--------|
| Обновление лота | Сервер эмитит `bid:placed`, `auction:updated` (текущая цена, лидер, таймер) | `auction:{auctionId}` |
| Завершение аукциона | Сервер эмитит `auction:ended` (победитель, итог) | `auction:{auctionId}` |
| Клиент | Подключение к комнате по `auctionId` после входа на страницу лота | `join(auctionId)` |

Клиент при монтировании страницы лота подписывается на комнату; при размонтировании — отписывается. Сервер при принятии ставки и при завершении аукциона дергает сервис уведомлений, который эмитит в соответствующую комнату.

### 4.4. Сервисы (DI)

Все сервисы получают зависимости через конструктор (интерфейсы репозиториев и других сервисов). Регистрация в DI-контейнере при старте приложения.

| Сервис | Зависимости | Ответственность |
|--------|-------------|-----------------|
| **AuthService** | UserRepository, TokenService (JWT), EmailService (опционально для сброса пароля) | Регистрация, логин, выдача JWT, сброс пароля |
| **AuctionService** | AuctionRepository, BidRepository | CRUD аукционов, валидация времени и мин. шага; получение списка/лота |
| **BidService** | BidRepository, TokenService (баланс/резервы), AuctionRepository, NotificationService | Проверка активности аукциона и мин. ставки; резервирование токенов; размещение ставки; вызов NotificationService для Socket.io |
| **TokenService** (Balance) | UserRepository (или отдельный BalanceRepository), TransactionRepository | Расчёт доступного баланса (баланс − резервы); резервирование; снятие резерва и списание у победителя; возврат резервов проигравшим; начисление при успешном Stripe payment |
| **StripeService** | Config (secret key), TokenService, TransactionRepository | Создание Checkout Session; обработка webhook (проверка подписи, начисление токенов, запись транзакции) |
| **AuctionClosingService** | AuctionRepository, BidRepository, TokenService, NotificationService | По расписанию/событию: найти аукционы с `endsAt <= now` и статусом «идёт»; определить победителя; списать у победителя, вернуть резервы остальным; обновить статус аукциона; уведомить через Socket.io |
| **NotificationService** | Socket.io server instance | Эмит в комнаты `auction:{id}` событий `bid:placed`, `auction:updated`, `auction:ended` |

Репозитории (AuctionRepository, BidRepository, UserRepository, TransactionRepository и т.д.) — абстракции над Mongoose-моделями; реализация в `infrastructure/persistence/mongoose`.

---

## 5. Data Model & DB Changes

Модели MongoDB (Mongoose). Все даты в UTC.

### 5.1. User

```javascript
// User
{
  _id: ObjectId,
  email: string,           // unique, lowercase
  passwordHash: string,
  role: 'user' | 'admin',
  displayName?: string,    // никнейм для отображения победителя
  createdAt: Date,
  updatedAt: Date
}
// Индексы: email (unique)
```

### 5.2. Wallet / Balance

Баланс и резервы хранить либо в документе User (поля `balance`, `reservedTotal`), либо в отдельной коллекции `wallets` с `userId`. Рекомендация: отдельная коллекция `wallets` для масштабируемости и чёткого учёта.

```javascript
// Wallet
{
  _id: ObjectId,
  userId: ObjectId,        // ref User, unique
  balanceCents: number,   // доступный баланс в «центах» (минимальная единица токенов)
  updatedAt: Date
}
// Индексы: userId (unique)
```

Резервы — отдельная коллекция, чтобы знать, сколько и по какому аукциону зарезервировано.

```javascript
// Reservation
{
  _id: ObjectId,
  userId: ObjectId,
  auctionId: ObjectId,
  amountCents: number,     // зарезервированная сумма по этой ставке (макс. ставка пользователя по аукциону)
  createdAt: Date,
  updatedAt: Date
}
// Индексы: (userId, auctionId) unique; auctionId
```

Логика: при новой ставке пользователя по аукциону — увеличиваем резерв до суммы новой ставки (разница списывается с `balanceCents`). При закрытии аукциона: у победителя — удаляем резерв и уменьшаем `balanceCents` на сумму выигрышной ставки; у остальных — удаляем резервы по этому аукциону и возвращаем `amountCents` в `balanceCents`.

### 5.3. Auction

```javascript
// Auction
{
  _id: ObjectId,
  title: string,
  description: string,
  imageUrls: string[],     // или один mainImageUrl
  status: 'scheduled' | 'active' | 'ended' | 'cancelled',
  startsAt: Date,
  endsAt: Date,
  minStepCents: number,    // минимальный шаг ставки
  currentPriceCents: number,
  winnerId: ObjectId?,
  createdBy: ObjectId,
  createdAt: Date,
  updatedAt: Date
}
// Индексы: status, endsAt (для джоба закрытия); status + startsAt/endsAt для списков
```

### 5.4. Bid

```javascript
// Bid
{
  _id: ObjectId,
  auctionId: ObjectId,
  userId: ObjectId,
  amountCents: number,
  createdAt: Date
}
// Индексы: (auctionId, amountCents desc) — для определения лидера/победителя; (userId, createdAt) — для «Мои ставки»
```

### 5.5. Transaction (история операций с балансом)

```javascript
// Transaction
{
  _id: ObjectId,
  userId: ObjectId,
  type: 'deposit' | 'reserve' | 'release' | 'charge_win' | 'refund',
  amountCents: number,     // для reserve/release/refund — положительное
  auctionId?: ObjectId,
  stripePaymentIntentId?: string,
  metadata?: object,
  createdAt: Date
}
// Индексы: userId + createdAt; auctionId (для отчётов)
```

### 5.6. Миграции

Миграции для MongoDB: скрипты (например, на Node.js или migrate-mongo), создающие индексы. Исходных данных нет — миграции только на создание индексов и при необходимости начального админа (seed).

---

## 6. API / Contracts

Базовый URL API: `https://api.example.com` или относительный прокси из Next.js.

### 6.1. Auth

```http
POST /auth/register
Content-Type: application/json
{ "email": "u@example.com", "password": "***", "displayName": "Nick" }
→ 201 { "user": { "id", "email", "displayName", "role" }, "accessToken": "..." }

POST /auth/login
{ "email": "u@example.com", "password": "***" }
→ 200 { "user": {...}, "accessToken": "..." }

POST /auth/forgot-password
{ "email": "u@example.com" }
→ 200 { "message": "..." }

POST /auth/reset-password
{ "token": "...", "newPassword": "***" }
→ 200
```

### 6.2. Auctions

```http
GET /auctions?status=active&page=1&limit=20
→ 200 { "items": [...], "total": number }

GET /auctions/:id
→ 200 { "id", "title", "description", "imageUrls", "status", "startsAt", "endsAt", "minStepCents", "currentPriceCents", "leaderUserId?", "winnerId?", "winnerDisplayName?" }

POST /admin/auctions   (admin)
Body: { title, description, imageUrls, startsAt, endsAt, minStepCents }
→ 201 { "id", ... }
```

### 6.3. Bids

```http
POST /auctions/:id/bids
Authorization: Bearer <token>
{ "amountCents": number }
→ 201 { "bid": { "id", "amountCents", "createdAt" } }
→ 400 insufficient_balance | auction_not_active | bid_below_minimum
```

### 6.4. Wallet

```http
GET /users/me/balance
→ 200 { "balanceCents": number, "reservedCents": number }

GET /users/me/transactions?page=1&limit=20
→ 200 { "items": [...], "total": number }

POST /wallet/checkout-session
{ "amountCents": number }  // или packageId
→ 200 { "sessionId": "...", "url": "https://checkout.stripe.com/..." }
```

### 6.5. My Bids / My Wins

```http
GET /users/me/bids
→ 200 { "items": [ { "auction": {...}, "myBids": [...], "currentLeaderUserId?", "status" } ], "total": number }

GET /users/me/wins
→ 200 { "items": [ { "auction": {...}, "winningBid": {...} } ], "total": number }
```

### 6.6. Webhook

```http
POST /webhooks/stripe
Stripe-Signature: ...
Body: raw (для верификации подписи)
→ 200
```

### 6.7. Socket.io Events

**Клиент подписывается:** `socket.emit('join:auction', { auctionId })`  
**Сервер шлёт:**
- `bid:placed` — `{ bidId, userId, amountCents, createdAt }`
- `auction:updated` — `{ currentPriceCents, leaderUserId?, endsAt }`
- `auction:ended` — `{ winnerId, winnerDisplayName?, finalPriceCents }`

---

## 7. Data & Control Flows

### 7.1. Размещение ставки (резервирование)

```mermaid
sequenceDiagram
  participant C as Client
  participant API as Express API
  participant BidS as BidService
  participant TokenS as TokenService
  participant Notify as NotificationService
  participant DB as MongoDB

  C->>API: POST /auctions/:id/bids { amountCents }
  API->>BidS: placeBid(userId, auctionId, amountCents)
  BidS->>DB: auction active? minStep?
  BidS->>TokenS: reserve(userId, auctionId, amountCents)
  TokenS->>DB: session: balance -= delta, upsert Reservation
  TokenS-->>BidS: ok
  BidS->>DB: create Bid
  BidS->>DB: update Auction currentPriceCents, leader
  BidS->>Notify: emit bid:placed, auction:updated
  Notify->>C: Socket.io
  BidS-->>API: result
  API-->>C: 201
```

Расчёт резерва: для данного `(userId, auctionId)` уже может быть резерв (предыдущая макс. ставка). Новая ставка должна быть >= currentPrice + minStep. Резерв обновляется до `amountCents`; с баланса списывается разница между новым резервом и старым.

### 7.2. Завершение аукциона

```mermaid
sequenceDiagram
  participant Job as Scheduler/Cron
  participant CloseS as AuctionClosingService
  participant TokenS as TokenService
  participant Notify as NotificationService
  participant DB as MongoDB

  Job->>CloseS: run()
  CloseS->>DB: find auctions endsAt<=now, status=active
  loop For each auction
    CloseS->>DB: find best bid (max amountCents)
    CloseS->>TokenS: chargeWinner(winnerId, auctionId, amountCents)
    TokenS->>DB: remove Reservation, balance -= amountCents, Transaction
    CloseS->>TokenS: releaseReservations(auctionId, excludeUserId: winnerId)
    TokenS->>DB: for each reservation: balance += amountCents, delete Reservation, Transaction
    CloseS->>DB: update Auction status=ended, winnerId
    CloseS->>Notify: emit auction:ended
  end
```

Планировщик: либо cron каждую минуту, либо очередь (Bull/BullMQ) с отложенными джобами по `endsAt` каждого аукциона. Рекомендация: cron «раз в минуту» + выборка аукционов с `endsAt` в прошедшей минуте — проще для первого релиза.

---

## 8. Error Handling & Edge Cases

| Ситуация | Код/поведение | Стратегия |
|----------|----------------|-----------|
| Недостаточно баланса при ставке | 400 `insufficient_balance` | Проверка перед резервированием: `balanceCents - currentReserved + reservationForThisAuction >= newBidAmount`. |
| Ставка ниже текущей + minStep | 400 `bid_below_minimum` | Валидация в BidService. |
| Аукцион не активен | 400 `auction_not_active` | Проверка `status === 'active'` и `now` между `startsAt` и `endsAt`. |
| Одновременные ставки (гонка) | 409 или повтор | Использовать MongoDB transaction при резервировании + создании Bid; при конфликте — 409 и предложить обновить страницу. |
| Аукцион без ставок к моменту окончания | status → ended, winnerId = null | Не списывать и не возвращать; только обновить статус. |
| Stripe webhook повторная доставка | Идемпотентность | По `paymentIntent.id` или `event.id` проверять, не начисляли ли уже токены (запись в Transaction). |
| JWT истёк | 401 | Клиент редирект на логин или refresh (если введём refresh token). |
| Нет прав админа | 403 | Middleware role check. |

Логирование: все ошибки логировать с requestId; 5xx не раскрывать детали клиенту.

---

## 9. Performance & Scalability

- **Целевые метрики (v1):** время ответа API p95 < 500 ms; страница лота с открытым Socket — обновление ставки < 2 s.
- **Индексы:** как указано в разделе 5; дополнительно составной по `(status, endsAt)` для джоба закрытия.
- **Кеш:** в первом релизе опционально — Redis для сессий или rate limit; список аукционов можно кешировать на короткое время (1 min), если нагрузка вырастет.
- **Socket.io:** масштабирование — sticky sessions или адаптер Redis (при нескольких инстансах API). В v1 достаточно одного инстанса.
- **Stripe:** webhook обрабатывать асинхронно (быстро ответить 200, обработку в фоне), чтобы Stripe не ретраил.

---

## 10. Security & Compliance

- **AuthN:** JWT в `Authorization: Bearer`; пароли — bcrypt (cost 12). Восстановление пароля — токен с TTL в ссылке (хранить хэш токена в отдельной коллекции).
- **AuthZ:** роль `admin` в User; middleware проверяет роль для `/admin/*`.
- **Stripe:** webhook проверять через `stripe.webhooks.constructEvent(payload, signature, secret)`; не доверять телу без проверки.
- **Input:** валидация всех вводов (например, zod или express-validator); санитизация для XSS при выводе на фронте (React экранирует по умолчанию).
- **HTTPS:** обязательно в production; куки при необходимости — httpOnly, secure, sameSite.
- **PII:** email и пароль — минимально необходимые данные; логи не должны содержать пароли и токены. GDPR: возможность экспорта/удаления данных — вынести в отдельный этап или кратко реализовать (экспорт профиля + транзакций по запросу).

---

## 11. Testing Strategy

- **Unit:** сервисы (BidService, TokenService, AuctionClosingService) с моками репозиториев; расчёт резерва и возвратов.
- **Integration:** API-тесты (supertest) против тестовой MongoDB; сценарии: регистрация → логин → пополнение (мок Stripe) → ставка → закрытие аукциона (мок cron) → проверка балансов и «Мои выигрыши».
- **E2E:** Playwright или Cypress — сценарий: гость смотрит лот → логин → ставка → (симуляция окончания или ожидание) → проверка «Мои ставки»/«Мои выигрыши».
- **Покрытие:** цель ≥ 80% для сервисов и API-роутов; критичные пути (ставка, закрытие, Stripe webhook) — обязательно покрыты.

---

## 12. Deployment & Migration Plan

- **Среда:** Node 22 LTS; MongoDB 7.x (managed или self-hosted).
- **Переменные:** `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FRONTEND_URL`, `API_URL`.
- **Старт:** поднять API (Express + Socket.io), затем Next.js (build + start). Или Next.js в режиме standalone и прокси к API.
- **Миграции:** перед деплоем выполнить скрипты создания индексов; seed начального админа при первом запуске (флаг или отдельная команда).
- **Feature flags:** в v1 не обязательны; при необходимости — переменная окружения для отключения регистрации или включения Stripe test/live.
- **Rollback:** откат на предыдущую версию приложения; откат миграций БД не предусмотрен (только добавление индексов).

---

## 13. Risks & Mitigations

| Риск | Митигация |
|------|-----------|
| Гонка при одновременных ставках | MongoDB transactions при резервировании + создании Bid; явная проверка баланса внутри транзакции. |
| Задержка закрытия аукциона | Cron раз в минуту — задержка до 1 мин приемлема; при необходимости — очередь с отложенными джобами по `endsAt`. |
| Stripe webhook недоступен | Retry у Stripe; идемпотентность; мониторинг неуспешных webhook и ручная сверка при инциденте. |
| Рост нагрузки на Socket.io | Один инстанс в v1; при масштабировании — Redis adapter + sticky sessions. |

---

## 14. Open Questions / TBD

- **Контакт победителя:** способ связи с победителем (внутренние сообщения, отображение email только победителю в «Мои выигрыши») — уточнить на этапе реализации.
- **Изображения лотов:** хранение в S3-совместимом хранилище или через Stripe/внешний CDN; в TDD предполагается поле `imageUrls` (массив URL), источник URL — TBD.
- **Лимиты ставок:** максимальная ставка или лимит резервов на пользователя — при необходимости добавить в следующей итерации.

---

**Конец документа.**
