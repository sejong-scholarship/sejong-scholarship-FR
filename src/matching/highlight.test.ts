import { describe, expect, it } from 'vitest';
import { findQuote, splitBody } from './highlight';

describe('findQuote', () => {
  it('정확히 일치하면 원문 위치를 돌려준다', () => {
    const body = '가나다 평점 3.5점 이상인 자';
    const r = findQuote(body, '평점 3.5점 이상');
    expect(r && body.slice(r.start, r.end)).toBe('평점 3.5점 이상');
  });
  it('공백·줄바꿈 차이를 무시하고 원문 구간을 돌려준다', () => {
    const body = '앞\n  평점   3.5점\n이상인 자';
    const r = findQuote(body, '평점 3.5점 이상');
    expect(r && body.slice(r.start, r.end)).toBe('평점   3.5점\n이상');
  });
  it('없으면 null, 빈 문장도 null', () => {
    expect(findQuote('본문', '없는 문장')).toBeNull();
    expect(findQuote('본문', '   ')).toBeNull();
  });
});

describe('splitBody', () => {
  it('구간 앞뒤와 겹침을 처리한다', () => {
    const segs = splitBody('0123456789', [
      { id: 'b', range: { start: 3, end: 5 } },
      { id: 'a', range: { start: 2, end: 8 } },
      { id: 'c', range: { start: 7, end: 9 } },
    ]);
    expect(segs.map((s) => s.text).join('')).toBe('0123456789');
    expect(segs.find((s) => s.ids.includes('b'))?.ids).toContain('a');
    expect(segs.map((s) => s.ids.length > 0)).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });
});
