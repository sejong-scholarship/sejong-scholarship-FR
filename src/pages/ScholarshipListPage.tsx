import { Link, useSearchParams } from 'react-router';
import {
  APPLY_ROUTE_LABELS,
  CATEGORY_LABELS,
  formatDate,
  useScholarships,
  type ScholarshipFilters,
} from '../api/scholarships';
import { inputClass, subButtonClass } from '../components/Field';
import { EmptyState, ErrorState, LoadingState } from '../components/status';

// PRD-005 공고 목록. 판정(지원 가능 등)은 3주차라 지금은 공고 정보만 보여준다.
export function ScholarshipListPage() {
  const [params, setParams] = useSearchParams();
  const filters: ScholarshipFilters = {
    category: params.get('category') ?? '',
    applyRoute: params.get('applyRoute') ?? '',
    deadline: params.get('deadline') === 'all' ? 'all' : 'open',
    sort: params.get('sort') === 'recent' ? 'recent' : 'deadline',
    page: Math.max(1, Number(params.get('page')) || 1),
  };
  const query = useScholarships(filters);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const data = query.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">공고 목록</h1>
      <div className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        <label>
          구분
          <select
            className={inputClass}
            value={filters.category}
            onChange={(e) => set('category', e.target.value)}
          >
            <option value="">전체</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          신청 경로
          <select
            className={inputClass}
            value={filters.applyRoute}
            onChange={(e) => set('applyRoute', e.target.value)}
          >
            <option value="">전체</option>
            {Object.entries(APPLY_ROUTE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          정렬
          <select
            className={inputClass}
            value={filters.sort}
            onChange={(e) =>
              set('sort', e.target.value === 'recent' ? 'recent' : '')
            }
          >
            <option value="deadline">마감 임박순</option>
            <option value="recent">최신 게시순</option>
          </select>
        </label>
        <label className="pb-1">
          <input
            type="checkbox"
            checked={filters.deadline === 'all'}
            onChange={(e) => set('deadline', e.target.checked ? 'all' : '')}
          />{' '}
          마감된 공고 포함
        </label>
      </div>

      {query.isPending && <LoadingState />}
      {query.isError && (
        <ErrorState
          message="공고를 불러오지 못했습니다."
          onRetry={() => void query.refetch()}
        />
      )}
      {data && data.items.length === 0 && (
        <EmptyState
          title="아직 게시된 공고가 없습니다"
          description="조건을 바꾸거나 나중에 다시 확인해 주세요."
        />
      )}
      {data && data.items.length > 0 && (
        <>
          <ul className="space-y-2">
            {data.items.map((s) => (
              <li key={s.id} className="rounded border border-gray-200 p-3">
                <Link
                  to={`/scholarships/${s.id}`}
                  className="font-medium underline"
                >
                  {s.name}
                </Link>
                <p className="text-sm text-gray-600">
                  {s.organization ?? '기관 미상'}
                  {s.category && ` · ${CATEGORY_LABELS[s.category]}`}
                  {s.applyRoute && ` · ${APPLY_ROUTE_LABELS[s.applyRoute]}`}
                </p>
                <p className="text-sm">
                  마감 {formatDate(s.deadline)}
                  {s.amountSummary && ` · ${s.amountSummary}`}
                </p>
              </li>
            ))}
          </ul>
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
