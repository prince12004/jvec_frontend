import { profileLoaded, signedIn, signedOut } from '@/features/auth/authSlice';
import { downloadBlob } from '@/lib/download';
import { baseApi } from './baseApi';
import type {
  ApiSuccess,
  AppNotification,
  AuditEntry,
  PageMeta,
  Paginated,
  Profile,
  Readiness,
  Role,
  SessionInfo,
  User,
} from './types';

export type ListQuery = Record<string, string | number | undefined>;

const clean = (query: ListQuery) =>
  Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== ''));

const data = <T>(res: ApiSuccess<T>) => res.data;
const page = <T>(res: ApiSuccess<T[]>): Paginated<T> => ({ items: res.data, meta: res.meta as unknown as PageMeta });

export const api = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<{ accessToken: string; user: Profile }, { email: string; password: string; portal?: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      transformResponse: data<{ accessToken: string; user: Profile }>,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const result = (await queryFulfilled).data;
          dispatch(baseApi.util.resetApiState());
          dispatch(signedIn(result));
        } catch {
          // Shown by the form.
        }
      },
    }),
    logout: build.mutation<unknown, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      // Sign out locally only once the server has ended the session.
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(signedOut());
          dispatch(baseApi.util.resetApiState());
        } catch {
          // Shown by the caller.
        }
      },
    }),
    forgotPassword: build.mutation<unknown, { email: string }>({
      query: (body) => ({ url: '/auth/forgot-password', method: 'POST', body }),
    }),
    resetPassword: build.mutation<unknown, { token: string; newPassword: string }>({
      query: (body) => ({ url: '/auth/reset-password', method: 'POST', body }),
    }),
    switchPortal: build.mutation<Profile, { portal: string | null }>({
      query: (body) => ({ url: '/auth/portal', method: 'POST', body }),
      transformResponse: data<Profile>,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const profile = (await queryFulfilled).data;
          // What was loaded under the old portal's permissions must not be shown.
          dispatch(profileLoaded(profile));
          dispatch(baseApi.util.resetApiState());
        } catch {
          // Shown by the caller.
        }
      },
    }),
    me: build.query<Profile, void>({ query: () => '/auth/me', transformResponse: data<Profile> }),
    saveLanguage: build.mutation<unknown, { language: 'en' | 'hi' }>({
      query: (body) => ({ url: '/auth/preferences', method: 'PUT', body }),
    }),
    changePassword: build.mutation<unknown, { currentPassword: string; newPassword: string }>({
      query: (body) => ({ url: '/auth/change-password', method: 'POST', body }),
      invalidatesTags: ['Sessions'],
    }),
    sessions: build.query<SessionInfo[], void>({
      query: () => '/auth/sessions',
      transformResponse: data<SessionInfo[]>,
      providesTags: ['Sessions'],
    }),
    revokeSession: build.mutation<unknown, string>({
      query: (id) => ({ url: `/auth/sessions/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Sessions'],
    }),

    users: build.query<Paginated<User>, ListQuery>({
      query: (params) => ({ url: '/users', params: clean(params) }),
      transformResponse: page<User>,
      providesTags: ['Users'],
    }),
    exportUsers: build.mutation<null, ListQuery>({
      query: (params) => ({
        url: '/users/export',
        params: clean(params),
        // Save the file here so no Blob ends up in the Redux store.
        responseHandler: async (res) => {
          if (!res.ok) return res.json();
          downloadBlob(await res.blob(), 'users.csv');
          return null;
        },
      }),
    }),
    roles: build.query<Role[], void>({ query: () => '/roles', transformResponse: data<Role[]> }),
    createUser: build.mutation<User, { name: string; email: string; password: string; roleIds: string[] }>({
      query: (body) => ({ url: '/users', method: 'POST', body }),
      transformResponse: data<User>,
      invalidatesTags: ['Users', 'Audit'],
    }),
    setUserStatus: build.mutation<User, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({ url: `/users/${id}/status`, method: 'PATCH', body: { isActive } }),
      transformResponse: data<User>,
      invalidatesTags: ['Users', 'Audit'],
    }),

    auditLogs: build.query<Paginated<AuditEntry>, ListQuery>({
      query: (params) => ({ url: '/audit-logs', params: clean(params) }),
      transformResponse: page<AuditEntry>,
      providesTags: ['Audit'],
    }),

    // Administration and master screens address the API by path.
    get: build.query<{ data: unknown; meta: PageMeta }, { url: string; params?: ListQuery }>({
      query: ({ url, params }) => ({ url, params: params && clean(params) }),
      transformResponse: (res: ApiSuccess<unknown>) => ({ data: res.data, meta: res.meta as unknown as PageMeta }),
      providesTags: ['Data'],
    }),
    send: build.mutation<unknown, { url: string; method: 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; headers?: Record<string, string> }>({
      query: (args) => args,
      transformResponse: (res: ApiSuccess<unknown>) => res.data,
      invalidatesTags: ['Data', 'Users', 'Audit', 'Notifications'],
    }),
    /** A file kept in memory, to show on screen. */
    fetchFile: build.mutation<{ blob: Blob; type: string }, { url: string }>({
      query: ({ url }) => ({
        url,
        responseHandler: async (res) => (res.ok ? { blob: await res.blob(), type: res.headers.get('content-type') ?? '' } : res.json()),
      }),
    }),
    download: build.mutation<null, { url: string; params?: ListQuery; filename: string }>({
      query: ({ url, params, filename }) => ({
        url,
        params: params && clean(params),
        responseHandler: async (res) => {
          if (!res.ok) return res.json();
          downloadBlob(await res.blob(), filename);
          return null;
        },
      }),
    }),

    notifications: build.query<{ items: AppNotification[]; unread: number }, void>({
      query: () => '/notifications?pageSize=10',
      transformResponse: (res: ApiSuccess<AppNotification[]>) => ({ items: res.data, unread: Number(res.meta.unread) }),
      providesTags: ['Notifications'],
    }),
    readAllNotifications: build.mutation<unknown, void>({
      query: () => ({ url: '/notifications/read-all', method: 'POST' }),
      invalidatesTags: ['Notifications'],
    }),

    readiness: build.query<Readiness, void>({ query: () => '/health/ready', transformResponse: data<Readiness> }),
  }),
});
