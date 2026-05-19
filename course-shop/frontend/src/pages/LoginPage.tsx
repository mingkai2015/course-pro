import { Link, useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, Space } from 'antd';
import { UserOutlined, LockOutlined, BankOutlined } from '@ant-design/icons';
import { api } from '../services/api';
import { useAuthStore } from '../store/auth';

const { Title, Text, Paragraph } = Typography;

type FormValues = { email: string; password: string };

export function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [form] = Form.useForm<FormValues>();

  const onFinish = async (values: FormValues) => {
    try {
      const res = await api.post<{ accessToken?: string; token?: string; role?: string }>('/auth/login', values);
      const token = res.data.accessToken ?? res.data.token;
      if (!token) throw new Error('No token');
      setAuth(token, values.email.trim(), res.data.role);
      const role = res.data.role;
      navigate(role === 'INSTRUCTOR' ? '/instructor' : '/');
    } catch {
      form.setFields([
        { name: 'password', errors: ['邮箱或密码不正确，请重试'] },
      ]);
    }
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 120px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
      }}
    >
      <div style={{ width: '100%', maxWidth: 400 }}>
        {/* Brand header */}
        <Space direction="vertical" align="center" style={{ width: '100%', marginBottom: 24 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 12,
              background: '#1677ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BankOutlined style={{ color: '#fff', fontSize: 24 }} />
          </div>
          <Title level={3} style={{ margin: 0 }}>学员登录</Title>
          <Text type="secondary" style={{ textAlign: 'center', display: 'block', maxWidth: 300 }}>
            登录后可浏览面授培训班、办理报名并使用学费账户抵扣
          </Text>
        </Space>

        <Card style={{ borderRadius: 16 }} styles={{ body: { padding: 28 } }}>
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            requiredMark={false}
            size="large"
          >
            <Form.Item
              name="email"
              label="邮箱（登录账号）"
              rules={[
                { required: true, message: '请输入邮箱' },
                { type: 'email', message: '请输入有效的邮箱地址' },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#94a3b8' }} />}
                placeholder="请输入注册邮箱"
                autoComplete="email"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="密码"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
                placeholder="请输入密码"
                autoComplete="current-password"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" block>
                进入学员中心
              </Button>
            </Form.Item>
          </Form>
        </Card>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Text type="secondary">还没有账户？</Text>
          <Link to="/register" style={{ marginLeft: 4, fontWeight: 500 }}>
            创建账户
          </Link>
        </div>

        <Paragraph
          type="secondary"
          style={{ textAlign: 'center', fontSize: 12, marginTop: 20 }}
        >
          本平台仅供本校授权学员及家长使用；请勿在公共设备保存登录状态。
        </Paragraph>
      </div>
    </div>
  );
}
