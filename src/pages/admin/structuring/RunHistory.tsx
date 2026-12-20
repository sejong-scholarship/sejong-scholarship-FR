import {
  type StructuringRun,
  useStructuringRuns,
} from '../../../api/structuring';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../../components/status';
import { formatSeoul } from '../collection/format';
import { SOURCE_LABEL, usd } from './format';
import { StatusBadge } from './StatusBadge';

/** ADM-S2: 지난 실행 표 */
export function RunHistory({
  selectedId,
  onSelect,
}: {
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const runs = useStructuringRuns();
  let body;
  if (runs.isPending) body = <LoadingState label="실행 기록을 불러오는 중…" />;
  else if (runs.isError)
    body = (
      <ErrorState
        message={runs.error.message}
        onRetry={() => void runs.refetch()}
      />
    );
  else if (runs.data.items.length === 0)
    body = (
      <EmptyState
        title="아직 구조화 기록이 없습니다"
        description="“예상 비용 계산”으로 첫 실행을 요청하세요."
      />
    );
  else
    body = (
      <div className="overflow-x-auto">
        <table
          aria-label="구조화 실행 기록"
          className="w-full min-w-[640px] text-left text-sm"
        >
          <thead className="border-b border-gray-300 text-gray-600">
            <tr>
              {[
                '요청 시각',
                '상태',
                '조건',
                '대상',
                '비용',
                '오류',
                '로그',
              ].map((h) => (
                <th key={h} scope="col" className="py-2 pr-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {runs.data.items.map((run) => (
              <Row
                key={run.id}
                run={run}
                selected={run.id === selectedId}
                onSelect={onSelect}
              />
            ))}
          </tbody>
        </table>
      </div>
    );
  return (
    <section aria-labelledby="structuring-history" className="mt-6">
      <h2 id="structuring-history" className="mb-2 text-lg font-semibold">
        지난 실행
      </h2>
      {body}
    </section>
  );
}

function Row({
  run,
  selected,
  onSelect,
}: {
  run: StructuringRun;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const o = run.options;
  return (
    <tr
      data-status={run.status}
      className={`border-b border-gray-100 align-top ${run.status === 'failed' ? 'bg-red-50' : ''}`}
    >
      <td className="py-2 pr-2 whitespace-nowrap">
        {formatSeoul(run.requestedAt)}
      </td>
      <td className="py-2 pr-2">
        <StatusBadge status={run.status} />
      </td>
      <td className="py-2 pr-2">
        {o.source ? (SOURCE_LABEL[o.source] ?? o.source) : '전체'} · {o.limit}건
        {o.batch && ' · 배치'}
        {o.retryFailed && ' · 실패 포함'}
      </td>
      <td className="py-2 pr-2">{run.estimate?.targets ?? '—'}</td>
      <td className="py-2 pr-2 whitespace-nowrap">
        {run.result ? usd(run.result.costUsd) : '—'}
        {(run.result?.mock ?? run.estimate?.mock) && ' (mock)'}
      </td>
      <td className="py-2 pr-2 text-red-700">{run.error ?? '—'}</td>
      <td className="py-2 whitespace-nowrap">
        <button
          type="button"
          aria-pressed={selected}
          onClick={() => onSelect(run.id)}
          className={`rounded border px-2 py-0.5 text-xs ${selected ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 hover:bg-gray-100'}`}
        >
          {selected ? '보는 중' : '로그 보기'}
        </button>
      </td>
    </tr>
  );
}
