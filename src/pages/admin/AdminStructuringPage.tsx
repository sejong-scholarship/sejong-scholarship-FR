import { useState } from 'react';
import { isStructuringActive, useStructuringRuns } from '../../api/structuring';
import { RunLogPanel } from '../../components/runlog/RunLogPanel';
import { ActiveRunCard } from './structuring/ActiveRunCard';
import { RunForm } from './structuring/RunForm';
import { RunHistory } from './structuring/RunHistory';
import { SummaryCard } from './structuring/SummaryCard';

// ADR-012 LLM 구조화 실행: 요청 → 워커 비용 계산 → 관리자 승인 → 워커 실행.
// 실제 일은 pipeline 워커가 한다.
export function AdminStructuringPage() {
  const runs = useStructuringRuns();
  const [picked, setPicked] = useState<string | null>(null);
  const items = runs.data?.items ?? [];
  const active = items.find(isStructuringActive);
  // 카드는 진행 중 실행, 없으면 방금 끝난 최신 실행
  const shown = active ?? items[0];
  const logRun = items.find((r) => r.id === picked) ?? shown;

  return (
    <section>
      <h1 className="mb-1 text-xl font-bold">구조화 실행</h1>
      <p className="mb-4 text-sm text-gray-600">
        예상 비용을 확인하고 승인하면 켜 둔 워커가 LLM 구조화를 실행합니다.
      </p>
      <SummaryCard />
      <RunForm hasActive={Boolean(active)} />
      {shown && <ActiveRunCard key={shown.id} run={shown} />}
      {logRun && (
        <RunLogPanel
          logsPath={`/admin/structuring-runs/${encodeURIComponent(logRun.id)}/logs`}
          title="구조화 로그"
        />
      )}
      <RunHistory selectedId={logRun?.id} onSelect={setPicked} />
    </section>
  );
}
