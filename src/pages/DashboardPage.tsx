import { t } from '@/i18n';
import { ArrowRight, CheckSquare, Database, LayoutDashboard, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useAppSelector } from '@/app/store';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatTile } from '@/components/shared/StatTile';
import { ErrorState, LoadingState } from '@/components/shared/States';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PORTALS } from '@/config/portals';
import { useDashboards } from '@/features/dashboards/DashboardView';
import { RecentWorkflow } from '@/features/operations/Workflow';

interface Overview {
  pendingForMe: number;
  users: { total: number; active: number } | null;
  masters: { kind: string; label: string; total: number }[];
}

function SystemStatus() {
  const { data, error, isLoading, refetch } = api.useReadinessQuery(undefined, { pollingInterval: 30_000 });
  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  return (
    <ul className="divide-y">
      {(
        [
          ['Database', data.database],
          ['Cache and job queue', data.redis],
        ] as const
      ).map(([label, state]) => (
        <li key={label} className="flex items-center justify-between gap-3 py-2.5 font-medium first:pt-0 last:pb-0">
          {t(label)}
          <Badge tone={state === 'up' ? 'success' : 'danger'}>{state === 'up' ? t('Working') : t('Down')}</Badge>
        </li>
      ))}
    </ul>
  );
}

// Live figures only. Stock and production appear with the modules that produce them.
export function DashboardPage() {
  const user = useAppSelector((s) => s.auth.user);
  const { data, error, refetch } = api.useGetQuery({ url: '/admin/overview' });
  const overview = data?.data as Overview | undefined;
  const dashboards = useDashboards();
  const records = overview?.masters.reduce((n, m) => n + m.total, 0);

  return (
    <>
      <PageHeader title={t('Welcome, {name}', { name: user?.name ?? '' })} description={t('Operational overview.')} />
      {error && <ErrorState message={errorMessage(error)} onRetry={refetch} />}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile label={t('Waiting for me')} value={overview?.pendingForMe ?? '…'} note={t('Approvals to decide')} icon={CheckSquare} tone={overview?.pendingForMe ? 'warning' : 'default'} to="/approvals" linkLabel={t('Pending approvals')} />
        <StatTile label={t('Your roles')} value={user?.roles.length ?? 0} note={user?.roles.map((r) => t(r.name)).join(', ') || t('No role')} icon={ShieldCheck} to="/account" />
        {overview?.users && <StatTile label={t('Active users')} value={overview.users.active} note={t('{active} of {total} users active', { active: overview.users.active, total: overview.users.total })} icon={Users} tone="success" to="/admin/users" />}
        {records !== undefined && overview!.masters.length > 0 && <StatTile label={t('Master records')} value={records} note={t('Across {count} registers', { count: overview!.masters.length })} icon={Database} to="/masters" />}
      </div>

      {dashboards.length > 0 && (
        <section className="mt-7">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('Your dashboards')}</p>
          <nav aria-label={t('Dashboards')} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            {dashboards.map((d) => (
              <Link key={d.key} to={`/dashboards/${d.key}`} className="tile-link group flex items-center gap-3 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <LayoutDashboard className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 font-semibold leading-snug">{t('{name} dashboard', { name: t(d.label) })}</span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" aria-hidden />
              </Link>
            ))}
          </nav>
        </section>
      )}

      {user?.roles.some((r) => r.code === 'SUPER_ADMIN' || r.code === 'ADMIN') && (
        <div className="mt-7 empty:hidden">
          <RecentWorkflow />
        </div>
      )}

      {user?.roles.some((r) => r.code === 'SUPER_ADMIN') && (
        <Card className="mt-7">
          <CardHeader>
            <CardTitle>{t('Department portals')}</CardTitle>
          </CardHeader>
          <CardContent>
            <nav aria-label={t('Department portals')} className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-5">
              {PORTALS.map((p) => (
                <Link key={p.key} to={`/${p.key}/login`} className="text-link">
                  {t(p.name)}
                </Link>
              ))}
            </nav>
          </CardContent>
        </Card>
      )}

      <div className="mt-7 grid grid-cols-1 gap-4 xl:grid-cols-3">
        {overview && overview.masters.length > 0 && (
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle>{t('Master data')}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-px bg-border p-0 sm:grid-cols-3 lg:grid-cols-4">
              {overview.masters.map((m) => (
                <Link key={m.kind} to={`/masters/${m.kind}`} className="group bg-card p-4 transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                  <span className="block text-xl font-bold tabular-nums group-hover:text-primary">{m.total}</span>
                  <span className="text-[13px] text-muted-foreground">{t(m.label)}</span>
                </Link>
              ))}
              {/* Blank cells finish the last row, so no grey block shows between the lines. */}
              {Array.from({ length: (4 - (overview.masters.length % 4)) % 4 }, (_, i) => (
                <span key={i} className="hidden bg-card lg:block" aria-hidden />
              ))}
            </CardContent>
          </Card>
        )}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{t('Your access')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="font-semibold">{user?.organization.name}</p>
              <div className="flex flex-wrap gap-1.5">
                {user?.roles.map((r) => (
                  <Badge key={r.code} tone="info">
                    {t(r.name)}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t('System status')}</CardTitle>
            </CardHeader>
            <CardContent>
              <SystemStatus />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
