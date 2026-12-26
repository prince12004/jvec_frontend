export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  meta: Record<string, unknown>;
}

export interface ApiFailure {
  success: false;
  message: string;
  code: string;
  errors: { field: string; message: string }[];
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

export interface Profile {
  language?: 'en' | 'hi';
  id: string;
  name: string;
  email: string;
  organization: { id: string; code: string; name: string; timezone: string };
  roles: { code: string; name: string }[];
  permissions: string[];
  /** The department portal of this session; null after the general sign-in. */
  portal?: string | null;
  portals?: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  departmentId: string | null;
  department: string | null;
  roles: { id: string; code: string; name: string }[];
}

export interface Role {
  id: string;
  code: string;
  name: string;
  permissions: string[];
  dataScope: 'OWN' | 'DEPARTMENT' | 'ORGANIZATION';
  isSystem: boolean;
  pendingConfirmation: boolean;
  portals?: string[];
}

export interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  ipAddress: string | null;
  actor: { id: string; name: string; email: string } | null;
}

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface Readiness {
  database: 'up' | 'down';
  redis: 'up' | 'down';
}
