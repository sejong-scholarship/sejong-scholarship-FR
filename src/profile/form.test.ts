import { describe, expect, it } from 'vitest';
import {
  emptyForm,
  findLimitExceeded,
  toFormValues,
  toProfilePayload,
} from './form';
import type { Profile } from './types';

const server: Profile = {
  enrollment_status: 'enrolled',
  grade_level: 3,
  departments: ['history'],
  terms: [
    {
      year: 2024,
      semester: 1,
      status: 'enrolled',
      regular: true,
      gpa: 3.5,
      credits: 18,
      graded_credits: 18,
      percentile: 12,
    },
    {
      year: 2024,
      semester: 1,
      status: 'enrolled',
      regular: false,
      gpa: 4,
      credits: 3,
    },
  ],
  cumulative: { gpa: 3.6, percentile: 15 },
  receipts: [
    {
      name: '가상장학',
      scholarship_id: 's1',
      term: { year: 2024, semester: 1 },
      nature: 'tuition',
      amount_krw: 1000000,
      coverage_ratio: 0.5,
    },
  ],
};

describe('저장 시 서버 값 보존', () => {
  const values = () => toFormValues(server, {});

  it('폼에 없는 필드(percentile·coverage_ratio)는 서버 원본에서 유지한다', () => {
    const payload = toProfilePayload(values(), server);
    expect(payload.terms[0]).toMatchObject({ gpa: 3.5, percentile: 12 });
    expect(payload.terms[1]?.percentile).toBeUndefined();
    expect(payload.cumulative).toEqual({ gpa: 3.6, percentile: 15 });
    expect(payload.receipts[0]).toMatchObject({
      coverage_ratio: 0.5,
      amount_krw: 1000000,
    });
  });

  it('폼에서 고친 값은 그대로 반영하고, 비운 값은 지운다', () => {
    const v = values();
    v.terms[0]!.gpa = '';
    v.receipts[0]!.amount_krw = '2000000';
    const payload = toProfilePayload(v, server);
    expect(payload.terms[0]?.gpa).toBeUndefined();
    expect(payload.terms[0]?.percentile).toBe(12);
    expect(payload.receipts[0]).toMatchObject({
      amount_krw: 2000000,
      coverage_ratio: 0.5,
    });
  });

  it('삭제한 학기·수혜 내역은 되살리지 않고, 새로 만든 행은 서버 값을 받지 않는다', () => {
    const v = values();
    v.terms = v.terms.filter((t) => t.regular === false);
    v.receipts = [];
    const payload = toProfilePayload(v, server);
    expect(payload.terms).toHaveLength(1);
    expect(payload.terms[0]?.percentile).toBeUndefined();
    expect(payload.receipts).toEqual([]);
  });

  it('원본이 없으면(첫 저장) 폼 값만 보낸다', () => {
    const payload = toProfilePayload(values(), null);
    expect(payload.terms[0]?.percentile).toBeUndefined();
    expect(payload.cumulative).toEqual({ gpa: 3.6 });
  });
});

describe('저장 상한', () => {
  const departments = (n: number) =>
    Array.from({ length: n }, () => ({ code: 'history' }));

  it('상한까지는 통과하고, 고르지 않은 학과 행은 세지 않는다', () => {
    const v = emptyForm();
    v.departments = [...departments(5), { code: '' }];
    expect(findLimitExceeded(v)).toBeUndefined();
    v.departments = departments(6);
    expect(findLimitExceeded(v)).toContain('학과는 최대 5개');
  });
});
