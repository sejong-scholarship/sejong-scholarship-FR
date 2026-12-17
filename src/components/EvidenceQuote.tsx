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
      {!external && !found.has(evId) && (
        <p className="text-xs text-gray-500">본문에서 위치를 찾지 못했습니다</p>
      )}
    </div>
  );
}
