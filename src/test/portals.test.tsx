import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { createStore } from '@/app/store';
import { routes } from '@/app/routes';
import { PORTALS } from '@/config/portals';
import { signedIn, signedOut } from '@/features/auth/authSlice';
import { ProtectedRoute } from '@/features/auth/guards';

function open(path: string, store = createStore(), table = routes) {
  const router = createMemoryRouter(table, { initialEntries: [path] });
  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return router;
}

const anonymous = () => {
  const store = createStore();
  store.dispatch(signedOut());
  return store;
};

const signedInTo = (portal: string | null, portals: string[]) => {
  const store = createStore();
  store.dispatch(
    signedIn({
      accessToken: 't',
      user: { id: '1', name: 'A', email: 'a@example.test', organization: { id: 'o', code: 'O', name: 'Org', timezone: 'Asia/Kolkata' }, roles: [], permissions: [], portal, portals },
    }),
  );
  return store;
};

describe('portal sign-in pages', () => {
  it.each(PORTALS.map((p) => [p.key, p.name]))('/%s/login is its own page', (key, name) => {
    open(`/${key}/login`, anonymous());
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(`${name} portal`);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Forgot your password?' })).toHaveAttribute('href', '/forgot-password');
  });

  it('refuses another portal to someone who is not set up for it', () => {
    open('/quality/login', signedInTo('dispatch', ['dispatch']));
    expect(screen.getByRole('status')).toHaveTextContent('not set up for this portal');
    expect(screen.queryByRole('button', { name: /open the quality portal/i })).not.toBeInTheDocument();
  });

  it('offers to switch to a portal the person does have', () => {
    open('/store/login', signedInTo('rm', ['rm', 'store']));
    expect(screen.getByRole('button', { name: 'Open the Store portal' })).toBeInTheDocument();
  });

  it('sends a signed-out visitor of a portal home to that portal\'s sign-in', () => {
    const table = [
      { path: '/store/login', element: <p>store sign-in</p> },
      { element: <ProtectedRoute />, children: [{ path: '/store/dashboard', element: <p>board</p> }] },
    ];
    open('/store/dashboard', anonymous(), table);
    expect(screen.getByText('store sign-in')).toBeInTheDocument();
  });
});

describe('password reset', () => {
  it('asks for a new password only when the link carries a token', () => {
    open('/reset-password', anonymous());
    expect(screen.getByRole('alert')).toHaveTextContent('incomplete');
  });
});
