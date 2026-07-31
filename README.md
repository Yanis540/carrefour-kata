# Support Chatbot — Fullstack Kata

A keyword-based support chatbot: an Express API that answers a message from rules stored in
PostgreSQL, and a Next.js chat interface.

The repository holds two **independent** npm projects. Neither depends on the other's install:
`backend/` can be built and shipped on its own, and so can `frontend/`.

```
cap-carrefour/
├── backend/     Express 5 · TypeScript · Prisma · PostgreSQL · Vitest   (+ its own docker-compose)
└── frontend/    Next.js 16 · React 19 · Tailwind 4 · shadcn/ui
```

## Prerequisites

- **Node.js ≥ 20.12** (`process.loadEnvFile` is used instead of a `dotenv` dependency)
- **Docker** — the simplest way to get PostgreSQL, or a local PostgreSQL ≥ 14 install

## Getting started

### 1. Backend

```bash
cd backend
cp .env.example .env          # then fill in POSTGRES_PASSWORD and the matching DATABASE_URL
npm install
docker compose up -d db       # PostgreSQL on localhost:5433
npm run dev                   # http://localhost:4000
```

Everything in one container instead — API included, migrations applied on boot:

```bash
cd backend
docker compose up -d --build
curl http://localhost:4000/health
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                   # http://localhost:3000
```

The frontend is deliberately **not** containerised: `NEXT_PUBLIC_*` values are inlined at build
time, so a containerised UI would need a rebuild every time the API URL changes.

## Tests

```bash
cd backend
npm test                      # full suite (needs the database)
npm run test:unit             # pure unit tests, no database required
```

## Versions used during development

| Tool | Version |
|------|---------|
| Node.js | 24.4.1 |
| npm | 11.4.2 |
| PostgreSQL | 16 (`postgres:16-alpine`) — also verified against a local 14.18 |
| TypeScript | 5.9.3 |
| Express | 5.2.1 |
| Prisma | 6.19.3 |
| zod | 4.4.3 |
| winston | 3.19.0 |
| Vitest | 4.1.10 |
| Next.js | 16.2.12 |
| React | 19.2.4 |
| Tailwind CSS | 4.3.3 |
| TanStack Query | 5.101.4 |

## API

Every endpoint answers one of two envelopes — there is no third shape:

```jsonc
// success
{ "status": "success", "type": "HEALTH_CHECK_SUCCESS", "data": { … }, "message": "…" }

// error
{ "status": "error", "type": "NotFound", "code": 404, "message": "…", "error": … }
```

`type` is a stable machine-readable code taken from the service's log dictionary — the frontend
and the tests switch on it, never on `message`. The `error` detail is only serialised in
development.

| Method | Path | Answers |
|--------|------|---------|
| GET | `/` | API identity |
| GET | `/health` | uptime and database reachability |

_The chat and user endpoints land with the next slice._

## Architecture

The backend is a **layered service architecture** — not hexagonal, and deliberately so: at this
size, ports and adapters would be boilerplate around three tables.

```
route  →  controller  →  service  →  db/models  →  Prisma
```

- **`src/container.ts`** — the composition root. Every service is constructed exactly once and
  registered under its interface, so controllers and tests depend on `IHealthService`, never on
  `HealthService`. Swapping an implementation is a one-line change here.
- **`src/settings.ts`** — `System.Start()` / `System.Stop()`. The database connection and the
  service boot are awaited *before* the server listens, and tests boot through the same path.
- **`src/services/<domain>/`** — one folder per feature: `<d>.controller.ts`, `<d>.route.ts` and a
  `service/` holding the service, its zod validators, its rate limiters and its log dictionary.
- **`src/utils/Response.ts`** — the only place that writes to the wire. Zod errors become 400s
  with field-level messages, Prisma errors become opaque 500s.

Services never throw and never touch `res`: they return a `SuccessResponseC` / `ErrorResponseC`,
which makes them testable by reading a return value.

## Technical choices

- **Express 5** — async rejections reach the error middleware natively, so `express-async-errors`
  is not used. It could not be: it declares `peer express@^4.16.2`, and it monkey-patches
  `express/lib/router/layer.js`, a file Express 5 no longer has (routing moved to the standalone
  `router` package). Verified by throwing from an `async` handler and watching the error
  middleware answer 500.
- **Prisma 6, not 7** — v7 relocates the generated client and moves configuration into
  `prisma.config.ts`. Neither buys anything here, and v6 matches the conventions used elsewhere
  in my stack.
- **No `dotenv`** — Node reads env files natively.
- **No shared types package** — a workspace package only resolves when you install from the
  repository root, which would stop `backend/` from being installable on its own. The HTTP
  contract is defined once in the backend's zod validators; the frontend re-declares the few
  shapes it consumes. The trade-off is a small duplication in exchange for two projects that
  are genuinely independent.
- **`prisma` is a runtime dependency** — the container applies its own migrations at boot, so it
  needs the CLI.

## Limits

- No authentication — out of scope for the kata. The client sends its user id in a header, which
  is the seam a JWT would occupy.
- No frontend tests.
- Work in progress: this commit is the project skeleton (tooling, architecture, Docker, health
  endpoint). The chatbot itself follows.
