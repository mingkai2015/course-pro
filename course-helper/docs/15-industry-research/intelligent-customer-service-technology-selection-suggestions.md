# Intelligent Customer Service Technology Selection

## Architecture

Recommended stack: **RAG (retrieval-augmented generation)** for knowledge-intensive Q&A.

```
User input → intent routing → vector retrieval → knowledge match → LLM answer
```

| Benefit | Description |
|---------|-------------|
| Controlled knowledge | Answers grounded in institutional docs |
| Traceability | Citations back to source documents |
| Cost | Fewer open-ended LLM calls |
| Freshness | Update docs without retraining |
| Access control | Per-document permissions |

## Core components

### LLM

| Model | Provider | Notes |
|-------|----------|-------|
| Claude | Anthropic | Strong reasoning; default choice |
| GPT-4o | OpenAI | Mature ecosystem |
| Open-weight | Self-hosted | Data residency |

### Vector database

**Qdrant** (or equivalent) for embeddings + metadata filters (campus, grade, doc type).

### Orchestration

**LangGraph / LangChain** for routing, tools, and streaming SSE to the widget.

## Security

- JWT from course-shop for private data tools  
- Input/output guards, rate limits, topic boundaries  
- No secrets in prompts; JWKS verification  

## Deployment

Docker Compose on a single VM for MVP; scale API and workers separately as traffic grows.
