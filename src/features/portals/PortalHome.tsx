import { t } from '@/i18n';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { useAppSelector } from '@/app/store';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState } from '@/components/shared/States';
import { Button } from '@/components/ui/button';
import { visibleNavigation } from '@/config/navigation';
import { useIsSuperAdmin } from '@/features/auth/guards';
import { portalOf, type PortalKey } from '@/config/portals';
import { DashboardView, useDashboards } from '@/features/dashboards/DashboardView';
import { ForbiddenPage } from '@/pages/StatusPages';
import { useSwitchPortal } from './useSwitchPortal';

/** A portal's home: its department dashboard and the screens it opens. */
export function PortalHome({ portal: key }: { portal: PortalKey }) {
  const user = useAppSelector((s) => s.auth.user)!;
  const dashboards = useDashboards();
  const [open, switching] = useSwitchPortal();
  const superAdmin = useIsSuperAdmin();
  const portal = portalOf(key)!;
  const name = t('{name} portal', { name: t(portal.name) });

  if (user.portal !== key) {
    if (!user.portals?.includes(key)) return <ForbiddenPage />;
    return (
      <ErrorState message={t('You are not in the {name} portal at the moment.', { name: t(portal.name) })}>
        <Button size="sm" loading={switching} onClick={() => void open(key)}>
          {t('Open the {name} portal', { name: t(portal.name) })}
        </Button>
      </ErrorState>
    );
  }

  const links = visibleNavigation(user.permissions, superAdmin)
    .flatMap((group) => group.items)
    .filter((item) => item.to !== '/' && item.to !== '/account');
  const hasBoard = dashboards.some((d) => d.key === portal.dashboard);

  return (
    <>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">{name}</p>
      {hasBoard ? <DashboardView board={portal.dashboard!} /> : <PageHeader title={t('Welcome, {name}', { name: user.name })} />}
      {key === 'emre' && (
        <p role="status" className="mt-4 rounded-lg border border-warning/35 bg-warning/[0.06] p-4 text-sm">
          {t('The purpose of this portal has not been confirmed yet, so it has no screens of its own.')}
        </p>
      )}
      {links.length > 0 && (
        <section className="mt-7">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('Your screens')}</p>
          <nav aria-label={t('Your screens')} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {links.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="tile-link group flex items-center gap-3 p-4">
                <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1 font-semibold leading-snug">{t(label)}</span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            ))}
          </nav>
        </section>
      )}
    </>
  );
}
