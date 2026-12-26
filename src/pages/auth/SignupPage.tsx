import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import {
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_LENGTH,
  authErrorMessage,
  resendVerification,
  signup,
} from '../../api/auth';
import { useAuth } from '../../auth/AuthContext';
import {
  buttonClass,
  Field,
  inputClass,
  subButtonClass,
} from '../../components/Field';

type Values = { email: string; password: string };

const byteLength = (s: string) => new TextEncoder().encode(s).length;

export function SignupPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ defaultValues: { email: '', password: '' } });
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const [resendNote, setResendNote] = useState<string>();

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(undefined);
    try {
      const mailCheck = await signup(email.trim(), password);
      if (mailCheck) {
        setSentTo(email.trim());
        return;
      }
    } catch (err) {
      setError(
        authErrorMessage(
          err,
          '가입하지 못했습니다. 잠시 후 다시 시도해 주세요.',
        ),
      );
      return;
    }
    // 메일 인증을 끈 서버: 바로 로그인하고 다음 단계로
    try {
      await login(email.trim(), password);
      void navigate('/verify-student', { replace: true });
    } catch {
      // 이미 있는 계정이어도 가입 응답은 같다
      setError(
        '바로 로그인하지 못했습니다. 이미 가입한 메일이면 기존 비밀번호로 로그인해 주세요.',
      );
    }
  });

  const onResend = async () => {
    setResendNote(undefined);
    try {
      await resendVerification(sentTo ?? getValues('email'));
      setResendNote('인증 메일을 다시 보냈습니다.');
    } catch (err) {
      setResendNote(authErrorMessage(err, '다시 보내지 못했습니다.'));
    }
  };

  if (sentTo) {
    return (
      <section className="mx-auto max-w-md space-y-3">
        <h1 className="text-xl font-bold">메일을 확인하세요</h1>
        <p>
          <strong>{sentTo}</strong>로 인증 메일을 보냈습니다. 메일의 링크를 열고
          비밀번호를 한 번 더 입력하면 가입이 완료됩니다.
        </p>
        {import.meta.env.DEV && (
          <p className="rounded bg-gray-100 p-2 text-sm text-gray-700">
            개발 환경 안내: 로컬에서는 메일이 실제로 나가지 않고, BE 서버 로그에
            인증 링크가 출력됩니다.
          </p>
        )}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void onResend()}
            className={subButtonClass}
          >
            인증 메일 다시 보내기
          </button>
          <Link to="/login" className="text-sm underline">
            로그인으로 가기
          </Link>
        </div>
        {resendNote && (
          <p role="status" className="text-sm text-gray-700">
            {resendNote}
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-sm">
      <h1 className="mb-2 text-xl font-bold">회원가입</h1>
      <p className="mb-4 text-sm text-gray-600">
        평소 쓰는 메일로 가입할 수 있습니다. 인증 메일을 받으면 링크를 열고
        비밀번호를 한 번 더 입력해 가입을 마치세요. 맞춤 판정은 로그인 후 재학생
        인증을 마치면 쓸 수 있습니다.
      </p>
      <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-3">
        <Field id="signup-email" label="이메일" error={errors.email?.message}>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className={inputClass}
            aria-invalid={errors.email ? true : undefined}
            {...register('email', {
              validate: (v) =>
                /^\S+@\S+\.\S+$/.test(v.trim()) ||
                '메일 주소 형식을 확인하세요.',
            })}
          />
        </Field>
        <Field
          id="signup-password"
          label="비밀번호"
          hint={`${MIN_PASSWORD_LENGTH}자 이상, 이메일과 달라야 합니다.`}
          error={errors.password?.message}
        >
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            className={inputClass}
            aria-invalid={errors.password ? true : undefined}
            {...register('password', {
              validate: (v, form) => {
                if (v.length < MIN_PASSWORD_LENGTH)
                  return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이어야 합니다.`;
                if (byteLength(v) > MAX_PASSWORD_BYTES)
                  return `비밀번호가 너무 깁니다 (${MAX_PASSWORD_BYTES}바이트 이하).`;
                if (v.toLowerCase() === form.email.trim().toLowerCase())
                  return '비밀번호는 이메일과 달라야 합니다.';
                return true;
              },
            })}
          />
        </Field>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={isSubmitting} className={buttonClass}>
            {isSubmitting ? '가입 중…' : '가입하기'}
          </button>
          <Link to="/login" className="text-sm underline">
            이미 계정이 있어요
          </Link>
        </div>
      </form>
    </section>
  );
}
