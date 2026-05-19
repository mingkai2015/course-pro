CREATE SCHEMA IF NOT EXISTS ai;

CREATE TABLE ai.conversation (
    id          BIGSERIAL PRIMARY KEY,
    session_id  VARCHAR(32)  NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    last_active TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    message_count INTEGER    NOT NULL DEFAULT 0
);

CREATE TABLE ai.chat_message (
    id              BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT      NOT NULL REFERENCES ai.conversation(id) ON DELETE CASCADE,
    role            VARCHAR(20) NOT NULL,
    content         TEXT        NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ai_msg_conv ON ai.chat_message(conversation_id);

CREATE TABLE ai.message_trace (
    id               BIGSERIAL PRIMARY KEY,
    session_id       VARCHAR(32)  NOT NULL,
    run_id           VARCHAR(64)  NOT NULL DEFAULT '',
    agent            VARCHAR(50)  NOT NULL DEFAULT '',
    total_duration_ms INTEGER     NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ai_trace_session ON ai.message_trace(session_id);

CREATE TABLE ai.trace_step (
    id          BIGSERIAL PRIMARY KEY,
    trace_id    BIGINT      NOT NULL REFERENCES ai.message_trace(id) ON DELETE CASCADE,
    step_order  INTEGER     NOT NULL,
    node_type   VARCHAR(30) NOT NULL,
    node_name   VARCHAR(100) NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'success',
    input_text  TEXT        NOT NULL DEFAULT '',
    output_text TEXT        NOT NULL DEFAULT '',
    duration_ms INTEGER     NOT NULL DEFAULT 0
);
CREATE INDEX idx_ai_step_trace ON ai.trace_step(trace_id);

CREATE TABLE ai.document (
    id            BIGSERIAL PRIMARY KEY,
    filename      VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    category      VARCHAR(100) NOT NULL DEFAULT '',
    file_size     INTEGER      NOT NULL DEFAULT 0,
    status        VARCHAR(20)  NOT NULL DEFAULT 'uploaded',
    uploaded_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE ai.document_chunk (
    id          BIGSERIAL PRIMARY KEY,
    document_id BIGINT       NOT NULL REFERENCES ai.document(id) ON DELETE CASCADE,
    chunk_index INTEGER      NOT NULL,
    vector_id   VARCHAR(64)  NOT NULL DEFAULT '',
    content     TEXT         NOT NULL,
    header_path VARCHAR(500) NOT NULL DEFAULT '',
    chunk_type  VARCHAR(30)  NOT NULL DEFAULT '',
    token_count INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ai_chunk_doc ON ai.document_chunk(document_id);
