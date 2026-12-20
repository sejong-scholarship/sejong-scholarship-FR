import { act, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSessionContext } from '../../admin/admin-session-context';
import { json, mockApi } from '../../test/mock-api';
import { RunLogPanel } from './RunLogPanel';
import type { RunLogLine } from './useRunLogs';

const PATH = '/admin/collection-runs/r1/logs';

function line(
  seq: number,
  level: RunLogLine['level'] = 'info',
  message = `줄 ${seq}`,
) {
  return { seq, at: '2026-12-20T00:00:01.000Z', level, message };
}

function renderPanel(path = PATH) {
  return render(
    <AdminSessionContext
      value={{ username: 'admin', accessToken: 'tok', logout: () => {} }}
    >
      <RunLogPanel logsPath={path} />
    </AdminSessionContext>,
  );
}

/** 줄 수가 바뀔 때까지 시간을 흘린다 */
async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe('RunLogPanel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('시각(서울)·레벨 색과 함께 줄을 보여준다', async () => {
    mockApi({
      [`GET ${PATH}`]: () =>
        json(200, {
          items: [
            line(1, 'info', '[new] 897993 2026-12-14 제목'),
            line(2, 'warn', '경고'),
            line(3, 'error', '오류'),
          ],
          nextAfter: 3,
          done: true,
        }),
    });
    renderPanel();
    await advance(0);
    const log = screen.getByRole('log');
    expect(within(log).getAllByText('09:00:01')).toHaveLength(3);
    expect(
      within(log).getByText('[new] 897993 2026-12-14 제목'),
    ).toBeInTheDocument();
    expect(within(log).getByText('경고').parentElement).toHaveClass(
      'text-yellow-300',
    );
    expect(within(log).getByText('오류').parentElement).toHaveClass(
      'text-red-400',
    );
    expect(log).toHaveClass('font-mono');
  });

  it('2초마다 마지막 seq를 after로 보내 이어 받고, done이면 멈춘다', async () => {
    let call = 0;
    const { requests } = mockApi({
      [`GET ${PATH}`]: () => {
        call += 1;
        if (call === 1)
          return json(200, {
            items: [line(1), line(2)],
            nextAfter: 2,
            done: false,
          });
        if (call === 2)
          return json(200, { items: [line(3)], nextAfter: 3, done: true });
        return json(200, { items: [], nextAfter: 3, done: true });
      },
    });
    renderPanel();
    await advance(0);
    expect(screen.getByText('2줄')).toBeInTheDocument();
    expect(requests[0]?.query.get('after')).toBeNull();

    await advance(1999);
    expect(requests.filter((r) => r.path === PATH)).toHaveLength(1);
    await advance(1);
    const logReqs = requests.filter((r) => r.path === PATH);
    expect(logReqs).toHaveLength(2);
    expect(logReqs[1]?.query.get('after')).toBe('2');
    expect(screen.getByText('3줄')).toBeInTheDocument();
    expect(screen.getByText(/완료/)).toBeInTheDocument();

    await advance(10_000);
    expect(requests.filter((r) => r.path === PATH)).toHaveLength(2);
  });

  it('한 쪽이 가득 차면(1000줄) 기다리지 않고 바로 다음 쪽을 받는다', async () => {
    let call = 0;
    const { requests } = mockApi({
      [`GET ${PATH}`]: (req) => {
        call += 1;
        if (call === 1)
          return json(200, {
            items: Array.from({ length: 1000 }, (_, i) => line(i + 1)),
            nextAfter: 1000,
            done: false,
          });
        expect(req.query.get('after')).toBe('1000');
        return json(200, { items: [line(1001)], nextAfter: 1001, done: true });
      },
    });
    renderPanel();
    await advance(0);
    await advance(0);
    expect(requests.filter((r) => r.path === PATH)).toHaveLength(2);
    expect(screen.getByText('1001줄')).toBeInTheDocument();
  });

  it('5,000줄도 받아서 보여준다', async () => {
    mockApi({
      [`GET ${PATH}`]: (req) => {
        const after = Number(req.query.get('after') ?? 0);
        const items = Array.from({ length: 1000 }, (_, i) =>
          line(after + i + 1),
        );
        const last = after + 1000;
        return json(200, { items, nextAfter: last, done: last >= 5000 });
      },
    });
    renderPanel();
    for (let i = 0; i < 200 && !screen.queryByText('5000줄'); i += 1)
      await advance(5);
    expect(screen.getByText('5000줄')).toBeInTheDocument();
    expect(within(screen.getByRole('log')).getAllByText(/^줄 /)).toHaveLength(
      5000,
    );
  });

  it('아래에 있으면 새 줄에 따라 내려가고, 위로 올리면 멈추며, 맨 아래로 버튼으로 다시 붙는다', async () => {
    let call = 0;
    mockApi({
      [`GET ${PATH}`]: () => {
        call += 1;
        return json(200, {
          items: [line(call)],
          nextAfter: call,
          done: call >= 3,
        });
      },
    });
    renderPanel();
    const log = screen.getByRole('log');
    let scrollTop = 0;
    Object.defineProperty(log, 'scrollHeight', {
      configurable: true,
      get: () => 1000,
    });
    Object.defineProperty(log, 'clientHeight', {
      configurable: true,
      get: () => 200,
    });
    Object.defineProperty(log, 'scrollTop', {
      configurable: true,
      get: () => scrollTop,
      set: (v: number) => {
        scrollTop = v;
      },
    });

    await advance(0);
    expect(scrollTop).toBe(1000);

    // 사용자가 위로 올림
    scrollTop = 100;
    act(() => {
      log.dispatchEvent(new Event('scroll', { bubbles: true }));
    });
    await advance(2000);
    expect(scrollTop).toBe(100);

    // 맨 아래로
    await act(async () => {
      screen.getByRole('button', { name: '맨 아래로' }).click();
    });
    expect(scrollTop).toBe(1000);
    expect(screen.queryByRole('button', { name: '맨 아래로' })).toBeNull();
  });

  it('실행이 바뀌면(logsPath) 로그를 새로 받는다', async () => {
    mockApi({
      'GET /admin/collection-runs/a/logs': () =>
        json(200, {
          items: [line(1, 'info', 'A 로그')],
          nextAfter: 1,
          done: true,
        }),
      'GET /admin/collection-runs/b/logs': () =>
        json(200, {
          items: [line(1, 'info', 'B 로그')],
          nextAfter: 1,
          done: true,
        }),
    });
    const view = renderPanel('/admin/collection-runs/a/logs');
    await advance(0);
    expect(screen.getByText('A 로그')).toBeInTheDocument();
    view.rerender(
      <AdminSessionContext
        value={{ username: 'admin', accessToken: 'tok', logout: () => {} }}
      >
        <RunLogPanel logsPath="/admin/collection-runs/b/logs" />
      </AdminSessionContext>,
    );
    await advance(0);
    expect(screen.queryByText('A 로그')).toBeNull();
    expect(screen.getByText('B 로그')).toBeInTheDocument();
  });

  it('요청이 실패하면 오류를 보이고 2초 뒤 다시 시도한다', async () => {
    let call = 0;
    mockApi({
      [`GET ${PATH}`]: () => {
        call += 1;
        if (call === 1) return new Response('x', { status: 500 });
        return json(200, { items: [line(1)], nextAfter: 1, done: true });
      },
    });
    renderPanel();
    await advance(0);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await advance(2000);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('줄 1')).toBeInTheDocument();
  });
});
