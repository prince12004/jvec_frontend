import { Activity, Inbox, ListChecks, RefreshCw, Scale, ScanSearch, Send, Waves, ArrowRightLeft, ClipboardList, Factory, Gauge, Trash2, Wrench, Boxes, CheckSquare, ClipboardCheck, Database, FileDown, GitBranch, Home, LogIn, LogOut, PackageCheck, PackageMinus, PackagePlus, Undo2, ScrollText, Settings, Shield, UserCog, Users, type LucideIcon, Flame, Route } from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  permission?: string;
  /** Show when the user holds at least one of these. */
  anyOf?: string[];
  /** Shown to Super Admin only, whatever else the user holds. */
  superAdminOnly?: boolean;
}

const MASTER_VIEWS = [
  'departments', 'employees', 'shifts', 'uoms', 'uom-conversions', 'material-grades', 'material-dimensions', 'materials',
  'heat-lots', 'material-certificates', 'parts', 'part-revisions', 'part-variants', 'operations', 'routes',
  'packing-standards', 'vendors', 'customers', 'locations', 'storage-locations', 'machines', 'operators',
  'quality-parameters', 'rejection-reasons', 'scrap-dispositions', 'downtime-reasons', 'movement-types',
].map((kind) => `${kind}.view`);

export const STOCK_VIEWS = ['rm-stock.view', 'ed-vendor-balance.view', 'fg-stock.view'];

const OPERATION_VIEWS = ['gate-inwards', 'gate-outwards', 'grns', 'rm-inspections', 'rm-issue-requests', 'rm-issues', 'rm-returns', 'rm-consumptions', 'rm-openings', 'rm-stock', 'packing-receipts', 'packing-entries', 'customer-orders', 'dispatch-requests', 'dispatches', 'fg-returns', 'fg-return-inspections', 'fg-stock', 'production-batches', 'production-entries', 'wip-transfers', 'scrap-rejections', 'machine-events', 'vibro-handovers', 'vibro-checks', 'vibro-dispositions', 'ed-outwards', 'ed-inwards', 'ed-vendor-balance', 'ed-reworks'].map((kind) => `${kind}.view`);

// Operational modules add their entries here when they are built.
export const NAVIGATION: { section: string; items: NavItem[] }[] = [
  {
    section: 'Overview',
    items: [
      { label: 'Home', to: '/', icon: Home },
      { label: 'Approvals', to: '/approvals', icon: CheckSquare },
      { label: 'Master data', to: '/masters', icon: Database, anyOf: MASTER_VIEWS, superAdminOnly: true },
      { label: 'Stock overview', to: '/stock', icon: Boxes, anyOf: STOCK_VIEWS },
      { label: 'Reports', to: '/reports', icon: FileDown, anyOf: [...MASTER_VIEWS, ...OPERATION_VIEWS, 'users.export', 'audit.export', 'approvals.export'] },
    ],
  },
  {
    section: 'Gate and raw material',
    items: [
      { label: 'Workflow tracker', to: '/workflow', icon: Route, permission: 'gate-inwards.view' },
      { label: 'Gate inward', to: '/ops/gate-inwards', icon: LogIn, permission: 'gate-inwards.view' },
      { label: 'Gate outward', to: '/ops/gate-outwards', icon: LogOut, permission: 'gate-outwards.view' },
      { label: 'RM receipt (GRN)', to: '/ops/grns', icon: PackagePlus, permission: 'grns.view' },
      { label: 'RM incoming inspection', to: '/ops/rm-inspections', icon: ClipboardCheck, permission: 'rm-inspections.view' },
      { label: 'Material requests', to: '/ops/rm-issue-requests', icon: PackageCheck, permission: 'rm-issue-requests.view' },
      { label: 'RM issue', to: '/ops/rm-issues', icon: PackageMinus, permission: 'rm-issues.view' },
      { label: 'RM consumption', to: '/ops/rm-consumptions', icon: Flame, permission: 'rm-consumptions.view' },
      { label: 'RM return', to: '/ops/rm-returns', icon: Undo2, permission: 'rm-returns.view' },
      { label: 'Opening stock (go-live)', to: '/ops/rm-openings', icon: PackagePlus, permission: 'rm-openings.view' },
    ],
  },
  {
    section: 'Production',
    items: [
      { label: 'Production dashboard', to: '/production', icon: Gauge, permission: 'production-entries.view' },
      { label: 'Job cards (on hold)', to: '/ops/production-batches', icon: ClipboardList, permission: 'production-batches.view' },
      { label: 'Daily production', to: '/ops/production-entries', icon: Factory, permission: 'production-entries.view' },
      { label: 'WIP transfer', to: '/ops/wip-transfers', icon: ArrowRightLeft, permission: 'wip-transfers.view' },
      { label: 'Production to Vibro', to: '/ops/vibro-handovers', icon: Waves, permission: 'vibro-handovers.view' },
      { label: 'Vibro check', to: '/ops/vibro-checks', icon: ScanSearch, permission: 'vibro-checks.view' },
      { label: 'Vibro quality disposition', to: '/ops/vibro-dispositions', icon: ListChecks, permission: 'vibro-dispositions.view' },
      { label: 'Scrap and rejection', to: '/ops/scrap-rejections', icon: Trash2, permission: 'scrap-rejections.view' },
      { label: 'Setup and downtime', to: '/ops/machine-events', icon: Wrench, permission: 'machine-events.view' },
    ],
  },
  {
    section: 'ED coating',
    items: [
      { label: 'ED outward', to: '/ops/ed-outwards', icon: Send, permission: 'ed-outwards.view' },
      { label: 'ED inward', to: '/ops/ed-inwards', icon: Inbox, permission: 'ed-inwards.view' },
      { label: 'ED vendor balance', to: '/reports/rm/ed-vendor-balance', icon: Scale, permission: 'ed-vendor-balance.view' },
      { label: 'ED rework', to: '/ops/ed-reworks', icon: RefreshCw, permission: 'ed-reworks.view' },
    ],
  },
  {
    section: 'Packing',
    items: [
      { label: 'Packing inward', to: '/ops/packing-receipts', icon: Inbox, permission: 'packing-receipts.view' },
      { label: 'Daily packing', to: '/ops/packing-entries', icon: Boxes, permission: 'packing-entries.view' },
      { label: 'FG stock ledger', to: '/reports/rm/fg-movements', icon: Scale, permission: 'fg-stock.view' },
    ],
  },
  {
    section: 'Dispatch',
    items: [
      { label: 'Customer orders', to: '/ops/customer-orders', icon: ClipboardList, permission: 'customer-orders.view' },
      { label: 'Dispatch requests', to: '/ops/dispatch-requests', icon: ListChecks, permission: 'dispatch-requests.view' },
      { label: 'Dispatch', to: '/ops/dispatches', icon: Send, permission: 'dispatches.view' },
      { label: 'Customer returns', to: '/ops/fg-returns', icon: Undo2, permission: 'fg-returns.view' },
      { label: 'Return inspection', to: '/ops/fg-return-inspections', icon: ScanSearch, permission: 'fg-return-inspections.view' },
    ],
  },
  {
    section: 'Administration',
    items: [
      { label: 'Users', to: '/admin/users', icon: Users, permission: 'users.view' },
      { label: 'Roles', to: '/admin/roles', icon: Shield, permission: 'roles.view' },
      { label: 'Workflows', to: '/admin/workflows', icon: GitBranch, permission: 'workflows.view' },
      { label: 'Settings', to: '/admin/settings', icon: Settings, permission: 'settings.view' },
      { label: 'System activity', to: '/admin/system', icon: Activity, permission: 'monitoring.view' },
      { label: 'Audit log', to: '/admin/audit-log', icon: ScrollText, permission: 'audit.view' },
    ],
  },
  { section: 'You', items: [{ label: 'My account', to: '/account', icon: UserCog }] },
];

export function visibleNavigation(permissions: string[], superAdmin = false) {
  const allowed = (item: NavItem) =>
    (superAdmin || !item.superAdminOnly) && (!item.permission || permissions.includes(item.permission)) && (!item.anyOf || item.anyOf.some((p) => permissions.includes(p)));
  return NAVIGATION.map((group) => ({ ...group, items: group.items.filter(allowed) })).filter((group) => group.items.length > 0);
}
