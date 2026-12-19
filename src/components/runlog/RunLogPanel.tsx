import {
  memo,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type UIEvent,
} from 'react';
import { type RunLogLevel, type RunLogLine, useRunLogs } from './useRunLogs';

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Seoul',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function formatTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '--:--:--' : timeFormat.format(d);
}

const LEVEL_CLASS: Record<RunLogLevel, string> = {
  info: 'text-gray-100',
  warn: 'text-yellow-300',
  error: 'text-red-400',
};

/** 맨 아래에서 이 픽셀 안이면 "아래에 붙어 있다"고 본다 */
const STICK_THRESHOLD_PX = 24;

// 줄이 5,000개여도 새 줄만 그리도록 줄 하나를 memo한다.
// content-visibility로 화면 밖 줄의 배치·그리기를 건너뛴다.
const LogLine = memo(function LogLine({ line }: { line: RunLogLine }) {
  return (
    <div
      data-level={line.level}
      className={`flex gap-2 whitespace-pre-wrap break-all ${LEVEL_CLASS[line.level]}`}
      style={{
        contentVisibility: 'auto',
        containIntrinsicSize: 'auto 1.25rem',
      }}
    >
      <time dateTime={line.at} className="shrink-0 text-gray-500">
        {formatTime(line.at)}
      </time>
      <span>{line.message}</span>
    </div>
  );
});

type Props = {
  /** 로그 API 경로 (/admin/collection-runs/:id/logs 또는 /admin/structuring-runs/:id/logs) */
  logsPath: string;
  title?: string;
};

/** 실행 로그: 고정폭, 레벨 색, 2초 폴링, 자동 스크롤(위로 올리면 멈춤). */
export function RunLogPanel({ logsPath, title = '실행 로그' }: Props) {
  // 실행이 바뀌면 상태를 새로 시작한다
  return <LogView key={logsPath} logsPath={logsPath} title={title} />;
}

function LogView({ logsPath, title }: Required<Props>) {
  const { lines, done, error } = useRunLogs(logsPath);
  const boxRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const [stuck, setStuck] = useState(true);

  const onScroll = useCallback((e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const atBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight <= STICK_THRESHOLD_PX;
    stickRef.current = atBottom;
    setStuck(atBottom);
  }, []);

  const scrollToBottom = useCallback(() => {
    const el = boxRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    stickRef.current = true;
    setStuck(true);
  }, []);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [lines.length]);

  return (
    <section aria-label={title} className="mt-4">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-sm">
        <h3 className="font-semibold">{title}</h3>
        <span className="flex items-center gap-2 text-xs text-gray-600">
          <span>{lines.length}줄</span>
          <span role="status">
            {done ? '완료 — 더 이상 받지 않음' : '2초마다 새로 받는 중'}
          </span>
          {!stuck && (
            <button
              type="button"
              onClick={scrollToBottom}
              className="rounded border border-gray-300 px-2 py-0.5 hover:bg-gray-100"
            >
              맨 아래로
            </button>
          )}
        </span>
      </div>
      {error && (
        <p role="alert" className="mb-1 text-sm text-red-700">
          {error}
        </p>
      )}
      <div
        ref={boxRef}
        onScroll={onScroll}
        role="log"
        aria-label={`${title} 내용`}
        tabIndex={0}
        className="h-72 overflow-y-auto rounded bg-gray-900 p-2 font-mono text-xs leading-5"
      >
        {lines.length === 0 ? (
          <p className="text-gray-500">
            {done ? '로그가 없습니다.' : '아직 로그가 없습니다.'}
          </p>
        ) : (
          lines.map((line) => <LogLine key={line.seq} line={line} />)
        )}
      </div>
    </section>
  );
}
