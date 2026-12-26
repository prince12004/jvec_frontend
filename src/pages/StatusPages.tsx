import { t } from '@/i18n';
import { Link } from 'react-router';
import { ErrorState } from '@/components/shared/States';
import { Button } from '@/components/ui/button';

const Home = () => (
  <Button asChild variant="outline" size="sm">
    <Link to="/">{t('Go to home')}</Link>
  </Button>
);

export const ForbiddenPage = () => (
  <ErrorState message={t('You do not have permission to view this page.')}>
    <Home />
  </ErrorState>
);

export const NotFoundPage = () => (
  <ErrorState message={t('This page does not exist.')}>
    <Home />
  </ErrorState>
);
