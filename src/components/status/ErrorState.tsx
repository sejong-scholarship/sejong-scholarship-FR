import { subButtonClass } from '../Field';

type Props = {
  title?: string;
  message?: string;
  /** 있으면 "다시 시도" 버튼을 보여준다. React Query라면 refetch를 넘긴다. */
  onRetry?: () => void;
};

export function ErrorState({
  title = '문제가 생겼습니다',
  message = '잠시 후 다시 시도해 주세요.',
  onRetry,
}: Props) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-2.5 border-b border-line py-5"
    >
      <p className="text-[16px] font-bold">{title}</p>
      <p className="leading-[21px]">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={subButtonClass}>
          다시 시도
        </button>
      )}
    </div>
  );
}
