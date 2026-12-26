import { lazy } from 'react';
import { Outlet, type RouteObject } from 'react-router';
import { PageCrashed } from '@/components/shared/ErrorBoundary';
import { ProtectedRoute, RequirePermission, RequireSuperAdmin } from '@/features/auth/guards';
import { LoginPage } from '@/features/auth/LoginPage';
import { ForgotPasswordPage, ResetPasswordPage } from '@/features/auth/PasswordResetPages';
import { PORTALS } from '@/config/portals';
import { useAppSelector } from '@/app/store';
import { Navigate } from 'react-router';
import { STOCK_VIEWS } from '@/config/navigation';
import { AppLayout } from '@/layouts/AppLayout';
import { DashboardPage } from '@/pages/DashboardPage';
import { NotFoundPage } from '@/pages/StatusPages';

// Loaded on first visit to keep the initial download small.
const AccountPage = lazy(() => import('@/pages/AccountPage').then((m) => ({ default: m.AccountPage })));
const AuditLogPage = lazy(() => import('@/pages/AuditLogPage').then((m) => ({ default: m.AuditLogPage })));
const UsersPage = lazy(() => import('@/pages/UsersPage').then((m) => ({ default: m.UsersPage })));

const ApprovalsPage = lazy(() => import('@/features/approvals/ApprovalsPage').then((m) => ({ default: m.ApprovalsPage })));
const MastersIndexPage = lazy(() => import('@/features/masters/MastersIndexPage').then((m) => ({ default: m.MastersIndexPage })));
const MasterPage = lazy(() => import('@/features/masters/MasterPage').then((m) => ({ default: m.MasterPage })));
const StockOverviewPage = lazy(() => import('@/features/stock/StockOverviewPage').then((m) => ({ default: m.StockOverviewPage })));
const ReportsPage = lazy(() => import('@/features/admin/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const operationPage = (name: 'OperationListPage' | 'OperationNewPage' | 'OperationEditPage' | 'OperationDetailPage') =>
  lazy(() => import('@/features/operations/Pages').then((m) => ({ default: m[name] })));
const OperationListPage = operationPage('OperationListPage');
const OperationNewPage = operationPage('OperationNewPage');
const OperationEditPage = operationPage('OperationEditPage');
const OperationDetailPage = operationPage('OperationDetailPage');
const ReportPage = lazy(() => import('@/features/operations/Reports').then((m) => ({ default: m.ReportPage })));
const ProductionDashboard = lazy(() => import('@/features/production/ProductionDashboard').then((m) => ({ default: m.ProductionDashboard })));
const WorkflowPage = lazy(() => import('@/features/operations/Workflow').then((m) => ({ default: m.WorkflowPage })));
const PortalHome = lazy(() => import('@/features/portals/PortalHome').then((m) => ({ default: m.PortalHome })));
const DashboardView = lazy(() => import('@/features/dashboards/DashboardView').then((m) => ({ default: m.DashboardView })));
const RolesPage = lazy(() => import('@/features/admin/RolesPage').then((m) => ({ default: m.RolesPage })));
const WorkflowsPage = lazy(() => import('@/features/admin/WorkflowsPage').then((m) => ({ default: m.WorkflowsPage })));
const SettingsPage = lazy(() => import('@/features/admin/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const SystemPage = lazy(() => import('@/features/admin/SystemPage').then((m) => ({ default: m.SystemPage })));

const guarded = (path: string, crumb: string, permission: string, page: React.ReactNode): RouteObject => ({
  path,
  handle: { crumb },
  element: <RequirePermission permission={permission}>{page}</RequirePermission>,
});

/** Home is the portal's own page when signed in through a portal. */
function Home() {
  const portal = useAppSelector((s) => s.auth.user?.portal);
  return portal ? <Navigate to={`/${portal}/dashboard`} replace /> : <DashboardPage />;
}

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage />, errorElement: <PageCrashed /> },
  ...PORTALS.map((p) => ({ path: `/${p.key}/login`, element: <LoginPage key={p.key} portal={p.key} />, errorElement: <PageCrashed /> })),
  { path: '/forgot-password', element: <ForgotPasswordPage />, errorElement: <PageCrashed /> },
  { path: '/reset-password', element: <ResetPasswordPage />, errorElement: <PageCrashed /> },
  {
    element: <ProtectedRoute />,
    errorElement: <PageCrashed />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: '/',
            element: <Outlet />,
            handle: { crumb: 'Home' },
            children: [
              { index: true, element: <Home /> },
              ...PORTALS.map((p) => ({ path: `${p.key}/dashboard`, handle: { crumb: p.name }, element: <PortalHome key={p.key} portal={p.key} /> })),
              {
                path: 'admin',
                handle: { crumb: 'Administration' },
                children: [
                  guarded('roles', 'Roles', 'roles.view', <RolesPage />),
                  guarded('workflows', 'Workflows', 'workflows.view', <WorkflowsPage />),
                  guarded('settings', 'Settings', 'settings.view', <SettingsPage />),
                  guarded('system', 'System activity', 'monitoring.view', <SystemPage />),
                  {
                    path: 'users',
                    handle: { crumb: 'Users' },
                    element: (
                      <RequirePermission permission="users.view">
                        <UsersPage />
                      </RequirePermission>
                    ),
                  },
                  {
                    path: 'audit-log',
                    handle: { crumb: 'Audit log' },
                    element: (
                      <RequirePermission permission="audit.view">
                        <AuditLogPage />
                      </RequirePermission>
                    ),
                  },
                ],
              },
              { path: 'dashboards/:key', handle: { crumb: 'Dashboard' }, element: <DashboardView /> },
              { path: 'approvals', handle: { crumb: 'Approvals' }, element: <ApprovalsPage /> },
              {
                path: 'stock',
                handle: { crumb: 'Stock overview' },
                element: (
                  <RequirePermission anyOf={STOCK_VIEWS}>
                    <StockOverviewPage />
                  </RequirePermission>
                ),
              },
              guarded('workflow', 'Workflow tracker', 'gate-inwards.view', <WorkflowPage />),
              guarded('production', 'Production dashboard', 'production-entries.view', <ProductionDashboard />),
              {
                path: 'reports',
                handle: { crumb: 'Reports' },
                children: [
                  { index: true, element: <ReportsPage /> },
                  { path: 'rm/:report', element: <ReportPage /> },
                ],
              },
              {
                path: 'ops/:kind',
                handle: { crumb: 'Operations' },
                children: [
                  { index: true, element: <OperationListPage /> },
                  { path: 'new', element: <OperationNewPage /> },
                  { path: ':id', element: <OperationDetailPage /> },
                  { path: ':id/edit', element: <OperationEditPage /> },
                ],
              },
              {
                path: 'masters',
                handle: { crumb: 'Master data' },
                element: (
                  <RequireSuperAdmin>
                    <Outlet />
                  </RequireSuperAdmin>
                ),
                children: [
                  { index: true, element: <MastersIndexPage /> },
                  { path: ':kind', element: <MasterPage /> },
                ],
              },
              { path: 'account', handle: { crumb: 'My account' }, element: <AccountPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
];
