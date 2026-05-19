import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Input,
  Card,
  Tag,
  Spin,
  Button,
  Space,
  Typography,
  Empty,
  Row,
  Col,
} from 'antd';
import {
  SearchOutlined,
  BookOutlined,
  TeamOutlined,
  RightOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { api } from '../services/api';
import type { CourseSummary } from '../types/domain';
import { MAJOR_SUBJECT_LABEL_ORDER, courseSubjectTag } from '../lib/labels';

const { Title, Text, Paragraph } = Typography;

const GRADE_LABELS: Record<string, string> = {
  BEGINNER: 'Introductory',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
  COMPETITION: 'Competition',
  SUBJECT_PROGRAM: 'Subject program',
};

const SUBJECT_COLORS: Record<string, string> = {
  Math: 'blue',
  English: 'purple',
  Science: 'cyan',
  History: 'orange',
  French: 'geekblue',
  'Computer Science': 'green',
};

const FILTER_ALL = 'All';

export function CoursesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const res = await api.get<{ courses: CourseSummary[] }>('/catalog/courses');
      return Array.isArray(res.data) ? res.data : res.data.courses ?? [];
    },
  });

  const categoryTabs = useMemo(() => {
    const fromData = new Set<string>();
    for (const c of data ?? []) {
      const tag = courseSubjectTag(c);
      if (tag) fromData.add(tag);
    }
    const ordered = [...MAJOR_SUBJECT_LABEL_ORDER].filter((l) => fromData.has(l));
    const rest = [...fromData]
      .filter((n) => !MAJOR_SUBJECT_LABEL_ORDER.includes(n as (typeof MAJOR_SUBJECT_LABEL_ORDER)[number]))
      .sort();
    return [...ordered, ...rest];
  }, [data]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(FILTER_ALL);

  const filteredCourses = (data ?? []).filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (course.subtitle?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    const tag = courseSubjectTag(course);
    const matchesCategory =
      selectedCategory === FILTER_ALL ||
      course.categoryName === selectedCategory ||
      tag === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <Spin size="large" tip="Loading courses…" />
      </div>
    );
  }

  if (error) {
    return (
      <Empty
        description="Something went wrong"
        image={Empty.PRESENTED_IMAGE_SIMPLE}
      >
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </Empty>
    );
  }

  return (
    <div>
      {/* Hero banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #003eb3 0%, #1677ff 50%, #001d6c 100%)',
          borderRadius: 16,
          padding: '40px 32px',
          marginBottom: 24,
          color: '#fff',
        }}
      >
        <Space align="start" style={{ marginBottom: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: 'rgba(255,255,255,0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <TrophyOutlined style={{ fontSize: 24, color: '#fff' }} />
          </div>
          <div>
            <Title level={3} style={{ color: '#fff', margin: 0 }}>Future Excellence Academy</Title>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>Licensed supplementary school in Ontario</Text>
          </div>
        </Space>
        <Paragraph style={{ color: 'rgba(255,255,255,0.8)', marginBottom: 20, maxWidth: 480 }}>
          High school tutoring in math, English, and science—aligned with the Ontario curriculum
        </Paragraph>
        <Input
          size="large"
          placeholder="Search courses…"
          prefix={<SearchOutlined style={{ color: '#9ca3af' }} />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          allowClear
          style={{ maxWidth: 480, borderRadius: 10 }}
        />
      </div>

      {/* Category filters */}
      <Space wrap style={{ marginBottom: 20 }}>
        {[FILTER_ALL, ...categoryTabs].map((cat) => (
          <Tag.CheckableTag
            key={cat}
            checked={selectedCategory === cat}
            onChange={() => setSelectedCategory(cat)}
            style={{
              padding: '4px 14px',
              fontSize: 14,
              borderRadius: 20,
              border: selectedCategory === cat ? 'none' : '1px solid #e2e8f0',
              background: selectedCategory === cat ? '#1677ff' : '#fff',
              color: selectedCategory === cat ? '#fff' : '#475569',
              cursor: 'pointer',
            }}
          >
            {cat}
          </Tag.CheckableTag>
        ))}
      </Space>

      {/* Result count */}
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        {filteredCourses.length === (data ?? []).length
          ? `${filteredCourses.length} course${filteredCourses.length === 1 ? '' : 's'}`
          : `${filteredCourses.length} match${filteredCourses.length === 1 ? '' : 'es'}`}
      </Text>

      {/* Course grid */}
      {filteredCourses.length === 0 ? (
        <Empty description="No courses match your filters" image={Empty.PRESENTED_IMAGE_SIMPLE}>
          <Button onClick={() => { setSearchQuery(''); setSelectedCategory(FILTER_ALL); }}>
            Clear filters
          </Button>
        </Empty>
      ) : (
        <Row gutter={[16, 16]}>
          {filteredCourses.map((c) => {
            const gradeLabel = c.difficulty ? GRADE_LABELS[c.difficulty] || c.difficulty : null;
            const subjectTag = courseSubjectTag(c);
            const tagColor = subjectTag ? (SUBJECT_COLORS[subjectTag] || 'default') : 'default';

            return (
              <Col key={c.id} xs={24} sm={12} xl={8}>
                <Link to={`/courses/${c.id}`} style={{ textDecoration: 'none' }}>
                  <Card
                    hoverable
                    style={{ height: '100%', borderRadius: 12 }}
                    styles={{ body: { padding: '20px' } }}
                  >
                    <Space align="start" style={{ width: '100%' }}>
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 10,
                          background: '#e6f4ff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <BookOutlined style={{ fontSize: 22, color: '#1677ff' }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Space size={4} style={{ marginBottom: 6 }}>
                          {subjectTag && <Tag color={tagColor} style={{ margin: 0 }}>{subjectTag}</Tag>}
                          {gradeLabel && <Text type="secondary" style={{ fontSize: 12 }}>{gradeLabel}</Text>}
                        </Space>
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: 15,
                            color: '#0f172a',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {c.title}
                        </div>
                        {c.subtitle && (
                          <Text type="secondary" style={{ fontSize: 13, display: 'block', marginTop: 2 }}>
                            {c.subtitle}
                          </Text>
                        )}
                      </div>
                    </Space>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: 16,
                        paddingTop: 12,
                        borderTop: '1px solid #f1f5f9',
                      }}
                    >
                      <Space size={12}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          <TeamOutlined /> Small classes
                        </Text>
                        {c.durationHours && (
                          <Text type="secondary" style={{ fontSize: 12 }}>{c.durationHours} hours</Text>
                        )}
                      </Space>
                      <Text style={{ color: '#1677ff', fontSize: 13, fontWeight: 500 }}>
                        Details <RightOutlined style={{ fontSize: 11 }} />
                      </Text>
                    </div>
                  </Card>
                </Link>
              </Col>
            );
          })}
        </Row>
      )}

      {/* Footer info */}
      <Card style={{ marginTop: 32, background: '#f8fafc', border: 'none' }} styles={{ body: { padding: '16px 20px' } }}>
        <Text strong>About Future Excellence Academy</Text>
        <Paragraph type="secondary" style={{ marginBottom: 4 }}>
          Established in 2018. We tutor Ontario high school math, English, and science.
        </Paragraph>
        <Text type="secondary" style={{ fontSize: 12 }}>Locations: Markham · North York · Scarborough · Mississauga</Text>
      </Card>
    </div>
  );
}
