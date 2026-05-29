# 🎮 Crash Game — Distributed Real-Time Betting Platform

<div align="center">

![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Bun](https://img.shields.io/badge/Bun-Latest-000000?style=for-the-badge&logo=bun&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-4-FF6600?style=for-the-badge&logo=rabbitmq&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

A production-oriented real-time multiplayer crash betting platform built with a distributed microservices architecture, event-driven communication, provably fair mechanics, and real-time WebSocket synchronization.

</div>

---

# ✨ Highlights

- ⚡ Real-time crash game engine running with synchronized multiplier updates
- 🧠 Domain-Driven Design (DDD) with explicit bounded contexts
- 📨 Event-driven architecture using RabbitMQ
- 🔐 Keycloak authentication with OIDC + PKCE
- 🎯 Provably fair crash algorithm with server/public seed verification
- 💰 Precision-safe monetary handling using `bigint`
- 🔄 Saga-based asynchronous bet lifecycle
- 🌐 API Gateway with Kong
- 📡 WebSocket multiplayer synchronization using Socket.IO
- 🧪 Unit and E2E test structure
- 🐳 Fully containerized development environment
- 🚀 Monorepo powered by Bun workspaces

---

# 🏗️ System Architecture

```mermaid
flowchart LR
    Client[React Frontend]

    Gateway[Kong API Gateway]

    Games[Games Service]
    Wallets[Wallets Service]

    RabbitMQ[(RabbitMQ)]
    Postgres[(PostgreSQL)]
    Keycloak[Keycloak]

    Client --> Gateway
    Client -->|WebSocket| Games

    Gateway --> Games
    Gateway --> Wallets

    Games <--> RabbitMQ
    Wallets <--> RabbitMQ

    Games --> Postgres
    Wallets --> Postgres

    Client --> Keycloak
```

---

# 🧩 Architecture Overview

## Games Service

Responsible for:

- Round lifecycle orchestration
- Multiplier generation
- Crash point calculation
- Bet management
- WebSocket synchronization
- Provably fair verification
- Round history
- Cashout flow

### Main Concepts

- `Round` aggregate
- `Bet` entity
- `CrashPoint` value object
- `ProvablyFair` domain service
- `GameEngineService`

---

## Wallets Service

Responsible for:

- Wallet balances
- Debit/Credit operations
- Transaction consistency
- Financial integrity
- Event consumption

### Main Concepts

- `Wallet` aggregate
- `Money` value object
- Transaction processing
- Balance reconciliation

---

## Event-Driven Communication

Services communicate asynchronously through RabbitMQ.

### Main Events

| Event | Publisher | Consumer |
|---|---|---|
| `bet.placed` | Games | Wallets |
| `wallet.debit.success` | Wallets | Games |
| `wallet.debit.failed` | Wallets | Games |
| `cashout.requested` | Games | Wallets |
| `wallet.credit.success` | Wallets | Games |

---

# 🎯 Provably Fair System

The platform implements a provably fair mechanism allowing players to independently verify crash results.

## Algorithm

```text
hash = HMAC-SHA256(serverSeed, publicSeed)
E = parseInt(hash.slice(0, 8), 16)

if E % 100 === 0:
  return 1.00x

crashPoint = floor(99 / (1 - E / 2^32)) / 100
```

## Fairness Flow

1. Public seed is revealed before the round starts
2. Server seed remains secret during the game
3. After the crash, the server seed becomes public
4. Players can reproduce the calculation locally

---

# ⚙️ Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Bun |
| Backend | NestJS 11 |
| Frontend | React 19 + Vite 6 |
| Language | TypeScript |
| Database | PostgreSQL 18 |
| ORM | TypeORM |
| Messaging | RabbitMQ 4 |
| Authentication | Keycloak |
| API Gateway | Kong |
| State Management | Zustand |
| Data Fetching | TanStack Query |
| Styling | Tailwind CSS v4 |
| Real-Time | Socket.IO |
| Testing | Bun Test Runner |
| Containerization | Docker Compose |
| Linting | Biome |

---

# 📁 Project Structure

```text
crash-game/
├── frontend/
│   ├── src/
│   └── Dockerfile
│
├── services/
│   ├── games/
│   │   ├── src/
│   │   │   ├── domain/
│   │   │   ├── application/
│   │   │   ├── infrastructure/
│   │   │   └── presentation/
│   │   └── tests/
│   │
│   └── wallets/
│       ├── src/
│       │   ├── domain/
│       │   ├── application/
│       │   ├── infrastructure/
│       │   └── presentation/
│       └── tests/
│
├── docker/
│   ├── keycloak/
│   ├── kong/
│   └── postgres/
│
├── packages/
├── docker-compose.yml
└── package.json
```

---

# 🚀 Quick Start

## Prerequisites

- Bun
- Docker
- Docker Compose

## 1. Clone Repository

```bash
git clone https://github.com/brgarcias/crash-game.git
cd crash-game
```

## 2. Install Dependencies

```bash
bun install
```

## 3. Start Infrastructure

```bash
bun run docker:up
```

Wait approximately 30 seconds for all services to become healthy.

---

# 🌐 Available Services

| Service | URL |
|---|---|
| Frontend | <http://localhost:3000> |
| Games API | <http://localhost:8000/games> |
| Wallets API | <http://localhost:8000/wallets> |
| Games Swagger | <http://localhost:4001/docs> |
| Wallets Swagger | <http://localhost:4002/docs> |
| RabbitMQ Dashboard | <http://localhost:15672> |
| Konga | <http://localhost:1337> |
| Keycloak | <http://localhost:8080> |

## Default Credentials

```text
Username: player
Password: player123
```

Alternative:

```text
Username: player2
Password: player123
```

---

# 🔐 Authentication

Authentication is handled through Keycloak using:

- OpenID Connect (OIDC)
- PKCE flow
- JWT access tokens
- Role-based access

Frontend authentication flow:

```text
Frontend → Keycloak → JWT → Kong → Services
```

---

# 📡 Real-Time Multiplayer Flow

The game engine broadcasts updates every 100ms through Socket.IO.

## WebSocket Events

| Event | Description |
|---|---|
| `round:betting` | Betting phase started |
| `round:started` | Round multiplier started |
| `round:tick` | Multiplier update |
| `round:crashed` | Round finished |
| `bet:placed` | Bet confirmed |
| `cashout:success` | Cashout processed |

---

# 💰 Money Handling Strategy

The system avoids floating point precision issues entirely.

## Design Decisions

- PostgreSQL uses `BIGINT`
- TypeScript uses `bigint`
- JSON serialization converts values to string
- No floating point arithmetic for money operations

Example:

```ts
const balance = 150000n; // $1,500.00
```

---

# 🔄 Bet Lifecycle

```mermaid
sequenceDiagram
    participant Client
    participant Games
    participant RabbitMQ
    participant Wallets

    Client->>Games: Place Bet
    Games->>RabbitMQ: bet.placed
    RabbitMQ->>Wallets: bet.placed

    Wallets->>Wallets: Debit Balance

    alt Success
        Wallets->>RabbitMQ: wallet.debit.success
        RabbitMQ->>Games: wallet.debit.success
        Games->>Client: Bet Activated
    else Failure
        Wallets->>RabbitMQ: wallet.debit.failed
        RabbitMQ->>Games: wallet.debit.failed
        Games->>Client: Bet Cancelled
    end
```

---

# 🧪 Running Tests

## Unit Tests

```bash
cd services/games
bun test tests/unit

cd ../wallets
bun test tests/unit
```

## E2E Tests

Infrastructure must be running before executing E2E tests.

```bash
cd services/games
bun test tests/e2e

cd ../wallets
bun test tests/e2e
```

---

# 🐳 Docker Commands

## Start

```bash
bun run docker:up
```

## Stop

```bash
bun run docker:down
```

## Remove Volumes and Images

```bash
bun run docker:prune
```

## View Logs

```bash
bun run docker:logs
```

---

# 🧠 Engineering Decisions

## Why DDD?

DDD was chosen to:

- Encapsulate business rules
- Separate concerns clearly
- Preserve domain invariants
- Improve maintainability
- Support future scalability

---

## Why RabbitMQ?

RabbitMQ enables:

- Loose coupling between services
- Event-driven workflows
- Resilient asynchronous processing
- Saga orchestration
- Retry strategies

---

## Why Bun?

Bun was selected for:

- Fast startup time
- Extremely fast package management
- Native TypeScript support
- Efficient developer experience

---

# 🔮 Potential Improvements

Future enhancements that could evolve the platform further:

- Kubernetes deployment
- Distributed game engine scaling
- Redis caching layer
- Observability stack (Prometheus + Grafana)
- OpenTelemetry tracing
- CI/CD pipelines
- Rate limiting
- Fraud detection
- Leaderboards
- Match history analytics
- Multi-currency support
- RTP monitoring dashboards

---

# 📈 Scalability Considerations

The platform was designed with horizontal scalability in mind.

## Current Strengths

- Stateless services
- Event-driven communication
- Isolated bounded contexts
- Independent service deployment
- Gateway-based routing

## Future Scaling Paths

- Kubernetes orchestration
- Redis pub/sub for WebSocket scaling
- Read replicas
- Message partitioning
- CQRS read models

---

# 🛡️ Reliability Considerations

The project includes several reliability-focused decisions:

- Saga-based transactional consistency
- Explicit financial integrity boundaries
- Health checks for all containers
- Idempotent event handling patterns
- BigInt monetary precision
- Strict TypeScript configuration

---

# 📚 API Documentation

Swagger documentation is automatically generated.

| Service | Swagger URL |
|---|---|
| Games | <http://localhost:4001/docs> |
| Wallets | <http://localhost:4002/docs> |

---

# 🖼️ Screenshots

<div align="center">

Experience the platform interface, real-time gameplay synchronization, betting lifecycle, and multiplayer crash mechanics.

<br />

## 🔐 Authentication

<a href=".docs/images/login.png">
  <img
    src=".docs/images/login.png"
    alt="Keycloak Authentication"
    width="90%"
  />
</a>

<p>
  Secure authentication powered by Keycloak using OpenID Connect (OIDC), JWT tokens, and PKCE flow.
</p>

<br />
<br />

## 🎮 Real-Time Gameplay

<table>
<tr>
<td width="50%" align="center">

### Live Multiplier

<a href=".docs/images/gameplay.png">
  <img
    src=".docs/images/gameplay.png"
    alt="Gameplay Screen"
  />
</a>

<p>
  Real-time synchronized multiplier updates powered by WebSockets and Socket.IO.
</p>

</td>

<td width="50%" align="center">

### Betting Phase

<a href=".docs/images/betting.png">
  <img
    src=".docs/images/betting.png"
    alt="Betting Phase"
  />
</a>

<p>
  Players can place bets before the round starts while the game engine manages synchronization across all connected clients.
</p>

</td>
</tr>
</table>

<br />

## 💥 Crash Event

<a href=".docs/images/crash.png">
  <img
    src=".docs/images/crash.png"
    alt="Crash Moment"
    width="90%"
  />
</a>

<p>
  The crash event instantly finalizes active rounds and processes cashout outcomes through the distributed event-driven architecture.
</p>

<br />
<br />

## 📊 Swagger Documentation

<table>
<tr>
<td width="50%" align="center">

### Games Service API

<a href=".docs/images/swagger-games.png">
  <img
    src=".docs/images/swagger-games.png"
    alt="Games Swagger"
  />
</a>

</td>

<td width="50%" align="center">

### Wallets Service API

<a href=".docs/images/swagger-wallets.png">
  <img
    src=".docs/images/swagger-wallets.png"
    alt="Wallets Swagger"
  />
</a>

</td>
</tr>
</table>

<br />

## 📨 Infrastructure & Messaging

<table>
<tr>
<td width="50%" align="center">

### RabbitMQ Dashboard

<a href=".docs/images/rabbitmq.png">
  <img
    src=".docs/images/rabbitmq.png"
    alt="RabbitMQ Dashboard"
  />
</a>

</td>

<td width="50%" align="center">

### Konga

<a href=".docs/images/konga.png">
  <img
    src=".docs/images/konga.png"
    alt="Konga"
  />
</a>

</td>
</tr>
</table>

<br />

## 🏗️ System Architecture

<a href=".docs/images/architecture.png">
  <img
    src=".docs/images/architecture.png"
    alt="System Architecture"
    width="90%"
  />
</a>

<p>
  Distributed microservices architecture with event-driven communication, real-time synchronization, and scalable infrastructure components.
</p>

</div>

---

# 👨‍💻 Development

## Games Service

```bash
cd services/games
bun run dev
```

## Wallets Service

```bash
cd services/wallets
bun run dev
```

## Frontend

```bash
cd frontend
bun run dev
```

---

# 📄 Environment Variables

Each service contains its own `.env` configuration.

Main categories:

- Database connection
- RabbitMQ connection
- JWT validation
- Keycloak configuration
- WebSocket URLs
- Service ports

---

# 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Open a Pull Request

---

# 📜 License

This project was developed for technical and educational purposes.

---

# 👤 Author

Developed by Bruno Garcia.

- GitHub: <https://github.com/brgarcias>
- LinkedIn: <https://www.linkedin.com/in/bruno-garcia-9854b1161>

---

<div align="center">

Built with distributed systems principles, real-time communication, and modern TypeScript architecture.

</div>
