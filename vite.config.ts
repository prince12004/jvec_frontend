import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.API_PROXY_TARGET || 'http://localhost:4000';
  // In development the browser talks to one origin, so the strict refresh cookie just works.
  const proxy = {
    '/api': { target },
    '/socket.io': { target, ws: true },
  };
  return {
    plugins: [react()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { port: 5173, strictPort: true, proxy },
    preview: { port: 5173, strictPort: true, proxy },
    build: {
      rollupOptions: {
        output: {
          // Libraries change far less often than app code, so cache them separately.
          manualChunks: {
            react: ['react', 'react-dom', 'react-router'],
            state: ['@reduxjs/toolkit', '@reduxjs/toolkit/query/react', 'react-redux'],
            forms: ['react-hook-form', '@hookform/resolvers/zod', 'zod'],
            hindi: ['./src/i18n/hi.json'],
            picker: ['react-day-picker', 'react-day-picker/locale', '@radix-ui/react-popover'],
          },
        },
      },
    },
  };
});
