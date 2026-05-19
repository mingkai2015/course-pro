# course-shop

Course enrollment, **Stripe wallet top-up**, and **wallet checkout**. Issues RS256 JWTs (`/api/auth/jwks`) used by **course-helper** to verify user identity and call private shop APIs.

Monorepo: [../README.md](../README.md)

---

## Prerequisites

- Java 17+, Node.js 18+, Docker
- Stripe account (test keys are fine for local dev)

## Local setup

```bash
cp .env.example .env        # fill in JWT_SECRET, DB_PASSWORD, Stripe keys

# option A — docker compose (all services)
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

## Deploy (docker compose)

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

Production checklist: set DNS → EIP; open SSH and app ports; put secrets in root `.env` (do not commit); point Stripe webhook to `:8081`; set `APP_CORS_ALLOWED_ORIGINS` to all frontend origins.

---

## Stack

- **Backend:** Java 17 · Spring Boot 3.2 · PostgreSQL · Flyway · Stripe · springdoc · Resilience4j
- **Frontend:** React 19 · Vite 6 · Ant Design 5 · TanStack Query · Zustand · React Router 7

```
course-shop/
├── backend/
├── frontend/
└── scripts/local.sh
```

---

## License

[BSD 3-Clause](../LICENSE)
