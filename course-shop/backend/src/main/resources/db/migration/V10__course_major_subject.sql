-- 大学科分类（与 course_category 独立）：用于前台学科筛选与展示
ALTER TABLE course
    ADD COLUMN major_subject VARCHAR(32);

-- 与 V8 中按 category_id 划分的体系一致；演示课 Software(1) 归为计算机
UPDATE course
SET major_subject = CASE category_id
                        WHEN 2 THEN 'MATH'
                        WHEN 3 THEN 'ENGLISH'
                        WHEN 4 THEN 'SCIENCE'
                        WHEN 5 THEN 'HISTORY'
                        WHEN 6 THEN 'FRENCH'
                        WHEN 7 THEN 'COMPUTER'
                        WHEN 1 THEN 'COMPUTER'
                        ELSE NULL
      END;

CREATE INDEX idx_course_major_subject ON course (major_subject);
