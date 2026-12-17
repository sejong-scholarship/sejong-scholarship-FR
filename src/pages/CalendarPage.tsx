import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { formatDate, useAllScholarships } from '../api/scholarships';
import { DeadlineBadge } from '../components/DeadlineBadge';
import { inputClass, subButtonClass } from '../components/Field';
import { JudgmentBadge } from '../components/JudgmentBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/status';
import { kstDateKey, kstParts } from '../deadline/deadline';
import { IcsExport } from '../calendar/IcsExport';
import {
  buildEntries,
  filterEntries,
  monthGrid,
  shiftMonth,
  upcoming,
  type CalendarEntry,
} from '../calendar/model';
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

const CHIP_STYLES = {
  eligible: 'bg-green-100 text-green-900',
  check_needed: 'bg-yellow-100 text-yellow-900',
  ineligible: 'bg-red-100 text-red-900',
  closed: 'bg-gray-200 text-gray-600',
  none: 'bg-blue-50 text-blue-900',
} as const;
const chipStyle = (e: CalendarEntry) =>
  CHIP_STYLES[e.closed ? 'closed' : (e.result ?? 'none')];

// PRD-007 마감 캘린더: 월 달력(데스크톱) · 다가오는 마감 목록(모바일)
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
  const selectedEntries = selected ? (byDate.get(selected) ?? []) : [];

  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">마감 캘린더</h1>
      <JudgmentNotice judgments={judgments} />
      {waiting && <LoadingState />}
      {query.isError && (
        <ErrorState
          message="공고를 불러오지 못했습니다."
          onRetry={() => void query.refetch()}
        />
      )}
      {query.data && (
        <>
          <div className="mb-4 flex flex-wrap items-end gap-3 text-sm">
            {personalized && (
              <label>
                맞춤 판정
                <select
                  className={inputClass}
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
                </select>
              </label>
            )}
          </div>
          <IcsExport entries={entries} />

          <div className="hidden md:block" data-testid="month-view">
            <div className="mb-2 flex items-center gap-2">
              <button
                type="button"
                className={subButtonClass}
                onClick={() => go(-1)}
              >
                이전 달
              </button>
              <h2
                className="min-w-28 text-center font-semibold"
                aria-live="polite"
              >
                {ym.year}년 {ym.month}월
              </h2>
              <button
                type="button"
                className={subButtonClass}
                onClick={() => go(1)}
              >
                다음 달
              </button>
              <button
                type="button"
                className={subButtonClass}
                onClick={goToday}
              >
                오늘
              </button>
            </div>
            <MonthGrid
              ym={ym}
              byDate={byDate}
              todayKey={todayKey}
              selected={selected}
              onSelect={setSelected}
            />
            {monthCount === 0 && (
              <div className="mt-3">
                <EmptyState
                  title="이 달에는 표시할 마감 일정이 없습니다"
                  description={
                    personalized && filter === 'default'
                      ? '지원 가능 · 확인 필요 공고 중 이 달에 마감되는 공고가 없습니다. 판정 필터를 바꾸거나 다른 달을 확인해 보세요.'
                      : '다른 달을 확인해 보세요.'
                  }
                />
              </div>
            )}
            {selected && (
              <div className="mt-4" data-testid="day-list">
                <h3 className="mb-2 font-medium">
                  {Number(selected.slice(5, 7))}월 {Number(selected.slice(8))}일
                  마감 공고
                </h3>
                {selectedEntries.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    이 날 마감되는 공고가 없습니다.
                  </p>
                ) : (
                  <EntryList entries={selectedEntries} now={now} />
                )}
              </div>
            )}
          </div>

          <div className="md:hidden" data-testid="upcoming-view">
            <h2 className="mb-2 font-semibold">다가오는 마감</h2>
            {soon.length === 0 ? (
              <EmptyState
                title="다가오는 마감이 없습니다"
                description="지원 가능한 공고가 생기면 신청 마감일이 여기에 표시됩니다."
              />
            ) : (
              <EntryList entries={soon} now={now} showDate />
            )}
          </div>

          {noDeadlineCount > 0 && (
            <p className="mt-4 text-sm text-gray-600">
              마감일이 정해지지 않은 상시 공고 {noDeadlineCount}건은 캘린더에
              표시되지 않습니다.{' '}
              <Link to="/" className="underline">
                공고 목록에서 보기
              </Link>
            </p>
          )}
        </>
      )}
    </section>
  );
}

function JudgmentNotice({
  judgments,
}: {
  judgments: ReturnType<typeof useComposedJudgments>;
}) {
  const cls =
    'mb-4 rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900';
  if (judgments.status === 'anonymous')
    return (
      <p role="note" className={cls}>
        지금은 전체 공고의 마감일을 보여줍니다.{' '}
        <Link to="/login" className="underline">
          로그인
        </Link>
        하고 프로필을 입력하면 지원 가능 공고만 골라 볼 수 있습니다.
      </p>
    );
  if (judgments.status === 'unverified')
    return (
      <p role="note" className={cls}>
        지금은 전체 공고의 마감일을 보여줍니다.{' '}
        <Link to="/verify-student" className="underline">
          재학생 인증
        </Link>{' '}
        후 맞춤 판정을 볼 수 있습니다.
      </p>
    );
  if (judgments.status === 'no-profile')
    return (
      <p role="note" className={cls}>
        지금은 전체 공고의 마감일을 보여줍니다.{' '}
        <Link to="/profile" className="underline">
          프로필을 입력
        </Link>
        하면 지원 가능 공고만 골라 볼 수 있습니다.
      </p>
    );
  if (judgments.status === 'error')
    return (
      <p role="alert" className="mb-4 text-sm text-red-700">
        맞춤 판정을 불러오지 못했습니다.{' '}
        <button type="button" className="underline" onClick={judgments.retry}>
          다시 시도
        </button>
      </p>
    );
  return null;
}

function MonthGrid({
  ym,
  byDate,
  todayKey,
  selected,
  onSelect,
}: {
  ym: { year: number; month: number };
  byDate: ReadonlyMap<string, CalendarEntry[]>;
  todayKey: string;
  selected: string | null;
  onSelect: (key: string) => void;
}) {
  const weeks = monthGrid(ym.year, ym.month);
  return (
    <div role="group" aria-label={`${ym.year}년 ${ym.month}월 달력`}>
      <div className="grid grid-cols-7 text-center text-xs text-gray-500">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px border border-gray-200 bg-gray-200">
        {weeks.flat().map((cell) => {
          const items = byDate.get(cell.key) ?? [];
          const isToday = cell.key === todayKey;
          return (
            <button
              key={cell.key}
              type="button"
              data-date={cell.key}
              aria-current={isToday ? 'date' : undefined}
              aria-pressed={selected === cell.key}
              aria-label={`${Number(cell.key.slice(5, 7))}월 ${cell.day}일${isToday ? ' (오늘)' : ''}${items.length > 0 ? `, 마감 ${items.length}건` : ''}`}
              onClick={() => onSelect(cell.key)}
              className={`min-h-20 bg-white p-1 text-left align-top hover:bg-gray-50 ${cell.inMonth ? '' : 'bg-gray-50 text-gray-400'} ${selected === cell.key ? 'outline outline-2 outline-blue-500' : ''}`}
            >
              <span
                className={`inline-block min-w-5 rounded-full text-center text-xs ${isToday ? 'bg-gray-900 font-bold text-white' : ''}`}
              >
                {cell.day}
              </span>
              <span className="mt-1 block space-y-0.5">
                {items.slice(0, 2).map((e) => (
                  <span
                    key={e.id}
                    data-chip={e.id}
                    className={`block truncate rounded px-1 text-xs ${chipStyle(e)}`}
                  >
                    {e.name}
                  </span>
                ))}
                {items.length > 2 && (
                  <span className="block text-xs text-gray-600">
                    +{items.length - 2}건
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EntryList({
  entries,
  now,
  showDate = false,
}: {
  entries: readonly CalendarEntry[];
  now: Date;
  showDate?: boolean;
}) {
  return (
    <ul className="space-y-2">
      {entries.map((e) => (
        <li key={e.id} className="rounded border border-gray-200 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/scholarships/${e.id}`}
              className="font-medium underline"
            >
              {e.name}
            </Link>
            {e.result && <JudgmentBadge result={e.result} closed={e.closed} />}
            <DeadlineBadge deadline={e.deadline} now={now} />
          </div>
          {showDate && (
            <p className="text-sm text-gray-600">
              마감 {formatDate(e.deadline)}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
