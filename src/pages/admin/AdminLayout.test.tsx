import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getAdminSessionState, safeAdminNext } from '../../admin/admin-session';
import {
  storeTestAdminSession,
  TEST_ADMIN_TOKEN,
  TEST_ADMIN_USERNAME,
} from '../../test/admin-fixtures';
import { apiError, json, mockApi } from '../../test/mock-api';
import { renderRoute } from '../../test/render-route';

const loginOk = {
  'POST /admin/auth/login': ({ body }: { body: unknown }) => {
    const { username, password } = body as {
      username: string;
      password: string;
    };
    return username === 'admin' && password === 'pw'
      ? json(200, {
          accessToken: TEST_ADMIN_TOKEN,
          expiresIn: 28800,
          username,
        })
      : json(401, { message: '아이디 또는 비밀번호가 맞지 않습니다.' });
  },
  'GET /admin/notices': () =>
    json(200, { items: [], total: 0, page: 1, limit: 20 }),
};

async function submit(username: string, password: string) {
  await userEvent.type(await screen.findByLabelText('아이디'), username);
  await userEvent.type(screen.getByLabelText('비밀번호'), password);
  await userEvent.click(screen.getByRole('button', { name: '로그인' }));
}

describe('관리자 로그인', () => {
  it('아이디·비밀번호 입력란에 자동완성 속성이 있다', async () => {
    mockApi(loginOk);
    renderRoute('/admin/login');
    expect(await screen.findByLabelText('아이디')).toHaveAttribute(
      'autocomplete',
      'username',
    );
    expect(screen.getByLabelText('비밀번호')).toHaveAttribute(
      'type',
      'password',
    );
    expect(screen.getByLabelText('비밀번호')).toHaveAttribute(
      'autocomplete',
      'current-password',
    );
  });

  it('성공하면 세션을 저장하고 next 경로로 이동한다', async () => {
    const { requests } = mockApi(loginOk);
    const { router } = renderRoute('/admin/login?next=%2Fadmin%2Freview');
    await submit('admin', 'pw');
    expect(
      await screen.findByRole('navigation', { name: '관리자 메뉴' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/review');
    expect(getAdminSessionState().session?.accessToken).toBe(TEST_ADMIN_TOKEN);
    expect(window.sessionStorage.getItem('sejong-admin-session')).toContain(
      TEST_ADMIN_TOKEN,
    );
    const login = requests.find((r) => r.path === '/admin/auth/login');
    expect(login?.body).toEqual({ username: 'admin', password: 'pw' });
    await waitFor(() =>
      expect(
        requests
          .find((r) => r.path === '/admin/notices')
          ?.headers.get('Authorization'),
      ).toBe(`Bearer ${TEST_ADMIN_TOKEN}`),
    );
  });

  it('401이면 서버 메시지를 보여주고 저장하지 않는다', async () => {
    mockApi(loginOk);
    renderRoute('/admin/login');
    await submit('admin', 'wrong');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '아이디 또는 비밀번호가 맞지 않습니다.',
    );
    expect(getAdminSessionState().session).toBeNull();
  });

  it('429이면 시도 횟수 초과 안내를 보여준다', async () => {
    mockApi({
      'POST /admin/auth/login': () => apiError(429, 'TOO_MANY', '느림'),
    });
    renderRoute('/admin/login');
    await submit('admin', 'pw');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '로그인 시도가 너무 많습니다. 잠시 후 다시 시도하세요',
    );
  });

  it('404이면 관리자 로그인이 설정되지 않았다고 알린다', async () => {
    mockApi({});
    renderRoute('/admin/login');
    await submit('admin', 'pw');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '관리자 로그인이 설정되어 있지 않습니다',
    );
  });

  it('로그인 중에는 버튼을 막고 "로그인 중…"을 보여준다', async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => {
      release = r;
    });
    mockApi({
      'POST /admin/auth/login': async () => {
        await gate;
        return json(401, { message: '틀림' });
      },
    });
    renderRoute('/admin/login');
    await submit('admin', 'pw');
    expect(
      await screen.findByRole('button', { name: '로그인 중…' }),
    ).toBeDisabled();
    release();
    expect(await screen.findByRole('alert')).toHaveTextContent('틀림');
  });

  it('이미 로그인되어 있으면 로그인 화면 대신 next로 보낸다', async () => {
    storeTestAdminSession();
    mockApi(loginOk);
    const { router } = renderRoute('/admin/login?next=%2Fadmin%2Freview');
    await screen.findByRole('navigation', { name: '관리자 메뉴' });
    expect(router.state.location.pathname).toBe('/admin/review');
  });
});

describe('관리자 화면 보호', () => {
  it('세션이 없으면 /admin/login?next=로 보내고 관리자 API를 부르지 않는다', async () => {
    const { requests } = mockApi(loginOk);
    const { router } = renderRoute('/admin/collection');
    expect(await screen.findByLabelText('아이디')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/login');
    expect(router.state.location.search).toBe(
      `?next=${encodeURIComponent('/admin/collection')}`,
    );
    expect(
      screen.queryByRole('navigation', { name: '관리자 메뉴' }),
    ).toBeNull();
    expect(requests.some((r) => r.path.startsWith('/admin'))).toBe(false);
  });

  it('로그인하면 보호된 경로로 돌아온다', async () => {
    mockApi({
      ...loginOk,
      'GET /admin/collection-runs': () => json(200, []),
      'GET /admin/collection-schedules': () => json(200, []),
    });
    const { router } = renderRoute('/admin/collection');
    await submit('admin', 'pw');
    await screen.findByRole('navigation', { name: '관리자 메뉴' });
    expect(router.state.location.pathname).toBe('/admin/collection');
  });

  it('만료 시각이 지난 세션은 쓰지 않는다', async () => {
    storeTestAdminSession();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 28800 * 1000 + 1000);
    try {
      mockApi(loginOk);
      renderRoute('/admin');
      expect(await screen.findByLabelText('아이디')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('관리자 API가 401이면 세션을 지우고 안내와 함께 로그인 화면으로 보낸다', async () => {
    storeTestAdminSession();
    mockApi({
      'GET /admin/notices': () => json(401, { message: 'Unauthorized' }),
    });
    const { router } = renderRoute('/admin/review');
    expect(await screen.findByText(/다시 로그인하세요/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/login');
    expect(router.state.location.search).toBe(
      `?next=${encodeURIComponent('/admin/review')}`,
    );
    expect(getAdminSessionState().session).toBeNull();
    expect(window.sessionStorage.getItem('sejong-admin-session')).toBeNull();
  });
});

describe('로그아웃', () => {
  it('헤더에 아이디와 로그아웃 버튼이 있고, 누르면 세션을 지우고 로그인 화면으로 간다', async () => {
    storeTestAdminSession();
    mockApi(loginOk);
    const { router } = renderRoute('/admin');
    expect(await screen.findByText(TEST_ADMIN_USERNAME)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '로그아웃' }));
    expect(await screen.findByLabelText('아이디')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/login');
    expect(getAdminSessionState().session).toBeNull();
    expect(screen.queryByText(/다시 로그인하세요/)).toBeNull();
  });
});

describe('safeAdminNext', () => {
  it.each([
    ['/admin', '/admin'],
    ['/admin/review?page=2#x', '/admin/review?page=2#x'],
    ['/admin/review/abc', '/admin/review/abc'],
  ])('%s는 허용한다', (input, expected) => {
    expect(safeAdminNext(input)).toBe(expected);
  });

  it.each([
    'https://evil.example/admin',
    '//evil.example/admin',
    '/\\evil.example',
    '/\\/evil.example',
    'javascript:alert(1)',
    '/adminx',
    '/calendar',
    '/admin/login',
    '',
    null,
    undefined,
  ])('%s는 /admin으로 바꾼다', (input) => {
    expect(safeAdminNext(input)).toBe('/admin');
  });
});
