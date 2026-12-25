import type { components } from '../api/schema';

export type Duplicate = components['schemas']['DuplicateDto'];
export type DuplicateEffect = Duplicate['result'];
export type AffectsExisting = components['schemas']['AffectsExistingDto'];

/** 중복수혜 결과 문구 (이 공고 쪽) */
export const DUPLICATE_LABELS: Record<DuplicateEffect, string> = {
  ok: '중복수혜 문제 없음',
  reduced: '금액이 줄어들 수 있음',
  conflict: '함께 받을 수 없음',
  unknown: '중복수혜 확인 필요',
};

/** 목록 배지용 짧은 문구. ok는 표시하지 않는다. */
export const DUPLICATE_SHORT: Record<DuplicateEffect, string | null> = {
  ok: null,
  reduced: '감액 예상',
  conflict: '중복수혜 불가',
  unknown: '중복수혜 확인',
};

export const EXISTING_EFFECT_LABELS: Record<AffectsExisting['effect'], string> =
  {
    canceled: '취소될 수 있음',
    reduced: '감액될 수 있음',
    unknown: '영향을 받을 수 있음 (확인 필요)',
  };

export const formatKrw = (n: number): string =>
  `${n.toLocaleString('ko-KR')}원`;
