type Evidence = { quote: string; source_field?: string } | null | undefined;

/** 근거 문장. 본문에서 찾았으면 눌러서 해당 위치로 이동한다. */
export function EvidenceQuote({
  evidence,
  evId,
  found,
  onJump,
  external = false,
}: {
  evidence: Evidence;
  evId: string;
  found: ReadonlySet<string>;
  onJump: (evId: string) => void;
  /** 다른 공고의 근거라 이 본문에서는 찾지 않는다 */
  external?: boolean;
}) {
  if (!evidence)
    return <span className="text-[12px] text-muted">근거 없음</span>;
  const quote = <q className="text-[13px] text-muted">{evidence.quote}</q>;
  return (
    <div className="border-l-[3px] border-brand pl-2.5">
      {found.has(evId) ? (
        <button
          type="button"
          className="text-left underline decoration-control decoration-dotted underline-offset-4 hover:decoration-brand"
          title="본문에서 보기"
          onClick={() => onJump(evId)}
        >
          {quote}
        </button>
      ) : (
        quote
      )}
      {evidence.source_field && (
        <span className="ml-1 text-[12px] text-muted">
          ({evidence.source_field})
        </span>
      )}
      {!external && !found.has(evId) && (
        <p className="text-[12px] text-muted">
          본문에서 위치를 찾지 못했습니다
        </p>
      )}
    </div>
  );
}
