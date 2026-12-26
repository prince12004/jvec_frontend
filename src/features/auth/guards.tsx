import { t } from '@/i18n';
import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAppDispatch, useAppSelector } from '@/app/store';
import { portalOf } from '@/config/portals';
import { ErrorState, LoadingState } from '@/components/shared/States';
import { ForbiddenPage } from '@/pages/StatusPages';
import { restoring } from './authSlice';
import { restoreSession } from './session';

// These guards shape the interface only. The API enforces every permission itself.

export function ProtectedRoute() {
  const status = useAppSelector((s) => s.auth.status);
  const dispatch = useAppDispatch();
  const location = useLocation();
  const lastPortal = useAppSelector((s) => s.auth.lastPortal);

  if (status === 'loading') return <LoadingState label={t('Restoring your session…')} />;
  if (status === 'unreachable') {
    return (
      <ErrorState
        message={t('Cannot reach the server.')}
        onRetry={() => {
          dispatch(restoring());
          void restoreSession(dispatch);
        }}
      />
    );
  }
  if (status === 'anonymous') {
    const wanted = portalOf(location.pathname.split('/')[1]);
    const portal = location.pathname.endsWith('/dashboard') && wanted ? wanted.key : portalOf(lastPortal)?.key;
    return <Navigate to={portal ? `/${portal}/login` : '/login'} replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

export function usePermission(permission?: string) {
  const permissions = useAppSelector((s) => s.auth.user?.permissions);
  return !permission || !!permissions?.includes(permission);
}

/** Needs the permission, or with `anyOf` at least one of them. */
export function RequirePermission({ permission, anyOf, children }: { permission?: string; anyOf?: string[]; children: ReactNode }) {
  const held = useAppSelector((s) => s.auth.user?.permissions ?? []);
  const allowed = (!permission || held.includes(permission)) && (!anyOf || anyOf.some((p) => held.includes(p)));
  return allowed ? <>{children}</> : <ForbiddenPage />;
}

/** Super Admin, and not while working inside a department's portal. */
export const useIsSuperAdmin = () =>
  useAppSelector((s) => {
    const user = s.auth.user;
    return Boolean(user?.roles.some((r) => r.code === 'SUPER_ADMIN') && (!user.portal || user.portal === 'super-admin'));
  });

export function RequireSuperAdmin({ children }: { children: ReactNode }) {
  return useIsSuperAdmin() ? <>{children}</> : <ForbiddenPage />;
}
