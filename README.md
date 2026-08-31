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

## Deploy to Railway or Render

The repo includes a **single-service** production setup: one Node process serves the API, Socket.IO, and the built React app (same origin — auth cookies work without extra config).

| File | Purpose |
|---|---|
| `scripts/build-production.sh` | Build frontend + backend, copy `frontend/dist` → `backend/public` |
| `scripts/start-production.sh` | Run migrations, then start API |
| `railway.toml` | Railway build/start commands |
| `render.yaml` | Render Blueprint (web + Postgres + Redis) |

### Quick comparison

| | **Railway** | **Render** |
|---|---|---|
| Free tier | ~$5 trial credit, then usage-based | Free web + Postgres + Redis (with limits) |
| WebSockets | ✅ | ✅ |
| Postgres + Redis | Add as plugins | Blueprint includes both |
| Cold starts | Minimal on paid | Free tier spins down after ~15 min idle |
| Best for TaskFlow | Fast DX, good for demos | **Better if you want $0/month** |

**Fully free?** Render’s free tier is the closest fit (web + DB + Redis). Expect cold starts, 750 free instance hours/month, and Postgres/Redis free limits. Railway trial credit runs out; Fly.io and Oracle Cloud have free tiers but need more manual setup. There is no truly unlimited free host for Postgres + Redis + always-on Node.

### Railway

1. Push repo to GitHub and create a new Railway project from the repo.
2. Add **PostgreSQL** and **Redis** services; link `DATABASE_URL` and `REDIS_URL` to the web service.
3. Set variables on the web service:

```env
NODE_ENV=production
SERVE_FRONTEND=true
CLIENT_URL=https://YOUR-RAILWAY-URL.up.railway.app
JWT_ACCESS_SECRET=<min 32 chars>
JWT_REFRESH_SECRET=<min 32 chars>
COOKIE_SECRET=<min 32 chars>
HUSKY=0
```

4. Deploy — `railway.toml` runs the build/start scripts automatically.

### Render

1. New **Blueprint** → connect repo → select `render.yaml`.
2. Set `CLIENT_URL` to your Render URL (e.g. `https://taskflow.onrender.com`).
3. Deploy — Postgres, Redis, and web service are created from the blueprint.

### Optional production services

- **SMTP** — real provider for email verification / password reset
- **Cloudinary** — file uploads
- **Google OAuth** — set `GOOGLE_CALLBACK_URL` to `https://YOUR-DOMAIN/api/v1/auth/google/callback`
- **TURN server** — WebRTC calls; see [WebRTC deployment](./docs/WEBRTC-DEPLOYMENT.md)

> **Important:** Prisma migrations must be committed to git (`backend/prisma/migrations/`). They are required for `prisma migrate deploy` on deploy.
