import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { checkAdminSession } from '../../api/admin';

type Props = {
  /** 확인된 키를 넘긴다 */
  onVerified: (key: string) => void;
  /** 처음부터 보여줄 오류 (저장된 키가 거부된 경우 등) */
  initialError?: string;
};

type FormValues = { adminKey: string };

/** ADR-007(임시) 관리자 키 입력. GET /admin/session으로 확인한 뒤에만 저장한다. */
export function AdminKeyForm({ onVerified, initialError }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ defaultValues: { adminKey: '' } });
  const [error, setError] = useState<string | undefined>(initialError);

  const onSubmit = handleSubmit(async ({ adminKey }) => {
    setError(undefined);
    const key = adminKey.trim();
    try {
      if (await checkAdminSession(key)) onVerified(key);
      else setError('관리자 키가 맞지 않습니다. 다시 확인해 주세요.');
    } catch {
      setError('서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
    }
  });

  return (
    <section className="mx-auto max-w-sm">
      <h1 className="mb-2 text-xl font-bold">관리자</h1>
      <p className="mb-4 text-sm text-gray-600">
        관리자 키를 입력하세요. 이 탭을 닫으면 키는 지워집니다.
      </p>
      <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-3">
        <div>
          <label htmlFor="admin-key" className="block text-sm font-medium">
            관리자 키
          </label>
          <input
            id="admin-key"
            type="password"
            autoComplete="off"
            className="mt-1 w-full rounded border border-gray-300 px-2 py-1"
            aria-invalid={errors.adminKey ? true : undefined}
            {...register('adminKey', {
              validate: (v) => v.trim() !== '' || '관리자 키를 입력하세요.',
            })}
          />
          {errors.adminKey && (
            <p className="mt-1 text-sm text-red-700">
              {errors.adminKey.message}
            </p>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-gray-900 px-3 py-1 text-white disabled:opacity-50"
        >
          {isSubmitting ? '확인 중…' : '확인'}
        </button>
      </form>
    </section>
  );
}
