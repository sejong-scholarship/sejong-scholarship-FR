import { describe, expect, it } from 'vitest';
import {
  makeFakeTranscriptRows,
  makeFakeTranscriptXlsx,
  SAMPLE_ROWS,
} from '../../test/transcript-fixtures';
import {
  computeTerms,
  cumulativeGpa,
  findMissingRegularTerms,
  parseTranscriptRows,
  readSheetRows,
  TranscriptFormatError,
  unknownTermLabels,
} from './index';

const load = () =>
  parseTranscriptRows(readSheetRows(makeFakeTranscriptXlsx(SAMPLE_ROWS)));

describe('기이수성적 엑셀 파싱', () => {
  it('가짜 xlsx를 읽어 과목 목록을 만든다', () => {
    const courses = load();
    expect(courses).toHaveLength(SAMPLE_ROWS.length);
    expect(courses[0]).toMatchObject({
      year: 2024,
      termLabel: '1학기',
      credits: 3,
      method: 'GRADE',
      grade: 'A+',
      point: 4.5,
    });
  });

  it('3행 머리글이 다르면 학사정보포털 파일이 아니라는 오류', () => {
    const wrong = makeFakeTranscriptRows(SAMPLE_ROWS, ['번호', '년도']);
    expect(() => parseTranscriptRows(wrong)).toThrow(TranscriptFormatError);
    expect(() => parseTranscriptRows(wrong)).toThrow(
      '학사정보포털 기이수성적 파일이 아닙니다',
    );
  });

  it('xlsx가 아닌 바이트는 같은 오류', () => {
    expect(() =>
      parseTranscriptRows(readSheetRows(new Uint8Array([1, 2, 3, 4]))),
    ).toThrow(TranscriptFormatError);
  });

  it('성적 행이 없으면 오류', () => {
    expect(() => parseTranscriptRows(makeFakeTranscriptRows([]))).toThrow(
      '성적 행이 없는',
    );
  });
});

describe('학기별 계산', () => {
  const rows = () => computeTerms(load());
  const find = (year: number, label: string) =>
    rows().find((r) => r.year === year && r.termLabel === label)!;

  it('취득학점은 F·NP를 빼고, P/NP 제외 취득학점은 GRADE 과목 중 F를 뺀다', () => {
    const t = find(2024, '1학기');
    expect(t.credits).toBe(7); // A+3 + B0 3 + P 1 (F 제외)
    expect(t.gradedCredits).toBe(6);
    const t2 = find(2025, '1학기');
    expect(t2.credits).toBe(6); // NP 2학점 제외
    expect(t2.gradedCredits).toBe(6);
  });

  it('학기 평점은 F를 분모에 넣어 평균을 낮춘다 (P/NP는 제외)', () => {
    expect(find(2024, '1학기').gpa).toBe(2.5); // (13.5+9+0)/9
    expect(find(2025, '1학기').gpa).toBe(3.75);
  });

  it('1·2학기가 아닌 학기는 계절학기로 정규 계산에서 빼지만 누적 평점에는 넣는다', () => {
    const seasonal = find(2024, '여름계절');
    expect(seasonal.regular).toBe(false);
    expect(seasonal.kind).toBe('seasonal');
    expect(unknownTermLabels(load())).toEqual(['여름계절']);
    // (13.5+9+0+12 + 12+10.5) / (9+3+6)
    expect(cumulativeGpa(load())).toBe(3.17);
  });

  it('학생이 정규로 고른 표기는 정규학기로 계산한다', () => {
    const r = computeTerms(load(), [], { 여름계절: 'regular2' }).find(
      (x) => x.termLabel === '여름계절',
    )!;
    expect(r.regular).toBe(true);
    expect(r.semester).toBe(2);
  });

  it('첫 학기와 마지막 학기 사이에 빠진 정규학기를 찾는다', () => {
    expect(findMissingRegularTerms(rows())).toEqual([
      { year: 2024, semester: 2 },
    ]);
  });

  it('재수강 과목을 원래 학기에 추가하면 다시 계산하고 직접 수정으로 표시한다', () => {
    const base = find(2024, '1학기');
    expect(base.manual).toBe(false);
    const after = computeTerms(load(), [
      {
        year: 2024,
        termLabel: '1학기',
        name: '재수강과목',
        credits: 3,
        method: 'GRADE',
        grade: 'D+',
      },
    ]).find((r) => r.year === 2024 && r.termLabel === '1학기')!;
    expect(after.manual).toBe(true);
    expect(after.credits).toBe(10);
    expect(after.gradedCredits).toBe(9);
    expect(after.gpa).toBe(2.25); // (13.5+9+0+4.5)/12
  });

  it('재수강 원학기가 파일에 없으면 그 학기를 새로 만든다 (빠진 학기 목록에서 사라짐)', () => {
    const r = computeTerms(load(), [
      {
        year: 2024,
        termLabel: '2학기',
        name: '재수강과목',
        credits: 3,
        method: 'GRADE',
        grade: 'F',
      },
    ]);
    const t = r.find((x) => x.year === 2024 && x.semester === 2 && x.regular)!;
    expect(t.credits).toBe(0);
    expect(t.gpa).toBe(0);
    expect(t.manual).toBe(true);
    expect(findMissingRegularTerms(r)).toEqual([]);
  });
});
