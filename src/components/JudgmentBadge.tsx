import type { FinalResult } from '../matching/compose';
import { RESULT_LABELS } from '../matching/compose';

const STYLES: Record<FinalResult | 'closed', string> = {
  eligible: 'bg-green-100 text-green-900',
  check_needed: 'bg-yellow-100 text-yellow-900',
  ineligible: 'bg-red-100 text-red-900',
  closed: 'bg-gray-200 text-gray-700',
};

/** 맞춤 판정 배지. 신청 기간이 지났으면 "마감"을 보여준다. */
export function JudgmentBadge({
  result,
  closed = false,
}: {
  result: FinalResult;
  closed?: boolean;
}) {
  const key = closed ? 'closed' : result;
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${STYLES[key]}`}
    >
      {closed ? '마감' : RESULT_LABELS[result]}
    </span>
  );
}
