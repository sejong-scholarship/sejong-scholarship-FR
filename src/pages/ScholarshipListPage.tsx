import { Link } from 'react-router';
import { EmptyState } from '../components/status';

// PRD-005 맞춤 공고 목록 (자리표시)
export function ScholarshipListPage() {
  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">맞춤 공고 목록</h1>
      <EmptyState
        title="아직 표시할 공고가 없습니다"
        description="프로필을 입력하면 지원 가능한 장학금을 마감순으로 보여 드립니다."
        action={
          <Link to="/profile" className="underline">
            프로필 입력하기
          </Link>
        }
      />
    </section>
  );
}
