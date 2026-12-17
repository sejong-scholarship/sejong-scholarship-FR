/** BE 호출 공통. 개발 서버는 /api를 BE로 프록시한다 (vite.config.ts). */
export const API_BASE = '/api';

/** 관리자 키 헤더 (ADR-007 임시). BE Swagger 보안 스킴과 같은 이름. */
export const ADMIN_TOKEN_HEADER = 'x-admin-token';

/**
 * BE 에러. 본문 { statusCode, code, message }를 code·message로 옮긴다.
 * 본문이 JSON이 아니면 code는 `HTTP_<상태>`.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** 파싱한 에러 본문 (409 RUN_IN_PROGRESS의 run 등 추가 필드 확인용) */
  readonly body: unknown;

  constructor(status: number, message: string, code?: string, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code ?? `HTTP_${status}`;
    this.body = body;
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = undefined;
  }
  const record =
    body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const code = typeof record.code === 'string' ? record.code : undefined;
  const message =
    typeof record.message === 'string'
      ? record.message
      : `요청 실패 (${res.status})`;
  return new ApiError(res.status, message, code, body);
}

type RequestOptions = {
  body?: unknown;
  /** 관리자 키. 헤더로만 보낸다 (URL·로그에 넣지 않는다). */
  adminKey?: string;
  signal?: AbortSignal;
};

/**
 * JSON API 요청. 2xx가 아니면 ApiError를 던지고, 204는 undefined를 돌려준다.
 * 응답 타입은 src/api/schema.d.ts(생성물)에서 가져다 쓴다.
 */
export async function apiRequest<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  { body, adminKey, signal }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (adminKey) headers[ADMIN_TOKEN_HEADER] = adminKey;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * JSON을 받는 GET 요청. `okStatuses`에 없는 응답은 ApiError로 던진다.
 * (/health처럼 503에도 같은 모양의 본문을 주는 경우용)
 */
export async function getJson<T>(
  path: string,
  {
    signal,
    okStatuses = [200],
  }: { signal?: AbortSignal; okStatuses?: number[] } = {},
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (!okStatuses.includes(res.status)) throw await toApiError(res);
  return (await res.json()) as T;
}
