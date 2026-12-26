import { t } from '@/i18n';
import { useSearchParams } from 'react-router';
import { cn } from '@/lib/utils';

/** Tabs kept in the URL (?tab=), so a tab can be linked and survives reload. */
export function useTabs<T extends string>(tabs: { id: T; label: string }[]) {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab') as T | null;
  const active = tabs.find((t) => t.id === requested)?.id ?? tabs[0]?.id;
  const bar = (
    <div role="tablist" className="mb-4 inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border bg-muted/70 p-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === active}
          className={cn('whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-150', tab.id === active ? 'bg-card text-primary shadow-card' : 'text-muted-foreground hover:text-foreground')}
          onClick={() => setParams({ tab: tab.id }, { replace: true })}
        >
          {t(tab.label)}
        </button>
      ))}
    </div>
  );
  return { active, bar };
}
