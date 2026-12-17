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
      className="rounded border border-red-200 bg-red-50 p-4 text-center"
    >
      <p className="font-medium text-red-800">{title}</p>
      <p className="mt-1 text-sm text-red-700">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded bg-red-700 px-3 py-1 text-sm text-white hover:bg-red-800"
        >
          다시 시도
        </button>
      )}
    </div>
  );
}
