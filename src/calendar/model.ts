import type { ScholarshipSummary } from '../api/scholarships';
import { deadlineInfo, kstDateKey, kstParts } from '../deadline/deadline';
import type { ComposedSummary, FinalResult } from '../matching/compose';
import type { JudgmentFilter } from '../matching/judgment-filter';
import { JUDGMENT_FILTERS } from '../matching/judgment-filter';

/** 달력·목록에 올릴 마감 일정 하나 (마감이 있는 공고만) */
export type CalendarEntry = {
  id: string;
  name: string;
  deadline: string;
  /** 마감일의 KST 날짜 'YYYY-MM-DD' */
  dateKey: string;
  /** 최종 판정. 판정을 못 받는 상태(비로그인 등)면 undefined */
  result: FinalResult | undefined;
  /** 신청 기간이 지났는지 (서버 판정 또는 마감 시각 경과) */
  closed: boolean;
};

export function buildEntries(
  items: readonly ScholarshipSummary[],
  judgments: ReadonlyMap<string, ComposedSummary> | null,
  now: Date,
): CalendarEntry[] {
  const out: CalendarEntry[] = [];
  for (const s of items) {
    if (deadlineInfo(s.deadline, now).kind === 'always' || !s.deadline)
      continue;
    const j = judgments?.get(s.id);
    out.push({
      id: s.id,
      name: s.name,
      deadline: s.deadline,
      dateKey: kstDateKey(kstParts(s.deadline)),
      result: j?.result,
      closed:
        !!j?.deadlinePassed || deadlineInfo(s.deadline, now).kind === 'closed',
    });
  }
  return out.sort(
    (a, b) =>
      a.deadline.localeCompare(b.deadline) || a.name.localeCompare(b.name),
  );
}

/** 판정 필터. 판정이 없는 공고(판정 대상 밖)는 항상 보인다. */
export function filterEntries(
  entries: readonly CalendarEntry[],
  filter: JudgmentFilter,
): CalendarEntry[] {
  const pass: readonly FinalResult[] = JUDGMENT_FILTERS[filter].pass;
  return entries.filter((e) => !e.result || pass.includes(e.result));
}

/** .ics 기본 선택: 마감이 안 지난 지원 가능 + 확인 필요 */
export function isDefaultExport(e: CalendarEntry): boolean {
  return !e.closed && (e.result === 'eligible' || e.result === 'check_needed');
}

export type GridDay = { key: string; day: number; inMonth: boolean };

/** 일요일 시작 월 달력 (앞뒤 빈 칸은 이웃 달 날짜로 채운다). month는 1~12. */
export function monthGrid(year: number, month: number): GridDay[][] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const start = new Date(first);
  start.setUTCDate(1 - first.getUTCDay());
  const weeks: GridDay[][] = [];
  const cursor = new Date(start);
  do {
    const week: GridDay[] = [];
    for (let i = 0; i < 7; i += 1) {
      week.push({
        key: kstDateKey({
          year: cursor.getUTCFullYear(),
          month: cursor.getUTCMonth() + 1,
          day: cursor.getUTCDate(),
        }),
        day: cursor.getUTCDate(),
        inMonth: cursor.getUTCMonth() === month - 1,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  } while (cursor.getUTCMonth() === month - 1);
  return weeks;
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

/** 지금부터의 다가오는 마감 (마감 지난 것 제외) */
export function upcoming(
  entries: readonly CalendarEntry[],
  now: Date,
  limit = 30,
): CalendarEntry[] {
  return entries
    .filter((e) => new Date(e.deadline).getTime() >= now.getTime())
    .slice(0, limit);
}
