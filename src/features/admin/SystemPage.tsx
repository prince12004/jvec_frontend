import { t } from '@/i18n';
import { AlertOctagon, Cpu, Database, Layers, LogIn, ShieldAlert } from 'lucide-react';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState, LoadingState } from '@/components/shared/States';
import { StatTile } from '@/components/shared/StatTile';
import { useAction } from '@/components/shared/useAction';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePermission } from '@/features/auth/guards';
import { formatBytes, formatDateTime } from '@/lib/format';

interface Monitoring {
  database: string;
  redis: string;
  workersRunning: number;
  last24Hours: { signIns: number; failedSignIns: number; auditEntries: number };
  jobs: Record<string, number>;
  sessions: { id: string; user: string; ipAddress: string | null; lastUsedAt: string }[];
}
interface Backup {
  _id?: string;
  id: string;
  startedAt: string;
  status: string;
  collections: number;
  documents: number;
  bytes: number;
  error: string | null;
}

function Activity() {
  const { data, error, refetch } = api.useGetQuery({ url: '/admin/monitoring' }, { pollingInterval: 30_000 });
  if (error) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  if (!data) return <LoadingState />;
  const m = data.data as Monitoring;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile label={t('Database')} value={t(m.database)} icon={Database} tone={m.database === 'up' ? 'success' : 'danger'} />
        <StatTile label={t('Cache and queue')} value={t(m.redis)} icon={Layers} tone={m.redis === 'up' ? 'success' : 'danger'} />
        <StatTile label={t('Workers running')} value={m.workersRunning} icon={Cpu} tone={m.workersRunning ? 'success' : 'danger'} />
        <StatTile label={t('Sign-ins, 24 h')} value={m.last24Hours.signIns} icon={LogIn} />
        <StatTile label={t('Failed sign-ins, 24 h')} value={m.last24Hours.failedSignIns} icon={ShieldAlert} tone={m.last24Hours.failedSignIns ? 'warning' : 'default'} />
        <StatTile label={t('Failed jobs')} value={m.jobs.failed ?? 0} icon={AlertOctagon} tone={m.jobs.failed ? 'danger' : 'default'} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t('Signed-in sessions')}</CardTitle>
        </CardHeader>
        <DataTable
          caption={t('Active sessions')}
          rows={m.sessions}
          rowKey={(s) => s.id}
          columns={[
            { key: 'user', header: 'User', cell: (s) => s.user },
            { key: 'ip', header: 'Address', cell: (s) => s.ipAddress ?? '—' },
            { key: 'used', header: 'Last active', cell: (s) => formatDateTime(s.lastUsedAt) },
          ]}
        />
      </Card>
    </div>
  );
}

function Backups() {
  const canRun = usePermission('backups.create');
  const { data, error, isLoading, refetch } = api.useGetQuery({ url: '/admin/backups' }, { pollingInterval: 15_000 });
  const [run, busy] = useAction();
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle>{t('Backups')}</CardTitle>
        {canRun && (
          <Button loading={busy} onClick={() => void run({ url: '/admin/backups', method: 'POST' }, 'Backup queued').catch(() => {})}>
            {t('Back up now')}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">{t('Runs daily at 01:00 on the server. Uploaded files are not included, and a copy should be kept away from this server.')}</p>
      </CardContent>
      <DataTable
        caption={t('Backup runs')}
        rows={data?.data as Backup[] | undefined}
        rowKey={(b) => b.id}
        loading={isLoading}
        error={error ? errorMessage(error) : undefined}
        onRetry={refetch}
        columns={[
          { key: 'when', header: 'Started', cell: (b) => formatDateTime(b.startedAt) },
          { key: 'status', header: 'Status', cell: (b) => <Badge tone={b.status === 'SUCCEEDED' ? 'success' : b.status === 'FAILED' ? 'danger' : 'warning'}>{t(b.status)}</Badge> },
          { key: 'size', header: 'Size', cell: (b) => formatBytes(b.bytes) },
          { key: 'docs', header: 'Records', cell: (b) => b.documents },
          { key: 'error', header: 'Problem', cell: (b) => b.error ? t(b.error) : '—' },
        ]}
      />
    </Card>
  );
}

export function SystemPage() {
  const canBackups = usePermission('backups.view');
  return (
    <>
      <PageHeader title={t('System activity')} description={t('Health, sign-ins, background jobs and backups.')} />
      <div className="space-y-6">
        <Activity />
        {canBackups && <Backups />}
      </div>
    </>
  );
}
