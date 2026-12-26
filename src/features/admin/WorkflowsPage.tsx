import { t } from '@/i18n';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { Role } from '@/api/types';
import { DataTable } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { useAction } from '@/components/shared/useAction';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Select } from '@/components/ui/input';
import { usePermission } from '@/features/auth/guards';

interface Step {
  name: string;
  roleIds: string[];
  minApprovals: number;
  escalateAfterHours: number | null;
  escalateToRoleId: string | null;
}
interface Entry {
  documentType: string;
  label: string;
  resource: string;
  workflow: { name: string; isActive: boolean; pendingConfirmation: boolean; steps: Step[] } | null;
}

const newStep = (): Step => ({ name: '', roleIds: [], minApprovals: 1, escalateAfterHours: null, escalateToRoleId: null });

function WorkflowForm({ entry, roles, onDone }: { entry: Entry; roles: Role[]; onDone: () => void }) {
  const [draft, setDraft] = useState(entry.workflow ?? { name: `${entry.label} approval`, isActive: false, pendingConfirmation: false, steps: [newStep()] });
  const [run, busy] = useAction();
  const canConfigure = usePermission('workflows.configure');
  const approvers = roles.filter((r) => r.permissions.includes(`${entry.resource}.approve`));
  const setStep = (index: number, change: Partial<Step>) => setDraft({ ...draft, steps: draft.steps.map((s, i) => (i === index ? { ...s, ...change } : s)) });
  const save = () =>
    run({ url: `/workflows/${entry.documentType}`, method: 'PUT', body: { name: draft.name, isActive: draft.isActive, pendingConfirmation: draft.pendingConfirmation, steps: draft.steps } }, 'Workflow saved').then(onDone, () => {});

  return (
    <fieldset disabled={!canConfigure} className="mt-5 space-y-4">
      <label className="flex cursor-pointer items-center gap-2.5 font-semibold">
        <input type="checkbox" checked={draft.isActive} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} />
        {t('Switched on: new and edited records must be approved')}
      </label>
      <label className="flex cursor-pointer items-center gap-2.5">
        <input type="checkbox" checked={draft.pendingConfirmation} onChange={(e) => setDraft({ ...draft, pendingConfirmation: e.target.checked })} />
        {t('Still waiting for client confirmation')}
      </label>
      {draft.steps.map((step, i) => (
        <div key={i} className="space-y-3 rounded-xl border bg-muted/30 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="field-label flex min-w-40 flex-1 flex-col gap-1.5">
              {t('Level {number} name', { number: i + 1 })}
              <Input placeholder={t('Enter {name}', { name: t('Level name') })} value={step.name} onChange={(e) => setStep(i, { name: e.target.value })} />
            </label>
            <label className="field-label flex w-36 flex-col gap-1.5">
              {t('Approvals needed')}
              <Input type="number" placeholder="1" min={1} max={5} value={step.minApprovals} onChange={(e) => setStep(i, { minApprovals: Number(e.target.value) })} />
            </label>
            {draft.steps.length > 1 && (
              <Button type="button" variant="outline" size="icon" aria-label={t('Remove level {number}', { number: i + 1 })} onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, n) => n !== i) })}>
                <Trash2 />
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-x-3">
            {approvers.map((r) => (
              <label key={r.id} className="flex cursor-pointer items-center gap-1.5 py-0.5">
                <input type="checkbox" checked={step.roleIds.includes(r.id)} onChange={(e) => setStep(i, { roleIds: e.target.checked ? [...step.roleIds, r.id] : step.roleIds.filter((id) => id !== r.id) })} />
                {t(r.name)}
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="field-label flex flex-col gap-1.5">
              {t('Escalate after (hours, optional)')}
              <Input type="number" placeholder={t('Hours')} min={1} value={step.escalateAfterHours ?? ''} onChange={(e) => setStep(i, { escalateAfterHours: e.target.value ? Number(e.target.value) : null })} />
            </label>
            <label className="field-label flex flex-col gap-1.5">
              {t('Escalate to')}
              <Select aria-label={t('Escalate to')} value={step.escalateToRoleId ?? ''} onChange={(e) => setStep(i, { escalateToRoleId: e.target.value || null })}>
                <option value="">{t('Nobody')}</option>
                {approvers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {t(r.name)}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        </div>
      ))}
      {canConfigure && (
        <div className="flex justify-between">
          <Button type="button" variant="outline" disabled={draft.steps.length >= 5} onClick={() => setDraft({ ...draft, steps: [...draft.steps, newStep()] })}>
            <Plus />{' '}{t('Add level')}
          </Button>
          <Button loading={busy} onClick={save}>
            {t('Save workflow')}
          </Button>
        </div>
      )}
    </fieldset>
  );
}

export function WorkflowsPage() {
  const { data, error, isLoading, refetch } = api.useGetQuery({ url: '/workflows' });
  const roles = (api.useGetQuery({ url: '/roles' }).data?.data ?? []) as Role[];
  const [editing, setEditing] = useState<Entry>();
  const roleName = (id: string) => roles.find((r) => r.id === id)?.name ?? '?';

  return (
    <>
      <PageHeader title={t('Approval workflows')} description={t('Proposed sequences are switched off until the client confirms them.')} />
      <Card>
        <DataTable
          noDetails
          caption={t('Approval workflows')}
          rows={data?.data as Entry[] | undefined}
          rowKey={(e) => e.documentType}
          loading={isLoading}
          error={error ? errorMessage(error) : undefined}
          onRetry={refetch}
          columns={[
            { key: 'label', header: 'Document', cell: (e) => <span className="font-semibold">{t(e.label)}</span> },
            { key: 'levels', header: 'Sequence', cell: (e) => e.workflow?.steps.map((s) => s.roleIds.map((id) => t(roleName(id))).join(` ${t('or')} `)).join(' → ') || '—' },
            {
              key: 'state',
              header: 'Status',
              cell: (e) => (
                <div className="flex gap-1">
                  <Badge tone={e.workflow?.isActive ? 'success' : 'neutral'}>{e.workflow?.isActive ? t('On') : t('Off')}</Badge>
                  {e.workflow?.pendingConfirmation && <Badge tone="warning">{t('Proposed')}</Badge>}
                </div>
              ),
            },
            {
              key: 'actions',
              header: 'Actions',
              cell: (e) => (
                <Button variant="outline" size="sm" aria-label={t('Configure {name}', { name: t(e.label) })} onClick={() => setEditing(e)}>
                  {t('Configure')}
                </Button>
              ),
            },
          ]}
        />
      </Card>
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(undefined)}>
        {editing && (
          <DialogContent className="max-w-2xl">
            <DialogTitle>{t('{name} approval', { name: t(editing.label) })}</DialogTitle>
            <DialogDescription>{t('Only roles that hold the approve permission for this record are listed.')}</DialogDescription>
            <WorkflowForm entry={editing} roles={roles} onDone={() => setEditing(undefined)} />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
