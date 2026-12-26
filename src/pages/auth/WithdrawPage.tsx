import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate } from 'react-router';
import { authErrorMessage } from '../../api/auth';
import { useAuth } from '../../auth/AuthContext';
import checkIcon from '../../assets/icons/check-32-red.svg';
import {
  buttonClass,
  Field,
  inputClass,
  linkButtonClass,
  subLinkButtonClass,
} from '../../components/Field';
import { PageContent, PageHero } from '../../components/Page';
import { LoadingState } from '../../components/status';
import { NoticeIcon, NoticePage } from './AuthParts';

const TITLE = '회원 탈퇴';

// 탈퇴하면 로그인이 풀리므로 RequireAuth 밖에 두고, 완료 안내를 이 화면에서 보여준다.
export function WithdrawPage() {
  const { status, user, withdraw } = useAuth();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { password: '' } });

  const onSubmit = handleSubmit(async ({ password }) => {
    setError(undefined);
    try {
      await withdraw(password, () => setDone(true));
    } catch (err) {
      setError(
        (err as { code?: string }).code === 'INVALID_CREDENTIALS'
          ? '비밀번호가 맞지 않습니다.'
          : authErrorMessage(
              err,
              '탈퇴하지 못했습니다. 잠시 후 다시 시도해 주세요.',
            ),
      );
    }
  });

  if (done)
    return (
      <NoticePage title={TITLE}>
        <NoticeIcon src={checkIcon} />
        <p role="status" className="text-center">
          탈퇴했습니다. 계정과 프로필을 지웠습니다.
        </p>
        <Link to="/" className={`${linkButtonClass} w-full`}>
          공고 목록으로 가기
        </Link>
      </NoticePage>
    );
  if (status === 'loading')
    return (
      <PageContent>
        <LoadingState label="로그인 확인 중…" />
      </PageContent>
    );
  if (status === 'anonymous')
    return <Navigate to="/login" replace state={{ from: '/withdraw' }} />;

  return (
    <>
      <PageHero title={TITLE} width="narrow" />
      <PageContent width="narrow">
        <form
          onSubmit={(e) => void onSubmit(e)}
          noValidate
          className="mx-auto flex max-w-[520px] flex-col gap-5 p-5 md:p-11"
        >
          <p className="text-[14px]">
            <strong className="font-num">{user?.email}</strong> 계정을 지웁니다.
          </p>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[14px]">
            <li>
              이메일, 재학생 인증 정보, 성적과 수혜 이력을 포함한 프로필을 바로
              지웁니다.
            </li>
            <li>지운 정보는 되돌릴 수 없습니다.</li>
            <li>
              백업에 남은 정보는 약 14일 뒤 지워집니다. 자세한 내용은{' '}
              <Link to="/privacy" className="font-medium underline">
                개인정보 처리방침
              </Link>
              에 있습니다.
            </li>
          </ul>
          <Field
            id="withdraw-password"
            label="비밀번호"
            hint="본인인지 확인하기 위해 비밀번호를 입력해 주세요."
            error={errors.password?.message}
          >
            <input
              id="withdraw-password"
              type="password"
              autoComplete="current-password"
              maxLength={200}
              className={inputClass}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password ? 'withdraw-password-error' : undefined
              }
              {...register('password', {
                required: '비밀번호를 입력해 주세요.',
              })}
            />
          </Field>
          {error && (
            <p role="alert" className="text-[13px] text-brand">
              {error}
            </p>
          )}
          <button type="submit" disabled={isSubmitting} className={buttonClass}>
            {isSubmitting ? '탈퇴 중…' : '탈퇴하기'}
          </button>
          <Link to="/profile" className={subLinkButtonClass}>
            취소
          </Link>
        </form>
      </PageContent>
    </>
  );
}
