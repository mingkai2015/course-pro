-- V13: 课程课时追踪 + 请假记录

-- 1. 在 cohort 上记录总课时数
ALTER TABLE cohort ADD COLUMN total_lessons INTEGER NOT NULL DEFAULT 0;

-- 2. 在 enrollment 上记录已上课时（签到/消耗）
ALTER TABLE enrollment ADD COLUMN attended_lessons INTEGER NOT NULL DEFAULT 0;

-- 3. 请假申请表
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
