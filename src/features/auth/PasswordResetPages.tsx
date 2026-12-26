import { t } from '@/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { z } from 'zod';
import { api } from '@/api/endpoints';
import { applyFieldErrors, errorMessage } from '@/api/errors';
import { useAppDispatch } from '@/app/store';
import { TextField } from '@/components/shared/FormFields';
import { Button } from '@/components/ui/button';
import { AuthShell } from './AuthShell';
import { signedOut } from './authSlice';

const Back = () => (
  <p className="mt-6 text-center text-sm">
    <Link to="/login" className="font-semibold text-primary hover:underline">
      {t('Back to sign in')}
    </Link>
  </p>
);

const Problem = ({ error }: { error: unknown }) =>
  error ? (
    <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-[13px] font-medium text-destructive">
      {errorMessage(error)}
    </p>
  ) : null;

const forgotSchema = z.object({ email: z.string().trim().pipe(z.email('Enter a valid email address')) });

export function ForgotPasswordPage() {
  const form = useForm<z.infer<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } });
  const [ask, { isLoading, isSuccess, error }] = api.useForgotPasswordMutation();
  return (
    <AuthShell title={t('Forgot your password?')}>
      {isSuccess ? (
        <p role="status" className="mt-8 rounded-lg border p-4 text-sm">
          {t('If an account exists for that email, a reset link has been sent. It works for 30 minutes. If nothing arrives, ask your administrator to reset your password.')}
        </p>
      ) : (
        <FormProvider {...form}>
          <form className="mt-8 space-y-5" noValidate onSubmit={form.handleSubmit((values) => ask(values))}>
            <TextField name="email" label={t('Email')} type="email" autoComplete="username" autoFocus />
            <Problem error={error} />
            <Button type="submit" size="lg" className="w-full" loading={isLoading}>
              {t('Send reset link')}
            </Button>
          </form>
        </FormProvider>
      )}
      <Back />
    </AuthShell>
  );
}

const resetSchema = z
  .object({ newPassword: z.string().min(12, 'Use at least 12 characters').max(128), confirmPassword: z.string() })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

export function ResetPasswordPage() {
  // The token is in the fragment, so it is never sent to a server with the page request.
  const [token] = useState(new URLSearchParams(useLocation().hash.slice(1)).get('token') ?? '');
  const form = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema), defaultValues: { newPassword: '', confirmPassword: '' } });
  const [reset, { isLoading, isSuccess, error }] = api.useResetPasswordMutation();
  const dispatch = useAppDispatch();

  const submit = form.handleSubmit(async ({ newPassword }) => {
    try {
      await reset({ token, newPassword }).unwrap();
      dispatch(signedOut());
    } catch (failure) {
      applyFieldErrors(failure, form.setError, ['newPassword']);
    }
  });

  return (
    <AuthShell title={t('Choose a new password')}>
      {isSuccess ? (
        <p role="status" className="mt-8 rounded-lg border p-4 text-sm">
          {t('Password changed. Sign in with the new password.')}
        </p>
      ) : !token ? (
        <p role="alert" className="mt-8 rounded-lg border p-4 text-sm">
          {t('This reset link is incomplete. Ask for a new one.')}
        </p>
      ) : (
        <FormProvider {...form}>
          <form className="mt-8 space-y-5" noValidate onSubmit={submit}>
            <TextField name="newPassword" label={t('New password')} type="password" autoComplete="new-password" autoFocus />
            <TextField name="confirmPassword" label={t('Confirm new password')} type="password" autoComplete="new-password" />
            <Problem error={error} />
            <Button type="submit" size="lg" className="w-full" loading={isLoading}>
              {t('Change password')}
            </Button>
          </form>
        </FormProvider>
      )}
      <Back />
    </AuthShell>
  );
}
