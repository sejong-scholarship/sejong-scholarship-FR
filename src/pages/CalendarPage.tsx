import { EmptyState } from '../components/status';

// PRD-007 마감 캘린더 (자리표시)
export function CalendarPage() {
  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">마감 캘린더</h1>
      <EmptyState
        title="표시할 마감 일정이 없습니다"
        description="지원 가능한 공고가 생기면 신청 마감일이 여기에 표시됩니다."
      />
    </section>
  );
}
