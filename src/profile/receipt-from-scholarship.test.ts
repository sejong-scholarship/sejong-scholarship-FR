import { describe, expect, it } from 'vitest';
import { receiptOptionsFromRecord } from './receipt-from-scholarship';

const track = (over: object) => ({
  amount: { kind: 'fixed_krw', value: 1000000 },
  nature: 'unknown',
  duplicate_rules: [],
  ...over,
});

describe('receiptOptionsFromRecord', () => {
  it('트랙 하나: 성격과 고정 금액을 미리 채운다', () => {
    const o = receiptOptionsFromRecord({
      target_term: { year: 2026, semester: 2 },
      tracks: [track({ nature: 'living' })],
    });
    expect(o.term).toEqual({ year: 2026, semester: 2 });
    expect(o.tracks).toEqual([
      { name: undefined, nature: 'living', amount_krw: 1000000 },
    ]);
  });
  it('고정 금액이 아니면 금액은 비운다 (등록금 전액·비율·변동)', () => {
    const o = receiptOptionsFromRecord({
      tracks: [
        track({ amount: { kind: 'tuition_full' }, nature: 'tuition' }),
        track({ amount: { kind: 'tuition_ratio', value: 0.5 } }),
        track({ amount: { kind: 'variable' } }),
      ],
    });
    expect(o.tracks.map((t) => t.amount_krw)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect(o.term).toBeUndefined();
  });
  it('트랙이 여럿이면 이름을 함께 돌려준다', () => {
    const o = receiptOptionsFromRecord({
      tracks: [track({ name: '등록금 지원' }), track({ name: '학업장려금' })],
    });
    expect(o.tracks.map((t) => t.name)).toEqual(['등록금 지원', '학업장려금']);
  });
  it('모르는 형식이면 성격 unknown 하나로 물러난다', () => {
    expect(receiptOptionsFromRecord({}).tracks).toEqual([
      { nature: 'unknown' },
    ]);
    expect(
      receiptOptionsFromRecord({ tracks: [{ nature: 'zzz' }] }).tracks,
    ).toEqual([{ nature: 'unknown' }]);
  });
});
