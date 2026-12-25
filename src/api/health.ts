import { useQuery } from '@tanstack/react-query';
import { getJson } from './client';
import type { components } from './schema';

export type HealthStatus = components['schemas']['HealthStatusDto'];

/** GET /health — DB가 내려가면 503과 함께 같은 모양의 본문을 준다. */
export function fetchHealth(signal?: AbortSignal) {
  return getJson<HealthStatus>('/health', { signal, okStatuses: [200, 503] });
}

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: ({ signal }) => fetchHealth(signal),
    refetchInterval: 30_000,
  });
}
