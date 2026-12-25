import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAdminSession } from '../admin/admin-session-context';
import { ApiError, apiRequest } from './client';
import type { components } from './schema';

// 관리자 구조화 실행 API (docs tech/api/admin-structuring.md, ADM-S1~S7, ADM-L1)
// 타입은 BE openapi.json에서 생성한 schema.d.ts를 쓴다 (`npm run api:types`).
// estimate·progress·result는 워커가 쓰는 jsonb라 BE 스키마에는 자유 객체로만 있다 —
// 아래 세 타입은 계약(ADR-012)의 모양으로 좁혀 쓴다.

type Schemas = components['schemas'];

export type StructuringRunStatus = Schemas['StructuringRunStatus'];
export type StructuringOptions = Schemas['StructuringOptionsDto'];
export type StructuringSource = NonNullable<StructuringOptions['source']>;
// 생성기는 default가 있는 필드를 필수로 만든다 — 요청 본문은 전부 생략할 수 있다
export type CreateStructuringRun = Partial<Schemas['CreateStructuringRunDto']>;

export type StructuringEstimate = {
  targets: number;
  excluded: number;
  mode: 'sync' | 'batch';
  model: string;
  inputTokens: number;
  outputTokens: number;
  estCostUsd: number;
  worstCostUsd: number;
  limitUsd: number;
  allowed: boolean;
  mock: boolean;
};

export type StructuringProgress = {
  phase:
    'estimating' | 'submitting' | 'waiting_batch' | 'structuring' | 'saving';
  processed: number;
  total: number;
  batchId?: string;
};

export type StructuringResult = {
  counts: Record<string, number>;
  failedReasons: Record<string, number>;
  usage: {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
  };
  costUsd: number;
  batchId: string | null;
  quotesTotal: number;
  quotesFailed: number;
  unparsedMoved: number;
  mock: boolean;
  cancelled: boolean;
};

export type StructuringRun = Omit<
  Schemas['StructuringRunDto'],
  'estimate' | 'progress' | 'result'
> & {
  estimate: StructuringEstimate | null;
  progress: StructuringProgress | null;
  result: StructuringResult | null;
};

export type StructuringSummary = Schemas['StructuringSummaryDto'];

export const ACTIVE_STRUCTURING_STATUSES: readonly StructuringRunStatus[] = [
  'estimating',
  'awaiting_approval',
  'queued',
  'running',
];

export function isStructuringActive(run: StructuringRun): boolean {
  return ACTIVE_STRUCTURING_STATUSES.includes(run.status);
}

export const structuringKeys = {
  runs: ['admin', 'structuring-runs'] as const,
  summary: ['admin', 'structuring-summary'] as const,
};

const POLL_ACTIVE_MS = 3_000;
const POLL_IDLE_MS = 30_000;

export function useStructuringRuns(limit = 20) {
  const { accessToken: adminToken } = useAdminSession();
  return useQuery({
    queryKey: structuringKeys.runs,
    queryFn: ({ signal }) =>
      apiRequest<{ items: StructuringRun[] }>(
        'GET',
        `/admin/structuring-runs?${new URLSearchParams({ limit: String(limit) })}`,
        { adminToken, signal },
      ),
    refetchInterval: (query) =>
      query.state.data?.items.some(isStructuringActive)
        ? POLL_ACTIVE_MS
        : POLL_IDLE_MS,
  });
}

export function useStructuringSummary() {
  const { accessToken: adminToken } = useAdminSession();
  return useQuery({
    queryKey: structuringKeys.summary,
    queryFn: ({ signal }) =>
      apiRequest<StructuringSummary>('GET', '/admin/structuring-summary', {
        adminToken,
        signal,
      }),
    refetchInterval: POLL_IDLE_MS,
  });
}

function useRefresh() {
  const queryClient = useQueryClient();
  return (run?: StructuringRun) => {
    if (run) {
      queryClient.setQueryData<{ items: StructuringRun[] }>(
        structuringKeys.runs,
        (prev) => {
          const items = prev?.items ?? [];
          return {
            items: items.some((r) => r.id === run.id)
              ? items.map((r) => (r.id === run.id ? run : r))
              : [run, ...items],
          };
        },
      );
    }
    void queryClient.invalidateQueries({ queryKey: structuringKeys.runs });
    void queryClient.invalidateQueries({ queryKey: structuringKeys.summary });
  };
}

export function useCreateStructuringRun() {
  const { accessToken: adminToken } = useAdminSession();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: CreateStructuringRun) =>
      apiRequest<StructuringRun>('POST', '/admin/structuring-runs', {
        adminToken,
        body,
      }),
    onSuccess: (run) => refresh(run),
    onError: () => refresh(),
  });
}

export function useApproveStructuringRun() {
  const { accessToken: adminToken } = useAdminSession();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<StructuringRun>(
        'POST',
        `/admin/structuring-runs/${encodeURIComponent(id)}/approve`,
        { adminToken },
      ),
    onSuccess: (run) => refresh(run),
    onError: () => refresh(),
  });
}

export function useCancelStructuringRun() {
  const { accessToken: adminToken } = useAdminSession();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<StructuringRun>(
        'POST',
        `/admin/structuring-runs/${encodeURIComponent(id)}/cancel`,
        { adminToken },
      ),
    onSuccess: (run) => refresh(run),
    onError: () => refresh(),
  });
}

const ERROR_MESSAGE: Record<string, string> = {
  STRUCTURING_RUN_ACTIVE:
    '이미 진행 중인 구조화 실행이 있습니다. 끝나거나 취소한 뒤 다시 요청하세요.',
  INVALID_STATUS:
    '실행 상태가 바뀌어 이 작업을 할 수 없습니다. 화면을 새로 고쳐 확인하세요.',
  ESTIMATE_NOT_ALLOWED:
    '예상 비용이 상한을 넘거나 대상이 없어 승인할 수 없습니다.',
  ESTIMATE_STALE:
    '승인 가능 시간(60분)이 지났습니다. 이 요청을 취소하고 새로 요청하세요.',
};

/** 409 등 BE 오류 코드를 관리자에게 보여줄 한국어 문구로 바꾼다. */
export function structuringErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return ERROR_MESSAGE[err.code] ?? err.message;
  }
  return err instanceof Error ? err.message : '요청에 실패했습니다.';
}
