import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Profile } from '@/api/types';

export interface AuthState {
  status: 'loading' | 'authenticated' | 'anonymous' | 'unreachable';
  // Held in memory only. Page reloads recover it through the httpOnly refresh cookie.
  accessToken: string | null;
  user: Profile | null;
  /** The portal last used in this tab, so that sign-out returns to its sign-in page. */
  lastPortal?: string | null;
}

const initialState: AuthState = { status: 'loading', accessToken: null, user: null };

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedIn(state, action: PayloadAction<{ accessToken: string; user: Profile }>) {
      state.status = 'authenticated';
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
    },
    signedOut: (state) => ({ status: 'anonymous' as const, accessToken: null, user: null, lastPortal: state.user?.portal ?? state.lastPortal }),
    serverUnreachable(state) {
      state.status = 'unreachable';
    },
    restoring(state) {
      state.status = 'loading';
    },
    profileLoaded(state, action: PayloadAction<Profile>) {
      state.user = action.payload;
    },
  },
});

export const { signedIn, signedOut, serverUnreachable, restoring, profileLoaded } = authSlice.actions;
