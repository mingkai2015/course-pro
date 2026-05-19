# Course-Shop

选课报名、**Stripe 充值**、**钱包购课**、**Enrollment**；对接 **course-helper**，**`/api/auth/jwks`** 对外提供验签公钥（RS256）。

## 能力

| 模块 | 说明 |
|------|------|
| 账户 / 目录 | `/api/auth`、`/api/catalog`、`/api/knowledge` |
| 钱包 / 下单 | Stripe Checkout → Webhook；`preview` / `orders`（`request_id` 幂等） |
| 端侧 | `/api/me`、`/api/assistant`、`/api/instructor`、`/api/admin` |
| 索引 | Outbox → **HelperClient** → course-helper |

默认币种 **CAD**。细节以 `backend/src/main/resources/application.yml` 为准。

## 业务流程

```mermaid
sequenceDiagram
  autonumber
  participant U as 用户
  participant F as 前端
  participant S as shop
  participant D as PG
  participant X as Stripe
  U->>F: 登录/注册
  F->>S: /api/auth
  S->>D: 用户·钱包
  S-->>F: JWT
  F->>S: 充值
  S->>X: Checkout
  U->>X: 支付
  X->>S: Webhook→入账
  F->>S: preview→orders
  S->>D: 幂等·扣款·报名
```

## 部署

与仓库根 [`docker-compose.yml`](../docker-compose.yml) 一致（`docker compose up -d`）。图中 **宿主机端口** 为 `ports` 左侧映射；子图 **Nginx** 为各前端服务镜像内 **nginx:alpine 托管构建产物**（实现同 [`admin/Dockerfile`](../admin/Dockerfile)）。**注意**：根 compose 里 **public-site**、**widget**、**course-helper** 均依赖各自目录下的 **Dockerfile**；**当前仓库里已有的** 仅为 [`admin/Dockerfile`](../admin/Dockerfile) 与 [`backend/Dockerfile`](backend/Dockerfile)。若要 **`docker compose build --no-cache` 全量构建**，还需在 **`course-shop/frontend`**、**`course-helper/backend`**、**`course-helper/frontend`** 补齐 Dockerfile（或只启动已有镜像对应的服务，其余用本地 **`npm run dev` / `uv run`** 调试）。

**公网**：DNS → **EIP**；安全组放行 **SSH 与下列业务端口**；密钥用仓库根 **`.env`**（勿提交）；Stripe Webhook 指向 **`:8081`**（`course-shop`）；**`APP_CORS_ALLOWED_ORIGINS`** 需覆盖三前端来源（compose 默认 `localhost:5173`、`8080`、`3001`）。**生产**可在 EC2 **再加** Nginx/Caddy **:443** 反代到各映射端口。

```mermaid
flowchart TB
  subgraph DC["docker compose"]
    subgraph NG["Nginx 容器（静态 SPA）"]
      PS["public-site<br/>5173→80"]
      AD["admin<br/>8080→80"]
      WG["widget<br/>3001→80"]
    end
    CS["course-shop<br/>Spring Boot 8081"]
    CH["course-helper<br/>FastAPI 8000"]
    PG[("postgres :5432")]
    QD[("qdrant :6333")]
  end

  B[浏览器] --> PS
  B --> AD
  B --> WG
  B -->|/api :8081| CS
  B -->|助手 API :8000| CH
  CS <-->|compose 内 HTTP Outbox JWKS| CH
  CS --> PG
  CH --> PG
  CH --> QD
  ST[Stripe] -.->|webhook :8081| CS
```

## 技术栈 · 路径 · 目录

- **后端**：Java 17 · Spring Boot 3.2.x · PostgreSQL · Flyway · Stripe · springdoc · Resilience4j  
- **前端**：React 19 · Vite 6 · Ant Design 5 · TanStack Query · Zustand · React Router 7  

**常用路径**：`/api/health`、`/api/v3/api-docs`、`/swagger-ui.html`、`/api/auth`、`/api/purchase/orders`、`/api/wallet`、`/api/me`、`/api/admin`。本地：`mvn spring-boot:run` / `npm run dev` 或 `./scripts/local.sh`。

```text
course-shop/
├── backend/          # API，默认 :8081
├── frontend/
├── scripts/local.sh
└── README.md
```

## Monorepo

与仓库根 **`docker-compose.yml`** 一体编排；更新可 **`git pull && docker compose up -d --build`**，注意迁移与数据卷。

## License

自行补充许可证。
