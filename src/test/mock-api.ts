import { vi } from 'vitest';

/** 모킹한 요청 하나. 테스트에서 헤더·본문을 확인할 때 쓴다. */
export type MockRequest = {
  method: string;
  /** /api를 뗀 경로 (쿼리 제외) */
  path: string;
  query: URLSearchParams;
  headers: Headers;
  body: unknown;
  /** multipart 요청이면 FormData */
  formData?: FormData;
  params: Record<string, string>;
};

type Handler = (req: MockRequest) => Response | Promise<Response>;

/** JSON 응답을 만든다. */
export function json(status: number, body?: unknown): Response {
  if (body === undefined) return new Response(null, { status });
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** BE 에러 응답 { statusCode, code, message } */
export function apiError(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {},
): Response {
  return json(status, { statusCode: status, code, message, ...extra });
}

function match(pattern: string, path: string) {
  const a = pattern.split('/');
  const b = path.split('/');
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i += 1) {
    const seg = a[i] ?? '';
    const actual = b[i] ?? '';
    if (seg.startsWith(':')) params[seg.slice(1)] = decodeURIComponent(actual);
    else if (seg !== actual) return null;
  }
  return params;
}

/**
 * 전역 fetch를 가짜로 바꾼다. 네트워크는 쓰지 않는다.
 * 키는 "GET /admin/collection-runs/:id" 형식. 정해지지 않은 요청은 404 NOT_FOUND.
 * /health는 기본으로 정상 응답.
 */
export function mockApi(handlers: Record<string, Handler>) {
  const all: Record<string, Handler> = {
    'GET /health': () => json(200, { status: 'ok', db: 'up' }),
    ...handlers,
  };
  const requests: MockRequest[] = [];
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const href =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      const url = new URL(href, 'http://localhost');
      const method = (init?.method ?? 'GET').toUpperCase();
      const path = url.pathname.replace(/^\/api/, '');
      const rawBody = init?.body;
      const req: MockRequest = {
        method,
        path,
        query: url.searchParams,
        headers: new Headers(init?.headers),
        body: typeof rawBody === 'string' ? JSON.parse(rawBody) : undefined,
        formData: rawBody instanceof FormData ? rawBody : undefined,
        params: {},
      };
      requests.push(req);
      for (const [key, handler] of Object.entries(all)) {
        const [m, pattern] = key.split(' ');
        if (m !== method || !pattern) continue;
        const params = match(pattern, path);
        if (params) return handler({ ...req, params });
      }
      return apiError(404, 'NOT_FOUND', `Cannot ${method} ${path}`);
    },
  );
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, requests };
}
