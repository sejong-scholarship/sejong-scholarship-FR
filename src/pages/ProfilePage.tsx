import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { isNotVerifiedError } from '../api/studentVerification';
import { applyPrefill, readPrefill } from '../profile/prefill';
import { fetchProfile, profileKey, saveProfile } from '../api/profile';
import {
  buttonClass,
  Field,
  inputClass,
  subButtonClass,
} from '../components/Field';
import { ErrorState, LoadingState } from '../components/status';
import { termDisplayName } from '../profile/grades';
import { DEPARTMENTS } from '../profile/departments';
import { useAuth } from '../auth/AuthContext';
import { judgmentsKey } from '../api/judgments';
import { loadClientOnly, saveClientOnly } from '../profile/client-only';
import {
  findDuplicateRegularTerm,
  findLimitExceeded,
  toClientOnly,
  toFormValues,
  toProfilePayload,
  type ProfileFormValues,
} from '../profile/form';
import { SIDO_LIST } from '../profile/regions';
import {
  SPECIAL_STATUS_LABELS,
  type Profile,
  type TermGrade,
} from '../profile/types';
import { GradeImport } from './profile/GradeImport';
import { ReceiptPicker } from './profile/ReceiptPicker';
import { NATURE_LABELS } from '../profile/nature';

const ENROLLMENT_LABELS: Record<string, string> = {
  enrolled: '재학',
  on_leave: '휴학',
  graduating: '졸업 예정',
  exceeded_term: '수업연한 초과',
};
const numRule = (label: string, min: number, max: number, int = false) => ({
  validate: (v: string) => {
    if (v.trim() === '') return true;
    const n = Number(v);
    if (!Number.isFinite(n)) return `${label}은(는) 숫자로 입력하세요.`;
    if (int && !Number.isInteger(n)) return `${label}은(는) 정수여야 합니다.`;
    if (n < min || n > max)
      return `${label}은(는) ${min}~${max} 사이여야 합니다.`;
    return true;
  },
});

function RegionFields({
  prefix,
  label,
  form,
}: {
  prefix: 'residence' | 'guardian' | 'hs';
  label: string;
  form: ReturnType<typeof useForm<ProfileFormValues>>;
}) {
  const sido = `${prefix}_sido` as const;
  const sigungu = `${prefix}_sigungu` as const;
  return (
    <div className="flex flex-wrap gap-3">
      <Field id={sido} label={`${label} (시·도)`}>
        <select id={sido} className={inputClass} {...form.register(sido)}>
          <option value="">선택 안 함</option>
          {SIDO_LIST.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      <Field
        id={sigungu}
        label={`${label} (시·군·구)`}
        error={form.formState.errors[sigungu]?.message}
      >
        <input
          id={sigungu}
          className={inputClass}
          {...form.register(sigungu, {
            validate: (v, all) =>
              v.trim() === '' || all[sido] !== '' || '시·도를 먼저 고르세요.',
          })}
        />
      </Field>
    </div>
  );
}

function ProfileForm({
  initial,
  server,
  userId,
  prefillNotice,
}: {
  initial: ProfileFormValues;
  /** 포털 인증 직후 미리 채운 값이 있을 때의 안내 */
  prefillNotice?: string;
  /** 서버에 저장돼 있는 원본 (폼에 없는 필드를 보존하려고 병합에 쓴다) */
  server: Profile | null;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const form = useForm<ProfileFormValues>({ defaultValues: initial });
  const { register, handleSubmit, control, formState } = form;
  const { errors } = formState;
  const deps = useFieldArray({ control, name: 'departments' });
  const terms = useFieldArray({ control, name: 'terms' });
  const receipts = useFieldArray({ control, name: 'receipts' });
  const watchedTerms = useWatch({ control, name: 'terms' });
  const [notice, setNotice] = useState<string | undefined>(prefillNotice);
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [storageBlocked, setStorageBlocked] = useState(false);

  const mutation = useMutation({
    mutationFn: saveProfile,
    onSuccess: (saved) => {
      queryClient.setQueryData(profileKey, saved);
      // 프로필이 바뀌면 맞춤 판정을 다시 계산한다
      void queryClient.invalidateQueries({ queryKey: judgmentsKey });
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setNotice(undefined);
    const over = findLimitExceeded(values);
    if (over) {
      setNotice(over);
      return;
    }
    const dup = findDuplicateRegularTerm(values.terms);
    if (dup) {
      setNotice(
        `${dup.year}학년도 ${dup.semester}학기 정규학기가 중복되었습니다. 계절학기라면 "정규학기" 체크를 해제하세요.`,
      );
      return;
    }
    // 브라우저 전용 값은 서버 요청과 따로, 이 브라우저에만 저장한다.
    setStorageBlocked(!saveClientOnly(userId, toClientOnly(values)));
    try {
      await mutation.mutateAsync(toProfilePayload(values, server));
      setNotice('프로필을 저장했습니다.');
    } catch (err) {
      if (isNotVerifiedError(err)) {
        // 서버가 아직 인증 전이라고 하면 인증 화면으로 안내한다
        void refreshUser().catch(() => undefined);
        void navigate('/verify-student', {
          replace: true,
          state: { needed: true },
        });
        return;
      }
      setNotice(
        err instanceof Error && err.message
          ? `저장하지 못했습니다: ${err.message}`
          : '저장하지 못했습니다.',
      );
    }
  });

  const applyImport = (imported: TermGrade[], gpa: number | undefined) => {
    terms.replace(
      imported.map((t) => ({
        year: String(t.year),
        semester: String(t.semester) as '1' | '2',
        status: t.status,
        regular: t.regular,
        gpa: t.gpa === undefined ? '' : String(t.gpa),
        credits: t.credits === undefined ? '' : String(t.credits),
        graded_credits:
          t.graded_credits === undefined ? '' : String(t.graded_credits),
      })),
    );
    if (gpa !== undefined) form.setValue('cumulative_gpa', String(gpa));
    setNotice(
      '가져온 성적을 반영했습니다. 아래 "저장"을 눌러야 서버에 저장됩니다.',
    );
  };

  const small = 'w-24 rounded border border-gray-300 px-1 py-0.5';

  return (
    <FormProvider {...form}>
      <form onSubmit={(e) => void onSubmit(e)} noValidate className="space-y-8">
        <fieldset className="space-y-3">
          <legend className="font-semibold">학적</legend>
          <div className="flex flex-wrap gap-3">
            <Field
              id="enrollment_status"
              label="재학 상태"
              error={errors.enrollment_status?.message}
            >
              <select
                id="enrollment_status"
                className={inputClass}
                {...register('enrollment_status', {
                  required: '재학 상태를 고르세요.',
                })}
              >
                <option value="">선택</option>
                {Object.entries(ENROLLMENT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              id="grade_level"
              label="학년"
              error={errors.grade_level?.message}
            >
              <input
                id="grade_level"
                inputMode="numeric"
                className={inputClass}
                {...register('grade_level', {
                  required: '학년을 입력하세요.',
                  ...numRule('학년', 1, 6, true),
                })}
              />
            </Field>
            <Field
              id="completed_semesters"
              label="이수 학기 수"
              error={errors.completed_semesters?.message}
            >
              <input
                id="completed_semesters"
                inputMode="numeric"
                className={inputClass}
                {...register(
                  'completed_semesters',
                  numRule('이수 학기 수', 0, 20, true),
                )}
              />
            </Field>
            <Field id="is_final_year" label="최종학년 여부">
              <select
                id="is_final_year"
                className={inputClass}
                {...register('is_final_year')}
              >
                <option value="">모름</option>
                <option value="yes">예</option>
                <option value="no">아니오</option>
              </select>
            </Field>
            <Field id="within_regular_semesters" label="정규학기 이내 여부">
              <select
                id="within_regular_semesters"
                className={inputClass}
                {...register('within_regular_semesters')}
              >
                <option value="">모름</option>
                <option value="yes">예</option>
                <option value="no">아니오</option>
              </select>
            </Field>
            <Field
              id="birth_year"
              label="출생 연도 (선택)"
              error={errors.birth_year?.message}
            >
              <input
                id="birth_year"
                inputMode="numeric"
                className={inputClass}
                {...register(
                  'birth_year',
                  numRule('출생 연도', 1900, 2100, true),
                )}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="font-semibold">학과</legend>
          {deps.fields.map((f, i) => (
            <div key={f.id} className="flex items-end gap-2">
              <Field
                id={`department-${i}`}
                label={i === 0 ? '주전공' : `복수전공 ${i}`}
                error={errors.departments?.[i]?.code?.message}
              >
                <select
                  id={`department-${i}`}
                  className={inputClass}
                  {...register(`departments.${i}.code`, {
                    validate: (v) => i > 0 || v !== '' || '주전공을 고르세요.',
                  })}
                >
                  <option value="">선택</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.college} · {d.name}
                    </option>
                  ))}
                </select>
              </Field>
              {i > 0 && (
                <button
                  type="button"
                  className={subButtonClass}
                  onClick={() => deps.remove(i)}
                >
                  삭제
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className={subButtonClass}
            onClick={() => deps.append({ code: '' })}
          >
            복수전공 추가
          </button>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-semibold">학기별 성적</legend>
          <GradeImport onApply={applyImport} />
          {terms.fields.length === 0 ? (
            <p className="text-sm text-gray-500">입력된 학기가 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th>구분</th>
                    <th>년도</th>
                    <th>학기</th>
                    <th>상태</th>
                    <th>정규</th>
                    <th>평점</th>
                    <th>취득학점</th>
                    <th>P/NP 제외 학점</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {terms.fields.map((f, i) => {
                    const leave = watchedTerms[i]?.status === 'on_leave';
                    const e = errors.terms?.[i];
                    return (
                      <tr key={f.id} className="border-b align-top">
                        <td className="whitespace-nowrap pr-2">
                          {termDisplayName(
                            watchedTerms[i]?.year ?? f.year,
                            watchedTerms[i]?.semester ?? f.semester,
                            watchedTerms[i]?.regular ?? f.regular,
                          )}
                        </td>
                        <td>
                          <input
                            aria-label={`${i + 1}번째 학기 년도`}
                            className={small}
                            {...register(
                              `terms.${i}.year`,
                              numRule('년도', 2000, 2100, true),
                            )}
                          />
                        </td>
                        <td>
                          <select
                            aria-label={`${i + 1}번째 학기`}
                            {...register(`terms.${i}.semester`)}
                          >
                            <option value="1">1</option>
                            <option value="2">2</option>
                          </select>
                        </td>
                        <td>
                          <select
                            aria-label={`${i + 1}번째 학기 상태`}
                            {...register(`terms.${i}.status`)}
                          >
                            <option value="enrolled">재학</option>
                            <option value="on_leave">휴학</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="checkbox"
                            aria-label={`${i + 1}번째 학기 정규학기`}
                            {...register(`terms.${i}.regular`)}
                          />
                        </td>
                        <td>
                          <input
                            aria-label={`${i + 1}번째 학기 평점`}
                            disabled={leave}
                            className={small}
                            {...register(
                              `terms.${i}.gpa`,
                              numRule('평점', 0, 4.5),
                            )}
                          />
                          {e?.gpa && (
                            <p className="text-xs text-red-700">
                              {e.gpa.message}
                            </p>
                          )}
                        </td>
                        <td>
                          <input
                            aria-label={`${i + 1}번째 학기 취득학점`}
                            disabled={leave}
                            className={small}
                            {...register(
                              `terms.${i}.credits`,
                              numRule('취득학점', 0, 40),
                            )}
                          />
                          {e?.credits && (
                            <p className="text-xs text-red-700">
                              {e.credits.message}
                            </p>
                          )}
                        </td>
                        <td>
                          <input
                            aria-label={`${i + 1}번째 학기 P/NP 제외 취득학점`}
                            disabled={leave}
                            className={small}
                            {...register(
                              `terms.${i}.graded_credits`,
                              numRule('학점', 0, 40),
                            )}
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="underline"
                            onClick={() => terms.remove(i)}
                          >
                            삭제
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <button
            type="button"
            className={subButtonClass}
            onClick={() =>
              terms.append({
                year: '',
                semester: '1',
                status: 'enrolled',
                regular: true,
                gpa: '',
                credits: '',
                graded_credits: '',
              })
            }
          >
            학기 직접 추가
          </button>
          <Field
            id="cumulative_gpa"
            label="누적 평점 (선택)"
            error={errors.cumulative_gpa?.message}
          >
            <input
              id="cumulative_gpa"
              className={`${inputClass} w-32`}
              {...register('cumulative_gpa', numRule('누적 평점', 0, 4.5))}
            />
          </Field>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-semibold">거주지 · 등록금 (선택)</legend>
          <RegionFields prefix="residence" label="거주지" form={form} />
          <RegionFields prefix="guardian" label="보호자 거주지" form={form} />
          <RegionFields prefix="hs" label="출신 고교 지역" form={form} />
          <Field
            id="tuition_krw"
            label="등록금 (원)"
            error={errors.tuition_krw?.message}
          >
            <input
              id="tuition_krw"
              inputMode="numeric"
              className={`${inputClass} w-48`}
              {...register(
                'tuition_krw',
                numRule('등록금', 0, 100_000_000, true),
              )}
            />
          </Field>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="font-semibold">수혜 이력</legend>
          <p className="text-sm text-gray-600">
            같은 학기 수혜만 중복수혜 계산에 쓰입니다. 서비스에 있는 공고는
            "서비스 공고에서 선택"으로 고르면 그 공고의 규칙까지 함께
            확인합니다.
          </p>
          {receipts.fields.map((f, i) => (
            <div key={f.id} className="flex flex-wrap items-end gap-2 text-sm">
              {f.scholarship_id && (
                <span className="w-full text-xs text-blue-800">
                  서비스 공고와 연결됨
                </span>
              )}
              <label>
                장학금 이름
                <input
                  className={inputClass}
                  aria-invalid={errors.receipts?.[i]?.name ? true : undefined}
                  {...register(`receipts.${i}.name`, {
                    validate: (v) =>
                      v.trim() !== '' || '장학금 이름을 입력하세요.',
                  })}
                />
              </label>
              <label>
                년도
                <input
                  className={`${inputClass} w-20`}
                  {...register(`receipts.${i}.year`, {
                    validate: (v) =>
                      (Number.isInteger(Number(v)) && Number(v) >= 2000) ||
                      '년도를 확인하세요.',
                  })}
                />
              </label>
              <label>
                학기
                <select
                  className={inputClass}
                  {...register(`receipts.${i}.semester`)}
                >
                  <option value="1">1</option>
                  <option value="2">2</option>
                </select>
              </label>
              <label>
                성격
                <select
                  className={inputClass}
                  {...register(`receipts.${i}.nature`)}
                >
                  {Object.entries(NATURE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                금액(원)
                <input
                  className={`${inputClass} w-28`}
                  {...register(
                    `receipts.${i}.amount_krw`,
                    numRule('금액', 0, 1e9, true),
                  )}
                />
              </label>
              <button
                type="button"
                className="underline"
                onClick={() => receipts.remove(i)}
              >
                삭제
              </button>
              {(errors.receipts?.[i]?.name || errors.receipts?.[i]?.year) && (
                <p className="w-full text-sm text-red-700">
                  {errors.receipts[i]?.name?.message ??
                    errors.receipts[i]?.year?.message}
                </p>
              )}
            </div>
          ))}
          <ReceiptPicker onAdd={(row) => receipts.append(row)} />
          <button
            type="button"
            className={subButtonClass}
            onClick={() =>
              receipts.append({
                name: '',
                year: String(new Date().getFullYear()),
                semester: '1',
                nature: 'unknown',
                amount_krw: '',
                scholarship_id: '',
              })
            }
          >
            수혜 이력 추가
          </button>
        </fieldset>

        <fieldset className="space-y-3 rounded border border-blue-200 bg-blue-50 p-3">
          <legend className="px-1 font-semibold">
            이 브라우저에만 저장되는 정보
          </legend>
          <p className="text-sm text-blue-900">
            이 정보는 서버로 보내지 않고 이 브라우저에만 저장됩니다. 다른
            기기에서는 다시 입력해야 합니다.
          </p>
          {storageBlocked && (
            <p role="alert" className="text-sm text-red-700">
              브라우저 저장소가 막혀 있어 이 탭을 닫으면 값이 사라집니다.
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Field
              id="income_bracket"
              label="소득분위 (0~10, 선택)"
              error={errors.income_bracket?.message}
            >
              <input
                id="income_bracket"
                inputMode="numeric"
                className={inputClass}
                {...register(
                  'income_bracket',
                  numRule('소득분위', 0, 10, true),
                )}
              />
            </Field>
            <Field
              id="median_income_pct"
              label="기준 중위소득 비율 (%, 선택)"
              error={errors.median_income_pct?.message}
            >
              <input
                id="median_income_pct"
                inputMode="decimal"
                className={inputClass}
                {...register(
                  'median_income_pct',
                  numRule('중위소득 비율', 0, 1000),
                )}
              />
            </Field>
          </div>
          <div>
            <p className="text-sm font-medium">특수자격 (해당하는 것)</p>
            <div className="flex flex-wrap gap-x-4">
              {Object.entries(SPECIAL_STATUS_LABELS).map(([k, label]) => (
                <label key={k} className="text-sm">
                  <input
                    type="checkbox"
                    value={k}
                    {...register('special_status', {
                      onChange: () =>
                        form.setValue('special_status_none', false),
                    })}
                  />{' '}
                  {label}
                </label>
              ))}
              <label className="text-sm">
                <input
                  type="checkbox"
                  {...register('special_status_none', {
                    onChange: (e: { target: { checked: boolean } }) => {
                      if (e.target.checked) form.setValue('special_status', []);
                    },
                  })}
                />{' '}
                해당 없음
              </label>
            </div>
          </div>
        </fieldset>

        {notice && (
          <p role="status" className="text-sm">
            {notice}
          </p>
        )}
        <button
          type="submit"
          disabled={formState.isSubmitting}
          className={buttonClass}
        >
          {formState.isSubmitting ? '저장 중…' : '저장'}
        </button>
      </form>
    </FormProvider>
  );
}

// PRD-004 프로필 입력. 소득분위·특수자격은 브라우저에만 저장하고 서버로 보내지 않는다.
function prefillMessage(
  prefill: ReturnType<typeof readPrefill>,
): string | undefined {
  if (!prefill) return undefined;
  const known = prefill.departments.length > 0;
  return known
    ? '포털 인증 정보로 학과·학년·재학 상태를 미리 채웠습니다. 확인한 뒤 "저장"을 눌러야 서버에 저장됩니다.'
    : '포털에서 학과를 찾지 못했습니다. 주전공을 직접 선택하고, 채워진 나머지 값을 확인한 뒤 "저장"을 누르세요.';
}

export function ProfilePage() {
  const query = useQuery({ queryKey: profileKey, queryFn: fetchProfile });
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [clientOnly] = useState(() => loadClientOnly(userId));
  const location = useLocation();
  // 포털 인증 직후 라우터 state로 온 값. 처음 한 번만 읽는다.
  const [prefill] = useState(() => readPrefill(location.state));
  if (isNotVerifiedError(query.error))
    return <Navigate to="/verify-student" replace state={{ needed: true }} />;
  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">프로필</h1>
      {query.isPending && <LoadingState />}
      {query.isError && (
        <ErrorState
          message="프로필을 불러오지 못했습니다."
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isSuccess && (
        <ProfileForm
          initial={(() => {
            const base = toFormValues(query.data, clientOnly);
            return prefill ? applyPrefill(base, prefill) : base;
          })()}
          prefillNotice={prefillMessage(prefill)}
          server={query.data}
          userId={userId}
        />
      )}
    </section>
  );
}
