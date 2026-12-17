import { describe, expect, it } from 'vitest';
import type { ConditionJudgment } from './compose';
import { describeCondition } from './describe';

const cond = (
  type: string,
  criteria?: Record<string, unknown>,
): ConditionJudgment => ({
  path: 'conditions[0]',
  type,
  state: 'met',
  reason: '충족',
  evidence: null,
  ...(criteria && { criteria }),
});

const CASES: [string, string, Record<string, unknown>, string][] = [
  ['enrollment', 'enrollment', { statuses: ['enrolled'] }, '재학 상태: 재학'],
  [
    'enrollment 여러 상태·정규학기',
    'enrollment',
    { statuses: ['enrolled', 'graduating'], within_regular_semesters: true },
    '재학 상태: 재학 · 졸업예정 · 정규학기 이내',
  ],
  [
    'grade_level 현재',
    'grade_level',
    { values: [2, 3], basis: 'current' },
    '현재 2·3학년',
  ],
  [
    'grade_level 다음 학기',
    'grade_level',
    { values: [3], basis: 'next_term' },
    '다음 학기 기준 3학년',
  ],
  [
    'grade_level overrides',
    'grade_level',
    {
      values: [3],
      basis: 'current',
      overrides: { final_year: { values: [4] } },
    },
    '현재 3학년 (최종학년은 4학년)',
  ],
  [
    'completed_semesters min',
    'completed_semesters',
    { min: 2 },
    '이수 학기 2학기 이상',
  ],
  [
    'completed_semesters max',
    'completed_semesters',
    { max: 7 },
    '이수 학기 7학기 이하',
  ],
  [
    'completed_semesters 범위',
    'completed_semesters',
    { min: 2, max: 7 },
    '이수 학기 2~7학기',
  ],
  [
    'department 학과',
    'department',
    { include: ['computer_science', '없는코드'] },
    '학과: 컴퓨터공학과 · 없는코드',
  ],
  [
    'department 계열',
    'department',
    { fields: ['engineering', 'natural'] },
    '계열: 공학 · 자연과학',
  ],
  [
    'gpa 직전',
    'gpa',
    { term: 'prev', min: 3.5, scale: 4.5 },
    '직전학기 평점 3.5 이상',
  ],
  [
    'gpa 직직전·정수',
    'gpa',
    { term: 'prev2', min: 3, scale: 4.5 },
    '직직전학기 평점 3.0 이상',
  ],
  [
    'gpa 누적',
    'gpa',
    { term: 'cumulative', min: 3.2, scale: 4.5 },
    '누적 평점 3.2 이상',
  ],
  [
    'gpa 매 정규학기',
    'gpa',
    { term: 'each_regular', min: 2.5, scale: 4.5 },
    '매 정규학기 평점 2.5 이상',
  ],
  [
    'gpa 특정 학기',
    'gpa',
    { term: 'specific', year: 2025, semester: 2, min: 3, scale: 4.5 },
    '2025학년도 2학기 평점 3.0 이상',
  ],
  [
    'gpa overrides',
    'gpa',
    {
      term: 'prev',
      min: 3.5,
      scale: 4.5,
      overrides: { final_year: { min: 3 } },
    },
    '직전학기 평점 3.5 이상 (최종학년은 3.0)',
  ],
  [
    'percentile_score',
    'percentile_score',
    { term: 'prev', min: 85 },
    '직전학기 백분율 성적 85점 이상',
  ],
  [
    'credits 전체',
    'credits',
    { term: 'prev', min: 15, scope: 'all' },
    '직전학기 이수학점 15학점 이상',
  ],
  [
    'credits graded_only',
    'credits',
    { term: 'prev', min: 9, scope: 'graded_only' },
    '직전학기 P/NP 제외 이수학점 9학점 이상',
  ],
  [
    'credits overrides (최종·5년제)',
    'credits',
    {
      term: 'prev',
      min: 9,
      scope: 'graded_only',
      overrides: { final_year: { min: 6 }, five_year: { min: 7 } },
    },
    '직전학기 P/NP 제외 이수학점 9학점 이상 (최종학년은 6학점, 5년제는 7학점)',
  ],
  [
    'income 소득분위',
    'income',
    { basis: 'kosaf_bracket', max: 8 },
    '학자금 지원구간 8구간 이하',
  ],
  [
    'income 중위소득',
    'income',
    { basis: 'median_income_pct', max: 150 },
    '기준 중위소득 150% 이하',
  ],
  [
    'income overrides',
    'income',
    {
      basis: 'kosaf_bracket',
      max: 8,
      overrides: { final_year: { max: 9 } },
    },
    '학자금 지원구간 8구간 이하 (최종학년은 9구간)',
  ],
  [
    'special_status',
    'special_status',
    { any_of: ['disabled', 'veteran_family'] },
    '특수자격: 장애인 · 국가보훈 대상자·가족 중 하나',
  ],
  [
    'residence 시도',
    'residence',
    { regions: [{ sido: '서울특별시' }], basis: 'student' },
    '서울특별시 거주',
  ],
  [
    'residence 시군구·여러 곳',
    'residence',
    {
      regions: [{ sido: '경기도', sigungu: '성남시' }, { sido: '서울특별시' }],
      basis: 'student',
    },
    '경기도 성남시 · 서울특별시 거주',
  ],
  [
    'residence 보호자·기간',
    'residence',
    { regions: [{ sido: '강원특별자치도' }], basis: 'guardian', min_years: 3 },
    '보호자 강원특별자치도 거주 (3년 이상)',
  ],
  [
    'residence 출신 고교',
    'residence',
    { regions: [{ sido: '부산광역시' }], basis: 'high_school' },
    '부산광역시 소재 고등학교 졸업',
  ],
  ['age 범위', 'age', { min: 19, max: 29 }, '나이 19~29세'],
  ['age max', 'age', { max: 34 }, '나이 34세 이하'],
  ['age min', 'age', { min: 19 }, '나이 19세 이상'],
  [
    'university',
    'university',
    { types: ['four_year', 'graduate'], regions: ['서울'] },
    '4년제 대학 · 대학원 (서울)',
  ],
  [
    'university 지역만',
    'university',
    { regions: ['서울', '경기'] },
    '대학 소재지: 서울 · 경기',
  ],
];

describe('describeCondition 요약 문구', () => {
  it.each(CASES)('%s', (_name, type, criteria, expected) => {
    expect(describeCondition(cond(type, criteria))).toBe(expected);
  });

  it('any_of 묶음 행', () => {
    expect(describeCondition(cond('any_of'))).toBe('다음 중 하나 충족');
  });

  it('any_of 멤버 행도 같은 규칙으로 요약한다', () => {
    const member = {
      ...cond('gpa', { term: 'prev', min: 3.5, scale: 4.5 }),
      path: 'conditions[3].any_of[0][1]',
    };
    expect(describeCondition(member)).toBe('직전학기 평점 3.5 이상');
  });

  it('criteria가 없으면 유형 이름', () => {
    expect(describeCondition(cond('gpa'))).toBe('평점');
    expect(describeCondition(cond('credits'))).toBe('이수 학점');
    expect(describeCondition(cond('unknown_type'))).toBe('unknown_type');
  });

  it('기준값이 비정상이면 유형 이름으로 물러난다', () => {
    expect(describeCondition(cond('gpa', { term: 'prev' }))).toBe('평점');
    expect(describeCondition(cond('income', { basis: 'x', max: 1 }))).toBe(
      '소득',
    );
    expect(describeCondition(cond('residence', { regions: [] }))).toBe(
      '거주지',
    );
    expect(describeCondition(cond('grade_level', { values: [] }))).toBe('학년');
  });

  it('경계: 0과 소수', () => {
    expect(
      describeCondition(
        cond('credits', { term: 'prev', min: 0, scope: 'all' }),
      ),
    ).toBe('직전학기 이수학점 0학점 이상');
    expect(
      describeCondition(cond('gpa', { term: 'prev', min: 4.5, scale: 4.5 })),
    ).toBe('직전학기 평점 4.5 이상');
  });
});
