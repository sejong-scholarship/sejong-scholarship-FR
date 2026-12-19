import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { StructuringRun } from '../../api/structuring';
import {
  makeEstimate,
  makeStructuringRun,
  makeSummary,
  storeTestAdminSession,
  TEST_ADMIN_TOKEN,
} from '../../test/admin-fixtures';
import { apiError, json, mockApi, type MockRequest } from '../../test/mock-api';
import { renderRoute } from '../../test/render-route';

type Handlers = Parameters<typeof mockApi>[0];

function mockStructuringApi(runs: StructuringRun[], extra: Handlers = {}) {
  return mockApi({
    'GET /admin/structuring-summary': () => json(200, makeSummary()),
    'GET /admin/structuring-runs': () => json(200, { items: runs }),
    'GET /admin/structuring-runs/:id/logs': () =>
      json(200, {
        items: [
          {
            seq: 1,
            at: '2026-12-20T00:00:00.000Z',
            level: 'info',
            message: '시작 줄',
          },
        ],
        nextAfter: 1,
        done: true,
      }),
    ...extra,
  });
}

const awaiting = (over: Partial<StructuringRun> = {}) =>
  makeStructuringRun({
    status: 'awaiting_approval',
    estimate: makeEstimate(),
    estimatedAt: new Date().toISOString(),
    approveExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    ...over,
  });

function card() {
  return screen.findByRole('region', { name: '진행 중인 구조화 실행' });
}

describe('구조화 실행 화면', () => {
  beforeEach(() => {
    storeTestAdminSession();
  });

  it('관리자 메뉴에 구조화 링크가 있다', async () => {
    mockStructuringApi([]);
    renderRoute('/admin');
    const nav = await screen.findByRole('navigation', { name: '관리자 메뉴' });
    expect(within(nav).getByRole('link', { name: '구조화' })).toHaveAttribute(
      'href',
      '/admin/structuring',
    );
  });

  it('요약 카드에 대기·실패·게시·숨김·출처별·누적 비용을 보여준다', async () => {
    const { requests } = mockStructuringApi([]);
    renderRoute('/admin/structuring');
    const summary = await screen.findByRole('region', { name: '구조화 현황' });
    await within(summary).findByText('$1.2345');
    const stats = within(summary).getByText('구조화 대기').parentElement;
    expect(stats).toHaveTextContent('12');
    expect(
      within(summary).getByText('게시', { selector: 'dt' }).parentElement,
    ).toHaveTextContent('200');
    const table = within(summary).getByRole('table', { name: '출처별 현황' });
    expect(within(table).getByText('세종대 게시판')).toBeInTheDocument();
    expect(within(table).getByText('한국장학재단')).toBeInTheDocument();
    expect(
      requests
        .find((r) => r.path === '/admin/structuring-summary')
        ?.headers.get('Authorization'),
    ).toBe(`Bearer ${TEST_ADMIN_TOKEN}`);
  });

  it('폼으로 예상 비용 계산을 요청한다 (전체 출처는 source를 보내지 않는다)', async () => {
    let runs: StructuringRun[] = [];
    const posted: MockRequest[] = [];
    mockStructuringApi([], {
      'GET /admin/structuring-runs': () => json(200, { items: runs }),
      'POST /admin/structuring-runs': (req) => {
        posted.push(req);
        const run = makeStructuringRun();
        runs = [run];
        return json(201, run);
      },
    });
    renderRoute('/admin/structuring');
    const limit = await screen.findByLabelText('최대 건수');
    expect(limit).toHaveValue(50);
    await userEvent.clear(limit);
    await userEvent.type(limit, '100');
    await userEvent.click(screen.getByLabelText(/배치로 실행/));
    await userEvent.click(screen.getByLabelText('실패한 공고도 다시 포함'));
    await userEvent.click(
      screen.getByRole('button', { name: '예상 비용 계산' }),
    );
    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]?.body).toEqual({
      limit: 100,
      batch: true,
      retryFailed: true,
    });
    expect(await card()).toHaveTextContent('워커가 예상 비용을 계산하는 중');
    // 진행 중이면 새로 요청할 수 없다
    expect(
      screen.getByRole('button', { name: '예상 비용 계산' }),
    ).toBeDisabled();
  });

  it('출처를 고르면 source를 보낸다', async () => {
    const posted: MockRequest[] = [];
    mockStructuringApi([], {
      'POST /admin/structuring-runs': (req) => {
        posted.push(req);
        return json(201, makeStructuringRun());
      },
    });
    renderRoute('/admin/structuring');
    await userEvent.selectOptions(
      await screen.findByLabelText('출처'),
      'kosaf_api',
    );
    await userEvent.click(
      screen.getByRole('button', { name: '예상 비용 계산' }),
    );
    await waitFor(() =>
      expect(posted[0]?.body).toMatchObject({ source: 'kosaf_api' }),
    );
  });

  it('범위 밖 건수는 요청하지 않는다', async () => {
    const { requests } = mockStructuringApi([]);
    renderRoute('/admin/structuring');
    const limit = await screen.findByLabelText('최대 건수');
    await userEvent.clear(limit);
    await userEvent.type(limit, '2001');
    expect(screen.getByRole('alert')).toHaveTextContent('1 이상 2000 이하');
    expect(
      screen.getByRole('button', { name: '예상 비용 계산' }),
    ).toBeDisabled();
    expect(requests.some((r) => r.method === 'POST')).toBe(false);
  });

  it('409 STRUCTURING_RUN_ACTIVE를 한국어로 안내한다', async () => {
    mockStructuringApi([], {
      'POST /admin/structuring-runs': () =>
        apiError(409, 'STRUCTURING_RUN_ACTIVE', 'active'),
    });
    renderRoute('/admin/structuring');
    await userEvent.click(
      await screen.findByRole('button', { name: '예상 비용 계산' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '이미 진행 중인 구조화 실행',
    );
  });

  it('estimating: 워커가 계산 중이라고 보여주고, 30초가 넘으면 워커 안내를 띄운다', async () => {
    mockStructuringApi([
      makeStructuringRun({ heartbeatAt: new Date().toISOString() }),
    ]);
    const view = renderRoute('/admin/structuring');
    expect(await card()).toHaveTextContent('워커가 예상 비용을 계산하는 중');
    expect(within(await card()).queryByRole('alert')).toBeNull();
    view.unmount();

    const old = new Date(Date.now() - 45_000).toISOString();
    mockStructuringApi([makeStructuringRun({ requestedAt: old })]);
    renderRoute('/admin/structuring');
    const alert = await within(await card()).findByRole('alert');
    expect(alert).toHaveTextContent('워커가 응답하지 않음');
    expect(alert).toHaveTextContent('uv run python -m sejong_pipeline.worker');
  });

  it('awaiting_approval: 대상·비용·상한·mock·만료를 보여준다', async () => {
    mockStructuringApi([awaiting({ estimate: makeEstimate({ mock: true }) })]);
    renderRoute('/admin/structuring');
    const c = await card();
    expect(c).toHaveTextContent('238건');
    expect(c).toHaveTextContent('$0.2683');
    expect(c).toHaveTextContent('$0.6340');
    expect(c).toHaveTextContent('$2.0000');
    expect(c).toHaveTextContent('mock (실제 API 호출 안 함)');
    expect(c).toHaveTextContent('승인 만료');
    expect(
      within(c).getByRole('button', { name: '승인하고 실행' }),
    ).toBeEnabled();
  });

  it('승인하고 실행: 확인 대화상자에 최악 비용을 보이고, 확인하면 approve를 부른다', async () => {
    let run = awaiting();
    const approves: MockRequest[] = [];
    mockStructuringApi([], {
      'GET /admin/structuring-runs': () => json(200, { items: [run] }),
      'POST /admin/structuring-runs/:id/approve': (req) => {
        approves.push(req);
        run = { ...run, status: 'queued' };
        return json(200, run);
      },
    });
    renderRoute('/admin/structuring');
    await userEvent.click(
      within(await card()).getByRole('button', { name: '승인하고 실행' }),
    );
    const dialog = screen.getByRole('dialog', { name: '구조화 실행 승인' });
    expect(within(dialog).getByTestId('confirm-worst')).toHaveTextContent(
      '$0.6340',
    );
    expect(approves).toHaveLength(0);

    await userEvent.click(
      within(dialog).getByRole('button', { name: '돌아가기' }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();

    await userEvent.click(
      within(await card()).getByRole('button', { name: '승인하고 실행' }),
    );
    await userEvent.click(screen.getByRole('button', { name: '실행' }));
    await waitFor(() => expect(approves).toHaveLength(1));
    expect(approves[0]?.params.id).toBe(run.id);
    expect(
      await within(await card()).findByText(/가져가 실행하기를 기다리는 중/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('allowed=false면 승인 버튼이 비활성이고 이유를 보여준다', async () => {
    mockStructuringApi([
      awaiting({
        estimate: makeEstimate({ allowed: false, worstCostUsd: 3.5 }),
      }),
    ]);
    renderRoute('/admin/structuring');
    const c = await card();
    expect(
      within(c).getByRole('button', { name: '승인하고 실행' }),
    ).toBeDisabled();
    expect(c).toHaveTextContent(
      '최악 비용 $3.5000이(가) 상한 $2.0000을 넘습니다',
    );
  });

  it('대상이 0건이면 이유를 보여준다', async () => {
    mockStructuringApi([
      awaiting({
        estimate: makeEstimate({ allowed: false, targets: 0, worstCostUsd: 0 }),
      }),
    ]);
    renderRoute('/admin/structuring');
    expect(await card()).toHaveTextContent('구조화할 공고가 없습니다');
  });

  it.each([
    ['ESTIMATE_STALE', '60분'],
    ['ESTIMATE_NOT_ALLOWED', '승인할 수 없습니다'],
    ['INVALID_STATUS', '상태가 바뀌어'],
  ])('approve 409 %s를 한국어로 안내한다', async (code, text) => {
    mockStructuringApi([awaiting()], {
      'POST /admin/structuring-runs/:id/approve': () =>
        apiError(409, code, 'x'),
    });
    renderRoute('/admin/structuring');
    await userEvent.click(
      within(await card()).getByRole('button', { name: '승인하고 실행' }),
    );
    await userEvent.click(screen.getByRole('button', { name: '실행' }));
    const alert = await within(await card()).findByRole('alert');
    expect(alert).toHaveTextContent(text);
  });

  it('승인 만료 시각이 지났으면 승인 버튼을 막는다', async () => {
    mockStructuringApi([
      awaiting({ approveExpiresAt: new Date(Date.now() - 1000).toISOString() }),
    ]);
    renderRoute('/admin/structuring');
    const c = await card();
    expect(
      within(c).getByRole('button', { name: '승인하고 실행' }),
    ).toBeDisabled();
    expect(c).toHaveTextContent('승인 가능 시간이 지났습니다');
  });

  it('취소 버튼은 cancel API를 부른다', async () => {
    const run = awaiting();
    let current = run;
    const cancels: MockRequest[] = [];
    mockStructuringApi([], {
      'GET /admin/structuring-runs': () => json(200, { items: [current] }),
      'POST /admin/structuring-runs/:id/cancel': (req) => {
        cancels.push(req);
        current = { ...run, status: 'cancelled' };
        return json(200, current);
      },
    });
    renderRoute('/admin/structuring');
    await userEvent.click(
      within(await card()).getByRole('button', { name: '취소' }),
    );
    await waitFor(() => expect(cancels).toHaveLength(1));
    expect(await within(await card()).findByText('취소됨')).toBeInTheDocument();
  });

  it('running: 진행률을 보여주고 취소할 수 있다', async () => {
    mockStructuringApi([
      makeStructuringRun({
        status: 'running',
        estimate: makeEstimate(),
        progress: { phase: 'structuring', processed: 30, total: 120 },
      }),
    ]);
    renderRoute('/admin/structuring');
    const c = await card();
    expect(c).toHaveTextContent('구조화');
    expect(c).toHaveTextContent('처리 30 / 120');
    expect(
      within(c).getByRole('progressbar', { name: '진행률' }),
    ).toHaveAttribute('aria-valuenow', '25');
    expect(within(c).getByRole('button', { name: '취소' })).toBeEnabled();
  });

  it('running: 배치 제출 뒤에는 취소가 비활성이고 안내와 batchId를 보여준다', async () => {
    mockStructuringApi([
      makeStructuringRun({
        status: 'running',
        options: { limit: 50, batch: true, retryFailed: false },
        progress: {
          phase: 'waiting_batch',
          processed: 0,
          total: 50,
          batchId: 'msgbatch_01',
        },
      }),
    ]);
    renderRoute('/admin/structuring');
    const c = await card();
    expect(within(c).getByRole('button', { name: '취소' })).toBeDisabled();
    expect(c).toHaveTextContent('배치를 제출한 뒤에는 취소할 수 없습니다');
    expect(c).toHaveTextContent('msgbatch_01');
  });

  it('succeeded: 결과 집계와 비용을 보여준다', async () => {
    mockStructuringApi([
      makeStructuringRun({
        status: 'succeeded',
        result: {
          counts: { published: 200, hidden: 30, failed: 8 },
          failedReasons: { invalid_output: 5, truncated: 3, refusal: 0 },
          usage: { input: 1, output: 1, cacheRead: 0, cacheWrite: 0 },
          costUsd: 0.2512,
          batchId: null,
          quotesTotal: 0,
          quotesFailed: 0,
          unparsedMoved: 0,
          mock: false,
          cancelled: false,
        },
      }),
    ]);
    renderRoute('/admin/structuring');
    const result = await within(await card()).findByLabelText('실행 결과');
    expect(result).toHaveTextContent('게시 200');
    expect(result).toHaveTextContent('숨김 30');
    expect(result).toHaveTextContent('형식 오류 5');
    expect(result).toHaveTextContent('$0.2512');
  });

  it('failed: 오류 한 줄을 보여준다', async () => {
    mockStructuringApi([
      makeStructuringRun({ status: 'failed', error: 'worker lost' }),
    ]);
    renderRoute('/admin/structuring');
    expect(await card()).toHaveTextContent('worker lost');
  });

  it('로그 패널은 카드의 실행 로그를 받아 보여준다', async () => {
    const run = awaiting();
    const { requests } = mockStructuringApi([run]);
    renderRoute('/admin/structuring');
    expect(await screen.findByText('시작 줄')).toBeInTheDocument();
    expect(
      requests.some((r) => r.path === `/admin/structuring-runs/${run.id}/logs`),
    ).toBe(true);
  });

  it('지난 실행 표에서 실행을 고르면 그 로그를 본다', async () => {
    const old = makeStructuringRun({
      status: 'succeeded',
      requestedAt: '2026-12-19T00:00:00.000Z',
    });
    const cur = awaiting();
    const { requests } = mockStructuringApi([cur, old]);
    renderRoute('/admin/structuring');
    const table = await screen.findByRole('table', {
      name: '구조화 실행 기록',
    });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3);
    await userEvent.click(
      within(rows[2]!).getByRole('button', { name: '로그 보기' }),
    );
    await waitFor(() =>
      expect(
        requests.some(
          (r) => r.path === `/admin/structuring-runs/${old.id}/logs`,
        ),
      ).toBe(true),
    );
  });

  it('실행 기록이 없으면 빈 상태를 보여준다', async () => {
    mockStructuringApi([]);
    renderRoute('/admin/structuring');
    expect(
      await screen.findByText('아직 구조화 기록이 없습니다'),
    ).toBeInTheDocument();
  });
});
