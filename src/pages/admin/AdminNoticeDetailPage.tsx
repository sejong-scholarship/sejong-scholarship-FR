import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  SOURCE_LABELS,
  STATUS_LABELS,
  useNoticeDetail,
  useUpdateNoticeStatus,
} from '../../api/adminNotices';
import { ApiError } from '../../api/client';
import { subButtonClass } from '../../components/Field';
import { ErrorState, LoadingState } from '../../components/status';

// PRD-003 검수 상세: 원문 · 첨부 텍스트 · 구조화 버전 · 게시/숨김
export function AdminNoticeDetailPage() {
  const { id = '' } = useParams();
  const query = useNoticeDetail(id);
  const update = useUpdateNoticeStatus(id);
  const [message, setMessage] = useState<string>();
  const [reason, setReason] = useState('');

  const change = async (status: 'published' | 'hidden') => {
    setMessage(undefined);
    try {
      await update.mutateAsync({
        status,
        ...(reason.trim() && { reason: reason.trim() }),
      });
      setMessage(status === 'published' ? '게시했습니다.' : '숨겼습니다.');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NO_RECORD')
        setMessage(
          '구조화 결과가 없어 게시할 수 없습니다. 구조화가 끝난 뒤 다시 시도하세요.',
        );
      else if (err instanceof ApiError && err.status === 404)
        setMessage('공고를 찾을 수 없습니다.');
      else setMessage('상태를 바꾸지 못했습니다.');
    }
  };

  if (query.isPending) return <LoadingState />;
  if (query.isError)
    return (
      <ErrorState
        message={
          query.error instanceof ApiError && query.error.status === 404
            ? '공고를 찾을 수 없습니다.'
            : '공고를 불러오지 못했습니다.'
        }
        onRetry={() => void query.refetch()}
      />
    );
  const n = query.data;
  return (
    <section className="space-y-4">
      <Link to="/admin/review" className="text-sm underline">
        검수 목록으로
      </Link>
      <h1 className="text-xl font-bold">{n.title}</h1>
      <p className="text-sm text-gray-600">
        {SOURCE_LABELS[n.source]} · 상태 {STATUS_LABELS[n.status]}
        {n.statusReason && ` (${n.statusReason})`}
        {n.organization && ` · ${n.organization}`}
      </p>
      {n.url && (
        <a
          href={n.url}
          target="_blank"
          rel="noreferrer noopener"
          className="text-sm underline"
        >
          원문 링크
        </a>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          aria-label="사유 (선택)"
          placeholder="사유 (선택)"
          className="rounded border border-gray-300 px-2 py-1 text-sm"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={500}
        />
        <button
          type="button"
          className={subButtonClass}
          disabled={update.isPending}
          onClick={() => void change('published')}
        >
          게시
        </button>
        <button
          type="button"
          className={subButtonClass}
          disabled={update.isPending}
          onClick={() => void change('hidden')}
        >
          숨김
        </button>
      </div>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <div>
        <h2 className="font-semibold">원문 본문</h2>
        <p className="whitespace-pre-wrap rounded bg-gray-50 p-2 text-sm">
          {n.bodyText}
        </p>
      </div>
      <div>
        <h2 className="font-semibold">첨부파일 텍스트</h2>
        {n.attachments.length === 0 && (
          <p className="text-sm text-gray-500">첨부파일이 없습니다.</p>
        )}
        {n.attachments.map((a) => (
          <details key={a.name} className="mb-1 text-sm">
            <summary>
              {a.name} ({a.kind})
              {a.skipped_reason && ` — 건너뜀: ${a.skipped_reason}`}
            </summary>
            <p className="whitespace-pre-wrap rounded bg-gray-50 p-2">
              {a.text ?? '(추출된 텍스트 없음)'}
            </p>
          </details>
        ))}
      </div>
      <div>
        <h2 className="font-semibold">구조화 버전</h2>
        {n.records.length === 0 && (
          <p className="text-sm text-gray-500">아직 구조화 결과가 없습니다.</p>
        )}
        {n.records.map((r) => (
          <details key={r.id} className="mb-1 text-sm">
            <summary>
              v{r.version} ·{' '}
              {r.structuredBy === 'admin' ? '관리자 수정' : 'LLM'}
              {n.currentRecordId === r.id && ' · 현재'}
            </summary>
            <pre className="overflow-x-auto rounded bg-gray-50 p-2 text-xs">
              {JSON.stringify(r.record, null, 2)}
            </pre>
          </details>
        ))}
      </div>
    </section>
  );
}
