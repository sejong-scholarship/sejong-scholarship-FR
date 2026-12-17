import { describe, expect, it } from 'vitest';
import type { ScholarshipSummary } from '../api/scholarships';
import type { ComposedSummary } from '../matching/compose';
import {
  buildEntries,
  filterEntries,
  isDefaultExport,
  monthGrid,
  shiftMonth,
  upcoming,
} from './model';

const NOW = new Date('2026-12-17T03:00:00Z'); // 12:00 KST
const sch = (id: string, deadline: string | null): ScholarshipSummary => ({
  id,
  name: `공고 ${id}`,
  organization: null,
  category: null,
  applyRoute: null,
  deadline,
  amountSummary: null,
  url: null,
  postedAt: null,
});
const j = (
  result: 'eligible' | 'check_needed' | 'ineligible',
  deadlinePassed = false,
) => ({ result, deadlinePassed }) as unknown as ComposedSummary;

describe('buildEntries', () => {
  const items = [
    sch('b', '2026-12-25T14:59:59.000Z'),
    sch('a', '2026-12-20T14:59:59.000Z'),
    sch('x', null),
    sch('old', '2026-12-01T14:59:59.000Z'),
  ];
  it('마감 없는 공고를 빼고 마감순으로 정렬하며 KST 날짜 키를 단다', () => {
    const e = buildEntries(items, null, NOW);
    expect(e.map((x) => x.id)).toEqual(['old', 'a', 'b']);
    expect(e[1]?.dateKey).toBe('2026-12-20');
    expect(e[0]?.closed).toBe(true);
    expect(e[1]?.result).toBeUndefined();
  });
  it('UTC로는 다음 날 00시여도 KST 마감일에 놓인다', () => {
    const e = buildEntries([sch('k', '2026-12-31T15:00:00.000Z')], null, NOW);
    expect(e[0]?.dateKey).toBe('2027-01-01');
  });
  it('판정을 붙이고 서버가 마감이라 하면 마감으로 본다', () => {
    const map = new Map([
      ['a', j('eligible')],
      ['b', j('check_needed', true)],
    ]);
    const e = buildEntries(items, map, NOW);
    expect(e.find((x) => x.id === 'a')).toMatchObject({
      result: 'eligible',
      closed: false,
    });
    expect(e.find((x) => x.id === 'b')?.closed).toBe(true);
  });
});

describe('filterEntries·isDefaultExport', () => {
  const map = new Map([
    ['a', j('eligible')],
    ['b', j('check_needed')],
    ['c', j('ineligible')],
  ]);
  const e = buildEntries(
    [
      sch('a', '2026-12-20T14:59:59.000Z'),
      sch('b', '2026-12-21T14:59:59.000Z'),
      sch('c', '2026-12-22T14:59:59.000Z'),
      sch('d', '2026-12-23T14:59:59.000Z'),
    ],
    map,
    NOW,
  );
  it('기본은 지원 가능 + 확인 필요, 전체는 모두', () => {
    expect(filterEntries(e, 'default').map((x) => x.id)).toEqual([
      'a',
      'b',
      'd',
    ]);
    expect(filterEntries(e, 'ineligible').map((x) => x.id)).toEqual(['c', 'd']);
    expect(filterEntries(e, 'all')).toHaveLength(4);
  });
  it('내보내기 기본 선택은 안 지난 지원 가능·확인 필요', () => {
    expect(e.filter(isDefaultExport).map((x) => x.id)).toEqual(['a', 'b']);
  });
});

describe('monthGrid', () => {
  it('2026-12: 12월 1일은 화요일, 5주', () => {
    const g = monthGrid(2026, 12);
    expect(g).toHaveLength(5);
    expect(g[0]?.[2]).toMatchObject({ key: '2026-12-01', inMonth: true });
    expect(g[0]?.[0]).toMatchObject({ key: '2026-11-29', inMonth: false });
    expect(g[4]?.[6]).toMatchObject({ key: '2027-01-02', inMonth: false });
  });
  it('일요일에 시작하는 달은 앞 빈 칸이 없다 (2027-08)', () => {
    const g = monthGrid(2027, 8);
    expect(g[0]?.[0]).toMatchObject({ key: '2027-08-01', inMonth: true });
  });
});

describe('shiftMonth·upcoming', () => {
  it('연도 경계를 넘긴다', () => {
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2027, 1, -1)).toEqual({ year: 2026, month: 12 });
  });
  it('다가오는 마감은 지난 것을 빼고 개수를 자른다', () => {
    const e = buildEntries(
      [
        sch('old', '2026-12-01T14:59:59.000Z'),
        sch('a', '2026-12-20T14:59:59.000Z'),
        sch('b', '2026-12-25T14:59:59.000Z'),
      ],
      null,
      NOW,
    );
    expect(upcoming(e, NOW, 1).map((x) => x.id)).toEqual(['a']);
  });
});
