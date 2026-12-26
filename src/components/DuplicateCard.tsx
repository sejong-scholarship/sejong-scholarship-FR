import { Link } from 'react-router';
import type { ComposedJudgment } from '../matching/compose';
import { EvidenceQuote } from './EvidenceQuote';
import { subLinkButtonClass } from './Field';
import {
  DUPLICATE_LABELS,
  EXISTING_EFFECT_LABELS,
  formatKrw,
  type Duplicate,
  type DuplicateEffect,
} from './duplicate-view';

const ICON: Record<DuplicateEffect, { glyph: string; cls: string }> = {
  ok: { glyph: '✓', cls: 'text-ok' },
  reduced: { glyph: '▼', cls: 'text-warn' },
  conflict: { glyph: '✕', cls: 'text-brand' },
  unknown: { glyph: '?', cls: 'text-warn' },
};

function Icon({ effect }: { effect: DuplicateEffect }) {
  return (
    <span className={`mr-1 ${ICON[effect].cls}`} aria-hidden="true">
      {ICON[effect].glyph}
    </span>
  );
}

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
      <p data-testid="amount-unknown">
        등록금을 입력하면 예상 금액을 계산합니다.{' '}
        <Link to="/profile" className="font-bold underline">
          프로필에서 등록금 입력
        </Link>
      </p>
    );
  return (
    <p data-testid="amount-compare">
      예상 금액{' '}
      {before !== null && before !== undefined && (
        <>
          <s className="text-muted">{formatKrw(before)}</s>{' '}
          <span aria-label="에서">→</span>{' '}
        </>
      )}
      <strong className="text-brand">{formatKrw(after)}</strong>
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
          <h4 className="font-bold">이 공고의 중복수혜 규칙</h4>
          <ul className="mt-2 flex flex-col gap-2.5">
            {d.reasons.map((r, i) => (
              <li key={`${i}-${r.rule}`}>
                <Icon effect={r.effect} />
                {r.text}
                <span className="ml-1 text-[12px] text-muted">
                  ({DUPLICATE_LABELS[r.effect]})
                </span>
                <div className="mt-1.5">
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
          <h4 className="font-bold">이미 받는 장학금에 미치는 영향</h4>
          <ul className="mt-2 flex flex-col gap-3">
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
                <p className="text-muted">{a.text}</p>
                <div className="mt-1.5">
                  <p className="mb-1 text-[12px] text-muted">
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

  return (
    <section
      aria-label="중복수혜"
      className="flex flex-col gap-3.5 border-b border-line px-[18px] pt-4 pb-6 md:col-start-1 md:mb-5 md:px-6"
    >
      <h2 className="text-[18px] font-bold">중복수혜</h2>
      {noInput ? (
        <>
          <p className="text-muted">
            수혜 중인 장학금을 입력하면 중복 여부를 확인할 수 있습니다.
          </p>
          <Link
            to="/profile"
            className={`${subLinkButtonClass} w-full md:w-auto md:self-start`}
          >
            수혜 이력 입력
          </Link>
        </>
      ) : (
        <>
          <p className="text-[15px] font-bold">
            <Icon effect={d.result} />
            {DUPLICATE_LABELS[d.result]}
          </p>
          <AmountCompare d={d} />
          <Details d={d} idPrefix="d" found={found} onJump={onJump} />
        </>
      )}
      {tracks.length > 1 && !noInput && (
        <div>
          <h3 className="text-[15px] font-bold">유형별 중복수혜</h3>
          <ul className="mt-2 flex flex-col gap-3">
            {tracks.map((t) => (
              <li
                key={t.track}
                data-testid={`dup-track-${t.track}`}
                className="flex flex-col gap-2 bg-surface px-3 py-4 md:px-4"
              >
                <p>
                  <strong>{t.name ?? `유형 ${t.track + 1}`}</strong>:{' '}
                  {DUPLICATE_LABELS[t.duplicate.result]}
                  {t.reason && (
                    <span className="ml-1 text-[12px] text-muted">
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
