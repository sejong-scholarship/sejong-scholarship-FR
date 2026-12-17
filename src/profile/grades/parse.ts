import * as XLSX from 'xlsx';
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

/** 엑셀 첫 시트를 행 배열로 읽는다. 브라우저에서만 처리하고 어디로도 보내지 않는다. */
export function readSheetRows(data: ArrayBuffer | Uint8Array): unknown[][] {
  let workbook: XLSX.WorkBook;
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

/** 행 배열(머리글 포함)에서 과목 목록을 뽑는다. 머리글이 다르면 TranscriptFormatError. */
export function parseTranscriptRows(rows: unknown[][]): Course[] {
  const header = rows[HEADER_ROW_INDEX];
  const ok =
    Array.isArray(header) &&
    TRANSCRIPT_HEADERS.every((h, i) => text(header[i]) === h);
  if (!ok) throw new TranscriptFormatError(NOT_TRANSCRIPT_MESSAGE);

  const courses: Course[] = [];
  rows.slice(HEADER_ROW_INDEX + 1).forEach((row, i) => {
    const line = HEADER_ROW_INDEX + 2 + i; // 사람이 보는 행 번호(1부터)
    if (!row || row.slice(0, 13).every((c) => text(c) === '')) return;
    const year = num(row[1]);
    const credits = num(row[8]);
    if (!Number.isInteger(year) || !Number.isFinite(credits)) {
      throw new TranscriptFormatError(
        `${line}행의 년도 또는 학점을 읽을 수 없습니다.`,
      );
    }
    const point = num(row[11]);
    courses.push({
      year,
      termLabel: text(row[2]),
      name: text(row[4]),
      credits,
      method: text(row[9]),
      grade: text(row[10]),
      point: Number.isFinite(point) ? point : 0,
    });
  });
  if (courses.length === 0)
    throw new TranscriptFormatError('성적 행이 없는 파일입니다.');
  return courses;
}

export async function parseTranscriptFile(file: File): Promise<Course[]> {
  return parseTranscriptRows(readSheetRows(await file.arrayBuffer()));
}
