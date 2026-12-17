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
      {COLLECTION_SOURCES.map(({ source, label }) => (
        <div key={source}>
          <SourceCard source={source} label={label} />
          <RunHistory source={source} label={label} />
          <ScheduleCard source={source} label={label} />
        </div>
      ))}
    </section>
  );
}
