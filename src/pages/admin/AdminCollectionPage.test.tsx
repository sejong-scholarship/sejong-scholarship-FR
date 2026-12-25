import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { CollectionRun } from '../../api/admin';
import {
  makeRun,
  makeSchedule,
  storeTestAdminSession,
  TEST_ADMIN_TOKEN,
  TEST_ADMIN_USERNAME,
} from '../../test/admin-fixtures';
import { apiError, json, mockApi, type MockRequest } from '../../test/mock-api';
import { renderRoute } from '../../test/render-route';

type Handlers = Parameters<typeof mockApi>[0];

/** 관리자로 로그인했고 실행 기록이 runs인 BE */
function mockAdminApi(runs: CollectionRun[], extra: Handlers = {}) {
  return mockApi({
    'GET /admin/collection-runs': () => json(200, runs),
    'GET /admin/collection-schedules': () => json(200, [makeSchedule()]),
    ...extra,
  });
}

function sourceCard() {
  return screen.findByRole('region', { name: '세종대 장학 게시판' });
}

describe('수집 실행 화면', () => {
  beforeEach(() => {
    storeTestAdminSession();
  });

  it('관리자 메뉴에 수집 링크가 있다', async () => {
    mockAdminApi([]);
    renderRoute('/admin');
    const nav = await screen.findByRole('navigation', { name: '관리자 메뉴' });
    expect(within(nav).getByRole('link', { name: '수집' })).toHaveAttribute(
      'href',
      '/admin/collection',
    );
  });

  it('관리자 요청마다 Authorization Bearer 헤더를 붙인다', async () => {
    const { requests } = mockAdminApi([]);
    renderRoute('/admin/collection');
    await screen.findByText('아직 수집 기록이 없습니다');
    const adminRequests = requests.filter((r) => r.path.startsWith('/admin'));
    expect(adminRequests.map((r) => r.path)).toEqual(
      expect.arrayContaining([
        '/admin/collection-runs',
        '/admin/collection-schedules',
      ]),
    );
    for (const r of adminRequests) {
      expect(r.headers.get('Authorization')).toBe(`Bearer ${TEST_ADMIN_TOKEN}`);
    }
  });

  it('"지금 수집"을 누르면 옵션과 함께 요청하고 진행 상황을 보여준다', async () => {
    let runs: CollectionRun[] = [];
    const posted: MockRequest[] = [];
    mockAdminApi([], {
      'GET /admin/collection-runs': () => json(200, runs),
      'POST /admin/collection-runs': (req) => {
        posted.push(req);
        const run = makeRun({ status: 'queued', requestedBy: '박서현' });
        runs = [run];
        return json(201, run);
      },
    });
    renderRoute('/admin/collection');
    const card = await sourceCard();
    await userEvent.type(within(card).getByLabelText('최대 페이지'), '3');
    await userEvent.click(within(card).getByLabelText('새 글만'));
    await userEvent.click(
      within(card).getByRole('button', { name: '지금 수집' }),
    );

    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]?.body).toEqual({
      source: 'sejong_board',
      requestedBy: TEST_ADMIN_USERNAME,
      options: { maxPages: 3, onlyNew: true, attachments: false },
    });
    const progress = await within(card).findByRole('status', {
      name: '진행 상황',
    });
    expect(progress).toHaveTextContent('대기 중');
    expect(
      within(card).getByRole('button', { name: '지금 수집' }),
    ).toBeDisabled();
  });

  it('실행 중이면 버튼을 막고 phase·건수·현재 항목을 보여준다', async () => {
    mockAdminApi([
      makeRun({
        status: 'running',
        startedAt: '2026-12-17T00:00:05.000Z',
        progress: {
          phase: 'fetching',
          listed: 12,
          processed: 5,
          total: 20,
          current: '[new] 2027 교내 장학 공고',
        },
      }),
    ]);
    renderRoute('/admin/collection');
    const card = await sourceCard();
    const progress = await within(card).findByRole('status', {
      name: '진행 상황',
    });
    expect(progress).toHaveTextContent('실행 중');
    expect(progress).toHaveTextContent('본문 받기');
    expect(progress).toHaveTextContent('목록 12');
    expect(progress).toHaveTextContent('처리 5 / 20');
    expect(progress).toHaveTextContent('2027 교내 장학 공고');
    expect(
      within(card).getByRole('button', { name: '지금 수집' }),
    ).toBeDisabled();
    expect(within(card).getByText(/이미 실행 중/)).toBeInTheDocument();
  });

  it('409 RUN_IN_PROGRESS면 이미 대기·실행 중인 실행을 보여준다', async () => {
    const existing = makeRun({ status: 'running', requestedBy: '이규형' });
    let listCalls = 0;
    mockAdminApi([], {
      // 첫 목록에는 없다가(다른 관리자가 막 요청) 409 이후 목록에 나타난다
      'GET /admin/collection-runs': () => {
        listCalls += 1;
        return json(200, listCalls === 1 ? [] : [existing]);
      },
      'POST /admin/collection-runs': () =>
        apiError(409, 'RUN_IN_PROGRESS', '이미 실행 중인 수집이 있습니다', {
          run: existing,
        }),
    });
    renderRoute('/admin/collection');
    const card = await sourceCard();
    await userEvent.click(
      within(card).getByRole('button', { name: '지금 수집' }),
    );
    expect(
      await within(card).findByText('이미 실행 중인 수집이 있습니다'),
    ).toBeInTheDocument();
    const progress = await within(card).findByRole('status', {
      name: '진행 상황',
    });
    expect(progress).toHaveTextContent('실행 중');
    expect(progress).toHaveTextContent('이규형');
  });

  it('"취소"를 누르면 그 실행의 취소를 요청한다', async () => {
    const run = makeRun({ status: 'queued' });
    const cancelled: string[] = [];
    mockAdminApi([run], {
      'POST /admin/collection-runs/:id/cancel': ({ params, headers }) => {
        expect(headers.get('Authorization')).toBe(`Bearer ${TEST_ADMIN_TOKEN}`);
        cancelled.push(params.id ?? '');
        return json(200, {
          ...run,
          status: 'cancelled',
          finishedAt: '2026-12-17T00:01:00.000Z',
        });
      },
    });
    renderRoute('/admin/collection');
    const card = await sourceCard();
    await userEvent.click(
      await within(card).findByRole('button', { name: '취소' }),
    );
    await waitFor(() => expect(cancelled).toEqual([run.id]));
  });

  it('취소 요청된 실행 중이면 안내를 보여주고 취소 버튼을 막는다', async () => {
    mockAdminApi([makeRun({ status: 'running', cancelRequested: true })]);
    renderRoute('/admin/collection');
    const card = await sourceCard();
    expect(await within(card).findByText(/취소 요청됨/)).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: '취소' })).toBeDisabled();
  });

  it('stale이면 워커 확인 경고와 실행 명령을 보여준다', async () => {
    mockAdminApi([makeRun({ status: 'queued', stale: true })]);
    renderRoute('/admin/collection');
    const card = await sourceCard();
    const warning =
      await within(card).findByText(/수집기\(워커\)가 응답하지 않습니다/);
    expect(warning).toBeInTheDocument();
    expect(
      within(card).getByText('uv run python -m sejong_pipeline.worker'),
    ).toBeInTheDocument();
  });

  it('실행 기록 표에 시각·방식·상태·소요 시간·집계·첨부·오류를 보여준다', async () => {
    mockAdminApi([
      makeRun({
        status: 'failed',
        trigger: 'schedule',
        requestedAt: '2026-12-16T22:00:00.000Z',
        startedAt: '2026-12-16T22:00:03.000Z',
        finishedAt: '2026-12-16T22:02:15.000Z',
        result: {
          counts: { new: 0, changed: 0, unchanged: 3, skipped: 0, failed: 2 },
          listed: 5,
          errors: [
            {
              source_id: '101',
              url: 'https://example.test/101',
              error: 'ReadTimeout: 시간 초과',
            },
          ],
          warnings: [],
          attachments_enabled: false,
        },
        error: '공고 2건 실패',
      }),
      makeRun({
        status: 'succeeded',
        trigger: 'manual',
        requestedBy: '박서현',
        requestedAt: '2026-12-16T01:30:00.000Z',
        startedAt: '2026-12-16T01:30:00.000Z',
        finishedAt: '2026-12-16T01:30:42.000Z',
        options: { attachments: true },
        result: {
          counts: { new: 4, changed: 1, unchanged: 10, skipped: 2, failed: 0 },
          listed: 17,
          errors: [],
          warnings: [],
          attachments_enabled: true,
        },
      }),
    ]);
    renderRoute('/admin/collection');
    const table = await screen.findByRole('table', { name: '실행 기록' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);

    const [failed, ok] = rows as [HTMLElement, HTMLElement];
    // 요청 시각은 Asia/Seoul
    expect(failed).toHaveTextContent('2026-12-17 07:00');
    expect(failed).toHaveTextContent('자동');
    expect(failed).toHaveTextContent('실패');
    expect(failed).toHaveTextContent('2분 12초');
    expect(failed).toHaveTextContent('실패 2');
    expect(failed).toHaveAttribute('data-status', 'failed');
    expect(failed.className).toMatch(/bg-red/);

    expect(ok).toHaveTextContent('2026-12-16 10:30');
    expect(ok).toHaveTextContent('수동');
    expect(ok).toHaveTextContent('박서현');
    expect(ok).toHaveTextContent('성공');
    expect(ok).toHaveTextContent('42초');
    expect(ok).toHaveTextContent('새 글 4');
    expect(ok).toHaveTextContent('변경 1');
    expect(ok).toHaveTextContent('그대로 10');
    expect(ok).toHaveTextContent('건너뜀 2');
    expect(ok).toHaveTextContent('적용');

    // 오류는 펼쳐서 본다
    const details = within(failed).getByText('오류 보기');
    await userEvent.click(details);
    expect(within(failed).getByText('공고 2건 실패')).toBeVisible();
    expect(
      within(failed).getByText(/ReadTimeout: 시간 초과/),
    ).toBeInTheDocument();
  });

  it('실행 기록이 없으면 빈 상태를 보여준다', async () => {
    mockAdminApi([]);
    renderRoute('/admin/collection');
    expect(
      await screen.findByText('아직 수집 기록이 없습니다'),
    ).toBeInTheDocument();
  });

  it('실행 기록을 못 불러오면 에러 상태와 다시 시도를 보여준다', async () => {
    mockAdminApi([], {
      'GET /admin/collection-runs': () =>
        apiError(500, 'INTERNAL_ERROR', '서버 오류가 발생했습니다'),
    });
    renderRoute('/admin/collection');
    expect(
      await screen.findByText('서버 오류가 발생했습니다'),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: '다시 시도' }).length,
    ).toBeGreaterThan(0);
  });
});

describe('자동 실행 설정', () => {
  beforeEach(() => {
    storeTestAdminSession();
  });

  async function scheduleForm() {
    return screen.findByRole('form', { name: '자동 실행 설정' });
  }

  it('저장된 설정을 보여주고 저장하면 PUT으로 보낸다', async () => {
    const puts: MockRequest[] = [];
    mockAdminApi([], {
      'PUT /admin/collection-schedules/:source': (req) => {
        puts.push(req);
        return json(200, makeSchedule(req.body as object));
      },
    });
    renderRoute('/admin/collection');
    const form = await scheduleForm();
    expect(within(form).getByLabelText('자동 실행 켜기')).toBeChecked();
    expect(within(form).getByLabelText('실행 시각 1')).toHaveValue('07:00');
    expect(within(form).getByLabelText('실행 시각 2')).toHaveValue('19:00');

    await userEvent.click(
      within(form).getByRole('button', { name: '시각 추가' }),
    );
    await userEvent.type(within(form).getByLabelText('실행 시각 3'), '12:30');
    await userEvent.click(within(form).getByRole('button', { name: '저장' }));

    await waitFor(() => expect(puts).toHaveLength(1));
    expect(puts[0]?.params.source).toBe('sejong_board');
    expect(puts[0]?.body).toEqual({
      enabled: true,
      times: ['07:00', '19:00', '12:30'],
      options: { onlyNew: false, attachments: false },
    });
    expect(await within(form).findByText('저장했습니다')).toBeInTheDocument();
  });

  it('시각 형식이 틀리거나 중복이면 저장하지 않고 오류를 보여준다', async () => {
    const { requests } = mockAdminApi([]);
    renderRoute('/admin/collection');
    const form = await scheduleForm();

    const second = within(form).getByLabelText('실행 시각 2');
    await userEvent.clear(second);
    await userEvent.type(second, '25:00');
    await userEvent.click(within(form).getByRole('button', { name: '저장' }));
    expect(await within(form).findByText(/HH:MM/)).toBeInTheDocument();

    await userEvent.clear(second);
    await userEvent.type(second, '07:00');
    await userEvent.click(within(form).getByRole('button', { name: '저장' }));
    expect(
      await within(form).findByText('같은 시각이 두 번 있습니다'),
    ).toBeInTheDocument();

    expect(requests.some((r) => r.method === 'PUT')).toBe(false);
  });

  it('시각은 1~6개만 둘 수 있다', async () => {
    mockAdminApi([], {
      'GET /admin/collection-schedules': () =>
        json(200, [makeSchedule({ times: ['01:00'] })]),
    });
    renderRoute('/admin/collection');
    const form = await scheduleForm();
    expect(
      within(form).getByRole('button', { name: '실행 시각 1 삭제' }),
    ).toBeDisabled();
    for (let i = 0; i < 5; i += 1) {
      await userEvent.click(
        within(form).getByRole('button', { name: '시각 추가' }),
      );
    }
    expect(
      within(form).getByRole('button', { name: '시각 추가' }),
    ).toBeDisabled();
  });

  it('서버가 400을 주면 그 메시지를 보여준다', async () => {
    mockAdminApi([], {
      'PUT /admin/collection-schedules/:source': () =>
        apiError(400, 'VALIDATION_FAILED', 'times must be HH:MM (00:00~23:59)'),
    });
    renderRoute('/admin/collection');
    const form = await scheduleForm();
    await userEvent.click(within(form).getByRole('button', { name: '저장' }));
    expect(
      await within(form).findByText('times must be HH:MM (00:00~23:59)'),
    ).toBeInTheDocument();
  });
});

describe('수집 실행 로그 패널', () => {
  beforeEach(() => {
    storeTestAdminSession();
  });

  const logsOf = (text: string) =>
    json(200, {
      items: [
        {
          seq: 1,
          at: '2026-12-20T00:00:00.000Z',
          level: 'info',
          message: text,
        },
      ],
      nextAfter: 1,
      done: true,
    });

  it('진행 중인 실행의 로그를 자동으로 보여준다', async () => {
    const running = makeRun({
      status: 'running',
      startedAt: '2026-12-20T00:00:00.000Z',
    });
    const { requests } = mockAdminApi([running], {
      'GET /admin/collection-runs/:id/logs': () => logsOf('[new] 897993 제목'),
    });
    renderRoute('/admin/collection');
    expect(await screen.findByText('[new] 897993 제목')).toBeInTheDocument();
    expect(
      requests.some(
        (r) => r.path === `/admin/collection-runs/${running.id}/logs`,
      ),
    ).toBe(true);
  });

  it('진행 중인 실행이 없으면 고르기 전에는 로그 패널이 없고, "로그 보기"로 연다', async () => {
    const done = makeRun({
      status: 'succeeded',
      finishedAt: '2026-12-20T00:01:00.000Z',
    });
    mockAdminApi([done], {
      'GET /admin/collection-runs/:id/logs': () => logsOf('끝난 실행 로그'),
    });
    renderRoute('/admin/collection');
    const button = await screen.findByRole('button', { name: '로그 보기' });
    expect(screen.queryByRole('log')).toBeNull();
    await userEvent.click(button);
    expect(await screen.findByText('끝난 실행 로그')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '보는 중' })).toBeInTheDocument();
  });
});

describe('수집 화면의 한국장학재단 출처', () => {
  beforeEach(() => {
    storeTestAdminSession();
  });

  it('두 번째 출처 블록을 보여주고 게시판용 옵션은 숨긴다', async () => {
    const { requests } = mockAdminApi([]);
    renderRoute('/admin/collection');
    const kosaf = await screen.findByRole('region', {
      name: '한국장학재단 API',
    });
    expect(
      within(kosaf).getByRole('button', { name: '지금 수집' }),
    ).toBeInTheDocument();
    expect(within(kosaf).queryByLabelText('최대 페이지')).toBeNull();
    expect(within(kosaf).queryByLabelText(/첨부파일 수집 요청/)).toBeNull();
    expect(within(kosaf).queryByText(/최근 실행의 첨부 수집/)).toBeNull();
    expect(within(kosaf).getByLabelText('새 글만')).toBeInTheDocument();

    const sejong = await sourceCard();
    expect(within(sejong).getByLabelText('최대 페이지')).toBeInTheDocument();
    expect(
      within(sejong).getByText(/최근 실행의 첨부 수집/),
    ).toBeInTheDocument();
    expect(
      requests.some(
        (r) =>
          r.path === '/admin/collection-runs' &&
          r.query.get('source') === 'kosaf_api',
      ),
    ).toBe(true);
  });

  it('한국장학재단 수집 요청은 첨부·최대 페이지 없이 source=kosaf_api로 보낸다', async () => {
    const posted: MockRequest[] = [];
    mockAdminApi([], {
      'POST /admin/collection-runs': (req) => {
        posted.push(req);
        return json(201, makeRun({ source: 'kosaf_api', status: 'queued' }));
      },
    });
    renderRoute('/admin/collection');
    const kosaf = await screen.findByRole('region', {
      name: '한국장학재단 API',
    });
    await userEvent.click(
      within(kosaf).getByRole('button', { name: '지금 수집' }),
    );
    await waitFor(() => expect(posted).toHaveLength(1));
    expect(posted[0]?.body).toMatchObject({
      source: 'kosaf_api',
      options: { onlyNew: false, attachments: false },
    });
    expect(posted[0]?.body).not.toHaveProperty('options.maxPages');
  });
});
