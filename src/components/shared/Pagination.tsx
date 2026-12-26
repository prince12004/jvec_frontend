import { t } from '@/i18n';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PageMeta } from '@/api/types';

export function Pagination({ meta, onPageChange }: { meta: PageMeta; onPageChange: (page: number) => void }) {
  const { page, pageSize, total, totalPages } = meta;
  const from = total === 0 ? 0 : Math.min((page - 1) * pageSize + 1, total);
  const to = Math.min(page * pageSize, total);
  return (
    <nav aria-label={t('Pagination')} className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/25 px-4 py-3">
      <p className="text-[13px] font-medium tabular-nums text-muted-foreground">
        {t('{from}–{to} of {total}', { from, to, total })}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft />{' '}{t('Previous')}
        </Button>
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          {t('Next')}{' '}<ChevronRight />
        </Button>
      </div>
    </nav>
  );
}
