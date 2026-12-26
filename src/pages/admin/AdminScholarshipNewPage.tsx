import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { useCreateNotice, validateFiles } from '../../api/adminNotices';
import { ApiError } from '../../api/client';
import { buttonClass, Field, inputClass } from '../../components/Field';

type Values = {
  title: string;
  organization: string;
  url: string;
  bodyText: string;
};

// PRD-003 공고 수동 등록
export function AdminScholarshipNewPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    defaultValues: { title: '', organization: '', url: '', bodyText: '' },
  });
  const create = useCreateNotice();
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string>();
  const [serverError, setServerError] = useState<string>();
  const [createdId, setCreatedId] = useState<string>();

  const onFiles = (list: FileList | null) => {
    const picked = list ? Array.from(list) : [];
    setFileError(validateFiles(picked));
    setFiles(picked);
  };

  const onSubmit = handleSubmit(async (v) => {
    setServerError(undefined);
    setCreatedId(undefined);
    const problem = validateFiles(files);
    if (problem) return setFileError(problem);
    try {
      const notice = await create.mutateAsync({ ...v, files });
      setCreatedId(notice.id);
      reset();
      setFiles([]);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'FILE_REJECTED')
        setServerError(`첨부파일이 거부되었습니다: ${err.message}`);
      else if (err instanceof ApiError && err.status === 400)
        setServerError(`입력을 확인하세요: ${err.message}`);
      else setServerError('등록하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  });

  return (
    <section className="max-w-xl">
      <h1 className="mb-4 text-xl font-bold">공고 수동 등록</h1>
      <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-3">
        <Field id="notice-title" label="제목" error={errors.title?.message}>
          <input
            id="notice-title"
            className={inputClass}
            {...register('title', {
              validate: (v) =>
                (v.trim() !== '' && v.length <= 500) ||
                '제목을 입력하세요. (500자 이하)',
            })}
          />
        </Field>
        <Field
          id="notice-org"
          label="출처 기관 (선택)"
          error={errors.organization?.message}
        >
          <input
            id="notice-org"
            className={inputClass}
            {...register('organization', {
              validate: (v) => v.length <= 200 || '200자 이하로 입력하세요.',
            })}
          />
        </Field>
        <Field
          id="notice-url"
          label="원문 URL (선택)"
          error={errors.url?.message}
        >
          <input
            id="notice-url"
            className={inputClass}
            {...register('url', {
              validate: (v) =>
                v.trim() === '' ||
                /^https?:\/\/\S+$/.test(v.trim()) ||
                'http 또는 https 주소를 입력하세요.',
            })}
          />
        </Field>
        <Field id="notice-body" label="본문" error={errors.bodyText?.message}>
          <textarea
            id="notice-body"
            rows={8}
            className={`${inputClass} h-auto! py-3`}
            {...register('bodyText', {
              validate: (v) => v.trim() !== '' || '본문을 입력하세요.',
            })}
          />
        </Field>
        <Field
          id="notice-files"
          label="첨부 PDF (선택)"
          hint="최대 3개, 파일당 20MB. 텍스트만 추출해 저장하고 원본은 저장하지 않습니다."
          error={fileError}
        >
          <input
            id="notice-files"
            type="file"
            accept=".pdf,application/pdf"
            multiple
            onChange={(e) => onFiles(e.target.files)}
          />
        </Field>
        {serverError && (
          <p role="alert" className="text-sm text-red-700">
            {serverError}
          </p>
        )}
        {createdId && (
          <p role="status" className="text-sm">
            등록했습니다.{' '}
            <Link to={`/admin/review/${createdId}`} className="underline">
              검수 화면에서 보기
            </Link>
          </p>
        )}
        <button
          type="submit"
          disabled={create.isPending}
          className={buttonClass}
        >
          {create.isPending ? '등록 중…' : '등록'}
        </button>
      </form>
    </section>
  );
}
