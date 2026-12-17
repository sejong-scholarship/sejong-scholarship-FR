import { useMemo } from 'react';
import { useJudgment, useJudgments } from '../api/judgments';
import { useAuth } from '../auth/AuthContext';
import { loadClientOnly } from '../profile/client-only';
import type { ClientOnly } from '../profile/types';
import {
  composeJudgment,
  type ComposedJudgment,
  type ComposedSummary,
} from './compose';

/** 로그인한 사용자의 브라우저 전용 값. 화면이 열릴 때 한 번 읽는다 (서버로 보내지 않는다). */
function useClientOnly(userId: string | undefined): ClientOnly {
  return useMemo(() => (userId ? loadClientOnly(userId) : {}), [userId]);
}

/**
 * - anonymous: 로그인 안 함 (판정 없음)
 * - no-profile: 로그인했지만 프로필이 없음
 * - loading / error / ready
 */
export type JudgmentsView<T> =
  | { status: 'anonymous' | 'no-profile' | 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; data: T };

/** JDG-1 + 브라우저 합성. 응답이 크므로 결과를 메모이즈한다. */
export function useComposedJudgments(): JudgmentsView<
  Map<string, ComposedSummary>
> {
  const { status, user } = useAuth();
  const query = useJudgments(status === 'authenticated');
  const clientOnly = useClientOnly(user?.id);
  const composed = useMemo(() => {
    if (!query.data) return null;
    return new Map(
      query.data.items.map((j) => [
        j.scholarshipId,
        composeJudgment(j, clientOnly),
      ]),
    );
  }, [query.data, clientOnly]);

  if (status === 'loading') return { status: 'loading' };
  if (status === 'anonymous') return { status: 'anonymous' };
  if (query.isError)
    return { status: 'error', retry: () => void query.refetch() };
  if (query.isPending) return { status: 'loading' };
  if (!composed) return { status: 'no-profile' };
  return { status: 'ready', data: composed };
}

/** JDG-2 + 브라우저 합성 */
export function useComposedJudgment(
  id: string | undefined,
): JudgmentsView<ComposedJudgment> {
  const { status, user } = useAuth();
  const query = useJudgment(id, status === 'authenticated');
  const clientOnly = useClientOnly(user?.id);
  const composed = useMemo(
    () => (query.data ? composeJudgment(query.data, clientOnly) : null),
    [query.data, clientOnly],
  );
  if (status === 'loading') return { status: 'loading' };
  if (status === 'anonymous') return { status: 'anonymous' };
  if (query.isError)
    return { status: 'error', retry: () => void query.refetch() };
  if (query.isPending) return { status: 'loading' };
  if (!composed) return { status: 'no-profile' };
  return { status: 'ready', data: composed };
}
