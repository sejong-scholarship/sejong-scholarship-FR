import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { ApiError } from '../../api/client';
import {
  MAX_VERIFY_PASSWORD_LENGTH,
  authErrorMessage,
  verifyEmail,
} from '../../api/auth';
import {
  buttonClass,
  Field,
  inputClass,
  linkButtonClass,
} from '../../components/Field';
import mailIcon from '../../assets/icons/mail-32-red.svg';
import { NoticeIcon, NoticePage } from './AuthParts';

type Values = { password: string };

type Failure = { message: string; mismatch: boolean };

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');

  return (
    <NoticePage title="메일 인증">
      <NoticeIcon src={mailIcon} />
      {token ? (
        // 다른 링크로 바뀌면 입력과 결과를 처음부터 다시 시작한다
        <VerifyForm key={token} token={token} />
      ) : (
        <LinkFailed message="인증 링크가 올바르지 않습니다." />
      )}
    </NoticePage>
  );
}

/** 링크를 더 쓸 수 없는 상태 */
function LinkFailed({ message }: { message: string }) {
  return (
    <>
      <p role="alert" className="text-brand">
        {message}
      </p>
      <p className="text-[14px] text-muted">
        로그인 화면에서 인증 메일을 다시 받을 수 있습니다.
      </p>
      <Link to="/login" className={`${linkButtonClass} w-full`}>
        로그인 화면으로
      </Link>
    </>
  );
}

// 페이지를 여는 것만으로는 인증하지 않는다. 비밀번호를 입력해 제출해야 요청한다.
function VerifyForm({ token }: { token: string }) {
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<Values>({ defaultValues: { password: '' } });
  const [done, setDone] = useState(false);
  const [expired, setExpired] = useState<string>();
  const [failure, setFailure] = useState<Failure>();
  // react-hook-form의 isSubmitting은 겹친 제출이 먼저 끝나면 풀리므로 직접 관리한다.
  // ref는 다시 그려지기 전에 연달아 온 제출까지 막는다.
  const sending = useRef(false);
  const [pending, setPending] = useState(false);

  const submit = async ({ password }: Values) => {
    if (sending.current) return;
    sending.current = true;
    setPending(true);
    setFailure(undefined);
    try {
      await verifyEmail(token, password);
      setDone(true);
    } catch (err) {
      const message = authErrorMessage(
        err,
        '인증하지 못했습니다. 잠시 후 다시 시도해 주세요.',
      );
      const code = err instanceof ApiError ? err.code : undefined;
      if (code === 'TOKEN_INVALID') {
        setExpired(message);
      } else {
        const mismatch = code === 'PASSWORD_MISMATCH';
        setFailure({ message, mismatch });
        if (mismatch) setFocus('password', { shouldSelect: true });
      }
    } finally {
      sending.current = false;
      setPending(false);
    }
  };

  if (done)
    return (
      <>
        <p role="status">
          메일 인증이 완료되었습니다.
          <br />
          이제 로그인할 수 있습니다.
        </p>
        <Link to="/login" className={`${linkButtonClass} w-full`}>
          로그인하러 가기
        </Link>
      </>
    );
  if (expired) return <LinkFailed message={expired} />;

  const describedBy = errors.password
    ? 'verify-password-error'
    : failure?.mismatch
      ? 'verify-failure'
      : undefined;

  return (
    <>
      <p>가입할 때 정한 비밀번호를 입력하면 인증이 완료됩니다.</p>
      <p className="text-[14px] text-muted">
        본인이 가입하지 않았는데 메일을 받았다면 아무것도 입력하지 마세요.
      </p>
      <form
        onSubmit={(e) => void handleSubmit(submit)(e)}
        noValidate
        className="flex w-full flex-col gap-5"
      >
        <Field
          id="verify-password"
          label="비밀번호"
          error={errors.password?.message}
        >
          <input
            id="verify-password"
            type="password"
            autoComplete="current-password"
            className={inputClass}
            aria-invalid={describedBy ? true : undefined}
            aria-describedby={describedBy}
            {...register('password', {
              validate: (v) => {
                if (v === '') return '비밀번호를 입력하세요.';
                if (v.length > MAX_VERIFY_PASSWORD_LENGTH)
                  return `비밀번호가 너무 깁니다 (${MAX_VERIFY_PASSWORD_LENGTH}자 이하).`;
                return true;
              },
            })}
          />
        </Field>
        {failure && (
          <p
            id="verify-failure"
            role="alert"
            className="text-[13px] text-brand"
          >
            {failure.message}
          </p>
        )}
        {failure?.mismatch && (
          <p className="text-[13px] text-muted">
            비밀번호가 기억나지 않으면{' '}
            <Link to="/signup" className="underline">
              다시 가입
            </Link>
            할 수 있습니다.
          </p>
        )}
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? '인증 중…' : '인증하기'}
        </button>
      </form>
    </>
  );
}
