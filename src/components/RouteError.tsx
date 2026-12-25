import { ErrorState } from './status';

/** 라우트 렌더 중 예외가 나면 보여 주는 화면. */
export function RouteError() {
  return (
    <div className="mx-auto max-w-4xl p-4">
      <ErrorState
        title="화면을 표시하지 못했습니다"
        onRetry={() => window.location.reload()}
      />
    </div>
  );
}
