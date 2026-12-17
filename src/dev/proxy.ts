import type { ProxyOptions } from 'vite';

type Env = Record<string, string | undefined>;

export const LABELER_PREFIX = '/labeling-tool';

/**
 * dev·preview 서버 프록시.
 * - /api → BE (접두사 /api를 떼고 넘긴다. BE는 /health 처럼 접두사 없이 받는다)
 * - /labeling-tool → pipeline 라벨링 도구 (접두사를 떼고 넘긴다). `changeOrigin`이 Host를
 *   대상 주소(127.0.0.1:8765)로 바꿔 도구의 Host 검사를 통과한다.
 */
export function buildProxy(env: Env): Record<string, ProxyOptions> {
  const apiTarget = env.API_PROXY_TARGET || 'http://localhost:4000';
  const labelerTarget = env.LABELER_PROXY_TARGET || 'http://127.0.0.1:8765';
  return {
    '/api': {
      target: apiTarget,
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api/, ''),
    },
    [`^${LABELER_PREFIX}(/|\\?|$)`]: {
      target: labelerTarget,
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/labeling-tool/, '') || '/',
    },
  };
}
