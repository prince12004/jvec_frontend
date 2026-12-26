import { lower, t } from '@/i18n';
import { Download, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useAppSelector } from '@/app/store';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { FilterBar, type Filter } from '@/components/shared/FilterBar';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { LoadingState } from '@/components/shared/States';
import { useAction, useDownload } from '@/components/shared/useAction';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { NotFoundPage } from '@/pages/StatusPages';
import { useListParams } from '@/hooks/useListParams';
import { display, useDefinitions, useOptions, words } from './display';
import { ImportDialog } from './ImportDialog';
import { MasterForm } from './MasterForm';
import { MasterView } from './MasterView';
import { APPROVAL_TONE, type FieldDef, type MasterDef, type MasterRecord } from './types';

export function MasterPage() {
  const { kind = '' } = useParams();
  const { definitions, isLoading } = useDefinitions();
  if (isLoading) return <LoadingState />;
  const def = definitions.find((d) => d.kind === kind);
  // The key resets filters and open dialogs when moving to another master.
  return def ? <MasterList key={def.kind} def={def} /> : <NotFoundPage />;
}

/** A refused change is corrected from what was proposed, not from the values in use. */
const forEditing = (record: MasterRecord) => (record.pendingRevision ? { ...record, values: record.pendingRevision.values } : record);

/** A select filter whose choices come from another master. */
function useRefFilter(field: FieldDef | undefined): Filter[] {
  const options = useOptions(field?.ref);
  return field ? [{ type: 'select', key: field.name, label: field.label, options }] : [];
}

function MasterList({ def }: { def: MasterDef }) {
  const { page, get, set } = useListParams();
  const permissions = useAppSelector((s) => s.auth.user?.permissions ?? []);
  const may = (action: string) => permissions.includes(`${def.kind}.${action}`);
  const [dialog, setDialog] = useState<{ mode: 'add' } | { mode: 'edit' | 'view'; record: MasterRecord }>();
  const [run] = useAction();
  const [download, downloading] = useDownload();

  const filterFields = def.fields.filter((f) => f.filter);
  const enumFilters: Filter[] = filterFields
    .filter((f) => f.type === 'enum')
    .map((f) => ({ type: 'select', key: f.name, label: f.label, options: f.options!.map((o) => ({ value: o, label: words(o) })) }));
  // At most two reference filters; the definitions never have more.
  const refs = filterFields.filter((f) => f.type === 'ref');
  const filters: Filter[] = [
    { type: 'select', key: 'status', label: 'Status', options: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }] },
    { type: 'select', key: 'approval', label: 'Approval', options: ['APPROVED', 'PENDING', 'REJECTED'].map((v) => ({ value: v, label: words(v) })) },
    ...enumFilters,
    ...useRefFilter(refs[0]),
    ...useRefFilter(refs[1]),
  ];

  const sortOrder = get('sortOrder') === 'asc' ? 'asc' : 'desc';
  const query = {
    page,
    search: get('search'),
    sortBy: get('sortBy'),
    sortOrder,
    status: get('status'),
    approval: get('approval'),
    ...Object.fromEntries(filterFields.map((f) => [f.name, get(f.name)])),
  } as const;
  const { data, error, isLoading, isFetching, refetch } = api.useGetQuery({ url: `/masters/${def.kind}`, params: query });
  const rows = data?.data as MasterRecord[] | undefined;
  const url = (r: MasterRecord) => `/masters/${def.kind}/${r.id}`;

  const columns: Column<MasterRecord>[] = [
    ...def.fields
      .filter((f) => f.list)
      .map((f) => ({ key: f.name, header: f.label, sortable: f.type !== 'ref', cell: (r: MasterRecord) => display(f, r.values[f.name], r.refLabels) })),
    {
      key: 'state',
      header: 'Status',
      cell: (r) => (
        <div className="flex flex-wrap gap-1">
          <Badge tone={r.isActive ? 'success' : 'neutral'}>{r.isActive ? t('Active') : t('Inactive')}</Badge>
          {r.approvalStatus !== 'APPROVED' && <Badge tone={APPROVAL_TONE[r.approvalStatus]}>{words(r.approvalStatus)}</Badge>}
          {r.revisionState && <Badge tone={APPROVAL_TONE[r.revisionState]}>{t('CHANGE {state}', { state: words(r.revisionState) })}</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cell: (r) => (
        <div className="flex flex-wrap gap-1.5">
          {may('edit') && r.approvalStatus !== 'PENDING' && r.revisionState !== 'PENDING' && (
            <Button variant="outline" size="sm" onClick={() => setDialog({ mode: 'edit', record: r })}>
              {t('Edit')}
            </Button>
          )}
          {may('edit') && (
            <Button variant="outline" size="sm" onClick={() => void run({ url: `${url(r)}/status`, method: 'PATCH', body: { isActive: !r.isActive } }, r.isActive ? 'Deactivated' : 'Activated').catch(() => {})}>
              {r.isActive ? t('Deactivate') : t('Activate')}
            </Button>
          )}
          {may('configure') && (
            <ConfirmDialog
              trigger={
                <Button variant="outline" size="sm">
                  {t('Delete')}
                </Button>
              }
              title={t('Delete {name}?', { name: r.label })}
              description={t('Only a record that nothing uses can be deleted. Otherwise deactivate it.')}
              confirmLabel={t('Delete')}
              destructive
              onConfirm={() => run({ url: url(r), method: 'DELETE' }, 'Deleted')}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={def.label}
        description={def.group}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/masters">{t('All masters')}</Link>
            </Button>
            {may('export') && (
              <Button variant="outline" loading={downloading} onClick={() => download({ url: `/masters/${def.kind}/export`, params: { ...query, page: undefined }, filename: `${def.kind}.csv` })}>
                <Download />{' '}{t('Export CSV')}
              </Button>
            )}
            {may('create') && <ImportDialog def={def} />}
            {may('create') && (
              <Button onClick={() => setDialog({ mode: 'add' })}>
                <Plus />{' '}{t('Add')}
              </Button>
            )}
          </>
        }
      />
      <Card>
        <FilterBar searchLabel={t('Search {name}', { name: lower(t(def.label)) })} filters={filters} values={get} onChange={set} />
        <DataTable
          caption={def.label}
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          onView={(record) => setDialog({ mode: 'view', record })}
          loading={isLoading}
          fetching={isFetching}
          error={error ? errorMessage(error) : undefined}
          onRetry={refetch}
          sort={{ sortBy: query.sortBy, sortOrder }}
          onSortChange={(sort) => set({ sortBy: sort.sortBy, sortOrder: sort.sortOrder })}
        />
        {data && <Pagination meta={data.meta} onPageChange={(next) => set({ page: String(next) })} />}
      </Card>
      <Dialog open={!!dialog} onOpenChange={(open) => !open && setDialog(undefined)}>
        {dialog && (
          <DialogContent className="print-area max-w-2xl">
            <DialogTitle>{dialog.mode === 'add' ? t('Add {name}', { name: lower(t(def.singular)) }) : dialog.mode === 'edit' ? t('Edit {name}', { name: dialog.record.label }) : dialog.record.label}</DialogTitle>
            <DialogDescription>{dialog.mode === 'view' ? t(def.singular) : t('Fields marked * are required.')}</DialogDescription>
            {dialog.mode === 'view' ? (
              <MasterView def={def} record={dialog.record} />
            ) : (
              <MasterForm def={def} record={dialog.mode === 'edit' ? forEditing(dialog.record) : undefined} onSaved={() => setDialog(undefined)} />
            )}
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
