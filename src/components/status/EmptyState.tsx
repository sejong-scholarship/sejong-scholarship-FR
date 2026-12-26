import type { ReactNode } from 'react';

type Props = {
  title: string;
  description?: string;
  /** 다음 행동으로 이끄는 링크·버튼 (예: 프로필 입력하기) */
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: Props) {
  return (
    <div className="flex flex-col items-start gap-2.5 border-b border-line py-5">
      <p className="text-[16px] font-bold">{title}</p>
      {description && <p className="leading-[21px]">{description}</p>}
      {action}
    </div>
  );
}
