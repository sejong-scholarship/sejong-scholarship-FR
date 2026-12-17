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
/** P/NP 과목의 결과 */
export const PASS_OPTIONS = ['P', 'NP'];
export const GRADE_METHOD = 'GRADE';
export const PASS_METHOD = 'P/NP';

const round2 = (n: number) => Math.round(n * 100) / 100;

export const KIND_NAMES: Record<TermKind, string> = {
  regular1: '1학기',
  regular2: '2학기',
  summer: '여름계절',
  winter: '겨울계절',
};

/**
 * 학기 표기 → 분류. 학생이 고른 `overrides`가 먼저이고, 모르는 표기는 undefined.
 * 여름·하계·summer → 여름계절(semester 1), 겨울·동계·winter → 겨울계절(semester 2).
 */
export function classifyTerm(
  label: string,
  overrides: Record<string, TermKind> = {},
): TermKind | undefined {
  const trimmed = label.trim();
  const chosen = overrides[trimmed];
  if (chosen) return chosen;
  if (trimmed === '1학기') return 'regular1';
  if (trimmed === '2학기') return 'regular2';
  if (/여름|하계|summer/i.test(trimmed)) return 'summer';
  if (/겨울|동계|winter/i.test(trimmed)) return 'winter';
  return undefined;
}

/** 학생이 직접 골라야 하는(자동 분류되지 않는) 학기 표기 목록 */
export function unknownTermLabels(courses: Course[]): string[] {
  return [
    ...new Set(
      courses
        .map((c) => c.termLabel.trim())
        .filter((l) => classifyTerm(l) === undefined),
    ),
  ];
}

/** 저장된 학기 표시 이름. 계절학기는 정규 행과 헷갈리지 않게 "2024 여름계절"처럼 쓴다. */
export function termDisplayName(
  year: number | string,
  semester: number | string,
  regular: boolean,
): string {
  const n = Number(semester);
  if (regular) return `${year} ${n}학기`;
  return `${year} ${n === 1 ? KIND_NAMES.summer : KIND_NAMES.winter}`;
}

/** 학기 종류 → 서버 학기 번호·정규 여부 */
export function kindToSemester(kind: TermKind): {
  semester: 1 | 2;
  regular: boolean;
} {
  switch (kind) {
    case 'regular1':
      return { semester: 1, regular: true };
    case 'regular2':
      return { semester: 2, regular: true };
    case 'summer':
      return { semester: 1, regular: false };
    case 'winter':
      return { semester: 2, regular: false };
  }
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

type Group = {
  year: number;
  kind: TermKind;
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
    const kind = classifyTerm(c.termLabel, labelKinds);
    // 학생이 아직 고르지 않은 표기는 계산에 넣지 않는다 (고르면 들어온다)
    if (!kind) return;
    const key = `${c.year}:${kind}`;
    const g = groups.get(key) ?? {
      year: c.year,
      kind,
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
    const { kind } = g;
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
      termLabel: KIND_NAMES[kind],
      kind,
      ...kindToSemester(kind),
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
