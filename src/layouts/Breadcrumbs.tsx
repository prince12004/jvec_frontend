import { t } from '@/i18n';
import { ChevronRight } from 'lucide-react';
import { Fragment } from 'react';
import { Link, useMatches } from 'react-router';

export interface RouteHandle {
  crumb?: string;
}

export function Breadcrumbs() {
  const crumbs = useMatches()
    .filter((match) => (match.handle as RouteHandle | undefined)?.crumb)
    .map((match) => ({ path: match.pathname, label: (match.handle as RouteHandle).crumb! }));

  return (
    <nav aria-label={t('Breadcrumb')} className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
      {crumbs.map((crumb, index) => (
        <Fragment key={`${crumb.path}-${t(crumb.label)}`}>
          {index > 0 && <ChevronRight className="size-3 opacity-60" aria-hidden />}
          {index === crumbs.length - 1 ? (
            <span aria-current="page" className="font-semibold text-foreground">
              {t(crumb.label)}
            </span>
          ) : crumb.path === '/' ? (
            <Link to="/" className="transition-colors hover:text-primary">
              {t(crumb.label)}
            </Link>
          ) : (
            <span>{t(crumb.label)}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
