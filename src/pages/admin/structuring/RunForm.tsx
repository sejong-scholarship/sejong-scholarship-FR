import { type FormEvent, useState } from 'react';
import {
  type CreateStructuringRun,
  type StructuringSource,
  structuringErrorMessage,
  useCreateStructuringRun,
} from '../../../api/structuring';

export const MAX_LIMIT = 2000;

/** 실행 요청 폼 → ADM-S1. 진행 중인 실행이 있으면 비활성. */
export function RunForm({ hasActive }: { hasActive: boolean }) {
  const create = useCreateStructuringRun();
  const [source, setSource] = useState<'' | StructuringSource>('');
  const [limit, setLimit] = useState('50');
  const [batch, setBatch] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);

  const limitNum = Number(limit);
  const limitValid =
    Number.isInteger(limitNum) && limitNum >= 1 && limitNum <= MAX_LIMIT;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!limitValid) return;
    const body: CreateStructuringRun = { limit: limitNum, batch, retryFailed };
    if (source) body.source = source;
    create.mutate(body);
  };

  return (
    <section
      aria-labelledby="structuring-form"
      className="mt-4 rounded border border-gray-200 p-4"
    >
      <h2 id="structuring-form" className="mb-3 text-lg font-semibold">
        구조화 요청
      </h2>
      <form onSubmit={onSubmit} noValidate className="space-y-3">
        <div className="flex flex-wrap gap-4">
          <label className="block text-sm">
            <span className="block text-gray-700">출처</span>
            <select
              value={source}
              onChange={(e) =>
                setSource(e.target.value as '' | StructuringSource)
              }
              className="mt-1 rounded border border-gray-300 px-2 py-1"
            >
              <option value="">전체</option>
              <option value="sejong_board">세종대 게시판</option>
              <option value="kosaf_api">한국장학재단</option>
              <option value="manual">수동</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="block text-gray-700">최대 건수</span>
            <input
              type="number"
              min={1}
              max={MAX_LIMIT}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              aria-invalid={!limitValid}
              className="mt-1 w-28 rounded border border-gray-300 px-2 py-1"
            />
          </label>
        </div>
        {!limitValid && (
          <p role="alert" className="text-sm text-red-700">
            최대 건수는 1 이상 {MAX_LIMIT} 이하의 정수여야 합니다.
          </p>
        )}
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={batch}
            onChange={(e) => setBatch(e.target.checked)}
            className="mt-1"
          />
          <span>
            배치로 실행
            <span className="block text-xs text-gray-600">
              비용 50% 할인, 결과까지 최대 24시간 걸립니다. 배치를 제출한 뒤에는
              취소할 수 없습니다.
            </span>
          </span>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={retryFailed}
            onChange={(e) => setRetryFailed(e.target.checked)}
          />
          실패한 공고도 다시 포함
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={hasActive || !limitValid || create.isPending}
            className="rounded bg-gray-900 px-4 py-1.5 text-white disabled:opacity-50"
          >
            예상 비용 계산
          </button>
          {hasActive && (
            <span className="text-sm text-gray-600">
              진행 중인 구조화 실행이 있어 새로 요청할 수 없습니다.
            </span>
          )}
        </div>
        {create.isError && (
          <p role="alert" className="text-sm text-red-700">
            {structuringErrorMessage(create.error)}
          </p>
        )}
      </form>
    </section>
  );
}
