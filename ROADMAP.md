# TaskFlow — Implementation Roadmap

Use this file to track progress, implement features step by step, and discuss each phase before moving on.

**Last updated:** 2026-06-17

---

## How to use this document

1. Pick the **next unchecked item** in the build order below.
2. Say in chat: *"Let's implement Step X from ROADMAP.md"* or *"Discuss Step X before building"*.
3. When a step is done, check the box and note the date in **Progress log** at the bottom.

---

## Current status (what works today)

```
Register / Login / Logout / Refresh tokens
    ↓
Create workspace
    ↓
Add existing user by email (instant — no invite email)
    ↓
Manage member roles / delete workspace
```

### Implemented modules

| Module | Backend | Frontend | Tests |
|--------|---------|----------|-------|
| Foundation (Express, Prisma, Redis, Docker) | ✅ | — | — |
| Auth (register, login, OAuth-ready, verify/reset email code) | ✅ | ✅ | ✅ 8 tests |
| Health check | ✅ | — | — |
| Workspaces (CRUD, members, roles) | ✅ | ✅ | ✅ 10 tests |
| Projects | ❌ | ❌ | ❌ |
| Tasks | ❌ | ❌ | ❌ |
| Comments | ❌ | ❌ | ❌ |
| Attachments | ❌ | ❌ | ❌ |
| Notifications | ❌ | ❌ | ❌ |
| Socket.IO (realtime) | ❌ | ❌ | ❌ |
| BullMQ (background jobs) | ✅ | — | ✅ |

---

## Feature FAQ (honest answers)

### 1. Invitation email — **Yes (workspace invites)**

**What exists:**
- Auth emails: register verification, forgot password, welcome
- **Workspace invitation emails** via Mailtrap when an admin sends an invite from workspace settings

**Flow:**
- Admin enters email → `POST /workspaces/:id/invitations` → invite email with accept link
- Accept link: `http://localhost:3001/invitations/accept?token=...`

**Where to view test emails:**

Configure Mailtrap in `backend/.env`, then send an invite from **Workspace → Settings → Members**.

---

### 2. Invitation accept logic — **Yes**

**What exists:**
- `WorkspaceInvitation` model (email, role, token, expiresAt, acceptedAt)
- `GET /invitations/preview?token=` — public preview
- `POST /invitations/accept` — authenticated accept (email must match invite)
- Accept page at `/invitations/accept?token=`
- Register/login preserve redirect + pre-filled email for new users

**Note:** `POST /workspaces/:id/members` still exists for direct add (used in tests); UI uses invitations.

---

### 3. Task creation + drag-and-drop — **No**

| Layer | Status |
|-------|--------|
| Database schema (`tasks`, `TaskStatus`, `position`) | ✅ Defined in Prisma |
| Backend tasks module | ❌ Not built |
| Frontend task board / Kanban | ❌ Not built |
| Drag-and-drop (Jira/Trello style) | ❌ Not built |

Dashboard "Recent Tasks" is a **placeholder**. Sidebar `/tasks` redirects to dashboard.

The `position` field on `Task` is intended for drag-and-drop ordering later.

**Planned in:** Steps 6–7 (Tasks + Kanban UI)

---

### 4. Task assignment, priority, deadline — **No (UI/API), Yes (schema only)**

Schema supports:

| Field | Values / relation |
|-------|-------------------|
| Status | `TODO`, `IN_PROGRESS`, `REVIEW`, `DONE` |
| Priority | `LOW`, `MEDIUM`, `HIGH`, `URGENT` |
| Due date | `dueDate` |
| Assignees | `TaskAssignee` (many-to-many) |
| Labels | `TaskLabel` |

No API or UI exposes this yet.

**Planned in:** Step 6 (Tasks module)

---

### 5. Socket.IO — **Not implemented**

**What exists today:**
- `socket.io` in `package.json`
- Empty folder: `backend/src/sockets/.gitkeep`
- Redis prefix `SOCKET:` — unused

**What was planned (not built):**
- Authenticated sockets via JWT
- Workspace rooms
- Live task updates, comments, typing indicators, presence

**How to test:** You can't — no Socket server in `server.ts`, no client on frontend.

**Planned in:** Step 10 (Socket.IO)

---

## Summary table

| Feature | Built? | Notes |
|---------|--------|-------|
| Workspace invite **email** | ❌ | Direct add-by-email only |
| Invite **accept** flow | ❌ | Instant membership |
| Auth emails (verify/reset) | ⚠️ Partial | Code exists; needs Mailtrap in `.env` |
| Task CRUD | ❌ | Schema only |
| Drag-and-drop board | ❌ | Planned |
| Assignee / priority / deadline | ❌ | Schema only |
| Socket.IO realtime | ❌ | Planned |
| BullMQ background jobs | ❌ | Planned |
| File uploads (Cloudinary) | ❌ | Planned |
| Notifications bell | ❌ | Planned |

---

## Recommended build order

Work through these in order. Each step should include backend + frontend + tests where applicable.

### Step 0 — Dev tooling (optional, quick wins)

- [ ] Configure Mailtrap in `backend/.env` and verify auth emails arrive
- [ ] Configure Google OAuth credentials (optional)
- [ ] Add `.env` checklist to onboarding

**Discuss:** Mailtrap setup, which auth emails to test first.

---

### Step 1 — Projects module ✅

Projects live inside a workspace. Required before tasks.

**Backend:**
- [x] `modules/projects/` — types, schema, repository, service, controller, routes
- [x] CRUD: create, list (by workspace), get, update, soft delete, archive
- [x] Authorization: workspace member required; ADMIN+ to mutate
- [x] Register routes at `/api/v1/workspaces/:workspaceId/projects`

**Frontend:**
- [x] Projects list page inside active workspace
- [x] Create / edit project modal
- [x] Link from workspace card

**Tests:**
- [x] Integration tests for project CRUD + permissions

---

### Step 2 — Tasks module (backend) ✅

**Backend:**
- [x] `modules/tasks/` — full layered architecture
- [x] CRUD tasks scoped to project
- [x] Fields: title, description, status, priority, dueDate, position
- [x] Assignees: add/remove via `task_assignees`
- [x] Filtering: status, priority, assignee, search
- [x] Pagination + activity logs on task changes

**API:**
```
POST   /workspaces/:id/projects/:projectId/tasks
GET    /workspaces/:id/projects/:projectId/tasks
GET    /tasks/:taskId
PATCH  /tasks/:taskId
DELETE /tasks/:taskId
POST   /tasks/:taskId/assignees
DELETE /tasks/:taskId/assignees/:userId
PATCH  /tasks/:taskId/status
PATCH  /tasks/:taskId/position
```

**Tests:**
- [x] Integration tests for task CRUD, assignees, permissions

---

### Step 3 — Tasks UI (list + detail) ✅

**Frontend:**
- [x] Task list table with filters (status, priority, search)
- [x] Task detail drawer (edit, assignees, delete)
- [x] Create task modal (title, description, priority, due date, assignees)
- [x] Project-scoped tasks page linked from project cards

---

### Step 4 — Kanban board + drag-and-drop ✅

**Frontend:**
- [x] Kanban board: columns `TODO | IN_PROGRESS | REVIEW | DONE`
- [x] Drag-and-drop between columns (update status)
- [x] Drag-and-drop within column (update `position`)
- [x] Optimistic updates + TanStack Query invalidation

**Backend:**
- [x] `PATCH /tasks/:id/move` — atomic status + position update
- [x] Rebalance positions if needed

**Libraries to consider:** `@dnd-kit/core` or `react-beautiful-dnd` (evaluate bundle + maintenance)

**Discuss:** Jira-style vs Trello-style (single assignee vs multiple, WIP limits later).

---

### Step 5 — Comments module ✅

**Backend:**
- [x] `modules/comments/` — CRUD on tasks, soft delete, edited flag
- [x] Authorization via task → project → workspace membership

**Frontend:**
- [x] Comment thread on task detail
- [x] Edit / delete own comments

**Discuss:** Mentions (`@user`) — defer to Step 9 notifications or implement here.

---

### Step 6 — Attachments (Cloudinary) ✅

**Backend:**
- [x] Cloudinary upload integration
- [x] `modules/attachments/` — upload, list, delete
- [x] Env: `CLOUDINARY_*` in `.env`

**Frontend:**
- [x] File upload on task detail
- [x] Attachment list with download link

**Discuss:** Max file size, allowed MIME types.

---

### Step 7 — Workspace invites (email + accept) ✅

**Database:**
- [x] New model `WorkspaceInvitation`
  - email, workspaceId, role, token, expiresAt, acceptedAt

**Backend:**
- [x] `POST /workspaces/:id/invitations` — send invite email
- [x] `GET /workspaces/:id/invitations` — list pending
- [x] `DELETE /workspaces/:id/invitations/:id` — cancel
- [x] `POST /workspaces/:id/invitations/:id/resend` — resend
- [x] `GET /invitations/preview?token=` — preview invite
- [x] `POST /invitations/accept` — accept invite
- [x] Email template: workspace invite with accept link

**Frontend:**
- [x] Send invitation from workspace settings (replaces instant add in UI)
- [x] Pending invitations table (resend / cancel)
- [x] Accept invitation page `/invitations/accept?token=`
- [x] Register/login redirect flow for new users

**BullMQ (optional — deferred):**
- [x] Queue invite emails (via Step 9 email queue)

---

### Step 8 — Notifications module ✅

**Backend:**
- [x] `modules/notifications/` — list, mark read, mark all read
- [x] Create notifications on: task assigned, comment, invite
- [x] Create notifications on: mention, due soon (Step 9)

**Frontend:**
- [x] Bell icon in header — unread count
- [x] Notifications dropdown / page

**Discuss:** Real-time via Socket (Step 10) vs poll on interval initially.

---

### Step 9 — BullMQ background jobs ✅

**Backend:**
- [x] `jobs/queues/`, `workers/`, `processors/`
- [x] Email queue: verification, reset, welcome, workspace invite
- [x] Reminders queue: due date approaching (daily cron, default 9am)
- [x] Mention notifications (queued in prod, sync in tests)
- [x] Retry failed jobs (3 attempts, exponential backoff)

**Discuss:** Cron schedule for due-date reminders (daily 9am, etc.).

---

### Step 10 — Socket.IO (realtime) ✅

**Backend:**
- [x] `sockets/` — attach to HTTP server in `server.ts`
- [x] JWT auth on connection (cookie or handshake token)
- [x] Rooms: `workspace:{id}`, `user:{id}`
- [x] Events: `task:created`, `task:updated`, `task:moved`, `task:deleted`, `comment:created`
- [x] Events: `presence:online`, `presence:offline` (workspace-scoped online badges)
- [ ] Events: `typing` (deferred)

**Frontend:**
- [x] Shared socket client + `useSocket` hook
- [x] Subscribe on project tasks page (Kanban + list)
- [x] Invalidate TanStack Query on remote events

**How to test (once built):**
1. Open same workspace in two browser tabs (two users)
2. Move a task in tab A → tab B updates without refresh
3. Use browser DevTools → Network → WS to inspect frames
4. Optional: Postman or `socket.io-client` script for manual emit/listen

**Discuss:** Scale — Redis adapter for multi-instance deployment.

---

### Step 11 — Users module ✅

**Backend:**
- [x] Profile update (name, avatar)
- [x] Change password
- [x] List workspace members' public profiles

**Frontend:**
- [x] Profile settings page (wire sidebar "Profile")
- [x] Avatar upload

---

### Step 12 — Analytics module (optional) ✅

- [x] Task completion stats per workspace
- [x] Dashboard widgets with real data (replace placeholder zeros)

---

### Step 13 — Testing & quality ✅

- [x] E2E tests (Playwright) for auth + workspace + task flows
- [x] CI pipeline (GitHub Actions): lint, test, build
- [x] Production rate limiting re-enabled (`NODE_ENV=production`) with stricter auth limiter

---

### Step 14 — Deployment

- [ ] Railway or Render: backend + PostgreSQL + Redis
- [ ] Frontend static host (Vercel / Netlify / same platform)
- [ ] Environment variables per environment
- [ ] `prisma migrate deploy` in release pipeline

---

## Local dev reference

```bash
# Infrastructure
cd taskflow && docker compose up -d

# Backend (port 5001)
cd backend && npm run dev

# Frontend (port 3001)
cd frontend && npm run dev

# Tests
cd backend && npm test

# DB GUI (Navicat)
# Host: 127.0.0.1 | Port: 5432 | DB: taskflow
# User: taskflow_user | Pass: taskflow_password
```

---

## Progress log

| Date | Step | Notes |
|------|------|-------|
| 2026-06-07 | Foundation | Express, Prisma, Docker, auth, health |
| 2026-06-15 | Auth gaps | Logout fix, rate limit dev bypass, tests, README |
| 2026-06-15 | Workspaces | Full module backend + frontend + 10 tests |
| 2026-06-15 | Step 7 | Workspace invites — email, accept flow, UI, 6 tests (26 total) |
| | Step 0 | Mailtrap — configured (auth + invite emails) |
| 2026-06-16 | Step 1 | Projects module — CRUD, archive, UI, 9 tests (40 total) |
| 2026-06-16 | Step 2–3 | Tasks module — backend CRUD, assignees, UI, 7 tests (47 total) |
| 2026-06-16 | Step 4 | Kanban board — DnD, move API, optimistic UI, 3 tests (50 total) |
| 2026-06-16 | Step 5 | Comments — CRUD, task thread UI, 5 tests (55 total) |
| 2026-06-16 | Step 6 | Attachments — Cloudinary, upload UI, 5 tests (60 total) |
| 2026-06-16 | Step 8 | Notifications — task/comment triggers, page, 5 tests (65 total) |
| 2026-06-16 | Step 10 | Socket.IO — workspace rooms, live Kanban sync |
| 2026-06-16 | Step 12 | Analytics — dashboard stats, recent tasks, activity feed |
| 2026-06-17 | Presence | Online badges via Socket.IO workspace presence |
| 2026-06-17 | Step 13 | Playwright E2E, GitHub Actions CI, production rate limits |

---

## Chat prompts (copy-paste)

- *"Discuss Step 1 from ROADMAP.md before implementing"*
- *"Implement Step 2 from ROADMAP.md (Tasks backend only)"*
- *"Update ROADMAP.md — mark Step 1 complete"*
- *"What's the status of Step 7 in ROADMAP.md?"*

---

## Related files

| File | Purpose |
|------|---------|
| `README.md` | Setup & daily workflow |
| `backend/prisma/schema.prisma` | Database models (source of truth) |
| `backend/.env.example` | Required environment variables |
| `docker-compose.yml` | PostgreSQL + Redis |
