// Which dashboard tables are also drawn. One chart per unit: unlike units are never on one scale.
import { BarChart, CHART, type BarRow, type Series } from '@/components/shared/BarChart';

type Row = Record<string, string | number>;

interface Spec {
  label: (row: Row) => string;
  series: [key: string, label: string, color: string][];
  /** Every row is in this unit; otherwise rows are grouped by their `uom`. */
  unit?: string;
}

const SPECS: Record<string, Spec> = {
  'Work in progress by operation': { label: (r) => `Op ${r.operation} · ${r.part}`, series: [['quantity', 'Quantity', CHART.brand]] },
  'Pending with ED vendors, by age': {
    label: (r) => String(r.vendor),
    series: [
      ['d7', '0–7 days', CHART.age[0]],
      ['d15', '8–15 days', CHART.age[1]],
      ['d30', '16–30 days', CHART.age[2]],
      ['older', 'Over 30 days', CHART.age[3]],
    ],
  },
  'Machine time recorded': {
    label: (r) => String(r.machine),
    series: [
      ['run', 'Run', CHART.brand],
      ['stopped', 'Downtime', CHART.gold],
    ],
    unit: 'minutes',
  },
  'Finished goods by part': {
    label: (r) => String(r.part),
    series: [
      ['unpacked', 'Unpacked', CHART.brand],
      ['packed', 'Packed', CHART.gold],
    ],
  },
  'Dispatched in the period': { label: (r) => String(r.customer), series: [['quantity', 'Quantity', CHART.brand]] },
  'Activity by department': { label: (r) => String(r.department), series: [['actions', 'Recorded actions', CHART.brand]], unit: 'actions' },
};

export function TableChart({ title, rows }: { title: string; rows: Row[] }) {
  const spec = SPECS[title];
  if (!spec) return null;
  const series: Series[] = spec.series.map(([, label, color]) => ({ label, color }));
  const units = spec.unit ? [spec.unit] : [...new Set(rows.map((r) => String(r.uom)))];
  return (
    <div className="mb-5 space-y-5 empty:hidden">
      {units.map((unit) => {
        const drawn: BarRow[] = rows.filter((r) => spec.unit || String(r.uom) === unit).map((r) => ({ label: spec.label(r), values: spec.series.map(([key]) => Number(r[key]) || 0) }));
        return <BarChart key={unit} series={series} rows={drawn} unit={unit} />;
      })}
    </div>
  );
}
