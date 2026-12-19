import { useEffect, useState } from 'react';
import { useAdminSession } from '../../admin/admin-session-context';
import { ApiError, apiRequest } from '../../api/client';

export type RunLogLevel = 'info' | 'warn' | 'error';
export type RunLogLine = {
  seq: number;
  at: string;
  level: RunLogLevel;
  message: string;
};
export type RunLogsResponse = {
  items: RunLogLine[];
  nextAfter: number | null;
  done: boolean;
};

export const LOG_POLL_MS = 2_000;
export const LOG_PAGE_SIZE = 1_000;

/**
 * 실행 로그를 `after`로 이어 받는다 (ADM-L1·S6). done이 올 때까지 2초마다 폴링.
 * 한 번에 가득(1000줄) 받았으면 기다리지 않고 바로 다음 쪽을 받는다.
 * logsPath마다 새로 시작하므로 호출하는 쪽에서 key로 컴포넌트를 갈아 끼운다.
 */
export function useRunLogs(logsPath: string) {
  const { accessToken: adminToken } = useAdminSession();
  const [lines, setLines] = useState<RunLogLine[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let after: number | null = null;
    const controller = new AbortController();

    const tick = async () => {
      try {
        const query = new URLSearchParams({ limit: String(LOG_PAGE_SIZE) });
        if (after !== null) query.set('after', String(after));
        const res = await apiRequest<RunLogsResponse>(
          'GET',
          `${logsPath}?${query}`,
          { adminToken, signal: controller.signal },
        );
        if (stopped) return;
        if (res.items.length > 0)
          setLines((prev) => {
            // StrictMode가 효과를 두 번 돌려도 같은 줄이 겹치지 않게 한다
            const last = prev.at(-1)?.seq ?? 0;
            const fresh = res.items.filter((l) => l.seq > last);
            return fresh.length > 0 ? prev.concat(fresh) : prev;
          });
        if (res.nextAfter !== null) after = res.nextAfter;
        setError(null);
        if (res.done) {
          setDone(true);
          return;
        }
        timer = setTimeout(
          () => void tick(),
          res.items.length >= LOG_PAGE_SIZE ? 0 : LOG_POLL_MS,
        );
      } catch (err) {
        if (stopped) return;
        setError(
          err instanceof Error ? err.message : '로그를 받지 못했습니다.',
        );
        // 없는 실행이면 다시 시도해도 소용없다
        if (err instanceof ApiError && err.status === 404) return;
        timer = setTimeout(() => void tick(), LOG_POLL_MS);
      }
    };
    void tick();

    return () => {
      stopped = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [logsPath, adminToken]);

  return { lines, done, error };
}
