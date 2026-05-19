import { Link, useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, Space } from 'antd';
import { UserOutlined, LockOutlined, BankOutlined } from '@ant-design/icons';
import { api } from '../services/api';
import { useAuthStore } from '../store/auth';

const { Title, Text, Paragraph } = Typography;

type FormValues = { email: string; password: string };

type FieldError = { email?: string; password?: string };

export function RegisterPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [form] = Form.useForm<FormValues>();

  const onFinish = async (values: FormValues) => {
    try {
      const res = await api.post<{ accessToken?: string; token?: string }>('/auth/register', values);
      const token = res.data.accessToken ?? res.data.token;
      if (!token) throw new Error('No token');
      setAuth(token, values.email.trim());
      navigate('/');
    } catch (err: unknown) {
      const ax = err as { response?: { data?: { code?: string; message?: string; details?: { fields?: FieldError } } } };
      const data = ax.response?.data;
      if (data?.code === 'VALIDATION_ERROR' && data?.details?.fields) {
        const fields = data.details.fields;
        form.setFields([
          ...(fields.email ? [{ name: 'email' as const, errors: [fields.email] }] : []),
          ...(fields.password ? [{ name: 'password' as const, errors: [fields.password] }] : []),
        ]);
      } else if (data?.code === 'USER_ALREADY_EXISTS') {
        form.setFields([{ name: 'email' as const, errors: ['That email is already registered. Sign in or use another address.'] }]);
      } else {
        form.setFields([{ name: 'password' as const, errors: [data?.message ?? 'Registration failed. Try again later.'] }]);
      }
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
          <Title level={3} style={{ margin: 0 }}>Create account</Title>
          <Text type="secondary" style={{ textAlign: 'center', display: 'block', maxWidth: 340 }}>
            Use a real email so the registrar can reach you about cohorts and wallet top-ups.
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
              label="Email"
              rules={[
                { required: true, message: 'Please enter your email' },
                { type: 'email', message: 'Enter a valid email address' },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#94a3af' }} />}
                placeholder="your@email.com"
                autoComplete="email"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              extra="At least 8 characters; letters and numbers recommended"
              rules={[
                { required: true, message: 'Please choose a password' },
                { min: 8, message: 'Use at least 8 characters' },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#94a3af' }} />}
                placeholder="Choose a password"
                autoComplete="new-password"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" block>
                Register
              </Button>
            </Form.Item>
          </Form>
        </Card>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Text type="secondary">Already have an account?</Text>
          <Link to="/login" style={{ marginLeft: 4, fontWeight: 500 }}>
            Sign in
          </Link>
        </div>

        <Paragraph
          type="secondary"
          style={{ textAlign: 'center', fontSize: 12, marginTop: 20 }}
        >
          By registering you agree to the terms of service and privacy policy for this platform.
        </Paragraph>
      </div>
    </div>
  );
}
