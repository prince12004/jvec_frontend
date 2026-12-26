import { t } from '@/i18n';
import { api } from '@/api/endpoints';
import { formatDate, formatQuantity } from '@/lib/format';
import type { FieldDef, MasterDef, MasterRecord, Values } from './types';

export function useDefinitions() {
  const query = api.useGetQuery({ url: '/masters' });
  return { ...query, definitions: (query.data?.data ?? []) as MasterDef[] };
}

export function useOptions(kind: string | undefined) {
  const { data } = api.useGetQuery({ url: `/masters/${kind}/options` }, { skip: !kind });
  return ((data?.data ?? []) as { id: string; label: string }[]).map((o) => ({ value: o.id, label: o.label }));
}

/** Keeps the saved choice selectable when it is no longer offered, so saving does not erase it. */
export function withCurrent(options: { value: string; label: string }[], value: unknown, label: string | null | undefined) {
  if (!value || options.some((o) => o.value === value)) return options;
  return [...options, { value: String(value), label: t('{name} (no longer offered)', { name: label ?? t('Saved choice') }) }];
}

/** A stored code as words, in the current language. */
export const words = (value: string) => t(value.replace(/_/g, ' '));

export function display(field: FieldDef, value: unknown, refLabels: MasterRecord['refLabels']): string {
  if (value === null || value === undefined || value === '') return '—';
  if (field.type === 'ref') return refLabels[value as string] ?? '—';
  if (field.type === 'decimal') return formatQuantity(value as string, undefined, 6);
  if (field.type === 'date') return formatDate(value as string);
  if (field.type === 'enum') return words(value as string);
  if (field.type === 'file') return t('File attached');
  if (field.type === 'rows') {
    return (value as Values[]).map((row) => field.columns!.map((c) => display(c, row[c.name], refLabels)).filter((v) => v !== '—').join(' · ')).join('\n') || '—';
  }
  return String(value);
}
