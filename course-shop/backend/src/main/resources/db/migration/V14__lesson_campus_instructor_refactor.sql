-- V14: lesson table + campus structured fields + instructor–user link + remove duplicate COURSE_CATALOG knowledge rows

-- ============================================================
-- 1. lesson (per-cohort sessions; attendance is per lesson)
-- ============================================================
CREATE TABLE lesson (
    id             BIGSERIAL PRIMARY KEY,
    cohort_id      BIGINT NOT NULL REFERENCES cohort(id) ON DELETE CASCADE,
    lesson_number  INTEGER NOT NULL,          -- lesson index (1-based)
    scheduled_date DATE NOT NULL,
    start_time     TIME NOT NULL DEFAULT '09:00',
    end_time       TIME NOT NULL DEFAULT '11:00',
    topic          VARCHAR(300),              -- optional topic for this session
    status         VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED',
    -- SCHEDULED | COMPLETED | CANCELLED
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (cohort_id, lesson_number)
);

CREATE INDEX idx_lesson_cohort   ON lesson(cohort_id);
CREATE INDEX idx_lesson_date     ON lesson(scheduled_date);

-- ============================================================
-- 2. lesson_attendance (one row per student per lesson)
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
-- 3. campus: structured fields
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

-- Backfill from known data (extracted from V6 seed Markdown)
UPDATE campus SET city = 'Markham',      address = '25 Clegg Road, Markham ON',      postal_code = 'L6G 1B4', phone = '', email = '' WHERE slug = 'markham';
UPDATE campus SET city = 'Mississauga',  address = 'Mississauga',                    phone = '', email = '' WHERE slug = 'mississauga';
UPDATE campus SET city = 'North York',   address = 'North York',                     phone = '', email = '' WHERE slug = 'north-york';
UPDATE campus SET city = 'Scarborough',  address = 'Scarborough',                    phone = '', email = '' WHERE slug = 'scarborough';

-- ============================================================
-- 4. instructor: structured fields + link to users account
-- ============================================================
ALTER TABLE instructor
    ADD COLUMN title            VARCHAR(100),
    ADD COLUMN subjects         TEXT[],          -- e.g. '{math,physics}'
    ADD COLUMN years_experience SMALLINT,
    ADD COLUMN education        VARCHAR(300),
    ADD COLUMN is_active        BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN user_id          BIGINT REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX idx_instructor_user ON instructor(user_id) WHERE user_id IS NOT NULL;

-- ============================================================
-- 5. INSTRUCTOR role: users.role already VARCHAR(32); no DDL change
--    Application must allow the 'INSTRUCTOR' value
-- ============================================================

-- ============================================================
-- 6. leave_request: add reviewed_by (who approved)
-- ============================================================
ALTER TABLE leave_request
    ADD COLUMN reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN reviewed_at TIMESTAMPTZ;

-- ============================================================
-- 7. Remove COURSE_CATALOG knowledge pages (content copied to course.description)
-- ============================================================
DELETE FROM knowledge_page WHERE content_module = 'COURSE_CATALOG';

-- ============================================================
-- 8. cohort: campus link (where the cohort meets), weekday, room
-- ============================================================
ALTER TABLE cohort
    ADD COLUMN campus_id BIGINT REFERENCES campus(id) ON DELETE SET NULL,
    ADD COLUMN weekday   SMALLINT,    -- day of week: 1 = Monday ... 7 = Sunday
    ADD COLUMN room      VARCHAR(50); -- room label
