import { t } from '@/i18n';
import { Search } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { DatePicker } from './DatePicker';
import { Input, Select } from '@/components/ui/input';

export type Filter =
  | { type: 'select'; key: string; label: string; options: { value: string; label: string }[] }
  | { type: 'date'; key: string; label: string };

interface Props {
  searchLabel?: string;
  filters?: Filter[];
  values: (key: string) => string | undefined;
  onChange: (changes: Record<string, string | undefined>) => void;
}

export function FilterBar({ searchLabel, filters = [], values, onChange }: Props) {
  const id = useId();
  const applied = values('search') ?? '';
  const [search, setSearch] = useState(applied);
  const latest = useRef(onChange);
  latest.current = onChange;

  useEffect(() => {
    if (search.trim() === applied) return;
    const timer = setTimeout(() => latest.current({ search: search.trim() || undefined }), 300);
    return () => clearTimeout(timer);
  }, [search, applied]);

  return (
    <div className="grid grid-cols-2 items-end gap-3 border-b bg-muted/25 px-4 py-3.5 sm:flex sm:flex-wrap">
      {searchLabel && (
        <div className="relative col-span-2 sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            className="pl-9"
            aria-label={searchLabel}
            placeholder={searchLabel}
            maxLength={100}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}
      {filters.map((filter) => (
        <div key={filter.key} className="flex min-w-0 flex-col gap-1">
          <label htmlFor={`${id}-${filter.key}`} className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t(filter.label)}
          </label>
          {filter.type === 'select' ? (
            <Select id={`${id}-${filter.key}`} wrapperClassName="sm:w-48" value={values(filter.key) ?? ''} onChange={(e) => onChange({ [filter.key]: e.target.value || undefined })}>
              <option value="">{t('All')}</option>
              {filter.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {t(o.label)}
                </option>
              ))}
            </Select>
          ) : (
            <div className="min-w-0 sm:w-44">
              <DatePicker mode="date" id={`${id}-${filter.key}`} value={values(filter.key) ?? ''} onChange={(next) => next !== (values(filter.key) ?? '') && onChange({ [filter.key]: next || undefined })} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
