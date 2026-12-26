import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { baseApi } from '@/api/baseApi';
import { authSlice } from '@/features/auth/authSlice';

const reducer = combineReducers({ auth: authSlice.reducer, [baseApi.reducerPath]: baseApi.reducer });

export function createStore(preloaded?: Partial<ReturnType<typeof reducer>>) {
  return configureStore({
    reducer,
    preloadedState: preloaded,
    middleware: (defaults) => defaults().concat(baseApi.middleware),
  });
}

export const store = createStore();

export type RootState = ReturnType<typeof reducer>;
export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
