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
('about-us', '关于我们', '卓越未来教育是一家专注于提供高质量教育服务的机构。我们的课程涵盖OSSD、项目管理、计算机科学等多个领域。', 'PUBLIC', 1, NOW(), NOW(), NOW()),
('ossd-requirements', 'OSSD毕业要求', 'OSSD（Ontario Secondary School Diploma）安大略省高中毕业证书，需要完成30个学分，包括18个必修学分和12个选修学分。学生还需完成40小时的社区服务。', 'PUBLIC', 1, NOW(), NOW(), NOW()),
('refund-policy', '退款政策', '我们的退款政策如下：\n1. 课程开始前7天以上申请退款，可获得全额退款。\n2. 课程开始前3-7天申请退款，可获得50%退款。\n3. 课程开始后不再接受退款申请。', 'PUBLIC', 1, NOW(), NOW(), NOW()),
('contact-info', '联系方式', '如有任何问题，请通过以下方式联系我们：\n电话：+1 416-XXX-XXXX\n邮箱：info@excelfuture.edu\n地址：XXX Yonge St, Toronto, ON', 'PUBLIC', 1, NOW(), NOW(), NOW());
