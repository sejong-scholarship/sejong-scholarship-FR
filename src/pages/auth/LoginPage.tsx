import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { ApiError } from '../../api/client';
import { authErrorMessage, resendVerification } from '../../api/auth';
import { useAuth } from '../../auth/AuthContext';
import {
  buttonClass,
  Field,
  inputClass,
  subButtonClass,
} from '../../components/Field';

type Values = { email: string; password: string };

export function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ defaultValues: { email: '', password: '' } });
  const [error, setError] = useState<string>();
  const [unverified, setUnverified] = useState(false);
  const [note, setNote] = useState<string>();

  if (status === 'authenticated') return <Navigate to={from} replace />;

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(undefined);
    setNote(undefined);
    setUnverified(false);
    try {
      await login(email.trim(), password);
      void navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setUnverified(true);
        setError(
          '메일 인증이 아직 끝나지 않았습니다. 받은 메일의 링크를 열어 주세요.',
        );
      } else {
        setError(
          authErrorMessage(
            err,
            '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.',
          ),
        );
      }
    }
  });

  const onResend = async () => {
    setNote(undefined);
    try {
      await resendVerification(getValues('email').trim());
      setNote(
        '인증 메일을 다시 보냈습니다. (로컬에서는 BE 로그에 링크가 찍힙니다)',
      );
    } catch (err) {
      setNote(authErrorMessage(err, '다시 보내지 못했습니다.'));
    }
  };

  return (
    <section className="mx-auto max-w-sm">
      <h1 className="mb-4 text-xl font-bold">로그인</h1>
      <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-3">
        <Field
          id="login-email"
          label="세종대 메일"
          error={errors.email?.message}
        >
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            className={inputClass}
            aria-invalid={errors.email ? true : undefined}
            {...register('email', {
              validate: (v) => v.trim() !== '' || '메일 주소를 입력하세요.',
            })}
          />
        </Field>
        <Field
          id="login-password"
          label="비밀번호"
          error={errors.password?.message}
        >
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            className={inputClass}
            aria-invalid={errors.password ? true : undefined}
            {...register('password', {
              validate: (v) => v !== '' || '비밀번호를 입력하세요.',
            })}
          />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        {unverified && (
          <button
            type="button"
            onClick={() => void onResend()}
            className={subButtonClass}
          >
            인증 메일 다시 보내기
          </button>
        )}
        {note && (
          <p role="status" className="text-sm text-gray-700">
            {note}
          </p>
        )}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={isSubmitting} className={buttonClass}>
            {isSubmitting ? '로그인 중…' : '로그인'}
          </button>
          <Link to="/signup" className="text-sm underline">
            회원가입
          </Link>
        </div>
      </form>
    </section>
  );
}
