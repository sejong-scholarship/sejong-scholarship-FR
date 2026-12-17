import { useMutation } from '@tanstack/react-query';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  ICS_FILENAME,
  ICS_MAX_IDS,
  requestCalendarIcs,
  saveBlob,
} from '../api/calendar';
import { ApiError } from '../api/client';
import { formatDate } from '../api/scholarships';
import { isNotVerifiedError } from '../api/studentVerification';
import { useAuth } from '../auth/AuthContext';
import { subButtonClass } from '../components/Field';
import { RESULT_LABELS } from '../matching/compose';
import { isDefaultExport, type CalendarEntry } from './model';

type Props = {
  /** 지금 화면(필터 적용 후)의 마감 일정. 내보낼 후보가 된다. */
  entries: readonly CalendarEntry[];
};

/** PRD-007 .ics 내보내기: 대상 선택 → CAL-1 → 파일 저장 */
export function IcsExport({ entries }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <div className="mb-4">
      <button
        type="button"
        className={subButtonClass}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        내 캘린더에 추가
      </button>
      {open && (
        <div id={panelId}>
          <ExportPanel entries={entries} />
        </div>
      )}
    </div>
  );
}

function ExportPanel({ entries }: Props) {
  const { status, user } = useAuth();
  // 체크 상태: 사용자가 바꾼 것만 기록하고, 나머지는 기본 선택 규칙을 따른다.
  const [overrides, setOverrides] = useState<ReadonlyMap<string, boolean>>(
    new Map(),
  );
  const isChecked = (e: CalendarEntry) =>
    overrides.get(e.id) ?? isDefaultExport(e);
  const selectedIds = useMemo(
    () => entries.filter(isChecked).map((e) => e.id),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- isChecked는 overrides만 읽는다
    [entries, overrides],
  );

  const exportMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const result = await requestCalendarIcs(ids);
      saveBlob(result.blob, ICS_FILENAME);
      return { sent: ids.length, skipped: result.skippedCount };
    },
  });

  const setAll = (value: boolean) =>
    setOverrides(new Map(entries.map((e) => [e.id, value])));

  const box = 'mt-2 rounded border border-gray-200 p-3 text-sm';
  if (status === 'loading') return null;
  if (status === 'anonymous')
    return (
      <p role="note" className={box}>
        <Link to="/login" className="underline">
          로그인
        </Link>
        하고 재학생 인증을 마치면 마감일을 내 캘린더(.ics)로 내보낼 수 있습니다.
      </p>
    );
  if (!user?.studentVerification)
    return (
      <p role="note" className={box}>
        <Link to="/verify-student" className="underline">
          재학생 인증
        </Link>{' '}
        후 마감일을 내 캘린더(.ics)로 내보낼 수 있습니다.
      </p>
    );

  const tooMany = selectedIds.length > ICS_MAX_IDS;
  const err = exportMutation.error;
  return (
    <div className={box}>
      {entries.length === 0 ? (
        <p>내보낼 마감 일정이 없습니다.</p>
      ) : (
        <>
          <p className="mb-2 text-gray-600">
            기본으로 마감이 안 지난 지원 가능 · 확인 필요 공고가 선택되어
            있습니다. 체크로 바꿀 수 있습니다.
          </p>
          <div className="mb-2 flex flex-wrap gap-2">
            <button
              type="button"
              className={subButtonClass}
              onClick={() => setAll(true)}
            >
              모두 선택
            </button>
            <button
              type="button"
              className={subButtonClass}
              onClick={() => setAll(false)}
            >
              모두 해제
            </button>
            <button
              type="button"
              className={subButtonClass}
              onClick={() => setOverrides(new Map())}
            >
              기본 선택으로
            </button>
          </div>
          <ul
            aria-label="내보낼 공고"
            className="max-h-64 space-y-1 overflow-y-auto"
          >
            {entries.map((e) => (
              <li key={e.id}>
                <label className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={isChecked(e)}
                    onChange={(ev) =>
                      setOverrides(
                        new Map(overrides).set(e.id, ev.target.checked),
                      )
                    }
                  />
                  <span>
                    {e.name}{' '}
                    <span className="text-gray-500">
                      · 마감 {formatDate(e.deadline)}
                      {e.result && ` · ${RESULT_LABELS[e.result]}`}
                      {e.closed && ' · 마감됨'}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="rounded bg-gray-900 px-3 py-1 text-white disabled:opacity-50"
              disabled={
                selectedIds.length === 0 || tooMany || exportMutation.isPending
              }
              onClick={() => exportMutation.mutate(selectedIds)}
            >
              {exportMutation.isPending
                ? '만드는 중…'
                : `.ics 파일 받기 (${selectedIds.length}건)`}
            </button>
            {tooMany && (
              <span role="alert" className="text-red-700">
                한 번에 {ICS_MAX_IDS}건까지 내보낼 수 있습니다.
              </span>
            )}
          </div>
        </>
      )}
      {exportMutation.isSuccess && (
        <div role="status" className="mt-3 text-green-800">
          <p>{ICS_FILENAME} 파일을 저장했습니다.</p>
          {exportMutation.data.skipped > 0 && (
            <p className="text-gray-700">
              {exportMutation.data.skipped}건은 게시되지 않은 공고라
              제외되었습니다.
            </p>
          )}
          <p className="text-gray-700">
            신청 기간이 바뀌면 파일을 다시 내보내 캘린더에 다시 가져오세요 (같은
            일정은 갱신됩니다).
          </p>
        </div>
      )}
      {err && (
        <p role="alert" className="mt-3 text-red-700">
          {isNotVerifiedError(err) ? (
            <>
              재학생 인증이 필요합니다.{' '}
              <Link to="/verify-student" className="underline">
                재학생 인증하기
              </Link>
            </>
          ) : err instanceof ApiError && err.status === 400 ? (
            '내보낼 공고를 다시 선택해 주세요.'
          ) : (
            '파일을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.'
          )}
        </p>
      )}
      <ImportGuide />
    </div>
  );
}

function ImportGuide() {
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-gray-700">
        캘린더에 가져오는 방법
      </summary>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-700">
        <li>
          Google 캘린더: 설정 → 가져오기 및 내보내기 → 가져오기에서 .ics 파일을
          선택
        </li>
        <li>
          Apple 캘린더: .ics 파일을 열면 캘린더 앱이 열리고, 추가할 캘린더를
          고르면 됩니다
        </li>
        <li>
          Outlook: 파일 → 열기 및 내보내기 → 가져오기/내보내기에서 iCalendar
          파일을 가져옵니다
        </li>
        <li>
          Google 캘린더는 파일의 알림을 무시합니다 — 일정에 알림을 직접
          설정하세요
        </li>
        <li>Outlook은 알림이 하나만 적용될 수 있습니다</li>
      </ul>
    </details>
  );
}
