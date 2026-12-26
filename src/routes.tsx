import type { RouteObject } from 'react-router';
import { RequireAuth } from './auth/RequireAuth';
import { RequireVerified } from './auth/RequireVerified';
import { Layout } from './components/Layout';
import { PlainPage } from './components/PlainPage';
import { RouteError } from './components/RouteError';
import { AdminCollectionPage } from './pages/admin/AdminCollectionPage';
import { AdminHomePage } from './pages/admin/AdminHomePage';
import { AdminLabelingPage } from './pages/admin/AdminLabelingPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminNoticeDetailPage } from './pages/admin/AdminNoticeDetailPage';
import { AdminReviewPage } from './pages/admin/AdminReviewPage';
import { AdminScholarshipNewPage } from './pages/admin/AdminScholarshipNewPage';
import { AdminStructuringPage } from './pages/admin/AdminStructuringPage';
import { CalendarPage } from './pages/CalendarPage';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { WithdrawPage } from './pages/auth/WithdrawPage';
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage';
import { LazyProfilePage } from './pages/LazyProfilePage';
import { PrivacyPage } from './pages/legal/PrivacyPage';
import { TermsPage } from './pages/legal/TermsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ScholarshipDetailPage } from './pages/ScholarshipDetailPage';
import { ScholarshipListPage } from './pages/ScholarshipListPage';
import { VerifyStudentEmailPage } from './pages/student/VerifyStudentEmailPage';
import { VerifyStudentPage } from './pages/student/VerifyStudentPage';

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
          { path: 'verify-student', element: <VerifyStudentPage /> },
          {
            path: 'verify-student-email',
            element: <VerifyStudentEmailPage />,
          },
          {
            element: <RequireVerified />,
            children: [{ path: 'profile', element: <LazyProfilePage /> }],
          },
        ],
      },
      { path: 'withdraw', element: <WithdrawPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'terms', element: <TermsPage /> },
      { path: 'privacy', element: <PrivacyPage /> },
      {
        element: <PlainPage />,
        children: [
          { path: 'admin/login', element: <AdminLoginPage /> },
          {
            path: 'admin',
            element: <AdminLayout />,
            children: [
              { index: true, element: <AdminHomePage /> },
              { path: 'collection', element: <AdminCollectionPage /> },
              { path: 'structuring', element: <AdminStructuringPage /> },
              {
                path: 'scholarships/new',
                element: <AdminScholarshipNewPage />,
              },
              { path: 'labeling', element: <AdminLabelingPage /> },
              { path: 'review', element: <AdminReviewPage /> },
              { path: 'review/:id', element: <AdminNoticeDetailPage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
