import clockLarge from '../assets/icons/clock-18-red.svg';
import clockSmall from '../assets/icons/clock-14-red.svg';
import clockDark from '../assets/icons/clock-14-white.svg';
import { deadlineInfo } from '../deadline/deadline';
import { useNow } from '../time/useNow';

/** 마감 D-day 배지. 3일 이내는 밑줄로 한 번 더 강조하고, 마감 미상·상시는 "상시". */
export function DeadlineBadge({
  deadline,
  now,
  large = false,
  onDark = false,
}: {
  deadline: string | null | undefined;
  now?: Date;
  /** 데스크톱 공고 목록의 큰 표시 (18px) */
  large?: boolean;
  /** 빨간 배너 위에 놓을 때 */
  onDark?: boolean;
}) {
  const current = useNow();
  const info = deadlineInfo(deadline, now ?? current);
  const open = info.kind === 'dday';
  const tone = open || info.urgent ? 'text-brand' : 'text-off';
  return (
    <span
      data-testid="deadline-badge"
      data-urgent={info.urgent ? 'true' : undefined}
      className={`inline-flex items-center font-num whitespace-nowrap ${
        large
          ? 'gap-1.5 text-[18px] font-bold'
          : 'gap-[5px] text-[12px] font-semibold'
      } ${onDark ? 'text-white' : tone} ${
        info.urgent ? 'underline decoration-2 underline-offset-4' : ''
      }`}
    >
      {(open || info.urgent) && (
        <img
          src={onDark ? clockDark : large ? clockLarge : clockSmall}
          alt=""
        />
      )}
      {info.label}
    </span>
  );
}
