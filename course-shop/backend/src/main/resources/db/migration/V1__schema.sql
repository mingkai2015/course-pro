CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    stripe_customer_id VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE course_category (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(200),
    parent_id BIGINT REFERENCES course_category (id),
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE instructor (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    bio TEXT,
    avatar_url VARCHAR(500)
);

CREATE TABLE course (
    id BIGSERIAL PRIMARY KEY,
    category_id BIGINT REFERENCES course_category (id),
    instructor_id BIGINT REFERENCES instructor (id),
    title VARCHAR(300) NOT NULL,
    subtitle VARCHAR(500),
    description TEXT,
    cover_image_url VARCHAR(500),
    difficulty VARCHAR(50),
    duration_hours INTEGER,
    status VARCHAR(32) NOT NULL DEFAULT 'PUBLISHED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE course_product (
    id BIGSERIAL PRIMARY KEY,
    course_id BIGINT NOT NULL REFERENCES course (id),
    title VARCHAR(300) NOT NULL,
    description TEXT,
    price_minor BIGINT NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'CAD',
    requires_live_cohort BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE cohort (
    id BIGSERIAL PRIMARY KEY,
    course_product_id BIGINT NOT NULL REFERENCES course_product (id),
    name VARCHAR(200) NOT NULL,
    starts_at DATE,
    ends_at DATE,
    seat_total INTEGER NOT NULL DEFAULT 0,
    seat_sold INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_cohort_product ON cohort (course_product_id);

CREATE TABLE wallet_account (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE REFERENCES users (id),
    currency VARCHAR(3) NOT NULL DEFAULT 'CAD',
    balance_minor BIGINT NOT NULL DEFAULT 0,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE wallet_ledger_entry (
    id BIGSERIAL PRIMARY KEY,
    wallet_account_id BIGINT NOT NULL REFERENCES wallet_account (id),
    entry_type VARCHAR(32) NOT NULL,
    amount_minor BIGINT NOT NULL,
    balance_after_minor BIGINT NOT NULL,
    reference_type VARCHAR(64),
    reference_id BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ledger_wallet ON wallet_ledger_entry (wallet_account_id);

CREATE TABLE recharge_order (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users (id),
    amount_minor BIGINT NOT NULL CHECK (amount_minor > 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'CAD',
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    stripe_checkout_session_id VARCHAR(255),
    stripe_payment_intent_id VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_recharge_user ON recharge_order (user_id);

CREATE TABLE stripe_webhook_event (
    id BIGSERIAL PRIMARY KEY,
    event_id VARCHAR(255) NOT NULL UNIQUE,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE purchase_order (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users (id),
    request_id UUID NOT NULL UNIQUE,
    status VARCHAR(32) NOT NULL,
    total_minor BIGINT NOT NULL CHECK (total_minor >= 0),
    currency VARCHAR(3) NOT NULL DEFAULT 'CAD',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_purchase_user ON purchase_order (user_id);

CREATE TABLE order_line (
    id BIGSERIAL PRIMARY KEY,
    purchase_order_id BIGINT NOT NULL REFERENCES purchase_order (id),
    course_product_id BIGINT NOT NULL REFERENCES course_product (id),
    cohort_id BIGINT REFERENCES cohort (id),
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price_minor BIGINT NOT NULL,
    line_total_minor BIGINT NOT NULL
);

CREATE TABLE payment_record (
    id BIGSERIAL PRIMARY KEY,
    purchase_order_id BIGINT NOT NULL UNIQUE REFERENCES purchase_order (id),
    method VARCHAR(32) NOT NULL DEFAULT 'WALLET',
    amount_minor BIGINT NOT NULL,
    status VARCHAR(32) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE enrollment (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users (id),
    purchase_order_id BIGINT NOT NULL REFERENCES purchase_order (id),
    order_line_id BIGINT NOT NULL UNIQUE REFERENCES order_line (id),
    course_product_id BIGINT NOT NULL REFERENCES course_product (id),
    cohort_id BIGINT REFERENCES cohort (id),
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_enrollment_user ON enrollment (user_id);

CREATE UNIQUE INDEX ux_enrollment_user_product_cohort_live
    ON enrollment (user_id, course_product_id, cohort_id)
    WHERE cohort_id IS NOT NULL;

CREATE UNIQUE INDEX ux_enrollment_user_product_recorded
    ON enrollment (user_id, course_product_id)
    WHERE cohort_id IS NULL;

CREATE TABLE wallet_reconciliation_log (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users (id),
    computed_balance_minor BIGINT,
    ledger_sum_minor BIGINT,
    discrepancy_minor BIGINT NOT NULL DEFAULT 0,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
