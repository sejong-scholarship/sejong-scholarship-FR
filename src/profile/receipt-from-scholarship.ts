import type { ReceiptNature } from './types';

// 서비스 공고 레코드(자격요건 스키마 tracks)에서 수혜 이력 입력의 기본값을 뽑는다.

export type ReceiptTrackOption = {
  name?: string;
  nature: ReceiptNature;
  /** 고정 금액(fixed_krw)일 때만 */
  amount_krw?: number;
};
export type ReceiptOptions = {
  term?: { year: number; semester: 1 | 2 };
  tracks: ReceiptTrackOption[];
};

const NATURES: readonly string[] = ['tuition', 'living', 'mixed', 'unknown'];
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null;

function toTrack(t: unknown): ReceiptTrackOption {
  if (!isObj(t)) return { nature: 'unknown' };
  const nature: ReceiptNature =
    typeof t.nature === 'string' && NATURES.includes(t.nature)
      ? (t.nature as ReceiptNature)
      : 'unknown';
  const amount = isObj(t.amount) ? t.amount : undefined;
  return {
    ...(typeof t.name === 'string' && { name: t.name }),
    nature,
    ...(amount?.kind === 'fixed_krw' &&
      typeof amount.value === 'number' && { amount_krw: amount.value }),
  };
}

export function receiptOptionsFromRecord(
  record: Record<string, unknown>,
): ReceiptOptions {
  const tt = record.target_term;
  const term =
    isObj(tt) &&
    typeof tt.year === 'number' &&
    (tt.semester === 1 || tt.semester === 2)
      ? {
          year: tt.year,
          semester: tt.semester === 1 ? (1 as const) : (2 as const),
        }
      : undefined;
  const tracks = Array.isArray(record.tracks) ? record.tracks.map(toTrack) : [];
  return {
    ...(term && { term }),
    tracks: tracks.length > 0 ? tracks : [{ nature: 'unknown' }],
  };
}
