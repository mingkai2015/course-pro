import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Typography, Spin, Alert, Divider, Space, Avatar } from 'antd';
import { LeftOutlined, UserOutlined } from '@ant-design/icons';
import { fetchInstructor } from '../services/contentApi';
import { MarkdownBody } from '../components/MarkdownBody';

const { Title, Text } = Typography;

export function InstructorDetailPage() {
  const { id: raw } = useParams<{ id: string }>();
  const id = raw ? Number(raw) : NaN;

  const { data, isLoading, error } = useQuery({
    queryKey: ['knowledge', 'instructor', id],
    queryFn: () => fetchInstructor(id),
    enabled: Number.isFinite(id) && id > 0,
  });

  if (!Number.isFinite(id) || id <= 0) {
    return <Text type="secondary">Invalid instructor ID.</Text>;
  }

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <Spin size="large" tip="Loading…" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Space direction="vertical">
        <Alert message="Instructor bio not found." type="error" showIcon />
        <Link to="/content/FACULTY">
          <Button type="link" icon={<LeftOutlined />} style={{ paddingLeft: 0 }}>
            Back to faculty directory
          </Button>
        </Link>
      </Space>
    );
  }

  return (
    <article style={{ maxWidth: 720, margin: '0 auto' }}>
      <Link to="/content/FACULTY">
        <Button type="text" icon={<LeftOutlined />} style={{ marginBottom: 16, paddingLeft: 0, color: '#64748b' }}>
          Faculty directory
        </Button>
      </Link>

      <Space align="center" style={{ marginBottom: 4 }}>
        <Avatar
          size={48}
          icon={<UserOutlined />}
          style={{ background: '#1677ff', flexShrink: 0 }}
        />
        <Title level={3} style={{ margin: 0 }}>{data.name}</Title>
      </Space>
      <Divider />
      <MarkdownBody text={data.bio} />
    </article>
  );
}
