import { useParams } from 'react-router';

// PRD-005 · 006 공고 상세 (자리표시)
export function ScholarshipDetailPage() {
  const { id } = useParams();
  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">공고 상세</h1>
      <p className="text-gray-500">공고 ID: {id}</p>
    </section>
  );
}
