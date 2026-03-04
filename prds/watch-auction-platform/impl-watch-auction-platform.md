# Implementation Plan: Watch Auction Platform

**Feature:** `watch-auction-platform`  
**Источники:** PRD v3, TDD §1–14  
**Файл плана:** `impl-watch-auction-platform.md`  
**Автор:** nicksapunov

---

## 1. Инфраструктура проекта и монорепо

- [x] **1.** Настроить монорепо, зависимости, TypeScript, скрипты.
- Настроить монорепо: `apps/web` (Next.js 15), `apps/api` (Express 5), при необходимости `packages/shared`.
- Зафиксировать версии: Node 22.x, React 19, Next.js 15.2.x, Express 5.0.1, Mongoose 8.8.x, TypeScript 5.7, Tailwind 3.4.x.
- Настроить TypeScript (strict), общие tsconfig для apps и shared.
- Добавить скрипты запуска (dev, build, test) в корень и в пакеты.
- _Requirements: FR-3, FR-11. Design: §3._

---

## 2. Модели данных и MongoDB

- [x] **2.** Реализовать все модели Mongoose, индексы, миграции и seed.
- **2.1** Реализовать модель **User** (email, passwordHash, role, displayName, createdAt, updatedAt); уникальный индекс по email. _Design: §5.1._
- **2.2** Реализовать модель **Wallet** (userId, balanceCents, updatedAt); уникальный индекс по userId. _Design: §5.2._
- **2.3** Реализовать модель **Reservation** (userId, auctionId, amountCents, createdAt, updatedAt); уникальный индекс (userId, auctionId), индекс auctionId. _Design: §5.2._
- **2.4** Реализовать модель **Auction** (title, description, imageUrls, status, startsAt, endsAt, minStepCents, currentPriceCents, winnerId, createdBy, createdAt, updatedAt); индексы status, endsAt, (status, startsAt/endsAt). _Design: §5.3._
- **2.5** Реализовать модель **Bid** (auctionId, userId, amountCents, createdAt); индексы (auctionId, amountCents desc), (userId, createdAt). _Design: §5.4._
- **2.6** Реализовать модель **Transaction** (userId, type, amountCents, auctionId?, stripePaymentIntentId?, metadata?, createdAt); индексы userId+createdAt, auctionId. _Design: §5.5._
- **2.7** Добавить скрипт/миграции создания индексов (migrate-mongo или Node-скрипт). _Design: §5.6._
- **2.8** Добавить seed начального администратора (опционально по флагу/команде). _Design: §12._
- _Requirements: FR-3, FR-4, FR-6, FR-7. Design: §5._

---

## 3. Репозитории (абстракции и Mongoose)

- [x] **3.** Реализовать интерфейсы и Mongoose-реализации всех репозиториев.
- **3.1** Описать интерфейсы репозиториев: UserRepository, WalletRepository, ReservationRepository, AuctionRepository, BidRepository, TransactionRepository (CRUD/запросы по TDD).
- **3.2** Реализовать UserRepository (Mongoose): create, findByEmail, findById, update; опционально — коллекция/модель для токенов сброса пароля (hash, userId, expiresAt).
- **3.3** Реализовать WalletRepository и ReservationRepository (create, findByUser, upsertReservation, deleteByAuction, deleteByUserAndAuction и т.д.). _Design: §4.4, §5.2._
- **3.4** Реализовать AuctionRepository (create, findById, findActive, findEnded, updateStatusWinner, findToClose по endsAt). _Design: §5.3._
- **3.5** Реализовать BidRepository (create, findMaxByAuction, findByUser, findByAuction). _Design: §5.4._
- **3.6** Реализовать TransactionRepository (create, findByUser, findByStripeId для идемпотентности). _Design: §5.5, §8._
- _Requirements: FR-3, FR-4. Design: §4.4._

---

## 4. Backend: DI, Express, middleware

- [ ] **4.** Поднять Express, DI, JWT и admin middleware.
- **4.1** Настроить DI-контейнер (tsyringe или ручной): регистрация репозиториев и сервисов при старте приложения.
- **4.2** Поднять Express 5: CORS, JSON body, raw body для `/webhooks/stripe`; базовый health/readiness.
- **4.3** Реализовать JWT middleware (извлечение Bearer token, верификация, req.user). _Design: §10._
- **4.4** Реализовать middleware проверки роли admin для маршрутов `/admin/*`. _Design: §4.2, §10._
- _Requirements: FR-11. Design: §3, §4.2, §10._

---

## 5. Auth: регистрация, подтверждение email, логин

- [ ] **5.** Реализовать регистрацию, верификацию по коду и логин (API + сервисы).
- **5.1** Реализовать EmailService (интерфейс + заглушка или SMTP/SendGrid): отправка кода подтверждения и ссылки/кода сброса пароля. _Design: §7 PRD Technical Considerations._
- **5.2** Реализовать AuthService: register (хеш пароля bcrypt, сохранение пользователя, отправка кода на email); генерация и проверка кода подтверждения (хранение кода/хэша с TTL). _Requirements: US-2, FR-2. Design: §4.4, §6.1._
- **5.3** Добавить эндпоинты: `POST /auth/register` (email, password, displayName) → 201 + user + accessToken или 200 + «введите код»; `POST /auth/verify-email` (email, code) → 200 + user + accessToken. _Design: §6.1._
- **5.4** Реализовать логин: проверка пароля, выдача JWT. `POST /auth/login` → 200 { user, accessToken }. _Requirements: US-2. Design: §6.1._
- _Requirements: US-2, FR-2. Design: §4.4, §6.1._

---

## 6. Auth: восстановление пароля

- [ ] **6.** Реализовать forgot-password и reset-password (токен, email, API).
- **6.1** Реализовать хранение токена сброса пароля (отдельная коллекция или поле: hash токена, userId, expiresAt); генерация безопасного токена и ссылки.
- **6.2** Реализовать в AuthService: forgot-password (поиск по email, генерация токена, отправка ссылки/кода через EmailService); reset-password (проверка токена, обновление пароля, инвалидация токена). _Requirements: US-2, FR-2. Design: §10._
- **6.3** Добавить эндпоинты: `POST /auth/forgot-password`, `POST /auth/reset-password`. _Design: §6.1._
- _Requirements: US-2 (восстановление пароля). Design: §6.1, §10._

---

## 7. Users: профиль и баланс (API)

- [ ] **7.** Реализовать /users/me, баланс, транзакции и TokenService.
- **7.1** Реализовать `GET /users/me` (профиль: id, email, displayName, role) и при необходимости `PATCH /users/me` (displayName). _Design: §6._
- **7.2** Реализовать TokenService: getBalance(userId) → balanceCents, reservedCents (сумма резервов по пользователю); запись транзакций при deposit/reserve/release/charge_win/refund. _Design: §4.4, §5.2, §5.5._
- **7.3** Реализовать эндпоинты: `GET /users/me/balance`, `GET /users/me/transactions?page&limit`. _Design: §6.4._
- _Requirements: FR-3, FR-4. Design: §4.4, §6.4._

---

## 8. Stripe: Checkout Session и webhook

- [ ] **8.** Реализовать создание сессии оплаты и обработку webhook с начислением токенов.
- **8.1** Реализовать StripeService: создание Checkout Session (amountCents или пакет), success/cancel URL на фронт; конфиг (secret key, webhook secret). _Design: §4.4, §6.4._
- **8.2** Реализовать `POST /wallet/checkout-session` (auth): body amountCents → возврат sessionId и url. _Design: §6.4._
- **8.3** Реализовать `POST /webhooks/stripe`: проверка подписи (raw body), обработка payment_intent.succeeded (или checkout.session.completed); идемпотентность по paymentIntent.id / event.id; начисление токенов через TokenService и запись Transaction. _Design: §4.4, §6.6, §8._
- _Requirements: US-3, FR-4. Design: §4.4, §6.4, §6.6, §8._

---

## 9. Auctions: CRUD и публичное API

- [ ] **9.** Реализовать AuctionService и эндпоинты списка/лота/админ CRUD.
- **9.1** Реализовать AuctionService: create, update, findById, findList (фильтр по status, пагинация); валидация startsAt/endsAt, minStepCents. _Design: §4.4._
- **9.2** Реализовать `GET /auctions?status=&page=&limit=` и `GET /auctions/:id` (публично: лот, статус, таймер, currentPriceCents, leaderUserId, winnerId/winnerDisplayName для завершённых). _Design: §6.2._
- **9.3** Реализовать админские эндпоинты: `POST /admin/auctions`, `PATCH /admin/auctions/:id`, `DELETE /admin/auctions/:id` (или отмена). _Requirements: US-1, FR-1. Design: §6.2._
- _Requirements: US-1, US-4, FR-1, FR-5. Design: §4.2, §6.2._

---

## 10. Bids: размещение ставки и резервирование

- [ ] **10.** Реализовать резервирование токенов, BidService и POST /auctions/:id/bids.
- **10.1** Реализовать в TokenService: reserve(userId, auctionId, amountCents) — проверка доступного баланса (balanceCents − reservedTotal + текущий резерв по этому аукциону), обновление/создание Reservation, списание разницы с balanceCents, запись Transaction type reserve; внутри MongoDB transaction при необходимости. _Design: §4.4, §7.1, §8._
- **10.2** Реализовать BidService: проверка аукциона (status active, now между startsAt и endsAt), минимальная ставка (currentPrice + minStep); вызов TokenService.reserve; создание Bid; обновление Auction (currentPriceCents, leader); вызов NotificationService для Socket.io. _Design: §4.4, §7.1._
- **10.3** Реализовать `POST /auctions/:id/bids` (auth): body amountCents; ответ 201 или 400 (insufficient_balance, auction_not_active, bid_below_minimum), при гонке — 409. _Requirements: US-4, FR-6, FR-7. Design: §6.3, §8._
- _Requirements: US-4, FR-6, FR-7. Design: §4.4, §6.3, §7.1, §8._

---

## 11. Socket.io: сервер и события

- [ ] **11.** Подключить Socket.io, комнаты по auctionId, NotificationService.
- **11.1** Привязать Socket.io к тому же HTTP-серверу Express; middleware привязки пользователя по JWT (query/header) для авторизованных соединений.
- **11.2** Обработка события `join:auction` (auctionId): добавление сокета в комнату `auction:{auctionId}`.
- **11.3** Реализовать NotificationService: методы emitBidPlaced(auctionId, payload), emitAuctionUpdated(auctionId, payload), emitAuctionEnded(auctionId, payload); вызовы из BidService и AuctionClosingService. _Design: §4.3, §4.4, §6.7._
- _Requirements: US-4, US-5, US-6. Design: §4.3, §4.4, §6.7._

---

## 12. Завершение аукциона (cron и списание/разморозка)

- [ ] **12.** Реализовать chargeWinner/releaseReservations и AuctionClosingService с cron.
- **12.1** Реализовать в TokenService: chargeWinner(userId, auctionId, amountCents) — удаление Reservation, уменьшение balanceCents, Transaction charge_win; releaseReservations(auctionId, excludeUserId) — возврат баланса и удаление резервов, Transaction refund. _Design: §4.4, §7.2._
- **12.2** Реализовать AuctionClosingService: по расписанию (cron раз в минуту) найти аукционы с status=active и endsAt <= now; для каждого: определить победителя (max bid) или отсутствие ставок; вызвать TokenService (chargeWinner + releaseReservations); обновить Auction (status=ended, winnerId); вызвать NotificationService.emitAuctionEnded. _Requirements: US-6, FR-7, FR-9. Design: §4.4, §7.2._
- **12.3** Подключить планировщик (node-cron или аналог) к запуску API. _Design: §7.2, §12._
- _Requirements: US-6, FR-7, FR-9. Design: §4.4, §7.2._

---

## 13. Мои ставки и мои выигрыши (API)

- [ ] **13.** Реализовать GET /users/me/bids и GET /users/me/wins с контактом доставки.
- **13.1** Реализовать в BidService/отдельном сервисе: getMyBids(userId) — список аукционов с моими ставками, моя макс. ставка, текущий лидер, флаг «перебит»; getMyWins(userId) — список выигранных лотов с суммой и датой. _Design: §6.5._
- **13.2** Реализовать эндпоинты: `GET /users/me/bids`, `GET /users/me/wins`. Ответы по контракту §6.5 (в т.ч. контакт для доставки в wins — из конфига/админки). _Requirements: US-7, FR-10. Design: §6.5._
- _Requirements: US-7, FR-10. Design: §4.2, §6.5._

---

## 14. Уведомление при перебивании (outbid) по email

- [ ] **14.** Реализовать отправку email при outbid предыдущему лидеру.
- **14.1** В EmailService добавить отправку письма «вас перебили» (шаблон с ссылкой на аукцион). _Design: §7 PRD._
- **14.2** В BidService после размещения ставки: если есть предыдущий лидер и он не текущий пользователь — вызвать EmailService для отправки outbid-уведомления предыдущему лидеру. _Requirements: US-5, FR-8. Design: §4.4._
- _Requirements: US-5, FR-8. Design: §7 PRD Technical Considerations._

---

## 15. Контакт для доставки (конфиг/админка)

- [ ] **15.** Добавить хранение и отдачу контакта для доставки в «Мои выигрыши».
- **15.1** Добавить хранение контакта для доставки (переменная окружения или коллекция настроек / админ-настройка); отдавать в `GET /users/me/wins` и при необходимости в публичном API для страницы «Мои выигрыши». _Requirements: US-7, FR-10. Design: §7 PRD, §14 TDD Open Questions._

---

## 16. Frontend: база и авторизация

- [ ] **16.** Next.js, layout, API-клиент, страницы логина/регистрации/верификации/сброса пароля.
- **16.1** Настроить Next.js 15 (App Router), React 19, Tailwind; базовый layout (header, footer, навигация). _Design: §4.1._
- **16.2** Реализовать API-клиент (fetch к NEXT_PUBLIC_API_URL, подстановка Authorization: Bearer из localStorage/cookie); типы ответов по контрактам API. _Design: §4.1._
- **16.3** Страницы: Login (`/login`), Register (`/register` с шагом ввода кода подтверждения), Forgot Password (`/forgot-password`), Reset Password (`/reset-password?token=...`). Интеграция с `POST /auth/login`, register, verify-email, forgot-password, reset-password. _Requirements: US-2. Design: §4.1._
- **16.4** Реализовать проверку JWT в layout/middleware: редирект неавторизованных на логин для защищённых маршрутов; сохранение токена и редирект после успешного входа. _Design: §4.1._
- _Requirements: US-2, FR-2. Design: §4.1._

---

## 17. Frontend: список аукционов и страница лота

- [ ] **17.** Страницы /auctions и /auctions/[id] с Socket.io для real-time ставок.
- **17.1** Страница `/auctions`: список активных аукционов (карточки: лот, таймер, текущая цена); пагинация; запрос `GET /auctions?status=active`. _Requirements: US-4. Design: §4.1._
- **17.2** Страница `/auctions/[id]`: данные лота (GET /auctions/:id), таймер до окончания, история ставок, текущий лидер; форма ставки (для авторизованных): ввод суммы, проверка минимального шага; отображение ошибок (insufficient_balance, bid_below_minimum). _Requirements: US-4, FR-6. Design: §4.1._
- **17.3** Подключить Socket.io-клиент: при монтировании страницы лота — join:auction(auctionId); подписка на bid:placed, auction:updated, auction:ended; обновление UI без перезагрузки. _Requirements: US-4, US-5. Design: §4.1, §6.7._
- _Requirements: US-4, US-5. Design: §4.1, §6.7._

---

## 18. Frontend: кошелёк и покупка токенов

- [ ] **18.** Страница кошелька, баланс, история и редирект на Stripe Checkout.
- **18.1** Страница `/wallet` (или в ЛК): отображение баланса и зарезервированной суммы (`GET /users/me/balance`), история транзакций (`GET /users/me/transactions`). _Design: §4.1._
- **18.2** Кнопка «Купить токены»: выбор суммы/пакета, вызов `POST /wallet/checkout-session`, редирект на Stripe Checkout; после возврата (success URL) — обновление баланса (повторный GET balance или обновление из API). _Requirements: US-3. Design: §4.1._
- _Requirements: US-3, FR-4. Design: §4.1, §6.4._

---

## 19. Frontend: «Мои ставки» и «Мои выигрыши»

- [ ] **19.** Страницы /my-bids и /my-wins с контактом для доставки.
- **19.1** Страница «Мои ставки» (`/my-bids`): `GET /users/me/bids`; отображение по каждому аукциону: лот, моя ставка, текущий лидер, индикация «вас перебили», ссылка на аукцион. _Requirements: US-7, US-5. Design: §4.1._
- **19.2** Страница «Мои выигрыши» (`/my-wins`): `GET /users/me/wins`; список выигранных лотов, сумма, дата; выделенно отобразить контакт для доставки (телефон / куда позвонить). _Requirements: US-7, FR-10. Design: §4.1, §6 Design Considerations._
- _Requirements: US-7, FR-10. Design: §4.1._

---

## 20. Frontend: админка аукционов

- [ ] **20.** Раздел /admin: список аукционов и форма создания/редактирования.
- **20.1** Раздел `/admin` (доступ только для role=admin): список аукционов, кнопки создать/редактировать/отменить. _Requirements: US-1, FR-1._
- **20.2** Форма создания/редактирования аукциона: название, описание, изображения (URL), startsAt, endsAt, minStepCents; валидация; вызов POST/PATCH /admin/auctions. _Requirements: US-1. Design: §4.1._
- _Requirements: US-1, FR-1, FR-11. Design: §4.1._

---

## 21. Валидация, ошибки и безопасность (Backend)

- [ ] **21.** Валидация вводов, единый формат ошибок, логирование, проверка безопасности.
- **21.1** Ввести валидацию входящих данных (zod или express-validator) для всех публичных и админских эндпоинтов; единый формат ошибок (code, message). _Design: §8, §10._
- **21.2** Обеспечить логирование с requestId; в ответах 5xx не раскрывать внутренние детали. _Design: §8._
- **21.3** Проверить: пароли только bcrypt; JWT secret из env; Stripe webhook только по проверенной подписи; санитизация/экранирование на фронте (React). _Design: §10._
- _Requirements: FR-2, FR-4, FR-11. Design: §8, §10._

---

## 22. Тестирование

- [ ] **22.** Unit, интеграционные API-тесты и E2E по критичным сценариям.
- **22.1** Unit-тесты: TokenService (резерв, возврат, списание), BidService (валидация ставки, вызов reserve), AuctionClosingService (выбор победителя, вызов charge/release). _Design: §11._
- **22.2** Интеграционные тесты API (supertest + тестовая MongoDB): регистрация → верификация → логин → checkout-session (мок Stripe) → ставка → закрытие аукциона (мок cron) → проверка балансов и GET /users/me/wins. _Design: §11._
- **22.3** E2E (Playwright или Cypress): гость просматривает лот → логин → ставка → (симуляция или ожидание окончания) → проверка «Мои ставки» и «Мои выигрыши». _Design: §11._
- _Requirements: —. Design: §11._

---

## 23. Деплой и документация

- [ ] **23.** Переменные окружения, инструкция запуска и README по деплою.
- **23.1** Описать переменные окружения (MONGODB_URI, JWT_SECRET, STRIPE_*, FRONTEND_URL, API_URL, SMTP/email); пример .env.example. _Design: §12._
- **23.2** Инструкция запуска: миграции индексов, seed админа (при необходимости), запуск API и Next.js (или прокси). _Design: §12._
- **23.3** Краткий README по развёртыванию и rollback (откат версии приложения). _Design: §12._
- _Requirements: —. Design: §12._

---

