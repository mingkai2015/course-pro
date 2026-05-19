import { history, RequestConfig, RunTimeLayoutConfig } from '@umijs/max';
import { Avatar, Dropdown, message } from 'antd';
import { LogoutOutlined, UserOutlined } from '@ant-design/icons';
import { getCurrentUser, refreshToken } from './services/api';

const ACCESS_TOKEN_KEY = 'course-shop-auth';
const REFRESH_TOKEN_KEY = 'course-shop-refresh';

export async function getInitialState(): Promise<{
  currentUser?: API.CurrentUser;
}> {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (!token) {
    if (window.location.pathname !== '/login') {
      history.push('/login');
    }
    return {};
  }
  try {
    const currentUser = await getCurrentUser();
    return { currentUser };
  } catch {
    if (window.location.pathname !== '/login') {
      history.push('/login');
    }
    return {};
  }
}

export const layout: RunTimeLayoutConfig = ({ initialState }) => {
  return {
    avatarProps: {
      render: () => {
        const user = initialState?.currentUser;
        const menuItems = [
          {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: 'Log out',
            onClick: () => {
              localStorage.removeItem(ACCESS_TOKEN_KEY);
              localStorage.removeItem(REFRESH_TOKEN_KEY);
              history.push('/login');
            },
          },
        ];
        return (
          <Dropdown menu={{ items: menuItems }} placement="bottomRight">
            <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              {user?.avatarUrl ? (
                <Avatar src={user.avatarUrl} />
              ) : (
                <Avatar icon={<UserOutlined />} />
              )}
              <span style={{ color: 'rgba(0,0,0,0.65)' }}>{user?.email ?? 'Admin'}</span>
            </div>
          </Dropdown>
        );
      },
    },
    onPageChange: () => {
      const token = localStorage.getItem(ACCESS_TOKEN_KEY);
      if (!token && window.location.pathname !== '/login') {
        history.push('/login');
      }
    },
  };
};

let isRefreshing = false;
let pendingRequests: Array<(token: string) => void> = [];

export const request: RequestConfig = {
  requestInterceptors: [
    (config: any) => {
      const token = localStorage.getItem(ACCESS_TOKEN_KEY);
      if (token) {
        config.headers = config.headers ?? {};
        config.headers['Authorization'] = `Bearer ${token}`;
      }
      return config;
    },
  ],
  responseInterceptors: [
    // Transform Spring Page { content, totalElements } → ProTable { data, total, success }
    (response: any) => {
      if (
        response &&
        typeof response === 'object' &&
        Array.isArray(response.content) &&
        typeof response.totalElements === 'number'
      ) {
        return { data: response.content, total: response.totalElements, success: true };
      }
      return response;
    },
    async (response: any) => {
      if (response.status === 401) {
        const rToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        if (!rToken) {
          localStorage.removeItem(ACCESS_TOKEN_KEY);
          history.push('/login');
          return response;
        }

        if (isRefreshing) {
          return new Promise((resolve) => {
            pendingRequests.push((newToken: string) => {
              response.config.headers['Authorization'] = `Bearer ${newToken}`;
              resolve(fetch(response.config.url, response.config));
            });
          });
        }

        isRefreshing = true;
        try {
          const result = await refreshToken(rToken);
          const newToken = result?.accessToken;
          if (newToken) {
            localStorage.setItem(ACCESS_TOKEN_KEY, newToken);
            if (result?.refreshToken) {
              localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
            }
            pendingRequests.forEach((cb) => cb(newToken));
            pendingRequests = [];
          } else {
            throw new Error('No token');
          }
        } catch {
          localStorage.removeItem(ACCESS_TOKEN_KEY);
          localStorage.removeItem(REFRESH_TOKEN_KEY);
          message.error('Your session expired. Please sign in again.');
          history.push('/login');
        } finally {
          isRefreshing = false;
        }
      }
      return response;
    },
  ],
};
