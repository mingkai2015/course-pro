import { useEffect, useState } from 'react';
import { Card, Col, Row, Statistic, Typography, Spin, message } from 'antd';
import {
  MessageOutlined,
  RobotOutlined,
  FileTextOutlined,
  TeamOutlined,
  ShoppingCartOutlined,
  DollarOutlined,
  CommentOutlined,
} from '@ant-design/icons';
import { getStats } from '@/services/api';

const { Title } = Typography;

export default function DashboardPage() {
  const [stats, setStats] = useState<API.Stats>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getStats()
      .then((data) => setStats(data ?? {}))
      .catch(() => message.error('Failed to load dashboard statistics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <Title level={4} style={{ marginBottom: 24 }}>
        Overview
      </Title>

      {/* Row 1: AI metrics */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="Conversations today"
              value={stats.todayConversations ?? 0}
              prefix={<RobotOutlined style={{ color: '#1677ff' }} />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="Total conversations"
              value={stats.totalConversations ?? 0}
              prefix={<CommentOutlined style={{ color: '#722ed1' }} />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="Messages today"
              value={stats.todayMessages ?? 0}
              prefix={<MessageOutlined style={{ color: '#13c2c2' }} />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="Documents"
              value={stats.totalDocuments ?? 0}
              prefix={<FileTextOutlined style={{ color: '#52c41a' }} />}
            />
          </Card>
        </Col>
      </Row>

      {/* Row 2: Business metrics */}
      <Row gutter={[16, 16]}>
        <Col span={8}>
          <Card hoverable>
            <Statistic
              title="Total users"
              value={stats.totalUsers ?? 0}
              prefix={<TeamOutlined style={{ color: '#fa8c16' }} />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card hoverable>
            <Statistic
              title="Orders today"
              value={stats.todayOrders ?? 0}
              prefix={<ShoppingCartOutlined style={{ color: '#f5222d' }} />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card hoverable>
            <Statistic
              title="GMV today"
              value={stats.todayGmv != null ? (stats.todayGmv / 100).toFixed(2) : '0.00'}
              prefix={<DollarOutlined style={{ color: '#eb2f96' }} />}
              suffix="CAD"
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
