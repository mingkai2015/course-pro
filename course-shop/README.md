<div align="center">

# course-shop

**Course enrollment platform with Stripe wallet and RS256 JWT**

[![Java](https://img.shields.io/badge/Java-17-orange?logo=openjdk&logoColor=white)](backend/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.2-brightgreen?logo=springboot&logoColor=white)](backend/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](frontend/)
[![Stripe](https://img.shields.io/badge/Stripe-wallet_checkout-635BFF?logo=stripe&logoColor=white)](backend/)
[![License](https://img.shields.io/badge/License-BSD_3--Clause-blue)](../LICENSE)

Monorepo: [../README.md](../README.md)

</div>

---

Handles the full commerce lifecycle: catalog browsing, Stripe wallet top-up, wallet checkout, enrollment, instructor scheduling, and student leave. Issues RS256 JWTs at `/api/auth/jwks` — verified by **course-helper** to authenticate private API calls during AI conversations.

## Highlights

- Stripe Checkout wallet top-up with idempotent webhook handling
- `preview → orders` purchase flow with `request_id` deduplication
- RS256 JWT authentication; JWKS endpoint consumed by course-helper
- Async document indexing via Outbox — uploads trigger automatic Qdrant vectorization
- Resilience4j circuit breaker on course-helper HTTP calls
- Flyway-managed schema migrations
- Full Swagger UI at `/swagger-ui.html`

---

## Prerequisites

- Java 17+, Node.js 18+, Docker
- Stripe account (test keys are fine for local dev)

## Local setup

```bash
cp .env.example .env        # fill in JWT_SECRET, DB_PASSWORD, Stripe keys

# option A — docker compose (recommended)
docker compose up -d

# option B — bare metal
cd backend  && mvn spring-boot:run
cd frontend && npm install && npm run dev
# or: ./scripts/local.sh
```

Key `.env` variables:

| Variable | Notes |
|----------|-------|
| `JWT_SECRET` | RS256 signing secret; shared with course-helper |
| `DB_PASSWORD` | PostgreSQL password |
| `STRIPE_SECRET_KEY` | `sk_test_…` for local dev |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` from Stripe dashboard or CLI |
| `FRONTEND_URL` | Stripe Checkout redirect (default `http://localhost:5173`) |

Swagger UI: `http://localhost:8081/swagger-ui.html`

---

## Checkout flow

```mermaid
sequenceDiagram
  autonumber
  participant U as User
  participant F as Frontend
  participant S as shop
  participant D as PostgreSQL
  participant X as Stripe

  U->>F: Sign up / login
  F->>S: /api/auth
  S->>D: create user · wallet
  S-->>F: JWT
  F->>S: Top up
  S->>X: Checkout session
  U->>X: Pay
  X->>S: Webhook → credit wallet
  F->>S: preview → orders
  S->>D: debit wallet · enroll
```

---

## Deploy

```mermaid
flowchart TB
  subgraph DC["docker compose"]
    subgraph NG["Nginx SPA"]
      PS["public-site :5173→80"]
      AD["admin :8080→80"]
      WG["widget :3001→80"]
    end
    CS["course-shop :8081"]
    CH["course-helper :8000"]
    PG[("postgres :5432")]
    QD[("qdrant :6333")]
  end

  B[Browser] --> PS & AD & WG
  B -->|/api| CS
  B -->|helper API| CH
  CS <-->|Outbox · JWKS| CH
  CS --> PG
  CH --> PG & QD
  ST[Stripe] -.->|webhook| CS
```

<details>
<summary>Production checklist</summary>

- DNS → EIP; open SSH and app ports
- Secrets in root `.env` (never commit)
- Stripe webhook endpoint → `:8081`
- `APP_CORS_ALLOWED_ORIGINS` must include all frontend origins
- Optional: host Nginx/Caddy on port 443 as reverse proxy

</details>

---

## Stack

| Layer | Stack |
|-------|-------|
| Backend | Java 17 · Spring Boot 3.2 · PostgreSQL · Flyway · Stripe · springdoc · Resilience4j |
| Frontend | React 19 · Vite 6 · Ant Design 5 · TanStack Query · Zustand · React Router 7 |

```
course-shop/
├── backend/
├── frontend/
└── scripts/local.sh
```

---

## License

[BSD 3-Clause](../LICENSE)
