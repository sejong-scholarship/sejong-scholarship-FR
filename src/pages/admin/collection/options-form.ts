import type { CollectionOptions } from '../../../api/admin';

/** 수집 옵션 입력값 (폼에서는 숫자도 문자열로 받는다) */
export type OptionsFormValues = {
  maxPages: string;
  since: string;
  onlyNew: boolean;
  attachments: boolean;
};

export const emptyOptionsForm: OptionsFormValues = {
  maxPages: '',
  since: '',
  onlyNew: false,
  attachments: false,
};

/** 폼 값 → API options. 비운 칸은 보내지 않는다 (수집기 기본값). */
export function toOptions(v: OptionsFormValues): CollectionOptions {
  const options: CollectionOptions = {};
  if (v.maxPages.trim() !== '') options.maxPages = Number(v.maxPages);
  if (v.since !== '') options.since = v.since;
  options.onlyNew = v.onlyNew;
  options.attachments = v.attachments;
  return options;
}

export function fromOptions(
  o: CollectionOptions | undefined,
): OptionsFormValues {
  return {
    maxPages: o?.maxPages === undefined ? '' : String(o.maxPages),
    since: o?.since ?? '',
    onlyNew: o?.onlyNew ?? false,
    attachments: o?.attachments ?? false,
  };
}

export function validateMaxPages(v: string): true | string {
  if (v.trim() === '') return true;
  const n = Number(v);
  return (
    (Number.isInteger(n) && n >= 1 && n <= 100) ||
    '1~100 사이 정수로 입력하세요.'
  );
}

export function validateSince(v: string): true | string {
  if (v === '') return true;
  return /^\d{4}-\d{2}-\d{2}$/.test(v) || 'YYYY-MM-DD 형식으로 입력하세요.';
}
