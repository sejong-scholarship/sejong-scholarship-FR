import { EmptyState } from '../../components/status';

// PRD-003 검수 목록 (자리표시)
export function AdminReviewPage() {
  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">검수 목록</h1>
      <EmptyState
        title="검수할 공고가 없습니다"
        description="재처리 대기열이 비어 있습니다."
      />
    </section>
  );
}
