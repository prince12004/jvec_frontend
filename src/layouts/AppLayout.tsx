import { t } from '@/i18n';
import { Menu } from 'lucide-react';
import { Suspense, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useAppSelector } from '@/app/store';
import { Logo } from '@/components/shared/Brand';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { LoadingState } from '@/components/shared/States';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { NotificationsMenu } from '@/features/notifications/NotificationsMenu';
import { useLiveNotifications } from '@/features/notifications/useLiveNotifications';
import { locale } from '@/lib/format';
import { Breadcrumbs } from './Breadcrumbs';
import { Sidebar } from './Sidebar';
import { UserMenu } from './UserMenu';

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const organization = useAppSelector((s) => s.auth.user?.organization.name);
  const { pathname } = useLocation();
  useLiveNotifications();
  const today = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

  return (
    <div className="min-h-screen md:grid md:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a href="#content" className="sr-only rounded-lg font-semibold focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-card focus:px-3 focus:py-2 focus:shadow-raised">
        {t('Skip to content')}
      </a>
      <aside className="sticky top-0 hidden h-screen md:block">
        <Sidebar />
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b bg-card/85 px-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('Open navigation')}>
                  <Menu />
                </Button>
              </DialogTrigger>
              <DialogContent
                aria-describedby={undefined}
                className="left-0 top-0 h-full max-h-full w-[17rem] translate-x-0 translate-y-0 animate-drawer overflow-hidden rounded-none border-0 bg-sidebar p-0 [&>button]:right-3 [&>button]:top-4 [&>button]:text-white/70 [&>button:hover]:bg-white/10 [&>button:hover]:text-white"
              >
                <DialogTitle className="sr-only">{t('Navigation')}</DialogTitle>
                <Sidebar onNavigate={() => setMenuOpen(false)} />
              </DialogContent>
            </Dialog>
            <Logo className="h-8 md:hidden" />
            <div className="hidden min-w-0 leading-tight sm:block">
              <p className="truncate font-semibold">{organization}</p>
              <p className="truncate text-xs text-muted-foreground">{today}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <NotificationsMenu />
            <span className="hidden h-6 w-px bg-border sm:block" aria-hidden />
            <UserMenu />
          </div>
        </header>
        <main id="content" className="mx-auto w-full max-w-[100rem] px-3 py-5 sm:px-6 lg:px-8 lg:py-7">
          <Breadcrumbs />
          {/* Letterhead on printed pages; the menus that carry the mark do not print. */}
          <Logo className="mb-4 hidden h-12 print:block" />
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<LoadingState />}>
              <div key={pathname} className="animate-rise">
                <Outlet />
              </div>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
