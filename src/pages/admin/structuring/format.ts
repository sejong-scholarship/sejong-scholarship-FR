import type {
  StructuringRun,
  StructuringRunStatus,
} from '../../../api/structuring';

export const STATUS_LABEL: Record<StructuringRunStatus, string> = {
  estimating: '비용 계산 중',
  awaiting_approval: '승인 대기',
  queued: '실행 대기',
  running: '실행 중',
  succeeded: '성공',
  failed: '실패',
  cancelled: '취소됨',
};

export const STATUS_CLASS: Record<StructuringRunStatus, string> = {
  estimating: 'bg-gray-100 text-gray-800',
  awaiting_approval: 'bg-yellow-100 text-yellow-800',
  queued: 'bg-gray-100 text-gray-800',
  running: 'bg-blue-100 text-blue-800',
  succeeded: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  cancelled: 'bg-yellow-100 text-yellow-800',
};

export const SOURCE_LABEL: Record<string, string> = {
  sejong_board: '세종대 게시판',
  kosaf_api: '한국장학재단',
  manual: '수동',
};

export const PHASE_LABEL: Record<string, string> = {
  estimating: '비용 계산',
  submitting: '배치 제출',
  waiting_batch: '배치 결과 대기',
  structuring: '구조화',
  saving: '저장',
};

export const COUNT_LABEL: Record<string, string> = {
  published: '게시',
  hidden: '숨김',
  failed: '실패',
  skipped_admin: '관리자 수정 건너뜀',
  skipped_changed: '변경 건너뜀',
  missing: '없음',
  structured: '구조화(mock)',
};

export const REASON_LABEL: Record<string, string> = {
  invalid_output: '형식 오류',
  truncated: '출력 잘림',
  refusal: '거부',
};

/** $0.2683 형식 */
export function usd(n: number | null | undefined): string {
  return n === null || n === undefined ? '—' : `$${n.toFixed(4)}`;
}

export const WORKER_SILENT_MS = 30_000;

/** estimating인데 30초 넘게 워커 신호(heartbeat)가 없다. heartbeat가 없으면 요청 시각 기준. */
export function isWorkerSilent(run: StructuringRun, now: number): boolean {
  if (run.status !== 'estimating') return false;
  const base = Date.parse(run.heartbeatAt ?? run.requestedAt);
  return !Number.isNaN(base) && now - base > WORKER_SILENT_MS;
}

/** 배치를 이미 제출해 취소할 수 없는 상태 */
export function isBatchSubmitted(run: StructuringRun): boolean {
  return (
    run.status === 'running' &&
    run.options.batch &&
    (run.progress?.phase === 'waiting_batch' || Boolean(run.progress?.batchId))
  );
}
