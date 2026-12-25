import { useFormContext } from 'react-hook-form';
import {
  type OptionsFormValues,
  validateMaxPages,
  validateSince,
} from './options-form';

type Props = {
  /** 같은 화면의 폼끼리 id가 겹치지 않게 */
  idPrefix: string;
  /** false면 최대 페이지·첨부파일 입력과 첨부 안내를 숨긴다 (API 출처) */
  board?: boolean;
};

/** 수집 옵션 칸. 부모 폼은 FormProvider로 감싸고 값 모양은 { options: OptionsFormValues }. */
export function OptionsFields({ idPrefix, board = true }: Props) {
  const {
    register,
    formState: { errors },
  } = useFormContext<{ options: OptionsFormValues }>();
  const id = (name: string) => `${idPrefix}-${name}`;
  const optionErrors = errors.options;

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">수집 옵션</legend>
      <div className="flex flex-wrap gap-4">
        {board && (
          <div>
            <label htmlFor={id('max-pages')} className="block text-sm">
              최대 페이지
            </label>
            <input
              id={id('max-pages')}
              type="number"
              min={1}
              max={100}
              inputMode="numeric"
              placeholder="기본값"
              className="mt-1 w-28 rounded border border-gray-300 px-2 py-1"
              aria-invalid={optionErrors?.maxPages ? true : undefined}
              {...register('options.maxPages', { validate: validateMaxPages })}
            />
            {optionErrors?.maxPages && (
              <p className="mt-1 text-sm text-red-700">
                {optionErrors.maxPages.message}
              </p>
            )}
          </div>
        )}
        <div>
          <label htmlFor={id('since')} className="block text-sm">
            이 날짜 이후 공고만
          </label>
          <input
            id={id('since')}
            type="date"
            className="mt-1 rounded border border-gray-300 px-2 py-1"
            aria-invalid={optionErrors?.since ? true : undefined}
            {...register('options.since', { validate: validateSince })}
          />
          {optionErrors?.since && (
            <p className="mt-1 text-sm text-red-700">
              {optionErrors.since.message}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-1">
          <input type="checkbox" {...register('options.onlyNew')} />새 글만
        </label>
        {board && (
          <label className="flex items-center gap-1">
            <input type="checkbox" {...register('options.attachments')} />
            첨부파일 수집 요청
          </label>
        )}
      </div>
      {board && (
        <p className="text-xs text-gray-500">
          실제 첨부 수집은 워커 설정(<code>SEJONG_ATTACHMENTS_ENABLED</code>)이
          최종 결정합니다. 학교 측 허가 전에는 꺼 둡니다 (ADR-009).
        </p>
      )}
    </fieldset>
  );
}
