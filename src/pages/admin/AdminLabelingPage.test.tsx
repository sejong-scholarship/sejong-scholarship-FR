import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { storeTestAdminKey } from '../../test/admin-fixtures';
import { json, mockApi } from '../../test/mock-api';
import { renderRoute } from '../../test/render-route';

// 관리자 API는 mockApi로, 라벨링 도구 헬스 확인(/labeling-tool/api/config)만 따로 가로챈다. 네트워크 없음.
function setup(toolUp: () => Response | Promise<Response>) {
  storeTestAdminKey();
  mockApi({ 'GET /admin/session': () => json(204) });
  const apiFetch = globalThis.fetch;
  const toolCalls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const href = typeof input === 'string' ? input : '';
      if (href.startsWith('/labeling-tool/')) {
        toolCalls.push(href);
        return toolUp();
      }
      return apiFetch(input, init);
    }),
  );
  return { toolCalls };
}

afterEach(() => vi.unstubAllGlobals());

describe('관리자 정답셋 라벨링', () => {
  it('관리자 메뉴에 "정답셋 라벨링"이 있고 /admin/labeling으로 간다', async () => {
    setup(() => json(200, { mode: 'pilot' }));
    renderRoute('/admin');
    const nav = await screen.findByRole('navigation', { name: '관리자 메뉴' });
    expect(
      within(nav).getByRole('link', { name: '정답셋 라벨링' }),
    ).toHaveAttribute('href', '/admin/labeling');
  });

  it('도구가 켜져 있으면 /labeling-tool/ iframe과 새 탭 링크를 보여준다', async () => {
    const { toolCalls } = setup(() => json(200, { mode: 'pilot' }));
    renderRoute('/admin/labeling');
    const frame = await screen.findByTitle('정답셋 라벨링 도구');
    expect(frame).toHaveAttribute('src', '/labeling-tool/');
    const link = screen.getByRole('link', { name: '새 탭에서 열기' });
    expect(link).toHaveAttribute('href', '/labeling-tool/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(toolCalls).toEqual(['/labeling-tool/api/config']);
    expect(screen.queryByText('라벨링 도구가 켜져 있지 않습니다')).toBeNull();
  });

  it.each([
    ['연결 실패', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['프록시 오류(5xx)', () => new Response('x', { status: 502 })],
    [
      'JSON이 아닌 응답(프록시 없는 배포의 HTML)',
      () => new Response('<html></html>', { status: 200 }),
    ],
  ])(
    '도구가 꺼져 있으면(%s) 켜는 명령 안내 카드를 보여준다',
    async (_n, res) => {
      setup(res);
      renderRoute('/admin/labeling');
      expect(
        await screen.findByText('라벨링 도구가 켜져 있지 않습니다'),
      ).toBeInTheDocument();
      expect(screen.queryByTitle('정답셋 라벨링 도구')).toBeNull();
      expect(
        screen.getAllByText(/label serve --mode pilot --no-browser/).length,
      ).toBe(2); // 맥 · Windows
      expect(screen.getByText(/\\dev\\sejong-scholarship/)).toBeInTheDocument();
      expect(
        screen.getByText(
          'uv run python -m sejong_pipeline.label serve --no-browser',
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/--mode pilot/, { selector: 'b' }),
      ).toBeInTheDocument();
      expect(screen.getByText(/final/, { selector: 'b' })).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: '라벨링 가이드' }),
      ).toHaveAttribute('href', expect.stringContaining('labeling-guide.md'));
      expect(
        screen.getByRole('link', { name: '새 탭에서 열기' }),
      ).toBeInTheDocument();
    },
  );

  it('"다시 확인"을 누르면 다시 확인해 켜졌으면 iframe으로 바뀐다', async () => {
    let up = false;
    setup(() => (up ? json(200, { mode: 'final' }) : json(502, {})));
    renderRoute('/admin/labeling');
    await userEvent.click(
      await screen.findByRole('button', { name: '다시 확인' }),
    );
    up = true;
    await userEvent.click(screen.getByRole('button', { name: '다시 확인' }));
    await waitFor(() =>
      expect(screen.getByTitle('정답셋 라벨링 도구')).toBeInTheDocument(),
    );
  });
});
