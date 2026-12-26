import type { FieldDef as MasterField, Values } from '@/features/masters/types';

export interface FieldDef extends Omit<MasterField, 'type' | 'columns'> {
  type: MasterField['type'] | 'qty' | 'boolean' | 'datetime' | 'lookup';
  columns?: FieldDef[];
  lookup?: string;
  dependsOn?: string;
  groups?: string[];
  now?: boolean;
  /** Shown only while one group holds; a group holds when each of its fields has one of the listed values. */
  showWhen?: { field: string; in: string[] }[][];
  groupsWhen?: { field: string; map: Record<string, string[]> };
}

export interface OperationDef {
  kind: string;
  label: string;
  singular: string;
  entity: string;
  attachments: string | null;
  /** Bill photos at entry; 'on' when they can also be read automatically. */
  scan?: 'on' | 'off' | null;
  /** Why the module is switched off, if it is. */
  onHold: string | null;
  fields: FieldDef[];
  columns: { key: string; label: string; type?: 'text' | 'date' | 'datetime' | 'qty' | 'enum' | 'ref' }[];
}

export interface Action {
  name: string;
  label: string;
  needsReason: boolean;
  fields: FieldDef[];
}

export interface OperationRecord {
  id: string;
  number: string;
  status: string;
  version: number;
  data: Values;
  refLabels: Record<string, string>;
  userNames: Record<string, string>;
  createdBy: string;
  createdAt: string;
  approvalRequestId: string | null;
  history: { at: string; by: string; action: string; from: string | null; to: string; remarks: string | null }[];
  /** Only on a single record. */
  details?: Values;
  attachments?: { id: string; originalName: string; sizeBytes: number }[];
  editable?: boolean;
  actions?: Action[];
}
