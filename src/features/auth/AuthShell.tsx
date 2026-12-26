import { t } from '@/i18n';
import type { ReactNode } from 'react';
import { Logo } from '@/components/shared/Brand';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';

/** The centred card used by the password screens. */
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-card px-5 py-10">
      <LanguageSwitcher className="absolute right-4 top-4" />
      <div className="w-full max-w-[25rem] animate-rise">
        <Logo className="mx-auto mb-7 h-16" />
        <h1 className="text-center text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">{t('JV Engineering ERP')}</p>
        {children}
      </div>
    </main>
  );
}
