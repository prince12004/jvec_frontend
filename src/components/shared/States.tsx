import { t } from '@/i18n';
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" className="flex animate-fade flex-col items-center justify-center gap-3 p-12 text-[13px] font-medium text-muted-foreground">
      <Loader2 className="size-7 animate-spin text-primary" aria-hidden />
      {t(label)}
    </div>
  );
}

export function EmptyState({ title = 'Nothing to show', hint }: { title?: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-6 py-12 text-center">
      <span className="mb-2 grid size-12 place-items-center rounded-full bg-muted text-muted-foreground ring-8 ring-muted/40">
        <Inbox className="size-5" aria-hidden />
      </span>
      <p className="font-semibold">{t(title)}</p>
      {hint && <p className="max-w-sm text-[13px] text-muted-foreground">{t(hint)}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry, children }: { message: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <div role="alert" className="flex animate-rise flex-col items-center gap-4 px-6 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive ring-8 ring-destructive/5">
        <AlertTriangle className="size-5" aria-hidden />
      </span>
      <p className="max-w-md font-medium">{t(message)}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t('Try again')}
        </Button>
      )}
      {children}
    </div>
  );
}
