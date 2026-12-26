// Where each gate entry has reached: stage, completed and pending steps, and the next action.
// The server works it out from the saved records; nothing here decides the sequence.
import { t } from '@/i18n';
import { ArrowRight, Check, Circle, CircleDot, X } from 'lucide-react';
import { Link } from 'react-router';
import { api } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useAppSelector } from '@/app/store';
import { FilterBar } from '@/components/shared/FilterBar';
import { PageHeader } from '@/components/shared/PageHeader';
import { Pagination } from '@/components/shared/Pagination';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/States';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { words } from '@/features/masters/display';
import { useListParams } from '@/hooks/useListParams';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { StatusBadge } from './display';

export interface Track {
  id: string;
  number: string;
  status: string;
  date: string | null;
  party: string | null;
  vehicleNo: string | null;
  challans: string | null;
  outcome: 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';
  currentStage: string | null;
  completed: number;
  total: number;
  percent: number;
  stages: { label: string; state: 'DONE' | 'CURRENT' | 'PENDING' | 'STOPPED'; by: string | null; at: string | null; documents: { kind: string; id: string; number: string; status: string }[] }[];
  next: { label: string; permission: string; to: string; initial?: Record<string, unknown> } | null;
}

const TONES = { IN_PROGRESS: 'info', COMPLETED: 'success', REJECTED: 'danger', CANCELLED: 'neutral' } as const;
const MARKS = {
  DONE: { icon: Check, style: 'border-success/40 bg-success/[0.07]', colour: 'text-success', said: 'Completed' },
  CURRENT: { icon: CircleDot, style: 'border-primary bg-accent/60', colour: 'text-primary', said: 'Current' },
  PENDING: { icon: Circle, style: 'border-dashed', colour: 'text-muted-foreground', said: 'Pending' },
  STOPPED: { icon: X, style: 'border-destructive/30 bg-destructive/[0.05]', colour: 'text-destructive', said: 'Stopped' },
};

function Progress({ track }: { track: Track }) {
  return (
    <div className="flex items-center gap-2">
      <div role="progressbar" aria-label={t('Workflow progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={track.percent} className="h-2 w-28 overflow-hidden rounded-full bg-muted sm:w-40">
        <div className={cn('h-full rounded-full', track.outcome === 'COMPLETED' ? 'bg-success' : track.outcome === 'IN_PROGRESS' ? 'bg-primary' : 'bg-destructive')} style={{ width: `${track.percent}%` }} />
      </div>
      <span className="text-xs font-semibold tabular-nums">{t('{done} of {total} steps', { done: track.completed, total: track.total })}</span>
    </div>
  );
}

export function WorkflowSteps({ track }: { track: Track }) {
  const permissions = useAppSelector((s) => s.auth.user?.permissions) ?? [];
  return (
    <>
      <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {track.stages.map((stage, i) => {
          const mark = MARKS[stage.state];
          return (
            <li key={stage.label} aria-current={stage.state === 'CURRENT' ? 'step' : undefined} className={cn('min-w-0 rounded-lg border p-3', mark.style)}>
              <p className={cn('flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider', mark.colour)}>
                <mark.icon className="size-3.5" aria-hidden />
                {i + 1}. {t(mark.said)}
              </p>
              <p className="mt-1 font-semibold leading-snug">{t(stage.label)}</p>
              {stage.at && <p className="mt-1 text-xs text-muted-foreground">{[stage.by, formatDateTime(stage.at)].filter(Boolean).join(', ')}</p>}
              {stage.documents.map((d) => (
                <p key={d.id} className="mt-1 text-xs">
                  {permissions.includes(`${d.kind}.view`) ? (
                    <Link className="text-link" to={`/ops/${d.kind}/${d.id}`}>
                      {d.number}
                    </Link>
                  ) : (
                    d.number
                  )}{' '}
                  · {words(d.status)}
                </p>
              ))}
            </li>
          );
        })}
      </ol>
      {track.next && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground">
            {t('Next step:')} <span className="font-semibold text-foreground">{t(track.next.label)}</span>
          </span>
          {permissions.includes(track.next.permission) && (
            <Button asChild variant="outline">
              <Link to={track.next.to}>
                {t(track.next.label)} <ArrowRight />
              </Link>
            </Button>
          )}
        </div>
      )}
    </>
  );
}

function Summary({ track }: { track: Track }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Badge tone={TONES[track.outcome]}>{words(track.outcome)}</Badge>
      <Progress track={track} />
      {track.currentStage && (
        <span className="text-sm">
          {t('Current stage:')} <span className="font-semibold">{t(track.currentStage)}</span>
        </span>
      )}
    </div>
  );
}

/** On the gate entry's own page. */
export function WorkflowCard({ id }: { id: string }) {
  const { currentData, error, refetch } = api.useGetQuery({ url: `/workflow/${id}` });
  const track = currentData?.data as Track | undefined;
  return (
    <Card className="mb-4">
      <CardHeader>
        <CardTitle>{t('Workflow')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {error ? <ErrorState message={errorMessage(error)} onRetry={refetch} /> : !track ? <LoadingState /> : (
          <>
            <Summary track={track} />
            <WorkflowSteps track={track} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Entry({ track }: { track: Track }) {
  return (
    <li className="space-y-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link className="text-link font-bold" to={`/ops/gate-inwards/${track.id}`}>
          {track.number}
        </Link>
        <span className="font-medium">{track.party ?? '—'}</span>
        <span className="text-sm text-muted-foreground">{[track.vehicleNo, track.challans, track.date && formatDateTime(track.date)].filter(Boolean).join(' · ')}</span>
        <StatusBadge status={track.status} />
      </div>
      <Summary track={track} />
      <WorkflowSteps track={track} />
    </li>
  );
}

function Entries({ tracks }: { tracks: Track[] }) {
  return (
    <ul className="divide-y">
      {tracks.map((track) => (
        <Entry key={track.id} track={track} />
      ))}
    </ul>
  );
}

/** The newest entries, for the administration dashboards. */
export function RecentWorkflow() {
  const may = useAppSelector((s) => s.auth.user?.permissions.includes('gate-inwards.view'));
  const { data, error, refetch } = api.useGetQuery({ url: '/workflow', params: { pageSize: 5 } }, { skip: !may, pollingInterval: 30_000 });
  if (!may) return null;
  const tracks = data?.data as Track[] | undefined;
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle>{t('Workflow of recent gate entries')}</CardTitle>
        <Link className="text-link text-sm" to="/workflow">
          {t('View all entries')}
        </Link>
      </CardHeader>
      <CardContent>
        {error ? <ErrorState message={errorMessage(error)} onRetry={refetch} /> : !tracks ? <LoadingState /> : tracks.length ? <Entries tracks={tracks} /> : <p className="py-6 text-center text-muted-foreground">{t('Nothing recorded.')}</p>}
      </CardContent>
    </Card>
  );
}

export function WorkflowPage() {
  const { page, get, set } = useListParams();
  const { currentData, error, refetch } = api.useGetQuery({ url: '/workflow', params: { page, pageSize: 10, search: get('search'), from: get('from'), to: get('to') } }, { pollingInterval: 30_000 });
  const tracks = currentData?.data as Track[] | undefined;
  return (
    <>
      <PageHeader title={t('Workflow tracker')} description={t('Every gate entry with its current stage, completed and pending steps.')} />
      <Card>
        <FilterBar
          searchLabel="Search gate entry, party, vehicle or challan"
          filters={[
            { type: 'date', key: 'from', label: 'From' },
            { type: 'date', key: 'to', label: 'To' },
          ]}
          values={get}
          onChange={set}
        />
        <CardContent>
          {error ? <ErrorState message={errorMessage(error)} onRetry={refetch} /> : !tracks ? <LoadingState /> : tracks.length ? <Entries tracks={tracks} /> : <EmptyState title={t('No records found')} hint={t('Try changing the search or filters.')} />}
        </CardContent>
        {currentData && <Pagination meta={currentData.meta} onPageChange={(next) => set({ page: String(next) })} />}
      </Card>
    </>
  );
}
