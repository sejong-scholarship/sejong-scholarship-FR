import { useQuery } from '@tanstack/react-query';
import { ApiError, apiRequest } from './client';
import type { components } from './schema';

// 맞춤 판정 JDG-1·2. 프로필은 서버 저장분이며, 소득·특수자격은 서버가 모르므로
// 응답의 client_side 조건을 브라우저가 합성한다 (src/matching/compose.ts).
export type JudgmentList = components['schemas']['JudgmentListDto'];
export type Judgment = components['schemas']['JudgmentDto'];

// ['me', ...]로 시작해야 인증이 풀릴 때 함께 지워진다.
export const judgmentsKey = ['me', 'judgments'] as const;

/** JDG-1 응답은 공고 1,000건에 약 1.8MB라 몇 분 동안 캐시한다. 프로필 저장 때 무효화한다. */
const STALE_MS = 5 * 60 * 1000;

/** 프로필이 없으면(404 PROFILE_NOT_FOUND) null */
async function fetchJudgments(
  signal: AbortSignal,
): Promise<JudgmentList | null> {
  try {
    return await apiRequest<JudgmentList>('GET', '/me/judgments', {
      auth: true,
      signal,
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export function useJudgments(enabled: boolean) {
  return useQuery({
    queryKey: judgmentsKey,
    enabled,
    staleTime: STALE_MS,
    queryFn: ({ signal }) => fetchJudgments(signal),
  });
}

/** 프로필이 없으면 null */
export function useJudgment(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: [...judgmentsKey, id],
    enabled: enabled && !!id,
    staleTime: STALE_MS,
    queryFn: async ({ signal }) => {
      try {
        return await apiRequest<Judgment>(
          'GET',
          `/me/judgments/${encodeURIComponent(id ?? '')}`,
          { auth: true, signal },
        );
      } catch (err) {
        if (err instanceof ApiError && err.code === 'PROFILE_NOT_FOUND')
          return null;
        throw err;
      }
    },
  });
}
