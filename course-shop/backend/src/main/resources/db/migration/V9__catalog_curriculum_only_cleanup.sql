-- 若曾执行过「把所有 knowledge 镜像进 course」的旧版 V8，这里删掉非课程体系条目；并补全仍缺失的 COURSE_CATALOG 课程。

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
           WHEN kp.slug LIKE '%计算机%' OR kp.title LIKE '%计算机%' THEN 7
           WHEN kp.slug LIKE '%法语%' OR kp.title LIKE '%法语%' THEN 6
           WHEN kp.slug LIKE '%科学%' OR kp.title LIKE '%科学%' OR kp.title LIKE '%物理%' OR
                kp.title LIKE '%化学%' OR kp.title LIKE '%生物%' OR kp.title LIKE '%AP科学%' THEN 4
           WHEN kp.slug LIKE '%历史%' OR kp.title LIKE '%历史%' OR kp.slug LIKE '%ap世界历史%' OR
                kp.slug LIKE '%ap美国历史%' OR kp.slug LIKE '%chc%' OR kp.slug LIKE '%chw%' THEN 5
           WHEN kp.slug LIKE '%英语%' OR kp.title LIKE '%英语%' OR kp.slug LIKE '%esl%' OR
                kp.title LIKE '%ESL%' OR kp.title LIKE '%OSSLT%' OR kp.slug LIKE '%osslt%' OR
                kp.slug LIKE '%辩论%' OR kp.slug LIKE '%演讲%' THEN 3
           WHEN kp.slug LIKE '%数学%' OR kp.title LIKE '%数学%' OR kp.title LIKE '%MPM%' OR kp.title LIKE '%MPM2D%' OR
                kp.title LIKE '%MCR%' OR kp.title LIKE '%MHF%' OR kp.title LIKE '%MCV%' OR kp.slug LIKE '%数学竞赛%' OR
                kp.slug LIKE '%waterloo%' OR kp.slug LIKE '%amc%' OR
                (kp.title LIKE '%Grade%' AND kp.title LIKE '%数学%') THEN 2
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
       '了解与报名',
       '正文见课程介绍。具体班型、标价与名额以各校区确认为准；如需下单请使用学员账户余额购买对应班型。',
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

-- 清理空类目（旧 V8 插入的 meta-institution 等，若无 course 引用可删）
DELETE
FROM course_category
WHERE id BETWEEN 8 AND 16
  AND NOT EXISTS (SELECT 1 FROM course WHERE category_id = course_category.id);

SELECT setval(
               pg_get_serial_sequence('course_category', 'id'),
               (SELECT COALESCE(MAX(id), 1) FROM course_category)
       );
