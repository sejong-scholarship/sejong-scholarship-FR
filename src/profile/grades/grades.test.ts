import { beforeAll, describe, expect, it } from 'vitest';
import {
  makeFakeTranscriptRows,
  type FakeRow,
  makeFakeTranscriptXlsx,
  SAMPLE_ROWS,
} from '../../test/transcript-fixtures';
import {
  buildTermGrades,
  classifyTerm,
  computeTerms,
  cumulativeGpa,
  findMissingRegularTerms,
  parseTranscript,
  parseTranscriptRows,
  readSheetRows,
  TranscriptFormatError,
  unknownTermLabels,
} from './index';

const load = async () =>
  parseTranscriptRows(await readSheetRows(makeFakeTranscriptXlsx(SAMPLE_ROWS)));

const row = (
  year: number,
  term: string,
  name: string,
  credits: number,
  grade: string,
  point: number | '',
  method = 'GRADE',
): FakeRow => ({ year, term, name, credits, method, grade, point });

describe('기이수성적 엑셀 파싱', () => {
  it('가짜 xlsx를 읽어 과목 목록을 만든다', async () => {
    const courses = await load();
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

  it('xlsx가 아닌 바이트는 같은 오류', async () => {
    const rows = await readSheetRows(new Uint8Array([1, 2, 3, 4]));
    expect(() => parseTranscriptRows(rows)).toThrow(TranscriptFormatError);
  });

  it('성적 행이 없으면 오류', () => {
    expect(() => parseTranscriptRows(makeFakeTranscriptRows([]))).toThrow(
      '성적 행이 없는',
    );
  });
});

describe('학기별 계산', () => {
  let courses: Awaited<ReturnType<typeof load>>;
  beforeAll(async () => {
    courses = await load();
  });
  const load_ = () => courses;
  const rows = () => computeTerms(load_());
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
    expect(seasonal.kind).toBe('summer');
    expect(seasonal.semester).toBe(1);
    expect(unknownTermLabels(load_())).toEqual([]);
    // (13.5+9+0+12 + 12+10.5) / (9+3+6)
    expect(cumulativeGpa(load_())).toBe(3.17);
  });

  it('학생이 정규로 고른 표기는 정규학기로 계산한다', () => {
    const r = computeTerms(load_(), [], { 여름계절: 'regular2' }).find(
      (x) => x.year === 2024 && x.kind === 'regular2',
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
    const after = computeTerms(load_(), [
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
    const r = computeTerms(load_(), [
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

describe('학기 분류 (표기 → year·kind)', () => {
  it('여름·하계·summer는 1, 겨울·동계·winter는 2로 정규가 아닌 계절학기', () => {
    const cases: [string, 'summer' | 'winter'][] = [
      ['여름계절', 'summer'],
      ['하계', 'summer'],
      ['Summer', 'summer'],
      ['겨울계절', 'winter'],
      ['동계', 'winter'],
      ['WINTER', 'winter'],
    ];
    cases.forEach(([label, kind]) => {
      expect(classifyTerm(label)).toBe(kind);
      const [t] = computeTerms([
        {
          year: 2024,
          termLabel: label,
          name: 'x',
          credits: 3,
          method: 'GRADE',
          grade: 'A0',
          point: 4,
        },
      ]);
      expect(t).toMatchObject({
        kind,
        regular: false,
        semester: kind === 'summer' ? 1 : 2,
      });
    });
  });

  it('처음 보는 표기는 학생이 고르기 전까지 분류하지 않는다', () => {
    expect(classifyTerm('특별학기')).toBeUndefined();
    expect(classifyTerm('특별학기', { 특별학기: 'winter' })).toBe('winter');
    const c = {
      year: 2024,
      termLabel: '특별학기',
      name: 'x',
      credits: 3,
      method: 'GRADE',
      grade: 'A0',
      point: 4,
    };
    expect(unknownTermLabels([c])).toEqual(['특별학기']);
    expect(computeTerms([c])).toEqual([]);
  });
});

describe('같은 정규학기는 한 행으로 합친다', () => {
  const c = (term: string, name: string, grade = 'A0', point = 4) => ({
    year: 2024,
    termLabel: term,
    name,
    credits: 3,
    method: 'GRADE',
    grade,
    point,
  });

  it('"1학기로 취급"을 고른 표기는 같은 해 1학기와 한 행으로 계산한다', () => {
    const courses = [c('1학기', 'A'), c('특별학기', 'B', 'B0', 3)];
    const rows = computeTerms(courses, [], { 특별학기: 'regular1' });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      year: 2024,
      semester: 1,
      regular: true,
      credits: 6,
      gpa: 3.5,
    });
  });

  it('재수강으로 표기가 다른 항목을 더해도 정규학기 저장 행은 중복되지 않는다', () => {
    const courses = [
      c('1학기', 'A'),
      c('봄학기', 'B'),
      c('2학기', 'C'),
      c('가을', 'D'),
    ];
    const rows = computeTerms(
      courses,
      [
        {
          year: 2024,
          termLabel: '봄학기',
          name: 'R',
          credits: 3,
          method: 'GRADE',
          grade: 'F',
        },
      ],
      { 봄학기: 'regular1', 가을: 'regular2' },
    );
    const grades = buildTermGrades(rows, [], {});
    const regular = grades.filter((g) => g.regular);
    const keys = regular.map((g) => `${g.year}:${g.semester}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.sort()).toEqual(['2024:1', '2024:2']);
  });
});

describe('엑셀 형식 내성', () => {
  const rowsOf = (list: FakeRow[]) => makeFakeTranscriptRows(list);

  it('년도·학기가 빈 요약 행(합계 등)은 건너뛴다', () => {
    const rows = rowsOf([row(2024, '1학기', 'A', 3, 'A0', 4)]);
    rows.push(['', '', '', '', '합계', '', '', '', 3, '', '', 4, '']);
    const result = parseTranscript(rows);
    expect(result.courses).toHaveLength(1);
    expect(result.issues).toEqual([]);
  });

  it('GRADE인데 평점이 비면 등급으로 4.5 체계 평점을 채운다', () => {
    const grades: [string, number][] = [
      ['A+', 4.5],
      ['A0', 4],
      ['B+', 3.5],
      ['B0', 3],
      ['C+', 2.5],
      ['C0', 2],
      ['D+', 1.5],
      ['D0', 1],
      ['F', 0],
    ];
    const { courses } = parseTranscript(
      rowsOf(grades.map(([g], i) => row(2024, '1학기', `과목${i}`, 3, g, ''))),
    );
    expect(courses.map((x) => x.point)).toEqual(grades.map(([, p]) => p));
  });

  it('등급도 평점도 없는 과목은 오류 목록에 넣고 계산에서 뺀다', () => {
    const { courses, issues } = parseTranscript(
      rowsOf([
        row(2024, '1학기', 'OK', 3, 'A0', 4),
        row(2024, '1학기', '빈성적', 3, '', ''),
      ]),
    );
    expect(courses.map((x) => x.name)).toEqual(['OK']);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ line: 5, name: '빈성적' });
  });

  it('P/NP는 평점이 비어도 오류가 아니다', () => {
    const { courses, issues } = parseTranscript(
      rowsOf([row(2024, '1학기', '실습', 1, 'P', '', 'P/NP')]),
    );
    expect(courses).toHaveLength(1);
    expect(issues).toEqual([]);
  });

  it('년도가 숫자가 아니면 여전히 형식 오류', () => {
    const rows = rowsOf([row(2024, '1학기', 'A', 3, 'A0', 4)]);
    rows.push([
      '',
      'abc',
      '1학기',
      '',
      'X',
      '',
      '',
      '',
      3,
      'GRADE',
      'A0',
      4,
      '',
    ]);
    expect(() => parseTranscript(rows)).toThrow(TranscriptFormatError);
  });
});
