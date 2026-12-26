import { t } from '@/i18n';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { Role } from '@/api/types';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { CheckField, SelectField, TextField } from '@/components/shared/FormFields';
import { PageHeader } from '@/components/shared/PageHeader';
import { useAction } from '@/components/shared/useAction';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { usePermission } from '@/features/auth/guards';

interface Catalogue {
  resources: { key: string; label: string; group: string; actions: string[] }[];
  portals: { key: string; name: string }[];
}

const SCOPES = [
  { value: 'ORGANIZATION', label: 'All records' },
  { value: 'DEPARTMENT', label: 'Own department only' },
  { value: 'OWN', label: 'Own records only' },
];

const schema = z.object({
  code: z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]{1,47}$/, 'Letters, digits and underscores'),
  name: z.string().trim().min(2, 'Enter a name'),
  dataScope: z.string().min(1, 'Required'),
  pendingConfirmation: z.boolean(),
});

function PermissionMatrix({ catalogue, chosen, onChange, readOnly }: { catalogue: Catalogue; chosen: Set<string>; onChange: (next: Set<string>) => void; readOnly: boolean }) {
  const toggle = (codes: string[], on: boolean) => {
    const next = new Set(chosen);
    codes.forEach((c) => (on ? next.add(c) : next.delete(c)));
    onChange(next);
  };
  const groups = [...new Set(catalogue.resources.map((r) => r.group))];
  return (
    <div className="space-y-2">
      {groups.map((group) => {
        const resources = catalogue.resources.filter((r) => r.group === group);
        const codes = resources.flatMap((r) => r.actions.map((a) => `${r.key}.${a}`));
        const count = codes.filter((c) => chosen.has(c)).length;
        return (
          <details key={group} className="rounded-xl border transition-colors open:bg-muted/20 [&>*:not(summary)]:mx-4 [&>fieldset:last-child]:mb-2">
            <summary className="cursor-pointer select-none rounded-xl px-4 py-3 font-semibold transition-colors hover:bg-muted/60">
              {t(group)} <span className="ml-1 text-xs font-medium text-muted-foreground">{t('({count} of {total})', { count, total: codes.length })}</span>
            </summary>
            {!readOnly && (
              <div className="my-2 flex gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => toggle(codes, true)}>
                  {t('Select all')}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => toggle(codes, false)}>
                  {t('Clear')}
                </Button>
              </div>
            )}
            {resources.map((r) => (
              <fieldset key={r.key} className="border-t py-2.5">
                <legend className="float-left mb-1.5 w-full text-[13px] font-semibold">{t(r.label)}</legend>
                <div className="clear-both flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] capitalize">
                  {r.actions.map((action) => (
                    <label key={action} className="flex cursor-pointer items-center gap-1.5">
                      <input type="checkbox" disabled={readOnly} checked={chosen.has(`${r.key}.${action}`)} onChange={(e) => toggle([`${r.key}.${action}`], e.target.checked)} />
                      {t(action.replace('_', ' '))}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </details>
        );
      })}
    </div>
  );
}

function RoleForm({ role, onDone }: { role?: Role; onDone: () => void }) {
  const { data } = api.useGetQuery({ url: '/roles/permissions' });
  const canConfigure = usePermission('roles.configure');
  const readOnly = !canConfigure || !!role?.isSystem;
  const [chosen, setChosen] = useState(new Set(role?.permissions));
  const [portals, setPortals] = useState(new Set(role?.portals));
  const [run, busy] = useAction();
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { code: role?.code ?? '', name: role?.name ?? '', dataScope: role?.dataScope ?? 'ORGANIZATION', pendingConfirmation: role?.pendingConfirmation ?? false },
  });
  const submit = form.handleSubmit(async (values) => {
    const body = { ...values, permissions: [...chosen], ...(role?.isSystem ? {} : { portals: [...portals] }) };
    await run({ url: role ? `/roles/${role.id}` : '/roles', method: role ? 'PUT' : 'POST', body }, 'Role saved').then(onDone, () => {});
  });
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={submit} className="mt-5 space-y-4">
        <fieldset disabled={readOnly} className="space-y-4">
          <TextField name="code" label={t('Role code')} disabled={!!role} />
          <TextField name="name" label={t('Role name')} />
          <SelectField name="dataScope" label={t('Which records can this role reach?')} options={SCOPES} />
          <CheckField name="pendingConfirmation" label={t('Still waiting for client confirmation')} />
        </fieldset>
        {data && !role?.isSystem && (
          <fieldset disabled={readOnly} className="rounded-xl border p-4">
            <legend className="px-1 text-[13px] font-semibold">{t('Department portals this role may sign in to')}</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-[13px]">
              {(data.data as Catalogue).portals.map((p) => (
                <label key={p.key} className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={portals.has(p.key)}
                    onChange={(e) => {
                      const next = new Set(portals);
                      if (e.target.checked) next.add(p.key);
                      else next.delete(p.key);
                      setPortals(next);
                    }}
                  />
                  {t(p.name)}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {data && <PermissionMatrix catalogue={data.data as Catalogue} chosen={chosen} onChange={setChosen} readOnly={readOnly} />}
        {!readOnly && (
          <div className="flex justify-end">
            <Button type="submit" loading={busy}>
              {t('Save role')}
            </Button>
          </div>
        )}
      </form>
    </FormProvider>
  );
}

export function RolesPage() {
  const { data, error, isLoading, refetch } = api.useGetQuery({ url: '/roles' });
  const canConfigure = usePermission('roles.configure');
  const [run] = useAction();
  const [editing, setEditing] = useState<Role | 'new'>();

  return (
    <>
      <PageHeader
        title={t('Roles and permissions')}
        description={t("Proposed roles come from the 'Filled by / Verified by' columns and await client confirmation.")}
        actions={
          canConfigure && (
            <Button onClick={() => setEditing('new')}>
              <Plus />{' '}{t('Add role')}
            </Button>
          )
        }
      />
      <Card>
        <DataTable
          caption={t('Roles')}
          rows={data?.data as Role[] | undefined}
          rowKey={(r) => r.id}
          onView={setEditing}
          loading={isLoading}
          error={error ? errorMessage(error) : undefined}
          onRetry={refetch}
          columns={[
            { key: 'name', header: 'Role', cell: (r) => <span className="font-semibold">{t(r.name)}</span> },
            { key: 'scope', header: 'Records', cell: (r) => t(SCOPES.find((s) => s.value === r.dataScope)?.label ?? '') },
            { key: 'count', header: 'Permissions', cell: (r) => r.permissions.length },
            { key: 'state', header: 'Status', cell: (r) => (r.isSystem ? <Badge tone="info">{t('Built in')}</Badge> : r.pendingConfirmation ? <Badge tone="warning">{t('Proposed')}</Badge> : <Badge tone="success">{t('Confirmed')}</Badge>) },
            {
              key: 'actions',
              header: 'Actions',
              cell: (r) => (
                <div className="flex gap-1">
                  {canConfigure && !r.isSystem && (
                    <ConfirmDialog
                      trigger={
                        <Button variant="outline" size="sm">
                          {t('Delete')}
                        </Button>
                      }
                      title={t('Delete role {name}?', { name: r.name })}
                      description={t('Only a role that no user or workflow uses can be deleted.')}
                      confirmLabel={t('Delete')}
                      destructive
                      onConfirm={() => run({ url: `/roles/${r.id}`, method: 'DELETE' }, 'Role deleted')}
                    />
                  )}
                </div>
              ),
            },
          ]}
        />
      </Card>
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(undefined)}>
        {editing && (
          <DialogContent className="max-w-3xl">
            <DialogTitle>{editing === 'new' ? t('Add role') : t(editing.name)}</DialogTitle>
            <DialogDescription>{t('Permissions are checked by the server on every request.')}</DialogDescription>
            <RoleForm role={editing === 'new' ? undefined : editing} onDone={() => setEditing(undefined)} />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
