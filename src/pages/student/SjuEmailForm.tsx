import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  emailRequestErrorMessage,
  requestSjuEmail,
  SJU_EMAIL_PATTERN,
} from '../../api/studentVerification';
import { buttonClass, Field, inputClass } from '../../components/Field';

export function SjuEmailForm({
  onVerified,
}: {
  /** 메일 확인 없이 바로 인증됐을 때 (BE가 메일 인증을 끈 경우) */
  onVerified: () => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ sjuEmail: string }>({ defaultValues: { sjuEmail: '' } });
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();

  const onSubmit = handleSubmit(async ({ sjuEmail }) => {
    setError(undefined);
    try {
      const mailCheck = await requestSjuEmail(sjuEmail.trim());
      if (mailCheck) setSentTo(sjuEmail.trim());
      else await onVerified();
    } catch (err) {
      setError(emailRequestErrorMessage(err));
    }
  });

  if (sentTo)
    return (
      <div className="space-y-2" role="status">
        <h3 className="font-semibold">메일을 확인하세요</h3>
        <p className="text-sm">
          <strong>{sentTo}</strong>로 인증 링크를 보냈습니다. 링크를 열면 재학생
          인증이 완료됩니다. 학과·학년은 프로필에서 직접 입력하세요.
        </p>
        {import.meta.env.DEV && (
          <p className="rounded bg-gray-100 p-2 text-sm text-gray-700">
            개발 환경 안내: 로컬에서는 메일이 실제로 나가지 않고, BE 서버 로그에
            인증 링크가 출력됩니다.
          </p>
        )}
      </div>
    );

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      noValidate
      aria-label="학교 메일 인증"
      className="space-y-3"
    >
      <Field
        id="sju-email"
        label="학교 메일 주소"
        hint="@sju.ac.kr 주소만 사용할 수 있습니다."
        error={errors.sjuEmail?.message}
      >
        <input
          id="sju-email"
          type="email"
          autoComplete="email"
          placeholder="student@sju.ac.kr"
          className={inputClass}
          aria-invalid={errors.sjuEmail ? true : undefined}
          {...register('sjuEmail', {
            validate: (v) =>
              SJU_EMAIL_PATTERN.test(v.trim()) ||
              '@sju.ac.kr 주소를 입력하세요.',
          })}
        />
      </Field>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={isSubmitting} className={buttonClass}>
        {isSubmitting ? '요청 중…' : '학교 메일로 인증하기'}
      </button>
    </form>
  );
}
