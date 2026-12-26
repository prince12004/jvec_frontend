// The department portals, mirroring backend/src/shared/portals.ts. The server decides who may
// enter one and what it may do; this list only draws the screens.
export const PORTALS = [
  { key: 'super-admin', name: 'Super Admin', dashboard: 'super-admin' },
  { key: 'admin', name: 'Admin', dashboard: 'admin' },
  { key: 'management', name: 'Management', dashboard: 'management' },
  { key: 'emre', name: 'EMRE / Employee', dashboard: null },
  { key: 'gate-inward', name: 'Gate Inward', dashboard: 'gate-inward' },
  { key: 'gate-outward', name: 'Gate Outward', dashboard: 'gate-outward' },
  { key: 'rm', name: 'Raw Material', dashboard: 'rm' },
  { key: 'store', name: 'Store', dashboard: 'store' },
  { key: 'quality', name: 'Quality', dashboard: 'quality' },
  { key: 'production', name: 'Production', dashboard: 'production' },
  { key: 'vibro', name: 'Vibro', dashboard: 'vibro' },
  { key: 'job-work', name: 'Job Work / ED', dashboard: 'job-work' },
  { key: 'packing', name: 'Packing', dashboard: 'packing' },
  { key: 'dispatch', name: 'Dispatch', dashboard: 'dispatch' },
] as const;

export type PortalKey = (typeof PORTALS)[number]['key'];
export const portalOf = (key: string | null | undefined) => PORTALS.find((p) => p.key === key);
