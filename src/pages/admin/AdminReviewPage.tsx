import { Link, useSearchParams } from 'react-router';
import {
  SOURCE_LABELS,
  STATUS_LABELS,
  useNoticeList,
  type NoticeFilters,
} from '../../api/adminNotices';
import { inputClass, subButtonClass } from '../../components/Field';
import { EmptyState, ErrorState, LoadingState } from '../../components/status';

// PRD-003 검수 목록
export function AdminReviewPage() {
  const [params, setParams] = useSearchParams();
  const filters: NoticeFilters = {
    status: params.get('status') ?? '',
    source: params.get('source') ?? '',
    q: params.get('q') ?? '',
    page: Math.max(1, Number(params.get('page')) || 1),
  };
  const query = useNoticeList(filters);
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };
  const data = query.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">검수 목록</h1>
      <div className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        <label>
          상태
          <select
            className={inputClass}
            value={filters.status}
            onChange={(e) => set('status', e.target.value)}
          >
            <option value="">전체</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          출처
          <select
            className={inputClass}
            value={filters.source}
            onChange={(e) => set('source', e.target.value)}
          >
            <option value="">전체</option>
            {Object.entries(SOURCE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          제목 검색
          <input
            type="search"
            className={inputClass}
            defaultValue={filters.q}
            onKeyDown={(e) => {
              if (e.key === 'Enter') set('q', e.currentTarget.value);
            }}
            onBlur={(e) =>
              e.currentTarget.value !== filters.q &&
              set('q', e.currentTarget.value)
            }
          />
        </label>
      </div>
      {query.isPending && <LoadingState />}
      {query.isError && (
        <ErrorState
          message="검수 목록을 불러오지 못했습니다."
          onRetry={() => void query.refetch()}
        />
      )}
      {data && data.items.length === 0 && (
        <EmptyState
          title="검수할 공고가 없습니다"
          description="조건에 맞는 공고가 없습니다."
        />
      )}
      {data && data.items.length > 0 && (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-1">제목</th>
                <th>출처</th>
                <th>상태</th>
                <th>갱신</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((n) => (
                <tr key={n.id} className="border-b">
                  <td className="py-1">
                    <Link to={`/admin/review/${n.id}`} className="underline">
                      {n.title}
                    </Link>
                    {n.needsReview && (
                      <span className="ml-1 text-xs text-orange-700">
                        검수 필요
                      </span>
                    )}
                  </td>
                  <td>{SOURCE_LABELS[n.source]}</td>
                  <td>{STATUS_LABELS[n.status]}</td>
                  <td>{new Date(n.updatedAt).toLocaleString('ko-KR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 flex items-center gap-3 text-sm">
            <button
              type="button"
              className={subButtonClass}
              disabled={filters.page <= 1}
              onClick={() => set('page', String(filters.page - 1))}
            >
              이전
            </button>
            <span>
              {filters.page} / {pages} (총 {data.total}건)
            </span>
            <button
              type="button"
              className={subButtonClass}
              disabled={filters.page >= pages}
              onClick={() => set('page', String(filters.page + 1))}
            >
              다음
            </button>
          </div>
        </>
      )}
    </section>
  );
}
