import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  APPLY_ROUTE_LABELS,
  CATEGORY_LABELS,
  formatDate,
  useAllScholarships,
  type ScholarshipSummary,
  useScholarships,
  type ScholarshipFilters,
} from '../api/scholarships';
import { inputClass, subButtonClass } from '../components/Field';
import { DUPLICATE_SHORT } from '../components/duplicate-view';
import { buildEntries } from '../calendar/model';
import { IcsExport } from '../calendar/IcsExport';
import { DeadlineBadge } from '../components/DeadlineBadge';
import { JudgmentBadge } from '../components/JudgmentBadge';
import { useComposedJudgments } from '../matching/hooks';
import { useNow } from '../time/useNow';
import type { ComposedSummary, FinalResult } from '../matching/compose';
import {
  isJudgmentFilter,
  JUDGMENT_FILTERS,
  type JudgmentFilter,
} from '../matching/judgment-filter';
import { EmptyState, ErrorState, LoadingState } from '../components/status';

const PAGE_SIZE = 20;

// PRD-005 공고 목록 + 맞춤 판정 배지·필터
export function ScholarshipListPage() {
  const [params, setParams] = useSearchParams();
  const filters: ScholarshipFilters = {
    category: params.get('category') ?? '',
    applyRoute: params.get('applyRoute') ?? '',
    deadline: params.get('deadline') === 'all' ? 'all' : 'open',
    sort: params.get('sort') === 'recent' ? 'recent' : 'deadline',
    page: Math.max(1, Number(params.get('page')) || 1),
  };
  const judgments = useComposedJudgments();
  const judgmentParam = params.get('judgment');
  const judgmentFilter: JudgmentFilter = isJudgmentFilter(judgmentParam)
    ? judgmentParam
    : 'default';
  const personalized = judgments.status === 'ready';

  // 판정이 있으면 공고 전체를 받아 판정 필터·페이지 나눔을 브라우저에서 한다.
  const withoutPage = {
    category: filters.category,
    applyRoute: filters.applyRoute,
    deadline: filters.deadline,
    sort: filters.sort,
  };
  const pagedQuery = useScholarships(
    filters,
    judgments.status !== 'ready' && judgments.status !== 'loading',
  );
  const allQuery = useAllScholarships(withoutPage, personalized);
  const query = personalized ? allQuery : pagedQuery;
  const judgmentMap = judgments.status === 'ready' ? judgments.data : null;
  const visible = useMemo(() => {
    if (!allQuery.data || !judgmentMap) return null;
    const pass: readonly FinalResult[] = JUDGMENT_FILTERS[judgmentFilter].pass;
    return allQuery.data.filter((s) => {
      const j = judgmentMap.get(s.id);
      return !j || pass.includes(j.result);
    });
  }, [allQuery.data, judgmentMap, judgmentFilter]);

  const now = useNow();
  // .ics 내보내기 후보: 판정 필터를 거친 공고 전체 (판정이 없으면 지금 페이지 공고)
  const exportEntries = useMemo(
    () =>
      buildEntries(visible ?? pagedQuery.data?.items ?? [], judgmentMap, now),
    [visible, pagedQuery.data, judgmentMap, now],
  );

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const total = visible ? visible.length : (pagedQuery.data?.total ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const items: ScholarshipSummary[] | undefined = visible
    ? visible.slice((filters.page - 1) * PAGE_SIZE, filters.page * PAGE_SIZE)
    : pagedQuery.data?.items;
  const waiting =
    judgments.status === 'loading' ||
    (personalized ? allQuery.isPending : pagedQuery.isPending);

  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">공고 목록</h1>
      {(judgments.status === 'anonymous' ||
        judgments.status === 'unverified' ||
        judgments.status === 'no-profile') && (
        <p
          role="note"
          className="mb-4 rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900"
        >
          {judgments.status === 'unverified' ? (
            <>
              <Link to="/verify-student" className="underline">
                재학생 인증
              </Link>{' '}
              후 맞춤 판정을 볼 수 있습니다.
            </>
          ) : judgments.status === 'anonymous' ? (
            <>
              <Link to="/login" className="underline">
                로그인하고
              </Link>
              프로필을 입력하면 맞춤 판정을 볼 수 있습니다.
            </>
          ) : (
            <>
              <Link to="/profile" className="underline">
                프로필을 입력
              </Link>
              하면 맞춤 판정(지원 가능 · 확인 필요 · 지원 불가)을 볼 수
              있습니다.
            </>
          )}
        </p>
      )}
      {judgments.status === 'error' && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          맞춤 판정을 불러오지 못했습니다.{' '}
          <button type="button" className="underline" onClick={judgments.retry}>
            다시 시도
          </button>
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        {personalized && (
          <label>
            맞춤 판정
            <select
              className={inputClass}
              value={judgmentFilter}
              onChange={(e) =>
                set(
                  'judgment',
                  e.target.value === 'default' ? '' : e.target.value,
                )
              }
            >
              {Object.entries(JUDGMENT_FILTERS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
        )}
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

      {!waiting && <IcsExport entries={exportEntries} />}
      {waiting && <LoadingState />}
      {query.isError && (
        <ErrorState
          message="공고를 불러오지 못했습니다."
          onRetry={() => void query.refetch()}
        />
      )}
      {items && items.length === 0 && !personalized && (
        <EmptyState
          title="아직 게시된 공고가 없습니다"
          description="조건을 바꾸거나 나중에 다시 확인해 주세요."
        />
      )}
      {items && items.length === 0 && personalized && (
        <EmptyState
          title={
            judgmentFilter === 'default' || judgmentFilter === 'eligible'
              ? '지원 가능한 공고가 없습니다'
              : '조건에 맞는 공고가 없습니다'
          }
          description="확인 필요 공고에서 직접 확인할 조건을 살펴보거나 필터를 바꿔 보세요."
          action={
            judgmentFilter !== 'check_needed' && (
              <button
                type="button"
                className={subButtonClass}
                onClick={() => set('judgment', 'check_needed')}
              >
                확인 필요 공고 보기
              </button>
            )
          }
        />
      )}
      {items && items.length > 0 && (
        <>
          <ul className="space-y-2">
            {items.map((s) => (
              <li key={s.id} className="rounded border border-gray-200 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/scholarships/${s.id}`}
                    className="font-medium underline"
                  >
                    {s.name}
                  </Link>
                  <Badge j={judgmentMap?.get(s.id)} />
                </div>
                <p className="text-sm text-gray-600">
                  {s.organization ?? '기관 미상'}
                  {s.category && ` · ${CATEGORY_LABELS[s.category]}`}
                  {s.applyRoute && ` · ${APPLY_ROUTE_LABELS[s.applyRoute]}`}
                </p>
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span>
                    마감 {formatDate(s.deadline)}
                    {s.amountSummary && ` · ${s.amountSummary}`}
                  </span>
                  <DeadlineBadge deadline={s.deadline} />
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
              {filters.page} / {pages} (총 {total}건)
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

function Badge({ j }: { j: ComposedSummary | undefined }) {
  if (!j) return null;
  const dup = DUPLICATE_SHORT[j.duplicate.result];
  const existing = j.duplicate.affectsExistingCount;
  return (
    <>
      <JudgmentBadge result={j.result} closed={j.deadlinePassed} />
      {dup && (
        <span
          className="inline-block rounded border border-yellow-400 px-2 py-0.5 text-xs text-yellow-900"
          title="중복수혜 판정 (자세한 내용은 공고 상세)"
        >
          <span aria-hidden="true">▼ </span>
          {dup}
        </span>
      )}
      {existing > 0 && (
        <span
          className="inline-block rounded border border-orange-400 px-2 py-0.5 text-xs text-orange-900"
          title="이 장학금을 받으면 이미 받는 장학금이 취소·감액될 수 있습니다"
        >
          <span aria-hidden="true">⚠ </span>
          기존 장학금 영향 {existing}건
        </span>
      )}
    </>
  );
}
