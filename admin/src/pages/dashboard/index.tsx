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
      .catch(() => message.error('获取统计数据失败'))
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
        数据概览
      </Title>

      {/* 第一行：AI 指标 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="今日对话"
              value={stats.todayConversations ?? 0}
              prefix={<RobotOutlined style={{ color: '#1677ff' }} />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="总对话数"
              value={stats.totalConversations ?? 0}
              prefix={<CommentOutlined style={{ color: '#722ed1' }} />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="今日消息"
              value={stats.todayMessages ?? 0}
              prefix={<MessageOutlined style={{ color: '#13c2c2' }} />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable>
            <Statistic
              title="文档数"
              value={stats.totalDocuments ?? 0}
              prefix={<FileTextOutlined style={{ color: '#52c41a' }} />}
            />
          </Card>
        </Col>
      </Row>

      {/* 第二行：业务指标 */}
      <Row gutter={[16, 16]}>
        <Col span={8}>
          <Card hoverable>
            <Statistic
              title="用户总数"
              value={stats.totalUsers ?? 0}
              prefix={<TeamOutlined style={{ color: '#fa8c16' }} />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card hoverable>
            <Statistic
              title="今日订单数"
              value={stats.todayOrders ?? 0}
              prefix={<ShoppingCartOutlined style={{ color: '#f5222d' }} />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card hoverable>
            <Statistic
              title="今日 GMV"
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
