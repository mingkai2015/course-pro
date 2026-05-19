# CoursePro（course-pro）

面向教培机构的 **选课报名 + 智能咨询** 一体化方案：让家长与学生在线浏览课程、充值购课、管理学籍；让讲师处理课表点名与请假；让运营维护班期与知识库；用 AI 承接高频课程咨询，同时把订单、钱包等隐私数据留在业务系统内。

**建设目标：**

- **业务闭环**：目录 → 钱包/Stripe 支付 → 报名（Enrollment）→ 课表/点名/请假，减少分散表格与人工对账。
- **咨询降本**：基于机构文档的 RAG / 多智能体问答，覆盖课程推荐、费用与报名流程、校区与升学类 FAQ。
- **数据可控**：公开知识进向量库；交易与学籍仅走鉴权 API，不经公共语料。
- **可运维**：管理台统一配置；文档变更经 Outbox 异步索引，模块可独立扩展。

**仓库组成：** **course-shop**（交易与学籍）、**course-helper**（RAG 助手）、**admin**（运营台），根目录 [**docker-compose.yml**](docker-compose.yml) 编排。

| 子项目文档 | 说明 |
|------------|------|
| [course-shop/README.md](course-shop/README.md) | 购课/充值、API、部署、JWKS、CAD |
| [course-helper/README.md](course-helper/README.md) | 架构五视图、RAG、Agent、安全 |

---

## 系统架构

```mermaid
flowchart TB
  subgraph 客户端
    PS[商城 Web]
    AD[管理台]
    WG[助手 Widget]
  end

  subgraph course-shop
    SB[Spring Boot<br/>REST API · Outbox 调度]
    PG[(PostgreSQL<br/>outbox_event)]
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
  GW -.->|JWKS 验签 · /api/me 工具| SB
  SB -->|异步 HTTP 索引| GW
  ST[Stripe] -.->|webhook| SB
```

**数据边界：** 公开 FAQ / 课程介绍 → **Qdrant**；订单、钱包、学籍、请假 → **PostgreSQL（shop）**，不经向量库；助手查私有数据时带用户 JWT 调 shop API。

---

## 模块与端口

| 模块 | 路径 | 端口（compose / 本地） |
|------|------|------------------------|
| 商城 API | [course-shop/backend](course-shop/backend) | **8081** |
| 商城 Web | [course-shop/frontend](course-shop/frontend) | **5173**（compose） |
| 助手 API | [course-helper/backend](course-helper/backend) | **8000** |
| 助手 Widget | [course-helper/frontend](course-helper/frontend) | **3001**（compose）/ **5174**（`local_start.sh`） |
| 运营台 | [admin/](admin/) | **8080** |
| PostgreSQL | compose `postgres` | **5432**（`local.sh` 常用 **5433**） |
| Qdrant | compose `qdrant` | **6333** |

```text
course-pro/
├── course-shop/      # backend + frontend
├── course-helper/    # backend + frontend + local_start.sh
├── admin/
├── docker-compose.yml
├── .env.example
└── scripts/dev-all.sh
```

### 主要 API

| 前缀 | 服务 |
|------|------|
| `/api/auth` · `/api/catalog` · `/api/purchase` · `/api/wallet` | shop |
| `/api/me` · `/api/instructor` · `/api/admin` · `/api/assistant` | shop |
| `/api/chat` · `/api/index` · `/api/health` | helper |
| `/api/auth/jwks` | shop 签发 JWT（RS256），helper 拉取验签 |

---

## 业务能力

| 场景 | 模块 | 要点 |
|------|------|------|
| 注册登录 | shop | `/api/auth` → JWT |
| Stripe 充值 | shop | Checkout → Webhook 幂等入账 |
| 钱包购课 | shop | `preview` → `orders`（`request_id` 幂等）→ Enrollment |
| 学员请假 | shop | `/api/me/leaves` |
| 讲师课表/点名/审批 | shop | `/api/instructor` |
| AI 咨询 | helper | SSE、`/api/chat/stream`、Qdrant RAG |
| 查我的订单/钱包 | helper → shop | JWT 调 `/api/me/*` |
| 知识库索引 | shop → helper | 文档落库 + Outbox → HTTP 建/删向量（无 MQ） |
| 运营管理 | admin | 班期、用户、文档、对话 |

---

## 业务流程

### 交易（充值 · 购课）

```mermaid
sequenceDiagram
  participant U as 用户
  participant F as 前端
  participant S as shop
  participant X as Stripe

  U->>F: 登录
  F->>S: /api/auth
  S-->>F: JWT
  U->>F: 充值
  F->>S: Checkout
  X->>S: Webhook 入账
  U->>F: 购课
  F->>S: preview → orders
  S-->>F: Enrollment
```

### 咨询与索引

```mermaid
sequenceDiagram
  participant U as 用户
  participant H as helper
  participant Q as Qdrant
  participant S as shop

  U->>H: SSE 提问
  H->>Q: RAG（公开知识）
  opt 私有数据
    H->>S: JWT /api/me/*
  end
  H-->>U: 流式回答

  Note over S,H: 管理端上传文档
  S->>S: 写库 + outbox_event
  S->>H: OutboxWorker → index
  H->>Q: 向量
```

---

## 技术栈

| 层级 | 技术 | 依赖文件 |
|------|------|----------|
| **商城后端** | Java 17 · Spring Boot 3.2 · PostgreSQL · Flyway · Stripe · springdoc · Resilience4j | [pom.xml](course-shop/backend/pom.xml) |
| **商城前端** | React 19 · Vite 6 · Ant Design 5 · TanStack Query · Zustand · React Router 7 | [package.json](course-shop/frontend/package.json) |
| **助手后端** | Python 3.9+ · FastAPI · LangChain / LangGraph · langchain-qdrant · Qdrant | [requirements.txt](course-helper/backend/requirements.txt) |
| **助手前端** | React 18 · Vite 5 · Tailwind | [package.json](course-helper/frontend/package.json) |
| **管理台** | Umi · Ant Design | [admin/](admin/) |
| **数据与异步** | PostgreSQL · Qdrant · Outbox + `@Scheduled`（无 Redis / MQ） | — |

---

## 运行与部署

```bash
cp .env.example .env && ./scripts/dev-all.sh   # 本地；或 docker compose up -d
```

本地常用：**5173** 商城 · **8081** API · **8000** helper · **5174** widget（`local_start.sh`）。变量见 [`.env.example`](.env.example)；可选 `DEV_ALL_SKIP_DB` / `DEV_ALL_SKIP_HELPER`。Qdrant 就绪后在 `course-helper/backend` 执行 `python scripts/index_documents.py`。

容器与生产（Webhook、CORS、公网反代）→ [docker-compose.yml](docker-compose.yml)、[course-shop/README.md](course-shop/README.md)。

---

## License

[BSD 3-Clause](https://opensource.org/licenses/BSD-3-Clause)（伯克利协议）。详见 [LICENSE](LICENSE)。
