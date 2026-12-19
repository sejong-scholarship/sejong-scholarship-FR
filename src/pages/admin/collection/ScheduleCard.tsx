import { useState } from 'react';
import { FormProvider, useFieldArray, useForm } from 'react-hook-form';
import {
  type CollectionSchedule,
  type CollectionSource,
  useCollectionSchedules,
  useUpdateCollectionSchedule,
} from '../../../api/admin';
import { ErrorState, LoadingState } from '../../../components/status';
import { formatSeoul } from './format';
import { OptionsFields } from './OptionsFields';
import { fromOptions, type OptionsFormValues, toOptions } from './options-form';

// BE UpdateCollectionScheduleDto와 같은 규칙: HH:MM 24시간, 1~6개, 중복 불가
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const MIN_TIMES = 1;
const MAX_TIMES = 6;
/** 설정 행이 아직 없을 때의 기본값 (PRD-003: 07:00·19:00) */
const DEFAULT_TIMES = ['07:00', '19:00'];

type FormValues = {
  enabled: boolean;
  times: { value: string }[];
  options: OptionsFormValues;
};

function toFormValues(s: CollectionSchedule | undefined): FormValues {
  return {
    enabled: s?.enabled ?? false,
    times: (s?.times.length ? s.times : DEFAULT_TIMES).map((value) => ({
      value,
    })),
    options: fromOptions(s?.options),
  };
}

/** 자동 실행 설정 (PRD-003 §3-5). 시각은 Asia/Seoul. */
export function ScheduleCard({
  source,
  label,
  board = true,
}: {
  source: CollectionSource;
  label: string;
  board?: boolean;
}) {
  const schedules = useCollectionSchedules();
  const headingId = `schedule-${source}`;

  let body;
  if (schedules.isPending)
    body = <LoadingState label="자동 실행 설정을 불러오는 중…" />;
  else if (schedules.isError)
    body = (
      <ErrorState
        message={schedules.error.message}
        onRetry={() => void schedules.refetch()}
      />
    );
  else
    body = (
      <ScheduleForm
        source={source}
        board={board}
        schedule={schedules.data.find((s) => s.source === source)}
      />
    );

  return (
    <section
      aria-labelledby={headingId}
      className="mt-6 rounded border border-gray-200 p-4"
    >
      <h2 id={headingId} className="mb-2 text-lg font-semibold">
        자동 실행{' '}
        <span className="text-sm font-normal text-gray-500">— {label}</span>
      </h2>
      {body}
    </section>
  );
}

function ScheduleForm({
  source,
  schedule,
  board,
}: {
  source: CollectionSource;
  schedule: CollectionSchedule | undefined;
  board: boolean;
}) {
  const update = useUpdateCollectionSchedule();
  const [saved, setSaved] = useState(false);
  const form = useForm<FormValues>({ defaultValues: toFormValues(schedule) });
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = form;
  const { fields, append, remove } = useFieldArray({ control, name: 'times' });

  const onSubmit = handleSubmit((values) => {
    setSaved(false);
    const times = values.times.map((t) => t.value.trim());
    if (new Set(times).size !== times.length) {
      setError('root.times', { message: '같은 시각이 두 번 있습니다' });
      return;
    }
    if (times.length < MIN_TIMES || times.length > MAX_TIMES) {
      setError('root.times', {
        message: `시각은 ${MIN_TIMES}~${MAX_TIMES}개여야 합니다`,
      });
      return;
    }
    update.mutate(
      {
        source,
        body: {
          enabled: values.enabled,
          times,
          options: toOptions(values.options),
        },
      },
      {
        onSuccess: (next) => {
          reset(toFormValues(next));
          setSaved(true);
        },
      },
    );
  });

  const id = (name: string) => `schedule-${source}-${name}`;

  return (
    <FormProvider {...form}>
      <form
        aria-label="자동 실행 설정"
        onSubmit={(e) => void onSubmit(e)}
        noValidate
        className="space-y-3"
      >
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('enabled')} />
          자동 실행 켜기
        </label>

        <fieldset>
          <legend className="text-sm font-medium">실행 시각</legend>
          <p className="text-xs text-gray-500">
            24시간 형식, 하루 1~6개 (한국 시간)
          </p>
          <ul className="mt-2 space-y-2">
            {fields.map((field, index) => {
              const fieldError = errors.times?.[index]?.value;
              return (
                <li key={field.id}>
                  <div className="flex items-center gap-2">
                    <input
                      id={id(`time-${index}`)}
                      type="text"
                      inputMode="numeric"
                      placeholder="07:00"
                      aria-label={`실행 시각 ${index + 1}`}
                      aria-invalid={fieldError ? true : undefined}
                      className="w-24 rounded border border-gray-300 px-2 py-1"
                      {...register(`times.${index}.value`, {
                        validate: (v) =>
                          HHMM.test(v.trim()) ||
                          'HH:MM 형식(00:00~23:59)으로 입력하세요',
                      })}
                    />
                    <button
                      type="button"
                      aria-label={`실행 시각 ${index + 1} 삭제`}
                      onClick={() => remove(index)}
                      disabled={fields.length <= MIN_TIMES}
                      className="rounded border border-gray-300 px-2 py-0.5 text-sm disabled:opacity-40"
                    >
                      삭제
                    </button>
                  </div>
                  {fieldError && (
                    <p className="mt-1 text-sm text-red-700">
                      {fieldError.message}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => append({ value: '' })}
            disabled={fields.length >= MAX_TIMES}
            className="mt-2 rounded border border-gray-300 px-2 py-0.5 text-sm disabled:opacity-40"
          >
            시각 추가
          </button>
          {errors.root?.times && (
            <p className="mt-1 text-sm text-red-700">
              {errors.root.times.message}
            </p>
          )}
        </fieldset>

        <OptionsFields idPrefix={`schedule-${source}`} board={board} />

        {schedule?.lastEnqueuedAt && (
          <p className="text-xs text-gray-500">
            마지막 자동 요청: {formatSeoul(schedule.lastEnqueuedAt)}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={update.isPending}
            className="rounded bg-gray-900 px-4 py-1.5 text-white disabled:opacity-50"
          >
            저장
          </button>
          {saved && !update.isPending && (
            <span className="text-sm text-green-700">저장했습니다</span>
          )}
        </div>
        {update.isError && (
          <p role="alert" className="text-sm text-red-700">
            {update.error.message}
          </p>
        )}
      </form>
    </FormProvider>
  );
}
