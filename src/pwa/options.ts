import type { VitePWAOptions } from 'vite-plugin-pwa';

// PWA 설정 (PRD-007 §5-1). vite.config.ts가 쓰고, 테스트가 같은 객체를 검증한다.
export const THEME_COLOR = '#1e3a8a';

export const pwaOptions: Partial<VitePWAOptions> = {
  // 새 버전은 자동 적용하지 않고 "새로고침" 안내를 거쳐 적용한다.
  registerType: 'prompt',
  // 개발 서버에서는 서비스 워커를 켜지 않는다 (devOptions.enabled 기본 false를 명시).
  devOptions: { enabled: false },
  includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
  manifest: {
    name: '세종 장학 매칭',
    short_name: '세종장학',
    lang: 'ko',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    theme_color: THEME_COLOR,
    background_color: '#ffffff',
    icons: [
      { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
      { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
      {
        src: 'maskable-icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  },
  workbox: {
    // 앱 껍데기(정적 자산)만 precache. 서비스 워커는 /api를 캐시하지 않는다
    // (runtimeCaching 없음, 탐색 폴백에서도 제외). 브라우저 HTTP 캐시는 BE의
    // `Cache-Control: no-store`가 막으며 이 설정의 범위가 아니다.
    globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
    navigateFallback: 'index.html',
    navigateFallbackDenylist: [/^\/api(\/|$)/],
    runtimeCaching: [],
    cleanupOutdatedCaches: true,
  },
};
