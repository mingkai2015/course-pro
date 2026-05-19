-- Transactional Outbox: 异步任务投递保证
-- 写入方（uploadDocuments）在同一事务内写 ai.document + outbox_event，原子提交。
-- 消费方（OutboxWorker @Scheduled）轮询此表，SKIP LOCKED 支持多实例部署。

CREATE TABLE outbox_event (
    id          BIGSERIAL    PRIMARY KEY,
    event_type  VARCHAR(50)  NOT NULL,                     -- 'DOCUMENT_INDEX' | 'DOCUMENT_INDEX_ALL' | 'VECTOR_DELETE'
    payload     JSONB        NOT NULL DEFAULT '{}',        -- 事件参数，如 {"docId": 42, "filename": "xxx.md"}
    status      VARCHAR(20)  NOT NULL DEFAULT 'PENDING',   -- PENDING | PROCESSING | DONE | FAILED
    attempts    INTEGER      NOT NULL DEFAULT 0,           -- 已尝试次数
    next_retry  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),       -- 下次可处理时间（指数退避）
    error_msg   TEXT,                                      -- 最后一次失败原因
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_outbox_pending ON outbox_event (status, next_retry)
    WHERE status IN ('PENDING', 'FAILED');
