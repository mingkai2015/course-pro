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
        form.setFields([{ name: 'email' as const, errors: ['该邮箱已被注册，请直接登录或使用其他邮箱'] }]);
      } else {
        form.setFields([{ name: 'password' as const, errors: [data?.message ?? '注册失败，请稍后重试'] }]);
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
          <Title level={3} style={{ margin: 0 }}>创建账户</Title>
          <Text type="secondary" style={{ textAlign: 'center', display: 'block', maxWidth: 300 }}>
            用于报名培训班及预缴学费。请使用真实邮箱，便于教务与您联络。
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
              label="邮箱"
              rules={[
                { required: true, message: '请输入邮箱' },
                { type: 'email', message: '请输入有效的邮箱地址' },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#94a3b8' }} />}
                placeholder="your@email.com"
                autoComplete="email"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="密码"
              extra="至少 8 个字符，建议使用字母与数字组合"
              rules={[
                { required: true, message: '请设置密码' },
                { min: 8, message: '密码至少 8 个字符' },
              ]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
                placeholder="设置登录密码"
                autoComplete="new-password"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" block>
                注册
              </Button>
            </Form.Item>
          </Form>
        </Card>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Text type="secondary">已有账户？</Text>
          <Link to="/login" style={{ marginLeft: 4, fontWeight: 500 }}>
            前往登录
          </Link>
        </div>

        <Paragraph
          type="secondary"
          style={{ textAlign: 'center', fontSize: 12, marginTop: 20 }}
        >
          注册即表示您同意本平台服务条款及隐私政策。
        </Paragraph>
      </div>
    </div>
  );
}
