import { deploymentEnv, routes, type VercelConfig } from '@vercel/config/v1';

// 화면은 Vercel, API는 OCI 서버(BE 레포 deploy/)에 둔다 (ADR-008).
// Vercel 프로젝트 환경변수 (Production):
//   BE_ORIGIN      서버 주소. 예: https://api.example.com
//   ORIGIN_SECRET  서버 .env의 ORIGIN_SECRET과 같은 값
const origin = process.env.BE_ORIGIN;
if (!origin || new URL(origin).origin !== origin)
  throw new Error(
    'BE_ORIGIN은 끝에 / 가 없는 서버 주소여야 합니다 (예: https://api.example.com)',
  );

export const config: VercelConfig = {
  framework: 'vite',
  // 요청 헤더를 붙이는 규칙은 rewrites가 아니라 routes에만 넣을 수 있다. 위에서부터 적용된다.
  routes: [
    // 개발 프록시(src/dev/proxy.ts)처럼 /api를 떼고 넘긴다. 헤더가 없으면 서버가 403으로 막는다.
    routes.rewrite('/api/(.*)', `${origin}/$1`, {
      requestHeaders: { 'x-origin-secret': deploymentEnv('ORIGIN_SECRET') },
    }),
    { handle: 'filesystem' },
    // 파일이 없는 경로는 React Router가 처리하게
    { src: '/(.*)', dest: '/index.html' },
  ],
};
