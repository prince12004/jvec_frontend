import { t } from '@/i18n';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { errorMessage } from '@/api/errors';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/States';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDefinitions } from './display';

export function MastersIndexPage() {
  const { definitions, isLoading, error, refetch } = useDefinitions();
  const groups = [...new Set(definitions.map((d) => d.group))];
  return (
    <>
      <PageHeader title={t('Master data')} description={t('The reference records every transaction uses.')} />
      {error ? (
        <ErrorState message={errorMessage(error)} onRetry={refetch} />
      ) : isLoading ? (
        <LoadingState />
      ) : !definitions.length ? (
        <EmptyState title={t('No masters available')} hint={t('Your roles do not include any master data.')} />
      ) : (
        <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <Card key={group}>
              <CardHeader>
                <CardTitle>{t(group)}</CardTitle>
              </CardHeader>
              <CardContent className="p-2">
                <ul>
                  {definitions
                    .filter((d) => d.group === group)
                    .map((d) => (
                      <li key={d.kind}>
                        <Link className="group flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" to={`/masters/${d.kind}`}>
                          {t(d.label)}
                          <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
                        </Link>
                      </li>
                    ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
