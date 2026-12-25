import { useState } from 'react';
import {
  type CollectionSource,
  isActive,
  useCollectionRuns,
} from '../../api/admin';
import { RunLogPanel } from '../../components/runlog/RunLogPanel';
import { COLLECTION_SOURCES } from './collection/sources';
import { RunHistory } from './collection/RunHistory';
import { ScheduleCard } from './collection/ScheduleCard';
import { SourceCard } from './collection/SourceCard';

// PRD-003 §3-5·6 수집 실행·기록 (ADR-010). 실제 수집은 pipeline 워커가 한다.
export function AdminCollectionPage() {
  return (
    <section>
      <h1 className="mb-1 text-xl font-bold">수집 실행</h1>
      <p className="mb-4 text-sm text-gray-600">
        요청은 대기열에 들어가고, 켜 둔 수집기(워커)가 가져가 실행합니다.
      </p>
      {COLLECTION_SOURCES.map(({ source, label, board }) => (
        <SourceBlock key={source} source={source} label={label} board={board} />
      ))}
    </section>
  );
}

function SourceBlock({
  source,
  label,
  board,
}: {
  source: CollectionSource;
  label: string;
  board: boolean;
}) {
  const runs = useCollectionRuns(source);
  const [picked, setPicked] = useState<string | null>(null);
  const list = runs.data ?? [];
  // 직접 고른 실행이 우선, 없으면 진행 중인 실행을 자동으로 보여준다
  const selected =
    list.find((r) => r.id === picked) ?? list.find(isActive) ?? null;

  return (
    <div>
      <SourceCard source={source} label={label} board={board} />
      {selected && (
        <RunLogPanel
          logsPath={`/admin/collection-runs/${encodeURIComponent(selected.id)}/logs`}
          title={`실행 로그 — ${label}`}
        />
      )}
      <RunHistory
        source={source}
        label={label}
        selectedId={selected?.id}
        onSelect={setPicked}
      />
      <ScheduleCard source={source} label={label} board={board} />
    </div>
  );
}
