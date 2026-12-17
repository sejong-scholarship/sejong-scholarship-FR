import * as XLSX from 'xlsx';
import { TRANSCRIPT_HEADERS } from '../profile/grades/parse';

// 테스트·개발용 가짜 기이수성적 xlsx 생성. 실제 성적 파일은 쓰지 않는다.

export type FakeRow = {
  year: number;
  term: string;
  name: string;
  credits: number;
  method: string;
  grade: string;
  point: number | '';
};

export function makeFakeTranscriptRows(
  rows: FakeRow[],
  headers: readonly string[] = TRANSCRIPT_HEADERS,
): unknown[][] {
  return [
    ['기이수성적조회'],
    [],
    [...headers],
    ...rows.map((r, i) => [
      i + 1,
      r.year,
      r.term,
      `FAKE${String(i).padStart(3, '0')}`,
      r.name,
      '전공선택',
      '',
      '',
      r.credits,
      r.method,
      r.grade,
      r.point,
      'X000',
    ]),
  ];
}

export function makeFakeTranscriptXlsx(
  rows: FakeRow[],
  headers: readonly string[] = TRANSCRIPT_HEADERS,
): Uint8Array {
  const sheet = XLSX.utils.aoa_to_sheet(makeFakeTranscriptRows(rows, headers));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, '기이수성적');
  return XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as Uint8Array;
}

const g = (
  year: number,
  term: string,
  name: string,
  credits: number,
  grade: string,
  point: number | '',
  method = 'GRADE',
): FakeRow => ({ year, term, name, credits, method, grade, point });

/** F·NP·계절학기·빠진 학기(2024-2)를 모두 가진 샘플 */
export const SAMPLE_ROWS: FakeRow[] = [
  g(2024, '1학기', '가상과목A', 3, 'A+', 4.5),
  g(2024, '1학기', '가상과목B', 3, 'B0', 3.0),
  g(2024, '1학기', '가상과목C', 3, 'F', 0),
  g(2024, '1학기', '가상실습', 1, 'P', 0, 'P/NP'),
  g(2024, '여름계절', '가상계절과목', 3, 'A0', 4.0),
  g(2025, '1학기', '가상과목D', 3, 'A0', 4.0),
  g(2025, '1학기', '가상과목E', 2, 'NP', 0, 'P/NP'),
  g(2025, '1학기', '가상과목F', 3, 'B+', 3.5),
];
