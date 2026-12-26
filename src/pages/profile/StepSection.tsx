import type { ReactNode } from 'react';
import { stepTitleId } from './steps';

/** 단계 하나. 지금 단계가 아니어도 DOM에 남겨 값과 검증을 유지한다. */
export function StepSection({
  index,
  current,
  title,
  children,
}: {
  index: number;
  current: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      hidden={index !== current}
      aria-labelledby={stepTitleId(index)}
      className="flex flex-col gap-5"
    >
      <h2
        id={stepTitleId(index)}
        tabIndex={-1}
        className="text-[18px] font-bold"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
