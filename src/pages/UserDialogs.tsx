import { t } from '@/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/api/endpoints';
import { applyFieldErrors } from '@/api/errors';
import type { User } from '@/api/types';
import { CheckboxGroupField, SelectField, TextField } from '@/components/shared/FormFields';
import { useAction } from '@/components/shared/useAction';
import { Button } from '@/components/ui/button';
import { useOptions, withCurrent } from '@/features/masters/display';

const password = z.string().min(12, 'Use at least 12 characters').max(128);
const profile = {
  name: z.string().trim().min(2, 'Enter the full name').max(120),
  // An unticked checkbox group reports `false` in React Hook Form.
  roleIds: z.preprocess((v) => (Array.isArray(v) ? v : []), z.array(z.string()).min(1, 'Select at least one role')),
  departmentId: z.string(),
};
const createSchema = z.object({ ...profile, email: z.string().trim().pipe(z.email('Enter a valid email address')), password });
const editSchema = z.object(profile);

export function UserForm({ user, onDone }: { user?: User; onDone: () => void }) {
  const { data: roles = [] } = api.useRolesQuery();
  const departments = withCurrent(useOptions('departments'), user?.departmentId, user?.department);
  const [run, busy] = useAction();
  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(user ? editSchema : createSchema) as never,
    defaultValues: { name: user?.name ?? '', email: '', password: '', roleIds: user?.roles.map((r) => r.id) ?? [], departmentId: user?.departmentId ?? '' },
  });
  const submit = form.handleSubmit(async (values) => {
    const body = { ...values, departmentId: values.departmentId || null };
    try {
      await run({ url: user ? `/users/${user.id}` : '/users', method: user ? 'PUT' : 'POST', body }, user ? 'User updated' : 'User created');
      onDone();
    } catch (error) {
      applyFieldErrors(error, form.setError as never, ['name', 'email', 'password', 'roleIds', 'departmentId']);
    }
  });

  return (
    <FormProvider {...form}>
      <form className="mt-5 space-y-4" noValidate onSubmit={submit}>
        <TextField name="name" label={t('Full name')} autoComplete="off" />
        {!user && (
          <>
            <TextField name="email" label={t('Email')} type="email" autoComplete="off" />
            <TextField name="password" label={t('Temporary password')} type="password" autoComplete="new-password" />
          </>
        )}
        {/* Rendered once roles have loaded, so existing ticks show. */}
        {roles.length > 0 && <CheckboxGroupField name="roleIds" label={t('Roles')} options={roles.map((r) => ({ value: r.id, label: t(r.name) }))} />}
        <SelectField name="departmentId" label={t('Department')} options={departments} placeholder={t('No department')} />
        <div className="flex justify-end">
          <Button type="submit" loading={busy}>
            {user ? t('Save user') : t('Create user')}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}

const resetSchema = z.object({ password });

export function ResetPasswordForm({ user, onDone }: { user: User; onDone: () => void }) {
  const [run, busy] = useAction();
  const form = useForm({ resolver: zodResolver(resetSchema), defaultValues: { password: '' } });
  const submit = form.handleSubmit((body) => run({ url: `/users/${user.id}/password`, method: 'POST', body }, 'Password reset').then(onDone, () => {}));
  return (
    <FormProvider {...form}>
      <form className="mt-5 space-y-4" noValidate onSubmit={submit}>
        <TextField name="password" label={t('New temporary password')} type="password" autoComplete="new-password" />
        <div className="flex justify-end">
          <Button type="submit" loading={busy}>
            {t('Reset password')}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
