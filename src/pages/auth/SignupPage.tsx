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
  linkButtonClass,
  subButtonClass,
} from '../../components/Field';
import mailIcon from '../../assets/icons/mail-32-red.svg';
import {
  AccountPage,
  AccountPrompt,
  NoticeIcon,
  NoticePage,
} from './AuthParts';

type Values = { email: string; password: string; confirm: string };

const byteLength = (s: string) => new TextEncoder().encode(s).length;

export function SignupPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    defaultValues: { email: '', password: '', confirm: '' },
  });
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
      <NoticePage title="메일 인증">
        <NoticeIcon src={mailIcon} />
        <p>
          <strong className="font-num">{sentTo}</strong>로 인증 메일을
          보냈습니다.
          <br />
          메일의 링크를 열고 비밀번호를 한 번 더 입력하면 인증이 끝납니다.
          <br />
          인증 후 로그인해 주세요.
        </p>
        <Link to="/login" className={`${linkButtonClass} w-full`}>
          로그인하러 가기
        </Link>
        <button
          type="button"
          onClick={() => void onResend()}
          className={`${subButtonClass} w-full`}
        >
          인증 메일 다시 보내기
        </button>
        {resendNote && (
          <p role="status" className="text-[13px] text-muted">
            {resendNote}
          </p>
        )}
      </NoticePage>
    );
  }

  return (
    <AccountPage title="회원가입">
      <form
        onSubmit={(e) => void onSubmit(e)}
        noValidate
        className="flex flex-col gap-5"
      >
        <p className="text-[13px] text-muted">
          평소 쓰는 메일로 가입할 수 있습니다. 인증 메일을 받으면 링크를 열고
          비밀번호를 한 번 더 입력해 가입을 마치세요. 맞춤 판정은 로그인 후
          재학생 인증을 마치면 쓸 수 있습니다.
        </p>
        <Field id="signup-email" label="이메일" error={errors.email?.message}>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            className={`${inputClass} font-num`}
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
            placeholder="비밀번호"
            className={inputClass}
            aria-invalid={errors.password ? true : undefined}
            {...register('password', {
              deps: ['confirm'],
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
        <Field
          id="signup-confirm"
          label="비밀번호 확인"
          error={errors.confirm?.message}
        >
          <input
            id="signup-confirm"
            type="password"
            autoComplete="new-password"
            placeholder="비밀번호 확인"
            className={inputClass}
            aria-invalid={errors.confirm ? true : undefined}
            aria-describedby={
              errors.confirm ? 'signup-confirm-error' : undefined
            }
            {...register('confirm', {
              validate: (v, form) =>
                v === form.password || '비밀번호가 서로 다릅니다.',
            })}
          />
        </Field>
        {error && (
          <p role="alert" className="text-[13px] text-brand">
            {error}
          </p>
        )}
        <p className="text-[13px] text-muted">
          가입하면 만 14세 이상이며{' '}
          <Link to="/terms" target="_blank" className="font-medium underline">
            이용약관
          </Link>
          에 동의하는 것으로 봅니다. 개인정보를 어떻게 다루는지는{' '}
          <Link to="/privacy" target="_blank" className="font-medium underline">
            개인정보 처리방침
          </Link>
          에 있습니다.
        </p>
        <button type="submit" disabled={isSubmitting} className={buttonClass}>
          {isSubmitting ? '가입 중…' : '가입하고 인증 메일 받기'}
        </button>
        <AccountPrompt
          question="이미 계정이 있나요?"
          to="/login"
          label="로그인"
        />
      </form>
    </AccountPage>
  );
}
