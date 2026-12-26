import { t } from '@/i18n';
import type { ReactNode } from 'react';

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="break-words text-[1.75rem] font-semibold leading-tight">{t(title)}</h1>
        <span className="mt-2 block h-0.5 w-10 rounded-full bg-primary" aria-hidden="true" />
        {description && <p className="mt-2 max-w-3xl text-muted-foreground">{t(description)}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
