import { t } from '@/i18n';
import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import { baseApi } from '@/api/baseApi';
import { api } from '@/api/endpoints';
import type { AppNotification } from '@/api/types';
import { store, useAppDispatch } from '@/app/store';
import { SOCKET_URL } from '@/config/env';
import { refreshSession } from '@/features/auth/session';

export function useLiveNotifications() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    let retried = false;
    const socket = io(SOCKET_URL || undefined, {
      // Read the token at each (re)connect, because it rotates.
      auth: (send) => send({ token: store.getState().auth.accessToken }),
    });

    socket.on('connect', () => {
      retried = false;
    });
    socket.on('notification', (notification: AppNotification) => {
      toast.info(t(notification.title), { description: notification.body ? t(notification.body) : undefined });
      dispatch(baseApi.util.invalidateTags(['Notifications']));
    });
    socket.on('connect_error', async (error) => {
      if (error.message !== 'unauthorized' || retried) return;
      retried = true;
      if ((await refreshSession(dispatch)) === 'ok') socket.connect();
    });
    // The server disconnects revoked sessions. Asking who we are signs this tab out if so.
    socket.on('disconnect', (reason) => {
      if (reason !== 'io server disconnect') return;
      void dispatch(api.endpoints.me.initiate(undefined, { forceRefetch: true, subscribe: false }))
        .unwrap()
        .then(() => socket.connect())
        .catch(() => undefined);
    });

    return () => {
      socket.removeAllListeners();
      socket.close();
    };
  }, [dispatch]);
}
