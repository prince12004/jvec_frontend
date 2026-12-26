import { t } from '@/i18n';
import { Bell } from 'lucide-react';
import { Link } from 'react-router';
import { api } from '@/api/endpoints';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatDateTime } from '@/lib/format';

export function NotificationsMenu() {
  const { data } = api.useNotificationsQuery();
  const [readAll] = api.useReadAllNotificationsMutation();
  const unread = data?.unread ?? 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={t('Notifications, {count} unread', { count: unread })}>
          <Bell />
          {unread > 0 && (
            <span className="absolute right-0.5 top-0.5 min-w-[18px] rounded-full bg-destructive px-1 text-[10px] font-bold leading-[18px] text-destructive-foreground ring-2 ring-card">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[min(24rem,calc(100vw-1.5rem))] p-2">
        <DropdownMenuLabel className="px-3 pb-2 pt-2 text-sm font-semibold text-foreground">{t('Notifications')}</DropdownMenuLabel>
        {!data?.items.length && <p className="px-3 py-8 text-center text-muted-foreground">{t('No notifications yet.')}</p>}
        {/* A long list scrolls inside the popup instead of running off the screen. */}
        <div className="max-h-[min(28rem,65vh)] space-y-1.5 overflow-y-auto pr-0.5">
        {data?.items.map((n) => (
          <div key={n.id} className={`space-y-0.5 rounded-lg px-3.5 py-3 ${n.readAt ? '' : 'bg-accent/60'}`}>
            <p className={n.readAt ? 'text-[13px]' : 'text-[13px] font-semibold'}>
              {(n as { data?: { link?: string } }).data?.link ? (
                <DropdownMenuItem asChild className="p-0">
                  <Link to={(n as { data?: { link?: string } }).data!.link!}>{t(n.title)}</Link>
                </DropdownMenuItem>
              ) : (
                t(n.title)
              )}
            </p>
            {n.body && <p className="text-xs text-muted-foreground">{t(n.body)}</p>}
            <p className="text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
          </div>
        ))}
        </div>
        {unread > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void readAll()}>{t('Mark all as read')}</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
