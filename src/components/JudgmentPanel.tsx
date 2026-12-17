import { useState } from 'react';
import type { ConditionJudgment, ComposedJudgment } from '../matching/compose';
import { describeCondition } from '../matching/describe';
import { JudgmentBadge } from './JudgmentBadge';

type Evidence = { quote: string; source_field?: string } | null | undefined;

const STATE_VIEW: Record<
  ConditionJudgment['state'],
  { icon: string; label: string; cls: string }
> = {
  met: { icon: '✓', label: '충족', cls: 'text-green-700' },
  unmet: { icon: '✕', label: '불충족', cls: 'text-red-700' },
  unknown: { icon: '?', label: '확인 필요', cls: 'text-yellow-700' },
  client_side: { icon: '–', label: '판정 안 함', cls: 'text-gray-500' },
};

const MEMBER = /^(.*)\.any_of\[(\d+)\]\[(\d+)\]$/;

/** 근거 문장. 본문에서 찾았으면 눌러서 해당 위치로 이동한다. */
function EvidenceQuote({
  evidence,
  evId,
  found,
  onJump,
}: {
  evidence: Evidence;
  evId: string;
  found: ReadonlySet<string>;
  onJump: (evId: string) => void;
}) {
  if (!evidence) return <span className="text-gray-400">근거 없음</span>;
  const quote = <q className="text-sm">{evidence.quote}</q>;
  return (
    <div>
      {found.has(evId) ? (
        <button
          type="button"
          className="text-left underline decoration-dotted"
          title="본문에서 보기"
          onClick={() => onJump(evId)}
        >
          {quote}
        </button>
      ) : (
        quote
      )}
      {evidence.source_field && (
        <span className="ml-1 text-xs text-gray-500">
          ({evidence.source_field})
        </span>
      )}
      {!found.has(evId) && (
        <p className="text-xs text-gray-500">본문에서 위치를 찾지 못했습니다</p>
      )}
    </div>
  );
}

function StateCell({ c }: { c: ConditionJudgment }) {
  const v = STATE_VIEW[c.state];
  return (
    <span className={`font-medium ${v.cls}`}>
      <span aria-hidden="true">{v.icon}</span> {v.label}
    </span>
  );
}

type Props = {
  judgment: ComposedJudgment;
  found: ReadonlySet<string>;
  onJump: (evId: string) => void;
};

/** 조건별 판정 표 + 자가확인 체크리스트 + 직접 확인 필요 목록 */
export function JudgmentPanel({ judgment, found, onJump }: Props) {
  const rows = judgment.conditions.map((c, i) => ({ c, evId: `c${i}` }));
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">종합 결과</span>
        <JudgmentBadge
          result={judgment.result}
          closed={judgment.deadlinePassed}
        />
        {judgment.deadlinePassed && <JudgmentBadge result={judgment.result} />}
      </div>

      {judgment.resultReason && (
        <p className="text-sm text-yellow-800">{judgment.resultReason}</p>
      )}

      {judgment.byTrack && judgment.byTrack.length > 0 && (
        <ul className="text-sm">
          {judgment.byTrack.map((t) => (
            <li key={t.track} className="flex items-center gap-2">
              <span>{t.name ?? `유형 ${t.track + 1}`}</span>
              <JudgmentBadge result={t.result} />
              {t.reason && (
                <span className="text-xs text-gray-600">{t.reason}</span>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="mb-1 text-left font-medium">조건별 판정</caption>
          <thead>
            <tr className="border-b border-gray-300">
              <th scope="col" className="py-1 pr-2">
                조건
              </th>
              <th scope="col" className="py-1 pr-2">
                판정
              </th>
              <th scope="col" className="py-1 pr-2">
                이유
              </th>
              <th scope="col" className="py-1">
                근거 문장
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="py-2 text-gray-500">
                  자격 조건이 정리되지 않은 공고입니다. 원문을 확인하세요.
                </td>
              </tr>
            )}
            {rows.map(({ c, evId }) => {
              const member = MEMBER.exec(c.path);
              const isBundle = c.type === 'any_of';
              return (
                <tr
                  key={c.path}
                  className={`border-b border-gray-100 align-top ${isBundle ? 'bg-gray-50' : ''}`}
                >
                  <td className={`py-1 pr-2 ${member ? 'pl-5' : ''}`}>
                    {isBundle && <strong>다음 중 하나 충족</strong>}
                    {member && (
                      <span className="text-xs text-gray-500">
                        선택지 {Number(member[2]) + 1}
                        {' · '}
                      </span>
                    )}
                    {!isBundle && describeCondition(c)}
                  </td>
                  <td className="py-1 pr-2">
                    <StateCell c={c} />
                  </td>
                  <td className="py-1 pr-2">{c.reason}</td>
                  <td className="py-1">
                    <EvidenceQuote
                      evidence={c.evidence}
                      evId={evId}
                      found={found}
                      onJump={onJump}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {judgment.unparsed.length > 0 && (
        <div>
          <h3 className="font-medium">직접 확인 필요</h3>
          <p className="text-xs text-gray-500">
            자동으로 판정하지 못한 조건입니다. 원문을 보고 직접 확인하세요.
          </p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {judgment.unparsed.map((u, i) => (
              <li key={`${i}-${u.text}`}>
                {u.text}
                {u.evidence && (
                  <div className="text-gray-600">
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
        <fieldset>
          <legend className="font-medium">지원 전 자가확인</legend>
          <p className="text-xs text-gray-500">
            판정에는 영향이 없으며 체크 상태는 저장되지 않습니다.
          </p>
          <ul className="mt-1 space-y-1 text-sm">
            {judgment.selfChecks.map((s, i) => (
              <li key={`${i}-${s.text}`}>
                <label>
                  <input
                    type="checkbox"
                    checked={checked[i] ?? false}
                    onChange={(e) =>
                      setChecked((prev) => ({ ...prev, [i]: e.target.checked }))
                    }
                  />{' '}
                  {s.text}
                </label>
                {s.evidence && (
                  <div className="ml-5 text-gray-600">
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

      <p className="rounded bg-gray-100 p-2 text-sm text-gray-600">
        이 판정은 참고용입니다. 최종 자격 여부는 반드시 담당 부서 또는 공고
        원문에서 확인하세요.
      </p>
    </div>
  );
}
