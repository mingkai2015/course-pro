-- Transactional outbox: reliable async delivery
-- Writer (uploadDocuments) commits ai.document + outbox_event in one transaction.
-- Consumer (OutboxWorker @Scheduled) polls this table; SKIP LOCKED supports multiple instances.

CREATE TABLE outbox_event (
    id          BIGSERIAL    PRIMARY KEY,
    event_type  VARCHAR(50)  NOT NULL,                     -- 'DOCUMENT_INDEX' | 'DOCUMENT_INDEX_ALL' | 'VECTOR_DELETE'
    payload     JSONB        NOT NULL DEFAULT '{}',        -- Event args, e.g. {"docId": 42, "filename": "xxx.md"}
    status      VARCHAR(20)  NOT NULL DEFAULT 'PENDING',   -- PENDING | PROCESSING | DONE | FAILED
    attempts    INTEGER      NOT NULL DEFAULT 0,           -- Attempt count so far
    next_retry  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),       -- Next eligible time (exponential backoff)
    error_msg   TEXT,                                      -- Last failure reason
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_outbox_pending ON outbox_event (status, next_retry)
    WHERE status IN ('PENDING', 'FAILED');
