import { type CollectionRun, useCancelCollectionRun } from '../../../api/admin';
import {
  formatDuration,
  formatSeoul,
  phaseLabel,
  readProgress,
} from './format';
import { WORKER_COMMAND } from './sources';
import { StatusBadge } from './StatusBadge';

/** 대기·실행 중인 실행의 진행 상황과 취소 버튼 */
export function ActiveRunPanel({ run }: { run: CollectionRun }) {
  const cancel = useCancelCollectionRun();
  const progress = readProgress(run);
  const who =
    run.trigger === 'schedule'
      ? '자동'
      : `수동${run.requestedBy ? ` · ${run.requestedBy}` : ''}`;

  return (
    <div className="mt-4 space-y-2">
      <div
        role="status"
        aria-label="진행 상황"
        className="rounded border border-blue-200 bg-blue-50 p-3 text-sm"
      >
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={run.status} />
          <span>{who}</span>
          <span className="text-gray-600">
            요청 {formatSeoul(run.requestedAt)}
          </span>
          {run.startedAt && (
            <span className="text-gray-600">
              경과 {formatDuration(run.startedAt, null)}
            </span>
          )}
        </div>
        {run.status === 'queued' && !run.cancelRequested && (
          <p className="mt-2 text-gray-700">
            수집기(워커)가 이 요청을 가져가기를 기다리는 중입니다.
          </p>
        )}
        {progress && (
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {progress.phase && <span>단계 {phaseLabel(progress.phase)}</span>}
            <span>목록 {progress.listed ?? 0}</span>
            <span>
              처리 {progress.processed ?? 0}
              {progress.total !== undefined && ` / ${progress.total}`}
            </span>
          </p>
        )}
        {progress?.current && (
          <p className="mt-1 truncate text-gray-700" title={progress.current}>
            현재: {progress.current}
          </p>
        )}
        {run.cancelRequested && (
          <p className="mt-2 text-yellow-800">
            취소 요청됨 — 수집기가 다음 요청 사이에서 멈춥니다.
          </p>
        )}
        <div className="mt-3">
          <button
            type="button"
            onClick={() => cancel.mutate(run)}
            disabled={run.cancelRequested || cancel.isPending}
            className="rounded border border-red-300 bg-white px-3 py-1 text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            취소
          </button>
          {cancel.isError && (
            <span role="alert" className="ml-2 text-red-700">
              {cancel.error.message}
            </span>
          )}
        </div>
      </div>

      {run.stale && (
        <div
          role="alert"
          className="rounded border border-yellow-300 bg-yellow-50 p-3 text-sm"
        >
          <p className="font-medium text-yellow-900">
            수집기(워커)가 응답하지 않습니다 — 워커가 켜져 있는지 확인하세요.
          </p>
          <p className="mt-1 text-yellow-900">
            pipeline 레포에서 워커를 켭니다:{' '}
            <code className="rounded bg-white px-1">{WORKER_COMMAND}</code>
          </p>
        </div>
      )}
    </div>
  );
}
