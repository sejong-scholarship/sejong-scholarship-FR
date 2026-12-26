import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { judgmentsKey } from '../../api/judgments';
import { ApiError } from '../../api/client';
import {
  confirmSjuEmail,
  emailConfirmErrorMessage,
} from '../../api/studentVerification';
import { useAuth } from '../../auth/AuthContext';
import { LoadingState } from '../../components/status';
import { linkButtonClass } from '../../components/Field';
import checkIcon from '../../assets/icons/check-32-red.svg';
import mailIcon from '../../assets/icons/mail-32-red.svg';
import { NoticeIcon, NoticePage } from '../auth/AuthParts';

// 토큰은 한 번만 쓸 수 있어 StrictMode의 이중 실행에도 요청은 한 번만 보낸다 (VerifyEmailPage와 같은 방식).
const attempts = new Map<string, Promise<void>>();

type State =
  { kind: 'loading' } | { kind: 'ok' } | { kind: 'error'; message: string };

export function VerifyStudentEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { refreshUser } = useAuth();
  const queryClient = useQueryClient();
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
      const request = confirmSjuEmail(token);
      attempt = request;
      attempts.set(token, request);
      request.catch((err: unknown) => {
        const settled =
          err instanceof ApiError && (err.status === 400 || err.status === 409);
        if (!settled && attempts.get(token) === request) attempts.delete(token);
      });
    }
    attempt.then(
      async () => {
        // 인증 상태를 다시 읽고 판정 캐시도 새로 받는다
        await refreshUser().catch(() => undefined);
        void queryClient.invalidateQueries({ queryKey: judgmentsKey });
        if (!cancelled) setState({ kind: 'ok' });
      },
      (err: unknown) =>
        !cancelled &&
        setState({ kind: 'error', message: emailConfirmErrorMessage(err) }),
    );
    return () => {
      cancelled = true;
    };
  }, [token, refreshUser, queryClient]);

  return (
    <NoticePage
      title={state.kind === 'ok' ? '재학생 인증이 끝났어요' : '학교 메일 인증'}
    >
      {state.kind === 'loading' && (
        <div className="w-full">
          <LoadingState label="인증 중…" />
        </div>
      )}
      {state.kind === 'ok' && (
        <>
          <NoticeIcon src={checkIcon} />
          <p role="status">
            이제 프로필을 입력하면 맞춤 판정을 볼 수 있습니다.
          </p>
          <Link to="/profile" className={`${linkButtonClass} w-full`}>
            프로필 입력하기
          </Link>
        </>
      )}
      {state.kind === 'error' && (
        <>
          <NoticeIcon src={mailIcon} />
          <p role="alert" className="text-brand">
            {state.message}
          </p>
          <Link to="/verify-student" className={`${linkButtonClass} w-full`}>
            재학생 인증 화면으로
          </Link>
        </>
      )}
    </NoticePage>
  );
}
