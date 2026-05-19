CREATE TABLE knowledge_page (
    id BIGSERIAL PRIMARY KEY,
    slug VARCHAR(200) NOT NULL UNIQUE,
    title VARCHAR(300) NOT NULL,
    content TEXT NOT NULL,
    visibility VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    content_version INTEGER NOT NULL DEFAULT 1,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_knowledge_visibility ON knowledge_page (visibility);

-- Seed some sample knowledge pages
INSERT INTO knowledge_page (slug, title, content, visibility, content_version, published_at, created_at, updated_at) VALUES
('about-us', 'About us', 'Excel Future Education provides high-quality tutoring in the Greater Toronto Area across OSSD, sciences, languages, and computer science.', 'PUBLIC', 1, NOW(), NOW(), NOW()),
('ossd-requirements', 'OSSD graduation requirements', 'The Ontario Secondary School Diploma requires 30 credits (18 compulsory, 12 elective) plus 40 hours of community service.', 'PUBLIC', 1, NOW(), NOW(), NOW()),
('refund-policy', 'Refund policy', 'Full refund if requested more than 7 days before start; 50% refund 3–7 days before; no refund after classes begin.', 'PUBLIC', 1, NOW(), NOW(), NOW()),
('contact-info', 'Contact', 'Phone: +1 416-XXX-XXXX · Email: info@excelfuture.ca · Address: Toronto, ON', 'PUBLIC', 1, NOW(), NOW(), NOW());
