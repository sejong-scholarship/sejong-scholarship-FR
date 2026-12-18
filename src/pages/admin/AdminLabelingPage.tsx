import { useQuery } from '@tanstack/react-query';
import { LoadingState } from '../../components/status';

const TOOL_URL = '/labeling-tool/';
const GUIDE_URL =
  'https://github.com/sejong-scholarship/sejong-scholarship-docs/blob/main/process/labeling-guide.md';

// 라벨링 도구는 pipeline 레포의 별도 프로세스다. 프록시 뒤에서 응답하고 /api/config가 JSON이면 켜진 것으로 본다
// (프록시가 없는 배포에서는 같은 주소가 HTML을 돌려주므로 JSON 여부까지 확인한다).
async function checkLabelerUp(signal: AbortSignal): Promise<boolean> {
  try {
    const res = await fetch(`${TOOL_URL}api/config`, { signal });
    if (!res.ok) return false;
    const body: unknown = await res.json();
    return typeof body === 'object' && body !== null && 'mode' in body;
  } catch {
    return false;
  }
}

function Cmd({ label, children }: { label: string; children: string }) {
  return (
    <div className="mt-2">
      <p className="text-xs text-gray-600">{label}</p>
      <pre className="overflow-x-auto rounded bg-gray-900 p-2 text-xs text-gray-100">
        {children}
      </pre>
    </div>
  );
}

function ToolDown({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="status"
      className="max-w-3xl rounded border border-amber-300 bg-amber-50 p-4 text-sm"
    >
      <p className="font-medium text-amber-900">
        라벨링 도구가 켜져 있지 않습니다
      </p>
      <p className="mt-1 text-amber-900">
        도구는 pipeline 레포에서 따로 켭니다. 아래 명령을 실행한 뒤 &quot;다시
        확인&quot;을 누르세요.
      </p>
      <Cmd label="맥 · Linux — 시범 (각자 이름으로, 서로 보지 않고)">
        {`cd ~/dev/sejong-scholarship/sejong-scholarship-pipeline
uv run python -m sejong_pipeline.label serve --mode pilot --no-browser`}
      </Cmd>
      <Cmd label="Windows (PowerShell) — 시범">
        {`cd ~\\dev\\sejong-scholarship\\sejong-scholarship-pipeline
uv run python -m sejong_pipeline.label serve --mode pilot --no-browser`}
      </Cmd>
      <Cmd label="본 라벨링 (맥·Windows 같음, 끝에 --mode final 생략 가능)">
        {'uv run python -m sejong_pipeline.label serve --no-browser'}
      </Cmd>
      <ul className="mt-3 list-disc pl-5 text-amber-900">
        <li>
          <b>시범(--mode pilot)</b>: 화면에서 이름을 입력하면 시범 10건만
          보이고, 그 이름의 라벨만 저장·표시됩니다 (eval/goldset-pilot/이름,
          커밋 안 함).
        </li>
        <li>
          <b>본 라벨링(final)</b>: 라벨이 공용 eval/goldset에 저장됩니다. 시범
          결과를 정리한 뒤에 씁니다.
        </li>
      </ul>
      <div className="mt-3 flex items-center gap-4">
        <button
          type="button"
          onClick={onRetry}
          className="rounded bg-amber-700 px-3 py-1 text-white hover:bg-amber-800"
        >
          다시 확인
        </button>
        <a
          href={GUIDE_URL}
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          라벨링 가이드
        </a>
      </div>
    </div>
  );
}

// 관리자 로그인 보호(AdminLayout) 안에서 라벨링 도구를 iframe으로 띄운다.
export function AdminLabelingPage() {
  const health = useQuery({
    queryKey: ['labeling-tool', 'health'],
    queryFn: ({ signal }) => checkLabelerUp(signal),
    retry: false,
    staleTime: 0,
  });

  return (
    <section className="flex h-[calc(100vh-9rem)] min-h-96 flex-col">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-bold">정답셋 라벨링</h1>
        <a
          href={TOOL_URL}
          target="_blank"
          rel="noreferrer"
          className="text-sm underline"
        >
          새 탭에서 열기
        </a>
      </div>
      {health.isPending ? (
        <LoadingState label="라벨링 도구 확인 중…" />
      ) : health.data ? (
        // 본문 폭(max-w-4xl)보다 넓게 펼쳐 3단 화면이 잘리지 않게 한다.
        <div className="relative left-1/2 min-h-0 w-[min(96vw,1600px)] flex-1 -translate-x-1/2">
          <iframe
            title="정답셋 라벨링 도구"
            src={TOOL_URL}
            className="h-full w-full rounded border border-gray-300 bg-white"
          />
        </div>
      ) : (
        <ToolDown onRetry={() => void health.refetch()} />
      )}
    </section>
  );
}
