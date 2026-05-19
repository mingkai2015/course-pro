import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button, Typography, Spin, Alert, Divider, Space } from 'antd';
import { LeftOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { fetchKnowledgePage } from '../services/contentApi';
import { MarkdownBody } from '../components/MarkdownBody';

const { Title, Text } = Typography;

export function ContentPageDetailPage() {
  const { slug: raw } = useParams<{ slug: string }>();
  const slug = raw ?? '';

  const { data, isLoading, error } = useQuery({
    queryKey: ['knowledge', 'page', slug],
    queryFn: () => fetchKnowledgePage(slug),
    enabled: slug.length > 0,
  });

  if (!slug) {
    return <Text type="secondary">缺少页面标识。</Text>;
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
        <Alert message="页面不存在或加载失败。" type="error" showIcon />
        <Link to="/content">
          <Button type="link" icon={<LeftOutlined />} style={{ paddingLeft: 0 }}>
            返回内容目录
          </Button>
        </Link>
      </Space>
    );
  }

  return (
    <article style={{ maxWidth: 720, margin: '0 auto' }}>
      <Link to="/content">
        <Button type="text" icon={<LeftOutlined />} style={{ marginBottom: 16, paddingLeft: 0, color: '#64748b' }}>
          内容目录
        </Button>
      </Link>

      <Title level={3}>{data.title}</Title>
      {data.publishedAt && (
        <Space style={{ marginBottom: 8 }}>
          <ClockCircleOutlined style={{ color: '#94a3b8', fontSize: 13 }} />
          <Text type="secondary" style={{ fontSize: 13 }}>发布于 {data.publishedAt}</Text>
        </Space>
      )}
      <Divider />
      <MarkdownBody text={data.content} />
    </article>
  );
}
