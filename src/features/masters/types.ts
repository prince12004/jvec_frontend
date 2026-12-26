export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'code' | 'decimal' | 'integer' | 'date' | 'time' | 'enum' | 'ref' | 'file' | 'rows';
  required?: boolean;
  options?: string[];
  ref?: string;
  list?: boolean;
  filter?: boolean;
  columns?: FieldDef[];
}

export interface MasterDef {
  kind: string;
  label: string;
  singular: string;
  group: string;
  fields: FieldDef[];
}

export type Values = Record<string, unknown>;

export interface MasterRecord {
  id: string;
  label: string;
  isActive: boolean;
  approvalStatus: 'APPROVED' | 'PENDING' | 'REJECTED';
  approvalRequestId: string | null;
  /** A change to an approved record that is waiting, or was refused. */
  revisionState: 'PENDING' | 'REJECTED' | null;
  pendingRevision: { number: number; status: string; values: Values; submittedBy: string; submittedAt: string } | null;
  version: number;
  values: Values;
  refLabels: Record<string, string>;
}

export const APPROVAL_TONE = { APPROVED: 'success', PENDING: 'warning', REJECTED: 'danger' } as const;
