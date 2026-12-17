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

export type TermKind = 'regular1' | 'regular2' | 'seasonal';

/** 학기별 계산 결과 (검토 표의 한 줄) */
export type TermRow = {
  key: string;
  year: number;
  termLabel: string;
  kind: TermKind;
  /** 서버에 저장될 학기 번호. 계절학기는 정규 계산에서 제외되며 regular=false */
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
