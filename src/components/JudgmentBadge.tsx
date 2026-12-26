import alertDarkIcon from '../assets/icons/alert-14-gold.svg';
import alertIcon from '../assets/icons/alert-14-amber.svg';
import checkIcon from '../assets/icons/check-14-green.svg';
import unavailableIcon from '../assets/icons/unavailable-14-gray.svg';
import type { FinalResult } from '../matching/compose';
import { RESULT_LABELS } from '../matching/compose';

type Style = {
  color: string;
  icon?: string;
  darkColor: string;
  darkIcon?: string;
  /** 어두운 배경용 아이콘이 디자인에 없으면 같은 아이콘을 희게 보여준다 */
  whiten?: boolean;
};

const STYLES: Record<FinalResult | 'closed', Style> = {
  eligible: {
    color: 'text-ok',
    icon: checkIcon,
    darkColor: 'text-white',
    darkIcon: checkIcon,
    whiten: true,
  },
  check_needed: {
    color: 'text-warn',
    icon: alertIcon,
    darkColor: 'text-[#ffe7aa]',
    darkIcon: alertDarkIcon,
  },
  ineligible: {
    color: 'text-off',
    icon: unavailableIcon,
    darkColor: 'text-white',
    darkIcon: unavailableIcon,
    whiten: true,
  },
  closed: { color: 'text-off', darkColor: 'text-white' },
};

/** 맞춤 판정 배지. 배경 없이 색·아이콘·문구로 구분하고, 신청 기간이 지났으면 "마감"을 보여준다. */
export function JudgmentBadge({
  result,
  closed = false,
  onDark = false,
}: {
  result: FinalResult;
  closed?: boolean;
  /** 빨간 배너 위에 놓을 때 */
  onDark?: boolean;
}) {
  const style = STYLES[closed ? 'closed' : result];
  const icon = onDark ? style.darkIcon : style.icon;
  return (
    <span
      className={`inline-flex items-center gap-[5px] text-[12px] font-bold whitespace-nowrap ${onDark ? style.darkColor : style.color}`}
    >
      {icon && (
        <img
          src={icon}
          alt=""
          className={onDark && style.whiten ? 'brightness-0 invert' : undefined}
        />
      )}
      {closed ? '마감' : RESULT_LABELS[result]}
    </span>
  );
}
