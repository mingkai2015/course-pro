# CoursePro

Integrated **course enrollment + AI advisory** for training institutions: families browse and buy courses; instructors manage lessons and attendance; AI handles Q&A via RAG while orders, wallets, and enrollment stay on the business API.

| Module | Path | Port |
|--------|------|------|
| Shop API | [course-shop/backend](course-shop/backend) | **8081** |
| Shop Web | [course-shop/frontend](course-shop/frontend) | **5173** |
| Helper API | [course-helper/backend](course-helper/backend) | **8000** |
| Helper widget | [course-helper/frontend](course-helper/frontend) | **3001** (compose) · **5174** (local) |
| Admin | [admin/](admin/) | **8080** |
| PostgreSQL | compose `postgres` | **5432** · **5433** (local) |
| Qdrant | compose `qdrant` | **6333** |

Subdocs: [course-shop/README.md](course-shop/README.md) · [course-helper/README.md](course-helper/README.md) · [.env.example](.env.example)

---

## Architecture

```mermaid
flowchart TB
  subgraph Clients
    PS[Store Web]
    AD[Admin]
    WG[Assistant Widget]
  end

  subgraph course-shop
    SB[Spring Boot · REST · Outbox]
    PG[(PostgreSQL)]
    SB <--> PG
  end

  subgraph course-helper
    GW[FastAPI]
    RAG[LangGraph / RAG]
    QD[(Qdrant)]
  end

  PS & AD -->|REST + JWT| SB
  WG -->|SSE| GW
  GW --> RAG --> QD
  GW -.->|JWKS · /api/me tools| SB
  SB -->|async HTTP index| GW
  ST[Stripe] -.->|webhook| SB
```

**Data boundary:** public FAQ and course copy → **Qdrant**; orders, wallet, enrollment → **PostgreSQL (shop)**; helper calls shop with the end-user JWT for private data.

---

## Key flows

### Commerce

```mermaid
sequenceDiagram
  participant U as User
  participant F as Frontend
  participant S as shop
  participant X as Stripe

  U->>F: Login
  F->>S: /api/auth
  S-->>F: JWT
  U->>F: Top up
  F->>S: Checkout
  X->>S: Webhook → credit
  U->>F: Purchase
  F->>S: preview → orders
  S-->>F: Enrollment
```

### Chat & indexing

```mermaid
sequenceDiagram
  participant U as User
  participant H as helper
  participant Q as Qdrant
  participant S as shop

  U->>H: SSE question
  H->>Q: RAG
  opt private data
    H->>S: JWT /api/me/*
  end
  H-->>U: stream

  Note over S,H: Admin uploads doc
  S->>S: DB + outbox_event
  S->>H: OutboxWorker → index
  H->>Q: vectors
```

---

## Tech stack

| Layer | Stack |
|-------|-------|
| Shop backend | Java 17 · Spring Boot 3.2 · PostgreSQL · Flyway · Stripe · Resilience4j |
| Shop frontend | React 19 · Vite 6 · Ant Design 5 · TanStack Query · Zustand |
| Helper backend | Python 3.9+ · FastAPI · LangChain · LangGraph · Qdrant |
| Helper frontend | React 18 · Vite 5 · Tailwind |
| Admin | Umi · Ant Design |

---

## Getting started

**Prerequisites:** Java 17+, Node.js 18+, Python 3.9+, Docker

**Full monorepo:**

```bash
cp .env.example .env        # fill in Stripe keys, JWT secret, model API key
./scripts/dev-all.sh
```

`DEV_ALL_SKIP_DB=1` if Postgres is already running on 5433; `DEV_ALL_SKIP_HELPER=1` for shop only.

Local URLs: store **5173** · shop API **8081** · helper API **8000** · widget **5174**

**Helper only:**

```bash
cd course-helper
cp .env.example .env        # set MODEL_PROVIDER + API key
./local_start.sh --init     # first run: creates venv, pulls Qdrant
./local_start.sh
# index knowledge base
cd backend && python scripts/index_documents.py
```

**Production:** see [course-shop/README.md](course-shop/README.md) and [docker-compose.yml](docker-compose.yml).

---

## License

[BSD 3-Clause](LICENSE)
