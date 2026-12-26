import { t } from '@/i18n';
import { Download, Printer } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { DataTable } from '@/components/shared/DataTable';
import { FilterBar, type Filter } from '@/components/shared/FilterBar';
import { PageHeader } from '@/components/shared/PageHeader';
import { LoadingState } from '@/components/shared/States';
import { useDownload } from '@/components/shared/useAction';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { words } from '@/features/masters/display';
import { useListParams } from '@/hooks/useListParams';
import { NotFoundPage } from '@/pages/StatusPages';
import { formatDateTime } from '@/lib/format';

export interface ReportInfo {
  key: string;
  label: string;
  group: string;
  canExport: boolean;
}

export function useReports() {
  const query = api.useGetQuery({ url: '/rm-reports' });
  return { ...query, reports: (query.data?.data ?? []) as ReportInfo[] };
}

const cell = (value: unknown) => {
  if (value === null || value === undefined || value === '') return '—';
  const text = String(value);
  if (/^\d{4}-\d\d-\d\dT/.test(text)) return formatDateTime(text);
  return /^[A-Z]+(_[A-Z]+)+$/.test(text) ? words(text) : t(text);
};

interface Meta {
  total: number;
  pages: number;
  columns: { key: string; label: string }[];
  filters: { key: string; label: string; options: string[] }[];
  totals: Record<string, string>[];
}
const FORMATS = [
  ['csv', 'Export CSV'],
  ['xlsx', 'Excel'],
  ['pdf', 'PDF'],
] as const;

export function ReportPage() {
  const { report = '' } = useParams();
  const { reports, isLoading } = useReports();
  if (isLoading) return <LoadingState />;
  const info = reports.find((r) => r.key === report);
  return info ? <Report key={info.key} info={info} /> : <NotFoundPage />;
}

function Report({ info }: { info: ReportInfo }) {
  const { page, get, set } = useListParams();
  const [download, busy] = useDownload();
  const [search] = useSearchParams();
  // Every filter lives in the address; the server ignores the ones a report does not have.
  const params = Object.fromEntries([...search].filter(([key]) => key !== 'page'));
  const { data, error, isLoading, isFetching, refetch } = api.useGetQuery({ url: `/rm-reports/${info.key}`, params: { ...params, page } });
  const meta = data?.meta as Meta | undefined;
  const rows = (data?.data as Record<string, unknown>[] | undefined)?.map((row, i) => ({ ...row, __key: String(i) }));
  const filters: Filter[] = [
    { type: 'date', key: 'from', label: 'From' },
    { type: 'date', key: 'to', label: 'To' },
    ...(meta?.filters ?? [])
      .filter((f) => f.options.length)
      .map((f): Filter => ({ type: 'select', key: f.key, label: f.label, options: f.options.map((o) => ({ value: o, label: cell(o) })) })),
  ];
  const typed = meta?.filters.some((f) => f.key === 'documentNo');
  return (
    <>
      <PageHeader
        title={info.label}
        description={t('Dates filter when the document or movement was recorded. Stock reports show the balance now.')}
        actions={
          <>
            <Button variant="outline" asChild className="print:hidden">
              <Link to="/reports">{t('All reports')}</Link>
            </Button>
            <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
              <Printer />{' '}{t('Print')}
            </Button>
            {info.canExport &&
              FORMATS.map(([format, label]) => (
                <Button key={format} variant="outline" className="print:hidden" loading={busy} onClick={() => download({ url: `/rm-reports/${info.key}`, params: { ...params, format }, filename: `${info.key}.${format}` })}>
                  <Download /> {t(label)}
                </Button>
              ))}
          </>
        }
      />
      <Card>
        <div className="print:hidden">
          <FilterBar searchLabel={typed ? t('Document number') : undefined} filters={filters} values={(key) => get(key === 'search' ? 'documentNo' : key)} onChange={({ search: typedNo, ...rest }) => set(typedNo !== undefined || !Object.keys(rest).length ? { documentNo: typedNo, ...rest } : rest)} />
        </div>
        <p className="hidden p-3 text-xs print:block">
          {Object.entries(params)
            .map(([key, value]) => `${t(key === 'documentNo' ? 'Document number' : (meta?.filters.find((f) => f.key === key)?.label ?? key))}: ${value}`)
            .join('; ') || t('No filters')}
        </p>
        <DataTable
          caption={info.label}
          columns={(meta?.columns ?? []).map(({ key, label }) => ({ key, header: label, cell: (r: Record<string, unknown>) => cell(r[key]) }))}
          rows={rows}
          rowKey={(r) => r.__key as string}
          loading={isLoading}
          fetching={isFetching}
          error={error ? errorMessage(error) : undefined}
          onRetry={refetch}
        />
        {meta && meta.totals.length > 0 && (
          <div className="space-y-1 border-t bg-accent/50 px-5 py-4 text-[13px] tabular-nums" aria-label={t('Totals')}>
            <p className="text-sm font-semibold">{t('Totals of all {count} rows', { count: meta.total })}</p>
            {meta.totals.map((total, i) => (
              <p key={i}>
                {meta.columns
                  .filter((c) => total[c.key] !== undefined)
                  .map((c) => `${t(c.label)}: ${total[c.key]}`)
                  .join(' · ')}
              </p>
            ))}
          </div>
        )}
        {meta && meta.pages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/25 px-4 py-3 text-[13px] text-muted-foreground print:hidden">
            <span>
              {t('Page {page} of {total}. Print shows this page; export has every row.', { page, total: meta.pages })}
            </span>
            <span className="flex gap-2">
              <Button variant="outline" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>
                {t('Previous')}
              </Button>
              <Button variant="outline" disabled={page >= meta.pages} onClick={() => set({ page: String(page + 1) })}>
                {t('Next')}
              </Button>
            </span>
          </div>
        )}
      </Card>
    </>
  );
}
