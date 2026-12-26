import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { Field, inputClass, subButtonClass } from '../../components/Field';
import type { ProfileFormValues } from '../../profile/form';
import { termDisplayName } from '../../profile/grades';
import type { TermGrade } from '../../profile/types';
import { GradeImport } from './GradeImport';
import { invalidProps, numRule } from './rules';
import { StepSection } from './StepSection';

const cellInput =
  'h-10 w-full min-w-0 rounded border border-control bg-white px-2 text-[14px] disabled:bg-surface disabled:text-muted aria-invalid:border-brand';

/** 좁은 화면에서만 보이는 칸 이름. 입력의 이름은 aria-label이 따로 갖는다. */
function CellLabel({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="text-[12px] text-muted lg:hidden">
      {children}
    </span>
  );
}

function CellError({ message }: { message: string | undefined }) {
  return message ? (
    <p className="mt-1 text-[12px] text-brand">{message}</p>
  ) : null;
}

const cell = 'block min-w-0 lg:table-cell lg:py-2 lg:pr-1.5';
const headers = [
  '구분',
  '년도',
  '학기',
  '상태',
  '정규',
  '평점',
  '취득학점',
  'P/NP 제외 학점',
];

export function GradesStep({
  current,
  onReviewing,
  onImported,
}: {
  current: number;
  onReviewing: (active: boolean) => void;
  onImported: () => void;
}) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();
  const terms = useFieldArray({ control, name: 'terms' });
  const watched = useWatch({ control, name: 'terms' });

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
    if (gpa !== undefined) setValue('cumulative_gpa', String(gpa));
    onImported();
  };

  return (
    <StepSection index={1} current={current} title="학기별 성적">
      <GradeImport onApply={applyImport} onReviewing={onReviewing} />
      {terms.fields.length === 0 ? (
        <p className="text-muted">입력된 학기가 없습니다.</p>
      ) : (
        // 좁은 화면에서는 한 학기를 카드처럼 쌓는다
        <table className="block w-full text-[14px] lg:table lg:table-fixed">
          <thead className="hidden lg:table-header-group">
            <tr className="border-b border-line text-left text-[12px]">
              {headers.map((h, i) => (
                <th
                  key={h}
                  className={`py-2 pr-1.5 align-bottom ${
                    ['w-[96px]', 'w-[72px]', 'w-[52px]', 'w-[72px]', 'w-9'][
                      i
                    ] ?? ''
                  }`}
                >
                  {h}
                </th>
              ))}
              <th className="w-10">
                <span className="sr-only">삭제</span>
              </th>
            </tr>
          </thead>
          <tbody className="block lg:table-row-group">
            {terms.fields.map((f, i) => {
              const leave = watched[i]?.status === 'on_leave';
              const e = errors.terms?.[i];
              return (
                <tr
                  key={f.id}
                  className="grid grid-cols-3 gap-2 border-b border-line py-3.5 lg:table-row lg:align-top"
                >
                  <td className={`${cell} col-span-2 self-center font-bold`}>
                    <span className="lg:inline-block lg:pt-2.5">
                      {termDisplayName(
                        watched[i]?.year ?? f.year,
                        watched[i]?.semester ?? f.semester,
                        watched[i]?.regular ?? f.regular,
                      )}
                    </span>
                  </td>
                  <td className={cell}>
                    <CellLabel>년도</CellLabel>
                    <input
                      aria-label={`${i + 1}번째 학기 년도`}
                      inputMode="numeric"
                      className={cellInput}
                      aria-invalid={e?.year ? true : undefined}
                      {...register(
                        `terms.${i}.year`,
                        numRule('년도', 2000, 2100, true),
                      )}
                    />
                    <CellError message={e?.year?.message} />
                  </td>
                  <td className={cell}>
                    <CellLabel>학기</CellLabel>
                    <select
                      aria-label={`${i + 1}번째 학기`}
                      className={cellInput}
                      {...register(`terms.${i}.semester`)}
                    >
                      <option value="1">1</option>
                      <option value="2">2</option>
                    </select>
                  </td>
                  <td className={cell}>
                    <CellLabel>상태</CellLabel>
                    <select
                      aria-label={`${i + 1}번째 학기 상태`}
                      className={cellInput}
                      {...register(`terms.${i}.status`)}
                    >
                      <option value="enrolled">재학</option>
                      <option value="on_leave">휴학</option>
                    </select>
                  </td>
                  <td className={cell}>
                    <CellLabel>정규</CellLabel>
                    <span className="flex h-10 items-center">
                      <input
                        type="checkbox"
                        aria-label={`${i + 1}번째 학기 정규학기`}
                        className="size-[18px] accent-brand"
                        {...register(`terms.${i}.regular`)}
                      />
                    </span>
                  </td>
                  <td className={cell}>
                    <CellLabel>평점</CellLabel>
                    <input
                      aria-label={`${i + 1}번째 학기 평점`}
                      inputMode="decimal"
                      disabled={leave}
                      className={cellInput}
                      aria-invalid={e?.gpa ? true : undefined}
                      {...register(`terms.${i}.gpa`, numRule('평점', 0, 4.5))}
                    />
                    <CellError message={e?.gpa?.message} />
                  </td>
                  <td className={cell}>
                    <CellLabel>취득학점</CellLabel>
                    <input
                      aria-label={`${i + 1}번째 학기 취득학점`}
                      inputMode="decimal"
                      disabled={leave}
                      className={cellInput}
                      aria-invalid={e?.credits ? true : undefined}
                      {...register(
                        `terms.${i}.credits`,
                        numRule('취득학점', 0, 40),
                      )}
                    />
                    <CellError message={e?.credits?.message} />
                  </td>
                  <td className={cell}>
                    <CellLabel>P/NP 제외 학점</CellLabel>
                    <input
                      aria-label={`${i + 1}번째 학기 P/NP 제외 취득학점`}
                      inputMode="decimal"
                      disabled={leave}
                      className={cellInput}
                      aria-invalid={e?.graded_credits ? true : undefined}
                      {...register(
                        `terms.${i}.graded_credits`,
                        numRule('학점', 0, 40),
                      )}
                    />
                    <CellError message={e?.graded_credits?.message} />
                  </td>
                  <td
                    className={`${cell} col-start-3 row-start-1 text-right lg:text-left`}
                  >
                    <button
                      type="button"
                      className="h-10 text-[13px] whitespace-nowrap underline"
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
      )}
      <button
        type="button"
        className={`${subButtonClass} self-start`}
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
          inputMode="decimal"
          className={inputClass}
          {...invalidProps('cumulative_gpa', errors.cumulative_gpa?.message)}
          {...register('cumulative_gpa', numRule('누적 평점', 0, 4.5))}
        />
      </Field>
    </StepSection>
  );
}
