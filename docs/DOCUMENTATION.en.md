# TaskFlow — Full Project Documentation (English)

**TaskFlow** is a production-style SaaS team task management platform inspired by Jira, Linear, and Asana. The project was built as a **hands-on learning path for Node.js backend development**, combined with a modern React frontend.

This document explains what the project does, how it is structured, how to run it, and **every major tool used while learning Node.js** — what each tool does, why we chose it, and what concept it teaches.

---

## Table of contents

1. [Project overview](#1-project-overview)
2. [Tools used for learning Node.js](#2-tools-used-for-learning-nodejs)
3. [Complete technology stack](#3-complete-technology-stack)
4. [Architecture](#4-architecture)
5. [Project structure](#5-project-structure)
6. [Getting started](#6-getting-started)
7. [Environment variables](#7-environment-variables)
8. [Database design](#8-database-design)
9. [Backend modules and features](#9-backend-modules-and-features)
10. [API overview](#10-api-overview)
11. [Real-time communication (Socket.IO & WebRTC)](#11-real-time-communication-socketio--webrtc)
12. [Background jobs (BullMQ)](#12-background-jobs-bullmq)
13. [Frontend application](#13-frontend-application)
14. [Testing strategy](#14-testing-strategy)
15. [Development workflow](#15-development-workflow)
16. [Security practices](#16-security-practices)
17. [Deployment notes](#17-deployment-notes)
18. [Learning path recommendations](#18-learning-path-recommendations)

---

## 1. Project overview

### What is TaskFlow?

TaskFlow is a multi-tenant workspace application where teams can:

- Register, log in, and manage user profiles
- Create **workspaces** and invite members with roles
- Create **projects** inside workspaces
- Manage **tasks** on a Kanban board with drag-and-drop
- Use **Jira-style ticket keys** (e.g. `RE-42`)
- Comment on tasks, upload attachments, receive notifications
- Chat with teammates (direct and group messages)
- Make **audio/video calls** inside chat (WebRTC)
- View workspace **analytics** on a dashboard

### Why this project for learning Node.js?

Most tutorials teach Node.js with a single `index.js` file and a few routes. TaskFlow goes further and teaches patterns used in **real production backends**:

- Layered architecture (routes → controller → service → repository)
- Database migrations and relations with an ORM
- Authentication with cookies and JWT
- Background job queues
- WebSockets for real-time updates
- Integration tests against a real database
- Environment-based configuration
- Error handling and validation middleware

By building and reading this codebase, you learn not only Node.js syntax, but **how backend systems are organized**.

---

## 2. Tools used for learning Node.js

This section is the core learning reference. Each tool maps to a concept you should understand as a Node.js developer.

### 2.1 Runtime & language

| Tool | Version | What it teaches |
|------|---------|-----------------|
| **Node.js** | 20+ | JavaScript runtime outside the browser. Event loop, non-blocking I/O, `npm`, modules (`import`/`require`), process environment. |
| **TypeScript** | 5.x | Static typing for large codebases. Interfaces, generics, strict null checks, compile-time safety before running code. |
| **tsx** | 4.x | Runs TypeScript directly in development with hot reload (`tsx watch`). Faster iteration than compile-then-run. |

**Learning takeaway:** Node.js runs your server; TypeScript catches bugs early; `tsx` makes development fast.

---

### 2.2 Package management & scripts

| Tool | What it teaches |
|------|-----------------|
| **npm** | Dependency management (`package.json`, `package-lock.json`), scripts (`dev`, `test`, `build`), semantic versioning. |
| **npm scripts** | Automating workflows: `npm run dev`, `npm test`, `npm run prisma:migrate`. |

**Learning takeaway:** Every Node.js project starts with `package.json`. Scripts are your command center.

---

### 2.3 Web framework & HTTP

| Tool | What it teaches |
|------|-----------------|
| **Express** | Routing (`GET`, `POST`, `PATCH`, `DELETE`), middleware chain, request/response cycle, mounting routers, JSON APIs. |
| **express-async-errors** | Async route handlers without manual `try/catch` everywhere. |
| **cors** | Cross-Origin Resource Sharing — browser security when frontend and backend are on different ports. |
| **compression** | gzip responses for better performance. |
| **morgan** | HTTP request logging (used alongside Pino). |
| **cookie-parser** | Reading signed/unsigned cookies from requests (used for JWT cookies). |

**Learning takeaway:** Express is the foundation. Middleware runs in order: security → parse body → auth → validate → handler → error handler.

---

### 2.4 Validation & configuration

| Tool | What it teaches |
|------|-----------------|
| **Zod** | Schema validation for request body, query, and params. Type inference from schemas. |
| **dotenv** | Loading `.env` files into `process.env`. |
| **Custom `env.ts` (Zod)** | Validating environment variables at startup — fail fast if secrets or URLs are missing. |

**Learning takeaway:** Never trust client input. Validate everything at the boundary.

---

### 2.5 Database & ORM

| Tool | What it teaches |
|------|-----------------|
| **PostgreSQL** | Relational database: tables, foreign keys, indexes, transactions, JSON columns. |
| **Prisma** | Schema-first ORM: models, relations, migrations, type-safe queries, `prisma migrate dev`. |
| **Prisma Client** | Generated client for CRUD with autocomplete in TypeScript. |
| **Prisma Studio** | GUI to inspect database (`npm run prisma:studio`). |

**Learning takeaway:** Prisma replaces raw SQL for most operations while migrations keep schema changes version-controlled.

---

### 2.6 Caching & queues

| Tool | What it teaches |
|------|-----------------|
| **Redis** | In-memory store for queues, pub/sub patterns, TTL keys. |
| **ioredis** | Redis client for Node.js with connection options. |
| **BullMQ** | Job queues: enqueue email/notification jobs, workers, retries, cron schedules. |

**Learning takeaway:** Heavy or slow work (emails, reminders) should not block HTTP responses — use background jobs.

---

### 2.7 Authentication & security

| Tool | What it teaches |
|------|-----------------|
| **jsonwebtoken (JWT)** | Stateless tokens: access token (short) + refresh token (long). |
| **bcryptjs** | Password hashing with salt — never store plain passwords. |
| **Passport.js** | Authentication strategies: JWT from cookie, Google OAuth 2.0. |
| **passport-jwt** | Extract and verify JWT from requests. |
| **passport-google-oauth20** | OAuth login flow with Google. |
| **helmet** | Security HTTP headers (XSS, clickjacking, etc.). |
| **hpp** | HTTP Parameter Pollution protection. |
| **express-rate-limit** | Limit requests per IP in production. |

**Learning takeaway:** Auth is layered: hash passwords, issue tokens, store refresh tokens in DB, use httpOnly cookies for XSS protection.

---

### 2.8 Real-time & WebRTC

| Tool | What it teaches |
|------|-----------------|
| **Socket.IO** | WebSockets with fallbacks, rooms, events, authentication on connect. |
| **WebRTC (browser API)** | Peer-to-peer audio/video; signaling via Socket.IO (offer/answer/ICE). |

**Learning takeaway:** REST is request/response; Socket.IO is push/real-time. WebRTC media goes peer-to-peer after signaling.

---

### 2.9 Email & file uploads

| Tool | What it teaches |
|------|-----------------|
| **nodemailer** | Sending SMTP emails (verification, password reset, invites). |
| **Mailtrap** | Safe email testing in development (emails never reach real users). |
| **multer** | Multipart form parsing for file uploads. |
| **Cloudinary** | Cloud image/file storage (optional in local dev with stub URLs). |

---

### 2.10 Logging & errors

| Tool | What it teaches |
|------|-----------------|
| **Pino** | Structured JSON logging, log levels, performance. |
| **pino-http** | Automatic HTTP request/response logging. |
| **pino-pretty** | Human-readable logs in development. |
| **Custom AppError classes** | Typed HTTP errors (400, 401, 403, 404, 409, 500). |

---

### 2.11 Testing

| Tool | What it teaches |
|------|-----------------|
| **Jest** | Test runner, assertions, hooks (`beforeAll`, `afterAll`), mocking. |
| **ts-jest** | Run TypeScript tests without manual compilation. |
| **Supertest** | HTTP integration tests against Express app without starting a real server port. |

**Learning takeaway:** Integration tests hit real routes and database — they catch bugs unit tests miss.

---

### 2.12 Code quality & Git hooks

| Tool | What it teaches |
|------|-----------------|
| **ESLint** | Linting TypeScript for bugs and style rules. |
| **Prettier** | Consistent code formatting. |
| **Husky** | Git hooks (run tests/lint before commit). |
| **lint-staged** | Run linters only on staged files. |

---

### 2.13 Build & production

| Tool | What it teaches |
|------|-----------------|
| **tsc** | Compile TypeScript to JavaScript for production. |
| **tsc-alias** | Resolve path aliases (`@modules/*`) in compiled output. |
| **node dist/server.js** | Running compiled production server. |

---

### 2.14 Infrastructure (local development)

| Tool | What it teaches |
|------|-----------------|
| **Docker** | Containerized services. |
| **Docker Compose** | Multi-container setup: PostgreSQL + Redis with one command. |

**Learning takeaway:** Developers run app code locally; databases run in containers for consistency across machines.

---

### 2.15 Frontend tools (companion learning)

While the Node.js focus is backend, the full-stack project also uses:

| Tool | Purpose |
|------|---------|
| **React** | UI components and state |
| **Vite** | Fast dev server and bundler |
| **TanStack Query** | Server state, caching, refetch |
| **Axios** | HTTP client with interceptors (401 refresh) |
| **Ant Design** | UI component library |
| **React Router** | Client-side routing |
| **Socket.IO Client** | Real-time events from backend |
| **@dnd-kit** | Kanban drag-and-drop |
| **dayjs** | Date formatting |
| **Playwright (e2e/)** | End-to-end browser tests |

---

## 3. Complete technology stack

| Layer | Technologies |
|-------|--------------|
| **Backend runtime** | Node.js 20+, TypeScript |
| **HTTP API** | Express 4 |
| **Database** | PostgreSQL 16 (Docker) |
| **ORM** | Prisma 6 |
| **Cache / queues** | Redis 7, BullMQ, ioredis |
| **Auth** | JWT, Passport, bcrypt, Google OAuth |
| **Real-time** | Socket.IO 4, WebRTC |
| **Email** | Nodemailer + Mailtrap |
| **Files** | Multer + Cloudinary |
| **Validation** | Zod |
| **Logging** | Pino |
| **Testing** | Jest, Supertest |
| **Frontend** | React 18, Vite 6, TypeScript |
| **UI** | Ant Design 5 |
| **State** | TanStack Query |
| **CI** | GitHub Actions |
| **Infra** | Docker Compose |

---

## 4. Architecture

### 4.1 Layered module pattern

Every backend feature follows the same structure:

```
HTTP Request
    ↓
Routes        → define URL + middleware chain
    ↓
Controller    → parse req, call service, send response
    ↓
Service       → business logic, permissions, side effects
    ↓
Repository    → Prisma queries only
    ↓
PostgreSQL
```

**Example:** Creating a task

1. `POST /workspaces/:id/projects/:projectId/tasks` hits `task.routes.ts`
2. Middleware: `authenticate` → `requireWorkspaceMember` → `validate(createTaskSchema)`
3. `task.controller.ts` calls `task.service.createTask(...)`
4. Service checks permissions, generates ticket number, writes activity log
5. `task.repository.ts` runs Prisma transaction
6. Response: `{ success: true, data: { ...task } }`

### 4.2 Standard API response format

```json
{
  "success": true,
  "message": "Task created",
  "data": { }
}
```

Errors:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [ { "path": "title", "message": "Required" } ]
}
```

### 4.3 Authorization model

- **Authentication:** JWT in httpOnly cookies (`access_token`, `refresh_token`)
- **Workspace RBAC:** `OWNER`, `ADMIN`, `MEMBER`, `VIEWER`
- **Resource scoping:** Tasks belong to projects → projects belong to workspaces

### 4.4 Real-time architecture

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

## 5. Project structure

```
taskflow/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Database models
│   │   └── migrations/         # SQL migration history
│   ├── src/
│   │   ├── server.ts           # Entry point
│   │   ├── app.ts              # Express app + middleware
│   │   ├── config/             # env, database, redis, passport
│   │   ├── common/             # errors, logger, middleware, utils
│   │   ├── modules/            # Feature modules (auth, tasks, chat…)
│   │   ├── jobs/               # BullMQ queues & workers
│   │   ├── sockets/            # Socket.IO handlers
│   │   ├── routes/             # Route registration
│   │   └── test/               # Jest setup
│   ├── jest.config.cjs
│   ├── package.json
│   └── .env.example
├── frontend/
│   └── src/
│       ├── features/           # Feature-based folders
│       ├── api/                # Axios client
│       ├── layouts/            # App shell
│       ├── hooks/              # Shared hooks
│       └── lib/                # Socket client
├── e2e/                        # Playwright tests
├── docs/                       # Documentation
├── docker-compose.yml
└── README.md
```

### Backend modules

| Module | Responsibility |
|--------|----------------|
| `auth` | Register, login, logout, refresh, OAuth, email verify, password reset |
| `workspaces` | Workspace CRUD, members, roles |
| `invitations` | Email invites to workspaces |
| `projects` | Projects, ticket key prefix, archive |
| `board-columns` | Kanban columns, reorder |
| `tasks` | Tasks CRUD, move, filters, subtasks, ticket keys |
| `comments` | Task comments, @mentions |
| `attachments` | File uploads |
| `notifications` | In-app notifications |
| `analytics` | Dashboard statistics |
| `users` | Profile, avatar, password |
| `friends` | Friend requests |
| `chat` | Conversations, messages, call logs |
| `health` | Health check endpoints |

---

## 6. Getting started

### Prerequisites

- **Node.js 20+**
- **npm**
- **Docker Desktop** (for PostgreSQL and Redis)

### Step 1 — Start infrastructure

```bash
cd taskflow
docker compose up -d
```

Services:

| Service | Host | Port |
|---------|------|------|
| PostgreSQL | localhost | **5433** |
| Redis | localhost | 6379 |

Database credentials:

- User: `taskflow_user`
- Password: `taskflow_password`
- Database: `taskflow`

### Step 2 — Backend setup

```bash
cp backend/.env.example backend/.env
cd backend
npm install
npm run prisma:migrate
npm run dev
```

Backend runs at: **http://localhost:5001**

### Step 3 — Frontend setup

```bash
cp frontend/.env.example frontend/.env
cd frontend
npm install
npm run dev
```

Frontend runs at: **http://localhost:3001**

### Step 4 — Verify

| URL | Purpose |
|-----|---------|
| http://localhost:3001 | Web application |
| http://localhost:5001/api/v1/health | API health check |

### Ports note (macOS)

Ports **5000** and **3000** are often used by AirPlay. This project uses **5001** (backend) and **3001** (frontend).

---

## 7. Environment variables

Copy `backend/.env.example` to `backend/.env`. Key variables:

| Variable | Description |
|----------|-------------|
| `NODE_ENV` | `development`, `test`, or `production` |
| `PORT` | API port (default `5001`) |
| `CLIENT_URL` | Frontend URL for CORS |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_HOST` / `REDIS_PORT` | Redis for BullMQ |
| `JWT_ACCESS_SECRET` | Access token signing key (min 32 chars) |
| `JWT_REFRESH_SECRET` | Refresh token signing key |
| `COOKIE_SECRET` | Cookie signing secret |
| `SMTP_*` | Email (Mailtrap for dev) |
| `GOOGLE_CLIENT_*` | Google OAuth (optional) |
| `CLOUDINARY_*` | File uploads (optional in dev) |
| `TURN_*` | WebRTC TURN server (production calls) |
| `JOBS_ENABLED` | Enable BullMQ workers |
| `DUE_REMINDER_CRON` | Cron for due-date reminders |

Frontend (`.env`):

```
VITE_API_URL=http://localhost:5001/api/v1
VITE_APP_NAME=TaskFlow
```

---

## 8. Database design

### Core entities

```
User
  └── WorkspaceMember → Workspace
                            └── Project
                                  ├── ProjectBoardColumn
                                  └── Task
                                        ├── Comment
                                        ├── Attachment
                                        └── Task (subtasks via parentTaskId)

ChatConversation
  ├── ChatParticipant → User
  └── ChatMessage (TEXT or CALL)

Notification → User
FriendRequest / Friendship → User
ActivityLog (audit trail)
```

### Important enums

- **Role:** `OWNER`, `ADMIN`, `MEMBER`, `VIEWER`
- **TaskPriority:** `LOW`, `MEDIUM`, `HIGH`, `URGENT`
- **TaskCategory:** `BUG`, `FEATURE`, `IMPROVEMENT`, `TASK`, `CHORE`
- **NotificationType:** task events, invites, mentions, chat, calls, friends
- **ChatMessageType:** `TEXT`, `CALL`

### Ticket keys (Jira-style)

Each project has:

- `keyPrefix` — 2 letters (e.g. `RE`)
- `nextTicketNumber` — auto-increment counter

Tasks get `ticketNumber` → displayed as **`RE-42`**.

### Soft deletes

Users, workspaces, projects, tasks, and comments use `deletedAt` instead of hard deletes.

---

## 9. Backend modules and features

### Authentication

- Email/password registration with verification
- Login / logout with refresh token rotation
- Forgot / reset password
- Google OAuth
- JWT stored in httpOnly cookies

### Workspaces & invitations

- Create and manage workspaces
- Member roles and permissions
- Email invitations with accept link
- Workspace settings UI

### Projects & Kanban

- Projects with color, description, archive
- Configurable board columns (To Do, In Progress, Review, Done)
- Drag-and-drop task movement
- Board settings modal

### Tasks

- CRUD with filters (column, priority, category, assignee, search)
- Single assignee per task
- Subtasks (parent/child)
- Ticket keys
- Due dates, priorities, categories
- Activity log on changes
- Real-time updates via Socket.IO

### Comments & attachments

- Threaded comments on tasks
- @mention notifications
- File upload to Cloudinary (stub in dev without credentials)

### Notifications

- In-app notification center
- Unread badge in header
- Real-time push via Socket.IO
- Types: assignments, comments, due dates, invites, chat, calls, friends

### Analytics

- Dashboard: task counts, completion rate, overdue tasks
- Recent tasks and activity feed

### Friends & chat

- Friend requests and friend list
- Direct and group chat
- Typing indicators, read receipts
- **1:1 audio/video calls** (WebRTC)
- Call history as special chat messages with duration

---

## 10. API overview

Base URL: `http://localhost:5001/api/v1`

### Auth

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/auth/register` | Register |
| POST | `/auth/login` | Login |
| POST | `/auth/logout` | Logout |
| POST | `/auth/refresh` | Refresh tokens |
| GET | `/auth/me` | Current user |
| GET | `/auth/google` | Google OAuth |
| POST | `/auth/forgot-password` | Request reset |
| POST | `/auth/reset-password` | Reset password |

### Workspaces

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/workspaces` | Create |
| GET | `/workspaces` | List |
| GET | `/workspaces/:id` | Details |
| PATCH | `/workspaces/:id` | Update |
| DELETE | `/workspaces/:id` | Soft delete |
| GET/POST/PATCH/DELETE | `/workspaces/:id/members` | Members |

### Projects & tasks

| Method | Route | Description |
|--------|-------|-------------|
| CRUD | `/workspaces/:id/projects` | Projects |
| CRUD | `/workspaces/:id/projects/:projectId/board-columns` | Columns |
| GET/POST | `/workspaces/:id/projects/:projectId/tasks` | List/create tasks |
| GET/PATCH/DELETE | `/tasks/:taskId` | Task operations |
| PATCH | `/tasks/:taskId/move` | Kanban move |

### Chat

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/chat/conversations` | List conversations |
| POST | `/chat/conversations` | Create (direct/group) |
| GET | `/chat/conversations/:id/messages` | Message history |
| POST | `/chat/conversations/:id/messages` | Send message |
| GET | `/chat/rtc-config` | WebRTC ICE servers |

See route files in `backend/src/modules/` for the complete list.

---

## 11. Real-time communication (Socket.IO & WebRTC)

### Socket.IO events

**Connection:** Authenticated via JWT cookie on handshake.

**Rooms:**

- `user:{userId}` — personal notifications
- `workspace:{workspaceId}` — task updates, presence
- `chat:{conversationId}` — messages, typing, calls

**Task events:** `task:created`, `task:updated`, `task:moved`, `task:deleted`, `comment:created`

**Chat events:** `chat:message`, typing, read receipts

**Call signaling:** `call:invite`, `call:answer`, `call:connected`, `call:ice-candidate`, `call:end`, `call:reject`

### WebRTC calls

1. Caller creates offer → Socket.IO invite
2. Callee accepts → answer + ICE candidates exchanged
3. Server records `answeredAt` → both clients sync call timer
4. On hang up → call log message with duration stored in DB

See `docs/WEBRTC-DEPLOYMENT.md` for production TURN server setup.

---

## 12. Background jobs (BullMQ)

| Queue | Purpose |
|-------|---------|
| **email** | Verification, welcome, password reset, workspace invite |
| **reminders** | Daily scan for tasks due today/tomorrow |
| **notifications** | Process @mention notifications |

Workers start in `server.ts` when `JOBS_ENABLED=true`.

Cron default: `0 9 * * *` (daily at 9:00 AM) for due-date reminders.

In tests: `JOBS_ENABLED=false` to avoid background noise.

---

## 13. Frontend application

### Structure

Feature-based folders under `frontend/src/features/`:

- `auth`, `workspaces`, `projects`, `tasks`, `chat`, `notifications`, `friends`, etc.

Each feature typically contains:

- `api/` — API functions
- `hooks/` — React Query hooks
- `components/` — UI components
- `pages/` — Route pages
- `types/` — TypeScript types

### Key pages

| Route | Page |
|-------|------|
| `/dashboard` | Analytics dashboard |
| `/workspaces/:id/projects` | Project list |
| `/workspaces/:id/projects/:projectId/tasks` | Kanban board |
| `/workspaces/:id/projects/:projectId/tasks/:taskId` | Task detail |
| `/messages` | Chat & calls |
| `/friends` | Friends |
| `/notifications` | Notifications |
| `/profile` | User profile |

### State management

- **TanStack Query** for server data (caching, refetch, mutations)
- **React Context** for workspace selection, chat calls, presence
- **Socket.IO** for live updates (invalidate queries on events)

---

## 14. Testing strategy

### Backend integration tests

```bash
cd backend
npm test
```

- **Jest + Supertest** against real PostgreSQL
- Tests create/cleanup their own data
- ~110 tests across auth, workspaces, projects, tasks, chat, etc.
- Requires Docker containers running

### E2E tests

```bash
cd e2e
npm install
npm test
```

- **Playwright** browser tests
- Full flow: register → workspace → project → task

### CI

GitHub Actions runs lint, migrate, test, and build on every push/PR.

---

## 15. Development workflow

```bash
# Daily start
docker compose up -d
cd backend && npm run dev      # Terminal 1
cd frontend && npm run dev     # Terminal 2

# Database changes
cd backend
npx prisma migrate dev --name describe_change

# View database
npm run prisma:studio

# Run tests
npm test

# Lint & format
npm run lint
npm run format
```

### Useful commands

| Command | Location | Purpose |
|---------|----------|---------|
| `npm run dev` | backend | Start API with hot reload |
| `npm run prisma:migrate` | backend | Apply migrations |
| `npm run prisma:studio` | backend | Database GUI |
| `npm test` | backend | Integration tests |
| `npm run build` | backend/frontend | Production build |

---

## 16. Security practices

- Passwords hashed with **bcrypt**
- JWT in **httpOnly** cookies (not localStorage)
- Refresh token rotation stored in database
- **Helmet** security headers
- **Rate limiting** in production
- **Zod** validation on all inputs
- **CORS** restricted to `CLIENT_URL`
- Workspace-scoped authorization on every resource
- Soft deletes preserve audit trail

---

## 17. Deployment notes

For production you will need:

- Hosted PostgreSQL and Redis
- Environment secrets (JWT, cookies, SMTP)
- Cloudinary for file uploads
- TURN server for WebRTC behind NAT (`docs/WEBRTC-DEPLOYMENT.md`)
- Build backend: `npm run build && npm start`
- Build frontend: `npm run build` → serve static files or deploy to Vercel/Netlify

---

## 18. Learning path recommendations

Suggested order for studying this codebase:

1. **Node.js basics** — event loop, modules, npm
2. **Express** — read `app.ts`, one simple route module
3. **Prisma** — read `schema.prisma`, run Studio
4. **Auth module** — JWT, cookies, Passport
5. **Workspaces → Projects → Tasks** — full CRUD pattern
6. **Zod validation** — compare schema to controller
7. **Socket.IO** — task real-time updates
8. **BullMQ** — email queue processor
9. **Chat + WebRTC** — signaling flow
10. **Tests** — read `task.integration.test.ts` as example

### Exercises

- Add a new API endpoint following the module pattern
- Write an integration test for it
- Add a frontend page that consumes it with React Query
- Add a Socket.IO event for real-time update

---

## Related documents

| Document | Description |
|----------|-------------|
| [README.md](../README.md) | Quick start |
| [ROADMAP.md](../ROADMAP.md) | Feature checklist |
| [DOCUMENTATION.ru.md](./DOCUMENTATION.ru.md) | Russian version |
| [WEBRTC-DEPLOYMENT.md](./WEBRTC-DEPLOYMENT.md) | WebRTC production setup |

---

*Last updated: August 2026*
