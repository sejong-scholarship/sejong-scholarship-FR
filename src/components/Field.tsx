import type { ReactNode } from 'react';

export const inputClass =
  'mt-1 w-full rounded border border-gray-300 px-2 py-1 disabled:bg-gray-100';
export const buttonClass =
  'rounded bg-gray-900 px-3 py-1 text-white disabled:opacity-50';
export const subButtonClass =
  'rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-100 disabled:opacity-50';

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
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
