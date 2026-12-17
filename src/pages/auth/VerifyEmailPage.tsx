import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ApiError } from '../../api/client';
import { authErrorMessage, verifyEmail } from '../../api/auth';
import { LoadingState } from '../../components/status';

// 토큰은 한 번만 쓸 수 있어서 StrictMode의 이중 실행에도 요청은 한 번만 보낸다.
// 결과는 성공과 확정 실패(400)만 캐시하고, 네트워크·서버 오류는 다시 열면 재시도한다.
const attempts = new Map<string, Promise<void>>();

type State =
  { kind: 'loading' } | { kind: 'ok' } | { kind: 'error'; message: string };

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [state, setState] = useState<State>(
    token
      ? { kind: 'loading' }
      : { kind: 'error', message: '인증 링크가 올바르지 않습니다.' },
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    let attempt = attempts.get(token);
    if (!attempt) {
      const request = verifyEmail(token);
      attempt = request;
      attempts.set(token, request);
      request.catch((err: unknown) => {
        const settled = err instanceof ApiError && err.status === 400;
        if (!settled && attempts.get(token) === request) attempts.delete(token);
      });
    }
    attempt.then(
      () => !cancelled && setState({ kind: 'ok' }),
      (err: unknown) =>
        !cancelled &&
        setState({
          kind: 'error',
          message: authErrorMessage(
            err,
            '인증하지 못했습니다. 잠시 후 다시 시도해 주세요.',
          ),
        }),
    );
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <section className="mx-auto max-w-md space-y-3">
      <h1 className="text-xl font-bold">메일 인증</h1>
      {state.kind === 'loading' && <LoadingState label="인증 중…" />}
      {state.kind === 'ok' && (
        <>
          <p role="status">
            메일 인증이 완료되었습니다. 이제 로그인할 수 있습니다.
          </p>
          <Link to="/login" className="underline">
            로그인하기
          </Link>
        </>
      )}
      {state.kind === 'error' && (
        <>
          <p role="alert" className="text-red-700">
            {state.message}
          </p>
          <p className="text-sm text-gray-600">
            로그인 화면에서 인증 메일을 다시 받을 수 있습니다.
          </p>
          <Link to="/login" className="underline">
            로그인 화면으로
          </Link>
        </>
      )}
    </section>
  );
}
