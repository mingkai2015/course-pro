ALTER TABLE knowledge_page
    ADD COLUMN IF NOT EXISTS content_module VARCHAR(64) NOT NULL DEFAULT 'GENERAL';

UPDATE knowledge_page SET content_module = 'INSTITUTION_BRAND' WHERE slug = 'about-us';
UPDATE knowledge_page SET content_module = 'ONTARIO_EDU' WHERE slug = 'ossd-requirements';
UPDATE knowledge_page SET content_module = 'PRICING_PAYMENT' WHERE slug = 'refund-policy';
UPDATE knowledge_page SET content_module = 'INSTITUTION_BRAND' WHERE slug = 'contact-info';

CREATE INDEX IF NOT EXISTS idx_knowledge_module ON knowledge_page (content_module);
