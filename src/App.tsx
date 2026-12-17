import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { FullScreenLoader } from './components/FullScreenLoader';
import { RequireRole } from './components/RequireRole';
import { PageSkeleton } from './components/ui/Skeleton';
import { homePathFor, useAuth } from './hooks/useAuth';
import { AppLayout } from './layouts/AppLayout';
import { env } from './lib/env';
import { ConfigErrorPage } from './pages/ConfigErrorPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Dashboards are split out so the login screen loads without the charting code.
const ManagerDashboardPage = lazy(() => import('./pages/manager/ManagerDashboardPage').then((m) => ({ default: m.ManagerDashboardPage })));
const TeamPage = lazy(() => import('./pages/manager/TeamPage').then((m) => ({ default: m.TeamPage })));
const EmployeeDetailPage = lazy(() => import('./pages/manager/EmployeeDetailPage').then((m) => ({ default: m.EmployeeDetailPage })));
const ReviewsPage = lazy(() => import('./pages/manager/ReviewsPage').then((m) => ({ default: m.ReviewsPage })));
const ReviewFormPage = lazy(() => import('./pages/manager/ReviewFormPage').then((m) => ({ default: m.ReviewFormPage })));
const MyOverviewPage = lazy(() => import('./pages/employee/MyOverviewPage').then((m) => ({ default: m.MyOverviewPage })));
const MyTimelinePage = lazy(() => import('./pages/employee/MyTimelinePage').then((m) => ({ default: m.MyTimelinePage })));
const MyInsightsPage = lazy(() => import('./pages/employee/MyInsightsPage').then((m) => ({ default: m.MyInsightsPage })));

function RootRedirect() {
  const { state } = useAuth();
  if (state.status === 'loading') return <FullScreenLoader />;
  return <Navigate to={state.status === 'signed_in' ? homePathFor(state.profile.role) : '/login'} replace />;
}

const page = (element: React.ReactNode) => <Suspense fallback={<PageSkeleton />}>{element}</Suspense>;

export default function App() {
  if (!env.isConfigured) return <ConfigErrorPage />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/manager"
          element={
            <RequireRole role="manager">
              <AppLayout />
            </RequireRole>
          }
        >
          <Route index element={page(<ManagerDashboardPage />)} />
          <Route path="team" element={page(<TeamPage />)} />
          <Route path="team/:employeeId" element={page(<EmployeeDetailPage />)} />
          <Route path="reviews" element={page(<ReviewsPage />)} />
          <Route path="reviews/new" element={page(<ReviewFormPage />)} />
          <Route path="reviews/:reviewId/edit" element={page(<ReviewFormPage />)} />
        </Route>

        <Route
          path="/me"
          element={
            <RequireRole role="employee">
              <AppLayout />
            </RequireRole>
          }
        >
          <Route index element={page(<MyOverviewPage />)} />
          <Route path="timeline" element={page(<MyTimelinePage />)} />
          <Route path="insights" element={page(<MyInsightsPage />)} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
