import { t } from '@/i18n';
import { Download, Table2 } from 'lucide-react';
import { Link } from 'react-router';
import { useAppSelector } from '@/app/store';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/States';
import { useDownload } from '@/components/shared/useAction';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDefinitions } from '@/features/masters/display';
import { useReports } from '@/features/operations/Reports';

export function ReportsPage() {
  const permissions = useAppSelector((s) => s.auth.user?.permissions ?? []);
  const { definitions } = useDefinitions();
  const [download, busy] = useDownload();
  const { reports: rmReports } = useReports();

  const reports = [
    { label: 'Users', url: '/users/export', file: 'users.csv', permission: 'users.export' },
    { label: 'Approval history', url: '/approvals/export', file: 'approvals.csv', permission: 'approvals.export' },
    { label: 'Audit log', url: '/audit-logs/export', file: 'audit-log.csv', permission: 'audit.export' },
    ...definitions.map((d) => ({ label: d.label, url: `/masters/${d.kind}/export`, file: `${d.kind}.csv`, permission: `${d.kind}.export` })),
  ].filter((r) => permissions.includes(r.permission));

  return (
    <>
      <PageHeader title={t('Reports')} description={t('Operational reports, and CSV downloads of master data.')} />
      {[...new Set(rmReports.map((r) => r.group))].map((group) => (
        <Card key={group} className="mb-5">
          <CardHeader>
            <CardTitle>{t(group)}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {rmReports
              .filter((r) => r.group === group)
              .map((r) => (
                <Button key={r.key} variant="outline" className="group h-auto min-h-12 justify-start gap-3 whitespace-normal py-2.5 text-left hover:border-primary/40 hover:bg-accent/50 [&_svg]:text-primary" asChild>
                  <Link to={`/reports/rm/${r.key}`}>
                    <Table2 /> {t(r.label)}
                  </Link>
                </Button>
              ))}
          </CardContent>
        </Card>
      ))}
      {!reports.length && !rmReports.length ? (
        <EmptyState title={t('No reports available')} hint={t('Your roles do not include any export permission.')} />
      ) : !reports.length ? null : (
        <Card>
          <CardHeader>
            <CardTitle>{t('Downloads')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {reports.map((r) => (
              <Button key={r.url} variant="outline" className="h-auto min-h-12 justify-start gap-3 whitespace-normal py-2.5 text-left hover:border-primary/40 hover:bg-accent/50 [&_svg]:text-primary" disabled={busy} onClick={() => download({ url: r.url, filename: r.file })}>
                <Download /> {t(r.label)}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}
