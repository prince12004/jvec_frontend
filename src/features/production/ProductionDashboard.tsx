// Quantities come from verified production entries; nothing here is estimated.
import { t } from '@/i18n';
import { CheckCircle2, Factory, PackageCheck, RefreshCw, Target, XCircle } from 'lucide-react';
import { Link } from 'react-router';
import { BarChart, CHART } from '@/components/shared/BarChart';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { FilterBar } from '@/components/shared/FilterBar';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState, LoadingState } from '@/components/shared/States';
import { StatTile } from '@/components/shared/StatTile';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { words } from '@/features/masters/display';
import { useListParams } from '@/hooks/useListParams';
import { formatQuantity } from '@/lib/format';

type Totals = { entries: number; target: string; produced: string; good: string; rejected: string; rework: string };
type Row = Record<string, string | number | null>;
interface Board {
  from: string;
  to: string;
  totals: Totals & { finalGood: string };
  byOperation: (Totals & { operationNo: number; operationId: string })[];
  byMachine: (Totals & { name: string })[];
  byOperator: (Totals & { name: string })[];
  byShift: (Totals & { name: string })[];
  processNames: Record<string, string>;
  wip: Row[] | null;
  downtime: Row[] | null;
  pending: { kind: string; label: string; count: number }[];
  batches: { batch: string; part: string; route: string | null; steps: { operationNo: number; process: string; good: string }[]; finished: string | null; planned: string | null; percent: number | null }[];
}

const q = (value: unknown) => formatQuantity(value as string);

function Section({ title, headers, rows, empty, chart }: { title: string; headers: string[]; rows: (string | React.ReactNode)[][]; empty: string; chart?: React.ReactNode }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{t(title)}</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">{t(empty)}</p>
        ) : (
          <>
            {chart && <div className="mb-5">{chart}</div>}
            <div className="table-frame">
              <table className="data-table" aria-label={t(title)}>
                <thead>
                  <tr>
                    {headers.map((h) => (
                      <th key={h} scope="col">
                        {t(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

const SPLIT = [
  { label: 'Good', color: CHART.good },
  { label: 'Rework', color: CHART.warning },
  { label: 'Rejected', color: CHART.critical },
];
const split = (rows: (Totals & { label: string })[]) => <BarChart series={SPLIT} rows={rows.map((r) => ({ label: r.label, values: [Number(r.good), Number(r.rework), Number(r.rejected)] }))} />;

const OUTPUT = ['Target', 'Produced', 'Good', 'Rejected', 'Rework'];
/** A target nobody entered is not a target of zero. */
const target = (value: string) => (Number(value) ? q(value) : '—');
const output = (t: Totals) => [target(t.target), q(t.produced), q(t.good), q(t.rejected), q(t.rework)];

export function ProductionDashboard() {
  const { get, set } = useListParams();
  const { currentData, error, refetch } = api.useGetQuery({ url: '/production/dashboard', params: { from: get('from'), to: get('to') } });
  const board = currentData?.data as Board | undefined;
  const none = 'No verified production in this period.';
  return (
    <>
      <PageHeader title={t('Production dashboard')} description={t('Verified entries only. Shows today unless you choose dates.')} />
      <Card className="mb-6 [&>div]:border-b-0">
        <FilterBar
          filters={[
            { type: 'date', key: 'from', label: 'From' },
            { type: 'date', key: 'to', label: 'To' },
          ]}
          values={get}
          onChange={set}
        />
      </Card>
      {error ? (
        <ErrorState message={errorMessage(error)} onRetry={refetch} />
      ) : !board ? (
        <LoadingState />
      ) : (
        <div className="space-y-6">
          <div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
              {(
                [
                  ['Target', board.totals.target, Target, 'default'],
                  ['Operation output', board.totals.produced, Factory, 'default'],
                  ['Good', board.totals.good, CheckCircle2, 'success'],
                  ['Rejected', board.totals.rejected, XCircle, 'danger'],
                  ['Rework', board.totals.rework, RefreshCw, 'warning'],
                  ['Good at last operation', board.totals.finalGood, PackageCheck, 'success'],
                ] as const
              ).map(([label, value, icon, tone]) => (
                // A red figure is kept for rejections that exist.
                <StatTile key={label} label={label} value={label === 'Target' ? target(value) : q(value)} icon={icon} tone={tone === 'danger' && !Number(value) ? 'default' : tone} />
              ))}
            </div>
            <p className="mt-2.5 text-xs text-muted-foreground">{t('Output adds up every operation, so one part processed at three operations counts three times.')}</p>
          </div>
          <div className="grid grid-cols-1 items-start gap-4 2xl:grid-cols-2">
            <Section
              title={t('Pending verification')}
              headers={['What', 'Waiting']}
              empty={t('Nothing for you to see.')}
              rows={board.pending.map((p) => [
                <Link key={p.kind} className="text-link" to={`/ops/${p.kind}?status=SUBMITTED`}>
                  {t(p.label)}
                </Link>,
                String(p.count),
              ])}
            />
            <Section title={t('By operation')} headers={['Operation', ...OUTPUT]} empty={none} chart={split(board.byOperation.map((r) => ({ ...r, label: `${r.operationNo} ${board.processNames[r.operationId] ?? ''}` })))} rows={board.byOperation.map((r) => [`${r.operationNo} ${board.processNames[r.operationId] ?? ''}`, ...output(r)])} />
            <Section title={t('By machine')} headers={['Machine', ...OUTPUT]} empty={none} chart={split(board.byMachine.map((r) => ({ ...r, label: r.name })))} rows={board.byMachine.map((r) => [r.name, ...output(r)])} />
            <Section title={t('By operator')} headers={['Operator', ...OUTPUT]} empty={none} rows={board.byOperator.map((r) => [r.name, ...output(r)])} />
            <Section title={t('By shift')} headers={['Shift', ...OUTPUT]} empty={none} rows={board.byShift.map((r) => [r.name, ...output(r)])} />
            {board.downtime && (
              <Section
                title={t('Machine downtime')}
                headers={['Machine', 'Type', 'Events', 'Minutes', 'Verified minutes', 'Still running']}
                empty={t('No events in this period.')}
                rows={board.downtime.map((r) => [String(r.machine), words(String(r.type)), String(r.events), String(r.minutes), String(r.verifiedMinutes), String(r.stillRunning)])}
              />
            )}
          </div>
          {board.wip && (
            <Section
              title={t('WIP by operation, now')}
              headers={['Batch', 'Part', 'Operation', 'Waiting to process', 'Good', 'Rework', 'Rejected', 'Scrap']}
              empty={t('No work in progress.')}
              rows={board.wip.map((r) => [String(r.batch), String(r.part), String(r.operationNo), q(r.waiting), q(r.good), q(r.rework), q(r.rejected), q(r.scrap)])}
            />
          )}
          <Section
            title={t('Batch progress, all dates')}
            headers={['Batch', 'Part', 'Route', 'Good per operation', 'Good at last operation', 'Planned', 'Progress']}
            empty={t('No batch has verified production.')}
            rows={board.batches.map((b) => [
              b.batch,
              b.part,
              b.route ?? t('No route'),
              b.steps.map((s) => `${s.operationNo} ${s.process}: ${q(s.good)}`).join('; '),
              b.finished === null ? '—' : q(b.finished),
              b.planned === null ? t('No job card') : q(b.planned),
              b.percent === null ? '—' : `${b.percent}%`,
            ])}
          />
        </div>
      )}
    </>
  );
}
