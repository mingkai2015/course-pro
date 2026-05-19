import { defineConfig } from '@umijs/max';

export default defineConfig({
  antd: {},
  access: {},
  model: {},
  initialState: {},
  request: {},
  layout: {
    title: '教培管理系统',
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
      name: '数据概览',
      icon: 'DashboardOutlined',
      component: 'dashboard',
    },
    {
      path: '/catalog',
      name: '课程目录',
      icon: 'BookOutlined',
      routes: [
        { path: '/catalog/courses', name: '课程管理', component: 'catalog/courses' },
        { path: '/catalog/cohorts', name: '班期管理', component: 'catalog/cohorts' },
        { path: '/catalog/instructors', name: '讲师管理', component: 'catalog/instructors' },
        { path: '/catalog/categories', name: '分类管理', component: 'catalog/categories' },
      ],
    },
    {
      path: '/knowledge',
      name: '知识库',
      icon: 'FolderOutlined',
      routes: [
        { path: '/knowledge/documents', name: '文档管理', component: 'knowledge/documents' },
        { path: '/knowledge/pages', name: '内容页面', component: 'knowledge/pages' },
      ],
    },
    {
      path: '/ai',
      name: 'AI 助手',
      icon: 'RobotOutlined',
      routes: [
        { path: '/ai/conversations', name: '对话记录', component: 'ai/conversations' },
        { path: '/ai/conversations/:id', component: 'ai/conversations/[id]', hideInMenu: true },
      ],
    },
    { path: '/users', name: '用户管理', icon: 'TeamOutlined', component: 'users' },
  ],
});
