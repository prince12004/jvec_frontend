import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { createBrowserRouter } from 'react-router';
import { App } from '@/app/App';
import { routes } from '@/app/routes';
import { store } from '@/app/store';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { restoreSession } from '@/features/auth/session';
import '@fontsource-variable/inter';
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/noto-sans-devanagari';
import '@fontsource-variable/noto-serif-devanagari';
import './index.css';

void restoreSession(store.dispatch);
const router = createBrowserRouter(routes);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <Provider store={store}>
        <App router={router} />
      </Provider>
    </ErrorBoundary>
  </StrictMode>,
);
