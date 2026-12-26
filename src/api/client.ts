import { expireAdminSession } from '../admin/admin-session';
import {
  clearSessionFlag,
  getAccessToken,
  getSessionGeneration,
  markSession,
  notifyAuthLost,
  setAccessToken,
} from '../auth/session';

/** BE 호출 공통. 개발 서버는 /api를 BE로 프록시한다 (vite.config.ts). */
export const API_BASE = '/api';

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
  /** JSON 객체 또는 FormData(multipart). FormData면 Content-Type은 브라우저가 정한다. */
  body?: unknown;
  /** 관리자 access token. Authorization 헤더로만 보낸다 (URL·로그에 넣지 않는다). 401이면 관리자 세션을 끝낸다. */
  adminToken?: string;
  /** true면 access token(Bearer)을 붙이고, 401이면 refresh 한 번 뒤 다시 요청한다. */
  auth?: boolean;
  signal?: AbortSignal;
  /** Accept 헤더. 기본은 JSON. */
  accept?: string;
};

let refreshing: { promise: Promise<string | null>; generation: number } | null =
  null;

/** 다른 탭이 먼저 refresh를 교체했을 때(401 REFRESH_INVALID) 다시 시도하기 전 대기 */
export const REFRESH_RETRY_DELAY_MS = 400;

async function callRefresh(): Promise<{
  token: string | null;
  invalid: boolean;
}> {
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    });
    if (!res.ok) return { token: null, invalid: res.status === 401 };
    const data = (await res.json()) as { accessToken?: string };
    return { token: data.accessToken ?? null, invalid: false };
  } catch {
    return { token: null, invalid: false };
  }
}

/**
 * refresh 쿠키(sjs_refresh, Path=/api/auth)로 access token을 새로 받는다.
 * - 한 탭에서는 single-flight: 동시에 여러 번 불려도 요청은 하나, 나머지는 그 결과를 기다린다.
 * - 401(REFRESH_INVALID)이면 다른 탭이 먼저 교체했을 수 있으니 잠시 뒤 한 번만 다시 시도한다.
 * 끝내 실패하면 null (토큰은 비운다).
 */
export function refreshAccessToken(): Promise<string | null> {
  const gen = getSessionGeneration();
  // 로그아웃·로그인으로 세대가 바뀌었으면 이전 세대의 진행 중 요청을 재사용하지 않는다
  if (refreshing && refreshing.generation === gen) return refreshing.promise;
  const promise: Promise<string | null> = (async () => {
    try {
      let result = await callRefresh();
      if (!result.token && result.invalid) {
        await new Promise((r) => setTimeout(r, REFRESH_RETRY_DELAY_MS));
        result = await callRefresh();
      }
      // 기다리는 사이 로그아웃·인증 상실이 있었으면 결과를 버린다
      if (gen !== getSessionGeneration()) return null;
      setAccessToken(result.token);
      if (result.token) markSession();
      else if (result.invalid) clearSessionFlag();
      return result.token;
    } finally {
      if (refreshing?.generation === gen) refreshing = null;
    }
  })();
  refreshing = { promise, generation: gen };
  return promise;
}

function send(
  method: string,
  path: string,
  { body, adminToken, auth, signal, accept }: RequestOptions,
): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: accept ?? 'application/json',
  };
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm)
    headers['Content-Type'] = 'application/json';
  const token = adminToken ?? (auth ? getAccessToken() : null);
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body:
      body === undefined
        ? undefined
        : isForm
          ? (body as FormData)
          : JSON.stringify(body),
    signal,
  });
}

/** 토큰 만료가 아니라 본문의 비밀번호가 틀린 401 (탈퇴). 다시 보내도 결과가 같다. */
async function isWrongPassword(res: Response): Promise<boolean> {
  return (await toApiError(res.clone())).code === 'INVALID_CREDENTIALS';
}

/**
 * 응답 본문을 읽지 않는 요청 (파일 다운로드용). 2xx가 아니면 ApiError를 던진다.
 * 401이면 refresh 한 번 뒤 다시 요청한다.
 */
export async function apiRequestRaw(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  options: RequestOptions = {},
): Promise<Response> {
  let res = await send(method, path, options);
  if (res.status === 401 && options.auth && !(await isWrongPassword(res))) {
    const token = await refreshAccessToken();
    if (token) {
      res = await send(method, path, options);
    } else {
      notifyAuthLost();
    }
  }
  // 관리자 토큰이 거부됨 → 세션을 지우고 로그인 화면으로 보낸다 (AdminLayout이 구독)
  if (res.status === 401 && options.adminToken)
    expireAdminSession(options.adminToken);
  if (!res.ok) throw await toApiError(res);
  return res;
}

/**
 * JSON API 요청. 2xx가 아니면 ApiError를 던지고, 204는 undefined를 돌려준다.
 * 응답 타입은 src/api/schema.d.ts(생성물)에서 가져다 쓴다.
 */
export async function apiRequest<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const res = await apiRequestRaw(method, path, options);
  if (res.status === 204) return undefined as T;
  // 202처럼 본문이 비어 있을 수 있다
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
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
