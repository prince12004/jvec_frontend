import { t } from '@/i18n';
import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';

const TONES = {
  default: 'bg-accent text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  danger: 'bg-destructive/10 text-destructive',
};

interface Props {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon?: LucideIcon;
  tone?: keyof typeof TONES;
  /** Makes the whole tile a link. */
  to?: string;
  linkLabel?: string;
}

export function StatTile({ label, value, note, icon: Icon, tone = 'default', to, linkLabel }: Props) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{t(label)}</p>
        {Icon ? (
          <span className={cn('hidden size-9 shrink-0 place-items-center rounded-lg min-[420px]:grid', TONES[tone])}>
            <Icon className="size-[18px]" aria-hidden />
          </span>
        ) : (
          to && <ArrowUpRight className="size-4 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-primary" aria-hidden />
        )}
      </div>
      <div className={cn('mt-2 break-words text-xl font-bold tracking-tight sm:text-2xl', tone === 'danger' && 'text-destructive')}>{value}</div>
      {note && <div className="mt-1 text-xs text-muted-foreground">{typeof note === 'string' ? t(note) : note}</div>}
    </>
  );
  return to ? (
    <Link to={to} aria-label={linkLabel} className="tile-link group block min-w-0 p-4 sm:p-5">
      {body}
    </Link>
  ) : (
    <div className="min-w-0 rounded-xl border bg-card p-4 shadow-card sm:p-5">{body}</div>
  );
}
