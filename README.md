# TaskFlow

Production-grade SaaS team task management platform inspired by Jira, Linear, and Asana.

**Full documentation:**
- [English — full project & Node.js learning guide](./docs/DOCUMENTATION.en.md)
- [Русский — полная документация и инструменты Node.js](./docs/DOCUMENTATION.ru.md)
- [WebRTC deployment (TURN/STUN)](./docs/WEBRTC-DEPLOYMENT.md)

**Implementation roadmap:** see [ROADMAP.md](./ROADMAP.md) for feature status, build order, and step-by-step checklist.

## Stack

| Layer | Tech |
|---|---|
| Backend | Node.js, Express, TypeScript, Prisma, PostgreSQL, Redis |
| Frontend | React, Vite, TypeScript, TanStack Query, Ant Design |
| Infrastructure | Docker Compose (PostgreSQL + Redis) |

## Prerequisites

- Node.js 20+
- Docker Desktop
- npm

## Quick start

### 1. Start infrastructure

```bash
cd taskflow
docker compose up -d
```

This starts:
- **PostgreSQL** on `localhost:5433` (user: `taskflow_user`, password: `taskflow_password`, db: `taskflow`)
- **Redis** on `localhost:6379`

### 2. Configure backend

```bash
cp backend/.env.example backend/.env
```

Key values (already set for local dev):

```env
PORT=5001
CLIENT_URL=http://localhost:3001
DATABASE_URL=postgresql://taskflow_user:taskflow_password@localhost:5433/taskflow?schema=public
```

Run migrations:

```bash
cd backend
npm install
npm run prisma:migrate
```

### 3. Configure frontend

```bash
cp frontend/.env.example frontend/.env
cd frontend
npm install
```

### 4. Run the app

**Terminal 1 — backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 — frontend:**
```bash
cd frontend
npm run dev
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3001 |
| Backend API | http://localhost:5001/api/v1 |
| Health check | http://localhost:5001/api/v1/health |

## Daily workflow

```bash
# Start containers
docker compose up -d

# Stop containers when done
docker compose down
```

## Database GUI (Navicat)

| Field | Value |
|---|---|
| Host | `127.0.0.1` |
| Port | `5433` |
| Database | `taskflow` |
| Username | `taskflow_user` |
| Password | `taskflow_password` |

## Testing

```bash
cd backend
npm test
```

Requires Docker containers running (uses the same PostgreSQL database).

## Project structure

```
taskflow/
├── backend/          # Express API
├── frontend/         # React SPA
└── docker-compose.yml
```

## Implemented features

- User registration, login, logout, refresh token rotation
- Email verification flow (requires Mailtrap SMTP credentials)
- Forgot / reset password
- Google OAuth (requires Google OAuth credentials)
- Protected dashboard with auth guards
- **Workspaces** — create, list, update, delete, member management with roles

### Workspaces API

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/v1/workspaces` | Create workspace |
| `GET` | `/api/v1/workspaces` | List user's workspaces |
| `GET` | `/api/v1/workspaces/:id` | Get workspace details |
| `PATCH` | `/api/v1/workspaces/:id` | Update workspace (OWNER/ADMIN) |
| `DELETE` | `/api/v1/workspaces/:id` | Soft delete (OWNER only) |
| `GET` | `/api/v1/workspaces/:id/members` | List members |
| `POST` | `/api/v1/workspaces/:id/members` | Add member by email |
| `PATCH` | `/api/v1/workspaces/:id/members/:userId` | Update member role |
| `DELETE` | `/api/v1/workspaces/:id/members/:userId` | Remove member |

## Ports note (macOS)

Port **5000** and **3000** are often used by macOS AirPlay. This project uses **5001** (backend) and **3001** (frontend) instead.
