import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { API_URL } from '@/config/env';
import { signedOut, type AuthState } from '@/features/auth/authSlice';
import { refreshSession } from '@/features/auth/session';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as { auth: AuthState }).auth.accessToken;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const result = await rawBaseQuery(args, api, extra);
  const url = typeof args === 'string' ? args : args.url;
  // A 401 means the request was not processed, so it is safe to repeat once.
  if (result.error?.status !== 401 || url === '/auth/login' || url === '/auth/logout') return result;

  const outcome = await refreshSession(api.dispatch);
  if (outcome === 'ok') return rawBaseQuery(args, api, extra);
  if (outcome === 'signed-out') api.dispatch(signedOut());
  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Users', 'Audit', 'Sessions', 'Notifications', 'Data'],
  endpoints: () => ({}),
});
