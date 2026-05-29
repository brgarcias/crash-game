# Crash Game — Full-Stack Challenge Solution

## Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Bun (latest) |
| Backend | NestJS 11 + TypeScript (strict) |
| Database | PostgreSQL 18 + TypeORM |
| Messaging | RabbitMQ 4 (AMQP) |
| API Gateway | Kong 3.9 (declarative, DB-less) |
| Auth | Keycloak 26 (OIDC + PKCE) |
| WebSocket | @nestjs/websockets + socket.io |
| Frontend | React 19 + Vite 6 + TanStack Query + Zustand |
| Styling | Tailwind CSS v4 |
| Tests | Bun test runner |

## Quick Start

```bash
git clone <repo>
cd fullstack-challenge
bun install
bun run docker:up
```

Wait ~30 seconds for all services to be healthy, then:

- **Frontend**: http://localhost:3000
- **Games API**: http://localhost:8000/games
- **Wallets API**: http://localhost:8000/wallets
- **Swagger (games)**: http://localhost:4001/docs
- **Swagger (wallets)**: http://localhost:4002/docs
- **RabbitMQ UI**: http://localhost:15672 (admin/admin)
- **Keycloak**: http://localhost:8080 (admin/admin)

**Test credentials**: `player` / `player123` (or `player2` / `player123`)

## Architecture Decisions

### 1. DDD with clear bounded contexts

**Game Service** owns the full round lifecycle: Round aggregate, Bet entity, CrashPoint value object, and the game engine. All game logic is encoded in domain objects with invariant checks.

**Wallet Service** owns financial state: Wallet aggregate and Money value object. Money is always represented as `bigint` (BIGINT in PostgreSQL) — no floating point ever touches monetary values.

### 2. Async saga via RabbitMQ

Bet placement follows a two-phase saga:
1. Game Service creates a `PENDING` bet → publishes `bet.placed`
2. Wallet Service receives it → tries to debit → publishes `wallet.debit.success` or `wallet.debit.failed`
3. Game Service confirms (`ACTIVE`) or cancels the bet

Cashout credits are event-driven: `cashout.requested` → Wallet credits immediately.

### 3. Provably Fair algorithm

```
hash = HMAC-SHA256(serverSeed, publicSeed)
E = parseInt(hash.slice(0, 8), 16)  // 32-bit int from first 8 hex chars
if E % 100 === 0: return 1.00x       // house edge 1%
crashPoint = floor(99 / (1 - E / 2^32)) / 100
```

- `publicSeed` is revealed **before** each round starts (players see it)
- `serverSeed` is revealed **after** the round crashes
- Anyone can verify: `GET /games/rounds/:id/verify`

### 4. Real-time multiplier sync

The game engine runs as a singleton NestJS service. It emits:
- `round:betting` — new round, reveals publicSeed and betting deadline
- `round:started` — multiplier starting to climb
- `round:tick` (100ms) — current multiplier
- `round:crashed` — final crash point

Clients listen via socket.io; all game actions (bet/cashout) are REST calls.

### 5. Integer money everywhere

- PostgreSQL: `BIGINT` column for all cent amounts
- TypeScript: `bigint` type
- JSON transport: serialized as `string` (JSON doesn't support bigint natively)
- TypeORM transforms: stored as string, read back as BigInt

## Running Tests

```bash
# Unit tests (no Docker required)
cd services/games && bun test tests/unit
cd services/wallets && bun test tests/unit

# E2E tests (requires docker:up)
cd services/games && bun test tests/e2e
cd services/wallets && bun test tests/e2e
```

## Project Structure

```
fullstack-challenge/
├── services/
│   ├── games/                    # Game Service (NestJS)
│   │   └── src/
│   │       ├── domain/           # Round, Bet, ProvablyFair
│   │       ├── application/      # Use cases, queries
│   │       ├── infrastructure/   # TypeORM, RabbitMQ, GameEngine
│   │       └── presentation/     # REST controllers, Socket.io gateway
│   └── wallets/                  # Wallet Service (NestJS)
│       └── src/
│           ├── domain/           # Wallet, Money value object
│           ├── application/      # CreateWallet, Debit, Credit
│           ├── infrastructure/   # TypeORM, RabbitMQ consumer
│           └── presentation/     # REST controller
├── frontend/                     # React + Vite
│   └── src/
│       ├── components/           # CrashGraph, BetControls, LiveBets...
│       ├── hooks/                # useGameSocket, useWallet, useGame
│       ├── pages/                # LoginPage, GamePage
│       ├── services/             # API client
│       └── stores/               # Zustand game state
├── docker/
│   ├── kong/kong.yml             # Declarative API Gateway config
│   ├── keycloak/realm-export.json # Auto-imported realm + test users
│   └── postgres/init-databases.sh
└── docker-compose.yml
```

## Trade-offs

- **`synchronize: true`** in TypeORM — auto-creates tables on startup. Acceptable for a challenge; in production, use explicit migrations.
- **In-process game engine** — the round scheduler runs inside the NestJS process. A production system would use a distributed scheduler (Bull, cron jobs, or a separate process) for resilience.
- **No outbox pattern** — RabbitMQ publishes are not wrapped in a database transaction. An outbox/inbox pattern would guarantee at-least-once delivery. Implemented as a bonus in a production scenario.
