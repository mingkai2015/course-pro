-- V13: lesson-hour tracking + leave requests

-- 1. Total lessons on cohort
ALTER TABLE cohort ADD COLUMN total_lessons INTEGER NOT NULL DEFAULT 0;

-- 2. Lessons attended on enrollment (check-in / consumption)
ALTER TABLE enrollment ADD COLUMN attended_lessons INTEGER NOT NULL DEFAULT 0;

-- 3. Leave request table
CREATE TABLE leave_request (
    id           BIGSERIAL PRIMARY KEY,
    enrollment_id BIGINT NOT NULL REFERENCES enrollment(id) ON DELETE CASCADE,
    user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    leave_date   DATE NOT NULL,
    reason       TEXT NOT NULL,
    status       VARCHAR(20) NOT NULL DEFAULT 'PENDING',  -- PENDING | APPROVED | REJECTED
    admin_note   TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_leave_request_enrollment ON leave_request(enrollment_id);
CREATE INDEX idx_leave_request_user       ON leave_request(user_id);
CREATE INDEX idx_leave_request_date       ON leave_request(leave_date);
