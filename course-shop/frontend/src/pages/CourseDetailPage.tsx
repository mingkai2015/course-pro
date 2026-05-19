import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Card,
  Button,
  Tag,
  Radio,
  Select,
  Typography,
  Space,
  Spin,
  Divider,
  Badge,
} from 'antd';
import {
  BookOutlined,
  TeamOutlined,
  CheckCircleOutlined,
  UserOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { api } from '../services/api';
import type { CourseDetail } from '../types/domain';
import { formatCad } from '../lib/format';
import { courseSubjectTag } from '../lib/labels';

const { Title, Text, Paragraph } = Typography;

const SUBJECT_COLORS: Record<string, string> = {
  Math: 'blue',
  English: 'purple',
  Science: 'cyan',
  History: 'orange',
  French: 'geekblue',
  'Computer Science': 'green',
};

export function CourseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const courseId = Number(id);
  const [productId, setProductId] = useState<number | null>(null);
  const [cohortId, setCohortId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['course', courseId],
    queryFn: async () => {
      const res = await api.get<CourseDetail>(`/catalog/courses/${courseId}`);
      return res.data;
    },
    enabled: Number.isFinite(courseId),
  });

  const selectedProduct = useMemo(
    () => data?.products.find((p) => p.id === productId),
    [data, productId],
  );

  if (!Number.isFinite(courseId)) {
    return <Text type="secondary">Invalid course ID.</Text>;
  }

  if (isLoading || !data) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <Spin size="large" tip="Loading course…" />
      </div>
    );
  }

  const subjectTag = courseSubjectTag(data);
  const tagColor = subjectTag ? (SUBJECT_COLORS[subjectTag] || 'default') : 'default';

  const goCheckout = () => {
    if (!productId || !selectedProduct) return;
    if (selectedProduct.requiresLiveCohort && cohortId == null) return;
    navigate('/checkout', {
      state: {
        productId,
        cohortId: selectedProduct.requiresLiveCohort ? cohortId : undefined,
      },
    });
  };

  const canEnroll =
    !!productId && !(selectedProduct?.requiresLiveCohort && cohortId == null);

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Space size={8} style={{ marginBottom: 12 }}>
          {subjectTag && <Tag color={tagColor}>{subjectTag}</Tag>}
          {data.difficulty && (
            <Tag color="default">{data.difficulty}</Tag>
          )}
        </Space>
        <Title level={3} style={{ marginBottom: 4 }}>{data.title}</Title>
        {data.instructorName && (
          <Space>
            <UserOutlined style={{ color: '#94a3b8' }} />
            <Text type="secondary">Instructor: {data.instructorName}</Text>
          </Space>
        )}
      </div>

      {/* Description */}
      {data.description && (
        <Card style={{ borderRadius: 12, marginBottom: 20 }} styles={{ body: { padding: 20 } }}>
          <Space align="start">
            <BookOutlined style={{ color: '#1677ff', fontSize: 16, marginTop: 2 }} />
            <Paragraph
              style={{ margin: 0, color: '#475569', lineHeight: 1.8 }}
            >
              {data.description}
            </Paragraph>
          </Space>
        </Card>
      )}

      {/* Product selection */}
      <Card style={{ borderRadius: 12, marginBottom: 16 }} styles={{ body: { padding: 20 } }}>
        <Title level={5} style={{ marginBottom: 16 }}>
          <Space>
            <CalendarOutlined />
            Choose a section
          </Space>
        </Title>

        <Radio.Group
          style={{ width: '100%' }}
          value={productId}
          onChange={(e) => {
            setProductId(e.target.value);
            setCohortId(null);
          }}
        >
          <Space direction="vertical" style={{ width: '100%' }} size={12}>
            {data.products.map((p) => {
              const isSelected = productId === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => {
                    setProductId(p.id);
                    setCohortId(null);
                  }}
                  style={{
                    border: `1.5px solid ${isSelected ? '#1677ff' : '#e2e8f0'}`,
                    borderRadius: 10,
                    padding: '14px 16px',
                    cursor: 'pointer',
                    background: isSelected ? '#e6f4ff' : '#fff',
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Space align="start">
                      <Radio value={p.id} style={{ marginTop: 2 }} />
                      <div>
                        <Text strong style={{ fontSize: 15 }}>{p.title}</Text>
                        {p.description && (
                          <Text type="secondary" style={{ display: 'block', fontSize: 13, marginTop: 2 }}>
                            {p.description}
                          </Text>
                        )}
                        <Space style={{ marginTop: 6 }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            <TeamOutlined /> Small class sizes
                          </Text>
                        </Space>
                      </div>
                    </Space>
                    <Space align="center" style={{ flexShrink: 0, marginLeft: 12 }}>
                      <Text
                        style={{
                          fontWeight: 700,
                          fontSize: 16,
                          color: '#1677ff',
                        }}
                      >
                        {formatCad(p.priceMinor)}
                      </Text>
                      {isSelected && <CheckCircleOutlined style={{ color: '#1677ff', fontSize: 16 }} />}
                    </Space>
                  </div>
                </div>
              );
            })}
          </Space>
        </Radio.Group>
      </Card>

      {/* Cohort selection */}
      {selectedProduct?.requiresLiveCohort && (
        <Card style={{ borderRadius: 12, marginBottom: 16 }} styles={{ body: { padding: 20 } }}>
          <Title level={5} style={{ marginBottom: 12 }}>Choose a schedule</Title>
          <Select
            style={{ width: '100%' }}
            size="large"
            placeholder="Select a schedule"
            value={cohortId}
            onChange={(v) => setCohortId(v)}
          >
            {selectedProduct.cohorts.map((c) => {
              const isFull = c.seatSold >= c.seatTotal;
              const remaining = c.seatTotal - c.seatSold;
              return (
                <Select.Option key={c.id} value={c.id} disabled={isFull}>
                  <Space>
                    <span>{c.name}</span>
                    {isFull ? (
                      <Badge status="error" text="Full" />
                    ) : (
                      <Text type="secondary" style={{ fontSize: 12 }}>{remaining} spots left</Text>
                    )}
                  </Space>
                </Select.Option>
              );
            })}
          </Select>
        </Card>
      )}

      <Divider />

      {/* Enroll button */}
      <Button
        type="primary"
        size="large"
        block
        disabled={!canEnroll}
        onClick={goCheckout}
        style={{ height: 48, fontSize: 16 }}
      >
        Enroll now
      </Button>

      <Text
        type="secondary"
        style={{ display: 'block', textAlign: 'center', fontSize: 12, marginTop: 10 }}
      >
        Tuition will be debited from your wallet balance after you confirm enrollment.
      </Text>
    </div>
  );
}
