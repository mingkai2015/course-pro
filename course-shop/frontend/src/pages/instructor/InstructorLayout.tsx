import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Layout, Menu, Typography, Button } from 'antd';
import {
  CalendarOutlined,
  FileTextOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../../store/auth';

const { Sider, Content } = Layout;
const { Title } = Typography;

const navItems = [
  { key: '/instructor', icon: <CalendarOutlined />, label: "Today's lessons" },
  { key: '/instructor/leaves', icon: <FileTextOutlined />, label: 'Leave approvals' },
];

export function InstructorLayout() {
  const navigate = useNavigate();
  const clear = useAuthStore((s) => s.clear);
  const email = useAuthStore((s) => s.email);

  const handleLogout = () => {
    clear();
    navigate('/login');
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={220} theme="light" style={{ borderRight: '1px solid #f0f0f0' }}>
        <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid #f0f0f0' }}>
          <Title level={5} style={{ margin: 0, color: '#1677ff' }}>📚 Instructor portal</Title>
          <div style={{ fontSize: 12, color: '#8c8c8c', marginTop: 4, wordBreak: 'break-all' }}>
            {email}
          </div>
        </div>

        <Menu
          mode="inline"
          style={{ border: 'none', marginTop: 8 }}
          items={navItems.map((item) => ({
            key: item.key,
            icon: item.icon,
            label: (
              <NavLink to={item.key} end={item.key === '/instructor'}>
                {item.label}
              </NavLink>
            ),
          }))}
        />

        <div style={{ position: 'absolute', bottom: 16, left: 0, right: 0, padding: '0 16px' }}>
          <Button
            icon={<LogoutOutlined />}
            block
            onClick={handleLogout}
            style={{ color: '#8c8c8c' }}
          >
            Sign out
          </Button>
        </div>
      </Sider>

      <Layout>
        <Content style={{ padding: 24, background: '#f5f5f5', minHeight: '100vh' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
