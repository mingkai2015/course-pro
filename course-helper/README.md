# course-helper

RAG + multi-agent AI assistant for Greater Toronto Area families. Exposes a FastAPI chat API and SSE widget; integrates with **course-shop** for private user data (wallet, enrollments, orders).

Monorepo: [../README.md](../README.md)

---

## Prerequisites

- Python 3.9+, Docker (for Qdrant)
- One of: `ANTHROPIC_API_KEY` · `OPENAI_API_KEY` · local Ollama

## Local setup

```bash
cp .env.example .env        # set MODEL_PROVIDER and the matching API key
./local_start.sh --init     # first run: creates venv, starts Qdrant
./local_start.sh

# index knowledge base (course-helper/docs/)
cd backend && python scripts/index_documents.py
```

Key `.env` variables:

| Variable | Default | Notes |
|----------|---------|-------|
| `MODEL_PROVIDER` | `anthropic` | `anthropic` \| `openai` \| `ollama` |
| `ANTHROPIC_API_KEY` | — | Required when provider = anthropic |
| `EMBEDDING_PROVIDER` | `local` | `local` = BGE-small-zh (no key needed) |
| `COURSE_SHOP_BASE_URL` | `http://localhost:8081` | Shop integration |
| `LANGCHAIN_API_KEY` | — | Optional LangSmith tracing |

---

## Architecture

Eight layers; request flows down, no upward loops.

```mermaid
graph TB
    FE["① Widget"]
    GW["② FastAPI · JWT · rate limit"]
    IG["③ Input guard"]
    SC{"④ Semantic cache"}
    CL{"⑤ Complexity"}
    FAST["Fast path"]
    SV["⑥ Supervisor"]
    subgraph AGENTS ["⑥ Specialist agents"]
        CA[Course Advisor]
        EN[Enrollment]
        GQ[General QA]
    end
    TOOLS["⑦ Tools"]
    VS[("Qdrant")]
    SH[("course-shop")]
    DB[("PostgreSQL ai")]
    GEN["⑧ LLM"]
    OG["Output guard"]
    RES([Response])

    FE --> GW --> IG --> SC
    SC -->|hit| RES
    SC -->|miss| CL
    CL -->|simple| FAST
    CL -->|complex| SV
    SV --> CA & EN & GQ --> TOOLS
    TOOLS --> VS
    FAST --> VS --> GEN --> OG --> RES
    TOOLS --> SH
    GW --> DB
    SH --> DB
```

---

## RAG pipeline

### Multi-agent routing

```mermaid
stateDiagram-v2
    [*] --> Supervisor
    Supervisor --> CourseAdvisor: courses
    Supervisor --> Enrollment: enrollment/fees
    Supervisor --> GeneralQA: general/campus
    CourseAdvisor --> [*]
    Enrollment --> [*]
    GeneralQA --> [*]
```

### `rag_search` — multi-query + RRF

Only `rag_search` uses multi-query; `course_compare`, `course_recommend`, `fee_calculate` call `similarity_search` directly.

```mermaid
graph LR
    Q[Query] --> MQ[Original + 3 variants]
    MQ --> S1 & S2 & S3 & S4[similarity_search ×4]
    S1 & S2 & S3 & S4 --> RRF[RRF k=60 → top 6]
```

Defaults (`app/config.py`): `top_k=6`, `similarity_threshold=0.65`, `multi_query_count=3`, `rrf_k=60`.

| Agent | RAG tools | Shop tools |
|-------|-----------|------------|
| Course Advisor | `rag_search`, `course_compare`, `course_recommend`, `fee_calculate` | — |
| Enrollment | `rag_search`, `fee_calculate` | wallet, enrollments, orders, account |
| General QA | `rag_search` | above + public course summary, KB page |

Shop tools use `shop_client.py` + user JWT; gated by `personal_tools_enabled`.

---

## Security

```mermaid
graph TB
    I1[injection ~12 regex] --> I2[toxicity keywords]
    I2 --> I3[PII: phone · email · SSN · health card]
    I3 --> T[9 topic blocks]
    T --> CORE[RAG]
    CORE --> O1[output_guard leak check]
    O1 --> OUT[Safe response]
    R[rate · length · session · recursion] -.-> CORE
```

| Control | Value |
|---------|--------|
| Rate limits | chat 10/min · stream 15/min · global 60/min |
| `max_message_length` | 2 000 |
| Session | 500 sessions · 50 msgs · TTL 2 h |
| `agent_recursion_limit` | 10 |

---

## API reference

| Method | Path | Notes | Limit |
|--------|------|-------|-------|
| `GET` | `/api/health` | Qdrant `collection_count` | — |
| `POST` | `/api/chat` | Sync; optional `auth_token` | 10/min |
| `POST` | `/api/chat/stream` | SSE: `token`, `done`, `suggestions`, `error` | 15/min |
| `POST` | `/api/feedback` | LangSmith rating (`run_id`) | — |
| `GET` | `/api/widget/config` | Widget copy & quick questions | — |

**Index endpoints** (shop `ADMIN` JWT required):

| Method | Path | Notes |
|--------|------|-------|
| `POST` | `/api/admin/index/all` | `{ "reset": bool }` |
| `POST` | `/api/admin/index/file` | `{ "filename", "doc_id" }` |
| `DELETE` | `/api/admin/vectors/{doc_id}` | Drop vectors for a document |

---

## Configuration

| Setting | Default | Effect |
|---------|---------|--------|
| `agent_mode` | `true` | LangGraph vs legacy pipeline |
| `simple_query_fast_path` | `true` | Skip graph for greetings/simple queries |
| `semantic_cache_enabled` | `false` | Enable for repeat-question traffic |
| `personal_tools_enabled` | `true` | Shop private tools |
| `embedding_cache_size` | `128` | Embedding LRU size |

---

## Storage

| Store | Role |
|-------|------|
| **Qdrant** | `education_kb` vectors + payload (`source`, `doc_type`, …) |
| **PostgreSQL `ai`** | Conversations, traces, documents, chunks |
| **SessionStore** | In-memory: 500 sessions × 50 msgs, TTL 2 h |
| **SemanticCache** | Off by default; 200 entries, TTL 3 600 s, threshold 0.92 |
| **`docs/`** | `.md` `.txt` `.pdf` `.docx` source files |

---

## License

[BSD 3-Clause](../LICENSE)
