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
        { name: 'password', errors: ['Incorrect email or password. Please try again.'] },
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
          <Title level={3} style={{ margin: 0 }}>Student login</Title>
          <Text type="secondary" style={{ textAlign: 'center', display: 'block', maxWidth: 340 }}>
            Sign in to browse in-person cohorts, enroll, and pay with your prepaid tuition wallet.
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
              label="Email (sign-in ID)"
              rules={[
                { required: true, message: 'Please enter your email' },
                { type: 'email', message: 'Enter a valid email address' },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#94a3af' }} />}
                placeholder="you@school.com"
                autoComplete="email"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: 'Please enter your password' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#94a3af' }} />}
                placeholder="Password"
                autoComplete="current-password"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" block>
                Go to student home
              </Button>
            </Form.Item>
          </Form>
        </Card>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Text type="secondary">No account yet?</Text>
          <Link to="/register" style={{ marginLeft: 4, fontWeight: 500 }}>
            Create one
          </Link>
        </div>

        <Paragraph
          type="secondary"
          style={{ textAlign: 'center', fontSize: 12, marginTop: 20 }}
        >
          For authorized students and parents only. Avoid staying signed in on shared devices.
        </Paragraph>
      </div>
    </div>
  );
}
