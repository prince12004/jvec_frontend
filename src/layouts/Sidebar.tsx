import { t } from '@/i18n';
import { Link, NavLink } from 'react-router';
import { useAppSelector } from '@/app/store';
import { LogoPlate } from '@/components/shared/Brand';
import { visibleNavigation } from '@/config/navigation';
import { useIsSuperAdmin } from '@/features/auth/guards';
import { cn } from '@/lib/utils';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const permissions = useAppSelector((s) => s.auth.user?.permissions ?? NONE);
  const superAdmin = useIsSuperAdmin();
  const organization = useAppSelector((s) => s.auth.user?.organization.name);
  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className={cn('flex h-16 shrink-0 items-center gap-2.5 border-b border-white/10 px-3.5', onNavigate && 'pr-12')}>
        <Link
          to="/"
          onClick={onNavigate}
          aria-label={t('Home')}
          className="-m-1 flex min-w-0 items-center gap-2.5 rounded-lg p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e39a8e]"
        >
          <LogoPlate />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13.5px] font-semibold text-white">{t('JV Engineering ERP')}</p>
            <p className="truncate text-[11px] text-sidebar-foreground/70">{organization}</p>
          </div>
        </Link>
      </div>
      <nav aria-label={t('Main')} className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4 [scrollbar-color:rgb(255_255_255/0.15)_transparent] [scrollbar-width:thin]">
        {visibleNavigation(permissions, superAdmin).map((group) => (
          <div key={group.section}>
            <p className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/50">{t(group.section)}</p>
            <div className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e39a8e]',
                      isActive
                        ? 'bg-gradient-to-r from-primary to-primary/70 text-white shadow-[0_8px_20px_-10px_rgb(161_48_36/0.9)] before:absolute before:-left-3 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r before:bg-[#e39a8e]'
                        : 'hover:bg-white/[0.06] hover:text-white',
                    )
                  }
                >
                  <Icon className="size-4 shrink-0 opacity-90" aria-hidden />
                  <span className="min-w-0 truncate">{t(label)}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );
}

const NONE: string[] = [];
