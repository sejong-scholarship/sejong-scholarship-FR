/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.API_PROXY_TARGET || 'http://localhost:4000';

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        // BE는 /health 처럼 접두사 없이 받으므로 /api를 떼고 넘긴다.
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          // BE refresh 쿠키는 Path=/auth인데 브라우저는 /api/auth/refresh를 부르므로 경로를 맞춘다.
          cookiePathRewrite: { '/auth': '/api/auth' },
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  };
});
