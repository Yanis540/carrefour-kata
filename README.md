# Support Chatbot — Fullstack Kata

A keyword-based support chatbot: an Express API that answers a message from rules stored in
PostgreSQL, and a Next.js chat interface.

## Live

| | |
|---|---|
| **Application** | https://carrefour-kata.vercel.app |
| **API** | https://out-of-scope.airnext.app |
| **Swagger** | https://out-of-scope.airnext.app/docs |
| **Health** | https://out-of-scope.airnext.app/health |

The frontend is on Vercel; the API and its PostgreSQL run as one Docker Compose stack on a
Coolify server. Sign up with any username and password (8 characters minimum) — accounts are
independent and each one only ever sees its own conversation.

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
time, so a containerised UI would need a rebuild every time the API URL changes. That is also
why it is deployed to Vercel rather than alongside the API — the two have genuinely different
build and release shapes.

**CORS is open.** This is a public demo API with no cookie and no session: authentication is an
`Authorization: Basic` header the client sets explicitly, and a browser never attaches it on
its own, so there is no cross-site request an origin allowlist would prevent. It would only
mean redeploying the API every time a frontend moves. An API holding a session cookie would
need the opposite decision.

## Tests

```bash
cd backend  && npm test       # Vitest — 25 tests
cd frontend && npm test       # Jest   — 27 tests
```

**Neither suite needs any infrastructure.** No database, no running API, no real browser — so a
reviewer who cannot start Postgres still gets a green run. The backend suite is verified against
a deliberately unreachable `DATABASE_URL`: importing a service pulls in the Prisma client, but
nothing ever opens a connection. The frontend component tests run in jsdom (per-file
`@jest-environment` docblock — the pure-logic tests stay in node), driving the real components
through Testing Library selectors and user events.

What they cover — chosen as the logic that is genuinely easy to get wrong, not for a coverage
number:

| Suite | File | Covers |
|---|---|---|
| Vitest | `conversation/unit/keyword.matcher` | whole-word matching (`pricing` must not fire on *surprising*), accents, multi-word phrases, and the `priority → hits → slug` tie-break |
| Vitest | `conversation/unit/keyword.strategy` | match → fallback → `null`, through the injected `loadRules` seam |
| Vitest | `conversation/unit/catalogue` | invariants over the **shipped** rules: no quick reply that answers with the fallback, no self-loop, one fallback, unique slugs |
| Jest | `features/conversation/lib/history` | newest-first pages → chronological render order, and the optimistic cache merge behind the slow-connection fix |
| Jest | `util/error.handler` | backend `message` surfaced verbatim, network failure, 401 detection |
| Jest (jsdom) | `components/chat/chat-composer` | Enter sends and clears, Shift+Enter breaks the line, empty/over-limit/pending cannot send, the counter appears |
| Jest (jsdom) | `components/chat/quick-replies` | one button per chip, tapping sends its exact wording, empty renders nothing, disabled chips don't fire |
| Jest (jsdom) | `components/chat/message-bubble` | content + time render, pending reads as "Sending…", initials only on the user's side |

The catalogue test is the one that has already earned its place: the same check, as a boot-time
warning, caught three real defects — a chip promising storage information that answered about
pricing, and two rules that suggested themselves.

Each test was confirmed to actually fail when the code it covers is broken (whole-word matching
replaced by a substring check; `priority` dropped from the tie-break; the exchange pair
reversed; the chronological flip removed). A suite that stays green against broken code is worse
than no suite.

The composer test paid for itself immediately: it caught that Enter-to-send left a stray
newline in the field — the keydown's default action fired after the send had cleared it. Fixed
with a `preventDefault`, and confirmed in a real browser afterwards.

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
| Vitest (backend) | 4.1.10 |
| Jest (frontend) | 30.4.2 + Testing Library 16.3.2 |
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

Authentication is **HTTP Basic**: every call below the `/api/conversations` prefix carries
`Authorization: Basic base64(username:password)`.

| Method | Path | Answers | Errors |
|--------|------|---------|--------|
| GET | `/` | API identity | — |
| GET | `/health` | uptime and database reachability | — |
| GET | `/docs` | Swagger UI — try any endpoint from the browser | — |
| GET | `/docs.json` | the raw OpenAPI 3.0 document | — |
| POST | `/api/auth/signup` | `201` the created user | `400` invalid, `409` username taken |
| POST | `/api/auth/login` | `200` the user | `400` invalid, `401` wrong credentials |
| GET | `/api/auth/me` | `200` the signed-in user | `401` |
| GET | `/api/conversations` | `200` the caller's conversations, most recent first | `401` |
| POST | `/api/conversations` | `201` a new conversation | `400`, `401` |
| GET | `/api/conversations/:id/messages` | `200` history, **newest first**, paginated | `400`, `401`, `404` |
| POST | `/api/conversations/:id/messages` | `201` `{ user_message, system_message }` | `400`, `401`, `404`, `429` |

`?page=1` is the most recent slice and each next page walks further back in time — a chat opens
at the end of the thread, not at its beginning.

A conversation belonging to somebody else answers **404, not 403**: a 403 would confirm that the
id exists, which is itself a leak. The ownership check is part of the query (`where: { id,
user_id }`), so it cannot be forgotten by a caller.

### Swagger

[https://out-of-scope.airnext.app/docs](https://out-of-scope.airnext.app/docs) — or
`http://localhost:4000/docs` when running locally. Every endpoint, with Basic auth wired into
the **Authorize** button, so the whole API is exercisable from the browser.

The document is **generated from the same zod schemas the routes validate with**
(`src/docs/openapi.ts`): `sendMessageSchema` is the single definition of what `POST /messages`
accepts, and the validator middleware, the controller's typed parse and this page all read it.
A hand-written spec drifts the first time a field changes and then quietly lies; this one cannot.
Query parameters are derived the same way from `paginationSchema`, and each documented error
references the `type` constant from the service's own log dictionary, so a renamed code shows up
in the docs too.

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
- **`src/model/`** — everything Prisma: the client, one `<entity>.model.ts` per table with its
  `Select` preset, and `seed/` holding the declared keyword catalogue. Services never touch `db`
  directly, so the shape a row is read with lives in one place — that is what keeps
  `password_hash` out of every user response.
- **`src/utils/Response.ts`** — the only place that writes to the wire. Zod errors become 400s
  with field-level messages, Prisma errors become opaque 500s.

Services never throw and never touch `res`: they return a `SuccessResponseC` / `ErrorResponseC`,
which makes them testable by reading a return value.

### How the bot answers

```
ConversationService  →  IKeywordStrategy  →  KeywordStrategy  →  keyword.matcher (pure)
```

`ConversationService` orchestrates — ownership, persistence, ordering — and never learns that
keyword rules exist. `IKeywordStrategy` is the one abstraction in the backend that earns its
keep, because the reply logic is the part genuinely likely to change; the container decides
which implementation is wired, and a test can swap in a fake with `configureContainer`.

The matching itself is pure functions over a plain array — no database, no clock — so every
edge case is a function call: whole-word matching (`pricing` must not fire on *surprising*),
accents and punctuation, multi-word phrases, and a deterministic tie-break by
`priority → hit count → slug`. The catalogue overlaps on purpose: *"cancel my subscription"*
hits both `cancel` and `plans`, and priority is what makes the answer predictable.

The 23 rules live in `src/model/seed/keyword-rules.ts` and are upserted by `System.Start()` on
every boot, so a fresh database is never an empty chatbot and editing an answer ships with the
code.

### Quick replies

A keyword bot is only as good as the user's guesses about what it understands, so every rule
carries `suggestions` — follow-up questions rendered as chips under its answer. Tapping one
sends it as an ordinary message: no special endpoint, no second code path.

That convenience has a failure mode, since a chip's *wording* decides what comes back rather
than its intent. `System.Start()` runs the real matcher over every seeded suggestion and warns
about the two ways it goes wrong:

- **dangling** — nothing matches, so the chip answers with the fallback: the bot offered
  something it cannot honour;
- **self-loop** — the chip resolves back to the rule that offered it, so tapping it repeats the
  same answer and the conversation goes nowhere.

Both are invisible in production and obvious in a log line. Writing the check caught three real
defects in the seed: *"How much storage do I get?"* answered about **pricing**, because "how
much" is a pricing keyword and won the tie-break; and two rules suggested themselves.

Suggestions are also snapshotted onto the message row, not read from the rule at display time —
editing a rule later must not rewrite what a user was actually shown.

### Frontend

`app/` is routing only, `features/` holds logic and never JSX, `components/` holds JSX and
consumes exactly one hook each. Axios appears in a single file (`features/auth/lib/api.ts`).

`context/auth/AuthContext.tsx` is the only place routing and authentication meet: a regex table
of protected and auth-only routes, and a redirect with a visible message. No page carries a
guard of its own — adding a route means adding a regex.

The app owns exactly one viewport and the page itself never scrolls: `h-dvh` +
`overflow-hidden` on the shell, `min-h-0` on every flex ancestor (without it `flex-1` refuses to
shrink below its content and the overflow escapes to the document), and the message list as the
single scroll container. New messages scroll it to the bottom, keyed on the newest message's
id — loading *older* pages leaves the reading position alone, which is the opposite of what
keying on message count would do.

The typing indicator has a 600 ms floor. A keyword lookup answers in milliseconds, so without
one it appears and vanishes inside a single frame and the reply seems to teleport. The floor
only ever pads a fast answer; a slow one has already spent longer than it.

Sending does **not** re-fetch the history. `POST /messages` already returns both rows, so they
are written straight into the query cache in the same commit that drops the optimistic bubble
and hides the indicator. Beyond saving a request, this is what keeps a slow connection honest:
with a follow-up GET, the optimistic bubble was cleared while the real rows were still in
flight, and on 2G the message the user had just sent visibly disappeared for a couple of
seconds. Verified under Chrome's 2G emulation — the sent bubble never vanishes, the answer and
the indicator are never on screen together, and there is never a frame with neither.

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
- **HTTP Basic, not JWT** — the kata does not ask for authentication, so this is the smallest
  mechanism that is still honest: a username, a password, and a `bcrypt` digest. It is confined
  to `middlewares/auth.middleware.ts`, which resolves the header into `req.user`; replacing it
  with a token scheme means rewriting that one file, because no route ever sees a credential.
  Sign-in answers the same error for an unknown username and a wrong password, so the endpoint
  cannot be used to enumerate accounts.
- **The password is kept in `localStorage`** — this follows directly from Basic auth: the client
  has to replay the credentials on every request, and there is no session to hold instead. It is
  the honest cost of the choice above, and it is why a real deployment would use a short-lived
  token. Only `features/auth/lib/api.ts` reads the store, so the blast radius of changing it is
  one file.
- **One conversation per user in the UI** — the API is per-conversation and already supports
  several, but the kata is a single support thread, so the client opens the most recent one and
  creates it if the account has none. Adding a conversation switcher needs no backend change.

## Limits

- **The suites are unit-level only, deliberately.** What that leaves untested is worth naming
  rather than leaving a reader to assume the coverage is exhaustive: ownership isolation
  (404-not-403), the error envelope, the Basic-auth middleware and the `/docs` contract are all
  HTTP-level behaviours needing supertest and a test database, and the data hooks need a
  renderer with a mocked network. Both were verified by hand instead — with `curl` for the API
  and a scripted browser pass for the UI, including a 2G emulation for the send path.
- **The `.http` files are not in yet.**
- **Offset pagination**, not cursor-based. New messages are only ever appended by the person
  reading, and sending invalidates every loaded page, so the classic "rows shift under you"
  problem cannot show up here. At real scale, keyset pagination on `(created_at, id)` would
  replace it.
- **No rule administration UI.** The catalogue is code, edited in
  `src/model/seed/keyword-rules.ts` and upserted at boot.
- **English catalogue only** — the matcher normalises accents, so *"combien ça coûte"* is
  matched correctly against its keywords, but no French keywords are seeded, so it answers with
  the fallback.
- `npm audit` reports advisories in `sharp`, pulled in transitively by Next 16 for image
  optimisation. The only remediation npm offers is downgrading Next to 9.x, so it stands.
