import { STEPS } from './steps';

type Props = {
  current: number;
  /** 단계별 검증 통과 여부 */
  passed: boolean[];
  onSelect: (step: number) => void;
};

/** 데스크톱: 본문 왼쪽의 세로 단계 표시 */
export function StepSidebar({ current, passed, onSelect }: Props) {
  return (
    <nav
      aria-label="프로필 단계"
      className="hidden w-[240px] shrink-0 self-start p-5 md:block"
    >
      <ol className="flex flex-col gap-2">
        {STEPS.map(({ label }, i) => {
          const active = i === current;
          const done = i < current && passed[i];
          return (
            <li key={label} className="relative">
              <button
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelect(i)}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left text-[15px] ${
                  active
                    ? 'border-l-2 border-brand font-bold text-brand'
                    : done
                      ? 'font-medium'
                      : 'font-medium text-muted'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full font-num text-[13px] font-bold ${
                    active || done
                      ? 'bg-brand text-white'
                      : 'bg-skeleton text-muted'
                  }`}
                >
                  {done ? '✓' : i + 1}
                </span>
                {label}
              </button>
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-[38px] left-[25.5px] h-7 w-px bg-line"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** 모바일: 배너 안의 막대형 단계 표시 */
export function StepBars({ current, passed, onSelect }: Props) {
  return (
    <nav aria-label="프로필 입력 단계" className="w-full md:hidden">
      <ol className="flex gap-1.5">
        {STEPS.map(({ label }, i) => {
          const active = i === current;
          return (
            <li key={label} className="min-w-0 flex-1">
              <button
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelect(i)}
                className="-my-2 flex w-full flex-col items-start gap-1.5 py-2 text-[12px] focus-visible:outline-white"
              >
                <span
                  aria-hidden="true"
                  className={`h-1 w-full rounded-[2px] ${active || (i < current && passed[i]) ? 'bg-white' : 'bg-[#c93a4e]'}`}
                />
                <span
                  className={active ? 'font-bold text-white' : 'text-hero-sub'}
                >
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
