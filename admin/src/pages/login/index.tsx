import { history } from '@umijs/max';
import { Button, Card, Form, Input, message, Typography } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { login } from '@/services/api';

const { Title } = Typography;

const ACCESS_TOKEN_KEY = 'course-shop-auth';
const REFRESH_TOKEN_KEY = 'course-shop-refresh';

export default function LoginPage() {
  const [form] = Form.useForm();

  const handleSubmit = async (values: { email: string; password: string }) => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    try {
      const result = await login(values);
      if (result?.accessToken) {
        localStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
      }
      if (result?.refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
      }
      message.success('Signed in successfully.');
      history.push('/dashboard');
    } catch (err: any) {
      message.error(err?.message ?? 'Sign-in failed. Check your email and password.');
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        background: '#f0f2f5',
      }}
    >
      <Card style={{ width: 400, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={3} style={{ margin: 0 }}>
            Training Center Admin
          </Title>
          <Typography.Text type="secondary">Sign in with an administrator account</Typography.Text>
        </div>
        <Form form={form} onFinish={handleSubmit} layout="vertical" size="large">
          <Form.Item
            name="email"
            rules={[
              { required: true, message: 'Please enter your email' },
              { type: 'email', message: 'Enter a valid email address' },
            ]}
          >
            <Input prefix={<MailOutlined />} placeholder="Administrator email" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: 'Please enter your password' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="Password" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" block>
              Sign in
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
