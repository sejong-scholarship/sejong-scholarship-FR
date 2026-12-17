import type { WorkBook } from 'xlsx';
import { GRADE_METHOD, GRADE_POINTS } from './calc';
import type { Course } from './types';

/** 학사정보포털 기이수성적 엑셀의 3행 머리글 */
export const TRANSCRIPT_HEADERS = [
  '순번',
  '년도',
  '학기',
  '학수번호',
  '교과목명',
  '이수구분',
  '교직영역',
  '선택영역',
  '학점',
  '평가방식',
  '등급',
  '평점',
  '개설학과코드',
] as const;

const HEADER_ROW_INDEX = 2;

export class TranscriptFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TranscriptFormatError';
  }
}

export const NOT_TRANSCRIPT_MESSAGE =
  '학사정보포털 기이수성적 파일이 아닙니다. 포털에서 내려받은 원본 엑셀을 올려 주세요.';

const text = (v: unknown) =>
  v == null ? '' : (typeof v === 'string' ? v : String(v as number)).trim();

function num(v: unknown): number {
  const s = text(v);
  return s === '' ? NaN : Number(s);
}

/**
 * 엑셀 첫 시트를 행 배열로 읽는다. 브라우저에서만 처리하고 어디로도 보내지 않는다.
 * xlsx는 크기가 커서 파일을 고른 뒤에야 불러온다 (번들 분리).
 */
export async function readSheetRows(
  data: ArrayBuffer | Uint8Array,
): Promise<unknown[][]> {
  const XLSX = await import('xlsx');
  let workbook: WorkBook;
  try {
    workbook = XLSX.read(data, { type: 'array' });
  } catch {
    throw new TranscriptFormatError(NOT_TRANSCRIPT_MESSAGE);
  }
  const first = workbook.SheetNames[0];
  const sheet = first ? workbook.Sheets[first] : undefined;
  if (!sheet) throw new TranscriptFormatError(NOT_TRANSCRIPT_MESSAGE);
  return XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    blankrows: true,
    defval: '',
  });
}

/** 계산에서 뺀 행 */
export type RowIssue = { line: number; name: string; message: string };

export type ParseResult = { courses: Course[]; issues: RowIssue[] };

/**
 * 행 배열(머리글 포함)에서 과목 목록을 뽑는다. 머리글이 다르면 TranscriptFormatError.
 * - 년도·학기가 모두 빈 행(합계 등 요약 행)은 건너뛴다.
 * - GRADE인데 평점이 비면 등급으로 4.5 체계 평점을 채운다.
 * - 등급도 평점도 없으면 issues에 담고 과목에서 뺀다.
 */
export function parseTranscript(rows: unknown[][]): ParseResult {
  const header = rows[HEADER_ROW_INDEX];
  const ok =
    Array.isArray(header) &&
    TRANSCRIPT_HEADERS.every((h, i) => text(header[i]) === h);
  if (!ok) throw new TranscriptFormatError(NOT_TRANSCRIPT_MESSAGE);

  const courses: Course[] = [];
  const issues: RowIssue[] = [];
  rows.slice(HEADER_ROW_INDEX + 1).forEach((row, i) => {
    const line = HEADER_ROW_INDEX + 2 + i; // 사람이 보는 행 번호(1부터)
    if (!row || row.slice(0, 13).every((c) => text(c) === '')) return;
    if (text(row[1]) === '' && text(row[2]) === '') return; // 요약 행
    const year = num(row[1]);
    const credits = num(row[8]);
    if (!Number.isInteger(year) || !Number.isFinite(credits)) {
      throw new TranscriptFormatError(
        `${line}행의 년도 또는 학점을 읽을 수 없습니다.`,
      );
    }
    const method = text(row[9]);
    const grade = text(row[10]);
    let point = num(row[11]);
    if (!Number.isFinite(point)) {
      if (method === GRADE_METHOD) {
        const fromGrade = GRADE_POINTS[grade];
        if (fromGrade === undefined) {
          issues.push({
            line,
            name: text(row[4]),
            message: '등급·평점을 알 수 없어 계산에서 제외했습니다.',
          });
          return;
        }
        point = fromGrade;
      } else {
        point = 0;
      }
    }
    courses.push({
      year,
      termLabel: text(row[2]),
      name: text(row[4]),
      credits,
      method,
      grade,
      point,
    });
  });
  if (courses.length === 0)
    throw new TranscriptFormatError('성적 행이 없는 파일입니다.');
  return { courses, issues };
}

/** 과목 목록만 필요할 때 */
export function parseTranscriptRows(rows: unknown[][]): Course[] {
  return parseTranscript(rows).courses;
}

export async function parseTranscriptFile(file: File): Promise<ParseResult> {
  return parseTranscript(await readSheetRows(await file.arrayBuffer()));
}
