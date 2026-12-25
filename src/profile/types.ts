// 프로필 형식: pipeline schema/profile.v1.schema.json (client_only 제외 = 서버 전송 대상)

export type EnrollmentStatus =
  'enrolled' | 'on_leave' | 'graduating' | 'exceeded_term';

export type Region = { sido: string; sigungu?: string };

export type TermGrade = {
  year: number;
  semester: 1 | 2;
  status: 'enrolled' | 'on_leave';
  gpa?: number;
  percentile?: number;
  credits?: number;
  graded_credits?: number;
  regular: boolean;
};

export type ReceiptNature = 'tuition' | 'living' | 'mixed' | 'unknown';

export type Receipt = {
  name: string;
  scholarship_id?: string;
  term: { year: number; semester: 1 | 2 };
  nature: ReceiptNature;
  amount_krw?: number;
  coverage_ratio?: number;
};

export type Profile = {
  enrollment_status: EnrollmentStatus;
  grade_level: number;
  completed_semesters?: number;
  is_final_year?: boolean;
  within_regular_semesters?: boolean;
  departments: string[];
  birth_year?: number;
  residence?: Region;
  guardian_residence?: Region;
  high_school_region?: Region;
  tuition_krw?: number;
  terms: TermGrade[];
  cumulative?: { gpa?: number; percentile?: number };
  receipts: Receipt[];
};

/** 브라우저에만 두는 값. 서버 요청에 넣지 않는다. */
export type ClientOnly = {
  income_bracket?: number;
  median_income_pct?: number;
  special_status?: string[];
  /** 특수자격에 해당하는 것이 없다고 학생이 직접 밝혔는지 (입력 안 함과 구분) */
  special_status_none?: boolean;
};

export const SPECIAL_STATUS_LABELS: Record<string, string> = {
  disabled: '장애인',
  veteran_family: '국가보훈 대상자·가족',
  basic_livelihood: '기초생활수급자',
  near_poverty: '차상위계층',
  multicultural: '다문화가정',
  single_parent: '한부모가정',
  north_korean_defector: '북한이탈주민',
  foreign_student: '외국인 유학생',
  orphan_or_facility: '보호종료·시설 아동',
};

/** 서버로 보내면 안 되는 키 (BE도 400으로 거절한다) */
export const CLIENT_ONLY_KEYS = [
  'client_only',
  'income_bracket',
  'median_income_pct',
  'special_status',
  'special_status_none',
] as const;
