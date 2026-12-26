import { useEffect } from 'react';
import { RouterProvider, type createBrowserRouter } from 'react-router';
import { Toaster } from 'sonner';
import { api } from '@/api/endpoints';
import { profileLoaded } from '@/features/auth/authSlice';
import { takeChosenLanguage, setLanguage, t, useLanguage } from '@/i18n';
import { useAppDispatch, useAppSelector } from './store';

/** After sign-in the account's language applies, unless one was just picked on the sign-in screen. */
function useAccountLanguage() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const [save] = api.useSaveLanguageMutation();
  useEffect(() => {
    if (!user) return;
    const chosen = takeChosenLanguage();
    if (chosen && chosen !== (user.language ?? 'en')) {
      dispatch(profileLoaded({ ...user, language: chosen }));
      void save({ language: chosen });
    } else setLanguage(user.language ?? 'en');
  }, [user, dispatch, save]);
}

export function App({ router }: { router: ReturnType<typeof createBrowserRouter> }) {
  const language = useLanguage();
  useAccountLanguage();
  useEffect(() => {
    document.title = t('JV Engineering ERP');
  }, [language]);
  return (
    <>
      {/* Keyed by language so that every screen is drawn again in the new one. */}
      <RouterProvider key={language} router={router} />
      <Toaster containerAriaLabel={t('Notifications')} richColors position="bottom-right" toastOptions={{ className: '!rounded-lg !font-sans !shadow-raised' }} />
    </>
  );
}
