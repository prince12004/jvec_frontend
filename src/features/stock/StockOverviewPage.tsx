// Every figure comes from a ledger; an empty section stays empty.
import { t } from '@/i18n';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { DataTable } from '@/components/shared/DataTable';
import { FilterBar, type Filter } from '@/components/shared/FilterBar';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { useTabs } from '@/components/shared/Tabs';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { downloadBlob } from '@/lib/download';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { usePermission } from '@/features/auth/guards';
import { useOptions, words } from '@/features/masters/display';
import { useListParams } from '@/hooks/useListParams';
import { formatDateTime, formatQuantity } from '@/lib/format';

const BUCKETS = ['UNDER_INSPECTION', 'APPROVED', 'HOLD', 'REJECTED', 'PRODUCTION_ISSUED', 'SCRAP', 'CONSUMED', 'CONSUMPTION_EXCESS'];

type Row = Record<string, string>;

/** Approved stock is the stock quality has passed. */
const bucketName = (bucket: string) => (bucket === 'APPROVED' ? t('Quality approved') : words(bucket));

function Totals() {
  const { data } = api.useGetQuery({ url: '/rm-stock/summary' });
  const totals = (data?.data ?? []) as { bucket: string; uom: string; quantity: string }[];
  return (
    <dl className="grid grid-cols-2 gap-px border-b bg-border sm:grid-cols-4">
      {BUCKETS.map((bucket) => (
        <div key={bucket} className="bg-card px-5 py-4">
          <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{bucketName(bucket)}</dt>
          <dd className="mt-1 text-xl font-bold tabular-nums tracking-tight">
            {/* Different units are never added together. */}
            {totals.filter((t) => t.bucket === bucket).map((t) => (
              <div key={t.uom}>{formatQuantity(t.quantity, t.uom.split(' — ')[0])}</div>
            ))}
            {data && !totals.some((t) => t.bucket === bucket) && '0'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The scanned test certificate of the lot: a photo opens on screen, anything else is saved. */
function TcFile({ row }: { row: Row }) {
  const [fetchFile, { isLoading }] = api.useFetchFileMutation();
  const [shown, setShown] = useState<string>();
  // The server lets only people who hold certificate permissions open the file.
  const may = usePermission('material-certificates.view');
  useEffect(() => () => (shown ? URL.revokeObjectURL(shown) : undefined), [shown]);
  if (row.tcFileId && !may) return <span className="text-muted-foreground">{t('Attached')}</span>;
  if (!row.tcFileId) return <span className="text-muted-foreground">{row.tcNo ? t('Not attached') : '—'}</span>;
  const open = async () => {
    try {
      const file = await fetchFile({ url: `/attachments/${row.tcFileId}/download` }).unwrap();
      if (file.type.startsWith('image/')) setShown(URL.createObjectURL(file.blob));
      else downloadBlob(file.blob, `TC-${row.tcNo}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  return (
    <>
      <Button variant="outline" size="sm" loading={isLoading} onClick={() => void open()}>
        {t('View TC')}
      </Button>
      <Dialog open={Boolean(shown)} onOpenChange={(next) => !next && setShown(undefined)}>
        <DialogContent className="max-w-4xl">
          <DialogTitle>{t('TC {number}', { number: row.tcNo })}</DialogTitle>
          <DialogDescription>{[row.material, row.heatNo && `${t('Heat')} ${row.heatNo}`].filter(Boolean).join(' · ')}</DialogDescription>
          {shown && <img src={shown} alt={t('TC {number}', { number: row.tcNo })} className="mt-3 max-h-[70vh] w-full rounded-lg border bg-muted/30 object-contain" />}
        </DialogContent>
      </Dialog>
    </>
  );
}

function RawMaterial() {
  const { active, bar } = useTabs([
    { id: 'balances', label: 'Balances' },
    { id: 'ledger', label: 'Movement ledger' },
  ]);
  const { page, get, set } = useListParams();
  const materials = useOptions('materials');
  const params = { page, materialId: get('materialId'), bucket: get('bucket') };
  const ledger = active === 'ledger';
  // `currentData`: the rows of one tab must never be drawn with the other tab's columns.
  const { currentData: data, error, isFetching, refetch } = api.useGetQuery({ url: ledger ? '/rm-stock/movements' : '/rm-stock', params });
  const filters: Filter[] = [
    { type: 'select', key: 'materialId', label: 'Material', options: materials },
    { type: 'select', key: 'bucket', label: 'Stock type', options: BUCKETS.map((b) => ({ value: b, label: bucketName(b) })) },
  ];
  const column = (key: string, header: string, cell?: (r: Row) => string) => ({ key, header, cell: cell ?? ((r: Row) => r[key] || '—') });
  const quantity = (key: string, header: string) => column(key, header, (r) => (r[key] ? formatQuantity(r[key]) : '—'));
  const columns = ledger
    ? [
        column('transactionNo', 'Transaction'),
        column('postedAt', 'Date and time', (r) => formatDateTime(r.postedAt)),
        column('material', 'Material'),
        column('grade', 'Grade'),
        column('size', 'Size'),
        column('heatLot', 'Heat / lot'),
        column('location', 'Location'),
        column('bucket', 'Stock type', (r) => bucketName(r.bucket)),
        column('referenceNo', 'Reference'),
        column('movement', 'Movement', (r) => [words(r.movement), t(r.handling ?? '')].filter(Boolean).join(' · ')),
        quantity('inQty', 'In'),
        quantity('outQty', 'Out'),
        quantity('balance', 'Balance'),
        column('uom', 'UOM'),
        column('enteredBy', 'Entered by'),
      ]
    : [
        column('material', 'Material'),
        column('grade', 'Grade'),
        column('heatNo', 'Heat'),
        column('lotNo', 'Lot'),
        column('tcNo', 'TC No'),
        { key: 'tcFile', header: 'TC certificate', cell: (r: Row) => <TcFile row={r} /> },
        column('location', 'Location'),
        column('bucket', 'Stock type', (r) => bucketName(r.bucket)),
        quantity('quantity', 'Quantity'),
        column('uom', 'UOM'),
      ];
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>{t('Raw material')}</CardTitle>
      </CardHeader>
      <Totals />
      <div className="px-4 pt-4">{bar}</div>
      <FilterBar filters={filters} values={get} onChange={set} />
      <DataTable caption={ledger ? t('Movement ledger') : t('Raw material balances')} columns={columns} rows={data?.data as Row[] | undefined} rowKey={(r) => r.id} loading={!data} fetching={isFetching} error={error ? errorMessage(error) : undefined} onRetry={refetch} />
      {data && <Pagination meta={data.meta} onPageChange={(next) => set({ page: String(next) })} />}
    </Card>
  );
}

function LedgerTable({ title, url, fields }: { title: string; url: string; fields: [key: string, header: string, quantity?: boolean][] }) {
  const { data, error, refetch } = api.useGetQuery({ url });
  const rows = (data?.data as Row[] | undefined)?.map((r, i) => ({ ...r, id: String(i) }) as Row);
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>{t(title)}</CardTitle>
      </CardHeader>
      <DataTable
        caption={title}
        columns={fields.map(([key, header, quantity]) => ({ key, header, cell: (r: Row) => (quantity ? formatQuantity(r[key]) : String(r[key] ?? '—')) }))}
        rows={rows}
        rowKey={(r) => r.id}
        loading={!data && !error}
        error={error ? errorMessage(error) : undefined}
        onRetry={refetch}
      />
    </Card>
  );
}

const WIP: [string, string, boolean?][] = [['batch', 'Batch'], ['part', 'Part'], ['operationNo', 'Operation'], ['waiting', 'Waiting to process', true], ['good', 'Good', true], ['rework', 'Rework', true], ['rejected', 'Rejected', true], ['scrap', 'Scrap', true], ['uom', 'UOM']];
const AFTER: [string, string, boolean?][] = [['batch', 'Batch'], ['part', 'Part'], ['atVibro', 'At Vibro', true], ['vibroRejected', 'Vibro not OK', true], ['readyForEd', 'Ready for ED', true], ['atVendor', 'At ED vendor', true], ['reworkAtVendor', 'Rework at vendor', true], ['packingEligible', 'For packing', true], ['edHold', 'ED hold', true], ['edRejected', 'ED rejected', true], ['uom', 'UOM']];

const FG: [string, string, boolean?][] = [['batch', 'Batch'], ['part', 'Part'], ['unpacked', 'Unpacked', true], ['packed', 'Packed', true], ['damaged', 'Damaged', true], ['returned', 'Returned, to inspect', true], ['quarantine', 'Quarantine', true], ['dispatched', 'Dispatched', true]];

export function StockOverviewPage() {
  const finished = usePermission('fg-stock.view');
  const wip = usePermission('wip-transfers.view');
  const afterProduction = usePermission('vibro-handovers.view');
  const rawMaterial = usePermission('rm-stock.view');
  return (
    <>
      <PageHeader title={t('Stock overview')} description={t('Raw material, work in progress, job work and finished goods, from their ledgers.')} />
      {rawMaterial && <RawMaterial />}
      {wip && <LedgerTable title={t('Work in progress')} url="/rm-reports/wip-balance" fields={WIP} />}
      {afterProduction && <LedgerTable title={t('Vibro and ED job work')} url="/rm-reports/after-production" fields={AFTER} />}
      {finished && <LedgerTable title={t('Finished goods')} url="/rm-reports/fg-batch-stock" fields={FG} />}
    </>
  );
}
