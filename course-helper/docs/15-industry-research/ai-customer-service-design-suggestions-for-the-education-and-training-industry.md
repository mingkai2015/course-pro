# AI Customer Service Design for Education & Training

## Goals

- Answer course, campus, pricing, and enrollment questions 24/7  
- Escalate account-specific queries to authenticated shop APIs  
- Keep tone professional, warm, and aligned with brand  

## Conversation design

1. **Greeting & quick prompts** — common intents (courses, campuses, trial class, fees).  
2. **RAG answers** — cite institutional knowledge; refuse when uncertain.  
3. **Tools** — wallet, orders, enrollments only with valid JWT.  
4. **Handoff** — contact modal for human follow-up.  

## Content operations

- Markdown knowledge base under version control  
- Outbox indexing after admin uploads  
- Review logs and traces weekly  

## Metrics

- Deflection rate, CSAT, time-to-first-token, cache hit rate, guardrail blocks  

## Pitfalls

- Mixing public FAQ with PII in the same index  
- Over-long answers without structure  
- Ignoring bilingual families (support English; optional Chinese user input via model, not hard-coded UI copy)
