import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Typography, Spin, Alert, Divider, Space } from 'antd';
import { LeftOutlined, HomeOutlined } from '@ant-design/icons';
import { fetchCampus } from '../services/contentApi';
import { MarkdownBody } from '../components/MarkdownBody';

const { Title, Text } = Typography;

export function CampusDetailPage() {
  const { slug: raw } = useParams<{ slug: string }>();
  const slug = raw ?? '';

  const { data, isLoading, error } = useQuery({
    queryKey: ['knowledge', 'campus', slug],
    queryFn: () => fetchCampus(slug),
    enabled: slug.length > 0,
  });

  if (!slug) {
    return <Text type="secondary">缺少校区标识。</Text>;
  }

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <Spin size="large" tip="加载中…" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Space direction="vertical">
        <Alert message="校区不存在或加载失败。" type="error" showIcon />
        <Link to="/content/CAMPUS">
          <Button type="link" icon={<LeftOutlined />} style={{ paddingLeft: 0 }}>
            返回校区列表
          </Button>
        </Link>
      </Space>
    );
  }

  return (
    <article style={{ maxWidth: 720, margin: '0 auto' }}>
      <Link to="/content/CAMPUS">
        <Button type="text" icon={<LeftOutlined />} style={{ marginBottom: 16, paddingLeft: 0, color: '#64748b' }}>
          校区列表
        </Button>
      </Link>

      <Space align="center" style={{ marginBottom: 4 }}>
        <HomeOutlined style={{ color: '#1677ff', fontSize: 18 }} />
        <Title level={3} style={{ margin: 0 }}>{data.displayName}</Title>
      </Space>
      <Divider />
      <MarkdownBody text={data.content} />
    </article>
  );
}
