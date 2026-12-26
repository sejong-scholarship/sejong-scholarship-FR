import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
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
import arrowIcon from '../assets/icons/arrow-16-red.svg';
import chevronSmall from '../assets/icons/chevron-18-gray.svg';
import chevronLarge from '../assets/icons/chevron-20-gray.svg';
import filterIcon from '../assets/icons/filter-16.svg';
import infoIcon from '../assets/icons/info-18.svg';
import { useAuth } from '../auth/AuthContext';
import { hasSessionFlag } from '../auth/session';
import {
  buttonClass,
  linkButtonClass,
  subButtonClass,
} from '../components/Field';
import { PageContent, PageHero } from '../components/Page';
import { Select } from '../components/Select';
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

  const auth = useAuth();
  // 판정이 올 재학생이면 불러오는 동안에도 판정 화면 배너를 써서 크게 바뀌지 않게 한다.
  const summaryHero =
    personalized ||
    (judgments.status === 'loading' &&
      (auth.status === 'loading'
        ? hasSessionFlag()
        : !!auth.user?.studentVerification));
  const counts =
    allQuery.data && judgmentMap
      ? countResults(allQuery.data, judgmentMap)
      : null;

  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const filterTitleRef = useRef<HTMLHeadingElement>(null);
  const wasOpen = useRef(false);
  // 모바일에서 누른 버튼이 사라지므로 초점을 옮긴다
  useEffect(() => {
    if (filtersOpen) filterTitleRef.current?.focus();
    else if (wasOpen.current) filterButtonRef.current?.focus();
    wasOpen.current = filtersOpen;
  }, [filtersOpen]);
  const id = useId();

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

  const start =
    judgments.status === 'anonymous'
      ? '/login'
      : judgments.status === 'unverified'
        ? '/verify-student'
        : judgments.status === 'no-profile'
          ? '/profile'
          : null;
  // 모바일에서 펼쳤을 때만 보이는 항목
  const folded = filtersOpen ? 'flex' : 'hidden md:flex';

  return (
    <>
      {summaryHero ? (
        <PageHero title="공고 목록">
          <p className="hidden text-[16px] text-hero-sub md:block">
            내 프로필로 판정한 결과예요.
          </p>
          <Stats counts={counts} />
        </PageHero>
      ) : (
        <PageHero
          display
          title={
            <>
              {'내가 받을 수 있는 장학금을 '}
              <br />
              근거와 함께 확인하세요
            </>
          }
          description="세종대 교내외 장학 공고를 모아 지원 가능 여부와 중복수혜를 알려드려요."
        >
          {start && (
            <Link
              to={start}
              className="inline-flex items-center gap-2.5 rounded border border-white bg-white px-5 py-[13px] text-[14px] font-bold text-brand hover:bg-brand-soft"
            >
              내 조건으로 보기
              <img src={arrowIcon} alt="" />
            </Link>
          )}
        </PageHero>
      )}
      <PageContent className="flex flex-col gap-4 md:gap-5">
        <div className="flex flex-wrap gap-3 border-b border-line pb-4 md:items-end md:gap-4">
          <button
            ref={filterButtonRef}
            type="button"
            aria-expanded={filtersOpen}
            className={`h-12 w-[104px] shrink-0 items-center justify-center gap-2 rounded border border-line text-[14px] font-bold md:hidden ${filtersOpen ? 'hidden' : 'flex'}`}
            onClick={() => setFiltersOpen(true)}
          >
            <img src={filterIcon} alt="" />
            필터
          </button>
          {filtersOpen && (
            <h2
              ref={filterTitleRef}
              tabIndex={-1}
              className="mb-2 w-full text-[20px] font-bold md:hidden"
            >
              공고 필터
            </h2>
          )}
          {personalized && (
            <FilterSelect
              id={`${id}-judgment`}
              label="맞춤 판정"
              className={`${folded} w-full md:min-w-[180px] md:flex-[1.2]`}
              value={judgmentFilter}
              onChange={(v) => set('judgment', v === 'default' ? '' : v)}
            >
              {Object.entries(JUDGMENT_FILTERS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </FilterSelect>
          )}
          <FilterSelect
            id={`${id}-category`}
            label="구분"
            className={`${folded} w-[calc(50%-6px)] md:min-w-[150px] md:flex-1`}
            value={filters.category}
            onChange={(v) => set('category', v)}
          >
            <option value="">전체</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            id={`${id}-route`}
            label="신청 경로"
            className={`${folded} w-[calc(50%-6px)] md:min-w-[150px] md:flex-1`}
            value={filters.applyRoute}
            onChange={(v) => set('applyRoute', v)}
          >
            <option value="">전체</option>
            {Object.entries(APPLY_ROUTE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            id={`${id}-sort`}
            label="정렬"
            labelClassName={filtersOpen ? '' : 'sr-only md:not-sr-only'}
            className={`flex md:min-w-[150px] md:flex-1 ${filtersOpen ? 'w-full' : 'flex-1'}`}
            value={filters.sort}
            onChange={(v) => set('sort', v === 'recent' ? 'recent' : '')}
          >
            <option value="deadline">마감 임박순</option>
            <option value="recent">최신 게시순</option>
          </FilterSelect>
          <label
            className={`${folded} w-full items-center gap-2 md:w-auto md:shrink-0 md:pb-[14px]`}
          >
            <input
              type="checkbox"
              className="size-[18px] accent-brand"
              checked={filters.deadline === 'all'}
              onChange={(e) => set('deadline', e.target.checked ? 'all' : '')}
            />
            마감된 공고 포함
          </label>
          <div
            className={`${filtersOpen ? 'block' : 'hidden md:block'} w-full md:w-auto md:min-w-[164px] md:shrink-0`}
          >
            {!waiting && <IcsExport entries={exportEntries} />}
          </div>
          {filtersOpen && (
            <div className="mt-1 w-full border-t border-line pt-5 md:hidden">
              <button
                type="button"
                className={`${buttonClass} w-full`}
                onClick={() => setFiltersOpen(false)}
              >
                필터 적용
              </button>
            </div>
          )}
        </div>

        {judgments.status === 'anonymous' && (
          <p
            role="note"
            className="flex items-start gap-2.5 py-3 pr-3.5 font-medium text-muted"
          >
            <img src={infoIcon} alt="" />
            로그인하고 프로필을 입력하면 맞춤 판정을 볼 수 있습니다.
          </p>
        )}
        {judgments.status === 'unverified' && (
          <Notice
            text="재학생 인증을 하면 맞춤 판정을 쓸 수 있습니다."
            to="/verify-student"
            action="재학생 인증"
          />
        )}
        {judgments.status === 'no-profile' && (
          <Notice
            text="프로필을 입력하면 맞춤 판정을 볼 수 있습니다."
            to="/profile"
            action="프로필 입력"
          />
        )}
        {judgments.status === 'error' && (
          <p role="alert" className="text-brand">
            맞춤 판정을 불러오지 못했습니다.{' '}
            <button
              type="button"
              className="font-bold underline"
              onClick={judgments.retry}
            >
              다시 시도
            </button>
          </p>
        )}

        <section aria-label="공고">
          {!summaryHero && <h2 className="text-[18px] font-bold">공고 목록</h2>}
          {waiting && <LoadingState label="공고를 불러오는 중입니다." />}
          {query.isError && (
            <ErrorState
              message="공고를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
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
              <ul className={summaryHero ? '' : 'mt-4 md:mt-5'}>
                {items.map((s) => (
                  <Row key={s.id} notice={s} j={judgmentMap?.get(s.id)} />
                ))}
              </ul>
              <div className="mt-4 flex items-center justify-center gap-4 py-2 md:mt-5">
                <button
                  type="button"
                  className={pageButtonClass}
                  disabled={filters.page <= 1}
                  onClick={() => set('page', String(filters.page - 1))}
                >
                  이전
                </button>
                <span className="font-medium">
                  {filters.page} / {pages} (총 {total}건)
                </span>
                <button
                  type="button"
                  className={pageButtonClass}
                  disabled={filters.page >= pages}
                  onClick={() => set('page', String(filters.page + 1))}
                >
                  다음
                </button>
              </div>
            </>
          )}
        </section>
      </PageContent>
    </>
  );
}

const pageButtonClass =
  'rounded px-5 py-[13px] text-[14px] font-bold enabled:hover:bg-surface disabled:opacity-50';

function countResults(
  items: readonly ScholarshipSummary[],
  judgments: ReadonlyMap<string, ComposedSummary>,
) {
  const count = (result: FinalResult) =>
    items.filter((s) => judgments.get(s.id)?.result === result).length;
  return {
    eligible: count('eligible'),
    check_needed: count('check_needed'),
    total: items.length,
  };
}

function Stats({ counts }: { counts: ReturnType<typeof countResults> | null }) {
  const stats = [
    ['지원 가능', counts?.eligible],
    ['확인 필요', counts?.check_needed],
    ['전체', counts?.total],
  ] as const;
  return (
    <ul aria-label="판정 요약" className="flex w-full gap-2 md:gap-3">
      {stats.map(([label, value]) => (
        <li
          key={label}
          className="flex flex-1 flex-col gap-0.5 border-r border-white px-3 py-2.5 md:w-[180px] md:flex-none md:px-[18px] md:py-3.5"
        >
          <span className="font-num text-[20px] font-bold md:text-[26px]">
            {value ?? '-'}
          </span>
          <span className="text-[12px] font-medium text-hero-sub md:text-[13px]">
            {label}
          </span>
        </li>
      ))}
    </ul>
  );
}

function FilterSelect({
  id,
  label,
  className,
  labelClassName = '',
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  className: string;
  labelClassName?: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className={`min-w-0 flex-col gap-2 ${className}`}>
      <label htmlFor={id} className={`text-[13px] font-bold ${labelClassName}`}>
        {label}
      </label>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </Select>
    </div>
  );
}

function Notice({
  text,
  to,
  action,
}: {
  text: string;
  to: string;
  action: string;
}) {
  return (
    <div
      role="note"
      className="flex flex-col items-start gap-3 border-b border-line p-[18px]"
    >
      <p className="font-medium text-brand-dark">{text}</p>
      <Link to={to} className={linkButtonClass}>
        {action}
      </Link>
    </div>
  );
}

function Row({
  notice: s,
  j,
}: {
  notice: ScholarshipSummary;
  j: ComposedSummary | undefined;
}) {
  return (
    <li className="relative flex flex-col gap-2.5 border-b border-line py-[18px] md:flex-row md:items-center md:gap-6 md:py-5">
      <div className="hidden w-[88px] shrink-0 md:block">
        <DeadlineBadge deadline={s.deadline} large />
      </div>
      <div className="flex min-w-0 flex-col items-start gap-2.5 md:flex-1 md:gap-2">
        <div
          className={`flex-wrap items-center gap-x-1.5 pr-7 md:pr-0 ${j ? 'flex' : 'flex md:hidden'}`}
        >
          <Badges j={j} />
          <span className="flex py-[5px] md:hidden">
            <DeadlineBadge deadline={s.deadline} />
          </span>
        </div>
        {/* 링크를 행 전체로 넓힌다 */}
        <Link
          to={`/scholarships/${s.id}`}
          className="text-[17px] font-bold after:absolute after:inset-0 md:text-[18px]"
        >
          {s.name}
        </Link>
        <p className="text-[13px] text-muted md:text-[14px]">
          {s.organization ?? '기관 미상'}
          {s.category && ` · ${CATEGORY_LABELS[s.category]}`}
          {s.applyRoute && ` · ${APPLY_ROUTE_LABELS[s.applyRoute]}`}
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 md:w-[200px] md:shrink-0 md:flex-col md:items-start md:gap-1.5">
        {s.amountSummary && (
          <p className="order-last ml-auto text-right text-[15px] font-bold text-brand md:order-none md:ml-0 md:text-left md:text-[18px]">
            {s.amountSummary}
          </p>
        )}
        <p className="text-[13px] font-medium whitespace-nowrap text-muted md:font-normal">
          마감 {formatDate(s.deadline)}
        </p>
      </div>
      <img
        src={chevronSmall}
        alt=""
        className="absolute top-[22px] right-0 md:hidden"
      />
      <img src={chevronLarge} alt="" className="hidden shrink-0 md:block" />
    </li>
  );
}

function Badges({ j }: { j: ComposedSummary | undefined }) {
  if (!j) return null;
  const dup = DUPLICATE_SHORT[j.duplicate.result];
  const existing = j.duplicate.affectsExistingCount;
  const badge = 'px-2.5 py-[5px] text-[12px] font-bold';
  return (
    <>
      <span className="flex px-2.5 py-[5px]">
        <JudgmentBadge result={j.result} closed={j.deadlinePassed} />
      </span>
      {dup && (
        <span
          className={`relative z-10 ${badge} ${j.duplicate.result === 'conflict' ? 'text-brand' : 'text-warn'}`}
          title="중복수혜 판정 (자세한 내용은 공고 상세)"
        >
          <span aria-hidden="true">▼ </span>
          {dup}
        </span>
      )}
      {existing > 0 && (
        <span
          className={`relative z-10 ${badge} text-warn`}
          title="이 장학금을 받으면 이미 받는 장학금이 취소·감액될 수 있습니다"
        >
          <span aria-hidden="true">⚠ </span>
          기존 장학금 영향 {existing}건
        </span>
      )}
    </>
  );
}
