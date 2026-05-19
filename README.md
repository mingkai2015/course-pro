<div align="center">

# CoursePro

**Full-stack course enrollment platform with an AI advisory assistant**  
Built for training institutions serving Chinese families in the Greater Toronto Area.

[![Java](https://img.shields.io/badge/Java-17-orange?logo=openjdk&logoColor=white)](course-shop/backend)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.2-brightgreen?logo=springboot&logoColor=white)](course-shop/backend)
[![Python](https://img.shields.io/badge/Python-3.9+-blue?logo=python&logoColor=white)](course-helper/backend)
[![FastAPI](https://img.shields.io/badge/FastAPI-latest-teal?logo=fastapi&logoColor=white)](course-helper/backend)
[![React](https://img.shields.io/badge/React-18%2F19-61DAFB?logo=react&logoColor=black)](course-shop/frontend)
[![License](https://img.shields.io/badge/License-BSD_3--Clause-blue)](LICENSE)

</div>

---

Families browse and purchase courses online; students track lessons and leave; instructors manage attendance; operators run the knowledge base and cohorts — all while an AI assistant handles high-volume Q&A through RAG, with access to real-time wallet, enrollment, and order data.

## What's inside

| Module | Description | Stack |
|--------|-------------|-------|
| [course-shop](course-shop/) | Commerce API — catalog, Stripe wallet, enrollment, JWT | Java 17 · Spring Boot 3.2 |
| [course-shop/frontend](course-shop/frontend) | Student-facing store web app | React 19 · Vite 6 · Ant Design 5 |
| [course-helper](course-helper/) | RAG + multi-agent AI assistant | Python · FastAPI · LangGraph |
| [course-helper/frontend](course-helper/frontend) | Embeddable chat widget | React 18 · Vite 5 · Tailwind |
| [admin](admin/) | Ops console — users, courses, docs, AI conversations | Umi · Ant Design Pro |

## Highlights

**Commerce**
- Stripe Checkout wallet top-up with idempotent webhook handling
- `preview → orders` purchase flow with `request_id` deduplication
- RS256 JWT issued by shop, verified by every service (`/api/auth/jwks`)
- Student leave, instructor attendance, cohort management

**AI assistant**
- LangGraph multi-agent routing: Course Advisor / Enrollment / General QA
- Multi-query RAG with Reciprocal Rank Fusion (RRF k=60, top-6 results)
- SSE streaming with semantic cache, simple-query fast path, and input/output guards
- Live private data: agent calls `/api/me/*` with the user's own JWT during the conversation
- Async knowledge indexing via Outbox — no manual reindex needed after uploads

**Operations**
- Single admin console covers both services
- Document upload triggers automatic vector indexing into Qdrant
- Conversation audit with full LangGraph trace inspection
- LangSmith tracing (optional)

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

**Data boundary:** public FAQ and course copy live in Qdrant. Orders, wallets, enrollment, and leave records live in PostgreSQL (shop). The assistant calls shop APIs with the end-user's JWT to surface private data inside the conversation.

---

## Key flows

<details>
<summary>Commerce — wallet top-up and enrollment</summary>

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
  X->>S: Webhook → credit wallet
  U->>F: Purchase
  F->>S: preview → orders
  S-->>F: Enrollment confirmed
```

</details>

<details>
<summary>Chat — RAG query + async knowledge indexing</summary>

```mermaid
sequenceDiagram
  participant U as User
  participant H as helper
  participant Q as Qdrant
  participant S as shop

  U->>H: SSE question
  H->>Q: multi-query RAG + RRF
  opt private data requested
    H->>S: JWT → /api/me/*
  end
  H-->>U: stream response

  Note over S,H: Admin uploads a document
  S->>S: persist + outbox_event
  S->>H: OutboxWorker → POST /api/admin/index/file
  H->>Q: chunk + embed + upsert vectors
```

</details>

---

## Ports

| Service | Compose | Local |
|---------|---------|-------|
| Store web | 5173 | 5173 |
| Shop API | 8081 | 8081 |
| Helper API | 8000 | 8000 |
| Widget | 3001 | 5174 |
| Admin | 8080 | 8080 |
| PostgreSQL | 5432 | 5433 |
| Qdrant | 6333 | 6333 |

---

## Getting started

**Prerequisites:** Java 17+, Node.js 18+, Python 3.9+, Docker

### Full monorepo

```bash
cp .env.example .env        # add Stripe keys, JWT secret, LLM API key
./scripts/dev-all.sh
```

| Flag | Effect |
|------|--------|
| `DEV_ALL_SKIP_DB=1` | Skip Postgres (already running on 5433) |
| `DEV_ALL_SKIP_HELPER=1` | Shop + admin only, no AI |

### AI assistant only

```bash
cd course-helper
cp .env.example .env        # set MODEL_PROVIDER and the matching API key
./local_start.sh --init     # first run: creates venv, starts Qdrant
./local_start.sh

# index the knowledge base under course-helper/docs/
cd backend && python scripts/index_documents.py
```

Supports **Anthropic Claude**, **OpenAI**, and **Ollama** — set `MODEL_PROVIDER` in `.env`. Embedding defaults to local BGE-small-zh-v1.5 (no API key needed).

### Production

```bash
cp .env.example .env        # fill all production values
docker compose up -d --build
```

See [course-shop/README.md](course-shop/README.md) for Stripe webhook setup and CORS configuration.

---

## Subdocs

- [course-shop/README.md](course-shop/README.md) — checkout flow, REST API, deploy checklist
- [course-helper/README.md](course-helper/README.md) — RAG pipeline, agent routing, security, API reference
- [.env.example](.env.example) — all environment variables

## License

[BSD 3-Clause](LICENSE)
