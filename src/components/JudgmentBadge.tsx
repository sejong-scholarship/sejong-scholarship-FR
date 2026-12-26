import alertIcon from '../assets/icons/alert-14-amber.svg';
import checkIcon from '../assets/icons/check-14-green.svg';
import unavailableIcon from '../assets/icons/unavailable-14-gray.svg';
import type { FinalResult } from '../matching/compose';
import { RESULT_LABELS } from '../matching/compose';

const STYLES: Record<FinalResult | 'closed', { color: string; icon?: string }> =
  {
    eligible: { color: 'text-ok', icon: checkIcon },
    check_needed: { color: 'text-warn', icon: alertIcon },
    ineligible: { color: 'text-off', icon: unavailableIcon },
    closed: { color: 'text-off' },
  };

/** 맞춤 판정 배지. 배경 없이 색·아이콘·문구로 구분하고, 신청 기간이 지났으면 "마감"을 보여준다. */
export function JudgmentBadge({
  result,
  closed = false,
}: {
  result: FinalResult;
  closed?: boolean;
}) {
  const { color, icon } = STYLES[closed ? 'closed' : result];
  return (
    <span
      className={`inline-flex items-center gap-[5px] text-[12px] font-bold whitespace-nowrap ${color}`}
    >
      {icon && <img src={icon} alt="" />}
      {closed ? '마감' : RESULT_LABELS[result]}
    </span>
  );
}
