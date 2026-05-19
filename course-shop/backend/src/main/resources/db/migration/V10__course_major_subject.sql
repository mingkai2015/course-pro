-- Broad subject area (independent of course_category): used for storefront subject filter and display
ALTER TABLE course
    ADD COLUMN major_subject VARCHAR(32);

-- Matches category_id mapping from V8; demo Software(1) maps to computer science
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
