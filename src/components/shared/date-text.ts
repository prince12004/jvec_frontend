// The values are the ones the browser's own date inputs use, so nothing else changes:
// date `2026-12-11`, time `14:30`, date and time `2026-12-11T14:30`.
export type PickerMode = 'date' | 'time' | 'datetime';

const two = (n: number) => String(n).padStart(2, '0');

function day(year: number, month: number, date: number) {
  const check = new Date(year, month - 1, date);
  const real = check.getFullYear() === year && check.getMonth() === month - 1 && check.getDate() === date;
  return real && year >= 1900 ? `${year}-${two(month)}-${two(date)}` : null;
}

function parseDate(text: string) {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (iso) return day(+iso[1], +iso[2], +iso[3]);
  const typed = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
  return typed ? day(+typed[3], +typed[2], +typed[1]) : null;
}

function parseTime(text: string) {
  const found = /^(\d{1,2})[:.](\d{2})(?::\d{2})?\s*([ap])?\.?(?:m\.?)?$/i.exec(text);
  if (!found) return null;
  let hour = +found[1];
  const half = found[3]?.toLowerCase();
  if (half) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (half === 'p' ? 12 : 0);
  }
  return hour < 24 && +found[2] < 60 ? `${two(hour)}:${found[2]}` : null;
}

/** The value for what was typed, or null while it is not a real date or time. */
export function parseText(mode: PickerMode, text: string): string | null {
  const trimmed = text.trim();
  if (mode === 'date') return parseDate(trimmed);
  if (mode === 'time') return parseTime(trimmed);
  const [, first = '', rest = ''] = /^([\d/.-]+)(?:T|,?\s+)(.+)$/.exec(trimmed) ?? [];
  const date = parseDate(first);
  const time = parseTime(rest);
  return date && time ? `${date}T${time}` : null;
}

export const hourOf = (time: string) => ((+time.slice(0, 2) + 11) % 12) + 1;
export const showTime = (time: string) => `${two(hourOf(time))}:${time.slice(3, 5)} ${+time.slice(0, 2) < 12 ? 'AM' : 'PM'}`;
const showDate = (date: string) => date.split('-').reverse().join('/');

export function showText(mode: PickerMode, value: string) {
  if (!value) return '';
  if (mode === 'date') return showDate(value);
  if (mode === 'time') return showTime(value);
  return `${showDate(value.slice(0, 10))} ${showTime(value.slice(11))}`;
}

/** Today and now at the plant, whatever the device is set to. */
export const plantNow = () => new Date(Date.now() + 19_800_000).toISOString().slice(0, 16);
