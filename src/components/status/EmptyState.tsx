import type { ReactNode } from 'react';

type Props = {
  title: string;
  description?: string;
  /** 다음 행동으로 이끄는 링크·버튼 (예: 프로필 입력하기) */
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: Props) {
  return (
    <div className="rounded border border-dashed border-gray-300 py-10 text-center">
      <p className="font-medium">{title}</p>
      {description && (
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
