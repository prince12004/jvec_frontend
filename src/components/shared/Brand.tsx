import { t } from '@/i18n';
import logo from '@/assets/logo.png';
import { cn } from '@/lib/utils';

/** The company mark. It is drawn in its own red, so it always sits on a light surface. */
export function Logo({ className }: { className?: string }) {
  return <img src={logo} alt={t('J.V.E.C. logo')} width={928} height={480} className={cn('h-10 w-auto shrink-0 select-none', className)} draggable={false} />;
}

/** The mark on a white plate, for dark surfaces. */
export function LogoPlate({ className }: { className?: string }) {
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-lg bg-white px-1.5 py-1 shadow-[0_6px_16px_-8px_rgb(0_0_0/0.6)]', className)}>
      <Logo className="h-8" />
    </span>
  );
}
