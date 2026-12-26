import { useQuery } from '@tanstack/react-query';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useParams } from 'react-router';
import {
  APPLY_ROUTE_LABELS,
  CATEGORY_LABELS,
  formatDate,
  useScholarship,
  type ScholarshipDetail,
} from '../api/scholarships';
import { ApiError } from '../api/client';
import { fetchProfile, profileKey } from '../api/profile';
import arrowIcon from '../assets/icons/arrow-16-white.svg';
import externalIcon from '../assets/icons/external-16.svg';
import { DeadlineBadge } from '../components/DeadlineBadge';
import { DuplicateCard } from '../components/DuplicateCard';
import {
  linkButtonClass,
  subButtonClass,
  subLinkButtonClass,
} from '../components/Field';
import { JudgmentBadge } from '../components/JudgmentBadge';
import { JudgmentPanel } from '../components/JudgmentPanel';
import { PageContent, PageHero } from '../components/Page';
import { SafeLink } from '../components/SafeLink';
import { EmptyState, ErrorState, LoadingState } from '../components/status';
import { isHttpUrl } from '../components/url';
import { useComposedJudgment } from '../matching/hooks';
import { findQuote, splitBody, type Range } from '../matching/highlight';

const SECTION =
  'flex flex-col gap-3.5 border-b border-line px-[18px] pt-4 pb-6 md:col-start-1 md:mb-5 md:px-6';

// PRD-005 공고 상세: 조건별 판정 + 원문 근거 문장 하이라이트
export function ScholarshipDetailPage() {
  const { id } = useParams();
  const query = useScholarship(id);
  const judgment = useComposedJudgment(id);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [expandedId, setExpandedId] = useState<string>();
  const [long, setLong] = useState(false);
  const expanded = !!id && expandedId === id;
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

  // 접힌 본문이 잘릴 때만 펼치기 버튼을 보여준다. 폭이 바뀌면 다시 잰다.
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el || expanded) return;
    const measure = () => setLong(el.scrollHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [bodyText, expanded]);

  const jump = (evId: string) => {
    // 접힌 채로는 근거가 가려질 수 있어 먼저 펼친다
    if (!expanded) flushSync(() => setExpandedId(id));
    const el = bodyRef.current?.querySelector<HTMLElement>(
      `mark[data-ev~="${evId}"]`,
    );
    if (!el) return;
    if (typeof el.scrollIntoView === 'function')
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.focus({ preventScroll: true });
  };

  const s = query.data;
  if (!s) {
    let state;
    if (query.error instanceof ApiError && query.error.status === 404)
      state = (
        <EmptyState
          title="공고를 찾을 수 없습니다"
          description="삭제되었거나 게시되지 않은 공고입니다."
          action={
            <Link to="/" className={subLinkButtonClass}>
              목록으로
            </Link>
          }
        />
      );
    else if (query.isError)
      state = (
        <ErrorState
          message="공고를 불러오지 못했습니다."
          onRetry={() => void query.refetch()}
        />
      );
    else state = <LoadingState />;
    return (
      <>
        <PageHero title="공고 상세" above={<BackLink />} />
        <PageContent>{state}</PageContent>
      </>
    );
  }

  return (
    <>
      <PageHero
        title={s.name}
        above={
          <>
            <BackLink />
            <div className="flex flex-wrap items-center gap-1.5">
              {judged && (
                <span className="px-2.5 py-[5px]">
                  <JudgmentBadge result={judged.result} onDark />
                </span>
              )}
              <span className="py-[5px]">
                <DeadlineBadge deadline={s.deadline} onDark />
              </span>
            </div>
          </>
        }
      />
      <PageContent>
        <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1fr)_320px] md:grid-rows-[repeat(4,auto)_1fr] md:items-start md:gap-x-5 md:gap-y-0">
          <JudgmentSection judgment={judgment} found={found} onJump={jump} />
          {judged && (
            <DuplicateCard
              judgment={judged}
              found={found}
              onJump={jump}
              hasReceipts={hasReceipts}
            />
          )}
          <Summary notice={s} />
          <section aria-labelledby="notice-body-title" className={SECTION}>
            <h2 id="notice-body-title" className="text-[18px] font-bold">
              공고 본문
            </h2>
            <div
              ref={bodyRef}
              id="notice-body"
              className={`leading-[28px] whitespace-pre-wrap ${expanded ? '' : 'max-h-[224px] overflow-hidden'}`}
              data-testid="notice-body"
            >
              {segments.map((seg, i) =>
                seg.ids.length > 0 ? (
                  <mark
                    key={i}
                    tabIndex={-1}
                    data-ev={seg.ids.join(' ')}
                    className="rounded box-decoration-clone bg-hero-sub px-1.5 py-[3px] font-medium text-ink"
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                ),
              )}
            </div>
            {long && (
              <button
                type="button"
                className={`${subButtonClass} self-start`}
                aria-expanded={expanded}
                aria-controls="notice-body"
                onClick={() => setExpandedId(expanded ? undefined : id)}
              >
                <span>
                  {expanded ? '본문 접기' : '본문 전체 펼치기'}
                  <span aria-hidden="true">{expanded ? ' ▴' : ' ▾'}</span>
                </span>
              </button>
            )}
          </section>
          {s.attachments.length > 0 && (
            <section aria-labelledby="attachments-title" className={SECTION}>
              <h2 id="attachments-title" className="text-[18px] font-bold">
                첨부파일
              </h2>
              <ul className="list-disc pl-5">
                {s.attachments.map((a) => (
                  <li key={a.name}>
                    {a.name} ({a.kind})
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </PageContent>
    </>
  );
}

function BackLink() {
  return (
    <Link to="/" className="font-medium text-hero-sub hover:text-white">
      <span aria-hidden="true">← </span>공고 목록으로
    </Link>
  );
}

/** 금액·기관·마감·원문. 데스크톱은 오른쪽 단, 모바일은 본문 앞. */
function Summary({ notice: s }: { notice: ScholarshipDetail }) {
  const rows = [
    ['기관', s.organization ?? '-'],
    ['구분', s.category ? CATEGORY_LABELS[s.category] : '-'],
    ['신청 경로', s.applyRoute ? APPLY_ROUTE_LABELS[s.applyRoute] : '-'],
    ['마감', formatDate(s.deadline)],
    ['게시일', s.postedAt ? formatDate(s.postedAt) : '-'],
  ];
  return (
    <aside
      aria-label="공고 요약"
      className="flex flex-col gap-3.5 border-l border-line py-[18px] pr-[18px] pl-6 md:col-start-2 md:row-span-5 md:row-start-1 md:p-6"
    >
      <p className="text-[13px] font-medium text-muted">지원 금액</p>
      <p className="text-[28px] font-bold text-brand">
        {s.amountSummary ?? '-'}
      </p>
      <div className="h-px bg-line" />
      <dl className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-3 gap-y-3.5">
        {rows.map(([key, value]) => (
          <div key={key} className="contents">
            <dt className="text-muted">{key}</dt>
            <dd className="font-num font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      {s.url &&
        (isHttpUrl(s.url) ? (
          <SafeLink url={s.url} className={`${subLinkButtonClass} w-full`}>
            원문 보기
            <img src={externalIcon} alt="" />
          </SafeLink>
        ) : (
          <SafeLink url={s.url} className="break-all text-muted">
            원문 보기
          </SafeLink>
        ))}
    </aside>
  );
}

type SectionProps = {
  judgment: ReturnType<typeof useComposedJudgment>;
  found: ReadonlySet<string>;
  onJump: (evId: string) => void;
};

/** 판정을 볼 수 없는 상태별 안내와 다음 화면 */
const GUIDES = {
  anonymous: {
    text: '로그인하고 프로필을 입력하면 이 공고의 맞춤 판정을 볼 수 있습니다.',
    to: '/login',
  },
  unverified: {
    text: '재학생 인증을 하면 이 공고의 맞춤 판정을 볼 수 있습니다.',
    to: '/verify-student',
  },
  'no-profile': {
    text: '프로필을 입력하면 이 공고의 맞춤 판정을 볼 수 있습니다.',
    to: '/profile',
  },
};

function JudgmentSection({ judgment, found, onJump }: SectionProps) {
  let content;
  if (judgment.status === 'ready')
    content = (
      <JudgmentPanel judgment={judgment.data} found={found} onJump={onJump} />
    );
  else if (judgment.status === 'loading')
    content = (
      <>
        <h2 className="text-[18px] font-bold">맞춤 판정</h2>
        <LoadingState label="판정 계산 중…" />
      </>
    );
  else if (judgment.status === 'error')
    content = (
      <>
        <h2 className="text-[18px] font-bold">맞춤 판정</h2>
        <ErrorState
          message="맞춤 판정을 불러오지 못했습니다."
          onRetry={judgment.retry}
        />
      </>
    );
  else {
    const guide = GUIDES[judgment.status];
    content = (
      <>
        <h2 className="text-[18px] font-bold">나도 지원할 수 있을까?</h2>
        <p role="note" className="text-muted">
          {guide.text}
        </p>
        <Link
          to={guide.to}
          className={`${linkButtonClass} w-full md:w-auto md:self-start`}
        >
          내 조건으로 보기
          <img src={arrowIcon} alt="" />
        </Link>
      </>
    );
  }
  return (
    <section aria-label="맞춤 판정" className={SECTION}>
      {content}
    </section>
  );
}
