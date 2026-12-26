import { useFieldArray, useFormContext } from 'react-hook-form';
import { Field, inputClass, subButtonClass } from '../../components/Field';
import { Select } from '../../components/Select';
import { DEPARTMENTS } from '../../profile/departments';
import type { ProfileFormValues } from '../../profile/form';
import { invalidProps, numRule } from './rules';
import { StepSection } from './StepSection';

const ENROLLMENT_LABELS: Record<string, string> = {
  enrolled: '재학',
  on_leave: '휴학',
  graduating: '졸업 예정',
  exceeded_term: '수업연한 초과',
};

const row = 'grid gap-3.5 md:grid-cols-3 md:items-start md:gap-4';

export function AcademicStep({ current }: { current: number }) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();
  const deps = useFieldArray({ control, name: 'departments' });

  return (
    <StepSection index={0} current={current} title="학적">
      <div className={row}>
        <Field
          id="enrollment_status"
          label="재학 상태"
          error={errors.enrollment_status?.message}
        >
          <Select
            id="enrollment_status"
            {...invalidProps(
              'enrollment_status',
              errors.enrollment_status?.message,
            )}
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
          </Select>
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
            {...invalidProps('grade_level', errors.grade_level?.message)}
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
            {...invalidProps(
              'completed_semesters',
              errors.completed_semesters?.message,
            )}
            {...register(
              'completed_semesters',
              numRule('이수 학기 수', 0, 20, true),
            )}
          />
        </Field>
      </div>
      <div className={row}>
        <Field id="is_final_year" label="최종학년 여부">
          <Select id="is_final_year" {...register('is_final_year')}>
            <option value="">모름</option>
            <option value="yes">예</option>
            <option value="no">아니오</option>
          </Select>
        </Field>
        <Field id="within_regular_semesters" label="정규학기 이내 여부">
          <Select
            id="within_regular_semesters"
            {...register('within_regular_semesters')}
          >
            <option value="">모름</option>
            <option value="yes">예</option>
            <option value="no">아니오</option>
          </Select>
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
            {...invalidProps('birth_year', errors.birth_year?.message)}
            {...register('birth_year', numRule('출생 연도', 1900, 2100, true))}
          />
        </Field>
      </div>
      <h2 className="text-[18px] font-bold">학과</h2>
      {deps.fields.map((f, i) => {
        const error = errors.departments?.[i]?.code?.message;
        return (
          <div key={f.id} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <Field
                id={`department-${i}`}
                label={i === 0 ? '주전공' : `복수전공 ${i}`}
                error={error}
              >
                <Select
                  id={`department-${i}`}
                  {...invalidProps(`department-${i}`, error)}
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
                </Select>
              </Field>
            </div>
            {i > 0 && (
              <button
                type="button"
                // 라벨 높이만큼 내려 입력과 나란히 둔다
                className={`${subButtonClass} mt-6 h-12`}
                onClick={() => deps.remove(i)}
              >
                삭제
              </button>
            )}
          </div>
        );
      })}
      <button
        type="button"
        className={`${subButtonClass} self-start`}
        onClick={() => deps.append({ code: '' })}
      >
        복수전공 추가
      </button>
    </StepSection>
  );
}
