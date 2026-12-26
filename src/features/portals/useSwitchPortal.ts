import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { PortalKey } from '@/config/portals';

/** Moves the signed-in session to another portal (or out of portals) and opens its home. */
export function useSwitchPortal() {
  const [switchPortal, { isLoading }] = api.useSwitchPortalMutation();
  const navigate = useNavigate();
  const open = async (portal: PortalKey | null) => {
    try {
      await switchPortal({ portal }).unwrap();
      navigate(portal ? `/${portal}/dashboard` : '/');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  return [open, isLoading] as const;
}
