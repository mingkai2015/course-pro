-- If an older V8 mirrored all knowledge into course, drop non–course-catalog rows; also backfill missing COURSE_CATALOG courses.

DELETE
FROM course_product
WHERE course_id IN (SELECT c.id
                    FROM course c
                             INNER JOIN knowledge_page kp ON kp.slug = c.source_knowledge_slug
                    WHERE c.source_knowledge_slug IS NOT NULL
                      AND kp.content_module <> 'COURSE_CATALOG');

DELETE
FROM course
WHERE id IN (SELECT c.id
             FROM course c
                      INNER JOIN knowledge_page kp ON kp.slug = c.source_knowledge_slug
             WHERE c.source_knowledge_slug IS NOT NULL
               AND kp.content_module <> 'COURSE_CATALOG');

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
       'See the course page for details. Pricing and seats are confirmed per campus.',
       0,
       'CAD',
       FALSE,
       'ACTIVE'
FROM course c
WHERE c.source_knowledge_slug IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM course_product p WHERE p.course_id = c.id);

SELECT setval(
               pg_get_serial_sequence('course', 'id'),
               (SELECT COALESCE(MAX(id), 1) FROM course)
       );
SELECT setval(
               pg_get_serial_sequence('course_product', 'id'),
               (SELECT COALESCE(MAX(id), 1) FROM course_product)
       );

-- Remove empty categories (e.g. old V8 meta-institution rows) when no course references them
DELETE
FROM course_category
WHERE id BETWEEN 8 AND 16
  AND NOT EXISTS (SELECT 1 FROM course WHERE category_id = course_category.id);

SELECT setval(
               pg_get_serial_sequence('course_category', 'id'),
               (SELECT COALESCE(MAX(id), 1) FROM course_category)
       );
