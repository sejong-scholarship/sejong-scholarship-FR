import { useState } from 'react';
import { deadlineInfo } from '../deadline/deadline';

const STYLES = {
  urgent: 'bg-red-600 text-white',
  dday: 'bg-blue-100 text-blue-900',
  closed: 'bg-gray-200 text-gray-700',
  always: 'border border-gray-300 text-gray-700',
} as const;

/** 마감 D-day 배지. 3일 이내는 강조색, 마감 미상·상시는 "상시". */
export function DeadlineBadge({
  deadline,
  now,
}: {
  deadline: string | null | undefined;
  now?: Date;
}) {
  const [mounted] = useState(() => new Date());
  const info = deadlineInfo(deadline, now ?? mounted);
  const style = info.urgent
    ? STYLES.urgent
    : info.kind === 'dday'
      ? STYLES.dday
      : STYLES[info.kind];
  return (
    <span
      data-testid="deadline-badge"
      data-urgent={info.urgent ? 'true' : undefined}
      className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${style}`}
    >
      {info.urgent && <span aria-hidden="true">⏰ </span>}
      {info.label}
    </span>
  );
}
