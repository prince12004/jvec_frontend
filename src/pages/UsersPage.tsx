import { t } from '@/i18n';
import { Download, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { User } from '@/api/types';
import { useAppSelector } from '@/app/store';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { FilterBar } from '@/components/shared/FilterBar';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { usePermission } from '@/features/auth/guards';
import { useListParams } from '@/hooks/useListParams';
import { formatDateTime } from '@/lib/format';
import { ResetPasswordForm, UserForm } from './UserDialogs';

export function UsersPage() {
  const { page, get, set } = useListParams();
  const query = {
    page,
    search: get('search'),
    status: get('status'),
    sortBy: get('sortBy'),
    sortOrder: get('sortOrder') === 'asc' ? 'asc' : 'desc',
  } as const;
  const { data, error, isLoading, isFetching, refetch } = api.useUsersQuery(query);
  const [exportUsers, { isLoading: exporting }] = api.useExportUsersMutation();
  const [setStatus] = api.useSetUserStatusMutation();
  const canManage = usePermission('users.edit');
  const canCreate = usePermission('users.create');
  const canExport = usePermission('users.export');
  const [dialog, setDialog] = useState<{ mode: 'add' } | { mode: 'edit' | 'reset'; user: User }>();
  const close = () => setDialog(undefined);
  const myId = useAppSelector((s) => s.auth.user?.id);

  const changeStatus = async (user: User) => {
    try {
      await setStatus({ id: user.id, isActive: !user.isActive }).unwrap();
      toast.success(t(user.isActive ? 'User deactivated' : 'User activated'));
    } catch (failure) {
      toast.error(errorMessage(failure));
      throw failure;
    }
  };

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      cell: (u) => (
        <span className="flex items-center gap-2.5 font-semibold">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs text-primary" aria-hidden="true">
            {u.name.slice(0, 1).toUpperCase()}
          </span>
          {u.name}
        </span>
      ),
    },
    { key: 'email', header: 'Email', sortable: true, cell: (u) => u.email },
    { key: 'department', header: 'Department', cell: (u) => u.department ?? '—' },
    { key: 'roles', header: 'Roles', cell: (u) => u.roles.map((r) => t(r.name)).join(', ') },
    {
      key: 'status',
      header: 'Status',
      cell: (u) => <Badge tone={u.isActive ? 'success' : 'neutral'}>{u.isActive ? t('Active') : t('Inactive')}</Badge>,
    },
    { key: 'lastLoginAt', header: 'Last sign-in', sortable: true, cell: (u) => formatDateTime(u.lastLoginAt) },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: 'Actions',
            cell: (u: User) =>
              u.id !== myId && (
                <div className="flex flex-wrap gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setDialog({ mode: 'edit', user: u })}>
                  {t('Edit')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setDialog({ mode: 'reset', user: u })}>
                  {t('Reset password')}
                </Button>
                <ConfirmDialog
                  trigger={
                    <Button variant="outline" size="sm">
                      {u.isActive ? t('Deactivate') : t('Activate')}
                    </Button>
                  }
                  title={t(u.isActive ? 'Deactivate {name}?' : 'Activate {name}?', { name: u.name })}
                  description={
                    u.isActive
                      ? t('They will be signed out immediately and will not be able to sign in.')
                      : t('They will be able to sign in again.')
                  }
                  destructive={u.isActive}
                  confirmLabel={u.isActive ? t('Deactivate') : t('Activate')}
                  onConfirm={() => changeStatus(u)}
                />
                </div>
              ),
          },
        ]
      : []),
  ];

  const download = async () => {
    try {
      await exportUsers({ search: query.search, status: query.status }).unwrap();
    } catch (failure) {
      toast.error(errorMessage(failure));
    }
  };

  return (
    <>
      <PageHeader
        title={t('Users')}
        description={t('People who can sign in, and their roles.')}
        actions={
          <>
            {canExport && (
              <Button variant="outline" onClick={download} loading={exporting}>
                <Download />{' '}{t('Export CSV')}
              </Button>
            )}
            {canCreate && (
              <Button onClick={() => setDialog({ mode: 'add' })}>
                <UserPlus />{' '}{t('Add user')}
              </Button>
            )}
          </>
        }
      />
      <Card>
        <FilterBar
          searchLabel={t('Search name or email')}
          filters={[
            {
              type: 'select',
              key: 'status',
              label: 'Status',
              options: [
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ],
            },
          ]}
          values={get}
          onChange={set}
        />
        <DataTable
          caption={t('Users')}
          columns={columns}
          rows={data?.items}
          rowKey={(u) => u.id}
          loading={isLoading}
          fetching={isFetching}
          error={error ? errorMessage(error) : undefined}
          onRetry={refetch}
          sort={{ sortBy: query.sortBy, sortOrder: query.sortOrder }}
          onSortChange={(sort) => set({ sortBy: sort.sortBy, sortOrder: sort.sortOrder })}
        />
        {data && <Pagination meta={data.meta} onPageChange={(next) => set({ page: String(next) })} />}
      </Card>
      <Dialog open={!!dialog} onOpenChange={(open) => !open && close()}>
        {dialog && (
          <DialogContent>
            <DialogTitle>{dialog.mode === 'add' ? t('Add user') : dialog.mode === 'edit' ? t('Edit {name}', { name: dialog.user.name }) : t('Reset password for {name}', { name: dialog.user.name })}</DialogTitle>
            <DialogDescription>
              {dialog.mode === 'edit' ? t('Role changes apply on the next request.') : t('Share a temporary password privately.')}
            </DialogDescription>
            {dialog.mode === 'reset' ? <ResetPasswordForm user={dialog.user} onDone={close} /> : <UserForm user={dialog.mode === 'edit' ? dialog.user : undefined} onDone={close} />}
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
