/** 기이수성적 엑셀의 한 행 (과목) */
export type Course = {
  year: number;
  /** 파일의 학기 표기 그대로 ("1학기", "2학기", 그 밖은 계절학기 등) */
  termLabel: string;
  name: string;
  credits: number;
  /** 평가방식: GRADE 또는 P/NP 등 */
  method: string;
  grade: string;
  point: number;
};

/** 학기 분류: 정규 1·2학기, 여름·겨울 계절학기 */
export type TermKind = 'regular1' | 'regular2' | 'summer' | 'winter';

/** 학기별 계산 결과 (검토 표의 한 줄) */
export type TermRow = {
  /** `${year}:${kind}` — 표기 문자열이 아니라 분류 결과로 묶는다 */
  key: string;
  year: number;
  /** 화면에 보일 이름 (1학기 · 2학기 · 여름계절 · 겨울계절) */
  termLabel: string;
  kind: TermKind;
  /** 서버에 저장될 학기 번호. 여름계절=1, 겨울계절=2이며 regular=false */
  semester: 1 | 2;
  regular: boolean;
  status: 'enrolled' | 'on_leave';
  credits: number;
  gradedCredits: number;
  gpa?: number;
  /** 재수강 과목을 직접 추가해 고친 학기 */
  manual: boolean;
};

/** 재수강했다고 답한 과목 (원래 들은 학기 기준) */
export type RetakeEntry = {
  year: number;
  /** 원래 들은 학기: 1학기 · 2학기 (계절학기였으면 파일의 표기) */
  termLabel: string;
  name: string;
  credits: number;
  method: string;
  grade: string;
};
