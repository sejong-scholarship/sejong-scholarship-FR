import { useState, useSyncExternalStore } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import {
  getAdminSessionState,
  isSessionValid,
  safeAdminNext,
  startAdminSession,
  subscribeAdminSession,
} from '../../admin/admin-session';
import { loginAdmin, loginErrorMessage } from '../../api/adminAuth';
import { buttonClass, Field, inputClass } from '../../components/Field';

type Values = { username: string; password: string };

/** 관리자 로그인. 성공하면 `next`(/admin 아래 경로만 허용)로 돌아간다. */
export function AdminLoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeAdminNext(params.get('next'));
  const { session, expired } = useSyncExternalStore(
    subscribeAdminSession,
    getAdminSessionState,
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ defaultValues: { username: '', password: '' } });
  const [error, setError] = useState<string>();

  if (isSessionValid(session)) return <Navigate to={next} replace />;

  const onSubmit = handleSubmit(async ({ username, password }) => {
    setError(undefined);
    try {
      const result = await loginAdmin(username.trim(), password);
      startAdminSession(result.accessToken, result.username, result.expiresIn);
      void navigate(next, { replace: true });
    } catch (err) {
      setError(loginErrorMessage(err));
    }
  });

  return (
    <section className="mx-auto max-w-sm">
      <h1 className="mb-4 text-xl font-bold">관리자 로그인</h1>
      {expired && (
        <p role="status" className="mb-3 text-sm text-gray-700">
          로그인이 만료되었습니다. 다시 로그인하세요.
        </p>
      )}
      <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-3">
        <Field
          id="admin-username"
          label="아이디"
          error={errors.username?.message}
        >
          <input
            id="admin-username"
            type="text"
            autoComplete="username"
            className={inputClass}
            aria-invalid={errors.username ? true : undefined}
            {...register('username', {
              validate: (v) => v.trim() !== '' || '아이디를 입력하세요.',
            })}
          />
        </Field>
        <Field
          id="admin-password"
          label="비밀번호"
          error={errors.password?.message}
        >
          <input
            id="admin-password"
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
        <button type="submit" disabled={isSubmitting} className={buttonClass}>
          {isSubmitting ? '로그인 중…' : '로그인'}
        </button>
      </form>
    </section>
  );
}
