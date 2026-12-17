import type { TermGrade } from '../types';
import type { Course, RetakeEntry, TermKind, TermRow } from './types';

/** 등급 → 평점 (4.5 체계, 파일과 같음) */
export const GRADE_POINTS: Record<string, number> = {
  'A+': 4.5,
  A0: 4.0,
  A: 4.0,
  'B+': 3.5,
  B0: 3.0,
  B: 3.0,
  'C+': 2.5,
  C0: 2.0,
  C: 2.0,
  'D+': 1.5,
  D0: 1.0,
  D: 1.0,
  F: 0.0,
};

export const GRADE_OPTIONS = [
  'A+',
  'A0',
  'B+',
  'B0',
  'C+',
  'C0',
  'D+',
  'D0',
  'F',
];
export const GRADE_METHOD = 'GRADE';
export const PASS_METHOD = 'P/NP';

const round2 = (n: number) => Math.round(n * 100) / 100;

/** 학기 표기 → 정규(1·2학기)/계절. `overrides`는 학생이 정규/계절을 직접 고른 표기. */
export function classifyTerm(
  label: string,
  overrides: Record<string, TermKind> = {},
): TermKind {
  const trimmed = label.trim();
  if (overrides[trimmed]) return overrides[trimmed];
  if (trimmed === '1학기') return 'regular1';
  if (trimmed === '2학기') return 'regular2';
  return 'seasonal';
}

/** 처음 보는(1·2학기가 아닌) 학기 표기 목록 */
export function unknownTermLabels(courses: Course[]): string[] {
  return [
    ...new Set(
      courses
        .map((c) => c.termLabel.trim())
        .filter((l) => l !== '1학기' && l !== '2학기'),
    ),
  ];
}

export function retakeToCourse(r: RetakeEntry): Course {
  const isPass = r.method !== GRADE_METHOD;
  return {
    year: r.year,
    termLabel: r.termLabel,
    name: r.name,
    credits: r.credits,
    method: r.method,
    grade: r.grade,
    point: isPass ? 0 : (GRADE_POINTS[r.grade] ?? 0),
  };
}

const termKey = (year: number, label: string) => `${year}:${label.trim()}`;

const seasonalSemester = (label: string): 1 | 2 =>
  /여름|summer/i.test(label) ? 1 : 2;

type Group = {
  year: number;
  label: string;
  courses: Course[];
  manual: boolean;
};

/**
 * 학기별 계산 (PRD-004 3번).
 * - 취득학점 = 학점 합, 등급 F·NP 제외
 * - P/NP 제외 취득학점 = 평가방식 GRADE 과목 중 F 제외 학점 합
 * - 학기 평점 = Σ(학점×평점) ÷ Σ(GRADE 과목 학점, F 포함)
 * 재수강으로 추가한 과목은 원래 학기에 넣어 다시 계산하고 "직접 수정"으로 표시한다.
 */
export function computeTerms(
  courses: Course[],
  retakes: RetakeEntry[] = [],
  labelKinds: Record<string, TermKind> = {},
): TermRow[] {
  const groups = new Map<string, Group>();
  const add = (c: Course, manual: boolean) => {
    const key = termKey(c.year, c.termLabel);
    const g = groups.get(key) ?? {
      year: c.year,
      label: c.termLabel.trim(),
      courses: [],
      manual: false,
    };
    g.courses.push(c);
    g.manual ||= manual;
    groups.set(key, g);
  };
  courses.forEach((c) => add(c, false));
  retakes.map(retakeToCourse).forEach((c) => add(c, true));

  const rows = [...groups.entries()].map(([key, g]): TermRow => {
    const kind = classifyTerm(g.label, labelKinds);
    const credits = g.courses
      .filter((c) => c.grade !== 'F' && c.grade !== 'NP')
      .reduce((s, c) => s + c.credits, 0);
    const graded = g.courses.filter((c) => c.method === GRADE_METHOD);
    const gradedCredits = graded
      .filter((c) => c.grade !== 'F')
      .reduce((s, c) => s + c.credits, 0);
    const denom = graded.reduce((s, c) => s + c.credits, 0);
    const gpa =
      denom > 0
        ? round2(graded.reduce((s, c) => s + c.credits * c.point, 0) / denom)
        : undefined;
    return {
      key,
      year: g.year,
      termLabel: g.label,
      kind,
      semester:
        kind === 'regular1'
          ? 1
          : kind === 'regular2'
            ? 2
            : seasonalSemester(g.label),
      regular: kind !== 'seasonal',
      status: 'enrolled',
      credits,
      gradedCredits,
      gpa,
      manual: g.manual,
    };
  });
  return rows.sort(
    (a, b) =>
      a.year - b.year ||
      (a.regular === b.regular ? 0 : a.regular ? -1 : 1) ||
      a.semester - b.semester,
  );
}

/** 누적 평점: 계절학기를 포함한 모든 GRADE 과목 기준 */
export function cumulativeGpa(
  courses: Course[],
  retakes: RetakeEntry[] = [],
): number | undefined {
  const graded = [...courses, ...retakes.map(retakeToCourse)].filter(
    (c) => c.method === GRADE_METHOD,
  );
  const denom = graded.reduce((s, c) => s + c.credits, 0);
  if (denom === 0) return undefined;
  return round2(graded.reduce((s, c) => s + c.credits * c.point, 0) / denom);
}

/** 첫 정규학기 ~ 마지막 정규학기 사이에 파일에 없는 정규학기 */
export function findMissingRegularTerms(
  rows: TermRow[],
): { year: number; semester: 1 | 2 }[] {
  const regular = rows.filter((r) => r.regular);
  if (regular.length === 0) return [];
  const have = new Set(regular.map((r) => `${r.year}:${r.semester}`));
  const order = (r: { year: number; semester: number }) =>
    r.year * 2 + (r.semester - 1);
  const first = Math.min(...regular.map(order));
  const last = Math.max(...regular.map(order));
  const missing: { year: number; semester: 1 | 2 }[] = [];
  for (let o = first; o <= last; o += 1) {
    const year = Math.floor(o / 2);
    const semester = ((o % 2) + 1) as 1 | 2;
    if (!have.has(`${year}:${semester}`)) missing.push({ year, semester });
  }
  return missing;
}

export type LeaveAnswer = 'on_leave' | 'blank';

/** 검토 표 + "휴학이었나요?" 답을 프로필 학기별 성적 목록으로 만든다. 서버에는 학기별 합계만 간다. */
export function buildTermGrades(
  rows: TermRow[],
  missing: { year: number; semester: 1 | 2 }[],
  leaves: Record<string, LeaveAnswer>,
): TermGrade[] {
  const grades: TermGrade[] = rows.map((r) => ({
    year: r.year,
    semester: r.semester,
    status: 'enrolled',
    regular: r.regular,
    credits: r.credits,
    graded_credits: r.gradedCredits,
    ...(r.gpa === undefined ? {} : { gpa: r.gpa }),
  }));
  missing.forEach((m) => {
    if (leaves[`${m.year}:${m.semester}`] === 'on_leave')
      grades.push({
        year: m.year,
        semester: m.semester,
        status: 'on_leave',
        regular: true,
      });
  });
  return grades.sort(
    (a, b) =>
      a.year - b.year ||
      a.semester - b.semester ||
      Number(b.regular) - Number(a.regular),
  );
}
