import {
  CLIENT_ONLY_KEYS,
  type ClientOnly,
  type Profile,
  type Receipt,
  type Region,
  type TermGrade,
} from './types';

export type TriState = '' | 'yes' | 'no';

export type TermFormRow = {
  year: string;
  semester: '1' | '2';
  status: 'enrolled' | 'on_leave';
  regular: boolean;
  gpa: string;
  credits: string;
  graded_credits: string;
};

export type ReceiptFormRow = {
  name: string;
  year: string;
  semester: '1' | '2';
  nature: Receipt['nature'];
  amount_krw: string;
  scholarship_id: string;
};

export type ProfileFormValues = {
  enrollment_status: string;
  grade_level: string;
  completed_semesters: string;
  is_final_year: TriState;
  within_regular_semesters: TriState;
  departments: { code: string }[];
  birth_year: string;
  residence_sido: string;
  residence_sigungu: string;
  guardian_sido: string;
  guardian_sigungu: string;
  hs_sido: string;
  hs_sigungu: string;
  tuition_krw: string;
  terms: TermFormRow[];
  cumulative_gpa: string;
  receipts: ReceiptFormRow[];
  // 브라우저 전용 (서버로 보내지 않음)
  income_bracket: string;
  median_income_pct: string;
  special_status: string[];
};

export const emptyForm = (): ProfileFormValues => ({
  enrollment_status: '',
  grade_level: '',
  completed_semesters: '',
  is_final_year: '',
  within_regular_semesters: '',
  departments: [{ code: '' }],
  birth_year: '',
  residence_sido: '',
  residence_sigungu: '',
  guardian_sido: '',
  guardian_sigungu: '',
  hs_sido: '',
  hs_sigungu: '',
  tuition_krw: '',
  terms: [],
  cumulative_gpa: '',
  receipts: [],
  income_bracket: '',
  median_income_pct: '',
  special_status: [],
});

const num = (s: string): number | undefined => {
  const t = s.trim();
  if (t === '') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
};
const tri = (v: TriState): boolean | undefined =>
  v === '' ? undefined : v === 'yes';
const fromTri = (v: boolean | undefined): TriState =>
  v === undefined ? '' : v ? 'yes' : 'no';

function region(sido: string, sigungu: string): Region | undefined {
  if (sido.trim() === '') return undefined;
  const g = sigungu.trim();
  return g === '' ? { sido } : { sido, sigungu: g };
}

function toTerm(r: TermFormRow): TermGrade {
  const base = {
    year: Number(r.year),
    semester: Number(r.semester) as 1 | 2,
    status: r.status,
    regular: r.regular,
  };
  if (r.status === 'on_leave') return base;
  return {
    ...base,
    ...(num(r.gpa) !== undefined && { gpa: num(r.gpa) }),
    ...(num(r.credits) !== undefined && { credits: num(r.credits) }),
    ...(num(r.graded_credits) !== undefined && {
      graded_credits: num(r.graded_credits),
    }),
  };
}

function toReceipt(r: ReceiptFormRow): Receipt {
  return {
    name: r.name.trim(),
    ...(r.scholarship_id.trim() && { scholarship_id: r.scholarship_id.trim() }),
    term: { year: Number(r.year), semester: Number(r.semester) as 1 | 2 },
    nature: r.nature,
    ...(num(r.amount_krw) !== undefined && { amount_krw: num(r.amount_krw) }),
  };
}

/**
 * 폼 값 → 서버로 보낼 프로필. 브라우저 전용 값(소득분위 등)은 여기서 절대 만들지 않는다.
 */
export function toProfilePayload(v: ProfileFormValues): Profile {
  const profile: Profile = {
    enrollment_status: v.enrollment_status as Profile['enrollment_status'],
    grade_level: Number(v.grade_level),
    departments: v.departments.map((d) => d.code).filter((c) => c !== ''),
    terms: v.terms.map(toTerm),
    receipts: v.receipts.map(toReceipt),
  };
  const set = <K extends keyof Profile>(k: K, val: Profile[K] | undefined) => {
    if (val !== undefined) profile[k] = val;
  };
  set('completed_semesters', num(v.completed_semesters));
  set('is_final_year', tri(v.is_final_year));
  set('within_regular_semesters', tri(v.within_regular_semesters));
  set('birth_year', num(v.birth_year));
  set('residence', region(v.residence_sido, v.residence_sigungu));
  set('guardian_residence', region(v.guardian_sido, v.guardian_sigungu));
  set('high_school_region', region(v.hs_sido, v.hs_sigungu));
  set('tuition_krw', num(v.tuition_krw));
  const gpa = num(v.cumulative_gpa);
  if (gpa !== undefined) profile.cumulative = { gpa };
  return profile;
}

/** 서버에서 받은 프로필 + 브라우저 전용 값 → 폼 값 */
export function toFormValues(
  p: Profile | null,
  clientOnly: ClientOnly,
): ProfileFormValues {
  const base = emptyForm();
  base.income_bracket = String(clientOnly.income_bracket ?? '');
  base.median_income_pct = String(clientOnly.median_income_pct ?? '');
  base.special_status = clientOnly.special_status ?? [];
  if (!p) return base;
  const s = (n: number | undefined) => (n === undefined ? '' : String(n));
  return {
    ...base,
    enrollment_status: p.enrollment_status,
    grade_level: s(p.grade_level),
    completed_semesters: s(p.completed_semesters),
    is_final_year: fromTri(p.is_final_year),
    within_regular_semesters: fromTri(p.within_regular_semesters),
    departments: p.departments.length
      ? p.departments.map((code) => ({ code }))
      : [{ code: '' }],
    birth_year: s(p.birth_year),
    residence_sido: p.residence?.sido ?? '',
    residence_sigungu: p.residence?.sigungu ?? '',
    guardian_sido: p.guardian_residence?.sido ?? '',
    guardian_sigungu: p.guardian_residence?.sigungu ?? '',
    hs_sido: p.high_school_region?.sido ?? '',
    hs_sigungu: p.high_school_region?.sigungu ?? '',
    tuition_krw: s(p.tuition_krw),
    terms: p.terms.map((t) => ({
      year: String(t.year),
      semester: String(t.semester) as '1' | '2',
      status: t.status,
      regular: t.regular,
      gpa: s(t.gpa),
      credits: s(t.credits),
      graded_credits: s(t.graded_credits),
    })),
    cumulative_gpa: s(p.cumulative?.gpa),
    receipts: p.receipts.map((r) => ({
      name: r.name,
      year: String(r.term.year),
      semester: String(r.term.semester) as '1' | '2',
      nature: r.nature,
      amount_krw: s(r.amount_krw),
      scholarship_id: r.scholarship_id ?? '',
    })),
  };
}

export function toClientOnly(v: ProfileFormValues): ClientOnly {
  const out: ClientOnly = {};
  const bracket = num(v.income_bracket);
  const median = num(v.median_income_pct);
  if (bracket !== undefined) out.income_bracket = bracket;
  if (median !== undefined) out.median_income_pct = median;
  if (v.special_status.length) out.special_status = v.special_status;
  return out;
}

/** 서버 전송 직전 마지막 방어선: 브라우저 전용 키가 있으면 던진다. */
export function assertNoClientOnly(payload: object): void {
  const text = JSON.stringify(payload);
  for (const key of CLIENT_ONLY_KEYS) {
    if (text.includes(`"${key}"`))
      throw new Error(`브라우저 전용 값(${key})은 서버로 보낼 수 없습니다`);
  }
}
