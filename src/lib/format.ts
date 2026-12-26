import { getLanguage } from '@/i18n';
// All dates are shown in the plant's time zone, whatever the viewer's device is set to.
const TIME_ZONE = 'Asia/Kolkata';
const EMPTY = '—';

export const locale = () => (getLanguage() === 'hi' ? 'hi-IN' : 'en-IN');

const DATE: Intl.DateTimeFormatOptions = { timeZone: TIME_ZONE, day: '2-digit', month: 'short', year: 'numeric' };
const DATE_TIME: Intl.DateTimeFormatOptions = { ...DATE, hour: '2-digit', minute: '2-digit' };

function format(options: Intl.DateTimeFormatOptions, value: string | Date | null | undefined) {
  if (!value) return EMPTY;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? EMPTY : new Intl.DateTimeFormat(locale(), options).format(parsed);
}

export const formatDate = (value: string | Date | null | undefined) => format(DATE, value);
export const formatDateTime = (value: string | Date | null | undefined) => format(DATE_TIME, value);

/** The API sends quantities as decimal strings; Intl formats them without float rounding. */
export function formatQuantity(value: string | number | null | undefined, unit?: string, maxDecimals = 4) {
  if (value === null || value === undefined || value === '') return EMPTY;
  const formatter = new Intl.NumberFormat(locale(), { maximumFractionDigits: maxDecimals });
  const text = formatter.format(value as number);
  return unit ? `${text} ${unit}` : text;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

/** Start or end of a calendar day in India, as an ISO instant, for date filters. */
export const dayBoundary = (day: string, edge: 'start' | 'end') =>
  `${day}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}+05:30`;
