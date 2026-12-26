import { t } from '@/i18n';
import { api } from '@/api/endpoints';
import { Badge } from '@/components/ui/badge';
import { words } from '@/features/masters/display';
import type { Values } from '@/features/masters/types';
import { formatDate, formatDateTime, formatQuantity } from '@/lib/format';
import type { FieldDef, OperationDef } from './types';

export function useOperations() {
  const query = api.useGetQuery({ url: '/operations' });
  return { ...query, operations: (query.data?.data ?? []) as OperationDef[] };
}

const TONES: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'neutral'> = {
  DRAFT: 'neutral',
  SUBMITTED: 'warning',
  OPEN: 'warning',
  PARTIALLY_ISSUED: 'warning',
  VERIFIED: 'info',
  AUTHORIZED: 'info',
  APPROVED: 'success',
  SENT: 'warning',
  CLOSED: 'success',
  DISPATCHED: 'success',
  OUT: 'warning',
  POSTED: 'success',
  RECEIVED: 'success',
  RETURNED: 'success',
  FULFILLED: 'success',
  CANCELLED: 'danger',
  REVERSED: 'danger',
};

export const StatusBadge = ({ status }: { status: string }) => <Badge tone={TONES[status] ?? 'neutral'}>{words(status)}</Badge>;

export function show(type: string | undefined, value: unknown, refLabels: Record<string, string>): string {
  if (value === null || value === undefined || value === '') return '—';
  if (type === 'ref') return refLabels[value as string] ?? '—';
  if (type === 'qty') return formatQuantity(value as string);
  if (type === 'date') return formatDate(value as string);
  if (type === 'datetime') return formatDateTime(value as string);
  if (type === 'enum') return words(value as string);
  if (type === 'boolean') return t(value ? 'Yes' : 'No');
  return String(value);
}

/** A lookup keeps the text it was chosen by next to its value. */
export const lookupLabel = (field: FieldDef, values: Values) => (values[field.name === 'lot' ? 'lotLabel' : `${field.name}Label`] ?? values[field.name]) as string;
