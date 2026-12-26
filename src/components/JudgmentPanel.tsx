import { useState } from 'react';
import alertIcon from '../assets/icons/alert-14-amber.svg';
import checkIcon from '../assets/icons/check-14-green.svg';
import unavailableIcon from '../assets/icons/unavailable-14-gray.svg';
import type { ConditionJudgment, ComposedJudgment } from '../matching/compose';
import { describeCondition } from '../matching/describe';
import { EvidenceQuote } from './EvidenceQuote';
import { JudgmentBadge } from './JudgmentBadge';

const STATE_VIEW: Record<
  ConditionJudgment['state'],
  { icon?: string; label: string; cls: string }
> = {
  met: { icon: checkIcon, label: '충족', cls: 'text-ok' },
  unmet: { icon: unavailableIcon, label: '불충족', cls: 'text-off' },
  unknown: { icon: alertIcon, label: '확인 필요', cls: 'text-warn' },
  client_side: { label: '판정 안 함', cls: 'text-muted' },
};

const MEMBER = /^(.*)\.any_of\[(\d+)\]\[(\d+)\]$/;

const CARD = 'flex flex-col gap-2.5 bg-surface px-3 py-4 md:px-4';

function StateBadge({ state }: { state: ConditionJudgment['state'] }) {
  const v = STATE_VIEW[state];
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-[5px] px-2.5 py-[5px] text-[12px] font-bold whitespace-nowrap ${v.cls}`}
    >
      {v.icon && <img src={v.icon} alt="" />}
      {v.label}
    </span>
  );
}

type Props = {
  judgment: ComposedJudgment;
  found: ReadonlySet<string>;
  onJump: (evId: string) => void;
};

/** 종합 결과 + 조건별 판정 + 직접 확인 필요 + 자가확인 체크리스트 */
export function JudgmentPanel({ judgment, found, onJump }: Props) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-bold">맞춤 판정</h2>
        <div className="flex items-center gap-2 px-2.5 py-[5px]">
          <span className="sr-only">종합 결과</span>
          <JudgmentBadge
            result={judgment.result}
            closed={judgment.deadlinePassed}
          />
          {judgment.deadlinePassed && (
            <JudgmentBadge result={judgment.result} />
          )}
        </div>
      </div>

      {judgment.byTrack && judgment.byTrack.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {judgment.byTrack.map((t) => (
            <li key={t.track} className="flex flex-wrap items-center gap-2">
              <span>{t.name ?? `유형 ${t.track + 1}`}</span>
              <JudgmentBadge result={t.result} />
              {t.reason && (
                <span className="text-[12px] text-muted">{t.reason}</span>
              )}
            </li>
          ))}
        </ul>
      )}

      <ul aria-label="조건별 판정" className="flex flex-col gap-3.5">
        {judgment.conditions.length === 0 && (
          <li className={`${CARD} text-muted`}>
            자격 조건이 정리되지 않은 공고입니다. 원문을 확인하세요.
          </li>
        )}
        {judgment.conditions.map((c, i) => {
          const member = MEMBER.exec(c.path);
          return (
            <li key={c.path} className={`${CARD} ${member ? 'ml-4' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 text-[15px] font-bold">
                  {member && (
                    <span className="text-[12px] font-medium text-muted">
                      선택지 {Number(member[2]) + 1}
                      {' · '}
                    </span>
                  )}
                  {c.type === 'any_of'
                    ? '다음 중 하나 충족'
                    : describeCondition(c)}
                </p>
                <StateBadge state={c.state} />
              </div>
              <p>{c.reason}</p>
              <EvidenceQuote
                evidence={c.evidence}
                evId={`c${i}`}
                found={found}
                onJump={onJump}
              />
            </li>
          );
        })}
      </ul>

      {judgment.unparsed.length > 0 && (
        <div className={CARD}>
          <h3 className="text-[15px] font-bold">직접 확인 필요</h3>
          <p className="text-[12px] text-muted">
            자동으로 판정하지 못한 조건입니다. 원문을 보고 직접 확인하세요.
          </p>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {judgment.unparsed.map((u, i) => (
              <li key={`${i}-${u.text}`}>
                {u.text}
                {u.evidence && (
                  <div className="mt-1.5">
                    <EvidenceQuote
                      evidence={u.evidence}
                      evId={`u${i}`}
                      found={found}
                      onJump={onJump}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {judgment.selfChecks.length > 0 && (
        <fieldset className="bg-surface px-3 py-4 md:px-4">
          <legend className="float-left mb-2.5 w-full text-[15px] font-bold">
            지원 전 자가확인
          </legend>
          <p className="clear-both text-[12px] text-muted">
            판정에는 영향이 없으며 체크 상태는 저장되지 않습니다.
          </p>
          <ul className="mt-2.5 flex flex-col gap-2">
            {judgment.selfChecks.map((s, i) => (
              <li key={`${i}-${s.text}`}>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-px size-[18px] shrink-0 accent-brand"
                    checked={checked[i] ?? false}
                    onChange={(e) =>
                      setChecked((prev) => ({ ...prev, [i]: e.target.checked }))
                    }
                  />
                  {s.text}
                </label>
                {s.evidence && (
                  <div className="mt-1.5 ml-[26px]">
                    <EvidenceQuote
                      evidence={s.evidence}
                      evId={`s${i}`}
                      found={found}
                      onJump={onJump}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <p className="text-[12px] text-muted">
        이 판정은 참고용입니다. 최종 자격 여부는 반드시 담당 부서 또는 공고
        원문에서 확인하세요.
      </p>
    </>
  );
}
