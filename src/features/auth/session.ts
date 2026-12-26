import type { Dispatch } from '@reduxjs/toolkit';
import type { ApiSuccess, Profile } from '@/api/types';
import { API_URL } from '@/config/env';
import { serverUnreachable, signedIn, signedOut } from './authSlice';

export type RefreshResult = 'ok' | 'signed-out' | 'unreachable';

let inFlight: Promise<RefreshResult> | null = null;

async function callRefresh(dispatch: Dispatch): Promise<RefreshResult> {
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, { method: 'POST', credentials: 'include' });
    if (res.ok) {
      const body = (await res.json()) as ApiSuccess<{ accessToken: string; user: Profile }>;
      dispatch(signedIn(body.data));
      return 'ok';
    }
    if (res.status === 401 || res.status === 403) {
      dispatch(signedOut());
      return 'signed-out';
    }
    return 'unreachable';
  } catch {
    return 'unreachable';
  }
}

/**
 * Refresh tokens are single-use and shared by all tabs, so refreshes must never overlap:
 * one promise per tab, and a browser-wide lock across tabs.
 */
export function refreshSession(dispatch: Dispatch): Promise<RefreshResult> {
  inFlight ??= (
    navigator.locks
      ? navigator.locks.request('jv-erp-refresh', () => callRefresh(dispatch))
      : callRefresh(dispatch)
  ).finally(() => {
    inFlight = null;
  }) as Promise<RefreshResult>;
  return inFlight;
}

/** Run at start-up. */
export async function restoreSession(dispatch: Dispatch) {
  if ((await refreshSession(dispatch)) === 'unreachable') dispatch(serverUnreachable());
}
