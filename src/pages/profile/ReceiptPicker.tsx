import { useMemo, useState } from 'react';
import {
  formatDate,
  useAllScholarships,
  useScholarship,
  type ScholarshipSummary,
} from '../../api/scholarships';
import { inputClass, subButtonClass } from '../../components/Field';
import { ErrorState, LoadingState } from '../../components/status';
import { NATURE_LABELS } from '../../profile/nature';
import type { ReceiptFormRow } from '../../profile/form';
import {
  receiptOptionsFromRecord,
  type ReceiptOptions,
} from '../../profile/receipt-from-scholarship';

const ALL = {
  category: '',
  applyRoute: '',
  deadline: 'all',
  sort: 'recent',
} as const;
const MAX_SHOWN = 20;

/** 선택한 공고의 성격·금액·학기를 확인하고 수혜 이력 행으로 만든다 */
function SelectedForm({
  summary,
  options,
  onAdd,
  onCancel,
}: {
  summary: ScholarshipSummary;
  options: ReceiptOptions;
  onAdd: (row: ReceiptFormRow) => void;
  onCancel: () => void;
}) {
  const [trackIdx, setTrackIdx] = useState(0);
  const first = options.tracks[0];
  const [nature, setNature] = useState(first?.nature ?? 'unknown');
  const [amount, setAmount] = useState(
    first?.amount_krw === undefined ? '' : String(first.amount_krw),
  );
  const [year, setYear] = useState(() =>
    String(options.term?.year ?? new Date().getFullYear()),
  );
  const [semester, setSemester] = useState<'1' | '2'>(
    String(options.term?.semester ?? 1) as '1' | '2',
  );
  const [error, setError] = useState('');

  const pickTrack = (i: number) => {
    setTrackIdx(i);
    const t = options.tracks[i];
    if (!t) return;
    setNature(t.nature);
    setAmount(t.amount_krw === undefined ? '' : String(t.amount_krw));
  };

  const add = () => {
    const y = Number(year);
    const a = amount.trim();
    if (!Number.isInteger(y) || y < 2000) return setError('년도를 확인하세요.');
    if (a !== '' && (!Number.isFinite(Number(a)) || Number(a) < 0))
      return setError('금액은 0 이상의 숫자로 입력하세요.');
    onAdd({
      name: summary.name,
      scholarship_id: summary.id,
      year: String(y),
      semester,
      nature,
      amount_krw: a,
    });
  };

  return (
    <div className="space-y-2 rounded border border-gray-200 p-2 text-sm">
      <p>
        선택한 공고: <strong>{summary.name}</strong>
      </p>
      {options.tracks.length > 1 && (
        <label className="block">
          받은 유형
          <select
            className={inputClass}
            value={trackIdx}
            onChange={(e) => pickTrack(Number(e.target.value))}
          >
            {options.tracks.map((t, i) => (
              <option key={i} value={i}>
                {t.name ?? `유형 ${i + 1}`}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <label>
          수혜 년도
          <input
            className={`${inputClass} w-20`}
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </label>
        <label>
          수혜 학기
          <select
            className={inputClass}
            value={semester}
            onChange={(e) => setSemester(e.target.value as '1' | '2')}
          >
            <option value="1">1</option>
            <option value="2">2</option>
          </select>
        </label>
        <label>
          수혜 성격
          <select
            className={inputClass}
            value={nature}
            onChange={(e) => setNature(e.target.value as typeof nature)}
          >
            {Object.entries(NATURE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          수혜 금액(원)
          <input
            className={`${inputClass} w-28`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
      </div>
      <p className="text-xs text-gray-500">
        성격과 금액은 공고에서 미리 채웠습니다. 실제로 받은 내용과 다르면 고쳐
        주세요.
      </p>
      {error && <p className="text-red-700">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className={subButtonClass} onClick={add}>
          수혜 이력에 추가
        </button>
        <button type="button" className="underline" onClick={onCancel}>
          취소
        </button>
      </div>
    </div>
  );
}

function Selected({
  summary,
  onAdd,
  onCancel,
}: {
  summary: ScholarshipSummary;
  onAdd: (row: ReceiptFormRow) => void;
  onCancel: () => void;
}) {
  const detail = useScholarship(summary.id);
  if (detail.isPending) return <LoadingState label="공고 불러오는 중…" />;
  if (detail.isError)
    return (
      <ErrorState
        message="공고를 불러오지 못했습니다."
        onRetry={() => void detail.refetch()}
      />
    );
  return (
    <SelectedForm
      summary={summary}
      options={receiptOptionsFromRecord(detail.data.record)}
      onAdd={onAdd}
      onCancel={onCancel}
    />
  );
}

/** 수혜 이력을 서비스에 게시된 공고에서 고른다 (제목 검색 → 선택 → 성격·금액·학기 확인) */
export function ReceiptPicker({
  onAdd,
}: {
  onAdd: (row: ReceiptFormRow) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [chosen, setChosen] = useState<ScholarshipSummary | null>(null);
  const all = useAllScholarships(ALL, open);

  const matches = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const items = all.data ?? [];
    return (
      needle === ''
        ? items
        : items.filter((s) => s.name.toLowerCase().includes(needle))
    ).slice(0, MAX_SHOWN);
  }, [all.data, q]);

  if (!open)
    return (
      <button
        type="button"
        className={subButtonClass}
        onClick={() => setOpen(true)}
      >
        서비스 공고에서 선택
      </button>
    );

  return (
    <div className="space-y-2 rounded border border-blue-200 p-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">서비스 공고에서 선택</h3>
        <button
          type="button"
          className="text-sm underline"
          onClick={() => {
            setOpen(false);
            setChosen(null);
          }}
        >
          닫기
        </button>
      </div>
      {chosen ? (
        <Selected
          summary={chosen}
          onAdd={(row) => {
            onAdd(row);
            setChosen(null);
            setOpen(false);
            setQ('');
          }}
          onCancel={() => setChosen(null)}
        />
      ) : (
        <>
          <label className="block text-sm">
            공고 제목 검색
            <input
              className={inputClass}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="예: 성적향상"
            />
          </label>
          {all.isPending && <LoadingState />}
          {all.isError && (
            <ErrorState
              message="공고를 불러오지 못했습니다."
              onRetry={() => void all.refetch()}
            />
          )}
          {all.data && matches.length === 0 && (
            <p className="text-sm text-gray-600">
              일치하는 공고가 없습니다. 서비스에 없는 장학금은 "수혜 이력
              추가"로 직접 입력하세요.
            </p>
          )}
          <ul className="space-y-1 text-sm">
            {matches.map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <button
                  type="button"
                  className="text-left underline"
                  aria-label={`${s.name} 선택`}
                  onClick={() => setChosen(s)}
                >
                  {s.name}
                </button>
                <span className="text-xs text-gray-500">
                  {s.organization ?? ''} · 마감 {formatDate(s.deadline)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
