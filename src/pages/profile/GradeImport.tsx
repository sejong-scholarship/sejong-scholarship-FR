import {
  useMemo,
  useRef,
  useEffect,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  buttonClass,
  Field,
  inputClass,
  subButtonClass,
} from '../../components/Field';
import { Select } from '../../components/Select';
import {
  GRADE_METHOD,
  GRADE_OPTIONS,
  KIND_NAMES,
  PASS_OPTIONS,
  PASS_METHOD,
  buildTermGrades,
  computeTerms,
  cumulativeGpa,
  findMissingRegularTerms,
  parseTranscriptFile,
  unknownTermLabels,
  type Course,
  type RowIssue,
  type LeaveAnswer,
  type RetakeEntry,
  type TermKind,
} from '../../profile/grades';
import type { TermGrade } from '../../profile/types';

type Props = {
  /** 가져온 성적을 검토하는 동안 true */
  onReviewing: (active: boolean) => void;
  onApply: (terms: TermGrade[], cumulativeGpa: number | undefined) => void;
};

const KIND_OPTIONS: TermKind[] = ['regular1', 'regular2', 'summer', 'winter'];
const RETAKE_TERMS = KIND_OPTIONS.map((k) => KIND_NAMES[k]);

const smallSelect =
  'h-10 rounded border border-control bg-white px-2 text-[14px]';
const radio = 'size-[18px] accent-brand';
const radioLabel = 'inline-flex items-center gap-2';

/** 여기 입력에서 Enter를 눌러도 프로필 폼이 넘어가거나 저장되지 않게 한다 */
const holdEnter = (e: ReactKeyboardEvent) => {
  if (e.key === 'Enter' && e.target instanceof HTMLInputElement)
    e.preventDefault();
};

const emptyRetake = {
  year: '',
  termLabel: '1학기',
  name: '',
  credits: '',
  method: GRADE_METHOD,
  grade: 'A0',
};

/** PRD-004 성적 엑셀 가져오기. 파일은 브라우저에서만 읽고 서버로 보내지 않는다. */
export function GradeImport({ onApply, onReviewing }: Props) {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState<string>();
  const [issues, setIssues] = useState<RowIssue[]>([]);
  const [labelKinds, setLabelKinds] = useState<Record<string, TermKind>>({});
  const [leaves, setLeaves] = useState<Record<string, LeaveAnswer>>({});
  const [hasRetake, setHasRetake] = useState<'' | 'yes' | 'no'>('');
  const [retakes, setRetakes] = useState<RetakeEntry[]>([]);
  const [draft, setDraft] = useState(emptyRetake);
  const [draftError, setDraftError] = useState<string>();
  const reviewing = courses !== null;
  useEffect(() => onReviewing(reviewing), [reviewing, onReviewing]);
  const fileRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(
    () => (courses ? computeTerms(courses, retakes, labelKinds) : []),
    [courses, retakes, labelKinds],
  );
  const missing = useMemo(() => findMissingRegularTerms(rows), [rows]);
  const unknownLabels = useMemo(
    () => (courses ? unknownTermLabels(courses) : []),
    [courses],
  );

  const unresolved = unknownLabels.filter((l) => !labelKinds[l]);
  const retakeAnswered =
    hasRetake === 'no' || (hasRetake === 'yes' && retakes.length > 0);
  const blocker =
    unresolved.length > 0
      ? '처음 보는 학기 표기의 구분을 모두 골라 주세요.'
      : hasRetake === ''
        ? '재수강 질문에 답해 주세요.'
        : !retakeAnswered
          ? "재수강한 과목을 추가하거나 '아니요'를 선택하세요"
          : undefined;

  const onFile = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    // 같은 파일을 다시 골라도 change가 일어나도록 입력값을 비운다
    input.value = '';
    if (!file) return;
    setError(undefined);
    try {
      const result = await parseTranscriptFile(file);
      setCourses(result.courses);
      setIssues(result.issues);
      setLabelKinds({});
      setLeaves({});
      setRetakes([]);
      setHasRetake('');
    } catch (err) {
      setCourses(null);
      setIssues([]);
      setError(err instanceof Error ? err.message : '파일을 읽지 못했습니다.');
    }
  };

  const addRetake = () => {
    const credits = Number(draft.credits);
    const year = Number(draft.year);
    if (!Number.isInteger(year) || year < 2000)
      return setDraftError('원래 들은 년도를 입력하세요. (예: 2024)');
    if (draft.name.trim() === '') return setDraftError('과목명을 입력하세요.');
    if (!(credits > 0) || credits > 30)
      return setDraftError('학점은 0보다 크고 30 이하여야 합니다.');
    setDraftError(undefined);
    setRetakes((r) => [
      ...r,
      {
        year,
        termLabel: draft.termLabel,
        name: draft.name.trim(),
        credits,
        method: draft.method,
        grade: draft.grade,
      },
    ]);
    setDraft({ ...emptyRetake, termLabel: draft.termLabel });
  };

  if (!courses) {
    return (
      <div className="flex flex-col items-start gap-3 p-5">
        <label htmlFor="grade-file" className="text-[15px] font-bold">
          기이수성적 엑셀 가져오기
        </label>
        <p className="text-[13px] text-muted">
          학사정보포털에서 내려받은 엑셀(.xlsx)은 이 브라우저 안에서만 읽습니다.
          파일 자체는 서버로 보내지 않습니다.
        </p>
        <input
          ref={fileRef}
          id="grade-file"
          type="file"
          accept=".xlsx"
          tabIndex={-1}
          className="sr-only"
          onChange={(e) => void onFile(e.target)}
        />
        <button
          type="button"
          className={buttonClass}
          onClick={() => fileRef.current?.click()}
        >
          파일 선택
        </button>
        {error && (
          <p role="alert" className="text-[13px] text-brand">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className="flex flex-col gap-4 rounded border border-line p-4 md:p-5"
      onKeyDown={holdEnter}
    >
      <h3 className="text-[15px] font-bold">가져온 성적 검토</h3>

      {unknownLabels.length > 0 && (
        <div className="border-l-2 border-warn px-3.5 py-2">
          <p className="mb-1">
            처음 보는 학기 표기입니다. 어느 학기인지 골라 주세요.
          </p>
          {unknownLabels.map((label) => (
            <label key={label} className="mr-4 inline-flex items-center gap-2">
              {label}
              <select
                aria-label={`${label} 학기 구분`}
                className={smallSelect}
                value={labelKinds[label] ?? ''}
                onChange={(e) =>
                  setLabelKinds((k) => {
                    const { [label]: _removed, ...rest } = k;
                    return e.target.value
                      ? { ...rest, [label]: e.target.value as TermKind }
                      : rest;
                  })
                }
              >
                <option value="">선택하세요</option>
                {KIND_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {KIND_NAMES[k]}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}

      {issues.length > 0 && (
        <div role="alert" className="border-l-2 border-brand px-3.5 py-2">
          <p className="mb-1">
            읽지 못한 행이 있어 계산에서 제외했습니다. 필요하면 아래 재수강 과목
            추가로 보완하세요.
          </p>
          <ul className="list-disc pl-5">
            {issues.map((i) => (
              <li key={i.line}>
                {i.line}행 {i.name || '(과목명 없음)'} — {i.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <caption className="sr-only">학기별 계산 결과</caption>
          <thead>
            <tr className="border-b border-line text-left align-bottom text-[12px]">
              <th className="py-2 pr-2">학기</th>
              <th className="pr-2 pb-2">취득학점</th>
              <th className="pr-2 pb-2">P/NP 제외 취득학점</th>
              <th className="pr-2 pb-2">학기 평점</th>
              <th className="pb-2">비고</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-line align-top">
                <td className="py-2 pr-2 font-bold">
                  {r.year}년 {r.termLabel}
                </td>
                <td className="py-2 pr-2 font-num">{r.credits}</td>
                <td className="py-2 pr-2 font-num">{r.gradedCredits}</td>
                <td className="py-2 pr-2 font-num">
                  {r.gpa === undefined ? '-' : r.gpa.toFixed(2)}
                </td>
                <td className="py-2 text-[12px] text-muted">
                  {!r.regular && '계절학기 — 정규학기 계산 제외'}
                  {r.manual && ' 직접 수정'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[12px] text-muted">
        학기 평점은 F를 포함해 계산한 값입니다. 학교 성적표와 다르면 아래 표에서
        고쳐 주세요.
      </p>

      {missing.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-bold">
            파일에 없는 정규학기가 있습니다
          </legend>
          {missing.map((m) => {
            const key = `${m.year}:${m.semester}`;
            return (
              <div
                key={key}
                className="flex flex-wrap items-center gap-x-4 gap-y-1"
              >
                <span>
                  {m.year}년 {m.semester}학기는 휴학이었나요?
                </span>
                <label className={radioLabel}>
                  <input
                    type="radio"
                    className={radio}
                    name={`leave-${key}`}
                    checked={leaves[key] === 'on_leave'}
                    onChange={() =>
                      setLeaves((l) => ({ ...l, [key]: 'on_leave' }))
                    }
                  />
                  휴학
                </label>
                <label className={radioLabel}>
                  <input
                    type="radio"
                    className={radio}
                    name={`leave-${key}`}
                    checked={leaves[key] !== 'on_leave'}
                    onChange={() =>
                      setLeaves((l) => ({ ...l, [key]: 'blank' }))
                    }
                  />
                  미입력
                </label>
              </div>
            );
          })}
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2 font-bold">재수강한 과목이 있나요?</legend>
        <p className="text-[12px] text-muted">
          파일에는 재수강한 학기에만 최종 성적이 나오고, 원래 들은 학기에서는 그
          과목이 빠져 있습니다. 원성적 기준 심사를 위해 원래 학기에 과목을
          추가해 다시 계산합니다.
        </p>
        <div className="flex gap-4">
          <label className={radioLabel}>
            <input
              type="radio"
              className={radio}
              name="has-retake"
              checked={hasRetake === 'yes'}
              onChange={() => setHasRetake('yes')}
            />
            예
          </label>
          <label className={radioLabel}>
            <input
              type="radio"
              className={radio}
              name="has-retake"
              checked={hasRetake === 'no'}
              onChange={() => {
                setHasRetake('no');
                setRetakes([]);
              }}
            />
            아니요
          </label>
        </div>
        {hasRetake === 'yes' && (
          <div
            className="flex flex-col gap-3 rounded bg-surface p-3"
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement))
                return;
              // 한글 조합을 끝내는 Enter는 추가가 아니다
              if (e.nativeEvent.isComposing) return;
              e.preventDefault();
              addRetake();
            }}
          >
            <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-3">
              <Field id="retake-year" label="원래 들은 년도">
                <input
                  id="retake-year"
                  inputMode="numeric"
                  className={inputClass}
                  value={draft.year}
                  onChange={(e) => setDraft({ ...draft, year: e.target.value })}
                />
              </Field>
              <Field id="retake-term" label="학기">
                <Select
                  id="retake-term"
                  value={draft.termLabel}
                  onChange={(e) =>
                    setDraft({ ...draft, termLabel: e.target.value })
                  }
                >
                  {RETAKE_TERMS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                  {unknownLabels.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </Select>
              </Field>
              <Field id="retake-name" label="과목명">
                <input
                  id="retake-name"
                  className={inputClass}
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </Field>
              <Field id="retake-credits" label="학점">
                <input
                  id="retake-credits"
                  inputMode="decimal"
                  className={inputClass}
                  value={draft.credits}
                  onChange={(e) =>
                    setDraft({ ...draft, credits: e.target.value })
                  }
                />
              </Field>
              <Field id="retake-method" label="평가방식">
                <Select
                  id="retake-method"
                  value={draft.method}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      method: e.target.value,
                      // P/NP는 NP, GRADE는 A0를 기본으로 (등급 종류가 다르다)
                      grade: e.target.value === GRADE_METHOD ? 'A0' : 'NP',
                    })
                  }
                >
                  <option value={GRADE_METHOD}>GRADE</option>
                  <option value={PASS_METHOD}>P/NP</option>
                </Select>
              </Field>
              <Field id="retake-grade" label="그때 받은 등급">
                <Select
                  id="retake-grade"
                  value={draft.grade}
                  onChange={(e) =>
                    setDraft({ ...draft, grade: e.target.value })
                  }
                >
                  {(draft.method === GRADE_METHOD
                    ? GRADE_OPTIONS
                    : PASS_OPTIONS
                  ).map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </Select>
              </Field>
              <button
                type="button"
                onClick={addRetake}
                className={`${subButtonClass} h-12`}
              >
                과목 추가
              </button>
            </div>
            {draftError && (
              <p role="alert" className="text-[13px] text-brand">
                {draftError}
              </p>
            )}
            <ul className="flex flex-col gap-2">
              {retakes.map((r, i) => (
                <li key={`${r.year}-${r.name}-${i}`}>
                  {r.year}년 {r.termLabel} · {r.name} · {r.credits}학점 ·{' '}
                  {r.method} {r.grade}{' '}
                  <button
                    type="button"
                    className="underline"
                    onClick={() =>
                      setRetakes((x) => x.filter((_, j) => j !== i))
                    }
                  >
                    삭제
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </fieldset>

      {blocker && (
        <p role="status" className="text-[13px] text-warn">
          {blocker}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={buttonClass}
          disabled={blocker !== undefined}
          onClick={() => {
            onApply(
              buildTermGrades(rows, missing, leaves),
              cumulativeGpa(courses, retakes),
            );
            setCourses(null);
          }}
        >
          확인하고 프로필에 반영
        </button>
        <button
          type="button"
          className={subButtonClass}
          onClick={() => setCourses(null)}
        >
          취소
        </button>
      </div>
    </div>
  );
}
