import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { applyFieldErrors } from '@/api/errors';
import { createStore } from '@/app/store';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Pagination } from '@/components/shared/Pagination';
import { visibleNavigation } from '@/config/navigation';
import { signedIn, signedOut } from '@/features/auth/authSlice';
import { ProtectedRoute, RequirePermission } from '@/features/auth/guards';
import { refreshSession } from '@/features/auth/session';
import { dayBoundary, formatDateTime, formatQuantity } from '@/lib/format';

const profile = (permissions: string[]) => ({
  accessToken: 't',
  user: {
    id: '1',
    name: 'A',
    email: 'a@example.test',
    organization: { id: 'o', code: 'O', name: 'Org', timezone: 'Asia/Kolkata' },
    roles: [],
    permissions,
  },
});

function renderRoute(store: ReturnType<typeof createStore>) {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <p>login screen</p> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: '/secret',
            element: (
              <RequirePermission permission="users.view">
                <p>secret page</p>
              </RequirePermission>
            ),
          },
        ],
      },
    ],
    { initialEntries: ['/secret'] },
  );
  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return router;
}

describe('protected routing', () => {
  it('waits while the session is being restored', () => {
    renderRoute(createStore());
    expect(screen.getByRole('status')).toHaveTextContent('Restoring your session');
    expect(screen.queryByText('secret page')).not.toBeInTheDocument();
  });

  it('sends anonymous visitors to login and remembers where they were going', () => {
    const store = createStore();
    store.dispatch(signedOut());
    const router = renderRoute(store);
    expect(screen.getByText('login screen')).toBeInTheDocument();
    expect(router.state.location.state).toEqual({ from: '/secret' });
  });

  it('blocks a signed-in user without the permission', async () => {
    const store = createStore();
    store.dispatch(signedIn(profile([])));
    renderRoute(store);
    expect(await screen.findByRole('alert')).toHaveTextContent('do not have permission');
  });

  it('shows the page with the permission', () => {
    const store = createStore();
    store.dispatch(signedIn(profile(['users.view'])));
    renderRoute(store);
    expect(screen.getByText('secret page')).toBeInTheDocument();
  });
});

describe('permission-based navigation', () => {
  const labels = (permissions: string[], superAdmin = false) => visibleNavigation(permissions, superAdmin).flatMap((g) => g.items.map((i) => i.label));

  it('hides what the user cannot open', () => {
    expect(labels([])).toEqual(['Home', 'Approvals', 'My account']);
    expect(labels(['users.view'])).toEqual(['Home', 'Approvals', 'Users', 'My account']);
    expect(labels(['parts.view'])).toEqual(['Home', 'Approvals', 'Reports', 'My account']);
    // Master data is for Super Admin alone.
    expect(labels(['parts.view'], true)).toEqual(['Home', 'Approvals', 'Master data', 'Reports', 'My account']);
  });
});

describe('session refresh', () => {
  it('runs one request for simultaneous callers', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);
    const store = createStore();
    const results = await Promise.all([refreshSession(store.dispatch), refreshSession(store.dispatch)]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(results).toEqual(['signed-out', 'signed-out']);
    vi.unstubAllGlobals();
  });
});

describe('shared components', () => {
  it('asks before acting', async () => {
    const onConfirm = vi.fn();
    render(<ConfirmDialog trigger={<button>Remove</button>} title="Sure?" description="d" onConfirm={onConfirm} />);
    await userEvent.click(screen.getByText('Remove'));
    expect(onConfirm).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('pages within bounds', async () => {
    const onPageChange = vi.fn();
    render(<Pagination meta={{ page: 1, pageSize: 20, total: 45, totalPages: 3 }} onPageChange={onPageChange} />);
    expect(screen.getByText('1–20 of 45')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});

describe('formatting and errors', () => {
  it('uses Indian grouping and plant time', () => {
    expect(formatQuantity('1234567.8901', 'kg')).toBe('12,34,567.8901 kg');
    expect(formatQuantity(null)).toBe('—');
    expect(formatDateTime('2026-12-09T20:00:00Z')).toContain('10 Dec 2026');
    expect(new Date(dayBoundary('2026-12-10', 'start')).toISOString()).toBe('2026-12-09T18:30:00.000Z');
  });

  it('maps server field errors onto the form', () => {
    const setError = vi.fn();
    applyFieldErrors(
      { status: 409, data: { code: 'CONFLICT', errors: [{ field: 'email', message: 'Already in use' }] } },
      setError,
      ['email'],
    );
    expect(setError).toHaveBeenCalledWith('email', { message: 'Already in use' });
  });
});
