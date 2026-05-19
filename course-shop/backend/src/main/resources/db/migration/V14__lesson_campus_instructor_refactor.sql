-- V14: lesson表 + campus结构化字段 + instructor-user关联 + 清理COURSE_CATALOG重复数据

-- ============================================================
-- 1. lesson 表（班期下的具体课节，出勤以课节为单位）
-- ============================================================
CREATE TABLE lesson (
    id             BIGSERIAL PRIMARY KEY,
    cohort_id      BIGINT NOT NULL REFERENCES cohort(id) ON DELETE CASCADE,
    lesson_number  INTEGER NOT NULL,          -- 第几节课（1-based）
    scheduled_date DATE NOT NULL,
    start_time     TIME NOT NULL DEFAULT '09:00',
    end_time       TIME NOT NULL DEFAULT '11:00',
    topic          VARCHAR(300),              -- 本节主题（可选）
    status         VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    -- SCHEDULED | COMPLETED | CANCELLED
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (cohort_id, lesson_number)
);

CREATE INDEX idx_lesson_cohort   ON lesson(cohort_id);
CREATE INDEX idx_lesson_date     ON lesson(scheduled_date);

-- ============================================================
-- 2. lesson_attendance（每节课的出勤记录）
-- ============================================================
CREATE TABLE lesson_attendance (
    id            BIGSERIAL PRIMARY KEY,
    lesson_id     BIGINT NOT NULL REFERENCES lesson(id) ON DELETE CASCADE,
    enrollment_id BIGINT NOT NULL REFERENCES enrollment(id) ON DELETE CASCADE,
    status        VARCHAR(20) NOT NULL DEFAULT 'PRESENT',
    -- PRESENT | ABSENT | LATE | LEAVE_APPROVED
    note          TEXT,
    marked_by     BIGINT REFERENCES users(id) ON DELETE SET NULL,
    marked_at     TIMESTAMPTZ,
    UNIQUE (lesson_id, enrollment_id)
);

CREATE INDEX idx_attendance_lesson     ON lesson_attendance(lesson_id);
CREATE INDEX idx_attendance_enrollment ON lesson_attendance(enrollment_id);

-- ============================================================
-- 3. campus 结构化字段
-- ============================================================
ALTER TABLE campus
    ADD COLUMN city         VARCHAR(100),
    ADD COLUMN province     VARCHAR(50)  NOT NULL DEFAULT 'ON',
    ADD COLUMN address      VARCHAR(300),
    ADD COLUMN postal_code  VARCHAR(10),
    ADD COLUMN phone        VARCHAR(30),
    ADD COLUMN email        VARCHAR(120),
    ADD COLUMN lat          DECIMAL(9, 6),
    ADD COLUMN lng          DECIMAL(9, 6),
    ADD COLUMN is_active    BOOLEAN NOT NULL DEFAULT TRUE;

-- 填入已知的结构化数据（从 V6 seed 的 Markdown 内容提取）
UPDATE campus SET city = 'Markham',      address = '25 Clegg Road, Markham ON',      postal_code = 'L6G 1B4', phone = '', email = '' WHERE slug = 'markham';
UPDATE campus SET city = 'Mississauga',  address = 'Mississauga',                    phone = '', email = '' WHERE slug = 'mississauga';
UPDATE campus SET city = 'North York',   address = 'North York',                     phone = '', email = '' WHERE slug = 'north-york';
UPDATE campus SET city = 'Scarborough',  address = 'Scarborough',                    phone = '', email = '' WHERE slug = 'scarborough';

-- ============================================================
-- 4. instructor 结构化字段 + 关联 users 账号
-- ============================================================
ALTER TABLE instructor
    ADD COLUMN title            VARCHAR(100),
    ADD COLUMN subjects         TEXT[],          -- 例: '{数学,物理}'
    ADD COLUMN years_experience SMALLINT,
    ADD COLUMN education        VARCHAR(300),
    ADD COLUMN is_active        BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN user_id          BIGINT REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX idx_instructor_user ON instructor(user_id) WHERE user_id IS NOT NULL;

-- ============================================================
-- 5. INSTRUCTOR 角色：users.role 已支持 VARCHAR(32)，无需 DDL 改动
--    只需在应用层允许 'INSTRUCTOR' 值即可
-- ============================================================

-- ============================================================
-- 6. leave_request：补充 reviewed_by（谁审批的）
-- ============================================================
ALTER TABLE leave_request
    ADD COLUMN reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN reviewed_at TIMESTAMPTZ;

-- ============================================================
-- 7. 删除 COURSE_CATALOG 知识页（内容已完整复制到 course.description）
-- ============================================================
DELETE FROM knowledge_page WHERE content_module = 'COURSE_CATALOG';

-- ============================================================
-- 8. cohort 补充 campus 关联（每个班期在哪个校区上课）
-- ============================================================
ALTER TABLE cohort
    ADD COLUMN campus_id BIGINT REFERENCES campus(id) ON DELETE SET NULL,
    ADD COLUMN weekday   SMALLINT,    -- 上课星期几: 1=周一 ... 7=周日
    ADD COLUMN room      VARCHAR(50); -- 教室号
