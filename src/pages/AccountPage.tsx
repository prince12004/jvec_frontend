import { t } from '@/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { Monitor } from 'lucide-react';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { api } from '@/api/endpoints';
import { applyFieldErrors, errorMessage } from '@/api/errors';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { TextField } from '@/components/shared/FormFields';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState, LoadingState } from '@/components/shared/States';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(12, 'Use at least 12 characters').max(128),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' });

function PasswordForm() {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });
  const [changePassword, { isLoading }] = api.useChangePasswordMutation();

  const submit = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await changePassword({ currentPassword, newPassword }).unwrap();
      toast.success(t('Password changed. Other sessions were signed out.'));
      form.reset();
    } catch (error) {
      applyFieldErrors(error, form.setError, ['currentPassword', 'newPassword']);
      toast.error(errorMessage(error));
    }
  });

  return (
    <FormProvider {...form}>
      <form className="max-w-md space-y-4" noValidate onSubmit={submit}>
        <TextField name="currentPassword" label={t('Current password')} type="password" autoComplete="current-password" />
        <TextField name="newPassword" label={t('New password')} type="password" autoComplete="new-password" />
        <TextField name="confirmPassword" label={t('Confirm new password')} type="password" autoComplete="new-password" />
        <Button type="submit" loading={isLoading}>
          {t('Change password')}
        </Button>
      </form>
    </FormProvider>
  );
}

function Sessions() {
  const { data, error, isLoading, refetch } = api.useSessionsQuery();
  const [revoke] = api.useRevokeSessionMutation();

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;

  return (
    <ul className="divide-y">
      {data.map((session) => (
        <li key={session.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
            <Monitor className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium" title={session.userAgent ?? undefined}>
              {session.userAgent ?? t('Unknown device')}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('Signed in {when}', { when: formatDateTime(session.createdAt) })} · {session.ipAddress}
            </p>
          </div>
          {session.current ? (
            <Badge tone="success">{t('This device')}</Badge>
          ) : (
            <ConfirmDialog
              trigger={
                <Button variant="outline" size="sm">
                  {t('Sign out')}
                </Button>
              }
              title={t('Sign out this session?')}
              description={t('That device will need to sign in again.')}
              onConfirm={async () => {
                try {
                  await revoke(session.id).unwrap();
                  toast.success(t('Session signed out'));
                } catch (failure) {
                  toast.error(errorMessage(failure));
                  throw failure;
                }
              }}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

export function AccountPage() {
  return (
    <>
      <PageHeader title={t('My account')} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('Password')}</CardTitle>
          </CardHeader>
          <CardContent>
            <PasswordForm />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('Active sessions')}</CardTitle>
          </CardHeader>
          <CardContent>
            <Sessions />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
