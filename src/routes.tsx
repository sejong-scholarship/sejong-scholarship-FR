import { lazy, Suspense } from 'react';
import type { RouteObject } from 'react-router';
import { RequireAuth } from './auth/RequireAuth';
import { Layout } from './components/Layout';
import { RouteError } from './components/RouteError';
import { LoadingState } from './components/status';
import { AdminCollectionPage } from './pages/admin/AdminCollectionPage';
import { AdminHomePage } from './pages/admin/AdminHomePage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminNoticeDetailPage } from './pages/admin/AdminNoticeDetailPage';
import { AdminReviewPage } from './pages/admin/AdminReviewPage';
import { AdminScholarshipNewPage } from './pages/admin/AdminScholarshipNewPage';
import { CalendarPage } from './pages/CalendarPage';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ScholarshipDetailPage } from './pages/ScholarshipDetailPage';
import { ScholarshipListPage } from './pages/ScholarshipListPage';

// 프로필 화면은 엑셀 파서(xlsx)까지 이어지므로 처음 들어갈 때 내려받는다.
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <ScholarshipListPage /> },
      { path: 'scholarships/:id', element: <ScholarshipDetailPage /> },
      { path: 'signup', element: <SignupPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'verify-email', element: <VerifyEmailPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            path: 'profile',
            element: (
              <Suspense fallback={<LoadingState />}>
                <ProfilePage />
              </Suspense>
            ),
          },
        ],
      },
      { path: 'calendar', element: <CalendarPage /> },
      {
        path: 'admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminHomePage /> },
          { path: 'collection', element: <AdminCollectionPage /> },
          { path: 'scholarships/new', element: <AdminScholarshipNewPage /> },
          { path: 'review', element: <AdminReviewPage /> },
          { path: 'review/:id', element: <AdminNoticeDetailPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
