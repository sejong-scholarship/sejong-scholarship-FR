import { useHealth } from '../api/health';

/** 서버에 문제가 있을 때만 푸터에 알린다. */
export function ServerStatus() {
  const { data, isPending, isError, refetch } = useHealth();

  if (isPending) return null;
  if (isError) {
    return (
      <span data-server-status>
        서버에 연결할 수 없음{' '}
        <button
          type="button"
          className="underline"
          onClick={() => void refetch()}
        >
          다시 확인
        </button>
      </span>
    );
  }
  if (data.status === 'ok') return null;
  return (
    <span data-server-status>
      서버 오류 (DB {data.db === 'up' ? '정상' : '연결 끊김'})
    </span>
  );
}
