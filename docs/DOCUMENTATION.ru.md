# TaskFlow — Полная документация проекта (Русский)

**TaskFlow** — это SaaS-платформа для управления задачами команд, вдохновлённая Jira, Linear и Asana. Проект создан как **практический курс по backend-разработке на Node.js** в сочетании с современным React-фронтендом.

Этот документ описывает назначение проекта, его архитектуру, инструкции по запуску и **все основные инструменты, использованные при изучении Node.js** — что делает каждый инструмент, зачем он нужен и какую концепцию он помогает освоить.

---

## Содержание

1. [Обзор проекта](#1-обзор-проекта)
2. [Инструменты для изучения Node.js](#2-инструменты-для-изучения-nodejs)
3. [Полный технологический стек](#3-полный-технологический-стек)
4. [Архитектура](#4-архитектура)
5. [Структура проекта](#5-структура-проекта)
6. [Быстрый старт](#6-быстрый-старт)
7. [Переменные окружения](#7-переменные-окружения)
8. [Проектирование базы данных](#8-проектирование-базы-данных)
9. [Backend-модули и функции](#9-backend-модули-и-функции)
10. [Обзор API](#10-обзор-api)
11. [Real-time (Socket.IO и WebRTC)](#11-real-time-socketio-и-webrtc)
12. [Фоновые задачи (BullMQ)](#12-фоновые-задачи-bullmq)
13. [Frontend-приложение](#13-frontend-приложение)
14. [Стратегия тестирования](#14-стратегия-тестирования)
15. [Рабочий процесс разработки](#15-рабочий-процесс-разработки)
16. [Практики безопасности](#16-практики-безопасности)
17. [Заметки о деплое](#17-заметки-о-деплое)
18. [Рекомендуемый путь обучения](#18-рекомендуемый-путь-обучения)

---

## 1. Обзор проекта

### Что такое TaskFlow?

TaskFlow — многопользовательское приложение для команд, где можно:

- Регистрироваться, входить в систему и управлять профилем
- Создавать **рабочие пространства (workspaces)** и приглашать участников с ролями
- Создавать **проекты** внутри workspace
- Управлять **задачами** на Kanban-доске с drag-and-drop
- Использовать **номера тикетов в стиле Jira** (например, `RE-42`)
- Комментировать задачи, загружать вложения, получать уведомления
- Общаться в **чате** (личные и групповые сообщения)
- Совершать **аудио/видео звонки** в чате (WebRTC)
- Просматривать **аналитику** workspace на дашборде

### Зачем этот проект для изучения Node.js?

Большинство туториалов учат Node.js на одном файле `index.js` с несколькими маршрутами. TaskFlow идёт дальше и демонстрирует паттерны **реальных production-backend**:

- Слоистая архитектура (routes → controller → service → repository)
- Миграции БД и связи через ORM
- Аутентификация с cookies и JWT
- Очереди фоновых задач
- WebSockets для real-time обновлений
- Интеграционные тесты с реальной базой данных
- Конфигурация через переменные окружения
- Middleware для обработки ошибок и валидации

Изучая этот код, вы осваиваете не только синтаксис Node.js, но и **организацию backend-систем**.

---

## 2. Инструменты для изучения Node.js

Это ключевой раздел для обучения. Каждый инструмент связан с концепцией, которую должен понимать Node.js-разработчик.

### 2.1 Среда выполнения и язык

| Инструмент | Версия | Чему учит |
|------------|--------|-----------|
| **Node.js** | 20+ | JavaScript вне браузера. Event loop, неблокирующий I/O, `npm`, модули (`import`/`require`), переменные окружения. |
| **TypeScript** | 5.x | Статическая типизация для больших проектов. Интерфейсы, generics, strict null checks, проверка ошибок до запуска. |
| **tsx** | 4.x | Запуск TypeScript в dev-режиме с hot reload (`tsx watch`). Быстрее, чем компиляция + запуск. |

**Вывод:** Node.js запускает сервер; TypeScript ловит ошибки заранее; `tsx` ускоряет разработку.

---

### 2.2 Менеджер пакетов и скрипты

| Инструмент | Чему учит |
|------------|-----------|
| **npm** | Управление зависимостями (`package.json`, `package-lock.json`), скрипты (`dev`, `test`, `build`), семантическое версионирование. |
| **npm scripts** | Автоматизация: `npm run dev`, `npm test`, `npm run prisma:migrate`. |

**Вывод:** Любой Node.js-проект начинается с `package.json`. Скрипты — ваш командный центр.

---

### 2.3 Web-фреймворк и HTTP

| Инструмент | Чему учит |
|------------|-----------|
| **Express** | Маршрутизация (`GET`, `POST`, `PATCH`, `DELETE`), цепочка middleware, цикл request/response, подключение роутеров, JSON API. |
| **express-async-errors** | Async-обработчики без ручного `try/catch` в каждом route. |
| **cors** | Cross-Origin Resource Sharing — безопасность браузера, когда frontend и backend на разных портах. |
| **compression** | gzip-сжатие ответов для производительности. |
| **morgan** | Логирование HTTP-запросов (вместе с Pino). |
| **cookie-parser** | Чтение cookies из запросов (для JWT в cookies). |

**Вывод:** Express — основа. Middleware выполняется по порядку: безопасность → парсинг body → auth → валидация → handler → обработчик ошибок.

---

### 2.4 Валидация и конфигурация

| Инструмент | Чему учит |
|------------|-----------|
| **Zod** | Валидация body, query и params. Вывод TypeScript-типов из схем. |
| **dotenv** | Загрузка `.env` в `process.env`. |
| **Собственный `env.ts` (Zod)** | Проверка переменных окружения при старте — быстрый fail, если секреты или URL отсутствуют. |

**Вывод:** Никогда не доверяйте данным от клиента. Валидируйте всё на границе API.

---

### 2.5 База данных и ORM

| Инструмент | Чему учит |
|------------|-----------|
| **PostgreSQL** | Реляционная БД: таблицы, внешние ключи, индексы, транзакции, JSON-колонки. |
| **Prisma** | Schema-first ORM: модели, связи, миграции, типобезопасные запросы, `prisma migrate dev`. |
| **Prisma Client** | Сгенерированный клиент для CRUD с автодополнением в TypeScript. |
| **Prisma Studio** | GUI для просмотра БД (`npm run prisma:studio`). |

**Вывод:** Prisma заменяет raw SQL для большинства операций, а миграции версионируют изменения схемы.

---

### 2.6 Кэш и очереди

| Инструмент | Чему учит |
|------------|-----------|
| **Redis** | In-memory хранилище для очередей, pub/sub, ключей с TTL. |
| **ioredis** | Redis-клиент для Node.js. |
| **BullMQ** | Очереди задач: постановка email/уведомлений, workers, повторы, cron-расписания. |

**Вывод:** Тяжёлая или медленная работа (email, напоминания) не должна блокировать HTTP-ответ — используйте фоновые задачи.

---

### 2.7 Аутентификация и безопасность

| Инструмент | Чему учит |
|------------|-----------|
| **jsonwebtoken (JWT)** | Stateless-токены: access (короткий) + refresh (длинный). |
| **bcryptjs** | Хеширование паролей с солью — пароли никогда не хранятся в открытом виде. |
| **Passport.js** | Стратегии аутентификации: JWT из cookie, Google OAuth 2.0. |
| **passport-jwt** | Извлечение и проверка JWT из запросов. |
| **passport-google-oauth20** | OAuth-вход через Google. |
| **helmet** | Безопасные HTTP-заголовки (XSS, clickjacking и т.д.). |
| **hpp** | Защита от HTTP Parameter Pollution. |
| **express-rate-limit** | Ограничение запросов с IP в production. |

**Вывод:** Auth многослойный: хеш паролей → выдача токенов → refresh в БД → httpOnly cookies против XSS.

---

### 2.8 Real-time и WebRTC

| Инструмент | Чему учит |
|------------|-----------|
| **Socket.IO** | WebSockets с fallback, комнаты, события, аутентификация при подключении. |
| **WebRTC (браузерный API)** | P2P аудио/видео; сигналинг через Socket.IO (offer/answer/ICE). |

**Вывод:** REST — запрос/ответ; Socket.IO — push в реальном времени. WebRTC медиа идёт P2P после сигналинга.

---

### 2.9 Email и загрузка файлов

| Инструмент | Чему учит |
|------------|-----------|
| **nodemailer** | Отправка SMTP (верификация, сброс пароля, приглашения). |
| **Mailtrap** | Безопасное тестирование email в dev (письма не доходят до реальных пользователей). |
| **multer** | Парсинг multipart/form-data для загрузки файлов. |
| **Cloudinary** | Облачное хранение файлов (опционально в dev со stub URL). |

---

### 2.10 Логирование и ошибки

| Инструмент | Чему учит |
|------------|-----------|
| **Pino** | Структурированные JSON-логи, уровни, производительность. |
| **pino-http** | Автоматическое логирование HTTP request/response. |
| **pino-pretty** | Читаемые логи в development. |
| **Собственные классы AppError** | Типизированные HTTP-ошибки (400, 401, 403, 404, 409, 500). |

---

### 2.11 Тестирование

| Инструмент | Чему учит |
|------------|-----------|
| **Jest** | Test runner, assertions, hooks (`beforeAll`, `afterAll`), mocking. |
| **ts-jest** | Запуск TypeScript-тестов без ручной компиляции. |
| **Supertest** | HTTP интеграционные тесты Express-приложения без реального порта. |

**Вывод:** Интеграционные тесты бьют по реальным маршрутам и БД — ловят баги, которые unit-тесты пропускают.

---

### 2.12 Качество кода и Git hooks

| Инструмент | Чему учит |
|------------|-----------|
| **ESLint** | Линтинг TypeScript. |
| **Prettier** | Единообразное форматирование. |
| **Husky** | Git hooks (lint/test перед commit). |
| **lint-staged** | Линт только staged-файлов. |

---

### 2.13 Сборка и production

| Инструмент | Чему учит |
|------------|-----------|
| **tsc** | Компиляция TypeScript в JavaScript. |
| **tsc-alias** | Разрешение path aliases (`@modules/*`) в скомпилированном коде. |
| **node dist/server.js** | Запуск production-сервера. |

---

### 2.14 Инфраструктура (локальная разработка)

| Инструмент | Чему учит |
|------------|-----------|
| **Docker** | Контейнеризация сервисов. |
| **Docker Compose** | PostgreSQL + Redis одной командой. |

**Вывод:** Код приложения локально; базы данных в контейнерах для одинакового окружения на всех машинах.

---

### 2.15 Frontend-инструменты (дополнительно)

| Инструмент | Назначение |
|------------|------------|
| **React** | UI-компоненты и состояние |
| **Vite** | Быстрый dev-сервер и сборщик |
| **TanStack Query** | Серверное состояние, кэш, refetch |
| **Axios** | HTTP-клиент с interceptors (401 refresh) |
| **Ant Design** | Библиотека UI-компонентов |
| **React Router** | Клиентская маршрутизация |
| **Socket.IO Client** | Real-time события с backend |
| **@dnd-kit** | Drag-and-drop для Kanban |
| **dayjs** | Форматирование дат |
| **Playwright (e2e/)** | E2E браузерные тесты |

---

## 3. Полный технологический стек

| Слой | Технологии |
|------|------------|
| **Backend runtime** | Node.js 20+, TypeScript |
| **HTTP API** | Express 4 |
| **База данных** | PostgreSQL 16 (Docker) |
| **ORM** | Prisma 6 |
| **Кэш / очереди** | Redis 7, BullMQ, ioredis |
| **Auth** | JWT, Passport, bcrypt, Google OAuth |
| **Real-time** | Socket.IO 4, WebRTC |
| **Email** | Nodemailer + Mailtrap |
| **Файлы** | Multer + Cloudinary |
| **Валидация** | Zod |
| **Логирование** | Pino |
| **Тестирование** | Jest, Supertest |
| **Frontend** | React 18, Vite 6, TypeScript |
| **UI** | Ant Design 5 |
| **State** | TanStack Query |
| **CI** | GitHub Actions |
| **Инфраструктура** | Docker Compose |

---

## 4. Архитектура

### 4.1 Слоистый паттерн модулей

Каждая backend-функция следует одной структуре:

```
HTTP Request
    ↓
Routes        → URL + цепочка middleware
    ↓
Controller    → req → service → response
    ↓
Service       → бизнес-логика, права, side effects
    ↓
Repository    → только Prisma-запросы
    ↓
PostgreSQL
```

**Пример:** Создание задачи

1. `POST /workspaces/:id/projects/:projectId/tasks` → `task.routes.ts`
2. Middleware: `authenticate` → `requireWorkspaceMember` → `validate(createTaskSchema)`
3. `task.controller.ts` вызывает `task.service.createTask(...)`
4. Service проверяет права, генерирует номер тикета, пишет activity log
5. `task.repository.ts` выполняет Prisma-транзакцию
6. Ответ: `{ success: true, data: { ...task } }`

### 4.2 Стандартный формат API-ответа

```json
{
  "success": true,
  "message": "Task created",
  "data": { }
}
```

Ошибки:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [ { "path": "title", "message": "Required" } ]
}
```

### 4.3 Модель авторизации

- **Аутентификация:** JWT в httpOnly cookies (`access_token`, `refresh_token`)
- **RBAC workspace:** `OWNER`, `ADMIN`, `MEMBER`, `VIEWER`
- **Скоупинг ресурсов:** Задачи → проекты → workspaces

### 4.4 Real-time архитектура

```
Browser (React)
    ↕ REST (Axios)
    ↕ WebSocket (Socket.IO)
Express Server
    ├── HTTP routes
    ├── Socket.IO handlers (chat, presence, tasks)
    ├── BullMQ workers (email, reminders)
    └── Prisma → PostgreSQL
         Redis ← BullMQ queues
```

---

## 5. Структура проекта

```
taskflow/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Модели БД
│   │   └── migrations/         # История SQL-миграций
│   ├── src/
│   │   ├── server.ts           # Точка входа
│   │   ├── app.ts              # Express + middleware
│   │   ├── config/             # env, database, redis, passport
│   │   ├── common/             # errors, logger, middleware, utils
│   │   ├── modules/            # Модули (auth, tasks, chat…)
│   │   ├── jobs/               # BullMQ очереди и workers
│   │   ├── sockets/            # Socket.IO handlers
│   │   ├── routes/             # Регистрация маршрутов
│   │   └── test/               # Jest setup
│   ├── jest.config.cjs
│   ├── package.json
│   └── .env.example
├── frontend/
│   └── src/
│       ├── features/           # Feature-based папки
│       ├── api/                # Axios client
│       ├── layouts/            # App shell
│       ├── hooks/              # Общие hooks
│       └── lib/                # Socket client
├── e2e/                        # Playwright тесты
├── docs/                       # Документация
├── docker-compose.yml
└── README.md
```

### Backend-модули

| Модуль | Ответственность |
|--------|-----------------|
| `auth` | Регистрация, вход, logout, refresh, OAuth, verify email, сброс пароля |
| `workspaces` | CRUD workspace, участники, роли |
| `invitations` | Email-приглашения |
| `projects` | Проекты, префикс тикета, архив |
| `board-columns` | Kanban-колонки, reorder |
| `tasks` | CRUD задач, move, фильтры, подзадачи, ticket keys |
| `comments` | Комментарии, @mentions |
| `attachments` | Загрузка файлов |
| `notifications` | In-app уведомления |
| `analytics` | Статистика дашборда |
| `users` | Профиль, аватар, пароль |
| `friends` | Заявки в друзья |
| `chat` | Диалоги, сообщения, логи звонков |
| `health` | Health check |

---

## 6. Быстрый старт

### Требования

- **Node.js 20+**
- **npm**
- **Docker Desktop** (PostgreSQL и Redis)

### Шаг 1 — Запуск инфраструктуры

```bash
cd taskflow
docker compose up -d
```

| Сервис | Хост | Порт |
|--------|------|------|
| PostgreSQL | localhost | **5433** |
| Redis | localhost | 6379 |

Учётные данные БД:

- Пользователь: `taskflow_user`
- Пароль: `taskflow_password`
- База: `taskflow`

### Шаг 2 — Настройка backend

```bash
cp backend/.env.example backend/.env
cd backend
npm install
npm run prisma:migrate
npm run dev
```

Backend: **http://localhost:5001**

### Шаг 3 — Настройка frontend

```bash
cp frontend/.env.example frontend/.env
cd frontend
npm install
npm run dev
```

Frontend: **http://localhost:3001**

### Шаг 4 — Проверка

| URL | Назначение |
|-----|------------|
| http://localhost:3001 | Веб-приложение |
| http://localhost:5001/api/v1/health | Health check API |

### Порты (macOS)

Порты **5000** и **3000** часто заняты AirPlay. Проект использует **5001** (backend) и **3001** (frontend).

---

## 7. Переменные окружения

Скопируйте `backend/.env.example` в `backend/.env`.

| Переменная | Описание |
|----------|----------|
| `NODE_ENV` | `development`, `test` или `production` |
| `PORT` | Порт API (по умолчанию `5001`) |
| `CLIENT_URL` | URL frontend для CORS |
| `DATABASE_URL` | Строка подключения PostgreSQL |
| `REDIS_HOST` / `REDIS_PORT` | Redis для BullMQ |
| `JWT_ACCESS_SECRET` | Ключ access-токена (мин. 32 символа) |
| `JWT_REFRESH_SECRET` | Ключ refresh-токена |
| `COOKIE_SECRET` | Секрет для cookies |
| `SMTP_*` | Email (Mailtrap для dev) |
| `GOOGLE_CLIENT_*` | Google OAuth (опционально) |
| `CLOUDINARY_*` | Загрузка файлов (опционально в dev) |
| `TURN_*` | TURN-сервер WebRTC (production) |
| `JOBS_ENABLED` | Включить BullMQ workers |
| `DUE_REMINDER_CRON` | Cron для напоминаний о дедлайнах |

Frontend (`.env`):

```
VITE_API_URL=http://localhost:5001/api/v1
VITE_APP_NAME=TaskFlow
```

---

## 8. Проектирование базы данных

### Основные сущности

```
User
  └── WorkspaceMember → Workspace
                            └── Project
                                  ├── ProjectBoardColumn
                                  └── Task
                                        ├── Comment
                                        ├── Attachment
                                        └── Task (подзадачи через parentTaskId)

ChatConversation
  ├── ChatParticipant → User
  └── ChatMessage (TEXT или CALL)

Notification → User
FriendRequest / Friendship → User
ActivityLog (audit trail)
```

### Важные enum

- **Role:** `OWNER`, `ADMIN`, `MEMBER`, `VIEWER`
- **TaskPriority:** `LOW`, `MEDIUM`, `HIGH`, `URGENT`
- **TaskCategory:** `BUG`, `FEATURE`, `IMPROVEMENT`, `TASK`, `CHORE`
- **NotificationType:** события задач, приглашения, mentions, чат, звонки, друзья
- **ChatMessageType:** `TEXT`, `CALL`

### Ticket keys (стиль Jira)

У каждого проекта:

- `keyPrefix` — 2 буквы (например, `RE`)
- `nextTicketNumber` — автоинкремент

Задачи получают `ticketNumber` → отображается как **`RE-42`**.

### Soft delete

User, workspace, project, task, comment используют `deletedAt` вместо физического удаления.

---

## 9. Backend-модули и функции

### Аутентификация

- Регистрация с верификацией email
- Вход / выход с ротацией refresh-токена
- Забыл / сброс пароля
- Google OAuth
- JWT в httpOnly cookies

### Workspaces и приглашения

- Создание и управление workspace
- Роли участников
- Email-приглашения со ссылкой принятия
- UI настроек workspace

### Проекты и Kanban

- Проекты с цветом, описанием, архивом
- Настраиваемые колонки (To Do, In Progress, Review, Done)
- Drag-and-drop перемещение задач
- Модалка настроек доски

### Задачи

- CRUD с фильтрами (колонка, приоритет, категория, исполнитель, поиск)
- Один исполнитель на задачу
- Подзадачи (parent/child)
- Ticket keys
- Дедлайны, приоритеты, категории
- Activity log при изменениях
- Real-time через Socket.IO

### Комментарии и вложения

- Комментарии к задачам
- @mention уведомления
- Загрузка файлов в Cloudinary (stub в dev без credentials)

### Уведомления

- Центр уведомлений
- Badge непрочитанных в header
- Real-time push через Socket.IO

### Аналитика

- Дашборд: количество задач, completion rate, просроченные
- Недавние задачи и activity feed

### Друзья и чат

- Заявки в друзья
- Личные и групповые чаты
- Typing indicators, read receipts
- **1:1 аудио/видео звонки** (WebRTC)
- История звонков как специальные сообщения с длительностью

---

## 10. Обзор API

Base URL: `http://localhost:5001/api/v1`

### Auth

| Метод | Маршрут | Описание |
|-------|---------|----------|
| POST | `/auth/register` | Регистрация |
| POST | `/auth/login` | Вход |
| POST | `/auth/logout` | Выход |
| POST | `/auth/refresh` | Обновление токенов |
| GET | `/auth/me` | Текущий пользователь |
| GET | `/auth/google` | Google OAuth |
| POST | `/auth/forgot-password` | Запрос сброса |
| POST | `/auth/reset-password` | Сброс пароля |

### Workspaces

| Метод | Маршрут | Описание |
|-------|---------|----------|
| POST | `/workspaces` | Создать |
| GET | `/workspaces` | Список |
| GET | `/workspaces/:id` | Детали |
| PATCH | `/workspaces/:id` | Обновить |
| DELETE | `/workspaces/:id` | Soft delete |
| GET/POST/PATCH/DELETE | `/workspaces/:id/members` | Участники |

### Проекты и задачи

| Метод | Маршрут | Описание |
|-------|---------|----------|
| CRUD | `/workspaces/:id/projects` | Проекты |
| CRUD | `/workspaces/:id/projects/:projectId/board-columns` | Колонки |
| GET/POST | `/workspaces/:id/projects/:projectId/tasks` | Список/создание |
| GET/PATCH/DELETE | `/tasks/:taskId` | Операции с задачей |
| PATCH | `/tasks/:taskId/move` | Перемещение Kanban |

### Chat

| Метод | Маршрут | Описание |
|-------|---------|----------|
| GET | `/chat/conversations` | Список диалогов |
| POST | `/chat/conversations` | Создать (direct/group) |
| GET | `/chat/conversations/:id/messages` | История |
| POST | `/chat/conversations/:id/messages` | Отправить |
| GET | `/chat/rtc-config` | WebRTC ICE servers |

Полный список — в файлах `backend/src/modules/*/`.

---

## 11. Real-time (Socket.IO и WebRTC)

### Socket.IO события

**Подключение:** Аутентификация через JWT cookie при handshake.

**Комнаты:**

- `user:{userId}` — личные уведомления
- `workspace:{workspaceId}` — обновления задач, presence
- `chat:{conversationId}` — сообщения, typing, звонки

**Задачи:** `task:created`, `task:updated`, `task:moved`, `task:deleted`, `comment:created`

**Чат:** `chat:message`, typing, read receipts

**Звонки:** `call:invite`, `call:answer`, `call:connected`, `call:ice-candidate`, `call:end`, `call:reject`

### WebRTC звонки

1. Caller создаёт offer → Socket.IO invite
2. Callee принимает → answer + ICE candidates
3. Сервер записывает `answeredAt` → оба клиента синхронизируют таймер
4. При завершении → сообщение-лог звонка с длительностью в БД

См. `docs/WEBRTC-DEPLOYMENT.md` для production TURN.

---

## 12. Фоновые задачи (BullMQ)

| Очередь | Назначение |
|---------|------------|
| **email** | Верификация, welcome, сброс пароля, invite |
| **reminders** | Ежедневная проверка задач с дедлайном сегодня/завтра |
| **notifications** | Обработка @mention |

Workers стартуют в `server.ts` при `JOBS_ENABLED=true`.

Cron по умолчанию: `0 9 * * *` (ежедневно в 9:00).

В тестах: `JOBS_ENABLED=false`.

---

## 13. Frontend-приложение

### Структура

Feature-based папки в `frontend/src/features/`:

- `auth`, `workspaces`, `projects`, `tasks`, `chat`, `notifications`, `friends` и др.

### Основные страницы

| Маршрут | Страница |
|---------|----------|
| `/dashboard` | Аналитика |
| `/workspaces/:id/projects` | Список проектов |
| `/workspaces/:id/projects/:projectId/tasks` | Kanban |
| `/workspaces/:id/projects/:projectId/tasks/:taskId` | Детали задачи |
| `/messages` | Чат и звонки |
| `/friends` | Друзья |
| `/notifications` | Уведомления |
| `/profile` | Профиль |

### Управление состоянием

- **TanStack Query** — серверные данные
- **React Context** — workspace, звонки, presence
- **Socket.IO** — live updates (invalidate queries)

---

## 14. Стратегия тестирования

### Backend интеграционные тесты

```bash
cd backend
npm test
```

- **Jest + Supertest** с реальной PostgreSQL
- ~110 тестов
- Нужны запущенные Docker-контейнеры

### E2E тесты

```bash
cd e2e
npm install
npm test
```

- **Playwright**
- Полный flow: регистрация → workspace → проект → задача

### CI

GitHub Actions: lint, migrate, test, build на каждый push/PR.

---

## 15. Рабочий процесс разработки

```bash
# Ежедневный старт
docker compose up -d
cd backend && npm run dev      # Терминал 1
cd frontend && npm run dev     # Терминал 2

# Изменения БД
cd backend
npx prisma migrate dev --name opisanie_izmeneniya

# Просмотр БД
npm run prisma:studio

# Тесты
npm test

# Lint и формат
npm run lint
npm run format
```

### Полезные команды

| Команда | Где | Назначение |
|---------|-----|------------|
| `npm run dev` | backend | API с hot reload |
| `npm run prisma:migrate` | backend | Применить миграции |
| `npm run prisma:studio` | backend | GUI базы данных |
| `npm test` | backend | Интеграционные тесты |
| `npm run build` | backend/frontend | Production сборка |

---

## 16. Практики безопасности

- Пароли хешируются **bcrypt**
- JWT в **httpOnly** cookies (не localStorage)
- Ротация refresh-токенов в БД
- **Helmet** security headers
- **Rate limiting** в production
- **Zod** валидация всех входных данных
- **CORS** ограничен `CLIENT_URL`
- Авторизация на уровне workspace для каждого ресурса
- Soft delete для audit trail

---

## 17. Заметки о деплое

Для production потребуется:

- Хостинг PostgreSQL и Redis
- Секреты окружения (JWT, cookies, SMTP)
- Cloudinary для файлов
- TURN-сервер для WebRTC (`docs/WEBRTC-DEPLOYMENT.md`)
- Backend: `npm run build && npm start`
- Frontend: `npm run build` → static hosting (Vercel/Netlify)

---

## 18. Рекомендуемый путь обучения

Рекомендуемый порядок изучения кодовой базы:

1. **Основы Node.js** — event loop, модули, npm
2. **Express** — прочитать `app.ts`, один простой модуль
3. **Prisma** — `schema.prisma`, запустить Studio
4. **Auth module** — JWT, cookies, Passport
5. **Workspaces → Projects → Tasks** — полный CRUD-паттерн
6. **Zod validation** — сравнить schema и controller
7. **Socket.IO** — real-time обновления задач
8. **BullMQ** — email queue processor
9. **Chat + WebRTC** — flow сигналинга
10. **Tests** — `task.integration.test.ts` как пример

### Упражнения

- Добавить новый API endpoint по паттерну модулей
- Написать интеграционный тест
- Добавить frontend-страницу с React Query
- Добавить Socket.IO событие для real-time

---

## Связанные документы

| Документ | Описание |
|----------|----------|
| [README.md](../README.md) | Быстрый старт |
| [ROADMAP.md](../ROADMAP.md) | Чеклист функций |
| [DOCUMENTATION.en.md](./DOCUMENTATION.en.md) | English version |
| [WEBRTC-DEPLOYMENT.md](./WEBRTC-DEPLOYMENT.md) | WebRTC production |

---

*Последнее обновление: август 2026*
