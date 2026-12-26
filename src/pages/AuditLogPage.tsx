import { getLanguage, t } from '@/i18n';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { AuditEntry } from '@/api/types';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { FilterBar } from '@/components/shared/FilterBar';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { Card } from '@/components/ui/card';
import { useListParams } from '@/hooks/useListParams';
import { dayBoundary, formatDateTime } from '@/lib/format';
import { Download } from 'lucide-react';
import { useDownload } from '@/components/shared/useAction';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/features/auth/guards';
import { useDefinitions } from '@/features/masters/display';

/** English keeps the code the search box matches; other languages read it out as words. */
const actionName = (action: string) => (getLanguage() === 'en' ? action : action.split('.').map((part) => t(part.replace(/[_-]/g, ' '))).join(' · '));

const columns: Column<AuditEntry>[] = [
  { key: 'createdAt', header: 'When', cell: (e) => formatDateTime(e.createdAt) },
  { key: 'actor', header: 'Who', cell: (e) => e.actor?.name ?? t('System') },
  { key: 'action', header: 'Action', cell: (e) => <code className="rounded-md bg-muted px-2 py-1 text-xs font-medium">{actionName(e.action)}</code> },
  { key: 'entityType', header: 'Record type', cell: (e) => t(e.entityType.replace(/[_-]/g, ' ')) },
  { key: 'ip', header: 'Address', cell: (e) => e.ipAddress ?? '—' },
];

export function AuditLogPage() {
  const { page, get, set } = useListParams();
  const from = get('from');
  const to = get('to');
  const canExport = usePermission('audit.export');
  const [download] = useDownload();
  const { definitions } = useDefinitions();
  const recordTypes = ['user', 'session', 'role', 'organization', 'settings', 'numbering', 'workflow', 'approval', 'delegation', 'attachment', 'backup', ...definitions.map((d) => d.kind)];
  const { data, error, isLoading, isFetching, refetch } = api.useAuditLogsQuery({
    page,
    search: get('search'),
    entityType: get('entityType'),
    from: from && dayBoundary(from, 'start'),
    to: to && dayBoundary(to, 'end'),
  });

  return (
    <>
      <PageHeader
        title={t('Audit log')}
        description={t('A permanent record of changes. The application cannot edit or delete entries.')}
        actions={
          canExport && (
            <Button variant="outline" onClick={() => download({ url: '/audit-logs/export', params: { entityType: get('entityType'), search: get('search') }, filename: 'audit-log.csv' })}>
              <Download />{' '}{t('Export CSV')}
            </Button>
          )
        }
      />
      <Card>
        <FilterBar
          searchLabel={t('Search action')}
          filters={[
            {
              type: 'select',
              key: 'entityType',
              label: 'Record type',
              options: recordTypes.map((v) => ({ value: v, label: t(v.replace(/[_-]/g, ' ')) })),
            },
            { type: 'date', key: 'from', label: 'From' },
            { type: 'date', key: 'to', label: 'To' },
          ]}
          values={get}
          onChange={set}
        />
        <DataTable
          caption={t('Audit log')}
          columns={columns}
          rows={data?.items}
          rowKey={(e) => e.id}
          loading={isLoading}
          fetching={isFetching}
          error={error ? errorMessage(error) : undefined}
          onRetry={refetch}
        />
        {data && <Pagination meta={data.meta} onPageChange={(next) => set({ page: String(next) })} />}
      </Card>
    </>
  );
}
