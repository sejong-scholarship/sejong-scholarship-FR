import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';
import { Link, useParams } from 'react-router';
import {
  APPLY_ROUTE_LABELS,
  CATEGORY_LABELS,
  formatDate,
  useScholarship,
} from '../api/scholarships';
import { ApiError } from '../api/client';
import { fetchProfile, profileKey } from '../api/profile';
import { DeadlineBadge } from '../components/DeadlineBadge';
import { JudgmentPanel } from '../components/JudgmentPanel';
import { SafeLink } from '../components/SafeLink';
import { useComposedJudgment } from '../matching/hooks';
import { findQuote, splitBody, type Range } from '../matching/highlight';
import { EmptyState, ErrorState, LoadingState } from '../components/status';

// PRD-005 공고 상세: 조건별 판정 + 원문 근거 문장 하이라이트
export function ScholarshipDetailPage() {
  const { id } = useParams();
  const query = useScholarship(id);
  const judgment = useComposedJudgment(id);
  const bodyRef = useRef<HTMLDivElement>(null);
  const judgmentReady = judgment.status === 'ready';
  // 중복수혜 카드가 수혜 이력 입력을 안내할지 정하려고 프로필을 읽는다 (판정 후에만, 캐시 공유)
  const profile = useQuery({
    queryKey: profileKey,
    queryFn: fetchProfile,
    enabled: judgmentReady,
  });
  const hasReceipts = (profile.data?.receipts.length ?? 0) > 0;

  const bodyText = query.data?.bodyText ?? '';
  const judged = judgment.status === 'ready' ? judgment.data : null;
  // 근거 문장 → 본문 위치. 못 찾은 근거는 found에 없으므로 문장만 표시된다.
  const marks = useMemo(() => {
    const out: { id: string; range: Range }[] = [];
    if (!judged) return out;
    const add = (id: string, quote: string | undefined) => {
      const range = quote ? findQuote(bodyText, quote) : null;
      if (range) out.push({ id, range });
    };
    judged.conditions.forEach((c, i) => add(`c${i}`, c.evidence?.quote));
    judged.unparsed.forEach((u, i) => add(`u${i}`, u.evidence?.quote));
    judged.selfChecks.forEach((u, i) => add(`s${i}`, u.evidence?.quote));
    // 중복수혜 규칙 근거 (대표 유형 d{i}, 유형별 t{n}d{i})
    judged.duplicate.reasons.forEach((r, i) => add(`d${i}`, r.evidence?.quote));
    judged.byTrack?.forEach((t) =>
      t.duplicate.reasons.forEach((r, i) =>
        add(`t${t.track}d${i}`, r.evidence?.quote),
      ),
    );
    return out;
  }, [judged, bodyText]);
  const found = useMemo(() => new Set(marks.map((m) => m.id)), [marks]);
  const segments = useMemo(() => splitBody(bodyText, marks), [bodyText, marks]);

  const jump = (evId: string) => {
    const el = bodyRef.current?.querySelector<HTMLElement>(
      `mark[data-ev~="${evId}"]`,
    );
    if (!el) return;
    if (typeof el.scrollIntoView === 'function')
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.focus({ preventScroll: true });
  };

  let body;
  if (query.isPending) body = <LoadingState />;
  else if (query.error instanceof ApiError && query.error.status === 404)
    body = (
      <EmptyState
        title="공고를 찾을 수 없습니다"
        description="삭제되었거나 게시되지 않은 공고입니다."
        action={
          <Link to="/" className="underline">
            목록으로
          </Link>
        }
      />
    );
  else if (query.isError)
    body = (
      <ErrorState
        message="공고를 불러오지 못했습니다."
        onRetry={() => void query.refetch()}
      />
    );
  else {
    const s = query.data;
    body = (
      <article className="space-y-3">
        <h2 className="text-lg font-semibold">{s.name}</h2>
        <dl className="grid grid-cols-[8rem_1fr] gap-y-1 text-sm">
          <dt className="text-gray-500">기관</dt>
          <dd>{s.organization ?? '-'}</dd>
          <dt className="text-gray-500">구분</dt>
          <dd>{s.category ? CATEGORY_LABELS[s.category] : '-'}</dd>
          <dt className="text-gray-500">신청 경로</dt>
          <dd>{s.applyRoute ? APPLY_ROUTE_LABELS[s.applyRoute] : '-'}</dd>
          <dt className="text-gray-500">마감</dt>
          <dd className="flex flex-wrap items-center gap-2">
            {formatDate(s.deadline)}
            <DeadlineBadge deadline={s.deadline} />
          </dd>
          <dt className="text-gray-500">금액</dt>
          <dd>{s.amountSummary ?? '-'}</dd>
          <dt className="text-gray-500">게시일</dt>
          <dd>{s.postedAt ? formatDate(s.postedAt) : '-'}</dd>
        </dl>
        {s.url && (
          <SafeLink url={s.url} className="underline">
            원문 보기
          </SafeLink>
        )}
        <div>
          <h3 className="font-medium">공고 본문</h3>
          <div
            ref={bodyRef}
            className="whitespace-pre-wrap text-sm"
            data-testid="notice-body"
          >
            {segments.map((seg, i) =>
              seg.ids.length > 0 ? (
                <mark
                  key={i}
                  tabIndex={-1}
                  data-ev={seg.ids.join(' ')}
                  className="bg-yellow-200 focus:outline focus:outline-2 focus:outline-blue-500"
                >
                  {seg.text}
                </mark>
              ) : (
                <span key={i}>{seg.text}</span>
              ),
            )}
          </div>
        </div>
        {s.attachments.length > 0 && (
          <div>
            <h3 className="font-medium">첨부파일</h3>
            <ul className="list-disc pl-5 text-sm">
              {s.attachments.map((a) => (
                <li key={a.name}>
                  {a.name} ({a.kind})
                </li>
              ))}
            </ul>
          </div>
        )}
        <JudgmentSection
          judgment={judgment}
          found={found}
          onJump={jump}
          hasReceipts={hasReceipts}
        />
      </article>
    );
  }

  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">공고 상세</h1>
      {body}
    </section>
  );
}

type SectionProps = {
  judgment: ReturnType<typeof useComposedJudgment>;
  found: ReadonlySet<string>;
  onJump: (evId: string) => void;
  hasReceipts: boolean;
};

function JudgmentSection({
  judgment,
  found,
  onJump,
  hasReceipts,
}: SectionProps) {
  let content;
  if (judgment.status === 'loading')
    content = <LoadingState label="판정 계산 중…" />;
  else if (judgment.status === 'error')
    content = (
      <ErrorState
        message="맞춤 판정을 불러오지 못했습니다."
        onRetry={judgment.retry}
      />
    );
  else if (judgment.status === 'anonymous')
    content = (
      <p role="note" className="rounded bg-blue-50 p-3 text-sm text-blue-900">
        <Link to="/login" className="underline">
          로그인하고
        </Link>
        프로필을 입력하면 조건별 맞춤 판정을 볼 수 있습니다.
      </p>
    );
  else if (judgment.status === 'unverified')
    content = (
      <p role="note" className="rounded bg-blue-50 p-3 text-sm text-blue-900">
        <Link to="/verify-student" className="underline">
          재학생 인증
        </Link>{' '}
        후 조건별 맞춤 판정을 볼 수 있습니다.
      </p>
    );
  else if (judgment.status === 'no-profile')
    content = (
      <p role="note" className="rounded bg-blue-50 p-3 text-sm text-blue-900">
        <Link to="/profile" className="underline">
          프로필을 입력
        </Link>
        하면 조건별 맞춤 판정을 볼 수 있습니다.
      </p>
    );
  else if (judgment.status === 'ready')
    content = (
      <JudgmentPanel
        judgment={judgment.data}
        found={found}
        onJump={onJump}
        hasReceipts={hasReceipts}
      />
    );
  return (
    <section aria-label="맞춤 판정">
      <h3 className="mb-2 font-medium">맞춤 판정</h3>
      {content}
    </section>
  );
}
