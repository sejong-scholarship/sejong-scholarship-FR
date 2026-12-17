import { Link, useParams } from 'react-router';
import {
  APPLY_ROUTE_LABELS,
  CATEGORY_LABELS,
  formatDate,
  useScholarship,
} from '../api/scholarships';
import { ApiError } from '../api/client';
import { EmptyState, ErrorState, LoadingState } from '../components/status';

// PRD-005 공고 상세. 조건·근거 문장·판정은 3주차에 붙인다.
export function ScholarshipDetailPage() {
  const { id } = useParams();
  const query = useScholarship(id);

  let body;
  if (query.isPending) body = <LoadingState />;
  else if (query.error instanceof ApiError && query.error.status === 404)
    body = (
      <EmptyState
        title="공고를 찾을 수 없습니다"
        description="삭제되었거나 게시되지 않은 공고입니다."
        action={
          <Link to="/" className="underline">
            목록으로
          </Link>
        }
      />
    );
  else if (query.isError)
    body = (
      <ErrorState
        message="공고를 불러오지 못했습니다."
        onRetry={() => void query.refetch()}
      />
    );
  else {
    const s = query.data;
    body = (
      <article className="space-y-3">
        <h2 className="text-lg font-semibold">{s.name}</h2>
        <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
          <dt className="text-gray-500">기관</dt>
          <dd>{s.organization ?? '-'}</dd>
          <dt className="text-gray-500">구분</dt>
          <dd>{s.category ? CATEGORY_LABELS[s.category] : '-'}</dd>
          <dt className="text-gray-500">신청 경로</dt>
          <dd>{s.applyRoute ? APPLY_ROUTE_LABELS[s.applyRoute] : '-'}</dd>
          <dt className="text-gray-500">마감</dt>
          <dd>{formatDate(s.deadline)}</dd>
          <dt className="text-gray-500">금액</dt>
          <dd>{s.amountSummary ?? '-'}</dd>
          <dt className="text-gray-500">게시일</dt>
          <dd>{s.postedAt ? formatDate(s.postedAt) : '-'}</dd>
        </dl>
        {s.url && (
          <a
            href={s.url}
            target="_blank"
            rel="noreferrer noopener"
            className="underline"
          >
            원문 보기
          </a>
        )}
        <div>
          <h3 className="font-medium">공고 본문</h3>
          <p className="whitespace-pre-wrap text-sm">{s.bodyText}</p>
        </div>
        {s.attachments.length > 0 && (
          <div>
            <h3 className="font-medium">첨부파일</h3>
            <ul className="list-disc pl-5 text-sm">
              {s.attachments.map((a) => (
                <li key={a.name}>
                  {a.name} ({a.kind})
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="rounded bg-gray-100 p-2 text-sm text-gray-600">
          지원 가능 여부 판정과 조건·근거는 곧 추가됩니다.
        </p>
      </article>
    );
  }

  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">공고 상세</h1>
      {body}
    </section>
  );
}
