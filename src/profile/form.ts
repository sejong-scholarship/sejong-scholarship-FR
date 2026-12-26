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
  special_status_none: boolean;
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
  special_status_none: false,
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

const termKey = (t: { year: number; semester: number; regular: boolean }) =>
  `${t.year}:${t.semester}:${t.regular}`;

/** 폼이 직접 다루는 학기 필드. 나머지(percentile 등)는 서버 원본에서 이어받는다. */
const FORM_TERM_KEYS = ['gpa', 'credits', 'graded_credits'] as const;

function toTerm(r: TermFormRow, original?: TermGrade): TermGrade {
  const kept: Partial<TermGrade> = { ...original };
  FORM_TERM_KEYS.forEach((k) => delete kept[k]);
  return { ...kept, ...toTermFields(r) };
}

function toTermFields(r: TermFormRow): TermGrade {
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

const receiptKey = (r: {
  name: string;
  scholarship_id?: string;
  term: { year: number; semester: number };
}) =>
  `${r.name.trim()}|${r.scholarship_id?.trim() ?? ''}|${r.term.year}:${r.term.semester}`;

/** 폼이 직접 다루는 수혜 필드. 나머지(coverage_ratio 등)는 서버 원본에서 이어받는다. */
const FORM_RECEIPT_KEYS = ['amount_krw'] as const;

function toReceipt(r: ReceiptFormRow, original?: Receipt): Receipt {
  const kept: Partial<Receipt> = { ...original };
  FORM_RECEIPT_KEYS.forEach((k) => delete kept[k]);
  return { ...kept, ...toReceiptFields(r) };
}

function toReceiptFields(r: ReceiptFormRow): Receipt {
  return {
    name: r.name.trim(),
    ...(r.scholarship_id.trim() && { scholarship_id: r.scholarship_id.trim() }),
    term: { year: Number(r.year), semester: Number(r.semester) as 1 | 2 },
    nature: r.nature,
    ...(num(r.amount_krw) !== undefined && { amount_krw: num(r.amount_krw) }),
  };
}

/** 같은 키를 가진 원본을 순서대로 하나씩 꺼내 주는 조회기 (중복 키도 안전) */
function pool<T>(items: T[], keyOf: (t: T) => string) {
  const map = new Map<string, T[]>();
  items.forEach((t) => {
    const k = keyOf(t);
    map.set(k, [...(map.get(k) ?? []), t]);
  });
  return (k: string): T | undefined => map.get(k)?.shift();
}

/**
 * 폼 값 → 서버로 보낼 프로필. 브라우저 전용 값(소득분위 등)은 여기서 절대 만들지 않는다.
 * `original`(서버에서 받은 프로필)이 있으면 폼에 없는 필드(학기별 percentile,
 * cumulative.percentile, 수혜 coverage_ratio)를 같은 학기·수혜 행에서 이어받는다.
 */
export function toProfilePayload(
  v: ProfileFormValues,
  original?: Profile | null,
): Profile {
  const takeTerm = pool(original?.terms ?? [], termKey);
  const takeReceipt = pool(original?.receipts ?? [], receiptKey);
  const profile: Profile = {
    enrollment_status: v.enrollment_status as Profile['enrollment_status'],
    grade_level: Number(v.grade_level),
    departments: v.departments.map((d) => d.code).filter((c) => c !== ''),
    terms: v.terms.map((r) =>
      toTerm(
        r,
        takeTerm(
          termKey({
            year: Number(r.year),
            semester: Number(r.semester),
            regular: r.regular,
          }),
        ),
      ),
    ),
    receipts: v.receipts.map((r) => {
      const next = toReceiptFields(r);
      return toReceipt(r, takeReceipt(receiptKey(next)));
    }),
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
  const percentile = original?.cumulative?.percentile;
  if (gpa !== undefined || percentile !== undefined)
    profile.cumulative = {
      ...(gpa !== undefined && { gpa }),
      ...(percentile !== undefined && { percentile }),
    };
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
  base.special_status_none = clientOnly.special_status_none ?? false;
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
  // 자격을 고르면 "해당 없음"은 의미가 없으므로 저장하지 않는다
  else if (v.special_status_none) out.special_status_none = true;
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

/** 같은 (학년도, 학기)의 정규학기 행이 둘 이상이면 그 학기를 돌려준다 (서버가 400으로 거절한다). */
export function findDuplicateRegularTerm(
  terms: readonly TermFormRow[],
): { year: string; semester: string } | undefined {
  const seen = new Set<string>();
  for (const t of terms) {
    if (!t.regular) continue;
    const key = `${t.year.trim()}-${t.semester}`;
    if (seen.has(key)) return { year: t.year.trim(), semester: t.semester };
    seen.add(key);
  }
  return undefined;
}

/** 저장 상한 (BE ME-3과 같은 값) */
export const PROFILE_LIMITS = { departments: 5, terms: 30, receipts: 30 };

/** 상한을 넘은 항목이 있으면 안내 문구를 돌려준다 (서버가 400으로 거절한다). */
export function findLimitExceeded(v: ProfileFormValues): string | undefined {
  // 고르지 않은 학과 행은 보내지 않으므로 세지 않는다
  if (
    v.departments.filter((d) => d.code !== '').length >
    PROFILE_LIMITS.departments
  )
    return `학과는 최대 ${PROFILE_LIMITS.departments}개까지 저장할 수 있습니다.`;
  if (v.terms.length > PROFILE_LIMITS.terms)
    return `학기는 최대 ${PROFILE_LIMITS.terms}개까지 저장할 수 있습니다.`;
  if (v.receipts.length > PROFILE_LIMITS.receipts)
    return `수혜 이력은 최대 ${PROFILE_LIMITS.receipts}개까지 저장할 수 있습니다.`;
  return undefined;
}
