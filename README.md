# Team Task and Activity Tracker

A local MVP for managing projects and tasks. Project owners can create projects and tasks, assign tasks to registered users, and track progress. Assignees can see their own tasks across projects and change task status.

## Screenshots

### Register and log in

![Registration page](<docs/register.jpg>)

![Login page](<docs/login.jpg>)

### Projects

![Projects page](<docs/projects page.jpg>)

![Tasks inside an individual project](<docs/inside of individual projects .jpg>)

### Tasks assigned to me

![Tasks assigned to the logged-in user](<docs/task assign to me.jpg>)

## Stack and implemented features

| Part | Implementation |
| --- | --- |
| Frontend | Next.js 16, React, TypeScript, TanStack Query, Tailwind CSS |
| Backend | NestJS, TypeScript, TypeORM, JWT authentication |
| Data | PostgreSQL 16 and TypeORM migrations |
| Redis | Login and registration rate-limit counters |
| Local setup | Docker Compose with frontend, backend, PostgreSQL, and Redis |

Implemented flows include registration and login, owner-managed project CRUD, task CRUD, assignee status updates, assigned-task and assigned-project views, and server-side title search, status/priority filtering, and pagination. The project board has separate pages for each status column. The Dockerfiles run **development servers**, not production builds.

## Run locally with Docker

### Prerequisites

- Docker Desktop running Linux containers and Docker Compose available.
- Ports `5137` (frontend), `3000` (backend), `5432` (PostgreSQL), and `6379` (Redis) free on localhost.
- Run the commands below from the repository root. The examples use PowerShell.

### 1. Configure the environment

```powershell
Copy-Item .env.example .env
Copy-Item backend/.env.example backend/.env
```

Edit both files:

- In root `.env`, set `POSTGRES_PASSWORD` to a local password.
- In `backend/.env`, set `DB_PASSWORD` to the **same** password. Keep `DB_HOST=postgres` and `REDIS_HOST=redis` for Docker.
- Make root `POSTGRES_DB`/`POSTGRES_USER` match backend `DB_DATABASE`/`DB_USERNAME`.
- Set `JWT_SECRET` to a long random value and `SEED_PASSWORD` to a password for the demo users. The seed password is required only when running the seed command.
- Keep `CORS_ORIGINS` allowing `http://localhost:5137` (and `http://127.0.0.1:5137` if you use that address).

Root `.env` supplies PostgreSQL container variables. `backend/.env` supplies backend container variables. Both hold local secrets and are ignored by Git. Compose supplies `NEXT_PUBLIC_API_URL=http://localhost:3000` to the frontend, so a frontend environment file is unnecessary for the Docker run.

### 2. Start, migrate, and seed

```powershell
docker compose up -d postgres redis
docker compose run --rm backend pnpm run migration:run
docker compose run --rm backend pnpm run seed
docker compose up -d --build backend frontend
docker compose ps
```

Open **http://localhost:5137**. The API listens at **http://localhost:3000**. Migrations and the seed are separate manual commands; `docker compose up` does not run them automatically. To start with an empty database, skip the seed and register users in the UI.

To inspect logs or stop the stack:

```powershell
docker compose logs -f backend frontend
docker compose down
```

`docker compose down` keeps the named database volumes. After changing `backend/.env`, run `docker compose up -d --force-recreate backend` so the running container picks up the new values.

### Demo accounts

The seed creates four users, two projects, and 18 tasks. Every demo user logs in with the value of `SEED_PASSWORD` in local `backend/.env`:

| Name | Email |
| --- | --- |
| Ram Sherpa | `ram.demo@example.com` |
| Sita Tharu | `sita.demo@example.com` |
| Gita Rai | `gita.demo@example.com` |
| Bibek Nepal | `bibek.demo@example.com` |

Ram owns **Company Website Redesign** and Sita owns **Task Tracker API**. Tasks are assigned across users so the `/tasks` page demonstrates the assigned-project filter. Rerunning the seed does not duplicate its demo projects or task titles. It updates existing demo-user passwords to the current `SEED_PASSWORD` and leaves unrelated users alone.

### Run only the frontend outside Docker (optional)

Keep PostgreSQL, Redis, and the backend running through Compose. Then:

```powershell
cd frontend
pnpm install
Copy-Item .env.example .env.local
pnpm dev
```

The frontend opens on port `5137` and calls the API at `http://localhost:3000`. Stop the Docker frontend first because both use port `5137`.

## How it works

1. Registration stores a bcrypt password hash. Login verifies the password and returns a JWT.
2. The frontend stores the JWT in browser local storage and sends `Authorization: Bearer <token>` on protected API calls.
3. The backend reads the user ID from the JWT. Project and task services enforce owner/assignee permissions through PostgreSQL and TypeORM.
4. Redis tracks login and registration requests by IP and action. The example configuration permits five requests in 60 seconds per action; additional requests return HTTP `429`.
5. Task lists apply access rules, filters, case-insensitive title search, and pagination in PostgreSQL, returning `{ tasks, total, page, limit }`.

Owners can create, edit, and delete their projects and tasks. Assignees can view tasks assigned to them and change task status; other task edits and deletion require project ownership. `/projects` lists projects owned by the user. `/tasks` lists tasks assigned to that user across projects. Its project chips represent projects containing at least one task assigned to the user.

## API overview

All paths are relative to `http://localhost:3000`. Only authentication routes are public; send a bearer token for every project or task route.

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register` | Register with `name`, `email`, `password` |
| `POST` | `/auth/login` | Log in with `email`, `password`; receive `accessToken` |
| `POST` | `/projects` | Create with `projectName` and optional `description` |
| `GET` | `/projects/my-projects` | List projects owned by the caller |
| `GET` | `/projects/:projectId` | Get an owned project |
| `PATCH` | `/projects/:projectId` | Update `projectName` and/or `description` |
| `DELETE` | `/projects/:projectId` | Delete an owned project and its tasks |
| `POST` | `/tasks/project/:projectId` | Create a task in an owned project |
| `GET` | `/tasks/project/:projectId` | List accessible tasks in one project |
| `GET` | `/tasks/project/:projectId/:taskId` | Get one accessible task |
| `PATCH` | `/tasks/project/:projectId/:taskId` | Update a task; assignees may change only `taskStatus` |
| `DELETE` | `/tasks/project/:projectId/:taskId` | Delete a task as project owner |
| `GET` | `/tasks/assigned-to-me` | List tasks assigned to the caller across projects |
| `GET` | `/tasks/assigned-projects` | List projects containing the caller's assigned tasks |

Task creation accepts `taskName`, optional `taskDescription`, `taskPriority`, `assigneeEmail`, and `dueDate`. Updates use those names plus `taskStatus`. Status values are `TODO`, `IN_PROGRESS`, `DONE`; priorities are `LOW`, `MEDIUM`, `HIGH`.

Both task-list endpoints accept optional `status`, `priority`, `search` (title substring), `page` (starting at 1), and `limit` (1 to 100). `/tasks/assigned-to-me` also accepts optional `projectId`. For example:

```text
GET /tasks/project/1?status=TODO&priority=HIGH&search=report&page=1&limit=5
GET /tasks/assigned-to-me?projectId=1&search=report&page=1&limit=20
```

For `/tasks/project/:projectId`, an owner sees matching tasks in the project. A non-owner assigned to a task there sees only their own matching tasks. `/tasks/assigned-to-me` always restricts results to the authenticated assignee, even if that person owns the project.

## Verification and known assessment gaps

This is a time-limited assessment submission. The remaining items below were left unfinished because the task time frame was too short; they are disclosed here so reviewers can distinguish completed work from planned work.

- **Implemented:** JWT authentication, bcrypt password hashing, Redis-backed login/register rate limiting, project and task flows, migrations, demo seed, search, filters, pagination, and Docker-based local development.
- **Not implemented:** Redis cache-aside for high-read project/task endpoints (including reads by ID and task lists), response-cache TTLs, and cache invalidation after mutations. Project/task records are not stored in Redis by ID. Redis rate-limit counters and the `RedisService` helper methods do **not** mean API responses are cached. This assessment requirement was deferred due to the limited task time frame.
- **Required test cases not completed:** The behavioral test cases requested for the assessment were not written or finished within the limited task time frame. Existing scaffold tests are present, but `pnpm test` in `backend` currently fails because several suites are empty and other Nest test modules lack providers. Frontend automated tests have not been added. TypeScript compilation does not mean the test suite passes.



- **Fresh checkout:** The commands above describe the intended setup. A separate end-to-end run from a new clone has not yet been recorded.

Useful local checks:

```powershell
cd backend
pnpm exec tsc --noEmit -p tsconfig.json
pnpm test

cd ../frontend
pnpm exec tsc --noEmit --incremental false
pnpm lint
pnpm build
```
