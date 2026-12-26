import { t } from '@/i18n';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { EmptyState, ErrorState, LoadingState } from './States';

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortable?: boolean;
  className?: string;
}

export interface Sort {
  sortBy?: string;
  sortOrder: 'asc' | 'desc';
}

interface Props<T> {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  loading?: boolean;
  fetching?: boolean;
  error?: string;
  onRetry?: () => void;
  sort?: Sort;
  onSortChange?: (sort: Sort) => void;
  caption: string;
  /** Where "View details" leads, for rows that have a page of their own. */
  rowHref?: (row: T) => string;
  /** What "View details" does, for rows a page shows in its own window. */
  onView?: (row: T) => void;
  /** For tables that are themselves a form. */
  noDetails?: boolean;
}

/** Stays in sight when a wide table is scrolled sideways. */
const PINNED = 'sticky right-0 w-px whitespace-nowrap border-l bg-card print:hidden';
const BUTTONS = ['actions', 'open'];

export function DataTable<T>({ columns, rows, rowKey, loading, fetching, error, onRetry, sort, onSortChange, caption, rowHref, onView, noDetails }: Props<T>) {
  const [viewing, setViewing] = useState<T>();
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (loading || !rows) return <LoadingState />;
  if (!rows.length) return <EmptyState title={t('No records found')} hint={t('Try changing the search or filters.')} />;

  return (
    <div className="overflow-x-auto" aria-busy={fetching}>
      <table className={cn('data-table min-w-[640px] transition-opacity', fetching && 'opacity-60')}>
        <caption className="sr-only">{t(caption)}</caption>
        <thead>
          <tr>
            {columns.map((column) => {
              const active = sort?.sortBy === column.key;
              const Icon = !active ? ArrowUpDown : sort.sortOrder === 'asc' ? ArrowUp : ArrowDown;
              return (
                <th
                  key={column.key}
                  scope="col"
                  className={column.className}
                  aria-sort={active ? (sort.sortOrder === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  {column.sortable && onSortChange ? (
                    <button
                      type="button"
                      className={cn('inline-flex items-center gap-1.5 rounded-sm uppercase tracking-wider transition-colors hover:text-foreground', active && 'text-primary')}
                      onClick={() =>
                        onSortChange({ sortBy: column.key, sortOrder: active && sort.sortOrder === 'asc' ? 'desc' : 'asc' })
                      }
                    >
                      {t(column.header)}
                      <Icon className="size-3" aria-hidden />
                    </button>
                  ) : (
                    t(column.header)
                  )}
                </th>
              );
            })}
            {!noDetails && (
              <th scope="col" className={cn(PINNED, "z-10 !bg-muted")}>
                {t('Details')}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((column) => (
                <td key={column.key} className={column.className}>
                  {column.cell(row)}
                </td>
              ))}
              {!noDetails && (
                <td className={PINNED}>
                  {rowHref ? (
                    <Button variant="outline" size="sm" asChild>
                      <Link to={rowHref(row)}>{t('View details')}</Link>
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => (onView ?? setViewing)(row)}>
                      {t('View details')}
                    </Button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <Dialog open={viewing !== undefined} onOpenChange={(open) => !open && setViewing(undefined)}>
        {viewing !== undefined && (
          <DialogContent className="max-w-2xl">
            <DialogTitle>{t('Details')}</DialogTitle>
            <DialogDescription>{t(caption)}</DialogDescription>
            <dl className="mt-3 grid grid-cols-[minmax(7rem,1fr)_2fr] overflow-hidden rounded-xl border [&_dd]:border-b [&_dd]:px-4 [&_dd]:py-2.5 [&_dt]:border-b [&_dt]:bg-muted/40 [&_dt]:px-4 [&_dt]:py-2.5">
              {columns
                .filter((column) => !BUTTONS.includes(column.key))
                .map((column) => (
                  <div key={column.key} className="contents">
                    <dt className="text-muted-foreground">{t(column.header)}</dt>
                    <dd className="min-w-0 break-words">{column.cell(viewing)}</dd>
                  </div>
                ))}
            </dl>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
