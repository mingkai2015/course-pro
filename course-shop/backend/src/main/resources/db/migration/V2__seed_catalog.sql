INSERT INTO course_category (id, name, slug, parent_id, sort_order)
VALUES (1, 'Software', 'software', NULL, 0);

INSERT INTO instructor (id, name, bio, avatar_url)
VALUES (1, 'Alex Chen', 'Backend & platform engineering.', NULL);

INSERT INTO course (id, category_id, instructor_id, title, subtitle, description, cover_image_url, difficulty, duration_hours, status)
VALUES (
    1,
    1,
    1,
    'Backend Basics',
    'HTTP, databases, and APIs',
    'A practical introduction to building reliable HTTP services and persisting data with PostgreSQL.',
    NULL,
    'BEGINNER',
    12,
    'PUBLISHED'
);

INSERT INTO course_product (id, course_id, title, description, price_minor, currency, requires_live_cohort, status)
VALUES
    (1, 1, 'Recorded — Self-paced', 'Lifetime access to recordings and materials.', 9900, 'CAD', FALSE, 'ACTIVE'),
    (2, 1, 'Live cohort — Spring 2026', 'Small group with live Q&A (requires picking a cohort).', 29900, 'CAD', TRUE, 'ACTIVE');

INSERT INTO cohort (id, course_product_id, name, starts_at, ends_at, seat_total, seat_sold)
VALUES
    (1, 2, 'Spring 2026 A', '2026-03-01', '2026-05-30', 30, 0),
    (2, 2, 'Spring 2026 B', '2026-04-01', '2026-06-30', 20, 0);

SELECT setval(pg_get_serial_sequence('course_category', 'id'), (SELECT MAX(id) FROM course_category));
SELECT setval(pg_get_serial_sequence('instructor', 'id'), (SELECT MAX(id) FROM instructor));
SELECT setval(pg_get_serial_sequence('course', 'id'), (SELECT MAX(id) FROM course));
SELECT setval(pg_get_serial_sequence('course_product', 'id'), (SELECT MAX(id) FROM course_product));
SELECT setval(pg_get_serial_sequence('cohort', 'id'), (SELECT MAX(id) FROM cohort));
