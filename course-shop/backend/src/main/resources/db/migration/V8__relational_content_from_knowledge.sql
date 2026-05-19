-- 仅将「课程体系」(knowledge_page.content_module = COURSE_CATALOG) 的全文同步到 course + 默认 course_product。
-- 校区、师资、政策/资讯等仍只放在 campus / instructor / knowledge_page，不写入 course。

ALTER TABLE course
    ADD COLUMN IF NOT EXISTS source_knowledge_slug VARCHAR(200);

CREATE UNIQUE INDEX IF NOT EXISTS ux_course_source_knowledge_slug
    ON course (source_knowledge_slug)
    WHERE source_knowledge_slug IS NOT NULL;

-- 与体系科目对应的类目（V2 演示类目 id=1 保留）
INSERT INTO course_category (id, name, slug, parent_id, sort_order)
VALUES (2, '数学与竞赛', 'discipline-math', NULL, 2),
       (3, '英语与文学', 'discipline-english', NULL, 3),
       (4, '科学', 'discipline-science', NULL, 4),
       (5, '历史与社会', 'discipline-history', NULL, 5),
       (6, '法语', 'discipline-french', NULL, 6),
       (7, '计算机', 'discipline-cs', NULL, 7),
       (17, '其他 / 综合', 'discipline-other', NULL, 99)
ON CONFLICT (id) DO NOTHING;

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
