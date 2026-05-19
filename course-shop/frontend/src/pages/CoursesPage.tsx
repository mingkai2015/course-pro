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
  BEGINNER: '入门',
  INTERMEDIATE: '进阶',
  ADVANCED: '高级',
  COMPETITION: '竞赛',
  SUBJECT_PROGRAM: '课程',
};

const SUBJECT_COLORS: Record<string, string> = {
  数学: 'blue',
  英语: 'purple',
  科学: 'cyan',
  历史: 'orange',
  法语: 'geekblue',
  计算机: 'green',
};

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
  const [selectedCategory, setSelectedCategory] = useState('全部');

  const filteredCourses = (data ?? []).filter((course) => {
    const matchesSearch =
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (course.subtitle?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    const tag = courseSubjectTag(course);
    const matchesCategory =
      selectedCategory === '全部' ||
      course.categoryName === selectedCategory ||
      tag === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <Spin size="large" tip="正在加载课程…" />
      </div>
    );
  }

  if (error) {
    return (
      <Empty
        description="加载失败"
        image={Empty.PRESENTED_IMAGE_SIMPLE}
      >
        <Button onClick={() => window.location.reload()}>重试</Button>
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
            <Title level={3} style={{ color: '#fff', margin: 0 }}>卓越未来教育</Title>
            <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>安省正规补习机构</Text>
          </div>
        </Space>
        <Paragraph style={{ color: 'rgba(255,255,255,0.8)', marginBottom: 20, maxWidth: 480 }}>
          专注高中数学、英语、科学课程辅导，紧扣安省教学大纲
        </Paragraph>
        <Input
          size="large"
          placeholder="搜索课程…"
          prefix={<SearchOutlined style={{ color: '#9ca3af' }} />}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          allowClear
          style={{ maxWidth: 480, borderRadius: 10 }}
        />
      </div>

      {/* Category filters */}
      <Space wrap style={{ marginBottom: 20 }}>
        {['全部', ...categoryTabs].map((cat) => (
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
          ? `共 ${filteredCourses.length} 个课程`
          : `找到 ${filteredCourses.length} 个`}
      </Text>

      {/* Course grid */}
      {filteredCourses.length === 0 ? (
        <Empty description="未找到匹配的课程" image={Empty.PRESENTED_IMAGE_SIMPLE}>
          <Button onClick={() => { setSearchQuery(''); setSelectedCategory('全部'); }}>
            清除筛选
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
                          <TeamOutlined /> 小班授课
                        </Text>
                        {c.durationHours && (
                          <Text type="secondary" style={{ fontSize: 12 }}>{c.durationHours} 课时</Text>
                        )}
                      </Space>
                      <Text style={{ color: '#1677ff', fontSize: 13, fontWeight: 500 }}>
                        了解详情 <RightOutlined style={{ fontSize: 11 }} />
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
        <Text strong>关于卓越未来教育</Text>
        <Paragraph type="secondary" style={{ marginBottom: 4 }}>
          成立于2018年，专注安省高中数学、英语、科学课程辅导。
        </Paragraph>
        <Text type="secondary" style={{ fontSize: 12 }}>校区：万锦 · 北约克 · 士嘉堡 · 密西沙加</Text>
      </Card>
    </div>
  );
}
