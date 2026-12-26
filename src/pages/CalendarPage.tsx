import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  APPLY_ROUTE_LABELS,
  CATEGORY_LABELS,
  formatDate,
  useAllScholarships,
  type ScholarshipSummary,
} from '../api/scholarships';
import { DeadlineBadge } from '../components/DeadlineBadge';
import { subButtonClass } from '../components/Field';
import { JudgmentBadge } from '../components/JudgmentBadge';
import { PageContent, PageHero } from '../components/Page';
import { Select } from '../components/Select';
import { EmptyState, ErrorState, LoadingState } from '../components/status';
import {
  deadlineInfo,
  kstDateKey,
  kstParts,
  URGENT_DAYS,
} from '../deadline/deadline';
import { IcsExport } from '../calendar/IcsExport';
import {
  buildEntries,
  filterEntries,
  monthGrid,
  shiftMonth,
  upcoming,
  type CalendarEntry,
} from '../calendar/model';
import { RESULT_LABELS } from '../matching/compose';
import { useComposedJudgments } from '../matching/hooks';
import { useNow } from '../time/useNow';
import {
  isJudgmentFilter,
  JUDGMENT_FILTERS,
  type JudgmentFilter,
} from '../matching/judgment-filter';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
// 전체 공고를 마감순으로 받는다 (지난 마감도 지난 달 달력에 보이도록 all)
const ALL_FILTERS = {
  category: '',
  applyRoute: '',
  deadline: 'all',
  sort: 'deadline',
} as const;

type Tone = 'urgent' | 'normal' | 'closed';
const toneOf = (e: CalendarEntry, now: Date): Tone =>
  e.closed
    ? 'closed'
    : deadlineInfo(e.deadline, now).urgent
      ? 'urgent'
      : 'normal';

const URGENT_LABEL = `마감 ${URGENT_DAYS}일 이내`;
const CHIP_STYLES: Record<Tone, string> = {
  urgent: 'bg-brand text-white',
  normal: 'bg-brand-soft text-brand-dark',
  closed: 'bg-surface text-muted',
};
// 모바일 "그 외 마감" 점은 옅은 배경색 토큰으로는 안 보여 디자인 값을 쓴다.
const DOT_STYLES: Record<Tone, string> = {
  urgent: 'bg-brand',
  normal: 'bg-[#e58a98]',
  closed: 'bg-control',
};

// PRD-007 마감 캘린더: 월 달력과 고른 날짜의 마감 목록
export function CalendarPage() {
  const now = useNow();
  const today = kstParts(now);
  const todayKey = kstDateKey(today);
  const [ym, setYm] = useState({ year: today.year, month: today.month });
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<JudgmentFilter>('default');

  const judgments = useComposedJudgments();
  const query = useAllScholarships(ALL_FILTERS, judgments.status !== 'loading');
  const personalized = judgments.status === 'ready';

  const all = useMemo(
    () =>
      buildEntries(
        query.data ?? [],
        judgments.status === 'ready' ? judgments.data : null,
        now,
      ),
    [query.data, judgments, now],
  );
  const entries = useMemo(
    () => (personalized ? filterEntries(all, filter) : all),
    [all, filter, personalized],
  );
  const byDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const e of entries) {
      const list = map.get(e.dateKey);
      if (list) list.push(e);
      else map.set(e.dateKey, [e]);
    }
    return map;
  }, [entries]);
  const noDeadlineCount = (query.data?.length ?? 0) - all.length;
  const monthPrefix = `${ym.year}-${String(ym.month).padStart(2, '0')}-`;
  const monthCount = entries.filter((e) =>
    e.dateKey.startsWith(monthPrefix),
  ).length;
  const soon = useMemo(() => upcoming(entries, now), [entries, now]);

  const go = (delta: number) => {
    setYm((cur) => shiftMonth(cur.year, cur.month, delta));
    setSelected(null);
  };
  const goToday = () => {
    setYm({ year: today.year, month: today.month });
    setSelected(todayKey);
  };

  const waiting = judgments.status === 'loading' || query.isPending;
  const byId = useMemo(
    () => new Map((query.data ?? []).map((s) => [s.id, s])),
    [query.data],
  );
  // 날짜를 고르기 전 모바일에는 이 달의 가장 가까운 마감일을 보여준다.
  const nextKey = [...byDate].find(
    ([key, list]) =>
      key.startsWith(monthPrefix) &&
      key >= todayKey &&
      list.some((e) => !e.closed),
  )?.[0];
  const shownKey = selected ?? nextKey;
  const shownEntries = shownKey ? (byDate.get(shownKey) ?? []) : [];
  const hasClosed = entries.some(
    (e) => e.closed && e.dateKey.startsWith(monthPrefix),
  );

  return (
    <>
      <PageHero
        title="마감 캘린더"
        description={
          judgments.status === 'loading'
            ? undefined
            : !personalized
              ? '지금은 전체 공고의 마감일을 보여줍니다.'
              : filter === 'default'
                ? '지원 가능하거나 확인이 필요한 공고의 마감일을 모았어요.'
                : filter === 'eligible'
                  ? '지원 가능한 공고의 마감일만 모았어요.'
                  : '선택한 판정의 공고 마감일을 모았어요.'
        }
      />
      <PageContent>
        {waiting && <LoadingState />}
        {query.isError && (
          <ErrorState
            message="공고를 불러오지 못했습니다."
            onRetry={() => void query.refetch()}
          />
        )}
        <div className="relative flex flex-col gap-4 md:gap-5">
          {query.data && (
            <>
              <div
                className="flex flex-col gap-4 p-3.5 md:p-6"
                data-testid="month-view"
              >
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3 md:min-h-[47px] md:pr-[220px]">
                  <div className="flex items-center gap-3">
                    <MonthButton label="이전 달" onClick={() => go(-1)}>
                      ‹
                    </MonthButton>
                    <h2
                      className="text-[18px] font-bold whitespace-nowrap"
                      aria-live="polite"
                    >
                      {ym.year}년 {ym.month}월
                    </h2>
                    <MonthButton label="다음 달" onClick={() => go(1)}>
                      ›
                    </MonthButton>
                    <button
                      type="button"
                      className={subButtonClass}
                      onClick={goToday}
                    >
                      오늘
                    </button>
                  </div>
                  {personalized && (
                    <div className="flex w-full items-center gap-2 whitespace-nowrap md:w-auto">
                      <label
                        htmlFor="calendar-judgment"
                        className="text-[13px] font-bold"
                      >
                        맞춤 판정
                      </label>
                      <Select
                        id="calendar-judgment"
                        className="min-w-0 flex-1 md:w-[200px] md:flex-none"
                        value={filter}
                        onChange={(e) =>
                          setFilter(
                            isJudgmentFilter(e.target.value)
                              ? e.target.value
                              : 'default',
                          )
                        }
                      >
                        {Object.entries(JUDGMENT_FILTERS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  )}
                </div>
                <MonthGrid
                  ym={ym}
                  byDate={byDate}
                  now={now}
                  todayKey={todayKey}
                  selected={selected}
                  onSelect={setSelected}
                />
                <ul
                  aria-label="마감 표시 설명"
                  className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted"
                >
                  <Legend swatch="bg-brand">{URGENT_LABEL}</Legend>
                  <Legend swatch="bg-[#e58a98] md:bg-hero-sub">
                    그 외 마감
                  </Legend>
                  {hasClosed && <Legend swatch="bg-control">지난 마감</Legend>}
                </ul>
                {monthCount === 0 && (
                  <EmptyState
                    title="이 달에는 표시할 마감 일정이 없습니다"
                    description={
                      personalized && filter === 'default'
                        ? '지원 가능 · 확인 필요 공고 중 이 달에 마감되는 공고가 없습니다. 판정 필터를 바꾸거나 다른 달을 확인해 보세요.'
                        : '다른 달을 확인해 보세요.'
                    }
                  />
                )}
              </div>

              {shownKey && (
                <div
                  className={`flex flex-col gap-4 md:px-6 ${selected ? '' : 'md:hidden'}`}
                  data-testid="day-list"
                >
                  <h3 className="text-[18px] font-bold">
                    {Number(shownKey.slice(5, 7))}월 {Number(shownKey.slice(8))}
                    일 마감
                  </h3>
                  {shownEntries.length === 0 ? (
                    <p className="text-muted">
                      이 날 마감되는 공고가 없습니다.
                    </p>
                  ) : (
                    <EntryList entries={shownEntries} byId={byId} now={now} />
                  )}
                </div>
              )}

              {/* 데스크톱에서는 월 이동 줄의 오른쪽에 놓는다 */}
              <div className="md:absolute md:top-6 md:right-6 md:z-10">
                <IcsExport
                  entries={entries}
                  label="내 캘린더에 추가 (.ics)"
                  primary
                />
              </div>

              <details className="md:hidden" data-testid="upcoming-view">
                <summary className="cursor-pointer py-2">
                  <h2 className="inline text-[15px] font-bold">
                    다가오는 마감
                  </h2>
                </summary>
                <div className="mt-2">
                  {soon.length === 0 ? (
                    <EmptyState
                      title="다가오는 마감이 없습니다"
                      description="지원 가능한 공고가 생기면 신청 마감일이 여기에 표시됩니다."
                    />
                  ) : (
                    <EntryList entries={soon} byId={byId} now={now} showDate />
                  )}
                </div>
              </details>
            </>
          )}

          <JudgmentNotice judgments={judgments} />
          {query.data && noDeadlineCount > 0 && (
            <p className="text-[13px] text-muted">
              마감일이 정해지지 않은 상시 공고 {noDeadlineCount}건은 캘린더에
              표시되지 않습니다.{' '}
              <Link to="/" className="underline">
                공고 목록에서 보기
              </Link>
            </p>
          )}
        </div>
      </PageContent>
    </>
  );
}

function MonthButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="-mx-2 h-11 px-2 font-num text-[22px] font-semibold text-brand"
    >
      {children}
    </button>
  );
}

function Legend({ swatch, children }: { swatch: string; children: string }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden="true" className={`size-3 rounded-[3px] ${swatch}`} />
      {children}
    </li>
  );
}

function JudgmentNotice({
  judgments,
}: {
  judgments: ReturnType<typeof useComposedJudgments>;
}) {
  const cls = 'border-l-2 border-line py-3 pl-3.5 leading-[18px] text-muted';
  if (judgments.status === 'anonymous')
    return (
      <p role="note" className={cls}>
        <Link to="/login" className="underline">
          로그인
        </Link>
        하고 프로필을 입력하면 지원 가능 공고만 골라 볼 수 있습니다.
      </p>
    );
  if (judgments.status === 'unverified')
    return (
      <p role="note" className={cls}>
        <Link to="/verify-student" className="underline">
          재학생 인증
        </Link>{' '}
        후 맞춤 판정을 볼 수 있습니다.
      </p>
    );
  if (judgments.status === 'no-profile')
    return (
      <p role="note" className={cls}>
        <Link to="/profile" className="underline">
          프로필을 입력
        </Link>
        하면 지원 가능 공고만 골라 볼 수 있습니다.
      </p>
    );
  if (judgments.status === 'error')
    return (
      <p role="alert" className="text-brand">
        맞춤 판정을 불러오지 못했습니다.{' '}
        <button type="button" className="underline" onClick={judgments.retry}>
          다시 시도
        </button>
      </p>
    );
  return null;
}

/** 칸에는 색만 보이므로 임박·마감·판정을 읽을 수 있는 문구로도 남긴다. */
function cellSummary(items: readonly CalendarEntry[], now: Date): string {
  if (items.length === 0) return '';
  const parts = [`마감 ${items.length}건`];
  const tones = items.map((e) => toneOf(e, now));
  if (tones.includes('urgent')) parts.push(URGENT_LABEL);
  if (tones.includes('closed')) parts.push('지난 마감');
  for (const [result, label] of Object.entries(RESULT_LABELS)) {
    const n = items.filter((e) => !e.closed && e.result === result).length;
    if (n > 0) parts.push(`${label} ${n}건`);
  }
  return `, ${parts.join(', ')}`;
}

function MonthGrid({
  ym,
  byDate,
  now,
  todayKey,
  selected,
  onSelect,
}: {
  ym: { year: number; month: number };
  byDate: ReadonlyMap<string, CalendarEntry[]>;
  now: Date;
  todayKey: string;
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  const weeks = monthGrid(ym.year, ym.month);
  return (
    <div role="group" aria-label={`${ym.year}년 ${ym.month}월 달력`}>
      <div className="grid grid-cols-7 text-center text-[12px] font-bold text-muted">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-2 first:text-brand">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {weeks.flat().map((cell) => {
          const items = byDate.get(cell.key) ?? [];
          const isToday = cell.key === todayKey;
          const tones = items.map((e) => toneOf(e, now));
          const dot = (['urgent', 'normal', 'closed'] as const).find((t) =>
            tones.includes(t),
          );
          return (
            <button
              key={cell.key}
              type="button"
              data-date={cell.key}
              aria-current={isToday ? 'date' : undefined}
              aria-pressed={selected === cell.key}
              aria-label={`${Number(cell.key.slice(5, 7))}월 ${cell.day}일${isToday ? ' (오늘)' : ''}${cellSummary(items, now)}`}
              onClick={() => onSelect(cell.key)}
              className={`flex h-[50px] min-w-0 flex-col items-center gap-1 overflow-hidden border border-line bg-white p-1.5 hover:bg-surface md:h-[100px] md:items-stretch md:p-2 ${selected === cell.key ? 'outline-2 -outline-offset-2 outline-brand outline-solid' : ''}`}
            >
              <span
                className={`font-num text-[13px] leading-4 font-medium md:self-start md:text-[14px] md:leading-[17px] ${
                  isToday
                    ? 'flex size-[26px] shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white'
                    : cell.inMonth
                      ? ''
                      : 'text-muted'
                }`}
              >
                {cell.day}
              </span>
              {dot && (
                <span
                  data-dot={dot}
                  className={`size-1.5 shrink-0 rounded-[3px] md:hidden ${DOT_STYLES[dot]}`}
                />
              )}
              {items.slice(0, 2).map((e) => (
                <span
                  key={e.id}
                  data-chip={e.id}
                  data-tone={toneOf(e, now)}
                  title={
                    e.result
                      ? `${e.name} · ${e.closed ? '마감' : RESULT_LABELS[e.result]}`
                      : e.name
                  }
                  className={`hidden shrink-0 truncate px-1.5 py-[3px] text-left text-[11px] leading-[13px] font-medium md:block ${CHIP_STYLES[toneOf(e, now)]}`}
                >
                  {e.name}
                </span>
              ))}
              {items.length > 2 && (
                <span className="hidden text-left text-[11px] leading-[13px] text-muted md:block">
                  +{items.length - 2}건
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EntryList({
  entries,
  byId,
  now,
  showDate = false,
}: {
  entries: readonly CalendarEntry[];
  byId: ReadonlyMap<string, ScholarshipSummary>;
  now: Date;
  showDate?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-4">
      {entries.map((e) => {
        const s = byId.get(e.id);
        return (
          <li
            key={e.id}
            className="relative flex flex-col gap-2 border border-line p-4 hover:bg-surface"
          >
            <Link
              to={`/scholarships/${e.id}`}
              className="text-[15px] font-bold after:absolute after:inset-0"
            >
              {e.name}
            </Link>
            {s && (
              <p className="text-[13px] text-muted">
                {[
                  s.organization ?? '기관 미상',
                  s.category && CATEGORY_LABELS[s.category],
                  s.applyRoute && APPLY_ROUTE_LABELS[s.applyRoute],
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            {s?.amountSummary && (
              <p className="font-bold text-brand">{s.amountSummary}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {e.result && (
                <JudgmentBadge result={e.result} closed={e.closed} />
              )}
              <DeadlineBadge deadline={e.deadline} now={now} />
              {showDate && (
                <span className="text-[12px] text-muted">
                  마감 {formatDate(e.deadline)}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
