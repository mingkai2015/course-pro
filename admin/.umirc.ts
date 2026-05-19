import { defineConfig } from '@umijs/max';

export default defineConfig({
  antd: {},
  access: {},
  model: {},
  initialState: {},
  request: {},
  layout: {
    title: 'Training Center Admin',
  },
  proxy: {
    '/api': {
      target: 'http://localhost:8081',
      changeOrigin: true,
    },
  },
  routes: [
    { path: '/login', component: 'login', layout: false },
    { path: '/', redirect: '/dashboard' },
    {
      path: '/dashboard',
      name: 'Overview',
      icon: 'DashboardOutlined',
      component: 'dashboard',
    },
    {
      path: '/catalog',
      name: 'Catalog',
      icon: 'BookOutlined',
      routes: [
        { path: '/catalog/courses', name: 'Courses', component: 'catalog/courses' },
        { path: '/catalog/cohorts', name: 'Cohorts', component: 'catalog/cohorts' },
        { path: '/catalog/instructors', name: 'Instructors', component: 'catalog/instructors' },
        { path: '/catalog/categories', name: 'Categories', component: 'catalog/categories' },
      ],
    },
    {
      path: '/knowledge',
      name: 'Knowledge base',
      icon: 'FolderOutlined',
      routes: [
        { path: '/knowledge/documents', name: 'Documents', component: 'knowledge/documents' },
        { path: '/knowledge/pages', name: 'Site pages', component: 'knowledge/pages' },
      ],
    },
    {
      path: '/ai',
      name: 'AI assistant',
      icon: 'RobotOutlined',
      routes: [
        { path: '/ai/conversations', name: 'Conversations', component: 'ai/conversations' },
        { path: '/ai/conversations/:id', component: 'ai/conversations/[id]', hideInMenu: true },
      ],
    },
    { path: '/users', name: 'Users', icon: 'TeamOutlined', component: 'users' },
  ],
});
