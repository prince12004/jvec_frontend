// Proposed print layouts. The client has not given samples, so every one is marked for approval.
export const PRINT_FORMATS: Record<string, { title: string; signatures: string[] }> = {
  'gate-inwards': { title: 'Gate inward entry', signatures: ['Security', 'Driver', 'Store'] },
  'gate-outwards': { title: 'Gate pass (outward)', signatures: ['Prepared by', 'Authorised by', 'Security', 'Driver'] },
  grns: { title: 'Goods receipt note', signatures: ['Prepared by', 'Store', 'Supplier representative'] },
  'rm-inspections': { title: 'Raw material inspection report', signatures: ['Inspected by', 'Approved by'] },
  'rm-issues': { title: 'Raw material issue slip', signatures: ['Issued by (Store)', 'Received by (Production)'] },
  'rm-returns': { title: 'Raw material return slip', signatures: ['Returned by (Production)', 'Accepted by (Store)'] },
  'production-entries': { title: 'Production report', signatures: ['Operator', 'Supervisor'] },
  'wip-transfers': { title: 'WIP transfer slip', signatures: ['Handed over by', 'Received by'] },
  'vibro-handovers': { title: 'Vibro handover slip', signatures: ['Handed over by', 'Received at Vibro'] },
  'vibro-checks': { title: 'Vibro check and store handover', signatures: ['Checked by', 'Received by (Store)'] },
  'ed-outwards': { title: 'ED job work challan (outward)', signatures: ['Prepared by', 'Authorised by', "Vendor's receiver"] },
  'ed-inwards': { title: 'ED inward receipt', signatures: ['Received by', 'Quality inspector'] },
  'packing-receipts': { title: 'Packing receipt', signatures: ['Issued by', 'Received by (Packing)'] },
  'packing-entries': { title: 'Daily packing report', signatures: ['Packed by', 'Verified by'] },
  dispatches: { title: 'Dispatch note', signatures: ['Prepared by', 'Authorised by', 'Driver', 'Customer receiver'] },
};
