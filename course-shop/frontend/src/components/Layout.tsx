import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Layout as AntLayout,
  Menu,
  Button,
  Space,
  Avatar,
  Dropdown,
  Typography,
  Drawer,
} from 'antd';
import {
  BookOutlined,
  WalletOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuOutlined,
  BankOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../store/auth';
import { ToolOutlined } from '@ant-design/icons';
import { LoginModal } from './LoginModal';
import { useMe } from '../hooks/useMe';
import { formatCad } from '../lib/format';
import { TOP_NAV, topNavActiveKey } from '../lib/siteNav';
import { HelperWidget } from './HelperWidget';

const { Header, Content } = AntLayout;
const { Text } = Typography;

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { token, role, clear } = useAuthStore();
  const { wallet } = useMe();
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const activeNav = topNavActiveKey(location.pathname);

  const menuItems = TOP_NAV.map((item) => ({
    key: item.key,
    label: <Link to={item.to}>{item.label}</Link>,
  }));

  const isInstructor = role === 'INSTRUCTOR' || role === 'ADMIN';

  const userMenuItems = [
    ...(isInstructor
      ? [
          {
            key: 'instructor',
            icon: <ToolOutlined />,
            label: <Link to="/instructor">讲师工作台</Link>,
          },
          { type: 'divider' as const },
        ]
      : []),
    {
      key: 'my-courses',
      icon: <BookOutlined />,
      label: <Link to="/my-courses">我的课程</Link>,
    },
    {
      key: 'wallet',
      icon: <WalletOutlined />,
      label: <Link to="/wallet">学费账户</Link>,
    },
    { type: 'divider' as const },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
      onClick: () => {
        clear();
        navigate('/');
      },
    },
  ];

  return (
    <AntLayout className="min-h-screen" style={{ background: '#f8fafc' }}>
      <LoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />

      <Header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          background: '#fff',
          borderBottom: '1px solid #e7e7e7',
          padding: '0 24px',
          height: 64,
          display: 'flex',
          alignItems: 'center',
          gap: 16,
        }}
      >
        {/* Logo */}
        <Link
          to="/"
          style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, textDecoration: 'none' }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: '#1677ff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BankOutlined style={{ color: '#fff', fontSize: 18 }} />
          </div>
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>卓越未来教育</div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>Excel Future Education</div>
          </div>
        </Link>

        {/* Desktop nav */}
        <Menu
          mode="horizontal"
          selectedKeys={activeNav ? [activeNav] : []}
          items={menuItems}
          style={{
            flex: 1,
            border: 'none',
            background: 'transparent',
            minWidth: 0,
            justifyContent: 'center',
          }}
          className="hidden-mobile"
          overflowedIndicator={<MenuOutlined />}
        />

        {/* Right actions */}
        <Space style={{ marginLeft: 'auto', flexShrink: 0 }}>
          {token ? (
            <>
              <Button
                type="text"
                icon={<WalletOutlined />}
                onClick={() => navigate('/wallet')}
                style={{ color: '#1677ff', fontWeight: 500 }}
              >
                {wallet ? formatCad(wallet.balanceMinor) : '账户'}
              </Button>
              <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
                <Avatar
                  size={36}
                  icon={<UserOutlined />}
                  style={{ background: '#1677ff', cursor: 'pointer' }}
                />
              </Dropdown>
            </>
          ) : (
            <Button type="primary" onClick={() => setLoginModalOpen(true)}>
              登录
            </Button>
          )}

          {/* Mobile hamburger */}
          <Button
            type="text"
            icon={<MenuOutlined />}
            onClick={() => setDrawerOpen(true)}
            style={{ display: 'none' }}
            className="show-mobile"
          />
        </Space>
      </Header>

      {/* Mobile Drawer */}
      <Drawer
        title="导航菜单"
        placement="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={260}
      >
        <Menu
          mode="inline"
          selectedKeys={activeNav ? [activeNav] : []}
          items={[
            ...menuItems,
            ...(token
              ? [
                  { type: 'divider' as const },
                  { key: 'my-courses', icon: <BookOutlined />, label: <Link to="/my-courses">我的课程</Link> },
                  { key: 'wallet-m', icon: <WalletOutlined />, label: <Link to="/wallet">学费账户</Link> },
                  {
                    key: 'logout-m',
                    icon: <LogoutOutlined />,
                    danger: true,
                    label: '退出登录',
                    onClick: () => { clear(); navigate('/'); setDrawerOpen(false); },
                  },
                ]
              : [{ key: 'login-m', icon: <UserOutlined />, label: '登录', onClick: () => { setLoginModalOpen(true); setDrawerOpen(false); } }]),
          ]}
          onClick={() => setDrawerOpen(false)}
          style={{ border: 'none' }}
        />
        {token && wallet && (
          <div style={{ margin: '16px', padding: '12px', background: '#e6f4ff', borderRadius: 8, border: '1px solid #91caff' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>账户余额</Text>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#1677ff' }}>{formatCad(wallet.balanceMinor)}</div>
          </div>
        )}
      </Drawer>

      <Content style={{ padding: '24px 24px', minHeight: 'calc(100vh - 64px)' }}>
        <Outlet />
      </Content>

      <HelperWidget />

      <style>{`
        @media (max-width: 768px) {
          .hidden-mobile { display: none !important; }
          .show-mobile { display: inline-flex !important; }
        }
        @media (min-width: 769px) {
          .show-mobile { display: none !important; }
        }
      `}</style>
    </AntLayout>
  );
}
