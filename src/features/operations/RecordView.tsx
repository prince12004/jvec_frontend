// A document as it is read on screen, in an approval and on paper.
import { t } from '@/i18n';
import { words } from '@/features/masters/display';
import type { Values } from '@/features/masters/types';
import { formatDate, formatDateTime, formatQuantity } from '@/lib/format';
import { lookupLabel, show } from './display';
import type { FieldDef, OperationDef, OperationRecord } from './types';

const text = (field: FieldDef, values: Values, record: OperationRecord) =>
  field.type === 'lookup' ? String(lookupLabel(field, values) ?? '—') : show(field.type, values[field.name], record.refLabels);

/** Facts the system adds to a line, shown after what was typed. */
const DERIVED: Record<string, [string, string][]> = {
  grns: [['stockQty', 'Stock quantity (base unit)'], ['inspectedQty', 'Inspected so far']],
  'rm-issues': [['returnedQty', 'Returned so far']],
  'packing-entries': [['batchId', 'Batch'], ['packedQty', 'Packed quantity']],
  dispatches: [['qtyPerBox', 'Pieces per box'], ['quantity', 'Quantity']],
};
const HEADER: Record<string, [string, string][]> = {
  'gate-inwards': [['partyName', 'Party'], ['jobWorkPartLabel', 'Job work part'], ['jobWorkSent', 'Sent to the vendor'], ['jobWorkReceived', 'Received before this entry'], ['jobWorkPending', 'Still pending with the vendor'], ['jobWorkReturnBy', 'Job work return due']],
  'gate-outwards': [['outAt', 'Left at'], ['returnedAt', 'Returned at']],
  'rm-inspections': [['grnNo', 'GRN'], ['heatLot', 'Heat / lot'], ['receivedQty', 'Received quantity']],
  'rm-issue-requests': [['issuedQty', 'Issued so far']],
  'rm-issues': [['totalQty', 'Total quantity']],
  'rm-returns': [['batchId', 'Production batch ID'], ['heatLot', 'Heat / lot']],
  'rm-consumptions': [['batchId', 'Production batch ID'], ['heatLot', 'Heat / lot'], ['excessQty', 'More than issued']],
  'production-batches': [['routeLabel', 'Process route'], ['rmIssueNos', 'RM issues'], ['heatLots', 'RM heat / lot']],
  'production-entries': [['routeLabel', 'Process route'], ['rmIssueNos', 'RM issues'], ['heatLots', 'RM heat / lot'], ['durationMinutes', 'Duration (minutes)'], ['disposedQty', 'Rejects disposed of']],
  'wip-transfers': [['batchId', 'Batch'], ['fromOperationNo', 'From operation']],
  'scrap-rejections': [['batchId', 'Batch'], ['operationNo', 'Operation']],
  'machine-events': [['eventDate', 'Date'], ['durationMinutes', 'Duration (minutes)']],
  'vibro-handovers': [['batchId', 'Batch'], ['completedOperationNo', 'Completed operation'], ['checkedQty', 'Checked so far']],
  'vibro-checks': [['partName', 'Part name'], ['batchId', 'Batch'], ['rejectedQty', 'Not OK'], ['disposedQty', 'Decided by quality'], ['sentQty', 'Sent to ED']],
  'ed-outwards': [['totalQty', 'Total quantity']],
  'packing-receipts': [['batchId', 'Batch'], ['packedQty', 'Packed so far'], ['damagedQty', 'Damaged']],
  'packing-entries': [['batches', 'Batch'], ['qtyPerBox', 'Pieces per box'], ['fullBoxes', 'Full boxes'], ['packedQty', 'Packed quantity'], ['damagedQty', 'Damaged quantity']],
  dispatches: [['summary', 'Batches and parts'], ['totalBoxes', 'Boxes'], ['totalQty', 'Total quantity']],
  'fg-returns': [['batchId', 'Batch'], ['inspectedQty', 'Inspected so far']],
  'fg-return-inspections': [['batchId', 'Batch']],
  'ed-inwards': [['batchId', 'Batch'], ['excessQty', 'Received beyond pending']],
  'ed-reworks': [['batchId', 'Batch'], ['outwardNo', 'ED challan'], ['returnedAcceptedQty', 'Accepted back'], ['returnedRejectedQty', 'Rejected back'], ['lossQty', 'Lost']],
};
const PEOPLE: [string, string][] = [['authorizedBy', 'Authorised by'], ['securityUserId', 'Security user'], ['approverId', 'Approved by'], ['issuedBy', 'Issued by'], ['receivedBy', 'Received by'], ['verifiedBy', 'Verified by'], ['rejectedBy', 'Rejected by'], ['dispatchedBy', 'Dispatched by'], ['inspectorId', 'Quality inspector']];
const DETAILS: Record<string, string> = { pendingNow: 'Still pending inspection', heldFromThisInspection: 'Still on hold from this inspection', lotHoldStock: 'Hold stock of this lot', movementHours: 'Movement duration (hours)', remainingWip: 'Accepted WIP left at the From operation', gatePasses: 'Gate passes naming this challan', vendorPending: 'Still pending with vendor (this challan line)', stillRejected: 'Still rejected from this receipt', stillOnHold: 'Still on hold from this receipt', reworkPending: 'Still out for rework' };

const Item = ({ label, value }: { label: string; value: string }) => (
  <div className="min-w-0 border-b border-dashed pb-2.5">
    <dt className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t(label)}</dt>
    <dd className="mt-1 whitespace-pre-line break-words font-medium">{value}</dd>
  </div>
);

function Table({ caption, headers, rows }: { caption: string; headers: string[]; rows: string[][] }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 text-sm font-semibold">{t(caption)}</h3>
      <div className="table-frame">
        <table className="data-table">
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h} scope="col">
                  {t(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function RecordView({ def, record }: { def: OperationDef; record: OperationRecord }) {
  const { data, userNames, details = {} } = record;
  const plainFields = def.fields.filter((f) => f.type !== 'rows');
  const quantity = (v: unknown) => (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) ? formatQuantity(v) : String(v ?? '—'));
  const releases = (data.holdReleases as Values[] | undefined) ?? [];
  const lines = (data.lines as Values[] | undefined) ?? [];
  return (
    <>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {plainFields
          .filter((f) => data[f.name] !== null && data[f.name] !== undefined && data[f.name] !== '')
          .map((f) => (
            <Item key={f.name} label={f.label} value={text(f, data, record)} />
          ))}
        {(HEADER[def.kind] ?? [])
          .filter(([key]) => data[key])
          .map(([key, label]) => (
            <Item key={key} label={label} value={key.endsWith('At') ? formatDateTime(data[key] as string) : key.endsWith('Date') || key === 'jobWorkReturnBy' ? formatDate(data[key] as string) : key === 'batchId' || key === 'jobWorkPartLabel' || key === 'heatLots' || key === 'partName' || key === 'outwardNo' ? String(data[key]) : quantity(data[key])} />
          ))}
        {PEOPLE.filter(([key]) => data[key]).map(([key, label]) => (
          <Item key={key} label={label} value={userNames[data[key] as string] ?? '—'} />
        ))}
        {Boolean(data.rejectionReason) && (
          <>
            <Item label="Reason for rejection" value={words(data.rejectionReason as string)} />
            <Item label="Rejected at" value={formatDateTime(data.rejectedAt as string)} />
          </>
        )}
        {Object.entries(DETAILS)
          .filter(([key]) => details[key] !== undefined && details[key] !== null)
          .map(([key, label]) => (
            <Item key={key} label={label} value={quantity(details[key])} />
          ))}
        <Item label={t('Created by')} value={`${record.createdBy}, ${formatDateTime(record.createdAt)}`} />
      </dl>

      {def.fields
        .filter((f) => f.type === 'rows' && ((data[f.name] as Values[] | undefined)?.length ?? 0) > 0)
        .map((f) => {
          const rows = data[f.name] as Values[];
          const columns = f.columns!.filter((c) => rows.some((r) => r[c.name] !== null && r[c.name] !== undefined && r[c.name] !== ''));
          const derived = f.name === 'lines' ? (DERIVED[def.kind] ?? []).filter(([key]) => rows.some((r) => r[key] !== undefined)) : [];
          return (
            <Table
              key={f.name}
              caption={f.label}
              headers={[...columns.map((c) => c.label), ...derived.map(([, label]) => label)]}
              rows={rows.map((row) => [...columns.map((c) => text(c, row, record)), ...derived.map(([key]) => quantity(row[key]))])}
            />
          );
        })}

      {def.kind === 'rm-issues' && (
        <Table
          caption={t('Purchase and stock for each lot')}
          headers={['Line', 'Purchase bill', 'Purchase date', 'Purchase qty', 'TC / mill', 'Supplier', 'Strips received', 'Stock before', 'Balance now']}
          rows={lines.map((line) => {
            const p = (line.purchase ?? {}) as Values;
            const lot = ((details.lots as Values[] | undefined) ?? []).find((l) => l.lineNo === line.lineNo);
            return [String(line.lineNo), String(p.purchaseBill ?? '—'), String(p.purchaseDate ?? '—'), quantity(p.purchaseQty), String(p.tcNo || '—'), String(p.supplier ?? '—'), String(p.strips ?? '—'), quantity(line.stockBefore), quantity(lot?.remaining)];
          })}
        />
      )}

      {Array.isArray(details.progress) && (
        <Table
          caption={t('Requested against dispatched')}
          headers={['Part', 'Requested', 'Dispatched', 'Balance']}
          rows={(details.progress as Values[]).map((p) => [String(p.part), quantity(p.requested), quantity(p.dispatched), quantity(p.balance)])}
        />
      )}

      {def.kind === 'rm-issues' && Array.isArray(details.issuedBalance) && (
        <Table
          caption={t('Issued material with production')}
          headers={['Line', 'Heat / lot', 'Issued', 'Returned', 'Consumed', 'Remaining']}
          rows={(details.issuedBalance as Values[]).map((b) => [String(b.lineNo), String(b.lot), quantity(b.issued), quantity(b.returned), quantity(b.consumed), quantity(b.remaining)])}
        />
      )}

      {Boolean(data.exception) && (
        <Table
          caption={def.kind === 'rm-consumptions' ? t('Excess consumption exception') : t('Excess receipt exception')}
          headers={['When', 'Quantity', 'Approved by', 'Reason']}
          rows={[data.exception as Values].map((x) => [formatDateTime(x.at as string), quantity(x.quantity), userNames[x.by as string] ?? '—', String(x.reason)])}
        />
      )}

      {((data.returns as Values[] | undefined)?.length ?? 0) > 0 && (
        <Table
          caption={t('Rework returns and final inspection')}
          headers={['When', 'Accepted', 'Rejected', 'Lost', 'Recorded by', 'Remarks']}
          rows={(data.returns as Values[]).map((r) => [formatDateTime(r.at as string), quantity(r.accepted), quantity(r.rejected), quantity(r.loss), userNames[r.by as string] ?? '—', String(r.reason ?? '')])}
        />
      )}

      {releases.length > 0 && (
        <Table
          caption={t('Hold releases')}
          headers={['When', 'Quantity', 'Released as', 'Approved by', 'Reason']}
          rows={releases.map((r) => [formatDateTime(r.at as string), quantity(r.quantity), words(r.destination as string), userNames[r.by as string] ?? '—', String(r.reason)])}
        />
      )}

      <Table caption={t('History')} headers={['When', 'Who', 'What', 'Status', 'Remarks']} rows={record.history.map((h) => [formatDateTime(h.at), h.by, words(h.action.replace(/-/g, ' ')), words(h.to), t(h.remarks ?? '')])} />
      {record.attachments && record.attachments.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{t('Attached:')} {record.attachments.map((a) => a.originalName).join(', ')}</p>}
    </>
  );
}
