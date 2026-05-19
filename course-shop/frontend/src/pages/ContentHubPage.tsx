import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card, Row, Col, Typography, Spin, Alert, Space } from 'antd';
import { RightOutlined, AppstoreOutlined } from '@ant-design/icons';
import { fetchContentModules } from '../services/contentApi';

const { Title, Text } = Typography;

export function ContentHubPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['knowledge', 'modules'],
    queryFn: fetchContentModules,
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <Spin size="large" tip="加载中…" />
      </div>
    );
  }

  if (error) {
    return <Alert message="内容目录加载失败，请稍后重试。" type="error" showIcon />;
  }

  const items = data ?? [];

  return (
    <div>
      <Space align="center" style={{ marginBottom: 24 }}>
        <AppstoreOutlined style={{ fontSize: 20, color: '#1677ff' }} />
        <div>
          <Title level={4} style={{ margin: 0 }}>站点内容</Title>
          <Text type="secondary">按模块浏览介绍页、校区与师资</Text>
        </div>
      </Space>

      {items.length === 0 ? (
        <Text type="secondary">暂无可展示的模块。</Text>
      ) : (
        <Row gutter={[16, 16]}>
          {items.map((m) => (
            <Col key={m.code} xs={24} sm={12}>
              <Link to={`/content/${m.code}`} style={{ textDecoration: 'none' }}>
                <Card
                  hoverable
                  style={{ borderRadius: 12 }}
                  styles={{ body: { padding: '16px 20px' } }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <Text strong style={{ fontSize: 15 }}>{m.label}</Text>
                      <Text type="secondary" style={{ display: 'block', fontSize: 12, marginTop: 2 }}>
                        {m.kind === 'CAMPUSES' && '校区'}
                        {m.kind === 'FACULTY' && '师资与文章'}
                        {m.kind === 'PAGES' && '文章'}
                        &nbsp;·&nbsp;{m.count} 条
                      </Text>
                    </div>
                    <RightOutlined style={{ color: '#94a3b8' }} />
                  </div>
                </Card>
              </Link>
            </Col>
          ))}
        </Row>
      )}
    </div>
  );
}
