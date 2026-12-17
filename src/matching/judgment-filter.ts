import type { FinalResult } from './compose';

/** 맞춤 판정 필터 (기본: 지원 가능 + 확인 필요). 공고 목록·마감 캘린더가 함께 쓴다. */
export const JUDGMENT_FILTERS = {
  default: {
    label: '지원 가능 + 확인 필요',
    pass: ['eligible', 'check_needed'],
  },
  eligible: { label: '지원 가능', pass: ['eligible'] },
  check_needed: { label: '확인 필요', pass: ['check_needed'] },
  ineligible: { label: '지원 불가', pass: ['ineligible'] },
  all: { label: '전체', pass: ['eligible', 'check_needed', 'ineligible'] },
} as const satisfies Record<string, { label: string; pass: FinalResult[] }>;

export type JudgmentFilter = keyof typeof JUDGMENT_FILTERS;

export const isJudgmentFilter = (v: string | null): v is JudgmentFilter =>
  v !== null && Object.hasOwn(JUDGMENT_FILTERS, v);
