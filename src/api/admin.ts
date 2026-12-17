import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAdminKey } from '../admin/admin-key-context';
import { ApiError, apiRequest } from './client';
import type { components } from './schema';

// 관리자 수집 실행 API (docs tech/api/admin-collection.md, ADM-1~7)

export type CollectionRun = components['schemas']['CollectionRunDto'];
export type CollectionRunStatus = components['schemas']['CollectionRunStatus'];
export type CollectionOptions = components['schemas']['CollectionOptionsDto'];
export type CollectionSchedule = components['schemas']['CollectionScheduleDto'];
export type CreateCollectionRun =
  components['schemas']['CreateCollectionRunDto'];
export type UpdateCollectionSchedule =
  components['schemas']['UpdateCollectionScheduleDto'];
export type CollectionSource = CreateCollectionRun['source'];

/** 진행 중인 상태. 이 상태의 실행이 있으면 같은 출처는 새로 요청할 수 없다 (409). */
export const ACTIVE_STATUSES: readonly CollectionRunStatus[] = [
  'queued',
  'running',
];

export function isActive(run: CollectionRun): boolean {
  return ACTIVE_STATUSES.includes(run.status);
}

/** 진행 중인 실행이 있으면 3초, 없으면 30초마다 기록을 새로 받는다. */
export const POLL_ACTIVE_MS = 3_000;
export const POLL_IDLE_MS = 30_000;

export const adminKeys = {
  all: ['admin'] as const,
  session: ['admin', 'session'] as const,
  runs: (source: CollectionSource) =>
    ['admin', 'collection-runs', source] as const,
  schedules: ['admin', 'collection-schedules'] as const,
};

/** ADM-1. 키가 맞으면 true, 404(틀린 키)면 false. 그 밖의 오류는 던진다. */
export async function checkAdminSession(
  adminKey: string,
  signal?: AbortSignal,
): Promise<boolean> {
  try {
    await apiRequest<void>('GET', '/admin/session', { adminKey, signal });
    return true;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return false;
    throw err;
  }
}

export function useCollectionRuns(source: CollectionSource, limit = 20) {
  const { adminKey } = useAdminKey();
  return useQuery({
    queryKey: adminKeys.runs(source),
    queryFn: ({ signal }) =>
      apiRequest<CollectionRun[]>(
        'GET',
        `/admin/collection-runs?${new URLSearchParams({ source, limit: String(limit) })}`,
        { adminKey, signal },
      ),
    refetchInterval: (query) =>
      query.state.data?.some(isActive) ? POLL_ACTIVE_MS : POLL_IDLE_MS,
  });
}

/** 받은 실행으로 목록 캐시를 바로 고친다 (폴링 응답을 기다리지 않고 화면 반영). */
function upsertRun(queryClient: QueryClient, run: CollectionRun) {
  queryClient.setQueryData<CollectionRun[]>(
    adminKeys.runs(run.source as CollectionSource),
    (prev = []) =>
      prev.some((r) => r.id === run.id)
        ? prev.map((r) => (r.id === run.id ? run : r))
        : [run, ...prev],
  );
}

/** 409 RUN_IN_PROGRESS 응답에 실린 기존 실행 */
export function runFromConflict(err: unknown): CollectionRun | null {
  if (!(err instanceof ApiError) || err.code !== 'RUN_IN_PROGRESS') return null;
  const run = (err.body as { run?: CollectionRun } | undefined)?.run;
  return run ?? null;
}

export function useCreateCollectionRun() {
  const { adminKey } = useAdminKey();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateCollectionRun) =>
      apiRequest<CollectionRun>('POST', '/admin/collection-runs', {
        adminKey,
        body,
      }),
    onSuccess: (run) => upsertRun(queryClient, run),
    onError: (err) => {
      const existing = runFromConflict(err);
      if (existing) upsertRun(queryClient, existing);
    },
    onSettled: (_data, _err, body) =>
      queryClient.invalidateQueries({ queryKey: adminKeys.runs(body.source) }),
  });
}

export function useCancelCollectionRun() {
  const { adminKey } = useAdminKey();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (run: CollectionRun) =>
      apiRequest<CollectionRun>(
        'POST',
        `/admin/collection-runs/${encodeURIComponent(run.id)}/cancel`,
        { adminKey },
      ),
    onSuccess: (run) => upsertRun(queryClient, run),
    onSettled: (_data, _err, run) =>
      queryClient.invalidateQueries({
        queryKey: adminKeys.runs(run.source as CollectionSource),
      }),
  });
}

export function useCollectionSchedules() {
  const { adminKey } = useAdminKey();
  return useQuery({
    queryKey: adminKeys.schedules,
    queryFn: ({ signal }) =>
      apiRequest<CollectionSchedule[]>('GET', '/admin/collection-schedules', {
        adminKey,
        signal,
      }),
  });
}

export function useUpdateCollectionSchedule() {
  const { adminKey } = useAdminKey();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      source,
      body,
    }: {
      source: CollectionSource;
      body: UpdateCollectionSchedule;
    }) =>
      apiRequest<CollectionSchedule>(
        'PUT',
        `/admin/collection-schedules/${encodeURIComponent(source)}`,
        { adminKey, body },
      ),
    onSuccess: (saved) =>
      queryClient.setQueryData<CollectionSchedule[]>(
        adminKeys.schedules,
        (prev = []) =>
          prev.some((s) => s.source === saved.source)
            ? prev.map((s) => (s.source === saved.source ? saved : s))
            : [...prev, saved],
      ),
  });
}
