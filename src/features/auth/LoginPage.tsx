import { t } from '@/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Boxes, Eye, EyeOff, Factory, Lock, ScrollText, ShieldCheck, Truck } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router';
import { z } from 'zod';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useAppSelector } from '@/app/store';
import { Logo } from '@/components/shared/Brand';
import logo from '@/assets/logo.png';
import { TextField } from '@/components/shared/FormFields';
import { LanguageSwitcher } from '@/components/shared/LanguageSwitcher';
import { Button } from '@/components/ui/button';
import { AuthShell } from './AuthShell';
import { portalOf, type PortalKey } from '@/config/portals';
import { useSwitchPortal } from '@/features/portals/useSwitchPortal';

const schema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email address')),
  password: z.string().min(1, 'Enter your password'),
});

// What the product does, in the words of the plant. No figures are shown before sign-in.
const POINTS = [
  { icon: Boxes, title: 'Raw material to finished goods', text: 'Gate entry, inspection, issue and stock in one ledger.' },
  { icon: Factory, title: 'Production and job work', text: 'Daily output, Vibro and ED followed batch by batch.' },
  { icon: Truck, title: 'Packing and dispatch', text: 'Only checked stock can be packed and sent.' },
  { icon: ScrollText, title: 'Full traceability', text: 'Every action is recorded with who did it and when.' },
];

/** Signed in already, but asking for another portal's sign-in page. */
function OtherPortal({ portal }: { portal: PortalKey }) {
  const user = useAppSelector((s) => s.auth.user)!;
  const [open, switching] = useSwitchPortal();
  const name = t(portalOf(portal)!.name);
  const allowed = user.portals?.includes(portal);
  return (
    <AuthShell title={t('{name} portal', { name })}>
      <p role="status" className="mt-8 rounded-lg border p-4 text-sm">
        {t('You are signed in as {email}.', { email: user.email })}{' '}
        {allowed ? '' : t('Your account is not set up for this portal. Ask your administrator if it should be.')}
      </p>
      <div className="mt-4 flex flex-col gap-2">
        {allowed && (
          <Button size="lg" loading={switching} onClick={() => void open(portal)}>
            {t('Open the {name} portal', { name })}
          </Button>
        )}
        <Button asChild variant="outline" size="lg">
          <Link to="/">{t('Go to home')}</Link>
        </Button>
      </div>
    </AuthShell>
  );
}

export function LoginPage({ portal }: { portal?: PortalKey }) {
  const [reveal, setReveal] = useState(false);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });
  const [login, { isLoading, error }] = api.useLoginMutation();
  const status = useAppSelector((s) => s.auth.status);
  const current = useAppSelector((s) => s.auth.user?.portal);
  const from = (useLocation().state as { from?: string } | null)?.from;

  if (status === 'authenticated') {
    if (!portal) return <Navigate to={from ?? '/'} replace />;
    if (current !== portal) return <OtherPortal portal={portal} />;
    return <Navigate to={from && from !== '/' ? from : `/${portal}/dashboard`} replace />;
  }

  return (
    <main className="grid min-h-screen bg-card lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-sidebar p-10 text-white lg:flex lg:flex-col lg:justify-between lg:gap-4 xl:p-14">
        {/* A fine grid, a warm light and the mark as a watermark; all served by the app itself. */}
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_30%_30%,black,transparent_80%)]" />
        <div aria-hidden="true" className="absolute -left-24 -top-32 size-[32rem] rounded-full bg-primary/50 blur-[130px]" />
        <div aria-hidden="true" className="absolute -bottom-48 right-10 size-[28rem] rounded-full bg-primary/25 blur-[130px]" />
        <img src={logo} alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-40 w-[44rem] max-w-none opacity-[0.05] brightness-0 invert" />

        <div className="relative flex items-center gap-4">
          <span className="font-display text-xl font-semibold tracking-wide">{t('JV Engineering')}</span>
          <span className="h-px w-16 bg-gradient-to-r from-[#e39a8e] to-transparent" aria-hidden="true" />
        </div>

        <div className="relative max-w-xl animate-rise py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#e8a99e]">{t('Manufacturing operations platform')}</p>
          <p className="mt-4 font-display text-4xl font-semibold leading-[1.15] xl:text-5xl">{t('One record from the gate to the customer.')}</p>
          <ul className="mt-9 grid grid-cols-2 gap-3">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm transition-colors hover:bg-white/[0.07]">
                <Icon className="size-5 text-[#e8a99e]" aria-hidden />
                <p className="mt-3 text-sm font-semibold">{t(title)}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-white/60">{t(text)}</p>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative flex items-center gap-2 text-xs text-white/55">
          <ShieldCheck className="size-4" aria-hidden />{' '}{t('Role-based access with an audit trail')}
        </p>
      </section>

      <section className="relative flex flex-col items-center justify-center bg-[radial-gradient(circle_at_top_right,hsl(var(--accent)),transparent_45%)] px-5 py-10 sm:px-10">
        <LanguageSwitcher className="absolute right-4 top-4" />
        <div className="w-full max-w-[25rem] animate-rise">
          <Logo className="mx-auto mb-7 h-20" />
          <h1 className="text-center text-[1.875rem] font-semibold">{portal ? t('{name} portal', { name: t(portalOf(portal)!.name) }) : t('JV Engineering ERP')}</h1>
          <span className="mx-auto mt-3 block h-0.5 w-12 rounded-full bg-primary" aria-hidden="true" />
          <p className="mt-3 text-center text-muted-foreground">{t('Sign in with your work account to continue.')}</p>

          <FormProvider {...form}>
            <form className="mt-8 space-y-5 [&_input]:h-12 [&_input]:text-[15px]" noValidate onSubmit={form.handleSubmit((values) => login({ ...values, portal }))}>
              <TextField name="email" label={t('Email')} type="email" autoComplete="username" autoFocus placeholder={t('name@company.com')} />
              <div className="relative">
                <TextField name="password" label={t('Password')} type={reveal ? 'text' : 'password'} autoComplete="current-password" placeholder={t('Enter your password')} className="pr-12" />
                <button
                  type="button"
                  className="absolute right-1.5 top-[1.95rem] grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={reveal ? t('Hide characters') : t('Show characters')}
                  aria-pressed={reveal}
                  onClick={() => setReveal(!reveal)}
                >
                  {reveal ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
              </div>
              {error && (
                <p role="alert" className="flex animate-rise items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-[13px] font-medium text-destructive">
                  <AlertCircle className="mt-px size-4 shrink-0" aria-hidden />
                  {errorMessage(error)}
                </p>
              )}
              <Button type="submit" size="lg" className="group h-12 w-full" loading={isLoading}>
                {t('Sign in')}
                <ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden />
              </Button>
            </form>
          </FormProvider>

          <p className="mt-5 text-center text-sm">
            <Link to="/forgot-password" className="font-semibold text-primary hover:underline">
              {t('Forgot your password?')}
            </Link>
          </p>
          <p className="mt-6 flex items-center gap-2 border-t pt-5 text-xs text-muted-foreground">
            <Lock className="size-3.5 shrink-0" aria-hidden />
            {t('Authorised users only.')}
          </p>
        </div>
      </section>
    </main>
  );
}
