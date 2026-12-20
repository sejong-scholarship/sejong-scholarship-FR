import {
  type CollectionRun,
  type CollectionSource,
  useCollectionRuns,
} from '../../../api/admin';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../../components/status';
import {
  COUNT_KEYS,
  COUNT_LABEL,
  formatDuration,
  formatSeoul,
  readResult,
  type RunResultView,
} from './format';
import { StatusBadge } from './StatusBadge';

/** 실행 기록 표 (PRD-003 §3-6). 실패한 실행은 강조한다. */
export function RunHistory({
  source,
  label,
  selectedId,
  onSelect,
}: {
  source: CollectionSource;
  label: string;
  /** 로그 패널에 보이는 실행 */
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const runs = useCollectionRuns(source);
  const headingId = `history-${source}`;

  let body;
  if (runs.isPending) body = <LoadingState label="실행 기록을 불러오는 중…" />;
  else if (runs.isError)
    body = (
      <ErrorState
        message={runs.error.message}
        onRetry={() => void runs.refetch()}
      />
    );
  else if (runs.data.length === 0)
    body = (
      <EmptyState
        title="아직 수집 기록이 없습니다"
        description="“지금 수집”을 누르거나 자동 실행을 켜면 여기에 기록됩니다."
      />
    );
  else
    body = (
      <RunTable runs={runs.data} selectedId={selectedId} onSelect={onSelect} />
    );

  return (
    <section aria-labelledby={headingId} className="mt-6">
      <h2 id={headingId} className="mb-2 text-lg font-semibold">
        실행 기록{' '}
        <span className="text-sm font-normal text-gray-500">— {label}</span>
      </h2>
      {body}
    </section>
  );
}

function RunTable({
  runs,
  selectedId,
  onSelect,
}: {
  runs: CollectionRun[];
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table
        aria-label="실행 기록"
        className="w-full min-w-[720px] text-left text-sm"
      >
        <thead className="border-b border-gray-300 text-gray-600">
          <tr>
            <th scope="col" className="py-2 pr-2 font-medium">
              요청 시각
            </th>
            <th scope="col" className="py-2 pr-2 font-medium">
              방식
            </th>
            <th scope="col" className="py-2 pr-2 font-medium">
              상태
            </th>
            <th scope="col" className="py-2 pr-2 font-medium">
              소요 시간
            </th>
            <th scope="col" className="py-2 pr-2 font-medium">
              결과
            </th>
            <th scope="col" className="py-2 pr-2 font-medium">
              첨부
            </th>
            <th scope="col" className="py-2 pr-2 font-medium">
              오류
            </th>
            <th scope="col" className="py-2 font-medium">
              로그
            </th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <RunRow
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
}

function RunRow({
  run,
  selected,
  onSelect,
}: {
  run: CollectionRun;
  selected: boolean;
  onSelect?: (id: string) => void;
}) {
  const result = readResult(run);
  const failed = run.status === 'failed';
  return (
    <tr
      data-status={run.status}
      className={`border-b border-gray-100 align-top ${failed ? 'bg-red-50' : ''}`}
    >
      <td className="py-2 pr-2 whitespace-nowrap">
        {formatSeoul(run.requestedAt)}
      </td>
      <td className="py-2 pr-2">
        {run.trigger === 'schedule' ? '자동' : '수동'}
        {run.requestedBy && (
          <span className="block text-xs text-gray-500">{run.requestedBy}</span>
        )}
      </td>
      <td className="py-2 pr-2">
        <StatusBadge status={run.status} />
        {run.stale && (
          <span className="block text-xs text-yellow-800">응답 없음</span>
        )}
      </td>
      <td className="py-2 pr-2 whitespace-nowrap">
        {formatDuration(run.startedAt, run.finishedAt)}
      </td>
      <td className="py-2 pr-2">
        <Counts result={result} />
      </td>
      <td className="py-2 pr-2 whitespace-nowrap">
        <Attachments run={run} result={result} />
      </td>
      <td className="py-2 pr-2">
        <Errors run={run} result={result} />
      </td>
      <td className="py-2 whitespace-nowrap">
        <button
          type="button"
          aria-pressed={selected}
          onClick={() => onSelect?.(run.id)}
          className={`rounded border px-2 py-0.5 text-xs ${selected ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 hover:bg-gray-100'}`}
        >
          {selected ? '보는 중' : '로그 보기'}
        </button>
      </td>
    </tr>
  );
}

function Counts({ result }: { result: RunResultView | null }) {
  if (!result) return <>—</>;
  return (
    <ul className="flex flex-wrap gap-x-2">
      {COUNT_KEYS.map((key) => {
        const n = result.counts[key] ?? 0;
        const strong = key === 'failed' && n > 0;
        return (
          <li
            key={key}
            className={strong ? 'font-semibold text-red-700' : undefined}
          >
            {COUNT_LABEL[key]} {n}
          </li>
        );
      })}
    </ul>
  );
}

function Attachments({
  run,
  result,
}: {
  run: CollectionRun;
  result: RunResultView | null;
}) {
  if (result?.attachmentsEnabled !== undefined) {
    return <>{result.attachmentsEnabled ? '적용' : '미적용'}</>;
  }
  return <>{run.options.attachments ? '요청함' : '—'}</>;
}

function Errors({
  run,
  result,
}: {
  run: CollectionRun;
  result: RunResultView | null;
}) {
  const items = result?.errors ?? [];
  const warnings = result?.warnings ?? [];
  if (!run.error && items.length === 0 && warnings.length === 0) return <>—</>;
  const count = items.length + (run.error ? 1 : 0);
  return (
    <details>
      <summary className="cursor-pointer text-red-700">
        {count > 0 ? '오류 보기' : '경고 보기'}
      </summary>
      <div className="mt-1 space-y-1 text-xs">
        {run.error && <p className="font-medium text-red-800">{run.error}</p>}
        {items.length > 0 && (
          <ul className="list-disc pl-4">
            {items.map((item, i) => (
              <li key={i} className="break-all">
                {item.sourceId && (
                  <span className="text-gray-500">[{item.sourceId}] </span>
                )}
                {item.error}
              </li>
            ))}
          </ul>
        )}
        {warnings.length > 0 && (
          <ul className="list-disc pl-4 text-yellow-800">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}
