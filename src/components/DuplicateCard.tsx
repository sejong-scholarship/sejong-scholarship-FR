import { Link } from 'react-router';
import type { ComposedJudgment } from '../matching/compose';
import { EvidenceQuote } from './EvidenceQuote';
import {
  DUPLICATE_LABELS,
  EXISTING_EFFECT_LABELS,
  formatKrw,
  type Duplicate,
  type DuplicateEffect,
} from './duplicate-view';

const TONE: Record<DuplicateEffect, string> = {
  ok: 'border-green-200 bg-green-50 text-green-900',
  reduced: 'border-yellow-300 bg-yellow-50 text-yellow-900',
  conflict: 'border-red-300 bg-red-50 text-red-900',
  unknown: 'border-yellow-300 bg-yellow-50 text-yellow-900',
};
const ICON: Record<DuplicateEffect, string> = {
  ok: '✓',
  reduced: '▼',
  conflict: '✕',
  unknown: '?',
};

type Common = {
  found: ReadonlySet<string>;
  onJump: (evId: string) => void;
};

/** 예상 금액 전후 비교. 줄어드는 경우(reduced)에만 보인다. */
function AmountCompare({ d }: { d: Duplicate }) {
  if (d.result !== 'reduced') return null;
  const { originalAmountKrw: before, expectedAmountKrw: after } = d;
  if (after === null || after === undefined)
    return (
      <p className="text-sm" data-testid="amount-unknown">
        등록금을 입력하면 예상 금액을 계산합니다.{' '}
        <Link to="/profile" className="underline">
          프로필에서 등록금 입력
        </Link>
      </p>
    );
  return (
    <p className="text-sm" data-testid="amount-compare">
      예상 금액{' '}
      {before !== null && before !== undefined && (
        <>
          <s className="text-gray-600">{formatKrw(before)}</s>{' '}
          <span aria-label="에서">→</span>{' '}
        </>
      )}
      <strong>{formatKrw(after)}</strong>
    </p>
  );
}

/** reasons 근거 (이 공고 본문에서 하이라이트) + 받는 장학금 영향 */
function Details({
  d,
  idPrefix,
  found,
  onJump,
}: Common & { d: Duplicate; idPrefix: string }) {
  return (
    <>
      {d.reasons.length > 0 && (
        <div>
          <h5 className="text-sm font-medium">이 공고의 중복수혜 규칙</h5>
          <ul className="mt-1 space-y-1 text-sm">
            {d.reasons.map((r, i) => (
              <li key={`${i}-${r.rule}`}>
                <span className="mr-1" aria-hidden="true">
                  {ICON[r.effect]}
                </span>
                {r.text}
                <span className="ml-1 text-xs text-gray-600">
                  ({DUPLICATE_LABELS[r.effect]})
                </span>
                <div className="ml-4 text-gray-700">
                  <EvidenceQuote
                    evidence={r.evidence}
                    evId={`${idPrefix}${i}`}
                    found={found}
                    onJump={onJump}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {d.affectsExisting.length > 0 && (
        <div data-testid="affects-existing">
          <h5 className="text-sm font-medium">
            이미 받는 장학금에 미치는 영향
          </h5>
          <ul className="mt-1 space-y-2 text-sm">
            {d.affectsExisting.map((a, i) => (
              <li key={`${i}-${a.scholarshipId}`}>
                <p>
                  <span aria-hidden="true">⚠ </span>
                  받고 있는{' '}
                  <Link
                    to={`/scholarships/${a.scholarshipId}`}
                    className="font-medium underline"
                  >
                    {a.receiptName}
                  </Link>{' '}
                  장학금이 {EXISTING_EFFECT_LABELS[a.effect]}
                </p>
                {a.effect === 'reduced' &&
                  a.expectedAmountKrw !== null &&
                  a.expectedAmountKrw !== undefined && (
                    <p>예상 금액 {formatKrw(a.expectedAmountKrw)}</p>
                  )}
                <p className="text-gray-700">{a.text}</p>
                <div className="ml-4 text-gray-700">
                  <p className="text-xs text-gray-500">
                    {a.receiptName} 공고의 근거
                  </p>
                  <EvidenceQuote
                    evidence={a.evidence}
                    evId={`${idPrefix}x${i}`}
                    found={found}
                    onJump={onJump}
                    external
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

type Props = Common & {
  judgment: ComposedJudgment;
  hasReceipts: boolean;
};

/** 공고 상세의 중복수혜 카드 (PRD-006) */
export function DuplicateCard({ judgment, found, onJump, hasReceipts }: Props) {
  const d = judgment.duplicate;
  const tracks = judgment.byTrack ?? [];
  const noInput = !hasReceipts && d.result === 'ok';
  const tone = noInput
    ? 'border-gray-200 bg-gray-50 text-gray-800'
    : TONE[d.result];

  return (
    <section
      aria-label="중복수혜"
      className={`space-y-2 rounded border p-3 ${tone}`}
    >
      <h4 className="font-medium">중복수혜</h4>
      {noInput ? (
        <p className="text-sm">
          수혜 중인 장학금을 입력하면 중복 여부를 확인할 수 있습니다.{' '}
          <Link to="/profile" className="underline">
            수혜 이력 입력
          </Link>
        </p>
      ) : (
        <>
          <p className="font-medium">
            <span aria-hidden="true">{ICON[d.result]} </span>
            {DUPLICATE_LABELS[d.result]}
          </p>
          <AmountCompare d={d} />
          <Details d={d} idPrefix="d" found={found} onJump={onJump} />
        </>
      )}
      {tracks.length > 1 && !noInput && (
        <div>
          <h5 className="text-sm font-medium">유형별 중복수혜</h5>
          <ul className="mt-1 space-y-2 text-sm">
            {tracks.map((t) => (
              <li key={t.track} data-testid={`dup-track-${t.track}`}>
                <p>
                  <strong>{t.name ?? `유형 ${t.track + 1}`}</strong>:{' '}
                  {DUPLICATE_LABELS[t.duplicate.result]}
                  {t.reason && (
                    <span className="ml-1 text-xs text-gray-600">
                      {t.reason}
                    </span>
                  )}
                </p>
                <AmountCompare d={t.duplicate} />
                <Details
                  d={t.duplicate}
                  idPrefix={`t${t.track}d`}
                  found={found}
                  onJump={onJump}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
