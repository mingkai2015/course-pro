import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ConfigProvider, App as AntApp } from 'antd';
import enUS from 'antd/locale/en_US';
import dayjs from 'dayjs';
import 'dayjs/locale/en';
import './index.css';
import { Layout } from './components/Layout';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { CoursesPage } from './pages/CoursesPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { LoginPage } from './pages/LoginPage';
import { MyCoursesPage } from './pages/MyCoursesPage';
import { RegisterPage } from './pages/RegisterPage';
import { WalletPage } from './pages/WalletPage';
import { CampusDetailPage } from './pages/CampusDetailPage';
import { ContentHubPage } from './pages/ContentHubPage';
import { ContentModulePage } from './pages/ContentModulePage';
import { ContentPageDetailPage } from './pages/ContentPageDetailPage';
import { InstructorDetailPage } from './pages/InstructorDetailPage';
import { InstructorLayout } from './pages/instructor/InstructorLayout';
import { TodayLessonsPage } from './pages/instructor/TodayLessonsPage';
import { LeavesPage } from './pages/instructor/LeavesPage';
import { useAuthStore } from './store/auth';

dayjs.locale('en');

const queryClient = new QueryClient();

function PrivateRoute({ children }: { children: ReactNode }) {
  const token = useAuthStore((s) => s.token);
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function InstructorRoute({ children }: { children: ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.role);
  if (!token) return <Navigate to="/login" replace />;
  if (role !== 'INSTRUCTOR' && role !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <ConfigProvider
      locale={enUS}
      theme={{
        token: {
          borderRadius: 8,
          fontFamily: '"Noto Sans SC", PingFang SC, Microsoft YaHei, sans-serif',
        },
        components: {
          Button: {
            primaryShadow: 'none',
          },
        },
      }}
    >
      <AntApp>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <Routes>
              {/* Instructor portal: standalone shell (no storefront nav) */}
              <Route
                path="/instructor"
                element={
                  <InstructorRoute>
                    <InstructorLayout />
                  </InstructorRoute>
                }
              >
                <Route index element={<TodayLessonsPage />} />
                <Route path="leaves" element={<LeavesPage />} />
              </Route>

              <Route element={<Layout />}>
                <Route path="/" element={<CoursesPage />} />
                <Route path="/courses/:id" element={<CourseDetailPage />} />
                <Route path="/content/page/:slug" element={<ContentPageDetailPage />} />
                <Route path="/content/campus/:slug" element={<CampusDetailPage />} />
                <Route path="/content/instructor/:id" element={<InstructorDetailPage />} />
                <Route path="/content" element={<ContentHubPage />} />
                <Route path="/content/:moduleCode" element={<ContentModulePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/wallet"
                  element={
                    <PrivateRoute>
                      <WalletPage />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <PrivateRoute>
                      <CheckoutPage />
                    </PrivateRoute>
                  }
                />
                <Route
                  path="/my-courses"
                  element={
                    <PrivateRoute>
                      <MyCoursesPage />
                    </PrivateRoute>
                  }
                />
              </Route>
            </Routes>
          </BrowserRouter>
        </QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  );
}
