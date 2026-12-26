import { useFormContext } from 'react-hook-form';
import { Field, inputClass } from '../../components/Field';
import type { ProfileFormValues } from '../../profile/form';
import { SPECIAL_STATUS_LABELS } from '../../profile/types';
import { invalidProps, numRule } from './rules';
import { StepSection } from './StepSection';

/** 디자인의 체크박스. 입력은 기본 checkbox 그대로다. */
function Check({
  label,
  ...props
}: { label: string } & React.ComponentProps<'input'>) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <span className="relative flex size-[18px] shrink-0">
        <input
          type="checkbox"
          className="peer size-full appearance-none rounded border border-footer-sub bg-white checked:border-brand checked:bg-brand"
          {...props}
        />
        {/* 표시는 CSS로 그려 라벨 글에 섞이지 않게 한다 */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden items-center justify-center text-[12px] font-bold text-white peer-checked:flex after:content-['✓']"
        />
      </span>
      {label}
    </label>
  );
}

export function IncomeStep({ current }: { current: number }) {
  const {
    register,
    setValue,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();
  return (
    <StepSection index={4} current={current} title="소득 · 특수자격">
      <p className="border-l-2 border-line px-3.5 py-3 font-medium text-muted">
        이 정보는 서버로 보내지 않고 이 브라우저에만 저장됩니다. 다른 기기에서는
        다시 입력해야 합니다.
      </p>
      <div className="grid gap-3.5 md:grid-cols-2 md:items-start md:gap-4">
        <Field
          id="income_bracket"
          label="소득분위 (0~10, 선택)"
          error={errors.income_bracket?.message}
        >
          <input
            id="income_bracket"
            inputMode="numeric"
            className={inputClass}
            {...invalidProps('income_bracket', errors.income_bracket?.message)}
            {...register('income_bracket', numRule('소득분위', 0, 10, true))}
          />
        </Field>
        <Field
          id="median_income_pct"
          label="기준 중위소득 비율 (%, 선택)"
          error={errors.median_income_pct?.message}
        >
          <input
            id="median_income_pct"
            inputMode="numeric"
            className={inputClass}
            {...invalidProps(
              'median_income_pct',
              errors.median_income_pct?.message,
            )}
            {...register(
              'median_income_pct',
              numRule('중위소득 비율', 0, 1000),
            )}
          />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-5 font-bold">특수자격 (해당하는 것)</legend>
        <div className="grid grid-flow-col grid-cols-2 grid-rows-5 gap-x-3 gap-y-3.5">
          {Object.entries(SPECIAL_STATUS_LABELS).map(([k, label]) => (
            <Check
              key={k}
              label={label}
              value={k}
              {...register('special_status', {
                onChange: () => setValue('special_status_none', false),
              })}
            />
          ))}
          <Check
            label="해당 없음"
            {...register('special_status_none', {
              onChange: (e: { target: { checked: boolean } }) => {
                if (e.target.checked) setValue('special_status', []);
              },
            })}
          />
        </div>
      </fieldset>
    </StepSection>
  );
}
