// One screen for every dashboard: the server decides what each person may see.
import { t } from '@/i18n';
import { Link, useParams } from 'react-router';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { FilterBar } from '@/components/shared/FilterBar';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState, LoadingState } from '@/components/shared/States';
import { StatTile } from '@/components/shared/StatTile';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useListParams } from '@/hooks/useListParams';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { RecentWorkflow } from '@/features/operations/Workflow';
import { TableChart } from './charts';

interface Board {
  label: string;
  from: string;
  to: string;
  cards: { label: string; value: string; note?: string; to?: string }[];
  queues: { label: string; count: number; to: string }[];
  tables: { title: string; columns: [string, string][]; rows: Record<string, string | number>[] }[];
  shortcuts: { label: string; to: string }[];
}

export function useDashboards() {
  const { data } = api.useGetQuery({ url: '/dashboards' });
  return (data?.data ?? []) as { key: string; label: string }[];
}

export function DashboardView({ board: named }: { board?: string } = {}) {
  const params = useParams();
  const key = named ?? params.key ?? '';
  const { get, set } = useListParams();
  const { currentData, error, refetch } = api.useGetQuery({ url: `/dashboards/${key}`, params: { from: get('from'), to: get('to') } });
  const board = currentData?.data as Board | undefined;
  if (error) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  if (!board) return <LoadingState />;
  return (
    <>
      <PageHeader
        title={t('{name} dashboard', { name: t(board.label) })}
        description={t('From saved records only. Period: {from} to {to}; balances and queues are as of now.', { from: formatDate(board.from), to: formatDate(board.to) })}
        actions={board.shortcuts.map((s) => (
          <Button key={s.to} asChild>
            <Link to={s.to}>{t(s.label)}</Link>
          </Button>
        ))}
      />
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
      <div className="space-y-6">
        {board.cards.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {board.cards.map((c) => (
              // A figure in several units shows one line per unit.
              <StatTile
                key={c.label}
                label={c.label}
                value={String(c.value)
                  .split(' · ')
                  .map((part) => (
                    <div key={part}>{t(part)}</div>
                  ))}
                note={c.note}
                to={c.to}
              />
            ))}
          </div>
        )}
        {board.queues.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>{t('Work queue')}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {board.queues.map((q) => (
                <Link key={q.label} to={q.to} className={cn('tile-link p-4', q.count > 0 && 'border-warning/35 bg-warning/[0.06]')}>
                  <span className={cn('block text-2xl font-bold tabular-nums', q.count === 0 && 'text-muted-foreground/60')}>{q.count}</span>
                  <span className="text-[13px] leading-snug text-muted-foreground">{t(q.label)}</span>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}
        {['admin', 'super-admin', 'gate-inward'].includes(key) && <RecentWorkflow />}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {board.tables.map((table) => (
            // A wide table, or the only one, takes the whole row.
            <Card key={table.title} className={cn('min-w-0', (board.tables.length === 1 || table.columns.length > 5) && 'xl:col-span-2')}>
              <CardHeader>
                <CardTitle>{t(table.title)}</CardTitle>
              </CardHeader>
              <CardContent>
                {table.rows.length === 0 ? (
                  <p className="py-6 text-center text-muted-foreground">{t('Nothing recorded.')}</p>
                ) : (
                  <>
                    <TableChart title={table.title} rows={table.rows} />
                    <div className="table-frame">
                      <table className="data-table" aria-label={t(table.title)}>
                        <thead>
                          <tr>
                            {table.columns.map(([column, header]) => (
                              <th key={column} scope="col">
                                {t(header)}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {table.rows.map((row, i) => (
                            <tr key={i}>
                              {table.columns.map(([column]) => (
                                <td key={column}>{typeof row[column] === 'string' ? t(row[column] as string) : row[column]}</td>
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
          ))}
        </div>
      </div>
    </>
  );
}
