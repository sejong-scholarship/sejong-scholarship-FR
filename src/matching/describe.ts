import type { ConditionJudgment } from './compose';
import { DEPARTMENTS } from '../profile/departments';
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

type Criteria = Record<string, unknown>;

const TERM_LABELS: Record<string, string> = {
  prev: '직전학기',
  prev2: '직직전학기',
  cumulative: '누적',
  each_regular: '매 정규학기',
};
const ENROLLMENT_LABELS: Record<string, string> = {
  enrolled: '재학',
  on_leave: '휴학',
  graduating: '졸업예정',
  exceeded_term: '수업연한 초과',
};
const FIELD_LABELS: Record<string, string> = {
  humanities: '인문',
  social: '사회',
  natural: '자연과학',
  engineering: '공학',
  arts_sports: '예체능',
  medical: '의학',
  education: '교육',
};
const UNIVERSITY_LABELS: Record<string, string> = {
  four_year: '4년제 대학',
  junior_college: '전문대학',
  graduate: '대학원',
  cyber: '사이버대학',
};
const OVERRIDE_LABELS: Record<string, string> = {
  final_year: '최종학년은',
  five_year: '5년제는',
};

const isNum = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const lookup = (map: Record<string, string>, k: string) => map[k] ?? k;

const departmentName = (code: string) =>
  DEPARTMENTS.find((d) => d.code === code)?.name ?? code;

/** 평점은 소수 첫째 자리까지 (3 → 3.0), 그 밖의 숫자는 그대로 */
const fixed1 = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

function termLabel(c: Criteria): string | null {
  const t = c.term;
  if (t === 'specific') {
    return isNum(c.year) && isNum(c.semester)
      ? `${c.year}학년도 ${c.semester}학기`
      : null;
  }
  return typeof t === 'string' && t in TERM_LABELS
    ? lookup(TERM_LABELS, t)
    : null;
}

/** overrides → "(최종학년은 6학점, 5년제는 7학점)". 값을 만드는 함수는 override 객체 하나를 받는다. */
function overridesNote(
  c: Criteria,
  fmt: (o: Criteria) => string | null,
): string {
  const ov = c.overrides;
  if (typeof ov !== 'object' || ov === null) return '';
  const parts: string[] = [];
  for (const key of ['final_year', 'five_year']) {
    const o = (ov as Criteria)[key];
    if (typeof o !== 'object' || o === null) continue;
    const text = fmt(o as Criteria);
    if (text) parts.push(`${lookup(OVERRIDE_LABELS, key)} ${text}`);
  }
  return parts.length ? ` (${parts.join(', ')})` : '';
}

const minOf = (unit: (n: number) => string) => (o: Criteria) =>
  isNum(o.min) ? unit(o.min) : null;

function range(c: Criteria, unit: string, prefix: string): string | null {
  const { min, max } = c;
  if (isNum(min) && isNum(max)) return `${prefix} ${min}~${max}${unit}`;
  if (isNum(min)) return `${prefix} ${min}${unit} 이상`;
  if (isNum(max)) return `${prefix} ${max}${unit} 이하`;
  return null;
}

function summarize(type: string, c: Criteria): string | null {
  switch (type) {
    case 'enrollment': {
      const names = strings(c.statuses).map((s) =>
        lookup(ENROLLMENT_LABELS, s),
      );
      if (names.length === 0) return null;
      const within =
        c.within_regular_semesters === true ? ' · 정규학기 이내' : '';
      return `재학 상태: ${names.join(' · ')}${within}`;
    }
    case 'grade_level': {
      const values = Array.isArray(c.values) ? c.values.filter(isNum) : [];
      if (values.length === 0) return null;
      const lead = c.basis === 'next_term' ? '다음 학기 기준 ' : '현재 ';
      const note = overridesNote(c, (o) => {
        const v = Array.isArray(o.values) ? o.values.filter(isNum) : [];
        return v.length ? `${v.join('·')}학년` : null;
      });
      return `${lead}${values.join('·')}학년${note}`;
    }
    case 'completed_semesters':
      return range(c, '학기', '이수 학기');
    case 'department': {
      const include = strings(c.include).map(departmentName);
      if (include.length > 0) return `학과: ${include.join(' · ')}`;
      const fields = strings(c.fields).map((f) => lookup(FIELD_LABELS, f));
      return fields.length > 0 ? `계열: ${fields.join(' · ')}` : null;
    }
    case 'gpa': {
      const term = termLabel(c);
      if (!term || !isNum(c.min)) return null;
      const note = overridesNote(c, minOf(fixed1));
      return `${term} 평점 ${fixed1(c.min)} 이상${note}`;
    }
    case 'percentile_score': {
      const term = termLabel(c);
      if (!term || !isNum(c.min)) return null;
      const note = overridesNote(
        c,
        minOf((n) => `${n}점`),
      );
      return `${term} 백분율 성적 ${c.min}점 이상${note}`;
    }
    case 'credits': {
      const term = termLabel(c);
      if (!term || !isNum(c.min)) return null;
      const scope = c.scope === 'graded_only' ? 'P/NP 제외 ' : '';
      const note = overridesNote(
        c,
        minOf((n) => `${n}학점`),
      );
      return `${term} ${scope}이수학점 ${c.min}학점 이상${note}`;
    }
    case 'income': {
      if (!isNum(c.max)) return null;
      if (c.basis === 'kosaf_bracket')
        return `학자금 지원구간 ${c.max}구간 이하${overridesNote(c, (o) =>
          isNum(o.max) ? `${o.max}구간` : null,
        )}`;
      if (c.basis === 'median_income_pct')
        return `기준 중위소득 ${c.max}% 이하${overridesNote(c, (o) =>
          isNum(o.max) ? `${o.max}%` : null,
        )}`;
      return null;
    }
    case 'special_status': {
      const names = strings(c.any_of).map((k) =>
        lookup(SPECIAL_STATUS_LABELS, k),
      );
      return names.length > 0 ? `특수자격: ${names.join(' · ')} 중 하나` : null;
    }
    case 'residence': {
      const regions = Array.isArray(c.regions)
        ? c.regions
            .map((r: unknown) => {
              const o = r as Criteria | null;
              if (!o || typeof o.sido !== 'string') return '';
              return typeof o.sigungu === 'string'
                ? `${o.sido} ${o.sigungu}`
                : o.sido;
            })
            .filter((r) => r !== '')
        : [];
      if (regions.length === 0) return null;
      const joined = regions.join(' · ');
      const years = isNum(c.min_years) ? ` (${c.min_years}년 이상)` : '';
      if (c.basis === 'guardian') return `보호자 ${joined} 거주${years}`;
      if (c.basis === 'high_school')
        return `${joined} 소재 고등학교 졸업${years}`;
      return `${joined} 거주${years}`;
    }
    case 'age': {
      const { min, max } = c;
      if (isNum(min) && isNum(max)) return `나이 ${min}~${max}세`;
      if (isNum(min)) return `나이 ${min}세 이상`;
      if (isNum(max)) return `나이 ${max}세 이하`;
      return null;
    }
    case 'university': {
      const types = strings(c.types).map((t) => lookup(UNIVERSITY_LABELS, t));
      const regions = strings(c.regions);
      if (types.length > 0)
        return regions.length > 0
          ? `${types.join(' · ')} (${regions.join(' · ')})`
          : types.join(' · ');
      return regions.length > 0 ? `대학 소재지: ${regions.join(' · ')}` : null;
    }
    default:
      return null;
  }
}

/**
 * 사람이 읽는 조건 요약 (예: "직전학기 평점 3.5 이상").
 * `criteria`(레코드 조건의 기준값)로 만든다. criteria가 없거나 읽을 수 없으면 유형 이름만 쓴다.
 * 묶음(any_of) 행은 "다음 중 하나 충족", 멤버 행은 자기 criteria로 같은 규칙을 쓴다.
 */
export function describeCondition(c: ConditionJudgment): string {
  const fallback = TYPE_LABELS[c.type] ?? c.type;
  if (c.type === 'any_of') return '다음 중 하나 충족';
  if (!c.criteria) return fallback;
  return summarize(c.type, c.criteria) ?? fallback;
}
