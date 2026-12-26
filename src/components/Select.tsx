import type { ComponentProps } from 'react';
import { inputClass } from './Field';

/** 화살표(▾)를 디자인대로 그리는 select. 나머지는 기본 select와 같다. */
export function Select({ className = '', ...props }: ComponentProps<'select'>) {
  return (
    <span className={`relative block ${className}`}>
      <select
        {...props}
        className={`${inputClass} appearance-none truncate pr-9 font-medium`}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center font-num text-brand"
      >
        ▾
      </span>
    </span>
  );
}
