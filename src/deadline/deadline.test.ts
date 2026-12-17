import { describe, expect, it } from 'vitest';
import { deadlineInfo, kstParts, URGENT_DAYS } from './deadline';

// 2027-01-31 23:59:59 KST = 2027-01-31T14:59:59Z
const END_OF_DAY = '2027-01-31T14:59:59.000Z';
const at = (iso: string) => new Date(iso);

describe('kstParts', () => {
  it('UTC 날짜와 KST 날짜가 달라지는 경계를 KST로 계산한다', () => {
    // 2027-01-31T15:00:00Z = 2027-02-01 00:00 KST
    expect(kstParts('2027-01-31T15:00:00.000Z')).toEqual({
      year: 2027,
      month: 2,
      day: 1,
    });
    expect(kstParts('2027-01-31T14:59:59.000Z')).toEqual({
      year: 2027,
      month: 1,
      day: 31,
    });
  });
});

describe('deadlineInfo', () => {
  it('마감이 없으면 상시', () => {
    expect(deadlineInfo(null, at('2027-01-01T00:00:00Z'))).toMatchObject({
      kind: 'always',
      label: '상시',
      urgent: false,
    });
    expect(deadlineInfo(undefined, new Date()).kind).toBe('always');
  });

  it('남은 날짜를 D-n으로 센다', () => {
    const info = deadlineInfo(END_OF_DAY, at('2027-01-20T03:00:00Z'));
    expect(info).toMatchObject({ kind: 'dday', days: 11, label: 'D-11' });
    expect(info.urgent).toBe(false);
  });

  it('임박은 3일 이내부터 (D-3 포함, D-4 제외)', () => {
    expect(URGENT_DAYS).toBe(3);
    const d3 = deadlineInfo(END_OF_DAY, at('2027-01-28T00:00:00Z'));
    expect(d3).toMatchObject({ label: 'D-3', urgent: true });
    const d4 = deadlineInfo(END_OF_DAY, at('2027-01-27T00:00:00Z'));
    expect(d4).toMatchObject({ label: 'D-4', urgent: false });
  });

  it('마감 당일은 23:59:59 KST까지 "오늘 마감"', () => {
    // 2027-01-31 00:00 KST = 01-30T15:00Z
    const start = deadlineInfo(END_OF_DAY, at('2027-01-30T15:00:00Z'));
    expect(start).toMatchObject({
      kind: 'today',
      label: '오늘 마감',
      urgent: true,
      days: 0,
    });
    const last = deadlineInfo(END_OF_DAY, at('2027-01-31T14:59:59Z'));
    expect(last.kind).toBe('today');
  });

  it('KST 날짜 기준이라 UTC로는 전날 저녁이어도 다음 날로 센다', () => {
    // 2027-01-30T16:00Z = 01-31 01:00 KST → 당일
    expect(deadlineInfo(END_OF_DAY, at('2027-01-30T16:00:00Z')).kind).toBe(
      'today',
    );
    // 2027-01-30T14:00Z = 01-30 23:00 KST → D-1
    expect(deadlineInfo(END_OF_DAY, at('2027-01-30T14:00:00Z')).label).toBe(
      'D-1',
    );
  });

  it('마감 시각이 지나면 마감 (1초 뒤부터)', () => {
    const closed = deadlineInfo(END_OF_DAY, at('2027-01-31T15:00:00Z'));
    expect(closed).toMatchObject({
      kind: 'closed',
      label: '마감',
      urgent: false,
    });
  });

  it('시각이 있는 마감은 그 시각 전까지 당일', () => {
    const noon = '2027-01-31T03:00:00.000Z'; // 12:00 KST
    expect(deadlineInfo(noon, at('2027-01-31T02:59:59Z')).kind).toBe('today');
    expect(deadlineInfo(noon, at('2027-01-31T03:00:01Z')).kind).toBe('closed');
  });

  it('잘못된 날짜 문자열은 상시로 본다', () => {
    expect(deadlineInfo('not-a-date', new Date()).kind).toBe('always');
  });
});
