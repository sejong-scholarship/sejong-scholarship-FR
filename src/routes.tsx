import type { RouteObject } from 'react-router';
import { Layout } from './components/Layout';
import { RouteError } from './components/RouteError';
import { AdminCollectionPage } from './pages/admin/AdminCollectionPage';
import { AdminHomePage } from './pages/admin/AdminHomePage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminReviewPage } from './pages/admin/AdminReviewPage';
import { AdminScholarshipNewPage } from './pages/admin/AdminScholarshipNewPage';
import { CalendarPage } from './pages/CalendarPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProfilePage } from './pages/ProfilePage';
import { ScholarshipDetailPage } from './pages/ScholarshipDetailPage';
import { ScholarshipListPage } from './pages/ScholarshipListPage';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <ScholarshipListPage /> },
      { path: 'scholarships/:id', element: <ScholarshipDetailPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'calendar', element: <CalendarPage /> },
      {
        path: 'admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminHomePage /> },
          { path: 'collection', element: <AdminCollectionPage /> },
          { path: 'scholarships/new', element: <AdminScholarshipNewPage /> },
          { path: 'review', element: <AdminReviewPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
