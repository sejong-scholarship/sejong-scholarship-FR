export const numRule = (
  label: string,
  min: number,
  max: number,
  int = false,
) => ({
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

/** Field가 그리는 오류 문구를 입력과 잇는다 */
export const invalidProps = (id: string, error: string | undefined) =>
  error
    ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` }
    : undefined;
