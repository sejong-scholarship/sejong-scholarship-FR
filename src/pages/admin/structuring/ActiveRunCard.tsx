import { useEffect, useState } from 'react';
import {
  type StructuringRun,
  structuringErrorMessage,
  useApproveStructuringRun,
  useCancelStructuringRun,
} from '../../../api/structuring';
import { WORKER_COMMAND } from '../collection/sources';
import { formatSeoul } from '../collection/format';
import {
  COUNT_LABEL,
  isBatchSubmitted,
  isWorkerSilent,
  PHASE_LABEL,
  REASON_LABEL,
  usd,
} from './format';
import { StatusBadge } from './StatusBadge';

function useNow(intervalMs = 5_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** 진행 중이거나 막 끝난 실행 하나의 상태 카드 */
export function ActiveRunCard({ run }: { run: StructuringRun }) {
  const now = useNow();
  const approve = useApproveStructuringRun();
  const cancel = useCancelStructuringRun();
  const [confirming, setConfirming] = useState(false);
  const est = run.estimate;
  const error = approve.isError
    ? structuringErrorMessage(approve.error)
    : cancel.isError
      ? structuringErrorMessage(cancel.error)
      : null;

  const expired =
    run.approveExpiresAt !== null && Date.parse(run.approveExpiresAt) <= now;
  const canApprove =
    run.status === 'awaiting_approval' && est?.allowed === true && !expired;
  let blockReason: string | null = null;
  if (run.status === 'awaiting_approval' && est && !canApprove) {
    if (expired)
      blockReason = '승인 가능 시간이 지났습니다. 취소하고 새로 요청하세요.';
    else if (est.targets === 0) blockReason = '구조화할 공고가 없습니다.';
    else if (est.worstCostUsd > est.limitUsd)
      blockReason = `최악 비용 ${usd(est.worstCostUsd)}이(가) 상한 ${usd(est.limitUsd)}을 넘습니다.`;
    else
      blockReason =
        '승인할 수 없는 상태입니다 (워커에 ANTHROPIC_API_KEY가 없을 수 있습니다). 로그를 확인하세요.';
  }

  const batchLocked = isBatchSubmitted(run);
  const cancellable =
    run.status === 'estimating' ||
    run.status === 'awaiting_approval' ||
    run.status === 'queued' ||
    run.status === 'running';
  const cancelDisabled =
    cancel.isPending ||
    batchLocked ||
    (run.status === 'running' && run.cancelRequested);

  const onApprove = () => {
    approve.mutate(run.id, { onSettled: () => setConfirming(false) });
  };

  return (
    <section
      aria-label="진행 중인 구조화 실행"
      className="mt-4 rounded border border-blue-200 bg-blue-50 p-4 text-sm"
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={run.status} />
        <span className="text-gray-700">
          요청 {formatSeoul(run.requestedAt)}
          {run.requestedBy && ` · ${run.requestedBy}`}
        </span>
        {est?.mock && (
          <span className="rounded bg-purple-100 px-2 py-0.5 text-xs text-purple-800">
            mock (실제 API 호출 안 함)
          </span>
        )}
      </div>

      {run.status === 'estimating' && (
        <>
          <p className="mt-2">
            워커가 예상 비용을 계산하는 중입니다 (API 호출 없음).
          </p>
          {isWorkerSilent(run, now) && (
            <p
              role="alert"
              className="mt-2 rounded border border-yellow-300 bg-yellow-50 p-2 text-yellow-900"
            >
              워커가 응답하지 않음 — 워커를 켜세요 (
              <code className="rounded bg-white px-1">{WORKER_COMMAND}</code>)
            </p>
          )}
        </>
      )}

      {(run.status === 'awaiting_approval' || run.status === 'queued') &&
        est && <EstimateTable run={run} />}

      {run.status === 'awaiting_approval' && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={!canApprove || approve.isPending}
            className="rounded bg-blue-700 px-4 py-1.5 text-white disabled:opacity-50"
          >
            승인하고 실행
          </button>
          {blockReason && <span className="text-red-700">{blockReason}</span>}
        </div>
      )}

      {run.status === 'queued' && (
        <p className="mt-2">
          승인됨 — 워커가 가져가 실행하기를 기다리는 중입니다.
        </p>
      )}

      {run.status === 'running' && <RunningInfo run={run} />}

      {isFinal(run) && <FinalResult run={run} />}

      {run.cancelRequested && run.status === 'running' && (
        <p className="mt-2 text-yellow-800">
          취소 요청됨 — 워커가 공고 사이에서 멈추고, 그때까지 처리분은
          저장됩니다.
        </p>
      )}
      {batchLocked && (
        <p className="mt-2 text-gray-700">
          배치를 제출한 뒤에는 취소할 수 없습니다. 결과가 나올 때까지
          기다립니다.
        </p>
      )}

      {cancellable && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => cancel.mutate(run.id)}
            disabled={cancelDisabled}
            className="rounded border border-red-300 bg-white px-3 py-1 text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            취소
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-red-700">
          {error}
        </p>
      )}

      {confirming && est && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="구조화 실행 승인"
          className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-sm rounded bg-white p-4 shadow">
            <h3 className="text-base font-semibold">구조화를 실행할까요?</h3>
            <p className="mt-2">
              대상 {est.targets}건, 최악 비용{' '}
              <strong data-testid="confirm-worst">
                {usd(est.worstCostUsd)}
              </strong>
              까지 청구될 수 있습니다. (예상 {usd(est.estCostUsd)})
            </p>
            {!est.mock && (
              <p className="mt-1 text-xs text-gray-600">
                실제 LLM API를 호출합니다.
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded border border-gray-300 px-3 py-1"
              >
                돌아가기
              </button>
              <button
                type="button"
                onClick={onApprove}
                disabled={approve.isPending}
                className="rounded bg-blue-700 px-3 py-1 text-white disabled:opacity-50"
              >
                실행
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function isFinal(run: StructuringRun) {
  return (
    run.status === 'succeeded' ||
    run.status === 'failed' ||
    run.status === 'cancelled'
  );
}

function EstimateTable({ run }: { run: StructuringRun }) {
  const est = run.estimate;
  if (!est) return null;
  const rows: [string, string][] = [
    [
      '대상',
      `${est.targets}건${est.excluded > 0 ? ` (입력 초과 ${est.excluded}건 제외)` : ''}`,
    ],
    ['방식', est.mode === 'batch' ? '배치 (50% 할인)' : '동기'],
    ['모델', est.model],
    ['예상 비용', usd(est.estCostUsd)],
    ['최악 비용', usd(est.worstCostUsd)],
    ['상한', usd(est.limitUsd)],
    ['mock', est.mock ? '예' : '아니오'],
  ];
  if (run.status === 'awaiting_approval')
    rows.push(['승인 만료', formatSeoul(run.approveExpiresAt)]);
  return (
    <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-gray-600">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function RunningInfo({ run }: { run: StructuringRun }) {
  const p = run.progress;
  const pct =
    p && p.total > 0
      ? Math.min(100, Math.round((p.processed / p.total) * 100))
      : 0;
  return (
    <div className="mt-2">
      <p>
        단계 {p ? (PHASE_LABEL[p.phase] ?? p.phase) : '시작 중'}
        {p && ` · 처리 ${p.processed} / ${p.total}`}
      </p>
      {p && (
        <div
          role="progressbar"
          aria-label="진행률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="mt-1 h-2 w-full rounded bg-white"
        >
          <div
            className="h-2 rounded bg-blue-600"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
      {p?.batchId && (
        <p className="mt-1 text-xs text-gray-600">배치 ID {p.batchId}</p>
      )}
    </div>
  );
}

export function FinalResult({ run }: { run: StructuringRun }) {
  const r = run.result;
  return (
    <div className="mt-2" aria-label="실행 결과">
      {run.error && <p className="text-red-800">{run.error}</p>}
      {r && (
        <>
          <ul className="flex flex-wrap gap-x-3">
            {Object.entries(r.counts).map(([k, n]) => (
              <li key={k}>
                {COUNT_LABEL[k] ?? k} {n}
              </li>
            ))}
          </ul>
          {Object.values(r.failedReasons).some((n) => n > 0) && (
            <p className="text-red-700">
              실패 사유:{' '}
              {Object.entries(r.failedReasons)
                .filter(([, n]) => n > 0)
                .map(([k, n]) => `${REASON_LABEL[k] ?? k} ${n}`)
                .join(', ')}
            </p>
          )}
          <p>
            비용 {usd(r.costUsd)}
            {r.mock && ' (mock)'}
            {r.cancelled && ' · 중간에 취소됨'}
          </p>
        </>
      )}
    </div>
  );
}
