import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useAppDispatch, useAppSelector } from '@/app/store';
import { profileLoaded } from '@/features/auth/authSlice';
import { chooseLanguage, setLanguage, t, useLanguage, type Language } from '@/i18n';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

// Each language is named in its own script, so these are the same in both.
const OPTIONS: { value: Language; short: string; name: string }[] = [
  { value: 'en', short: 'EN', name: 'English' },
  { value: 'hi', short: 'HI', name: 'हिन्दी' },
];

export function LanguageSwitcher({ className }: { className?: string }) {
  const language = useLanguage();
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const [save] = api.useSaveLanguageMutation();

  const choose = (next: Language) => {
    if (next === language) return;
    if (!user) return chooseLanguage(next); // Saved to the account once they sign in.
    setLanguage(next);
    dispatch(profileLoaded({ ...user, language: next }));
    save({ language: next })
      .unwrap()
      .catch((error) => toast.error(`${t('The language was not saved to your account.')} ${errorMessage(error)}`));
  };

  return (
    <div role="group" aria-label="Language / भाषा" className={cn('inline-flex shrink-0 rounded-lg border bg-muted/60 p-0.5 print:hidden', className)}>
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          lang={o.value}
          aria-label={o.name}
          title={o.name}
          aria-pressed={language === o.value}
          onClick={() => choose(o.value)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            language === o.value ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.short}
        </button>
      ))}
    </div>
  );
}
