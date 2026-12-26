import { t } from '@/i18n';
import { ChevronDown, DoorOpen, LogOut, UserCog } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useAppSelector } from '@/app/store';
import { portalOf, PORTALS } from '@/config/portals';
import { useSwitchPortal } from '@/features/portals/useSwitchPortal';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function UserMenu() {
  const user = useAppSelector((s) => s.auth.user);
  const [logout] = api.useLogoutMutation();
  const navigate = useNavigate();
  const [openPortal] = useSwitchPortal();
  if (!user) return null;
  const portals = PORTALS.filter((p) => user.portals?.includes(p.key) && p.key !== user.portal);

  const signOut = async () => {
    try {
      const portal = portalOf(user.portal)?.key;
      await logout().unwrap();
      navigate(portal ? `/${portal}/login` : '/login', { replace: true });
    } catch (error) {
      toast.error(`${t('Sign out failed.')} ${errorMessage(error)}`);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-11 gap-2.5 px-2" aria-label={t('User menu')}>
          <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-primary to-primary-hover text-[13px] text-white ring-2 ring-white">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <span className="hidden min-w-0 text-left leading-tight md:block">
            <span className="block max-w-40 truncate text-[13px]">{user.name}</span>
            <span className="block max-w-40 truncate text-[11px] font-normal text-muted-foreground">{t(user.roles[0]?.name ?? '')}</span>
          </span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="max-h-[70vh] overflow-y-auto">
        <DropdownMenuLabel>
          <span className="block text-[13px] font-semibold text-foreground">{user.email}</span>
          {user.roles.map((r) => t(r.name)).join(', ')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {(portals.length > 0 || user.portal) && (
          <>
            <DropdownMenuLabel>{t('Switch portal')}</DropdownMenuLabel>
            {portals.map((p) => (
              <DropdownMenuItem key={p.key} onSelect={() => void openPortal(p.key)}>
                <DoorOpen />{' '}{t(p.name)}
              </DropdownMenuItem>
            ))}
            {user.portal && (
              <DropdownMenuItem onSelect={() => void openPortal(null)}>
                <DoorOpen />{' '}{t('All my access')}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem onSelect={() => navigate('/account')}>
          <UserCog />{' '}{t('My account')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut />{' '}{t('Sign out')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
