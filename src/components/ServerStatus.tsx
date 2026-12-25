import { useHealth } from '../api/health';

/** 레이아웃 하단의 BE 연결 상태. React Query 사용 예시. */
export function ServerStatus() {
  const { data, isPending, isError, refetch } = useHealth();

  if (isPending) return <span role="status">서버 확인 중…</span>;
  if (isError) {
    return (
      <span>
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
  if (data.status === 'ok') return <span>서버 정상</span>;
  return <span>서버 오류 (DB {data.db === 'up' ? '정상' : '연결 끊김'})</span>;
}
