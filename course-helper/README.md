# Education AI Assistant — 系统架构文档

> 基于 RAG + Multi-Agent 的教育机构智能客服系统，服务于大多伦多地区华人家庭。

---

## 目录

- [项目概览](#项目概览)
- [架构五视图](#架构五视图)
  - [场景视图](#1-场景视图-scenarios)
  - [逻辑视图](#2-逻辑视图-logical)
  - [开发视图](#3-开发视图-development)
  - [过程视图](#4-过程视图-process)
  - [物理视图](#5-物理视图-physical)
- [数据流全貌](#数据流全貌)
- [RAG 管线详解](#rag-管线详解)
- [安全体系](#安全体系)
- [API 一览](#api-一览)
- [技术栈](#技术栈)

---

## 项目概览

```mermaid
mindmap
  root((Education AI<br/>Assistant))
    课程咨询
      课程推荐
      课程对比
      学习规划
      竞赛指导
    报名缴费
      报名流程
      费用查询
      优惠政策
      退费规则
    校区服务
      地址交通
      营业时间
      设施介绍
    安省教育
      OSSD 毕业要求
      高中选课
      大学申请
    管理后台
      文档管理
      对话记录
      运营统计
```

---

## 架构五视图

基于 Philippe Kruchten 的 **4+1 架构视图模型**。

### 1. 场景视图 (Scenarios)

描述系统核心用例，驱动其余四个视图。

```mermaid
graph LR
    subgraph 用户角色
        Parent[👨‍👩‍👧 家长]
        Admin[🔧 管理员]
        Widget[🌐 嵌入网站访客]
    end

    subgraph 核心场景
        UC1[咨询课程与推荐]
        UC2[查询费用与优惠]
        UC3[了解报名流程]
        UC4[查询校区信息]
        UC5[安省教育咨询]
        UC6[管理知识库文档]
        UC7[查看对话记录与统计]
        UC8[通过嵌入式组件咨询]
    end

    Parent --> UC1 & UC2 & UC3 & UC4 & UC5
    Admin --> UC6 & UC7
    Widget --> UC8
```

### 2. 逻辑视图 (Logical)

系统自上而下分 8 层，请求单向流过每一层，无回流。

```mermaid
graph TB
    FE["① Frontend / Widget"]
    GW["② API Gateway — FastAPI · JWT Auth · Rate Limit"]
    IG["③ Input Guard — 注入检测 · PII · 话题过滤"]
    SC{"④ Semantic Cache"}
    CL{"⑤ Complexity Classifier"}
    FAST["Fast Path — 直接检索"]
    SV["⑥ Supervisor — 意图路由"]

    subgraph AGENTS ["⑥ 专家 Agent —— 同级并列 · 互不调用"]
        direction LR
        CA["Course Advisor<br/>──────────<br/>rag_search<br/>course_compare<br/>course_recommend<br/>fee_calculate"]
        EN["Enrollment Agent<br/>──────────<br/>rag_search<br/>fee_calculate"]
        GQ["General QA<br/>──────────<br/>rag_search"]
    end

    TOOLS["⑦ Agent Tools — 详见下方 rag_search 子图"]
    VS[("Qdrant 向量库")]
    DB[("PostgreSQL 业务数据（可与 course-shop 共享库）")]
    GEN["⑧ Generator — LLM 答案生成"]
    OG["Output Guard — 泄露检测 · 脱敏"]
    RES(["响应返回 + 回填缓存"])

    FE --> GW --> IG --> SC
    SC -->|命中| RES
    SC -->|未命中| CL
    CL -->|简单 / 问候| FAST
    CL -->|复杂| SV
    SV --> CA & EN & GQ
    CA & EN & GQ --> TOOLS
    TOOLS --> VS
    FAST --> VS
    VS --> GEN --> OG --> RES
    GW -.->|业务数据| DB
```

#### rag_search 工具内部流程

三个 Agent 都持有 `rag_search`，它是唯一启用 Multi-Query + RRF 的工具；其他三个工具（`course_compare`、`course_recommend`、`fee_calculate`）直接调用 `similarity_search`。

```mermaid
graph LR
    Q["用户查询"] --> MQ["Multi-Query 改写<br/>1 → 4 条查询"]
    MQ --> S1["similarity_search ①"]
    MQ --> S2["similarity_search ②"]
    MQ --> S3["similarity_search ③"]
    MQ --> S4["similarity_search ④"]
    S1 & S2 & S3 & S4 --> RRF["RRF 排名融合<br/>k=60 → Top-6"]
    RRF --> DOC["返回文档给 Agent"]
```

**Agent ↔ Tool 对应关系：**

| Agent | 可用工具 | 检索方式 |
|---|---|---|
| Course Advisor | `rag_search` · `course_compare` · `course_recommend` · `fee_calculate` | rag_search 走 MQ+RRF；其余直接检索 |
| Enrollment Agent | `rag_search` · `fee_calculate` | 同上 |
| General QA | `rag_search` | MQ+RRF |

### 3. 开发视图 (Development)

代码组织与模块依赖。

```mermaid
graph TB
    subgraph "frontend/"
        FApp["App.tsx<br/>路由入口"]
        FPages["pages/<br/>ChatPage · AdminLayout<br/>WidgetChat · LoginPage"]
        FHooks["hooks/<br/>useChat.ts"]
        FServices["services/<br/>api.ts"]
        FComponents["components/<br/>MessageBubble · Header"]
    end

    subgraph "backend/app/"
        BMain["main.py<br/>FastAPI 入口"]
        
        subgraph "api/"
            BRoutes["routes.py<br/>chat · index · health"]
            BAdmin["admin.py<br/>文档 · 对话 · 统计"]
            BWidget["widget.py"]
            BFeedback["feedback.py"]
        end
        
        subgraph "rag/"
            BChain["chain.py<br/>EducationRAGChain"]
            BGraph["graph.py<br/>LangGraph Multi-Agent"]
            BRouter["router.py<br/>IntentRouter"]
            BRetriever["retriever.py<br/>Retriever"]
            BReranker["reranker.py<br/>RRF"]
            BGenerator["generator.py<br/>Generator"]
            BTools["tools.py<br/>Agent Tools"]
            BPrompts["prompts.py<br/>Prompt Templates"]
        end
        
        subgraph "core/"
            BEmbed["embeddings.py<br/>EmbeddingModel"]
            BLLM["llm.py<br/>LanguageModel"]
            BVS["vector_store.py<br/>VectorStoreManager"]
        end
        
        subgraph "indexing/"
            BIndexer["indexer.py"]
            BLoader["loader.py"]
            BSplitter["splitter.py"]
        end
        
        subgraph "security/"
            BInputG["input_guard.py"]
            BOutputG["output_guard.py"]
            BGuard["guardrails.py"]
            BRate["rate_limiter.py"]
        end
    end

    FApp --> FPages --> FHooks --> FServices
    FServices -->|HTTP / SSE| BRoutes
    BMain --> BRoutes & BAdmin & BWidget & BFeedback
    BRoutes --> BChain
    BChain --> BGraph & BRouter & BRetriever & BGenerator
    BGraph --> BTools --> BVS
    BRetriever --> BVS & BReranker
    BGenerator --> BLLM
    BVS --> BEmbed
    BAdmin --> BIndexer --> BLoader & BSplitter
```

### 4. 过程视图 (Process)

运行时行为与并发模型。

```mermaid
sequenceDiagram
    actor U as 用户
    participant FE as Frontend
    participant API as FastAPI
    participant RL as RateLimiter
    participant IG as InputGuard
    participant SC as SemanticCache
    participant SV as Supervisor
    participant AG as Agent ReAct
    participant VS as Qdrant
    participant LLM as LLM Claude/GPT
    participant OG as OutputGuard

    U->>FE: 输入问题
    FE->>API: POST /api/chat/stream SSE
    API->>RL: 频率检查
    RL-->>API: 通过

    API->>IG: scan_input + check_topic_boundary
    alt 注入 / 违规 / 话题越界
        IG-->>API: blocked
        API-->>FE: 拒绝回复
    end
    IG-->>API: safe

    Note over API,SC: chain.astream() 入口
    API->>SC: cache.get(question)
    alt 命中 相似度 ≥ 0.92
        SC-->>API: cached answer
        API-->>FE: yield cached answer
        FE-->>U: 直接显示缓存回答
    end
    SC-->>API: 未命中

    API->>API: classify_complexity()
    alt 简单问题 / 问候
        API->>VS: similarity_search(k=3~6)
        VS-->>API: documents
        API->>LLM: generator.astream() 快速通道
        loop 流式输出
            LLM-->>FE: SSE token
        end
    else 复杂问题
        API->>SV: supervisor_node()
        SV->>LLM: RouteDecision
        LLM-->>SV: course_advisor
        SV->>AG: invoke agent

        loop ReAct 循环 max 10
            AG->>LLM: think + select tool
            LLM-->>AG: tool_call rag_search
            AG->>VS: similarity_search()
            VS-->>AG: documents
            AG->>LLM: observation
        end
        loop 流式输出
            AG-->>FE: SSE token
        end
    end

    Note over API,OG: 所有 token 推送完毕后
    API->>OG: scan_output(full_answer)
    alt 泄露 / 敏感信息
        OG-->>API: redacted
        API-->>FE: SSE 追加安全提示
    end

    API->>SC: cache.put(question, answer)
    API-->>FE: SSE done event + run_id
    FE-->>U: 显示完成
    Note over API,LLM: 异步生成推荐追问
    API->>LLM: generate_suggestions()
    LLM-->>API: suggestions
    API-->>FE: SSE suggestions event
```

### 5. 物理视图 (Physical)

部署拓扑与基础设施。

```mermaid
graph TB
    subgraph "用户设备"
        Browser[🌐 浏览器]
        Embed[📱 嵌入式 Widget]
    end

    subgraph "AWS EC2 (t3.micro, ca-central-1)"
        subgraph "Docker Compose"
            subgraph "frontend 容器"
                Nginx[Nginx :80]
                React[React SPA<br/>静态文件]
            end
            subgraph "backend 容器"
                FastAPI[FastAPI :8000<br/>uvicorn]
            end
            subgraph "qdrant 容器"
                QdrantNode[Qdrant :6333]
                QdrantVol[(qdrant_data<br/>volume)]
            end
        end
        BackendVol[(backend_data<br/>volume)]
        DocsVol[/文档目录<br/>bind mount/]
    end

    subgraph "外部服务"
        Anthropic[Anthropic API<br/>Claude]
        OpenAI[OpenAI API<br/>GPT · Embedding]
        LangSmith[LangSmith<br/>Tracing]
    end

    Browser & Embed -->|HTTP :80| Nginx
    Nginx -->|proxy /api| FastAPI
    Nginx -->|静态资源| React
    FastAPI -->|HTTP :6333| QdrantNode
    QdrantNode --- QdrantVol
    FastAPI --- BackendVol & DocsVol
    FastAPI -->|HTTPS| Anthropic & OpenAI
    FastAPI -->|HTTPS| LangSmith

    style Nginx fill:#009639,color:#fff
    style FastAPI fill:#009485,color:#fff
    style QdrantNode fill:#f7d44c,color:#000
```

---

## 数据流全貌

从文档入库到用户问答的端到端数据流。

```mermaid
graph LR
    subgraph "① 文档索引流 (Offline)"
        D1[/Markdown · PDF · DOCX/] -->|loader.py| D2[原始文档]
        D2 -->|路径解析| D3[元数据提取<br/>doc_type · grade · campus]
        D3 -->|splitter.py| D4{分块策略}
        D4 -->|FAQ 文档| D5[按 Q&A 对切分]
        D4 -->|Markdown| D6[按标题层级切分<br/>+ 递归字符切分]
        D4 -->|其他| D7[递归字符切分<br/>800 / 150 overlap]
        D5 & D6 & D7 --> D8[小块合并<br/>< 80 → 合并至 800]
        D8 -->|BGE-small-zh| D9[Embedding 向量化]
        D9 --> D10[(Qdrant<br/>education_kb)]
        D8 --> D11[(PostgreSQL<br/>document_chunks)]
    end
```

```mermaid
graph LR
    subgraph "② 问答数据流 (Online)"
        Q1[用户问题] --> Q2{安全检查}
        Q2 -->|拦截| Q2X[拒绝回复]
        Q2 -->|通过| Q3{语义缓存<br/>cache.get}
        Q3 -->|命中 ≥ 0.92| Q3X[返回缓存]
        Q3 -->|未命中| Q4{复杂度判断}

        Q4 -->|简单/问候| Q5[直接检索<br/>similarity_search]
        Q4 -->|复杂| Q6[Supervisor 路由]

        Q6 --> Q7[专家 Agent<br/>ReAct 循环]
        Q7 --> Q8["Agent 调用 Tools<br/>rag_search → similarity_search<br/>fee_calculate · course_compare"]
        Q8 --> Q9["Agent 自主推理<br/>组织检索结果"]

        Q5 --> Q10[Prompt 组装<br/>文档 + 历史 + 系统提示]
        Q9 --> Q11[LLM 流式生成]
        Q10 --> Q11
        Q11 --> Q12{输出检查<br/>token 推完后}
        Q12 -->|脱敏| Q12X[追加安全提示]
        Q12 -->|安全| Q13[cache.put<br/>回填缓存]
        Q13 --> Q14[持久化对话<br/>PostgreSQL]
    end
```

```mermaid
graph LR
    subgraph "③ 管理数据流 (Admin)"
        A1[管理员] -->|JWT 登录| A2[Admin API]
        A2 --> A3[上传文档]
        A3 --> A4[存储到文档目录]
        A4 --> A5[触发索引]
        A5 --> A6[更新 Qdrant + PostgreSQL]
        
        A2 --> A7[查看对话]
        A7 --> A8[读取 PostgreSQL<br/>conversations · messages]
        
        A2 --> A9[运营统计]
        A9 --> A10[聚合查询<br/>对话量 · 文档数 · 意图分布]
    end
```

---

## RAG 管线详解

### Multi-Agent 架构

```mermaid
stateDiagram-v2
    [*] --> Supervisor: 用户消息
    
    Supervisor --> CourseAdvisor: 课程相关
    Supervisor --> Enrollment: 报名/费用
    Supervisor --> GeneralQA: 校区/通用
    
    state CourseAdvisor {
        [*] --> Think1: ReAct 推理
        Think1 --> Tool1: 调用工具
        Tool1 --> Think1: 观察结果
        Think1 --> Answer1: 生成回答
        --
        note left of Tool1
            rag_search
            course_recommend
            course_compare
            fee_calculate
        end note
    }
    
    state Enrollment {
        [*] --> Think2: ReAct 推理
        Think2 --> Tool2: 调用工具
        Tool2 --> Think2: 观察结果
        Think2 --> Answer2: 生成回答
        --
        note left of Tool2
            rag_search
            fee_calculate
        end note
    }
    
    state GeneralQA {
        [*] --> Think3: ReAct 推理
        Think3 --> Tool3: 调用工具
        Tool3 --> Think3: 观察结果
        Think3 --> Answer3: 生成回答
        --
        note left of Tool3
            rag_search
        end note
    }

    CourseAdvisor --> [*]
    Enrollment --> [*]
    GeneralQA --> [*]
```

### 检索策略对比

```mermaid
graph TB
    subgraph "Multi-Query 策略 (复杂问题)"
        MQ1[原始问题] --> MQ2[LLM 改写 × 3]
        MQ2 --> MQ3a[查询 A → Top-6]
        MQ2 --> MQ3b[查询 B → Top-6]
        MQ2 --> MQ3c[查询 C → Top-6]
        MQ3a & MQ3b & MQ3c --> MQ4[RRF 倒数排名融合<br/>k=60]
        MQ4 --> MQ5[去重 → Top-6]
    end

    subgraph "直接检索 (简单问题)"
        DR1[原始问题] --> DR2[similarity_search<br/>Top-6, threshold ≥ 0.65]
    end

    subgraph "Metadata 过滤 (Legacy)"
        MF1[意图分类] --> MF2[添加 doc_type 过滤]
        MF2 --> MF3[similarity_search<br/>带 where 条件]
    end
```

### 文档分块策略

```mermaid
graph TB
    DOC[原始文档] --> DET{文档类型检测}
    
    DET -->|包含 Q:/问: 标记| FAQ[FAQ 分块器<br/>按问答对切分]
    DET -->|.md 文件| MD[Markdown 分块器]
    DET -->|其他| RC[递归字符分块器]
    
    MD --> MD1[按标题层级拆分<br/>H1 → H2 → H3]
    MD1 --> MD2[RecursiveCharacter<br/>800 chars / 150 overlap]
    
    RC --> RC1[RecursiveCharacter<br/>800 chars / 150 overlap]
    
    FAQ & MD2 & RC1 --> MERGE[小块合并<br/>< 80 chars → 合并至 800]
    MERGE --> META[附加元数据<br/>header_path · chunk_type<br/>doc_type · category]
    META --> OUT[输出 Chunks]
```

---

## 安全体系

```mermaid
graph TB
    subgraph "输入安全 (3 层)"
        I1[Layer 1 — 注入检测<br/>40+ 正则模式<br/>中英文 prompt injection] --> I2[Layer 2 — 毒性检测<br/>中英文敏感词库]
        I2 --> I3[Layer 3 — PII 识别<br/>手机 · 邮箱 · SIN · 健康卡]
    end

    subgraph "话题边界 (9 类)"
        T1[政治] & T2[宗教] & T3[医疗]
        T4[法律] & T5[投资理财] & T6[竞品比较]
        T7[违法] & T8[不当内容] & T9[身份冒充]
    end

    subgraph "输出安全 (2 层)"
        O1[Layer 1 — 系统提示泄露<br/>指纹 + 模式匹配] --> O2[Layer 2 — 敏感信息脱敏<br/>API Key · 密码 → 已隐藏]
    end

    subgraph "基础防护"
        R1[Rate Limiting<br/>chat 10/min · stream 15/min<br/>login 5/min · global 60/min]
        R2[消息长度限制 2000 字]
        R3[会话消息上限 50 条]
        R4[Agent 递归上限 10 次]
    end

    INPUT[用户输入] --> I1
    I3 --> T1
    T9 -->|通过| CORE[RAG 核心]
    CORE --> O1
    O3 --> OUTPUT[安全输出]
    R1 & R2 & R3 & R4 -.->|全局约束| CORE
```

---

## API 一览

### 用户端

| 方法 | 路径 | 说明 | 限流 |
|------|------|------|------|
| `GET` | `/api/health` | 健康检查 + 文档数 | — |
| `POST` | `/api/chat` | 同步问答 | 10/min |
| `POST` | `/api/chat/stream` | SSE 流式问答 | 15/min |
| `POST` | `/api/index` | 触发文档索引 | — |
| `POST` | `/api/feedback` | 提交回答反馈 → LangSmith | — |
| `GET` | `/api/widget/config` | Widget 配置 | — |

### 管理端 (需 JWT)

| 方法 | 路径 | 说明 |
|------|------|------|
| `POST` | `/api/admin/login` | 管理员登录 (5/min) |
| `GET` | `/api/admin/stats` | 运营统计 |
| `GET` | `/api/admin/documents` | 文档列表 |
| `POST` | `/api/admin/documents/upload` | 上传文档 |
| `DELETE` | `/api/admin/documents/:id` | 删除文档 |
| `POST` | `/api/admin/documents/reindex` | 全量重新索引 |
| `POST` | `/api/admin/documents/reindex-selected` | 选择性重新索引 |
| `GET` | `/api/admin/conversations` | 对话列表 (分页) |
| `GET` | `/api/admin/conversations/:id` | 对话详情 |
| `GET` | `/api/admin/conversations/:id/traces` | 对话追踪链路 |

---

## 技术栈

```mermaid
block-beta
    columns 4
    
    block:frontend:1
        columns 1
        FTitle["🖥️ Frontend"]
        F1["React 18"]
        F2["TypeScript"]
        F3["Vite 5"]
        F4["Tailwind CSS"]
    end
    
    block:backend:1
        columns 1
        BTitle["⚙️ Backend"]
        B1["FastAPI"]
        B2["LangChain"]
        B3["LangGraph"]
        B4["Pydantic"]
    end
    
    block:ai:1
        columns 1
        ATitle["🧠 AI"]
        A1["Claude Sonnet"]
        A2["GPT-4o-mini"]
        A3["BGE-small-zh"]
        A4["Qdrant"]
    end
    
    block:infra:1
        columns 1
        ITitle["🏗️ Infra"]
        I1["Docker Compose"]
        I2["AWS EC2"]
        I3["PostgreSQL"]
        I4["LangSmith"]
    end
```

### 数据存储

| 存储 | 用途 | 数据 |
|------|------|------|
| **Qdrant** | 向量检索 | 文档 chunks + embeddings |
| **PostgreSQL** | 业务数据 | 用户、对话、文档、追踪（`DATABASE_URL`，可与 course-shop 同库） |
| **内存** | 会话缓存 | 最近 500 会话 × 50 消息，TTL 2h |
| **内存** | 语义缓存 | 最近 200 问答对，TTL 1h，阈值 0.92 |
| **文件系统** | 原始文档 | MD / PDF / DOCX 知识库文件 |

### 数据库 ER 图

```mermaid
erDiagram
    admin_users {
        int id PK
        string username UK
        string hashed_password
        datetime created_at
    }

    conversations {
        int id PK
        string session_id UK
        datetime created_at
        datetime last_active
        int message_count
    }

    chat_messages {
        int id PK
        int conversation_id FK
        string role
        text content
        datetime created_at
    }

    message_traces {
        int id PK
        string session_id
        string run_id
        string agent
        int total_duration_ms
        datetime created_at
    }

    trace_steps {
        int id PK
        int trace_id FK
        int step_order
        string node_type
        string node_name
        string status
        text input_text
        text output_text
        int duration_ms
    }

    documents {
        int id PK
        string filename
        string original_name
        string category
        int file_size
        string status
        datetime uploaded_at
    }

    document_chunks {
        int id PK
        int document_id FK
        int chunk_index
        string vector_id
        text content
        string header_path
        string chunk_type
        int token_count
        datetime created_at
    }

    conversations ||--o{ chat_messages : "has"
    message_traces ||--o{ trace_steps : "has"
    documents ||--o{ document_chunks : "split into"
```

---

## 性能优化策略

```mermaid
graph LR
    subgraph "延迟优化"
        P1[简单问题快速通道<br/>跳过 Multi-Agent]
        P2[SSE 流式输出<br/>首 token 延迟 < 1s]
        P3[语义缓存<br/>相似度 ≥ 0.92 直接返回]
        P4[Supervisor 轻量模型<br/>路由判断用小模型]
    end

    subgraph "资源优化"
        P5[Embedding LRU 缓存<br/>128 条]
        P6[Agent 递归上限 10<br/>防止死循环]
        P7[会话 TTL 2h<br/>自动驱逐旧会话]
        P8[2GB Swap<br/>t3.micro 内存补充]
    end

    subgraph "检索质量"
        P9[Multi-Query × 3<br/>多角度召回]
        P10[RRF 排名融合<br/>多路结果合并]
        P11[相似度阈值 0.65<br/>过滤低质量结果]
        P12[中文专用 Embedding<br/>BGE-small-zh-v1.5]
    end
```
