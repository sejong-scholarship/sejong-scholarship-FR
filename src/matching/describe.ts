import type { ConditionJudgment } from './compose';
import { SPECIAL_STATUS_LABELS } from '../profile/types';

/** 조건 타입 이름 (스키마 §5-1) */
export const TYPE_LABELS: Record<string, string> = {
  enrollment: '재학 상태',
  grade_level: '학년',
  completed_semesters: '이수 학기',
  department: '학과·계열',
  gpa: '평점',
  percentile_score: '백분율 성적',
  credits: '이수 학점',
  income: '소득',
  special_status: '특수자격',
  residence: '거주지',
  age: '나이',
  university: '대학',
  any_of: '다음 중 하나',
};

/** 사람이 읽는 조건 요약. 기준값은 서버가 client_side 조건에만 내려주므로 그 밖은 유형 이름을 쓴다. */
export function describeCondition(c: ConditionJudgment): string {
  const c0 = c.criteria;
  if (c.type === 'income' && c0) {
    const max = c0.max;
    if (c0.basis === 'kosaf_bracket' && typeof max === 'number')
      return `소득분위 ${max}구간 이하`;
    if (c0.basis === 'median_income_pct' && typeof max === 'number')
      return `기준 중위소득 ${max}% 이하`;
  }
  if (c.type === 'special_status' && Array.isArray(c0?.any_of)) {
    const names = c0.any_of.map((k) =>
      typeof k === 'string' ? (SPECIAL_STATUS_LABELS[k] ?? k) : String(k),
    );
    return `특수자격: ${names.join(' · ')} 중 하나`;
  }
  return TYPE_LABELS[c.type] ?? c.type;
}
