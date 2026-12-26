import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  portalErrorMessage,
  STUDENT_ID_PATTERN,
  verifyByPortal,
  type PortalPrefill,
} from '../../api/studentVerification';
import { buttonClass, Field, inputClass } from '../../components/Field';

type Values = { studentId: string; password: string };

type Props = {
  onVerified: (prefill: PortalPrefill) => void;
  /** 포털을 쓸 수 없을 때 (503) 학교 메일 카드로 안내 */
  onUnavailable: (failure: { message: string; locked: boolean }) => void;
  /** 포털 계정이 잠긴 것으로 확인되면 제출을 막는다 */
  locked?: boolean;
};

/**
 * 포털 인증 폼. 비밀번호는 이 요청 한 곳에서만 쓰고,
 * 제출하는 즉시 입력란에서 지운다 (성공·실패 모두). 상태·스토리지·URL·캐시에 두지 않는다.
 * useMutation은 변수를 캐시에 보관하므로 쓰지 않는다.
 */
export function PortalForm({
  onVerified,
  onUnavailable,
  locked = false,
}: Props) {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ defaultValues: { studentId: '', password: '' } });
  const [error, setError] = useState<string>();

  const onSubmit = handleSubmit(async ({ studentId, password }) => {
    setError(undefined);
    setValue('password', '', { shouldValidate: false });
    try {
      const res = await verifyByPortal(studentId.trim(), password);
      setValue('studentId', '');
      onVerified(res.prefill);
    } catch (err) {
      const failure = portalErrorMessage(err);
      setError(failure.message);
      if (failure.fallbackToEmail)
        onUnavailable({ message: failure.message, locked: !!failure.locked });
    }
  });

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      noValidate
      autoComplete="off"
      aria-label="포털 인증"
      className="flex flex-col gap-5"
    >
      <ul className="list-disc space-y-1 pl-5 text-[13px] text-muted">
        <li>비밀번호는 인증에만 한 번 쓰고 저장하지 않습니다.</li>
        <li>여러 번 틀리면 포털 계정이 잠길 수 있습니다.</li>
      </ul>
      <Field
        id="portal-student-id"
        label="학번"
        hint="숫자 6~12자리"
        error={errors.studentId?.message}
      >
        <input
          id="portal-student-id"
          inputMode="numeric"
          autoComplete="off"
          className={inputClass}
          aria-invalid={errors.studentId ? true : undefined}
          {...register('studentId', {
            validate: (v) =>
              STUDENT_ID_PATTERN.test(v.trim()) ||
              '학번은 숫자 6~12자리로 입력하세요.',
          })}
        />
      </Field>
      <Field
        id="portal-password"
        label="포털 비밀번호"
        error={errors.password?.message}
      >
        <input
          id="portal-password"
          type="password"
          autoComplete="off"
          className={inputClass}
          aria-invalid={errors.password ? true : undefined}
          {...register('password', {
            required: '포털 비밀번호를 입력하세요.',
          })}
        />
      </Field>
      {error && (
        <p role="alert" className="text-[13px] text-brand">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting || locked}
        className={buttonClass}
      >
        {isSubmitting ? '인증 중…' : '포털로 인증하기'}
      </button>
    </form>
  );
}
