import { t } from '@/i18n';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ApiFailure } from './types';

function apiFailure(error: unknown): ApiFailure | undefined {
  const data = (error as { data?: unknown } | undefined)?.data;
  return data && typeof data === 'object' && 'code' in data ? (data as ApiFailure) : undefined;
}

export function errorMessage(error: unknown): string {
  const failure = apiFailure(error);
  if (failure) return t(failure.message);
  if ((error as { status?: unknown })?.status === 'FETCH_ERROR') return t('Cannot reach the server. Check your connection.');
  return t('Something went wrong. Please try again.');
}

/** Puts server validation errors on the matching form fields. */
export function applyFieldErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>, fields: readonly Path<T>[]) {
  for (const { field, message } of apiFailure(error)?.errors ?? []) {
    const name = field.split('.')[0] as Path<T>;
    if (fields.includes(name)) setError(name, { message });
  }
}
