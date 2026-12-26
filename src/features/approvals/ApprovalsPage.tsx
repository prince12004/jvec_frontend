import { t } from '@/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { FilterBar } from '@/components/shared/FilterBar';
import { SelectField, TextField } from '@/components/shared/FormFields';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { LoadingState } from '@/components/shared/States';
import { useTabs } from '@/components/shared/Tabs';
import { useAction, useDownload } from '@/components/shared/useAction';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import { usePermission } from '@/features/auth/guards';
import { useDefinitions } from '@/features/masters/display';
import { MasterView } from '@/features/masters/MasterView';
import { useOperations } from '@/features/operations/display';
import { RecordView } from '@/features/operations/RecordView';
import type { OperationRecord } from '@/features/operations/types';
import type { MasterRecord } from '@/features/masters/types';
import { useListParams } from '@/hooks/useListParams';
import { dayBoundary, formatDate, formatDateTime } from '@/lib/format';

interface Request {
  id: string;
  documentType: string;
  documentId: string;
  title: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  level: number;
  levels: number;
  stepName: string;
  escalated: boolean;
  requestedBy: string;
  waitingSince: string;
  history: { at: string; by: string; onBehalfOf: string | null; action: string; level: number; remarks: string | null }[];
}

const TONE = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger', CANCELLED: 'neutral' } as const;

/** A gate or raw material document waiting for approval. */
function SubmittedDocument({ request }: { request: Request }) {
  const kind = request.documentType.replace(/^txn:/, '');
  const def = useOperations().operations.find((d) => d.kind === kind);
  const { data, error } = api.useGetQuery({ url: `/${kind}/${request.documentId}` });
  if (error) return <p role="alert" className="mt-3 text-destructive">{t('The record cannot be shown:')} {errorMessage(error)}</p>;
  if (!def || !data) return <LoadingState />;
  return (
    <div className="mt-3">
      <RecordView def={def} record={data.data as OperationRecord} />
    </div>
  );
}

/** What is being approved. */
function Submitted({ request }: { request: Request }) {
  return request.documentType.startsWith('txn:') ? <SubmittedDocument request={request} /> : <SubmittedMaster request={request} />;
}

function SubmittedMaster({ request }: { request: Request }) {
  const kind = request.documentType.replace(/^master:/, '');
  const def = useDefinitions().definitions.find((d) => d.kind === kind);
  const { data, error } = api.useGetQuery({ url: `/masters/${kind}/${request.documentId}` });
  if (error) return <p role="alert" className="mt-3 text-destructive">{t('The record cannot be shown:')} {errorMessage(error)}</p>;
  if (!def || !data) return <LoadingState />;
  return <MasterView def={def} record={data.data as MasterRecord} />;
}

function Requests({ view }: { view: 'inbox' | 'mine' | 'all' }) {
  const { page, get, set } = useListParams();
  const params = view === 'all' ? { page, status: get('status'), search: get('search') } : undefined;
  const url = view === 'all' ? '/approvals' : `/approvals/${view}`;
  const { data, error, isLoading, isFetching, refetch } = api.useGetQuery({ url, params });
  const [selected, setSelected] = useState<Request>();
  const [remarks, setRemarks] = useState('');
  const [run, busy] = useAction();

  const act = async (action: 'approve' | 'reject' | 'cancel') => {
    const done = { approve: 'Approved', reject: 'Rejected', cancel: 'Withdrawn' }[action];
    await run({ url: `/approvals/${selected!.id}/${action}`, method: 'POST', body: { remarks: remarks || undefined } }, done);
    setSelected(undefined);
  };

  const columns: Column<Request>[] = [
    { key: 'title', header: 'Document', cell: (r) => <span className="font-semibold">{t(r.title)}</span> },
    { key: 'status', header: 'Status', cell: (r) => <Badge tone={TONE[r.status]}>{t(r.status)}</Badge> },
    { key: 'step', header: 'Step', cell: (r) => `${t('{level} of {levels}', { level: r.level, levels: r.levels })}: ${t(r.stepName)}${r.escalated ? ` ${t('(escalated)')}` : ''}` },
    { key: 'by', header: 'Requested by', cell: (r) => r.requestedBy },
    { key: 'since', header: 'Waiting since', cell: (r) => formatDateTime(r.waitingSince) },
  ];

  return (
    <Card>
      {view === 'all' && (
        <FilterBar
          searchLabel={t('Search document')}
          filters={[{ type: 'select', key: 'status', label: 'Status', options: Object.keys(TONE).map((v) => ({ value: v, label: v })) }]}
          values={get}
          onChange={set}
        />
      )}
      <DataTable caption={t('Approval requests')} onView={(r) => (setSelected(r), setRemarks(''))} columns={columns} rows={data?.data as Request[] | undefined} rowKey={(r) => r.id} loading={isLoading} fetching={isFetching} error={error ? errorMessage(error) : undefined} onRetry={refetch} />
      {view === 'all' && data && <Pagination meta={data.meta} onPageChange={(next) => set({ page: String(next) })} />}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(undefined)}>
        {selected && (
          <DialogContent className="max-w-2xl">
            <DialogTitle>{t(selected.title)}</DialogTitle>
            <DialogDescription>
              {t(selected.status)}, {t('step {level} of {levels}', { level: selected.level, levels: selected.levels })}
            </DialogDescription>
            <Submitted request={selected} />
            <h3 className="mt-6 font-semibold">{t('This request')}</h3>
            <ul className="mt-3 space-y-2.5 border-l-2 pl-4 text-[13px]">
              {selected.history.map((h, i) => (
                <li key={i}>
                  {formatDateTime(h.at)} — {h.by}
                  {h.onBehalfOf && ` ${t('for {name}', { name: h.onBehalfOf })}`} — {t(h.action)}, {t('level {level}', { level: h.level + 1 })}
                  {h.remarks && `: ${h.remarks}`}
                </li>
              ))}
            </ul>
            {selected.status === 'PENDING' && view !== 'all' && (
              <div className="mt-5 space-y-3 border-t pt-4">
                {view === 'inbox' && (
                  <Textarea aria-label={t('Remarks')} placeholder={t('Remarks (required to reject)')} rows={3} maxLength={1000} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
                )}
                <div className="flex justify-end gap-2">
                  {view === 'inbox' ? (
                    <>
                      <Button variant="destructive" disabled={busy} onClick={() => void act('reject').catch(() => {})}>
                        {t('Reject')}
                      </Button>
                      <Button disabled={busy} onClick={() => void act('approve').catch(() => {})}>
                        {t('Approve')}
                      </Button>
                    </>
                  ) : (
                    <Button variant="outline" disabled={busy} onClick={() => void act('cancel').catch(() => {})}>
                      {t('Withdraw request')}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        )}
      </Dialog>
    </Card>
  );
}

const delegationForm = z.object({ toUserId: z.string().min(1, 'Choose a person'), from: z.string().min(1, 'Required'), to: z.string().min(1, 'Required'), reason: z.string().max(300) });

function Delegations() {
  const canDelegate = usePermission('delegations.create');
  const { data, error, isLoading, refetch } = api.useGetQuery({ url: '/delegations' });
  const people = api.useGetQuery({ url: '/delegations/candidates' }, { skip: !canDelegate });
  const [run, busy] = useAction();
  const form = useForm({ resolver: zodResolver(delegationForm), defaultValues: { toUserId: '', from: '', to: '', reason: '' } });
  const submit = form.handleSubmit(async (v) => {
    const body = { toUserId: v.toUserId, startsAt: dayBoundary(v.from, 'start'), endsAt: dayBoundary(v.to, 'end'), reason: v.reason || undefined };
    await run({ url: '/delegations', method: 'POST', body }, 'Delegation saved').then(() => form.reset(), () => {});
  });
  type Row = { id: string; from: string; to: string; startsAt: string; endsAt: string; revokedAt: string | null; mine: boolean };

  return (
    <div className="space-y-4">
      {canDelegate && (
        <Card>
          <CardContent>
            <FormProvider {...form}>
              <form noValidate onSubmit={submit} className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <SelectField name="toUserId" label={t('Let this person approve for me')} options={((people.data?.data ?? []) as { id: string; name: string }[]).map((u) => ({ value: u.id, label: u.name }))} />
                <TextField name="from" label={t('From date')} type="date" />
                <TextField name="to" label={t('To date')} type="date" />
                <TextField name="reason" label={t('Reason')} />
                <Button type="submit" loading={busy} className="sm:col-start-2 lg:col-start-4">
                  {t('Delegate')}
                </Button>
              </form>
            </FormProvider>
          </CardContent>
        </Card>
      )}
      <Card>
        <DataTable
          caption={t('Delegations')}
          rows={data?.data as Row[] | undefined}
          rowKey={(d) => d.id}
          loading={isLoading}
          error={error ? errorMessage(error) : undefined}
          onRetry={refetch}
          columns={[
            { key: 'from', header: 'Approver', cell: (d) => d.from },
            { key: 'to', header: 'Delegate', cell: (d) => d.to },
            { key: 'dates', header: 'Dates', cell: (d) => `${formatDate(d.startsAt)} – ${formatDate(d.endsAt)}` },
            { key: 'state', header: 'Status', cell: (d) => t(d.revokedAt ? 'Revoked' : new Date(d.endsAt) < new Date() ? 'Ended' : 'Open') },
            {
              key: 'actions',
              header: 'Actions',
              cell: (d) =>
                !d.revokedAt && (
                  <Button variant="outline" size="sm" onClick={() => void run({ url: `/delegations/${d.id}`, method: 'DELETE' }, 'Revoked').catch(() => {})}>
                    {t('Revoke')}
                  </Button>
                ),
            },
          ]}
        />
      </Card>
    </div>
  );
}

export function ApprovalsPage() {
  const canMonitor = usePermission('approvals.view');
  const canExport = usePermission('approvals.export');
  const [download] = useDownload();
  const { active, bar } = useTabs([
    { id: 'inbox', label: 'Waiting for me' },
    { id: 'mine', label: 'Submitted by me' },
    ...(canMonitor ? [{ id: 'all', label: 'All requests' } as const] : []),
    { id: 'delegations', label: 'Delegation' },
  ] as { id: 'inbox' | 'mine' | 'all' | 'delegations'; label: string }[]);

  return (
    <>
      <PageHeader
        title={t('Approvals')}
        description={t('Pending tasks and approval history.')}
        actions={
          canExport && (
            <Button variant="outline" onClick={() => download({ url: '/approvals/export', filename: 'approvals.csv' })}>
              <Download />{' '}{t('Export CSV')}
            </Button>
          )
        }
      />
      {bar}
      {active === 'delegations' ? <Delegations /> : <Requests key={active} view={active} />}
    </>
  );
}
