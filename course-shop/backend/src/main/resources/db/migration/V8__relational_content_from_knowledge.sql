-- Sync only course catalog (knowledge_page.content_module = COURSE_CATALOG) into course + default course_product.
-- Campuses, faculty, policies/news stay in campus / instructor / knowledge_page only — not copied to course.

ALTER TABLE course
    ADD COLUMN IF NOT EXISTS source_knowledge_slug VARCHAR(200);

CREATE UNIQUE INDEX IF NOT EXISTS ux_course_source_knowledge_slug
    ON course (source_knowledge_slug)
    WHERE source_knowledge_slug IS NOT NULL;

-- Categories aligned with disciplines (V2 demo category id=1 kept)
INSERT INTO course_category (id, name, slug, parent_id, sort_order)
VALUES (2, 'Mathematics & contests', 'discipline-math', NULL, 2),
       (3, 'English & literacy', 'discipline-english', NULL, 3),
       (4, 'Science', 'discipline-science', NULL, 4),
       (5, 'History & social studies', 'discipline-history', NULL, 5),
       (6, 'French', 'discipline-french', NULL, 6),
       (7, 'Computer science', 'discipline-cs', NULL, 7),
       (17, 'Other / general', 'discipline-other', NULL, 99)
ON CONFLICT (id) DO NOTHING;

INSERT INTO course (category_id, instructor_id, title, subtitle, description, cover_image_url, difficulty,
                    duration_hours, status, created_at, source_knowledge_slug)
SELECT CASE
           WHEN kp.slug LIKE '%computer%' OR kp.title LIKE '%computer%' THEN 7
           WHEN kp.slug LIKE '%french%' OR kp.title LIKE '%french%' THEN 6
           WHEN kp.slug LIKE '%science%' OR kp.title LIKE '%science%' OR kp.title LIKE '%physics%' OR
                kp.title LIKE '%chemistry%' OR kp.title LIKE '%biology%' OR kp.title LIKE '%ap-science%' THEN 4
           WHEN kp.slug LIKE '%history%' OR kp.title LIKE '%history%' OR kp.slug LIKE '%ap-world%' OR
                kp.slug LIKE '%ap-us%' OR kp.slug LIKE '%chc%' OR kp.slug LIKE '%chw%' THEN 5
           WHEN kp.slug LIKE '%english%' OR kp.title LIKE '%english%' OR kp.slug LIKE '%esl%' OR
                kp.title LIKE '%ESL%' OR kp.title LIKE '%OSSLT%' OR kp.slug LIKE '%osslt%' OR
                kp.slug LIKE '%debate%' OR kp.slug LIKE '%speech%' THEN 3
           WHEN kp.slug LIKE '%math%' OR kp.title LIKE '%math%' OR kp.title LIKE '%MPM%' OR kp.title LIKE '%MPM2D%' OR
                kp.title LIKE '%MCR%' OR kp.title LIKE '%MHF%' OR kp.title LIKE '%MCV%' OR kp.slug LIKE '%contest%' OR
                kp.slug LIKE '%waterloo%' OR kp.slug LIKE '%amc%' OR
                (kp.title LIKE '%Grade%' AND kp.title LIKE '%math%') THEN 2
           ELSE 17
           END,
       NULL,
       LEFT(kp.title, 300),
       NULL,
       kp.content,
       NULL,
       'SUBJECT_PROGRAM',
       NULL,
       'PUBLISHED',
       COALESCE(kp.published_at, kp.created_at),
       kp.slug
FROM knowledge_page kp
WHERE kp.content_module = 'COURSE_CATALOG'
  AND kp.visibility IN ('PUBLIC', 'AUTHENTICATED_GENERAL')
  AND NOT EXISTS (SELECT 1 FROM course c WHERE c.source_knowledge_slug = kp.slug);

INSERT INTO course_product (course_id, title, description, price_minor, currency, requires_live_cohort, status)
SELECT c.id,
       'Learn more & enroll',
       'See the course page for details. Pricing and seats are confirmed per campus; purchase with wallet balance when ready.',
       0,
       'CAD',
       FALSE,
       'ACTIVE'
FROM course c
WHERE c.source_knowledge_slug IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM course_product p WHERE p.course_id = c.id);

SELECT setval(
               pg_get_serial_sequence('course_category', 'id'),
               (SELECT COALESCE(MAX(id), 1) FROM course_category)
       );
SELECT setval(
               pg_get_serial_sequence('course', 'id'),
               (SELECT COALESCE(MAX(id), 1) FROM course)
       );
SELECT setval(
               pg_get_serial_sequence('course_product', 'id'),
               (SELECT COALESCE(MAX(id), 1) FROM course_product)
       );
