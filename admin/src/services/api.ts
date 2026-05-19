import { request } from '@umijs/max';

// Auth
export const login = (data: { email: string; password: string }) =>
  request('/api/auth/login', { method: 'POST', data });

export const refreshToken = (refreshTokenValue: string) =>
  request('/api/auth/refresh', { method: 'POST', data: { refreshToken: refreshTokenValue } });

export const getCurrentUser = () => request<API.CurrentUser>('/api/me');

// Stats
export const getStats = () => request<API.Stats>('/api/admin/stats');

// Catalog - Courses
export const getCourses = (params?: any) =>
  request<API.PageResult<API.Course>>('/api/admin/courses', { params });

export const getCourse = (id: number) =>
  request<API.Course>(`/api/admin/courses/${id}`);

export const createCourse = (data: any) =>
  request<API.Course>('/api/admin/courses', { method: 'POST', data });

export const updateCourse = (id: number, data: any) =>
  request<API.Course>(`/api/admin/courses/${id}`, { method: 'PUT', data });

export const deleteCourse = (id: number) =>
  request(`/api/admin/courses/${id}`, { method: 'DELETE' });

// Catalog - Instructors
export const getInstructors = () =>
  request<API.Instructor[]>('/api/admin/instructors');

export const createInstructor = (data: any) =>
  request<API.Instructor>('/api/admin/instructors', { method: 'POST', data });

export const updateInstructor = (id: number, data: any) =>
  request<API.Instructor>(`/api/admin/instructors/${id}`, { method: 'PUT', data });

export const deleteInstructor = (id: number) =>
  request(`/api/admin/instructors/${id}`, { method: 'DELETE' });

// Catalog - Categories
export const getCategories = () =>
  request<API.Category[]>('/api/admin/categories');

export const createCategory = (data: any) =>
  request<API.Category>('/api/admin/categories', { method: 'POST', data });

export const updateCategory = (id: number, data: any) =>
  request<API.Category>(`/api/admin/categories/${id}`, { method: 'PUT', data });

export const deleteCategory = (id: number) =>
  request(`/api/admin/categories/${id}`, { method: 'DELETE' });

// Catalog - Cohorts
export const getCohorts = (params?: any) =>
  request<API.PageResult<API.Cohort>>('/api/admin/products', { params });

// Knowledge - Documents
export const getDocuments = (params?: any) =>
  request<API.PageResult<API.Document>>('/api/admin/documents', { params });

export const uploadDocuments = (formData: FormData, category: string) =>
  request(`/api/admin/documents/upload?category=${category}`, {
    method: 'POST',
    data: formData,
    requestType: 'form',
  });

export const deleteDocument = (id: number) =>
  request(`/api/admin/documents/${id}`, { method: 'DELETE' });

export const reindexAll = () =>
  request('/api/admin/documents/reindex-all', { method: 'POST' });

export const reindexDocument = (id: number) =>
  request(`/api/admin/documents/${id}/reindex`, { method: 'POST' });

// Knowledge - Pages
export const getKnowledgePages = (params?: any) =>
  request<API.PageResult<API.KnowledgePage>>('/api/admin/knowledge-pages', { params });

export const createKnowledgePage = (data: any) =>
  request<API.KnowledgePage>('/api/admin/knowledge-pages', { method: 'POST', data });

export const updateKnowledgePage = (id: number, data: any) =>
  request<API.KnowledgePage>(`/api/admin/knowledge-pages/${id}`, { method: 'PUT', data });

export const deleteKnowledgePage = (id: number) =>
  request(`/api/admin/knowledge-pages/${id}`, { method: 'DELETE' });

// AI - Conversations
export const getConversations = (params?: any) =>
  request<API.PageResult<API.Conversation>>('/api/admin/conversations', { params });

export const getConversation = (id: number) =>
  request<{ conversation: API.Conversation; messages: API.ConversationMessage[] }>(
    `/api/admin/conversations/${id}`,
  );

export const getConversationTraces = (id: number) =>
  request<API.AgentTrace[]>(`/api/admin/conversations/${id}/traces`);

// Users
export const getUsers = (params?: any) =>
  request<API.PageResult<API.User>>('/api/admin/users', { params });

export const getUser = (id: number) => request<API.User>(`/api/admin/users/${id}`);

export const updateUserRole = (id: number, role: string) =>
  request(`/api/admin/users/${id}/role`, { method: 'PUT', data: { role } });

export const adjustWallet = (id: number, data: { amountMinor: number; note: string }) =>
  request(`/api/admin/users/${id}/wallet/adjust`, { method: 'POST', data });
