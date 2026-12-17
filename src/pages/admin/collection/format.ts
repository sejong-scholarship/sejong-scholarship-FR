import type { CollectionRun, CollectionRunStatus } from '../../../api/admin';

// 수집 화면 표시용 변환. 서버 시각(UTC)은 Asia/Seoul로 보여준다 (00-common.md).

const seoul = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** "2026-12-17 07:00" (Asia/Seoul) */
export function formatSeoul(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const parts = Object.fromEntries(
    seoul.formatToParts(date).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
}

/** 시작~종료(없으면 지금) 사이. "2분 12초", "42초", "1시간 3분" */
export function formatDuration(
  startIso: string | null,
  endIso: string | null,
  now: number = Date.now(),
): string {
  if (!startIso) return '—';
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : now;
  if (Number.isNaN(start) || Number.isNaN(end)) return '—';
  const total = Math.max(0, Math.round((end - start) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}시간 ${m}분`;
  if (m > 0) return `${m}분 ${s}초`;
  return `${s}초`;
}

export const STATUS_LABEL: Record<CollectionRunStatus, string> = {
  queued: '대기 중',
  running: '실행 중',
  succeeded: '성공',
  failed: '실패',
  cancelled: '취소됨',
};

export const STATUS_BADGE_CLASS: Record<CollectionRunStatus, string> = {
  queued: 'bg-gray-100 text-gray-800',
  running: 'bg-blue-100 text-blue-800',
  succeeded: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  cancelled: 'bg-yellow-100 text-yellow-800',
};

const PHASE_LABEL: Record<string, string> = {
  listing: '목록 확인',
  fetching: '본문 받기',
  saving: '저장',
};

export type RunProgress = {
  phase?: string;
  listed?: number;
  processed?: number;
  total?: number;
  current?: string;
};

const num = (v: unknown) => (typeof v === 'number' ? v : undefined);
const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

/** progress는 워커가 쓰는 자유 JSON이라 아는 필드만 골라 읽는다. */
export function readProgress(run: CollectionRun): RunProgress | null {
  const p = run.progress;
  if (!p) return null;
  return {
    phase: str(p.phase),
    listed: num(p.listed),
    processed: num(p.processed),
    total: num(p.total),
    current: str(p.current),
  };
}

export function phaseLabel(phase: string | undefined): string | undefined {
  if (!phase) return undefined;
  return PHASE_LABEL[phase] ?? phase;
}

export const COUNT_KEYS = [
  'new',
  'changed',
  'unchanged',
  'skipped',
  'failed',
] as const;
export type CountKey = (typeof COUNT_KEYS)[number];

export const COUNT_LABEL: Record<CountKey, string> = {
  new: '새 글',
  changed: '변경',
  unchanged: '그대로',
  skipped: '건너뜀',
  failed: '실패',
};

export type RunErrorItem = { sourceId?: string; url?: string; error: string };

export type RunResultView = {
  counts: Partial<Record<CountKey, number>>;
  errors: RunErrorItem[];
  warnings: string[];
  attachmentsEnabled?: boolean;
};

/** result는 pipeline RunResult(snake_case JSON). 아는 필드만 읽는다. */
export function readResult(run: CollectionRun): RunResultView | null {
  const r = run.result;
  if (!r) return null;
  const rawCounts =
    r.counts && typeof r.counts === 'object'
      ? (r.counts as Record<string, unknown>)
      : {};
  const counts: Partial<Record<CountKey, number>> = {};
  for (const key of COUNT_KEYS) {
    const v = num(rawCounts[key]);
    if (v !== undefined) counts[key] = v;
  }
  const errors: RunErrorItem[] = Array.isArray(r.errors)
    ? r.errors.map((e: unknown) => {
        if (typeof e === 'string') return { error: e };
        const o = (e ?? {}) as Record<string, unknown>;
        return {
          sourceId: str(o.source_id),
          url: str(o.url),
          error: str(o.error) ?? JSON.stringify(e),
        };
      })
    : [];
  const warnings = Array.isArray(r.warnings)
    ? r.warnings.filter((w: unknown): w is string => typeof w === 'string')
    : [];
  const attachmentsEnabled =
    typeof r.attachments_enabled === 'boolean'
      ? r.attachments_enabled
      : undefined;
  return { counts, errors, warnings, attachmentsEnabled };
}
