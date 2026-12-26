// Horizontal bars drawn from rows already on the page. The table beside it is the
// readable equivalent, so the drawing is hidden from screen readers.
import { t } from '@/i18n';
export interface Series {
  label: string;
  color: string;
}

export interface BarRow {
  label: string;
  /** One value for each series, all in the same unit. */
  values: number[];
}

export const CHART = {
  brand: '#a13024',
  gold: '#c9922e',
  good: '#0aac23',
  warning: '#fbb315',
  critical: '#dc3c3d',
  /** One hue, light to dark: older is darker. */
  age: ['#df978c', '#c45f52', '#a13024', '#671a12'],
};

const LIMIT = 8;
const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 }); // Western digits and Indian grouping suit both languages.
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export function BarChart({ series, rows, unit }: { series: Series[]; rows: BarRow[]; unit?: string }) {
  const drawn = rows.filter((r) => sum(r.values) > 0);
  if (!drawn.length) return null;
  // The largest rows, kept in the order they arrived.
  const largest = new Set([...drawn].sort((a, b) => sum(b.values) - sum(a.values)).slice(0, LIMIT));
  const shown = drawn.filter((r) => largest.has(r));
  const max = Math.max(...shown.map((r) => sum(r.values)));
  return (
    <div aria-hidden="true">
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {series.length > 1 &&
          series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
              {t(s.label)}
            </span>
          ))}
        {unit && <span className="ml-auto">{t('in {unit}', { unit: t(unit) })}</span>}
      </div>
      <div className="space-y-2.5">
        {shown.map((row, i) => (
          <div key={`${row.label}-${i}`} className="group relative grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]">
            <span className="truncate text-xs font-medium text-muted-foreground" title={t(row.label)}>
              {t(row.label)}
            </span>
            <div className="flex items-center gap-2">
              <div className="flex h-4 min-w-0 flex-1 items-stretch">
                <div className="flex origin-left animate-grow gap-0.5 overflow-hidden rounded-r transition-[filter] group-hover:brightness-110" style={{ width: `${(sum(row.values) / max) * 100}%` }}>
                  {row.values.map((value, s) => (value > 0 ? <span key={s} style={{ flexGrow: value, flexBasis: 0, minWidth: 2, background: series[s].color }} /> : null))}
                </div>
              </div>
              <span className="w-16 shrink-0 text-right text-xs font-semibold tabular-nums">{number.format(sum(row.values))}</span>
            </div>
            <div className="pointer-events-none invisible absolute bottom-full right-0 z-10 mb-1.5 min-w-40 max-w-full rounded-lg border bg-card px-3 py-2 text-xs opacity-0 shadow-raised transition-opacity group-hover:visible group-hover:opacity-100">
              <p className="mb-1 break-words font-semibold">{t(row.label)}</p>
              {series.map((s, index) => (
                <p key={s.label} className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span className="size-2 rounded-sm" style={{ background: s.color }} />
                    {t(s.label)}
                  </span>
                  <span className="font-semibold tabular-nums">{number.format(row.values[index])}</span>
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
      {drawn.length > LIMIT && <p className="mt-3 text-xs text-muted-foreground">{t('The largest {shown} of {total}. The table lists every row.', { shown: LIMIT, total: drawn.length })}</p>}
    </div>
  );
}
