// 마감 계산 공통 함수 (PRD-007). 모든 날짜는 Asia/Seoul(UTC+9, 서머타임 없음) 기준.

/** 마감 임박으로 보는 남은 일수 (당일 포함 3일 이내) */
export const URGENT_DAYS = 3;

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type KstDate = { year: number; month: number; day: number };

/** 시각을 KST 달력 날짜로 바꾼다. month는 1~12. */
export function kstParts(value: string | Date | number): KstDate {
  const shifted = new Date(new Date(value).getTime() + KST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

/** KST 날짜를 'YYYY-MM-DD' 키로 */
export function kstDateKey(d: KstDate): string {
  const mm = String(d.month).padStart(2, '0');
  const dd = String(d.day).padStart(2, '0');
  return `${d.year}-${mm}-${dd}`;
}

/** 달력 날짜의 일련번호 (일 단위 차이 계산용) */
function dayNumber(d: KstDate): number {
  return Math.floor(Date.UTC(d.year, d.month - 1, d.day) / DAY_MS);
}

export type DeadlineInfo =
  | { kind: 'always'; label: '상시'; urgent: false; days: null }
  | { kind: 'closed'; label: '마감'; urgent: false; days: number }
  | { kind: 'today'; label: '오늘 마감'; urgent: true; days: 0 }
  | { kind: 'dday'; label: string; urgent: boolean; days: number };

/**
 * 마감 상태. 마감 시각 전이면 KST 날짜 차이로 D-n, 같은 날이면 "오늘 마감"(23:59:59까지).
 * 마감이 없거나 읽을 수 없으면 "상시".
 */
export function deadlineInfo(
  deadline: string | null | undefined,
  now: Date,
): DeadlineInfo {
  if (!deadline)
    return { kind: 'always', label: '상시', urgent: false, days: null };
  const end = new Date(deadline);
  if (Number.isNaN(end.getTime()))
    return { kind: 'always', label: '상시', urgent: false, days: null };
  const days = dayNumber(kstParts(end)) - dayNumber(kstParts(now));
  if (end.getTime() < now.getTime())
    return { kind: 'closed', label: '마감', urgent: false, days };
  if (days <= 0)
    return { kind: 'today', label: '오늘 마감', urgent: true, days: 0 };
  return {
    kind: 'dday',
    label: `D-${days}`,
    urgent: days <= URGENT_DAYS,
    days,
  };
}
