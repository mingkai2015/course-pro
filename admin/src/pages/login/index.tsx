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
      message.success('登录成功');
      history.push('/dashboard');
    } catch (err: any) {
      message.error(err?.message ?? '登录失败，请检查邮箱和密码');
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
            教培管理系统
          </Title>
          <Typography.Text type="secondary">请使用管理员账号登录</Typography.Text>
        </div>
        <Form form={form} onFinish={handleSubmit} layout="vertical" size="large">
          <Form.Item
            name="email"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '邮箱格式不正确' },
            ]}
          >
            <Input prefix={<MailOutlined />} placeholder="管理员邮箱" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" block>
              登录
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
