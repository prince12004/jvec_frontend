import { t } from '@/i18n';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './States';

const reload = () => window.location.reload();

export const PageCrashed = () => <ErrorState message={t('Something went wrong on this screen.')} onRetry={reload} />;

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    return this.state.failed ? <PageCrashed /> : this.props.children;
  }
}
