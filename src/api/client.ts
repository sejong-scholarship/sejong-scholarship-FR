/** BE 호출 공통. 개발 서버는 /api를 BE로 프록시한다 (vite.config.ts). */
export const API_BASE = '/api';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * JSON을 받는 GET 요청. `okStatuses`에 없는 응답은 ApiError로 던진다.
 * 응답 타입은 src/api/schema.d.ts(생성물)에서 가져다 쓴다.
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
  if (!okStatuses.includes(res.status)) {
    throw new ApiError(res.status, `요청 실패 (${res.status})`);
  }
  return (await res.json()) as T;
}
