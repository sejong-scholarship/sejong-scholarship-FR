import { useFormContext } from 'react-hook-form';
import { Field, inputClass } from '../../components/Field';
import { Select } from '../../components/Select';
import type { ProfileFormValues } from '../../profile/form';
import { SIDO_LIST } from '../../profile/regions';
import { invalidProps, numRule } from './rules';
import { StepSection } from './StepSection';

function RegionFields({
  prefix,
  label,
}: {
  prefix: 'residence' | 'guardian' | 'hs';
  label: string;
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();
  const sido = `${prefix}_sido` as const;
  const sigungu = `${prefix}_sigungu` as const;
  const error = errors[sigungu]?.message;
  return (
    <div className="grid gap-3.5 md:grid-cols-2 md:items-start md:gap-4">
      <Field id={sido} label={`${label} (시·도)`}>
        <Select id={sido} {...register(sido)}>
          <option value="">선택 안 함</option>
          {SIDO_LIST.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </Field>
      <Field id={sigungu} label={`${label} (시·군·구)`} error={error}>
        <input
          id={sigungu}
          className={inputClass}
          {...invalidProps(sigungu, error)}
          {...register(sigungu, {
            validate: (v, all) =>
              v.trim() === '' || all[sido] !== '' || '시·도를 먼저 고르세요.',
          })}
        />
      </Field>
    </div>
  );
}

export function RegionStep({ current }: { current: number }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();
  return (
    <StepSection index={2} current={current} title="거주지 · 등록금 (선택)">
      <RegionFields prefix="residence" label="거주지" />
      <RegionFields prefix="guardian" label="보호자 거주지" />
      <RegionFields prefix="hs" label="출신 고교 지역" />
      <Field
        id="tuition_krw"
        label="등록금 (원)"
        error={errors.tuition_krw?.message}
      >
        <input
          id="tuition_krw"
          inputMode="numeric"
          className={inputClass}
          {...invalidProps('tuition_krw', errors.tuition_krw?.message)}
          {...register('tuition_krw', numRule('등록금', 0, 100_000_000, true))}
        />
      </Field>
    </StepSection>
  );
}
