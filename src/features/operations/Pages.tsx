import { lower, t } from '@/i18n';
import { Download, Paperclip, PauseCircle, Plus, Printer } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useAppSelector } from '@/app/store';
import { Logo } from '@/components/shared/Brand';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { FilterBar } from '@/components/shared/FilterBar';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { ErrorState, LoadingState } from '@/components/shared/States';
import { ForbiddenPage } from '@/pages/StatusPages';
import { useAction, useDownload } from '@/components/shared/useAction';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Select, Textarea } from '@/components/ui/input';
import { words } from '@/features/masters/display';
import { useListParams } from '@/hooks/useListParams';
import { NotFoundPage } from '@/pages/StatusPages';
import { show, StatusBadge, useOperations } from './display';
import { BillReader, type Reading } from './BillReader';
import { PRINT_FORMATS } from './print-formats';
import { RecordForm } from './RecordForm';
import { RecordView } from './RecordView';
import type { Action, OperationDef, OperationRecord } from './types';
import { WorkflowCard, type Track } from './Workflow';

/** Finds the document type in the address, then renders the page for it. */
function withDefinition(Page: (props: { def: OperationDef }) => React.ReactNode) {
  return function OperationRoute() {
    const { kind = '', id = '' } = useParams();
    const { operations, isLoading } = useOperations();
    if (isLoading) return <LoadingState />;
    const def = operations.find((d) => d.kind === kind);
    // The key resets filters, forms and dialogs when moving between documents.
    return def ? <Page key={`${kind}/${id}`} def={def} /> : <NotFoundPage />;
  };
}

function useMay(kind: string) {
  const permissions = useAppSelector((s) => s.auth.user?.permissions ?? []);
  return (action: string) => permissions.includes(`${kind}.${action}`);
}

const STATUSES = ['DRAFT', 'SUBMITTED', 'VERIFIED', 'RECEIVED', 'AUTHORIZED', 'APPROVED', 'OUT', 'RETURNED', 'OPEN', 'PARTIALLY_ISSUED', 'FULFILLED', 'POSTED', 'SENT', 'CLOSED', 'DISPATCHED', 'REVERSED', 'CANCELLED'];

export const OperationListPage = withDefinition(function List({ def }) {
  const { page, get, set } = useListParams();
  const may = useMay(def.kind);
  const [download, downloading] = useDownload();
  const query = { page, search: get('search'), status: get('status'), from: get('from'), to: get('to') };
  const { data, error, isLoading, isFetching, refetch } = api.useGetQuery({ url: `/${def.kind}`, params: query });
  const columns: Column<OperationRecord>[] = [
    {
      key: 'number',
      header: 'Number',
      cell: (r) => (
        <Link className="text-link whitespace-nowrap" to={`/ops/${def.kind}/${r.id}`}>
          {r.number}
        </Link>
      ),
    },
    ...def.columns.map((c) => ({ key: c.key, header: c.label, cell: (r: OperationRecord) => show(c.type, r.data[c.key], r.refLabels) })),
    { key: 'status', header: 'Status', cell: (r) => <StatusBadge status={r.status} /> },
    { key: 'by', header: 'Created by', cell: (r) => r.createdBy },
  ];
  return (
    <>
      <PageHeader
        title={def.label}
        actions={
          <>
            {may('export') && (
              <>
                {(['csv', 'xlsx', 'pdf'] as const).map((format) => (
                  <Button key={format} variant="outline" loading={downloading} onClick={() => download({ url: `/${def.kind}/export`, params: { ...query, page: undefined, format }, filename: `${def.kind}.${format}` })}>
                    <Download /> {t({ csv: 'Export CSV', xlsx: 'Excel', pdf: 'PDF' }[format])}
                  </Button>
                ))}
              </>
            )}
            {may('create') && !def.onHold && (
              <Button asChild>
                <Link to={`/ops/${def.kind}/new`}>
                  <Plus />{' '}{t('New')}
                </Link>
              </Button>
            )}
          </>
        }
      />
      {def.onHold && (
        <p role="status" className="mb-4 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/[0.07] p-4 font-medium">
          <PauseCircle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          {t(def.onHold)}
        </p>
      )}
      <Card>
        <FilterBar
          searchLabel={t('Search number or text')}
          filters={[
            { type: 'select', key: 'status', label: 'Status', options: STATUSES.map((s) => ({ value: s, label: words(s) })) },
            { type: 'date', key: 'from', label: 'From' },
            { type: 'date', key: 'to', label: 'To' },
          ]}
          values={get}
          onChange={set}
        />
        <DataTable caption={def.label} rowHref={(r) => `/ops/${def.kind}/${r.id}`} columns={columns} rows={data?.data as OperationRecord[] | undefined} rowKey={(r) => r.id} loading={isLoading} fetching={isFetching} error={error ? errorMessage(error) : undefined} onRetry={refetch} />
        {data && <Pagination meta={data.meta} onPageChange={(next) => set({ page: String(next) })} />}
      </Card>
    </>
  );
});

function useRecord(kind: string, id: string) {
  const query = api.useGetQuery({ url: `/${kind}/${id}` });
  return { ...query, record: query.data?.data as OperationRecord | undefined };
}

export const OperationNewPage = withDefinition(function New({ def }) {
  const navigate = useNavigate();
  const may = useMay(def.kind);
  const canAttach = useAppSelector((s) => s.auth.user?.permissions.includes('attachments.create'));
  const [send] = api.useSendMutation();
  const [files, setFiles] = useState<File[]>([]);
  // The count remounts the form, so a second reading replaces the first.
  const [reading, setReading] = useState<{ count: number; result: Reading }>();
  // A GRN opened from a gate entry's "next step" starts with what the gate already recorded.
  const [query] = useSearchParams();
  const gateEntryId = def.kind === 'grns' ? query.get('gateEntryId') : null;
  const from = api.useGetQuery({ url: `/workflow/${gateEntryId}` }, { skip: !gateEntryId });
  const track = from.data?.data as Track | undefined;
  const started = track?.stages.flatMap((s) => s.documents).find((d) => d.kind === 'grns');
  const prefill = gateEntryId ? (track?.next?.initial ?? { gateEntryId }) : undefined;
  if (!may('create')) return <ForbiddenPage />;
  if (def.onHold) return <ErrorState message={def.onHold} />;

  const saved = async (record: OperationRecord) => {
    for (const file of files) {
      try {
        await send({ url: '/attachments', method: 'POST', body: attachment(def, record.id, file) }).unwrap();
      } catch (error) {
        toast.error(t('{number} is saved, but {name} was not uploaded: {problem}', { number: record.number, name: file.name, problem: errorMessage(error) }));
      }
    }
    navigate(`/ops/${def.kind}/${record.id}`);
  };

  return (
    <>
      <PageHeader title={t('New {name}', { name: lower(t(def.singular)) })} description={t('Fields marked * are required.')} />
      {def.scan && canAttach && <BillReader def={def} files={files} onFiles={setFiles} reading={reading?.result} onRead={(result) => setReading((last) => ({ count: (last?.count ?? 0) + 1, result }))} />}
      {started && (
        <p className="mb-4 rounded-lg border border-warning/35 bg-warning/[0.06] p-3 text-sm">
          {t('This gate entry already has {number}. Add another GRN only if the material came in parts.', { number: started.number })}{' '}
          <Link className="text-link" to={`/ops/grns/${started.id}`}>
            {started.number}
          </Link>
        </p>
      )}
      <Card>
        <CardContent>
          {from.isLoading ? <LoadingState /> : <RecordForm key={reading?.count ?? 0} def={def} initial={reading?.result.values ?? prefill} flagged={reading?.result.review} onSaved={saved} />}
        </CardContent>
      </Card>
    </>
  );
});

export const OperationEditPage = withDefinition(function Edit({ def }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { record, error } = useRecord(def.kind, id);
  if (error) return <ErrorState message={errorMessage(error)} />;
  if (!record) return <LoadingState />;
  return (
    <>
      <PageHeader title={t('Edit {name}', { name: record.number })} description={t('Fields marked * are required.')} />
      <Card>
        <CardContent>
          <RecordForm def={def} record={record} onSaved={() => navigate(`/ops/${def.kind}/${id}`)} />
        </CardContent>
      </Card>
    </>
  );
});

function attachment(def: OperationDef, id: string, file: File) {
  const body = new FormData();
  body.append('entityType', def.entity);
  body.append('entityId', id);
  body.append('file', file);
  return body;
}

function ActionDialog({ def, record, action, onClose }: { def: OperationDef; record: OperationRecord; action: Action; onClose: () => void }) {
  const [remarks, setRemarks] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [run, busy] = useAction();
  const id = useId();
  const confirm = () =>
    run(
      { url: `/${def.kind}/${record.id}/${action.name}`, method: 'POST', body: { remarks: remarks || undefined, version: record.version, values: action.fields.length ? values : undefined } },
      t('{action}: done', { action: t(action.label) }),
    ).then(onClose, () => {});
  return (
    <DialogContent>
      <DialogTitle>
        {t(action.label)}: {record.number}
      </DialogTitle>
      <DialogDescription>{t('This is recorded with your name and the time.')}</DialogDescription>
      <div className="mt-5 space-y-4">
        {action.fields.map((f) => (
          <label key={f.name} className="field-label flex flex-col gap-1.5" htmlFor={`${id}-${f.name}`}>
            {t(f.label)} *
            {f.type === 'enum' ? (
              <Select id={`${id}-${f.name}`} value={values[f.name] ?? ''} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}>
                <option value="">{t('Select…')}</option>
                {f.options!.map((o) => (
                  <option key={o} value={o}>
                    {words(o)}
                  </option>
                ))}
              </Select>
            ) : (
              <Input id={`${id}-${f.name}`} inputMode="decimal" placeholder="0" value={values[f.name] ?? ''} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
            )}
          </label>
        ))}
        <Textarea aria-label={t('Reason or remarks')} placeholder={action.needsReason ? t('Reason (required)') : t('Remarks (optional)')} rows={3} maxLength={1000} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={onClose}>
            {t('Close')}
          </Button>
          <Button loading={busy} disabled={action.needsReason && !remarks.trim()} onClick={confirm}>
            {t('Confirm')}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

function Attachments({ def, record }: { def: OperationDef; record: OperationRecord }) {
  const may = useMay(def.kind);
  const canAdd = useAppSelector((s) => s.auth.user?.permissions.includes('attachments.create')) && (may('create') || may('edit') || may('submit') || may('post'));
  const [send, { isLoading }] = api.useSendMutation();
  const [download] = useDownload();
  const id = useId();
  const upload = async (file: File) => {
    try {
      await send({ url: '/attachments', method: 'POST', body: attachment(def, record.id, file) }).unwrap();
      toast.success(t('File uploaded'));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  return (
    <Card className="mt-5">
      <CardHeader>
        <CardTitle>{t(def.attachments!)}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {record.attachments?.map((a) => (
          <Button key={a.id} variant="outline" size="sm" className="mr-2 max-w-full" onClick={() => download({ url: `/attachments/${a.id}/download`, filename: a.originalName })}>
            <Download /> {a.originalName}
          </Button>
        ))}
        {!record.attachments?.length && <p className="text-muted-foreground">{t('Nothing attached.')}</p>}
        {canAdd && (
          <div className="rounded-lg border border-dashed bg-muted/30 p-4">
            <label htmlFor={id} className="field-label mb-2 flex items-center gap-2">
              <Paperclip className="size-4 text-muted-foreground" aria-hidden />
              {t('Add a file or photo')}
            </label>
            <input id={id} type="file" className="block text-sm" accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.csv" disabled={isLoading} onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export const OperationDetailPage = withDefinition(function Detail({ def }) {
  const { id = '' } = useParams();
  const may = useMay(def.kind);
  const organization = useAppSelector((s) => s.auth.user?.organization.name);
  const { record, error, refetch } = useRecord(def.kind, id);
  const [action, setAction] = useState<Action>();
  const [printing, setPrinting] = useState(false);
  if (error) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  if (!record) return <LoadingState />;
  return (
    <>
      <PageHeader
        title={record.number}
        description={def.singular}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to={`/ops/${def.kind}`}>{t('Register')}</Link>
            </Button>
            {may('print') && (
              <Button variant="outline" onClick={() => setPrinting(true)}>
                <Printer />{' '}{t('Print')}
              </Button>
            )}
            {record.editable && (
              <Button variant="outline" asChild>
                <Link to={`/ops/${def.kind}/${id}/edit`}>{t('Edit')}</Link>
              </Button>
            )}
            {record.actions?.map((a) => (
              <Button key={a.name} variant={['cancel', 'reject', 'reverse'].includes(a.name) ? 'outline' : 'default'} onClick={() => setAction(a)}>
                {t(a.label)}
              </Button>
            ))}
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <StatusBadge status={record.status} />
        {record.status === 'SUBMITTED' && record.approvalRequestId && (
          <Link className="text-link text-xs" to="/approvals">
            {t('Waiting in Approvals')}
          </Link>
        )}
      </div>
      {def.kind === 'gate-inwards' && <WorkflowCard id={id} />}
      <Card>
        <CardContent>
          <RecordView def={def} record={record} />
        </CardContent>
      </Card>
      {def.attachments && <Attachments def={def} record={record} />}
      <Dialog open={!!action} onOpenChange={(open) => !open && setAction(undefined)}>
        {action && <ActionDialog def={def} record={record} action={action} onClose={() => setAction(undefined)} />}
      </Dialog>
      <Dialog open={printing} onOpenChange={setPrinting}>
        <DialogContent className="print-area max-w-4xl">
          <Logo className="mb-3 h-12" />
          <DialogTitle>
            {organization} — {t(PRINT_FORMATS[def.kind]?.title ?? def.singular)} {record.number}
          </DialogTitle>
          <DialogDescription>{t('Status:')} {words(record.status)}</DialogDescription>
          <p className="mt-3 rounded-md border border-dashed p-1.5 text-center text-xs font-bold">{t('PROPOSED FORMAT — for client approval')}</p>
          <div className="mt-3">
            <RecordView def={def} record={record} />
            <div className="mt-14 flex justify-between gap-6 text-xs">
              {(PRINT_FORMATS[def.kind]?.signatures ?? ['Prepared by', 'Checked by']).map((who) => (
                <span key={who} className="flex-1 border-t border-foreground/40 pt-2 text-center">{t(who)}</span>
              ))}
            </div>
          </div>
          <div className="no-print mt-4 flex justify-end">
            <Button onClick={() => window.print()}>
              <Printer />{' '}{t('Print')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
});
