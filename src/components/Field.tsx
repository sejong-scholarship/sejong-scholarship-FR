import type { ReactNode } from 'react';

export const inputClass =
  'h-12 w-full rounded border border-control bg-white px-3.5 text-[14px] text-ink placeholder:text-placeholder disabled:bg-surface disabled:text-muted aria-invalid:border-brand';
const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded border px-5 py-[13px] text-[14px] font-bold disabled:opacity-50';
export const buttonClass = `${buttonBase} border-brand bg-brand text-white enabled:hover:border-brand-dark enabled:hover:bg-brand-dark`;
export const subButtonClass = `${buttonBase} border-control bg-white text-ink enabled:hover:bg-surface`;
/** 버튼 모양의 링크 */
export const linkButtonClass = `${buttonBase} border-brand bg-brand text-white hover:border-brand-dark hover:bg-brand-dark`;
export const subLinkButtonClass = `${buttonBase} border-control bg-white text-ink hover:bg-surface`;

type Props = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
};

/** 라벨 · 입력 · 힌트 · 오류를 묶는다. 입력에는 같은 id를 단다. */
export function Field({ id, label, error, hint, children }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-[13px] font-bold">
        {label}
      </label>
      {children}
      {hint && <p className="text-[12px] text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-[13px] text-brand">
          {error}
        </p>
      )}
    </div>
  );
}
