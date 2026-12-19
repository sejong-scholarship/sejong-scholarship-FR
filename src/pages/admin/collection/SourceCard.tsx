import { FormProvider, useForm } from 'react-hook-form';
import { useAdminSession } from '../../../admin/admin-session-context';
import {
  type CollectionSource,
  isActive,
  runFromConflict,
  useCollectionRuns,
  useCreateCollectionRun,
} from '../../../api/admin';
import { ActiveRunPanel } from './ActiveRunPanel';
import { readResult } from './format';
import { OptionsFields } from './OptionsFields';
import {
  emptyOptionsForm,
  type OptionsFormValues,
  toOptions,
} from './options-form';

type Props = {
  source: CollectionSource;
  label: string;
  /** 게시판형 출처인지 (첨부·최대 페이지 옵션 표시) */
  board?: boolean;
};

type FormValues = { options: OptionsFormValues };

/** 출처 하나: "지금 수집" + 옵션, 진행 중이면 진행 상황·취소 (PRD-003 §3-5) */
export function SourceCard({ source, label, board = true }: Props) {
  const { username } = useAdminSession();
  const runs = useCollectionRuns(source);
  const create = useCreateCollectionRun();
  const form = useForm<FormValues>({
    defaultValues: { options: emptyOptionsForm },
  });
  const { handleSubmit } = form;

  const list = runs.data ?? [];
  // 목록은 최신순. 409로 받은 기존 실행도 캐시에 들어가 있다.
  const active = list.find(isActive);
  const lastFinished = list.find((r) => !isActive(r) && r.result);
  const lastAttachments = lastFinished
    ? readResult(lastFinished)?.attachmentsEnabled
    : undefined;
  const headingId = `source-${source}`;

  const onSubmit = handleSubmit((values) => {
    create.mutate({
      source,
      requestedBy: username,
      options: toOptions(values.options),
    });
  });

  // 409 RUN_IN_PROGRESS 안내는 그 실행이 진행 중인 동안만 보여준다.
  let createError: string | null = null;
  if (create.isError) {
    if (!runFromConflict(create.error)) createError = create.error.message;
    else if (active)
      createError = create.error.message || '이미 실행 중인 수집이 있습니다';
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded border border-gray-200 p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={headingId} className="text-lg font-semibold">
          {label}
        </h2>
        {board && (
          <span className="text-xs text-gray-500">
            최근 실행의 첨부 수집:{' '}
            {lastAttachments === undefined
              ? '기록 없음'
              : lastAttachments
                ? '적용됨'
                : '꺼짐'}
          </span>
        )}
      </div>

      <FormProvider {...form}>
        <form
          onSubmit={(e) => void onSubmit(e)}
          noValidate
          className="mt-3 space-y-3"
        >
          <OptionsFields idPrefix={`run-${source}`} board={board} />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={Boolean(active) || runs.isPending || create.isPending}
              className="rounded bg-gray-900 px-4 py-1.5 text-white disabled:opacity-50"
            >
              지금 수집
            </button>
            {active && (
              <span className="text-sm text-gray-600">
                이미 실행 중인 수집이 있어 새로 요청할 수 없습니다.
              </span>
            )}
          </div>
          {createError && (
            <p role="alert" className="text-sm text-red-700">
              {createError}
            </p>
          )}
        </form>
      </FormProvider>

      {active && <ActiveRunPanel run={active} />}
    </section>
  );
}
