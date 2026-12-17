/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { pwaOptions } from './src/pwa/options.ts';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.API_PROXY_TARGET || 'http://localhost:4000';

  return {
    plugins: [react(), tailwindcss(), VitePWA(pwaOptions)],
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        // BE는 /health 처럼 접두사 없이 받으므로 /api를 떼고 넘긴다.
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      // 병렬 워커·느린 CI에서 기본 5초가 모자라 드물게 실패하던 것을 막는다.
      testTimeout: 20000,
    },
  };
});
