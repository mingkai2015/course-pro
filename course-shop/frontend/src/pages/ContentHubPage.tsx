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
        <Spin size="large" tip="Loading…" />
      </div>
    );
  }

  if (error) {
    return <Alert message="Could not load the content hub. Try again later." type="error" showIcon />;
  }

  const items = data ?? [];

  return (
    <div>
      <Space align="center" style={{ marginBottom: 24 }}>
        <AppstoreOutlined style={{ fontSize: 20, color: '#1677ff' }} />
        <div>
          <Title level={4} style={{ margin: 0 }}>Site content</Title>
          <Text type="secondary">Browse hubs by module—pages, campuses, and faculty</Text>
        </div>
      </Space>

      {items.length === 0 ? (
        <Text type="secondary">Nothing to display yet.</Text>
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
                        {m.kind === 'CAMPUSES' && 'Campuses'}
                        {m.kind === 'FACULTY' && 'Faculty & articles'}
                        {m.kind === 'PAGES' && 'Articles'}
                        &nbsp;·&nbsp;{m.count} {m.count === 1 ? 'entry' : 'entries'}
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
