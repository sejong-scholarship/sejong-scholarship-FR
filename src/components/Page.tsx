import type { ReactNode } from 'react';

const WIDTHS = {
  wide: 'max-w-[1040px]',
  narrow: 'max-w-[860px]',
  notice: 'max-w-[520px]',
} as const;
type Width = keyof typeof WIDTHS;

/** 화면 상단의 빨간 배너. 화면마다 하나이고 h1을 담는다. */
export function PageHero({
  title,
  description,
  display = false,
  width = 'wide',
  above,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** 첫 화면용 큰 제목 (40px) */
  display?: boolean;
  width?: Width;
  /** 제목 위 (돌아가기 링크, 배지) */
  above?: ReactNode;
  /** 설명 아래 (버튼, 요약) */
  children?: ReactNode;
}) {
  return (
    <div className="hero-banner px-4 py-6 text-white md:px-6 md:py-8">
      <div
        className={`mx-auto flex flex-col items-start gap-2.5 md:gap-3.5 ${WIDTHS[width]}`}
      >
        {above}
        <h1
          className={`font-bold ${display ? 'text-[26px] md:text-[40px]' : 'text-[23px] md:text-[30px]'}`}
        >
          {title}
        </h1>
        {description && (
          <p className="text-[14px] text-hero-sub md:text-[16px]">
            {description}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

/** 배너 아래 본문 영역. 폭과 여백을 화면마다 같게 맞춘다. */
export function PageContent({
  width = 'wide',
  className = '',
  children,
}: {
  width?: Width;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="px-4 pt-5 pb-8 md:px-6 md:pt-6 md:pb-12">
      <div className={`mx-auto ${WIDTHS[width]} ${className}`}>{children}</div>
    </div>
  );
}
