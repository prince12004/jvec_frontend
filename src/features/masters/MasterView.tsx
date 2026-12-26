import { t } from '@/i18n';
import { Download, Printer } from 'lucide-react';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { ErrorState, LoadingState } from '@/components/shared/States';
import { useDownload } from '@/components/shared/useAction';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { usePermission } from '@/features/auth/guards';
import { formatDateTime } from '@/lib/format';
import { display, words } from './display';
import { APPROVAL_TONE, type MasterDef, type MasterRecord, type Values } from './types';

interface History {
  revisions: { number: number; status: string; submittedBy: string; submittedAt: string; decidedBy: string | null }[];
  changes: { id: string; at: string; by: string; action: string; before: Values | null; after: Values | null }[];
  approvals: { at: string; by: string; action: string; level: number; round: number; remarks: string | null }[];
}

const changedFields = (def: MasterDef, before: Values | null, after: Values | null) =>
  before && after ? def.fields.filter((f) => JSON.stringify(before[f.name] ?? null) !== JSON.stringify(after[f.name] ?? null)).map((f) => f.label) : [];

/** What the proposed change would alter, beside the values in use now. */
function Proposed({ def, record }: { def: MasterDef; record: MasterRecord }) {
  const revision = record.pendingRevision;
  if (!revision) return null;
  const changed = def.fields.filter((f) => JSON.stringify(record.values[f.name] ?? null) !== JSON.stringify(revision.values[f.name] ?? null));
  return (
    <section className="space-y-2 rounded-xl border border-warning/40 bg-warning/[0.06] p-4">
      <h3 className="font-semibold">
        {t(revision.status === 'REJECTED' ? 'Refused change' : 'Proposed change')} {t('(revision {number}, by {name})', { number: revision.number, name: revision.submittedBy })}
      </h3>
      <p className="text-xs text-muted-foreground">{t('The approved values stay in use until the change is approved.')}</p>
      <div className="table-frame bg-card">
      <table className="data-table">
        <caption className="sr-only">{t('Proposed change')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('Field')}</th>
            <th scope="col">{t('Approved now')}</th>
            <th scope="col">{t('Proposed')}</th>
          </tr>
        </thead>
        <tbody>
          {changed.map((f) => (
            <tr key={f.name}>
              <th scope="row" className="font-normal text-muted-foreground">
                {t(f.label)}
              </th>
              <td className="whitespace-pre-line">{display(f, record.values[f.name], record.refLabels)}</td>
              <td className="whitespace-pre-line font-semibold">{display(f, revision.values[f.name], record.refLabels)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      {!changed.length && <p>{t('No value differs.')}</p>}
    </section>
  );
}

export function MasterView({ def, record }: { def: MasterDef; record: MasterRecord }) {
  const { data, error, isLoading, refetch } = api.useGetQuery({ url: `/masters/${def.kind}/${record.id}/history` });
  const history = data?.data as History | undefined;
  const canPrint = usePermission(`${def.kind}.print`);
  const [download] = useDownload();

  return (
    <div className="mt-3 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={record.isActive ? 'success' : 'neutral'}>{record.isActive ? t('Active') : t('Inactive')}</Badge>
        <Badge tone={APPROVAL_TONE[record.approvalStatus]}>{words(record.approvalStatus)}</Badge>
        {canPrint && (
          <Button variant="outline" size="sm" className="no-print" onClick={() => window.print()}>
            <Printer />{' '}{t('Print')}
          </Button>
        )}
      </div>
      <Proposed def={def} record={record} />
      <dl className="grid grid-cols-[minmax(7rem,1fr)_2fr] overflow-hidden rounded-xl border [&_dd]:border-b [&_dd]:px-4 [&_dd]:py-2.5 [&_dt]:border-b [&_dt]:bg-muted/40 [&_dt]:px-4 [&_dt]:py-2.5">
        {def.fields.map((f) => (
          <div key={f.name} className="contents">
            <dt className="text-[13px] font-medium text-muted-foreground">{t(f.label)}</dt>
            <dd className="whitespace-pre-line break-words">
              {display(f, record.values[f.name], record.refLabels)}
              {f.type === 'file' && record.values[f.name] ? (
                <Button variant="outline" size="sm" className="no-print ml-2" onClick={() => download({ url: `/attachments/${String(record.values[f.name])}/download`, filename: 'certificate' })}>
                  <Download />{' '}{t('Download')}
                </Button>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
      <section className="no-print space-y-2">
        <h3 className="font-semibold">{t('History')}</h3>
        {error ? (
          <ErrorState message={errorMessage(error)} onRetry={refetch} />
        ) : isLoading || !history ? (
          <LoadingState />
        ) : (
          <ul className="space-y-2.5 border-l-2 pl-4 text-[13px]">
            {history.revisions.map((r) => (
              <li key={`r${r.number}`} className="font-semibold">
                {t('Revision {number}: {status} — submitted by {name}, {when}', { number: r.number, status: t(r.status.toLowerCase()), name: r.submittedBy, when: formatDateTime(r.submittedAt) })}
                {r.decidedBy && t('; decided by {name}', { name: r.decidedBy })}
              </li>
            ))}
            {history.changes.map((c) => {
              const changed = changedFields(def, c.before, c.after);
              return (
                <li key={c.id}>
                  {formatDateTime(c.at)} — {c.by} — {words(c.action.split('.')[1])}
                  {changed.length > 0 && <span className="text-muted-foreground"> ({changed.map((label) => t(label)).join(', ')})</span>}
                </li>
              );
            })}
            {history.approvals.map((a, i) => (
              <li key={i} className="text-muted-foreground">
                {formatDateTime(a.at)} — {a.by} — {t(a.action)}, {t('level {level}, round {round}', { level: a.level + 1, round: a.round })}
                {a.remarks && `: ${a.remarks}`}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
