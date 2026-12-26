import { useFieldArray, useFormContext } from 'react-hook-form';
import { Field, inputClass, subButtonClass } from '../../components/Field';
import { Select } from '../../components/Select';
import type { ProfileFormValues } from '../../profile/form';
import { NATURE_LABELS } from '../../profile/nature';
import { ReceiptPicker } from './ReceiptPicker';
import { invalidProps, numRule } from './rules';
import { StepSection } from './StepSection';

export function ReceiptsStep({ current }: { current: number }) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ProfileFormValues>();
  const receipts = useFieldArray({ control, name: 'receipts' });

  return (
    <StepSection index={3} current={current} title="수혜 이력">
      <p className="text-muted">
        같은 학기 수혜만 중복수혜 계산에 쓰입니다. 서비스에 있는 공고를 고르면
        그 공고의 규칙까지 함께 확인합니다.
      </p>
      {receipts.fields.map((f, i) => {
        const e = errors.receipts?.[i];
        const id = (name: string) => `receipt-${i}-${name}`;
        return (
          <div
            key={f.id}
            className="grid grid-cols-2 items-start gap-x-3 gap-y-3.5 border-b border-line pb-5 lg:grid-cols-3"
          >
            {f.scholarship_id && (
              <span className="col-span-full justify-self-start rounded bg-brand-soft px-2 py-1 text-[12px] font-bold text-brand-dark">
                서비스 공고와 연결됨
              </span>
            )}
            <div className="col-span-full">
              <Field
                id={id('name')}
                label="장학금 이름"
                error={e?.name?.message}
              >
                <input
                  id={id('name')}
                  className={inputClass}
                  {...invalidProps(id('name'), e?.name?.message)}
                  {...register(`receipts.${i}.name`, {
                    validate: (v) =>
                      v.trim() !== '' || '장학금 이름을 입력하세요.',
                  })}
                />
              </Field>
            </div>
            <Field id={id('year')} label="년도" error={e?.year?.message}>
              <input
                id={id('year')}
                inputMode="numeric"
                className={inputClass}
                {...invalidProps(id('year'), e?.year?.message)}
                {...register(`receipts.${i}.year`, {
                  validate: (v) =>
                    (Number.isInteger(Number(v)) && Number(v) >= 2000) ||
                    '년도를 확인하세요.',
                })}
              />
            </Field>
            <Field id={id('semester')} label="학기">
              <Select
                id={id('semester')}
                {...register(`receipts.${i}.semester`)}
              >
                <option value="1">1</option>
                <option value="2">2</option>
              </Select>
            </Field>
            <Field id={id('nature')} label="성격">
              <Select id={id('nature')} {...register(`receipts.${i}.nature`)}>
                {Object.entries(NATURE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              id={id('amount')}
              label="금액(원)"
              error={e?.amount_krw?.message}
            >
              <input
                id={id('amount')}
                inputMode="numeric"
                className={inputClass}
                {...invalidProps(id('amount'), e?.amount_krw?.message)}
                {...register(
                  `receipts.${i}.amount_krw`,
                  numRule('금액', 0, 1e9, true),
                )}
              />
            </Field>
            <button
              type="button"
              className="col-span-full justify-self-end text-[13px] underline"
              onClick={() => receipts.remove(i)}
            >
              삭제
            </button>
          </div>
        );
      })}
      <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-start">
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
          수혜 이력 직접 추가
        </button>
      </div>
    </StepSection>
  );
}
